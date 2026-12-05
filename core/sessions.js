'use strict';

/**
 * PIN y sesiones de la tablet (lógica pura: el instante se pasa de fuera; el archivo es opcional).
 *
 *  - PIN nuevo: 8 cifras (crypto.randomInt). Un PIN de 6 cifras ya guardado sigue valiendo hasta que
 *    el usuario pulse «Nuevo PIN» (isPin acepta 6 u 8).
 *  - Comparación del PIN: se comparan los SHA-256 de ambos con timingSafeEqual. Así el tiempo no
 *    depende de cuántas cifras se escribieron ni de en qué cifra se falla, y no se filtra la longitud.
 *  - Sesión: tras acertar el PIN se emite un token aleatorio (32 bytes, base64url) que la tablet guarda
 *    en lugar del PIN. El servidor solo conserva su SHA-256 y la fecha de caducidad (30 días sin uso,
 *    renovable cada vez que la tablet se conecta o sigue conectada). Se puede revocar todo de golpe.
 *  - El archivo (web-sessions.json en la carpeta de datos) nunca contiene el token ni el PIN.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PIN_LEN = 8;
const LEGACY_PIN_LEN = 6;
const TTL_MS = 30 * 24 * 3600 * 1000; // caduca tras 30 días sin usarse
const MAX_TOKENS = 50; // tablets emparejadas a la vez; al pasarse se descartan las más antiguas
const SAVE_EVERY_MS = 3600 * 1000; // las renovaciones se guardan como mucho cada hora
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/; // 32 bytes en base64url

const sha256 = (x) => crypto.createHash('sha256').update(String(x)).digest();

/** PIN nuevo de 8 cifras. */
function newPin() { return String(crypto.randomInt(0, 10 ** PIN_LEN)).padStart(PIN_LEN, '0'); }

/** Solo las cifras de lo que escribió la tablet (como mucho 12). */
function cleanPin(x) { return String(x == null ? '' : x).replace(/\D/g, '').slice(0, 12); }

/** ¿Es un PIN válido? 8 cifras, o 6 (el de versiones anteriores). */
function isPin(x) { return /^(\d{6}|\d{8})$/.test(String(x == null ? '' : x)); }

/** Compara el PIN del PC con el escrito, en tiempo constante y sin revelar la longitud. */
function pinMatches(want, got) {
  if (!isPin(want)) return false;
  return crypto.timingSafeEqual(sha256(want), sha256(cleanPin(got)));
}

/**
 * @param {object} [o]
 * @param {string} [o.file] archivo donde guardar los hashes (sin archivo: solo en memoria)
 * @param {number} [o.ttlMs]
 * @param {number} [o.maxTokens]
 * @param {(msg: string) => void} [o.log]
 */
function createSessions(o = {}) {
  const ttl = o.ttlMs || TTL_MS;
  const max = o.maxTokens || MAX_TOKENS;
  const log = o.log || (() => {});
  const tokens = new Map(); // sha256 hex del token → { exp, created }
  let lastSave = 0; let dirty = false;

  function load() {
    if (!o.file) return;
    let data;
    try { data = JSON.parse(fs.readFileSync(o.file, 'utf8')); } catch (e) { return; } // sin archivo o ilegible: sin sesiones
    const now = Date.now();
    for (const t of (data && Array.isArray(data.tokens) ? data.tokens : [])) {
      if (t && /^[0-9a-f]{64}$/.test(t.h) && Number(t.exp) > now) tokens.set(t.h, { exp: Number(t.exp), created: Number(t.created) || now });
    }
  }

  function save(now) {
    dirty = false; lastSave = now;
    if (!o.file) return;
    try {
      fs.mkdirSync(path.dirname(o.file), { recursive: true });
      const tmp = `${o.file}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify({ v: 1, tokens: [...tokens].map(([h, e]) => ({ h, exp: e.exp, created: e.created })) }), { mode: 0o600 });
      fs.renameSync(tmp, o.file);
    } catch (e) { log(`[tablet] no puedo guardar las sesiones: ${e.message}`); }
  }

  function prune(now) {
    for (const [h, e] of tokens) if (e.exp <= now) tokens.delete(h);
    if (tokens.size > max) {
      const old = [...tokens].sort((a, b) => a[1].created - b[1].created).slice(0, tokens.size - max);
      for (const [h] of old) tokens.delete(h);
    }
  }

  /** Emite una sesión nueva. Devuelve { token, hash }: el token solo se entrega a la tablet. */
  function issue(now = Date.now()) {
    const token = crypto.randomBytes(32).toString('base64url');
    const hash = sha256(token).toString('hex');
    tokens.set(hash, { exp: now + ttl, created: now });
    prune(now); save(now);
    return { token, hash };
  }

  /** Comprueba un token y renueva su caducidad. Devuelve su hash, o null si no vale (inventado, caducado o revocado). */
  function verify(token, now = Date.now()) {
    if (typeof token !== 'string' || !TOKEN_RE.test(token)) return null;
    const hash = sha256(token).toString('hex');
    return touch(hash, now) ? hash : null;
  }

  /** Renueva la sesión (la tablet sigue conectada). false si ya no existe o caducó. */
  function touch(hash, now = Date.now()) {
    const e = tokens.get(hash);
    if (!e) return false;
    if (e.exp <= now) { tokens.delete(hash); save(now); return false; }
    e.exp = now + ttl; dirty = true;
    if (now - lastSave >= SAVE_EVERY_MS) save(now);
    return true;
  }

  function revoke(hash, now = Date.now()) { if (tokens.delete(hash)) save(now); }
  /** Cierra la sesión de todas las tablets. */
  function revokeAll(now = Date.now()) { tokens.clear(); save(now); }
  /** Guarda lo pendiente (renovaciones). */
  function flush(now = Date.now()) { if (dirty) save(now); }

  load();
  return { issue, verify, touch, revoke, revokeAll, flush, count: () => tokens.size, _tokens: tokens };
}

module.exports = { createSessions, newPin, cleanPin, isPin, pinMatches, PIN_LEN, LEGACY_PIN_LEN, TTL_MS, MAX_TOKENS, TOKEN_RE };
