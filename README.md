# RobotPulse — Robot data health checks

RobotPulse 的官网落地页。一个纯静态站点（无构建步骤），支持 **English / 中文** 双语切换。

- 品牌：robotpulse（标题写法 RobotPulse）
- 官网域名：`https://robotpulse.ai`
- 源码仓库：`github-cloakly:CloaklyApp/RobotPulse.git`（SSH 别名，走 cloakly key）

## 页面

| 文件 | 说明 |
|---|---|
| `index.html` | 主页（Hero / 功能 / 流程 / 定价 / FAQ） |
| `privacy.html` | 隐私政策 |
| `terms.html` | 服务条款 |
| `refund.html` | 退款政策 |
| `success.html` | 订阅成功页 |
| `app/index.html` | 在线体检工具（真实可玩，非截图） |

## 三条数据通道（隐私叙事的地基）

RobotPulse 把信息分成三条边界不同的通道，官网 FAQ 与隐私政策都据此表述：

1. **数据通道**：原始 MCAP / 图像 / 点云——**永远本地，任何设置下都不上传**。
2. **控制通道**：诊断规则、阈值、规则包——单向从我们下发到你的设备，不读你的数据。
3. **反馈通道**：默认关闭的判断信号——只有用户主动标记「误报/有用」并选择发送才产生，且只含规则 code + 判断 + 极粗上下文（分数档/维度数），绝不含原始数据。

`app/js/feedback.js` 实现了反馈通道：纯计算、无后端，把脱敏信号编码成 GitHub issue 预填链接 / mailto / 可复制 JSON。判断信号回传公开 `rule-feedback` issue，与「控制通道从 GitHub 下发规则」形成飞轮闭环——**飞轮靠判断转动，不靠数据**。签署前话术统一为「原始数据永不上传」（Raw data never uploaded），为 opt-in 反馈留出语义空间。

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
