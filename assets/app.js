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

  function init() {
    bindBuyButtons();
    initCycleSwitch();
    fillEmails();
    fillYear();
  }

  // 语言切换后重绑动态文案（降级按钮文字、邮箱、当前计价周期）
  document.addEventListener("robotpulse:langchange", function () {
    bindBuyButtons();
    applyCycle(currentCycle, false);
    fillEmails();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
