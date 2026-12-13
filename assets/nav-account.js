/* nav-account.js — shows the signed-in plan next to the nav "Account" link.
   Reads the bearer token stored by account.js and asks /me once per page load.
   Falls back silently to a plain "Account" label when signed out or offline. */
(function () {
  'use strict';
  var CFG = window.ROBOTPULSE_CONFIG || {};
  var API = (CFG.apiBase || '').replace(/\/$/, '');
  var TOKEN_KEY = 'robotpulse-token';
  var current = '';

  function lang() { return localStorage.getItem('robotpulse-lang') === 'zh' ? 'zh' : 'en'; }
  function baseLabel() { return lang() === 'zh' ? '账户' : 'Account'; }
  function planLabel(p) { return p === 'team' ? 'Team' : p === 'pro' ? 'Pro' : ''; }

  function paint(plan) {
    current = plan || '';
    var links = document.querySelectorAll('a[href="account.html"]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      a.removeAttribute('data-i18n'); // keep our composed label from being overwritten
      var pl = planLabel(current);
      a.textContent = pl ? baseLabel() + ' · ' + pl : baseLabel();
      if (pl) a.setAttribute('data-plan', current);
    }
  }

  paint('');

  var tk = localStorage.getItem(TOKEN_KEY);
  if (tk && API) {
    fetch(API + '/me', { headers: { authorization: 'Bearer ' + tk } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.ok) paint(d.plan || ''); })
      .catch(function () {});
  }

  // Language toggle rewrites labels via i18n; re-apply ours right after.
  var toggle = document.getElementById('langToggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      setTimeout(function () { paint(current); }, 0);
    });
  }
})();
