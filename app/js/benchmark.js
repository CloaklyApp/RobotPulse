/**
 * benchmark.js — 行业对标分位库（纯本地，零上传）
 * ---------------------------------------------------------------
 * 把"你的分数是多少"升级为"你的分数在行业里处于什么位置"。
 *
 * 数据来源两类：
 *   1) 内置参考基准（ILLUSTRATIVE）：一组用于演示分位算法的样本分布，
 *      明确标注为示例，绝不冒充真实行业统计；
 *   2) 用户本地导入的真实基准 JSON（LocalStorage），零上传——延续合规定位。
 *
 * 分位算法：对基准分布排序后，计算"有多少比例样本得分 <= 你的得分"，
 * 即 percentile rank。导出对标卡时连同基准来源/样本数一起附上，保证可复算。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};
  var LS_KEY = 'robotpulse-benchmark';
  var METRIC_IDS = ['time-sync', 'frame-drop', 'calib-drift', 'topic-missing', 'duplicate', 'integrity'];

  // 参考基准：演示用样本分布（非真实行业统计）。每个样本含总分 + 6 维分数。
  // 用确定性数据保证可复现；真实数据请通过导入覆盖。
  var ILLUSTRATIVE = {
    source: 'illustrative',
    label: 'Reference distribution (illustrative)',
    labelZh: '参考分布（示例数据）',
    note: 'Demonstration-only distribution. Import a real benchmark for meaningful percentiles.',
    noteZh: '仅用于演示算法，非真实行业统计。导入真实基准后分位才有参考意义。',
    samples: buildIllustrativeSamples()
  };

  function buildIllustrativeSamples() {
    // 60 个样本：总分分布偏中高（模拟"已清洗后送检"的数据集），6 维围绕总分波动。
    var out = [], seed = 7;
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    for (var i = 0; i < 60; i++) {
      var base = 55 + Math.round(rnd() * 43); // 55..98
      var s = {};
      METRIC_IDS.forEach(function (id) {
        s[id] = Math.max(0, Math.min(100, Math.round(base + (rnd() - 0.5) * 24)));
      });
      out.push({ healthScore: base, metrics: s });
    }
    return out;
  }

  function load() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(LS_KEY);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && Array.isArray(obj.samples) && obj.samples.length) return obj;
      }
    } catch (e) {}
    return ILLUSTRATIVE;
  }
  function save(obj) {
    if (!obj || !Array.isArray(obj.samples) || !obj.samples.length) return false;
    try {
      global.localStorage.setItem(LS_KEY, JSON.stringify(obj));
      return true;
    } catch (e) { return false; }
  }
  function isIllustrative(bench) { return !bench || bench.source === 'illustrative'; }

  // percentile rank: 比例 of samples with value <= x
  function percentile(sortedAsc, x) {
    if (!sortedAsc.length) return null;
    var lo = 0, hi = sortedAsc.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (sortedAsc[mid] <= x) lo = mid + 1; else hi = mid; }
    return Math.round(lo / sortedAsc.length * 100);
  }

  /**
   * 计算对标结果。
   * @param report 当前体检报告（含 healthScore 与 metrics[].score）
   * @param bench  基准（可选，默认 load()）
   */
  function compare(report, bench) {
    bench = bench || load();
    if (!report || !bench.samples || !bench.samples.length) return null;
    var totalAsc = bench.samples.map(function (s) { return s.healthScore; }).sort(function (a, b) { return a - b; });
    var byMetric = {};
    METRIC_IDS.forEach(function (id) {
      var vals = bench.samples.map(function (s) {
        return (s.metrics && typeof s.metrics[id] === 'number') ? s.metrics[id] : s.healthScore;
      }).sort(function (a, b) { return a - b; });
      byMetric[id] = vals;
    });
    var dims = (report.metrics || []).map(function (m) {
      return { id: m.id, name: m.name, nameEn: m.nameEn, score: m.score,
        percentile: percentile(byMetric[m.id] || totalAsc, m.score) };
    });
    return {
      schema: 'robotpulse-benchmark-compare/v1',
      generatedAt: new Date().toISOString(),
      benchmark: {
        source: bench.source, label: bench.label, labelZh: bench.labelZh,
        note: bench.note, noteZh: bench.noteZh, sampleCount: bench.samples.length,
        illustrative: isIllustrative(bench)
      },
      overall: { score: report.healthScore, percentile: percentile(totalAsc, report.healthScore) },
      dimensions: dims
    };
  }

  // 校验导入的基准 JSON 结构
  function validate(obj) {
    if (!obj || !Array.isArray(obj.samples) || !obj.samples.length) return { ok: false, error: 'missing samples' };
    for (var i = 0; i < obj.samples.length; i++) {
      var s = obj.samples[i];
      if (!s || typeof s.healthScore !== 'number' || s.healthScore < 0 || s.healthScore > 100) {
        return { ok: false, error: 'sample ' + i + ' has invalid healthScore' };
      }
    }
    return { ok: true, count: obj.samples.length };
  }

  RO.benchmark = {
    ILLUSTRATIVE: ILLUSTRATIVE, METRIC_IDS: METRIC_IDS,
    load: load, save: save, compare: compare, validate: validate,
    isIllustrative: isIllustrative, percentile: percentile, LS_KEY: LS_KEY
  };
})(typeof window !== 'undefined' ? window : globalThis);
