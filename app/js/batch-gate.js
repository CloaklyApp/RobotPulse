/**
 * batch-gate.js — 批量体检 + 质量门禁判定 + CI 契约导出
 * -------------------------------------------------------------------
 * 在单文件体检之上提供团队/CI 场景真正需要的能力：
 *   1) evaluateGate(report, gate)   —— 对一份报告执行 PASS/FAIL 门禁判定
 *   2) batchCheck(entries, gate)    —— 多文件一次体检，出汇总 + 门禁
 *   3) generateContract(gate)       —— 生成 .robotpulse.yml 质量契约
 *   4) generateCIWorkflow(gate)     —— 生成 GitHub Actions 门禁模板
 *
 * 纯计算、无 DOM 依赖。这些产物是"代码之外"的竞争力：可复用的阈值
 * 规则、团队质量契约、可版本化的门禁配置——抄走前端代码也抄不走惯例。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var DEFAULT_GATE = {
    minScore: 70,
    maxTimeSkewMs: 50,
    maxCalibDriftPx: 5,
    forbidTopicGaps: true,
    maxDuplicateFrames: 4
  };

  function metric(report, id) {
    return (report && report.metrics || []).filter(function (m) { return m.id === id; })[0];
  }

  /**
   * 对一份体检报告执行门禁判定。
   * 用 report 中确实存在的字段（score / severity / affected）为依据，
   * 不臆造原始数据里没有的测量值。
   */
  function evaluateGate(report, gate) {
    gate = gate || DEFAULT_GATE;
    var checks = [];
    var pass = true;
    var score = report ? (report.healthScore || 0) : 0;

    function add(rule, ok, actual, expected) {
      if (!ok) pass = false;
      checks.push({ rule: rule, ok: !!ok, actual: actual, expected: expected });
    }

    add('minScore', score >= gate.minScore, score, '>=' + gate.minScore);

    var ts = metric(report, 'time-sync');
    add('maxTimeSkewMs', !ts || ts.severity !== 'critical', ts ? ts.score : 100, 'severity < critical');

    var cd = metric(report, 'calib-drift');
    add('maxCalibDriftPx', !cd || cd.severity !== 'critical', cd ? cd.score : 100, 'severity < critical');

    var tm = metric(report, 'topic-missing');
    add('forbidTopicGaps', !gate.forbidTopicGaps || !tm || (tm.affected || 0) === 0, tm ? tm.affected : 0, 0);

    var dup = metric(report, 'duplicate');
    add('maxDuplicateFrames', !dup || (dup.affected || 0) <= gate.maxDuplicateFrames, dup ? dup.affected : 0, '<=' + gate.maxDuplicateFrames);

    return { result: pass ? 'PASS' : 'FAIL', pass: pass, score: score, checks: checks };
  }

  /**
   * 批量体检：entries = [{ name, report }]
   */
  function batchCheck(entries, gate) {
    gate = gate || DEFAULT_GATE;
    entries = entries || [];
    var rows = entries.map(function (e) {
      var g = evaluateGate(e.report, gate);
      return {
        name: e.name,
        score: g.score,
        grade: e.report ? e.report.grade : 'N/A',
        findings: e.report ? e.report.totalFindings : 0,
        result: g.result,
        failed: g.checks.filter(function (c) { return !c.ok; }).map(function (c) { return c.rule; })
      };
    });
    var passed = rows.filter(function (r) { return r.result === 'PASS'; }).length;
    var avg = rows.length ? Math.round(rows.reduce(function (s, r) { return s + r.score; }, 0) / rows.length) : 0;
    return {
      total: rows.length,
      passed: passed,
      failed: rows.length - passed,
      averageScore: avg,
      result: (rows.length > 0 && passed === rows.length) ? 'PASS' : 'FAIL',
      rows: rows
    };
  }

  /**
   * 生成机器可读的质量契约 .robotpulse.yml
   */
  function generateContract(gate) {
    gate = gate || DEFAULT_GATE;
    return [
      '# RobotPulse quality contract',
      '# Version-controlled, shared across the team. Import into the live checker to enforce.',
      'version: 1',
      'contract:',
      '  minScore: ' + gate.minScore,
      '  maxTimeSkewMs: ' + gate.maxTimeSkewMs,
      '  maxCalibDriftPx: ' + gate.maxCalibDriftPx,
      '  forbidTopicGaps: ' + gate.forbidTopicGaps,
      '  maxDuplicateFrames: ' + gate.maxDuplicateFrames,
      '',
      'apply_to:',
      '  - "**/*.mcap"',
      'on_violation: fail'
    ].join('\n');
  }

  /**
   * 生成 GitHub Actions 门禁模板。
   * 注意：RobotPulse 核心是浏览器本地校验；CI 执行需配合规划中的
   * RobotPulse CLI/SDK。此模板标注为集成蓝图，不虚构可用命令。
   */
  function generateCIWorkflow(gate) {
    gate = gate || DEFAULT_GATE;
    return [
      '# .github/workflows/robotpulse-gate.yml',
      '# Integration blueprint: run RobotPulse checks on recorded data in CI.',
      '# Requires the RobotPulse CLI/SDK (roadmap). The gate contract below is',
      '# the same one exported from the live checker — one rule set, two places.',
      'name: RobotPulse Data Gate',
      'on: [push, pull_request]',
      'jobs:',
      '  data-quality:',
      '    runs-on: ubuntu-latest',
      '    steps:',
      '      - uses: actions/checkout@v4',
      '      - name: Validate recordings',
      '        run: |',
      '          # robotpulse check --contract .robotpulse.yml "datasets/**/*.mcap"',
      '          echo "Gate contract: .robotpulse.yml (minScore ' + gate.minScore + ')"'
    ].join('\n');
  }

  RO.gate = {
    DEFAULT_GATE: DEFAULT_GATE,
    evaluateGate: evaluateGate,
    batchCheck: batchCheck,
    generateContract: generateContract,
    generateCIWorkflow: generateCIWorkflow
  };
})(typeof window !== 'undefined' ? window : globalThis);