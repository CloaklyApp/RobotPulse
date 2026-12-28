/**
 * fleet-gate.js — Fleet Release Gate (phase 1)
 * ------------------------------------------------------------
 * Browser-local, cluster-aware release evidence for robot fleets.
 *
 * Input: robotpulse.fleet-regression-suite.v1
 * Output: robotpulse.fleet-gate-report.v1 + robotpulse.fleet-gate-result.v1
 *
 * Statistical boundary:
 * - Runs are first summarised per robot, then paired across baseline/candidate.
 * - Equal robot weighting prevents a single high-run robot from dominating.
 * - Confidence intervals use a two-sided Student t interval over paired robots.
 * - PASS means no configured gate was crossed; it is not proof of equivalence.
 *
 * Cost / budget boundary (optional fields):
 * - Each run may carry costUsd, robotMinutes and gpuMinutes. A suite may declare
 *   `budget` caps and thresholds; caps apply to the candidate's recorded runs.
 * - Cost per success = total cost of runs that report cost / successes among
 *   those runs. Marginal cost per +1pp = cost delta / success-rate delta in pp.
 * - When a budget is declared, missing or partial cost data is a REVIEW with
 *   insufficient evidence — never a silent PASS.
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var DEFAULT_POLICY = {
    minRobotsForEvidence: 3,
    minRunsPerRobot: 3,
    maxSuccessDrop: 0.02,
    maxRequiredTaskDrop: 0.05,
    maxInterventionIncrease: 0.05,
    maxDurationRegression: 0.10,
    blockOnNewCriticalFailure: true
  };

  // Budget thresholds (fractions/pp percentages). Hard caps are opt-in (null).
  var DEFAULT_BUDGET = {
    maxUsd: null,
    maxRobotMinutes: null,
    maxGpuMinutes: null,
    maxCostPerSuccessDelta: 0.10,      // +10% cost per success vs baseline
    flatSuccessDeltaPp: 0.5,           // |Δ success| within this band counts as flat
    minCostDeltaPctForEmpty: 1.0,      // cost/success up by >= this % while flat -> empty
    maxMarginalCostPerPpUsd: null      // opt-in cap on $ per +1pp success
  };
  var BUDGET_NUM_FIELDS = ['maxUsd', 'maxRobotMinutes', 'maxGpuMinutes', 'maxCostPerSuccessDelta', 'flatSuccessDeltaPp', 'minCostDeltaPctForEmpty', 'maxMarginalCostPerPpUsd'];
  var COST_FIELDS = ['costUsd', 'robotMinutes', 'gpuMinutes'];

  // Two-sided 95% critical values. df > 30 is approximated by 1.96.
  var T95 = {
    1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571,
    6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 10: 2.228,
    11: 2.201, 12: 2.179, 13: 2.160, 14: 2.145, 15: 2.131,
    16: 2.120, 17: 2.110, 18: 2.101, 19: 2.093, 20: 2.086,
    21: 2.080, 22: 2.074, 23: 2.069, 24: 2.064, 25: 2.060,
    26: 2.056, 27: 2.052, 28: 2.048, 29: 2.045, 30: 2.042
  };

  function num(v, fallback) { return Number.isFinite(v) ? v : fallback; }
  function round(v, digits) {
    if (!Number.isFinite(v)) return null;
    var p = Math.pow(10, digits == null ? 4 : digits);
    return Math.round(v * p) / p;
  }
  function pct(v) { return round(v * 100, 2); }
  function mean(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  function sumOf(a) { return a.reduce(function (s, x) { return s + x; }, 0); }
  function sd(a) {
    if (a.length < 2) return 0;
    var m = mean(a);
    return Math.sqrt(a.reduce(function (s, x) { return s + Math.pow(x - m, 2); }, 0) / (a.length - 1));
  }
  function tCritical(df) { return T95[df] || 1.96; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function escId(v) { return String(v == null ? '' : v).replace(/[^a-zA-Z0-9_.:-]+/g, '_'); }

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
        failureType: r.failureType ? String(r.failureType) : (success ? null : 'unspecified'),
        costUsd: r.costUsd == null ? null : num(r.costUsd, null),
        robotMinutes: r.robotMinutes == null ? null : num(r.robotMinutes, null),
        gpuMinutes: r.gpuMinutes == null ? null : num(r.gpuMinutes, null)
      };
    }).filter(Boolean);
  }

  function normalizeStrata(task) {
    var input = task.strata;
    if (Array.isArray(input)) {
      return input.map(function (s, i) {
        return {
          id: String(s && s.id || ('robot-' + (i + 1))),
          baseline: normalizeRuns(s && s.baseline),
          candidate: normalizeRuns(s && s.candidate)
        };
      });
    }
    if (input && typeof input === 'object') {
      return Object.keys(input).map(function (id) {
        return {
          id: String(id),
          baseline: normalizeRuns(input[id] && input[id].baseline),
          candidate: normalizeRuns(input[id] && input[id].candidate)
        };
      });
    }
    return [];
  }

  function rawStrata(task) {
    var input = task && task.strata;
    if (Array.isArray(input)) return input;
    if (input && typeof input === 'object') return Object.keys(input).map(function (k) { return input[k]; });
    return [];
  }

  function validateManifest(m, label) {
    return !!(m && typeof m === 'object' && typeof m.version === 'string' && m.version.trim());
  }

  // Returns the offending cost field name, or null when the run is valid.
  function validateRunCost(run) {
    if (!run || typeof run !== 'object') return null;
    for (var i = 0; i < COST_FIELDS.length; i++) {
      var f = COST_FIELDS[i];
      if (run[f] == null) continue;
      if (typeof run[f] !== 'number' || !Number.isFinite(run[f]) || run[f] < 0) return f;
    }
    return null;
  }

  function validateBudget(b) {
    if (b == null) return { ok: true };
    if (typeof b !== 'object' || Array.isArray(b)) return { ok: false, error: 'invalid_budget_policy' };
    for (var i = 0; i < BUDGET_NUM_FIELDS.length; i++) {
      var f = BUDGET_NUM_FIELDS[i];
      if (b[f] == null) continue;
      if (typeof b[f] !== 'number' || !Number.isFinite(b[f]) || b[f] < 0) {
        return { ok: false, error: 'invalid_budget_policy', field: f };
      }
    }
    return { ok: true };
  }

  function normalizeBudget(b) {
    if (b == null) return null;
    var out = Object.assign({}, DEFAULT_BUDGET, b);
    out.maxCostPerSuccessDelta = clamp(num(out.maxCostPerSuccessDelta, 0.10), 0, 100);
    out.flatSuccessDeltaPp = clamp(num(out.flatSuccessDeltaPp, 0.5), 0, 100);
    out.minCostDeltaPctForEmpty = clamp(num(out.minCostDeltaPctForEmpty, 1.0), 0, 100000);
    out.maxUsd = out.maxUsd == null ? null : Math.max(0, num(out.maxUsd, 0));
    out.maxRobotMinutes = out.maxRobotMinutes == null ? null : Math.max(0, num(out.maxRobotMinutes, 0));
    out.maxGpuMinutes = out.maxGpuMinutes == null ? null : Math.max(0, num(out.maxGpuMinutes, 0));
    out.maxMarginalCostPerPpUsd = out.maxMarginalCostPerPpUsd == null ? null : Math.max(0, num(out.maxMarginalCostPerPpUsd, 0));
    return out;
  }

  function validateSuite(suite) {
    if (!suite || suite.schema !== 'robotpulse.fleet-regression-suite.v1' || !Array.isArray(suite.tasks) || !suite.tasks.length) {
      return { ok: false, error: 'invalid_fleet_suite_schema' };
    }
    if (!suite.manifest || !validateManifest(suite.manifest.baseline, 'baseline') || !validateManifest(suite.manifest.candidate, 'candidate')) {
      return { ok: false, error: 'invalid_policy_manifest' };
    }
    var bv = validateBudget(suite.budget);
    if (!bv.ok) return bv;
    var ids = {};
    for (var i = 0; i < suite.tasks.length; i++) {
      var t = suite.tasks[i];
      if (!t || typeof t.id !== 'string' || !t.id || ids[t.id]) {
        return { ok: false, error: 'invalid_or_duplicate_task_id', taskId: t && t.id };
      }
      ids[t.id] = true;
      var strata = normalizeStrata(t);
      if (!strata.length || !strata.some(function (s) { return s.baseline.length && s.candidate.length; })) {
        return { ok: false, error: 'invalid_or_empty_strata', taskId: t.id };
      }
      var raw = rawStrata(t);
      for (var j = 0; j < raw.length; j++) {
        var sides = ['baseline', 'candidate'];
        for (var k = 0; k < sides.length; k++) {
          var runs = raw[j] && Array.isArray(raw[j][sides[k]]) ? raw[j][sides[k]] : [];
          for (var m = 0; m < runs.length; m++) {
            var bad = validateRunCost(runs[m]);
            if (bad) return { ok: false, error: 'invalid_run_cost', taskId: t.id, field: bad };
          }
        }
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

  // Cost aggregate over a set of normalised runs. Metrics use the runs that
  // report the field; coverage is tracked separately so partial data is flagged.
  function costOfRuns(runs) {
    var costRuns = runs.filter(function (r) { return r.costUsd != null; });
    var robotRuns = runs.filter(function (r) { return r.robotMinutes != null; });
    var gpuRuns = runs.filter(function (r) { return r.gpuMinutes != null; });
    var costUsd = costRuns.length ? sumOf(costRuns.map(function (r) { return r.costUsd; })) : null;
    var successesWithCost = costRuns.filter(function (r) { return r.success; }).length;
    return {
      runs: runs.length,
      runsWithCost: costRuns.length,
      successesWithCost: successesWithCost,
      totalUsd: costUsd,
      costPerRunUsd: costRuns.length ? costUsd / costRuns.length : null,
      costPerSuccessUsd: costRuns.length && successesWithCost > 0 ? costUsd / successesWithCost : null,
      runsWithRobotMinutes: robotRuns.length,
      robotMinutes: robotRuns.length ? sumOf(robotRuns.map(function (r) { return r.robotMinutes; })) : null,
      runsWithGpuMinutes: gpuRuns.length,
      gpuMinutes: gpuRuns.length ? sumOf(gpuRuns.map(function (r) { return r.gpuMinutes; })) : null
    };
  }

  function roundCostAgg(agg) {
    if (!agg) return null;
    return {
      runsWithCost: agg.runsWithCost,
      successesWithCost: agg.successesWithCost,
      totalUsd: agg.totalUsd == null ? null : round(agg.totalUsd, 4),
      costPerRunUsd: agg.costPerRunUsd == null ? null : round(agg.costPerRunUsd, 4),
      costPerSuccessUsd: agg.costPerSuccessUsd == null ? null : round(agg.costPerSuccessUsd, 4),
      runsWithRobotMinutes: agg.runsWithRobotMinutes,
      robotMinutes: agg.robotMinutes == null ? null : round(agg.robotMinutes, 3),
      runsWithGpuMinutes: agg.runsWithGpuMinutes,
      gpuMinutes: agg.gpuMinutes == null ? null : round(agg.gpuMinutes, 3)
    };
  }

  function buildTaskCost(baseAgg, candAgg, robotCosts, successDeltaPp) {
    var totalRuns = baseAgg.runs + candAgg.runs;
    var runsWithCost = baseAgg.runsWithCost + candAgg.runsWithCost;
    var coverage = {
      runs: totalRuns,
      runsWithCost: runsWithCost,
      pct: totalRuns ? round(runsWithCost / totalRuns * 100, 2) : 0,
      complete: totalRuns > 0 && runsWithCost === totalRuns
    };
    var bUsd = baseAgg.totalUsd, cUsd = candAgg.totalUsd;
    var bCps = baseAgg.costPerSuccessUsd, cCps = candAgg.costPerSuccessUsd;
    var bCpr = baseAgg.costPerRunUsd, cCpr = candAgg.costPerRunUsd;
    var rel = [];
    robotCosts.forEach(function (rc) {
      if (rc.baseline.costPerSuccessUsd != null && rc.baseline.costPerSuccessUsd > 0 &&
        rc.candidate.costPerSuccessUsd != null && rc.candidate.costPerSuccessUsd > 0) {
        rel.push((rc.candidate.costPerSuccessUsd - rc.baseline.costPerSuccessUsd) / rc.baseline.costPerSuccessUsd);
      }
    });
    var paired = pairedStats(rel);
    var deltaUsd = bUsd != null && cUsd != null ? cUsd - bUsd : null;
    var costPerPp = successDeltaPp > 0 && deltaUsd != null ? round(deltaUsd / successDeltaPp, 4) : null;
    return {
      available: runsWithCost > 0,
      coverage: coverage,
      baseline: roundCostAgg(baseAgg),
      candidate: roundCostAgg(candAgg),
      delta: {
        totalUsd: deltaUsd == null ? null : round(deltaUsd, 4),
        totalPct: deltaUsd != null && bUsd > 0 ? round(deltaUsd / bUsd * 100, 2) : null,
        costPerRunUsd: bCpr != null && cCpr != null ? round(cCpr - bCpr, 4) : null,
        costPerRunPct: bCpr != null && cCpr != null && bCpr > 0 ? round((cCpr - bCpr) / bCpr * 100, 2) : null,
        costPerSuccessUsd: bCps != null && cCps != null ? round(cCps - bCps, 4) : null,
        costPerSuccessPct: bCps != null && cCps != null && bCps > 0 ? round((cCps - bCps) / bCps * 100, 2) : null,
        robotMinutes: baseAgg.robotMinutes != null && candAgg.robotMinutes != null ? round(candAgg.robotMinutes - baseAgg.robotMinutes, 3) : null,
        gpuMinutes: baseAgg.gpuMinutes != null && candAgg.gpuMinutes != null ? round(candAgg.gpuMinutes - baseAgg.gpuMinutes, 3) : null
      },
      costPerSuccessPaired: paired,
      marginal: {
        successDeltaPp: round(successDeltaPp, 2),
        costDeltaUsd: deltaUsd == null ? null : round(deltaUsd, 4),
        costPerPpUsd: costPerPp
      },
      robots: robotCosts.map(function (rc) {
        return {
          robotId: rc.robotId,
          baseline: roundCostAgg(rc.baseline),
          candidate: roundCostAgg(rc.candidate),
          costPerSuccessDeltaPct: rc.baseline.costPerSuccessUsd != null && rc.baseline.costPerSuccessUsd > 0 && rc.candidate.costPerSuccessUsd != null
            ? round((rc.candidate.costPerSuccessUsd - rc.baseline.costPerSuccessUsd) / rc.baseline.costPerSuccessUsd * 100, 2) : null,
          costDeltaUsd: rc.baseline.totalUsd != null && rc.candidate.totalUsd != null ? round(rc.candidate.totalUsd - rc.baseline.totalUsd, 4) : null
        };
      })
    };
  }

  function pairedStats(values) {
    var n = values.length;
    var m = mean(values);
    var s = sd(values);
    var half = n > 1 ? tCritical(n - 1) * s / Math.sqrt(n) : null;
    return {
      n: n,
      mean: round(m, 6),
      sd: round(s, 6),
      ci95: half == null ? null : { low: round(m - half, 6), high: round(m + half, 6) },
      effectSize: n > 1 && s > 0.000001 ? round(m / s, 4) : null,
      effectSizeType: n > 1 ? 'paired_dz' : null
    };
  }

  function summarizeTask(task, policy, budget) {
    var strata = normalizeStrata(task);
    var paired = [];
    var missing = [];
    var rows = [];
    var allBase = [], allCand = [];
    var robotCosts = [];

    strata.forEach(function (s) {
      var b = summarizeRuns(s.baseline);
      var c = summarizeRuns(s.candidate);
      allBase = allBase.concat(s.baseline);
      allCand = allCand.concat(s.candidate);
      robotCosts.push({ robotId: s.id, baseline: costOfRuns(s.baseline), candidate: costOfRuns(s.candidate) });
      rows.push({
        robotId: s.id,
        baseline: b,
        candidate: c,
        delta: {
          successRate: pct(c.successRate - b.successRate),
          interventionRate: pct(c.interventionRate - b.interventionRate),
          durationMs: b.meanDurationMs != null && c.meanDurationMs != null ? Math.round(c.meanDurationMs - b.meanDurationMs) : null,
          durationPct: b.meanDurationMs ? pct((c.meanDurationMs - b.meanDurationMs) / b.meanDurationMs) : null
        }
      });
      if (!s.baseline.length || !s.candidate.length) { missing.push(s.id); return; }
      paired.push({
        robotId: s.id,
        successDelta: c.successRate - b.successRate,
        interventionDelta: c.interventionRate - b.interventionRate,
        durationPctDelta: b.meanDurationMs && c.meanDurationMs != null ? (c.meanDurationMs - b.meanDurationMs) / b.meanDurationMs : null
      });
    });

    var success = pairedStats(paired.map(function (p) { return p.successDelta; }));
    var intervention = pairedStats(paired.map(function (p) { return p.interventionDelta; }));
    var durationValues = paired.filter(function (p) { return p.durationPctDelta != null; }).map(function (p) { return p.durationPctDelta; });
    var duration = pairedStats(durationValues);
    var baselineRobots = rows.map(function (r) { return r.baseline.successRate; });
    var candidateRobots = rows.map(function (r) { return r.candidate.successRate; });
    var baselineRate = mean(baselineRobots);
    var candidateRate = mean(candidateRobots);
    var baseFailures = summarizeRuns(allBase).failureTypes;
    var candFailures = summarizeRuns(allCand).failureTypes;
    var newCritical = [];
    Object.keys(candFailures).forEach(function (type) {
      if (!baseFailures[type] && task.criticalFailureTypes && task.criticalFailureTypes.indexOf(type) >= 0) newCritical.push(type);
    });

    var lowRuns = rows.filter(function (r) {
      return r.baseline.n < policy.minRunsPerRobot || r.candidate.n < policy.minRunsPerRobot;
    }).map(function (r) { return r.robotId; });
    var evidence = {
      sufficient: paired.length >= policy.minRobotsForEvidence && lowRuns.length === 0 && missing.length === 0,
      pairedRobots: paired.length,
      declaredRobots: rows.length,
      minRobotsForEvidence: policy.minRobotsForEvidence,
      minRunsPerRobot: policy.minRunsPerRobot,
      lowRunRobots: lowRuns,
      unpairedRobots: missing
    };

    var taskCost = buildTaskCost(costOfRuns(allBase), costOfRuns(allCand), robotCosts, pct(candidateRate - baselineRate));

    var reasons = [];
    if (!evidence.sufficient) {
      reasons.push({ code: 'insufficient_cluster_evidence', severity: 'review', value: evidence });
    }
    if (newCritical.length && policy.blockOnNewCriticalFailure) {
      reasons.push({ code: 'new_critical_failure', severity: 'block', value: newCritical });
    }
    var successPointDrop = -success.mean;
    if (successPointDrop > policy.maxSuccessDrop) {
      var conclusive = success.ci95 && success.ci95.high < 0;
      reasons.push({
        code: conclusive ? 'success_regression_confirmed' : 'success_regression_uncertain',
        severity: conclusive ? (task.required ? 'block' : 'review') : 'review',
        value: pct(successPointDrop)
      });
    }
    if (task.required && successPointDrop > policy.maxRequiredTaskDrop && !reasons.some(function (r) { return r.code === 'success_regression_confirmed'; })) {
      reasons.push({ code: 'required_task_regression_uncertain', severity: 'review', value: pct(successPointDrop) });
    }
    if (intervention.mean > policy.maxInterventionIncrease) {
      var interventionConfirmed = intervention.ci95 && intervention.ci95.low > 0;
      reasons.push({
        code: interventionConfirmed ? 'intervention_regression_confirmed' : 'intervention_regression_uncertain',
        severity: interventionConfirmed ? (task.required ? 'block' : 'review') : 'review',
        value: pct(intervention.mean)
      });
    }
    if (duration.mean > policy.maxDurationRegression) {
      var durationConfirmed = duration.ci95 && duration.ci95.low > 0;
      reasons.push({
        code: durationConfirmed ? 'duration_regression_confirmed' : 'duration_regression_uncertain',
        severity: durationConfirmed ? 'review' : 'review',
        value: pct(duration.mean)
      });
    }

    // Cost / budget gates (only when a budget is declared and the task has cost data).
    if (budget && taskCost.available) {
      var cpsPct = taskCost.delta.costPerSuccessPct;
      if (cpsPct != null && cpsPct > budget.maxCostPerSuccessDelta * 100) {
        var costCi = taskCost.costPerSuccessPaired && taskCost.costPerSuccessPaired.ci95;
        var costConfirmed = !!(costCi && costCi.low > 0) && taskCost.costPerSuccessPaired.n >= policy.minRobotsForEvidence;
        reasons.push({
          code: 'cost_per_success_regression',
          severity: costConfirmed && task.required ? 'block' : 'review',
          value: {
            costPerSuccessDeltaPct: round(cpsPct, 2),
            thresholdPct: round(budget.maxCostPerSuccessDelta * 100, 2),
            confirmed: costConfirmed,
            ci95Pct: costCi ? { low: round(costCi.low * 100, 2), high: round(costCi.high * 100, 2) } : null,
            pairedRobots: taskCost.costPerSuccessPaired ? taskCost.costPerSuccessPaired.n : 0
          }
        });
      }
      if (Math.abs(taskCost.marginal.successDeltaPp) <= budget.flatSuccessDeltaPp &&
        cpsPct != null && cpsPct > budget.minCostDeltaPctForEmpty) {
        reasons.push({
          code: 'marginal_cost_empty',
          severity: 'review',
          value: {
            successDeltaPp: taskCost.marginal.successDeltaPp,
            costDeltaUsd: taskCost.marginal.costDeltaUsd,
            costPerSuccessDeltaPct: round(cpsPct, 2),
            thresholdPct: budget.minCostDeltaPctForEmpty
          }
        });
      }
      if (budget.maxMarginalCostPerPpUsd != null && taskCost.marginal.costPerPpUsd != null &&
        taskCost.marginal.costPerPpUsd > budget.maxMarginalCostPerPpUsd) {
        reasons.push({
          code: 'marginal_cost_exceeded',
          severity: 'review',
          value: {
            marginalCostPerPpUsd: taskCost.marginal.costPerPpUsd,
            capUsd: budget.maxMarginalCostPerPpUsd,
            successDeltaPp: taskCost.marginal.successDeltaPp,
            costDeltaUsd: taskCost.marginal.costDeltaUsd
          }
        });
      }
    }

    var taskVerdict = reasons.some(function (r) { return r.severity === 'block'; }) ? 'BLOCK'
      : (reasons.length ? 'REVIEW' : 'PASS');
    return {
      id: task.id,
      name: task.name || task.id,
      required: !!task.required,
      weight: Math.max(0, num(task.weight, 1)),
      verdict: taskVerdict,
      evidence: evidence,
      baseline: {
        successRate: round(baselineRate, 6),
        successRatePct: pct(baselineRate),
        runs: allBase.length,
        aggregation: 'equal_robot_weighting'
      },
      candidate: {
        successRate: round(candidateRate, 6),
        successRatePct: pct(candidateRate),
        runs: allCand.length,
        aggregation: 'equal_robot_weighting'
      },
      delta: {
        successRate: round(candidateRate - baselineRate, 6),
        successRatePp: pct(candidateRate - baselineRate),
        successRatePaired: success,
        interventionRatePaired: intervention,
        durationPctPaired: duration
      },
      cost: taskCost,
      newCriticalFailures: newCritical,
      robots: rows,
      reasons: reasons
    };
  }

  function manifestDiff(manifest, fields) {
    var keys = Array.isArray(fields) && fields.length
      ? fields
      : ['version', 'modelHash', 'datasetHash', 'configHash', 'artifactUri'];
    var changed = [], missing = [];
    keys.forEach(function (k) {
      var b = manifest.baseline[k], c = manifest.candidate[k];
      if (b == null || c == null) missing.push(k);
      else if (String(b) !== String(c)) changed.push(k);
    });
    return { changed: changed, missing: missing };
  }

  // Suite-level cost totals + budget caps. Caps apply to the candidate's runs.
  function buildSuiteCost(suite, budget, weightedSuccessDeltaPp, taskReasons) {
    var allBase = [], allCand = [];
    suite.tasks.forEach(function (t) {
      normalizeStrata(t).forEach(function (s) {
        allBase = allBase.concat(s.baseline);
        allCand = allCand.concat(s.candidate);
      });
    });
    var baseAgg = costOfRuns(allBase);
    var candAgg = costOfRuns(allCand);
    var totalRuns = allBase.length + allCand.length;
    var runsWithCost = baseAgg.runsWithCost + candAgg.runsWithCost;
    var coverage = {
      runs: totalRuns,
      runsWithCost: runsWithCost,
      pct: totalRuns ? round(runsWithCost / totalRuns * 100, 2) : 0,
      complete: totalRuns > 0 && runsWithCost === totalRuns
    };
    var available = runsWithCost > 0;
    var bUsd = baseAgg.totalUsd, cUsd = candAgg.totalUsd;
    var bCps = baseAgg.costPerSuccessUsd, cCps = candAgg.costPerSuccessUsd;
    var deltaUsd = bUsd != null && cUsd != null ? cUsd - bUsd : null;
    var totals = available ? {
      baselineUsd: bUsd == null ? null : round(bUsd, 4),
      candidateUsd: cUsd == null ? null : round(cUsd, 4),
      costDeltaUsd: deltaUsd == null ? null : round(deltaUsd, 4),
      costDeltaPct: deltaUsd != null && bUsd > 0 ? round(deltaUsd / bUsd * 100, 2) : null,
      baselineSuccesses: baseAgg.successesWithCost,
      candidateSuccesses: candAgg.successesWithCost,
      baselineCostPerSuccessUsd: bCps == null ? null : round(bCps, 4),
      candidateCostPerSuccessUsd: cCps == null ? null : round(cCps, 4),
      costPerSuccessDeltaUsd: bCps != null && cCps != null ? round(cCps - bCps, 4) : null,
      costPerSuccessDeltaPct: bCps != null && cCps != null && bCps > 0 ? round((cCps - bCps) / bCps * 100, 2) : null,
      baselineRobotMinutes: baseAgg.robotMinutes == null ? null : round(baseAgg.robotMinutes, 3),
      candidateRobotMinutes: candAgg.robotMinutes == null ? null : round(candAgg.robotMinutes, 3),
      robotMinutesDelta: baseAgg.robotMinutes != null && candAgg.robotMinutes != null ? round(candAgg.robotMinutes - baseAgg.robotMinutes, 3) : null,
      baselineGpuMinutes: baseAgg.gpuMinutes == null ? null : round(baseAgg.gpuMinutes, 3),
      candidateGpuMinutes: candAgg.gpuMinutes == null ? null : round(candAgg.gpuMinutes, 3),
      gpuMinutesDelta: baseAgg.gpuMinutes != null && candAgg.gpuMinutes != null ? round(candAgg.gpuMinutes - baseAgg.gpuMinutes, 3) : null,
      successDeltaPp: round(weightedSuccessDeltaPp, 2),
      marginalCostPerPpUsd: deltaUsd != null && weightedSuccessDeltaPp > 0 ? round(deltaUsd / weightedSuccessDeltaPp, 4) : null
    } : null;

    var reasons = [];
    var checks = [];
    if (budget) {
      var missing = [], incomplete = [];
      if (runsWithCost === 0) missing.push('costUsd');
      else if (runsWithCost < totalRuns) incomplete.push('costUsd');
      var rmRuns = baseAgg.runsWithRobotMinutes + candAgg.runsWithRobotMinutes;
      if (budget.maxRobotMinutes != null) {
        if (rmRuns === 0) missing.push('robotMinutes');
        else if (rmRuns < totalRuns) incomplete.push('robotMinutes');
      }
      var gmRuns = baseAgg.runsWithGpuMinutes + candAgg.runsWithGpuMinutes;
      if (budget.maxGpuMinutes != null) {
        if (gmRuns === 0) missing.push('gpuMinutes');
        else if (gmRuns < totalRuns) incomplete.push('gpuMinutes');
      }
      if (missing.length) {
        reasons.push({ code: 'cost_data_missing', severity: 'review', evidence: true, value: { metrics: missing } });
      }
      if (incomplete.length) {
        reasons.push({ code: 'cost_data_incomplete', severity: 'review', evidence: true, value: { metrics: incomplete, coverage: coverage } });
      }

      if (budget.maxUsd != null) {
        var usdStatus = 'pass';
        if (cUsd == null) usdStatus = 'unknown';
        else if (cUsd > budget.maxUsd) {
          usdStatus = 'fail';
          reasons.push({ code: 'budget_exceeded', severity: 'block', value: { metric: 'costUsd', spent: round(cUsd, 4), limit: budget.maxUsd, overBy: round(cUsd - budget.maxUsd, 4) } });
        } else if (runsWithCost < totalRuns) usdStatus = 'incomplete';
        checks.push({ id: 'maxUsd', status: usdStatus, spent: cUsd == null ? null : round(cUsd, 4), limit: budget.maxUsd, unit: 'USD' });
      }
      if (budget.maxRobotMinutes != null) {
        var rm = candAgg.robotMinutes;
        var rmStatus = 'pass';
        if (rm == null) rmStatus = 'unknown';
        else if (rm > budget.maxRobotMinutes) {
          rmStatus = 'fail';
          reasons.push({ code: 'budget_exceeded', severity: 'block', value: { metric: 'robotMinutes', spent: round(rm, 3), limit: budget.maxRobotMinutes, overBy: round(rm - budget.maxRobotMinutes, 3) } });
        } else if (rmRuns < totalRuns) rmStatus = 'incomplete';
        checks.push({ id: 'maxRobotMinutes', status: rmStatus, spent: rm == null ? null : round(rm, 3), limit: budget.maxRobotMinutes, unit: 'min' });
      }
      if (budget.maxGpuMinutes != null) {
        var gm = candAgg.gpuMinutes;
        var gmStatus = 'pass';
        if (gm == null) gmStatus = 'unknown';
        else if (gm > budget.maxGpuMinutes) {
          gmStatus = 'fail';
          reasons.push({ code: 'budget_exceeded', severity: 'block', value: { metric: 'gpuMinutes', spent: round(gm, 3), limit: budget.maxGpuMinutes, overBy: round(gm - budget.maxGpuMinutes, 3) } });
        } else if (gmRuns < totalRuns) gmStatus = 'incomplete';
        checks.push({ id: 'maxGpuMinutes', status: gmStatus, spent: gm == null ? null : round(gm, 3), limit: budget.maxGpuMinutes, unit: 'min' });
      }

      var cpsHits = taskReasons.filter(function (r) { return r.code === 'cost_per_success_regression'; });
      var emptyHits = taskReasons.filter(function (r) { return r.code === 'marginal_cost_empty'; });
      var capHits = taskReasons.filter(function (r) { return r.code === 'marginal_cost_exceeded'; });
      checks.push({
        id: 'costPerSuccessDelta',
        status: !available ? 'unknown' : (cpsHits.length ? (cpsHits.some(function (r) { return r.severity === 'block'; }) ? 'fail' : 'review') : 'pass'),
        thresholdPct: round(budget.maxCostPerSuccessDelta * 100, 2),
        tasks: cpsHits.map(function (r) { return r.taskId; })
      });
      checks.push({
        id: 'marginalCost',
        status: !available ? 'unknown' : ((emptyHits.length || capHits.length) ? 'review' : 'pass'),
        emptyTasks: emptyHits.map(function (r) { return r.taskId; }),
        exceededTasks: capHits.map(function (r) { return r.taskId; }),
        capUsd: budget.maxMarginalCostPerPpUsd,
        flatSuccessDeltaPp: budget.flatSuccessDeltaPp,
        minCostDeltaPctForEmpty: budget.minCostDeltaPctForEmpty
      });
    }

    return {
      cost: { available: available, currency: 'USD', coverage: coverage, budget: budget, totals: totals, checks: checks },
      reasons: reasons
    };
  }

  function costCIContract(report) {
    var c = report.summary && report.summary.cost;
    if (!c || !c.available || !c.totals) return null;
    var t = c.totals;
    return {
      baselineUsd: t.baselineUsd,
      candidateUsd: t.candidateUsd,
      costDeltaPct: t.costDeltaPct,
      candidateCostPerSuccessUsd: t.candidateCostPerSuccessUsd,
      costPerSuccessDeltaPct: t.costPerSuccessDeltaPct,
      marginalCostPerPpUsd: t.marginalCostPerPpUsd,
      budgetConfigured: !!c.budget,
      budgetExceeded: report.reasons.some(function (r) { return r.code === 'budget_exceeded'; })
    };
  }

  function evaluate(suite) {
    var v = validateSuite(suite);
    if (!v.ok) throw new Error(v.error);
    var policy = Object.assign({}, DEFAULT_POLICY, suite.policy || {});
    policy.minRobotsForEvidence = Math.max(2, Math.floor(num(policy.minRobotsForEvidence, 3)));
    policy.minRunsPerRobot = Math.max(1, Math.floor(num(policy.minRunsPerRobot, 3)));
    policy.maxSuccessDrop = clamp(num(policy.maxSuccessDrop, 0.02), 0, 1);
    policy.maxRequiredTaskDrop = clamp(num(policy.maxRequiredTaskDrop, 0.05), 0, 1);
    policy.maxInterventionIncrease = clamp(num(policy.maxInterventionIncrease, 0.05), 0, 1);
    policy.maxDurationRegression = clamp(num(policy.maxDurationRegression, 0.10), 0, 10);
    var budget = normalizeBudget(suite.budget);

    var tasks = suite.tasks.map(function (task) { return summarizeTask(task, policy, budget); });
    var taskReasons = [];
    tasks.forEach(function (task) {
      task.reasons.forEach(function (r) { taskReasons.push(Object.assign({ taskId: task.id }, r)); });
    });
    var weightedBase = 0, weightedCand = 0, totalWeight = 0;
    tasks.forEach(function (task) {
      weightedBase += task.baseline.successRate * task.weight;
      weightedCand += task.candidate.successRate * task.weight;
      totalWeight += task.weight;
    });
    var weightedSuccessDelta = totalWeight ? (weightedCand - weightedBase) / totalWeight : 0;
    var suiteCost = buildSuiteCost(suite, budget, weightedSuccessDelta * 100, taskReasons);
    var reasons = suiteCost.reasons.concat(taskReasons);
    var verdict = reasons.some(function (r) { return r.severity === 'block'; }) ? 'BLOCK'
      : (reasons.length ? 'REVIEW' : 'PASS');
    var report = {
      schema: 'robotpulse.fleet-gate-report.v1',
      suiteId: String(suite.suiteId || 'local-fleet-suite'),
      experiment: suite.experiment || null,
      generatedAt: new Date().toISOString(),
      toolVersion: '0.4.0',
      statisticalMethod: {
        clustering: 'robot',
        pairing: 'baseline_candidate_by_robot',
        weighting: 'equal_robot_within_task',
        confidenceInterval: 'two_sided_95pct_student_t',
        effectSize: 'paired_cohens_dz',
        caveat: 'PASS means no configured gate was crossed; it is not proof of equivalence.'
      },
      manifest: suite.manifest,
      manifestDiff: manifestDiff(suite.manifest, suite.manifestFields),
      policy: policy,
      budget: budget,
      verdict: verdict,
      summary: {
        baselineSuccessRate: totalWeight ? round(weightedBase / totalWeight, 6) : 0,
        candidateSuccessRate: totalWeight ? round(weightedCand / totalWeight, 6) : 0,
        successDelta: totalWeight ? round((weightedCand - weightedBase) / totalWeight, 6) : 0,
        tasks: tasks.length,
        robots: Math.max.apply(null, tasks.map(function (t) { return t.evidence.declaredRobots; }).concat([0])),
        runs: tasks.reduce(function (s, t) { return s + t.baseline.runs + t.candidate.runs; }, 0),
        evidenceSufficient: tasks.every(function (t) { return t.evidence.sufficient; }) && !suiteCost.reasons.some(function (r) { return r.evidence; }),
        cost: suiteCost.cost
      },
      reasons: reasons,
      tasks: tasks,
      recommendation: verdict === 'BLOCK'
        ? 'Do not ship. Resolve confirmed or critical fleet regressions and budget overruns, then rerun the same suite.'
        : (verdict === 'REVIEW'
          ? 'Hold for review. Evidence is insufficient, a regression signal is not yet conclusive, or cost moved without a gain.'
          : 'Release gate passed. No configured regression or budget threshold was crossed.'),
      recommendationZh: verdict === 'BLOCK'
        ? '暂不发布。先处理已确认或致命的机队退化与预算超限，再用同一套任务重跑。'
        : (verdict === 'REVIEW'
          ? '暂缓发布并复核：要么证据不足，要么退化信号尚不能确认，或成本上涨却没有换来提升。'
          : '发布门禁通过。未越过任何已配置的退化或预算阈值。')
    };
    report.ci = toCIContract(report);
    return report;
  }

  function toCIContract(report) {
    return {
      schema: 'robotpulse.fleet-gate-result.v1',
      suiteId: report.suiteId,
      baselineVersion: report.manifest.baseline.version,
      candidateVersion: report.manifest.candidate.version,
      verdict: report.verdict,
      exitCode: report.verdict === 'BLOCK' ? 1 : (report.verdict === 'REVIEW' ? 2 : 0),
      evidenceSufficient: report.summary.evidenceSufficient,
      cost: costCIContract(report),
      blockingReasons: report.reasons.filter(function (r) { return r.severity === 'block'; }),
      reviewReasons: report.reasons.filter(function (r) { return r.severity === 'review'; }),
      taskVerdicts: report.tasks.map(function (t) {
        return {
          id: t.id, verdict: t.verdict,
          costPerSuccessDeltaPct: t.cost ? t.cost.delta.costPerSuccessPct : null,
          marginalCostPerPpUsd: t.cost ? t.cost.marginal.costPerPpUsd : null
        };
      })
    };
  }

  function demo() {
    function runs(successes, durations, interventions, failure, cost) {
      return successes.map(function (ok, i) {
        return {
          id: 'r' + (i + 1), success: ok,
          durationMs: durations[i], interventions: interventions[i] || 0,
          failureType: ok ? null : (failure || 'timeout'),
          costUsd: cost.costUsd, robotMinutes: cost.robotMinutes, gpuMinutes: cost.gpuMinutes
        };
      });
    }
    function strata(baseOk, candOk, baseMs, candMs, failure) {
      return ['robot-01', 'robot-02', 'robot-03', 'robot-04'].map(function (id, i) {
        return {
          id: id,
          baseline: runs(baseOk, baseMs, [0, 0, 0, 0, 0], null, { costUsd: 0.40, robotMinutes: 0.07, gpuMinutes: 1.0 }),
          candidate: runs(candOk, candMs, failure ? [0, 0, 0, 1, 1] : [0, 0, 0, 0, 0], failure, { costUsd: 0.52, robotMinutes: 0.07, gpuMinutes: 1.8 })
        };
      });
    }
    return {
      schema: 'robotpulse.fleet-regression-suite.v1',
      suiteId: 'fleet-pick-place-v3',
      experiment: { id: 'exp-2026-12-23-01', name: 'Pick-place policy v3 canary', hypothesis: 'v3 does not regress required tasks across four robots.' },
      manifest: {
        baseline: { version: 'v2.4.1', modelHash: 'sha256:baseline-demo', datasetHash: 'dataset:pick-place-2026q4', configHash: 'cfg:base-17', artifactUri: 'local://policies/v2.4.1' },
        candidate: { version: 'v3.0.0-rc2', modelHash: 'sha256:candidate-demo', datasetHash: 'dataset:pick-place-2026q4', configHash: 'cfg:candidate-18', artifactUri: 'local://policies/v3.0.0-rc2' }
      },
      policy: DEFAULT_POLICY,
      budget: { maxUsd: 24, maxRobotMinutes: 4, maxGpuMinutes: 80 },
      tasks: [
        {
          id: 'pick-cube', name: 'Pick cube', required: true, weight: 3,
          criticalFailureTypes: ['collision', 'dropped_object'],
          strata: strata([1,1,1,1,1], [1,1,1,1,1], [4100,4200,4300,4200,4100], [4000,4100,4200,4100,4000])
        },
        {
          id: 'handover', name: 'Hand over object', required: true, weight: 2,
          criticalFailureTypes: ['collision', 'dropped_object'],
          strata: strata([1,1,1,1,1], [1,1,1,0,1], [4500,4600,4500,4700,4600], [4500,4600,4500,4800,4700], 'dropped_object')
        }
      ]
    };
  }

  // Built-in demo for the budget & marginal-cost gate:
  // - pick-cube: success flat at 100%, cost per run +26% -> cost per success regression (BLOCK) + empty marginal cost (REVIEW)
  // - handover: success 80% -> 100% (+20pp), cost +$7.00 -> $0.35 per +1pp vs $0.30 cap (REVIEW)
  // - candidate spend $39.60 vs $36.00 budget -> budget_exceeded (BLOCK)
  function budgetDemo() {
    function mk(ok, costUsd, robotMinutes, gpuMinutes, failure) {
      return { id: 'r', success: ok, durationMs: 4200, interventions: 0, retries: 0, failureType: ok ? null : (failure || 'timeout'), costUsd: costUsd, robotMinutes: robotMinutes, gpuMinutes: gpuMinutes };
    }
    function runs(pattern, costUsd, robotMinutes, gpuMinutes, failure) {
      return pattern.map(function (ok, i) {
        return Object.assign(mk(!!ok, costUsd, robotMinutes, gpuMinutes, failure), { id: 'r' + (i + 1) });
      });
    }
    var robots = ['robot-01', 'robot-02', 'robot-03', 'robot-04'];
    var pickCube = {
      id: 'pick-cube', name: 'Pick cube', required: true, weight: 3,
      criticalFailureTypes: ['collision', 'dropped_object'],
      strata: robots.map(function (id) {
        return {
          id: id,
          baseline: runs([1,1,1,1,1], 0.50, 0.40, 1.00),
          candidate: runs([1,1,1,1,1], 0.63, 0.40, 1.80)
        };
      })
    };
    var handover = {
      id: 'handover', name: 'Hand over object', required: true, weight: 2,
      criticalFailureTypes: ['collision', 'dropped_object'],
      strata: robots.map(function (id) {
        return {
          id: id,
          baseline: runs([1,1,1,1,0], 1.00, 0.80, 2.00, 'timeout'),
          candidate: runs([1,1,1,1,1], 1.35, 1.00, 2.50)
        };
      })
    };
    return {
      schema: 'robotpulse.fleet-regression-suite.v1',
      suiteId: 'fleet-budget-v3',
      experiment: { id: 'exp-2026-12-26-02', name: 'Policy v3 budget & marginal-cost gate', hypothesis: 'v3 improves handover success without exceeding the evaluation budget or paying more for flat tasks.' },
      manifest: {
        baseline: { version: 'v2.4.1', modelHash: 'sha256:baseline-demo', datasetHash: 'dataset:pick-place-2026q4', configHash: 'cfg:base-17', artifactUri: 'local://policies/v2.4.1' },
        candidate: { version: 'v3.0.0-rc3', modelHash: 'sha256:candidate-cost-demo', datasetHash: 'dataset:pick-place-2026q4', configHash: 'cfg:candidate-19', artifactUri: 'local://policies/v3.0.0-rc3' }
      },
      policy: DEFAULT_POLICY,
      budget: {
        maxUsd: 36,
        maxRobotMinutes: 40,
        maxGpuMinutes: 100,
        maxCostPerSuccessDelta: 0.10,
        flatSuccessDeltaPp: 0.5,
        minCostDeltaPctForEmpty: 1.0,
        maxMarginalCostPerPpUsd: 0.30
      },
      tasks: [pickCube, handover]
    };
  }

  RO.fleetGate = {
    evaluate: evaluate,
    validateSuite: validateSuite,
    validateRunCost: validateRunCost,
    validateBudget: validateBudget,
    normalizeBudget: normalizeBudget,
    toCIContract: toCIContract,
    costCIContract: costCIContract,
    costOfRuns: costOfRuns,
    summarizeRuns: summarizeRuns,
    pairedStats: pairedStats,
    demo: demo,
    budgetDemo: budgetDemo,
    DEFAULT_POLICY: DEFAULT_POLICY,
    DEFAULT_BUDGET: DEFAULT_BUDGET
  };
})(typeof window !== 'undefined' ? window : globalThis);
