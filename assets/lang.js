/* ============================================================
   RobotPulse · 统一语言选择组件（纯前端，无构建）
   ------------------------------------------------------------
   唯一语言注册表 LANGS —— 新增语言只需在这里加一行，各页面的
   DICT 字典补上对应 code 的文案即可，下拉菜单会自动出现该语言。
   - 所有页面共用 <... id="langToggle">，组件接管后渲染为自绘菜单
     （原生 <select> 的弹层由系统绘制，无法统一深色风格，故弃用）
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
  var menu = null; // 当前页面挂载的菜单实例

  function normalize(code) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === code) return code;
    return 'en';
  }
  function get() {
    var saved = null;
    try { saved = global.localStorage.getItem(KEY); } catch (e) {}
    return normalize(saved);
  }
  function labelOf(code) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === code) return LANGS[i].label;
    return 'English';
  }

  function sync(code) {
    if (!menu) return;
    code = normalize(code);
    var triggerLabel = menu.querySelector('.lang-trigger-label');
    if (triggerLabel) triggerLabel.textContent = labelOf(code);
    var opts = menu.querySelectorAll('.lang-option');
    for (var i = 0; i < opts.length; i++) {
      var on = opts[i].getAttribute('data-code') === code;
      opts[i].classList.toggle('selected', on);
      opts[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
  }

  function close() {
    if (!menu) return;
    var box = menu.querySelector('.lang-options');
    var trigger = menu.querySelector('.lang-trigger');
    if (box) box.hidden = true;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  }

  function set(code) {
    code = normalize(code);
    try { global.localStorage.setItem(KEY, code); } catch (e) {}
    sync(code);
    close();
    document.dispatchEvent(new CustomEvent('robotpulse:langchange', { detail: { lang: code } }));
  }

  // 把页面上的 #langToggle（无论原生 select 还是旧按钮）替换为自绘菜单
  function mount() {
    var host = document.getElementById('langToggle');
    if (!host) return;
    if (host.classList && host.classList.contains('lang-menu')) return;

    var wrap = document.createElement('div');
    wrap.id = 'langToggle';
    wrap.className = 'lang-menu';

    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'lang-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', 'Language');
    trigger.innerHTML = '<span class="lang-trigger-label"></span>' +
      '<svg class="lang-caret" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M6 9l6 6 6-6"/></svg>';

    var box = document.createElement('div');
    box.className = 'lang-options';
    box.setAttribute('role', 'listbox');
    box.setAttribute('aria-label', 'Language');
    box.hidden = true;

    LANGS.forEach(function (l) {
      var opt = document.createElement('button');
      opt.type = 'button';
      opt.className = 'lang-option';
      opt.setAttribute('data-code', l.code);
      opt.setAttribute('role', 'option');
      opt.innerHTML = '<span class="lang-opt-label"></span>' +
        '<span class="lang-opt-check" aria-hidden="true">✓</span>';
      opt.querySelector('.lang-opt-label').textContent = l.label;
      opt.addEventListener('click', function (e) {
        e.stopPropagation();
        set(l.code);
      });
      box.appendChild(opt);
    });

    wrap.appendChild(trigger);
    wrap.appendChild(box);
    host.parentNode.replaceChild(wrap, host);
    menu = wrap;

    trigger.addEventListener('click', function (e) {
      e.stopPropagation();
      var expanded = trigger.getAttribute('aria-expanded') === 'true';
      if (expanded) close();
      else {
        box.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
      }
    });

    document.addEventListener('click', function (e) {
      if (menu && !menu.contains(e.target)) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });

    sync(get());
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
