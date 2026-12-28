/**
 * changeover-gate.js — Changeover Release Gate (Code-as-Policy template)
 * ------------------------------------------------------------
 * Browser-local regression gate for line changeovers.
 *
 * Input: robotpulse.changeover-regression-suite.v1
 * Output: robotpulse.changeover-gate-report.v1 + robotpulse.changeover-gate-result.v1
 *
 * Scope boundary:
 * - This module does NOT author, run or host skill programs, and never touches a
 *   PLC or the line. It compares two skill-program manifests from recorded
 *   rollout outcomes and returns a release decision.
 * - Statistics are delegated to RO.fleetGate: runs are summarised per station,
 *   paired across baseline/candidate, weighted equally by station, and gated
 *   with 95% Student-t intervals plus a critical-failure override.
 * - First-pass yield (success with zero retries/interventions) is reported
 *   alongside the gate; it is diagnostic evidence, not an extra hidden gate.
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var SCHEMA = 'robotpulse.changeover-regression-suite.v1';
  var REPORT_SCHEMA = 'robotpulse.changeover-gate-report.v1';
  var CI_SCHEMA = 'robotpulse.changeover-gate-result.v1';
  var MANIFEST_FIELDS = ['version', 'programHash', 'fixtureHash', 'configHash', 'artifactUri'];

  function fg() {
    if (!RO.fleetGate) throw new Error('fleet_gate_required');
    return RO.fleetGate;
  }
  function num(v, fallback) { return Number.isFinite(v) ? v : fallback; }
  function round(v, digits) {
    if (!Number.isFinite(v)) return null;
    var p = Math.pow(10, digits == null ? 4 : digits);
    return Math.round(v * p) / p;
  }
  function pct(v) { return round(v * 100, 2); }
  function mean(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }

  function validManifest(m) {
    return !!(m && typeof m === 'object' && typeof m.version === 'string' && m.version.trim());
  }

  function strataList(step) {
    if (!step || !step.strata) return [];
    if (Array.isArray(step.strata)) return step.strata;
    if (typeof step.strata === 'object') {
      return Object.keys(step.strata).map(function (id) {
        return Object.assign({ id: id }, step.strata[id] || {});
      });
    }
    return [];
  }
  function runsOf(v) { return Array.isArray(v) ? v : []; }

  function validateSuite(suite) {
    if (!suite || suite.schema !== SCHEMA || !Array.isArray(suite.steps) || !suite.steps.length) {
      return { ok: false, error: 'invalid_changeover_suite_schema' };
    }
    if (!suite.manifest || !validManifest(suite.manifest.baseline) || !validManifest(suite.manifest.candidate)) {
      return { ok: false, error: 'invalid_skill_manifest' };
    }
    var bv = fg().validateBudget(suite.budget);
    if (!bv.ok) return bv;
    var ids = {};
    for (var i = 0; i < suite.steps.length; i++) {
      var step = suite.steps[i];
      if (!step || typeof step.id !== 'string' || !step.id || ids[step.id]) {
        return { ok: false, error: 'invalid_or_duplicate_step_id', stepId: step && step.id };
      }
      ids[step.id] = true;
      var strata = strataList(step);
      if (!strata.length || !strata.some(function (s) { return runsOf(s.baseline).length && runsOf(s.candidate).length; })) {
        return { ok: false, error: 'invalid_or_empty_step_strata', stepId: step.id };
      }
      var sides = ['baseline', 'candidate'];
      for (var j = 0; j < strata.length; j++) {
        for (var k = 0; k < sides.length; k++) {
          var runs = runsOf(strata[j] && strata[j][sides[k]]);
          for (var m = 0; m < runs.length; m++) {
            var bad = fg().validateRunCost(runs[m]);
            if (bad) return { ok: false, error: 'invalid_run_cost', stepId: step.id, field: bad };
          }
        }
      }
    }
    return { ok: true, stepCount: suite.steps.length };
  }

  // Re-shape a changeover suite into the fleet-gate suite contract so both
  // share one statistical implementation. Steps become tasks, stations become strata.
  function toFleetSuite(suite) {
    var co = suite.changeover || {};
    var line = suite.line || {};
    return {
      schema: 'robotpulse.fleet-regression-suite.v1',
      suiteId: String(suite.suiteId || 'local-changeover-suite'),
      experiment: suite.experiment || {
        id: co.id || line.id || suite.suiteId || 'changeover',
        name: 'Changeover ' + (co.fromProduct || 'previous') + ' → ' + (co.toProduct || 'candidate'),
        hypothesis: 'The candidate skill program does not regress required steps across stations.'
      },
      manifest: suite.manifest,
      manifestFields: MANIFEST_FIELDS,
      policy: suite.policy || {},
      budget: suite.budget,
      tasks: suite.steps.map(function (step) {
        return {
          id: step.id,
          name: step.name || step.id,
          required: !!step.required,
          weight: step.weight,
          criticalFailureTypes: step.criticalFailureTypes,
          strata: step.strata
        };
      })
    };
  }

  function isFirstPass(run) {
    if (!run || typeof run !== 'object') return false;
    if (typeof run.firstPass === 'boolean') return run.firstPass;
    var success = typeof run.success === 'boolean' ? run.success : (run.success === 1 || run.success === 'true');
    if (!success) return false;
    return !(Number(run.retries) > 0) && !(Number(run.interventions) > 0);
  }

  // Station-equal first-pass yield per step, paired across stations.
  function stepFirstPass(step) {
    var rows = [], paired = [];
    strataList(step).forEach(function (s) {
      var b = runsOf(s.baseline), c = runsOf(s.candidate);
      var bp = b.length ? b.filter(isFirstPass).length / b.length : null;
      var cp = c.length ? c.filter(isFirstPass).length / c.length : null;
      rows.push({ stationId: String(s.id || ''), fixture: s.fixture || null, baseline: bp, candidate: cp });
      if (bp != null && cp != null) paired.push(cp - bp);
    });
    var bVals = rows.map(function (r) { return r.baseline; }).filter(function (v) { return v != null; });
    var cVals = rows.map(function (r) { return r.candidate; }).filter(function (v) { return v != null; });
    var stat = fg().pairedStats(paired);
    return {
      baselineRate: round(mean(bVals), 6),
      candidateRate: round(mean(cVals), 6),
      deltaPp: pct(mean(cVals) - mean(bVals)),
      paired: stat,
      stations: rows
    };
  }

  function evaluate(suite) {
    var v = validateSuite(suite);
    if (!v.ok) throw new Error(v.error);

    var report = fg().evaluate(toFleetSuite(suite));

    report.schema = REPORT_SCHEMA;
    report.template = 'changeover-release-gate';
    report.line = suite.line || null;
    report.changeover = suite.changeover || null;
    report.statisticalMethod.clustering = 'station';
    report.statisticalMethod.pairing = 'baseline_candidate_by_station';
    report.statisticalMethod.weighting = 'equal_station_within_step';
    report.summary.stations = report.summary.robots;
    report.summary.steps = report.summary.tasks;

    var wBase = 0, wCand = 0, wSum = 0;
    suite.steps.forEach(function (rawStep, i) {
      var tasked = report.tasks[i];
      var fp = stepFirstPass(rawStep);
      var fixtureMap = {};
      strataList(rawStep).forEach(function (s) { fixtureMap[String(s.id || '')] = s.fixture || null; });
      tasked.stations = tasked.robots.map(function (row) {
        return Object.assign({ fixture: fixtureMap[String(row.robotId)] || null }, row);
      });
      tasked.firstPass = fp;
      var w = tasked.weight;
      wBase += fp.baselineRate * w;
      wCand += fp.candidateRate * w;
      wSum += w;
    });
    report.summary.firstPass = {
      baselineRate: wSum ? round(wBase / wSum, 6) : 0,
      candidateRate: wSum ? round(wCand / wSum, 6) : 0,
      deltaPp: wSum ? pct((wCand - wBase) / wSum) : 0
    };

    report.steps = report.tasks;
    report.recommendation = report.verdict === 'BLOCK'
      ? 'Do not switch the line to this skill program. Resolve confirmed or critical step regressions and rerun the same suite.'
      : (report.verdict === 'REVIEW'
        ? 'Hold the changeover. Evidence is insufficient or a regression signal is not yet conclusive.'
        : 'Changeover gate passed. No configured step threshold was crossed.');
    report.recommendationZh = report.verdict === 'BLOCK'
      ? '不要把产线切换到这套技能程序。先处理已确认或关键步骤的退化，再用同一套换产套件重跑。'
      : (report.verdict === 'REVIEW'
        ? '暂缓换产。证据不足，或退化信号尚不能确认。'
        : '换产门禁通过。未越过任何已配置的步骤阈值。');

    report.ci = toCIContract(report);
    return report;
  }

  function toCIContract(report) {
    var co = report.changeover || {};
    var line = report.line || {};
    return {
      schema: CI_SCHEMA,
      template: 'changeover-release-gate',
      suiteId: report.suiteId,
      lineId: line.id || null,
      fromProduct: co.fromProduct || null,
      toProduct: co.toProduct || null,
      baselineVersion: report.manifest.baseline.version,
      candidateVersion: report.manifest.candidate.version,
      verdict: report.verdict,
      exitCode: report.verdict === 'BLOCK' ? 1 : (report.verdict === 'REVIEW' ? 2 : 0),
      evidenceSufficient: report.summary.evidenceSufficient,
      firstPass: report.summary.firstPass,
      cost: fg().costCIContract(report),
      blockingReasons: report.reasons.filter(function (r) { return r.severity === 'block'; }),
      reviewReasons: report.reasons.filter(function (r) { return r.severity === 'review'; }),
      stepVerdicts: report.tasks.map(function (t) {
        return {
          id: t.id,
          verdict: t.verdict,
          required: t.required,
          firstPassDeltaPp: t.firstPass ? t.firstPass.deltaPp : null
        };
      })
    };
  }

  // Built-in demo: 3 stations × 3 steps × 5 runs per side.
  // Baseline loses one locate run at station-03; candidate loses one torque check
  // (step_skipped) at station-02. Overall success is nearly flat, but a required
  // step starts skipping a check -> BLOCK.
  function demo() {
    function run(ok, durationMs, retries, failureType, interventions) {
      // Illustrative cell cost: $3 per station-minute (robot time = duration).
      var minutes = round(durationMs / 60000, 4);
      return {
        success: ok,
        durationMs: durationMs,
        retries: retries || 0,
        interventions: interventions || 0,
        failureType: ok ? null : (failureType || 'unspecified'),
        robotMinutes: minutes,
        costUsd: round(minutes * 3, 4)
      };
    }
    function make(baseRuns, candRuns) {
      return { baseline: baseRuns, candidate: candRuns };
    }
    var stations = ['station-01', 'station-02', 'station-03'];
    var fixtures = { 'station-01': 'jig-12', 'station-02': 'jig-12', 'station-03': 'jig-13' };

    function okRuns(durations) {
      return durations.map(function (d) { return run(true, d, 0, null, 0); });
    }
    function okWithSingleRetry(durations) {
      return durations.map(function (d, i) { return run(true, d, i === 1 ? 1 : 0, null, 0); });
    }

    // locate-part
    var locate = {
      id: 'locate-part',
      name: 'Locate part (vision offset)',
      required: true,
      weight: 2,
      criticalFailureTypes: ['collision', 'step_skipped', 'retry_exceeded'],
      strata: [
        {
          id: 'station-01', fixture: fixtures['station-01'],
          baseline: okRuns([2300, 2350, 2280, 2320, 2310]),
          candidate: okRuns([2180, 2200, 2150, 2190, 2170])
        },
        {
          id: 'station-02', fixture: fixtures['station-02'],
          baseline: okRuns([2360, 2310, 2340, 2300, 2330]),
          candidate: okRuns([2210, 2190, 2230, 2180, 2200])
        },
        {
          id: 'station-03', fixture: fixtures['station-03'],
          baseline: [
            run(true, 2400), run(true, 2420), run(true, 2380), run(true, 2410),
            run(false, 2600, 0, 'alignment_timeout', 1)
          ],
          candidate: okRuns([2260, 2240, 2280, 2230, 2250])
        }
      ]
    };

    // insert-connector
    var insert = {
      id: 'insert-connector',
      name: 'Insert connector',
      required: true,
      weight: 3,
      criticalFailureTypes: ['collision', 'step_skipped', 'retry_exceeded'],
      strata: [
        {
          id: 'station-01', fixture: fixtures['station-01'],
          baseline: okRuns([5200, 5150, 5250, 5180, 5220]),
          candidate: okRuns([4720, 4680, 4750, 4700, 4730])
        },
        {
          id: 'station-02', fixture: fixtures['station-02'],
          baseline: okRuns([5300, 5260, 5280, 5240, 5270]),
          candidate: okRuns([4800, 4760, 4790, 4740, 4770])
        },
        {
          id: 'station-03', fixture: fixtures['station-03'],
          baseline: okRuns([5350, 5320, 5380, 5300, 5340]),
          candidate: okWithSingleRetry([4840, 4980, 4810, 4790, 4820])
        }
      ]
    };

    // verify-torque: candidate skips the check on one run at station-02
    var torque = {
      id: 'verify-torque',
      name: 'Verify torque (required check)',
      required: true,
      weight: 3,
      criticalFailureTypes: ['step_skipped', 'retry_exceeded', 'collision'],
      strata: [
        {
          id: 'station-01', fixture: fixtures['station-01'],
          baseline: okRuns([1800, 1820, 1790, 1810, 1830]),
          candidate: okRuns([1660, 1680, 1650, 1670, 1690])
        },
        {
          id: 'station-02', fixture: fixtures['station-02'],
          baseline: okRuns([1850, 1830, 1860, 1840, 1820]),
          candidate: [
            run(true, 1700), run(true, 1710), run(false, 2100, 2, 'step_skipped', 1),
            run(true, 1690), run(true, 1720)
          ]
        },
        {
          id: 'station-03', fixture: fixtures['station-03'],
          baseline: okRuns([1880, 1860, 1890, 1870, 1850]),
          candidate: okRuns([1730, 1710, 1740, 1720, 1700])
        }
      ]
    };

    return {
      schema: SCHEMA,
      suiteId: 'changeover-3c-line-a3-v4',
      line: { id: 'line-a3', cell: 'cell-2', product: 'connector-module-b' },
      changeover: {
        id: 'co-2026-12-24-01',
        fromProduct: 'connector-module-a',
        toProduct: 'connector-module-b',
        windowMinutes: 45
      },
      manifest: {
        baseline: {
          version: 'skill-v3.2.0',
          programHash: 'sha256:baseline-skill-demo',
          fixtureHash: 'jig:line-a3-rev7',
          configHash: 'cfg:line-a3-11',
          artifactUri: 'local://skills/v3.2.0'
        },
        candidate: {
          version: 'skill-v4.0.0-rc1',
          programHash: 'sha256:candidate-skill-demo',
          fixtureHash: 'jig:line-a3-rev7',
          configHash: 'cfg:line-a3-12',
          artifactUri: 'local://skills/v4.0.0-rc1'
        }
      },
      policy: {
        minRobotsForEvidence: 3,
        minRunsPerRobot: 3,
        maxSuccessDrop: 0.02,
        maxRequiredTaskDrop: 0.05,
        maxInterventionIncrease: 0.05,
        maxDurationRegression: 0.10,
        blockOnNewCriticalFailure: true
      },
      budget: {
        maxUsd: 8,
        maxRobotMinutes: 4,
        maxCostPerSuccessDelta: 0.10
      },
      steps: [locate, insert, torque]
    };
  }

  RO.changeoverGate = {
    SCHEMA: SCHEMA,
    REPORT_SCHEMA: REPORT_SCHEMA,
    CI_SCHEMA: CI_SCHEMA,
    MANIFEST_FIELDS: MANIFEST_FIELDS,
    validateSuite: validateSuite,
    toFleetSuite: toFleetSuite,
    evaluate: evaluate,
    toCIContract: toCIContract,
    stepFirstPass: stepFirstPass,
    demo: demo
  };
})(typeof window !== 'undefined' ? window : globalThis);
