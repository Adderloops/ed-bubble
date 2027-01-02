'use strict';

/**
 * Cliente web para tablet.
 *
 * Sirve por HTTP, en la red local, la misma interfaz de la ventana (renderer/) y la une al
 * proceso principal por WebSocket. En el navegador, renderer/web/shim.js crea el mismo
 * `window.edbubble` que preload.js, así que app.js funciona igual en el PC y en la tablet.
 *
 * Sin dependencias: HTTP de Node y un WebSocket mínimo (RFC 6455: texto, ping/pong, cierre).
 * Seguridad: hay que escribir un PIN de 8 cifras (Ajustes del PC; el de 6 de versiones anteriores
 * sigue valiendo hasta cambiarlo) antes de poder llamar a nada. Tras acertarlo la tablet recibe un token
 * de sesión y lo usa para reconectar (el PIN ya no se guarda ni se reenvía). Solo se aceptan WebSocket de
 * la propia página (Origin) y se bloquea la IP tras muchos fallos (de PIN o de token).
 * El tráfico va en HTTP/WS sin cifrar: pensado para la wifi de casa (ver app/README.md).
 */

const http = require('http');
const dgram = require('dgram');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createLimiter } = require('../core/ratelimit'); // límite de intentos del PIN: por IP y global
const { createSessions, pinMatches, cleanPin } = require('../core/sessions'); // PIN de 8 cifras y tokens de sesión
const { rankAddresses } = require('../core/lan'); // qué direcciones del PC ofrecer a la tablet
const obsCore = require('../core/obs'); // overlays como fuentes de navegador de OBS (direcciones con clave, solo lectura)

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_MSG = 1024 * 1024; // mensajes de la tablet: como mucho 1 MB
const UPDATE_MS = 200; // como mucho 5 snapshots por segundo a cada tablet
const BACKLOG = 2 * 1024 * 1024; // si la tablet va atrasada más de 2 MB, se salta snapshots
const PING_MS = 15000;
const DEAD_MS = 45000;
const AUTH_MS = 30000; // una conexión que no se autentica en este tiempo se cierra (los pong no la mantienen)
const MAX_UNAUTH_MSG = 2048; // antes de autenticarse solo caben mensajes pequeños (auth, llamadas rechazadas)
const MAX_SOCKETS_PER_IP = 16; // conexiones abiertas a la vez desde una misma IP (la tablet usa 1)
// Búsqueda en la red: la app de Android envía este texto por UDP (difusión) al puerto del servidor
// y cada PC con ED BUBBLE contesta con su nombre, puerto y versión. No lleva datos del juego ni el PIN.
const DISCOVER_ASK = 'EDBUBBLE?';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.ttf': 'font/ttf', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

/** Direcciones IPv4 de la red local del PC (la wifi o el cable de casa primero; ver core/lan.js). */
function lanAddresses() { return rankAddresses(os.networkInterfaces()); }

/** Prepara index.html para el navegador: viewport, manifiesto, estilos táctiles y el shim antes de los scripts de la interfaz. */
/** Huella de los ficheros de la interfaz (rutas, tamaños y fechas): cambia cuando el PC se actualiza. La tablet la compara para recargar sola. */
function assetStamp(dir) {
  try {
    const crypto = require('crypto'); const h = crypto.createHash('sha1');
    const walk = (d, rel) => {
      for (const n of fs.readdirSync(d).sort()) {
        if (n.startsWith('.')) continue;
        const f = path.join(d, n); const st = fs.statSync(f);
        if (st.isDirectory()) walk(f, `${rel}${n}/`); else h.update(`${rel}${n}:${st.size}:${Math.floor(st.mtimeMs)};`);
      }
    };
    walk(dir, '');
    return h.digest('hex').slice(0, 12);
  } catch (e) { return ''; }
}

