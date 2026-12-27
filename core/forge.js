'use strict';
/** Validación de los ajustes de Skin Forge (la elección guardada, favoritas y skins propias). */
const IDS = ['imperial-gold', 'cyberpunk', 'alien', 'federation', 'oled', 'terminal', 'quantum-white', 'solar-flare'];
const VARIANTS = ['dark', 'dark5', 'pastel', 'pastel5'];
const BORDERS = ['tactical', 'circuit', 'holo', 'armor', 'quantum', 'organic', 'angular', 'orbital', 'modular'];
const BUTTONS = ['minimal', 'military', 'neon', 'glass', 'holo'];
const PRESETS = ['performance', 'balanced', 'cinematic'];
const COLOR_KEYS = ['a', 'a2', 'hi', 'soft', 'dim'];
const HEX = /^#[0-9a-fA-F]{6}$/;
const num = (x, lo, hi) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : undefined);

/** Devuelve la elección limpia o null si no vale. */
function cleanForge(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out = { id: IDS.includes(v.id) ? v.id : 'cyberpunk', v: VARIANTS.includes(v.v) ? v.v : 'dark' };
  if (BORDERS.includes(v.fb)) out.fb = v.fb;
  if (BUTTONS.includes(v.fbtn)) out.fbtn = v.fbtn;
  if (PRESETS.includes(v.preset) && v.preset !== 'balanced') out.preset = v.preset;
  if (typeof v.anim === 'boolean' && v.anim === false) out.anim = false;
  for (const [k, lo, hi] of [['th', 1, 6], ['op', 0.4, 1], ['sp', 0.4, 2], ['glow', 0, 1], ['shadow', 0, 1]]) { const n = num(v[k], lo, hi); if (n !== undefined) out[k] = n; }
  if (['compact', 'wide'].includes(v.dens)) out.dens = v.dens;
  if (v.colors && typeof v.colors === 'object') {
    const c = {}; for (const k of COLOR_KEYS) if (typeof v.colors[k] === 'string' && HEX.test(v.colors[k])) c[k] = v.colors[k];
    if (Object.keys(c).length) out.colors = c;
  }
  return out;
}
function cleanFav(v) {
  if (!Array.isArray(v)) return undefined;
  const seen = new Set();
  for (const k of v) { const [id, vv] = String(k).split('|'); if (IDS.includes(id) && VARIANTS.includes(vv)) seen.add(`${id}|${vv}`); }
  return [...seen].slice(0, 40);
}
function cleanMine(v) {
  if (!Array.isArray(v)) return undefined;
  const out = [];
  for (const x of v.slice(0, 20)) {
    const f = x && cleanForge(x.cfg); const name = x && typeof x.name === 'string' ? x.name.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 30) : '';
    if (f && name) out.push({ name, cfg: f });
  }
  return out;
}
module.exports = { cleanForge, cleanFav, cleanMine, IDS, VARIANTS };
