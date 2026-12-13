/**
 * similarity.js — 本地"相似失败场景"检索（零上传，无云端 embedding）
 * ---------------------------------------------------------------
 * 竞品（Foxglove Search & Curate / FiftyOne）用 embedding 做自然语言找失败片段，
 * 但那需要云端模型、违背零上传。这里用"缺陷特征向量"的余弦相似度做本地近似：
 *   - 每个 episode 的特征 = 6 维缺陷强度(100 - 各诊断分)
 *   - 选一个片段，检索全片中问题构成最相似的其它片段
 *   - 附带"主导缺陷相同"的加权，让同类失败排得更前
 *
 * 这不是语义 embedding，而是结构化的失败模式匹配——足够在浏览器里、
 * 不上传任何数据的前提下，帮工程师快速定位"这类问题还在哪出现过"。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  function cosine(a, b) {
    var dot = 0, na = 0, nb = 0;
    for (var i = 0; i < a.length; i++) {
      dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i];
    }
    if (!na || !nb) return 0;
    return dot / (Math.sqrt(na) * Math.sqrt(nb));
  }

  function topIssueIds(ep) {
    return (ep.topIssues || []).filter(function (i) { return i.severity !== 'ok'; })
      .map(function (i) { return i.id; });
  }
  function overlap(a, b) {
    var set = {}, n = 0;
    a.forEach(function (x) { set[x] = 1; });
    b.forEach(function (x) { if (set[x]) n++; });
    return n;
  }

  /**
   * 以 queryIdx 指定片段为查询，返回最相似的其它片段。
   * @param episodes runEpisodes() 输出
   * @param queryIdx 查询片段索引
   * @param limit    返回条数
   */
  function similar(episodes, queryIdx, limit) {
    limit = limit || 5;
    if (!Array.isArray(episodes) || !episodes[queryIdx] || !episodes[queryIdx].features) return [];
    var q = episodes[queryIdx], qIssues = topIssueIds(q);
    var out = [];
    episodes.forEach(function (e, i) {
      if (i === queryIdx || !e.features) return;
      var sim = cosine(q.features, e.features);
      var shared = overlap(qIssues, topIssueIds(e));
      // 同类失败加权：共享主导缺陷 +0.15（上限 1）
      var score = Math.min(1, sim + shared * 0.15);
      out.push({
        index: i, id: e.id, score: +score.toFixed(3), cosine: +sim.toFixed(3),
        sharedIssues: shared, keep: e.keep,
        startFrame: e.startFrame, endFrame: e.endFrame,
        healthScore: e.healthScore,
        topIssues: e.topIssues.slice(0, 2)
      });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, limit);
  }

  /**
   * 自动找出"重复出现的失败模式"：把所有被剔除的片段两两比较，
   * 聚出相似度最高的问题簇，帮用户发现系统性缺陷（而非偶发）。
   */
  function clusters(episodes, threshold) {
    threshold = threshold == null ? 0.9 : threshold;
    var dropped = episodes.map(function (e, i) { return { e: e, i: i }; })
      .filter(function (x) { return !x.e.keep && x.e.features; });
    var groups = [], used = {};
    dropped.forEach(function (x) {
      if (used[x.i]) return;
      var g = { members: [x.i], ids: [x.e.id], issues: topIssueIds(x.e),
        avgScore: x.e.healthScore };
      used[x.i] = 1;
      dropped.forEach(function (y) {
        if (used[y.i] || y.i === x.i) return;
        var sim = cosine(x.e.features, y.e.features);
        var shared = overlap(topIssueIds(x.e), topIssueIds(y.e));
        if (Math.min(1, sim + shared * 0.15) >= threshold) {
          g.members.push(y.i); g.ids.push(y.e.id); g.avgScore += y.e.healthScore; used[y.i] = 1;
        }
      });
      g.avgScore = Math.round(g.avgScore / g.ids.length);
      if (g.ids.length >= 2) groups.push(g);
    });
    groups.sort(function (a, b) { return b.ids.length - a.ids.length; });
    return groups;
  }

  RO.similarity = { cosine: cosine, similar: similar, clusters: clusters };
})(typeof window !== 'undefined' ? window : globalThis);
