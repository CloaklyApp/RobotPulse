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
      'title.index': 'RobotPulse — Integration handoff acceptance sheet',
      'title.sample': 'Sample handoff acceptance report — RobotPulse',
      'title.privacy': 'Privacy Policy — RobotPulse',
      'title.terms': 'Terms of Service — RobotPulse',
      'title.refund': 'Refund Policy — RobotPulse',
      'title.success': 'Thank you — RobotPulse',
      'meta.desc': 'Paste two lines of rollout numbers — successes per hour, intervention rate and critical failures — and get a PASS / REVIEW / BLOCK CI verdict for integration handoff sign-off. Browser-local, zero upload.',
      'lang.toggle': '中文',

      'nav.live': 'Release gate', 'nav.gates': 'Gate suite',
      'demo.kicker': 'LIVE DEMO · 4 ROBOTS · 80 ROLLOUTS',
      'demo.title': 'The average looked fine. The gate said BLOCK.',
      'demo.sub': 'Baseline and candidate both score 92.5%. But handover starts dropping objects — a required task hits a critical failure. Run the demo to see robot-level evidence turn into a CI verdict. Nothing is uploaded.',
      'demo.btn': 'Open the release gate →',
      'demo.b1': 'Zero upload', 'demo.b2': 'Runs locally', 'demo.b3': 'CI verdict',
      'loop.kicker': 'RELEASE WORKFLOW',
      'loop.title': 'From pasted numbers to a signed handoff',
      'loop.sub': 'Built for robot teams that need evidence before shipping — not another dashboard to watch after something breaks.',
      'loop.1t': 'Import the fleet suite', 'loop.1d': 'Bring baseline and candidate rollouts, grouped by robot, task and policy manifest.',
      'loop.2t': 'Inspect the evidence', 'loop.2d': 'Compare paired robot-level success, intervention and duration changes with 95% confidence intervals.',
      'loop.3t': 'Gate the release', 'loop.3d': 'Export PASS / REVIEW / BLOCK with a CI exit code. Critical failures block even when the average holds.',
      'suite.kicker': 'THE GATE SUITE', 'suite.title': 'Five gates behind one sign-off',
      'suite.sub': 'Use the acceptance sheet for a quick verdict, then back it with paired per-robot statistics, changeover checks, evidence audit, release integrity and budget gates — all local, all returning CI exit codes 0 / 2 / 1.',
      'suite.open': 'Open the gate →',
      'suite.1t': 'Fleet release gate', 'suite.1d': 'Paired per-robot success, 95% confidence intervals, effect size and a critical-failure override — plus optional cost per success.', 'suite.1v': 'PASS / REVIEW / BLOCK',
      'suite.2t': 'Changeover gate', 'suite.2d': 'Line changeovers for Code-as-Policy skill programs: station-paired steps, first-pass yield and a critical-step override.', 'suite.2v': 'PASS / REVIEW / BLOCK',
      'suite.3t': 'Evaluation evidence audit', 'suite.3d': 'Vendor claims vs submitted logs: longest unbroken block, duplicate fingerprints, telemetry consistency, holdout coverage, claim mismatch.', 'suite.3v': 'ACCEPT / REVIEW / REJECT',
      'suite.4t': 'Release integrity', 'suite.4d': 'Re-run a frozen regression ledger, then re-score the best of K trials at α/K — with holdout contamination, reuse and divergence checks.', 'suite.4v': 'PASS / REVIEW / BLOCK',
      'suite.5t': 'Budget & marginal cost', 'suite.5d': 'Hard caps on candidate spend, cost per success, marginal $ per +1pp, and a flag when you paid more for the same score.', 'suite.5v': 'PASS / REVIEW / BLOCK',
      'cmp.kicker': 'POSITIONING',
      'cmp.title': 'We grade the handoff, not the dataset',
      'cmp.sub': 'Local open-source tools parse, clean and export MCAP / LeRobot recordings. RobotPulse takes the numbers at handoff and turns them into a signable CI verdict. Complementary, not a replacement.',
      'cmp.h': 'Capability', 'cmp.h1': 'RobotPulse', 'cmp.h2': 'Local data tools',
      'cmp.r1': 'Primary job', 'cmp.r1a': 'Acceptance gate: throughput, intervention, critical failures', 'cmp.r1b': 'Parse, clean and export datasets',
      'cmp.r2': 'Input', 'cmp.r2a': 'Two lines of numbers or a gate JSON', 'cmp.r2b': 'MCAP / ROS bag / LeRobot directories',
      'cmp.r3': 'Time to first verdict', 'cmp.r3a': 'Seconds, no install', 'cmp.r3b': 'Install Python, run a CLI',
      'cmp.r4': 'Decision', 'cmp.r4a': 'PASS / REVIEW / BLOCK + CI 0 / 2 / 1', 'cmp.r4b': 'Quality report / clean dataset',
      'cmp.r5': 'Where it runs', 'cmp.r5a': 'Browser, zero upload', 'cmp.r5b': 'Local workstation, zero upload',
      'cmp.r6': 'Relationship', 'cmp.r6a': 'Signs off at delivery time', 'cmp.r6b': 'Prepares the data and evidence',
      'cmp.note': 'Use a local data tool to get clean numbers; use RobotPulse to decide whether those numbers are allowed to be signed off.',

      'nav.features': 'Features', 'nav.how': 'How it works', 'nav.pricing': 'Pricing',
      'nav.faq': 'FAQ', 'nav.getstarted': 'Get started', 'nav.account': 'Account',
      'nav.home': 'Home', 'nav.terms': 'Terms', 'nav.refund': 'Refund', 'nav.privacy': 'Privacy',

      'hero.eyebrow': 'Integration handoff acceptance sheet',
      'hero.h1': 'Sign the handoff.<br>Or block it.<br><span class="grad">With numbers, not vibes.</span>',
      'hero.lead': 'Paste two lines of rollout numbers — success rate, successes per hour and manual intervention — plus any critical failure. Get a PASS / REVIEW / BLOCK verdict with a CI exit code on the spot, then generate a signable acceptance report (HTML + CSV) for the handoff meeting. Browser-local, zero upload.',
      'hero.cta1': 'Paste numbers →', 'hero.cta2': 'See the five gates',
      'hero.note1': 'Successes per hour', 'hero.note2': 'Intervention rate', 'hero.note3': 'Critical-failure veto', 'hero.note4': 'Signable report',

      'acc.title': 'Handoff acceptance sheet', 'acc.local': '● local · zero upload',
      'acc.baseline': 'Baseline', 'acc.candidate': 'Candidate',
      'acc.ph': '92.5%, 24.86/h, 2%',
      'acc.critical': 'New critical failure (dropped_object)',
      'acc.veto': 'BLOCK — critical regression',
      'acc.block': 'BLOCK — acceptance failed',
      'acc.vetoReason': 'Critical failure overrides averages — do not sign off',
      'acc.why.new_critical_failure': 'Critical failure overrides averages — do not sign off',
      'acc.why.throughput_regression': 'Successes per hour dropped beyond the allowed margin',
      'acc.why.success_regression': 'Success rate dropped beyond the allowed margin',
      'acc.why.intervention_regression': 'Manual intervention increased beyond the allowed margin',
      'acc.why.marginal_regression': 'Small regression inside tolerance — review before sign-off',
      'acc.why.insufficient_evidence': 'Incomplete or invalid numbers — evidence insufficient',
      'acc.pass': 'PASS — cleared for sign-off',
      'acc.passReason': 'Throughput, intervention and critical checks all pass',
      'acc.review': 'REVIEW — evidence insufficient',
      'acc.reviewReason': 'Incomplete or invalid numbers — evidence insufficient',
      'acc.marginal': 'REVIEW — marginal regression',
      'acc.marginalReason': 'Small regression inside tolerance — review before sign-off',
      'acc.m1': 'Success rate Δ', 'acc.m2': 'Successes / hour Δ', 'acc.m3': 'Intervention Δ', 'acc.m4': 'Sign-off',
      'acc.signed': 'Cleared', 'acc.blocked': 'Blocked', 'acc.reviewSign': 'Review',
      'acc.hint': 'Order: success %, successes/hour, intervention %', 'acc.open': 'Full gate suite →',
      'acc.extraTitle': 'Station details (optional, for the report)',
      'acc.fStation': 'Station', 'acc.phStation': 'Line 2 · bin picking',
      'acc.fClaimed': 'Claimed successes/h', 'acc.fCycles': 'Observed cycles',
      'acc.fAtt': 'Deviation attribution', 'acc.fDecision': 'Decision',
      'acc.att.undetermined': 'Not determined', 'acc.att.equipment': 'Equipment capability',
      'acc.att.conditions': 'Conditions & material', 'acc.att.management': 'Management & scheduling',
      'acc.dec.auto': 'Follow gate verdict', 'acc.dec.replicate': 'Replicate to next station',
      'acc.dec.relocate': 'Move to another station', 'acc.dec.return': 'Return / do not renew',
      'acc.genReport': 'Generate signable report →',
      'acc.reportNote': 'HTML + CSV · local SHA-256 · zero upload',
      'acc.reportSigned': 'Signed & downloaded · SHA-256',
      'acc.reportLocal': 'Downloaded (unsigned local digest) · SHA-256',
      'acc.sample': 'Sample report',

      'mock.analyzed': '● release evidence', 'mock.score': 'EXIT',
      'mock.grade': 'BLOCK — critical regression', 'mock.desc': '4 robots · 80 rollouts · evidence sufficient',
      'mock.i1n': 'Baseline success', 'mock.i1v': '92.5%',
      'mock.i2n': 'Candidate success', 'mock.i2v': '92.5%',
      'mock.i3n': 'Critical failure', 'mock.i3v': 'dropped_object',
      'mock.i4n': 'Required task', 'mock.i4v': 'handover',
      'mock.i5n': 'CI exit code', 'mock.i5v': '1 · BLOCK',

      'feat.kicker': 'Built for the release decision', 'feat.title': 'Average success is not enough',
      'feat.sub': 'A fleet can look healthy overall while a required task starts failing. RobotPulse shows the robot-level evidence behind the verdict.',
      'feat.1t': 'Robot-level release evidence', 'feat.1d': 'Pair baseline and candidate runs by robot, then weight robots equally so one busy machine cannot dominate the result.',
      'feat.2t': 'Confidence, not false precision', 'feat.2d': 'See 95% confidence intervals, paired effect sizes and an explicit evidence-sufficient state before you decide.',
      'feat.3t': 'Critical failures override averages', 'feat.3d': 'A new critical failure on a required task produces BLOCK — even when overall success rate stays at 92.5%.',
      'feat.4t': 'Zero upload, auditable core', 'feat.4d': 'Parsing, statistics and reports run locally in your browser. Raw rollout data never touches a server, and the core is open source.',

      'how.kicker': 'How it works', 'how.title': 'From fleet rollouts to verdict in four steps',
      'how.1t': 'Import rollouts', 'how.1d': 'Load a multi-robot suite with baseline and candidate runs plus policy manifests.',
      'how.2t': 'Review the evidence', 'how.2d': 'Inspect paired robot statistics, confidence intervals, effect sizes and required-task changes.',
      'how.3t': 'Resolve critical failures', 'how.3d': 'See exactly which task triggered BLOCK and inspect the per-robot strata behind it.',
      'how.4t': 'Export the gate result', 'how.4d': 'Download a CI-ready JSON report with PASS / REVIEW / BLOCK and exit code 0 / 2 / 1.',

      'price.kicker': 'Pricing', 'price.title': 'Sign the handoff, not another dashboard.',
      'price.sub': 'Free: paste two lines and get an instant verdict. Pro: generate a signable acceptance report for each station handoff (about ¥990 per report in value) with methodology page, raw CSV and verifiable digest — zero upload. Team: shared baselines across projects.',
      'price.open': '<strong>Open core, clear upgrade path.</strong> The local engine and base rules are open source. All five gate demos are free. Pro turns a verdict into a signable acceptance report (HTML + CSV + methodology + deviation attribution + SHA-256 / server signature) and unlocks export for all five gates (fleet, changeover, evidence audit, release integrity, budget), recovery packs and training adapters. Team adds shared baselines and project thresholds. Enterprise deployment options are on the roadmap.',
      'plan.free.desc': 'Check a log before you commit to the pipeline.', 'plan.free.per': 'forever · open source',
      'plan.pro.desc': 'For integrators settling a station handoff.', 'plan.pro.per': 'billed monthly · cancel anytime', 'plan.pro.pop': 'SIGNABLE REPORT',
      'cycle.monthly': 'Monthly', 'cycle.yearly': 'Yearly', 'cycle.save': '−57%',
      'plan.pro.perMonthly': 'billed monthly · cancel anytime', 'plan.pro.perYearly': '$8.25/mo, billed $99 yearly · save 57%',
      'plan.team.desc': 'For teams aligning on one release standard.', 'plan.team.per': '10 seats · shared baselines',
      'plan.ent.desc': 'For custom deployment and procurement.', 'plan.ent.price': 'Roadmap', 'plan.ent.per': 'contact us to scope your needs',
      'plan.free.f1': 'Local MCAP structure & integrity check', 'plan.free.f2': 'Base diagnostics and replay',
      'plan.free.f3': 'All five gate demos (fleet, changeover, evidence audit, integrity, budget)', 'plan.free.f4': 'Local JSON health report',
      'plan.pro.f1': 'Signable acceptance reports (HTML + CSV + methodology)', 'plan.pro.f2': 'Everything in Free',
      'plan.pro.f3': 'Batch analysis (up to 50 files)', 'plan.pro.f4': 'Signed & verifiable reports',
      'plan.pro.f5': 'Recovery packs & training adapters',
      'plan.team.f1': 'Everything in Pro', 'plan.team.f2': 'Shared release baselines',
      'plan.team.f3': '10 seats', 'plan.team.f4': 'Custom thresholds per project',
      'plan.team.f5': 'Shared CI gate workflow', 'plan.team.f6': 'Priority support',
      'plan.ent.f1': 'Everything in Team', 'plan.ent.f2': 'Custom deployment scoping',
      'plan.ent.f3': 'On-prem / VPC (roadmap)', 'plan.ent.f4': 'SSO & audit logs (roadmap)', 'plan.ent.f5': 'Custom loaders & SLA (roadmap)',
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

      'cta.title': 'Your handoff needs a number, not a feeling.', 'cta.sub': 'Paste baseline and candidate numbers on the page above, or open the full gate suite for paired per-robot evidence.', 'cta.btn': 'Back to the acceptance sheet →',

      'foot.tag': 'Built for robot data teams.',
      'foot.privacy': 'Privacy', 'foot.terms': 'Terms', 'foot.refund': 'Refund', 'foot.contact': 'Contact', 'foot.changeover': 'Changeover gate', 'foot.evalaudit': 'Evidence audit', 'foot.integrity': 'Release integrity', 'foot.budget': 'Budget gate',
      'foot.local': 'Data never leaves your device',
      'sample.h1': 'What a signable handoff looks like.',
      'sample.lead': 'Generated locally by the same engine as the homepage acceptance sheet: methodology page, raw CSV, deviation attribution, decision sign-off and verifiable SHA-256. The numbers below are cited from public reports for illustration — not an on-site measurement.',
      'sample.try': 'Generate your own →', 'sample.dlHtml': 'Download sample HTML', 'sample.dlCsv': 'Download sample CSV',

      // changeover landing page
      'title.changeover': 'Changeover release gate for line skill programs — RobotPulse',
      'nav.changeover': 'Changeover gate',
      'co.eyebrow': 'Changeover Release Gate · Code-as-Policy',
      'co.h1': 'A new skill program should not start its first shift unproven.',
      'co.lead': 'Changeover windows are short, and nobody wants to recollect and retrain for every product variant. RobotPulse compares the previous and candidate skill programs from recorded trial runs — pairing each process step across stations and fixtures — and returns a CI-ready release verdict before the line switches over.',
      'co.cta1': 'Run the changeover demo →', 'co.cta2': 'View suite JSON example',
      'co.note1': '3 stations · 3 steps demo', 'co.note2': 'Station-paired · 95% CI', 'co.note3': 'Zero upload',
      'co.who': 'For line integrators and automation teams in 3C, auto parts and semiconductor assembly that change over often and cannot recollect for every variant.',
      'co.mock.head': '● changeover gate', 'co.mock.verdict': 'BLOCK', 'co.mock.vsub': 'critical step regression',
      'co.mock.base': 'Baseline success', 'co.mock.cand': 'Candidate success',
      'co.mock.fp': 'First-pass yield', 'co.mock.crit': 'Critical step', 'co.mock.critv': 'step_skipped',
      'co.mock.exit': 'CI exit code', 'co.mock.exitv': '1 · BLOCK',
      'co.mock.meta': '3 stations · 3 steps · 90 runs',
      'co.why.kicker': 'The changeover problem', 'co.why.title': 'Three things make changeovers risky',
      'co.why.1t': 'The window is minutes, not days', 'co.why.1d': 'Every trial run happens under time pressure. Re-collecting and re-training for each product variant rarely fits inside the changeover window.',
      'co.why.2t': 'The average hides a skipped step', 'co.why.2d': 'Overall success can look flat while one required check — torque verification, insertion, in-position sensing — starts being skipped on some stations.',
      'co.why.3t': 'Evidence has to travel to CI', 'co.why.3d': 'A PASS / REVIEW / BLOCK verdict with an exit code and step-level reasons can gate a changeover the same way it gates a policy release.',
      'co.how.kicker': 'How the gate works', 'co.how.title': 'From trial runs to a changeover decision',
      'co.how.sub': 'The same statistical engine as the Fleet Release Gate, re-labelled for stations and process steps.',
      'co.how.1t': 'Write the skill program manifest', 'co.how.1d': 'Record baseline and candidate versions, program hash, fixture hash and config hash. Steps are the required process checks; stations are the strata.',
      'co.how.2t': 'Record trial outcomes per station', 'co.how.2d': 'Each run carries success, duration, retries, interventions and failure type. Retries and interventions reduce first-pass yield even when the run eventually succeeds.',
      'co.how.3t': 'Gate the changeover', 'co.how.3d': 'Steps are paired across stations with equal station weighting and 95% Student-t intervals. A new critical failure blocks even when the overall average holds.',
      'co.checks.kicker': 'What it checks', 'co.checks.title': 'Release criteria, not a dashboard',
      'co.checks.1t': 'Required steps are blockers', 'co.checks.1d': 'A new critical failure type — step_skipped, collision, retry_exceeded — on a required step produces BLOCK, regardless of the average.',
      'co.checks.2t': 'Stations are the unit of evidence', 'co.checks.2d': 'Runs are summarised per station and fixture, then paired. Stations are weighted equally so one busy station cannot dominate.',
      'co.checks.3t': 'First-pass yield is reported', 'co.checks.3d': 'Success with zero retries and zero interventions. A retry can leave success flat while first-pass yield falls.',
      'co.checks.4t': 'Insufficient evidence says so', 'co.checks.4d': 'Fewer than 3 paired stations or fewer than 3 runs per station returns REVIEW with CI exit 2 — never a silent pass.',
      'co.demo.kicker': 'BUILT-IN DEMO · 3 STATIONS · 3 STEPS',
      'co.demo.title': 'The average barely moved. The gate said BLOCK.',
      'co.demo.desc': 'Baseline success is 98.3% and candidate success is 97.5% — less than one point apart. But verify-torque starts skipping its check on one station: a new critical failure on a required step. First-pass yield also drops 3.3 points because of an added retry. Verdict: BLOCK, CI exit 1.',
      'co.scope.kicker': 'What it is not', 'co.scope.title': 'Honest boundaries',
      'co.scope.1': '<strong>Not a skill-program editor or runtime.</strong> RobotPulse does not generate code, execute programs, talk to a PLC or control the line.',
      'co.scope.2': '<strong>Not an automatic data collector.</strong> You import recorded trial outcomes as JSON. The file stays in your browser and is never uploaded.',
      'co.scope.3': '<strong>Not proof of equivalence.</strong> PASS means no configured gate was crossed on this suite; it is evidence for a decision, not a guarantee.',
      'co.cta.title': 'Before the next changeover, get a verdict.',
      'co.cta.sub': 'Run the built-in 3-station demo in your browser — no signup — or import your own changeover suite JSON.',
      'co.cta.btn': 'Open the changeover gate →',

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
      'title.index': 'RobotPulse — 集成商交付验收单',
      'title.sample': '交付验收报告示例 — RobotPulse',
      'title.privacy': '隐私政策 — RobotPulse',
      'title.terms': '服务条款 — RobotPulse',
      'title.refund': '退款政策 — RobotPulse',
      'title.success': '订阅成功 — RobotPulse',
      'meta.desc': '粘贴两行试跑数字——每小时成功次数、人工干预率与关键失败——当场给出可用于交付签字的 PASS / REVIEW / BLOCK 与 CI 退出码。浏览器本地运行，零上传。',
      'lang.toggle': 'EN',

      'nav.live': '发布门禁', 'nav.gates': '门禁套件',
      'demo.kicker': '在线演示 · 4 台机器人 · 80 次 rollout',
      'demo.title': '平均成功率没降，门禁却说了 BLOCK。',
      'demo.sub': '基线版和候选版都是 92.5%。但 handover 开始掉物体——一个必需任务触发了关键失败。运行演示，看机器人级证据如何变成 CI 判定。什么都不上传。',
      'demo.btn': '打开发布门禁 →',
      'demo.b1': '零上传', 'demo.b2': '本地运行', 'demo.b3': 'CI 判定',
      'loop.kicker': '发布工作流',
      'loop.title': '从粘贴数字到可签字的验收单',
      'loop.sub': '为需要在发版前拿到证据的机器人团队而做，而不是再给你一个出事后再看的仪表盘。',
      'loop.1t': '导入机队套件', 'loop.1d': '载入基线与候选 rollout，按机器人、任务和策略清单组织。',
      'loop.2t': '检查证据', 'loop.2d': '按机器人配对比较成功率、干预率和耗时，并查看 95% 置信区间。',
      'loop.3t': '执行发布门禁', 'loop.3d': '导出 PASS / REVIEW / BLOCK 与 CI 退出码；关键失败可以直接阻断发布。',
      'suite.kicker': '五道门禁', 'suite.title': '一张验收单背后的五道门禁',
      'suite.sub': '先用首屏验收单当场判定，再用逐机器人配对统计、换产门禁、证据核查、发布完整性和预算与边际成本把结论坐实——全部本地运行，统一返回 CI 退出码 0 / 2 / 1。',
      'suite.open': '打开门禁 →',
      'suite.1t': '机队发布门禁', 'suite.1d': '逐机器人配对成功率、95% 置信区间、效应量与关键失败一票否决，可选追加单位成功成本。', 'suite.1v': 'PASS / REVIEW / BLOCK',
      'suite.2t': '换产回归门禁', 'suite.2d': '面向 Code-as-Policy 技能程序的产线换产：工位配对工艺步骤、首件通过率与关键步骤一票否决。', 'suite.2v': 'PASS / REVIEW / BLOCK',
      'suite.3t': '评测验收证据核查', 'suite.3d': '厂商宣称对照提交日志：最长不中断片段、重复动作指纹、遥测自洽、隐藏任务覆盖与宣称偏差。', 'suite.3v': 'ACCEPT / REVIEW / REJECT',
      'suite.4t': '发布完整性', 'suite.4d': '重跑冻结的历史回归台账，再按「K 个搜索变体里挑最优」以 α/K 重算显著性，外加留出集污染、复用与落差检查。', 'suite.4v': 'PASS / REVIEW / BLOCK',
      'suite.5t': '预算与边际成本', 'suite.5d': '候选花费硬上限、单位成功成本、每 +1pp 的边际成本，以及「分数没涨却更贵」的无效花费标记。', 'suite.5v': 'PASS / REVIEW / BLOCK',
      'cmp.kicker': '定位',
      'cmp.title': '我们验收交付，不清洗数据集',
      'cmp.sub': '本地开源工具负责解析、清洗和导出 MCAP / LeRobot 录制；RobotPulse 接过交付时手上的数字，把它判成可签字的 CI 结论。互补，而不是替代。',
      'cmp.h': '能力', 'cmp.h1': 'RobotPulse', 'cmp.h2': '本地数据工具',
      'cmp.r1': '核心职责', 'cmp.r1a': '交付验收：节拍、干预率、关键失败', 'cmp.r1b': '解析、清洗、导出数据集',
      'cmp.r2': '输入', 'cmp.r2a': '两行数字或一份门禁 JSON', 'cmp.r2b': 'MCAP / ROS bag / LeRobot 目录',
      'cmp.r3': '首次判定耗时', 'cmp.r3a': '几秒钟，免安装', 'cmp.r3b': '装 Python、跑命令行',
      'cmp.r4': '输出', 'cmp.r4a': 'PASS / REVIEW / BLOCK + CI 0 / 2 / 1', 'cmp.r4b': '质检报告 / 干净数据集',
      'cmp.r5': '运行位置', 'cmp.r5a': '浏览器 · 零上传', 'cmp.r5b': '本地工作站 · 零上传',
      'cmp.r6': '关系', 'cmp.r6a': '交付时用来签字', 'cmp.r6b': '交付前准备数据与证据',
      'cmp.note': '先用本地数据工具拿到可信数字，再用 RobotPulse 决定这些数字能不能签字放行。',

      'nav.features': '功能', 'nav.how': '使用流程', 'nav.pricing': '定价',
      'nav.faq': '常见问题', 'nav.getstarted': '开始使用', 'nav.account': '账户',
      'nav.home': '首页', 'nav.terms': '服务条款', 'nav.refund': '退款', 'nav.privacy': '隐私',

      'hero.eyebrow': '集成商交付验收单',
      'hero.h1': '按数字签字。<br>或按数字拦下。<br><span class="grad">不靠感觉验收。</span>',
      'hero.lead': '粘贴两行试跑数字——成功率、每小时成功次数、人工干预率——再勾上关键失败，当场给出 PASS / REVIEW / BLOCK 与 CI 退出码。浏览器本地运行，零上传。',
      'hero.cta1': '粘贴数字，立即判定 →', 'hero.cta2': '看五道门禁',
      'hero.note1': '每小时成功次数', 'hero.note2': '人工干预率', 'hero.note3': '关键失败一票否决', 'hero.note4': '可签字报告',

      'acc.title': '交付验收单', 'acc.local': '● 本地 · 零上传',
      'acc.baseline': '基线 Baseline', 'acc.candidate': '候选 Candidate',
      'acc.ph': '92.5%, 24.86/h, 2%',
      'acc.critical': '出现新的关键失败（dropped_object）',
      'acc.veto': 'BLOCK — 关键回归',
      'acc.block': 'BLOCK — 验收不通过',
      'acc.vetoReason': '关键失败一票否决——不得签字放行',
      'acc.why.new_critical_failure': '关键失败一票否决——不得签字放行',
      'acc.why.throughput_regression': '每小时成功次数下降超出允许范围',
      'acc.why.success_regression': '成功率下降超出允许范围',
      'acc.why.intervention_regression': '人工干预率上升超出允许范围',
      'acc.why.marginal_regression': '波动在容差内——签字前需人工复核',
      'acc.why.insufficient_evidence': '数字不完整或格式有误——证据不足',
      'acc.pass': 'PASS — 可签字放行',
      'acc.passReason': '节拍、干预率与关键失败检查全部通过',
      'acc.review': 'REVIEW — 证据不足',
      'acc.reviewReason': '数字不完整或格式有误——证据不足',
      'acc.marginal': 'REVIEW — 小幅回归',
      'acc.marginalReason': '波动在容差内——签字前需人工复核',
      'acc.m1': '成功率 Δ', 'acc.m2': '每小时成功次数 Δ', 'acc.m3': '干预率 Δ', 'acc.m4': '签字结论',
      'acc.signed': '可放行', 'acc.blocked': '已拦下', 'acc.reviewSign': '需复核',
      'acc.hint': '顺序：成功率 %, 每小时成功次数, 干预率 %', 'acc.open': '完整门禁套件 →',
      'acc.extraTitle': '工位信息（可选，写入报告）',
      'acc.fStation': '工位', 'acc.phStation': '2 号线 · 料箱抓取',
      'acc.fClaimed': '厂商标称成功次数/h', 'acc.fCycles': '观测周期数',
      'acc.fAtt': '偏差归因', 'acc.fDecision': '结论',
      'acc.att.undetermined': '未判定', 'acc.att.equipment': '设备能力',
      'acc.att.conditions': '工况与物料', 'acc.att.management': '管理与排产',
      'acc.dec.auto': '按门禁判定执行', 'acc.dec.replicate': '复制到下一工位',
      'acc.dec.relocate': '调整至其他工位', 'acc.dec.return': '退货 / 不续约',
      'acc.genReport': '生成可签字验收报告 →',
      'acc.reportNote': 'HTML + CSV · 本地 SHA-256 · 零上传',
      'acc.reportSigned': '已签名并下载 · SHA-256',
      'acc.reportLocal': '已下载（本地摘要，未签名）· SHA-256',
      'acc.sample': '示例报告',

      'mock.analyzed': '● 发布证据', 'mock.score': '退出',
      'mock.grade': 'BLOCK — 关键回归', 'mock.desc': '4 台机器人 · 80 次 rollout · 证据充分',
      'mock.i1n': '基线成功率', 'mock.i1v': '92.5%',
      'mock.i2n': '候选成功率', 'mock.i2v': '92.5%',
      'mock.i3n': '关键失败', 'mock.i3v': 'dropped_object',
      'mock.i4n': '必需任务', 'mock.i4v': 'handover',
      'mock.i5n': 'CI 退出码', 'mock.i5v': '1 · BLOCK',

      'feat.kicker': '为发布决定而做', 'feat.title': '平均成功率远远不够',
      'feat.sub': '机队整体可以看起来很健康，但必需任务已经开始失败。RobotPulse 把判定背后的机器人级证据摊开给你看。',
      'feat.1t': '机器人级发布证据', 'feat.1d': '先在每台机器人内汇总，再按机器人配对比较；机器人等权，避免跑得多的那台主导结论。',
      'feat.2t': '要置信度，不要假精确', 'feat.2d': '提供 95% 置信区间、配对效应量和明确的证据充分性状态，帮你决定能不能发。',
      'feat.3t': '关键失败压过平均值', 'feat.3d': '必需任务出现新的关键失败就直接 BLOCK——即使整体成功率仍然是 92.5%。',
      'feat.4t': '零上传，核心可审计', 'feat.4d': '解析、统计和报告全部在浏览器本地完成，原始 rollout 数据不接触服务器，核心代码开源。',

      'how.kicker': '使用流程', 'how.title': '四步，从机队 rollout 到发布判定',
      'how.1t': '导入 rollout', 'how.1d': '载入带基线与候选运行、策略清单的多机器人套件。',
      'how.2t': '检查证据', 'how.2d': '查看机器人配对统计、置信区间、效应量和必需任务变化。',
      'how.3t': '处理关键失败', 'how.3d': '看清哪个任务触发 BLOCK，并下钻到逐机器人分层结果。',
      'how.4t': '导出门禁结果', 'how.4d': '下载 CI 就绪的 JSON 报告，包含 PASS / REVIEW / BLOCK 与退出码 0 / 2 / 1。',

      'price.kicker': '定价', 'price.title': '为工位签字，不是再买一块看板。',
      'price.sub': '免费：粘贴两行数字即得判定。Pro：为每个工位交付生成可签字验收报告（约合 ¥990/份的价值），含口径定义页、原始 CSV 与可复算摘要——零上传。Team：跨项目共享基线。',
      'price.open': '<strong>核心开源，升级路径清晰。</strong>本地引擎和基础规则开源，五道门禁的演示全部免费。Pro 把判定变成可签字验收报告（HTML + CSV + 口径定义页 + 偏差归因 + SHA-256 / 服务端签名），并开放全部五道门禁（机队、换产、证据核查、发布完整性、预算）的报告导出、恢复包和训练适配器；Team 增加共享基线与项目阈值。企业部署能力已在路线图中。',
      'plan.free.desc': '在投入完整流程前，先检查一份日志。', 'plan.free.per': '永久免费 · 开源',
      'plan.pro.desc': '为需要结清工位交付的集成商而做。', 'plan.pro.per': '按月付费 · 随时取消', 'plan.pro.pop': '可签字验收报告',
      'cycle.monthly': '月付', 'cycle.yearly': '年付', 'cycle.save': '省57%',
      'plan.pro.perMonthly': '按月付费 · 随时取消', 'plan.pro.perYearly': '折合 $8.25/月，按年付 $99 · 省 57%',
      'plan.team.desc': '为需要统一发布标准的团队而做。', 'plan.team.per': '10 席位 · 共享基线',
      'plan.ent.desc': '为定制部署与采购需求而设。', 'plan.ent.price': '路线图', 'plan.ent.per': '联系我们梳理需求',
      'plan.free.f1': '本地 MCAP 结构与完整性检查', 'plan.free.f2': '基础诊断与回放',
      'plan.free.f3': '五道门禁的演示（机队、换产、证据核查、发布完整性、预算）', 'plan.free.f4': '本地 JSON 健康报告',
      'plan.pro.f1': '可签字验收报告（HTML + CSV + 口径定义页）', 'plan.pro.f2': '包含免费版全部功能',
      'plan.pro.f3': '批量分析（最多 50 个文件）', 'plan.pro.f4': '签名可验证报告',
      'plan.pro.f5': '恢复数据包与训练适配器',
      'plan.team.f1': '包含 Pro 全部功能', 'plan.team.f2': '共享发布基线',
      'plan.team.f3': '10 席位', 'plan.team.f4': '按项目自定义阈值',
      'plan.team.f5': '共享 CI 门禁工作流', 'plan.team.f6': '优先支持',
      'plan.ent.f1': '包含 Team 全部功能', 'plan.ent.f2': '定制部署需求梳理',
      'plan.ent.f3': '本地化 / VPC（路线图）', 'plan.ent.f4': '单点登录与审计日志（路线图）', 'plan.ent.f5': '定制加载器与 SLA（路线图）',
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

      'cta.title': '交付签字，需要数字，不需要感觉。', 'cta.sub': '在上方粘贴基线与候选数字即刻判定；要坐实到逐机器人证据，再打开完整门禁套件。', 'cta.btn': '回到验收单 →',

      'foot.tag': '为机器人数据团队而生。',
      'foot.privacy': '隐私政策', 'foot.terms': '服务条款', 'foot.refund': '退款政策', 'foot.contact': '联系我们', 'foot.changeover': '换产门禁', 'foot.evalaudit': '证据核查', 'foot.integrity': '发布完整性', 'foot.budget': '预算门禁',
      'foot.local': '数据不出本机',
      'sample.h1': '一份可签字的交付验收单长什么样。',
      'sample.lead': '由首页验收单同一套本地引擎生成：口径定义页、原始 CSV、偏差归因、结论签字栏与可复算 SHA-256。下方数字引自公开报道用于演示，不是现场实测。',
      'sample.try': '生成你自己的验收报告 →', 'sample.dlHtml': '下载示例 HTML', 'sample.dlCsv': '下载示例 CSV',

      // changeover landing page
      'title.changeover': '产线换产回归门禁 · 技能程序发布前验证 — RobotPulse',
      'nav.changeover': '换产门禁',
      'co.eyebrow': '换产回归门禁 · Code-as-Policy',
      'co.h1': '新的技能程序，不该在没验证过的情况下直接上首班。',
      'co.lead': '换产窗口只有几十分钟，没人愿意为每个新品种重新采集、重新训练。RobotPulse 用已记录的试跑结果对比上一版与候选版技能程序——按工位与夹具对每道工艺步骤做配对统计——在产线切换前给出可接入 CI 的发布判定。',
      'co.cta1': '运行换产演示 →', 'co.cta2': '查看套件 JSON 示例',
      'co.note1': '3 工位 · 3 步骤演示', 'co.note2': '工位配对 · 95% 置信区间', 'co.note3': '零上传',
      'co.who': '面向 3C、汽配、半导体装配等换产频繁、但不想每次换品种都重采重训的产线集成商与自动化团队。',
      'co.mock.head': '● 换产门禁', 'co.mock.verdict': 'BLOCK', 'co.mock.vsub': '关键步骤退化',
      'co.mock.base': '基线成功率', 'co.mock.cand': '候选成功率',
      'co.mock.fp': '首件通过率', 'co.mock.crit': '关键步骤', 'co.mock.critv': 'step_skipped',
      'co.mock.exit': 'CI 退出码', 'co.mock.exitv': '1 · BLOCK',
      'co.mock.meta': '3 工位 · 3 步骤 · 90 次试跑',
      'co.why.kicker': '换产的痛点', 'co.why.title': '让换产变危险的三个原因',
      'co.why.1t': '窗口是分钟级，不是天级', 'co.why.1d': '每次试跑都在赶时间。为每个品种重新采集数据、重新训练，往往根本塞不进换产窗口。',
      'co.why.2t': '平均值会掩盖被跳过的步骤', 'co.why.2d': '整体成功率看着没变，但某个必需检查——扭矩校验、插接、到位检测——已经开始在部分工位被跳过。',
      'co.why.3t': '证据必须能进 CI', 'co.why.3d': '带退出码和步骤级原因的 PASS / REVIEW / BLOCK，才能像策略发布一样卡住换产。',
      'co.how.kicker': '门禁怎么工作', 'co.how.title': '从试跑结果到换产决定',
      'co.how.sub': '与 Fleet Release Gate 同一套统计引擎，只是把分层对象换成工位与工艺步骤。',
      'co.how.1t': '写技能程序清单', 'co.how.1d': '记录基线与候选版本、程序 hash、夹具 hash 与配置 hash。步骤即必需工艺检查，工位即分层单位。',
      'co.how.2t': '按工位记录试跑结果', 'co.how.2d': '每次试跑带成功与否、耗时、重试次数、人工干预与失败类型。即使最终成功，重试和干预也会拉低首件通过率。',
      'co.how.3t': '执行换产门禁', 'co.how.3d': '按工位等权配对并给出 95% Student-t 置信区间。必需步骤出现新的关键失败时直接阻断，哪怕整体平均值没降。',
      'co.checks.kicker': '检查什么', 'co.checks.title': '发布标准，而不是又一块仪表盘',
      'co.checks.1t': '必需步骤可一票否决', 'co.checks.1d': '必需步骤出现新的关键失败类型——step_skipped、collision、retry_exceeded——直接 BLOCK，与平均值无关。',
      'co.checks.2t': '工位是证据单位', 'co.checks.2d': '先在每个工位/夹具内汇总，再按工位配对，工位等权，避免跑得多的工位主导结论。',
      'co.checks.3t': '首件通过率单独报告', 'co.checks.3d': '零重试、零干预的成功才算首件通过。一次重试可以让成功率不变，但首件通过率下降。',
      'co.checks.4t': '证据不足会明说', 'co.checks.4d': '配对工位少于 3 个，或每个工位试跑少于 3 次，返回 REVIEW 与 CI 退出码 2——不会静默放行。',
      'co.demo.kicker': '内置演示 · 3 工位 · 3 步骤',
      'co.demo.title': '平均值几乎没动，门禁却说了 BLOCK。',
      'co.demo.desc': '基线成功率 98.3%，候选 97.5%——相差不到 1 个百分点。但 verify-torque 在某个工位开始跳过检查：必需步骤出现新的关键失败。同时因为多了一次重试，首件通过率下降 3.3 个百分点。判定：BLOCK，CI 退出码 1。',
      'co.scope.kicker': '它不是什么', 'co.scope.title': '诚实的能力边界',
      'co.scope.1': '<strong>不是技能程序编辑器或运行时。</strong>RobotPulse 不生成代码、不执行程序、不连 PLC，也不控制产线。',
      'co.scope.2': '<strong>不是自动数据采集器。</strong>你以 JSON 导入已记录的试跑结果，文件留在浏览器里，永不上传。',
      'co.scope.3': '<strong>不是等效性证明。</strong>PASS 只表示这套套件未越过已配置的门禁，它是决策证据，不是保证。',
      'co.cta.title': '下一次换产之前，先拿到判定。',
      'co.cta.sub': '在浏览器里直接运行内置 3 工位演示——无需注册——也可以导入你自己的换产套件 JSON。',
      'co.cta.btn': '打开换产门禁 →',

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
    els = document.querySelectorAll('[data-i18n-placeholder]');
    for (i = 0; i < els.length; i++) {
      var k4 = els[i].getAttribute('data-i18n-placeholder');
      var v4 = t(k4);
      if (v4 !== k4) els[i].setAttribute('placeholder', v4);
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
