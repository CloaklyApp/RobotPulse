const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
require(path.join(root, 'app/js/demo-data.js'));
require(path.join(root, 'app/js/diagnostics.js'));
require(path.join(root, 'app/js/recovery.js'));
require(path.join(root, 'app/js/regression.js'));
require(path.join(root, 'app/js/fleet-gate.js'));
require(path.join(root, 'app/js/changeover-gate.js'));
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

test('fleet gate: demo blocks a new critical failure and emits a CI contract', () => {
  const report = RO.fleetGate.evaluate(RO.fleetGate.demo());
  assert.equal(report.schema, 'robotpulse.fleet-gate-report.v1');
  assert.equal(report.verdict, 'BLOCK');
  assert.equal(report.ci.exitCode, 1);
  assert.equal(report.summary.robots, 4);
  assert.equal(report.summary.evidenceSufficient, true);
  assert.ok(report.reasons.some(r => r.code === 'new_critical_failure' && r.taskId === 'handover'));
});

test('fleet gate: identical baseline and candidate pass with equal robot weighting', () => {
  const suite = RO.fleetGate.demo();
  suite.tasks = suite.tasks.map(t => ({ ...t, strata: t.strata.map(s => ({ ...s, candidate: s.baseline })) }));
  const report = RO.fleetGate.evaluate(suite);
  assert.equal(report.verdict, 'PASS');
  assert.equal(report.ci.exitCode, 0);
  assert.equal(report.summary.successDelta, 0);
  assert.ok(report.tasks.every(t => t.delta.successRatePaired.effectSize === null));
});

test('fleet gate: too few robots force REVIEW instead of false confidence', () => {
  const suite = RO.fleetGate.demo();
  suite.tasks = [{ ...suite.tasks[0], strata: suite.tasks[0].strata.slice(0, 2) }];
  const report = RO.fleetGate.evaluate(suite);
  assert.equal(report.verdict, 'REVIEW');
  assert.equal(report.summary.evidenceSufficient, false);
  assert.ok(report.reasons.some(r => r.code === 'insufficient_cluster_evidence'));
});

test('fleet gate: robot-level aggregation prevents high-run robots from dominating', () => {
  const suite = RO.fleetGate.demo();
  suite.tasks = [{
    id: 'cluster-check', name: 'Cluster check', required: false, weight: 1,
    strata: [
      { id: 'robot-a', baseline: [{ success: true }], candidate: [{ success: true }] },
      { id: 'robot-b', baseline: Array.from({ length: 10 }, () => ({ success: false })), candidate: Array.from({ length: 10 }, () => ({ success: true })) }
    ]
  }];
  const report = RO.fleetGate.evaluate(suite);
  assert.equal(report.tasks[0].baseline.successRate, 0.5);
  assert.equal(report.tasks[0].candidate.successRate, 1);
});

