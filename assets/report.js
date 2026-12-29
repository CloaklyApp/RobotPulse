/**
 * report.js — 可签字交付验收报告生成器（纯浏览器本地、零上传）
 * ------------------------------------------------------------
 * 输入 RO.acceptance.evaluate() 的结果与可选工位上下文，输出：
 *   1) 结构化报告对象（schema robotpulse.acceptance-report.v1）
 *   2) 原始指标 CSV（UTF-8 BOM，可用 Excel 复算）
 *   3) 自包含可打印 HTML（口径定义页 + 三张表 + 偏差归因 + 结论三选一 + 签字栏 + 验真块）
 *
 * 签名走 RO.ent.signReport：只发送 64 位 SHA-256 摘要，报告原文永不离开设备。
 * 未登录 / Free / 请求失败时降级为「本地摘要、未签名」报告，不阻断下载。
 *
 * 所有插值均经 esc() 转义；不编造未提供的标称值、人工成本或投入金额。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};
  var SCHEMA = 'robotpulse.acceptance-report.v1';

  var L = {
    en: {
      title: 'Handoff acceptance report',
      subtitle: 'Integration station delivery · verifiable, browser-local',
      demo: 'PUBLIC-DATA EXAMPLE — not an on-site measurement. Numbers are cited from public sources for illustration only.',
      verdict: 'Verdict', exit: 'CI exit', signoff: 'Sign-off',
      generated: 'Generated', station: 'Station', schema: 'Schema',
      t1: '1 · Measured handoff numbers',
      t2: '2 · Claimed vs measured deviation',
      t3: '3 · Labour & payback inputs',
      colMetric: 'Metric', colBaseline: 'Baseline', colCandidate: 'Candidate', colDelta: 'Delta', colLimit: 'Gate limit',
      mSuccess: 'Success rate', mThroughput: 'Successes / hour', mIntervention: 'Manual intervention',
      mCritical: 'New critical failure',
      nLimitSuccess: 'drop > 2 pp → BLOCK',
      nLimitThroughput: 'drop > 2% → BLOCK',
      nLimitIntervention: 'rise > 5 pp → BLOCK',
      nLimitCritical: 'any → BLOCK',
      claimed: 'Vendor claimed successes / hour', measured: 'Measured successes / hour',
      deviation: 'Deviation', attribution: 'Deviation attribution',
      att: { equipment: 'Equipment capability', conditions: 'Conditions & material', management: 'Management & scheduling', undetermined: 'Not determined' },
      cycles: 'Observed cycles', cyclesNone: 'Not stated — treat as insufficient sample',
      labour: 'Annual labour cost per replaced operator', investment: 'Station investment (incl. integration & fixtures)',
      equivalent: 'Equivalent operators replaced (buyer to confirm)', payback: 'Payback period (buyer to compute)',
      fillBuyer: 'To be filled by the buyer — not estimated by RobotPulse',
      m1: 'Methodology & acceptance criteria',
      method1: 'Cycle definition: fix the start and end points before measuring (e.g. gripper begins descent → gripper returns to the same pose) and keep them unchanged across shifts.',
      method2: 'Sample: record P50 / P90 / P95 cycle time and manual interventions per 100 cycles. Cross-check derived shift output against the plant work order; a >10% mismatch invalidates the measurement.',
      method3: 'Gate rules: new critical failure → BLOCK (exit 1); successes/hour drop >2%, success rate drop >2 pp or intervention rise >5 pp → BLOCK; small regression inside tolerance → REVIEW (exit 2); incomplete or invalid input → REVIEW, never a silent PASS.',
      method4: 'Deviation attribution is split into equipment capability / conditions & material / management & scheduling. Raw CSV is attached so the receiving party can recompute every number.',
      decision: 'Decision (confirmed by signatory)',
      dec: { auto: 'Follow the gate verdict', replicate: 'Replicate to the next station', relocate: 'Move to another station', 'return': 'Return / do not renew' },
      reasons: 'Blocking / review reasons', none: 'None',
      note: 'Notes',
      sign: 'Sign-off', signStation: 'Station owner / IE', signIntegrator: 'Integrator', signDate: 'Date',
      verify: 'Verification', digest: 'SHA-256 (canonical payload)', unsigned: 'Unsigned — local digest only. Sign in with Pro/Team to attach a server signature.',
      signed: 'Signed by RobotPulse', alg: 'Algorithm', signedAt: 'Signed at', sig: 'Signature',
      verifyHow: 'Recompute SHA-256 over the canonical payload (all report fields except digest and signature) and POST {reportHash, signedAt, sig} to /reports/verify.',
      footer: 'Generated locally in your browser. Raw numbers never left this device.'
    },
    zh: {
      title: '交付验收报告',
      subtitle: '集成工位交付 · 可复算 · 浏览器本地生成',
      demo: '公开数据示例——非现场实测。以下数字引自公开资料，仅用于演示报告结构与判定口径。',
      verdict: '判定', exit: 'CI 退出码', signoff: '签字放行',
      generated: '生成时间', station: '工位', schema: '数据结构',
      t1: '一 · 实测交付指标',
      t2: '二 · 标称值与实测偏差',
      t3: '三 · 人力与回收期输入',
      colMetric: '指标', colBaseline: '基线', colCandidate: '候选', colDelta: '变化', colLimit: '门禁阈值',
      mSuccess: '成功率', mThroughput: '每小时成功次数', mIntervention: '人工干预率',
      mCritical: '新增关键失败',
      nLimitSuccess: '下降 > 2 pp → BLOCK',
      nLimitThroughput: '下降 > 2% → BLOCK',
      nLimitIntervention: '上升 > 5 pp → BLOCK',
      nLimitCritical: '出现即 BLOCK',
      claimed: '厂商标称每小时成功次数', measured: '实测每小时成功次数',
      deviation: '偏差', attribution: '偏差归因',
      att: { equipment: '设备能力', conditions: '工况与物料', management: '管理与排产', undetermined: '未判定' },
      cycles: '观测周期数', cyclesNone: '未填写——视为样本不足',
      labour: '单个替代人工年成本', investment: '工位投入（含集成与治具）',
      equivalent: '等效替代人力（签署人确认）', payback: '回收期（由买方测算）',
      fillBuyer: '由买方填写——RobotPulse 不代为估算',
      m1: '测量口径与验收规则',
      method1: '周期定义：测量前先写死起止点（如「抓手开始下落 → 抓手回到同一位置」），跨班次不得中途改口径。',
      method2: '样本：记录周期时间 P50 / P90 / P95 与每百件人工介入次数；用实测节拍推算的班产量须与工厂工单核对，偏差 >10% 说明口径有误，须重测。',
      method3: '门禁规则：新增关键失败 → BLOCK（exit 1）；每小时成功次数降 >2%、成功率降 >2 pp 或干预率升 >5 pp → BLOCK；容差内小幅波动 → REVIEW（exit 2）；数字不全或非法 → REVIEW，绝不静默 PASS。',
      method4: '偏差归因分为设备能力 / 工况与物料 / 管理与排产三类。随附原始 CSV，接收方可自行复算全部数字。',
      decision: '结论（由签署人确认）',
      dec: { auto: '按门禁判定执行', replicate: '复制到下一工位', relocate: '调整至其他工位', 'return': '退货 / 不续约' },
      reasons: '阻断 / 复核原因', none: '无',
      note: '备注',
      sign: '签字栏', signStation: '设备部 / 工艺（IE）', signIntegrator: '集成商', signDate: '日期',
      verify: '验真信息', digest: 'SHA-256（规范化载荷）', unsigned: '未签名——仅含本地摘要。登录 Pro/Team 可附加服务端签名。',
      signed: 'RobotPulse 已签名', alg: '算法', signedAt: '签名时间', sig: '签名值',
      verifyHow: '对规范化载荷（除 digest 与 signature 外的全部报告字段）复算 SHA-256，并向 /reports/verify 提交 {reportHash, signedAt, sig} 校验。',
      footer: '本报告在你的浏览器本地生成，原始数字从未离开本设备。'
    }
  };

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function finite(v) {
    var n = Number(v);
    return v !== '' && v !== null && v !== undefined && Number.isFinite(n) ? n : null;
  }
  function fmt(v, d) {
    if (v === null || v === undefined) return '—';
    return Number(v).toFixed(d == null ? 2 : d);
  }
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  /** 稳定、可复算的签名载荷：不含 digest 与 signature，字段顺序固定 */
  function payloadForSigning(r) {
    return {
      schema: r.schema,
      generatedAt: r.generatedAt,
      station: r.station,
      claimedThroughput: r.claimedThroughput,
      cycles: r.cycles,
      attribution: r.attribution,
      decision: r.decision,
      laborCost: r.laborCost,
      investment: r.investment,
      note: r.note,
      verdict: r.verdict,
      exitCode: r.exitCode,
      metrics: r.metrics,
      blockingReasons: r.ci.blockingReasons,
      reviewReasons: r.ci.reviewReasons
    };
  }

  function build(result, meta) {
    if (!result || !result.ci || !result.metrics) throw new Error('invalid acceptance result');
    var m = meta || {};
    var att = ['equipment', 'conditions', 'management', 'undetermined'].indexOf(m.attribution) >= 0
      ? m.attribution : 'undetermined';
    var dec = ['auto', 'replicate', 'relocate', 'return'].indexOf(m.decision) >= 0 ? m.decision : 'auto';
    return {
      schema: SCHEMA,
      generatedAt: new Date().toISOString(),
      lang: m.lang === 'zh' ? 'zh' : 'en',
      demo: m.demo === true,
      station: String(m.station || '').slice(0, 120),
      claimedThroughput: finite(m.claimedThroughput),
      cycles: finite(m.cycles),
      attribution: att,
      decision: dec,
      laborCost: finite(m.laborCost),
      investment: finite(m.investment),
      note: String(m.note || '').slice(0, 400),
      verdict: result.verdict,
      exitCode: result.ci.exitCode,
      metrics: JSON.parse(JSON.stringify(result.metrics)),
      signOff: JSON.parse(JSON.stringify(result.signOff)),
      ci: JSON.parse(JSON.stringify(result.ci)),
      digest: null,
      signature: null
    };
  }

  async function sha256Hex(payload) {
    if (!global.crypto || !global.crypto.subtle) return null;
    var bytes = new TextEncoder().encode(JSON.stringify(payload));
    var d = await global.crypto.subtle.digest('SHA-256', bytes);
    return Array.prototype.slice.call(new Uint8Array(d)).map(function (b) {
      return b.toString(16).padStart(2, '0');
    }).join('');
  }

  /** 计算本地摘要；若已登录 Pro/Team，顺带附加服务端签名（只发摘要） */
  async function finalize(report) {
    var payload = payloadForSigning(report);
    report.digest = await sha256Hex(payload);
    report.signature = null;
    if (RO.ent && RO.ent.signReport && RO.ent.token()) {
      try {
        var sig = await RO.ent.signReport(payload);
        if (sig && sig.reportHash === report.digest) {
          report.signature = {
            alg: sig.alg, reportHash: sig.reportHash, signedAt: sig.signedAt,
            sig: sig.sig, plan: sig.plan
          };
        }
      } catch (e) { /* free plan or offline → unsigned local report */ }
    }
    return report;
  }

  function csv(report) {
    var rows = [
      ['schema', report.schema],
      ['generated_at', report.generatedAt],
      ['station', report.station],
      ['verdict', report.verdict],
      ['ci_exit_code', report.exitCode],
      ['baseline_success_pct', report.metrics.baseline.successPct],
      ['baseline_successes_per_hour', report.metrics.baseline.throughputPerHour],
      ['baseline_intervention_pct', report.metrics.baseline.interventionPct],
      ['candidate_success_pct', report.metrics.candidate.successPct],
      ['candidate_successes_per_hour', report.metrics.candidate.throughputPerHour],
      ['candidate_intervention_pct', report.metrics.candidate.interventionPct],
      ['delta_success_pp', report.metrics.successDeltaPp],
      ['delta_successes_per_hour', report.metrics.throughputDelta],
      ['delta_successes_per_hour_pct', report.metrics.throughputDeltaPct],
      ['delta_intervention_pp', report.metrics.interventionDeltaPp],
      ['new_critical_failure', report.metrics.criticalFailure],
      ['claimed_successes_per_hour', report.claimedThroughput],
      ['observed_cycles', report.cycles],
      ['deviation_attribution', report.attribution],
      ['decision', report.decision],
      ['blocking_reasons', report.ci.blockingReasons.join('|')],
      ['review_reasons', report.ci.reviewReasons.join('|')],
      ['sha256', report.digest || ''],
      ['signature', report.signature ? report.signature.sig : '']
    ];
    return '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }

  function html(report) {
    var k = L[report.lang] || L.en;
    var m = report.metrics, base = m.baseline, cand = m.candidate;
    var color = report.verdict === 'PASS' ? '#0d9488' : (report.verdict === 'REVIEW' ? '#d97706' : '#dc2626');
    var reasons = (report.ci.blockingReasons.concat(report.ci.reviewReasons));
    var reasonsText = reasons.length ? reasons.join(', ') : k.none;
    var dev = report.claimedThroughput !== null && cand.throughputPerHour !== null
      ? cand.throughputPerHour - report.claimedThroughput : null;
    var decKey = report.decision === 'auto'
      ? (report.verdict === 'PASS' ? 'replicate' : (report.verdict === 'REVIEW' ? 'relocate' : 'return'))
      : report.decision;
    var rows = [
      [k.mSuccess, fmt(base.successPct) + '%', fmt(cand.successPct) + '%',
        m.successDeltaPp === null ? '—' : (m.successDeltaPp > 0 ? '+' : '') + fmt(m.successDeltaPp) + ' pp', k.nLimitSuccess],
      [k.mThroughput, fmt(base.throughputPerHour) + '/h', fmt(cand.throughputPerHour) + '/h',
        m.throughputDelta === null ? '—' : (m.throughputDelta > 0 ? '+' : '') + fmt(m.throughputDelta) + '/h'
          + (m.throughputDeltaPct === null ? '' : ' (' + (m.throughputDeltaPct > 0 ? '+' : '') + fmt(m.throughputDeltaPct) + '%)'), k.nLimitThroughput],
      [k.mIntervention, fmt(base.interventionPct) + '%', fmt(cand.interventionPct) + '%',
        m.interventionDeltaPp === null ? '—' : (m.interventionDeltaPp > 0 ? '+' : '') + fmt(m.interventionDeltaPp) + ' pp', k.nLimitIntervention],
      [k.mCritical, '—', m.criticalFailure ? 'YES' : 'NO', m.criticalFailure ? 'YES' : 'NO', k.nLimitCritical]
    ];

    return '<!DOCTYPE html><html lang="' + esc(report.lang === 'zh' ? 'zh-CN' : 'en') + '"><head><meta charset="utf-8">'
      + '<meta name="viewport" content="width=device-width,initial-scale=1">'
      + '<title>' + esc(k.title + (report.station ? ' — ' + report.station : '')) + '</title>'
      + '<style>'
      + '@page{size:A4;margin:14mm}*{box-sizing:border-box}'
      + 'body{margin:0;padding:28px;max-width:820px;margin:0 auto;font:13px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif;color:#111827;background:#fff}'
      + 'h1{font-size:22px;margin:0 0 4px}h2{font-size:15px;margin:22px 0 8px;padding-bottom:5px;border-bottom:1px solid #d1d5db}'
      + 'p{margin:6px 0}.sub{color:#4b5563;font-size:12px}.warn{background:#fef3c7;border:1px solid #f59e0b;padding:10px 12px;border-radius:6px;margin:12px 0}'
      + '.verdict{border:1px solid ' + color + ';border-left-width:5px;border-radius:6px;padding:12px 14px;margin:16px 0}'
      + '.verdict b{color:' + color + ';font-size:17px}.meta{display:flex;flex-wrap:wrap;gap:16px;font-size:12px;color:#4b5563;margin-top:8px}'
      + 'table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border:1px solid #d1d5db;padding:7px 8px;text-align:left;vertical-align:top}'
      + 'th{background:#f3f4f6;font-weight:600;font-size:12px}.kv{width:100%}.kv th{width:38%}'
      + '.page{break-after:page;page-break-after:always}.page:last-child{break-after:auto;page-break-after:auto}'
      + '.sign{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:18px}.sign div{border-top:1px solid #9ca3af;padding-top:18px;font-size:12px}'
      + '.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;word-break:break-all}.muted{color:#6b7280;font-size:11px}'
      + '@media print{body{padding:0}}'
      + '</style></head><body>'
      + '<h1>' + esc(k.title) + '</h1><div class="sub">' + esc(k.subtitle) + '</div>'
      + (report.demo ? '<div class="warn">' + esc(k.demo) + '</div>' : '')
      + '<div class="verdict"><b>' + esc(report.verdict) + ' · ' + esc(k.exit + ' ' + report.exitCode) + '</b>'
      + ' &nbsp;—&nbsp; ' + esc(report.signOff[report.lang] || report.signOff.en)
      + '<div class="meta"><span>' + esc(k.station + ': ' + (report.station || '—')) + '</span>'
      + '<span>' + esc(k.generated + ': ' + report.generatedAt) + '</span>'
      + '<span>' + esc(k.reasons + ': ' + reasonsText) + '</span></div></div>'
      + '<div class="page">'
      + '<h2>' + esc(k.t1) + '</h2>'
      + '<table><thead><tr><th>' + esc(k.colMetric) + '</th><th>' + esc(k.colBaseline) + '</th><th>' + esc(k.colCandidate) + '</th><th>' + esc(k.colDelta) + '</th><th>' + esc(k.colLimit) + '</th></tr></thead><tbody>'
      + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('')
      + '</tbody></table>'
      + '<h2>' + esc(k.t2) + '</h2>'
      + '<table class="kv"><tbody>'
      + '<tr><th>' + esc(k.claimed) + '</th><td>' + (report.claimedThroughput === null ? esc(k.fillBuyer) : esc(fmt(report.claimedThroughput) + '/h')) + '</td></tr>'
      + '<tr><th>' + esc(k.measured) + '</th><td>' + (cand.throughputPerHour === null ? '—' : esc(fmt(cand.throughputPerHour) + '/h')) + '</td></tr>'
      + '<tr><th>' + esc(k.deviation) + '</th><td>' + (dev === null ? '—' : esc((dev > 0 ? '+' : '') + fmt(dev) + '/h (' + (report.claimedThroughput ? fmt(dev / report.claimedThroughput * 100) + '%' : '—') + ')')) + '</td></tr>'
      + '<tr><th>' + esc(k.attribution) + '</th><td>' + esc((k.att[report.attribution] || k.att.undetermined)) + '</td></tr>'
      + '<tr><th>' + esc(k.cycles) + '</th><td>' + (report.cycles === null ? esc(k.cyclesNone) : esc(report.cycles)) + '</td></tr>'
      + '</tbody></table>'
      + '<h2>' + esc(k.t3) + '</h2>'
      + '<table class="kv"><tbody>'
      + '<tr><th>' + esc(k.labour) + '</th><td>' + (report.laborCost === null ? esc(k.fillBuyer) : esc(report.laborCost)) + '</td></tr>'
      + '<tr><th>' + esc(k.investment) + '</th><td>' + (report.investment === null ? esc(k.fillBuyer) : esc(report.investment)) + '</td></tr>'
      + '<tr><th>' + esc(k.equivalent) + '</th><td>' + esc(k.fillBuyer) + '</td></tr>'
      + '<tr><th>' + esc(k.payback) + '</th><td>' + esc(k.fillBuyer) + '</td></tr>'
      + '</tbody></table>'
      + (report.note ? '<h2>' + esc(k.note) + '</h2><p>' + esc(report.note) + '</p>' : '')
      + '</div>'
      + '<div class="page">'
      + '<h2>' + esc(k.m1) + '</h2>'
      + '<p>' + esc(k.method1) + '</p><p>' + esc(k.method2) + '</p><p>' + esc(k.method3) + '</p><p>' + esc(k.method4) + '</p>'
      + '<h2>' + esc(k.decision) + '</h2>'
      + '<p><b>' + esc(k.dec[decKey] || k.dec.auto) + '</b> <span class="muted">(' + esc(k.signOff + ': ' + (report.signOff[report.lang] || report.signOff.en)) + ')</span></p>'
      + '<h2>' + esc(k.sign) + '</h2>'
      + '<div class="sign"><div>' + esc(k.signStation) + '</div><div>' + esc(k.signIntegrator) + '</div><div>' + esc(k.signDate) + '</div></div>'
      + '<h2>' + esc(k.verify) + '</h2>'
      + '<p>' + esc(report.signature ? k.signed : k.unsigned) + '</p>'
      + '<p class="mono">' + esc(k.digest + ': ' + (report.digest || '—')) + '</p>'
      + (report.signature
        ? '<p class="mono">' + esc(k.alg + ': ' + report.signature.alg + ' · ' + k.signedAt + ': ' + report.signature.signedAt) + '</p>'
          + '<p class="mono">' + esc(k.sig + ': ' + report.signature.sig) + '</p>'
        : '')
      + '<p class="muted">' + esc(k.verifyHow) + '</p>'
      + '<p class="muted">' + esc(k.schema + ': ' + report.schema) + ' · ' + esc(k.footer) + '</p>'
      + '</div></body></html>';
  }

  function download(name, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  }

  RO.report = {
    SCHEMA: SCHEMA, L: L, build: build, finalize: finalize,
    payloadForSigning: payloadForSigning, csv: csv, html: html, download: download
  };
})(typeof window !== 'undefined' ? window : globalThis);
