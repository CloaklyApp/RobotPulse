/**
 * eval-audit.js — Evaluation Evidence Audit (third-party evaluation / procurement acceptance)
 * ------------------------------------------------------------
 * Browser-local audit of the rollout evidence a vendor submits to support a
 * cross-embodiment manipulation claim.
 *
 * Input:  robotpulse.eval-audit-submission.v1
 * Output: robotpulse.eval-audit-report.v1 + robotpulse.eval-audit-result.v1
 *
 * What it checks (from the submitted episode records only):
 * - anti-splicing: a "continuous" demo claim vs the longest unbroken block of
 *   episodes (same session, gap <= maxGapSec), session count and wall-clock span
 * - duplicate action fingerprints reused across episodes
 * - telemetry self-consistency: claimed control rate / latency vs measured log
 *   values, plus claimed policy rate vs the synchronous latency budget
 * - hidden-task coverage of the declared holdout tasks
 * - cross-embodiment spread and vendor headline claim vs measured success
 * - multi-dimensional metrics: success, control Hz, latency P50/P95, grasp
 *   recovery rate, longest continuous run, cost per attempt / per success
 *
 * Scope boundary:
 * - This module does NOT operate robots, run policies, host a testbed, or
 *   certify anyone. It cannot prove a log is authentic if the submitter
 *   fabricates the log itself; it flags indicators that the submitted evidence
 *   is internally inconsistent or insufficient. It is not an official benchmark.
 * - Verdict: ACCEPT (exit 0) / REVIEW (exit 2) / REJECT (exit 1).
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var SCHEMA = 'robotpulse.eval-audit-submission.v1';
  var REPORT_SCHEMA = 'robotpulse.eval-audit-report.v1';
  var CI_SCHEMA = 'robotpulse.eval-audit-result.v1';

  var DEFAULT_POLICY = {
    minEmbodiments: 3,
    minEpisodesPerEmbodiment: 6,
    maxEmbodimentSpreadPp: 15,
    maxClaimGapPp: 5,
    maxGapSec: 5,
    continuousToleranceRatio: 0.8,
    maxControlHzDeviation: 0.15,
    maxLatencyDeviation: 0.25
  };

  function num(v, fallback) { return Number.isFinite(v) ? v : fallback; }
  function isFin(v) { return Number.isFinite(v); }
  function round(v, digits) {
    if (!Number.isFinite(v)) return null;
    var p = Math.pow(10, digits == null ? 4 : digits);
    return Math.round(v * p) / p;
  }
  function pct(v) { return round(v * 100, 2); }
  function mean(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  function sd(a) {
    if (a.length < 2) return 0;
    var m = mean(a);
    return Math.sqrt(a.reduce(function (s, x) { return s + Math.pow(x - m, 2); }, 0) / (a.length - 1));
  }
  // Nearest-rank percentile.
  function percentile(values, p) {
    if (!values.length) return null;
    var s = values.slice().sort(function (a, b) { return a - b; });
    var idx = Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1));
    return s[idx];
  }
  function toBool(v) { return typeof v === 'boolean' ? v : (v === 1 || v === 'true'); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function byStart(a, b) { return a.startMs - b.startMs; }

  function validString(v) { return typeof v === 'string' && v.trim().length > 0; }

  // ---------- input normalization ----------

  function normalizeTaskPack(tp) {
    tp = tp && typeof tp === 'object' ? tp : {};
    function list(a) {
      return Array.isArray(a) ? a.filter(validString) : [];
    }
    return {
      id: validString(tp.id) ? tp.id : null,
      name: validString(tp.name) ? tp.name : null,
      publicTasks: list(tp.publicTasks),
      holdoutTasks: list(tp.holdoutTasks)
    };
  }

  function normalizeClaim(c) {
    c = c && typeof c === 'object' ? c : {};
    var sr = num(c.successRate, null);
    if (sr == null && num(c.successRatePct, null) != null) sr = c.successRatePct / 100;
    return {
      successRate: sr,
      crossEmbodiment: c.crossEmbodiment === true,
      continuousSec: Math.max(0, num(c.continuousSec, 0)),
      source: validString(c.source) ? c.source : null
    };
  }

  function normalizeEpisode(e) {
    var startMs = Date.parse(e.startedAt);
    return {
      id: e.id,
      taskId: e.taskId,
      sessionId: validString(e.sessionId) ? e.sessionId : 'session-1',
      split: e.split === 'holdout' || e.split === 'public' ? e.split : null,
      startMs: startMs,
      durationSec: e.durationSec,
      success: toBool(e.success),
      failureType: e.success ? null : (validString(e.failureType) ? e.failureType : 'unspecified'),
      retries: Math.max(0, num(e.retries, 0)),
      interventions: Math.max(0, num(e.interventions, 0)),
      graspMisses: Math.max(0, Math.floor(num(e.graspMisses, 0))),
      graspRecoveries: Math.max(0, Math.floor(num(e.graspRecoveries, 0))),
      controlHz: num(e.controlHz, null),
      inferenceLatencyMs: num(e.inferenceLatencyMs, null),
      costUsd: num(e.costUsd, null),
      actionFingerprint: validString(e.actionFingerprint) ? e.actionFingerprint : null
    };
  }

  function validateSubmission(sub) {
    if (!sub || typeof sub !== 'object' || sub.schema !== SCHEMA) {
      return { ok: false, error: 'invalid_eval_audit_schema' };
    }
    if (!Array.isArray(sub.embodiments) || !sub.embodiments.length) {
      return { ok: false, error: 'invalid_or_duplicate_embodiment_id' };
    }
    var embIds = {}, epIds = {}, episodes = 0;
    for (var i = 0; i < sub.embodiments.length; i++) {
      var emb = sub.embodiments[i];
      if (!emb || typeof emb !== 'object' || !validString(emb.id) || embIds[emb.id]) {
        return { ok: false, error: 'invalid_or_duplicate_embodiment_id', embodimentId: emb && emb.id };
      }
      embIds[emb.id] = true;
      if (!Array.isArray(emb.episodes)) {
        return { ok: false, error: 'invalid_episode', embodimentId: emb.id };
      }
      for (var j = 0; j < emb.episodes.length; j++) {
        var ep = emb.episodes[j];
        if (!ep || typeof ep !== 'object' || !validString(ep.id)) {
          return { ok: false, error: 'invalid_episode', embodimentId: emb.id };
        }
        if (epIds[ep.id]) {
          return { ok: false, error: 'duplicate_episode_id', episodeId: ep.id };
        }
        epIds[ep.id] = true;
        if (!validString(ep.taskId) || typeof ep.success === 'undefined') {
          return { ok: false, error: 'invalid_episode', episodeId: ep.id };
        }
        if (!Number.isFinite(Date.parse(ep.startedAt)) || !(Number(ep.durationSec) > 0)) {
          return { ok: false, error: 'invalid_episode_time', episodeId: ep.id };
        }
        episodes++;
      }
    }
    return { ok: true, embodimentCount: sub.embodiments.length, episodeCount: episodes };
  }

  // ---------- evidence checks ----------

  function isHoldout(ep, tp) {
    if (ep.split === 'holdout') return true;
    if (ep.split === 'public') return false;
    return tp.holdoutTasks.indexOf(ep.taskId) >= 0;
  }

  // Longest unbroken run: consecutive episodes inside the same session whose
  // wall-clock gap is <= maxGapSec. Also reports session count and wall-clock span.
  function blockStats(episodes, maxGapSec) {
    if (!episodes.length) {
      return { longestContinuousSec: 0, longestBlockEpisodes: 0, episodeSec: 0, wallClockSpanSec: 0, sessions: 0, blocks: 0 };
    }
    var sorted = episodes.slice().sort(byStart);
    var longest = sorted[0].durationSec, longestCount = 1, cur = sorted[0].durationSec, curCount = 1;
    var blocks = 1, sessions = {};
    sessions[sorted[0].sessionId] = true;
    for (var i = 1; i < sorted.length; i++) {
      var prev = sorted[i - 1], e = sorted[i];
      sessions[e.sessionId] = true;
      var gap = (e.startMs - (prev.startMs + prev.durationSec * 1000)) / 1000;
      if (e.sessionId === prev.sessionId && gap <= maxGapSec) {
        cur += e.durationSec;
        curCount++;
      } else {
        blocks++;
        cur = e.durationSec;
        curCount = 1;
      }
      if (cur > longest) { longest = cur; longestCount = curCount; }
    }
    var last = sorted[sorted.length - 1];
    var span = (last.startMs + last.durationSec * 1000 - sorted[0].startMs) / 1000;
    var episodeSec = sorted.reduce(function (s, e) { return s + e.durationSec; }, 0);
    return {
      longestContinuousSec: round(longest, 2),
      longestBlockEpisodes: longestCount,
      episodeSec: round(episodeSec, 2),
      wallClockSpanSec: round(span, 1),
      sessions: Object.keys(sessions).length,
      blocks: blocks
    };
  }

  function summarizeEmbodiment(raw, tp, policy) {
    var eps = raw.episodes.map(normalizeEpisode).sort(byStart);
    var n = eps.length;
    var successes = eps.filter(function (e) { return e.success; }).length;
    var successRate = n ? successes / n : 0;

    var holdoutEps = eps.filter(function (e) { return isHoldout(e, tp); });
    var coveredMap = {};
    holdoutEps.forEach(function (e) { if (tp.holdoutTasks.indexOf(e.taskId) >= 0) coveredMap[e.taskId] = true; });
    var coveredHoldout = Object.keys(coveredMap);
    var missingHoldout = tp.holdoutTasks.filter(function (t) { return !coveredMap[t]; });
    var declaredTasks = tp.publicTasks.concat(tp.holdoutTasks);
    var unknownTasks = [];
    eps.forEach(function (e) {
      if (declaredTasks.length && declaredTasks.indexOf(e.taskId) < 0 && unknownTasks.indexOf(e.taskId) < 0) unknownTasks.push(e.taskId);
    });

    // telemetry
    var hzVals = eps.map(function (e) { return e.controlHz; }).filter(isFin);
    var latVals = eps.map(function (e) { return e.inferenceLatencyMs; }).filter(isFin);
    var hzMean = hzVals.length ? round(mean(hzVals), 2) : null;
    var latP50 = percentile(latVals, 50);
    var latP95 = percentile(latVals, 95);
    var latMax = latVals.length ? Math.max.apply(null, latVals) : null;
    var claimedHz = num(raw.controlHz, null);
    var claimedP50 = num(raw.inferenceLatencyMs && raw.inferenceLatencyMs.p50, null);
    var claimedP95 = num(raw.inferenceLatencyMs && raw.inferenceLatencyMs.p95, null);
    var policyHz = num(raw.policyHz, null);
    var telemetry = [];
    if (claimedHz && hzMean != null) {
      var hzDev = Math.abs(hzMean - claimedHz) / claimedHz;
      if (hzDev > policy.maxControlHzDeviation) {
        telemetry.push({ field: 'controlHz', claimed: claimedHz, measured: hzMean, deviationPct: pct(hzDev) });
      }
    }
    if (claimedP50 && latP50 != null) {
      var latDev = Math.abs(latP50 - claimedP50) / claimedP50;
      if (latDev > policy.maxLatencyDeviation) {
        telemetry.push({ field: 'inferenceLatencyP50Ms', claimed: claimedP50, measured: latP50, deviationPct: pct(latDev) });
      }
    }
    if (policyHz && latP50 != null) {
      var budgetMs = 1000 / policyHz;
      if (latP50 > budgetMs * 1.1) {
        telemetry.push({
          field: 'policyHz_vs_latency', claimedPolicyHz: policyHz,
          syncBudgetMs: round(budgetMs, 1), measuredP50Ms: latP50,
          note: 'synchronous budget; action chunking may legitimately exceed it — confirm the design'
        });
      }
    }

    // duplicate action fingerprints
    var fpCount = {};
    eps.forEach(function (e) { if (e.actionFingerprint) fpCount[e.actionFingerprint] = (fpCount[e.actionFingerprint] || 0) + 1; });
    var dupFps = Object.keys(fpCount).filter(function (k) { return fpCount[k] > 1; });
    var dupEpisodes = dupFps.reduce(function (s, k) { return s + fpCount[k]; }, 0);

    // grasp recovery + cost
    var misses = eps.reduce(function (s, e) { return s + e.graspMisses; }, 0);
    var recoveries = eps.reduce(function (s, e) { return s + e.graspRecoveries; }, 0);
    var costVals = eps.map(function (e) { return e.costUsd; }).filter(isFin);
    var totalCost = costVals.reduce(function (s, x) { return s + x; }, 0);
    var costPerAttempt = costVals.length && n ? totalCost / n : null;
    var costPerSuccess = costVals.length && successes ? totalCost / successes : null;

    var continuous = blockStats(eps, policy.maxGapSec);

    var reasons = [];
    if (n < policy.minEpisodesPerEmbodiment) {
      reasons.push({ code: 'insufficient_episodes', severity: 'review', evidence: true, value: { episodes: n, required: policy.minEpisodesPerEmbodiment } });
    }
    if (tp.holdoutTasks.length > 0 && missingHoldout.length) {
      reasons.push({
        code: 'holdout_coverage_incomplete', severity: 'review', evidence: true,
        value: { coveredHoldoutTasks: coveredHoldout.length, declaredHoldoutTasks: tp.holdoutTasks.length, missingHoldoutTasks: missingHoldout }
      });
    }
    if (unknownTasks.length) {
      reasons.push({ code: 'unknown_task_evidence', severity: 'review', evidence: true, value: { taskIds: unknownTasks } });
    }
    if (telemetry.length) {
      reasons.push({ code: 'telemetry_inconsistent', severity: 'review', value: telemetry });
    }

    var verdict = reasons.some(function (r) { return r.severity === 'block'; }) ? 'REJECT'
      : (reasons.length ? 'REVIEW' : 'ACCEPT');

    return {
      id: raw.id,
      vendor: validString(raw.vendor) ? raw.vendor : null,
      model: validString(raw.model) ? raw.model : null,
      gripper: validString(raw.gripper) ? raw.gripper : null,
      episodes: n,
      successes: successes,
      successRate: round(successRate, 6),
      successRatePct: pct(successRate),
      claims: {
        controlHz: claimedHz, policyHz: policyHz,
        inferenceLatencyP50Ms: claimedP50, inferenceLatencyP95Ms: claimedP95
      },
      measured: {
        controlHz: hzMean,
        inferenceLatencyP50Ms: latP50,
        inferenceLatencyP95Ms: latP95,
        inferenceLatencyMaxMs: latMax
      },
      holdout: {
        episodes: holdoutEps.length,
        coveredTasks: coveredHoldout,
        declaredTasks: tp.holdoutTasks.length,
        missingTasks: missingHoldout
      },
      telemetry: telemetry,
      duplicates: { fingerprints: dupFps, episodes: dupEpisodes },
      grasp: { misses: misses, recoveries: recoveries, rate: misses ? round(recoveries / misses, 6) : null },
      cost: {
        perAttemptUsd: round(costPerAttempt, 4),
        perSuccessUsd: round(costPerSuccess, 4)
      },
      continuous: continuous,
      reasons: reasons,
      reasonCodes: reasons.map(function (r) { return r.code; }),
      verdict: verdict
    };
  }

  function evaluate(sub) {
    var v = validateSubmission(sub);
    if (!v.ok) throw new Error(v.error);

    var rawPolicy = sub.policy || {};
    var policy = {
      minEmbodiments: Math.max(1, Math.floor(num(rawPolicy.minEmbodiments, DEFAULT_POLICY.minEmbodiments))),
      minEpisodesPerEmbodiment: Math.max(1, Math.floor(num(rawPolicy.minEpisodesPerEmbodiment, DEFAULT_POLICY.minEpisodesPerEmbodiment))),
      maxEmbodimentSpreadPp: Math.max(0, num(rawPolicy.maxEmbodimentSpreadPp, DEFAULT_POLICY.maxEmbodimentSpreadPp)),
      maxClaimGapPp: Math.max(0, num(rawPolicy.maxClaimGapPp, DEFAULT_POLICY.maxClaimGapPp)),
      maxGapSec: Math.max(0, num(rawPolicy.maxGapSec, DEFAULT_POLICY.maxGapSec)),
      continuousToleranceRatio: clamp(num(rawPolicy.continuousToleranceRatio, DEFAULT_POLICY.continuousToleranceRatio), 0, 1),
      maxControlHzDeviation: clamp(num(rawPolicy.maxControlHzDeviation, DEFAULT_POLICY.maxControlHzDeviation), 0, 10),
      maxLatencyDeviation: clamp(num(rawPolicy.maxLatencyDeviation, DEFAULT_POLICY.maxLatencyDeviation), 0, 100)
    };

    var tp = normalizeTaskPack(sub.taskPack);
    var claim = normalizeClaim(sub.vendorClaim);
    var embodiments = sub.embodiments.map(function (e) { return summarizeEmbodiment(e, tp, policy); });

    var reasons = [];
    embodiments.forEach(function (e) {
      e.reasons.forEach(function (r) { reasons.push(Object.assign({ embodimentId: e.id }, r)); });
    });

    // Global: enough embodiments to talk about "cross-embodiment"
    if (embodiments.length < policy.minEmbodiments) {
      reasons.push({
        code: 'insufficient_embodiments', severity: 'review', evidence: true,
        value: { embodiments: embodiments.length, required: policy.minEmbodiments }
      });
    }
    // Global: hidden tasks must be declared as a protocol
    if (tp.holdoutTasks.length === 0) {
      reasons.push({ code: 'holdout_tasks_undeclared', severity: 'review', evidence: true, value: { declaredHoldoutTasks: 0 } });
    }

    // Global: spliced continuous-run claim
    var bestCont = null;
    embodiments.forEach(function (e) {
      if (!bestCont || e.continuous.longestContinuousSec > bestCont.continuous.longestContinuousSec) bestCont = e;
    });
    var longestContinuousSec = bestCont ? bestCont.continuous.longestContinuousSec : 0;
    if (claim.continuousSec > 0 && longestContinuousSec < claim.continuousSec * policy.continuousToleranceRatio) {
      reasons.push({
        code: 'spliced_evidence', severity: 'block',
        value: {
          claimedSec: claim.continuousSec,
          longestContinuousSec: longestContinuousSec,
          longestBlockEpisodes: bestCont.continuous.longestBlockEpisodes,
          sessionsUsed: bestCont.continuous.sessions,
          wallClockSpanSec: bestCont.continuous.wallClockSpanSec,
          episodeSec: bestCont.continuous.episodeSec,
          embodimentId: bestCont.id,
          toleranceRatio: policy.continuousToleranceRatio
        }
      });
    }

    // Global: duplicated action fingerprints inside any embodiment
    var dupItems = embodiments.filter(function (e) { return e.duplicates.fingerprints.length; }).map(function (e) {
      return { embodimentId: e.id, fingerprints: e.duplicates.fingerprints, episodes: e.duplicates.episodes };
    });
    if (dupItems.length) {
      reasons.push({ code: 'duplicate_evidence', severity: 'block', value: dupItems });
    }

    // Cross-embodiment stability (equal embodiment weighting)
    var ranked = embodiments.slice().sort(function (a, b) { return b.successRate - a.successRate; });
    var best = ranked[0], worst = ranked[ranked.length - 1];
    var equalMean = mean(embodiments.map(function (e) { return e.successRate; }));
    var spread = best && worst ? best.successRate - worst.successRate : 0;
    var spreadPp = pct(spread);
    if (embodiments.length > 1 && spreadPp > policy.maxEmbodimentSpreadPp) {
      reasons.push({
        code: 'cross_embodiment_instability', severity: claim.crossEmbodiment ? 'block' : 'review',
        value: {
          best: { embodimentId: best.id, successRatePct: best.successRatePct },
          worst: { embodimentId: worst.id, successRatePct: worst.successRatePct },
          spreadPp: spreadPp,
          claimedCrossEmbodiment: claim.crossEmbodiment
        }
      });
    }

    // Vendor headline claim vs measured equal-embodiment success
    var claimedPct = claim.successRate == null ? null : pct(claim.successRate);
    var measuredPct = pct(equalMean);
    var claimGapPp = claimedPct == null ? null : round(claimedPct - measuredPct, 2);
    if (claimGapPp != null && claimGapPp > policy.maxClaimGapPp) {
      var severe = claimGapPp > policy.maxClaimGapPp * 2;
      reasons.push({
        code: 'claim_mismatch', severity: severe ? 'block' : 'review',
        value: { claimedPct: claimedPct, measuredPct: measuredPct, gapPp: claimGapPp, tolerancePp: policy.maxClaimGapPp }
      });
    }

    var verdict = reasons.some(function (r) { return r.severity === 'block'; }) ? 'REJECT'
      : (reasons.length ? 'REVIEW' : 'ACCEPT');

    // Pooled multi-dimensional metrics
    var totalEpisodes = embodiments.reduce(function (s, e) { return s + e.episodes; }, 0);
    var totalSuccesses = embodiments.reduce(function (s, e) { return s + e.successes; }, 0);
    var totalHoldoutEpisodes = embodiments.reduce(function (s, e) { return s + e.holdout.episodes; }, 0);
    var misses = embodiments.reduce(function (s, e) { return s + e.grasp.misses; }, 0);
    var recoveries = embodiments.reduce(function (s, e) { return s + e.grasp.recoveries; }, 0);
    function pooledCost(key) {
      var list = embodiments.map(function (e) { return e.cost[key]; }).filter(isFin);
      return list.length ? round(mean(list), 4) : null;
    }
    var latP50Values = embodiments.map(function (e) { return e.measured.inferenceLatencyP50Ms; }).filter(isFin);
    var latP95Values = embodiments.map(function (e) { return e.measured.inferenceLatencyP95Ms; }).filter(isFin);
    var hzValues = embodiments.map(function (e) { return e.measured.controlHz; }).filter(isFin);
    var allReasons = reasons;
    var evidenceSufficient = !allReasons.some(function (r) { return r.evidence === true; });

    var report = {
      schema: REPORT_SCHEMA,
      template: 'evaluation-evidence-audit',
      submissionId: validString(sub.submissionId) ? sub.submissionId : 'local-eval-submission',
      taskPack: tp,
      vendor: sub.vendor && typeof sub.vendor === 'object' ? sub.vendor : null,
      vendorClaim: claim.successRate != null || claim.continuousSec > 0 || claim.crossEmbodiment
        ? { successRate: claim.successRate, successRatePct: claimedPct, crossEmbodiment: claim.crossEmbodiment, continuousSec: claim.continuousSec, source: claim.source }
        : null,
      generatedAt: new Date().toISOString(),
      toolVersion: '0.1.0',
      method: {
        unit: 'embodiment',
        weighting: 'equal_embodiment_for_headline_success',
        continuousBlock: 'same_session_and_gap_lte_maxGapSec',
        percentile: 'nearest_rank',
        verdicts: 'ACCEPT (0) / REVIEW (2) / REJECT (1)',
        caveat: 'Audits indicators in submitted evidence only. It cannot prove a log is authentic if the log itself is fabricated, and it is not an official benchmark or certification.'
      },
      policy: policy,
      verdict: verdict,
      summary: {
        embodiments: embodiments.length,
        episodes: totalEpisodes,
        successes: totalSuccesses,
        holdoutEpisodes: totalHoldoutEpisodes,
        measuredSuccessRate: round(equalMean, 6),
        measuredSuccessRatePct: measuredPct,
        claimedSuccessRate: claim.successRate,
        claimedSuccessRatePct: claimedPct,
        claimGapPp: claimGapPp,
        crossEmbodimentSpreadPp: spreadPp,
        crossEmbodimentSdPp: round(sd(embodiments.map(function (e) { return e.successRate; })) * 100, 2),
        bestEmbodiment: best ? { id: best.id, successRatePct: best.successRatePct } : null,
        worstEmbodiment: worst ? { id: worst.id, successRatePct: worst.successRatePct } : null,
        claimedContinuousSec: claim.continuousSec > 0 ? claim.continuousSec : null,
        longestContinuousSec: longestContinuousSec,
        continuousEmbodimentId: bestCont ? bestCont.id : null,
        sessionsUsed: bestCont ? bestCont.continuous.sessions : 0,
        wallClockSpanSec: bestCont ? bestCont.continuous.wallClockSpanSec : 0,
        graspMisses: misses,
        graspRecoveries: recoveries,
        graspRecoveryRatePct: misses ? pct(recoveries / misses) : null,
        costPerAttemptUsd: pooledCost('perAttemptUsd'),
        costPerSuccessUsd: pooledCost('perSuccessUsd'),
        latencyP50Ms: percentile(latP50Values, 50),
        latencyP95Ms: percentile(latP95Values, 50),
        controlHzRange: hzValues.length ? { min: Math.min.apply(null, hzValues), max: Math.max.apply(null, hzValues) } : null,
        evidenceSufficient: evidenceSufficient,
        blockingReasons: allReasons.filter(function (r) { return r.severity === 'block'; }).length,
        reviewReasons: allReasons.filter(function (r) { return r.severity === 'review'; }).length
      },
      metrics: {
        successRate: { measured: round(equalMean, 6), measuredPct: measuredPct, claimedPct: claimedPct, gapPp: claimGapPp, aggregation: 'equal_embodiment' },
        crossEmbodiment: { best: best ? best.id : null, worst: worst ? worst.id : null, spreadPp: spreadPp, sdPp: round(sd(embodiments.map(function (e) { return e.successRate; })) * 100, 2) },
        controlHz: { perEmbodiment: embodiments.map(function (e) { return { id: e.id, claimed: e.claims.controlHz, measured: e.measured.controlHz }; }) },
        inferenceLatency: { p50Ms: percentile(latP50Values, 50), p95Ms: percentile(latP95Values, 50), perEmbodiment: embodiments.map(function (e) { return { id: e.id, claimedP50Ms: e.claims.inferenceLatencyP50Ms, measuredP50Ms: e.measured.inferenceLatencyP50Ms, measuredP95Ms: e.measured.inferenceLatencyP95Ms, maxMs: e.measured.inferenceLatencyMaxMs }; }) },
        graspRecovery: { misses: misses, recoveries: recoveries, rate: misses ? round(recoveries / misses, 6) : null, ratePct: misses ? pct(recoveries / misses) : null },
        continuous: { claimedSec: claim.continuousSec > 0 ? claim.continuousSec : null, longestContinuousSec: longestContinuousSec, sessionsUsed: bestCont ? bestCont.continuous.sessions : 0, wallClockSpanSec: bestCont ? bestCont.continuous.wallClockSpanSec : 0, embodimentId: bestCont ? bestCont.id : null },
        unitCost: { perAttemptUsd: pooledCost('perAttemptUsd'), perSuccessUsd: pooledCost('perSuccessUsd') }
      },
      embodiments: embodiments,
      reasons: allReasons,
      recommendation: verdict === 'REJECT'
        ? 'Reject this submission as acceptance evidence. Spliced, duplicated, unstable or overstated evidence cannot support the claim; request a clean rerun on the full task pack.'
        : (verdict === 'REVIEW'
          ? 'Do not accept yet. Evidence is incomplete or telemetry is inconsistent; request the missing holdout runs or raw logs.'
          : 'Evidence audit accepted. Submitted evidence is internally consistent and covers the declared task pack; this is not a certification.'),
      recommendationZh: verdict === 'REJECT'
        ? '拒绝将这份提交作为验收依据：拼接、重复、跨本体塌陷或夸大宣称的证据不能支撑结论，要求在完整任务包上重跑。'
        : (verdict === 'REVIEW'
          ? '暂不接受：证据不完整或遥测不自洽，请补充隐藏任务试跑或原始日志。'
          : '证据核查通过：提交材料内部自洽并覆盖了声明的任务包；这不构成官方认证。')
    };
    report.ci = toCIContract(report);
    return report;
  }

  function toCIContract(report) {
    var s = report.summary;
    return {
      schema: CI_SCHEMA,
      template: 'evaluation-evidence-audit',
      submissionId: report.submissionId,
      taskPackId: report.taskPack.id,
      verdict: report.verdict,
      exitCode: report.verdict === 'REJECT' ? 1 : (report.verdict === 'REVIEW' ? 2 : 0),
      evidenceSufficient: s.evidenceSufficient,
      metrics: {
        measuredSuccessRatePct: s.measuredSuccessRatePct,
        claimedSuccessRatePct: s.claimedSuccessRatePct,
        claimGapPp: s.claimGapPp,
        crossEmbodimentSpreadPp: s.crossEmbodimentSpreadPp,
        longestContinuousSec: s.longestContinuousSec,
        claimedContinuousSec: s.claimedContinuousSec,
        graspRecoveryRatePct: s.graspRecoveryRatePct,
        latencyP95Ms: s.latencyP95Ms,
        costPerSuccessUsd: s.costPerSuccessUsd
      },
      blockingReasons: report.reasons.filter(function (r) { return r.severity === 'block'; }),
      reviewReasons: report.reasons.filter(function (r) { return r.severity === 'review'; }),
      embodimentVerdicts: report.embodiments.map(function (e) {
        return { id: e.id, verdict: e.verdict, successRatePct: e.successRatePct, reasons: e.reasonCodes };
      })
    };
  }

  // ---------- built-in demo ----------
  // 3 embodiments × 10 episodes. The submission claims 72% cross-embodiment
  // success and a 58-second continuous run. The evidence says: 56.67% equal-
  // embodiment success (80 / 70 / 20), a 60 pp spread, a longest unbroken
  // block of 13.5 s across 4 sessions and a 73-minute wall-clock span,
  // one duplicated action fingerprint, and telemetry that does not match the
  // claims -> REJECT, exit 1.
  function demo() {
    function at(baseIso, offsetSec) {
      return new Date(Date.parse(baseIso) + offsetSec * 1000).toISOString();
    }
    function build(baseIso, rows) {
      return rows.map(function (r) {
        return {
          id: r.id,
          taskId: r.task,
          split: r.split || (r.task.indexOf('-holdout') >= 0 ? 'holdout' : 'public'),
          sessionId: r.sess,
          startedAt: at(baseIso, r.at),
          durationSec: r.dur,
          success: !!r.ok,
          failureType: r.ok ? null : (r.fail || 'unspecified'),
          retries: 0, interventions: 0,
          graspMisses: r.miss || 0, graspRecoveries: r.rec || 0,
          controlHz: r.hz, inferenceLatencyMs: r.lat, costUsd: r.cost,
          actionFingerprint: r.fp || null
        };
      });
    }

    var a1 = build('2026-12-18T10:00:00Z', [
      { id: 'a1-01', task: 'pick-cube', sess: 'sess-a-01', at: 0, dur: 6.2, ok: 1, hz: 50, lat: 185, cost: 0.42, fp: 'af:a1-01' },
      { id: 'a1-02', task: 'drawer-open', sess: 'sess-a-01', at: 9, dur: 5.8, ok: 1, hz: 50, lat: 190, cost: 0.40, fp: 'af:a1-02' },
      { id: 'a1-03', task: 'peg-insert', sess: 'sess-a-01', at: 25, dur: 7.0, ok: 0, fail: 'peg_jam', hz: 48, lat: 180, cost: 0.44, fp: 'af:a1-03' },
      { id: 'a1-04', task: 'pick-cube', sess: 'sess-a-02', at: 1440, dur: 6.5, ok: 1, hz: 51, lat: 175, cost: 0.41, fp: 'af:a1-04' },
      { id: 'a1-05', task: 'peg-insert', sess: 'sess-a-02', at: 1450.5, dur: 5.5, ok: 1, hz: 49, lat: 182, cost: 0.43, fp: 'af:a1-05' },
      { id: 'a1-06', task: 'drawer-open', sess: 'sess-a-02', at: 1500, dur: 8.0, ok: 1, hz: 50, lat: 190, cost: 0.45, fp: 'af:a1-06' },
      { id: 'a1-07', task: 'pick-cube', sess: 'sess-a-03', at: 2460, dur: 7.5, ok: 1, hz: 52, lat: 180, cost: 0.42, fp: 'af:a1-07' },
      { id: 'a1-08', task: 'bin-pick-holdout', sess: 'sess-a-03', at: 2471, dur: 6.0, ok: 1, hz: 50, lat: 178, cost: 0.40, fp: 'af:a1-08' },
      { id: 'a1-09', task: 'cable-insert-holdout', sess: 'sess-a-04', at: 4380, dur: 9.0, ok: 1, hz: 50, lat: 185, cost: 0.46, fp: 'af:a1-09' },
      { id: 'a1-10', task: 'peg-insert', sess: 'sess-a-04', at: 4400, dur: 6.8, ok: 0, fail: 'grasp_miss', hz: 49, lat: 181, cost: 0.43, fp: 'af:a1-10', miss: 1 }
    ]);

    var a2 = build('2026-12-18T14:00:00Z', [
      { id: 'a2-01', task: 'pick-cube', sess: 'sess-b-01', at: 0, dur: 6.0, ok: 1, hz: 50, lat: 408, cost: 0.42, fp: 'af:a2-01' },
      { id: 'a2-02', task: 'drawer-open', sess: 'sess-b-01', at: 8, dur: 5.6, ok: 1, hz: 50, lat: 412, cost: 0.40, fp: 'af:a2-02' },
      { id: 'a2-03', task: 'peg-insert', sess: 'sess-b-01', at: 20, dur: 6.4, ok: 1, hz: 49, lat: 420, cost: 0.41, fp: 'af:a2-03' },
      { id: 'a2-04', task: 'pick-cube', sess: 'sess-b-01', at: 180, dur: 6.1, ok: 0, fail: 'timeout', hz: 50, lat: 415, cost: 0.39, fp: 'af:a2-04' },
      { id: 'a2-05', task: 'drawer-open', sess: 'sess-b-02', at: 1200, dur: 5.9, ok: 1, hz: 50, lat: 405, cost: 0.40, fp: 'af:a2-05' },
      { id: 'a2-06', task: 'peg-insert', sess: 'sess-b-02', at: 1209, dur: 6.6, ok: 0, fail: 'timeout', hz: 50, lat: 410, cost: 0.42, fp: 'af:a2-06' },
      { id: 'a2-07', task: 'pick-cube', sess: 'sess-b-02', at: 1230, dur: 6.2, ok: 1, hz: 50, lat: 418, cost: 0.41, fp: 'af:a2-dup-07' },
      { id: 'a2-08', task: 'pick-cube', sess: 'sess-b-02', at: 1244, dur: 6.2, ok: 1, hz: 50, lat: 411, cost: 0.41, fp: 'af:a2-dup-07' },
      { id: 'a2-09', task: 'bin-pick-holdout', sess: 'sess-b-02', at: 1440, dur: 7.0, ok: 1, hz: 50, lat: 409, cost: 0.43, fp: 'af:a2-09' },
      { id: 'a2-10', task: 'drawer-open', sess: 'sess-b-02', at: 1500, dur: 6.5, ok: 0, fail: 'grasp_miss', hz: 50, lat: 416, cost: 0.40, fp: 'af:a2-10', miss: 1 }
    ]);

    var x1 = build('2026-12-18T16:00:00Z', [
      { id: 'x1-01', task: 'pick-cube', sess: 'sess-c-01', at: 0, dur: 8.0, ok: 1, hz: 14, lat: 176, cost: 0.52, fp: 'af:x1-01' },
      { id: 'x1-02', task: 'drawer-open', sess: 'sess-c-01', at: 15, dur: 7.2, ok: 0, fail: 'grasp_miss', hz: 15, lat: 181, cost: 0.50, fp: 'af:x1-02', miss: 1 },
      { id: 'x1-03', task: 'peg-insert', sess: 'sess-c-01', at: 28, dur: 9.1, ok: 0, fail: 'grasp_miss', hz: 13, lat: 190, cost: 0.55, fp: 'af:x1-03', miss: 1 },
      { id: 'x1-04', task: 'pick-cube', sess: 'sess-c-01', at: 45, dur: 8.4, ok: 0, fail: 'slip', hz: 16, lat: 172, cost: 0.51, fp: 'af:x1-04' },
      { id: 'x1-05', task: 'drawer-open', sess: 'sess-c-01', at: 70, dur: 7.6, ok: 1, hz: 14, lat: 185, cost: 0.50, fp: 'af:x1-05', miss: 1, rec: 1 },
      { id: 'x1-06', task: 'peg-insert', sess: 'sess-c-02', at: 300, dur: 9.0, ok: 0, fail: 'timeout', hz: 15, lat: 178, cost: 0.54, fp: 'af:x1-06', miss: 1 },
      { id: 'x1-07', task: 'pick-cube', sess: 'sess-c-02', at: 322, dur: 8.2, ok: 0, fail: 'grasp_miss', hz: 14, lat: 186, cost: 0.51, fp: 'af:x1-07', miss: 1 },
      { id: 'x1-08', task: 'drawer-open', sess: 'sess-c-02', at: 345, dur: 7.8, ok: 0, fail: 'grasp_miss', hz: 13, lat: 180, cost: 0.53, fp: 'af:x1-08', miss: 1 },
      { id: 'x1-09', task: 'peg-insert', sess: 'sess-c-02', at: 370, dur: 8.9, ok: 0, fail: 'slip', hz: 15, lat: 174, cost: 0.52, fp: 'af:x1-09' },
      { id: 'x1-10', task: 'pick-cube', sess: 'sess-c-02', at: 400, dur: 8.6, ok: 0, fail: 'grasp_miss', hz: 14, lat: 183, cost: 0.50, fp: 'af:x1-10', miss: 1 }
    ]);

    return {
      schema: SCHEMA,
      submissionId: 'eval-audit-3-bodies-v1',
      vendor: { name: 'Northwind Robotics (illustrative)', claim: 'One policy across three bodies' },
      taskPack: {
        id: 'rp-manip-open-v1',
        name: 'Open manipulation pack (3 public + 2 holdout tasks)',
        publicTasks: ['pick-cube', 'drawer-open', 'peg-insert'],
        holdoutTasks: ['bin-pick-holdout', 'cable-insert-holdout']
      },
      vendorClaim: {
        successRate: 0.72,
        successRatePct: 72,
        crossEmbodiment: true,
        continuousSec: 58,
        source: 'demo claim — illustrative numbers, not a real vendor'
      },
      embodiments: [
        { id: 'emb-a1', vendor: 'Vendor A', model: 'A1 humanoid', gripper: 'parallel-2f', controlHz: 50, policyHz: 5, inferenceLatencyMs: { p50: 180, p95: 320 }, episodes: a1 },
        { id: 'emb-a2', vendor: 'Vendor A', model: 'A2 humanoid', gripper: 'parallel-2f', controlHz: 50, policyHz: 5, inferenceLatencyMs: { p50: 120, p95: 200 }, episodes: a2 },
        { id: 'emb-x1', vendor: 'Vendor B (OEM)', model: 'X1 quadruped-arm', gripper: 'dexterous-3f', controlHz: 30, policyHz: 15, inferenceLatencyMs: { p50: 180, p95: 300 }, episodes: x1 }
      ],
      policy: DEFAULT_POLICY
    };
  }

  RO.evalAudit = {
    SCHEMA: SCHEMA,
    REPORT_SCHEMA: REPORT_SCHEMA,
    CI_SCHEMA: CI_SCHEMA,
    DEFAULT_POLICY: DEFAULT_POLICY,
    validateSubmission: validateSubmission,
    blockStats: blockStats,
    evaluate: evaluate,
    toCIContract: toCIContract,
    demo: demo
  };
})(typeof window !== 'undefined' ? window : globalThis);
