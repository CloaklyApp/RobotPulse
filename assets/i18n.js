/* ============================================================
   robotpulse ROBOTPULSE · 中英双语 i18n（纯前端，无构建）
   ------------------------------------------------------------
   默认英文静态内容（便于 Creem/Paddle 审核与 SEO），
   中文通过字典替换。选择存入 localStorage，键 robotpulse-lang。
   用法：
     data-i18n         -> textContent
     data-i18n-html    -> innerHTML（含标签，如链接/强调）
     data-i18n-content -> 属性值（如 meta description）
   ============================================================ */
(function () {
  var DICT = {
    en: {
      'title.index': 'RobotPulse — Turn robot failures into training data, in your browser',
      'title.privacy': 'Privacy Policy — RobotPulse',
      'title.terms': 'Terms of Service — RobotPulse',
      'title.refund': 'Refund Policy — RobotPulse',
      'title.success': 'Thank you — RobotPulse',
      'meta.desc': 'RobotPulse turns robot fleet rollouts and failed logs into release evidence, recovery data, regression gates and SFT/LeRobot training sets — all in your browser, zero upload.',
      'lang.toggle': '中文',

      'nav.live': 'Live checker',
      'hero.cta1': 'Try the live checker →',
      'demo.kicker': 'LIVE DEMO · NO SIGNUP',
      'demo.title': 'Not a screenshot. A real data health check.',
      'demo.sub': 'Load the built-in demo and watch the full pipeline run on your own machine — multi-robot fleet release gate, six-dimension check, failure recovery pack, regression gate, SFT/LeRobot export. Your own .mcap is parsed locally for file structure, timing and integrity. Nothing is uploaded.',
      'demo.btn': 'Open the live checker →',
      'demo.b1': 'Zero upload', 'demo.b2': 'Runs offline', 'demo.b3': 'Auditable core',
      'loop.kicker': 'THE DATA LOOP',
      'loop.title': 'From raw log to a gate your CI can trust',
      'loop.sub': 'The same data loop cloud platforms sell — compressed into a tool that never touches your server.',
      'loop.1t': 'Local load', 'loop.1d': 'Drop MCAP files into the browser. Parsing happens on-device; sensitive logs stay yours.',
      'loop.2t': 'Diagnose & replay', 'loop.2d': 'Six diagnostics score the log; a synced timeline jumps you straight to the bad frame.',
      'loop.3t': 'Compare & release-gate', 'loop.3d': 'Compare policy manifests across robots with confidence intervals, then export a PASS / REVIEW / BLOCK result for CI.',
      'cmp.kicker': 'WHY ROBOTPULSE',
      'cmp.title': 'The difference is where your data goes',
      'cmp.sub': 'Cloud observability is powerful — and it requires you to upload your data. We made the opposite trade.',
      'cmp.h': 'Capability', 'cmp.h1': 'RobotPulse', 'cmp.h2': 'Cloud platform',
      'cmp.r1': 'Where data is processed', 'cmp.r1a': '100% in your browser', 'cmp.r1b': 'Uploaded to vendor cloud',
      'cmp.r2': 'Time to first insight', 'cmp.r2a': 'Seconds, no account', 'cmp.r2b': 'Sign up, index, then query',
      'cmp.r3': 'Auditability', 'cmp.r3a': 'Open core, verifiable', 'cmp.r3b': 'Closed black box',
      'cmp.r4': 'Quality gate as contract', 'cmp.r4a': 'Versioned .robotpulse.yml', 'cmp.r4b': 'Enterprise tier only',
      'cmp.r5': 'Regression detection', 'cmp.r5a': 'Baseline vs candidate diff', 'cmp.r5b': 'Manual comparison',
      'cmp.r6': 'Share a finding', 'cmp.r6a': 'Link only · zero upload', 'cmp.r6b': 'Upload data first',
      'cmp.note': 'RobotPulse complements full observability suites — focused on the moment you decide whether a dataset is usable.',

      'nav.features': 'Features', 'nav.how': 'How it works', 'nav.pricing': 'Pricing',
      'nav.faq': 'FAQ', 'nav.getstarted': 'Get started', 'nav.account': 'Account',
      'nav.home': 'Home', 'nav.terms': 'Terms', 'nav.refund': 'Refund', 'nav.privacy': 'Privacy',

      'hero.eyebrow': 'Zero upload · browser-local · fleet release evidence → recovery data → regression gate → training data',
      'hero.h1': 'Turn robot failures into<br>training-ready data.<br><span class="grad">All in your browser.</span>',
      'hero.lead': 'RobotPulse is a browser-local release and data pipeline for robot teams. Compare policy versions across a fleet with cluster-aware confidence intervals, diagnose failed logs, build traceable recovery packs, gate regressions before you ship, and export SFT/LeRobot sets — zero upload. The built-in demo runs the full flow; your own .mcap is parsed locally for structure, timing and integrity.',
      'hero.cta1': 'Get RobotPulse Pro →', 'hero.cta2': 'See how it works',
      'hero.note1': 'Works offline', 'hero.note2': 'MCAP native', 'hero.note3': 'Raw data stays on device',

      'mock.analyzed': '● analyzed', 'mock.score': 'SCORE',
      'mock.grade': 'B — Needs cleaning', 'mock.desc': '30s arm-grasp log · 5 issues found',
      'mock.i1n': 'Time sync drift', 'mock.i1v': '85 ms',
      'mock.i2n': 'Calibration drift', 'mock.i2v': '12.7 px',
      'mock.i3n': 'Channel dropout', 'mock.i3v': '/wrench',
      'mock.i4n': 'Frozen frames', 'mock.i4v': '2.0 s',
      'mock.i5n': 'File integrity', 'mock.i5v': 'ok',

      'feat.kicker': 'Why RobotPulse', 'feat.title': 'Data quality, made inspectable',
      'feat.sub': 'Teams waste days figuring out whether a dataset is usable. RobotPulse answers in seconds — and shows you where.',
      'feat.1t': 'Six-dimension health report', 'feat.1d': 'Time sync, frame drops, calibration drift, topic gaps, duplicates and file integrity — scored and located.',
      'feat.2t': 'Synchronized replay', 'feat.2d': 'Camera, point cloud, IMU and joint curves on one timeline. Step frame-by-frame to any anomaly.',
      'feat.3t': 'Repair & convert with WASM', 'feat.3d': 'CRC32 verification, LZ4 decompression, recover truncated files, and write valid MCAP — all in-browser.',
      'feat.4t': 'Raw data never uploaded, by design', 'feat.4d': 'Everything runs locally via WebAssembly. Sensitive robot data never touches a server — a compliance advantage. If you ever opt in to sharing feedback, only tiny de-identified judgment signals are sent, never your files.',

      'how.kicker': 'How it works', 'how.title': 'From raw log to verdict in four steps',
      'how.1t': 'Open a log', 'how.1d': 'Drop in an .mcap file, or load the built-in demo dataset.',
      'how.2t': 'Get a score', 'how.2d': 'Six diagnostics produce a 0–100 score and a radar breakdown.',
      'how.3t': 'Locate issues', 'how.3d': 'Click any finding to jump straight to the offending frame.',
      'how.4t': 'Export & share', 'how.4d': 'Download a JSON report to attach to a data delivery.',

      'price.kicker': 'Pricing', 'price.title': 'Open core, paid intelligence.',
      'price.sub': 'The engine is free and open source. You pay only for what keeps improving — rules calibrated against real-world robot data.',
      'price.open': '<strong>Open source by design.</strong> The entire engine and base rules live in our public repo — clone it, fork it, or run it offline with no account. You pay only for the <strong>live rule pack</strong> (thresholds recalibrated from real-world feedback) and team capabilities no repo can ship. Pay for the judgment, not the code.',
      'plan.free.desc': 'The complete local engine. Yours to keep.', 'plan.free.per': 'forever · open source',
      'plan.pro.desc': 'For engineers who ship robot data every week.', 'plan.pro.per': 'billed monthly · cancel anytime', 'plan.pro.pop': 'MOST POPULAR',
      'cycle.monthly': 'Monthly', 'cycle.yearly': 'Yearly', 'cycle.save': '−57%',
      'plan.pro.perMonthly': 'billed monthly · cancel anytime', 'plan.pro.perYearly': '$8.25/mo, billed $99 yearly · save 57%',
      'plan.team.desc': 'For teams that need one shared quality baseline.', 'plan.team.per': '10 seats · unlimited files',
      'plan.ent.desc': 'For regulated fleets and custom deployments.', 'plan.ent.price': 'Custom', 'plan.ent.per': 'tailored to your organization',
      'plan.free.f1': 'Full local engine — all six diagnostics', 'plan.free.f2': 'Base rule pack (open source)',
      'plan.free.f3': 'Synchronized replay & zero-upload share', 'plan.free.f4': 'JSON report export',
      'plan.pro.f1': 'Live rule pack — recalibrated monthly', 'plan.pro.f2': 'Everything in Free',
      'plan.pro.f3': 'Batch analysis (up to 50 files)', 'plan.pro.f4': 'Signed & verifiable reports',
      'plan.pro.f5': 'WASM repair & MCAP converter',
      'plan.team.f1': 'Everything in Pro', 'plan.team.f2': 'Shared rule baselines across team',
      'plan.team.f3': '10 seats & unlimited files', 'plan.team.f4': 'Custom thresholds per project',
      'plan.team.f5': 'Cluster-aware fleet release gate for CI', 'plan.team.f6': 'Priority support',
      'plan.ent.f1': 'Everything in Team', 'plan.ent.f2': 'Signable compliance reports',
      'plan.ent.f3': 'On-prem / VPC deployment', 'plan.ent.f4': 'SSO & audit logs', 'plan.ent.f5': 'Custom data loaders & SLA',
      'buy.free': 'Download free', 'buy.pro_monthly': 'Get Pro monthly', 'buy.pro_yearly': 'Get Pro yearly', 'buy.team': 'Get Team', 'buy.ent': 'Contact sales', 'buy.contact': 'Contact us',
      'price.note': 'Prices in USD. Taxes (VAT/GST) calculated at checkout. Cancel anytime. · Need a different plan? <a href="mailto:support@robotpulse.ai">Contact us</a>',

      'faq.kicker': 'FAQ', 'faq.title': 'Questions, answered',
      'faq.q1': 'Does my data leave my computer?', 'faq.a1': 'No. Your raw data — MCAP files, logs, images and point clouds — never leaves your computer. All parsing, diagnostics and conversion run locally in your browser via WebAssembly. There is no upload step and no backend that stores your raw files.',
      'faq.q2': 'What file formats do you support?', 'faq.a2': 'Native MCAP (ROS 2) is supported today: on-device parsing of file structure, message counts, time sync and integrity. The full six-dimension scoring is shown with the built-in demo; scoring your own file across all six dimensions needs the matching semantic channels. ROS 1 .bag, ROS 2 db3 and HDF5 readers are on the roadmap.',
      'faq.q3': 'What does the health score mean?', 'faq.a3': 'It\'s a weighted 0–100 summary of six diagnostic dimensions. A higher score means fewer detected issues. It is a reference signal, not a certification.',
      'faq.q4': 'Can I cancel anytime?', 'faq.a4': 'Yes. Subscriptions are billed by the payment provider and can be cancelled from your account page at any time.',
      'faq.q5': 'How do refunds work?', 'faq.a5': 'See our <a href="refund.html">Refund Policy</a>. In short: if RobotPulse Pro doesn\'t save you time in the first 14 days, contact us.',
      'faq.q6': 'Will you add a cloud backend or a data flywheel later? Does that break the zero-upload promise?', 'faq.a6': 'The promise is about your raw data, and it does not change: your files are never uploaded. If we add cloud features, they handle only optional, opt-in, de-identified judgment signals — for example, "this rule was a false positive", a few bytes at most. Rules and thresholds flow the other way, from us down to your device. There is no path by which your MCAP files, images or point clouds are sent to a server.',
      'faq.q7': 'How does data actually flow, then?', 'faq.a7': 'Three separate channels. <strong>Data plane:</strong> your raw files — always local, never uploaded. <strong>Control plane:</strong> diagnostic rules and thresholds — downloaded to your device, one-way. <strong>Feedback plane:</strong> optional, off-by-default, tiny judgment signals you choose to share so the rules get better. Your datasets are never part of the last two channels.',

      'cta.title': 'Stop guessing about data quality.', 'cta.sub': 'See a full six-dimension health report on the built-in demo in under a minute — and check your own .mcap locally, anytime.', 'cta.btn': 'Get RobotPulse Pro →',

      'foot.tag': 'Built for robot data teams.',
      'foot.privacy': 'Privacy', 'foot.terms': 'Terms', 'foot.refund': 'Refund', 'foot.contact': 'Contact',

      'legal.updated': 'Last updated: December 13, 2026',
      'privacy.h1': 'Privacy Policy',
      'privacy.intro': 'This Privacy Policy explains how RobotPulse ("we", "us") handles information. RobotPulse is a browser-local tool for analyzing robotics data. Our guiding principle is simple: <strong>your robot data stays on your device.</strong>',
      'privacy.h2': '1. Raw data we never upload', 'privacy.p2': 'RobotPulse\'s core analysis runs entirely in your browser using WebAssembly. We never upload, transmit, or store the contents of your MCAP files, logs, images, point clouds, or sensor data. There is no server-side processing of your datasets. When we say "zero upload", we mean your raw data specifically.',
      'privacy.ch.h': '2. Three data channels', 'privacy.ch.p': 'RobotPulse separates information into three channels. Only one of them can ever leave your device, and only if you choose to enable it.',
      'privacy.ch.1': '<strong>Data channel — always local:</strong> your raw MCAP files, logs, images and point clouds. Parsed, scored and replayed entirely on your device. Never uploaded, under any setting.',
      'privacy.ch.2': '<strong>Control channel — downloaded to you:</strong> diagnostic rules, thresholds and rule packs flow one way, from us to your device. This channel reads nothing from your data.',
      'privacy.ch.3': '<strong>Feedback channel — off by default:</strong> if you explicitly opt in, we receive tiny, de-identified judgment signals — for example, that a rule produced a false positive in your environment. These signals contain no raw data, no file contents and no identifiers, and you can withdraw consent at any time.',
      'privacy.h3': '3. Information we may collect',
      'privacy.li1': '<strong>Account and purchase information:</strong> when you subscribe, our payment provider collects your email, billing details and transaction records. We receive confirmation of your subscription status, not your full card number.',
      'privacy.li2': '<strong>使用信息：</strong>当你载入演示数据、打开已发表示例、对比粘贴的成功率数字或导出报告时，我们会记录一条极小的匿名信号。每条信号只含事件名、页面名和一个存在你浏览器里的随机会话 ID——绝不包含你的文件内容、邮箱、用户 ID、IP 地址、日志或报告数据。它只用于了解哪些功能真正有用。页面浏览由我们的分析服务处理。',
      'privacy.li3': '<strong>Communications:</strong> if you email us, we keep the correspondence to answer your question.',
      'privacy.li4': '<strong>Sign-in information (optional):</strong> if you sign in with Google or GitHub, we receive your verified email address from that provider (and, for Google, your display name and profile picture URL) in order to create and identify your account. We request only the minimum scopes — Google openid/email/profile and GitHub user:email — and never access Gmail, Google Drive, your repositories or any other provider data.',
      'privacy.h4': '4. Payment processing', 'privacy.p4': 'Payments are processed by our Merchant of Record, Creem, and/or Paddle. These providers handle payment card data under their own privacy policies and act as the legal seller for tax purposes. We do not store your payment card details.',
      'privacy.h5': '5. Cookies', 'privacy.p5': 'We use minimal cookies strictly necessary for site functionality and, if enabled, privacy-friendly analytics. We do not use advertising or cross-site tracking cookies.',
      'privacy.h6': '6. Data retention', 'privacy.p6': 'Because analysis is local, we do not retain your dataset files. Subscription and transaction records are retained as required for accounting and tax purposes.',
      'privacy.h7': '7. Your rights', 'privacy.p7': 'You may request access to, correction of, or deletion of the personal information we hold about you by contacting us. You can cancel your subscription at any time.',
      'privacy.h8': '8. Children', 'privacy.p8': 'RobotPulse is not intended for children under 13. We do not knowingly collect their information.',
      'privacy.h9': '9. Changes', 'privacy.p9': 'We may update this policy. The "Last updated" date at the top reflects the current version.',
      'privacy.h10': '10. Contact', 'privacy.p10': 'Questions about privacy? Email us at <a href="mailto:support@robotpulse.ai">support@robotpulse.ai</a>.',

      'terms.h1': 'Terms of Service',
      'terms.intro': 'These Terms of Service ("Terms") govern your use of RobotPulse, a browser-local tool for analyzing robotics data. By using RobotPulse or purchasing a subscription, you agree to these Terms. RobotPulse is operated by an independent developer ("we", "us").',
      'terms.h2': '1. What RobotPulse does', 'terms.p2': 'RobotPulse analyzes robotics log files locally in your browser and produces diagnostic reports. Health scores, radar breakdowns and defect detections are <strong>reference signals based on heuristic thresholds</strong>, not a formal quality certification. You are responsible for interpreting results in your own context.',
      'terms.h3': '2. Your data', 'terms.p3': 'You retain all rights to your data. RobotPulse does not upload or store your datasets. You are responsible for ensuring you have the right to analyze any data you load into the tool.',
      'terms.h4': '3. Subscriptions and billing',
      'terms.li1': 'Subscriptions are billed in advance, monthly or annually, in USD.',
      'terms.li2': 'Our Merchant of Record (Creem or Paddle) processes payments and handles applicable sales tax, VAT and GST.',
      'terms.li3': 'Subscriptions renew automatically unless cancelled before the renewal date.',
      'terms.li4': 'Prices may change; existing subscribers will be notified before a change takes effect.',
      'terms.h5': '4. Cancellation', 'terms.p5': 'You may cancel your subscription at any time through your account page or by contacting us. Cancellation stops future renewals; you retain access until the end of the paid period.',
      'terms.h6': '5. Refunds', 'terms.p6': 'Refund requests are handled under our <a href="refund.html">Refund Policy</a>.',
      'terms.h7': '6. Acceptable use', 'terms.p7': 'You agree not to use RobotPulse for any unlawful purpose, to reverse-engineer or redistribute the service beyond what these Terms permit, or to interfere with its operation.',
      'terms.h8': '7. Disclaimer of warranties', 'terms.p8': 'RobotPulse is provided "as is". While we aim for accuracy, we make no warranty that diagnostic results are error-free or fit for a particular purpose. Always validate critical decisions independently.',
      'terms.h9': '8. Limitation of liability', 'terms.p9': 'To the maximum extent permitted by law, we are not liable for indirect or consequential damages, or for data loss, arising from use of RobotPulse.',
      'terms.h10': '9. Changes to these Terms', 'terms.p10': 'We may update these Terms. Continued use after an update constitutes acceptance of the new version.',
      'terms.h11': '10. Governing law & contact', 'terms.p11': 'These Terms are governed by applicable law. Questions? Email us at <a href="mailto:support@robotpulse.ai">support@robotpulse.ai</a>.',

      'refund.h1': 'Refund Policy',
      'refund.intro': 'We want you to be confident that RobotPulse saves you time. If it doesn\'t, we\'ll make it right.',
      'refund.h2': '1. 14-day satisfaction guarantee', 'refund.p2': 'If you purchase a RobotPulse Pro or Team subscription and it does not help you within the first <strong>14 days</strong>, email us and we\'ll refund your most recent payment in full — no forms, no hoops.',
      'refund.h3': '2. How to request a refund', 'refund.p3': 'Send an email to <a href="mailto:support@robotpulse.ai">support@robotpulse.ai</a> with the subject "Refund request" and include the email address used at checkout. We\'ll confirm within 2 business days.',
      'refund.h4': '3. Refund method and timing', 'refund.p4': 'Refunds are issued to the original payment method through our payment provider. Depending on your bank, it may take 5–10 business days for the refund to appear.',
      'refund.h5': '4. Cancellation vs refund', 'refund.p5': 'You can cancel your subscription at any time from your account page. Cancelling stops future charges; a refund returns a payment already made. These are separate actions — email us if you\'re unsure which you need.',
      'refund.h6': '5. Exceptions', 'refund.p6': 'Refund requests made more than 30 days after the original payment, or for accounts found in violation of our Terms, may be declined at our discretion.',
      'refund.h7': '6. Contact', 'refund.p7': 'Questions about a charge? Reach us at <a href="mailto:support@robotpulse.ai">support@robotpulse.ai</a>.',

      'success.h1': 'Thank you for subscribing.',
      'success.p': 'Your subscription is active. Sign in with the email you used at checkout to see your plan and download your rule packs.',
      'success.btnAccount': 'Go to your account',
      'success.btn': 'Back to RobotPulse', 'success.help': 'Need help?', 'success.contact': 'Contact support'
    },

    zh: {
      'title.index': 'RobotPulse — 在浏览器里把机器人失败变成可训练数据',
      'title.privacy': '隐私政策 — RobotPulse',
      'title.terms': '服务条款 — RobotPulse',
      'title.refund': '退款政策 — RobotPulse',
      'title.success': '订阅成功 — RobotPulse',
      'meta.desc': 'RobotPulse 把机器人机队 rollout 与失败日志变成发布证据、恢复数据、回归门禁和 SFT/LeRobot 训练集——全程浏览器本地、零上传。',
      'lang.toggle': 'EN',

      'nav.live': '在线体检',
      'hero.cta1': '打开在线体检 →',
      'demo.kicker': '在线演示 · 免注册',
      'demo.title': '不是截图，是一次真实的数据体检。',
      'demo.sub': '载入内置演示，完整流水线在你本机实时跑通——多机器人机队发布门禁、六维体检、失败恢复包、回归门禁、SFT/LeRobot 导出。你自己的 .mcap 在本地解析文件结构、时间同步与完整性。什么都不上传。',
      'demo.btn': '打开在线体检 →',
      'demo.b1': '零上传', 'demo.b2': '离线可用', 'demo.b3': '核心可审计',
      'loop.kicker': '数据闭环',
      'loop.title': '从原始日志，到你敢接进 CI 的质量门禁',
      'loop.sub': '云端平台兜售的同一套数据闭环——压缩成一个永不碰你服务器的工具。',
      'loop.1t': '本地载入', 'loop.1d': '把 MCAP 拖进浏览器，解析全在本机完成，敏感数据始终留在你手里。',
      'loop.2t': '诊断与回放', 'loop.2d': '六项诊断打分，同步时间轴一键跳到出问题的那一帧。',
      'loop.3t': '对比与发布门禁', 'loop.3d': '跨机器人对比策略清单并给出置信区间，再导出 PASS / REVIEW / BLOCK 结果接入 CI。',
      'cmp.kicker': '为什么选 ROBOTPULSE',
      'cmp.title': '区别在于：你的数据去了哪里',
      'cmp.sub': '云端可观测很强——但它要求你上传数据。我们做了相反的取舍。',
      'cmp.h': '能力', 'cmp.h1': 'RobotPulse', 'cmp.h2': '云端平台',
      'cmp.r1': '数据处理位置', 'cmp.r1a': '100% 在你浏览器内', 'cmp.r1b': '上传到厂商云端',
      'cmp.r2': '首次洞察耗时', 'cmp.r2a': '几秒钟，免注册', 'cmp.r2b': '注册、建索引、再查询',
      'cmp.r3': '可审计性', 'cmp.r3a': '核心开源、可验证', 'cmp.r3b': '封闭黑盒',
      'cmp.r4': '质量门禁即契约', 'cmp.r4a': '可版本化 .robotpulse.yml', 'cmp.r4b': '仅企业版提供',
      'cmp.r5': '回归检测', 'cmp.r5a': '基线与候选逐维对比', 'cmp.r5b': '人工比对',
      'cmp.r6': '分享一条发现', 'cmp.r6a': '只需链接 · 零上传', 'cmp.r6b': '先上传数据',
      'cmp.note': 'RobotPulse 是完整可观测套件的补充——专注在你判断"这批数据能不能用"的那一刻。',

      'nav.features': '功能', 'nav.how': '使用流程', 'nav.pricing': '定价',
      'nav.faq': '常见问题', 'nav.getstarted': '开始使用', 'nav.account': '账户',
      'nav.home': '首页', 'nav.terms': '服务条款', 'nav.refund': '退款', 'nav.privacy': '隐私',

      'hero.eyebrow': '零上传 · 浏览器本地 · 机队发布证据 → 恢复数据 → 回归门禁 → 训练数据',
      'hero.h1': '把机器人的失败<br>变成可训练的数据。<br><span class="grad">全程在你浏览器里。</span>',
      'hero.lead': 'RobotPulse 是面向机器人团队的浏览器本地发布与数据流水线。跨机队对比策略版本，给出考虑机器人聚类的置信区间；诊断失败日志，生成可追溯恢复包，执行发布前回归门禁，并导出 SFT/LeRobot 训练集——零上传。内置演示跑通完整流程；你自己的 .mcap 在本地解析文件结构、时间同步与完整性。',
      'hero.cta1': '获取 RobotPulse Pro →', 'hero.cta2': '看看怎么用',
      'hero.note1': '离线可用', 'hero.note2': '原生支持 MCAP', 'hero.note3': '原始数据留在设备',

      'mock.analyzed': '● 已分析', 'mock.score': '评分',
      'mock.grade': 'B — 建议清洗', 'mock.desc': '30 秒机械臂抓取日志 · 发现 5 个问题',
      'mock.i1n': '时间同步偏差', 'mock.i1v': '85 毫秒',
      'mock.i2n': '标定漂移', 'mock.i2v': '12.7 像素',
      'mock.i3n': '通道中断', 'mock.i3v': '/wrench',
      'mock.i4n': '冻结帧', 'mock.i4v': '2.0 秒',
      'mock.i5n': '文件完整性', 'mock.i5v': '正常',

      'feat.kicker': '为什么选 RobotPulse', 'feat.title': '让数据质量看得见、查得清',
      'feat.sub': '团队常要花几天才能判断一份数据能不能用。RobotPulse 几秒给出答案，还告诉你问题出在哪。',
      'feat.1t': '六维健康报告', 'feat.1d': '时间同步、丢帧、标定漂移、话题中断、数据重复、文件完整性——逐项评分并定位。',
      'feat.2t': '同步回放', 'feat.2d': '相机、点云、IMU 与关节曲线对齐到同一时间轴，逐帧跳到任意异常。',
      'feat.3t': 'WASM 修复与转换', 'feat.3d': 'CRC32 校验、LZ4 解压、修复截断文件、写出合法 MCAP——全部在浏览器完成。',
      'feat.4t': '原始数据天生不上传', 'feat.4d': '所有能力经 WebAssembly 本地运行，敏感机器人数据不接触服务器——这是合规优势。即便你主动选择分享反馈，也只有极小的脱敏判断信号被发出，绝不包含你的文件。',

      'how.kicker': '使用流程', 'how.title': '四步，从原始日志到体检结论',
      'how.1t': '打开日志', 'how.1d': '拖入 .mcap 文件，或加载内置演示数据。',
      'how.2t': '获得评分', 'how.2d': '六项诊断生成 0–100 分与雷达分布。',
      'how.3t': '定位问题', 'how.3d': '点击任意问题，直接跳到出问题的那一帧。',
      'how.4t': '导出分享', 'how.4d': '下载 JSON 报告，随数据交付一起附上。',

      'price.kicker': '定价', 'price.title': '核心开源，判断收费。',
      'price.sub': '引擎免费开源。你只为持续变好的部分付费——依据真实机器人数据校准的规则。',
      'price.open': '<strong>天生开源。</strong>整个引擎和基础规则都在公开仓库里——可 clone、可 fork、可离线运行，无需账号。你只为<strong>动态规则包</strong>（依据真实反馈持续重新校准的阈值）和仓库给不了的团队能力付费。为判断付费，不为代码付费。',
      'plan.free.desc': '完整本地引擎，永久属于你。', 'plan.free.per': '永久免费 · 开源',
      'plan.pro.desc': '适合每周都要交付机器人数据的工程师。', 'plan.pro.per': '按月付费 · 随时取消', 'plan.pro.pop': '最受欢迎',
      'cycle.monthly': '月付', 'cycle.yearly': '年付', 'cycle.save': '省57%',
      'plan.pro.perMonthly': '按月付费 · 随时取消', 'plan.pro.perYearly': '折合 $8.25/月，按年付 $99 · 省 57%',
      'plan.team.desc': '适合需要统一质量基线的团队。', 'plan.team.per': '10 席位 · 文件数不限',
      'plan.ent.desc': '适合合规车队与定制部署。', 'plan.ent.price': '定制', 'plan.ent.per': '按你的组织需求报价',
      'plan.free.f1': '完整本地引擎——全部六个诊断维度', 'plan.free.f2': '基础规则包（开源）',
      'plan.free.f3': '同步回放与零上传分享', 'plan.free.f4': '导出 JSON 报告',
      'plan.pro.f1': '动态规则包——每月重新校准', 'plan.pro.f2': '包含免费版全部功能',
      'plan.pro.f3': '批量分析（最多 50 个文件）', 'plan.pro.f4': '签名可验证报告',
      'plan.pro.f5': 'WASM 修复与 MCAP 转换',
      'plan.team.f1': '包含 Pro 全部功能', 'plan.team.f2': '团队共享规则基线',
      'plan.team.f3': '10 席位 · 文件数不限', 'plan.team.f4': '按项目自定义阈值',
      'plan.team.f5': '考虑机器人聚类的机队发布门禁，可接入 CI', 'plan.team.f6': '优先支持',
      'plan.ent.f1': '包含 Team 全部功能', 'plan.ent.f2': '可签发合规报告',
      'plan.ent.f3': '本地化 / VPC 部署', 'plan.ent.f4': '单点登录与审计日志', 'plan.ent.f5': '定制数据加载器与 SLA',
      'buy.free': '免费下载', 'buy.pro_monthly': '购买 Pro 月付', 'buy.pro_yearly': '购买 Pro 年付', 'buy.team': '购买 Team', 'buy.ent': '联系销售', 'buy.contact': '联系我们',
      'price.note': '以美元计价，税费（VAT/GST）在结账时计算，可随时取消。 · 需要其他方案？<a href="mailto:support@robotpulse.ai">联系我们</a>',

      'faq.kicker': '常见问题', 'faq.title': '你可能想问的',
      'faq.q1': '我的数据会离开电脑吗？', 'faq.a1': '不会。你的原始数据——MCAP 文件、日志、图像和点云——永不离开你的电脑。所有解析、诊断和转换都通过 WebAssembly 在浏览器本地完成，没有上传步骤，也没有存储原始文件的后端。',
      'faq.q2': '支持哪些文件格式？', 'faq.a2': '目前原生支持 MCAP（ROS 2）：在本地解析文件结构、消息数量、时间同步与完整性。完整六维评分通过内置演示展示；要对你自己的文件做全六维评分，需要文件包含对应的语义通道。ROS 1 .bag、ROS 2 db3 与 HDF5 的读取在规划中。',
      'faq.q3': '健康分代表什么？', 'faq.a3': '它是六个诊断维度加权得到的 0–100 参考分，分数越高表示发现的问题越少。这是参考信号，不是认证。',
      'faq.q4': '可以随时取消吗？', 'faq.a4': '可以。订阅由支付服务商计费，你可随时在账户页面取消。',
      'faq.q5': '退款怎么操作？', 'faq.a5': '见我们的 <a href="refund.html">退款政策</a>。简单说：如果 RobotPulse Pro 在前 14 天没帮你省时间，联系我们。',
      'faq.q6': '以后会上云端后端或数据飞轮吗？那不就违背零上传了吗？', 'faq.a6': '我们承诺的对象是原始数据，这一点不会变：你的文件永不上传。如果将来加入云功能，它只处理可选的、需主动开启的脱敏判断信号——例如"这条规则在我的环境里是误报"，最多几字节。规则与阈值则是反方向流动，从我们下发到你的设备。没有任何路径会把你的 MCAP 文件、图像或点云送到服务器。',
      'faq.q7': '那数据到底是怎么流动的？', 'faq.a7': '分三条通道。<strong>数据通道：</strong>你的原始文件——永远本地，永不上传。<strong>控制通道：</strong>诊断规则与阈值——单向从我们下发到你的设备。<strong>反馈通道：</strong>默认关闭、体积极小的判断信号，由你选择是否分享，用于让规则变得更好。你的数据集从不参与后两条通道。',

      'cta.title': '别再靠猜来判断数据质量。', 'cta.sub': '不到一分钟，就能在内置演示上看到完整六维健康报告——也可以随时在本地检查你自己的 .mcap。', 'cta.btn': '获取 RobotPulse Pro →',

      'foot.tag': '为机器人数据团队而生。',
      'foot.privacy': '隐私政策', 'foot.terms': '服务条款', 'foot.refund': '退款政策', 'foot.contact': '联系我们',

      'legal.updated': '最后更新：2026 年 12 月 13 日',
      'privacy.h1': '隐私政策',
      'privacy.intro': '本隐私政策说明 RobotPulse（"我们"）如何处理信息。RobotPulse 是一个在浏览器本地分析机器人数据的工具，我们的原则很简单：<strong>你的机器人数据留在你的设备上。</strong>',
      'privacy.h2': '1. 我们永不上传的原始数据', 'privacy.p2': 'RobotPulse 的核心分析完全在浏览器中通过 WebAssembly 运行。我们永不上传、传输或存储你的 MCAP 文件、日志、图像、点云或传感器数据内容，你的数据集不经过任何服务端处理。我们所说的"零上传"，具体指的就是你的原始数据。',
      'privacy.ch.h': '2. 三条数据通道', 'privacy.ch.p': 'RobotPulse 把信息分成三条通道。其中只有一条可能离开你的设备，而且只有在你主动开启时才会。',
      'privacy.ch.1': '<strong>数据通道——永远本地：</strong>你的原始 MCAP 文件、日志、图像和点云。解析、评分、回放全部在你的设备上完成。任何设置下都不会上传。',
      'privacy.ch.2': '<strong>控制通道——下发到你的设备：</strong>诊断规则、阈值和规则包是单向流动的，从我们到你的设备。这条通道不读取你的任何数据。',
      'privacy.ch.3': '<strong>反馈通道——默认关闭：</strong>只有当你明确主动开启，我们才会收到极小的、脱敏的判断信号——例如某条规则在你的环境里产生了误报。这些信号不含原始数据、文件内容或身份标识，你可随时撤回授权。',
      'privacy.h3': '3. 我们可能收集的信息',
      'privacy.li1': '<strong>账户与购买信息：</strong>当你订阅时，支付服务商会收集你的邮箱、账单信息和交易记录。我们只收到订阅状态确认，不接触你的完整卡号。',
      'privacy.li2': '<strong>使用信息：</strong>我们可能收集汇总的、非身份识别的分析数据（如页面浏览和功能使用）以改进产品，不包含你的数据文件内容。',
      'privacy.li3': '<strong>通信记录：</strong>如果你给我们发邮件，我们会保留往来内容以回答你的问题。',
      'privacy.li4': '<strong>登录信息（可选）：</strong>如果你使用 Google 或 GitHub 登录，我们只会从对应平台获取你已验证的邮箱地址（Google 还包括显示名称和头像链接），用于创建并识别你的账号。我们仅申请最小权限（Google 的 openid/email/profile，GitHub 的 user:email），不会访问 Gmail、Google Drive、你的代码仓库或任何其他平台数据。',
      'privacy.h4': '4. 支付处理', 'privacy.p4': '支付由我们的记录商户 Creem 和/或 Paddle 处理。这些服务商按其隐私政策处理支付卡数据，并在税务上作为法律卖方。我们不存储你的支付卡信息。',
      'privacy.h5': '5. Cookie', 'privacy.p5': '我们仅使用网站功能必需的最少 Cookie，以及在开启时保护隐私的分析。我们不使用广告或跨站追踪 Cookie。',
      'privacy.h6': '6. 数据保留', 'privacy.p6': '由于分析在本地进行，我们不保留你的数据集文件。订阅与交易记录按会计和税务要求保留。',
      'privacy.h7': '7. 你的权利', 'privacy.p7': '你可以通过联系我们，请求访问、更正或删除我们持有的你的个人信息。你可随时取消订阅。',
      'privacy.h8': '8. 儿童', 'privacy.p8': 'RobotPulse 不面向 13 岁以下儿童，我们不会有意收集他们的信息。',
      'privacy.h9': '9. 变更', 'privacy.p9': '我们可能更新本政策，顶部的"最后更新"日期即为当前版本。',
      'privacy.h10': '10. 联系', 'privacy.p10': '对隐私有疑问？发邮件至 <a href="mailto:support@robotpulse.ai">support@robotpulse.ai</a>。',

      'terms.h1': '服务条款',
      'terms.intro': '本服务条款（"条款"）适用于你对 RobotPulse 的使用——一个在浏览器本地分析机器人数据的工具。使用 RobotPulse 或购买订阅即表示你同意本条款。RobotPulse 由独立开发者运营（"我们"）。',
      'terms.h2': '1. RobotPulse 做什么', 'terms.p2': 'RobotPulse 在你的浏览器本地分析机器人日志文件并生成诊断报告。健康分、雷达分布和缺陷检测是<strong>基于启发式阈值的参考信号</strong>，并非正式质量认证。你需负责在自己的场景中解读结果。',
      'terms.h3': '2. 你的数据', 'terms.p3': '你保留数据的全部权利。RobotPulse 不上传或存储你的数据集。你有责任确保有权分析载入工具的任何数据。',
      'terms.h4': '3. 订阅与计费',
      'terms.li1': '订阅按月或按年以美元预付。',
      'terms.li2': '我们的记录商户（Creem 或 Paddle）处理支付并处理适用的销售税、VAT 和 GST。',
      'terms.li3': '除非在续费日前取消，订阅将自动续费。',
      'terms.li4': '价格可能调整；变更生效前会通知现有订阅者。',
      'terms.h5': '4. 取消', 'terms.p5': '你可随时通过账户页面或联系我们取消订阅。取消会停止后续续费；你可使用至付费周期结束。',
      'terms.h6': '5. 退款', 'terms.p6': '退款请求按我们的 <a href="refund.html">退款政策</a> 处理。',
      'terms.h7': '6. 使用规范', 'terms.p7': '你同意不将 RobotPulse 用于任何非法目的，不在本条款允许范围外逆向工程或再分发服务，也不干扰其运行。',
      'terms.h8': '7. 免责声明', 'terms.p8': 'RobotPulse 按"现状"提供。我们力求准确，但不保证诊断结果无误或适用于特定目的。对关键决策请始终独立验证。',
      'terms.h9': '8. 责任限制', 'terms.p9': '在法律允许的最大范围内，我们对因使用 RobotPulse 产生的间接或后果性损害、数据丢失不承担责任。',
      'terms.h10': '9. 条款变更', 'terms.p10': '我们可能更新本条款，更新后继续使用即视为接受新版本。',
      'terms.h11': '10. 适用法律与联系', 'terms.p11': '本条款适用相应法律。疑问？发邮件至 <a href="mailto:support@robotpulse.ai">support@robotpulse.ai</a>。',

      'refund.h1': '退款政策',
      'refund.intro': '我们希望你确信 RobotPulse 能帮你省时间。如果没有，我们会妥善处理。',
      'refund.h2': '1. 14 天满意保证', 'refund.p2': '如果你购买 RobotPulse Pro 或 Team 订阅后，在最初 <strong>14 天</strong>内它没能帮到你，发邮件给我们，我们会全额退还你最近一笔付款——无需填表、不设障碍。',
      'refund.h3': '2. 如何申请退款', 'refund.p3': '发送邮件至 <a href="mailto:support@robotpulse.ai">support@robotpulse.ai</a>，主题写"退款申请"，并注明结账时使用的邮箱。我们会在 2 个工作日内确认。',
      'refund.h4': '3. 退款方式与时间', 'refund.p4': '退款通过支付服务商退回原支付方式。根据银行不同，退款可能需 5–10 个工作日到账。',
      'refund.h5': '4. 取消与退款的区别', 'refund.p5': '你可随时在账户页面取消订阅。取消是停止后续扣款；退款是退回已付款项。两者是不同操作——不确定需要哪个就给我们发邮件。',
      'refund.h6': '5. 例外情况', 'refund.p6': '在原始付款 30 天后提出的退款申请，或被发现违反我们条款的账户，我们可酌情拒绝。',
      'refund.h7': '6. 联系', 'refund.p7': '对扣款有疑问？联系我们：<a href="mailto:support@robotpulse.ai">support@robotpulse.ai</a>。',

      'success.h1': '感谢你的订阅。',
      'success.p': '订阅已生效。用结账时填写的邮箱登录，就能看到当前方案并下载规则包。',
      'success.btnAccount': '进入我的账户',
      'success.btn': '返回 RobotPulse', 'success.help': '需要帮助？', 'success.contact': '联系支持'
    }
  };

  var KEY = 'robotpulse-lang';
  var current = 'en';
  try {
    var saved = localStorage.getItem(KEY);
    if (saved === 'zh' || saved === 'en') current = saved;
  } catch (e) {}

  function t(key) {
    var d = DICT[current] || DICT.en;
    return d[key] !== undefined ? d[key] : (DICT.en[key] !== undefined ? DICT.en[key] : key);
  }

  function apply() {
    var lang = current;
    document.documentElement.lang = (lang === 'zh' ? 'zh-CN' : 'en');
    var i, els;

    els = document.querySelectorAll('[data-i18n]');
    for (i = 0; i < els.length; i++) {
      var k1 = els[i].getAttribute('data-i18n');
      var v1 = t(k1);
      if (v1 !== k1) els[i].textContent = v1;
    }
    els = document.querySelectorAll('[data-i18n-html]');
    for (i = 0; i < els.length; i++) {
      var k2 = els[i].getAttribute('data-i18n-html');
      var v2 = t(k2);
      if (v2 !== k2) els[i].innerHTML = v2;
    }
    els = document.querySelectorAll('[data-i18n-content]');
    for (i = 0; i < els.length; i++) {
      var k3 = els[i].getAttribute('data-i18n-content');
      var v3 = t(k3);
      if (v3 !== k3) els[i].setAttribute('content', v3);
    }

    try { localStorage.setItem(KEY, lang); } catch (e) {}
    document.dispatchEvent(new CustomEvent('robotpulse:langchange', { detail: { lang: lang } }));
  }

  // 字典里有没有这个语言；没有则回退英文（新增语言时应在 DICT 补齐）
  function supports(lang) { return Boolean(DICT[lang]); }

  function set(lang) {
    lang = (window.RobotPulseLang ? window.RobotPulseLang.normalize(lang) : (lang === 'zh' ? 'zh' : 'en'));
    if (!supports(lang)) lang = 'en';
    current = lang;
    apply();
  }

  function refresh() { apply(); }

  window.RobotPulseI18n = { t: t, set: set, get: function () { return current; }, refresh: refresh };

  function boot() {
    // 与统一组件对齐初始语言
    if (window.RobotPulseLang) current = window.RobotPulseLang.get();
    apply();
    // 所有切换都走统一下拉框派发的事件；只在事件里响应，不再绑按钮点击
    document.addEventListener('robotpulse:langchange', function (e) {
      var lang = e.detail && e.detail.lang;
      if (lang && lang !== current) set(lang);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