function webIndex(html, stamp) {
  let h = String(html);
  // CSP: además de lo de siempre, permitir el WebSocket a este mismo PC
  h = h.replace(/(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(")/i, (_m, a, c, z) => `${a}${c.includes('connect-src') ? c : `${c}; connect-src 'self' ws: wss:`}; media-src 'self' data:${z}`);
  const head = [
    '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover, interactive-widget=overlays-content">',
    '<meta name="theme-color" content="#04080f">',
    stamp ? `<meta name="ed-stamp" content="${String(stamp).replace(/[^a-z0-9]/gi, '')}">` : '',
    '<meta name="mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
    '<link rel="manifest" href="web/manifest.webmanifest">',
    '<link rel="icon" href="web/icon-192.png">',
    '<link rel="apple-touch-icon" href="web/icon-192.png">',
  ].join('\n');
  h = h.replace(/<meta charset="utf-8">/i, (m) => `${m}\n${head}`);
  h = h.replace(/(<link rel="stylesheet" href="styles\.css">)/i, '$1\n<link rel="stylesheet" href="web/web.css">');
  // el shim va antes del primer script de la interfaz (la interfaz son varios ficheros en orden: ver index.html)
  if (/<script src="/i.test(h)) h = h.replace(/<script src="/i, '<script src="web/shim.js"></script>\n<script src="');
  else h = h.replace(/<\/body>/i, '<script src="web/shim.js"></script>\n</body>');
  return h.replace('<html lang="es">', '<html lang="es" class="web">');
}

/**
 * Página de un overlay para OBS: la misma página del overlay, con el shim de solo lectura (web/obs-shim.js) en lugar del puente
 * de Electron, rutas desde /r/ y permiso para el WebSocket. Los estilos de OBS (fondo transparente) van al final.
 */
function obsPage(html, stamp) {
  let h = String(html);
  h = h.replace(/(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(")/i, (_m, a, c, z) => `${a}${c.includes('connect-src') ? c : `${c}; connect-src 'self' ws: wss:`}${z}`);
  const head = `<base href="/r/">\n<meta name="robots" content="noindex">\n${stamp ? `<meta name="ed-stamp" content="${String(stamp).replace(/[^a-z0-9]/gi, '')}">\n` : ''}`;
  h = h.replace(/<head>/i, `<head>\n${head}`);
  h = h.replace(/<\/head>/i, '<link rel="stylesheet" href="web/obs.css">\n</head>');
  if (/<script src="/i.test(h)) h = h.replace(/<script src="/i, '<script src="web/obs-shim.js"></script>\n<script src="');
  else h = h.replace(/<\/body>/i, '<script src="web/obs-shim.js"></script>\n</body>');
  return h.replace(/<html lang="[a-z]*">/, '<html lang="es" class="web obs">');
}

/** Trama WebSocket del servidor (sin máscara). */
function frame(op, payload) {
  const data = Buffer.isBuffer(payload) ? payload : Buffer.from(payload || '');
  const n = data.length;
  let head;
  if (n < 126) { head = Buffer.alloc(2); head[1] = n; }
  else if (n < 65536) { head = Buffer.alloc(4); head[1] = 126; head.writeUInt16BE(n, 2); }
  else { head = Buffer.alloc(10); head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
  head[0] = 0x80 | op;
  return Buffer.concat([head, data]);
}

class WebClientServer {
  /**
   * @param {object} o
   * @param {string} o.rendererDir carpeta renderer/ (index.html, app.js, web/…)
   * @param {string[]} [o.extraRoots] otras carpetas servidas tal cual: [[prefijoURL, carpeta]]
   * @param {Map<string, Function>} o.handlers canal → función (los mismos de ipcMain.handle)
   * @param {Set<string>} [o.deny] canales que la tablet no puede usar (abren diálogos en el PC…)
   * @param {Set<string>} [o.denySettings] ajustes que la tablet no puede cambiar
   * @param {() => string} o.getPin PIN actual
   * @param {object} [o.sessions] sesiones de las tablets (core/sessions.js); sin ellas, en memoria
   * @param {() => Array<[string, any]>} [o.initial] eventos que recibe una tablet al conectarse
   * @param {(msg: string) => void} [o.log]
   * @param {() => void} [o.onChange] cambia el número de tablets conectadas
   */
  constructor(o) {
    this.o = { port: 8742, host: '0.0.0.0', extraRoots: [], deny: new Set(), denySettings: new Set(), initial: () => [], log: () => {}, onChange: () => {}, tabletOn: () => true, obs: null, ...o };
    this.host = this.o.host;
    this.port = this.o.port;
    this.clients = new Set();
    this.server = null;
    this.starting = null; // promesa del arranque en curso (evita un segundo servidor en el mismo puerto)
    this.cancelStart = false; // stop() pedido mientras arrancaba
    this.error = null;
    this.sessions = this.o.sessions || createSessions();
    this.obsLimiter = createLimiter(); // claves de OBS: contador aparte, para que un OBS que acierta no reinicie el de los PIN
    this.limiter = createLimiter(); // el contador está en la IP, no en la conexión: reconectar no lo reinicia
    this.pingTimer = null;
    this.indexCache = null;
    this.stamp = this.o.rendererDir ? assetStamp(this.o.rendererDir) : ''; // se calcula al arrancar: la misma para la página y para el aviso a la tablet
    this.udp = null;
  }

  /** Arranca (o no hace nada si ya está en marcha). Resuelve con el estado. */
  start(port) {
    if (port) this.port = port;
    if (this.server) return Promise.resolve(this.status());
    if (this.starting) { this.cancelStart = false; return this.starting; } // ya arrancando: se espera a ese (y se anula un stop() pendiente)
    this.error = null;
    this.cancelStart = false;
    this.starting = new Promise((resolve) => {
      const srv = http.createServer((req, res) => this.onHttp(req, res));
      srv.on('upgrade', (req, sock, head) => this.onUpgrade(req, sock, head));
      const onStartError = (e) => {
        this.error = e.code === 'EADDRINUSE' ? `El puerto ${this.port} está ocupado por otro programa` : e.message;
        this.o.log(`[tablet] no arranca: ${this.error}`);
        this.server = null;
        this.starting = null;
        resolve(this.status());
      };
      srv.once('error', onStartError);
      srv.listen(this.port, this.host, () => {
        srv.removeListener('error', onStartError); // un error posterior no es un fallo de arranque
        this.starting = null;
        if (this.cancelStart) { // stop() llegó mientras arrancaba: no se deja un servidor suelto
          this.cancelStart = false;
          try { srv.close(); } catch (e) { /* ya cerrado */ }
          resolve(this.status());
          return;
        }
        this.server = srv;
        srv.on('error', (e) => this.o.log(`[tablet] ${e.message}`));
        this.pingTimer = setInterval(() => this.heartbeat(), PING_MS);
        if (this.host === '0.0.0.0') this.startDiscovery(); // solo si el servidor está abierto a la red (tablets)
        this.o.log(`[tablet] cliente web en ${this.urls().join(' · ') || `puerto ${this.port}`}`);
        resolve(this.status());
      });
    });
    return this.starting;
  }

  stop() {
    if (this.starting) this.cancelStart = true; // el arranque en curso se cierra solo al terminar
    clearInterval(this.pingTimer); this.pingTimer = null;
    for (const c of this.clients) { try { c.sock.end(frame(0x8, Buffer.from([0x03, 0xe9]))); } catch (e) { /* ya cerrada */ } c.sock.destroy(); }
    const had = [...this.clients].some((c) => c.authed);
    this.clients.clear();
    if (this.udp) { try { this.udp.close(); } catch (e) { /* ya cerrado */ } this.udp = null; }
    if (this.server) { this.server.close(); this.server = null; this.o.log('[tablet] cliente web parado'); }
    this.sessions.flush();
    if (had) this.o.onChange();
  }

  /** Contesta a la app de Android cuando busca PCs con ED BUBBLE en la wifi (mismo número de puerto, UDP). */
  startDiscovery() {
    if (this.udp) return;
    const u = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    u.on('error', (e) => { this.o.log(`[tablet] búsqueda en la red desactivada: ${e.message}`); try { u.close(); } catch (x) { /* nada */ } if (this.udp === u) this.udp = null; });
    u.on('message', (msg, rinfo) => {
      if (msg.length > 64 || msg.toString('utf8').trim() !== DISCOVER_ASK || !this.o.tabletOn()) return;
      const reply = Buffer.from(JSON.stringify({ app: 'ED BUBBLE', name: os.hostname(), port: this.port, version: this.o.version || null, path: '/r/' }));
      u.send(reply, rinfo.port, rinfo.address, () => {});
    });
    u.bind(this.port, '0.0.0.0', () => { try { u.setBroadcast(true); } catch (e) { /* nada */ } });
    this.udp = u;
  }

  urls() { return lanAddresses().map((a) => `http://${a.address}:${this.port}`); }

  status() {
    return {
      running: !!this.server, port: this.port, urls: this.server ? this.urls() : [], error: this.error,
      clients: [...this.clients].filter((c) => c.authed && !c.obs).map((c) => ({ ip: c.ip, since: c.since, ua: c.ua })),
      obsClients: [...this.clients].filter((c) => c.authed && c.obs).length,
    };
  }

  /** Reenvía un evento (ed:update, ed:controls…) a las tablets conectadas. */
  send(ch, data) {
    if (!this.clients.size) return;
    let json;
    try { json = JSON.stringify({ t: 'ev', ch, data }); } catch (e) { this.o.log(`[tablet] ${ch}: ${e.message}`); return; }
    for (const c of this.clients) {
      if (!c.authed) continue;
      if (c.obs && !obsCore.EVENTS.has(ch)) continue; // una página de OBS solo recibe el estado del juego
      if (ch === 'ed:update') this.queueUpdate(c, json); else this.write(c, json);
    }
  }

  /* ---------- HTTP ---------- */

  /** Cualquier fallo al servir (ruta mal codificada, byte nulo…) responde 400/500 en vez de tumbar el proceso. */
  onHttp(req, res) {
    try { this.handleHttp(req, res); } catch (e) {
      this.o.log(`[tablet] HTTP ${String(req && req.url).slice(0, 80)}: ${e.message}`);
      try { if (!res.headersSent) res.writeHead(400); res.end(); } catch (e2) { /* conexión cerrada */ }
    }
  }

  handleHttp(req, res) {
    let url;
    try { url = new URL(req.url, 'http://x'); } catch (e) { res.writeHead(400); res.end(); return; }
    let p;
    try { p = decodeURIComponent(url.pathname); } catch (e) { res.writeHead(400); res.end(); return; }
    if (p.includes('\u0000')) { res.writeHead(400); res.end(); return; }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
    if (p.startsWith('/obs/')) { this.handleObs(req, res, p, url); return; }
    if (!this.o.tabletOn() && (p === '/' || p === '/index.html' || p === '/r/' || p === '/r/index.html')) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('La tablet no está activada en ED BUBBLE'); return; }
    if (p === '/' || p === '/index.html') { res.writeHead(302, { Location: '/r/' }); res.end(); return; }
    if (p === '/r/' || p === '/r/index.html') {
      try {
        if (!this.indexCache || process.env.ED_BUBBLE_WEB_DEV) this.indexCache = webIndex(fs.readFileSync(path.join(this.o.rendererDir, 'index.html'), 'utf8'), this.stamp);
      } catch (e) { res.writeHead(500); res.end('index.html no encontrado'); return; }
      res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
      res.end(req.method === 'HEAD' ? undefined : this.indexCache);
      return;
    }
    const roots = [['/r/', this.o.rendererDir], ...this.o.extraRoots];
    for (const [prefix, dir] of roots) {
      if (!p.startsWith(prefix)) continue;
      const rel = p.slice(prefix.length);
      if (!rel || rel.split('/').some((s) => s.startsWith('.'))) break; // sin ocultos ni ../
      const file = path.resolve(dir, rel);
      if (!file.startsWith(path.resolve(dir) + path.sep)) break;
      fs.stat(file, (err, st) => {
        if (err || !st.isFile()) { res.writeHead(404); res.end(); return; }
        const ext = path.extname(file).toLowerCase();
        const longCache = /^\.(png|jpe?g|woff2?|ttf|ico|mp4|webm)$/.test(ext);
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': longCache ? 'max-age=86400' : 'no-cache', 'X-Content-Type-Options': 'nosniff' });
        if (req.method === 'HEAD') { res.end(); return; }
        fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
      });
      return;
    }
    res.writeHead(404); res.end();
  }

  /** ¿Puede esta conexión usar las direcciones de OBS? Solo desde el propio PC, salvo que se haya permitido la red local. */
  obsAllowed(ip) { const o = this.o.obs; return !!(o && o.isOn() && (o.isLan() || obsCore.isLoopback(ip))); }

  /** /obs/<overlay>?k=<clave>: la página de un overlay para una fuente de navegador de OBS. */
  handleObs(req, res, p, url) {
    const text = (code, msg) => { res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(msg); };
    const ip = (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
    const o = this.o.obs;
    if (!o || !o.isOn()) { text(404, 'Los overlays para OBS no están activados en ED BUBBLE (Ajustes › Overlays en OBS)'); return; }
    if (!this.obsAllowed(ip)) { text(403, 'Desde este ordenador no se puede: activa «Usar OBS desde otro PC» en ED BUBBLE'); return; }
    if (!this.obsLimiter.check(ip, Date.now(), { perIpOnly: true }).ok) { text(429, 'Demasiados intentos'); return; }
    if (!obsCore.keyMatches(url.searchParams.get('k') || '', o.getKey())) {
      this.obsLimiter.fail(ip, Date.now(), { perIpOnly: true });
      text(403, 'Clave no válida: copia la dirección otra vez desde Ajustes › Overlays en OBS'); return;
    }
    this.obsLimiter.success(ip);
    const ov = obsCore.find(p.slice(5).replace(/\/+$/, ''));
    if (!ov) { text(404, 'Overlay desconocido'); return; }
    let html;
    try { html = obsPage(fs.readFileSync(path.join(this.o.rendererDir, ov.file), 'utf8'), this.stamp); } catch (e) { text(500, 'No se encuentra la página del overlay'); return; }
    res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
    res.end(req.method === 'HEAD' ? undefined : html);
  }

  /* ---------- WebSocket ---------- */

  onUpgrade(req, sock, head) {
    const bad = (code) => { try { sock.end(`HTTP/1.1 ${code}\r\nConnection: close\r\n\r\n`); } catch (e) { /* cerrada */ } };
    const key = req.headers['sec-websocket-key'];
    if (!/^\/ws(\?|$)/.test(req.url) || String(req.headers.upgrade).toLowerCase() !== 'websocket' || !key) { bad('400 Bad Request'); return; }
    // Solo la propia página: otra web abierta en la tablet no puede conectarse a ED BUBBLE
    const origin = req.headers.origin;
    if (origin) { let oh = ''; try { oh = new URL(origin).host; } catch (e) { /* inválido */ } if (oh !== req.headers.host) { bad('403 Forbidden'); return; } }
    const ip = (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
    if ([...this.clients].filter((x) => x.ip === ip).length >= MAX_SOCKETS_PER_IP) { bad('429 Too Many Requests'); return; }
    const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
    sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    sock.setNoDelay(true);
    const c = { sock, ip, ua: String(req.headers['user-agent'] || '').slice(0, 160), authed: false, buf: head && head.length ? Buffer.from(head) : Buffer.alloc(0), frag: [], seen: Date.now(), since: Date.now(), upd: null, updAt: 0, updTimer: null };
    this.clients.add(c);
    sock.on('data', (d) => { c.buf = c.buf.length ? Buffer.concat([c.buf, d]) : d; c.seen = Date.now(); this.parse(c); });
    const gone = () => this.drop(c);
    sock.on('close', gone); sock.on('error', gone); sock.on('end', gone);
    if (c.buf.length) this.parse(c);
  }

  drop(c) {
    if (!this.clients.has(c)) return;
    this.clients.delete(c);
    clearTimeout(c.updTimer);
    if (c.tokenHash) this.sessions.touch(c.tokenHash, Date.now()); // la sesión cuenta como usada hasta ahora
    try { c.sock.destroy(); } catch (e) { /* ya cerrada */ }
    if (c.authed) { this.o.log(`[tablet] desconectada ${c.ip}`); this.o.onChange(); }
  }

  parse(c) {
    while (c.buf.length >= 2) {
      const b0 = c.buf[0]; const b1 = c.buf[1];
      const fin = (b0 & 0x80) !== 0; const op = b0 & 0x0f; const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f; let off = 2;
      if (len === 126) { if (c.buf.length < 4) return; len = c.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (c.buf.length < 10) return; const big = c.buf.readBigUInt64BE(2); if (big > BigInt(MAX_MSG)) { this.drop(c); return; } len = Number(big); off = 10; }
      if (!masked || len > MAX_MSG) { this.drop(c); return; } // el navegador siempre enmascara
      if (c.buf.length < off + 4 + len) return;
      const mask = c.buf.subarray(off, off + 4);
      const data = Buffer.from(c.buf.subarray(off + 4, off + 4 + len));
      for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
      c.buf = c.buf.subarray(off + 4 + len);
      if (op === 0x8) { try { c.sock.end(frame(0x8, data.subarray(0, 2))); } catch (e) { /* cerrada */ } this.drop(c); return; }
      if (op === 0x9) { this.raw(c, frame(0xA, data)); continue; }
      if (op === 0xA) continue; // pong: c.seen ya está al día
      if (op === 0x1 || op === 0x2) { c.frag = [data]; c.fragOp = op; } else if (op === 0x0) c.frag.push(data); else continue;
      if (c.frag.reduce((a, x) => a + x.length, 0) > MAX_MSG) { this.drop(c); return; }
      if (!fin) continue;
      const msg = Buffer.concat(c.frag).toString('utf8'); c.frag = [];
      if (c.fragOp === 0x1) this.onMessage(c, msg);
    }
  }

  raw(c, buf) { try { if (!c.sock.destroyed) c.sock.write(buf); } catch (e) { this.drop(c); } }
  write(c, json) { this.raw(c, frame(0x1, json)); }
  reply(c, obj) { let j; try { j = JSON.stringify(obj); } catch (e) { j = JSON.stringify({ t: 'res', id: obj.id, ok: false, error: 'Respuesta no serializable' }); } this.write(c, j); }

  /** Snapshots: solo el último, y como mucho cada UPDATE_MS (y nunca si la tablet va atrasada). */
  queueUpdate(c, json) {
    c.upd = json;
    if (c.updTimer) return;
    const flush = () => {
      c.updTimer = null;
      if (!c.upd || !this.clients.has(c)) return;
      if (c.sock.writableLength > BACKLOG) { c.updTimer = setTimeout(flush, UPDATE_MS); return; }
      this.write(c, c.upd); c.upd = null; c.updAt = Date.now();
    };
    const wait = Math.max(0, c.updAt + UPDATE_MS - Date.now());
    if (wait === 0) flush(); else c.updTimer = setTimeout(flush, wait);
  }

  heartbeat() {
    const now = Date.now();
    for (const c of [...this.clients]) {
      if (now - c.seen > DEAD_MS) { this.drop(c); continue; } // tablet dormida o fuera de la wifi
      if (!c.authed && now - c.since > AUTH_MS) { this.drop(c); continue; } // sin PIN ni token a tiempo
      this.raw(c, frame(0x9, ''));
      if (c.authed) { this.write(c, '{"t":"hb"}'); if (c.tokenHash) this.sessions.touch(c.tokenHash, now); }
    }
  }

  /** Una página de OBS se identifica con la clave de sus direcciones (no con el PIN): queda de solo lectura. */
  authObs(c, m) {
    const o = this.o.obs;
    const fail = (why) => this.reply(c, { t: 'auth', ok: false, obs: true, bad: why });
    if (!o || !o.isOn() || !this.obsAllowed(c.ip)) { fail('off'); return; }
    if (!this.obsLimiter.check(c.ip, Date.now(), { perIpOnly: true }).ok) { fail('wait'); return; }
    if (!obsCore.keyMatches(String(m.obs || ''), o.getKey())) { this.obsLimiter.fail(c.ip, Date.now(), { perIpOnly: true }); fail('key'); return; }
    this.obsLimiter.success(c.ip);
    c.authed = true; c.obs = true;
    this.reply(c, { t: 'auth', ok: true, obs: true, version: this.o.version || null, stamp: this.stamp || null });
    for (const [ch, data] of this.o.initial() || []) { if (obsCore.EVENTS.has(ch) && data !== undefined && data !== null) this.reply(c, { t: 'ev', ch, data }); }
    this.o.onChange();
  }

  onMessage(c, text) {
    if (!c.authed && text.length > MAX_UNAUTH_MSG) { this.drop(c); return; }
    let m;
    try { m = JSON.parse(text); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'auth' && m.obs !== undefined) { this.authObs(c, m); return; }
    if (m.t === 'auth' && !this.o.tabletOn()) { this.reply(c, { t: 'auth', ok: false, bad: 'pin', locked: true, wait: 600 }); return; } // la tablet está desactivada en Ajustes
    if (m.t === 'auth') {
      const byToken = m.token !== undefined && m.token !== null && m.token !== '';
      const lim = { perIpOnly: byToken }; // con token no vale el bloqueo global (solo frena el PIN)
      const gate = this.limiter.check(c.ip, Date.now(), lim);
      if (!gate.ok) { this.reply(c, { t: 'auth', ok: false, locked: true, wait: Math.ceil(gate.retryMs / 1000) }); return; }
      // Con token (lo normal) o con PIN (primer emparejamiento, o una tablet de una versión anterior que
      // aún guarda el PIN: se acepta y se cambia por un token). Ambos cuentan en el limitador si fallan.
      let hash = null; let ok = false;
      if (byToken) { hash = this.sessions.verify(m.token, Date.now()); ok = !!hash; } else ok = pinMatches(this.o.getPin(), cleanPin(m.pin));
      if (!ok) {
        const after = this.limiter.fail(c.ip, Date.now(), lim);
        this.o.log(`[tablet] ${byToken ? 'sesión no válida o caducada' : 'PIN incorrecto'} desde ${c.ip}${after.ok ? '' : ` · bloqueada ${Math.ceil(after.retryMs / 1000)} s (${after.scope})`}`); // nunca el PIN ni el token
        this.reply(c, { t: 'auth', ok: false, bad: byToken ? 'token' : 'pin', locked: !after.ok, wait: after.ok ? 0 : Math.ceil(after.retryMs / 1000) });
        return;
      }
      this.limiter.success(c.ip);
      let token;
      if (!byToken) { const s = this.sessions.issue(Date.now()); token = s.token; hash = s.hash; }
      if (c.tokenHash && c.tokenHash !== hash) this.sessions.revoke(c.tokenHash); // esta conexión cambia de sesión
      c.tokenHash = hash;
      const first = !c.authed;
      c.authed = true;
      this.reply(c, { t: 'auth', ok: true, version: this.o.version || null, stamp: this.stamp || null, token });
      for (const [ch, data] of this.o.initial() || []) { if (data !== undefined && data !== null) this.reply(c, { t: 'ev', ch, data }); }
      if (first) { this.o.log(`[tablet] conectada ${c.ip}`); this.o.onChange(); }
      return;
    }
    if (!c.authed) { if (m.t === 'call') this.reply(c, { t: 'res', id: m.id, ok: false, error: 'auth' }); return; }
    if (c.obs && m.t === 'call' && !obsCore.CALLS.has(String(m.ch || ''))) { this.reply(c, { t: 'res', id: m.id, ok: false, error: 'Una página de OBS solo puede leer' }); return; }
    if (c.obs && m.t === 'logout') return;
    if (m.t === 'logout') { if (c.tokenHash) { this.sessions.revoke(c.tokenHash); c.tokenHash = null; this.o.log('[tablet] sesión cerrada desde ' + c.ip); } return; } // «Olvidar el PIN» en la tablet
    if (m.t === 'log') { this.o.log(`[tablet ${c.ip}] ${String(m.msg).slice(0, 4000)}`); return; }
    if (m.t !== 'call') return;
    const ch = String(m.ch || '');
    const args = Array.isArray(m.args) ? m.args : [];
    const pcOnly = { ok: false, pcOnly: true, error: 'Esto solo se puede hacer desde el PC' };
    if (this.o.deny.has(ch) || (ch === 'ed:settings-set' && this.o.denySettings.has(String(args[0])))) { this.reply(c, { t: 'res', id: m.id, ok: true, result: pcOnly }); return; }
    const fn = this.o.handlers.get(ch);
    if (!fn) { this.reply(c, { t: 'res', id: m.id, ok: false, error: `Canal desconocido: ${ch}` }); return; }
    Promise.resolve().then(() => fn({ web: true, ip: c.ip }, ...args))
      .then((result) => this.reply(c, { t: 'res', id: m.id, ok: true, result: result === undefined ? null : result }))
      .catch((e) => this.reply(c, { t: 'res', id: m.id, ok: false, error: String((e && e.message) || e) }));
  }
}

module.exports = { WebClientServer, webIndex, obsPage, assetStamp, lanAddresses, frame };
