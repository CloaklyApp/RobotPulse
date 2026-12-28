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
require(path.join(root, 'app/js/eval-audit.js'));
require(path.join(root, 'app/js/release-integrity.js'));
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

// ---------- evaluation evidence audit ----------

function cleanEvalSubmission() {
  const sub = RO.evalAudit.demo();
  sub.vendorClaim = { successRate: 1, successRatePct: 100, crossEmbodiment: true, continuousSec: 40 };
  const extraHoldout = {
    'emb-a1': [],
    'emb-a2': [{ id: 'a2-cable-holdout', taskId: 'cable-insert-holdout' }],
    'emb-x1': [{ id: 'x1-bin-holdout', taskId: 'bin-pick-holdout' }, { id: 'x1-cable-holdout', taskId: 'cable-insert-holdout' }]
  };
  for (const emb of sub.embodiments) {
    const hz = emb.id === 'emb-x1' ? 30 : 50;
    const lat = emb.id === 'emb-a2' ? 120 : 180;
    emb.controlHz = hz;
    emb.policyHz = 5;
    emb.inferenceLatencyMs = { p50: lat, p95: lat + 40 };
    for (const extra of extraHoldout[emb.id]) {
      emb.episodes.push({ id: extra.id, taskId: extra.taskId, split: 'holdout', sessionId: 's', startedAt: '2026-12-18T00:00:00Z', durationSec: 6, success: true, controlHz: hz, inferenceLatencyMs: lat, costUsd: 0.4 });
    }
    let offset = 0;
    emb.episodes.forEach((e, i) => {
      e.success = true; e.failureType = null; e.graspMisses = 0; e.graspRecoveries = 0;
      e.actionFingerprint = 'af:' + e.id;
      e.controlHz = hz; e.inferenceLatencyMs = lat;
      e.sessionId = 'sess-' + emb.id;
      e.startedAt = new Date(Date.parse('2026-12-18T00:00:00Z') + offset * 1000).toISOString();
      offset += e.durationSec + 1;
    });
  }
  return sub;
}

test('eval audit: demo rejects spliced, duplicated, unstable and overstated evidence', () => {
  const sub = RO.evalAudit.demo();
  assert.equal(RO.evalAudit.validateSubmission(sub).ok, true);
  const report = RO.evalAudit.evaluate(sub);
  assert.equal(report.schema, 'robotpulse.eval-audit-report.v1');
  assert.equal(report.verdict, 'REJECT');
  assert.equal(report.ci.schema, 'robotpulse.eval-audit-result.v1');
  assert.equal(report.ci.exitCode, 1);
  assert.equal(report.summary.evidenceSufficient, false);
  assert.equal(report.summary.embodiments, 3);
  assert.equal(report.summary.episodes, 30);
  assert.equal(report.summary.measuredSuccessRatePct, 56.67);
  assert.equal(report.summary.claimedSuccessRatePct, 72);
  assert.equal(report.summary.claimGapPp, 15.33);
  assert.equal(report.summary.crossEmbodimentSpreadPp, 60);
  assert.equal(report.summary.longestContinuousSec, 13.5);
  assert.equal(report.summary.sessionsUsed, 4);
  assert.equal(report.summary.wallClockSpanSec, 4406.8);
  assert.equal(report.summary.graspRecoveryRatePct, 11.11);

  const codes = (sev) => report.reasons.filter(r => r.severity === sev).map(r => r.code);
  assert.deepEqual(codes('block').sort(), ['claim_mismatch', 'cross_embodiment_instability', 'duplicate_evidence', 'spliced_evidence']);
  assert.ok(codes('review').includes('holdout_coverage_incomplete'));
  assert.ok(codes('review').includes('telemetry_inconsistent'));
  assert.equal(report.embodiments.find(e => e.id === 'emb-a1').verdict, 'ACCEPT');
  assert.equal(report.embodiments.find(e => e.id === 'emb-x1').verdict, 'REVIEW');
  assert.equal(report.embodiments.find(e => e.id === 'emb-x1').successRatePct, 20);
  assert.deepEqual(report.embodiments.find(e => e.id === 'emb-a2').duplicates.fingerprints, ['af:a2-dup-07']);
  assert.equal(report.ci.embodimentVerdicts.length, 3);
});

test('eval audit: clean evidence is accepted with exit code 0', () => {
  const report = RO.evalAudit.evaluate(cleanEvalSubmission());
  assert.equal(report.verdict, 'ACCEPT');
  assert.equal(report.ci.exitCode, 0);
  assert.equal(report.summary.evidenceSufficient, true);
  assert.equal(report.summary.measuredSuccessRatePct, 100);
  assert.equal(report.summary.crossEmbodimentSpreadPp, 0);
  assert.equal(report.summary.claimGapPp, 0);
  assert.ok(report.summary.longestContinuousSec >= 40);
  assert.deepEqual(report.ci.blockingReasons, []);
  assert.deepEqual(report.ci.reviewReasons, []);
});

