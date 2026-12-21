// Safe ES5 binary storage wrapper for @system.file using cooperative scheduling.
// Never assumes rename/move is atomic; promotes only after full CRC32 verification.
import file from '@system.file';
import { crc32Finalize, crc32Hex, crc32Init, crc32Update } from './CRC32.js';

export function createBinaryStorage(cfg) {
  var fsTimeoutMs = cfg.FS_TIMEOUT_MS || 5000;
  var schedDelayMs = cfg.SCHEDULE_DELAY_MS || 50;
  var fsChunkSize = cfg.FS_CHUNK_SIZE || 4096;

  function withWatchdog(opGuard, fn, onTimeout) {
    var timer = setTimeout(function () {
      if (opGuard.isDone()) {
        return;
      }
      opGuard.done();
      onTimeout();
    }, fsTimeoutMs);
    fn(function () {
      clearTimeout(timer);
    });
  }

  function makeGuard() {
    var finished = false;
    return {
      isDone: function () { return finished; },
      done: function () { finished = true; }
    };
  }

  function getFileSize(uri, cb) {
    if (!file || typeof file.get !== 'function') {
      cb(-1, 'NO_FILE_API');
      return;
    }
    var g = makeGuard();
    withWatchdog(g, function (clearWd) {
      try {
        file.get({
          uri: uri,
          success: function (info) {
            if (g.isDone()) { return; }
            g.done();
            clearWd();
            cb((info && typeof info.length === 'number') ? info.length : -1, '-');
          },
          fail: function (data, code) {
            if (g.isDone()) { return; }
            g.done();
            clearWd();
            cb(-1, '' + (code !== undefined ? code : 'ERR'));
          }
        });
      } catch (e) {
        if (g.isDone()) { return; }
        g.done();
        clearWd();
        cb(-1, 'EXC');
      }
    }, function () {
      cb(-1, 'FS_TIMEOUT');
    });
  }

  function writeChunk(uri, bytes, offset, isAppend, cb) {
    var g = makeGuard();
    withWatchdog(g, function (clearWd) {
      try {
        file.writeArrayBuffer({
          uri: uri,
          buffer: bytes,
          position: offset,
          append: isAppend,
          success: function () {
            if (g.isDone()) { return; }
            g.done();
            clearWd();
            cb(true, '-');
          },
          fail: function (data, code) {
            if (g.isDone()) { return; }
            g.done();
            clearWd();
            cb(false, '' + (code !== undefined ? code : 'ERR'));
          }
        });
      } catch (e) {
        if (g.isDone()) { return; }
        g.done();
        clearWd();
        cb(false, 'EXC');
      }
    }, function () {
      cb(false, 'FS_TIMEOUT');
    });
  }

  // Sequential read-back + incremental CRC32 verification (never loads full file into RAM)
  function verifyFileCrc(uri, expectedSize, expectedCrc, isCancelled, cb) {
    getFileSize(uri, function (actualLen, gErr) {
      if (isCancelled()) {
        cb({ ok: false, error: 'CANCEL', actualSize: actualLen, crc: '-' });
        return;
      }
      if (actualLen !== expectedSize) {
        cb({ ok: false, error: actualLen < 0 ? gErr : 'SIZE_' + actualLen, actualSize: actualLen, crc: '-' });
        return;
      }
      var offset = 0;
      var crc = crc32Init();

      function readNext() {
        if (isCancelled()) {
          cb({ ok: false, error: 'CANCEL', actualSize: actualLen, crc: '-' });
          return;
        }
        if (offset >= expectedSize) {
          var finalHex = crc32Hex(crc32Finalize(crc));
          var match = (expectedCrc === '' || finalHex === expectedCrc);
          cb({ ok: match, error: match ? '-' : 'CRC_MISMATCH', actualSize: actualLen, crc: finalHex });
          return;
        }
        var reqLen = Math.min(fsChunkSize, expectedSize - offset);
        var g = makeGuard();
        withWatchdog(g, function (clearWd) {
          try {
            file.readArrayBuffer({
              uri: uri,
              position: offset,
              length: reqLen,
              success: function (res) {
                if (g.isDone()) { return; }
                g.done();
                clearWd();
                var buf = (res && res.buffer) ? res.buffer : null;
                if (!buf || buf.length === 0) {
                  cb({ ok: false, error: 'EOF', actualSize: actualLen, crc: '-' });
                  return;
                }
                crc = crc32Update(crc, buf, buf.length);
                offset += buf.length;
                buf = null;
                setTimeout(readNext, schedDelayMs);
              },
              fail: function (data, code) {
                if (g.isDone()) { return; }
                g.done();
                clearWd();
                cb({ ok: false, error: '' + (code !== undefined ? code : 'ERR'), actualSize: actualLen, crc: '-' });
              }
            });
          } catch (e) {
            if (g.isDone()) { return; }
            g.done();
            clearWd();
            cb({ ok: false, error: 'EXC', actualSize: actualLen, crc: '-' });
          }
        }, function () {
          cb({ ok: false, error: 'FS_TIMEOUT', actualSize: actualLen, crc: '-' });
        });
      }

      setTimeout(readNext, schedDelayMs);
    });
  }

  function promoteTemp(srcUri, dstUri, cb) {
    if (!file || typeof file.move !== 'function') {
      cb(false, 'NO_MOVE');
      return;
    }
    var g = makeGuard();
    withWatchdog(g, function (clearWd) {
      try {
        file.move({
          srcUri: srcUri,
          dstUri: dstUri,
          success: function () {
            if (g.isDone()) { return; }
            g.done();
            clearWd();
            cb(true, '-');
          },
          fail: function (data, code) {
            if (g.isDone()) { return; }
            g.done();
            clearWd();
            cb(false, '' + (code !== undefined ? code : 'ERR'));
          }
        });
      } catch (e) {
        if (g.isDone()) { return; }
        g.done();
        clearWd();
        cb(false, 'EXC');
      }
    }, function () {
      cb(false, 'FS_TIMEOUT');
    });
  }

  function removeFile(uri, cb) {
    if (!file || typeof file.delete !== 'function') {
      if (cb) { cb(false, 'NO_DEL'); }
      return;
    }
    try {
      file.delete({
        uri: uri,
        success: function () { if (cb) { cb(true, '-'); } },
        fail: function (data, code) { if (cb) { cb(false, '' + (code !== undefined ? code : 'ERR')); } }
      });
    } catch (e) {
      if (cb) { cb(false, 'EXC'); }
    }
  }

  return {
    getFileSize: getFileSize,
    writeChunk: writeChunk,
    verifyFileCrc: verifyFileCrc,
    promoteTemp: promoteTemp,
    removeFile: removeFile
  };
}
