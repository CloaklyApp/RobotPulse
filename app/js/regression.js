/**
 * regression.js — 任务级回归门禁（阶段 2）
 * ------------------------------------------------------------
 * 固定任务场景，对 baseline 与 candidate 的逐次 rollout 汇总：
 * 成功率、人工干预率、完成时间、失败类型迁移、必需任务退化。
 * 输出 PASS / REVIEW / BLOCK，作为模型发版前的证据门禁。
 * 纯本地计算，不上传任何 rollout。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var DEFAULT_POLICY = {
    minRunsPerTask: 5,
    maxSuccessDrop: 0.02,
    maxRequiredTaskDrop: 0.05,
    maxInterventionIncrease: 0.05,
    maxDurationRegression: 0.10,
    blockOnNewCriticalFailure: true
  };

  function num(v, fallback) { return Number.isFinite(v) ? v : fallback; }
  function mean(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  function round(v) { return Math.round(v * 1000) / 1000; }
  function pct(v) { return round(v * 100); }

  function normalizeRuns(runs) {
    if (!Array.isArray(runs)) return [];
    return runs.map(function (r, i) {
      if (!r || typeof r !== 'object') return null;
      var success = typeof r.success === 'boolean' ? r.success : (r.success === 1 || r.success === 'true');
      return {
        id: String(r.id || ('run-' + (i + 1))),
        success: success,
        durationMs: num(r.durationMs, null),
        interventions: Math.max(0, num(r.interventions, 0)),
        failureType: r.failureType ? String(r.failureType) : (success ? null : 'unspecified')
      };
    }).filter(Boolean);
  }

  function validateSuite(suite) {
    if (!suite || suite.schema !== 'robotpulse.regression-suite.v1' || !Array.isArray(suite.tasks) || !suite.tasks.length) {
      return { ok: false, error: 'invalid_suite_schema' };
    }
    for (var i = 0; i < suite.tasks.length; i++) {
      var t = suite.tasks[i];
      if (!t || typeof t.id !== 'string' || !normalizeRuns(t.baseline).length || !normalizeRuns(t.candidate).length) {
        return { ok: false, error: 'invalid_task_runs', taskId: t && t.id };
      }
    }
    return { ok: true, taskCount: suite.tasks.length };
  }

  function summarizeRuns(runs) {
    var n = runs.length;
    var successes = runs.filter(function (r) { return r.success; }).length;
    var durations = runs.filter(function (r) { return r.durationMs != null; }).map(function (r) { return r.durationMs; });
    var failures = {};
    runs.forEach(function (r) {
      if (!r.success) failures[r.failureType || 'unspecified'] = (failures[r.failureType || 'unspecified'] || 0) + 1;
    });
    return {
      n: n,
      successRate: n ? successes / n : 0,
      interventionRate: n ? mean(runs.map(function (r) { return r.interventions > 0 ? 1 : 0; })) : 0,
      meanInterventions: mean(runs.map(function (r) { return r.interventions; })),
      meanDurationMs: durations.length ? mean(durations) : null,
      failureTypes: failures
    };
  }

  function evaluate(suite) {
    var v = validateSuite(suite);
    if (!v.ok) throw new Error(v.error);
    var policy = Object.assign({}, DEFAULT_POLICY, suite.policy || {});
    var reasons = [];
    var taskRows = [];
    var weightedBase = 0, weightedCand = 0, totalWeight = 0;

    suite.tasks.forEach(function (task) {
      var baseline = summarizeRuns(normalizeRuns(task.baseline));
      var candidate = summarizeRuns(normalizeRuns(task.candidate));
      var weight = Math.max(0, num(task.weight, 1));
      var required = !!task.required;
      var successDrop = baseline.successRate - candidate.successRate;
      var interventionIncrease = candidate.interventionRate - baseline.interventionRate;
      var durationRegression = baseline.meanDurationMs && candidate.meanDurationMs != null
        ? (candidate.meanDurationMs - baseline.meanDurationMs) / baseline.meanDurationMs : 0;
      var newCritical = [];
      Object.keys(candidate.failureTypes).forEach(function (type) {
        if (!baseline.failureTypes[type] && task.criticalFailureTypes && task.criticalFailureTypes.indexOf(type) >= 0) newCritical.push(type);
      });
      var migrated = [];
      Object.keys(baseline.failureTypes).forEach(function (type) {
        if (!candidate.failureTypes[type]) migrated.push({ type: type, state: 'resolved', delta: -(baseline.failureTypes[type] || 0) });
      });
      Object.keys(candidate.failureTypes).forEach(function (type) {
        if (baseline.failureTypes[type]) migrated.push({ type: type, state: 'changed', delta: (candidate.failureTypes[type] || 0) - (baseline.failureTypes[type] || 0) });
        else migrated.push({ type: type, state: 'new', delta: candidate.failureTypes[type] || 0 });
      });
      var taskReasons = [];
      if (baseline.n < policy.minRunsPerTask || candidate.n < policy.minRunsPerTask) {
        taskReasons.push({ code: 'small_sample', severity: 'review' });
      }
      if (successDrop > policy.maxSuccessDrop) taskReasons.push({ code: 'success_regression', severity: required ? 'block' : 'review', value: pct(successDrop) });
      if (required && successDrop > policy.maxRequiredTaskDrop) taskReasons.push({ code: 'required_task_regression', severity: 'block', value: pct(successDrop) });
      if (interventionIncrease > policy.maxInterventionIncrease) taskReasons.push({ code: 'intervention_regression', severity: 'review', value: pct(interventionIncrease) });
      if (durationRegression > policy.maxDurationRegression) taskReasons.push({ code: 'duration_regression', severity: 'review', value: pct(durationRegression) });
      if (newCritical.length && policy.blockOnNewCriticalFailure) taskReasons.push({ code: 'new_critical_failure', severity: 'block', value: newCritical });
      taskReasons.forEach(function (r) { reasons.push(Object.assign({ taskId: task.id }, r)); });
      weightedBase += baseline.successRate * weight;
      weightedCand += candidate.successRate * weight;
      totalWeight += weight;
      taskRows.push({
        id: task.id, name: task.name || task.id, required: required, weight: weight,
        baseline: baseline, candidate: candidate,
        delta: { successRate: pct(candidate.successRate - baseline.successRate), interventionRate: pct(interventionIncrease), durationMs: candidate.meanDurationMs != null && baseline.meanDurationMs != null ? Math.round(candidate.meanDurationMs - baseline.meanDurationMs) : null, durationPct: pct(durationRegression) },
        failureMigration: migrated,
        newCriticalFailures: newCritical,
        reasons: taskReasons
      });
    });

    var overall = {
      baselineSuccessRate: totalWeight ? weightedBase / totalWeight : 0,
      candidateSuccessRate: totalWeight ? weightedCand / totalWeight : 0,
      runs: taskRows.reduce(function (s, t) { return s + t.baseline.n + t.candidate.n; }, 0)
    };
    overall.successDelta = pct(overall.candidateSuccessRate - overall.baselineSuccessRate);
    var hasBlock = reasons.some(function (r) { return r.severity === 'block'; });
    var hasReview = reasons.some(function (r) { return r.severity === 'review'; });
    var verdict = hasBlock ? 'BLOCK' : (hasReview ? 'REVIEW' : 'PASS');
    var report = {
      schema: 'robotpulse.regression-report.v1',
      suiteId: suite.suiteId || 'local-suite',
      generatedAt: new Date().toISOString(),
      toolVersion: '0.3.0',
      policy: policy,
      verdict: verdict,
      summary: overall,
      reasons: reasons,
      tasks: taskRows,
      recommendation: hasBlock ? 'Do not ship. Fix the blocking task regressions and rerun the same suite.'
        : (hasReview ? 'Ship only after reviewing the flagged regressions or collecting more rollouts.' : 'Ship. No configured regression gate was crossed.'),
      recommendationZh: hasBlock ? '暂不发布。先修复阻断项，并用同一组任务重跑。'
        : (hasReview ? '先复核告警或补充 rollout，再决定是否发布。' : '允许发布。未越过任何已配置的回归门禁。')
    };
    // 与其余门禁同构的 CI 合约：退出码 0 / 2 / 1 = PASS / REVIEW / BLOCK
    report.ci = toCIContract(report);
    return report;
  }

  function toCIContract(report) {
    return {
      schema: 'robotpulse.regression-result.v1',
      suiteId: report.suiteId,
      verdict: report.verdict,
      exitCode: report.verdict === 'BLOCK' ? 1 : (report.verdict === 'REVIEW' ? 2 : 0),
      blockingReasons: report.reasons.filter(function (r) { return r.severity === 'block'; }),
      reviewReasons: report.reasons.filter(function (r) { return r.severity === 'review'; }),
      taskVerdicts: report.tasks.map(function (t) {
        return {
          id: t.id,
          verdict: t.reasons.some(function (r) { return r.severity === 'block'; }) ? 'BLOCK'
            : (t.reasons.length ? 'REVIEW' : 'PASS')
        };
      })
    };
  }

  function demo() {
    function runs(successes, durations, interventions, failure) {
      var out = [];
      for (var i = 0; i < successes.length; i++) out.push({ id: 'r' + (i + 1), success: successes[i], durationMs: durations[i], interventions: interventions[i] || 0, failureType: successes[i] ? null : (failure || 'timeout') });
      return out;
    }
    return {
      schema: 'robotpulse.regression-suite.v1', suiteId: 'demo-pick-place-regression',
      policy: DEFAULT_POLICY,
      tasks: [
        { id: 'pick-cube', name: 'Pick cube', required: true, weight: 3, criticalFailureTypes: ['collision', 'dropped_object'],
          baseline: runs([1,1,1,1,0,1,1,1,1,1], [4100,4300,4200,4400,4600,4200,4300,4100,4400,4200], [0,0,0,0,1,0,0,0,0,0], 'timeout'),
          candidate: runs([1,1,1,1,1,1,1,1,1,1], [4000,4100,4200,4300,4200,4100,4000,4200,4300,4100], [0,0,0,0,0,0,0,0,0,0]) },
        { id: 'place-cup', name: 'Place cup', required: true, weight: 2, criticalFailureTypes: ['collision', 'dropped_object'],
          baseline: runs([1,1,1,0,1,1,1,1,1,1], [5000,5100,5200,5400,5000,5100,5200,5000,5100,5200], [0,0,0,1,0,0,0,0,0,0], 'timeout'),
          candidate: runs([1,1,1,1,1,1,1,1,0,1], [5100,5200,5300,5200,5100,5200,5300,5200,5400,5200], [0,0,0,0,0,0,0,0,0,1,0], 'timeout') },
        { id: 'drawer-open', name: 'Open drawer', required: false, weight: 1, criticalFailureTypes: ['collision'],
          baseline: runs([1,1,1,1,1,1,1,1,1,0], [6000,6100,6200,6000,6100,6200,6000,6100,6200,6400], [0,0,0,0,0,0,0,0,0,0], 'timeout'),
          candidate: runs([1,1,1,1,1,1,1,1,1,1], [5900,6000,6100,6000,5900,6000,6100,6000,5900,6000], [0,0,0,0,0,0,0,0,0,0]) },
        { id: 'handover', name: 'Hand over object', required: true, weight: 2, criticalFailureTypes: ['dropped_object'],
          baseline: runs([1,1,1,1,1,1,1,1,1,1], [4500,4600,4500,4700,4600,4500,4600,4700,4500,4600], [0,0,0,0,0,0,0,0,0,0]),
          candidate: runs([1,1,1,1,1,1,1,0,1,0], [4500,4600,4500,4700,4600,4500,4600,4800,4500,4800], [0,0,0,0,0,0,0,1,0,1], 'dropped_object') }
      ]
    };
  }

  RO.regression = { evaluate: evaluate, validateSuite: validateSuite, summarizeRuns: summarizeRuns, toCIContract: toCIContract, demo: demo, DEFAULT_POLICY: DEFAULT_POLICY };
})(typeof window !== 'undefined' ? window : globalThis);
