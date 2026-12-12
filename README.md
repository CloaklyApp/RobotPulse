# RobotPulse — Robot data health checks

RobotPulse 的官网落地页。一个纯静态站点（无构建步骤），支持 **English / 中文** 双语切换。

- 品牌：robotpulse（标题写法 RobotPulse）
- 官网域名：`https://robotpulse.ai`
- 源码仓库：`git@github.com:nankenan/robotpulse.git`

## 页面

| 文件 | 说明 |
|---|---|
| `index.html` | 主页（Hero / 功能 / 流程 / 定价 / FAQ） |
| `privacy.html` | 隐私政策 |
| `terms.html` | 服务条款 |
| `refund.html` | 退款政策 |
| `success.html` | 订阅成功页 |

## 双语机制

- 默认英文静态内容（便于支付平台审核与 SEO），中文通过字典运行时替换。
- 核心逻辑在 `assets/i18n.js`，字典中的 `en` / `zh` 两份对象是唯一翻译来源。
- 语言选择存入浏览器 `localStorage`（键 `robotpulse-lang`），下次访问自动恢复。
- 导航栏右上角 `中文 / EN` 按钮切换；`<html lang>` 与 `<title>`、meta description 同步更新。

在 HTML 中标记需翻译的元素：

```html
<span data-i18n="key">English text</span>              <!-- 纯文本 -->
<p data-i18n-html="key">text with <a href="#">link</a></p>  <!-- 含 HTML -->
<meta name="description" data-i18n-content="key">      <!-- 属性 -->
```

新增文案时，在 `assets/i18n.js` 的 `en` 和 `zh` 字典里都加上对应 key。

## 配置结账链接

编辑 `assets/config.js`，把 Creem / Paddle 的 Payment Link 填进 `checkout`：

```js
checkout: {
  pro_monthly: "https://...",
  pro_yearly:  "https://...",
  team:        "https://..."
}
```

留空时按钮自动降级为「联系我们」邮件链接，不影响页面正常展示与审核。

## 本地预览

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

## 客服邮箱

`assets/config.js` 中的 `supportEmail`（默认 `support@robotpulse.ai`）需与提交给支付平台的客服邮箱一致。