test('eval audit: missing holdout coverage or too few embodiments yields REVIEW, not ACCEPT', () => {
  const noHoldout = cleanEvalSubmission();
  const x1 = noHoldout.embodiments.find(e => e.id === 'emb-x1');
  x1.episodes = x1.episodes.filter(e => e.taskId.indexOf('-holdout') < 0);
  x1.episodes.forEach((e, i) => { e.startedAt = new Date(Date.parse('2026-12-18T00:00:00Z') + i * 8000).toISOString(); });
  const r1 = RO.evalAudit.evaluate(noHoldout);
  assert.equal(r1.verdict, 'REVIEW');
  assert.equal(r1.ci.exitCode, 2);
  assert.equal(r1.summary.evidenceSufficient, false);
  assert.ok(r1.reasons.some(r => r.code === 'holdout_coverage_incomplete' && r.embodimentId === 'emb-x1'));

  const twoBodies = cleanEvalSubmission();
  twoBodies.embodiments = twoBodies.embodiments.slice(0, 2);
  const r2 = RO.evalAudit.evaluate(twoBodies);
  assert.equal(r2.verdict, 'REVIEW');
  assert.ok(r2.reasons.some(r => r.code === 'insufficient_embodiments'));
  assert.equal(r2.summary.evidenceSufficient, false);
});

test('eval audit: telemetry mismatch and duplicate fingerprints are flagged even when success is clean', () => {
  const sub = cleanEvalSubmission();
  const a2 = sub.embodiments.find(e => e.id === 'emb-a2');
  a2.inferenceLatencyMs.p50 = 60; // measured median stays 120 ms
  a2.episodes[1].actionFingerprint = a2.episodes[0].actionFingerprint;
  const report = RO.evalAudit.evaluate(sub);
  assert.ok(report.reasons.some(r => r.code === 'telemetry_inconsistent' && r.embodimentId === 'emb-a2'));
  assert.ok(report.reasons.some(r => r.code === 'duplicate_evidence'));
  assert.equal(report.verdict, 'REJECT');

  const s = RO.evalAudit.blockStats([
    { sessionId: 'a', startMs: 0, durationSec: 10 },
    { sessionId: 'a', startMs: 12000, durationSec: 8 },
    { sessionId: 'a', startMs: 30000, durationSec: 5 },
    { sessionId: 'b', startMs: 100000, durationSec: 7 }
  ], 5);
  assert.equal(s.longestContinuousSec, 18);
  assert.equal(s.longestBlockEpisodes, 2);
  assert.equal(s.sessions, 2);
  assert.equal(s.wallClockSpanSec, 107);
  assert.equal(s.blocks, 3);
});

test('eval audit: invalid schema, duplicate ids and bad timestamps are rejected', () => {
  assert.equal(RO.evalAudit.validateSubmission({ schema: 'wrong' }).error, 'invalid_eval_audit_schema');
  const empty = RO.evalAudit.demo(); empty.embodiments = [];
  assert.equal(RO.evalAudit.validateSubmission(empty).error, 'invalid_or_duplicate_embodiment_id');
  const dupEmb = RO.evalAudit.demo(); dupEmb.embodiments[1].id = dupEmb.embodiments[0].id;
  assert.equal(RO.evalAudit.validateSubmission(dupEmb).error, 'invalid_or_duplicate_embodiment_id');
  const dupEp = RO.evalAudit.demo(); dupEp.embodiments[1].episodes[0].id = dupEp.embodiments[0].episodes[0].id;
  assert.equal(RO.evalAudit.validateSubmission(dupEp).error, 'duplicate_episode_id');
  const badTime = RO.evalAudit.demo(); badTime.embodiments[0].episodes[0].startedAt = 'not-a-date';
  assert.equal(RO.evalAudit.validateSubmission(badTime).error, 'invalid_episode_time');
  assert.throws(() => RO.evalAudit.evaluate({ schema: 'wrong' }), /invalid_eval_audit_schema/);
});


// ---------- release integrity: regression ledger + selection-adjusted gate ----------

function cleanIntegritySubmission() {
  const sub = RO.releaseIntegrity.demo();
  sub.ledgerResults = sub.ledger.cases.map((c) => ({ caseId: c.caseId, ran: true, passed: true, taskId: c.taskId, robotId: c.robotId, evidenceHash: 'sha256:rerun-' + c.caseId }));
  sub.search = {
    candidatesEvaluated: 1,
    selectedBy: 'human',
    alpha: 0.05,
    searchTaskIds: ['pick-cube', 'handover', 'tray-sort'],
    trainTaskIds: [],
    holdoutTaskIds: ['shelf-reach', 'drawer-open'],
    holdoutUsage: { 'shelf-reach': 1, 'drawer-open': 0 }
  };
  sub.tasks = [
    { id: 'pick-cube', split: 'search', required: true, weight: 3, pairedDeltasPp: [1.2, 0.8, 1.6, 1.0] },
    { id: 'handover', split: 'search', required: true, weight: 2, pairedDeltasPp: [0.6, 1.0, 0.4, 0.8] },
    { id: 'tray-sort', split: 'search', required: true, weight: 2, pairedDeltasPp: [-0.5, 0.2, -0.8] },
    { id: 'shelf-reach', split: 'holdout', required: true, weight: 2, pairedDeltasPp: [0.4, -0.2, 0.6, 0.1] },
    { id: 'drawer-open', split: 'holdout', required: false, weight: 1, pairedDeltasPp: [-0.3, 0.2, -0.6, 0.1] }
  ];
  return sub;
}

