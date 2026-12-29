# RobotPulse — Integration handoff acceptance sheet & local release gates

RobotPulse 的官网与在线工具。纯静态站点（无构建步骤、零后端），支持 **English / 中文** 双语切换。

- 品牌：RobotPulse
- 官网域名：`https://robotpulse.ai`
- 源码仓库：`github-cloakly:CloaklyApp/RobotPulse.git`（SSH 别名，走 cloakly key）

## 页面

| 文件 | 说明 |
|---|---|
| `index.html` | 主页（首屏交付验收单 `assets/acceptance.js` + 可签字报告生成器 `assets/report.js`：粘贴两行数字即出 PASS / REVIEW / BLOCK + CI 0/2/1，一键生成含口径定义页、原始 CSV、偏差归因与可复算 SHA-256 的验收报告；其后是门禁套件 / 功能 / 流程 / 定位对比 / 定价 / FAQ） |
| `report-sample.html` | 验收报告示例页（用公开口径数字演示生成器的真实产物，明确标注非现场实测） |
| `changeover.html` | 换产回归门禁落地页（Code-as-Policy） |
| `policy-check.html` | 策略效果对照（粘贴两组成功率，算绝对增益 / 相对增益 / Cohen's d） |
| `app/index.html` | 在线工具（真实可玩，非截图）：10 个面板 + 区块导航 |
| `account.html` | 账号与订阅 |
| `success.html` | 订阅成功页 |
| `privacy.html` / `terms.html` / `refund.html` | 隐私政策 / 服务条款 / 退款政策 |
| `llms.txt` / `sitemap.xml` / `robots.txt` | LLM 索引、站点地图、爬虫规则 |

## 在线工具（`app/index.html`）的功能模块

| 区块 id | 模块 | 内核 |
|---|---|---|
| `#checkSection` | 日志体检：6 维诊断、同步回放、逐段质检、行业对标、策略效果对照 | `diagnostics.js` `replay.js` `benchmark.js` `policy.js` `similarity.js` |
| `#fleetSection` | 00 · 机队发布门禁（逐机器人配对、95% CI、效应量、关键失败一票否决） | `fleet-gate.js` |
| `#changeoverSection` | 00B · 换产回归门禁（工位配对、首件通过率、关键步骤一票否决） | `changeover-gate.js` → 复用 `fleet-gate.js` 统计内核 |
| `#evalAuditSection` | 00C · 评测验收证据核查（防拼接、重复指纹、遥测自洽、隐藏任务、宣称偏差） | `eval-audit.js` |
| `#integritySection` | 00D · 发布完整性（回归台账 + Bonferroni α/K + 留出集卫生） | `release-integrity.js` |
| `#budgetSection` | 00E · 预算与边际成本闸门（花费上限、单位成功成本、边际 $/pp） | `fleet-gate.js` 的 budget 扩展 |
| `#wasmSection` | WASM 修复与转换核心（CRC32 / LZ4 / recover / MCAP writer） | `wasm-core.js` `wasm-core-inline.js` |
| `#batchSection` `#diffSection` | 批量体检 + 质量门禁 + 回归对比（baseline vs candidate） | `batch-gate.js` `diff.js` |
| `#recoverySection` → `#regressionSection` → `#adapterSection` | 失败 → 恢复数据包 → 任务级回归门禁 → SFT / LeRobot 适配器 | `recovery.js` `regression.js` `adapters.js` |

每个门禁面板都有「演示 / 导入 JSON / 导出报告」三件套，示例文件在 `app/examples/`，导出受 Pro 权益控制（`entitlement.js` 的 `regression` / `recovery` / `adapters` / `clean` / `sign` 能力键）。

## 三条数据通道（隐私叙事的地基）

RobotPulse 把信息分成三条边界不同的通道，官网 FAQ 与隐私政策都据此表述：

1. **数据通道**：原始 MCAP / 图像 / 点云——**永远本地，任何设置下都不上传**。分享链接也只把诊断结论编码在 URL `#hash` 里，不经过服务器。
2. **控制通道**：诊断规则、阈值、规则包——单向从我们下发到你的设备，不读你的数据。
3. **反馈通道**：默认关闭的判断信号——只有用户主动标记「误报/有用」并选择发送才产生，且只含规则 code + 判断 + 极粗上下文（分数档/维度数），绝不含原始数据。

`app/js/feedback.js` 实现了反馈通道：纯计算、无后端，把脱敏信号编码成 GitHub issue 预填链接 / mailto / 可复制 JSON。判断信号回传公开 `rule-feedback` issue，与「控制通道从 GitHub 下发规则」形成飞轮闭环——**飞轮靠判断转动，不靠数据**。签署前话术统一为「原始数据永不上传」（Raw data never uploaded），为 opt-in 反馈留出语义空间。

## 安全约定

- 分享链接 `app/js/share.js` 的内容来自 URL，**不可信**：`expand()` 只接受白名单字段，限制条数/长度并强制数值类型；`app-live.js` 渲染报告时所有字段一律 `esc()` 后再写入 `innerHTML`。新增渲染字段时保持这条规则。
- 导入的 JSON 先过各模块的 `validateSuite / validateSubmission`，不合法直接提示，不进入渲染。

## 测试

```bash
node --test test/pipeline.test.js
```

`test/pipeline.test.js` 覆盖：恢复数据包 / 回归门禁 / 机队门禁 / 换产门禁 / 证据核查 / 发布完整性（含 t 临界值）/ 预算与边际成本，以及 i18n 中英对齐、示例 JSON 校验、页面资源引用与分享链接净化。

## 双语机制

- 默认英文静态内容（便于支付平台审核与 SEO），中文通过字典运行时替换。
- 官网各页的词条在 `assets/i18n.js`（`en` / `zh` 两份对象，必须保持键完全对齐）；工具页的词条在 `app/js/app-live.js` 顶部的 `DICT`（同样 `en` / `zh` 对齐）。`policy-check.html` 自带一份内联 `DICT`。
- 语言选择存入浏览器 `localStorage`（键 `robotpulse-lang`），下次访问自动恢复。
- 切换由 `assets/lang.js` 的自绘下拉菜单派发 `robotpulse:langchange` 事件驱动；`<html lang>` 与 `<title>` 同步更新。

在 HTML 中标记需翻译的元素：

```html
<span data-i18n="key">English text</span>              <!-- 纯文本 -->
<p data-i18n-html="key">text with <a href="#">link</a></p>  <!-- 含 HTML -->
<meta name="description" data-i18n-content="key">      <!-- 属性 -->
```

新增文案时，在 `en` 和 `zh` 字典里都加上对应 key（测试会检查对齐）。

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

## 本地预览 / 发布

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

站点通过 GitHub Pages 从 `main` 分支发布（`CNAME` = robotpulse.ai）：提交并推送后，用
`gh api repos/CloaklyApp/RobotPulse/pages/builds/latest` 等构建完成再验证线上文件。

## 客服邮箱

`assets/config.js` 中的 `supportEmail`（默认 `support@robotpulse.ai`）需与提交给支付平台的客服邮箱一致。
