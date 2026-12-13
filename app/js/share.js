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
  function expand(c) {
    return {
      dataset: c.d, healthScore: c.s, grade: c.g, verdict: c.v, verdictEn: c.ve,
      totalFindings: c.t, generatedAt: null, toolVersion: 'shared',
      metrics: (c.m || []).map(function (m) {
        return {
          id: m.i, name: m.n, nameEn: m.ne, score: m.s, severity: m.sv, summary: m.su, summaryEn: m.sue,
          findings: (m.f || []).map(function (f) {
            return { frame: f.fr, timeUs: f.tm, message: f.m, messageEn: f.me, detail: f.dt, detailEn: f.dte };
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
