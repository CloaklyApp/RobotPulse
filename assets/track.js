/**
 * track.js — 匿名产品行为埋点（零上传承诺内的极小信号）
 * ------------------------------------------------------------
 * 只上报四件事：事件名、页面名、随机 session、时间戳。
 * 绝不上传：日志内容、MCAP 文件、邮箱、用户名、IP、报告内容。
 *
 * - session 是浏览器本地生成的随机 hex，存在 localStorage，不含任何身份信息。
 * - 发送是 fire-and-forget：失败静默，永不阻断产品交互。
 * - 后端有事件白名单，这里发多余的事件名也会被拒绝。
 */
(function (global) {
  'use strict';
  var CFG = global.ROBOTPULSE_CONFIG || {};
  var API = (CFG.apiBase || 'https://robotpulse-auth.cloaklyapp.workers.dev').replace(/\/$/, '');
  var SESSION_KEY = 'robotpulse-session';

  function session() {
    try {
      var v = global.localStorage.getItem(SESSION_KEY);
      if (v && /^[0-9a-f]{32}$/i.test(v)) return v;
      // 16 随机字节 = 32 hex，与后端 session 校验一致
      var bytes = new Uint8Array(16);
      if (global.crypto && global.crypto.getRandomValues) {
        global.crypto.getRandomValues(bytes);
      } else {
        for (var i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
      }
      v = Array.prototype.map.call(bytes, function (b) {
        return ('0' + b.toString(16)).slice(-2);
      }).join('');
      global.localStorage.setItem(SESSION_KEY, v);
      return v;
    } catch (e) {
      // 隐私模式下 localStorage 不可用：用一个固定的匿名 session
      return '00000000000000000000000000000000';
    }
  }

  /** 上报一个匿名事件。page 必须是后端允许的页面名。 */
  function track(event, page) {
    try {
      if (!global.fetch) return;
      var body = JSON.stringify({ event: event, page: page, session: session() });
      // fire-and-forget：不 await、不重试、不抛错、不写 console
      global.fetch(API + '/events', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: body,
        keepalive: true
      }).catch(function () {});
    } catch (e) {}
  }

  (global.RO = global.RO || {}).track = track;
})(typeof window !== 'undefined' ? window : globalThis);
