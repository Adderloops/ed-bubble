'use strict';

/**
 * ED BUBBLE · cliente ZeroMQ mínimo (solo SUB) en JavaScript puro.
 *
 * EDDN reparte sus mensajes por ZeroMQ (tcp://eddn.edcd.io:9500). En vez de
 * meter la librería nativa `zeromq` (hay que compilarla para Electron y
 * empaquetarla aparte), aquí se habla directamente el protocolo ZMTP 3.0 con
 * el mecanismo NULL, que es lo único que hace falta para suscribirse:
 *
 *   1. saludo de 64 bytes (firma, versión 3.0, mecanismo NULL)
 *   2. orden READY con Socket-Type = SUB
 *   3. suscripción a todo: un mensaje con el byte 0x01 y el tema vacío
 *   4. a partir de ahí llegan tramas; un mensaje puede tener varias
 *
 * Referencia: https://rfc.zeromq.org/spec/23/ (ZMTP 3.0)
 *
 *   const sub = new ZmtpSub({ host, port });
 *   sub.on('message', (frames) => …);   // frames: Buffer[]
 *   sub.on('ready', …); sub.on('close', (err) => …);
 *   sub.connect(); sub.close();
 */

const net = require('net');
const EventEmitter = require('events');

const MAX_FRAME = 16 * 1024 * 1024; // un mensaje de EDDN ocupa unos pocos KB

function greeting() {
  const g = Buffer.alloc(64);
  g[0] = 0xff; g[9] = 0x7f; // firma
  g[10] = 3; g[11] = 0; // versión 3.0
  g.write('NULL', 12, 'ascii'); // mecanismo (20 bytes con ceros)
  g[32] = 0; // as-server: no
  return g;
}

/** Trama de orden (command) con su cuerpo. */
function commandFrame(body) {
  if (body.length <= 255) return Buffer.concat([Buffer.from([0x04, body.length]), body]);
  const h = Buffer.alloc(9); h[0] = 0x06; h.writeBigUInt64BE(BigInt(body.length), 1);
  return Buffer.concat([h, body]);
}

/** Trama de mensaje (última parte). */
function messageFrame(body) {
  if (body.length <= 255) return Buffer.concat([Buffer.from([0x00, body.length]), body]);
  const h = Buffer.alloc(9); h[0] = 0x02; h.writeBigUInt64BE(BigInt(body.length), 1);
  return Buffer.concat([h, body]);
}

/** Orden READY con sus propiedades ({ 'Socket-Type': 'SUB' }). */
function readyCommand(props) {
  const parts = [Buffer.from([5]), Buffer.from('READY', 'ascii')];
  for (const [k, v] of Object.entries(props)) {
    const val = Buffer.from(String(v), 'ascii');
    const len = Buffer.alloc(4); len.writeUInt32BE(val.length, 0);
    parts.push(Buffer.from([k.length]), Buffer.from(k, 'ascii'), len, val);
  }
  return commandFrame(Buffer.concat(parts));
}

/** Nombre y datos de una orden recibida. */
function parseCommand(body) {
  const n = body[0] || 0;
  return { name: body.slice(1, 1 + n).toString('ascii'), data: body.slice(1 + n) };
}

class ZmtpSub extends EventEmitter {
  constructor({ host, port, topic = '', connectTimeoutMs = 15000 } = {}) {
    super();
    this.host = host; this.port = port; this.topic = Buffer.from(topic, 'utf8');
    this.connectTimeoutMs = connectTimeoutMs;
    this.sock = null; this.buf = Buffer.alloc(0); this.stage = 'idle'; this.parts = []; this.closed = false;
    this.bytes = 0; // recibidos (para el contador de Ajustes)
  }

