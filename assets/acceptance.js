/**
 * acceptance.js — 集成商交付验收单（首屏即时判定，纯本地、零上传）
 * ------------------------------------------------------------
 * 把粘贴的两组数字（基线 / 候选：成功率 %、每小时成功次数、干预率 %）
 * 直接判成与五道门禁同构的 CI 合约：PASS=0 / REVIEW=2 / BLOCK=1。
 *
 * 验收口径（对齐 fleet-gate.js 的默认阈值）：
 *   - 关键失败一票否决：只要候选出现新的关键失败，直接 BLOCK / exit 1；
 *   - 每小时成功次数下降 > 2%：BLOCK；下降 0–2%：REVIEW；
 *   - 成功率下降 > 2pp：BLOCK；下降 0–2pp：REVIEW；
 *   - 人工干预率上升 > 5pp：BLOCK；上升 0–5pp：REVIEW；
 *   - 输入不全或非法：REVIEW / exit 2（证据不足，绝不静默 PASS）。
 *
 * 不编造因果、不上传数字：所有解析与判定都在浏览器本地完成。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var DEFAULT_THRESHOLDS = {
    maxSuccessDropPp: 2,
    maxThroughputDropPct: 2,
    maxInterventionIncreasePp: 5
  };

  var REASON_TEXT = {
    new_critical_failure: {
      en: 'Critical failure overrides averages — do not sign off',
      zh: '关键失败一票否决——不得签字放行'
    },
    throughput_regression: {
      en: 'Throughput dropped beyond the allowed margin',
      zh: '每小时成功次数下降超出允许范围'
    },
    success_regression: {
      en: 'Success rate dropped beyond the allowed margin',
      zh: '成功率下降超出允许范围'
    },
    intervention_regression: {
      en: 'Manual intervention increased beyond the allowed margin',
      zh: '人工干预率上升超出允许范围'
    },
    marginal_regression: {
      en: 'Small regression inside tolerance — review before sign-off',
      zh: '小幅波动在容差内——签字前需人工复核'
    },
    insufficient_evidence: {
      en: 'Incomplete or invalid numbers — evidence insufficient',
      zh: '数字不完整或格式有误——证据不足'
    }
  };

  function round(v, digits) {
    if (!Number.isFinite(v)) return null;
    var p = Math.pow(10, digits == null ? 2 : digits);
    return Math.round(v * p) / p;
  }

  function validRange(v, lo, hi) {
    return typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
  }

  /**
   * 解析一行粘贴的数字。
   * 接受： "92.5%, 24.86/h, 2%" 或 "92.5, 24.86, 2" 或 "92.5% 24.86次/小时 2%"。
   * 固定顺序：成功率、每小时成功次数、干预率。
   * 返回 { successPct, throughputPerHour, interventionPct }，缺项/非法项为 null。
   */
  function parseLine(input) {
    if (input && typeof input === 'object') {
      return {
        successPct: validRange(Number(input.successPct), 0, 100) ? Number(input.successPct) : null,
        throughputPerHour: validRange(Number(input.throughputPerHour), 0.0001, Infinity) ? Number(input.throughputPerHour) : null,
        interventionPct: validRange(Number(input.interventionPct), 0, 100) ? Number(input.interventionPct) : null
      };
    }
    if (typeof input !== 'string' || !input.trim()) {
      return { successPct: null, throughputPerHour: null, interventionPct: null };
    }
    var re = /(-?\d+(?:\.\d+)?)\s*(%|\/\s*h|次\/小时|每小时|per\s*hour|ph)?/gi;
    var pct = [], rate = null, bare = [], m;
    while ((m = re.exec(input)) !== null) {
      var v = Number(m[1]);
      var unit = (m[2] || '').toLowerCase();
      if (unit === '%') pct.push(v);
      else if (unit) { if (rate === null) rate = v; }
      else bare.push(v);
    }
    return {
      successPct: validRange(pct.length ? pct[0] : bare[0], 0, 100) ? (pct.length ? pct[0] : bare[0]) : null,
      throughputPerHour: validRange(rate !== null ? rate : bare[1], 0.0001, Infinity) ? (rate !== null ? rate : bare[1]) : null,
      interventionPct: validRange(pct.length > 1 ? pct[1] : bare[2], 0, 100) ? (pct.length > 1 ? pct[1] : bare[2]) : null
    };
  }

  function reason(code) {
    return {
      code: code,
      en: (REASON_TEXT[code] || {}).en || code,
      zh: (REASON_TEXT[code] || {}).zh || code
    };
  }

  /** 输入：{ baseline, candidate, criticalFailure, thresholds } */
  function evaluate(input) {
    input = input || {};
    var th = Object.assign({}, DEFAULT_THRESHOLDS, input.thresholds || {});
    var base = parseLine(input.baseline);
    var cand = parseLine(input.candidate);
    var complete = ['successPct', 'throughputPerHour', 'interventionPct'].every(function (k) {
      return base[k] !== null && cand[k] !== null;
    });

    var successDeltaPp = base.successPct !== null && cand.successPct !== null
      ? round(cand.successPct - base.successPct) : null;
    var throughputDelta = base.throughputPerHour !== null && cand.throughputPerHour !== null
      ? round(cand.throughputPerHour - base.throughputPerHour) : null;
    var throughputDeltaPct = base.throughputPerHour && cand.throughputPerHour !== null
      ? round((cand.throughputPerHour - base.throughputPerHour) / base.throughputPerHour * 100) : null;
    var interventionDeltaPp = base.interventionPct !== null && cand.interventionPct !== null
      ? round(cand.interventionPct - base.interventionPct) : null;

    var blocking = [], review = [];
    if (!complete) {
      review.push(reason('insufficient_evidence'));
    } else {
      if (input.criticalFailure === true) blocking.push(reason('new_critical_failure'));
      if (throughputDeltaPct !== null && -throughputDeltaPct > th.maxThroughputDropPct) {
        blocking.push(reason('throughput_regression'));
      }
      if (successDeltaPp !== null && -successDeltaPp > th.maxSuccessDropPp) {
        blocking.push(reason('success_regression'));
      }
      if (interventionDeltaPp !== null && interventionDeltaPp > th.maxInterventionIncreasePp) {
        blocking.push(reason('intervention_regression'));
      }
      if (!blocking.length && (
        (successDeltaPp !== null && successDeltaPp < 0) ||
        (throughputDeltaPct !== null && throughputDeltaPct < 0) ||
        (interventionDeltaPp !== null && interventionDeltaPp > 0)
      )) {
        review.push(reason('marginal_regression'));
      }
    }

    var verdict = blocking.length ? 'BLOCK' : (review.length ? 'REVIEW' : 'PASS');
    var exitCode = verdict === 'PASS' ? 0 : (verdict === 'REVIEW' ? 2 : 1);
    return {
      schema: 'robotpulse.acceptance-result.v1',
      verdict: verdict,
      metrics: {
        baseline: base,
        candidate: cand,
        successDeltaPp: successDeltaPp,
        throughputDelta: throughputDelta,
        throughputDeltaPct: throughputDeltaPct,
        interventionDeltaPp: interventionDeltaPp,
        criticalFailure: input.criticalFailure === true,
        thresholds: th
      },
      blockingReasons: blocking,
      reviewReasons: review,
      signOff: {
        allowed: verdict === 'PASS',
        en: verdict === 'PASS' ? 'Cleared for sign-off' : (verdict === 'REVIEW' ? 'Review required before sign-off' : 'Blocked — do not sign off'),
        zh: verdict === 'PASS' ? '可签字放行' : (verdict === 'REVIEW' ? '需人工复核后签字' : '已拦下——不得签字放行')
      },
      ci: {
        schema: 'robotpulse.acceptance-result.v1',
        verdict: verdict,
        exitCode: exitCode,
        blockingReasons: blocking.map(function (r) { return r.code; }),
        reviewReasons: review.map(function (r) { return r.code; }),
        taskVerdicts: [{ id: 'handoff', verdict: verdict }]
      }
    };
  }

  RO.acceptance = {
    DEFAULT_THRESHOLDS: DEFAULT_THRESHOLDS,
    REASON_TEXT: REASON_TEXT,
    parseLine: parseLine,
    evaluate: evaluate
  };
})(typeof window !== 'undefined' ? window : globalThis);
