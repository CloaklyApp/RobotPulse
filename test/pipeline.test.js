const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
require(path.join(root, 'app/js/demo-data.js'));
require(path.join(root, 'app/js/diagnostics.js'));
require(path.join(root, 'app/js/recovery.js'));
require(path.join(root, 'app/js/regression.js'));
require(path.join(root, 'app/js/adapters.js'));
const RO = globalThis.RO;

function episodesFor(ds) {
  return RO.diagnostics.runEpisodes(ds, { framesPerEpisode: 30, threshold: 65 });
}

test('recovery pack: simulated failures stay evaluation-only and recoveries are traceable', () => {
  const ds = RO.demo.generate(30, { dirty: true });
  const eps = episodesFor(ds);
  const pack = RO.recovery.build(ds, eps);
  assert.equal(pack.schema, 'robotpulse.recovery-pack.v1');
  assert.equal(pack.evidence, 'simulated');
  assert.ok(RO.recovery.validatePack(pack));
  assert.ok(pack.segments.some(s => s.kind === 'failure'));
  assert.ok(pack.segments.some(s => s.kind === 'recovery'));
  for (const seg of pack.segments.filter(s => s.kind === 'failure')) {
    assert.equal(seg.destination, 'evaluation');
  }
  for (const seg of pack.segments.filter(s => s.kind === 'recovery')) {
    assert.equal(seg.destination, 'sft_candidate');
    assert.ok(seg.sourceEpisode.startsWith('EP'));
    assert.ok(seg.observationRefs.frameIds.length > 0);
    assert.ok(seg.actions.length > 0);
  }
  const ranges = pack.segments.filter(s => s.destination === 'sft_candidate').map(s => `${s.startFrame}:${s.endFrame}`);
  assert.equal(new Set(ranges).size, ranges.length, 'SFT candidates must not duplicate the same frame range');
});

test('recovery pack: real heuristic logs never auto-enter SFT without labels', () => {
  const demo = RO.demo.generate(30, { dirty: true });
  const ds = { ...demo, source: 'file', meta: { ...demo.meta, name: 'real.mcap' } };
  const pack = RO.recovery.build(ds, episodesFor(ds));
  assert.equal(pack.evidence, 'heuristic');
  assert.equal(pack.summary.counts.sftCandidates, 0);
  assert.ok(pack.summary.counts.review > 0);
  assert.ok(pack.warnings.some(w => w.code === 'semantic_labels_missing'));
});

test('recovery pack: human labels upgrade only annotated segments', () => {
  const demo = RO.demo.generate(30, { dirty: true });
  const ds = { ...demo, source: 'file', meta: { ...demo.meta, name: 'real.mcap' } };
  const eps = episodesFor(ds);
  const rejected = eps.find(e => !e.keep);
  const pack = RO.recovery.build(ds, eps, { annotations: { episodes: [{ episodeId: rejected.id, outcome: 'recovery', startFrame: rejected.startFrame, endFrame: rejected.endFrame }] } });
  const annotated = pack.segments.find(s => s.sourceEpisode === rejected.id && s.kind === 'recovery');
  assert.equal(annotated.destination, 'sft_candidate');
  assert.equal(annotated.evidence, 'human_verified');
  assert.ok(pack.segments.filter(s => s.destination === 'review').length > 0);
});

test('regression gate: demo blocks a new critical dropped-object failure', () => {
  const report = RO.regression.evaluate(RO.regression.demo());
  assert.equal(report.verdict, 'BLOCK');
  assert.ok(report.reasons.some(r => r.code === 'new_critical_failure' && r.taskId === 'handover'));
  assert.equal(report.tasks.length, 4);
});

test('regression gate: identical suites pass and malformed suites are rejected', () => {
  const suite = RO.regression.demo();
  suite.tasks = suite.tasks.map(t => ({ ...t, candidate: t.baseline }));
  assert.equal(RO.regression.evaluate(suite).verdict, 'PASS');
  assert.equal(RO.regression.validateSuite({ schema: 'bad' }).ok, false);
});

test('adapters: SFT JSONL excludes failures and review segments', () => {
  const ds = RO.demo.generate(30, { dirty: true });
  const pack = RO.recovery.build(ds, episodesFor(ds));
  const out = RO.adapters.exportPack(pack, 'sft-jsonl');
  assert.equal(out.adapter, 'sft-jsonl');
  assert.ok(out.records > 0);
  const rows = out.content.trim().split('\n').map(JSON.parse);
  assert.ok(rows.every(r => r.metadata.kind !== 'failure'));
  assert.ok(rows.every(r => r.metadata.sourceEpisode));
});

test('adapters: LeRobot manifest is honest about media and validates frames', () => {
  const ds = RO.demo.generate(30, { dirty: true });
  const pack = RO.recovery.build(ds, episodesFor(ds));
  const out = RO.adapters.exportPack(pack, 'lerobot-manifest');
  const manifest = JSON.parse(out.content);
  assert.equal(manifest.mediaEmbedded, false);
  assert.equal(manifest.target, 'LeRobot Dataset v3');
  assert.ok(manifest.episodes.every(e => e.frames.length > 0));
  assert.ok(RO.adapters.validateOutput('lerobot-manifest', manifest));
});

test('adapters: heuristic-only pack cannot be exported as training data', () => {
  const demo = RO.demo.generate(30, { dirty: true });
  const ds = { ...demo, source: 'file', meta: { ...demo.meta, name: 'real.mcap' } };
  const pack = RO.recovery.build(ds, episodesFor(ds));
  assert.throws(() => RO.adapters.exportPack(pack, 'sft-jsonl'), /no_sft_candidates/);
});
