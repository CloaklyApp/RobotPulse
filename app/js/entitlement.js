/**
 * entitlement.js — 工具页订阅权益（纯浏览器，零上传）
 * ------------------------------------------------------------
 * 读取账号页写入的 localStorage token，调用后端 /me 拿到 plan/packs。
 * - 未登录 = free；请求失败也降级为 free，绝不阻断工具使用。
 * - 只发一个 GET /me（带 Bearer），不上传任何数据文件 / 报告内容。
 * - 报告签名只发 SHA-256 摘要（64 hex），报告原文永不离开设备。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};
  var API = ((global.ROBOTPULSE_CONFIG || {}).apiBase || '').replace(/\/$/, '');
  var TOKEN_KEY = 'robotpulse-token';

  // 每档的批量分析上限；team 用一个足够大的数表示"不限"
  var BATCH_LIMITS = { free: 2, pro: 50, team: 500 };

  var state = { plan: 'free', role: 'viewer', packs: [], email: '', ready: false,
    capabilities: { canBatch: false, canRules: false, canSign: false, canExportClean: false,
      canRecoveryPack: false, canRegressionGate: false, canAdapters: false, batchLimit: 2 } };

  function token() {
    try { return global.localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; }
  }

  function apply(me) {
    if (me && me.ok) {
      state.plan = me.plan === 'team' ? 'team' : me.plan === 'pro' ? 'pro' : 'free';
      state.role = me.role === 'admin' ? 'admin' : me.role === 'developer' ? 'developer' : 'viewer';
      state.packs = Array.isArray(me.packs) ? me.packs : [];
      state.email = (me.user && me.user.email) || '';
      // Prefer server-declared capabilities; fall back to plan-derived values.
      if (me.capabilities && typeof me.capabilities === 'object') {
        var c = me.capabilities;
        state.capabilities = {
          canBatch: !!c.canBatch, canRules: !!c.canRules,
          canSign: !!c.canSign, canExportClean: !!c.canExportClean,
          canRecoveryPack: !!c.canRecoveryPack, canRegressionGate: !!c.canRegressionGate,
          canAdapters: !!c.canAdapters,
          batchLimit: c.batchLimit || state.capabilities.batchLimit
        };
      } else {
        var full = state.plan === 'pro' || state.plan === 'team';
        state.capabilities = { canBatch: full, canRules: full, canSign: full,
          canExportClean: full, canRecoveryPack: full, canRegressionGate: full, canAdapters: full,
          batchLimit: state.plan === 'team' ? 500 : state.plan === 'pro' ? 50 : 2 };
      }
    }
    state.ready = true;
  }
  function can(key) {
    // sign / clean export / rules / batch map to capability flags.
    var map = { sign: 'canSign', clean: 'canExportClean', rules: 'canRules', batch: 'canBatch',
      recovery: 'canRecoveryPack', regression: 'canRegressionGate', adapters: 'canAdapters' };
    if (map[key]) return !!state.capabilities[map[key]];
    return false;
  }

  function load() {
    state.ready = false;
    var tk = token();
    function done() {
      state.ready = true;
      document.dispatchEvent(new CustomEvent('robotpulse:entitlement', { detail: { plan: state.plan } }));
      return state;
    }
    if (!API || !tk) return Promise.resolve(done());
    return fetch(API + '/me', { headers: { authorization: 'Bearer ' + tk } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { apply(d); return done(); })
      .catch(done);
  }

  function hasPack(id) { return state.packs.indexOf(id) >= 0; }
  function batchLimit() { return state.capabilities.batchLimit || BATCH_LIMITS[state.plan] || BATCH_LIMITS.free; }

  // 报告签名：本地算 SHA-256，只把摘要发给后端；返回签名块附到报告上。
  async function signReport(report) {
    var tk = token();
    if (!API || !tk) throw new Error('sign in required');
    var canonical = JSON.stringify(report);
    var digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
    var hash = [...new Uint8Array(digest)].map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    var res = await fetch(API + '/reports/sign', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tk },
      body: JSON.stringify({ reportHash: hash })
    });
    var data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok || !data || !data.ok) {
      var code = data && data.code;
      throw new Error(code === 'plan_required' ? 'plan_required' : 'sign_failed');
    }
    return {
      alg: data.alg, reportHash: hash, signedAt: data.signedAt,
      sig: data.sig, plan: data.plan, verifyUrl: API + '/reports/verify'
    };
  }

  RO.ent = {
    state: state, load: load, token: token,
    plan: function () { return state.plan; },
    role: function () { return state.role; },
    capabilities: function () { return Object.assign({}, state.capabilities); },
    can: can,
    packs: function () { return state.packs.slice(); },
    hasPack: hasPack, batchLimit: batchLimit,
    signReport: signReport, API: API, TOKEN_KEY: TOKEN_KEY
  };
})(typeof window !== 'undefined' ? window : globalThis);
