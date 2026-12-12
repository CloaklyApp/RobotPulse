/**
 * rules.js — 体检规则手册（可解释性 / 可审计）
 * -------------------------------------------------------------------
 * 把每条诊断的"依据"讲清楚：规则ID、检测信号、判定阈值、修复建议、
 * 对应 ROS 话题。让报告从"一个分数"变成"可复核的工程结论"——
 * 这是云端黑盒做不到的信任优势。纯数据，无副作用。
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var RULES = {
    'time-sync': {
      code: 'TS-01',
      signal: '相机时间戳与主时钟偏差 |cameraT − t|',
      threshold: '> 50 ms 记一次异常',
      fix: '检查相机驱动时间戳来源、硬件触发同步（PTP/genlock），确认回放时钟基准',
      topics: ['/camera/color', '/imu'],
      why: '多模态融合依赖时间对齐；偏差会让标定、融合、标注全部失准'
    },
    'frame-drop': {
      code: 'FD-02',
      signal: '相邻帧时间间隔 Δt',
      threshold: '> 2 × 标称周期（30fps ≈ 33ms）',
      fix: '排查采集端掉帧、带宽饱和或时间戳跳变；确认是否人为降采样',
      topics: ['/camera/color', '/camera/depth'],
      why: '丢帧会让轨迹不连续，训练时产生错误的时序监督信号'
    },
    'calib-drift': {
      code: 'CD-03',
      signal: '图像-点云投影残差 projResidual',
      threshold: '> 5 px',
      fix: '重新做内外参标定；检查标定板、传感器松动与温漂',
      topics: ['/camera/color', '/camera/depth'],
      why: '标定漂移直接破坏 3D-2D 对应关系，感知标注不可信'
    },
    'topic-missing': {
      code: 'TM-04',
      signal: '关键话题在线时间占比',
      threshold: '< 99% 记为该话题中断',
      fix: '核对 recorder 的话题白名单、节点生命周期与录制起止时间',
      topics: ['/force_torque', '/joint_states'],
      why: '缺失模态会让数据集"看起来完整、实际少一路"，训练后才发现'
    },
    'duplicate': {
      code: 'DP-05',
      signal: '连续帧感知哈希相同',
      threshold: '连续 ≥ 4 帧判定为冻结/重复',
      fix: '检查相机是否卡顿、录制是否重复写入、是否需要去重',
      topics: ['/camera/color'],
      why: '重复帧浪费存储并在训练集里造成分布偏斜'
    },
    'integrity': {
      code: 'IN-06',
      signal: 'MCAP magic / footer / chunk 索引',
      threshold: '缺失任一结构记缺陷',
      fix: '用 WASM recover 重建索引，或重新录制确保正常关闭',
      topics: ['*.mcap'],
      why: '结构损坏的文件在随机读、切分和回放时会失败'
    }
  };

  function get(id) { return RULES[id] || null; }
  function all() { return RULES; }

  RO.rules = { get: get, all: all, RULES: RULES };
})(typeof window !== 'undefined' ? window : globalThis);