test('release integrity: exact two-sided Student t critical values', () => {
  const t = RO.releaseIntegrity.tCritical;
  assert.ok(Math.abs(t(0.05, 1) - 12.7062) < 0.002);
  assert.ok(Math.abs(t(0.05, 2) - 4.3027) < 0.002);
  assert.ok(Math.abs(t(0.05, 3) - 3.1824) < 0.002);
  assert.ok(Math.abs(t(0.05, 10) - 2.2281) < 0.002);
  assert.ok(Math.abs(t(0.05, 30) - 2.0423) < 0.002);
  assert.ok(Math.abs(t(0.01, 5) - 4.0321) < 0.002);
  assert.ok(Math.abs(t(0.05 / 12, 2) - 15.4435) < 0.01);
  assert.ok(t(0.05 / 12, 3) > t(0.05, 3) * 2);
});

test('release integrity: demo blocks on a reopened ledger case, contaminated holdout and holdout collapse', () => {
  const sub = RO.releaseIntegrity.demo();
  assert.equal(RO.releaseIntegrity.validateSubmission(sub).ok, true);
  const report = RO.releaseIntegrity.evaluate(sub);
  assert.equal(report.schema, 'robotpulse.release-integrity-report.v1');
  assert.equal(report.verdict, 'BLOCK');
  assert.equal(report.ci.schema, 'robotpulse.release-integrity-result.v1');
  assert.equal(report.ci.exitCode, 1);
  assert.equal(report.summary.evidenceSufficient, false);

  const s = report.summary;
  assert.equal(s.ledgerCases, 5);
  assert.equal(s.ledgerCovered, 4);
  assert.equal(s.ledgerReopened, 1);
  assert.equal(s.ledgerMissing, 1);
  assert.equal(s.ledgerCoveragePct, 80);
  assert.equal(s.candidatesEvaluated, 12);
  assert.equal(s.alpha, 0.05);
  assert.equal(s.adjustedAlpha, 0.004167);
  assert.equal(s.correction, 'bonferroni');
  assert.equal(s.searchWeightedDeltaPp, 0.893);
  assert.equal(s.holdoutWeightedDeltaPp, -4.417);
  assert.equal(s.generalizationGapPp, 5.31);
  assert.deepEqual(s.contaminatedTasks, ['drawer-open']);
  assert.deepEqual(s.holdoutOverused, [{ taskId: 'shelf-reach', uses: 4, maxHoldoutReuse: 3 }]);
  assert.equal(s.blockingReasons, 4);
  assert.equal(s.reviewReasons, 4);

  const codes = (sev) => report.reasons.filter((r) => r.severity === sev).map((r) => r.code).sort();
  assert.deepEqual(codes('block'), ['historical_regression_reopened', 'holdout_contaminated', 'holdout_divergence', 'success_regression_confirmed']);
  assert.deepEqual(codes('review'), ['holdout_overused', 'ledger_case_missing', 'regression_not_confirmed_after_adjustment', 'regression_not_confirmed_after_adjustment']);
  assert.deepEqual(report.ci.ledgerReopened, ['lg-004']);
  assert.deepEqual(report.ci.ledgerMissing, ['lg-005']);

  const tray = report.tasks.find((x) => x.id === 'tray-sort');
  assert.equal(tray.required, true);
  assert.equal(tray.naive.confirmed, true);
  assert.equal(tray.adjusted.confirmed, false);
  assert.equal(tray.naiveVerdict, 'BLOCK');
  assert.equal(tray.verdict, 'REVIEW');
  assert.ok(tray.adjusted.tCritical > tray.naive.tCritical * 3);
  assert.ok(tray.naive.ci95Pp.high < 0 && tray.adjusted.ci95Pp.high > 0);
  assert.ok(tray.reasons.some((r) => r.code === 'regression_not_confirmed_after_adjustment'));

  const shelf = report.tasks.find((x) => x.id === 'shelf-reach');
  assert.equal(shelf.verdict, 'BLOCK');
  assert.equal(shelf.adjusted.confirmed, true);
  assert.equal(report.tasks.find((x) => x.id === 'pick-cube').verdict, 'PASS');
  assert.equal(report.ledger.cases.find((c) => c.caseId === 'lg-005').outcome, 'missing');
  assert.equal(report.ledger.cases.find((c) => c.caseId === 'lg-004').outcome, 'reopened');
});

