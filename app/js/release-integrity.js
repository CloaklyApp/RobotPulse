/**
 * release-integrity.js — Release Integrity: regression ledger + selection-adjusted gate
 * ------------------------------------------------------------
 * Two checks that sit on top of the release gates, for evidence a candidate
 * release submits (pure JSON in the browser; nothing is uploaded):
 *
 * 1. Regression ledger ("history guardrail")
 *    Critical failures that blocked earlier releases are frozen into an
 *    append-only ledger. A candidate must re-run every ledger case and report
 *    the outcome. A ledger case that fails again is a reopened historical
 *    regression (block); a case that was not re-run is insufficient coverage
 *    (review).
 *
 * 2. Selection-adjusted gate (winner's curse + holdout hygiene)
 *    When a candidate was picked as the best of K variants evaluated on the
 *    same search tasks, the naive 95% paired t interval overstates confidence.
 *    The interval is recomputed at alpha / K (Bonferroni over the K trials).
 *    A regression that was "confirmed" at alpha but no longer confirmed at
 *    alpha / K is downgraded to review instead of block. Holdout hygiene is
 *    checked too: a holdout task that also appears in the search/train set is
 *    contaminated (block); a holdout task reused more than maxHoldoutReuse
 *    times is no longer a clean holdout (review); a search-vs-holdout
 *    generalisation gap above maxGeneralizationGapPp is flagged.
 *
 * Input:  robotpulse.release-integrity-submission.v1
 * Output: robotpulse.release-integrity-report.v1 + robotpulse.release-integrity-result.v1
 *
 * Scope boundary:
 * - It evaluates submitted numbers only. It cannot tell whether the ledger is
 *   complete, whether a holdout was truly unseen before this submission, or
 *   whether K is the real number of trials tried. PASS means no configured
 *   threshold was crossed; it is not proof that the candidate generalises.
 * - Verdict: PASS (exit 0) / REVIEW (exit 2) / BLOCK (exit 1).
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var SCHEMA = 'robotpulse.release-integrity-submission.v1';
  var REPORT_SCHEMA = 'robotpulse.release-integrity-report.v1';
  var CI_SCHEMA = 'robotpulse.release-integrity-result.v1';
  var LEDGER_SCHEMA = 'robotpulse.regression-ledger.v1';

  var DEFAULT_POLICY = {
    alpha: 0.05,
    correction: 'bonferroni',          // 'bonferroni' (alpha / K) | 'none'
    maxSuccessDropPp: 2,               // mean paired delta worse than -2 pp counts as a regression signal
    minRobots: 3,                      // paired robots needed for an interval
    maxHoldoutReuse: 3,                // times a holdout task may be reused across releases
    maxGeneralizationGapPp: 5          // search-split delta minus holdout-split delta
  };

  function num(v, fallback) { return Number.isFinite(v) ? v : fallback; }
  function isFin(v) { return Number.isFinite(v); }
  function round(v, digits) {
    if (!Number.isFinite(v)) return null;
    var p = Math.pow(10, digits == null ? 4 : digits);
    return Math.round(v * p) / p;
  }
  function mean(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  function sd(a) {
    if (a.length < 2) return 0;
    var m = mean(a);
    return Math.sqrt(a.reduce(function (s, x) { return s + Math.pow(x - m, 2); }, 0) / (a.length - 1));
  }
  function validString(v) { return typeof v === 'string' && v.trim().length > 0; }
  function toBool(v) { return typeof v === 'boolean' ? v : (v === 1 || v === 'true'); }
  function uniq(a) { var o = {}, r = []; a.forEach(function (x) { if (!o[x]) { o[x] = true; r.push(x); } }); return r; }

  // ---------- exact two-sided Student t critical value ----------
  // Regularised incomplete beta (Lentz continued fraction), then bisection on
  // the two-sided tail probability. Any df >= 1 and any 0 < alpha < 1.

  function lgamma(x) {
    var cof = [76.18009172947146, -86.50532032941677, 24.01409824083091,
      -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    var y = x, tmp = x + 5.5;
    tmp -= (x + 0.5) * Math.log(tmp);
    var ser = 1.000000000190015;
    for (var j = 0; j < 6; j++) { y += 1; ser += cof[j] / y; }
    return -tmp + Math.log(2.5066282746310005 * ser / x);
  }
  function betacf(a, b, x) {
    var MAXIT = 300, EPS = 3e-13, FPMIN = 1e-300;
    var qab = a + b, qap = a + 1, qam = a - 1;
    var c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    var h = d;
    for (var m = 1; m <= MAXIT; m++) {
      var m2 = 2 * m;
      var aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      var del = d * c;
      h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }
  function betai(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    var bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return bt * betacf(a, b, x) / a;
    return 1 - bt * betacf(b, a, 1 - x) / b;
  }
  function twoSidedP(t, df) {
    if (!(t > 0)) return 1;
    return betai(df / 2, 0.5, df / (df + t * t));
  }
  function tCritical(alpha, df) {
    alpha = Math.min(0.999, Math.max(1e-12, alpha));
    df = Math.max(1, df);
    var lo = 0, hi = 64;
    while (twoSidedP(hi, df) > alpha && hi < 1e7) hi *= 2;
    for (var i = 0; i < 120; i++) {
      var mid = (lo + hi) / 2;
      if (twoSidedP(mid, df) > alpha) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  // ---------- validation ----------

  function validateLedger(ledger) {
    if (!ledger || typeof ledger !== 'object' || ledger.schema !== LEDGER_SCHEMA || !Array.isArray(ledger.cases)) {
      return { ok: false, error: 'invalid_regression_ledger' };
    }
    var ids = {};
    for (var i = 0; i < ledger.cases.length; i++) {
      var c = ledger.cases[i];
      if (!c || typeof c !== 'object' || !validString(c.caseId) || ids[c.caseId]) {
        return { ok: false, error: 'invalid_or_duplicate_ledger_case_id', caseId: c && c.caseId };
      }
      if (!validString(c.taskId) || !validString(c.failureType)) {
        return { ok: false, error: 'invalid_ledger_case', caseId: c.caseId };
      }
      ids[c.caseId] = true;
    }
    return { ok: true, caseCount: ledger.cases.length };
  }

  function validateSubmission(sub) {
    if (!sub || typeof sub !== 'object' || sub.schema !== SCHEMA) {
      return { ok: false, error: 'invalid_release_integrity_schema' };
    }
    if (!sub.candidate || typeof sub.candidate !== 'object' || !validString(sub.candidate.version)) {
      return { ok: false, error: 'invalid_candidate_manifest' };
    }
    var lv = validateLedger(sub.ledger);
    if (!lv.ok) return lv;
    var caseIds = {};
    sub.ledger.cases.forEach(function (c) { caseIds[c.caseId] = true; });
    if (typeof sub.ledgerResults !== 'undefined' && !Array.isArray(sub.ledgerResults)) {
      return { ok: false, error: 'invalid_ledger_results' };
    }
    var seenResults = {};
    var results = sub.ledgerResults || [];
    for (var r = 0; r < results.length; r++) {
      var rr = results[r];
      if (!rr || typeof rr !== 'object' || !validString(rr.caseId)) return { ok: false, error: 'invalid_ledger_results' };
      if (!caseIds[rr.caseId]) return { ok: false, error: 'unknown_ledger_case', caseId: rr.caseId };
      if (seenResults[rr.caseId]) return { ok: false, error: 'duplicate_ledger_case_result', caseId: rr.caseId };
      seenResults[rr.caseId] = true;
    }
    if (!Array.isArray(sub.tasks) || !sub.tasks.length) {
      return { ok: false, error: 'invalid_or_empty_tasks' };
    }
    var taskIds = {};
    for (var i = 0; i < sub.tasks.length; i++) {
      var t = sub.tasks[i];
      if (!t || typeof t !== 'object' || !validString(t.id) || taskIds[t.id]) {
        return { ok: false, error: 'invalid_or_duplicate_task_id', taskId: t && t.id };
      }
      taskIds[t.id] = true;
      if (!Array.isArray(t.pairedDeltasPp) || !t.pairedDeltasPp.length ||
          t.pairedDeltasPp.some(function (x) { return !isFin(Number(x)); })) {
        return { ok: false, error: 'invalid_paired_deltas', taskId: t.id };
      }
    }
    if (sub.search != null) {
      if (typeof sub.search !== 'object') return { ok: false, error: 'invalid_search_block' };
      var k = num(Number(sub.search.candidatesEvaluated), null);
      if (k != null && (!(k >= 1) || Math.floor(k) !== k)) {
        return { ok: false, error: 'invalid_candidates_evaluated' };
      }
    }
    return { ok: true, ledgerCases: lv.caseCount, tasks: sub.tasks.length };
  }

  // ---------- ledger check ----------

  function checkLedger(sub) {
    var ledger = sub.ledger;
    var cases = ledger.cases || [];
    var resultMap = {};
    (sub.ledgerResults || []).forEach(function (r) { resultMap[r.caseId] = r; });
    var reasons = [];
    var rows = cases.map(function (c) {
      var r = resultMap[c.caseId];
      var outcome = 'missing';
      if (!r) {
        reasons.push({
          code: 'ledger_case_missing', severity: 'review', evidence: true, caseId: c.caseId,
          value: { caseId: c.caseId, taskId: c.taskId, failureType: c.failureType, robotId: c.robotId || null, sourceRelease: c.sourceRelease || null }
        });
      } else if (validString(r.taskId) && r.taskId !== c.taskId) {
        outcome = 'mismatch';
        reasons.push({
          code: 'ledger_case_mismatch', severity: 'review', evidence: true, caseId: c.caseId,
          value: { caseId: c.caseId, expectedTaskId: c.taskId, reportedTaskId: r.taskId }
        });
      } else if (r.ran !== true) {
        outcome = 'missing';
        reasons.push({
          code: 'ledger_case_missing', severity: 'review', evidence: true, caseId: c.caseId,
          value: { caseId: c.caseId, taskId: c.taskId, failureType: c.failureType, robotId: c.robotId || null, sourceRelease: c.sourceRelease || null, note: 'reported as not run' }
        });
      } else if (toBool(r.passed) === false) {
        outcome = 'reopened';
        reasons.push({
          code: 'historical_regression_reopened', severity: 'block', caseId: c.caseId,
          value: {
            caseId: c.caseId, taskId: c.taskId, failureType: c.failureType,
            robotId: c.robotId || null, sourceRelease: c.sourceRelease || null,
            evidenceHash: r.evidenceHash || c.evidenceHash || null
          }
        });
      } else {
        outcome = 'passed';
      }
      return {
        caseId: c.caseId, taskId: c.taskId, failureType: c.failureType,
        robotId: c.robotId || null, severity: c.severity || 'critical',
        sourceRelease: c.sourceRelease || null, firstSeenAt: c.firstSeenAt || null,
        evidenceHash: c.evidenceHash || null,
        outcome: outcome,
        reported: r ? { ran: r.ran === true, passed: r.ran === true ? toBool(r.passed) : null, evidenceHash: r.evidenceHash || null } : null
      };
    });
    if (cases.length === 0) {
      reasons.push({ code: 'ledger_empty', severity: 'review', evidence: true, value: { cases: 0 } });
    }
    var covered = rows.filter(function (x) { return x.outcome === 'passed' || x.outcome === 'reopened'; }).length;
    var passed = rows.filter(function (x) { return x.outcome === 'passed'; }).length;
    var reopened = rows.filter(function (x) { return x.outcome === 'reopened'; }).map(function (x) { return x.caseId; });
    var missing = rows.filter(function (x) { return x.outcome === 'missing'; }).map(function (x) { return x.caseId; });
    var mismatched = rows.filter(function (x) { return x.outcome === 'mismatch'; }).map(function (x) { return x.caseId; });
    return {
      ledgerId: ledger.ledgerId || 'local-ledger',
      schema: LEDGER_SCHEMA,
      cases: rows,
      coverage: {
        total: cases.length,
        covered: covered,
        passed: passed,
        reopened: reopened,
        missing: missing,
        mismatched: mismatched,
        coveragePct: cases.length ? round(covered / cases.length * 100, 2) : null
      },
      reasons: reasons
    };
  }

  // ---------- search-adjusted task statistics ----------

  function taskStats(task, alpha, K, policy) {
    var deltas = task.pairedDeltasPp.map(Number);
    var n = deltas.length;
    var m = mean(deltas);
    var s = sd(deltas);
    var se = n ? s / Math.sqrt(n) : 0;
    var signal = -m > policy.maxSuccessDropPp + 1e-9;
    function interval(a) {
      var tc = n > 1 ? tCritical(a, n - 1) : null;
      var half = tc == null ? null : tc * se;
      var ci = half == null ? null : { low: round(m - half, 3), high: round(m + half, 3) };
      var confirmed = signal && n > 1 && ci != null && ci.high < 0;
      return { alpha: round(a, 6), tCritical: round(tc, 4), ci95Pp: ci, confirmed: confirmed };
    }
    var naive = interval(alpha);
    var adjAlpha = K > 1 && policy.correction === 'bonferroni' ? alpha / K : alpha;
    var adjusted = interval(adjAlpha);
    adjusted.correctionApplied = K > 1 && policy.correction === 'bonferroni';
    adjusted.candidatesEvaluated = K;

    var reasons = [];
    if (n < policy.minRobots) {
      reasons.push({ code: 'insufficient_cluster_evidence', severity: 'review', evidence: true, value: { robots: n, required: policy.minRobots } });
    }
    if (signal && adjusted.confirmed) {
      reasons.push({
        code: 'success_regression_confirmed', severity: task.required ? 'block' : 'review',
        value: { meanDeltaPp: round(m, 3), ci95Pp: adjusted.ci95Pp, alpha: adjusted.alpha, tCritical: adjusted.tCritical, candidatesEvaluated: K, dropThresholdPp: policy.maxSuccessDropPp }
      });
    } else if (signal && naive.confirmed && adjusted.correctionApplied && !adjusted.confirmed) {
      reasons.push({
        code: 'regression_not_confirmed_after_adjustment', severity: 'review',
        value: {
          meanDeltaPp: round(m, 3), ciNaivePp: naive.ci95Pp, ciAdjustedPp: adjusted.ci95Pp,
          alpha: naive.alpha, adjustedAlpha: adjusted.alpha, tNaive: naive.tCritical, tAdjusted: adjusted.tCritical,
          candidatesEvaluated: K,
          note: 'point estimate crosses the drop threshold and was confirmed at alpha, but not after alpha/K; collect more robots or confirm on an untouched holdout'
        }
      });
    } else if (signal) {
      reasons.push({
        code: 'success_regression_uncertain', severity: 'review',
        value: { meanDeltaPp: round(m, 3), ci95Pp: adjusted.ci95Pp, alpha: adjusted.alpha, tCritical: adjusted.tCritical, candidatesEvaluated: K, dropThresholdPp: policy.maxSuccessDropPp }
      });
    }
    function verdictOf(list) {
      return list.some(function (r) { return r.severity === 'block'; }) ? 'BLOCK'
        : (list.length ? 'REVIEW' : 'PASS');
    }
    // Naive verdict: what a gate without the selection adjustment would have said
    // (same signal test, interval at the unadjusted alpha).
    var naiveReasons = reasons.filter(function (r) {
      return r.code !== 'success_regression_confirmed' && r.code !== 'regression_not_confirmed_after_adjustment' && r.code !== 'success_regression_uncertain';
    });
    if (naive.confirmed) naiveReasons.push({ code: 'success_regression_confirmed', severity: task.required ? 'block' : 'review' });
    else if (signal) naiveReasons.push({ code: 'success_regression_uncertain', severity: 'review' });

    return {
      id: task.id,
      name: task.name || task.id,
      split: task.split,
      required: !!task.required,
      weight: Math.max(0, num(task.weight, 1)),
      robots: n,
      meanDeltaPp: round(m, 3),
      sdPp: round(s, 3),
      sePp: round(se, 3),
      dropThresholdPp: policy.maxSuccessDropPp,
      regressionSignal: signal,
      naive: { alpha: naive.alpha, tCritical: naive.tCritical, ci95Pp: naive.ci95Pp, confirmed: naive.confirmed, verdict: verdictOf(naiveReasons) },
      adjusted: {
        alpha: adjusted.alpha, tCritical: adjusted.tCritical, ci95Pp: adjusted.ci95Pp,
        confirmed: adjusted.confirmed, correctionApplied: adjusted.correctionApplied,
        candidatesEvaluated: K
      },
      verdict: verdictOf(reasons),
      naiveVerdict: verdictOf(naiveReasons),
      reasons: reasons
    };
  }

  function weightedMean(tasks, key) {
    var tw = 0, sum = 0;
    tasks.forEach(function (t) { sum += t[key] * t.weight; tw += t.weight; });
    return tw ? round(sum / tw, 3) : null;
  }

  function evaluate(sub) {
    var v = validateSubmission(sub);
    if (!v.ok) throw new Error(v.error);

    var rawPolicy = sub.policy && typeof sub.policy === 'object' ? sub.policy : {};
    var searchIn = sub.search && typeof sub.search === 'object' ? sub.search : {};
    var policy = {
      alpha: Math.min(0.5, Math.max(1e-6, num(Number(searchIn.alpha), num(rawPolicy.alpha, DEFAULT_POLICY.alpha)))),
      correction: rawPolicy.correction === 'none' ? 'none' : 'bonferroni',
      maxSuccessDropPp: Math.max(0, num(rawPolicy.maxSuccessDropPp, DEFAULT_POLICY.maxSuccessDropPp)),
      minRobots: Math.max(2, Math.floor(num(rawPolicy.minRobots, DEFAULT_POLICY.minRobots))),
      maxHoldoutReuse: Math.max(0, Math.floor(num(rawPolicy.maxHoldoutReuse, DEFAULT_POLICY.maxHoldoutReuse))),
      maxGeneralizationGapPp: Math.max(0, num(rawPolicy.maxGeneralizationGapPp, DEFAULT_POLICY.maxGeneralizationGapPp))
    };

    var K = Math.max(1, Math.floor(num(Number(searchIn.candidatesEvaluated), 1)));
    var selectedBy = validString(searchIn.selectedBy) ? searchIn.selectedBy : null;
    var searchTaskIds = Array.isArray(searchIn.searchTaskIds) ? searchIn.searchTaskIds.filter(validString) : [];
    var holdoutTaskIds = Array.isArray(searchIn.holdoutTaskIds) ? searchIn.holdoutTaskIds.filter(validString) : [];
    var trainTaskIds = Array.isArray(searchIn.trainTaskIds) ? searchIn.trainTaskIds.filter(validString) : [];
    var holdoutUsage = searchIn.holdoutUsage && typeof searchIn.holdoutUsage === 'object' ? searchIn.holdoutUsage : {};

    // Ledger
    var ledger = checkLedger(sub);

    // Task split: explicit task.split wins, else derived from the search block.
    var tasksIn = sub.tasks.map(function (t) {
      var split = t.split === 'search' || t.split === 'holdout' || t.split === 'generalization'
        ? t.split
        : (holdoutTaskIds.indexOf(t.id) >= 0 ? 'holdout' : (searchTaskIds.length ? 'search' : 'generalization'));
      return Object.assign({}, t, { split: split });
    });
    var tasks = tasksIn.map(function (t) { return taskStats(t, policy.alpha, K, policy); });

    var reasons = [];
    ledger.reasons.forEach(function (r) { reasons.push(r); });
    tasks.forEach(function (t) {
      t.reasons.forEach(function (r) { reasons.push(Object.assign({ taskId: t.id }, r)); });
    });

    // ---------- search / holdout hygiene ----------
    var observedHoldout = uniq(tasks.filter(function (t) { return t.split === 'holdout'; }).map(function (t) { return t.id; }).concat(holdoutTaskIds));
    var declaredHoldout = uniq(holdoutTaskIds);
    var searchPool = uniq(searchTaskIds.concat(trainTaskIds).concat(tasks.filter(function (t) { return t.split === 'search'; }).map(function (t) { return t.id; })));
    var contaminated = declaredHoldout.filter(function (id) { return searchPool.indexOf(id) >= 0; });
    // A task that is marked split=holdout in tasks but listed in the search/train pool is leaked too.
    tasks.forEach(function (t) {
      if (t.split === 'holdout' && (searchTaskIds.indexOf(t.id) >= 0 || trainTaskIds.indexOf(t.id) >= 0) && contaminated.indexOf(t.id) < 0) contaminated.push(t.id);
    });
    if (contaminated.length) {
      reasons.push({
        code: 'holdout_contaminated', severity: 'block',
        value: {
          taskIds: contaminated,
          searchedOrTrainedOn: contaminated.filter(function (id) { return searchTaskIds.indexOf(id) >= 0 || trainTaskIds.indexOf(id) >= 0; }),
          note: 'a holdout task seen during search training can no longer confirm generalisation'
        }
      });
    }
    var holdoutObserved = tasks.filter(function (t) { return t.split === 'holdout' && t.robots >= policy.minRobots; }).map(function (t) { return t.id; });
    if (!holdoutObserved.length) {
      reasons.push({
        code: 'holdout_incomplete', severity: 'review', evidence: true,
        value: { declaredHoldoutTaskIds: declaredHoldout, observedHoldoutTaskIds: [], minRobots: policy.minRobots }
      });
    }
    var overused = [];
    declaredHoldout.concat(tasks.filter(function (t) { return t.split === 'holdout'; }).map(function (t) { return t.id; })).forEach(function (id) {
      var uses = Math.max(0, Math.floor(num(Number(holdoutUsage[id]), 0)));
      if (uses > policy.maxHoldoutReuse && !overused.some(function (x) { return x.taskId === id; })) {
        overused.push({ taskId: id, uses: uses, maxHoldoutReuse: policy.maxHoldoutReuse });
      }
    });
    if (overused.length) {
      reasons.push({ code: 'holdout_overused', severity: 'review', evidence: true, value: overused });
    }
    var searchWeighted = weightedMean(tasks.filter(function (t) { return t.split === 'search'; }), 'meanDeltaPp');
    var holdoutWeighted = weightedMean(tasks.filter(function (t) { return t.split === 'holdout'; }), 'meanDeltaPp');
    var gap = searchWeighted != null && holdoutWeighted != null ? round(searchWeighted - holdoutWeighted, 3) : null;
    if (gap != null && gap > policy.maxGeneralizationGapPp + 1e-9) {
      reasons.push({
        code: 'holdout_divergence', severity: holdoutWeighted < 0 ? 'block' : 'review',
        value: { searchWeightedDeltaPp: searchWeighted, holdoutWeightedDeltaPp: holdoutWeighted, gapPp: gap, thresholdPp: policy.maxGeneralizationGapPp }
      });
    }
    if (K > 1 && policy.correction === 'none') {
      reasons.push({
        code: 'unadjusted_for_search', severity: 'review',
        value: { candidatesEvaluated: K, selectedBy: selectedBy, correction: 'none', note: 'selected best of K variants but the interval was not adjusted for K trials' }
      });
    }

    var verdict = reasons.some(function (r) { return r.severity === 'block'; }) ? 'BLOCK'
      : (reasons.length ? 'REVIEW' : 'PASS');
    var evidenceSufficient = !reasons.some(function (r) { return r.evidence === true; });

    var adjustedAlpha = K > 1 && policy.correction === 'bonferroni' ? round(policy.alpha / K, 6) : policy.alpha;
    var report = {
      schema: REPORT_SCHEMA,
      template: 'release-integrity',
      submissionId: validString(sub.submissionId) ? sub.submissionId : 'local-release-integrity',
      candidate: {
        version: sub.candidate.version,
        modelHash: validString(sub.candidate.modelHash) ? sub.candidate.modelHash : null,
        note: validString(sub.candidate.note) ? sub.candidate.note : null
      },
      generatedAt: new Date().toISOString(),
      toolVersion: '0.1.0',
      method: {
        pairedUnit: 'robot',
        pairedStatistic: 'mean of per-robot paired success-rate deltas (pp)',
        interval: 'two_sided_student_t_exact_quantile',
        selectionAdjustment: policy.correction === 'bonferroni' ? 'bonferroni_alpha_over_k' : 'none',
        splitWeighting: 'task_weight_for_split_means',
        verdicts: 'PASS (0) / REVIEW (2) / BLOCK (1)',
        caveat: 'Evaluates submitted numbers only. It cannot verify that the ledger is complete, that a holdout was truly unseen, or that K is the real number of trials. PASS is not proof of generalisation.'
      },
      policy: policy,
      verdict: verdict,
      summary: {
        candidateVersion: sub.candidate.version,
        ledgerId: ledger.ledgerId,
        ledgerCases: ledger.coverage.total,
        ledgerCovered: ledger.coverage.covered,
        ledgerReopened: ledger.coverage.reopened.length,
        ledgerMissing: ledger.coverage.missing.length + ledger.coverage.mismatched.length,
        ledgerCoveragePct: ledger.coverage.coveragePct,
        tasks: tasks.length,
        searchTasks: tasks.filter(function (t) { return t.split === 'search'; }).length,
        holdoutTasks: tasks.filter(function (t) { return t.split === 'holdout'; }).length,
        candidatesEvaluated: K,
        selectedBy: selectedBy,
        correction: policy.correction,
        alpha: policy.alpha,
        adjustedAlpha: adjustedAlpha,
        searchWeightedDeltaPp: searchWeighted,
        holdoutWeightedDeltaPp: holdoutWeighted,
        generalizationGapPp: gap,
        contaminatedTasks: contaminated,
        holdoutOverused: overused,
        evidenceSufficient: evidenceSufficient,
        blockingReasons: reasons.filter(function (r) { return r.severity === 'block'; }).length,
        reviewReasons: reasons.filter(function (r) { return r.severity === 'review'; }).length
      },
      ledger: ledger,
      search: {
        candidatesEvaluated: K,
        selectedBy: selectedBy,
        correction: policy.correction,
        alpha: policy.alpha,
        adjustedAlpha: adjustedAlpha,
        searchTaskIds: uniq(searchTaskIds.concat(tasks.filter(function (t) { return t.split === 'search'; }).map(function (t) { return t.id; }))),
        trainTaskIds: trainTaskIds,
        holdoutTaskIds: declaredHoldout,
        holdoutUsage: holdoutUsage,
        contaminatedTaskIds: contaminated,
        overused: overused,
        searchWeightedDeltaPp: searchWeighted,
        holdoutWeightedDeltaPp: holdoutWeighted,
        generalizationGapPp: gap,
        maxGeneralizationGapPp: policy.maxGeneralizationGapPp
      },
      tasks: tasks,
      reasons: reasons,
      recommendation: verdict === 'BLOCK'
        ? 'Do not ship. Re-run the missing ledger cases, fix every reopened historical regression, and do not use a contaminated holdout to confirm the candidate.'
        : (verdict === 'REVIEW'
          ? 'Hold for review. Coverage is incomplete, a holdout is reused, or a regression is no longer confirmed after the alpha/K adjustment — add robots or confirm on an untouched holdout.'
          : 'Release integrity passed. Every ledger case was re-run and passed, and no adjusted or holdout check was crossed.'),
      recommendationZh: verdict === 'BLOCK'
        ? '暂不发布：补齐未重跑的历史台账用例、修复复发的历史回归，且不得用已被污染的隐藏任务集来确认候选。'
        : (verdict === 'REVIEW'
          ? '暂缓发布：台账覆盖不全、隐藏任务被反复使用，或某个退化在 α/K 校正后不再显著——补充机器人或换未用过的隐藏任务集确认。'
          : '发布完整性检查通过：历史台账全部重跑并通过，未触及任何校正后或留出集检查。')
    };
    report.ci = toCIContract(report);
    return report;
  }

  function toCIContract(report) {
    var s = report.summary;
    return {
      schema: CI_SCHEMA,
      template: 'release-integrity',
      submissionId: report.submissionId,
      candidateVersion: s.candidateVersion,
      verdict: report.verdict,
      exitCode: report.verdict === 'BLOCK' ? 1 : (report.verdict === 'REVIEW' ? 2 : 0),
      evidenceSufficient: s.evidenceSufficient,
      ledgerCoveragePct: s.ledgerCoveragePct,
      ledgerReopened: report.ledger.coverage.reopened,
      ledgerMissing: report.ledger.coverage.missing.concat(report.ledger.coverage.mismatched),
      search: {
        candidatesEvaluated: s.candidatesEvaluated,
        alpha: s.alpha,
        adjustedAlpha: s.adjustedAlpha,
        correction: s.correction,
        searchWeightedDeltaPp: s.searchWeightedDeltaPp,
        holdoutWeightedDeltaPp: s.holdoutWeightedDeltaPp,
        generalizationGapPp: s.generalizationGapPp,
        contaminatedTaskIds: s.contaminatedTasks
      },
      blockingReasons: report.reasons.filter(function (r) { return r.severity === 'block'; }),
      reviewReasons: report.reasons.filter(function (r) { return r.severity === 'review'; }),
      taskVerdicts: report.tasks.map(function (t) {
        return {
          id: t.id, split: t.split, required: t.required, robots: t.robots,
          meanDeltaPp: t.meanDeltaPp, verdict: t.verdict, naiveVerdict: t.naiveVerdict,
          naiveConfirmed: t.naive.confirmed, adjustedConfirmed: t.adjusted.confirmed,
          reasons: t.reasons.map(function (r) { return r.code; })
        };
      })
    };
  }

  // ---------- built-in demo ----------
  // Candidate v4.0.0-rc1 was the best of 12 variants evaluated by an optimizer
  // (K = 12). Ledger of 5 critical failures from v3.0.0-rc2..v3.2.0: 4 re-run,
  // 1 reopened (lg-004 tray-sort timeout on robot-04), 1 not re-run (lg-005).
  // Search-split tasks look better (+2.45 / +1.55 / -2.10 pp), holdout tasks
  // collapse (-5.25 / -2.75 pp): gap > 5 pp. drawer-open was in the optimizer's
  // train set (contaminated holdout) and shelf-reach was reused 4 times.
  // tray-sort's 2.10 pp drop is confirmed at alpha=0.05 (t=4.303) but not at
  // alpha/12=0.004167 -> downgraded from BLOCK to REVIEW.
  // Result: BLOCK, exit 1, evidence insufficient.
  function demo() {
    return {
      schema: SCHEMA,
      submissionId: 'release-integrity-v4.0.0-rc1',
      candidate: {
        version: 'v4.0.0-rc1',
        modelHash: 'sha256:candidate-v4-demo',
        note: 'best of 12 optimizer variants; illustrative numbers'
      },
      ledger: {
        schema: LEDGER_SCHEMA,
        ledgerId: 'ledger-pick-place',
        cases: [
          { caseId: 'lg-001', taskId: 'handover', failureType: 'dropped_object', robotId: 'robot-02', severity: 'critical', sourceRelease: 'v3.0.0-rc2', firstSeenAt: '2026-12-24T09:10:00Z', evidenceHash: 'sha256:ledger-lg-001' },
          { caseId: 'lg-002', taskId: 'handover', failureType: 'dropped_object', robotId: 'robot-03', severity: 'critical', sourceRelease: 'v3.0.0-rc2', firstSeenAt: '2026-12-24T09:10:00Z', evidenceHash: 'sha256:ledger-lg-002' },
          { caseId: 'lg-003', taskId: 'pick-cube', failureType: 'collision', robotId: 'robot-01', severity: 'critical', sourceRelease: 'v3.1.0', firstSeenAt: '2026-12-26T11:40:00Z', evidenceHash: 'sha256:ledger-lg-003' },
          { caseId: 'lg-004', taskId: 'tray-sort', failureType: 'timeout', robotId: 'robot-04', severity: 'critical', sourceRelease: 'v3.1.0', firstSeenAt: '2026-12-26T11:40:00Z', evidenceHash: 'sha256:ledger-lg-004' },
          { caseId: 'lg-005', taskId: 'tray-sort', failureType: 'dropped_object', robotId: 'robot-01', severity: 'critical', sourceRelease: 'v3.2.0', firstSeenAt: '2026-12-27T15:05:00Z', evidenceHash: 'sha256:ledger-lg-005' }
        ]
      },
      ledgerResults: [
        { caseId: 'lg-001', ran: true, passed: true, taskId: 'handover', robotId: 'robot-02', evidenceHash: 'sha256:rerun-lg-001' },
        { caseId: 'lg-002', ran: true, passed: true, taskId: 'handover', robotId: 'robot-03', evidenceHash: 'sha256:rerun-lg-002' },
        { caseId: 'lg-003', ran: true, passed: true, taskId: 'pick-cube', robotId: 'robot-01', evidenceHash: 'sha256:rerun-lg-003' },
        { caseId: 'lg-004', ran: true, passed: false, taskId: 'tray-sort', robotId: 'robot-04', failureType: 'timeout', evidenceHash: 'sha256:rerun-lg-004' },
        { caseId: 'lg-005', ran: false }
      ],
      search: {
        candidatesEvaluated: 12,
        selectedBy: 'optimizer',
        alpha: 0.05,
        searchTaskIds: ['pick-cube', 'handover', 'tray-sort'],
        trainTaskIds: ['pick-cube', 'handover', 'drawer-open'],
        holdoutTaskIds: ['shelf-reach', 'drawer-open'],
        holdoutUsage: { 'shelf-reach': 4, 'drawer-open': 2 }
      },
      tasks: [
        { id: 'pick-cube', name: 'Pick cube', split: 'search', required: true, weight: 3, pairedDeltasPp: [2.6, 2.0, 3.0, 2.2] },
        { id: 'handover', name: 'Hand over object', split: 'search', required: true, weight: 2, pairedDeltasPp: [1.4, 2.0, 1.2, 1.6] },
        { id: 'tray-sort', name: 'Tray sort', split: 'search', required: true, weight: 2, pairedDeltasPp: [-1.9, -2.7, -1.7] },
        { id: 'shelf-reach', name: 'Shelf reach (holdout)', split: 'holdout', required: true, weight: 2, pairedDeltasPp: [-4.8, -6.2, -5.4, -4.6] },
        { id: 'drawer-open', name: 'Drawer open (holdout)', split: 'holdout', required: false, weight: 1, pairedDeltasPp: [-3.0, -2.0, -3.6, -2.4] }
      ],
      policy: DEFAULT_POLICY
    };
  }

  RO.releaseIntegrity = {
    SCHEMA: SCHEMA,
    REPORT_SCHEMA: REPORT_SCHEMA,
    CI_SCHEMA: CI_SCHEMA,
    LEDGER_SCHEMA: LEDGER_SCHEMA,
    DEFAULT_POLICY: DEFAULT_POLICY,
    tCritical: tCritical,
    validateLedger: validateLedger,
    validateSubmission: validateSubmission,
    evaluate: evaluate,
    toCIContract: toCIContract,
    demo: demo
  };
})(typeof window !== 'undefined' ? window : globalThis);
