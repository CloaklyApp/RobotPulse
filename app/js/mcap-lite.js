/**
 * mcap-lite.js — 最小可用的 MCAP 容器解析器（零依赖）
 * ---------------------------------------------------------------
 * 支持：magic / header / schema / channel / message / chunk(未压缩)
 *       / chunk index / statistics / footer 元数据读取
 * 不支持：zstd / lz4 压缩块的内容解压（会明确提示，交由 WASM 版处理）
 *
 * 规范依据：https://mcap.dev/spec  (MCAP v0, 小端序)
 *   magic      = [0x89,'M','C','A','P','0',0x0D,0x0A]
 *   record     = opcode:uint8 + length:uint64LE + payload
 *   string     = length:uint32LE + bytes
 *   map        = count:uint32LE + (string key, string value) * count
 *   opcodes    = Header 0x01, Footer 0x02, Schema 0x03, Channel 0x04,
 *                Message 0x05, Chunk 0x06, MessageIndex 0x07,
 *                ChunkIndex 0x08, Attachment 0x09, Statistics 0x0B,
 *                DataEnd 0x0F ...
 */
(function (global) {
  'use strict';

  var MAGIC = [0x89, 0x4D, 0x43, 0x41, 0x50, 0x30, 0x0D, 0x0A];

  var OP = {
    0x01: 'Header', 0x02: 'Footer', 0x03: 'Schema', 0x04: 'Channel',
    0x05: 'Message', 0x06: 'Chunk', 0x07: 'MessageIndex', 0x08: 'ChunkIndex',
    0x09: 'Attachment', 0x0A: 'AttachmentIndex', 0x0B: 'Statistics',
    0x0C: 'Metadata', 0x0D: 'MetadataIndex', 0x0E: 'SummaryOffset', 0x0F: 'DataEnd'
  };

  function Reader(buffer, offset) {
    this.v = new DataView(buffer);
    this.o = offset || 0;
    this.buf = buffer;
  }
  Reader.prototype.u8 = function () { return this.v.getUint8(this.o++); };
  Reader.prototype.u16 = function () { var x = this.v.getUint16(this.o, true); this.o += 2; return x; };
  Reader.prototype.u32 = function () { var x = this.v.getUint32(this.o, true); this.o += 4; return x; };
  Reader.prototype.u64 = function () {
    // 用 Number 读取时间戳；微秒级在安全整数范围内，纳秒级可能丢精度（演示够用）
    var lo = this.v.getUint32(this.o, true);
    var hi = this.v.getUint32(this.o + 4, true);
    this.o += 8;
    return hi * 4294967296 + lo;
  };
  Reader.prototype.str = function () {
    var n = this.u32();
    if (this.o + n > this.v.byteLength) n = Math.max(0, this.v.byteLength - this.o);
    var s = new TextDecoder('utf-8').decode(new Uint8Array(this.buf, this.o, n));
    this.o += n;
    return s;
  };
  Reader.prototype.map = function () {
    var n = this.u32(), out = {};
    for (var i = 0; i < n && this.o < this.v.byteLength; i++) {
      var k = this.str(), v = this.str(); out[k] = v;
    }
    return out;
  };
  Reader.prototype.remaining = function () { return this.v.byteLength - this.o; };

  function isMagic(view, offset) {
    for (var i = 0; i < MAGIC.length; i++) {
      if (view.getUint8(offset + i) !== MAGIC[i]) return false;
    }
    return true;
  }

  /**
   * 解析 MCAP ArrayBuffer
   * @returns {meta, channels, schemas, messages, stats, problems, indexed}
   */
  function parse(buffer) {
    var view = new DataView(buffer);
    var problems = [];
    if (buffer.byteLength < 16 || !isMagic(view, 0)) {
      throw new Error('不是有效的 MCAP 文件：起始 magic 不匹配');
    }
    // 尾部 magic 校验（文件完整性指标之一）
    var trailingOk = buffer.byteLength >= 16 && isMagic(view, buffer.byteLength - 8);
    if (!trailingOk) problems.push({ severity: 'critical', message: '缺失尾部 magic（文件可能被截断）' });

    var header = null, footer = null, stats = null;
    var schemas = {}, channels = {}, messages = [];
    var chunks = [], chunkIndexes = 0, dataEnd = false;
    var p = 8, guard = 0, MAX = 2000000;

    while (p + 9 <= buffer.byteLength && guard++ < MAX) {
      var opcode = view.getUint8(p);
      var len = view.getUint32(p + 1, true); // 小端低 32 位（演示文件 <4GB）
      var payloadStart = p + 9;
      if (payloadStart + len > buffer.byteLength) {
        problems.push({ severity: 'critical', message: '记录 ' + (OP[opcode] || opcode) + ' 长度越界，文件可能损坏' });
        break;
      }
      var r = new Reader(buffer, payloadStart);

      try {
        if (opcode === 0x01) { // Header
          header = { profile: r.str(), library: r.str() };
        } else if (opcode === 0x02) { // Footer
          footer = { summaryStart: r.u64(), summaryOffsetStart: r.u64(), summaryCrc: r.u32() };
        } else if (opcode === 0x03) { // Schema
          var sid = r.u16(), sname = r.str(), senc = r.str();
          var dlen = r.u32();
          schemas[sid] = { id: sid, name: sname, encoding: senc, dataLen: dlen };
        } else if (opcode === 0x04) { // Channel
          var cid = r.u16(), csid = r.u16(), topic = r.str(), enc = r.str(), meta = r.map();
          channels[cid] = { id: cid, schemaId: csid, topic: topic, encoding: enc, metadata: meta };
        } else if (opcode === 0x05) { // Message（直接写在 data section）
          messages.push(readMessage(r));
        } else if (opcode === 0x06) { // Chunk
          var cstart = r.u64(), cend = r.u64(), usize = r.u64(), crc = r.u32();
          var comp = r.str();
          var recLen = r.u64();
          var recStart = r.o;
          var chunk = {
            start: cstart, end: cend, uncompressedSize: usize, crc: crc,
            compression: comp, recordLen: recLen, messageCount: 0, decoded: false
          };
          if (comp === '' && recLen > 0) {
            // 未压缩：递归解析块内记录，提取 message（供回放与体检）
            var q = recStart, qEnd = Math.min(recStart + recLen, buffer.byteLength), g2 = 0;
            while (q + 9 <= qEnd && g2++ < MAX) {
              var op2 = view.getUint8(q), l2 = view.getUint32(q + 1, true), ps2 = q + 9;
              if (ps2 + l2 > qEnd) break;
              if (op2 === 0x05) {
                var rr = new Reader(buffer, ps2);
                messages.push(readMessage(rr)); chunk.messageCount++;
              } else if (op2 === 0x04) {
                var rc = new Reader(buffer, ps2);
                var ccid = rc.u16(), ccsid = rc.u16();
                channels[ccid] = { id: ccid, schemaId: ccsid, topic: rc.str(), encoding: rc.str(), metadata: rc.map() };
              } else if (op2 === 0x03) {
                var rs = new Reader(buffer, ps2);
                var ssid = rs.u16();
                schemas[ssid] = { id: ssid, name: rs.str(), encoding: rs.str(), dataLen: rs.u32() };
              }
              q = ps2 + l2;
            }
            chunk.decoded = true;
          }
          chunks.push(chunk);
        } else if (opcode === 0x07) { // MessageIndex
          // 跳过：读取 channel_id + records 数组长度
        } else if (opcode === 0x08) { // ChunkIndex
          chunkIndexes++;
        } else if (opcode === 0x0B) { // Statistics
          stats = {
            messageCount: r.u64(), schemaCount: r.u16(), channelCount: r.u16(),
            attachmentCount: r.u32(), metadataCount: r.u32(),
            chunkCount: r.u32(), start: r.u64(), end: r.u64()
          };
        } else if (opcode === 0x0F) { // DataEnd
          dataEnd = true;
        }
      } catch (e) {
        problems.push({ severity: 'warning', message: '解析 ' + (OP[opcode] || opcode) + ' 记录出错：' + e.message });
      }

      p = payloadStart + len;
    }

    if (!dataEnd && !footer) problems.push({ severity: 'warning', message: '未找到 Data End / Footer，文件可能未正常关闭' });
    var compressed = chunks.filter(function (c) { return c.compression !== ''; });
    if (compressed.length) {
      problems.push({
        severity: 'info',
        message: compressed.length + ' 个 chunk 使用 ' + compressed[0].compression + ' 压缩，浏览器版未解压（仅统计元数据）；完整解析请用 WASM 版'
      });
    }

    var times = messages.map(function (m) { return m.logTime; }).filter(function (t) { return t > 0; });
    var meta = {
      format: 'mcap', profile: header ? header.profile : '',
      library: header ? header.library : '',
      size: buffer.byteLength,
      durationUs: times.length ? Math.max.apply(null, times) - Math.min.apply(null, times) : (stats ? stats.end - stats.start : 0),
      startTime: times.length ? Math.min.apply(null, times) : (stats ? stats.start : 0),
      endTime: times.length ? Math.max.apply(null, times) : (stats ? stats.end : 0),
      messageCount: messages.length || (stats ? stats.messageCount : 0),
      chunkCount: chunks.length, indexed: chunkIndexes > 0,
      trailingMagicOk: trailingOk, hasFooter: !!footer,
      schemaCount: Object.keys(schemas).length, channelCount: Object.keys(channels).length
    };

    return {
      meta: meta, channels: channels, schemas: schemas, messages: messages,
      chunks: chunks, stats: stats, problems: problems
    };
  }

  function readMessage(r) {
    var channelId = r.u16();
    var sequence = r.u32();
    var logTime = r.u64();
    var publishTime = r.u64();
    var dataSize = r.remaining();
    return { channelId: channelId, sequence: sequence, logTime: logTime, publishTime: publishTime, dataSize: dataSize };
  }

  global.MCAPLite = { parse: parse, MAGIC: MAGIC, OP: OP };
})(typeof window !== 'undefined' ? window : globalThis);
