/**
 * recovery.js — 失败恢复数据包（阶段 1）
 * ------------------------------------------------------------
 * 输入：原始帧 + episode 质检结果 + 可选人工标注。
 * 输出：可追溯的 success / failure / recovery 片段，以及每个片段的去向：
 *   sft_candidate  可进入 SFT 候选集（演示或人工验证）
 *   review         需人工确认（真实日志但缺少任务语义）
 *   evaluation     失败样本，只进评测/世界模型，不进 SFT 正样本
 *
 * 重要边界：程序不能从"画面恢复"推断"任务成功"。真实 MCAP 默认只产生
 * 启发式候选；只有人工标注或演示数据才标记为 sft_candidate。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var FAILURE_TYPES = {
    'duplicate': 'frozen_observation',
    'time-sync': 'time_sync_offset',
    'frame-drop': 'frame_gap',
    'calib-drift': 'calibration_drift',
    'topic-missing': 'missing_sensor_topic',
    'integrity': 'container_integrity',
    'low_score': 'unclassified_low_quality'
  };

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function round(v) { return Math.round(v * 100) / 100; }
  function safeName(s) { return String(s || 'dataset').replace(/[^a-zA-Z0-9_.-]+/g, '_'); }

  function failureType(ep) {
    var critical = (ep.topIssues || []).filter(function (x) { return x.severity === 'critical'; });
    var issue = critical[0] || (ep.topIssues || [])[0];
    return FAILURE_TYPES[issue && issue.id] || 'unclassified_low_quality';
  }

  function frameSlice(ds, startFrame, endFrame) {
    if (!ds || !ds.frames) return [];
    return ds.frames.filter(function (f) { return f.i >= startFrame && f.i <= endFrame; });
  }

  function alignment(ds, startFrame, endFrame) {
    var frames = frameSlice(ds, startFrame, endFrame);
    if (!frames.length) return { aligned: false, confidence: 0, reason: 'empty_frame_range' };
    var withAction = frames.filter(function (f) { return Array.isArray(f.joints) && f.joints.length > 0; }).length;
    var withObs = frames.filter(function (f) { return f.imageHash != null; }).length;
    var withTime = frames.filter(function (f) { return Number.isFinite(f.t) && Number.isFinite(f.cameraT); }).length;
    var confidence = (withAction / frames.length * 0.45 + withObs / frames.length * 0.35 + withTime / frames.length * 0.20);
    return {
      aligned: confidence >= 0.95,
      confidence: round(confidence),
      reason: confidence >= 0.95 ? 'frame_action_observation_aligned' : 'partial_or_placeholder_channels'
    };
  }

  function makeSegment(ds, ep, kind, startFrame, endFrame, evidence, failure, note, noteEn) {
    var a = alignment(ds, startFrame, endFrame);
    var destination = kind === 'failure' ? 'evaluation'
      : (evidence === 'simulated' || evidence === 'human_verified') ? 'sft_candidate' : 'review';
    var quality = clamp(Math.round((ep.healthScore * 0.65 + a.confidence * 100 * 0.35)), 0, 100);
    return {
      id: 'SEG-' + ep.id + '-' + kind.toUpperCase(),
      sourceEpisode: ep.id,
      taskId: (ds.meta && ds.meta.taskId) || null,
      kind: kind,
      startFrame: startFrame,
      endFrame: endFrame,
      startUs: ep.startUs,
      endUs: ep.endUs,
      frameCount: Math.max(0, endFrame - startFrame + 1),
      failureType: failure || null,
      destination: destination,
      evidence: evidence,
      qualityScore: quality,
      alignment: a,
      observationRefs: {
        imageHashes: frameSlice(ds, startFrame, endFrame).map(function (f) { return f.imageHash; }).filter(function (x) { return x != null; }).slice(0, 64),
        frameIds: frameSlice(ds, startFrame, endFrame).map(function (f) { return f.i; }).slice(0, 64)
      },
      actions: frameSlice(ds, startFrame, endFrame).map(function (f) {
        return { frame: f.i, timeUs: f.t, joints: Array.isArray(f.joints) ? f.joints.slice() : null };
      }).slice(0, 64),
      previousFrame: startFrame > 0 ? startFrame - 1 : null,
      nextFrame: endFrame + 1,
      note: note || '',
      noteEn: noteEn || ''
    };
  }

  function normalizeAnnotations(input) {
    var out = {};
    if (!input) return out;
    var list = Array.isArray(input) ? input : (input.episodes || []);
    list.forEach(function (a) {
      if (!a || !a.episodeId) return;
      if (['success', 'failure', 'recovery'].indexOf(a.outcome) < 0) return;
      out[String(a.episodeId)] = a;
    });
    return out;
  }

  function build(ds, episodes, opts) {
    opts = opts || {};
    if (!ds || !Array.isArray(episodes) || !episodes.length) {
      throw new Error('recovery_pack_requires_episodes');
    }
    var annotations = normalizeAnnotations(opts.annotations);
    var hasHuman = Object.keys(annotations).length > 0;
    var baseEvidence = ds.source === 'demo' ? 'simulated' : 'heuristic';
    var evidence = hasHuman && ds.source !== 'demo' ? 'mixed' : baseEvidence;
    var segments = [];
    var warnings = [];
    var recoveryEpisodes = {};
    var noCleanWindows = [];

    episodes.forEach(function (ep, idx) {
      var ann = annotations[ep.id];
      // 该 episode 已作为更早失败的恢复窗口入包，避免同一帧区间重复导出两次。
      if (!ann && ep.keep && recoveryEpisodes[ep.id]) return;
      var outcome = ann ? ann.outcome : (ep.keep ? 'success' : 'failure');
      var failure = outcome === 'success' ? null : (ann && ann.failureType) || failureType(ep);
      var start = ann && Number.isInteger(ann.startFrame) ? clamp(ann.startFrame, ep.startFrame, ep.endFrame) : ep.startFrame;
      var end = ann && Number.isInteger(ann.endFrame) ? clamp(ann.endFrame, start, ep.endFrame) : ep.endFrame;
      var note = ann && ann.note;
      var noteEn = ann && ann.noteEn;
      segments.push(makeSegment(ds, ep, outcome, start, end, ann ? 'human_verified' : baseEvidence, failure, note, noteEn));

      // 未人工标注时，只在被拒片段之后寻找第一个干净片段作为"候选恢复窗口"。
      // 它是时序候选，不是任务成功证明；真实日志因此不会自动进入 SFT。
      if (outcome === 'failure' && !ann) {
        var next = null;
        for (var j = idx + 1; j < episodes.length; j++) {
          if (episodes[j].keep) { next = episodes[j]; break; }
        }
        if (next && !recoveryEpisodes[next.id]) {
          var recovery = makeSegment(ds, next, 'recovery', next.startFrame, next.endFrame, baseEvidence, null,
            '失败片段之后的首个干净窗口，需人工确认是否完成恢复',
            'First clean window after the failure; human confirmation required to call it a recovery');
          recovery.id = 'SEG-' + ep.id + '-RECOVERY-' + next.id;
          recovery.recoveredFrom = ep.id;
          segments.push(recovery);
          recoveryEpisodes[next.id] = true;
        } else if (!next) {
          noCleanWindows.push(ep.id);
        }
      }
    });

    var counts = { success: 0, failure: 0, recovery: 0, sftCandidates: 0, review: 0, evaluation: 0 };
    segments.forEach(function (s) {
      counts[s.kind]++;
      if (s.destination === 'sft_candidate') counts.sftCandidates++;
      if (s.destination === 'review') counts.review++;
      if (s.destination === 'evaluation') counts.evaluation++;
    });
    if (noCleanWindows.length) warnings.push({ episodeIds: noCleanWindows, code: 'no_following_clean_window',
      message: noCleanWindows.length + ' 个失败片段之后没有干净窗口，不能生成恢复候选',
      messageEn: noCleanWindows.length + ' failure episode(s) have no following clean window; no recovery candidate was generated' });
    if (evidence === 'heuristic') warnings.push({ code: 'semantic_labels_missing',
      message: '真实日志缺少任务结果标注：成功/恢复片段进入 review，不自动进入 SFT',
      messageEn: 'Real logs lack task-outcome labels: success/recovery segments stay in review and never auto-enter SFT' });

    return {
      schema: 'robotpulse.recovery-pack.v1',
      id: 'recovery-' + Date.now(),
      source: safeName(ds.meta && ds.meta.name),
      sourceFormat: (ds.meta && (ds.meta.formatEn || ds.meta.format)) || 'unknown',
      generatedAt: new Date().toISOString(),
      toolVersion: '0.2.0',
      evidence: evidence,
      derivative: true,
      sourceModified: false,
      privacy: 'browser_local',
      summary: {
        episodes: episodes.length,
        segments: segments.length,
        counts: counts,
        candidateRecoveryRate: episodes.length ? round(counts.recovery / Math.max(1, counts.failure)) : 0
      },
      warnings: warnings,
      segments: segments
    };
  }

  function validatePack(pack) {
    if (!pack || pack.schema !== 'robotpulse.recovery-pack.v1' || !Array.isArray(pack.segments)) return false;
    return pack.segments.every(function (s) {
      return s && typeof s.id === 'string' && typeof s.sourceEpisode === 'string' &&
        ['success', 'failure', 'recovery'].indexOf(s.kind) >= 0 &&
        ['sft_candidate', 'review', 'evaluation'].indexOf(s.destination) >= 0 &&
        Number.isInteger(s.startFrame) && Number.isInteger(s.endFrame) && s.endFrame >= s.startFrame;
    });
  }

  RO.recovery = {
    build: build,
    validatePack: validatePack,
    failureType: failureType,
    FAILURE_TYPES: FAILURE_TYPES
  };
})(typeof window !== 'undefined' ? window : globalThis);
