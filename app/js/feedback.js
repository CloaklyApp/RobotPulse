/**
 * feedback.js — 反馈通道（opt-in / 脱敏 / 零后端）
 * -------------------------------------------------------------------
 * 这是"三条数据通道"里的反馈面：默认关闭，只有用户主动点击才会构造
 * 一条极小的、脱敏的判断信号（judgment signal），绝不包含原始数据、
 * 文件路径、消息内容或时间戳。
 *
 * 信号内容仅：
 *   - 命中规则的 code（如 TS-01）
 *   - 用户判断：误报 false_positive / 有用 useful
 *   - 极粗粒度的上下文：健康分档位、维度数、版本
 *
 * 输出形态（都无需后端）：
 *   - GitHub issue 预填链接（回传到公开规则库，形成飞轮）
 *   - mailto 链接（兜底）
 *   - 纯 JSON（可复制/审计）
 *
 * 纯计算，无 DOM 副作用，可 Node 单测。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var SCHEMA = 1;
  var REPO = 'CloaklyApp/RobotPulse';

  // 健康分档位：只暴露 10 分一档，避免精确分数泄漏场景特征
  function scoreBand(score) {
    if (typeof score !== 'number' || isNaN(score)) return 'na';
    var lo = Math.floor(score / 10) * 10;
    return lo + '-' + Math.min(100, lo + 9);
  }

  // 建立脱敏判断信号。findings 只取 code + 用户判断，不含任何消息/数值/帧号。
  function buildSignal(report, judgments, meta) {
    judgments = judgments || {};
    meta = meta || {};
    var metrics = (report && report.metrics) || [];
    var rules = [];
    metrics.forEach(function (m) {
      var rule = (global.RO.rules && RO.rules.get(m.id)) || {};
      var code = rule.code || m.id;
      var verdict = judgments[code] || judgments[m.id];
      if (verdict !== 'false_positive' && verdict !== 'useful') return;
      rules.push({ code: code, verdict: verdict });
    });
    return {
      schema: SCHEMA,
      kind: 'rule-judgment',
      scoreBand: scoreBand(report && report.healthScore),
      dims: metrics.length,
      rules: rules,
      format: meta.format || 'mcap'
    };
  }

  function humanBody(signal, lang) {
    var zh = lang === 'zh';
    var lines = [];
    lines.push(zh
      ? 'RobotPulse 规则反馈（自动生成的脱敏判断信号 · 不含原始数据）'
      : 'RobotPulse rule feedback (auto-generated de-identified signal · no raw data)');
    lines.push('');
    lines.push(zh ? '判断信号 / Judgment signal:' : 'Judgment signal:');
    (signal.rules || []).forEach(function (r) {
      var v = r.verdict === 'false_positive'
        ? (zh ? '误报' : 'false positive')
        : (zh ? '有用' : 'useful');
      lines.push('- ' + r.code + ' → ' + v);
    });
    if (!(signal.rules || []).length) {
      lines.push(zh ? '（未标记任何规则）' : '(no rules marked)');
    }
    lines.push('');
    lines.push(zh
      ? '上下文：分数档 ' + signal.scoreBand + ' · 维度数 ' + signal.dims + ' · 格式 ' + signal.format
      : 'Context: score band ' + signal.scoreBand + ' · dimensions ' + signal.dims + ' · format ' + signal.format);
    lines.push('');
    lines.push(zh
      ? '本页面不上传任何 MCAP 文件、消息内容、时间戳或文件路径。Signal by design.'
      : 'No MCAP files, message contents, timestamps or file paths are uploaded. Signal by design.');
    lines.push('');
    lines.push('```json');
    lines.push(JSON.stringify(signal));
    lines.push('```');
    return lines.join('\n');
  }

  // 预填 GitHub issue 链接——判断信号回传公开规则库，形成飞轮
  function issueUrl(signal, lang) {
    var codes = (signal.rules || []).map(function (r) { return r.code; }).join(', ');
    var fp = (signal.rules || []).filter(function (r) { return r.verdict === 'false_positive'; }).length;
    var title = '[rule-feedback] ' + (codes || 'general') + ' · ' + fp + ' FP';
    var body = humanBody(signal, lang);
    return 'https://github.com/' + REPO + '/issues/new?title=' + encodeURIComponent(title) +
      '&body=' + encodeURIComponent(body) +
      '&labels=' + encodeURIComponent('rule-feedback');
  }

  // 兜底：mailto 到客服邮箱
  function mailtoUrl(signal, lang) {
    var zh = lang === 'zh';
    var subject = zh ? 'RobotPulse 规则反馈（脱敏信号）' : 'RobotPulse rule feedback (de-identified)';
    return 'mailto:support@robotpulse.ai?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(humanBody(signal, lang));
  }

  // 供用户审计：把信号转成可读 key/value 列表（渲染层用）
  function inspect(signal) {
    return [
      { k: 'schema', v: String(signal.schema) },
      { k: 'scoreBand', v: signal.scoreBand },
      { k: 'dims', v: String(signal.dims) },
      { k: 'format', v: signal.format },
      { k: 'rules', v: (signal.rules || []).map(function (r) { return r.code + ':' + r.verdict; }).join(' ') || '—' }
    ];
  }

  RO.feedback = {
    SCHEMA: SCHEMA,
    REPO: REPO,
    scoreBand: scoreBand,
    buildSignal: buildSignal,
    humanBody: humanBody,
    issueUrl: issueUrl,
    mailtoUrl: mailtoUrl,
    inspect: inspect
  };
})(typeof window !== 'undefined' ? window : globalThis);
