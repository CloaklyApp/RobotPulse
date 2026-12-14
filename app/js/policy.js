/**
 * policy.js — policy-outcome 对照验证框架（纯本地，零上传）
 * ---------------------------------------------------------------
 * 回答竞品研究里的关键问题:"高分数据真的训练得更好吗？"
 *
 * RobotPulse 不训练模型（那是重资产、且违背中立定位），而是提供一个
 * "质量→下游效果"的对照验证框架：
 *   - 用户导入两批数据各自的下游任务结果（成功率/轨迹偏差等 RealData）；
 *   - 或在本机用确定性仿真代理生成对照结果（DemoMode，明确标注）；
   * 工具做统计对照（均值差、相对提升、效应量 Cohen's d、样本量），
 *   输出一张"证据卡"证明"清洗后的高质量数据是否带来更好的策略表现"。
 *
 * 设计原则：不编造因果。DemoMode 明确标注为演示；真实结论只在用户
 * 导入自己策略评估数据时成立。所有计算在本地完成，零上传。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  /**
   * 真实的对照验证：两组结果 → 效应量 + 相对提升。
   * groupA = 低质量数据训练的策略结果，groupB = 高质量数据训练的结果。
   */
  function compareOutcomes(a, b) {
    if (!Array.isArray(a) || !Array.prototype.every.call(a, function (x) { return typeof x === 'number'; }) ||
        !Array.isArray(b) || !Array.prototype.every.call(b, function (x) { return x === null || typeof x === 'number'; })) {
      return null;
    }
    var bv = b.filter(function (x) { return typeof x === 'number'; });
    if (!a.length || !bv.length) return null;
    function mean(arr) { return arr.reduce(function (s, x) { return s + x; }, 0) / arr.length; }
    function sd(arr) {
      var m = mean(arr);
      if (arr.length < 2) return 0;
      return Math.sqrt(arr.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (arr.length - 1));
    }
    var ma = mean(a), mb = mean(b), sa = sd(a), sb = sd(b);
    // Cohen's d（合并标准差）。注意：当两组内部都没有方差（sd 全为 0）时 d 在数学上无定义，
    // 此时必须返回 null 而不是 0 —— 否则会把「3% → 93%」这种 +90pp 的巨大差异报成「效应量可忽略」，
    // 恰好会误导第一次使用本工具的人。
    var pooled = Math.sqrt(((sa * sa) + (sb * sb)) / 2);
    var d = pooled > 1e-9 ? (mb - ma) / pooled : null;
    var rel = ma !== 0 ? (mb - ma) / Math.abs(ma) : 0;
    return {
      schema: 'robotpulse-policy-outcome/v1',
      generatedAt: new Date().toISOString(),
      lowQuality: { n: a.length, mean: +ma.toFixed(3), sd: +sa.toFixed(3) },
      highQuality: { n: bv.length, mean: +mb.toFixed(3), sd: +sb.toFixed(3) },
      absoluteGain: +(mb - ma).toFixed(3),
      relativeGain: +rel.toFixed(3),
      cohensD: d === null ? null : +d.toFixed(3),
      zeroVariance: d === null,
      interpretation: interpretation(d, rel)
    };
  }

  function interpretation(d, rel) {
    if (d === null || d === undefined) {
      return {
        en: 'Undefined — no variance within groups; judge by the absolute percentage-point difference instead.',
        zh: '无定义——组内无方差；请改用绝对百分点差值判断。'
      };
    }
    var strength = Math.abs(d) >= 0.8 ? 'large' : Math.abs(d) >= 0.5 ? 'medium' : Math.abs(d) >= 0.2 ? 'small' : 'negligible';
    var dir = rel > 0 ? 'positive' : rel < 0 ? 'negative' : 'flat';
    var cap = strength.charAt(0).toUpperCase() + strength.slice(1);
    return { en: cap + ' effect, ' + dir + ' relative change.', zh: '效应量' +
      ({ large: '大', medium: '中', small: '小', negligible: '可忽略' }[strength]) +
      '，相对变化' + ({ positive: '正向', negative: '负向', flat: '持平' }[dir]) + '。' };
  }

  /**
   * 演示对照：用 episode 分级 + 确定性仿真代理生成"策略成功率"对照。
   * 明确标注 illustrative——仅展示框架，非真实训练结论。
   * 逻辑：高质量片段喂给策略 → 成功率更高、轨迹偏差更小（含噪声）。
   */
  function demoCompare(episodes, trials) {
    trials = trials || 12;
    var kept = episodes.filter(function (e) { return e.keep; });
    var dropped = episodes.filter(function (e) { return !e.keep; });
    if (!kept.length || !dropped.length) return null;
    var seed = 11;
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    var avgKeep = kept.reduce(function (s, e) { return s + e.healthScore; }, 0) / kept.length;
    var avgDrop = dropped.reduce(function (s, e) { return s + e.healthScore; }, 0) / dropped.length;
    // 成功率与数据质量正相关（演示映射，含噪声）
    function successSeries(base, n) {
      var arr = [];
      for (var i = 0; i < n; i++) arr.push(Math.max(0, Math.min(1, base / 100 + (rnd() - 0.5) * 0.16)));
      return arr.map(function (v) { return +(v * 100).toFixed(1); });
    }
    var low = successSeries(Math.min(80, avgDrop - 16), trials);
    var high = successSeries(Math.min(94, avgKeep - 10), trials);
    var result = compareOutcomes(low, high);
    if (!result) return null;
    result.demo = true;
    result.note = 'Illustrative proxy — not real policy training results. Import your own evaluation data for a valid conclusion.';
    result.noteZh = '演示代理指标——非真实策略训练结果。导入你自己的策略评估数据才能得到有效结论。';
    result.avgKeptScore = Math.round(avgKeep);
    result.avgDroppedScore = Math.round(avgDrop);
    return result;
  }

  /**
   * 已发表的对照示例（arXiv:2606.10229 表 II）—— 让第一次来的人不用先准备数据。
   * 编码方式：每组记录「每个 seed 里成功的 rollout 数」，3 seeds × 30 rollouts。
   * 按此展开成 0/100 数组后，均值与跨种子标准差能精确复现论文报告值。
   * ⚠️ 这不是作者的原始逐次日志，是重构数组；UI 必须同时披露来源与局限。
   */
  var PER_SEED = 30;
  var EXAMPLES = {
    oracle:   { low: [1, 1, 1], high: [28, 28, 28] },
    ensemble: { low: [1, 1, 1], high: [27, 27, 28] },
    metric:   { low: [0, 4, 9], high: [27, 27, 27] }
  };
  function expand(counts, per) {
    per = per || PER_SEED;
    var out = [];
    for (var i = 0; i < counts.length; i++) {
      for (var k = 0; k < per; k++) out.push(k < counts[i] ? 100 : 0);
    }
    return out;
  }
  function loadExample(id) {
    var ex = EXAMPLES[id];
    if (!ex) return null;
    return {
      id: id,
      low: expand(ex.low),
      high: expand(ex.high),
      perSeed: PER_SEED,
      seeds: { low: ex.low.slice(), high: ex.high.slice() },
      citation: 'Aarav Bedi 2026, arXiv:2606.10229, Table II',
      url: 'https://arxiv.org/abs/2606.10229',
      reconstructed: true
    };
  }

  RO.policy = {
    compare: compareOutcomes,
    demoCompare: demoCompare,
    interpretation: interpretation,
    exampleIds: Object.keys(EXAMPLES),
    loadExample: loadExample,
    perSeed: PER_SEED
  };
})(typeof window !== 'undefined' ? window : globalThis);