test('release integrity: the same data without a search (K=1) keeps the tray-sort regression blocking', () => {
  const sub = RO.releaseIntegrity.demo();
  sub.search.candidatesEvaluated = 1;
  sub.search.selectedBy = 'human';
  const report = RO.releaseIntegrity.evaluate(sub);
  const s = report.summary;
  assert.equal(s.candidatesEvaluated, 1);
  assert.equal(s.adjustedAlpha, 0.05);
  const tray = report.tasks.find((x) => x.id === 'tray-sort');
  assert.equal(tray.naiveVerdict, 'BLOCK');
  assert.equal(tray.verdict, 'BLOCK');
  assert.equal(tray.adjusted.confirmed, true);
  assert.ok(tray.reasons.some((r) => r.code === 'success_regression_confirmed' && r.severity === 'block'));
  assert.ok(report.ci.taskVerdicts.find((t) => t.id === 'tray-sort').reasons.includes('success_regression_confirmed'));
});

test('release integrity: correction off flags unadjusted_for_search and blocks on the naive interval', () => {
  const sub = RO.releaseIntegrity.demo();
  sub.policy = Object.assign({}, RO.releaseIntegrity.DEFAULT_POLICY, { correction: 'none' });
  const report = RO.releaseIntegrity.evaluate(sub);
  assert.ok(report.reasons.some((r) => r.code === 'unadjusted_for_search' && r.severity === 'review'));
  assert.equal(report.summary.adjustedAlpha, 0.05);
  const tray = report.tasks.find((x) => x.id === 'tray-sort');
  assert.equal(tray.verdict, 'BLOCK');
  assert.equal(tray.adjusted.correctionApplied, false);
});

test('release integrity: clean submission passes with exit code 0', () => {
  const report = RO.releaseIntegrity.evaluate(cleanIntegritySubmission());
  assert.equal(report.verdict, 'PASS');
  assert.equal(report.ci.exitCode, 0);
  assert.equal(report.summary.evidenceSufficient, true);
  assert.equal(report.summary.ledgerCoveragePct, 100);
  assert.equal(report.summary.adjustedAlpha, 0.05);
  assert.equal(report.summary.blockingReasons, 0);
  assert.equal(report.summary.reviewReasons, 0);
  assert.ok(report.summary.generalizationGapPp < report.policy.maxGeneralizationGapPp);
  assert.ok(report.tasks.every((t) => t.verdict === 'PASS' && t.naiveVerdict === 'PASS'));
  assert.deepEqual(report.ci.blockingReasons, []);
  assert.deepEqual(report.ci.reviewReasons, []);
});

test('release integrity: ledger mismatch and empty ledger need review, not pass', () => {
  const mism = cleanIntegritySubmission();
  mism.ledgerResults[2].taskId = 'handover';
  const r1 = RO.releaseIntegrity.evaluate(mism);
  assert.equal(r1.verdict, 'REVIEW');
  assert.equal(r1.ci.exitCode, 2);
  assert.ok(r1.reasons.some((r) => r.code === 'ledger_case_mismatch' && r.caseId === 'lg-003'));
  assert.equal(r1.summary.ledgerCovered, 4);
  assert.deepEqual(r1.ci.ledgerMissing, ['lg-003']);

  const empty = cleanIntegritySubmission();
  empty.ledger.cases = [];
  empty.ledgerResults = [];
  const r2 = RO.releaseIntegrity.evaluate(empty);
  assert.equal(r2.verdict, 'REVIEW');
  assert.ok(r2.reasons.some((r) => r.code === 'ledger_empty'));
  assert.equal(r2.summary.ledgerCoveragePct, null);
  assert.equal(r2.summary.evidenceSufficient, false);
});

test('release integrity: a positive but lagging holdout is divergence review; a leaked search task is contamination block', () => {
  const lag = cleanIntegritySubmission();
  lag.tasks = [
    { id: 'pick-cube', split: 'search', required: true, weight: 3, pairedDeltasPp: [7.0, 7.4, 7.2, 7.6] },
    { id: 'handover', split: 'search', required: true, weight: 2, pairedDeltasPp: [6.3, 6.5, 6.7, 6.5] },
    { id: 'tray-sort', split: 'search', required: true, weight: 1, pairedDeltasPp: [0.0, 0.2, -0.1] },
    { id: 'shelf-reach', split: 'holdout', required: true, weight: 2, pairedDeltasPp: [0.2, 0.0, 0.4, 0.1] },
    { id: 'drawer-open', split: 'holdout', required: false, weight: 1, pairedDeltasPp: [0.1, 0.2, 0.0, 0.1] }
  ];
  const r = RO.releaseIntegrity.evaluate(lag);
  const div = r.reasons.find((x) => x.code === 'holdout_divergence');
  assert.ok(div, 'divergence should fire');
  assert.equal(div.severity, 'review');
  assert.ok(div.value.gapPp > 5 && div.value.holdoutWeightedDeltaPp > 0);
  assert.equal(r.verdict, 'REVIEW');
  assert.equal(r.ci.exitCode, 2);
  assert.equal(r.summary.evidenceSufficient, true);

  const leak = cleanIntegritySubmission();
  leak.search.trainTaskIds = ['shelf-reach'];
  leak.tasks = leak.tasks.map((t) => t.id === 'shelf-reach' ? Object.assign({}, t, { split: undefined }) : t);
  const r2 = RO.releaseIntegrity.evaluate(leak);
  assert.ok(r2.reasons.some((x) => x.code === 'holdout_contaminated' && x.severity === 'block'));
  assert.deepEqual(r2.summary.contaminatedTasks, ['shelf-reach']);
  assert.equal(r2.verdict, 'BLOCK');
});

