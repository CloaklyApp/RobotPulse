/* ============================================================
   robotpulse ROBOTPULSE · 结账配置
   ------------------------------------------------------------
   注册 Creem 后，只需把下面两个 URL 换成你的 Payment Link / Checkout Link。
   在哪里拿：Creem 后台 → Products → 创建产品 → 复制 Checkout URL。
   留空时按钮显示 "Contact us"，不会报错——所以现在可以先部署过审。
   ============================================================ */
window.ROBOTPULSE_CONFIG = {
  // 联系邮箱：必须与提交给 Creem 的客服邮箱一致（审核会核对）
  supportEmail: "support@robotpulse.ai",

  // Creem 结账链接（拿到后填入，留空则按钮为联系邮箱）
  checkout: {
    pro_monthly: "",   // Pro 月付 $19
    pro_yearly:  "",   // Pro 年付 $99（主推，固定费占比最低）
    team:        ""    // Team $99/月
  },

  // 备用通道 Paddle（可选，切换渠道时填）
  paddle: {
    pro_yearly: ""
  }
};
