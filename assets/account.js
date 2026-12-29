/* ============================================================
   account.js — 账号页逻辑（登录 / 权益 / 规则包下载 / 登出）
   ------------------------------------------------------------
   后端：Cloudflare Worker（config.js 的 apiBase）。
   认证：邮箱魔法链接 -> 重定向回 account.html#token=<bearer> ->
         前端存 localStorage，后续请求带 Authorization: Bearer。
   规则包：GET /rules/:pack，按订阅等级授权；前端拿到 JSON 存为文件下载。
   ============================================================ */
(function () {
  'use strict';
  var CFG = window.ROBOTPULSE_CONFIG || {};
  var API = (CFG.apiBase || '').replace(/\/$/, '');
  var TOKEN_KEY = 'robotpulse-token';

  var DICT = {
    en: {
      title: 'Account — RobotPulse',
      loginTitle: 'Sign in', loginSub: "Enter your email and we'll send you a one-time sign-in link. No password.",
      sendBtn: 'Send link', emailPh: 'you@company.com',
      loginNote: 'Your account manages your subscription, devices and rule-pack downloads.',
      acctTitle: 'Your account', kPlan: 'Plan', kRole: 'Seat role', kPacks: 'Rule packs', packsTitle: 'Rule packs',
      roleViewer: 'Viewer — inspect only', roleDeveloper: 'Developer — full access', roleAdmin: 'Admin — team owner',
      upgradeBtn: 'Upgrade', logoutBtn: 'Sign out',
      portalBtn: 'Manage billing / cancel', portalHint: "Subscriptions, payment method and invoices are managed in Creem's customer portal.",
      portalErr: 'Could not open the billing portal. Please try again, or use the link in your Creem receipt email.',
      empty: 'No rule packs yet. Upgrade to Pro to unlock the dynamic rule pack.',
      packProName: 'Dynamic rule pack', packProDesc: 'Field-calibrated thresholds, continuously updated from opt-in feedback.',
      packTeamName: 'Team baseline pack', packTeamDesc: 'Shared org thresholds plus a CI quality contract.',
      dl: 'Download', planFree: 'Free', planPro: 'Pro', planTeam: 'Team',
      sending: 'Sending…', sent: 'Check your inbox — the link expires in 15 minutes.',
      sentDev: 'Dev mode: use the link below to sign in.',
      badEmail: 'Please enter a valid email.', mailErr: 'Could not send the link. Please try again later.',
      genericErr: 'Something went wrong. Please try again.',
      signedInAs: 'Signed in as', downloadErr: 'Download failed — your plan may not include this pack.',
      upgradeHintFree: 'Upgrade to Pro to unlock calibrated rule packs you can drop into the checker.',
      upgradeHintPaid: 'Thanks for subscribing. Your packs download as JSON you can load into the checker.',
      signedOut: 'Signed out.',
      linkExpired: 'That sign-in link has expired or was already used. Enter your email to get a fresh one.',
      googleBtn: 'Continue with Google',
      githubBtn: 'Continue with GitHub',
      orText: 'or',
      googleErr: 'Google sign-in did not complete. Try again, or use an email link below.',
      githubErr: 'GitHub sign-in did not complete. Try again, or use an email link below.'
    },
    zh: {
      title: '账户 — RobotPulse',
      loginTitle: '登录', loginSub: '输入邮箱，我们会发送一次性登录链接，无需密码。',
      sendBtn: '发送链接', emailPh: 'you@company.com',
      loginNote: '账户用于管理订阅、设备与规则包下载。',
      acctTitle: '我的账户', kPlan: '方案', kRole: '席位角色', kPacks: '规则包', packsTitle: '规则包',
      roleViewer: '查看者——仅查看', roleDeveloper: '开发者——完整权限', roleAdmin: '管理员——团队所有者',
      upgradeBtn: '升级', logoutBtn: '退出登录',
      portalBtn: '管理账单 / 取消订阅', portalHint: '订阅、支付方式与发票均在 Creem 客户门户中管理。',
      portalErr: '无法打开账单管理页，请重试；也可使用 Creem 付款邮件中的门户链接。',
      empty: '暂无规则包。升级到 Pro 解锁动态规则包。',
      packProName: '动态规则包', packProDesc: '依据 opt-in 反馈持续校准的现场阈值。',
      packTeamName: '团队基线规则包', packTeamDesc: '组织统一阈值 + CI 质量契约。',
      dl: '下载', planFree: '免费', planPro: 'Pro', planTeam: 'Team',
      sending: '发送中…', sent: '请查收邮箱，链接 15 分钟内有效。',
      sentDev: '开发模式：请用下方链接登录。',
      badEmail: '请输入有效邮箱。', mailErr: '链接发送失败，请稍后再试。',
      genericErr: '出错了，请重试。',
      signedInAs: '已登录', downloadErr: '下载失败——当前方案可能不包含该规则包。',
      upgradeHintFree: '升级到 Pro 解锁可导入体检工具的校准规则包。',
      upgradeHintPaid: '感谢订阅。规则包以 JSON 下载，可直接导入体检工具。',
      signedOut: '已退出登录。',
      linkExpired: '登录链接已失效或已被使用，请重新输入邮箱获取新的链接。',
      googleBtn: '用 Google 账号继续',
      githubBtn: '用 GitHub 账号继续',
      orText: '或',
      googleErr: 'Google 登录未完成，请重试，或改用下方的邮箱链接。',
      githubErr: 'GitHub 登录未完成，请重试，或改用下方的邮箱链接。'
    }
  };

  function lang() {
    return window.RobotPulseLang ? window.RobotPulseLang.get() : (localStorage.getItem('robotpulse-lang') === 'zh' ? 'zh' : 'en');
  }
  function t(key) { var d = DICT[lang()] || DICT.en; return d[key] || DICT.en[key] || key; }

  function $(id) { return document.getElementById(id); }

  function applyLang() {
    var L = DICT[lang()] || DICT.en;
    document.documentElement.lang = lang() === 'zh' ? 'zh-CN' : 'en';
    if (L.title) document.title = L.title;
    $('loginTitle').textContent = L.loginTitle;
    $('loginSub').textContent = L.loginSub;
    $('sendBtn').textContent = L.sendBtn;
    $('emailInput').placeholder = L.emailPh;
    $('loginNote').textContent = L.loginNote;
    $('acctTitle').textContent = L.acctTitle;
    $('kPlan').textContent = L.kPlan;
    if ($('kRole')) $('kRole').textContent = L.kRole;
    $('kPacks').textContent = L.kPacks;
    $('packsTitle').textContent = L.packsTitle;
    $('upgradeBtn').textContent = L.upgradeBtn;
    if ($('portalBtn')) $('portalBtn').textContent = L.portalBtn;
    if ($('portalHint')) $('portalHint').textContent = L.portalHint;
    $('logoutBtn').textContent = L.logoutBtn;
    $('packEmpty').textContent = L.empty;
    var gbt = $('googleBtnText'); if (gbt) gbt.textContent = L.googleBtn;
    var ghbt = $('githubBtnText'); if (ghbt) ghbt.textContent = L.githubBtn;
    var ort = $('orText'); if (ort) ort.textContent = L.orText;
    // Re-render dynamic parts under new language.
    if (state.me) renderAccount();
  }

  var state = { me: null };

  function getToken() { return localStorage.getItem(TOKEN_KEY); }
  function setToken(tk) { if (tk) localStorage.setItem(TOKEN_KEY, tk); }
  function clearToken() { localStorage.removeItem(TOKEN_KEY); }

  async function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({}, opts.headers || {});
    var tk = getToken();
    if (tk) opts.headers['Authorization'] = 'Bearer ' + tk;
    var res = await fetch(API + path, opts);
    var data = null;
    try { data = await res.json(); } catch (_) {}
    return { res: res, data: data };
  }

  function showLogin() {
    $('loginCard').classList.remove('hidden');
    $('acctCard').classList.add('hidden');
  }
  function showAccount() {
    $('loginCard').classList.add('hidden');
    $('acctCard').classList.remove('hidden');
  }

  function packMeta(id) {
    if (id === 'team-v1') return { name: t('packTeamName'), desc: t('packTeamDesc') };
    return { name: t('packProName'), desc: t('packProDesc') };
  }

  function renderAccount() {
    var me = state.me;
    if (!me) return;
    $('acctEmail').textContent = me.user && me.user.email ? me.user.email : '';
    var planLabel = me.plan === 'team' ? t('planTeam') : me.plan === 'pro' ? t('planPro') : t('planFree');
    $('planBadge').textContent = planLabel.toUpperCase();
    $('vPlan').textContent = planLabel;
    if ($('vRole')) {
      var role = me.role || (me.plan === 'team' ? 'admin' : me.plan === 'pro' ? 'developer' : 'viewer');
      $('vRole').textContent = t('role' + role.charAt(0).toUpperCase() + role.slice(1));
    }
    var packs = me.packs || [];
    $('vPacks').textContent = String(packs.length);
    $('upgradeHint').textContent = me.plan === 'free' ? t('upgradeHintFree') : t('upgradeHintPaid');
    $('upgradeBtn').style.display = me.plan === 'free' ? '' : 'none';
    if ($('portalBtn')) $('portalBtn').style.display = me.plan === 'free' ? 'none' : '';
    if ($('portalHint')) $('portalHint').style.display = me.plan === 'free' ? 'none' : '';

    var list = $('packList');
    list.innerHTML = '';
    if (!packs.length) {
      $('packEmpty').classList.remove('hidden');
    } else {
      $('packEmpty').classList.add('hidden');
      packs.forEach(function (id) {
        var meta = packMeta(id);
        var li = document.createElement('li');
        var left = document.createElement('div');
        var nm = document.createElement('div'); nm.className = 'pname'; nm.textContent = meta.name + ' · ' + id;
        var ds = document.createElement('div'); ds.className = 'pdesc'; ds.textContent = meta.desc;
        left.appendChild(nm); left.appendChild(ds);
        var btn = document.createElement('button');
        btn.className = 'btn btn-ghost btn-sm';
        btn.textContent = t('dl');
        btn.addEventListener('click', function () { downloadPack(id, btn); });
        li.appendChild(left); li.appendChild(btn);
        list.appendChild(li);
      });
    }
    showAccount();
  }

  async function downloadPack(id, btn) {
    var old = btn.textContent;
    btn.disabled = true; btn.textContent = '…';
    try {
      var out = await api('/rules/' + encodeURIComponent(id));
      if (!out.res.ok || !out.data || !out.data.ok) {
        setMsg($('acctMsg'), t('downloadErr'), true);
        return;
      }
      var rules = out.data.rules;
      var blob = new Blob([JSON.stringify(rules, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'robotpulse-' + id + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    } catch (e) {
      alert(t('genericErr'));
    } finally {
      btn.disabled = false; btn.textContent = old;
    }
  }

  function setMsg(el, text, isErr) {
    el.textContent = text;
    el.className = 'msg ' + (isErr ? 'err' : 'ok');
  }

  $('loginForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var email = ($('emailInput').value || '').trim();
    var msg = $('loginMsg');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setMsg(msg, t('badEmail'), true); return; }
    var btn = $('sendBtn'); btn.disabled = true; var old = btn.textContent; btn.textContent = t('sending');
    try {
      var out = await api('/auth/magic-link', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email })
      });
      if (out.res.ok && out.data && out.data.ok) {
        if (out.data.devLink) {
          setMsg(msg, t('sentDev'), false);
          var a = document.createElement('a');
          a.href = out.data.devLink; a.textContent = ' → ' + out.data.devLink;
          a.style.display = 'block'; a.style.wordBreak = 'break-all'; a.style.marginTop = '8px';
          msg.appendChild(a);
        } else {
          setMsg(msg, t('sent'), false);
        }
      } else if (out.res.status === 503) {
        setMsg(msg, t('mailErr'), true);
      } else {
        setMsg(msg, t('mailErr'), true);
      }
    } catch (e2) {
      setMsg(msg, t('mailErr'), true);
    } finally {
      btn.disabled = false; btn.textContent = old;
    }
  });

  $('portalBtn').addEventListener('click', async function () {
    var btn = $('portalBtn');
    var old = btn.textContent;
    btn.disabled = true; btn.textContent = '…';
    setMsg($('acctMsg'), '', false);
    try {
      var out = await api('/billing/portal', { method: 'POST' });
      var url = out.data && out.data.url;
      if (!out.res.ok || !out.data || !out.data.ok ||
          !/^https:\/\/(?:[a-z0-9-]+\.)?creem\.io\//i.test(url || '')) {
        setMsg($('acctMsg'), t('portalErr'), true);
        return;
      }
      window.location.assign(url);
    } catch (e) {
      setMsg($('acctMsg'), t('portalErr'), true);
    } finally {
      btn.disabled = false; btn.textContent = old;
    }
  });

  $('logoutBtn').addEventListener('click', async function () {
    try { await api('/auth/logout', { method: 'POST' }); } catch (_) {}
    clearToken(); state.me = null; showLogin();
    setMsg($('loginMsg'), t('signedOut'), false);
  });

  // 语言切换统一由 lang.js 的下拉框派发事件驱动
  document.addEventListener('robotpulse:langchange', function () { applyLang(); });

  // Social sign-in buttons only appear once the Worker has OAuth credentials configured.
  function setupOAuth(id, provider) {
    var btn = $(id);
    if (!btn || !API) return;
    btn.href = API + '/auth/' + provider + '/start';
    fetch(API + '/auth/' + provider + '/status')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.available) {
          btn.classList.remove('hidden');
          var row = $('orRow'); if (row) row.classList.remove('hidden');
        }
      })
      .catch(function () {});
  }

  // On load: capture token from hash (magic-link redirect), then verify session.
  (async function init() {
    var hash = location.hash || '';
    var m = /[#&]token=([^&]+)/.exec(hash);
    if (m) {
      setToken(decodeURIComponent(m[1]));
      history.replaceState(null, '', location.pathname);
    }
    applyLang();
    setupOAuth('googleBtn', 'google');
    setupOAuth('githubBtn', 'github');
    var errParam = '';
    try { errParam = (new URLSearchParams(location.search).get('err') || '').toLowerCase(); } catch (_) {}
    if (!getToken()) {
      showLogin();
      if (errParam === 'expired') {
        setMsg($('loginMsg'), t('linkExpired'), true);
        $('emailInput').focus();
      } else if (errParam === 'google') {
        setMsg($('loginMsg'), t('googleErr'), true);
      } else if (errParam === 'github') {
        setMsg($('loginMsg'), t('githubErr'), true);
      }
      return;
    }
    try {
      var out = await api('/me');
      if (out.res.ok && out.data && out.data.ok) {
        state.me = out.data;
        renderAccount();
      } else {
        clearToken(); showLogin();
      }
    } catch (_) { showLogin(); }
  })();
})();
