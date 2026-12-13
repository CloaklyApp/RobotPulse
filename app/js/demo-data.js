/**
 * demo-data.js — 内置演示数据集生成器（零依赖）
 * ---------------------------------------------------------------
 * 程序化生成一份"机械臂桌面抓取"的多模态机器人日志，并注入 5 类真实缺陷，
 * 让体检引擎有可检测、可定位、可讲解的问题：
 *   ① 丢帧        frame 240–300（采样间隔被拉大）
 *   ② 时间同步偏差 frame 480–600（相机时间戳 +85ms）
 *   ③ 标定漂移    frame 640–780（投影残差 0.5px→12px）
 *   ④ 话题缺失    frame 400 之后（/force_torque 通道停传）
 *   ⑤ 重复场景    frame 120–180（画面冻结，感知哈希相同）
 *
 * 输出到 window.RO.demoDataset（普通 script，兼容 file:// 打开）
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  var US = 1000000;              // 1 秒 = 1e6 微秒
  var CAM_PERIOD = Math.round(US / 30); // 33333 us ≈ 30fps

  // 缺陷区间配置（体检引擎与讲解都引用同一份常量，保证一致）
  var DEFECTS = {
    frameDrop:   { start: 240, end: 300, desc: '相机采样间隔被拉大（疑似丢帧）' },
    timeSkew:    { start: 480, end: 600, offsetUs: 85000, desc: '相机时间戳相对 IMU 偏移 +85ms' },
    calibDrift:  { start: 640, end: 780, desc: '图像-点云投影残差逐渐增大（标定漂移）' },
    topicMissing:{ start: 400, desc: '/force_torque 力矩通道停传' },
    duplicate:   { start: 120, end: 180, desc: '相机画面冻结，重复场景' }
  };

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  // 稳定的伪随机（可复现）
  function rand(seed) {
    var x = Math.sin(seed * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  /**
   * 生成演示数据集
   * @param {number} seconds 时长（默认 30s）
   * @param {object} opts    { clean: true } 生成无缺陷的"干净基线"，用于回归对比演示
   */
  function generate(seconds, opts) {
    seconds = seconds || 30;
    opts = opts || {};
    var clean = !!opts.clean; // 干净模式：不注入任何缺陷，作为对照基线
    var total = seconds * 30; // 相机帧数
    var frames = [];
    var dupHash = 'dup-' + DEFECTS.duplicate.start; // 重复区间的感知哈希

    for (var i = 0; i < total; i++) {
      var t = i * CAM_PERIOD;                 // 主时钟（理想相机时间）
      var cameraT = t;
      var inTimeSkew = !clean && i >= DEFECTS.timeSkew.start && i < DEFECTS.timeSkew.end;
      if (inTimeSkew) cameraT = t + DEFECTS.timeSkew.offsetUs;

      // —— 丢帧：跳过部分帧，使相邻保留帧间隔 >2× 周期 ——
      var inDrop = !clean && i >= DEFECTS.frameDrop.start && i < DEFECTS.frameDrop.end;
      if (inDrop && i % 4 !== 0) continue;

      // —— 标定漂移：投影残差线性增长 ——
      var projResidual = 0.4 + rand(i) * 0.6;
      if (!clean && i >= DEFECTS.calibDrift.start && i < DEFECTS.calibDrift.end) {
        var k = (i - DEFECTS.calibDrift.start) / (DEFECTS.calibDrift.end - DEFECTS.calibDrift.start);
        projResidual = lerp(0.5, 12.5, k) + rand(i) * 0.5;
      } else if (!clean && i >= DEFECTS.calibDrift.end) {
        projResidual = 11.5 + rand(i); // 漂移后未重新标定，保持高位
      }

      // —— 重复场景：冻结在某一帧的画面 ——
      var inDup = !clean && i >= DEFECTS.duplicate.start && i < DEFECTS.duplicate.end;
      var poseI = inDup ? DEFECTS.duplicate.start : i; // 用冻结帧的位姿
      var hash = inDup ? dupHash : 'h' + i;

      // 机械臂周期抓取动作：6 个关节角
      var ph = poseI / total * Math.PI * 4;
      var joints = [
        Math.sin(ph) * 0.8,
        Math.cos(ph * 0.8) * 0.6 - 0.3,
        Math.sin(ph * 1.3 + 1) * 0.9,
        Math.cos(ph * 1.1) * 0.5,
        Math.sin(ph * 0.7) * 0.7,
        (inDup ? 0 : clamp((poseI - 200) / 300, 0, 1)) * 1.2 // 夹爪开合
      ];
      // IMU：由关节加速度粗算 + 噪声
      var imu = [
        Math.sin(ph) * 1.2 + (rand(i + 7) - 0.5) * 0.2,
        Math.cos(ph * 0.9) * 0.9 + (rand(i + 13) - 0.5) * 0.2,
        9.81 + Math.sin(ph * 1.2) * 0.4,
        (rand(i + 21) - 0.5) * 0.05,
        (rand(i + 29) - 0.5) * 0.05,
        Math.cos(ph) * 0.08
      ];
      // 点云的投影偏移（与标定漂移对应）
      var ptOffset = (projResidual - 0.5) * 0.02;

      frames.push({
        i: i,
        t: t,                       // 主时钟 us
        cameraT: cameraT,           // 相机时间戳 us（可能被注入偏差）
        imageHash: hash,
        projResidual: projResidual, // px
        ptOffset: ptOffset,
        joints: joints,
        imu: imu,
        hasForce: clean || i < DEFECTS.topicMissing.start,
        force: (clean || i < DEFECTS.topicMissing.start) ? [Math.sin(ph) * 4, Math.cos(ph) * 3, 2 + rand(i)] : null,
        // 颜色用于画面渲染：抓取目标方块位置随夹爪移动
        cube: { x: 0.5 + Math.sin(ph) * 0.18, y: 0.62 - clamp((poseI - 200) / 300, 0, 1) * 0.25 }
      });
    }

    var chanDefs = [
      { name: '/camera/color',   type: 'sensor_msgs/Image',        rate: 30,  key: true },
      { name: '/camera/depth',   type: 'sensor_msgs/PointCloud2',  rate: 30,  key: true },
      { name: '/imu',            type: 'sensor_msgs/Imu',          rate: 200, key: true },
      { name: '/joint_states',   type: 'trajectory_msgs/JointTrajectory', rate: 50, key: true },
      { name: '/force_torque',   type: 'geometry_msgs/WrenchStamped', rate: 100, key: false }
    ];

    return {
      source: 'demo',
      meta: {
        name: clean ? 'demo_arm_pick_30s_clean.mcap' : 'demo_arm_pick_30s.mcap',
        format: 'mcap (仿真)',
        formatEn: 'mcap (simulated)',
        durationUs: seconds * US,
        startTime: 0,
        endTime: seconds * US,
        messageCount: frames.length * 4 + frames.length / 2,
        size: 0,
        note: clean ? '程序化生成的干净基线数据（无缺陷），用于回归对比演示' : '程序化生成的机械臂抓取日志，内含 5 类注入缺陷，仅供演示',
        noteEn: clean ? 'Procedurally generated clean baseline (no defects), for regression comparison demo' : 'Procedurally generated robot arm pick log with 5 injected defects, for demo only'
      },
      channels: chanDefs,
      frames: frames,
      defects: DEFECTS,
      cameraPeriodUs: CAM_PERIOD
    };
  }

  RO.demo = { generate: generate, DEFECTS: DEFECTS, US: US, CAM_PERIOD: CAM_PERIOD };
})(typeof window !== 'undefined' ? window : globalThis);
