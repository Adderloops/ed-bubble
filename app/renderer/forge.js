'use strict';

/* ---------- Skin Forge: capas y presets (el CSS está en forge.css) ---------- */
// Paleta: bg fondo · pn1/pn2 panel (arriba/abajo) · a primario · a2 secundario · hi título/brillo · text/soft/dim textos
const FORGE_PALETTES = {
  imperial:  { label: 'Imperial Gold', bg: '#080B12', pn1: '#111D35', pn2: '#0B1226', a: '#D9AD55', a2: '#FFD978', hi: '#FFD978', text: '#F5EBD4', soft: '#D6C8A6', dim: '#A59868' },
  cyberpunk: { label: 'Cyberpunk',     bg: '#050510', pn1: '#170B30', pn2: '#0C0620', a: '#00F5FF', a2: '#FF2BD6', hi: '#8CF9FF', text: '#E6F4FF', soft: '#BDB8EE', dim: '#8F86C4' },
  alien:     { label: 'Alien',         bg: '#070D0B', pn1: '#102B20', pn2: '#0A1C15', a: '#75FF91', a2: '#19D7AE', hi: '#B9FFC9', text: '#E3FBEA', soft: '#B1D8BD', dim: '#79A088' },
  tactical:  { label: 'Federation',    bg: '#090E17', pn1: '#152942', pn2: '#0C1727', a: '#6CB8FF', a2: '#DCEBFF', hi: '#DCEBFF', text: '#DCEBFF', soft: '#A8C2DD', dim: '#7390AE' },
  oled:      { label: 'Deep Space OLED', bg: '#000000', pn1: '#10141C', pn2: '#07090D', a: '#42D9FF', a2: '#FF9B42', hi: '#E7F5FF', text: '#E7F5FF', soft: '#A9BAC6', dim: '#74848F' },
  terminal:  { label: 'Terminal 3300', bg: '#080D08', pn1: '#14351C', pn2: '#0B1D10', a: '#63FF79', a2: '#FFBF47', hi: '#B5FFC0', text: '#A4C4A7', soft: '#86A58A', dim: '#628066' },
  quantum:   { label: 'Quantum White', bg: '#EAF4FA', pn1: '#F7FBFD', pn2: '#CBDCE8', a: '#00AFCB', a2: '#7866D8', hi: '#0B5E73', text: '#163451', soft: '#355B7B', dim: '#5E7F98' },
  solar:     { label: 'Solar Flare',   bg: '#100B0B', pn1: '#39151A', pn2: '#22090D', a: '#FF782D', a2: '#FFD35A', hi: '#FFD35A', text: '#FBE9DC', soft: '#DDB9A5', dim: '#AC8672' },
};
const FORGE_BORDERS = { tactical: 'Tactical Cut', circuit: 'Neon Circuit', holo: 'Holographic Frame', armor: 'Industrial Armor', quantum: 'Quantum Lines', organic: 'Alien Organic' };
const FORGE_BUTTONS = { minimal: 'Minimal', military: 'Military', neon: 'Neon', glass: 'Glass', holo: 'Holographic' };
// Paquetes de animación (listas de efectos sueltos)
const FORGE_ANIMS = {
  none:   { label: 'Ninguna', fa: '' },
  radar:  { label: 'Radar',   fa: 'scan radar beacon boot' },
  plasma: { label: 'Plasma',  fa: 'energy stream pulse press charge' },
  quantum:{ label: 'Quantum', fa: 'energy flicker boot beacon charge' },
};
const FORGE_INTENSITY = { 0: 'Off', 1: 'Low', 2: 'Medium', 3: 'High' };
const FORGE_BG = { solid: 'Solid', grid: 'Grid', holo: 'Holographic' };
// Las 8 skins de fábrica: combinaciones de capas
const FORGE_SKINS = {
  'imperial-gold': { label: 'Imperial Gold',   pal: 'imperial',  fb: 'tactical', fbtn: 'holo',     fa: 'energy scan pulse',                    fi: 2, fbg: 'solid' },
  'cyberpunk':     { label: 'Cyberpunk Neon',  pal: 'cyberpunk', fb: 'holo',     fbtn: 'neon',     fa: 'energy pulse stream flicker boot press', fi: 3, fbg: 'holo' },
  'alien':         { label: 'Alien Xenotech',  pal: 'alien',     fb: 'organic',  fbtn: 'glass',    fa: 'pulse radar beacon scan',              fi: 2, fbg: 'grid' },
  'federation':    { label: 'Federation Tactical', pal: 'tactical', fb: 'tactical', fbtn: 'military', fa: 'radar beacon boot press scan',        fi: 2, fbg: 'grid' },
  'oled':          { label: 'Deep Space OLED', pal: 'oled',      fb: 'quantum',  fbtn: 'minimal',  fa: 'energy boot',                          fi: 1, fbg: 'solid' },
  'terminal':      { label: 'Retro Terminal 3300', pal: 'terminal', fb: 'circuit', fbtn: 'military', fa: 'scan beacon boot flicker',           fi: 2, fbg: 'solid' },
  'quantum-white': { label: 'Quantum White',   pal: 'quantum',   fb: 'holo',     fbtn: 'glass',    fa: 'scan pulse energy',                    fi: 2, fbg: 'holo' },
  'solar-flare':   { label: 'Solar Flare',     pal: 'solar',     fb: 'armor',    fbtn: 'military', fa: 'energy stream pulse press',            fi: 3, fbg: 'solid' },
};
// Variantes de color: oscura (base), 5 colores oscura, pastel y 5 colores pastel (solo cambian los colores)
const FORGE_D5 = {
  'imperial-gold': { a: '#D9AD55', a2: '#E0705A', hi: '#FFD978', soft: '#7FC6B8', dim: '#8A7FC0' },
  'cyberpunk': { a: '#00F5FF', a2: '#FF2BD6', hi: '#B7FF4A', soft: '#A58BFF', dim: '#FF9B42' },
  'alien': { a: '#75FF91', a2: '#19D7AE', hi: '#D6A74D', soft: '#C79BFF', dim: '#FF7A8A' },
  'federation': { a: '#6CB8FF', a2: '#FF4A55', hi: '#DCEBFF', soft: '#FFC857', dim: '#5EE0B0' },
  'oled': { a: '#42D9FF', a2: '#FF9B42', hi: '#E7F5FF', soft: '#B28CFF', dim: '#5BE39A' },
  'terminal': { a: '#63FF79', a2: '#FFBF47', hi: '#A4C4A7', soft: '#5FD6D0', dim: '#FF7B6B' },
  'quantum-white': { a: '#00AFCB', a2: '#7866D8', hi: '#163451', soft: '#D9498F', dim: '#E09A2E' },
  'solar-flare': { a: '#FF782D', a2: '#FFD35A', hi: '#FF3B3B', soft: '#C77DFF', dim: '#4FD1C5' },
};
const FORGE_PB = { // fondos pastel
  'imperial-gold': { bg: '#F6EFE0', pn1: '#FBF6EA', pn2: '#EADFC4', text: '#3A2F1A' }, 'cyberpunk': { bg: '#F3EAF8', pn1: '#FAF4FD', pn2: '#E4D6F0', text: '#2E2447' },
  'alien': { bg: '#E9F5EC', pn1: '#F4FBF6', pn2: '#CFE8D6', text: '#1F3B2C' }, 'federation': { bg: '#E8F0F9', pn1: '#F3F8FD', pn2: '#CFDDEE', text: '#1B2E48' },
  'oled': { bg: '#EEF1F5', pn1: '#F8FAFC', pn2: '#DCE3EC', text: '#1D2733' }, 'terminal': { bg: '#EDF3E4', pn1: '#F6FAEF', pn2: '#D8E6C6', text: '#26361F' },
  'quantum-white': { bg: '#F1F0FA', pn1: '#FAFAFF', pn2: '#DEDDF1', text: '#252A4A' }, 'solar-flare': { bg: '#FBEDE4', pn1: '#FFF6F0', pn2: '#F3D6C4', text: '#44281C' },
};
const FORGE_P3 = { // pastel de 3 colores
  'imperial-gold': { a: '#C9A24E', a2: '#E8C98A', hi: '#8A6A24', soft: '#6B5A38', dim: '#9A8860' }, 'cyberpunk': { a: '#4FC8D8', a2: '#E877C9', hi: '#2B7A9A', soft: '#5A4B7A', dim: '#8E7FAE' },
  'alien': { a: '#5CBF7A', a2: '#4FBFA8', hi: '#2A7A52', soft: '#3F6A55', dim: '#74998A' }, 'federation': { a: '#5E9FDA', a2: '#7FB8EA', hi: '#2C5E96', soft: '#3F5F85', dim: '#7089A8' },
  'oled': { a: '#58B8D6', a2: '#F0A468', hi: '#2A7E9A', soft: '#475A6E', dim: '#8393A5' }, 'terminal': { a: '#6DB36F', a2: '#D9B25A', hi: '#3D7A40', soft: '#4B6445', dim: '#82997A' },
  'quantum-white': { a: '#6FB6D0', a2: '#9C8CE0', hi: '#4A5FA8', soft: '#4B5380', dim: '#8A90B8' }, 'solar-flare': { a: '#F09A64', a2: '#F2C86A', hi: '#B25A2C', soft: '#74503F', dim: '#A8846F' },
};
const FORGE_P5 = { // pastel de 5 colores
  'imperial-gold': { a: '#C9A24E', a2: '#E58F7E', hi: '#8A6A24', soft: '#5FA89C', dim: '#8F86C4' }, 'cyberpunk': { a: '#4FC8D8', a2: '#E877C9', hi: '#2B7A9A', soft: '#8E7FDB', dim: '#E8A56B' },
  'alien': { a: '#5CBF7A', a2: '#4FBFA8', hi: '#2A7A52', soft: '#A98BD6', dim: '#E58F9A' }, 'federation': { a: '#5E9FDA', a2: '#E8838A', hi: '#2C5E96', soft: '#D9A93E', dim: '#55BFA0' },
  'oled': { a: '#58B8D6', a2: '#F0A468', hi: '#2A7E9A', soft: '#9C86D6', dim: '#5CB98A' }, 'terminal': { a: '#6DB36F', a2: '#D9B25A', hi: '#3D7A40', soft: '#55B0AC', dim: '#D98A7C' },
  'quantum-white': { a: '#6FB6D0', a2: '#9C8CE0', hi: '#4A5FA8', soft: '#D9779F', dim: '#D9A850' }, 'solar-flare': { a: '#F09A64', a2: '#F2C86A', hi: '#B25A2C', soft: '#B48AD9', dim: '#58B8AD' },
};
/** v: dark (oscura) | dark5 (5 colores) | pastel | pastel5 */
const FORGE_VARIANTS = { dark: 'Oscura', dark5: 'Oscura · 5 colores', pastel: 'Pastel', pastel5: 'Pastel · 5 colores' };
const FORGE_PRESETS = { performance: 'Performance', balanced: 'Balanced', cinematic: 'Cinematic' };
/** Colores (paleta) de una skin de fábrica en una variante. */
function forgeColors(id, v) {
  const base = FORGE_PALETTES[(FORGE_SKINS[id] || FORGE_SKINS.cyberpunk).pal];
  if (v === 'dark5') return { ...base, ...FORGE_D5[id] };
  if (v === 'pastel') return { ...base, ...FORGE_PB[id], ...FORGE_P3[id] };
  if (v === 'pastel5') return { ...base, ...FORGE_PB[id], ...FORGE_P5[id] };
  return { ...base };
}
/** Une la elección guardada (ajuste `forge`) con la skin de fábrica: devuelve la configuración completa a aplicar. */
function forgeResolve(f) {
  f = f || {};
  const id = FORGE_SKINS[f.id] ? f.id : 'cyberpunk';
  const b = FORGE_SKINS[id];
  const cfg = { id, v: f.v || 'dark', fb: f.fb || b.fb, fbtn: f.fbtn || b.fbtn, fa: b.fa, fi: b.fi, fbg: b.fbg, colors: { ...forgeColors(id, f.v || 'dark'), ...(f.colors || {}) } };
  if (f.th != null) cfg.th = f.th; if (f.op != null) cfg.op = f.op; if (f.sp != null) cfg.sp = f.sp; if (f.glow != null) cfg.glow = f.glow; if (f.shadow != null) cfg.shadow = f.shadow; if (f.dens) cfg.dens = f.dens;
  if ((f.v || '').startsWith('pastel')) cfg.fbg = 'solid';
  if (f.anim === false) { cfg.fa = ''; }
  if (f.preset === 'performance') { cfg.fa = cfg.fa.split(' ').filter((x) => !['energy', 'stream', 'flicker', 'scan'].includes(x)).join(' '); cfg.fi = Math.min(cfg.fi, 1); }
  if (f.preset === 'cinematic') { cfg.fa = 'energy scan pulse stream boot flicker beacon press radar charge'; cfg.fi = 3; }
  return cfg;
}
/** Pone una configuración en el <body>: variables de paleta + atributos de capa (sin recargar). */
function forgeApply(cfg, body = document.body) {
  const p = Object.assign({}, FORGE_PALETTES[cfg.pal] || FORGE_PALETTES.cyberpunk, cfg.colors || {});
  const v = { '--f-bg': p.bg, '--f-pn1': p.pn1, '--f-pn2': p.pn2, '--f-a': p.a, '--f-a2': p.a2, '--f-hi': p.hi, '--f-text': p.text, '--f-soft': p.soft, '--f-dim': p.dim };
  for (const [k, x] of Object.entries(v)) body.style.setProperty(k, x);
  const opt = (k, val) => { if (val != null) body.style.setProperty(k, String(val)); else body.style.removeProperty(k); };
  opt('--f-th', cfg.th != null ? `${cfg.th}px` : null); opt('--f-op', cfg.op); opt('--f-sp', cfg.sp); opt('--f-g', cfg.glow); opt('--f-sd', cfg.shadow); opt('--f-dn', cfg.dens === 'compact' ? 0.8 : cfg.dens === 'wide' ? 1.15 : null);
  // tema claro: oscurece los colores fijos de minerales/estados para que se lean
  const lum = (h) => { const n = parseInt(String(h).slice(1), 16); return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
  if (lum(p.bg) > 0.6) body.dataset.flight = '1'; else delete body.dataset.flight;
  body.dataset.skin = 'nave'; body.dataset.tint = 'forge';
  body.dataset.fb = cfg.fb; body.dataset.fbtn = cfg.fbtn; body.dataset.fa = cfg.fa; body.dataset.fi = String(cfg.fi); body.dataset.fbg = cfg.fbg;
}
/** Quita todo rastro de Forge del <body> (al volver a otra skin). */
function forgeClear(body = document.body) {
  for (const k of ['--f-bg', '--f-pn1', '--f-pn2', '--f-a', '--f-a2', '--f-hi', '--f-text', '--f-soft', '--f-dim', '--f-th', '--f-op', '--f-sp', '--f-g', '--f-sd', '--f-dn']) body.style.removeProperty(k);
  for (const k of ['flight', 'fb', 'fbtn', 'fa', 'fi', 'fbg', 'fkey']) delete body.dataset[k];
}
if (typeof module !== 'undefined') module.exports = { FORGE_PALETTES, FORGE_BORDERS, FORGE_BUTTONS, FORGE_ANIMS, FORGE_INTENSITY, FORGE_BG, FORGE_SKINS, FORGE_VARIANTS, FORGE_PRESETS, forgeColors, forgeResolve };
