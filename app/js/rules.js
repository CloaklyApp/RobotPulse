/**
 * rules.js — 体检规则手册（可解释性 / 可审计）
 * -------------------------------------------------------------------
 * 把每条诊断的"依据"讲清楚：规则ID、检测信号、判定阈值、修复建议、
 * 对应 ROS 话题。让报告从"一个分数"变成"可复核的工程结论"——
 * 这是云端黑盒做不到的信任优势。纯数据，无副作用。
 * 每条规则保留中英文字段，渲染层按当前语言选择。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var RULES = {
    'time-sync': {
      code: 'TS-01',
      signal: '相机时间戳与主时钟偏差 |cameraT − t|',
      signalEn: 'Camera timestamp vs. master clock |cameraT − t|',
      threshold: '> 50 ms 记一次异常',
      thresholdEn: '> 50 ms counts as one anomaly',
      fix: '检查相机驱动时间戳来源、硬件触发同步（PTP/genlock），确认回放时钟基准',
      fixEn: 'Check camera driver timestamp source, hardware trigger sync (PTP/genlock), and verify the replay clock base',
      topics: ['/camera/color', '/imu'],
      why: '多模态融合依赖时间对齐；偏差会让标定、融合、标注全部失准',
      whyEn: 'Multimodal fusion depends on time alignment; skew corrupts calibration, fusion and annotation'
    },
    'frame-drop': {
      code: 'FD-02',
      signal: '相邻帧时间间隔 Δt',
      signalEn: 'Inter-frame interval Δt',
      threshold: '> 2 × 标称周期（30fps ≈ 33ms）',
      thresholdEn: '> 2 × nominal period (30fps ≈ 33ms)',
      fix: '排查采集端掉帧、带宽饱和或时间戳跳变；确认是否人为降采样',
      fixEn: 'Investigate capture-side frame drops, bandwidth saturation or timestamp jumps; confirm no intentional downsampling',
      topics: ['/camera/color', '/camera/depth'],
      why: '丢帧会让轨迹不连续，训练时产生错误的时序监督信号',
      whyEn: 'Frame drops break trajectory continuity and produce wrong temporal supervision during training'
    },
    'calib-drift': {
      code: 'CD-03',
      signal: '图像-点云投影残差 projResidual',
      signalEn: 'Image-to-point-cloud projection residual',
      threshold: '> 5 px',
      thresholdEn: '> 5 px',
      fix: '重新做内外参标定；检查标定板、传感器松动与温漂',
      fixEn: 'Recalibrate intrinsics/extrinsics; check the calibration board, sensor looseness and thermal drift',
      topics: ['/camera/color', '/camera/depth'],
      why: '标定漂移直接破坏 3D-2D 对应关系，感知标注不可信',
      whyEn: 'Calibration drift breaks 3D-2D correspondence, making perception annotations unreliable'
    },
    'topic-missing': {
      code: 'TM-04',
      signal: '关键话题在线时间占比',
      signalEn: 'Online-time ratio of critical topics',
      threshold: '< 99% 记为该话题中断',
      thresholdEn: '< 99% is treated as an interrupted topic',
      fix: '核对 recorder 的话题白名单、节点生命周期与录制起止时间',
      fixEn: 'Verify the recorder topic whitelist, node lifecycle and recording start/stop times',
      topics: ['/force_torque', '/joint_states'],
      why: '缺失模态会让数据集"看起来完整、实际少一路"，训练后才发现',
      whyEn: 'A missing modality makes a dataset "look complete but lack one stream" — only discovered after training'
    },
    'duplicate': {
      code: 'DP-05',
      signal: '连续帧感知哈希相同',
      signalEn: 'Identical perceptual hash across consecutive frames',
      threshold: '连续 ≥ 4 帧判定为冻结/重复',
      thresholdEn: '≥ 4 consecutive frames are treated as frozen/duplicate',
      fix: '检查相机是否卡顿、录制是否重复写入、是否需要去重',
      fixEn: 'Check for camera stutter, duplicate writes during recording, or the need for deduplication',
      topics: ['/camera/color'],
      why: '重复帧浪费存储并在训练集里造成分布偏斜',
      whyEn: 'Duplicate frames waste storage and skew the distribution in the training set'
    },
    'integrity': {
      code: 'IN-06',
      signal: 'MCAP magic / footer / chunk 索引',
      signalEn: 'MCAP magic / footer / chunk index',
      threshold: '缺失任一结构记缺陷',
      thresholdEn: 'Any missing structure counts as a defect',
      fix: '用 WASM recover 重建索引，或重新录制确保正常关闭',
      fixEn: 'Rebuild the index with WASM recover, or re-record ensuring a clean shutdown',
      topics: ['*.mcap'],
      why: '结构损坏的文件在随机读、切分和回放时会失败',
      whyEn: 'Structurally damaged files fail on random read, splitting and replay'
    }
  };

  function get(id) { return RULES[id] || null; }
  function all() { return RULES; }

  RO.rules = { get: get, all: all, RULES: RULES };
})(typeof window !== 'undefined' ? window : globalThis);
