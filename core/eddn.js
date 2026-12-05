'use strict';

/**
 * ED BUBBLE · receptor de EDDN (Elite Dangerous Data Network).
 *
 * EDDN reparte en tiempo real lo que envían los comandantes con EDMC y otras
 * herramientas: mercados, saltos, escaneos… Se escucha en
 * tcp://eddn.edcd.io:9500; cada mensaje es un JSON comprimido con zlib:
 *   { $schemaRef, header: { uploaderID, softwareName, gameversion, … }, message: { … } }
 *
 * Este módulo solo conecta, descomprime y filtra (fuera los esquemas de prueba
 * y la galaxia Legacy). Lo que se hace con cada mensaje está en core/live.js.
 *
 *   const rx = new EddnReceiver();
 *   rx.on('message', ({ schema, header, message }) => …);
 *   rx.on('status', (st) => …);
 *   rx.start(); rx.stop();
 */

const zlib = require('zlib');
const EventEmitter = require('events');
const { ZmtpSub } = require('./zmtp');

const HOST = 'eddn.edcd.io';
const PORT = 9500;

/** 'https://eddn.edcd.io/schemas/commodity/3' -> 'commodity/3' ('…/test' -> null: esquemas de prueba). */
function schemaName(ref) {
  const m = /schemas\/([a-z0-9_]+\/\d+)(\/test)?\s*$/i.exec(String(ref || ''));
  if (!m || m[2]) return null;
  return m[1].toLowerCase();
}

/** ¿Es de la galaxia Live? (Legacy = versión 3.x del juego o «Legacy» en la versión de la CAPI) */
function isLive(header) {
  const v = String((header && header.gameversion) || '');
  if (/legacy/i.test(v)) return false;
  if (/^3\./.test(v)) return false;
  return true;
}

const MAX_INFLATED = 4 * 1024 * 1024; // tope de lo descomprimido (una «bomba» zlib no debe agotar la memoria)
const MAX_FUTURE_MS = 5 * 60 * 1000; // un mensaje con fecha más allá de esto se descarta

/** Descomprime y valida un mensaje; null si no sirve. */
function decode(buf) {
  let j;
  try { j = JSON.parse(zlib.inflateSync(buf, { maxOutputLength: MAX_INFLATED }).toString('utf8')); } catch (e) { return null; }
  if (!j || typeof j !== 'object' || !j.message || typeof j.message !== 'object') return null;
  const schema = schemaName(j.$schemaRef);
  if (!schema || !isLive(j.header)) return null;
  const ts = Date.parse(j.message.timestamp);
  if (Number.isFinite(ts) && ts > Date.now() + MAX_FUTURE_MS) return null; // reloj adelantado o mensaje falso: bloquearía los datos reales
  return { schema, header: j.header || {}, message: j.message };
}

class EddnReceiver extends EventEmitter {
  constructor({ host = HOST, port = PORT, idleMs = 3 * 60 * 1000, retryMs = [5000, 15000, 30000, 60000, 120000] } = {}) {
    super();
    this.host = host; this.port = port; this.idleMs = idleMs; this.retryMs = retryMs;
    this.sub = null; this.running = false; this.retry = 0; this.timer = null; this.idle = null;
    this.st = { connected: false, since: null, lastAt: null, count: 0, bytes: 0, error: null, minute: [] };
  }

  status() {
    const now = Date.now();
    this.st.minute = this.st.minute.filter((t) => now - t < 60000);
    return {
      running: this.running, connected: this.st.connected, since: this.st.since, lastAt: this.st.lastAt,
      count: this.st.count, perMin: this.st.minute.length,
      mb: (this.st.bytes + (this.sub ? this.sub.bytes : 0)) / 1048576, error: this.st.error,
    };
  }

  start() {
    if (this.running) return;
    this.running = true; this.retry = 0; this.st.error = null;
    this._connect();
  }

  stop() {
    this.running = false;
    clearTimeout(this.timer); this.timer = null;
    clearInterval(this.idle); this.idle = null;
    this._drop();
    this.st.connected = false;
    this.emit('status', this.status());
  }

  _drop() {
    if (!this.sub) return;
    this.st.bytes += this.sub.bytes;
    this.sub.removeAllListeners(); this.sub.close(); this.sub = null;
  }

  _connect() {
    if (!this.running) return;
    this._drop();
    const sub = new ZmtpSub({ host: this.host, port: this.port });
    this.sub = sub;
    sub.on('ready', () => {
      this.st.connected = true; this.st.since = Date.now(); this.st.error = null; this.st.lastAt = Date.now();
      this.emit('status', this.status());
    });
    sub.on('message', (frames) => {
      const now = Date.now();
      this.st.lastAt = now; this.retry = 0;
      const m = decode(frames[frames.length - 1]);
      if (!m) return;
      this.st.count += 1; this.st.minute.push(now);
      if (this.st.minute.length > 5000) this.st.minute.splice(0, this.st.minute.length - 5000);
      this.emit('message', m);
    });
    sub.on('consumer-error', (e) => this.emit('consumer-error', e)); // un fallo del consumidor no corta la conexión
    sub.on('close', (err) => {
      if (this.sub !== sub) return;
      this.st.connected = false;
      if (err) this.st.error = err.code === 'ENOTFOUND' || err.code === 'EAI_AGAIN' ? 'Sin conexión a internet (no se encuentra eddn.edcd.io)' : err.message;
      this.emit('status', this.status());
      this._schedule();
    });
    sub.connect();
    // conexión muerta sin aviso (wifi que se cae, suspensión del PC): EDDN no calla nunca tanto tiempo
    clearInterval(this.idle);
    this.idle = setInterval(() => {
      if (this.st.connected && this.st.lastAt && Date.now() - this.st.lastAt > this.idleMs) {
        this.st.error = 'EDDN dejó de enviar: reconectando';
        this._drop(); this.st.connected = false; this.emit('status', this.status()); this._schedule();
      }
    }, 30000);
  }

  _schedule() {
    if (!this.running) return;
    clearTimeout(this.timer);
    const wait = this.retryMs[Math.min(this.retry, this.retryMs.length - 1)];
    this.retry += 1;
    this.timer = setTimeout(() => this._connect(), wait);
  }
}

module.exports = { EddnReceiver, decode, schemaName, isLive, HOST, PORT };
