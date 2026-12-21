/**
 * adapters.js — 训练适配器（阶段 3）
 * ------------------------------------------------------------
 * 只实现两个有明确语义、可立即验证的适配器：
 *   1. sft-jsonl        通用 SFT 对话 JSONL（动作作为 assistant 内容）
 *   2. lerobot-manifest  LeRobot Dataset v3 episode manifest（不含媒体本体）
 *
 * OpenVLA / pi0 不在没有真实客户 schema 时猜测字段；适配器注册表保留
 * 扩展点，但 UI 不展示不可用选项。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var ADAPTERS = [
    { id: 'sft-jsonl', name: 'SFT JSONL', available: true, description: 'Generic conversation JSONL with action sequences and provenance.' },
    { id: 'lerobot-manifest', name: 'LeRobot v3 manifest', available: true, description: 'Episode/frame manifest for a LeRobot Dataset v3 importer; media is referenced, not embedded.' }
  ];

  function eligibleSegments(pack) {
    if (!pack || !Array.isArray(pack.segments)) return [];
    return pack.segments.filter(function (s) {
      return s.destination === 'sft_candidate' && s.kind !== 'failure' && Array.isArray(s.actions) && s.actions.length > 0;
    });
  }

  function taskOf(s) { return s.taskId || ('recovery:' + s.kind); }
  function instruction(s) {
    if (s.kind === 'recovery') return 'Recover from ' + (s.failureType || 'the observed failure') + ' using the aligned observation-action sequence.';
    return 'Execute the task using the aligned observation-action sequence.';
  }

  function toSft(pack) {
    var segments = eligibleSegments(pack);
    if (!segments.length) throw new Error('no_sft_candidates');
    return segments.map(function (s) {
      return {
        id: s.id,
        task: taskOf(s),
        messages: [
          { role: 'user', content: instruction(s) },
          { role: 'assistant', content: JSON.stringify({ actions: s.actions.map(function (a) { return a.joints; }), frameRefs: s.actions.map(function (a) { return a.frame; }) }) }
        ],
        metadata: {
          sourceEpisode: s.sourceEpisode,
          kind: s.kind,
          evidence: s.evidence,
          qualityScore: s.qualityScore,
          alignmentConfidence: s.alignment && s.alignment.confidence,
          source: pack.source,
          sourceSchema: pack.schema
        }
      };
    });
  }

  function toLeRobot(pack) {
    var segments = eligibleSegments(pack);
    if (!segments.length) throw new Error('no_sft_candidates');
    var episodes = segments.map(function (s, episodeIndex) {
      return {
        episode_index: episodeIndex,
        id: s.id,
        tasks: [taskOf(s)],
        length: s.actions.length,
        frames: s.actions.map(function (a, i) {
          return {
            frame_index: i,
            timestamp: round(a.timeUs != null ? a.timeUs / 1000000 : i / 30),
            observation: { state: a.joints, image_ref: s.observationRefs && s.observationRefs.imageHashes ? s.observationRefs.imageHashes[i] || null : null },
            action: a.joints,
            source_frame: a.frame
          };
        }),
        provenance: { sourceEpisode: s.sourceEpisode, kind: s.kind, evidence: s.evidence, qualityScore: s.qualityScore }
      };
    });
    var actionDim = segments[0].actions[0] && Array.isArray(segments[0].actions[0].joints) ? segments[0].actions[0].joints.length : 0;
    return {
      schema: 'robotpulse.lerobot-adapter.v1',
      target: 'LeRobot Dataset v3',
      generatedAt: new Date().toISOString(),
      source: pack.source,
      sourceSchema: pack.schema,
      mediaEmbedded: false,
      note: 'Manifest only. Import media using source_frame/image_ref from the original log. Demo image refs are synthetic and are not a trainable visual dataset.',
      meta: { fps: 30, robot_type: 'unknown', features: { 'observation.state': { dtype: 'float32', shape: [actionDim] }, action: { dtype: 'float32', shape: [actionDim] } } },
      episodes: episodes
    };
  }

  function round(v) { return Math.round(v * 1000000) / 1000000; }

  function validateOutput(adapterId, output) {
    if (adapterId === 'sft-jsonl') {
      if (!Array.isArray(output) || !output.length) return false;
      return output.every(function (r) { return r && r.id && Array.isArray(r.messages) && r.messages.length === 2 && r.metadata && r.metadata.sourceEpisode; });
    }
    if (adapterId === 'lerobot-manifest') {
      return !!(output && output.schema === 'robotpulse.lerobot-adapter.v1' && Array.isArray(output.episodes) && output.episodes.length && output.episodes.every(function (e) { return Array.isArray(e.frames) && e.frames.length > 0; }));
    }
    return false;
  }

  function exportPack(pack, adapterId) {
    if (!RO.recovery || !RO.recovery.validatePack(pack)) throw new Error('invalid_recovery_pack');
    var adapter = ADAPTERS.filter(function (a) { return a.id === adapterId && a.available; })[0];
    if (!adapter) throw new Error('unsupported_adapter');
    var output, content, mime;
    if (adapterId === 'sft-jsonl') {
      output = toSft(pack);
      content = output.map(function (r) { return JSON.stringify(r); }).join('\n') + '\n';
      mime = 'application/x-ndjson';
    } else {
      output = toLeRobot(pack);
      content = JSON.stringify(output, null, 2);
      mime = 'application/json';
    }
    if (!validateOutput(adapterId, output)) throw new Error('adapter_output_validation_failed');
    var base = String(pack.source || 'dataset').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_.-]+/g, '_');
    return {
      adapter: adapterId,
      filename: base + (adapterId === 'sft-jsonl' ? '.sft.jsonl' : '.lerobot-manifest.json'),
      mime: mime,
      content: content,
      records: adapterId === 'sft-jsonl' ? output.length : output.episodes.length,
      skipped: pack.segments.length - eligibleSegments(pack).length,
      mediaEmbedded: adapterId !== 'lerobot-manifest' ? false : false
    };
  }

  RO.adapters = { list: function () { return ADAPTERS.slice(); }, exportPack: exportPack, validateOutput: validateOutput, eligibleSegments: eligibleSegments };
})(typeof window !== 'undefined' ? window : globalThis);
