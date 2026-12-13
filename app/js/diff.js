/**
 * diff.js — 数据回归对比引擎（baseline vs candidate）
 * -------------------------------------------------------------------
 * 把"单文件体检"升级为"版本间质量管理"：
 *   - 六维指标逐项 Δ（新数据比基线好还是差）
 *   - finding 指纹匹配 → 新增问题 / 已解决问题
 *   - 回归门禁判定（REGRESSED / IMPROVED / STABLE + PASS/FAIL）
 *
 * 为什么这是护城河：CI 真正要的不是"这份数据多少分"，而是
 * "这次采集/这版模型产出的数据，比上一版退步了没有"。纯本地计算，
 * 无需上传，配合 .robotpulse.yml 契约即可做数据回归门禁。
 *
 * 纯计算、无 DOM 依赖，可在 Node 下单测。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  // 默认回归门禁阈值
  var DEFAULT_DIFF_GATE = {
    maxScoreDrop: 10,      // 总分下降超过 10 分 → 回归
    maxMetricDrop: 15,     // 单维度下降超过 15 分 → 该维度回归
    failOnNewCritical: true // 新增 critical 问题 → 直接 FAIL
  };

  /**
   * finding 指纹：把消息里的数字归一化，用于跨报告匹配"同类问题"。
   * "时间戳偏移 85ms" 与 "时间戳偏移 120ms" → 同一指纹。
   */
  function fingerprint(f) {
    var msg = String(f.message || '')
      .replace(/[\d.]+/g, '#')       // 数字归一
      .replace(/\s+/g, '')           // 去空白
      .slice(0, 40);
    return (f._metric || '') + '|' + msg;
  }

  function indexFindings(metrics) {
    var idx = {};
    (metrics || []).forEach(function (m) {
      (m.findings || []).forEach(function (f) {
        var tagged = Object.assign({}, f, { _metric: m.id });
        var fp = fingerprint(tagged);
        (idx[fp] = idx[fp] || []).push(tagged);
      });
    });
    return idx;
  }

  /**
   * 对比两份体检报告。
   * @param {object} baseline  基线报告（RO.diagnostics.run 的输出）
   * @param {object} candidate 候选报告
   * @param {object} gate      可选门禁阈值
   */
  function compare(baseline, candidate, gate) {
    gate = gate || DEFAULT_DIFF_GATE;
    var bMet = (baseline && baseline.metrics) || [];
    var cMet = (candidate && candidate.metrics) || [];

    // 建立 id → metric 索引
    function byId(list) {
      var m = {}; list.forEach(function (x) { m[x.id] = x; }); return m;
    }
    var bm = byId(bMet), cm = byId(cMet);
    var ids = [];
    bMet.forEach(function (m) { if (ids.indexOf(m.id) < 0) ids.push(m.id); });
    cMet.forEach(function (m) { if (ids.indexOf(m.id) < 0) ids.push(m.id); });

    var perMetric = ids.map(function (id) {
      var b = bm[id], c = cm[id];
      var bs = b ? b.score : 0, cs = c ? c.score : 0;
      var delta = cs - bs;
      var status = !b ? 'new' : !c ? 'removed' : delta > 0 ? 'better' : delta < 0 ? 'worse' : 'same';
      return {
        id: id,
        name: (c || b).name,
        nameEn: (c || b).nameEn || (c || b).name,
        baselineScore: bs,
        candidateScore: cs,
        delta: delta,
        baselineSeverity: b ? b.severity : null,
        candidateSeverity: c ? c.severity : null,
        status: status
      };
    });

    // finding 指纹集合差 → 新增 / 已解决
    var bIdx = indexFindings(bMet), cIdx = indexFindings(cMet);
    function firstOf(idx, fp) { return idx[fp] && idx[fp][0]; }
    var newFps = Object.keys(cIdx).filter(function (fp) { return !bIdx[fp]; });
    var resolvedFps = Object.keys(bIdx).filter(function (fp) { return !cIdx[fp]; });
    var newFindings = newFps.map(function (fp) { return firstOf(cIdx, fp); });
    var resolvedFindings = resolvedFps.map(function (fp) { return firstOf(bIdx, fp); });

    var bScore = baseline ? (baseline.healthScore || 0) : 0;
    var cScore = candidate ? (candidate.healthScore || 0) : 0;
    var scoreDelta = cScore - bScore;

    var regressions = perMetric.filter(function (m) {
      return m.status === 'worse' && (-m.delta) > gate.maxMetricDrop;
    });
    var improvements = perMetric.filter(function (m) {
      return m.status === 'better' && m.delta > gate.maxMetricDrop;
    });

    var newCritical = newFindings.filter(function (f) { return f._metric && false; });
    // critical 以所属维度的 candidate severity 判定（finding 自身不带 severity）
    var criticalMetricIds = perMetric.filter(function (m) { return m.candidateSeverity === 'critical'; }).map(function (m) { return m.id; });
    newCritical = newFindings.filter(function (f) { return criticalMetricIds.indexOf(f._metric) >= 0; });

    var scoreRegressed = scoreDelta < -gate.maxScoreDrop;
    var metricRegressed = regressions.length > 0;
    var criticalRegressed = gate.failOnNewCritical && newCritical.length > 0;
    var passed = !(scoreRegressed || metricRegressed || criticalRegressed);

    var verdict = 'STABLE';
    if (!passed) verdict = 'REGRESSED';
    else if (scoreDelta > gate.maxScoreDrop || improvements.length > 0) verdict = 'IMPROVED';

    return {
      baselineName: baseline ? baseline.dataset : '',
      candidateName: candidate ? candidate.dataset : '',
      baselineScore: bScore,
      candidateScore: cScore,
      scoreDelta: scoreDelta,
      perMetric: perMetric,
      newFindings: newFindings,
      resolvedFindings: resolvedFindings,
      regressions: regressions,
      improvements: improvements,
      newCriticalCount: newCritical.length,
      verdict: verdict,
      passed: passed,
      reasons: buildReasons(scoreRegressed, regressions, criticalRegressed, scoreDelta, false),
      reasonsEn: buildReasons(scoreRegressed, regressions, criticalRegressed, scoreDelta, true)
    };
  }

  function buildReasons(scoreRegressed, regressions, criticalRegressed, scoreDelta, en) {
    var r = [];
    function mn(m) { return en ? (m.nameEn || m.name) : m.name; }
    if (scoreRegressed) r.push(en ? ('Total score dropped by ' + Math.abs(scoreDelta)) : ('总分下降 ' + Math.abs(scoreDelta) + ' 分'));
    regressions.forEach(function (m) {
      r.push(en ? (mn(m) + ' dropped by ' + Math.abs(m.delta)) : (mn(m) + ' 下降 ' + Math.abs(m.delta) + ' 分'));
    });
    if (criticalRegressed) r.push(en ? 'New critical-severity issues' : '新增 critical 级问题');
    if (!r.length) r.push(en ? 'No significant regression detected' : '未检测到显著回归');
    return r;
  }

  RO.diff = {
    compare: compare,
    fingerprint: fingerprint,
    DEFAULT_DIFF_GATE: DEFAULT_DIFF_GATE
  };
})(typeof window !== 'undefined' ? window : globalThis);
