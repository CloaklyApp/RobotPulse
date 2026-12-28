/**
 * share.js — 零上传报告分享（URL fragment 编码）
 * -------------------------------------------------------------------
 * 把体检报告编码进 URL 的 #hash，对方打开链接即可看到同一份报告。
 * 关键点：数据全程在 URL 里，不经过任何服务器 —— 与"零上传"叙事一致。
 * 云端平台要分享必须先上传数据；RobotPulse 连分享都不上传。
 *
 * 使用 UTF-8 安全的 base64url（TextEncoder + btoa），兼容中文。
 * 精简字段以控制 URL 长度；不含原始帧数据，只有诊断结论。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  function toBase64Url(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fromBase64Url(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  // 只保留诊断结论，去掉逐帧冗余（findings 限 8 条，与 UI 一致）
  function compact(report) {
    return {
      d: report.dataset,
      s: report.healthScore,
      g: report.grade,
      v: report.verdict, ve: report.verdictEn,
      t: report.totalFindings,
      m: (report.metrics || []).map(function (m) {
        return {
          i: m.id, n: m.name, ne: m.nameEn, s: m.score, sv: m.severity, su: m.summary, sue: m.summaryEn,
          f: (m.findings || []).slice(0, 8).map(function (f) {
            return { fr: f.frame, tm: f.timeUs, m: f.message, me: f.messageEn, dt: f.detail, dte: f.detailEn };
          })
        };
      })
    };
  }
  // 分享链接里的内容来自 URL，不可信：展开时只接受白名单内的字段，
  // 限制数量 / 长度并强制数值类型，避免被构造的链接塞进超大对象或非数值。
  var LIMITS = { metrics: 12, findings: 8, text: 400, longText: 600 };
  function cleanStr(v, max) {
    if (v == null) return '';
    return String(v).slice(0, max || LIMITS.text);
  }
  function cleanNum(v, fallback) {
    if (v == null || v === '') return fallback;
    var n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }
  function cleanSeverity(v) {
    return v === 'ok' || v === 'warning' || v === 'critical' ? v : 'warning';
  }

  function expand(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
    var metrics = Array.isArray(c.m) ? c.m.slice(0, LIMITS.metrics) : [];
    return {
      dataset: cleanStr(c.d, 200), healthScore: cleanNum(c.s, 0), grade: cleanStr(c.g, 16),
      verdict: cleanStr(c.v, 120), verdictEn: cleanStr(c.ve, 120), shared: true,
      totalFindings: Math.max(0, Math.round(cleanNum(c.t, 0))), generatedAt: null, toolVersion: 'shared',
      metrics: metrics.filter(function (m) { return m && typeof m === 'object'; }).map(function (m) {
        var findings = Array.isArray(m.f) ? m.f.slice(0, LIMITS.findings) : [];
        return {
          id: cleanStr(m.i, 40), name: cleanStr(m.n), nameEn: cleanStr(m.ne),
          score: Math.max(0, Math.min(100, cleanNum(m.s, 0))), severity: cleanSeverity(m.sv),
          summary: cleanStr(m.su, LIMITS.longText), summaryEn: cleanStr(m.sue, LIMITS.longText),
          findings: findings.filter(function (f) { return f && typeof f === 'object'; }).map(function (f) {
            return {
              frame: f.fr == null ? null : cleanNum(f.fr, null), timeUs: f.tm == null ? null : cleanNum(f.tm, null),
              message: cleanStr(f.m), messageEn: cleanStr(f.me), detail: cleanStr(f.dt, LIMITS.longText), detailEn: cleanStr(f.dte, LIMITS.longText)
            };
          })
        };
      })
    };
  }

  function encode(report) {
    return 'r=' + toBase64Url(JSON.stringify(compact(report)));
  }
  function decode(hash) {
    hash = String(hash || '').replace(/^#/, '');
    var m = hash.match(/(?:^|&)r=([^&]+)/);
    if (!m) return null;
    try { return expand(JSON.parse(fromBase64Url(m[1]))); }
    catch (e) { return null; }
  }
  function makeLink(report, baseUrl) {
    var base = baseUrl || (location.href.split('#')[0]);
    return base + '#' + encode(report);
  }

  RO.share = { encode: encode, decode: decode, makeLink: makeLink, compact: compact, expand: expand };
})(typeof window !== 'undefined' ? window : globalThis);