test('release integrity: insufficient robots is evidence review; malformed submissions are rejected', () => {
  const few = cleanIntegritySubmission();
  few.tasks.find((t) => t.id === 'tray-sort').pairedDeltasPp = [-0.5, 0.2];
  const r = RO.releaseIntegrity.evaluate(few);
  assert.equal(r.verdict, 'REVIEW');
  assert.ok(r.reasons.some((x) => x.code === 'insufficient_cluster_evidence' && x.taskId === 'tray-sort'));
  assert.equal(r.summary.evidenceSufficient, false);

  const V = RO.releaseIntegrity.validateSubmission;
  assert.equal(V({ schema: 'wrong' }).error, 'invalid_release_integrity_schema');
  const noVer = RO.releaseIntegrity.demo(); noVer.candidate.version = '';
  assert.equal(V(noVer).error, 'invalid_candidate_manifest');
  const badLedger = RO.releaseIntegrity.demo(); badLedger.ledger.schema = 'nope';
  assert.equal(V(badLedger).error, 'invalid_regression_ledger');
  const dupCase = RO.releaseIntegrity.demo(); dupCase.ledger.cases[1].caseId = dupCase.ledger.cases[0].caseId;
  assert.equal(V(dupCase).error, 'invalid_or_duplicate_ledger_case_id');
  const unknown = RO.releaseIntegrity.demo(); unknown.ledgerResults.push({ caseId: 'lg-999', ran: true, passed: true });
  assert.equal(V(unknown).error, 'unknown_ledger_case');
  const dupRes = RO.releaseIntegrity.demo(); dupRes.ledgerResults.push(Object.assign({}, dupRes.ledgerResults[0]));
  assert.equal(V(dupRes).error, 'duplicate_ledger_case_result');
  const noTasks = RO.releaseIntegrity.demo(); noTasks.tasks = [];
  assert.equal(V(noTasks).error, 'invalid_or_empty_tasks');
  const dupTask = RO.releaseIntegrity.demo(); dupTask.tasks[1].id = dupTask.tasks[0].id;
  assert.equal(V(dupTask).error, 'invalid_or_duplicate_task_id');
  const badDelta = RO.releaseIntegrity.demo(); badDelta.tasks[0].pairedDeltasPp = [1, 'x'];
  assert.equal(V(badDelta).error, 'invalid_paired_deltas');
  const badK = RO.releaseIntegrity.demo(); badK.search.candidatesEvaluated = 0;
  assert.equal(V(badK).error, 'invalid_candidates_evaluated');
  assert.throws(() => RO.releaseIntegrity.evaluate({ schema: 'wrong' }), /invalid_release_integrity_schema/);
});

// ---------- budget & marginal-cost gate ----------

