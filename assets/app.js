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
    fillEmails();
    fillYear();
  }

  // 语言切换后重绑动态文案（降级按钮文字、邮箱）
  document.addEventListener("robotpulse:langchange", function () {
    bindBuyButtons();
    fillEmails();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