  connect() {
    this.closed = false; this.stage = 'greeting'; this.buf = Buffer.alloc(0); this.parts = [];
    const sock = net.createConnection({ host: this.host, port: this.port });
    this.sock = sock;
    sock.setNoDelay(true);
    sock.setKeepAlive(true, 30000);
    sock.setTimeout(this.connectTimeoutMs, () => { if (this.stage !== 'ready') this._fail(new Error('Sin respuesta al conectar')); });
    sock.on('connect', () => { sock.write(greeting()); });
    sock.on('data', (d) => { this.bytes += d.length; this._onData(d); });
    sock.on('error', (e) => this._fail(e));
    sock.on('close', () => { if (!this.closed) { this.closed = true; this.emit('close', null); } });
  }

  close() {
    this.closed = true;
    if (this.sock) { this.sock.removeAllListeners('close'); this.sock.destroy(); this.sock = null; }
  }

  _fail(err) {
    if (this.closed) return;
    this.closed = true;
    if (this.sock) { this.sock.removeAllListeners('close'); this.sock.destroy(); this.sock = null; }
    this.emit('close', err);
  }

  _onData(d) {
    this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    const msgs = []; // mensajes completos: se entregan fuera del try del framing
    try {
      if (this.stage === 'greeting') {
        if (this.buf.length >= 1 && this.buf[0] !== 0xff) throw new Error('El servidor no habla ZeroMQ');
        if (this.buf.length < 64) return;
        if (this.buf[9] !== 0x7f) throw new Error('Saludo ZeroMQ no válido');
        if (this.buf[10] < 3) throw new Error(`Versión de ZeroMQ no compatible (${this.buf[10]})`);
        const mech = this.buf.slice(12, 32).toString('ascii').replace(/\0+$/, '');
        if (mech !== 'NULL') throw new Error(`Mecanismo ZeroMQ no compatible (${mech})`);
        this.buf = this.buf.slice(64);
        this.stage = 'handshake';
        this.sock.write(readyCommand({ 'Socket-Type': 'SUB' }));
      }
      for (;;) {
        const f = this._nextFrame();
        if (!f) break;
        if (f.command) this._onCommand(parseCommand(f.body));
        else if (this.stage === 'ready') {
          this.parts.push(f.body);
          if (!f.more) { const parts = this.parts; this.parts = []; msgs.push(parts); }
        }
      }
    } catch (e) { this._fail(e); return; }
    // un error del consumidor no es un error del protocolo: no se cierra la conexión
    for (const parts of msgs) {
      try { this.emit('message', parts); } catch (e) { this.emit('consumer-error', e); }
    }
  }

  /** Saca la siguiente trama completa del búfer (o null si aún no ha llegado entera). */
  _nextFrame() {
    if (this.buf.length < 2) return null;
    const flags = this.buf[0];
    const long = !!(flags & 0x02);
    const head = long ? 9 : 2;
    if (this.buf.length < head) return null;
    const size = long ? Number(this.buf.readBigUInt64BE(1)) : this.buf[1];
    if (size > MAX_FRAME) throw new Error('Trama demasiado grande');
    if (this.buf.length < head + size) return null;
    const body = this.buf.slice(head, head + size);
    this.buf = this.buf.slice(head + size);
    return { more: !!(flags & 0x01), command: !!(flags & 0x04), body };
  }

  _onCommand(c) {
    if (c.name === 'READY') {
      if (this.stage !== 'handshake') return;
      this.stage = 'ready';
      this.sock.setTimeout(0);
      // suscripción (ZMTP 3.0): mensaje que empieza por 0x01 y sigue con el tema
      this.sock.write(messageFrame(Buffer.concat([Buffer.from([0x01]), this.topic])));
      this.emit('ready');
    } else if (c.name === 'ERROR') {
      throw new Error(`El servidor rechazó la conexión: ${c.data.slice(1, 1 + (c.data[0] || 0)).toString('ascii')}`);
    } else if (c.name === 'PING') {
      // latido de ZMTP 3.1: se contesta con PONG y el mismo contexto
      const ctx = c.data.slice(2);
      this.sock.write(commandFrame(Buffer.concat([Buffer.from([4]), Buffer.from('PONG', 'ascii'), ctx])));
    }
  }
}

module.exports = { ZmtpSub, greeting, readyCommand, messageFrame, commandFrame };