test('fleet gate: budget demo blocks on budget cap and cost-per-success regression', () => {
  const suite = RO.fleetGate.budgetDemo();
  assert.equal(RO.fleetGate.validateSuite(suite).ok, true);
  const report = RO.fleetGate.evaluate(suite);
  assert.equal(report.schema, 'robotpulse.fleet-gate-report.v1');
  assert.equal(report.verdict, 'BLOCK');
  assert.equal(report.ci.exitCode, 1);
  assert.equal(report.summary.evidenceSufficient, true);
  assert.equal(report.budget.maxUsd, 36);
  assert.equal(report.budget.maxCostPerSuccessDelta, 0.1);
  assert.equal(report.budget.maxMarginalCostPerPpUsd, 0.3);

  const c = report.summary.cost;
  assert.equal(c.available, true);
  assert.equal(c.currency, 'USD');
  assert.deepEqual(c.coverage, { runs: 80, runsWithCost: 80, pct: 100, complete: true });
  assert.equal(c.totals.baselineUsd, 30);
  assert.equal(c.totals.candidateUsd, 39.6);
  assert.equal(c.totals.costDeltaUsd, 9.6);
  assert.equal(c.totals.costDeltaPct, 32);
  assert.equal(c.totals.baselineSuccesses, 36);
  assert.equal(c.totals.candidateSuccesses, 40);
  assert.equal(c.totals.baselineCostPerSuccessUsd, 0.8333);
  assert.equal(c.totals.candidateCostPerSuccessUsd, 0.99);
  assert.equal(c.totals.costPerSuccessDeltaUsd, 0.1567);
  assert.equal(c.totals.costPerSuccessDeltaPct, 18.8);
  assert.equal(c.totals.baselineRobotMinutes, 24);
  assert.equal(c.totals.candidateRobotMinutes, 28);
  assert.equal(c.totals.baselineGpuMinutes, 60);
  assert.equal(c.totals.candidateGpuMinutes, 86);
  assert.equal(c.totals.successDeltaPp, 8);
  assert.equal(c.totals.marginalCostPerPpUsd, 1.2);
  assert.deepEqual(c.checks.map(x => [x.id, x.status]), [
    ['maxUsd', 'fail'], ['maxRobotMinutes', 'pass'], ['maxGpuMinutes', 'pass'], ['costPerSuccessDelta', 'fail'], ['marginalCost', 'review']
  ]);

  const codes = (sev) => report.reasons.filter(r => r.severity === sev).map(r => r.code + ':' + (r.taskId || 'suite')).sort();
  assert.deepEqual(codes('block'), ['budget_exceeded:suite', 'cost_per_success_regression:pick-cube']);
  assert.deepEqual(codes('review'), ['marginal_cost_empty:pick-cube', 'marginal_cost_exceeded:handover']);

  const budgetReason = report.reasons.find(r => r.code === 'budget_exceeded');
  assert.equal(budgetReason.taskId, undefined);
  assert.deepEqual(budgetReason.value, { metric: 'costUsd', spent: 39.6, limit: 36, overBy: 3.6 });

  const pick = report.tasks.find(t => t.id === 'pick-cube');
  assert.equal(pick.verdict, 'BLOCK');
  assert.equal(pick.cost.delta.costPerSuccessPct, 26);
  assert.equal(pick.cost.costPerSuccessPaired.n, 4);
  assert.equal(pick.cost.costPerSuccessPaired.ci95.low, 0.26);
  assert.equal(pick.cost.marginal.successDeltaPp, 0);
  assert.equal(pick.cost.marginal.costPerPpUsd, null);
  assert.equal(pick.cost.robots.length, 4);
  assert.equal(pick.cost.robots[0].costPerSuccessDeltaPct, 26);
  const cpsReason = pick.reasons.find(r => r.code === 'cost_per_success_regression');
  assert.equal(cpsReason.value.confirmed, true);
  assert.equal(cpsReason.value.thresholdPct, 10);
  assert.deepEqual(cpsReason.value.ci95Pct, { low: 26, high: 26 });
  const emptyReason = pick.reasons.find(r => r.code === 'marginal_cost_empty');
  assert.equal(emptyReason.severity, 'review');
  assert.equal(emptyReason.value.successDeltaPp, 0);
  assert.equal(emptyReason.value.costDeltaUsd, 2.6);

  const hand = report.tasks.find(t => t.id === 'handover');
  assert.equal(hand.verdict, 'REVIEW');
  assert.equal(hand.cost.delta.costPerSuccessPct, 8);
  assert.equal(hand.cost.marginal.successDeltaPp, 20);
  assert.equal(hand.cost.marginal.costDeltaUsd, 7);
  assert.equal(hand.cost.marginal.costPerPpUsd, 0.35);
  const capReason = hand.reasons.find(r => r.code === 'marginal_cost_exceeded');
  assert.deepEqual(capReason.value, { marginalCostPerPpUsd: 0.35, capUsd: 0.3, successDeltaPp: 20, costDeltaUsd: 7 });

  assert.equal(report.ci.cost.baselineUsd, 30);
  assert.equal(report.ci.cost.candidateUsd, 39.6);
  assert.equal(report.ci.cost.costDeltaPct, 32);
  assert.equal(report.ci.cost.candidateCostPerSuccessUsd, 0.99);
  assert.equal(report.ci.cost.costPerSuccessDeltaPct, 18.8);
  assert.equal(report.ci.cost.marginalCostPerPpUsd, 1.2);
  assert.equal(report.ci.cost.budgetConfigured, true);
  assert.equal(report.ci.cost.budgetExceeded, true);
  assert.equal(report.ci.taskVerdicts.find(t => t.id === 'pick-cube').costPerSuccessDeltaPct, 26);
  assert.equal(report.ci.taskVerdicts.find(t => t.id === 'handover').marginalCostPerPpUsd, 0.35);
});

test('fleet gate: equal-or-cheaper candidate cost passes; a non-required cost regression is only review', () => {
  const clean = RO.fleetGate.budgetDemo();
  clean.tasks.forEach(t => t.strata.forEach(s => s.candidate.forEach(r => {
    r.costUsd = s.baseline[0].costUsd; r.robotMinutes = s.baseline[0].robotMinutes; r.gpuMinutes = s.baseline[0].gpuMinutes;
  })));
  const report = RO.fleetGate.evaluate(clean);
  assert.equal(report.verdict, 'PASS');
  assert.equal(report.ci.exitCode, 0);
  assert.equal(report.summary.evidenceSufficient, true);
  assert.equal(report.summary.cost.totals.costPerSuccessDeltaPct, -10);
  assert.equal(report.summary.cost.totals.marginalCostPerPpUsd, 0);
  assert.equal(report.summary.cost.checks.find(x => x.id === 'costPerSuccessDelta').status, 'pass');
  assert.equal(report.summary.cost.checks.find(x => x.id === 'marginalCost').status, 'pass');
  assert.deepEqual(report.ci.blockingReasons, []);
  assert.deepEqual(report.ci.reviewReasons, []);

  const optional = RO.fleetGate.budgetDemo();
  optional.tasks[0].required = false;
  optional.budget = { maxUsd: 100 };
  const r2 = RO.fleetGate.evaluate(optional);
  const pick = r2.tasks.find(t => t.id === 'pick-cube');
  assert.equal(pick.verdict, 'REVIEW');
  assert.ok(pick.reasons.some(r => r.code === 'cost_per_success_regression' && r.severity === 'review'));
  assert.ok(pick.reasons.some(r => r.code === 'marginal_cost_empty'));
  assert.equal(r2.tasks.find(t => t.id === 'handover').verdict, 'PASS');
  assert.equal(r2.verdict, 'REVIEW');
  assert.equal(r2.ci.exitCode, 2);
});