test('fleet gate: malformed manifests and duplicate task ids are rejected', () => {
  const noManifest = RO.fleetGate.demo();
  delete noManifest.manifest;
  assert.equal(RO.fleetGate.validateSuite(noManifest).ok, false);
  const duplicate = RO.fleetGate.demo();
  duplicate.tasks[1].id = duplicate.tasks[0].id;
  assert.equal(RO.fleetGate.validateSuite(duplicate).ok, false);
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

test('changeover gate: demo maps steps x stations and blocks on a new critical step failure', () => {
  const suite = RO.changeoverGate.demo();
  assert.equal(RO.changeoverGate.validateSuite(suite).ok, true);
  const mapped = RO.changeoverGate.toFleetSuite(suite);
  assert.equal(mapped.tasks.length, 3);
  assert.ok(mapped.manifestFields.includes('programHash'));

  const report = RO.changeoverGate.evaluate(suite);
  assert.equal(report.schema, 'robotpulse.changeover-gate-report.v1');
  assert.equal(report.verdict, 'BLOCK');
  assert.equal(report.ci.schema, 'robotpulse.changeover-gate-result.v1');
  assert.equal(report.ci.exitCode, 1);
  assert.equal(report.summary.stations, 3);
  assert.equal(report.summary.steps, 3);
  assert.equal(report.summary.runs, 90);
  assert.equal(report.summary.evidenceSufficient, true);
  assert.ok(report.manifestDiff.changed.includes('programHash'));
  assert.deepEqual(report.manifestDiff.missing, []);

  const torque = report.steps.find(s => s.id === 'verify-torque');
  assert.equal(torque.verdict, 'BLOCK');
  assert.deepEqual(torque.newCriticalFailures, ['step_skipped']);
  assert.ok(report.ci.blockingReasons.some(r => r.taskId === 'verify-torque' && r.code === 'new_critical_failure'));
  assert.ok(torque.stations.every(s => s.fixture), 'stations carry fixture ids');
  assert.equal(report.steps.filter(s => s.verdict === 'PASS').length, 2);
});

test('changeover gate: first-pass yield reports retries even when success rate holds', () => {
  const report = RO.changeoverGate.evaluate(RO.changeoverGate.demo());
  assert.ok(report.summary.firstPass.candidateRate < report.summary.firstPass.baselineRate);
  assert.ok(report.summary.firstPass.deltaPp < 0);
  const insert = report.steps.find(s => s.id === 'insert-connector');
  assert.equal(insert.baseline.successRatePct, 100);
  assert.equal(insert.candidate.successRatePct, 100);
  assert.ok(insert.firstPass.deltaPp < 0, 'a retry reduces first-pass yield without reducing success');
  assert.equal(RO.changeoverGate.stepFirstPass({
    id: 'x', strata: [{ id: 's', baseline: [{ success: true }], candidate: [{ success: true, retries: 1 }] }]
  }).deltaPp, -100);
  assert.equal(RO.changeoverGate.stepFirstPass({
    id: 'x', strata: [{ id: 's', baseline: [{ success: false, firstPass: true }], candidate: [{ success: false, firstPass: true }] }]
  }).deltaPp, 0, 'explicit firstPass overrides heuristic');
});

test('changeover gate: clean faster program passes with exit code 0', () => {
  const suite = RO.changeoverGate.demo();
  // remove the candidate torque skip and the insert retry, and fix baseline's locate failure
  suite.steps.forEach(step => step.strata.forEach(s => {
    s.baseline.forEach(r => { r.success = true; r.failureType = null; r.interventions = 0; });
    s.candidate.forEach(r => { r.success = true; r.failureType = null; r.retries = 0; r.interventions = 0; });
  }));
  const report = RO.changeoverGate.evaluate(suite);
  assert.equal(report.verdict, 'PASS');
  assert.equal(report.ci.exitCode, 0);
  assert.ok(report.summary.successDelta >= 0);
  assert.ok(report.summary.firstPass.deltaPp === 0);
  assert.deepEqual(report.ci.blockingReasons, []);
});

test('changeover gate: too few stations yields REVIEW instead of a false pass', () => {
  const suite = RO.changeoverGate.demo();
  // keep two clean stations: the blocked station is dropped, leaving only evidence to judge
  suite.steps.forEach(step => { step.strata = step.strata.filter(s => s.id !== 'station-02'); });
  const report = RO.changeoverGate.evaluate(suite);
  assert.equal(report.summary.evidenceSufficient, false);
  assert.equal(report.verdict, 'REVIEW');
  assert.equal(report.ci.exitCode, 2);
  assert.ok(report.reasons.some(r => r.code === 'insufficient_cluster_evidence'));
});

test('changeover gate: invalid schema, bad manifest and duplicate step ids are rejected', () => {
  assert.equal(RO.changeoverGate.validateSuite({ schema: 'wrong' }).ok, false);
  const dup = RO.changeoverGate.demo();
  dup.steps[1].id = dup.steps[0].id;
  const v = RO.changeoverGate.validateSuite(dup);
  assert.equal(v.ok, false);
  assert.equal(v.error, 'invalid_or_duplicate_step_id');
  const noManifest = RO.changeoverGate.demo();
  delete noManifest.manifest;
  assert.equal(RO.changeoverGate.validateSuite(noManifest).error, 'invalid_skill_manifest');
  assert.throws(() => RO.changeoverGate.evaluate({ schema: 'wrong' }), /invalid_changeover_suite_schema/);
  const empty = RO.changeoverGate.demo();
  empty.steps[0].strata = [];
  assert.equal(RO.changeoverGate.validateSuite(empty).error, 'invalid_or_empty_step_strata');
});
