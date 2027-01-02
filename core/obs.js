'use strict';

/**
 * ED BUBBLE · overlays como fuentes de navegador de OBS.
 * Cada overlay tiene una dirección propia (http://127.0.0.1:8742/obs/<id>?k=<clave>) que OBS abre como «Navegador».
 * Aquí está lo que no depende de Electron (para probarlo en app/test/run-tests.js): la lista de overlays, la clave,
 * qué ajustes y qué llamadas puede usar una página de OBS y cómo se escriben las direcciones.
 * Una página de OBS es de solo lectura: ve el estado del juego y los ajustes de aspecto, nada más.
 */

const crypto = require('crypto');

/** id (lo que va en la dirección) → página del overlay, ajustes propios y tamaño recomendado en OBS (px, con «Tamaño» al 100 %). */
const OVERLAYS = [
  { id: 'colonizacion', file: 'overlay.html', group: 'overlay', label: 'Colonización · lista de compra', w: 360, h: 520 },
  { id: 'brujula', file: 'overlay-brujula.html', group: 'brujulaOverlay', label: 'Brújula', w: 330, h: 360 },
  { id: 'rare', file: 'overlay-rare.html', group: 'rareOverlay', label: 'Planetas raros', w: 440, h: 160 },
  { id: 'sistema', file: 'overlay-sistema.html', group: 'sysOverlay', label: 'Plantas del sistema', w: 354, h: 620 },
  { id: 'samples', file: 'overlay-exo.html', group: 'exoOverlay', label: 'Muestras de exobiología', w: 354, h: 520 },
  { id: 'radar', file: 'overlay-radar.html', group: 'radarOverlay', label: 'Radar de minería', w: 560, h: 640 },
  { id: 'valiosos', file: 'overlay-valiosos.html', group: 'valOverlay', label: 'Planetas valiosos', w: 400, h: 420 },
];

/** Clave secreta de las direcciones: 32 caracteres hexadecimales. */
function newKey() { return crypto.randomBytes(16).toString('hex'); }
const validKey = (k) => typeof k === 'string' && /^[0-9a-f]{32}$/.test(k);

/** Compara claves sin dar pistas por el tiempo que tarda. */
function keyMatches(given, real) {
  if (!validKey(real) || typeof given !== 'string') return false;
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(real).digest();
  return crypto.timingSafeEqual(a, b);
}

/** ¿La dirección de quien conecta es la del propio PC? */
function isLoopback(ip) {
  const a = String(ip || '').replace(/^::ffff:/, '');
  return a === '127.0.0.1' || a === '::1' || a.startsWith('127.');
}

/** Llamadas que puede hacer una página de OBS (nada que cambie algo ni que enseñe datos privados). */
const CALLS = new Set(['ed:snapshot', 'ed:obs-settings', 'ed:obs-state', 'ed:raven', 'ed:commodity-list', 'ed:bodies', 'ed:page']);
/** Eventos que recibe una página de OBS. */
const EVENTS = new Set(['ed:update']);

/** Ajustes que ve una página de OBS: los overlays y lo que hace falta para pintarlos con tu skin e idioma. */
const PREF_KEYS = ['overlay', 'radarOverlay', 'brujulaOverlay', 'exoOverlay', 'rareOverlay', 'sysOverlay', 'valOverlay', 'valMin', 'skin', 'forge', 'forgeFav', 'forgeMine',
  'skinFont', 'skinBtn', 'skinBtnGen', 'skinFrame', 'lang', 'gameLang', 'layoutMode', 'rareRules', 'ravenActive', 'ravenPaused', 'ravenHidden'];
function filterPrefs(p) {
  const out = {};
  for (const k of PREF_KEYS) if (p && p[k] !== undefined) out[k] = p[k];
  return out;
}

/** Ajustes de OBS con sus valores por defecto. */
function normalize(saved) {
  const s = saved && typeof saved === 'object' ? saved : {};
  return { enabled: s.enabled === true, always: s.always !== false, lan: s.lan === true };
}

/** Valida un cambio de ajuste «obs.enabled», «obs.always» o «obs.lan». */
function cleanPref(key, value) {
  return /^obs\.(enabled|always|lan)$/.test(String(key)) && typeof value === 'boolean' ? value : undefined;
}

/** La dirección de un overlay. `base` = «http://127.0.0.1:8742». `demo` = con datos de ejemplo (vista previa). */
function overlayUrl(base, id, key, demo, lang) {
  return `${String(base).replace(/\/+$/, '')}/obs/${id}?k=${key}${demo ? '&demo=1' : ''}${lang === 'en' ? '&l=en' : ''}`;
}

/** Mensajes de error de las direcciones de OBS (se ven en el navegador o dentro de OBS), en el idioma de la app (?l=en). */
const MSG = {
  off: ['Los overlays para OBS no están activados en ED BUBBLE (Ajustes › Overlays en OBS)', 'Overlays for OBS are turned off in ED BUBBLE (Settings › Overlays in OBS)'],
  lan: ['Desde este ordenador no se puede: activa «Usar OBS desde otro PC» en ED BUBBLE', 'This computer can’t use it: turn on “Use OBS from another PC” in ED BUBBLE'],
  wait: ['Demasiados intentos', 'Too many attempts'],
  key: ['Clave no válida: copia la dirección otra vez desde Ajustes › Overlays en OBS', 'Invalid key: copy the address again from Settings › Overlays in OBS'],
  unknown: ['Overlay desconocido', 'Unknown overlay'],
  missing: ['No se encuentra la página del overlay', 'Overlay page not found'],
};
const msg = (id, lang) => (MSG[id] || MSG.unknown)[lang === 'en' ? 1 : 0];

const find = (id) => OVERLAYS.find((o) => o.id === id) || null;

module.exports = { MSG, msg, OVERLAYS, CALLS, EVENTS, newKey, validKey, keyMatches, isLoopback, filterPrefs, normalize, cleanPref, overlayUrl, find };