test('fleet gate: cost metrics are reported without a budget, but no cost gate fires', () => {
  const suite = RO.fleetGate.budgetDemo();
  delete suite.budget;
  const report = RO.fleetGate.evaluate(suite);
  assert.equal(report.budget, null);
  assert.equal(report.summary.cost.available, true);
  assert.equal(report.summary.cost.budget, null);
  assert.deepEqual(report.summary.cost.checks, []);
  assert.equal(report.summary.cost.totals.candidateUsd, 39.6);
  assert.equal(report.summary.cost.totals.costPerSuccessDeltaPct, 18.8);
  assert.ok(report.tasks.every(t => t.verdict === 'PASS'));
  assert.equal(report.verdict, 'PASS');
  assert.equal(report.ci.exitCode, 0);
  assert.equal(report.ci.cost.budgetConfigured, false);
  assert.equal(report.ci.cost.budgetExceeded, false);
});

test('fleet gate: a budget without complete cost data cannot pass', () => {
  const noCost = RO.fleetGate.budgetDemo();
  noCost.tasks.forEach(t => t.strata.forEach(s => [...s.baseline, ...s.candidate].forEach(r => { delete r.costUsd; delete r.robotMinutes; delete r.gpuMinutes; })));
  const r1 = RO.fleetGate.evaluate(noCost);
  assert.equal(r1.summary.cost.available, false);
  assert.equal(r1.summary.cost.totals, null);
  assert.equal(r1.summary.evidenceSufficient, false);
  assert.equal(r1.verdict, 'REVIEW');
  assert.equal(r1.ci.exitCode, 2);
  assert.equal(r1.ci.cost, null);
  const missing = r1.reasons.find(r => r.code === 'cost_data_missing');
  assert.ok(missing && missing.evidence === true);
  assert.deepEqual(missing.value.metrics, ['costUsd', 'robotMinutes', 'gpuMinutes']);
  assert.deepEqual(r1.summary.cost.checks.map(x => [x.id, x.status]), [['maxUsd', 'unknown'], ['maxRobotMinutes', 'unknown'], ['maxGpuMinutes', 'unknown'], ['costPerSuccessDelta', 'unknown'], ['marginalCost', 'unknown']]);

  const partial = RO.fleetGate.budgetDemo();
  delete partial.tasks[0].strata[0].candidate[0].costUsd;
  const r2 = RO.fleetGate.evaluate(partial);
  assert.equal(r2.summary.cost.available, true);
  assert.equal(r2.summary.cost.coverage.runsWithCost, 79);
  assert.equal(r2.summary.cost.coverage.complete, false);
  assert.equal(r2.summary.evidenceSufficient, false);
  const inc = r2.reasons.find(r => r.code === 'cost_data_incomplete');
  assert.ok(inc && inc.evidence === true);
  assert.deepEqual(inc.value.metrics, ['costUsd']);
  assert.equal(r2.verdict, 'BLOCK');
  assert.equal(r2.ci.exitCode, 1);

  const robotShort = RO.fleetGate.budgetDemo();
  robotShort.tasks.forEach(t => t.strata.forEach(s => [...s.baseline, ...s.candidate].forEach(r => { delete r.robotMinutes; })));
  const r3 = RO.fleetGate.evaluate(robotShort);
  assert.deepEqual(r3.reasons.find(r => r.code === 'cost_data_missing').value.metrics, ['robotMinutes']);
  assert.equal(r3.summary.cost.checks.find(x => x.id === 'maxRobotMinutes').status, 'unknown');
  assert.equal(r3.verdict, 'BLOCK');
});

test('fleet gate: an exceeded robot-minute or GPU-minute cap also blocks on its own', () => {
  const suite = RO.fleetGate.budgetDemo();
  suite.budget = { maxRobotMinutes: 27.5, maxGpuMinutes: 80 };
  const report = RO.fleetGate.evaluate(suite);
  const exceeded = report.reasons.filter(r => r.code === 'budget_exceeded').map(r => r.value.metric).sort();
  assert.deepEqual(exceeded, ['gpuMinutes', 'robotMinutes']);
  assert.equal(report.verdict, 'BLOCK');
  assert.equal(report.ci.cost.budgetExceeded, true);
  assert.equal(report.summary.cost.checks.find(x => x.id === 'maxRobotMinutes').status, 'fail');
  assert.equal(report.summary.cost.checks.find(x => x.id === 'maxGpuMinutes').status, 'fail');
  // no cost regression gate anymore: only the caps plus flat-cost empty check
  assert.equal(report.budget.maxMarginalCostPerPpUsd, null);
  assert.ok(!report.tasks.find(t => t.id === 'handover').reasons.some(r => r.code === 'marginal_cost_exceeded'));
});

