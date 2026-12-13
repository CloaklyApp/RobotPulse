/* ============================================================
   RobotPulse · 统一语言选择组件（纯前端，无构建）
   ------------------------------------------------------------
   唯一语言注册表 LANGS —— 新增语言只需在这里加一行，各页面的
   DICT 字典补上对应 code 的文案即可，下拉框会自动出现该语言。
   - 所有页面共用 <select id="langToggle">，选项由此组件按 LANGS 生成
   - 语言选择存 localStorage[robotpulse-lang]，并派发统一事件
     robotpulse:langchange (detail.lang)，三套页面字典都监听它
   - 本脚本必须在 i18n.js / account.js / app-live.js 之前加载
   ============================================================ */
(function (global) {
  'use strict';

  // 唯一语言注册表：以后加语言只改这里（在各页字典补 code 对应文案）
  var LANGS = [
    { code: 'en', label: 'English', short: 'EN' },
    { code: 'zh', label: '中文',    short: '中' }
  ];

  var KEY = 'robotpulse-lang';

  function normalize(code) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === code) return code;
    return 'en';
  }
  function get() {
    var saved = null;
    try { saved = global.localStorage.getItem(KEY); } catch (e) {}
    return normalize(saved);
  }
  function set(code) {
    code = normalize(code);
    try { global.localStorage.setItem(KEY, code); } catch (e) {}
    var sel = document.getElementById('langToggle');
    if (sel && sel.tagName === 'SELECT' && sel.value !== code) sel.value = code;
    document.dispatchEvent(new CustomEvent('robotpulse:langchange', { detail: { lang: code } }));
  }

  // 把 <button id="langToggle"> 升级为统一的下拉框
  function mount() {
    var host = document.getElementById('langToggle');
    if (!host) return;
    if (host.tagName !== 'SELECT') {
      var sel = document.createElement('select');
      sel.id = 'langToggle';
      sel.className = 'lang-select';
      sel.setAttribute('aria-label', 'Language');
      host.parentNode.replaceChild(sel, host);
      host = sel;
    }
    host.innerHTML = '';
    LANGS.forEach(function (l) {
      var o = document.createElement('option');
      o.value = l.code;
      o.textContent = l.label;
      host.appendChild(o);
    });
    host.value = get();
    host.addEventListener('change', function (e) { set(e.target.value); });
  }

  global.RobotPulseLang = {
    LANGS: LANGS,
    get: get,
    set: set,
    normalize: normalize,
    KEY: KEY
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})(typeof window !== 'undefined' ? window : globalThis);
