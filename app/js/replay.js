/**
 * replay.js — 多模态回放引擎（Canvas 程序化渲染，零依赖）
 * ---------------------------------------------------------------
 * 用 Canvas 2D 程序化绘制仿真传感器视图，避免依赖真实图像解码，
 * 让 MVP 在没有样例二进制数据时也能完整演示"回放 + 体检 + 定位"。
 *  - Image view：机械臂抓取桌面场景（随关节角变化）
 *  - Point cloud：俯视点云（桌面 + 目标物 + 机械臂末端）
 *  - 曲线：IMU / 关节角时序
 */
(function (global) {
  'use strict';
  var RO = global.RO = global.RO || {};

  function ReplayEngine(opts) {
    this.ds = opts.dataset;
    this.f = this.ds.frames;
    this.idx = 0;
    this.playing = false;
    this.speed = 1;
    this.onFrame = opts.onFrame || function () {};
    this.ctx = {
      image: opts.imageCanvas ? opts.imageCanvas.getContext('2d') : null,
      cloud: opts.cloudCanvas ? opts.cloudCanvas.getContext('2d') : null,
      chart: opts.chartCanvas ? opts.chartCanvas.getContext('2d') : null
    };
    this.canvas = {
      image: opts.imageCanvas, cloud: opts.cloudCanvas, chart: opts.chartCanvas
    };
    this._timer = null;
  }

  ReplayEngine.prototype.frame = function () { return this.f[this.idx]; };
  ReplayEngine.prototype.count = function () { return this.f.length; };

  ReplayEngine.prototype.seek = function (i) {
    this.idx = Math.max(0, Math.min(this.f.length - 1, i | 0));
    this.render();
    this.onFrame(this.frame(), this.idx, this.f.length);
  };

  ReplayEngine.prototype.step = function (d) { this.seek(this.idx + (d || 1)); };

  ReplayEngine.prototype.play = function () {
    if (this.playing) return;
    this.playing = true;
    var self = this;
    this._timer = setInterval(function () {
      if (self.idx >= self.f.length - 1) { self.pause(); return; }
      // 每 33ms 推进一帧 * 速度
      self.step(Math.max(1, Math.round(self.speed)));
    }, 33);
  };
  ReplayEngine.prototype.pause = function () {
    this.playing = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  };
  ReplayEngine.prototype.toggle = function () { this.playing ? this.pause() : this.play(); };

  ReplayEngine.prototype.render = function () {
    var fr = this.frame();
    if (!fr) return;
    this.drawImage(fr);
    this.drawCloud(fr);
    this.drawChart(fr);
  };

  // —— 相机视图：机械臂抓取场景 ——
  ReplayEngine.prototype.drawImage = function (fr) {
    var c = this.canvas.image, ctx = this.ctx.image;
    if (!ctx) return;
    var W = c.width, H = c.height;
    ctx.fillStyle = '#0c1626'; ctx.fillRect(0, 0, W, H);

    // 桌面
    var horizon = H * 0.55;
    var grad = ctx.createLinearGradient(0, horizon, 0, H);
    grad.addColorStop(0, '#1b2a3f'); grad.addColorStop(1, '#0e1828');
    ctx.fillStyle = grad; ctx.fillRect(0, horizon, W, H - horizon);
    ctx.strokeStyle = '#24344d'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, horizon); ctx.lineTo(W, horizon); ctx.stroke();

    // 目标方块（抓取物）
    var cx = W * fr.cube.x, cy = H * fr.cube.y, s = H * 0.09;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx - s / 2, cy - s / 2, s, s);
    ctx.strokeStyle = '#fbbf24'; ctx.strokeRect(cx - s / 2, cy - s / 2, s, s);

    // 机械臂（用关节角画多段连杆）
    var baseX = W * 0.12, baseY = H * 0.9;
    var px = baseX, py = baseY;
    var segs = [H * 0.22, H * 0.18, H * 0.14];
    var ang = fr.joints;
    ctx.strokeStyle = '#22d3a6'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (var k = 0; k < 3; k++) {
      var a = -Math.PI / 2 + (ang[k] || 0) * 0.6;
      var nx = px + Math.cos(a) * segs[k], ny = py + Math.sin(a) * segs[k];
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); ctx.stroke();
      ctx.fillStyle = '#0d9488'; ctx.beginPath(); ctx.arc(nx, ny, 6, 0, 7); ctx.fill();
      px = nx; py = ny;
    }
    // 夹爪
    var open = 6 + (ang[5] || 0) * 10;
    ctx.strokeStyle = '#5b8def'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - open, py + 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + open, py + 14); ctx.stroke();

    // 标定漂移可视化：画出图像与点云的投影偏差线
    if (fr.projResidual > 5) {
      ctx.strokeStyle = 'rgba(239,68,68,.7)'; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + fr.projResidual * 3, cy - fr.projResidual * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    // 重复场景水印
    if (fr.imageHash && fr.imageHash.indexOf('dup') === 0) {
      ctx.fillStyle = 'rgba(245,158,11,.9)'; ctx.font = 'bold 13px sans-serif';
      ctx.fillText('⚠ 冻结帧', 10, 20);
    }

    // HUD
    ctx.fillStyle = 'rgba(11,18,32,.75)'; ctx.fillRect(0, H - 22, W, 22);
    ctx.fillStyle = '#94a3b8'; ctx.font = '11px monospace';
    ctx.fillText('/camera/color  1920×1080  30fps', 8, H - 7);
    ctx.fillStyle = fr.projResidual > 5 ? '#ef4444' : '#22d3a6';
    ctx.fillText('residual ' + fr.projResidual.toFixed(1) + 'px', W - 130, H - 7);
  };

  // —— 点云俯视：桌面 + 目标 + 末端 ——
  ReplayEngine.prototype.drawCloud = function (fr) {
    var c = this.canvas.cloud, ctx = this.ctx.cloud;
    if (!ctx) return;
    var W = c.width, H = c.height;
    ctx.fillStyle = '#0c1626'; ctx.fillRect(0, 0, W, H);
    var cx = W / 2, cy = H / 2;

    // 桌面网格点
    ctx.fillStyle = '#1f3a52';
    for (var gx = -5; gx <= 5; gx++) for (var gy = -4; gy <= 4; gy++) {
      ctx.fillRect(cx + gx * W / 13, cy + gy * H / 11, 2, 2);
    }
    // 目标物点云簇
    var ox = cx + (fr.cube.x - 0.5) * W * 0.5 + fr.ptOffset * 60;
    var oy = cy + (fr.cube.y - 0.6) * H * 0.6;
    ctx.fillStyle = '#f59e0b';
    for (var i = 0; i < 40; i++) {
      var a = i * 2.399, r = Math.sqrt(i) * 1.8;
      ctx.fillRect(ox + Math.cos(a) * r, oy + Math.sin(a) * r, 2, 2);
    }
    // 机械臂末端点云
    var ex = cx + fr.joints[0] * W * 0.3, ey = cy + fr.joints[1] * H * 0.3;
    ctx.fillStyle = '#22d3a6';
    for (var j = 0; j < 30; j++) {
      var b = j * 2.399, rr = Math.sqrt(j) * 1.5;
      ctx.fillRect(ex + Math.cos(b) * rr, ey + Math.sin(b) * rr, 2, 2);
    }
    // 十字准星
    ctx.strokeStyle = 'rgba(148,163,184,.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.font = '11px monospace';
    ctx.fillText('/camera/depth · PointCloud2', 8, 16);
  };

  // —— 时序曲线：IMU accel + 关节角 ——
  ReplayEngine.prototype.drawChart = function (fr) {
    var c = this.canvas.chart, ctx = this.ctx.chart;
    if (!ctx) return;
    var W = c.width, H = c.height;
    ctx.fillStyle = '#0c1626'; ctx.fillRect(0, 0, W, H);
    var idx = this.idx;
    var start = Math.max(0, idx - 120);

    function line(series, color, scale, base) {
      ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.beginPath();
      var first = true;
      for (var i = start; i <= idx; i++) {
        var x = (i - start) / Math.max(1, idx - start) * W;
        var y = base - series(i) * scale;
        if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    var self = this;
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();

    line(function (i) { return self.f[i].imu[0]; }, '#22d3a6', 18, H * 0.32);
    line(function (i) { return self.f[i].imu[1]; }, '#5b8def', 18, H * 0.32);
    line(function (i) { return self.f[i].joints[2]; }, '#f59e0b', 22, H * 0.78);

    // 当前位置竖线
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(W - 1, 0); ctx.lineTo(W - 1, H); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#94a3b8'; ctx.font = '10px monospace';
    ctx.fillText('/imu + /joint_states', 8, 14);
  };

  RO.ReplayEngine = ReplayEngine;
})(typeof window !== 'undefined' ? window : globalThis);
