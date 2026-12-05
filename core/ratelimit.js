'use strict';

/**
 * Limitador de intentos del PIN de la tablet (lógica pura, sin reloj ni red: el instante se pasa de fuera).
 *
 *  - Por IP: IP_MAX fallos en WINDOW_MS y esa IP espera hasta que el más antiguo caduque.
 *    La IP se normaliza: «::ffff:1.2.3.4» es la IPv4 1.2.3.4 y una IPv6 cuenta por su prefijo /64
 *    (quien tiene una red IPv6 tiene 2^64 direcciones y, contando cada una, el límite no serviría).
 *  - Global: pasados GLOBAL_FREE fallos entre todas las IPs en WINDOW_MS, cada fallo más duplica la
 *    espera antes del siguiente intento (de 2 s hasta MAX_WAIT_MS). Frena a quien prueba desde muchas IPs.
 *  - Con `perIpOnly` (sesión por token, 256 bits: no se puede adivinar) solo cuenta el límite por IP: así quien
 *    falla PIN desde muchas IPs no deja fuera a las tablets ya emparejadas.
 *  - Mientras se espera no se mira el PIN, ni siquiera el correcto (si no, el bloqueo sería un oráculo).
 *  - Los intentos hechos mientras se espera no alargan la espera, y abrir otra conexión no reinicia nada:
 *    el contador está en la IP, no en la conexión.
 */

const IP_MAX = 8;
const WINDOW_MS = 10 * 60 * 1000;
const GLOBAL_FREE = 20;
const BASE_WAIT_MS = 2000;
const MAX_WAIT_MS = 10 * 60 * 1000;
const MAX_IPS = 500; // memoria acotada si alguien cambia de IP sin parar
const MAX_GLOBAL = 2000;

/** Clave de IP: sin «::ffff:», en minúsculas y las IPv6 reducidas a su /64. */
function ipKey(ip) {
  let s = String(ip || '').trim().toLowerCase().replace(/%.*$/, '');
  if (!s) return 'unknown';
  s = s.replace(/^::ffff:/, '');
  if (!s.includes(':')) return s;
  // IPv6: expandir «::» y quedarse con los 4 primeros grupos
  const [head, tail] = s.split('::');
  const h = head ? head.split(':') : [];
  const t = tail !== undefined && tail ? tail.split(':') : [];
  const groups = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t];
  return `v6:${groups.slice(0, 4).map((g) => (g || '0').replace(/^0+(?=.)/, '')).join(':')}`;
}

function createLimiter(opts = {}) {
  const o = { ipMax: IP_MAX, windowMs: WINDOW_MS, globalFree: GLOBAL_FREE, baseWaitMs: BASE_WAIT_MS, maxWaitMs: MAX_WAIT_MS, ...opts };
  const byIp = new Map(); // clave → [instantes de fallo]
  let all = []; // instantes de fallo de todas las IPs

  const recent = (list, now) => list.filter((t) => now - t < o.windowMs);

  /** { ok: true } si se puede probar un PIN; si no, { ok: false, retryMs, scope: 'ip' | 'global' }. */
  function check(ip, now, opts = {}) {
    const key = ipKey(ip);
    const list = recent(byIp.get(key) || [], now);
    if (list.length) byIp.set(key, list); else byIp.delete(key);
    if (list.length >= o.ipMax) return { ok: false, retryMs: Math.max(1, list[0] + o.windowMs - now), scope: 'ip' };
    all = recent(all, now);
    if (!opts.perIpOnly && all.length >= o.globalFree) {
      const wait = Math.min(o.maxWaitMs, o.baseWaitMs * 2 ** Math.min(30, all.length - o.globalFree));
      const left = all[all.length - 1] + wait - now;
      if (left > 0) return { ok: false, retryMs: left, scope: 'global' };
    }
    return { ok: true };
  }

  /** Anota un PIN incorrecto. Devuelve el estado de bloqueo que resulta (para avisar a la tablet). */
  function fail(ip, now, opts = {}) {
    const key = ipKey(ip);
    const list = recent(byIp.get(key) || [], now);
    list.push(now);
    byIp.set(key, list);
    all = recent(all, now);
    if (!opts.perIpOnly) all.push(now);
    if (all.length > MAX_GLOBAL) all = all.slice(-MAX_GLOBAL);
    if (byIp.size > MAX_IPS) { // tira las IPs más antiguas
      const old = [...byIp.entries()].sort((a, b) => a[1][a[1].length - 1] - b[1][b[1].length - 1]).slice(0, byIp.size - MAX_IPS);
      for (const [k] of old) byIp.delete(k);
    }
    return check(ip, now, opts);
  }

  /** PIN correcto: esa IP vuelve a empezar (el global no se toca). */
  function success(ip) { byIp.delete(ipKey(ip)); }

  return { check, fail, success, _byIp: byIp };
}

module.exports = { createLimiter, ipKey, IP_MAX, WINDOW_MS, GLOBAL_FREE, MAX_WAIT_MS };
