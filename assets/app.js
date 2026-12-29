(function () {
  var C = window.ROBOTPULSE_CONFIG || {};
  var checkout = C.checkout || {};
  var email = C.supportEmail || "hello@example.com";

  function tr(key, fallback) {
    return window.RobotPulseI18n ? window.RobotPulseI18n.t(key) : fallback;
  }

  // 把配置里的结账链接绑到按钮；未配置则降级为 mailto
  function bindBuyButtons() {
    var btns = document.querySelectorAll("[data-plan]");
    btns.forEach(function (btn) {
      var plan = btn.getAttribute("data-plan");
      var url = checkout[plan];
      if (url && url.indexOf("http") === 0) {
        btn.classList.remove("disabled");
        btn.removeAttribute("data-i18n");
        btn.textContent = tr("buy." + plan, btn.textContent);
        btn.onclick = function () { window.location.href = url; };
      } else {
        btn.classList.add("disabled");
        btn.setAttribute("data-i18n", "buy.contact");
        btn.textContent = tr("buy.contact", "Contact us");
        btn.onclick = function () {
          window.location.href = "mailto:" + email + "?subject=RobotPulse " + plan;
        };
      }
    });
  }

  // Pro 月付/年付切换：价格、周期说明、按钮结账链接联动
  var CYCLE_KEY = "robotpulse-cycle";
  var currentCycle = "monthly";
  function applyCycle(cycle, persist) {
    var opts = document.querySelectorAll(".cycle-opt");
    if (!opts.length) return;
    currentCycle = cycle;
    opts.forEach(function (o) {
      o.classList.toggle("active", o.getAttribute("data-cycle") === cycle);
    });
    var monthly = cycle === "monthly";
    var priceNum = document.getElementById("proPriceNum");
    var priceUnit = document.getElementById("proPriceUnit");
    var per = document.getElementById("proPer");
    var buy = document.querySelector('.plan.featured [data-plan]');
    if (priceNum) priceNum.textContent = monthly ? "$19" : "$8.25";
    if (priceUnit) priceUnit.textContent = " /mo";
    if (per) per.setAttribute("data-i18n", monthly ? "plan.pro.perMonthly" : "plan.pro.perYearly");
    if (per) per.textContent = tr(monthly ? "plan.pro.perMonthly" : "plan.pro.perYearly", "");
    if (buy) {
      buy.setAttribute("data-plan", monthly ? "pro_monthly" : "pro_yearly");
      bindBuyButtons();
    }
    if (persist) localStorage.setItem(CYCLE_KEY, cycle);
  }
  function initCycleSwitch() {
    var opts = document.querySelectorAll(".cycle-opt");
    if (!opts.length) return;
    var saved = localStorage.getItem(CYCLE_KEY);
    if (saved !== "monthly" && saved !== "yearly") saved = "monthly";
    opts.forEach(function (o) {
      o.addEventListener("click", function () {
        applyCycle(o.getAttribute("data-cycle"), true);
      });
    });
    applyCycle(saved, false);
  }

  // 页脚邮箱填真实地址
  function fillEmails() {
    document.querySelectorAll("[data-email]").forEach(function (el) {
      el.textContent = email;
      el.setAttribute("href", "mailto:" + email);
    });
  }

  // 年份
  function fillYear() {
    var y = document.querySelectorAll("[data-year]");
    if (y.length) y[0].textContent = new Date().getFullYear();
  }

  // 首屏交付验收单：粘贴两组数字 → 本地判定 PASS / REVIEW / BLOCK + CI 退出码
  var accTracked = false;
  var accInput = null;
  function accText(key, fallback) {
    return window.RobotPulseI18n ? window.RobotPulseI18n.t(key) : fallback;
  }
  function renderAcceptance() {
    if (!window.RO || !window.RO.acceptance || !accInput) return;
    var r = window.RO.acceptance.evaluate(accInput);
    var color = r.verdict === "PASS" ? "var(--teal)" : (r.verdict === "REVIEW" ? "var(--amber)" : "var(--red)");
    var exit = document.getElementById("accExit");
    var verdict = document.getElementById("accVerdict");
    var reason = document.getElementById("accReason");
    var signoff = document.getElementById("accSignoff");
    var dot = document.getElementById("accDot");
    if (!exit || !verdict || !reason || !signoff) return;
    exit.textContent = String(r.ci.exitCode);
    exit.style.borderColor = color;
    exit.style.color = color;
    var first = r.blockingReasons[0] || r.reviewReasons[0];
    var code = first ? first.code : "";
    var verdictKey = r.verdict === "BLOCK"
      ? (code === "new_critical_failure" ? "acc.veto" : "acc.block")
      : (r.verdict === "REVIEW" && code === "marginal_regression" ? "acc.marginal" : ("acc." + r.verdict.toLowerCase()));
    verdict.style.color = color;
    verdict.textContent = accText(verdictKey, r.verdict);
    reason.textContent = r.verdict === "PASS"
      ? accText("acc.passReason", "Throughput, intervention and critical checks all pass")
      : accText("acc.why." + code, first ? first.en : "Evidence insufficient");
    signoff.style.color = color;
    signoff.textContent = r.verdict === "PASS" ? accText("acc.signed", "Cleared")
      : (r.verdict === "REVIEW" ? accText("acc.reviewSign", "Review") : accText("acc.blocked", "Blocked"));
    if (dot) dot.className = "badge " + (r.verdict === "PASS" ? "b-teal" : (r.verdict === "REVIEW" ? "b-amber" : "b-red"));
    var m = r.metrics;
    var m1 = document.getElementById("accM1"), m2 = document.getElementById("accM2"), m3 = document.getElementById("accM3");
    if (m1) m1.textContent = m.successDeltaPp === null ? "—" : (m.successDeltaPp > 0 ? "+" : "") + m.successDeltaPp.toFixed(2) + " pp";
    if (m2) m2.textContent = m.throughputDelta === null ? "—" : (m.throughputDelta > 0 ? "+" : "") + m.throughputDelta.toFixed(2) + " /h";
    if (m3) m3.textContent = m.interventionDeltaPp === null ? "—" : (m.interventionDeltaPp > 0 ? "+" : "") + m.interventionDeltaPp.toFixed(2) + " pp";
  }
  function updateAcceptance(track) {
    var b = document.getElementById("accBaseline");
    var c = document.getElementById("accCandidate");
    var crit = document.getElementById("accCritical");
    if (!b || !c || !crit) return;
    accInput = { baseline: b.value, candidate: c.value, criticalFailure: crit.checked };
    renderAcceptance();
    if (track && !accTracked && window.RO && window.RO.track) {
      accTracked = true;
      window.RO.track("paste_numbers", "index");
    }
  }
  function initAcceptance() {
    var b = document.getElementById("accBaseline");
    if (!b || !window.RO || !window.RO.acceptance) return;
    ["accBaseline", "accCandidate", "accCritical"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", function () { updateAcceptance(true); });
      el.addEventListener("change", function () { updateAcceptance(true); });
    });
    var cta = document.querySelector('.hero-cta .btn-primary[href="#acceptance"]');
    if (cta) cta.addEventListener("click", function () { updateAcceptance(true); setTimeout(function () { b.focus(); b.select(); }, 60); });
    updateAcceptance(false);
  }

  // 首屏可签字验收报告：本地生成 HTML + CSV，签名只发 SHA-256 摘要
  var lastReport = null;
  function reportStateText() {
    if (!lastReport) return accText("acc.reportNote", "HTML + CSV · local SHA-256 · zero upload");
    var prefix = accText(lastReport.signature ? "acc.reportSigned" : "acc.reportLocal", "SHA-256");
    return prefix + " " + (lastReport.digest ? lastReport.digest.slice(0, 12) + "…" : "—");
  }
  function updateReportState() {
    var el = document.getElementById("accReportState");
    if (el) el.textContent = reportStateText();
  }
  function readMeta() {
    var val = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : ""; };
    var lang = window.RobotPulseLang ? window.RobotPulseLang.get() : "en";
    return {
      station: val("accStation"),
      claimedThroughput: val("accClaimed"),
      cycles: val("accCycles"),
      attribution: val("accAtt"),
      decision: val("accDecision"),
      lang: lang === "zh" ? "zh" : "en"
    };
  }
  async function generateReport() {
    if (!window.RO || !window.RO.acceptance || !window.RO.report) return;
    updateAcceptance(false);
    var result = window.RO.acceptance.evaluate(accInput);
    var report = window.RO.report.build(result, readMeta());
    await window.RO.report.finalize(report);
    lastReport = report;
    var stamp = report.generatedAt.slice(0, 10);
    window.RO.report.download("handoff-acceptance-" + stamp + ".html", window.RO.report.html(report), "text/html;charset=utf-8");
    window.RO.report.download("handoff-acceptance-" + stamp + ".csv", window.RO.report.csv(report), "text/csv;charset=utf-8");
    updateReportState();
    if (window.RO.track) window.RO.track("report_generate", "index");
  }
  function initReport() {
    var btn = document.getElementById("accReportBtn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var p = generateReport();
      if (p && p.catch) p.catch(function () {});
    });
  }

  function init() {
    bindBuyButtons();
    initCycleSwitch();
    fillEmails();
    fillYear();
    initAcceptance();
    initReport();
  }

  // 语言切换后重绑动态文案（降级按钮文字、邮箱、当前计价周期、验收判定、报告状态）
  document.addEventListener("robotpulse:langchange", function () {
    bindBuyButtons();
    applyCycle(currentCycle, false);
    fillEmails();
    renderAcceptance();
    updateReportState();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
