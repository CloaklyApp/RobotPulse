/**
 * diagnostics.js — 数据体检引擎（6 类指标 → 良率评分 + 问题清单）
 * ---------------------------------------------------------------
 * 这是整个产品的核心差异化：把"数据好不好"变成可量化、可定位的报告。
 * 每类指标输出 { id, name, nameEn, score, severity, findings[] }，
 * findings 带 frame / timeUs，可在 UI 上一键定位到问题片段。
 * 每条文本同时保留中英文字段：渲染层按当前语言选择，而不改变数据本身
 * （避免破坏指纹匹配 / 分享编码 / Node 单测）。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var METRICS = [
    { id: 'time-sync',    name: '时间同步偏差', nameEn: 'Time sync offset',  weight: 0.20, desc: '相机与 IMU 时间戳是否对齐', descEn: 'Whether camera and IMU timestamps are aligned' },
    { id: 'frame-drop',   name: '丢帧 / 空缺',   nameEn: 'Frame drop / gap',  weight: 0.18, desc: '采样间隔是否超过预期周期', descEn: 'Whether sampling interval exceeds the expected period' },
    { id: 'calib-drift',  name: '标定漂移',      nameEn: 'Calibration drift', weight: 0.17, desc: '图像-点云投影残差是否超限', descEn: 'Whether image-to-point-cloud projection residual is out of range' },
    { id: 'topic-missing',name: '话题缺失',      nameEn: 'Topic missing',     weight: 0.15, desc: '关键话题是否全程在线', descEn: 'Whether key topics stay online throughout' },
    { id: 'duplicate',    name: '数据重复',      nameEn: 'Duplicate data',    weight: 0.15, desc: '是否存在冻结/重复场景', descEn: 'Whether frozen or duplicate scenes exist' },
    { id: 'integrity',    name: '文件完整性',    nameEn: 'File integrity',    weight: 0.15, desc: 'magic/索引/结构是否完整', descEn: 'Whether magic / index / structure are intact' }
  ];

  function sev(score) {
    if (score >= 90) return 'ok';
    if (score >= 70) return 'warning';
    return 'critical';
  }
  function clamp(v) { return Math.max(0, Math.min(100, v)); }

  // 现场校准阈值的默认基线。付费规则包（pro-v1/team-v1）可覆盖这些值。
  // 每条 key 对应一个 rule id；字段设计成与规则包 threshold 对象一致。
  var DEFAULT_THRESHOLDS = {
    'time-sync': { skewMs: 50 },
    'frame-drop': { maxGapMultiplier: 2 },
    'calib-drift': { residualPx: 5 },
    'topic-missing': { minRatio: 0.99 },
    'duplicate': { minFrames: 4 }
  };
  var activeThresholds = null; // 加载规则包后注入
  function setThresholds(pack) {
    if (!pack || !Array.isArray(pack.items)) { activeThresholds = null; return false; }
    var th = {};
    pack.items.forEach(function (it) {
      if (it && it.rule && it.threshold) th[it.rule] = Object.assign({}, DEFAULT_THRESHOLDS[it.rule] || {}, it.threshold);
    });
    activeThresholds = th;
    return true;
  }
  function thFor(rule) {
    var base = DEFAULT_THRESHOLDS[rule] || {};
    return (activeThresholds && activeThresholds[rule]) ? activeThresholds[rule] : base;
  }
  function activePackId() { return activeThresholds ? 'calibrated' : 'default'; }

  function finding(frame, msg, msgEn, detail, detailEn) {
    return { frame: frame ? frame.i : null, timeUs: frame ? frame.t : null,
      message: msg, messageEn: msgEn, detail: detail || '', detailEn: detailEn || '' };
  }

  // —— 1. 时间同步偏差：相邻话题时间戳差分布 ——
  function timeSync(ds) {
    var f = ds.frames, out = [], bad = 0, maxSkew = 0;
    var th = thFor('time-sync').skewMs * 1000; // ms -> us
    var thLabel = (th / 1000).toFixed(th < 1000 ? 1 : 0);
    for (var i = 0; i < f.length; i++) {
      var skew = Math.abs(f[i].cameraT - f[i].t); // 相机相对主时钟的偏差
      if (skew > maxSkew) maxSkew = skew;
      if (skew > th) {
        bad++;
        if (out.length < 8) out.push(finding(f[i],
          '相机时间戳偏移 ' + (skew / 1000).toFixed(0) + 'ms',
          'Camera timestamp offset ' + (skew / 1000).toFixed(0) + 'ms',
          '超过 ' + thLabel + 'ms 阈值', 'Exceeds ' + thLabel + 'ms threshold'));
      }
    }
    var ratio = bad / f.length;
    var score = clamp(100 - ratio * 160);
    return { id: 'time-sync', name: '时间同步偏差', nameEn: 'Time sync offset', score: Math.round(score), severity: sev(score),
      summary: bad ? (bad + ' 帧时间戳偏移 >' + thLabel + 'ms，最大 ' + (maxSkew / 1000).toFixed(0) + 'ms') : '时间戳对齐良好',
      summaryEn: bad ? (bad + ' frames with timestamp offset >' + thLabel + 'ms, max ' + (maxSkew / 1000).toFixed(0) + 'ms') : 'Timestamps well aligned',
      findings: out, affected: bad };
  }

  // —— 2. 丢帧 / 空缺：时间戳间隔 > 2× 预期周期 ——
  function frameDrop(ds) {
    var f = ds.frames, out = [], bad = 0, period = ds.cameraPeriodUs;
    var mult = thFor('frame-drop').maxGapMultiplier;
    for (var i = 1; i < f.length; i++) {
      var gap = f[i].t - f[i - 1].t;
      if (gap > period * mult) {
        bad++;
        if (out.length < 8) out.push(finding(f[i],
          '采样间隔 ' + (gap / 1000).toFixed(0) + 'ms（预期 ' + (period / 1000).toFixed(0) + 'ms）',
          'Sampling interval ' + (gap / 1000).toFixed(0) + 'ms (expected ' + (period / 1000).toFixed(0) + 'ms)',
          '疑似丢帧', 'Possible frame drop'));
      }
    }
    var ratio = bad / f.length;
    var score = clamp(100 - ratio * 240);
    return { id: 'frame-drop', name: '丢帧 / 空缺', nameEn: 'Frame drop / gap', score: Math.round(score), severity: sev(score),
      summary: bad ? (bad + ' 处采样间隔异常，最大缺口需人工复核') : '采样连续，无明显丢帧',
      summaryEn: bad ? (bad + ' abnormal sampling intervals, largest gap needs review') : 'Continuous sampling, no obvious frame drop',
      findings: out, affected: bad };
  }

  // —— 3. 标定漂移：投影残差 > 5px ——
  function calibDrift(ds) {
    var f = ds.frames, out = [], bad = 0, maxR = 0;
    var px = thFor('calib-drift').residualPx;
    var pxLabel = String(px);
    for (var i = 0; i < f.length; i++) {
      var r = f[i].projResidual;
      if (r > maxR) maxR = r;
      if (r > px) {
        bad++;
        if (out.length < 8) out.push(finding(f[i],
          '投影残差 ' + r.toFixed(1) + 'px',
          'Projection residual ' + r.toFixed(1) + 'px',
          '>' + pxLabel + 'px 阈值，建议重新标定', '>' + pxLabel + 'px threshold, recalibration advised'));
      }
    }
    var ratio = bad / f.length;
    var score = clamp(100 - ratio * 130);
    return { id: 'calib-drift', name: '标定漂移', nameEn: 'Calibration drift', score: Math.round(score), severity: sev(score),
      summary: bad ? (bad + ' 帧残差 >' + pxLabel + 'px，峰值 ' + maxR.toFixed(1) + 'px') : '标定稳定',
      summaryEn: bad ? (bad + ' frames with residual >' + pxLabel + 'px, peak ' + maxR.toFixed(1) + 'px') : 'Calibration stable',
      findings: out, affected: bad };
  }

  // —— 4. 话题缺失：关键话题是否全程在线 ——
  function topicMissing(ds) {
    var f = ds.frames, out = [], missing = [];
    var minRatio = thFor('topic-missing').minRatio;
    ds.channels.forEach(function (ch) {
      var alive = f.filter(function (x) {
        if (ch.name === '/force_torque') return x.hasForce;
        return true;
      }).length;
      var ratio = alive / f.length;
      if (ratio < minRatio) {
        missing.push(ch.name);
        out.push(finding(f[Math.floor(f.length * ratio)],
          ch.name + ' 仅 ' + (ratio * 100).toFixed(0) + '% 时间在线',
          ch.name + ' online only ' + (ratio * 100).toFixed(0) + '% of the time',
          '关键话题中断', 'Critical topic interrupted'));
      }
    });
    var score = clamp(100 - missing.length * 22);
    return { id: 'topic-missing', name: '话题缺失', nameEn: 'Topic missing', score: Math.round(score), severity: sev(score),
      summary: missing.length ? ('话题中断：' + missing.join('、')) : '所有话题全程在线',
      summaryEn: missing.length ? ('Topic interrupted: ' + missing.join(', ')) : 'All topics online throughout',
      findings: out, affected: missing.length };
  }

  // —— 5. 数据重复：感知哈希相同的连续帧 ——
  function duplicate(ds) {
    var f = ds.frames, out = [], runs = [], cur = null;
    var minFrames = thFor('duplicate').minFrames;
    for (var i = 0; i < f.length; i++) {
      if (f[i].imageHash === f[i - 1 === -1 ? 0 : i - 1].imageHash) {
        if (!cur) cur = { start: i - 1, hash: f[i].imageHash, n: 2 };
        else cur.n++;
      } else {
        if (cur && cur.n >= minFrames) runs.push(cur);
        cur = null;
      }
    }
    if (cur && cur.n >= minFrames) runs.push(cur);
    runs.forEach(function (r) {
      out.push(finding(f[r.start],
        '连续 ' + r.n + ' 帧画面哈希相同',
        'Consecutive ' + r.n + ' frames share the same image hash',
        '疑似冻结/重复场景', 'Possible frozen / duplicate scene'));
    });
    var dupFrames = runs.reduce(function (s, r) { return s + r.n; }, 0);
    var score = clamp(100 - (dupFrames / f.length) * 200);
    return { id: 'duplicate', name: '数据重复', nameEn: 'Duplicate data', score: Math.round(score), severity: sev(score),
      summary: runs.length ? (runs.length + ' 段重复，共 ' + dupFrames + ' 帧（约 ' + (dupFrames / 30).toFixed(1) + 's）') : '未发现重复场景',
      summaryEn: runs.length ? (runs.length + ' duplicate segment(s), ' + dupFrames + ' frames (~' + (dupFrames / 30).toFixed(1) + 's)') : 'No duplicate scenes detected',
      findings: out, affected: dupFrames };
  }

  // —— 6. 文件完整性 ——
  function integrity(ds) {
    var out = [], score = 100;
    if (ds.source === 'demo') {
      return { id: 'integrity', name: '文件完整性', nameEn: 'File integrity', score: 100, severity: 'ok',
        summary: '演示数据集结构完整（仿真）', summaryEn: 'Demo dataset structurally complete (simulated)',
        findings: [], affected: 0 };
    }
    var m = ds.meta || {};
    if (m.trailingMagicOk === false) { score -= 40; out.push(finding(null, '缺失尾部 magic', 'Missing trailing magic', '文件可能被截断', 'File may be truncated')); }
    if (m.hasFooter === false) { score -= 25; out.push(finding(null, '缺失 Footer 记录', 'Missing Footer record', '文件未正常关闭', 'File not closed properly')); }
    if (m.indexed === false) { score -= 15; out.push(finding(null, '无 Chunk 索引', 'No Chunk index', '无法按时间随机读', 'Cannot random-read by time')); }
    (ds.problems || []).forEach(function (p) { out.push(finding(null, p.message, p.messageEn || p.message, p.severity, p.severity)); });
    return { id: 'integrity', name: '文件完整性', nameEn: 'File integrity', score: clamp(score), severity: sev(score),
      summary: score === 100 ? 'magic / 索引 / 结构完整' : '发现 ' + out.length + ' 处结构问题',
      summaryEn: score === 100 ? 'magic / index / structure intact' : out.length + ' structural issue(s) found',
      findings: out, affected: out.length };
  }

  /**
   * 跑全套体检，输出报告
   */
  function run(ds) {
    if (!ds || !ds.frames || !ds.frames.length) {
      return { healthScore: 0, grade: 'N/A', metrics: [], totalFindings: 0, dataset: '' };
    }
    var metrics = [timeSync(ds), frameDrop(ds), calibDrift(ds), topicMissing(ds), duplicate(ds), integrity(ds)];
    // 加权评分
    var totalW = 0, weighted = 0;
    metrics.forEach(function (m) {
      var meta = METRICS.filter(function (x) { return x.id === m.id; })[0];
      totalW += meta.weight;
      weighted += m.score * meta.weight;
    });
    var healthScore = Math.round(weighted / totalW);
    var grade = healthScore >= 90 ? 'A' : healthScore >= 75 ? 'B' : healthScore >= 60 ? 'C' : 'D';
    var totalFindings = metrics.reduce(function (s, m) { return s + m.findings.length; }, 0);
    return {
      dataset: ds.meta.name,
      generatedAt: new Date().toISOString(),
      toolVersion: '0.1.0',
      ruleSet: activePackId(),
      healthScore: healthScore,
      grade: grade,
      metrics: metrics,
      totalFindings: totalFindings,
      verdict: healthScore >= 85 ? '可用于训练' : healthScore >= 65 ? '建议清洗后使用' : '不建议直接用于训练',
      verdictEn: healthScore >= 85 ? 'Ready for training' : healthScore >= 65 ? 'Clean before use' : 'Not recommended for training'
    };
  }

  /**
   * Episode 级逐条打分：把一段录制切成 N 个片段，每个片段独立跑同一套 6 项诊断。
   * 这是"数据体检"从文件级下沉到样本级的关键——训练管线消费的是 episode，
   * 不是整个文件。每个片段复用 run()，阈值沿用当前规则包，保证与整体报告口径一致。
   * @param {object} ds  数据集
   * @param {object} opts { framesPerEpisode: 30, threshold: 65 }
   * @returns {Array} 每个 episode 的评分与帧区间
   */
  function runEpisodes(ds, opts) {
    opts = opts || {};
    if (!ds || !ds.frames || !ds.frames.length) return [];
    var span = Math.max(1, opts.framesPerEpisode || 30); // 默认 30 帧 ≈ 1s @30fps
    var threshold = opts.threshold != null ? opts.threshold : 65;
    var frames = ds.frames, out = [];
    for (var start = 0; start < frames.length; start += span) {
      var slice = frames.slice(start, Math.min(start + span, frames.length));
      if (!slice.length) continue;
      // 子数据集仅替换 frames，其余元数据沿用父级；文件级问题不重复计入片段
      var sub = {
        source: ds.source, meta: ds.meta, channels: ds.channels,
        cameraPeriodUs: ds.cameraPeriodUs, problems: [], frames: slice
      };
      var rep = run(sub);
      // 该片段最该关注的 3 类问题（按分数升序）
      var topIssues = rep.metrics
        .filter(function (m) { return m.severity !== 'ok'; })
        .sort(function (a, b) { return a.score - b.score; })
        .slice(0, 3)
        .map(function (m) {
          return { id: m.id, name: m.name, nameEn: m.nameEn, score: m.score, severity: m.severity };
        });
      // 可用性判定：加权分达标 "且" 无 critical 级缺陷。
      // 只用一个平均分会被稀释——画面完全冻结(duplicate=0)的片段整体仍有 85 分，
      // 但这样的样本进训练集就是 garbage。训练管线按 episode 消费，故 critical 一票否决。
      var hasCritical = rep.metrics.some(function (m) { return m.severity === 'critical'; });
      var keep = rep.healthScore >= threshold && !hasCritical;
      var dropReason = null, dropReasonEn = null;
      if (!keep) {
        if (hasCritical) {
          dropReason = '含致命缺陷：' + topIssues.filter(function (i) { return i.severity === 'critical'; })
            .map(function (i) { return i.name; }).join('、');
          dropReasonEn = 'Critical defect: ' + topIssues.filter(function (i) { return i.severity === 'critical'; })
            .map(function (i) { return i.nameEn; }).join(', ');
        } else {
          dropReason = '健康分 ' + rep.healthScore + ' 低于阈值 ' + threshold;
          dropReasonEn = 'Health score ' + rep.healthScore + ' below threshold ' + threshold;
        }
      }
      out.push({
        id: 'EP' + String(out.length + 1).padStart(2, '0'),
        index: out.length,
        startFrame: slice[0].i,
        endFrame: slice[slice.length - 1].i,
        startUs: slice[0].t,
        endUs: slice[slice.length - 1].t,
        frameCount: slice.length,
        healthScore: rep.healthScore,
        grade: rep.grade,
        verdict: rep.verdict,
        verdictEn: rep.verdictEn,
        topIssues: topIssues,
        // 缺陷特征向量：6 维各自的"问题强度"(100 - score)，供本地相似片段检索用。
        // 用问题构成而非总分做相似度，才能找到"同类失败"而非"同样高分"。
        features: rep.metrics.map(function (m) { return 100 - m.score; }),
        keep: keep,
        dropReason: dropReason,
        dropReasonEn: dropReasonEn || null
      });
    }
    return out;
  }

  /**
   * 生成"干净数据集选择清单"——派生层，只标注保留哪些帧区间，
   * 不修改、不复制原始文件（与零上传 / 可复算的定位一致）。
   */
  function buildCleanSelection(ds, episodes, threshold) {
    threshold = threshold != null ? threshold : 65;
    var kept = episodes.filter(function (e) { return e.keep; });
    var dropped = episodes.filter(function (e) { return !e.keep; });
    function sum(field) { return episodes.reduce(function (s, e) { return s + e[field]; }, 0); }
    function slim(e) {
      return { id: e.id, index: e.index, startFrame: e.startFrame, endFrame: e.endFrame,
        startUs: e.startUs, endUs: e.endUs, frameCount: e.frameCount,
        healthScore: e.healthScore, grade: e.grade };
    }
    var keptFrames = kept.reduce(function (s, e) { return s + e.frameCount; }, 0);
    var totalFrames = sum('frameCount');
    return {
      schema: 'robotpulse-clean-selection/v1',
      source: (ds && ds.meta && ds.meta.name) || '',
      ruleSet: activePackId(),
      threshold: threshold,
      generatedAt: new Date().toISOString(),
      derivative: true,
      sourceModified: false,
      note: '派生选择清单：仅标注保留片段的帧区间，不修改或复制原始文件。',
      noteEn: 'Derivative manifest: marks frame ranges to keep; source file is never modified or copied.',
      summary: {
        totalEpisodes: episodes.length,
        keptEpisodes: kept.length,
        droppedEpisodes: dropped.length,
        totalFrames: totalFrames,
        keptFrames: keptFrames,
        keptRatio: totalFrames ? +(keptFrames / totalFrames).toFixed(3) : 0
      },
      kept: kept.map(slim),
      dropped: dropped.map(function (e) {
        var o = slim(e); o.topIssues = e.topIssues; o.verdict = e.verdict; o.verdictEn = e.verdictEn;
        o.dropReason = e.dropReason; o.dropReasonEn = e.dropReasonEn; return o;
      })
    };
  }

  RO.diagnostics = {
    run: run, METRICS: METRICS, sev: sev, setThresholds: setThresholds,
    activePackId: activePackId, runEpisodes: runEpisodes, buildCleanSelection: buildCleanSelection
  };
})(typeof window !== 'undefined' ? window : globalThis);
