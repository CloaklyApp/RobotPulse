/* ============================================================
   robotpulse ROBOTPULSE · 结账配置
   ------------------------------------------------------------
   Creem (Merchant of Record) 托管产品页即 Payment Link——访问即可购买。
   2026-12-13 经 Creem 官方 CLI 在 Live 环境创建三档产品（recurring, USD）。
   产品 ID 见各行注释；如需改价/停用，在 Creem 后台对应产品操作，勿改本文件 URL。
   留空时按钮降级为 "Contact us"。
   ============================================================ */
window.ROBOTPULSE_CONFIG = {
  // 联系邮箱：必须与提交给 Creem 的客服邮箱一致（审核会核对）
  supportEmail: "support@robotpulse.ai",

  // 认证 / 权益 / 规则包下载后端（Cloudflare Worker）
  apiBase: "https://robotpulse-auth.cloaklyapp.workers.dev",

  // Creem 结账链接（产品托管页，永久有效）
  checkout: {
    free:        "https://robotpulse.ai/app/",                                  // 免费：直接进工具页
    pro_monthly: "https://www.creem.io/product/prod_YAD0Dc38f4TMyp0PJrEdB",   // Pro $19/月 · prod_YAD0Dc38f4TMyp0PJrEdB
    pro_yearly:  "https://www.creem.io/product/prod_iwIKTHRmlSA1WxkGcMD76",   // Pro $99/年 · prod_iwIKTHRmlSA1WxkGcMD76（主推）
    team:        "https://www.creem.io/product/prod_15y80Qvv3cV8DVsxGkOKVf"    // Team $99/月 · prod_15y80Qvv3cV8DVsxGkOKVf
  },

  // 备用通道 Paddle（可选，切换渠道时填）
  paddle: {
    pro_yearly: ""
  }
};
