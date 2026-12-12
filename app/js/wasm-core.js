/**
 * wasm-core.js — WASM 转换核心的浏览器/Node 双端胶水层
 * ---------------------------------------------------------------
 * 加载策略（保证 file:// 双击可用）：
 *   1. 优先用 wasm-core-inline.js 里的 base64 内联模块（零网络请求）
 *   2. 其次 fetch('wasm-core/core.wasm')（http 服务模式）
 *   3. 都失败 → loaded=false，上层 UI 显示"降级为纯 JS"并隐藏相关功能
 *
 * 暴露 API（全部为同步调用）：
 *   WASMCore.ready        Promise<boolean>  加载完成信号
 *   WASMCore.loaded       boolean           是否真的跑在 WASM 上
 *   WASMCore.crc32(u8)    number            IEEE CRC32
 *   WASMCore.lz4Decompress(u8)  Uint8Array   LZ4 block 解压（失败 throw）
 *   WASMCore.recoverMcap(u8)    report       损坏 MCAP 扫描恢复
 *   WASMCore.writeMcap(cfg)     Uint8Array   结构化消息 → 合法 MCAP
 */
(function (global) {
  'use strict';

  var CORE = {
    ready: null,
    loaded: false,
    version: 0,
    _e: null    // wasm exports
  };

  // 视图每次动态创建：memory.grow 会分离旧 ArrayBuffer，缓存视图会失效
  function mem() { return new Uint8Array(CORE._e.memory.buffer); }
  function dv() { return new DataView(CORE._e.memory.buffer); }

  function allocAndCopy(bytes) {
    var ptr = CORE._e.alloc(bytes.length || 1);
    if (bytes.length) mem().set(bytes, ptr);
    return ptr;
  }

  // ---------- CRC32 ----------
  function crc32(u8) {
    if (!CORE.loaded) throw new Error('WASM 核心未加载');
    var ptr = allocAndCopy(u8);
    return CORE._e.crc32(ptr, u8.length) >>> 0;
  }

  // ---------- LZ4 ----------
  function lz4Decompress(u8) {
    if (!CORE.loaded) throw new Error('WASM 核心未加载');
    var src = allocAndCopy(u8);
    var dst = CORE._e.alloc(u8.length * 32 + 4096);
    var n = CORE._e.lz4Decompress(src, u8.length, dst, u8.length * 32 + 4096);
    if (n < 0) {
      var why = { 1: '输出缓冲不足', 2: '源数据截断', 3: '非法匹配偏移' }[(-n)] || '未知错误';
      throw new Error('LZ4 解压失败：' + why);
    }
    return mem().slice(dst, dst + n);
  }

  // ---------- recover ----------
  // 输出布局见 wasm-core/assembly/index.ts：头 32 字节 + 每条消息 24 字节
  function recoverMcap(u8) {
    if (!CORE.loaded) throw new Error('WASM 核心未加载');
    var src = allocAndCopy(u8);
    // 预算输出容量：理论上限 = 头 + 消息数×24；消息最多 ≈ len/31（最小 message record ≈ 31 字节）
    var maxMsgs = Math.max(16, Math.ceil(u8.length / 31) + 16);
    var outCap = 32 + maxMsgs * 24;
    var out = CORE._e.alloc(outCap);
    var n = CORE._e.recoverMcap(src, u8.length, out, outCap);
    var D = dv();
    var report = {
      magic: D.getUint32(out, true),
      scanned: D.getUint32(out + 8, true),
      bad: D.getUint32(out + 12, true),
      recovered: D.getUint32(out + 16, true),
      chunksSkipped: D.getUint32(out + 20, true),
      bytesRecovered: D.getUint32(out + 24, true),
      messages: []
    };
    var limit = n >= 0 ? n : Math.floor((outCap - 32) / 24);
    for (var i = 0; i < limit; i++) {
      var off = out + 32 + i * 24;
      report.messages.push({
        channelId: D.getUint16(off, true),
        sequence: D.getUint32(off + 4, true),
        logTime: Number(D.getBigUint64(off + 8, true)),
        dataSize: D.getUint32(off + 16, true),
        dataOffset: D.getUint32(off + 20, true)
      });
    }
    return report;
  }

  // ---------- writeMcap ----------
  // cfg = { profile, library, schemas:[{id,name,encoding,dataLen}],
  //         channels:[{id,schemaId,topic,encoding}],
  //         messages:[{channelId,sequence,logTime,publishTime,data:Uint8Array}] }
  function packMcapInput(cfg) {
    var parts = [];
    var u32 = function (n) { var b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n, true); return b; };
    var u16 = function (n) { var b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, n, true); return b; };
    var u64 = function (n) { var b = new Uint8Array(8); new DataView(b.buffer).setBigUint64(0, BigInt(n), true); return b; };
    var str = function (s) {
      var p = new TextEncoder().encode(s);
      var out = new Uint8Array(4 + p.length);
      new DataView(out.buffer).setUint32(0, p.length, true);
      out.set(p, 4);
      return out;
    };
    var cat = function (arrs) {
      var total = 0; arrs.forEach(function (a) { total += a.length; });
      var out = new Uint8Array(total); var o = 0;
      arrs.forEach(function (a) { out.set(a, o); o += a.length; });
      return out;
    };

    parts.push(str(cfg.profile || 'ros2'), str(cfg.library || 'robotpulse-wasm-core 0.2'));
    parts.push(u32((cfg.schemas || []).length));
    (cfg.schemas || []).forEach(function (s) {
      parts.push(u16(s.id), str(s.name), str(s.encoding || 'ros2msg'), u32(s.dataLen || 0));
    });
    parts.push(u32((cfg.channels || []).length));
    (cfg.channels || []).forEach(function (c) {
      parts.push(u16(c.id), u16(c.schemaId || 0), str(c.topic), str(c.encoding || 'ros2'));
    });
    parts.push(u32((cfg.messages || []).length));
    (cfg.messages || []).forEach(function (m) {
      parts.push(u16(m.channelId), u32(m.sequence | 0), u64(m.logTime), u64(m.publishTime || m.logTime),
        u32(m.data.length), m.data);
    });
    return cat(parts);
  }

  function writeMcap(cfg) {
    if (!CORE.loaded) throw new Error('WASM 核心未加载');
    var input = packMcapInput(cfg);
    var inPtr = allocAndCopy(input);
    // MCAP 每条消息多 9 字节 record 头，给 2 倍 + 64KB 余量
    var outCap = input.length * 2 + 65536;
    var outPtr = CORE._e.alloc(outCap);
    var n = CORE._e.writeMcap(inPtr, input.length, outPtr, outCap);
    if (n < 0) throw new Error('writeMcap 失败：' + (n === -1 ? '输出容量不足' : '输入格式错误'));
    return mem().slice(outPtr, outPtr + n);
  }

  // ---------- 加载 ----------
  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function instantiate(bytes) {
    var imports = {
      env: {
        abort: function () { throw new Error('WASM abort'); },
        trace: function () {},
        seed: function () { return (Math.random() * 0xFFFFFFFF) >>> 0; }
      }
    };
    return WebAssembly.instantiate(bytes, imports).then(function (res) {
      CORE._e = res.instance.exports;
      CORE.loaded = true;
      CORE.version = CORE._e.version();
      return true;
    });
  }

  function load() {
    // 1. 内联 base64（file:// 场景）
    if (global.WASM_CORE_B64) {
      try { return instantiate(b64ToBytes(global.WASM_CORE_B64)); }
      catch (e) { /* 落到 fetch */ }
    }
    // 2. fetch 外部 wasm（http 场景）
    if (typeof fetch === 'function') {
      return fetch('wasm-core/core.wasm')
        .then(function (r) { return r.arrayBuffer(); })
        .then(function (ab) { return instantiate(new Uint8Array(ab)); })
        .catch(function () { return false; });
    }
    return Promise.resolve(false);
  }

  CORE.ready = load().then(function (ok) { return CORE.loaded; })
    .catch(function () { return false; });

  CORE.crc32 = crc32;
  CORE.lz4Decompress = lz4Decompress;
  CORE.recoverMcap = recoverMcap;
  CORE.writeMcap = writeMcap;
  CORE.packMcapInput = packMcapInput;

  global.WASMCore = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