test('fleet gate: invalid budget policies and run cost fields are rejected', () => {
  const V = RO.fleetGate.validateSuite;
  const neg = RO.fleetGate.budgetDemo(); neg.budget.maxUsd = -1;
  assert.equal(V(neg).error, 'invalid_budget_policy');
  assert.equal(V(neg).field, 'maxUsd');
  const str = RO.fleetGate.budgetDemo(); str.budget.maxGpuMinutes = '80';
  assert.equal(V(str).error, 'invalid_budget_policy');
  assert.equal(V(str).field, 'maxGpuMinutes');
  const arr = RO.fleetGate.budgetDemo(); arr.budget = [1, 2];
  assert.equal(V(arr).error, 'invalid_budget_policy');
  const nanB = RO.fleetGate.budgetDemo(); nanB.budget.flatSuccessDeltaPp = NaN;
  assert.equal(V(nanB).error, 'invalid_budget_policy');
  const badCost = RO.fleetGate.budgetDemo(); badCost.tasks[0].strata[0].candidate[0].costUsd = -0.2;
  const v1 = V(badCost);
  assert.equal(v1.error, 'invalid_run_cost');
  assert.equal(v1.taskId, 'pick-cube');
  assert.equal(v1.field, 'costUsd');
  const badGpu = RO.fleetGate.budgetDemo(); badGpu.tasks[1].strata[2].baseline[3].gpuMinutes = '2';
  const v2 = V(badGpu);
  assert.equal(v2.error, 'invalid_run_cost');
  assert.equal(v2.taskId, 'handover');
  assert.equal(v2.field, 'gpuMinutes');
  assert.throws(() => RO.fleetGate.evaluate(badCost), /invalid_run_cost/);
});

test('changeover gate: cost and budget fields flow through the shared fleet statistics', () => {
  const suite = RO.changeoverGate.demo();
  const mapped = RO.changeoverGate.toFleetSuite(suite);
  assert.deepEqual(mapped.budget, suite.budget);
  assert.equal(mapped.budget.maxUsd, 8);
  const report = RO.changeoverGate.evaluate(suite);
  assert.equal(report.verdict, 'BLOCK');
  assert.equal(report.ci.exitCode, 1);
  const c = report.summary.cost;
  assert.equal(c.available, true);
  assert.equal(c.coverage.complete, true);
  assert.equal(c.budget.maxUsd, 8);
  assert.equal(c.totals.baselineUsd, 7.1019);
  assert.equal(c.totals.candidateUsd, 6.5355);
  assert.ok(c.totals.candidateUsd < c.totals.baselineUsd, 'a faster program also costs less');
  assert.equal(c.totals.costPerSuccessDeltaPct, -7.98);
  assert.equal(c.totals.baselineRobotMinutes, 2.367);
  assert.equal(c.totals.candidateRobotMinutes, 2.179);
  assert.equal(c.totals.gpuMinutesDelta, null);
  assert.equal(c.checks.find(x => x.id === 'maxUsd').status, 'pass');
  assert.equal(report.ci.cost.budgetExceeded, false);
  assert.equal(report.ci.cost.candidateUsd, 6.5355);
  assert.equal(report.steps.find(s => s.id === 'verify-torque').verdict, 'BLOCK');
  assert.equal(report.steps.filter(s => s.verdict === 'PASS').length, 2);
  assert.equal(report.steps.find(s => s.id === 'locate-part').cost.delta.costPerSuccessPct, -12.58);

  const pricey = RO.changeoverGate.demo();
  pricey.steps.forEach(step => step.strata.forEach(s => s.candidate.forEach(r => { r.costUsd = r.costUsd * 2; })));
  const r2 = RO.changeoverGate.evaluate(pricey);
  const locate = r2.steps.find(s => s.id === 'locate-part');
  assert.equal(locate.verdict, 'BLOCK');
  assert.ok(locate.reasons.some(r => r.code === 'cost_per_success_regression' && r.severity === 'block'));
  assert.equal(locate.cost.delta.costPerSuccessPct, 74.84);

  const badBudget = RO.changeoverGate.demo(); badBudget.budget.maxUsd = -5;
  assert.equal(RO.changeoverGate.validateSuite(badBudget).error, 'invalid_budget_policy');
  const badCost = RO.changeoverGate.demo(); badCost.steps[0].strata[0].baseline[0].costUsd = 'free';
  const v = RO.changeoverGate.validateSuite(badCost);
  assert.equal(v.error, 'invalid_run_cost');
  assert.equal(v.stepId, 'locate-part');
  assert.equal(v.field, 'costUsd');
});
