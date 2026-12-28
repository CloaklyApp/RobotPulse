/**
 * app-live.js — 官网 Live Checker 入口（双语）
 * 基于已验证的 MVP app.js，加入：i18n 字典 / 多文件批量 / 门禁导出
 */
(function (global) {
  'use strict';
  var RO = global.RO;
  var $ = function (id) { return document.getElementById(id); };

  // ---------- i18n 字典 ----------
  var DICT = {
    en: {
      't.brand':'ROBOTPULSE · LIVE CHECKER','t.brandsub':'Zero-upload · browser-local · neutral third party',
      't.pageTitle':'RobotPulse Live Checker — release gates, evidence audit, budget & log check',
      't.pageH1':'RobotPulse Live Checker — local release evidence for robot policies',
      't.navAria':'Jump to a section',
      't.navCheck':'Log check','t.navFleet':'Fleet gate','t.navChangeover':'Changeover','t.navEval':'Evidence audit','t.navIntegrity':'Release integrity','t.navBudget':'Budget gate',
      't.navWasm':'Batch & diff','t.navRecovery':'Recovery pack','t.navRegression':'Regression gate','t.navAdapter':'Adapters',
      't.local':'Data never leaves your device','t.demo':'Load demo','t.open':'Open .mcap',
      't.hint':'Drop your own .mcap anywhere, or open several files for a batch check.',
      't.hintTag':'DEMO', 't.hintTitle':'Demo dataset loaded · 5 injected defects',
      't.score':'SCORE','t.stScore':'Health','t.stTopics':'Topics','t.stMsgs':'Messages','t.stFinds':'Issues',
      't.replay':'Synchronized replay','t.camera':'Camera /camera/color','t.cloud':'Point cloud /camera/depth (top)',
      't.chart':'Time series /imu · /joint_states','t.speed':'Speed','t.ok':'OK','t.warn':'Warning','t.crit':'Critical',
      't.tlHint':'Click a segment to jump to that frame','t.report':'Health report','t.export':'Export JSON',
      't.wasmh':'WASM repair & convert core','t.wasmd':'Compiled to real WebAssembly: CRC32 · LZ4 decompress · recover truncated files · MCAP writer. All on-device.',
      't.step1':'① Export .mcap (WASM writer)','t.step2':'② Recover corrupted file','t.step3':'③ Integrity check (CRC32)',
      't.batchh':'Batch check & quality gate','t.batchtag':'Team / CI · the moat beyond code',
      't.batchd':'Open multiple .mcap files at once (or add them above) to screen a whole batch, then export a version-controlled quality contract your team and CI can share.',
      't.batchrun':'Run batch check','t.batchcontract':'Download .robotpulse.yml','t.batchci':'Download CI workflow',
      't.batchempty':'Load 2+ .mcap files, then run the batch check to see a PASS/FAIL verdict per file.',
      // explainability + share
      't.rules':'Why?','t.share':'Share link','t.export':'Export JSON',
      't.signin':'Sign in','t.planFree':'Free','t.planPro':'Pro','t.planTeam':'Team',
      't.pack':'Rules pack','t.packDefault':'Static reference thresholds',
      't.packActive':'Calibrated rules active','t.packLoad':'Using static defaults',
      't.packPro':'Load calibrated pack','t.packNone':'No pack for this plan',
      't.packLoaded':'Calibrated rule pack applied','t.packFail':'Could not load rule pack',
      't.sign':'Signed export','t.signed':'Signed report exported',
      't.signFail':'Signing requires Pro','t.signNoData':'Load data first',
      // episode-level quality + clean-data export
      't.episodes':'Episode quality','t.epThresh':'Keep score ≥',
      't.episodesTip':'Each clip is scored independently. One critical defect rejects the whole clip, even if the average looks fine.',
      't.epExport':'Export clean set','t.epExportLocked':'Pro plan to export',
      't.epKeep':'kept','t.epDrop':'rejected','t.epSummary':'{0}/{1} clips usable · {2}% of frames kept',
      't.epExported':'Clean dataset manifest exported','t.epNoData':'Load data first',
      't.epFrame':'frames',
      // industry benchmark
      't.benchTitle':'Industry benchmark','t.benchImport':'Import baseline',
      't.benchIllus':'Illustrative data — import a real benchmark for meaningful percentiles',
      't.benchReal':'Real baseline · {0} samples','t.benchOverall':'Your score sits at the {0}th percentile',
      't.benchImportOk':'Baseline imported','t.benchImportBad':'Invalid benchmark file',
      't.benchReset':'Use reference','t.benchSource':'source',
      // policy outcome
      't.policyTitle':'Does data quality pay off?','t.policyDemo':'Run demo','t.policyImport':'Import outcomes',
      't.policyPaste':'Paste numbers','t.ppLow':'Baseline success (%)','t.ppHigh':'Curated success (%)',
      't.ppCompare':'Compare','t.ppHint':'One number per rollout, separated by commas, spaces or new lines. Nothing is uploaded.',
      't.ppNeedTwo':'Need at least 2 numbers in each group','t.ppOk':'Comparison ready — scroll up to see the effect size',
      't.policyTip':'Compare task success between a policy trained on rejected clips vs kept clips. Demo uses an illustrative proxy; import your own evaluation data for a real conclusion.',
      't.policyLow':'Rejected-data policy','t.policyHigh':'Kept-data policy','t.policyGain':'Relative gain',
      't.policyEffect':'Effect size (Cohen’s d)','t.policyNeed':'Load data & grade clips first',
      't.policyImportOk':'Outcomes compared','t.policyImportBad':'Invalid outcomes file',
      't.policyBaselineWarn':'Low baseline inflates the relative gain — compare the percentage-point difference too.',
      't.policySmallN':'Small sample — effect size estimates are unstable below about 5 runs per group.',
      't.policyIllus':'Illustrative proxy — not real training results',
      't.policyGainPp':'Gain in success rate','t.ppExample':'Or load a published example:',
      't.policySrc':'Source: Aarav Bedi 2026, <a href="https://arxiv.org/abs/2606.10229" target="_blank" rel="noopener">arXiv:2606.10229</a>, Table II — reconstructed from the reported mean and cross-seed SD (3 seeds × 30 rollouts), not the authors\' raw per-rollout logs. Single-author preprint, one task, 80% contamination: read it as an upper bound, not a benchmark.',
      // similarity search
      't.simTitle':'Repeated failure patterns','t.simClear':'Clear',
      't.simClusters':'{0} recurring pattern(s) across rejected clips',
      't.simFor':'Clips similar to {0}','t.simShared':'shared defect','t.simBack':'Back to patterns',
      't.simNone':'No recurring pattern detected',
      't.batchQuota':'Free plan: up to 2 files per batch',
      't.batchQuotaPro':'Pro plan: up to 50 files per batch',
      't.batchQuotaTeam':'Team plan: unlimited files per batch',
      't.batchLimit':'Batch limit reached — upgrade to analyze more files',
      't.rulesHint':'Audit trail — every rule, threshold and fix, fully open.',
      'r.shareCopied':'Share link copied (no data uploaded)','r.shareFail':'Could not copy link',
      // regression diff
      't.diffh':'Regression check · baseline vs candidate','t.difftag':'The heart of a CI data gate',
      't.diffd':"A single score can't tell you if a new batch is worse than the last. Set a clean baseline, load a candidate, and detect exactly which dimensions regressed — all on-device.",
      't.diffclean':'① Load clean baseline','t.diffset':'② Set current as baseline','t.diffrun':'③ Compare current vs baseline',
      't.diffempty':'Load a clean baseline (or set the current report), then load a candidate dataset and run the comparison.',
      't.colDim':'Dimension','t.colBase':'Baseline','t.colCand':'Candidate','t.colDelta':'Δ','t.colState':'State',
      't.baseSet':'Baseline set','t.noBase':'No baseline yet','t.noReport':'Load a report first',
      't.newIssues':'New issues','t.resolvedIssues':'Resolved','t.dScore':'Score delta',
      't.regressed':'REGRESSED','t.improved':'IMPROVED','t.stable':'STABLE',
      't.state.better':'better','t.state.worse':'worse','t.state.same':'same','t.state.new':'new','t.state.removed':'removed',
      't.sharedView':'Shared report · read-only','t.sharedHint':'Opened from a share link — data was never uploaded.',
      't.footer1':'Live checker · zero backend / zero upload / neutral','t.footer2':'Demo thresholds are reference values · data stays on your device',
      // feedback channel (opt-in / de-identified / zero-backend)
      't.feedback':'Feedback',
      't.fbTitle':'Help improve the rules',
      't.fbIntro':'This channel is <strong>off by default</strong>. Nothing is sent unless you mark a rule and choose a destination. Only tiny, de-identified judgment signals are shared — never your files, messages, timestamps or paths.',
      't.fbAudit':'Show exactly what will be sent',
      't.fbCopy':'Copy JSON','t.fbMail':'Email','t.fbIssue':'Open GitHub issue',
      't.fbUseful':'Useful','t.fbFalsePos':'False positive',
      't.fbEmpty':'No diagnostic rules fired in this report — nothing to give feedback on.',
      't.fbPick':'Mark a rule before sending',
      't.fbCopied':'De-identified signal copied to clipboard',
      't.fbOpened':'Opening GitHub issue — nothing was uploaded automatically',
      't.fbPrivacy':'No backend. The signal goes to a public rule-feedback issue so rules can improve — the flywheel runs on judgment, not data.',
      // fleet release gate → failure → recovery → regression → adapters
      't.fleetTitle':'00 · Fleet release gate','t.fleetTag':'Versioned · cluster-aware · CI-ready',
      't.fleetDesc':'Compare baseline and candidate policy manifests across a robot fleet. Runs are paired and weighted by robot, with 95% confidence intervals, effect sizes and an explicit evidence-sufficient state. Optional per-run cost (costUsd / robotMinutes / gpuMinutes) plus a suite-level budget add cost-per-success and marginal-cost gates. No OTA control and no upload.',
      't.fleetDemo':'Run fleet demo','t.fleetImport':'Import fleet suite','t.fleetExport':'Export CI gate report',
      't.fleetEmpty':'Run the demo or import a multi-robot rollout suite.','t.fleetDone':'Fleet release gate complete','t.fleetExportLocked':'Pro plan to export',
      't.fleetExported':'Fleet CI report exported','t.fleetBadSuite':'Invalid fleet suite',
      't.fleetEvidence':'Evidence sufficient','t.fleetRobots':'robots','t.fleetRuns':'rollouts','t.fleetCiExit':'CI exit code',
      't.fleetManifest':'Policy manifest','t.fleetChanged':'changed','t.fleetMissing':'missing','t.fleetEffect':'Effect size',
      // changeover release gate (Code-as-Policy template)
      't.changeoverTitle':'00B · Changeover gate · Code-as-Policy','t.changeoverTag':'Stations · steps · first-pass yield · CI-ready',
      't.changeoverDesc':'Gate a line changeover before you switch skill programs. Process steps are paired across stations and fixtures with equal station weighting, 95% confidence intervals and a critical-step override. Optional per-run cost and a suite-level budget add cost-per-success and marginal-cost gates. It evaluates recorded outcomes only — it does not author or run programs, and never controls the line.',
      't.changeoverDemo':'Run changeover demo','t.changeoverImport':'Import changeover suite','t.changeoverExport':'Export changeover report',
      't.changeoverEmpty':'Run the demo or import a changeover suite.','t.changeoverDone':'Changeover gate complete','t.changeoverExportLocked':'Pro plan to export',
      't.changeoverExported':'Changeover report exported','t.changeoverBadSuite':'Invalid changeover suite',
      't.changeoverSteps':'steps','t.changeoverStations':'stations','t.changeoverFirstPass':'First-pass yield','t.changeoverLine':'Line',
      't.changeoverStrata':'Inspect per-station results','t.changeoverFP':'First-pass Δ',
      // budget & marginal-cost gate (00E)
      't.budgetTitle':'00E · Budget & marginal-cost gate','t.budgetTag':'Cost per success · marginal $/pp · hard caps',
      't.budgetDesc':'Put a price on the release decision. Each run may carry costUsd, robotMinutes and gpuMinutes; a suite-level budget adds hard caps on candidate spend plus soft gates on cost per success, marginal cost per +1pp success and "paid more for the same score". Caps apply to the candidate runs only; a declared budget with missing or partial cost data is a REVIEW with insufficient evidence, never a silent pass. It reads submitted numbers only — it cannot verify that the costs are real invoices.',
      't.budgetDemo':'Run budget demo','t.budgetImport':'Import cost suite','t.budgetExport':'Export budget report',
      't.budgetEmpty':'Run the demo or import a fleet suite with cost fields and a budget.','t.budgetDone':'Budget gate complete','t.budgetExportLocked':'Pro plan to export',
      't.budgetExported':'Budget report exported','t.budgetBadSuite':'Invalid cost suite',
      't.budgetBaseCost':'Baseline cost','t.budgetCandCost':'Candidate cost','t.budgetCps':'Cost / success','t.budgetMarginal':'Marginal $/pp','t.budgetCap':'Budget used',
      't.budgetNoCost':'This suite carries no cost fields (costUsd / robotMinutes / gpuMinutes), so only the success gates were evaluated.',
      't.budgetNoBudget':'No budget declared: cost metrics are shown for context and no cost gate fires.',
      't.budgetChecks':'Inspect budget checks & per-robot costs','t.budgetCheck':'Check','t.budgetStatus':'Status','t.budgetSpent':'Spent / tasks','t.budgetLimit':'Limit / threshold',
      't.budgetSuccDelta':'Success Δ','t.budgetBaseCps':'Base $/succ','t.budgetCandCps':'Cand $/succ','t.budgetCpsDelta':'Cost/succ Δ','t.budgetTaskCost':'Cost Δ',
      't.budgetCostCov':'cost coverage','t.budgetPolicy':'Budget policy',
      't.budgetCheckMaxUsd':'Candidate spend','t.budgetCheckRobot':'Robot minutes','t.budgetCheckGpu':'GPU minutes','t.budgetCheckCps':'Cost per success Δ','t.budgetCheckMarginal':'Marginal cost & empty gain',
      // evaluation evidence audit (third-party evaluation / procurement acceptance)
      't.evalTitle':'00C · Evaluation evidence audit','t.evalTag':'Anti-splicing · cross-embodiment · claim check',
      't.evalDesc':'Audit the rollout evidence a vendor submits for a cross-embodiment claim: a claimed continuous demo vs the longest unbroken block of episodes, duplicate action fingerprints, telemetry vs claimed control rate and latency, holdout-task coverage, cross-embodiment spread and the headline claim — plus grasp recovery, latency P95, continuous runtime and cost per success. It reads submitted logs only; it does not operate robots, host a testbed or certify anyone.',
      't.evalDemo':'Run evidence audit demo','t.evalImport':'Import submission','t.evalExport':'Export audit report',
      't.evalEmpty':'Run the demo or import a vendor evaluation submission.','t.evalDone':'Evidence audit complete','t.evalExportLocked':'Pro plan to export',
      't.evalExported':'Audit report exported','t.evalBadSubmission':'Invalid evaluation submission',
      't.evalMeasured':'Measured','t.evalClaimed':'claimed','t.evalSpread':'Cross-embodiment spread','t.evalContinuous':'Longest continuous',
      't.evalSessions':'sessions','t.evalRecovery':'Grasp recovery','t.evalCost':'Cost / success','t.evalP95':'Latency P95',
      't.evalEpisodes':'episodes','t.evalTaskPack':'Task pack','t.evalHoldout':'holdout','t.evalStrata':'Inspect per-embodiment evidence',
      't.evalSuccess':'Success','t.evalControl':'Control Hz (claim → log)','t.evalLatency':'Latency P50 (claim → log)','t.evalHoldoutCovered':'Holdout covered',
      't.evalRecoveryShort':'Grasp recovery','t.evalCostShort':'Cost / success','t.evalEmbodiment':'Embodiment',
      // release integrity: regression ledger + selection-adjusted gate
      't.integrityTitle':'00D · Release integrity · ledger + search-adjusted gate','t.integrityTag':'History guardrail · Bonferroni α/K · holdout hygiene',
      't.integrityDesc':'Re-run every critical failure frozen in your regression ledger and report what happened; then re-score the candidate as the best of K search trials. A regression confirmed at α that no longer holds at α/K is downgraded to review, a holdout task seen during search or reused too often is flagged, and a search-vs-holdout gap above the threshold blocks. It reads submitted numbers only — it cannot verify that the ledger is complete or that K is the real number of trials.',
      't.integrityDemo':'Run release integrity demo','t.integrityImport':'Import submission','t.integrityExport':'Export integrity report',
      't.integrityEmpty':'Run the demo or import a release-integrity submission.','t.integrityDone':'Release integrity check complete','t.integrityExportLocked':'Pro plan to export',
      't.integrityExported':'Integrity report exported','t.integrityBadSubmission':'Invalid release-integrity submission',
      't.integrityLedger':'Regression ledger','t.integrityCoverage':'Ledger coverage','t.integrityReopened':'Reopened','t.integrityMissing':'Not re-run',
      't.integrityTrials':'Search trials K','t.integrityAlpha':'Adjusted α','t.integritySearchDelta':'Search Δ','t.integrityHoldoutDelta':'Holdout Δ','t.integrityGap':'Search − holdout gap',
      't.integrityTask':'Task','t.integritySplit':'Split','t.integrityRobots':'Robots','t.integrityMean':'Mean Δ','t.integrityNaiveCi':'95% CI (naive)','t.integrityAdjCi':'95% CI (α/K)','t.integrityNaive':'Naive','t.integrityAdjusted':'Adjusted',
      't.integrityDetails':'Inspect ledger cases & holdout hygiene','t.integrityCase':'Case','t.integrityOutcome':'Outcome','t.integritySourceRelease':'Source release',
      't.recoveryTitle':'01 · Failure → recovery data pack','t.recoveryTag':'Traceable segments, not blind conversion',
      't.recoveryDesc':'Turn rejected episodes into traceable success, failure and recovery candidates. Real logs stay in review until task outcomes are verified; failures never become SFT positives.',
      't.recoveryBuild':'Build recovery pack','t.recoveryLabels':'Import outcome labels','t.recoveryExport':'Export recovery pack',
      't.recoveryEmpty':'Load a log, then build a recovery pack.','t.recoveryBuilt':'Recovery pack built','t.recoveryExportLocked':'Pro plan to export',
      't.recoveryExported':'Recovery pack exported','t.recoveryBadLabels':'Invalid outcome labels',
      't.recoverySimulated':'Simulated evidence','t.recoveryHeuristic':'Heuristic candidates','t.recoveryHuman':'Human-verified labels',
      't.recoverySegments':'segments','t.recoverySft':'SFT candidates','t.recoveryReview':'need review','t.recoveryEval':'evaluation only',
      't.regressionTitle':'02 · Task-level regression gate','t.regressionTag':'Ship / review / block',
      't.regressionDesc':'Run the same task suite against baseline and candidate rollouts. Compare success, interventions, duration, failure migration and required-task regressions before shipping.',
      't.regressionDemo':'Run demo suite','t.regressionImport':'Import rollout suite','t.regressionExport':'Export gate report',
      't.regressionEmpty':'Run the demo or import a regression suite.','t.regressionDone':'Regression gate complete','t.regressionExportLocked':'Pro plan to export',
      't.regressionExported':'Regression report exported','t.regressionBadSuite':'Invalid regression suite',
      't.adapterTitle':'03 · Training adapters','t.adapterTag':'Demand-driven, schema-validated',
      't.adapterDesc':'Export only verified SFT candidates. LeRobot output is a frame/episode manifest with media references, not a fake embedded visual dataset.',
      't.adapterFormat':'Format','t.adapterExport':'Validate & export','t.adapterEmpty':'Build a recovery pack first.',
      't.adapterExported':'Adapter output validated and exported','t.adapterFailed':'No verified SFT candidates or adapter validation failed',
      't.adapterLocked':'Pro plan to export','t.adapterRecords':'records','t.adapterSkipped':'skipped','t.adapterMedia':'media embedded',
      // report strings
      'r.loaded':'Loaded','r.parsed':'Parsed','r.parsefail':'Parse failed','r.selectmcap':'Please select a .mcap file',
      'r.located':'Jumped to frame','r.exported':'Health report exported','r.pleaseLoad':'Please load data first',
      'r.needFirst':'Run ① export first','r.noData':'Load data first','r.batchNeed':'Load 2+ files to run a batch check',
      'r.batchDone':'Batch check complete','r.contractDone':'Quality contract downloaded','r.ciDone':'CI workflow downloaded',
      // finding messages (zh -> en handled by map below)
      'PASS':'PASS','FAIL':'FAIL'
    },
    zh: {
      't.brand':'ROBOTPULSE · 在线体检','t.brandsub':'零上传 · 浏览器本地 · 中立第三方',
      't.pageTitle':'RobotPulse 在线工具 — 发布门禁、证据核查、预算与日志体检',
      't.pageH1':'RobotPulse 在线工具 — 机器人策略的本地发布证据',
      't.navAria':'跳转到功能区块',
      't.navCheck':'日志体检','t.navFleet':'机队门禁','t.navChangeover':'换产门禁','t.navEval':'证据核查','t.navIntegrity':'发布完整性','t.navBudget':'预算门禁',
      't.navWasm':'批量与对比','t.navRecovery':'恢复数据包','t.navRegression':'回归门禁','t.navAdapter':'训练适配器',
      't.local':'数据不出本机','t.demo':'载入演示数据','t.open':'打开 .mcap',
      't.hint':'把你的 .mcap 拖到任意位置，或一次打开多个文件做批量体检。',
      't.hintTag':'演示数据', 't.hintTitle':'已载入演示数据 · 含 5 类注入缺陷',
      't.score':'健康分','t.stScore':'健康分','t.stTopics':'话题数','t.stMsgs':'消息数','t.stFinds':'问题数',
      't.replay':'多模态同步回放','t.camera':'相机 /camera/color','t.cloud':'点云 /camera/depth（俯视）',
      't.chart':'时序曲线 /imu · /joint_states','t.speed':'速度','t.ok':'正常','t.warn':'告警','t.crit':'严重',
      't.tlHint':'点击色块定位到问题帧','t.report':'数据体检报告','t.export':'导出 JSON',
      't.wasmh':'WASM 转换与修复核心','t.wasmd':'编译为真实 WebAssembly：CRC32 · LZ4 解压 · 损坏文件 recover · MCAP Writer。全部在本机执行。',
      't.step1':'① 导出 .mcap（WASM Writer）','t.step2':'② 损坏文件恢复','t.step3':'③ 完整性校验（CRC32）',
      't.batchh':'批量体检与质量门禁','t.batchtag':'团队 / CI · 代码之外的护城河',
      't.batchd':'一次打开多个 .mcap（或在上方追加）批量筛查整批数据，再导出可版本化的质量契约，供团队与 CI 共用同一套规则。',
      't.batchrun':'运行批量体检','t.batchcontract':'下载 .robotpulse.yml','t.batchci':'下载 CI workflow',
      't.batchempty':'载入 2 个以上 .mcap 文件，再运行批量体检查看逐文件 PASS/FAIL 判定。',
      't.footer1':'在线体检 · 零后端 / 零上传 / 中立第三方','t.footer2':'演示阈值为参考值 · 数据全程留存本机',
      'r.loaded':'已载入','r.parsed':'解析成功','r.parsefail':'解析失败','r.selectmcap':'请选择 .mcap 文件',
      'r.located':'已定位到 frame','r.exported':'体检报告已导出','r.pleaseLoad':'请先载入数据',
      'r.needFirst':'请先执行①导出 .mcap','r.noData':'请先载入数据','r.batchNeed':'请载入 2 个以上文件再运行批量体检',
      'r.batchDone':'批量体检完成','r.contractDone':'质量契约已下载','r.ciDone':'CI workflow 已下载',
      // 可解释性 + 分享
      't.rules':'依据','t.share':'分享链接','t.export':'导出 JSON',
      't.signin':'登录','t.planFree':'免费','t.planPro':'Pro','t.planTeam':'Team',
      't.pack':'规则包','t.packDefault':'静态参考阈值',
      't.packActive':'已启用现场校准规则','t.packLoad':'使用静态默认阈值',
      't.packPro':'加载校准规则包','t.packNone':'当前方案暂无规则包',
      't.packLoaded':'校准规则包已应用','t.packFail':'规则包加载失败',
      't.sign':'签名导出','t.signed':'签名报告已导出',
      't.signFail':'签名导出需要 Pro 方案','t.signNoData':'请先载入数据',
      // Episode 级质检 + 干净数据集导出
      't.episodes':'逐段质检','t.epThresh':'保留分数 ≥',
      't.episodesTip':'每段独立评分。只要出现一个致命缺陷，整段即判为不可用——即使平均分看起来还不错。',
      't.epExport':'导出干净数据集','t.epExportLocked':'需 Pro 方案',
      't.epKeep':'保留','t.epDrop':'剔除','t.epSummary':'{0}/{1} 段可用 · 保留 {2}% 帧',
      't.epExported':'干净数据集清单已导出','t.epNoData':'请先载入数据',
      't.epFrame':'帧',
      // 行业对标
      't.benchTitle':'行业对标分位','t.benchImport':'导入基准',
      't.benchIllus':'示例数据——导入真实基准后分位才有参考意义',
      't.benchReal':'真实基准 · {0} 个样本','t.benchOverall':'你的总分处于第 {0} 百分位',
      't.benchImportOk':'基准已导入','t.benchImportBad':'基准文件格式无效',
      't.benchReset':'用参考分布','t.benchSource':'来源',
      // 策略效果对照
      't.policyTitle':'数据质量真的有用吗？','t.policyDemo':'运行演示','t.policyImport':'导入评估结果',
      't.policyPaste':'粘贴数字','t.ppLow':'基线成功率（%）','t.ppHigh':'策展后成功率（%）',
      't.ppCompare':'对比','t.ppHint':'每次 rollout 一个数字，用逗号、空格或换行分隔。不上传任何数据。',
      't.ppNeedTwo':'每组至少需要 2 个数字','t.ppOk':'对照完成——向上滚动查看效应量',
      't.policyTip':'对比"用被剔除片段训练"与"用保留片段训练"的策略任务成功率。演示为说明性代理指标；导入你自己的评估数据才可得到有效结论。',
      't.policyLow':'低质数据策略','t.policyHigh':'优质数据策略','t.policyGain':'相对提升',
      't.policyEffect':'效应量（Cohen’s d）','t.policyNeed':'请先载入数据并完成逐段分级',
      't.policyImportOk':'对照完成','t.policyImportBad':'评估结果文件格式无效',
      't.policyBaselineWarn':'低基线会放大相对提升——请同时看百分点差值。',
      't.policySmallN':'样本量偏小——每组少于约 5 次运行时，效应量估计不稳定。',
      't.policyIllus':'说明性代理指标——非真实训练结果',
      't.policyGainPp':'成功率提升','t.ppExample':'或者载入已发表示例：',
      't.policySrc':'数据来源：Aarav Bedi 2026，<a href="https://arxiv.org/abs/2606.10229" target="_blank" rel="noopener">arXiv:2606.10229</a> 表 II——按论文报告的均值与跨种子标准差重构（3 seeds × 30 rollouts），并非作者原始逐次日志。单作者预印本、单一任务、80% 污染：请当作上限参考，而不是基准。',
      // 相似检索
      't.simTitle':'重复出现的失败模式','t.simClear':'清除',
      't.simClusters':'被剔除片段中有 {0} 类反复出现的模式',
      't.simFor':'与 {0} 相似的片段','t.simShared':'共同缺陷','t.simBack':'返回模式列表',
      't.simNone':'未发现重复模式',
      't.batchQuota':'免费方案：每批最多 2 个文件',
      't.batchQuotaPro':'Pro 方案：每批最多 50 个文件',
      't.batchQuotaTeam':'Team 方案：批量文件数不限',
      't.batchLimit':'已达批量上限——升级以分析更多文件',
      't.rulesHint':'审计轨迹——每条规则、阈值、修复建议全部公开。',
      'r.shareCopied':'分享链接已复制（数据未上传）','r.shareFail':'复制失败',
      // 机队发布门禁 → 失败恢复 → 回归门禁 → 训练适配器
      't.fleetTitle':'00 · 机队发布门禁','t.fleetTag':'版本化 · 机器人分层 · CI 就绪',
      't.fleetDesc':'跨机器人机队对比基线与候选策略清单。先在机器人内汇总、再按机器人配对加权，给出 95% 置信区间、效应量与证据是否充分。每个 run 可选带 costUsd / robotMinutes / gpuMinutes，套件级 budget 会追加单位成功成本与边际成本门禁。不控制 OTA，也不上传数据。',
      't.fleetDemo':'运行机队演示','t.fleetImport':'导入机队套件','t.fleetExport':'导出 CI 门禁报告',
      't.fleetEmpty':'运行演示或导入多机器人 rollout 套件。','t.fleetDone':'机队发布门禁已完成','t.fleetExportLocked':'需 Pro 方案导出',
      't.fleetExported':'机队 CI 报告已导出','t.fleetBadSuite':'机队套件格式无效',
      't.fleetEvidence':'证据充分','t.fleetRobots':'台机器人','t.fleetRuns':'次 rollout','t.fleetCiExit':'CI 退出码',
      't.fleetManifest':'策略清单','t.fleetChanged':'已变更','t.fleetMissing':'缺失','t.fleetEffect':'效应量',
      // 换产回归门禁（Code-as-Policy 模板）
      't.changeoverTitle':'00B · 换产回归门禁 · Code-as-Policy','t.changeoverTag':'工位 · 工艺步骤 · 首件通过率 · CI 就绪',
      't.changeoverDesc':'换产切换技能程序前先过门禁。按工位/夹具对工艺步骤做配对统计，工位等权，给出 95% 置信区间与关键步骤一票否决。run 可选带成本字段与套件级 budget，追加单位成功成本与边际成本门禁。只评估已记录的试跑结果——不编写、不运行技能程序，也不控制产线。',
      't.changeoverDemo':'运行换产演示','t.changeoverImport':'导入换产套件','t.changeoverExport':'导出换产报告',
      't.changeoverEmpty':'运行演示或导入换产套件。','t.changeoverDone':'换产门禁已完成','t.changeoverExportLocked':'需 Pro 方案导出',
      't.changeoverExported':'换产报告已导出','t.changeoverBadSuite':'换产套件格式无效',
      't.changeoverSteps':'道步骤','t.changeoverStations':'个工位','t.changeoverFirstPass':'首件通过率','t.changeoverLine':'产线',
      't.changeoverStrata':'查看逐工位结果','t.changeoverFP':'首件通过率 Δ',
      // 预算与边际成本闸门（00E）
      't.budgetTitle':'00E · 预算与边际成本闸门','t.budgetTag':'单位成功成本 · 每 +1pp 边际成本 · 硬上限',
      't.budgetDesc':'给发布决策标上价格。每个 run 可带 costUsd、robotMinutes、gpuMinutes；套件级 budget 提供候选花费的硬上限，外加单位成功成本、每 +1pp 成功率的边际成本、「分数没涨却更贵」三类软门禁。上限只作用于候选版本的 runs；声明了预算却没有成本数据或数据不全，一律复核且证据不足，绝不静默通过。只读取提交的数字——无法核实成本是否为真实账单。',
      't.budgetDemo':'运行预算演示','t.budgetImport':'导入成本套件','t.budgetExport':'导出预算报告',
      't.budgetEmpty':'运行演示，或导入带成本字段与预算的机队套件。','t.budgetDone':'预算门禁已完成','t.budgetExportLocked':'需 Pro 方案导出',
      't.budgetExported':'预算报告已导出','t.budgetBadSuite':'成本套件格式无效',
      't.budgetBaseCost':'基线成本','t.budgetCandCost':'候选成本','t.budgetCps':'单位成功成本','t.budgetMarginal':'边际 $/pp','t.budgetCap':'预算占用',
      't.budgetNoCost':'该套件没有成本字段（costUsd / robotMinutes / gpuMinutes），只评估了成功率门禁。',
      't.budgetNoBudget':'未声明预算：成本指标仅作参考，不触发成本门禁。',
      't.budgetChecks':'查看预算检查与逐机器人成本','t.budgetCheck':'检查项','t.budgetStatus':'状态','t.budgetSpent':'已花费 / 任务','t.budgetLimit':'上限 / 阈值',
      't.budgetSuccDelta':'成功率变化','t.budgetBaseCps':'基线 $/成功','t.budgetCandCps':'候选 $/成功','t.budgetCpsDelta':'单位成功成本 Δ','t.budgetTaskCost':'成本变化',
      't.budgetCostCov':'成本覆盖','t.budgetPolicy':'预算策略',
      't.budgetCheckMaxUsd':'候选总花费','t.budgetCheckRobot':'机器人分钟','t.budgetCheckGpu':'GPU 分钟','t.budgetCheckCps':'单位成功成本 Δ','t.budgetCheckMarginal':'边际成本与无效花费',
      // 评测验收证据核查（第三方评测 / 采购验收）
      't.evalTitle':'00C · 评测验收证据核查','t.evalTag':'防拼接 · 跨本体方差 · 宣称核对',
      't.evalDesc':'核查厂商为「跨本体」宣称提交的 rollout 证据：声称的连续演示 vs 最长不中断片段、重复动作指纹、遥测与声称的控制频率/推理延迟是否自洽、隐藏任务覆盖、跨本体成功率方差与宣称数字偏差，并给出抓空恢复率、延迟 P95、连续运行时长与单位成功成本。只读提交的日志——不操控机器人、不运营测试场、也不做官方认证。',
      't.evalDemo':'运行证据核查演示','t.evalImport':'导入提交材料','t.evalExport':'导出核查报告',
      't.evalEmpty':'运行演示，或导入厂商的评测提交材料。','t.evalDone':'证据核查已完成','t.evalExportLocked':'需 Pro 方案导出',
      't.evalExported':'核查报告已导出','t.evalBadSubmission':'提交材料格式无效',
      't.evalMeasured':'实测成功率','t.evalClaimed':'声称','t.evalSpread':'跨本体方差','t.evalContinuous':'最长连续片段',
      't.evalSessions':'次会话','t.evalRecovery':'抓空恢复率','t.evalCost':'单位成功成本','t.evalP95':'延迟 P95',
      't.evalEpisodes':'次试跑','t.evalTaskPack':'任务包','t.evalHoldout':'隐藏任务','t.evalStrata':'查看逐本体证据',
      't.evalSuccess':'等权成功率','t.evalControl':'控制频率（声称→实测）','t.evalLatency':'延迟 P50（声称→实测）','t.evalHoldoutCovered':'隐藏任务覆盖',
      't.evalRecoveryShort':'抓空恢复','t.evalCostShort':'单位成功成本','t.evalEmbodiment':'本体',
      // 发布完整性：回归台账 + 搜索校正门禁
      't.integrityTitle':'00D · 发布完整性 · 回归台账 + 搜索校正','t.integrityTag':'历史护栏 · Bonferroni α/K · 留出集卫生',
      't.integrityDesc':'把回归台账里冻结的历史 critical failure 全部重跑并报告结果；再按「从 K 个搜索变体里挑出的最优」重新计算显著性：在 α 下确认的退化若在 α/K 下不再显著，降级为复核；隐藏任务若出现在搜索/训练集或被反复使用会被标记；搜索集与留出集的落差超过阈值则阻断。只读取提交的数字——无法核实台账是否完整、也无法核实 K 是否就是真实试验次数。',
      't.integrityDemo':'运行发布完整性演示','t.integrityImport':'导入提交材料','t.integrityExport':'导出完整性报告',
      't.integrityEmpty':'运行演示，或导入发布完整性提交材料。','t.integrityDone':'发布完整性检查已完成','t.integrityExportLocked':'需 Pro 方案导出',
      't.integrityExported':'完整性报告已导出','t.integrityBadSubmission':'提交材料格式无效',
      't.integrityLedger':'回归台账','t.integrityCoverage':'台账覆盖','t.integrityReopened':'历史回归复发','t.integrityMissing':'未重跑',
      't.integrityTrials':'搜索试验 K','t.integrityAlpha':'校正 α','t.integritySearchDelta':'搜索集 Δ','t.integrityHoldoutDelta':'留出集 Δ','t.integrityGap':'搜索−留出落差',
      't.integrityTask':'任务','t.integritySplit':'分组','t.integrityRobots':'机器人数','t.integrityMean':'均值 Δ','t.integrityNaiveCi':'95% CI（未校正）','t.integrityAdjCi':'95% CI（α/K）','t.integrityNaive':'未校正','t.integrityAdjusted':'校正后',
      't.integrityDetails':'查看台账用例与留出集卫生','t.integrityCase':'用例','t.integrityOutcome':'结果','t.integritySourceRelease':'来源版本',
      't.recoveryTitle':'01 · 失败 → 恢复数据包','t.recoveryTag':'可追溯片段，而不是盲目转换',
      't.recoveryDesc':'把被剔除的 episode 变成可追溯的成功、失败与恢复候选。真实日志在任务结果被验证前只进入复核；失败片段永不成为 SFT 正样本。',
      't.recoveryBuild':'生成恢复数据包','t.recoveryLabels':'导入结果标注','t.recoveryExport':'导出恢复数据包',
      't.recoveryEmpty':'请先载入日志，再生成恢复数据包。','t.recoveryBuilt':'恢复数据包已生成','t.recoveryExportLocked':'需 Pro 方案导出',
      't.recoveryExported':'恢复数据包已导出','t.recoveryBadLabels':'结果标注格式无效',
      't.recoverySimulated':'模拟证据','t.recoveryHeuristic':'启发式候选','t.recoveryHuman':'人工验证标注',
      't.recoverySegments':'片段','t.recoverySft':'SFT 候选','t.recoveryReview':'待复核','t.recoveryEval':'仅作评测',
      't.regressionTitle':'02 · 任务级回归门禁','t.regressionTag':'发布 / 复核 / 阻断',
      't.regressionDesc':'用同一组任务对基线版与候选版逐次 rollout。发布前对比成功率、干预率、耗时、失败类型迁移与必需任务退化。',
      't.regressionDemo':'运行演示套件','t.regressionImport':'导入 rollout 套件','t.regressionExport':'导出门禁报告',
      't.regressionEmpty':'运行演示或导入回归套件。','t.regressionDone':'回归门禁已完成','t.regressionExportLocked':'需 Pro 方案导出',
      't.regressionExported':'回归报告已导出','t.regressionBadSuite':'回归套件格式无效',
      't.adapterTitle':'03 · 训练适配器','t.adapterTag':'需求驱动，schema 校验',
      't.adapterDesc':'只导出已验证的 SFT 候选。LeRobot 输出是帧/episode 清单与媒体引用，不是伪装成嵌入媒体的视觉数据集。',
      't.adapterFormat':'格式','t.adapterExport':'校验并导出','t.adapterEmpty':'请先生成恢复数据包。',
      't.adapterExported':'适配器输出已校验并导出','t.adapterFailed':'没有已验证的 SFT 候选，或适配器校验失败',
      't.adapterLocked':'需 Pro 方案导出','t.adapterRecords':'条记录','t.adapterSkipped':'跳过','t.adapterMedia':'媒体已嵌入',
      // 回归对比
      't.diffh':'回归对比 · 基线 vs 候选','t.difftag':'CI 数据门禁的核心',
      't.diffd':'单个分数无法告诉你新数据是否比上一版更差。设置干净基线，载入候选数据，精确识别哪些维度退化——全部在本机完成。',
      't.diffclean':'① 载入干净基线','t.diffset':'② 将当前设为基线','t.diffrun':'③ 对比当前与基线',
      't.diffempty':'先载入干净基线（或将当前报告设为基线），再载入候选数据运行对比。',
      't.colDim':'维度','t.colBase':'基线','t.colCand':'候选','t.colDelta':'变化','t.colState':'状态',
      't.baseSet':'基线已设置','t.noBase':'尚未设置基线','t.noReport':'请先载入报告',
      't.newIssues':'新增问题','t.resolvedIssues':'已解决','t.dScore':'分数变化',
      't.regressed':'已退化','t.improved':'已改善','t.stable':'保持稳定',
      't.state.better':'改善','t.state.worse':'退化','t.state.same':'持平','t.state.new':'新增','t.state.removed':'移除',
      't.sharedView':'共享报告 · 只读','t.sharedHint':'此报告来自分享链接——数据从未上传。',
      // 反馈通道（opt-in / 脱敏 / 零后端）
      't.feedback':'反馈',
      't.fbTitle':'帮助改进规则',
      't.fbIntro':'这条通道<strong>默认关闭</strong>。只有你标记了规则并选择发送方式后才会发出任何内容。分享的只是极小的脱敏判断信号——绝不含你的文件、消息、时间戳或路径。',
      't.fbAudit':'查看将要发送的确切内容',
      't.fbCopy':'复制 JSON','t.fbMail':'发邮件','t.fbIssue':'打开 GitHub issue',
      't.fbUseful':'有用','t.fbFalsePos':'误报',
      't.fbEmpty':'这份报告没有命中任何诊断规则——没有可反馈的内容。',
      't.fbPick':'请先标记一条规则再发送',
      't.fbCopied':'脱敏信号已复制到剪贴板',
      't.fbOpened':'正在打开 GitHub issue——没有任何内容被自动上传',
      't.fbPrivacy':'零后端。信号进入公开的 rule-feedback issue 以便规则改进——飞轮靠判断转动，而不是数据。',
      'PASS':'通过','FAIL':'未通过'
    }
  };
  var lang = (global.RobotPulseLang ? global.RobotPulseLang.get() : 'en');
  function t(k) { return (DICT[lang] && DICT[lang][k]) || (DICT.en[k]) || k; }
  // 在双语数据字段间选择：英文模式优先英文字段，缺失则回退中文字段
  function tx(zh, en) { return lang === 'en' ? (en || zh) : (zh || en); }

  // 体检引擎输出为中文（面向演示），英文模式下翻译关键 UI 文案
  function applyLang() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t('t.pageTitle');
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n'));
      if (el.tagName === 'INPUT') return;
      el.textContent = v;
    });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      el.innerHTML = t(el.getAttribute('data-i18n-html'));
    });
    if (state.report) { renderMetrics(); renderBanner(); }
    if (batchResult) renderBatch();
    if (diffResult) renderDiff();
    if (state.fleetReport) renderFleet();
    if (state.changeoverReport) renderChangeover();
    if (state.evalReport) renderEvalAudit();
    if (state.integrityReport) renderIntegrity();
    if (state.budgetReport) renderBudget();
    if (state.recoveryPack) renderRecovery();
    if (state.regressionReport) renderRegression();
    if (state.adapterResult) renderAdapterResult();
    if (rulesOn) renderRulesContent();
    if (!$('fbMask').hidden) renderFeedback();
    if (state.shared) applySharedNotice();
  }
  function applySharedNotice() {
    $('noticeTitle').textContent = t('t.sharedView');
    $('noticeText').textContent = t('t.sharedHint');
    var tag = $('noticeTag'); if (tag) { tag.textContent = lang === 'zh' ? '只读' : 'READ ONLY'; tag.style.background = 'var(--blue)'; }
    var ico = $('notice .notice-ico'); if (ico) ico.textContent = '↗';
  }

  var state = { ds: null, report: null, engine: null, files: [], shared: false,
    episodes: [], epThreshold: 65,
    fleetReport: null, changeoverReport: null, evalReport: null, integrityReport: null, budgetReport: null, recoveryPack: null, recoveryAnnotations: null, regressionReport: null, adapterResult: null };
  var batchResult = null;
  var baselineReport = null;   // 回归对比的基线报告
  var diffResult = null;       // 最近一次对比结果
  var rulesOn = false;         // 规则可解释性展开状态
  var fbVerdicts = {};         // 反馈通道：用户对每条规则的判断（code -> verdict）

  function toast(msg, isError) {
    var el = $('toast'); el.textContent = msg; el.className = 'toast show' + (isError ? ' error' : '');
    clearTimeout(el._t); el._t = setTimeout(function () { el.className = 'toast'; }, 2800);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
    });
  }

  // ---------- 载入数据集 ----------
  function resetNotice() {
    state.shared = false;
    var tag = $('noticeTag'); if (tag) { tag.textContent = t('t.hintTag'); tag.style.background = ''; }
    var ico = $('notice .notice-ico'); if (ico) ico.textContent = '✦';
    $('noticeTitle').textContent = t('t.hintTitle');
    $('noticeText').textContent = t('t.hint');
  }
  function loadDataset(ds) {
    resetNotice();
    state.ds = ds;
    state.recoveryPack = null;
    state.recoveryAnnotations = null;
    state.adapterResult = null;
    state.report = RO.diagnostics.run(ds);
    state.engine = new RO.ReplayEngine({
      dataset: ds, imageCanvas: $('imgCanvas'), cloudCanvas: $('cloudCanvas'), chartCanvas: $('chartCanvas'), onFrame: updateTransport
    });
    renderBanner(); renderRadar(); renderMetrics(); renderEpisodes(); renderBenchmark(); renderTimeline();
    if ($('recoveryResult')) $('recoveryResult').innerHTML = '<div class="empty-report">' + t('t.recoveryEmpty') + '</div>';
    if ($('adapterResult')) $('adapterResult').innerHTML = '<div class="empty-report">' + t('t.adapterEmpty') + '</div>';
    state.engine.seek(0);
    toast(t('r.loaded') + ': ' + ds.meta.name);
  }
  function loadDemo() { loadDataset(RO.demo.generate(30)); }

  // ---------- 订阅权益：账号徽标 / 规则包 / 签名导出 / 批量上限 ----------
  function planLabel() {
    var p = global.RO.ent ? global.RO.ent.plan() : 'free';
    return t(p === 'team' ? 't.planTeam' : p === 'pro' ? 't.planPro' : 't.planFree');
  }
  // Pro-level capability check: server-declared flags when available, plan fallback otherwise.
  function proFeature(key) {
    var ent = global.RO.ent;
    if (!ent) return false;
    if (ent.can && ent.state.ready && ent.state.role !== 'viewer') return ent.can(key);
    var p = ent.plan();
    return p === 'pro' || p === 'team';
  }
  function applyEntitlement() {
    var ent = global.RO.ent;
    var plan = ent ? ent.plan() : 'free';
    // 账号徽标
    var chipText = $('accountChipText');
    if (chipText) chipText.textContent = ent && ent.state.email ? planLabel() : t('t.signin');
    var chip = $('accountChip');
    if (chip) {
      chip.title = ent && ent.state.email ? (ent.state.email + ' · ' + planLabel()) : (t('t.signin') + ' / Pro');
      chip.classList.toggle('pro', plan === 'pro');
      chip.classList.toggle('team', plan === 'team');
    }
    // 批量配额提示
    var quota = $('batchQuota');
    if (quota) quota.textContent = t(plan === 'team' ? 't.batchQuotaTeam' : plan === 'pro' ? 't.batchQuotaPro' : 't.batchQuota');
    // 规则包来源 + 签名按钮状态
    refreshRuleSource();
    refreshSignButton();
    var clean = $('btnCleanExport');
    if (clean) {
      var canClean = proFeature('clean');
      clean.classList.toggle('locked', !canClean);
      clean.title = canClean ? '' : t('t.epExportLocked');
    }
    [['btnExportFleet','regression','t.fleetExportLocked'],
     ['btnExportChangeover','regression','t.changeoverExportLocked'],
     ['btnExportEval','regression','t.evalExportLocked'],
     ['btnExportIntegrity','regression','t.integrityExportLocked'],
     ['btnExportBudget','regression','t.budgetExportLocked'],
     ['btnExportRecovery','recovery','t.recoveryExportLocked'],
     ['btnExportRegression','regression','t.regressionExportLocked'],
     ['btnExportAdapter','adapters','t.adapterLocked']].forEach(function (row) {
      var btn = $(row[0]); if (!btn) return;
      var allowed = proFeature(row[1]);
      btn.classList.toggle('locked', !allowed);
      btn.title = allowed ? '' : t(row[2]);
    });
  }
  function refreshRuleSource() {
    var el = $('rulesSrc'); if (!el) return;
    var calibrated = RO.diagnostics.activePackId() === 'calibrated';
    el.textContent = calibrated ? t('t.packActive') : t('t.packDefault');
    el.classList.toggle('active', calibrated);
  }
  function refreshSignButton() {
    var btn = $('btnSign'); if (!btn) return;
    var plan = global.RO.ent ? global.RO.ent.plan() : 'free';
    var can = proFeature('sign');
    btn.classList.toggle('locked', !can);
    btn.title = can ? '' : t('t.signFail');
  }
  function loadRulePack() {
    var ent = global.RO.ent;
    if (!ent || !ent.API) { toast(t('t.packFail'), true); return; }
    var packs = ent.packs();
    var id = packs.indexOf('team-v1') >= 0 ? 'team-v1' : packs.indexOf('pro-v1') >= 0 ? 'pro-v1' : null;
    if (!id) { toast(t('t.packNone'), true); return; }
    var tk = ent.token();
    fetch(ent.API + '/rules/' + id, { headers: { authorization: 'Bearer ' + tk } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.ok || !RO.diagnostics.setThresholds(data.rules)) { toast(t('t.packFail'), true); return; }
        // 用新阈值重算当前报告
        if (state.ds) {
          state.report = RO.diagnostics.run(state.ds);
          renderBanner(); renderRadar(); renderMetrics();
          if (rulesOn) renderRulesContent();
        }
        refreshRuleSource();
        toast(t('t.packLoaded'));
      })
      .catch(function () { toast(t('t.packFail'), true); });
  }
  function signedExport() {
    if (!state.report) { toast(t('t.signNoData'), true); return; }
    if (RO.track) RO.track("export", "app");
    var ent = global.RO.ent;
    if (!proFeature('sign')) { toast(t('t.signFail'), true); return; }
    var report = JSON.parse(JSON.stringify(state.report));
    ent.signReport(report).then(function (sig) {
      report.signature = sig;
      download('health-report-signed-' + (state.ds.meta.name || 'dataset').replace(/\W/g, '_') + '.json',
        JSON.stringify(report, null, 2), 'application/json');
      toast(t('t.signed'));
    }).catch(function (e) {
      toast(e && e.message === 'plan_required' ? t('t.signFail') : t('t.packFail'), true);
    });
  }
  function enforceBatchLimit(extra) {
    var ent = global.RO.ent;
    var limit = ent ? ent.batchLimit() : 2;
    var want = state.files.length + (extra || 0);
    if (want > limit) { toast(t('t.batchLimit'), true); return false; }
    return true;
  }

  function handleFiles(fileList) {
    var arr = Array.prototype.slice.call(fileList || []).filter(function (f) { return /\.mcap$/i.test(f.name); });
    if (!arr.length) { toast(t('r.selectmcap'), true); return; }
    // 仅统计真正新增的文件，再按套餐上限拦截
    var fresh = arr.filter(function (f) {
      return !state.files.some(function (x) { return x.name === f.name && x.size === f.size; });
    });
    if (!enforceBatchLimit(fresh.length)) return;
    // 追加到批量文件池
    fresh.forEach(function (f) { state.files.push(f); });
    var first = arr[0];
    var reader = new FileReader();
    reader.onload = function (e) {
      try {
        var parsed = RO.MCAPLite.parse(e.target.result);
        var ds = {
          source: 'file', meta: Object.assign({}, parsed.meta, { name: first.name }),
          channels: Object.keys(parsed.channels).map(function (k) { return parsed.channels[k]; }),
          frames: buildFramesFromMcap(parsed), problems: parsed.problems, cameraPeriodUs: RO.demo.CAM_PERIOD
        };
        loadDataset(ds);
        toast(t('r.parsed') + ': ' + first.name + ' · ' + parsed.meta.messageCount.toLocaleString() + (lang === 'zh' ? ' 条消息' : ' messages') + (state.files.length > 1 ? ' · ' + state.files.length + ' files in batch' : ''));
      } catch (err) { toast(t('r.parsefail') + ': ' + err.message, true); }
    };
    reader.readAsArrayBuffer(first);
  }

  function buildFramesFromMcap(parsed) {
    var msgs = parsed.messages;
    if (!msgs.length) {
      var arr = [];
      for (var i = 0; i < 60; i++) arr.push({
        i: i, t: i * RO.demo.CAM_PERIOD, cameraT: i * RO.demo.CAM_PERIOD, imageHash: 'r' + i,
        projResidual: 0.5, ptOffset: 0, joints: [0,0,0,0,0,0], imu: [0,0,9.81,0,0,0],
        hasForce: true, force: [0,0,0], cube: { x: 0.5, y: 0.6 }
      });
      return arr;
    }
    var t0 = msgs[0].logTime;
    return msgs.map(function (m, i) {
      return { i: i, t: m.logTime - t0, cameraT: m.publishTime - t0, imageHash: 'r' + i,
        projResidual: 0.5, ptOffset: 0, joints: [0,0,0,0,0,0], imu: [0,0,9.81,0,0,0],
        hasForce: true, force: null, cube: { x: 0.5, y: 0.6 } };
    });
  }

  // ---------- 顶部横幅 ----------
  function renderBanner() {
    var r = state.report, m = (state.ds && state.ds.meta) || {};
    $('scoreVal').textContent = r.healthScore;
    $('grade').textContent = r.grade;
    $('verdict').textContent = tx(r.verdict, r.verdictEn);
    var framesN = state.ds && state.ds.frames ? state.ds.frames.length : null;
    $('metaLine').textContent = (m.name || r.dataset || '—') + ' · ' + tx(m.format, m.formatEn) +
      (framesN != null ? ' · ' + framesN + (lang === 'zh' ? ' 帧 · ' : ' frames · ') : '') +
      (m.durationUs != null ? (m.durationUs / RO.demo.US).toFixed(1) + 's' : '');
    $('stScore').textContent = r.healthScore;
    $('stTopics').textContent = state.ds && state.ds.channels ? state.ds.channels.length : (r.metrics || []).length;
    $('stMsgs').textContent = m.messageCount ? m.messageCount.toLocaleString() : '—';
    $('stFinds').textContent = r.totalFindings;
    var color = r.healthScore >= 85 ? '#22d3a6' : r.healthScore >= 65 ? '#f5a623' : '#ef4444';
    $('scoreRing').style.borderTopColor = color; $('scoreVal').style.color = color;
  }

  // ---------- 雷达图 ----------
  function renderRadar() {
    var c = $('radarCanvas'), ctx = c.getContext('2d');
    var W = c.width, H = c.height, cx = W / 2, cy = H / 2 + 5, R = 88;
    ctx.clearRect(0, 0, W, H);
    var metrics = state.report.metrics, n = metrics.length;
    function pt(i, r) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }
    ctx.strokeStyle = '#24344d'; ctx.lineWidth = 1;
    [0.25,0.5,0.75,1].forEach(function (f) {
      ctx.beginPath(); for (var i=0;i<n;i++){var p=pt(i,R*f);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);} ctx.closePath(); ctx.stroke();
    });
    for (var i=0;i<n;i++){var p=pt(i,R);ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(p[0],p[1]);ctx.stroke();}
    ctx.beginPath();
    metrics.forEach(function (m,i){var p=pt(i,R*m.score/100);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);});
    ctx.closePath(); ctx.fillStyle='rgba(34,211,166,.22)'; ctx.fill(); ctx.strokeStyle='#22d3a6'; ctx.lineWidth=2; ctx.stroke();
    metrics.forEach(function (m,i){
      var p=pt(i,R*m.score/100); ctx.fillStyle=m.severity==='ok'?'#22d3a6':m.severity==='warning'?'#f5a623':'#ef4444';
      ctx.beginPath();ctx.arc(p[0],p[1],3.5,0,7);ctx.fill();
    });
    ctx.font='10px sans-serif';ctx.fillStyle='#94a3b8';ctx.textAlign='center';ctx.textBaseline='middle';
    metrics.forEach(function (m,i){var p=pt(i,R+18);ctx.fillText(tx(m.name, m.nameEn),p[0],p[1]);});
  }

  // ---------- 指标清单 ----------
  // 报告可能来自分享链接（URL 里编码的第三方内容），所有字段一律转义后再写入 innerHTML。
  function renderMetrics() {
    var box = $('metrics'), html = '';
    state.report.metrics.forEach(function (m) {
      html += '<div class="metric"><div class="metric-head">' +
        '<span class="metric-dot ' + esc(m.severity) + '"></span><span class="metric-name">' + esc(tx(m.name, m.nameEn)) + '</span>' +
        '<span class="metric-score ' + esc(m.severity) + '">' + esc(m.score) + '</span></div>' +
        '<div class="metric-sum">' + esc(tx(m.summary, m.summaryEn)) + '</div>';
      if (rulesOn && global.RO.rules) {
        var rule = global.RO.rules.get(m.id);
        if (rule) {
          html += '<div class="metric-detail"><span class="rule-code">' + esc(rule.code) + '</span>' +
            '<b>' + (lang === 'zh' ? '信号' : 'Signal') + ':</b> ' + esc(tx(rule.signal, rule.signalEn)) + ' · ' +
            '<b>' + (lang === 'zh' ? '阈值' : 'Threshold') + ':</b> ' + esc(tx(rule.threshold, rule.thresholdEn)) + '<br>' +
            '<b>' + (lang === 'zh' ? '修复' : 'Fix') + ':</b> ' + esc(tx(rule.fix, rule.fixEn)) + '<br>' +
            '<span class="rule-topics">' + esc(rule.topics.join('  ')) + '</span></div>';
        }
      }
      m.findings.forEach(function (f) {
        var tm = f.timeUs != null ? (f.timeUs / RO.demo.US).toFixed(2) + 's' : '—';
        html += '<div class="finding" data-frame="' + esc(f.frame != null ? f.frame : '') + '"><span class="ft">' + esc(tm) + '</span>' + esc(tx(f.message, f.messageEn)) + '</div>';
      });
      html += '</div>';
    });
    box.innerHTML = html;
    box.querySelectorAll('.finding').forEach(function (el) {
      el.onclick = function () {
        var v = el.getAttribute('data-frame');
        if (v !== '' && state.engine) { state.engine.pause(); state.engine.seek(parseInt(v,10)); toast(t('r.located') + ' ' + v); }
      };
    });
  }

  // ---------- Episode 级质检 ----------
  function computeEpisodes() {
    if (!state.ds || !global.RO.diagnostics.runEpisodes) { state.episodes = []; return; }
    state.episodes = global.RO.diagnostics.runEpisodes(state.ds, { framesPerEpisode: 30, threshold: state.epThreshold });
  }
  function fmt(k, a, b, c) {
    var s = t(k);
    return s.replace('{0}', a).replace('{1}', b).replace('{2}', c);
  }
  function renderEpisodes() {
    var grid = $('episodesGrid'); if (!grid) return;
    computeEpisodes();
    var eps = state.episodes, html = '';
    eps.forEach(function (e) {
      var cls = e.keep ? 'keep' : 'drop';
      var color = e.healthScore >= 90 ? '#22d3a6' : e.healthScore >= 75 ? '#f5a623' : '#ef4444';
      var why = e.keep ? (t('t.epKeep') + ' · ' + e.grade)
        : (e.topIssues.length ? tx(e.topIssues[0].name, e.topIssues[0].nameEn) : t('t.epDrop'));
      html += '<div class="episode ' + cls + '" data-frame="' + esc(e.startFrame) + '" data-index="' + esc(e.index) + '" title="' +
        esc(e.dropReason ? (tx(e.dropReason, e.dropReasonEn)) : (e.grade + ' · ' + fmt('t.epFrame', e.frameCount) + ' ' + t('t.epFrame'))) + '">' +
        '<span class="ep-id">' + esc(e.id) + '</span>' +
        '<span class="ep-bar"><i style="width:' + Number(e.healthScore) + '%;background:' + esc(color) + '"></i></span>' +
        '<span class="ep-score" style="color:' + esc(color) + '">' + esc(e.healthScore) + '</span>' +
        '<span class="ep-why">' + esc(why) + '</span></div>';
    });
    grid.innerHTML = html;
    grid.querySelectorAll('.episode').forEach(function (el) {
      el.onclick = function () {
        var v = el.getAttribute('data-frame');
        if (v !== '' && state.engine) { state.engine.pause(); state.engine.seek(parseInt(v, 10)); toast(t('r.located') + ' ' + v); }
        var idx = parseInt(el.getAttribute('data-index'), 10);
        if (!isNaN(idx)) renderSimFor(idx);
      };
    });
    renderSimClusters();
    var kept = eps.filter(function (e) { return e.keep; }).length;
    var totalFrames = eps.reduce(function (s, e) { return s + e.frameCount; }, 0);
    var keptFrames = eps.filter(function (e) { return e.keep; }).reduce(function (s, e) { return s + e.frameCount; }, 0);
    var pct = totalFrames ? Math.round(keptFrames / totalFrames * 100) : 0;
    var sum = $('episodesSummary');
    if (sum) sum.textContent = eps.length ? fmt('t.epSummary', kept, eps.length, pct) : '—';
  }
  function onEpThreshold() {
    var el = $('epThresh'); if (!el) return;
    state.epThreshold = parseInt(el.value, 10);
    var val = $('epThreshVal'); if (val) val.textContent = el.value;
    if (state.ds) renderEpisodes();
  }
  function exportCleanSet() {
    if (!state.ds || !state.episodes.length) { toast(t('t.epNoData'), true); return; }
    if (RO.track) RO.track("export", "app");
    var ent = global.RO.ent;
    if (!proFeature('clean')) { toast(t('t.epExportLocked'), true); return; }
    var sel = global.RO.diagnostics.buildCleanSelection(state.ds, state.episodes, state.epThreshold);
    // 报告签名：对清单摘要签名（仍只上传哈希，不泄露数据）
    var payload = JSON.parse(JSON.stringify(sel));
    if (ent && ent.API && ent.token()) {
      ent.signReport(payload).then(function (sig) {
        payload.signature = sig;
        downloadClean(payload);
      }).catch(function () { downloadClean(payload); });
    } else {
      downloadClean(payload);
    }
  }
  function downloadClean(payload) {
    download('clean-selection-' + (state.ds.meta.name || 'dataset').replace(/\W/g, '_') + '.json',
      JSON.stringify(payload, null, 2), 'application/json');
    toast(t('t.epExported'));
  }

  // ---------- 行业对标分位 ----------
  function renderBenchmark() {
    var body = $('benchBody'), note = $('benchNote'); if (!body) return;
    if (!global.RO.benchmark || !state.report) { body.innerHTML = '—'; return; }
    var cmp = global.RO.benchmark.compare(state.report);
    if (!cmp) { body.innerHTML = '—'; return; }
    if (note) {
      note.textContent = cmp.benchmark.illustrative ? t('t.benchIllus')
        : fmt('t.benchReal', cmp.benchmark.sampleCount);
      note.classList.toggle('illus', cmp.benchmark.illustrative);
    }
    var overall = cmp.overall;
    var html = '<div class="bench-overall"><span class="bo-score">' + overall.score + '</span>' +
      '<span class="bo-pct">P' + overall.percentile + '</span>' +
      '<span class="bo-label">' + fmt('t.benchOverall', overall.percentile) + '</span></div>';
    html += '<div class="bench-dims">';
    cmp.dimensions.forEach(function (d) {
      html += '<div class="bench-dim"><span class="bd-name">' + esc(tx(d.name, d.nameEn)) + '</span>' +
        '<span class="bd-bar"><i style="width:' + Number(d.percentile) + '%"></i></span>' +
        '<span class="bd-pct">P' + esc(d.percentile) + '</span></div>';
    });
    html += '</div>';
    body.innerHTML = html;
  }
  function importBenchmark(file) {
    if (!file || !global.RO.benchmark) return;
    var reader = new FileReader();
    reader.onload = function () {
      var obj;
      try { obj = JSON.parse(reader.result); } catch (e) { toast(t('t.benchImportBad'), true); return; }
      var v = global.RO.benchmark.validate(obj);
      if (!v.ok) { toast(t('t.benchImportBad'), true); return; }
      obj.source = obj.source || 'local-import';
      obj.label = obj.label || ('Imported baseline (' + v.count + ' samples)');
      obj.labelZh = obj.labelZh || ('导入基准（' + v.count + ' 个样本）');
      if (!global.RO.benchmark.save(obj)) { toast(t('t.benchImportBad'), true); return; }
      if (state.report) renderBenchmark();
      toast(t('t.benchImportOk'));
    };
    reader.readAsText(file);
  }

  // ---------- policy-outcome 对照验证 ----------
  function renderPolicy(result) {
    var body = $('policyBody'); if (!body) return;
    if (!result) { state.policyResult = null; body.innerHTML = '<div class="policy-empty">' + t('t.policyNeed') + '</div>'; return; }
    state.policyResult = result;
    var gainPct = Math.round(result.relativeGain * 100);
    var pos = result.relativeGain >= 0;
    var d = result.cohensD;
    var dTxt = (d === null || d === undefined) ? 'n/a' : d.toFixed(2);
    var pp = result.absoluteGain;
    var ppTxt = (pp >= 0 ? '+' : '') + pp.toFixed(1) + ' pp';
    var relTxt = (pos ? '+' : '') + gainPct + '%';
    // 低基线会把相对提升放大成「+2700%」，读起来像标题党：改用百分点做主数，
    // 比率改写成倍数辅注（3.3%→93.3% = 28× 基线）。
    var useFold = Math.abs(result.relativeGain) > 2;
    var fold = result.lowQuality.mean > 0 ? result.highQuality.mean / result.lowQuality.mean : null;
    var heroTxt = useFold ? ppTxt : relTxt;
    var subTxt = useFold
      ? (fold !== null ? tx('= ' + fold.toFixed(0) + '× 基线（' + relTxt + '）', '= ' + fold.toFixed(0) + '× baseline (' + relTxt + ')') : relTxt)
      : ppTxt;
    var html = '<div class="policy-grid">' +
      '<div class="pcard low"><span class="pc-tag">' + t('t.policyLow') + '</span>' +
        '<span class="pc-val">' + result.lowQuality.mean.toFixed(1) + '%</span>' +
        '<span class="pc-sub">n=' + result.lowQuality.n + ' · ±' + result.lowQuality.sd.toFixed(1) + '</span></div>' +
      '<div class="pcard high"><span class="pc-tag">' + t('t.policyHigh') + '</span>' +
        '<span class="pc-val">' + result.highQuality.mean.toFixed(1) + '%</span>' +
        '<span class="pc-sub">n=' + result.highQuality.n + ' · ±' + result.highQuality.sd.toFixed(1) + '</span></div>' +
      '</div>' +
      '<div class="policy-gain ' + (pos ? 'up' : 'down') + '"><span class="pg-tag">' + t(useFold ? 't.policyGainPp' : 't.policyGain') + '</span>' +
        '<span class="pg-val">' + heroTxt + '</span>' +
        '<span class="pg-abs">' + subTxt + '</span>' +
        '<span class="pg-eff">' + t('t.policyEffect') + ': ' + dTxt + ' · ' + tx(result.interpretation.zh, result.interpretation.en) + '</span></div>';
    if (result.lowQuality.n < 5 || result.highQuality.n < 5) html += '<div class="policy-illus">' + t('t.policySmallN') + '</div>';
    if (useFold) html += '<div class="policy-illus">' + t('t.policyBaselineWarn') + '</div>';
    if (result.demo) html += '<div class="policy-illus">' + t('t.policyIllus') + '</div>';
    if (result.exampleSource) html += '<div class="policy-src">' + t('t.policySrc') + '</div>';
    body.innerHTML = html;
  }
  // 载入已发表示例（arXiv:2606.10229 表 II），让没有现成数据的人也能先看到结论
  function loadPolicyExample(id) {
    if (!global.RO.policy || !global.RO.policy.loadExample) return;
    var ex = global.RO.policy.loadExample(id);
    if (!ex) return;
    if (global.RO.track) global.RO.track("sample_chip", "app");
    if ($('ppLow')) $('ppLow').value = ex.low.join(', ');
    if ($('ppHigh')) $('ppHigh').value = ex.high.join(', ');
    var r = global.RO.policy.compare(ex.low, ex.high);
    if (!r) return;
    r.exampleSource = true;
    renderPolicy(r);
    toast(t('t.policyImportOk'));
  }
  function runPolicyDemo() {
    if (!global.RO.policy || !state.episodes.length) { toast(t('t.policyNeed'), true); return; }
    var r = global.RO.policy.demoCompare(state.episodes, 12);
    renderPolicy(r);
  }
  function importPolicy(file) {
    if (!file || !global.RO.policy) return;
    var reader = new FileReader();
    reader.onload = function () {
      var obj;
      try { obj = JSON.parse(reader.result); } catch (e) { toast(t('t.policyImportBad'), true); return; }
      // 接受 { low: [...], high: [...] } 或 { rejected: [...], kept: [...] }
      var a = obj.low || obj.rejected, b = obj.high || obj.kept;
      var r = global.RO.policy.compare(a, b);
      if (!r) { toast(t('t.policyImportBad'), true); return; }
      renderPolicy(r);
      toast(t('t.policyImportOk'));
    };
    reader.readAsText(file);
  }

  // 手动粘贴两组成功率：把门槛从「准备 JSON 文件」降到「复制粘贴」
  function togglePolicyPaste() {
    var el = $('policyPaste'); if (!el) return;
    el.hidden = !el.hidden;
    if (!el.hidden && $('ppLow')) $('ppLow').focus();
  }
  function parseNumList(s) {
    if (!s) return [];
    return String(s).replace(/%/g, ' ').split(/[^0-9.]+/).map(parseFloat)
      .filter(function (v) { return isFinite(v); });
  }
  function comparePasted() {
    if (!global.RO.policy) return;
    var low = parseNumList($('ppLow') ? $('ppLow').value : '');
    var high = parseNumList($('ppHigh') ? $('ppHigh').value : '');
    if (low.length < 2 || high.length < 2) { toast(t('t.ppNeedTwo'), true); return; }
    var r = global.RO.policy.compare(low, high);
    if (!r) { toast(t('t.policyImportBad'), true); return; }
    if (global.RO.track) global.RO.track("paste_numbers", "app");
    renderPolicy(r);
    if ($('policyPaste')) $('policyPaste').hidden = true;
    toast(t('t.ppOk'));
  }

  // ---------- 本地相似失败场景检索 ----------
  function renderSimClusters() {
    var body = $('simFindBody'), title = $('simFindTitle'), clear = $('btnSimClear');
    if (!body || !global.RO.similarity) return;
    if (title) title.textContent = t('t.simTitle');
    if (clear) clear.hidden = true;
    var groups = global.RO.similarity.clusters(state.episodes, 0.9);
    if (!groups.length) { body.innerHTML = '<div class="sim-empty">' + t('t.simNone') + '</div>'; return; }
    var html = '<div class="sim-lead">' + fmt('t.simClusters', groups.length) + '</div>';
    groups.slice(0, 6).forEach(function (g) {
      var issueNames = g.issues.map(function (id) {
        var rule = (global.RO.rules && global.RO.rules.get(id));
        return tx(rule ? rule.name : id, rule ? rule.nameEn : id);
      }).join(' + ');
      html += '<div class="sim-row" data-members="' + esc(g.members.join(',')) + '">' +
        '<span class="sim-count">×' + esc(g.ids.length) + '</span>' +
        '<span class="sim-issues">' + esc(issueNames) + '</span>' +
        '<span class="sim-ids">' + esc(g.ids.slice(0, 4).join(' ') + (g.ids.length > 4 ? '…' : '')) + '</span></div>';
    });
    body.innerHTML = html;
    body.querySelectorAll('.sim-row').forEach(function (el) {
      el.onclick = function () {
        var members = el.getAttribute('data-members').split(',').map(function (x) { return parseInt(x, 10); });
        renderSimList(members, t('t.simTitle'));
      };
    });
  }
  function renderSimFor(idx) {
    var ep = state.episodes[idx]; if (!ep || !global.RO.similarity) return;
    var sims = global.RO.similarity.similar(state.episodes, idx, 6);
    var members = [idx].concat(sims.map(function (s) { return s.index; }));
    renderSimList(members, fmt('t.simFor', ep.id));
  }
  function renderSimList(members, heading) {
    var body = $('simFindBody'), title = $('simFindTitle'), clear = $('btnSimClear');
    if (!body) return;
    if (title) title.textContent = heading;
    if (clear) clear.hidden = false;
    var html = '';
    members.forEach(function (i) {
      var e = state.episodes[i]; if (!e) return;
      var why = e.topIssues.length ? tx(e.topIssues[0].name, e.topIssues[0].nameEn) : (e.keep ? t('t.epKeep') : e.grade);
      html += '<div class="sim-row" data-frame="' + esc(e.startFrame) + '">' +
        '<span class="sim-count ' + (e.keep ? 'ok' : '') + '">' + (e.keep ? '✓' : '✕') + '</span>' +
        '<span class="sim-issues">' + esc(e.id + ' · ' + why) + '</span>' +
        '<span class="sim-ids">P' + esc(e.healthScore) + '</span></div>';
    });
    body.innerHTML = html;
    body.querySelectorAll('.sim-row').forEach(function (el) {
      el.onclick = function () {
        var v = el.getAttribute('data-frame');
        if (v !== null && state.engine) { state.engine.pause(); state.engine.seek(parseInt(v, 10)); toast(t('r.located') + ' ' + v); }
      };
    });
  }

  // ---------- 时间轴 ----------
  function renderTimeline() {
    var tl = $('timeline'), f = state.ds.frames, n = f.length;
    Array.prototype.slice.call(tl.querySelectorAll('.tl-seg')).forEach(function (e) { e.remove(); });
    addSeg(0, 100, 'ok');
    state.report.metrics.forEach(function (m) {
      if (m.severity === 'ok') return;
      m.findings.forEach(function (fd) {
        if (fd.frame == null) return;
        var a = Math.max(0, fd.frame - 3) / n * 100, b = Math.min(100, fd.frame + 4) / n * 100;
        addSeg(a, b - a, m.severity);
      });
    });
    function addSeg(l, w, cls) {
      var s = document.createElement('div'); s.className = 'tl-seg ' + cls;
      s.style.left = l + '%'; s.style.width = w + '%'; tl.insertBefore(s, $('playhead'));
      s.onclick = function (e) { e.stopPropagation(); var idx = Math.floor((e.offsetX / tl.clientWidth) * n); state.engine.pause(); state.engine.seek(idx); };
    }
    tl.onclick = function (e) { var idx = Math.floor((e.offsetX / tl.clientWidth) * n); state.engine.pause(); state.engine.seek(idx); };
  }

  function updateTransport(frame, idx, total) {
    $('timeLabel').textContent = (frame.t / RO.demo.US).toFixed(2) + 's / ' + (state.ds.meta.durationUs / RO.demo.US).toFixed(2) + 's';
    $('frameLabel').textContent = 'frame ' + idx + ' / ' + total;
    $('playhead').style.left = (idx / Math.max(1, total - 1) * 100) + '%';
  }

  function download(name, content, type) {
    var blob = new Blob([content], { type: type || 'text/plain' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    URL.revokeObjectURL(a.href);
  }
  function exportReport() {
    if (!state.report) { toast(t('r.pleaseLoad'), true); return; }
    if (RO.track) RO.track("export", "app");
    download('health-report-' + (state.ds.meta.name || 'dataset').replace(/\W/g, '_') + '.json', JSON.stringify(state.report, null, 2), 'application/json');
    toast(t('r.exported'));
  }

  // ---------- WASM ----------
  var wasm = global.WASMCore, lastMcap = null;
  function wasmOut(html) { $('wasmOut').innerHTML = html; }
  function wasmOutText(s) { $('wasmOut').textContent = s; }
  function buildMessages(ds) {
    var f64 = function (arr) { return new Uint8Array(new Float64Array(arr).buffer); }, msgs = [];
    ds.frames.forEach(function (fr, i) {
      msgs.push({ channelId:1, sequence:i, logTime:fr.cameraT, publishTime:fr.cameraT, data:f64([fr.i,fr.projResidual,fr.ptOffset]) });
      msgs.push({ channelId:2, sequence:i, logTime:fr.t, publishTime:fr.t, data:f64(fr.imu) });
      msgs.push({ channelId:3, sequence:i, logTime:fr.t, publishTime:fr.t, data:f64(fr.joints) });
      if (fr.hasForce) msgs.push({ channelId:4, sequence:i, logTime:fr.t, publishTime:fr.t, data:f64(fr.force) });
    });
    return msgs;
  }
  function exportMcap() {
    if (!state.ds) { toast(t('r.pleaseLoad'), true); return; }
    try {
      var ds = state.ds, msgs = buildMessages(ds);
      var out = wasm.writeMcap({ profile:'ros2', library:'robotpulse-wasm-core 0.2',
        schemas:[{id:1,name:'sensor_msgs/msg/Image'},{id:2,name:'sensor_msgs/msg/Imu'},{id:3,name:'trajectory_msgs/msg/JointTrajectory'},{id:4,name:'geometry_msgs/msg/WrenchStamped'}],
        channels: ds.channels.map(function(c,i){return {id:i+1,schemaId:i+1,topic:c.name};}), messages: msgs });
      lastMcap = out; var crc = wasm.crc32(out);
      download('robotpulse_wasm_export.mcap', out, 'application/octet-stream');
      wasmOut('<b>✓</b> WASM Writer → MCAP v0: ' + out.length.toLocaleString() + ' bytes · ' + msgs.length + ' messages · CRC32 <code>0x' + crc.toString(16).toUpperCase() + '</code>');
      toast('OK');
    } catch (e) { wasmOutText('✗ ' + e.message); toast('ERR', true); }
  }
  function recoverDemo() {
    if (!lastMcap) { toast(t('r.needFirst'), true); return; }
    try {
      var corrupt = lastMcap.slice(), at = 49, garbage = [0xFF,0x99,0x42,0x13,0x77,0xAB,0x00,0x5E,0x31,0x9C,0xD4,0x08];
      for (var g=0;g<garbage.length;g++) corrupt[at+g]=garbage[g];
      var r = wasm.recoverMcap(corrupt);
      wasmOut('<b>✓</b> recover: ' + (lang==='zh'?'扫描记录':'scanned') + ' ' + r.scanned + ' · ' + (lang==='zh'?'损坏':'bad') + ' ' + r.bad + ' · ' + (lang==='zh'?'恢复消息':'recovered') + ' ' + r.recovered + ' · ' + r.bytesRecovered.toLocaleString() + ' bytes');
    } catch (e) { wasmOutText('✗ ' + e.message); }
  }
  function crcCheck() {
    if (!lastMcap) { toast(t('r.needFirst'), true); return; }
    try {
      var c1 = wasm.crc32(lastMcap), corrupt = lastMcap.slice(); corrupt[10] ^= 0x01, c3 = wasm.crc32(corrupt);
      wasmOut('<b>✓</b> CRC32 (IEEE): <code>0x' + c1.toString(16).toUpperCase() + '</code> · ' + (lang==='zh'?'翻转 1 bit 后':'after 1-bit flip') + ' <code>0x' + c3.toString(16).toUpperCase() + '</code> · ' + (c3!==c1?(lang==='zh'?'雪崩检出 ✓':'avalanche detected ✓'):'!'));
    } catch (e) { wasmOutText('✗ ' + e.message); }
  }
  function initWasm() {
    wasm.ready.then(function (ok) {
      var badge = $('wasmBadge');
      if (ok) {
        badge.textContent = lang === 'zh' ? 'WASM 核心 · 已加载' : 'WASM core · ready'; badge.className = 'wasm-badge on';
        ['btnExportMcap','btnRecoverDemo','btnCrcCheck'].forEach(function(id){$(id).disabled=false;});
        wasmOutText(lang === 'zh' ? 'WASM 已就绪。① 导出 → ② 损坏 → ③ 校验，闭环演示。' : 'WASM ready. ① export → ② corrupt → ③ verify.');
      } else {
        badge.textContent = lang === 'zh' ? '纯 JS 降级' : 'JS fallback'; badge.className = 'wasm-badge off';
      }
    });
  }

  // ---------- 批量体检 + 门禁 ----------
  function readMcapReport(file) {
    return new Promise(function (resolve) {
      var reader = new FileReader();
      reader.onload = function (e) {
        try {
          var parsed = RO.MCAPLite.parse(e.target.result);
          var ds = { source:'file', meta:Object.assign({},parsed.meta,{name:file.name}),
            channels:Object.keys(parsed.channels).map(function(k){return parsed.channels[k];}),
            frames:buildFramesFromMcap(parsed), problems:parsed.problems, cameraPeriodUs:RO.demo.CAM_PERIOD };
          resolve({ name: file.name, report: RO.diagnostics.run(ds) });
        } catch (err) { resolve({ name: file.name, report: { healthScore:0, grade:'N/A', metrics:[], totalFindings:0, verdict:err.message } }); }
      };
      reader.readAsArrayBuffer(file);
    });
  }
  function runBatch() {
    if (state.files.length < 2) { toast(t('r.batchNeed'), true); return; }
    if (!enforceBatchLimit(0)) return;
    Promise.all(state.files.map(readMcapReport)).then(function (entries) {
      batchResult = RO.gate.batchCheck(entries, RO.gate.DEFAULT_GATE);
      renderBatch();
      toast(t('r.batchDone'));
    });
  }
  function renderBatch() {
    if (!batchResult) return;
    var b = batchResult;
    $('gateSummary').innerHTML = '<div class="gate-stat"><b>' + b.total + '</b><span>' + (lang==='zh'?'文件':'files') + '</span></div>' +
      '<div class="gate-stat"><b class="g-ok">' + b.passed + '</b><span>' + t('PASS') + '</span></div>' +
      '<div class="gate-stat"><b class="g-bad">' + b.failed + '</b><span>' + t('FAIL') + '</span></div>' +
      '<div class="gate-stat"><b>' + b.averageScore + '</b><span>' + (lang==='zh'?'平均分':'avg score') + '</span></div>' +
      '<div class="gate-verdict ' + (b.result==='PASS'?'g-ok':'g-bad') + '">' + t(b.result) + '</div>';
    var h = '<table class="bt"><thead><tr><th>' + (lang==='zh'?'文件':'File') + '</th><th>' + (lang==='zh'?'健康分':'Score') + '</th><th>' + (lang==='zh'?'等级':'Grade') + '</th><th>' + (lang==='zh'?'问题':'Issues') + '</th><th>' + (lang==='zh'?'门禁':'Gate') + '</th></tr></thead><tbody>';
    b.rows.forEach(function (r) {
      h += '<tr><td class="bn">' + esc(r.name) + '</td><td>' + esc(r.score) + '</td><td>' + esc(r.grade) + '</td><td>' + esc(r.findings) + '</td><td class="' + (r.result==='PASS'?'g-ok':'g-bad') + '">' + t(r.result) + '</td></tr>';
    });
    h += '</tbody></table>';
    $('batchTable').innerHTML = h;
  }
  function dlContract() { download('.robotpulse.yml', RO.gate.generateContract(RO.gate.DEFAULT_GATE)); toast(t('r.contractDone')); }
  function dlCI() { download('robotpulse-gate.yml', RO.gate.generateCIWorkflow(RO.gate.DEFAULT_GATE)); toast(t('r.ciDone')); }

  // ---------- 可解释性 ----------
  function toggleRules() {
    rulesOn = !rulesOn;
    $('btnRules').classList.toggle('on', rulesOn);
    $('rulesNote').hidden = !rulesOn;
    if (rulesOn) renderRulesContent();
    if (state.report) renderMetrics();
  }
  function renderRulesContent() {
    if (!rulesOn) return;
    var note = $('rulesNote');
    note.innerHTML = '<b>' + t('t.rulesHint') + '</b>';
    if (state.report && global.RO.rules) {
      state.report.metrics.forEach(function (m) {
        var r = global.RO.rules.get(m.id);
        if (r) note.innerHTML += '<div class="rule-row"><span class="rule-code">' + esc(r.code) + '</span><b>' + esc(tx(m.name, m.nameEn)) + '</b> — ' +
          esc(tx(r.why, r.whyEn)) + '<br><span class="rule-fix">' + (lang === 'zh' ? '修复' : 'Fix') + ': ' + esc(tx(r.fix, r.fixEn)) + '</span> ' +
          '<span class="rule-topics">' + esc(r.topics.join(' ')) + '</span></div>';
      });
    }
  }

  // ---------- 零上传分享 ----------
  function shareReport() {
    if (!state.report) { toast(t('r.pleaseLoad'), true); return; }
    var link = global.RO.share.makeLink(state.report);
    function done() { toast(t('r.shareCopied')); }
    function fallback() {
      // 剪贴板 API 不可用时，用 prompt 兜底
      try { window.prompt('Copy share link:', link); done(); }
      catch (e) { toast(t('r.shareFail'), true); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(done, fallback);
    } else fallback();
  }
  function loadFromHash() {
    var rep = global.RO.share.decode(location.hash);
    if (!rep) return false;
    // 只读展示：复用现有渲染，但不接入回放引擎（无原始帧）
    state.ds = null; state.engine = null;
    state.report = rep;
    state.shared = true;
    applySharedNotice();
    renderBanner(); renderMetrics();
    try { renderRadar(); } catch (e) {}
    $('stTopics').textContent = (rep.metrics || []).length;
    $('stMsgs').textContent = '—';
    $('metaLine').textContent = rep.dataset + ' · ' + (lang === 'zh' ? '来自分享链接' : 'from share link');
    return true;
  }

  // ---------- 回归对比 ----------
  function loadCleanBaseline() {
    var ds = RO.demo.generate(30, { clean: true });
    baselineReport = RO.diagnostics.run(ds);
    toast(lang === 'zh' ? '已载入干净基线（100 分）' : 'Clean baseline loaded (score 100)');
    renderDiffHint();
  }
  function setCurrentAsBaseline() {
    if (!state.report) { toast(t('t.noReport'), true); return; }
    baselineReport = state.report;
    toast(t('t.baseSet') + ': ' + (state.ds ? state.ds.meta.name : ''));
    renderDiffHint();
  }
  function renderDiffHint() {
    if (!diffResult && baselineReport) {
      $('diffResult').innerHTML = '<div class="diff-chip resolved">' + t('t.baseSet') + ' · ' + baselineReport.healthScore + ' ' + t('t.stScore') + '</div>';
    }
  }
  function runCompare() {
    if (!baselineReport) { toast(t('t.noBase'), true); return; }
    if (!state.report) { toast(t('t.noReport'), true); return; }
    diffResult = RO.diff.compare(baselineReport, state.report);
    renderDiff();
    toast(lang === 'zh' ? '对比完成' : 'Comparison complete');
  }
  function renderDiff() {
    var d = diffResult; if (!d) return;
    var vClass = d.verdict === 'REGRESSED' ? 'dv-regressed' : d.verdict === 'IMPROVED' ? 'dv-improved' : 'dv-stable';
    var vLabel = t('t.' + d.verdict.toLowerCase());
    var h = '<div class="diff-verdict ' + vClass + '">' + vLabel + '</div>';
    h += '<div class="diff-scores">' +
      '<div class="diff-score"><b>' + d.baselineScore + '</b><span>' + t('t.colBase') + '</span></div>' +
      '<div class="diff-score"><b>' + d.candidateScore + '</b><span>' + t('t.colCand') + '</span></div>' +
      '<div class="diff-score"><b class="' + (d.scoreDelta > 0 ? 'delta-up' : d.scoreDelta < 0 ? 'delta-down' : 'delta-flat') + '">' +
      (d.scoreDelta > 0 ? '+' : '') + d.scoreDelta + '</b><span>' + t('t.dScore') + '</span></div>' +
      '</div>';
    h += '<table class="diff-table"><thead><tr><th>' + t('t.colDim') + '</th><th>' + t('t.colBase') + '</th><th>' + t('t.colCand') + '</th><th>' + t('t.colDelta') + '</th><th>' + t('t.colState') + '</th></tr></thead><tbody>';
    d.perMetric.forEach(function (m) {
      var dcls = m.delta > 0 ? 'delta-up' : m.delta < 0 ? 'delta-down' : 'delta-flat';
      var ds = (m.delta > 0 ? '+' : '') + m.delta;
      h += '<tr><td class="dname">' + esc(tx(m.name, m.nameEn)) + '</td><td>' + esc(m.baselineScore) + '</td><td>' + esc(m.candidateScore) + '</td>' +
        '<td class="' + dcls + '">' + esc(ds) + '</td><td class="' + dcls + '">' + t('t.state.' + m.status) + '</td></tr>';
    });
    h += '</tbody></table>';
    h += '<div class="diff-chips">' +
      '<span class="diff-chip new">' + t('t.newIssues') + ': ' + d.newFindings.length + '</span>' +
      '<span class="diff-chip resolved">' + t('t.resolvedIssues') + ': ' + d.resolvedFindings.length + '</span>' +
      '</div>';
    $('diffResult').innerHTML = h;
  }

  // ---------- 成本 / 预算展示辅助 ----------
  function usdTxt(v, d) { return v == null ? '—' : '$' + Number(v).toFixed(d == null ? 2 : d); }
  function pctDeltaTxt(v) { return v == null ? '—' : (v > 0 ? '+' : '') + Number(v).toFixed(1) + '%'; }
  function ppDeltaTxt(v) { return v == null ? '—' : (v > 0 ? '+' : '') + Number(v).toFixed(1) + ' pp'; }
  function costTiles(c) {
    if (!c || !c.available || !c.totals) return '';
    var tt = c.totals;
    var capCheck = (c.checks || []).filter(function (x) { return x.id === 'maxUsd'; })[0];
    var html = '<div class="pipeline-stat ' + (tt.costPerSuccessDeltaPct > 0 ? 'bad' : 'good') + '"><b>' + usdTxt(tt.candidateCostPerSuccessUsd) + '</b><span>' + t('t.budgetCps') + ' (' + pctDeltaTxt(tt.costPerSuccessDeltaPct) + ')</span></div>';
    html += '<div class="pipeline-stat ' + (tt.marginalCostPerPpUsd == null ? '' : 'warn') + '"><b>' + (tt.marginalCostPerPpUsd == null ? '—' : usdTxt(tt.marginalCostPerPpUsd)) + '</b><span>' + t('t.budgetMarginal') + '</span></div>';
    if (capCheck) html += '<div class="pipeline-stat ' + (capCheck.status === 'fail' ? 'bad' : capCheck.status === 'pass' ? 'good' : 'warn') + '"><b>' + usdTxt(capCheck.spent) + ' / ' + usdTxt(capCheck.limit) + '</b><span>' + t('t.budgetCap') + '</span></div>';
    return html;
  }

  // ---------- 场景模板：预算与边际成本闸门 ----------
  function runBudgetSuite(suite) {
    try {
      state.budgetReport = RO.fleetGate.evaluate(suite);
      renderBudget();
      var result = $('budgetResult');
      if (result && result.scrollIntoView) result.scrollIntoView({ behavior: 'auto', block: 'start' });
      toast(t('t.budgetDone'));
    } catch (e) { toast(t('t.budgetBadSuite'), true); }
  }
  function renderBudget() {
    var box = $('budgetResult'); if (!box || !state.budgetReport) return;
    var r = state.budgetReport, s = r.summary, c = s.cost;
    var zh = lang === 'zh';
    var cls = r.verdict === 'PASS' ? 'pass' : r.verdict === 'BLOCK' ? 'block' : 'review';
    function cap(v) { var x = JSON.stringify(v); return x.length > 200 ? x.slice(0, 197) + '…' : x; }
    function stCls(st) { return st === 'pass' ? 'pass' : st === 'fail' ? 'block' : 'review'; }
    var h = '<div class="regression-hero ' + cls + '"><b>' + r.verdict + '</b><span>' + esc(tx(r.recommendationZh, r.recommendation)) + '</span></div>';
    h += '<div class="fleet-manifest"><b>' + esc(r.manifest.baseline.version) + '</b> → <strong>' + esc(r.manifest.candidate.version) + '</strong>';
    if (c && c.budget) {
      var b = c.budget, caps = [];
      if (b.maxUsd != null) caps.push((zh ? '候选总花费 ≤ ' : 'candidate spend ≤ ') + usdTxt(b.maxUsd));
      if (b.maxRobotMinutes != null) caps.push('≤ ' + b.maxRobotMinutes + ' robot-min');
      if (b.maxGpuMinutes != null) caps.push('≤ ' + b.maxGpuMinutes + ' GPU-min');
      caps.push((zh ? '单位成功成本 Δ ≤ ' : 'cost/success Δ ≤ ') + (b.maxCostPerSuccessDelta * 100).toFixed(0) + '%');
      if (b.maxMarginalCostPerPpUsd != null) caps.push((zh ? '边际 ≤ ' : 'marginal ≤ ') + usdTxt(b.maxMarginalCostPerPpUsd) + '/pp');
      h += '<small>' + t('t.budgetPolicy') + ': ' + esc(caps.join(' · ')) + '</small>';
    }
    h += '</div>';
    if (!c || !c.available) {
      h += '<div class="pipeline-warnings"><div>· ' + t('t.budgetNoCost') + '</div></div>';
    } else {
      var tt = c.totals;
      var capCheck = (c.checks || []).filter(function (x) { return x.id === 'maxUsd'; })[0];
      var usage = capCheck ? usdTxt(capCheck.spent) + ' / ' + usdTxt(capCheck.limit) : '—';
      h += '<div class="pipeline-summary">' +
        '<div class="pipeline-stat"><b>' + usdTxt(tt.baselineUsd) + '</b><span>' + t('t.budgetBaseCost') + '</span></div>' +
        '<div class="pipeline-stat ' + (tt.costDeltaPct > 0 ? 'bad' : 'good') + '"><b>' + usdTxt(tt.candidateUsd) + '</b><span>' + t('t.budgetCandCost') + ' (' + pctDeltaTxt(tt.costDeltaPct) + ')</span></div>' +
        '<div class="pipeline-stat ' + (tt.costPerSuccessDeltaPct > 0 ? 'warn' : 'good') + '"><b>' + usdTxt(tt.candidateCostPerSuccessUsd) + '</b><span>' + t('t.budgetCps') + ' (' + pctDeltaTxt(tt.costPerSuccessDeltaPct) + ')</span></div>' +
        '<div class="pipeline-stat ' + (tt.marginalCostPerPpUsd == null ? '' : 'warn') + '"><b>' + (tt.marginalCostPerPpUsd == null ? '—' : usdTxt(tt.marginalCostPerPpUsd)) + '</b><span>' + t('t.budgetMarginal') + '</span></div>' +
        '<div class="pipeline-stat ' + (capCheck ? (capCheck.status === 'fail' ? 'bad' : capCheck.status === 'pass' ? 'good' : 'warn') : '') + '"><b>' + usage + '</b><span>' + t('t.budgetCap') + '</span></div>' +
        '<div class="pipeline-stat ' + (tt.successDeltaPp < 0 ? 'bad' : 'good') + '"><b>' + ppDeltaTxt(tt.successDeltaPp) + '</b><span>' + t('t.budgetSuccDelta') + '</span></div>' +
        '<div class="pipeline-stat ' + (s.evidenceSufficient ? 'good' : 'warn') + '"><b>' + (s.evidenceSufficient ? 'YES' : 'NO') + '</b><span>' + t('t.fleetEvidence') + ' · ' + (c.coverage ? c.coverage.pct : 0) + '% ' + t('t.budgetCostCov') + '</span></div>' +
        '<div class="pipeline-stat"><b>' + r.ci.exitCode + '</b><span>' + t('t.fleetCiExit') + '</span></div></div>';
    }
    if (r.reasons.length) {
      var blocks = r.reasons.filter(function (x) { return x.severity === 'block'; });
      var reviews = r.reasons.filter(function (x) { return x.severity === 'review'; });
      h += '<div class="pipeline-warnings">' + blocks.concat(reviews).slice(0, 12).map(function (x) {
        var tag = x.severity === 'block' ? (zh ? '阻断' : 'BLOCK') : (zh ? '复核' : 'REVIEW');
        return '<div>· [' + tag + '] ' + esc(x.taskId || (zh ? '套件' : 'suite')) + ' · ' + esc(x.code) + (x.value != null ? ' · ' + esc(cap(x.value)) : '') + '</div>';
      }).join('') + '</div>';
    }
    if (c && c.available) {
      h += '<div class="pipeline-table-wrap"><table class="pipeline-table"><thead><tr><th>' + (zh ? '任务' : 'Task') + '</th><th>' + t('t.budgetSuccDelta') + '</th><th>' + t('t.colBase') + ' $</th><th>' + t('t.colCand') + ' $</th><th>' + t('t.budgetBaseCps') + '</th><th>' + t('t.budgetCandCps') + '</th><th>' + t('t.budgetCpsDelta') + '</th><th>' + t('t.budgetMarginal') + '</th><th>' + (zh ? '状态' : 'State') + '</th></tr></thead><tbody>';
      r.tasks.forEach(function (task) {
        var tc = task.cost;
        if (!tc || !tc.available) {
          h += '<tr><td>' + esc(task.name || task.id) + '</td><td colspan="7">—</td><td><span class="gate-state ' + task.verdict.toLowerCase() + '">' + task.verdict + '</span></td></tr>';
          return;
        }
        var cpsPct = tc.delta.costPerSuccessPct;
        h += '<tr><td>' + esc(task.name || task.id) + (task.required ? ' <small>required</small>' : '') + '</td>' +
          '<td class="' + (tc.marginal.successDeltaPp < 0 ? 'delta-down' : tc.marginal.successDeltaPp > 0 ? 'delta-up' : 'delta-flat') + '">' + ppDeltaTxt(tc.marginal.successDeltaPp) + '</td>' +
          '<td>' + usdTxt(tc.baseline.totalUsd) + '</td><td>' + usdTxt(tc.candidate.totalUsd) + '</td>' +
          '<td>' + usdTxt(tc.baseline.costPerSuccessUsd) + '</td><td>' + usdTxt(tc.candidate.costPerSuccessUsd) + '</td>' +
          '<td class="' + (cpsPct > 0 ? 'cost-up' : cpsPct < 0 ? 'cost-down' : 'delta-flat') + '">' + pctDeltaTxt(cpsPct) + '</td>' +
          '<td>' + (tc.marginal.costPerPpUsd == null ? '—' : usdTxt(tc.marginal.costPerPpUsd)) + '</td>' +
          '<td><span class="gate-state ' + task.verdict.toLowerCase() + '">' + task.verdict + '</span></td></tr>';
      });
      h += '</tbody></table></div>';
      h += '<details class="fleet-details"><summary>' + t('t.budgetChecks') + '</summary>';
      if (c.checks && c.checks.length) {
        var checkLabels = { maxUsd: 't.budgetCheckMaxUsd', maxRobotMinutes: 't.budgetCheckRobot', maxGpuMinutes: 't.budgetCheckGpu', costPerSuccessDelta: 't.budgetCheckCps', marginalCost: 't.budgetCheckMarginal' };
        h += '<div class="pipeline-table-wrap"><table class="pipeline-table"><thead><tr><th>' + t('t.budgetCheck') + '</th><th>' + t('t.budgetStatus') + '</th><th>' + t('t.budgetSpent') + '</th><th>' + t('t.budgetLimit') + '</th></tr></thead><tbody>';
        c.checks.forEach(function (ck) {
          var spent = '—', limit = '—';
          if (ck.id === 'maxUsd') { spent = usdTxt(ck.spent); limit = usdTxt(ck.limit); }
          else if (ck.id === 'maxRobotMinutes' || ck.id === 'maxGpuMinutes') { spent = ck.spent == null ? '—' : Number(ck.spent).toFixed(2) + ' min'; limit = Number(ck.limit) + ' min'; }
          else if (ck.id === 'costPerSuccessDelta') { spent = (ck.tasks || []).join(', ') || (zh ? '无' : 'none'); limit = ck.thresholdPct == null ? '—' : '+' + ck.thresholdPct + '%'; }
          else if (ck.id === 'marginalCost') { spent = ((ck.emptyTasks || []).map(function (x) { return x + ' (' + (zh ? '无增益' : 'empty') + ')'; })).concat((ck.exceededTasks || []).map(function (x) { return x + ' (' + (zh ? '超上限' : 'cap') + ')'; })).join(', ') || (zh ? '无' : 'none'); limit = ck.capUsd == null ? '—' : usdTxt(ck.capUsd) + '/pp'; }
          h += '<tr><td>' + t(checkLabels[ck.id] || ck.id) + '</td><td><span class="gate-state ' + stCls(ck.status) + '">' + String(ck.status).toUpperCase() + '</span></td><td>' + esc(spent) + '</td><td>' + esc(limit) + '</td></tr>';
        });
        h += '</tbody></table></div>';
      } else {
        h += '<div class="pipeline-warnings"><div>· ' + t('t.budgetNoBudget') + '</div></div>';
      }
      r.tasks.forEach(function (task) {
        var tc = task.cost; if (!tc || !tc.robots || !tc.available) return;
        h += '<div class="fleet-task"><b>' + esc(task.name || task.id) + '</b><div class="pipeline-table-wrap"><table class="pipeline-table"><thead><tr><th>' + (zh ? '机器人' : 'Robot') + '</th><th>' + (zh ? '基线成本' : 'Base cost') + '</th><th>' + (zh ? '候选成本' : 'Cand cost') + '</th><th>' + t('t.budgetBaseCps') + '</th><th>' + t('t.budgetCandCps') + '</th><th>' + t('t.budgetCpsDelta') + '</th><th>' + t('t.budgetTaskCost') + '</th></tr></thead><tbody>';
        tc.robots.forEach(function (rc) {
          h += '<tr><td class="mono">' + esc(rc.robotId) + '</td><td>' + usdTxt(rc.baseline.totalUsd) + '</td><td>' + usdTxt(rc.candidate.totalUsd) + '</td>' +
            '<td>' + usdTxt(rc.baseline.costPerSuccessUsd) + '</td><td>' + usdTxt(rc.candidate.costPerSuccessUsd) + '</td>' +
            '<td class="' + (rc.costPerSuccessDeltaPct > 0 ? 'cost-up' : rc.costPerSuccessDeltaPct < 0 ? 'cost-down' : 'delta-flat') + '">' + pctDeltaTxt(rc.costPerSuccessDeltaPct) + '</td>' +
            '<td>' + (rc.costDeltaUsd == null ? '—' : (rc.costDeltaUsd > 0 ? '+' : '') + usdTxt(rc.costDeltaUsd)) + '</td></tr>';
        });
        h += '</tbody></table></div></div>';
      });
      h += '</details>';
    }
    box.innerHTML = h;
  }
  function importBudgetSuite(file) {
    readJson(file, 't.budgetBadSuite', function (suite) {
      if (!RO.fleetGate.validateSuite(suite).ok) throw new Error('bad');
      runBudgetSuite(suite);
    });
  }
  function exportBudgetReport() {
    if (!state.budgetReport) { toast(t('t.budgetEmpty'), true); return; }
    if (!proFeature('regression')) { toast(t('t.budgetExportLocked'), true); return; }
    if (RO.track) { RO.track('export', 'app'); RO.track('gate_budget_export', 'app'); }
    download('budget-gate-' + state.budgetReport.suiteId + '.json', JSON.stringify(state.budgetReport, null, 2), 'application/json');
    toast(t('t.budgetExported'));
  }

  // ---------- 阶段 0：机队发布门禁 ----------
  function runFleetSuite(suite) {
    try {
      state.fleetReport = RO.fleetGate.evaluate(suite);
      renderFleet();
      var result = $('fleetResult');
      if (result && result.scrollIntoView) result.scrollIntoView({ behavior: 'auto', block: 'start' });
      toast(t('t.fleetDone'));
    } catch (e) { toast(t('t.fleetBadSuite'), true); }
  }
  function fleetRange(stat, scale) {
    if (!stat || !stat.ci95) return '—';
    var k = scale || 100;
    return '[' + (stat.ci95.low * k).toFixed(1) + ', ' + (stat.ci95.high * k).toFixed(1) + ']';
  }
  function renderFleet() {
    var box = $('fleetResult'); if (!box || !state.fleetReport) return;
    var r = state.fleetReport, s = r.summary;
    var cls = r.verdict === 'PASS' ? 'pass' : r.verdict === 'BLOCK' ? 'block' : 'review';
    var h = '<div class="regression-hero ' + cls + '"><b>' + r.verdict + '</b><span>' + esc(tx(r.recommendationZh, r.recommendation)) + '</span></div>';
    h += '<div class="fleet-manifest"><b>' + t('t.fleetManifest') + '</b> · ' +
      esc(r.manifest.baseline.version) + ' → <strong>' + esc(r.manifest.candidate.version) + '</strong>' +
      ' <small>' + t('t.fleetChanged') + ': ' + esc(r.manifestDiff.changed.join(', ') || '—') +
      ' · ' + t('t.fleetMissing') + ': ' + esc(r.manifestDiff.missing.join(', ') || '—') + '</small></div>';
    h += '<div class="pipeline-summary">' +
      '<div class="pipeline-stat"><b>' + (s.baselineSuccessRate * 100).toFixed(1) + '%</b><span>' + t('t.colBase') + '</span></div>' +
      '<div class="pipeline-stat"><b>' + (s.candidateSuccessRate * 100).toFixed(1) + '%</b><span>' + t('t.colCand') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.successDelta < 0 ? 'bad' : 'good') + '"><b>' + (s.successDelta > 0 ? '+' : '') + (s.successDelta * 100).toFixed(1) + ' pp</b><span>' + (lang === 'zh' ? '成功率变化' : 'Success Δ') + '</span></div>' +
      '<div class="pipeline-stat"><b>' + s.robots + '</b><span>' + t('t.fleetRobots') + '</span></div>' +
      '<div class="pipeline-stat"><b>' + s.runs + '</b><span>' + t('t.fleetRuns') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.evidenceSufficient ? 'good' : 'warn') + '"><b>' + (s.evidenceSufficient ? 'YES' : 'NO') + '</b><span>' + t('t.fleetEvidence') + '</span></div>' +
      costTiles(s.cost) +
      '<div class="pipeline-stat"><b>' + r.ci.exitCode + '</b><span>' + t('t.fleetCiExit') + '</span></div></div>';
    if (r.reasons.length) {
      h += '<div class="pipeline-warnings">' + r.reasons.slice(0, 10).map(function (x) {
        return '<div>· ' + esc(x.taskId || (lang === 'zh' ? '套件' : 'suite')) + ' · ' + esc(x.code) + (x.value != null ? ' · ' + esc(JSON.stringify(x.value)) : '') + '</div>';
      }).join('') + '</div>';
    }
    h += '<div class="pipeline-table-wrap"><table class="pipeline-table"><thead><tr><th>' + (lang === 'zh' ? '任务' : 'Task') + '</th><th>' + (lang === 'zh' ? '机器人' : 'Robots') + '</th><th>' + t('t.colBase') + '</th><th>' + t('t.colCand') + '</th><th>Δ pp · 95% CI</th><th>' + t('t.fleetEffect') + '</th><th>' + (lang === 'zh' ? '状态' : 'State') + '</th></tr></thead><tbody>';
    r.tasks.forEach(function (task) {
      var d = task.delta.successRatePaired;
      h += '<tr><td>' + esc(task.name) + (task.required ? ' <small>required</small>' : '') + '</td>' +
        '<td>' + task.evidence.pairedRobots + '/' + task.evidence.declaredRobots + '</td>' +
        '<td>' + (task.baseline.successRate * 100).toFixed(1) + '%</td>' +
        '<td>' + (task.candidate.successRate * 100).toFixed(1) + '%</td>' +
        '<td class="' + (d.mean < 0 ? 'delta-down' : 'delta-up') + '">' + (d.mean > 0 ? '+' : '') + (d.mean * 100).toFixed(1) + ' · ' + fleetRange(d, 100) + '</td>' +
        '<td>' + (d.effectSize == null ? '—' : d.effectSize.toFixed(2)) + '</td>' +
        '<td><span class="gate-state ' + task.verdict.toLowerCase() + '">' + task.verdict + '</span></td></tr>';
    });
    h += '</tbody></table></div>';
    h += '<details class="fleet-details"><summary>' + (lang === 'zh' ? '查看逐机器人分层结果' : 'Inspect per-robot strata') + '</summary>';
    r.tasks.forEach(function (task) {
      h += '<div class="fleet-task"><b>' + esc(task.name) + '</b><div class="pipeline-table-wrap"><table class="pipeline-table"><thead><tr><th>Robot</th><th>Baseline</th><th>Candidate</th><th>Δ success</th><th>Δ duration</th></tr></thead><tbody>';
      task.robots.forEach(function (robot) {
        h += '<tr><td class="mono">' + esc(robot.robotId) + '</td><td>' + (robot.baseline.successRate * 100).toFixed(0) + '% · n=' + robot.baseline.n + '</td><td>' + (robot.candidate.successRate * 100).toFixed(0) + '% · n=' + robot.candidate.n + '</td><td>' + (robot.delta.successRate > 0 ? '+' : '') + robot.delta.successRate + ' pp</td><td>' + (robot.delta.durationPct == null ? '—' : (robot.delta.durationPct > 0 ? '+' : '') + robot.delta.durationPct + '%') + '</td></tr>';
      });
      h += '</tbody></table></div></div>';
    });
    h += '</details>';
    box.innerHTML = h;
  }
  // 读取用户选择的 JSON 文件：解析失败 / 读取失败 / 校验抛错都落到同一条错误提示。
  function readJson(file, badKey, fn) {
    if (!file) return;
    var reader = new FileReader();
    function fail() { toast(t(badKey), true); }
    reader.onload = function () {
      var obj;
      try { obj = JSON.parse(reader.result); } catch (e) { fail(); return; }
      try { fn(obj); } catch (e) { fail(); }
    };
    reader.onerror = fail;
    reader.readAsText(file);
  }
  function importFleetSuite(file) {
    readJson(file, 't.fleetBadSuite', function (suite) {
      if (!RO.fleetGate.validateSuite(suite).ok) throw new Error('bad');
      runFleetSuite(suite);
    });
  }
  function exportFleetReport() {
    if (!state.fleetReport) { toast(t('t.fleetEmpty'), true); return; }
    if (!proFeature('regression')) { toast(t('t.fleetExportLocked'), true); return; }
    if (RO.track) { RO.track('export', 'app'); RO.track('gate_fleet_export', 'app'); }
    download('fleet-gate-' + state.fleetReport.suiteId + '.json', JSON.stringify(state.fleetReport, null, 2), 'application/json');
    toast(t('t.fleetExported'));
  }

  // ---------- 场景模板：换产回归门禁（Code-as-Policy） ----------
  function runChangeoverSuite(suite) {
    try {
      state.changeoverReport = RO.changeoverGate.evaluate(suite);
      renderChangeover();
      var result = $('changeoverResult');
      if (result && result.scrollIntoView) result.scrollIntoView({ behavior: 'auto', block: 'start' });
      toast(t('t.changeoverDone'));
    } catch (e) { toast(t('t.changeoverBadSuite'), true); }
  }
  function renderChangeover() {
    var box = $('changeoverResult'); if (!box || !state.changeoverReport) return;
    var r = state.changeoverReport, s = r.summary;
    var cls = r.verdict === 'PASS' ? 'pass' : r.verdict === 'BLOCK' ? 'block' : 'review';
    var line = r.line || {}, co = r.changeover || {}, fp = s.firstPass;
    var h = '<div class="regression-hero ' + cls + '"><b>' + r.verdict + '</b><span>' + esc(tx(r.recommendationZh, r.recommendation)) + '</span></div>';
    h += '<div class="fleet-manifest"><b>' + t('t.changeoverLine') + '</b> · ' + esc(line.id || '—') +
      (co.fromProduct ? ' · ' + esc(co.fromProduct) + ' → ' + esc(co.toProduct) : '') + ' · ' +
      esc(r.manifest.baseline.version) + ' → <strong>' + esc(r.manifest.candidate.version) + '</strong>' +
      ' <small>' + t('t.fleetChanged') + ': ' + esc(r.manifestDiff.changed.join(', ') || '—') +
      ' · ' + t('t.fleetMissing') + ': ' + esc(r.manifestDiff.missing.join(', ') || '—') + '</small></div>';
    h += '<div class="pipeline-summary">' +
      '<div class="pipeline-stat"><b>' + (s.baselineSuccessRate * 100).toFixed(1) + '%</b><span>' + t('t.colBase') + '</span></div>' +
      '<div class="pipeline-stat"><b>' + (s.candidateSuccessRate * 100).toFixed(1) + '%</b><span>' + t('t.colCand') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.successDelta < 0 ? 'bad' : 'good') + '"><b>' + (s.successDelta > 0 ? '+' : '') + (s.successDelta * 100).toFixed(1) + ' pp</b><span>' + (lang === 'zh' ? '成功率变化' : 'Success Δ') + '</span></div>' +
      '<div class="pipeline-stat ' + (fp.deltaPp < 0 ? 'warn' : 'good') + '"><b>' + (fp.candidateRate * 100).toFixed(1) + '%</b><span>' + t('t.changeoverFirstPass') + ' (' + (fp.deltaPp > 0 ? '+' : '') + fp.deltaPp.toFixed(1) + ' pp)</span></div>' +
      '<div class="pipeline-stat"><b>' + s.stations + '</b><span>' + t('t.changeoverStations') + '</span></div>' +
      '<div class="pipeline-stat"><b>' + s.steps + '</b><span>' + t('t.changeoverSteps') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.evidenceSufficient ? 'good' : 'warn') + '"><b>' + (s.evidenceSufficient ? 'YES' : 'NO') + '</b><span>' + t('t.fleetEvidence') + '</span></div>' +
      costTiles(s.cost) +
      '<div class="pipeline-stat"><b>' + r.ci.exitCode + '</b><span>' + t('t.fleetCiExit') + '</span></div></div>';
    if (r.reasons.length) {
      h += '<div class="pipeline-warnings">' + r.reasons.slice(0, 10).map(function (x) {
        return '<div>· ' + esc(x.taskId || (lang === 'zh' ? '套件' : 'suite')) + ' · ' + esc(x.code) + (x.value != null ? ' · ' + esc(JSON.stringify(x.value)) : '') + '</div>';
      }).join('') + '</div>';
    }
    h += '<div class="pipeline-table-wrap"><table class="pipeline-table"><thead><tr><th>' + (lang === 'zh' ? '工艺步骤' : 'Step') + '</th><th>' + (lang === 'zh' ? '工位' : 'Stations') + '</th><th>' + t('t.colBase') + '</th><th>' + t('t.colCand') + '</th><th>Δ pp · 95% CI</th><th>' + t('t.changeoverFP') + '</th><th>' + t('t.fleetEffect') + '</th><th>' + (lang === 'zh' ? '状态' : 'State') + '</th></tr></thead><tbody>';
    r.steps.forEach(function (step) {
      var d = step.delta.successRatePaired;
      var f = step.firstPass;
      var fcls = f.deltaPp < 0 ? 'delta-down' : 'delta-up';
      h += '<tr><td>' + esc(step.name) + (step.required ? ' <small>required</small>' : '') + '</td>' +
        '<td>' + step.evidence.pairedRobots + '/' + step.evidence.declaredRobots + '</td>' +
        '<td>' + (step.baseline.successRate * 100).toFixed(1) + '%</td>' +
        '<td>' + (step.candidate.successRate * 100).toFixed(1) + '%</td>' +
        '<td class="' + (d.mean < 0 ? 'delta-down' : 'delta-up') + '">' + (d.mean > 0 ? '+' : '') + (d.mean * 100).toFixed(1) + ' · ' + fleetRange(d, 100) + '</td>' +
        '<td class="' + fcls + '">' + (f.deltaPp > 0 ? '+' : '') + f.deltaPp.toFixed(1) + ' pp</td>' +
        '<td>' + (d.effectSize == null ? '—' : d.effectSize.toFixed(2)) + '</td>' +
        '<td><span class="gate-state ' + step.verdict.toLowerCase() + '">' + step.verdict + '</span></td></tr>';
    });
    h += '</tbody></table></div>';
    h += '<details class="fleet-details"><summary>' + t('t.changeoverStrata') + '</summary>';
    r.steps.forEach(function (step) {
      var fpMap = {};
      (step.firstPass.stations || []).forEach(function (x) { fpMap[x.stationId] = x; });
      h += '<div class="fleet-task"><b>' + esc(step.name) + '</b><div class="pipeline-table-wrap"><table class="pipeline-table"><thead><tr><th>' + (lang === 'zh' ? '工位' : 'Station') + '</th><th>Fixture</th><th>' + t('t.colBase') + '</th><th>' + t('t.colCand') + '</th><th>Δ success</th><th>' + t('t.changeoverFP') + '</th><th>Δ duration</th></tr></thead><tbody>';
      step.stations.forEach(function (st) {
        var f = fpMap[st.robotId];
        var fpDelta = f && f.baseline != null && f.candidate != null ? (f.candidate - f.baseline) * 100 : null;
        h += '<tr><td class="mono">' + esc(st.robotId) + '</td><td class="mono">' + esc(st.fixture || '—') + '</td>' +
          '<td>' + (st.baseline.successRate * 100).toFixed(0) + '% · n=' + st.baseline.n + '</td>' +
          '<td>' + (st.candidate.successRate * 100).toFixed(0) + '% · n=' + st.candidate.n + '</td>' +
          '<td>' + (st.delta.successRate > 0 ? '+' : '') + st.delta.successRate + ' pp</td>' +
          '<td>' + (fpDelta == null ? '—' : (fpDelta > 0 ? '+' : '') + fpDelta.toFixed(1) + ' pp') + '</td>' +
          '<td>' + (st.delta.durationPct == null ? '—' : (st.delta.durationPct > 0 ? '+' : '') + st.delta.durationPct + '%') + '</td></tr>';
      });
      h += '</tbody></table></div></div>';
    });
    h += '</details>';
    box.innerHTML = h;
  }
  function importChangeoverSuite(file) {
    readJson(file, 't.changeoverBadSuite', function (suite) {
      if (!RO.changeoverGate.validateSuite(suite).ok) throw new Error('bad');
      runChangeoverSuite(suite);
    });
  }
  function exportChangeoverReport() {
    if (!state.changeoverReport) { toast(t('t.changeoverEmpty'), true); return; }
    if (!proFeature('regression')) { toast(t('t.changeoverExportLocked'), true); return; }
    if (RO.track) { RO.track('export', 'app'); RO.track('gate_changeover_export', 'app'); }
    download('changeover-gate-' + state.changeoverReport.suiteId + '.json', JSON.stringify(state.changeoverReport, null, 2), 'application/json');
    toast(t('t.changeoverExported'));
  }

  // ---------- 场景模板：评测验收证据核查 ----------
  function runEvalAudit(sub) {
    try {
      state.evalReport = RO.evalAudit.evaluate(sub);
      renderEvalAudit();
      var result = $('evalResult');
      if (result && result.scrollIntoView) result.scrollIntoView({ behavior: 'auto', block: 'start' });
      toast(t('t.evalDone'));
    } catch (e) { toast(t('t.evalBadSubmission'), true); }
  }
  function renderEvalAudit() {
    var box = $('evalResult'); if (!box || !state.evalReport) return;
    var r = state.evalReport, s = r.summary;
    var zh = lang === 'zh';
    var cls = r.verdict === 'ACCEPT' ? 'pass' : r.verdict === 'REJECT' ? 'block' : 'review';
    var h = '<div class="regression-hero ' + cls + '"><b>' + r.verdict + '</b><span>' + esc(tx(r.recommendationZh, r.recommendation)) + '</span></div>';
    h += '<div class="fleet-manifest"><b>' + t('t.evalTaskPack') + '</b> · ' + esc(r.taskPack.id || '—') +
      (r.taskPack.name ? ' · ' + esc(r.taskPack.name) : '') +
      ' · ' + t('t.evalHoldout') + ': ' + esc(r.taskPack.holdoutTasks.join(', ') || '—') +
      (r.vendor && r.vendor.name ? ' <small>' + esc(r.vendor.name) + '</small>' : '') + '</div>';
    h += '<div class="pipeline-summary">' +
      '<div class="pipeline-stat ' + (s.claimedSuccessRatePct != null && s.measuredSuccessRatePct < s.claimedSuccessRatePct ? 'bad' : 'good') + '"><b>' + s.measuredSuccessRatePct.toFixed(1) + '%</b><span>' + t('t.evalMeasured') +
      (s.claimedSuccessRatePct != null ? ' (' + t('t.evalClaimed') + ' ' + s.claimedSuccessRatePct.toFixed(1) + '%)' : '') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.crossEmbodimentSpreadPp > r.policy.maxEmbodimentSpreadPp ? 'bad' : 'good') + '"><b>' + s.crossEmbodimentSpreadPp.toFixed(1) + ' pp</b><span>' + t('t.evalSpread') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.claimedContinuousSec && s.longestContinuousSec < s.claimedContinuousSec ? 'bad' : 'good') + '"><b>' + s.longestContinuousSec.toFixed(1) + 's</b><span>' + t('t.evalContinuous') +
      (s.claimedContinuousSec ? ' (' + t('t.evalClaimed') + ' ' + s.claimedContinuousSec + 's)' : '') + '</span></div>' +
      '<div class="pipeline-stat"><b>' + s.sessionsUsed + '</b><span>' + t('t.evalSessions') + ' · ' + Math.round(s.wallClockSpanSec / 60) + ' min</span></div>' +
      '<div class="pipeline-stat ' + (s.graspRecoveryRatePct != null && s.graspRecoveryRatePct < 50 ? 'warn' : 'good') + '"><b>' + (s.graspRecoveryRatePct == null ? '—' : s.graspRecoveryRatePct.toFixed(1) + '%') + '</b><span>' + t('t.evalRecovery') + '</span></div>' +
      '<div class="pipeline-stat"><b>' + (s.costPerSuccessUsd == null ? '—' : '$' + s.costPerSuccessUsd.toFixed(2)) + '</b><span>' + t('t.evalCost') + '</span></div>' +
      '<div class="pipeline-stat"><b>' + (s.latencyP95Ms == null ? '—' : s.latencyP95Ms + ' ms') + '</b><span>' + t('t.evalP95') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.evidenceSufficient ? 'good' : 'warn') + '"><b>' + (s.evidenceSufficient ? 'YES' : 'NO') + '</b><span>' + t('t.fleetEvidence') + ' · ' + s.episodes + ' ' + t('t.evalEpisodes') + '</span></div>' +
      '<div class="pipeline-stat"><b>' + r.ci.exitCode + '</b><span>' + t('t.fleetCiExit') + '</span></div></div>';
    var blocks = r.reasons.filter(function (x) { return x.severity === 'block'; });
    var reviews = r.reasons.filter(function (x) { return x.severity === 'review'; });
    if (r.reasons.length) {
      h += '<div class="pipeline-warnings">' + blocks.concat(reviews).slice(0, 12).map(function (x) {
        var tag = x.severity === 'block' ? (zh ? '阻断' : 'BLOCK') : (zh ? '复核' : 'REVIEW');
        return '<div>· [' + tag + '] ' + esc(x.embodimentId ? x.embodimentId + ' · ' : '') + esc(x.code) +
          (x.value != null ? ' · ' + esc(JSON.stringify(x.value)) : '') + '</div>';
      }).join('') + '</div>';
    }
    h += '<div class="pipeline-table-wrap"><table class="pipeline-table"><thead><tr><th>' + t('t.evalEmbodiment') + '</th><th>' + (zh ? '试跑数' : 'Episodes') + '</th><th>' + t('t.evalSuccess') + '</th><th>' + t('t.evalControl') + '</th><th>' + t('t.evalLatency') + '</th><th>' + t('t.evalHoldoutCovered') + '</th><th>' + t('t.evalRecoveryShort') + '</th><th>' + t('t.evalCostShort') + '</th><th>' + (zh ? '状态' : 'Verdict') + '</th></tr></thead><tbody>';
    r.embodiments.forEach(function (e) {
      var vcls = e.verdict === 'ACCEPT' ? 'pass' : e.verdict === 'REJECT' ? 'block' : 'review';
      h += '<tr><td>' + esc(e.id) + (e.model ? '<small>' + esc(e.model) + ' · ' + esc(e.gripper || '—') + '</small>' : '') + '</td>' +
        '<td>' + e.episodes + '</td>' +
        '<td>' + e.successRatePct.toFixed(1) + '%</td>' +
        '<td>' + (e.claims.controlHz == null ? '—' : e.claims.controlHz) + ' → ' + (e.measured.controlHz == null ? '—' : e.measured.controlHz) + '</td>' +
        '<td>' + (e.claims.inferenceLatencyP50Ms == null ? '—' : e.claims.inferenceLatencyP50Ms) + ' → ' + (e.measured.inferenceLatencyP50Ms == null ? '—' : e.measured.inferenceLatencyP50Ms) + ' ms</td>' +
        '<td>' + e.holdout.coveredTasks.length + '/' + e.holdout.declaredTasks + '</td>' +
        '<td>' + (e.grasp.rate == null ? '—' : (e.grasp.rate * 100).toFixed(1) + '%') + ' <small>' + e.grasp.recoveries + '/' + e.grasp.misses + '</small></td>' +
        '<td>' + (e.cost.perSuccessUsd == null ? '—' : '$' + e.cost.perSuccessUsd.toFixed(2)) + '</td>' +
        '<td><span class="gate-state ' + vcls + '">' + e.verdict + '</span></td></tr>';
    });
    h += '</tbody></table></div>';
    h += '<details class="fleet-details"><summary>' + t('t.evalStrata') + '</summary>';
    r.embodiments.forEach(function (e) {
      h += '<div class="fleet-task"><b>' + esc(e.id) + '</b> <small>' + esc([e.vendor, e.model, e.gripper].filter(Boolean).join(' · ') || '—') + '</small>' +
        '<div class="pipeline-warnings">' +
        '<div>· ' + t('t.evalContinuous') + ': ' + e.continuous.longestContinuousSec + 's · ' + e.continuous.sessions + ' ' + t('t.evalSessions') +
        ' · ' + Math.round(e.continuous.wallClockSpanSec / 60) + ' min · ' + t('t.evalP95') + ': ' + (e.measured.inferenceLatencyP95Ms == null ? '—' : e.measured.inferenceLatencyP95Ms + ' ms') +
        ' · ' + t('t.evalCost') + ': ' + (e.cost.perSuccessUsd == null ? '—' : '$' + e.cost.perSuccessUsd.toFixed(2)) + '</div>' +
        (e.duplicates.fingerprints.length ? '<div>· duplicate_fingerprints: ' + esc(e.duplicates.fingerprints.join(', ')) + ' (' + e.duplicates.episodes + ' ' + t('t.evalEpisodes') + ')</div>' : '') +
        e.reasons.map(function (x) {
          return '<div>· ' + esc(x.code) + (x.value != null ? ' · ' + esc(JSON.stringify(x.value)) : '') + '</div>';
        }).join('') +
        '</div></div>';
    });
    h += '</details>';
    box.innerHTML = h;
  }
  function importEvalSubmission(file) {
    readJson(file, 't.evalBadSubmission', function (sub) {
      if (!RO.evalAudit.validateSubmission(sub).ok) throw new Error('bad');
      runEvalAudit(sub);
    });
  }
  function exportEvalReport() {
    if (!state.evalReport) { toast(t('t.evalEmpty'), true); return; }
    if (!proFeature('regression')) { toast(t('t.evalExportLocked'), true); return; }
    if (RO.track) { RO.track('export', 'app'); RO.track('gate_eval_export', 'app'); }
    download('eval-audit-' + state.evalReport.submissionId + '.json', JSON.stringify(state.evalReport, null, 2), 'application/json');
    toast(t('t.evalExported'));
  }

  // ---------- 场景模板：发布完整性（历史回归台账 + 搜索校正门禁） ----------
  function runIntegrity(sub) {
    try {
      state.integrityReport = RO.releaseIntegrity.evaluate(sub);
      renderIntegrity();
      var result = $('integrityResult');
      if (result && result.scrollIntoView) result.scrollIntoView({ behavior: 'auto', block: 'start' });
      toast(t('t.integrityDone'));
    } catch (e) { toast(t('t.integrityBadSubmission'), true); }
  }
  function renderIntegrity() {
    var box = $('integrityResult'); if (!box || !state.integrityReport) return;
    var r = state.integrityReport, s = r.summary;
    var zh = lang === 'zh';
    var cls = r.verdict === 'PASS' ? 'pass' : r.verdict === 'BLOCK' ? 'block' : 'review';
    function pp(v) { return v == null ? '—' : (v > 0 ? '+' : '') + Number(v).toFixed(2) + ' pp'; }
    function ci(c) { return c ? '[' + Number(c.low).toFixed(2) + ', ' + Number(c.high).toFixed(2) + ']' : '—'; }
    function vcls(v) { return v === 'PASS' ? 'pass' : v === 'BLOCK' ? 'block' : 'review'; }
    function cap(v) { var x = JSON.stringify(v); return x.length > 220 ? x.slice(0, 217) + '…' : x; }
    var h = '<div class="regression-hero ' + cls + '"><b>' + r.verdict + '</b><span>' + esc(tx(r.recommendationZh, r.recommendation)) + '</span></div>';
    h += '<div class="fleet-manifest"><b>' + esc(r.candidate.version) + '</b> · ' + t('t.integrityLedger') + ': ' + esc(r.ledger.ledgerId) +
      ' · K=' + s.candidatesEvaluated + (s.selectedBy ? ' (' + esc(s.selectedBy) + ')' : '') +
      ' · α ' + s.alpha + (s.adjustedAlpha !== s.alpha ? ' → α/K ' + s.adjustedAlpha : '') + ' · ' + esc(s.correction) + '</div>';
    var covCls = s.ledgerReopened > 0 ? 'bad' : (s.ledgerMissing > 0 ? 'warn' : 'good');
    h += '<div class="pipeline-summary">' +
      '<div class="pipeline-stat ' + covCls + '"><b>' + s.ledgerCovered + '/' + s.ledgerCases + '</b><span>' + t('t.integrityCoverage') + (s.ledgerCoveragePct == null ? '' : ' · ' + s.ledgerCoveragePct.toFixed(0) + '%') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.ledgerReopened > 0 ? 'bad' : 'good') + '"><b>' + s.ledgerReopened + '</b><span>' + t('t.integrityReopened') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.ledgerMissing > 0 ? 'warn' : 'good') + '"><b>' + s.ledgerMissing + '</b><span>' + t('t.integrityMissing') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.candidatesEvaluated > 1 ? 'warn' : '') + '"><b>' + s.candidatesEvaluated + '</b><span>' + t('t.integrityTrials') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.searchWeightedDeltaPp != null && s.searchWeightedDeltaPp < 0 ? 'bad' : 'good') + '"><b>' + pp(s.searchWeightedDeltaPp) + '</b><span>' + t('t.integritySearchDelta') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.holdoutWeightedDeltaPp != null && s.holdoutWeightedDeltaPp < 0 ? 'bad' : 'good') + '"><b>' + pp(s.holdoutWeightedDeltaPp) + '</b><span>' + t('t.integrityHoldoutDelta') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.generalizationGapPp != null && s.generalizationGapPp > r.policy.maxGeneralizationGapPp ? 'bad' : 'good') + '"><b>' + (s.generalizationGapPp == null ? '—' : Number(s.generalizationGapPp).toFixed(2) + ' pp') + '</b><span>' + t('t.integrityGap') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.evidenceSufficient ? 'good' : 'warn') + '"><b>' + (s.evidenceSufficient ? 'YES' : 'NO') + '</b><span>' + t('t.fleetEvidence') + '</span></div>' +
      '<div class="pipeline-stat"><b>' + r.ci.exitCode + '</b><span>' + t('t.fleetCiExit') + '</span></div></div>';
    var blocks = r.reasons.filter(function (x) { return x.severity === 'block'; });
    var reviews = r.reasons.filter(function (x) { return x.severity === 'review'; });
    if (r.reasons.length) {
      h += '<div class="pipeline-warnings">' + blocks.concat(reviews).slice(0, 14).map(function (x) {
        var tag = x.severity === 'block' ? (zh ? '阻断' : 'BLOCK') : (zh ? '复核' : 'REVIEW');
        var who = x.taskId || x.caseId || (x.value && x.value.caseId) || '';
        return '<div>· [' + tag + '] ' + (who ? esc(who) + ' · ' : '') + esc(x.code) +
          (x.value != null ? ' · ' + esc(cap(x.value)) : '') + '</div>';
      }).join('') + '</div>';
    }
    h += '<div class="pipeline-table-wrap"><table class="pipeline-table"><thead><tr><th>' + t('t.integrityTask') + '</th><th>' + t('t.integritySplit') + '</th><th>' + t('t.integrityRobots') + '</th><th>' + t('t.integrityMean') + '</th><th>' + t('t.integrityNaiveCi') + '</th><th>' + t('t.integrityAdjCi') + '</th><th>' + t('t.integrityNaive') + '</th><th>' + t('t.integrityAdjusted') + '</th></tr></thead><tbody>';
    r.tasks.forEach(function (x) {
      var splitLbl = x.split === 'holdout' ? (zh ? '留出' : 'holdout') : (x.split === 'search' ? (zh ? '搜索' : 'search') : (zh ? '泛化' : 'generalize'));
      h += '<tr><td>' + esc(x.name || x.id) + '<small>' + esc(x.id) + (x.required ? ' · required' : '') + '</small></td>' +
        '<td>' + splitLbl + '</td>' +
        '<td>' + x.robots + '</td>' +
        '<td>' + pp(x.meanDeltaPp) + '</td>' +
        '<td>' + ci(x.naive.ci95Pp) + '</td>' +
        '<td>' + ci(x.adjusted.ci95Pp) + '</td>' +
        '<td><span class="gate-state ' + vcls(x.naiveVerdict) + '">' + x.naiveVerdict + '</span></td>' +
        '<td><span class="gate-state ' + vcls(x.verdict) + '">' + x.verdict + '</span></td></tr>';
    });
    h += '</tbody></table></div>';
    h += '<details class="fleet-details"><summary>' + t('t.integrityDetails') + '</summary>';
    h += '<div class="pipeline-table-wrap"><table class="pipeline-table"><thead><tr><th>' + t('t.integrityCase') + '</th><th>' + t('t.integrityTask') + '</th><th>Failure</th><th>Robot</th><th>' + t('t.integritySourceRelease') + '</th><th>' + t('t.integrityOutcome') + '</th></tr></thead><tbody>';
    r.ledger.cases.forEach(function (c) {
      var oc = c.outcome === 'passed' ? 'pass' : (c.outcome === 'reopened' ? 'block' : 'review');
      var ocLbl = c.outcome === 'passed' ? (zh ? '通过' : 'passed') : (c.outcome === 'reopened' ? (zh ? '复发' : 'reopened') : (c.outcome === 'missing' ? (zh ? '未重跑' : 'missing') : (zh ? '任务不符' : 'mismatch')));
      h += '<tr><td>' + esc(c.caseId) + '</td><td>' + esc(c.taskId) + '</td><td>' + esc(c.failureType) + '</td><td>' + esc(c.robotId || '—') + '</td><td>' + esc(c.sourceRelease || '—') + '</td>' +
        '<td><span class="gate-state ' + oc + '">' + ocLbl + '</span></td></tr>';
    });
    h += '</tbody></table></div>';
    h += '<div class="pipeline-warnings">' +
      '<div>· ' + t('t.integrityTrials') + ': ' + s.candidatesEvaluated + (s.selectedBy ? ' · ' + esc(s.selectedBy) : '') + ' · α=' + s.alpha + ' → α/K=' + s.adjustedAlpha +
      ' (' + esc(s.correction) + ')</div>' +
      '<div>· ' + (zh ? '隐藏任务' : 'holdout') + ': ' + esc(r.search.holdoutTaskIds.join(', ') || '—') +
      ' · ' + (zh ? '污染' : 'contaminated') + ': ' + esc((s.contaminatedTasks || []).join(', ') || (zh ? '无' : 'none')) +
      ' · ' + (zh ? '复用超限' : 'overused') + ': ' + esc((s.holdoutOverused || []).map(function (u) { return u.taskId + '×' + u.uses; }).join(', ') || (zh ? '无' : 'none')) + '</div>' +
      '<div>· ' + t('t.integritySearchDelta') + ' ' + pp(s.searchWeightedDeltaPp) + ' · ' + t('t.integrityHoldoutDelta') + ' ' + pp(s.holdoutWeightedDeltaPp) +
      ' · ' + t('t.integrityGap') + ' ' + (s.generalizationGapPp == null ? '—' : Number(s.generalizationGapPp).toFixed(2) + ' pp / ' + r.policy.maxGeneralizationGapPp + ' pp') + '</div>' +
      '</div>';
    h += '</details>';
    box.innerHTML = h;
  }
  function importIntegritySubmission(file) {
    readJson(file, 't.integrityBadSubmission', function (sub) {
      if (!RO.releaseIntegrity.validateSubmission(sub).ok) throw new Error('bad');
      runIntegrity(sub);
    });
  }
  function exportIntegrityReport() {
    if (!state.integrityReport) { toast(t('t.integrityEmpty'), true); return; }
    if (!proFeature('regression')) { toast(t('t.integrityExportLocked'), true); return; }
    if (RO.track) { RO.track('export', 'app'); RO.track('gate_integrity_export', 'app'); }
    download('release-integrity-' + state.integrityReport.candidate.version + '.json', JSON.stringify(state.integrityReport, null, 2), 'application/json');
    toast(t('t.integrityExported'));
  }

  // ---------- 阶段 1：失败恢复数据包 ----------
  function buildRecoveryPack() {
    if (!state.ds || !state.episodes.length) { toast(t('t.recoveryEmpty'), true); return; }
    try {
      state.recoveryPack = RO.recovery.build(state.ds, state.episodes, { annotations: state.recoveryAnnotations });
      state.adapterResult = null;
      renderRecovery(); renderAdapterResult();
      toast(t('t.recoveryBuilt'));
    } catch (e) { toast(e.message, true); }
  }
  function renderRecovery() {
    var box = $('recoveryResult'); if (!box || !state.recoveryPack) return;
    var p = state.recoveryPack, c = p.summary.counts;
    var evidenceLabel = t(p.evidence === 'simulated' ? 't.recoverySimulated' : p.evidence === 'human_verified' ? 't.recoveryHuman' : 't.recoveryHeuristic');
    var h = '<div class="pipeline-summary">' +
      '<div class="pipeline-stat"><b>' + p.summary.segments + '</b><span>' + t('t.recoverySegments') + '</span></div>' +
      '<div class="pipeline-stat good"><b>' + c.sftCandidates + '</b><span>' + t('t.recoverySft') + '</span></div>' +
      '<div class="pipeline-stat warn"><b>' + c.review + '</b><span>' + t('t.recoveryReview') + '</span></div>' +
      '<div class="pipeline-stat bad"><b>' + c.evaluation + '</b><span>' + t('t.recoveryEval') + '</span></div>' +
      '<div class="pipeline-badge">' + esc(evidenceLabel) + '</div></div>';
    if (p.warnings.length) {
      h += '<div class="pipeline-warnings">' + p.warnings.slice(0, 4).map(function (w) {
        return '<div>· ' + esc(tx(w.message, w.messageEn)) + '</div>';
      }).join('') + '</div>';
    }
    h += '<div class="pipeline-table-wrap"><table class="pipeline-table"><thead><tr><th>ID</th><th>' + (lang === 'zh' ? '类型' : 'Kind') + '</th><th>' + (lang === 'zh' ? '帧区间' : 'Frames') + '</th><th>' + (lang === 'zh' ? '去向' : 'Destination') + '</th><th>' + (lang === 'zh' ? '质量' : 'Quality') + '</th></tr></thead><tbody>';
    p.segments.slice(0, 14).forEach(function (s) {
      h += '<tr><td class="mono">' + esc(s.id) + '</td><td>' + esc(s.kind) + (s.failureType ? '<small>' + esc(s.failureType) + '</small>' : '') + '</td>' +
        '<td class="mono">' + s.startFrame + '–' + s.endFrame + '</td><td><span class="dest ' + esc(s.destination) + '">' + esc(s.destination) + '</span></td><td>' + s.qualityScore + '</td></tr>';
    });
    h += '</tbody></table></div>';
    box.innerHTML = h;
  }
  function importRecoveryLabels(file) {
    readJson(file, 't.recoveryBadLabels', function (obj) {
      var list = Array.isArray(obj) ? obj : obj.episodes;
      if (!Array.isArray(list) || !list.length || !list.some(function (a) { return a && a.episodeId && ['success','failure','recovery'].indexOf(a.outcome) >= 0; })) throw new Error('bad');
      state.recoveryAnnotations = obj;
      buildRecoveryPack();
    });
  }
  function exportRecoveryPack() {
    if (!state.recoveryPack) { toast(t('t.recoveryEmpty'), true); return; }
    if (!proFeature('recovery')) { toast(t('t.recoveryExportLocked'), true); return; }
    if (RO.track) RO.track('export', 'app');
    download('recovery-pack-' + state.recoveryPack.source + '.json', JSON.stringify(state.recoveryPack, null, 2), 'application/json');
    toast(t('t.recoveryExported'));
  }

  // ---------- 阶段 2：任务级回归门禁 ----------
  function runRegressionSuite(suite) {
    try {
      state.regressionReport = RO.regression.evaluate(suite);
      renderRegression();
      toast(t('t.regressionDone'));
    } catch (e) { toast(t('t.regressionBadSuite'), true); }
  }
  function renderRegression() {
    var box = $('regressionResult'); if (!box || !state.regressionReport) return;
    var r = state.regressionReport, s = r.summary;
    var cls = r.verdict === 'PASS' ? 'pass' : r.verdict === 'BLOCK' ? 'block' : 'review';
    var h = '<div class="regression-hero ' + cls + '"><b>' + r.verdict + '</b><span>' + esc(tx(r.recommendationZh, r.recommendation)) + '</span></div>';
    h += '<div class="pipeline-summary">' +
      '<div class="pipeline-stat"><b>' + (s.baselineSuccessRate * 100).toFixed(1) + '%</b><span>' + t('t.colBase') + '</span></div>' +
      '<div class="pipeline-stat"><b>' + (s.candidateSuccessRate * 100).toFixed(1) + '%</b><span>' + t('t.colCand') + '</span></div>' +
      '<div class="pipeline-stat ' + (s.successDelta < 0 ? 'bad' : 'good') + '"><b>' + (s.successDelta > 0 ? '+' : '') + s.successDelta + ' pp</b><span>' + (lang === 'zh' ? '成功率变化' : 'Success Δ') + '</span></div>' +
      '<div class="pipeline-stat"><b>' + s.runs + '</b><span>rollouts</span></div>' +
      '<div class="pipeline-stat"><b>' + (r.ci ? r.ci.exitCode : '—') + '</b><span>' + t('t.fleetCiExit') + '</span></div></div>';
    if (r.reasons.length) h += '<div class="pipeline-warnings">' + r.reasons.slice(0, 8).map(function (x) { return '<div>· ' + esc(x.taskId) + ' · ' + esc(x.code) + (x.value != null ? ' · ' + esc(JSON.stringify(x.value)) : '') + '</div>'; }).join('') + '</div>';
    h += '<div class="pipeline-table-wrap"><table class="pipeline-table"><thead><tr><th>' + (lang === 'zh' ? '任务' : 'Task') + '</th><th>' + t('t.colBase') + '</th><th>' + t('t.colCand') + '</th><th>Δ</th><th>' + (lang === 'zh' ? '干预率' : 'Intervention') + '</th><th>' + (lang === 'zh' ? '状态' : 'State') + '</th></tr></thead><tbody>';
    r.tasks.forEach(function (task) {
      var stateLabel = task.reasons.some(function (x) { return x.severity === 'block'; }) ? 'BLOCK' : task.reasons.length ? 'REVIEW' : 'PASS';
      h += '<tr><td>' + esc(task.name) + (task.required ? ' <small>required</small>' : '') + '</td><td>' + (task.baseline.successRate * 100).toFixed(0) + '%</td><td>' + (task.candidate.successRate * 100).toFixed(0) + '%</td>' +
        '<td class="' + (task.delta.successRate < 0 ? 'delta-down' : 'delta-up') + '">' + (task.delta.successRate > 0 ? '+' : '') + task.delta.successRate + ' pp</td>' +
        '<td>' + (task.baseline.interventionRate * 100).toFixed(0) + '% → ' + (task.candidate.interventionRate * 100).toFixed(0) + '%</td><td><span class="gate-state ' + stateLabel.toLowerCase() + '">' + stateLabel + '</span></td></tr>';
    });
    h += '</tbody></table></div>';
    box.innerHTML = h;
  }
  function importRegressionSuite(file) {
    readJson(file, 't.regressionBadSuite', function (suite) {
      if (!RO.regression.validateSuite(suite).ok) throw new Error('bad');
      runRegressionSuite(suite);
    });
  }
  function exportRegressionReport() {
    if (!state.regressionReport) { toast(t('t.regressionEmpty'), true); return; }
    if (!proFeature('regression')) { toast(t('t.regressionExportLocked'), true); return; }
    if (RO.track) RO.track('export', 'app');
    download('regression-gate-' + state.regressionReport.suiteId + '.json', JSON.stringify(state.regressionReport, null, 2), 'application/json');
    toast(t('t.regressionExported'));
  }

  // ---------- 阶段 3：训练适配器 ----------
  function exportAdapter() {
    if (!state.recoveryPack) { toast(t('t.adapterEmpty'), true); return; }
    if (!proFeature('adapters')) { toast(t('t.adapterLocked'), true); return; }
    try {
      var out = RO.adapters.exportPack(state.recoveryPack, $('adapterSelect').value);
      state.adapterResult = out;
      if (RO.track) RO.track('export', 'app');
      download(out.filename, out.content, out.mime);
      renderAdapterResult();
      toast(t('t.adapterExported'));
    } catch (e) { toast(t('t.adapterFailed'), true); }
  }
  function renderAdapterResult() {
    var box = $('adapterResult'); if (!box) return;
    if (!state.recoveryPack) { box.innerHTML = '<div class="empty-report">' + t('t.adapterEmpty') + '</div>'; return; }
    if (!state.adapterResult) {
      var n = RO.adapters.eligibleSegments(state.recoveryPack).length;
      box.innerHTML = '<div class="adapter-ready"><b>' + n + '</b> ' + t('t.adapterRecords') + ' · ' + (lang === 'zh' ? '已通过恢复包校验' : 'recovery pack validated') + '</div>';
      return;
    }
    var r = state.adapterResult;
    box.innerHTML = '<div class="adapter-ready"><b>' + r.records + '</b> ' + t('t.adapterRecords') + ' · ' + r.skipped + ' ' + t('t.adapterSkipped') +
      ' · ' + t('t.adapterMedia') + ': ' + (r.mediaEmbedded ? 'yes' : 'no') + '<small>' + esc(r.filename) + '</small></div>';
  }

  // ---------- 反馈通道（opt-in / 脱敏 / 零后端） ----------
  function fbCurrentSignal() {
    if (!state.report || !global.RO.feedback) return null;
    return global.RO.feedback.buildSignal(state.report, fbVerdicts, {});
  }
  function openFeedback() {
    if (!state.report) { toast(t('r.pleaseLoad'), true); return; }
    fbVerdicts = {};
    renderFeedback();
    $('fbMask').hidden = false;
  }
  function closeFeedback() { $('fbMask').hidden = true; }
  function renderFeedback() {
    var F = global.RO.feedback;
    if (!F || !state.report) return;
    var metrics = state.report.metrics || [];
    var fired = metrics.filter(function (m) {
      return m.severity === 'critical' || m.severity === 'warning';
    });
    var box = $('fbRules');
    if (!fired.length) {
      box.innerHTML = '<div class="fb-empty">' + t('t.fbEmpty') + '</div>';
    } else {
      box.innerHTML = '';
      fired.forEach(function (m) {
        var rule = (global.RO.rules && global.RO.rules.get(m.id)) || {};
        var code = rule.code || m.id;
        var name = tx(m.name, m.nameEn);
        var row = document.createElement('div');
        row.className = 'fb-rule';
        var v = fbVerdicts[code];
        row.innerHTML = '<span class="fb-rule-code">' + esc(code) + '</span>' +
          '<span class="fb-rule-name">' + esc(name) + '</span>' +
          '<div class="fb-pick">' +
            '<button type="button" data-code="' + code + '" data-verdict="false_positive" class="' + (v === 'false_positive' ? 'fp-on' : '') + '">' + t('t.fbFalsePos') + '</button>' +
            '<button type="button" data-code="' + code + '" data-verdict="useful" class="' + (v === 'useful' ? 'use-on' : '') + '">' + t('t.fbUseful') + '</button>' +
          '</div>';
        row.querySelectorAll('.fb-pick button').forEach(function (b) {
          b.onclick = function () {
            var c = b.getAttribute('data-code'), vv = b.getAttribute('data-verdict');
            fbVerdicts[c] = (fbVerdicts[c] === vv) ? undefined : vv;
            renderFeedback();
          };
        });
        box.appendChild(row);
      });
    }
    // 实时展示将要发送的脱敏信号
    var sig = fbCurrentSignal();
    var json = JSON.stringify(sig, null, 2);
    $('fbPayload').textContent = json;
    var marked = (sig.rules || []).length > 0;
    $('fbIssue').disabled = !marked;
    $('fbMail').disabled = !marked;
    $('fbCopy').disabled = !marked;
  }
  function fbOpenIssue() {
    var sig = fbCurrentSignal();
    if (!sig || !(sig.rules || []).length) { toast(t('t.fbPick'), true); return; }
    var url = global.RO.feedback.issueUrl(sig, lang);
    window.open(url, '_blank', 'noopener');
    toast(t('t.fbOpened'));
    closeFeedback();
  }
  function fbOpenMail() {
    var sig = fbCurrentSignal();
    if (!sig || !(sig.rules || []).length) { toast(t('t.fbPick'), true); return; }
    window.location.href = global.RO.feedback.mailtoUrl(sig, lang);
  }
  function fbCopyJson() {
    var sig = fbCurrentSignal();
    if (!sig || !(sig.rules || []).length) { toast(t('t.fbPick'), true); return; }
    var text = JSON.stringify(sig, null, 2);
    function done() { toast(t('t.fbCopied')); }
    function fallback() {
      try { window.prompt('Copy signal:', text); done(); } catch (e) {}
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
  }

  // ---------- 区块导航：10 个面板的滚动高亮 + 平滑跳转 ----------
  function initSuiteNav() {
    var nav = $('suiteNav'); if (!nav) return;
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
    if (!links.length) return;
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    function setActive(id) {
      var hit = null;
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        a.classList.toggle('active', on);
        if (on) { a.setAttribute('aria-current', 'true'); hit = a; } else a.removeAttribute('aria-current');
      });
      // 窄屏时把当前项滚到导航条中间
      if (hit && nav.scrollWidth > nav.clientWidth + 4 && typeof nav.scrollTo === 'function') {
        var left = hit.offsetLeft - (nav.clientWidth - hit.offsetWidth) / 2;
        try { nav.scrollTo({ left: Math.max(0, left), behavior: 'auto' }); } catch (e) { nav.scrollLeft = Math.max(0, left); }
      }
    }
    var lastId = links[links.length - 1].getAttribute('href').slice(1);
    var docEl = document.documentElement;
    function atBottom() { return global.innerHeight + global.scrollY >= docEl.scrollHeight - 4; }
    if ('IntersectionObserver' in global) {
      var io = new global.IntersectionObserver(function (entries) {
        // 已滚到页面底部时以底部兜底为准，避免末尾短区块把高亮抢回去
        if (atBottom()) return;
        entries.forEach(function (en) { if (en.isIntersecting && byId[en.target.id]) setActive(en.target.id); });
      }, { rootMargin: '-150px 0px -62% 0px', threshold: 0 });
      Object.keys(byId).forEach(function (id) { var el = $(id); if (el) io.observe(el); });
    }
    links.forEach(function (a) {
      a.onclick = function (e) {
        var id = a.getAttribute('href').slice(1), target = $(id);
        if (!target) return;
        e.preventDefault();
        var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (target.scrollIntoView) target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        if (global.history && global.history.replaceState) global.history.replaceState(null, '', '#' + id);
        setActive(id);
      };
    });
    // 滚到页面底部时末尾区块很短，观察器可能命中不到：直接高亮最后一项
    var ticking = false;
    global.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      (global.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); })(function () {
        ticking = false;
        if (atBottom()) setActive(lastId);
      });
    }, { passive: true });
    var initial = (location.hash || '').slice(1);
    setActive(byId[initial] ? initial : 'checkSection');
  }

  // ---------- 事件绑定 ----------
  function bind() {
    $('btnSample').onclick = function () { if (RO.track) RO.track("load_demo", "app"); loadDemo(); };
    // 选择文件后清空 input.value：同一个文件改完再导入一次也能触发 change
    $('fileInput').onchange = function (e) { handleFiles(e.target.files); e.target.value = ''; };
    $('btnPlay').onclick = function () { if (!state.engine) return; state.engine.toggle(); $('btnPlay').textContent = state.engine.playing ? '❚❚' : '▶'; };
    $('btnPrev').onclick = function () { state.engine && state.engine.step(-1); };
    $('btnNext').onclick = function () { state.engine && state.engine.step(1); };
    $('selSpeed').onchange = function (e) { if (state.engine) state.engine.speed = parseFloat(e.target.value); };
    $('btnExport').onclick = exportReport;
    $('btnSign').onclick = signedExport;
    if ($('epThresh')) $('epThresh').oninput = onEpThreshold;
    if ($('btnCleanExport')) $('btnCleanExport').onclick = exportCleanSet;
    if ($('btnImportBench') && $('benchFile')) {
      $('btnImportBench').onclick = function () { $('benchFile').click(); };
      $('benchFile').onchange = function (e) { if (e.target.files.length) importBenchmark(e.target.files[0]); e.target.value = ''; };
    }
    if ($('btnSimClear')) $('btnSimClear').onclick = renderSimClusters;
    if ($('btnPolicyDemo')) $('btnPolicyDemo').onclick = runPolicyDemo;
    if ($('btnPolicyPaste')) $('btnPolicyPaste').onclick = togglePolicyPaste;
    if ($('btnPPCompare')) $('btnPPCompare').onclick = comparePasted;
    var exBtns = document.querySelectorAll('.pp-ex');
    for (var ei = 0; ei < exBtns.length; ei++) {
      exBtns[ei].onclick = function () { loadPolicyExample(this.getAttribute('data-ex')); };
    }
    if ($('btnPolicyImport') && $('policyFile')) {
      $('btnPolicyImport').onclick = function () { $('policyFile').click(); };
      $('policyFile').onchange = function (e) { if (e.target.files.length) importPolicy(e.target.files[0]); e.target.value = ''; };
    }
    $('btnPack').onclick = loadRulePack;
    $('btnExportMcap').onclick = exportMcap;
    $('btnRecoverDemo').onclick = recoverDemo;
    $('btnCrcCheck').onclick = crcCheck;
    $('btnBatchRun').onclick = runBatch;
    $('btnBatchContract').onclick = dlContract;
    $('btnBatchCI').onclick = dlCI;
    $('btnRules').onclick = toggleRules;
    $('btnShare').onclick = shareReport;
    $('btnFeedback').onclick = openFeedback;
    $('fbClose').onclick = closeFeedback;
    $('fbIssue').onclick = fbOpenIssue;
    $('fbMail').onclick = fbOpenMail;
    $('fbCopy').onclick = fbCopyJson;
    $('fbMask').onclick = function (e) { if (e.target === $('fbMask')) closeFeedback(); };
    $('btnCleanBase').onclick = loadCleanBaseline;
    $('btnSetBase').onclick = setCurrentAsBaseline;
    $('btnCompare').onclick = runCompare;
    $('btnFleetDemo').onclick = function () { if (RO.track) RO.track('gate_fleet_demo', 'app'); runFleetSuite(RO.fleetGate.demo()); };
    $('btnImportFleet').onclick = function () { $('fleetFile').click(); };
    $('fleetFile').onchange = function (e) { if (e.target.files.length) importFleetSuite(e.target.files[0]); e.target.value = ''; };
    $('btnExportFleet').onclick = exportFleetReport;
    $('btnChangeoverDemo').onclick = function () { if (RO.track) RO.track('gate_changeover_demo', 'app'); runChangeoverSuite(RO.changeoverGate.demo()); };
    $('btnImportChangeover').onclick = function () { $('changeoverFile').click(); };
    $('changeoverFile').onchange = function (e) { if (e.target.files.length) importChangeoverSuite(e.target.files[0]); e.target.value = ''; };
    $('btnExportChangeover').onclick = exportChangeoverReport;
    $('btnEvalDemo').onclick = function () { if (RO.track) RO.track('gate_eval_demo', 'app'); runEvalAudit(RO.evalAudit.demo()); };
    $('btnImportEval').onclick = function () { $('evalFile').click(); };
    $('evalFile').onchange = function (e) { if (e.target.files.length) importEvalSubmission(e.target.files[0]); e.target.value = ''; };
    $('btnExportEval').onclick = exportEvalReport;
    $('btnIntegrityDemo').onclick = function () { if (RO.track) RO.track('gate_integrity_demo', 'app'); runIntegrity(RO.releaseIntegrity.demo()); };
    $('btnImportIntegrity').onclick = function () { $('integrityFile').click(); };
    $('integrityFile').onchange = function (e) { if (e.target.files.length) importIntegritySubmission(e.target.files[0]); e.target.value = ''; };
    $('btnExportIntegrity').onclick = exportIntegrityReport;
    $('btnBudgetDemo').onclick = function () { if (RO.track) RO.track('gate_budget_demo', 'app'); runBudgetSuite(RO.fleetGate.budgetDemo()); };
    $('btnImportBudget').onclick = function () { $('budgetFile').click(); };
    $('budgetFile').onchange = function (e) { if (e.target.files.length) importBudgetSuite(e.target.files[0]); e.target.value = ''; };
    $('btnExportBudget').onclick = exportBudgetReport;
    $('btnBuildRecovery').onclick = buildRecoveryPack;
    $('btnImportLabels').onclick = function () { $('recoveryLabelsFile').click(); };
    $('recoveryLabelsFile').onchange = function (e) { if (e.target.files.length) importRecoveryLabels(e.target.files[0]); e.target.value = ''; };
    $('btnExportRecovery').onclick = exportRecoveryPack;
    $('btnRegressionDemo').onclick = function () { runRegressionSuite(RO.regression.demo()); };
    $('btnImportRegression').onclick = function () { $('regressionFile').click(); };
    $('regressionFile').onchange = function (e) { if (e.target.files.length) importRegressionSuite(e.target.files[0]); e.target.value = ''; };
    $('btnExportRegression').onclick = exportRegressionReport;
    $('btnExportAdapter').onclick = exportAdapter;
    $('adapterSelect').onchange = renderAdapterResult;
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('fbMask').hidden) closeFeedback(); });
    window.addEventListener('hashchange', function () { loadFromHash(); });
    window.addEventListener('dragover', function (e) { e.preventDefault(); });
    window.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files); });
  }
  function init() {
    bind(); initWasm(); initSuiteNav(); applyLang();
    // 语言切换统一由 lang.js 的下拉框派发事件驱动
    document.addEventListener('robotpulse:langchange', function (e) {
      var next = e.detail && e.detail.lang;
      if (next && next !== lang) { lang = next; applyLang(); applyEntitlement(); if (state.ds) { renderEpisodes(); renderBenchmark(); } if (state.policyResult) renderPolicy(state.policyResult); }
    });
    // 若从分享链接打开则只读展示，否则载入演示数据
    if (!loadFromHash()) loadDemo();
    // 首页/落地页 CTA 使用 #fleetSection / #changeoverSection；等待演示渲染完成后显式定位，避免浏览器锚点被动态布局覆盖。
    if (location.hash === '#fleetSection' || location.hash === '#changeoverSection' || location.hash === '#evalAuditSection' || location.hash === '#integritySection' || location.hash === '#budgetSection') {
      requestAnimationFrame(function () {
        var target = $(location.hash.slice(1));
        if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'auto', block: 'start' });
      });
    }
  }
  // 权益刷新由独立事件驱动，避免被 init 中的其他异常阻断
  document.addEventListener('robotpulse:entitlement', function () { applyEntitlement(); });
  function kickEntitlement() { if (global.RO.ent) global.RO.ent.load(); else applyEntitlement(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kickEntitlement);
  else kickEntitlement();

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  global.RO_live = { state: state, loadDemo: loadDemo, applyEntitlement: applyEntitlement, setLang: function (l) {
    if (global.RobotPulseLang) global.RobotPulseLang.set(l); else { lang = l; applyLang(); }
  } };
})(typeof window !== 'undefined' ? window : globalThis);