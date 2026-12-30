'use strict';

/* ED BUBBLE · idioma del juego y de la app.
   El diario trae el idioma del juego en la primera línea de cada archivo (Fileheader.language: «English/UK», «Spanish/ES (ES)», «German/DE»…).
   Idioma de la app: solo 'es' o 'en' de momento. Idioma del juego: cualquier código (es, en, fr, de, ru, pt…). */

const NAMES = { english: 'en', spanish: 'es', french: 'fr', german: 'de', russian: 'ru', portuguese: 'pt', italian: 'it', chinese: 'zh', polish: 'pl', turkish: 'tr', japanese: 'ja', korean: 'ko' };
const APP_LANGS = ['es', 'en'];

/** «Spanish/ES (ES)» → { code: 'es', raw }; null si no se reconoce. */
function fromFileheader(raw) {
  const m = /^\s*([A-Za-z]+)/.exec(String(raw || ''));
  if (!m) return null;
  const code = NAMES[m[1].toLowerCase()];
  return code ? { code, raw: String(raw).slice(0, 40) } : null;
}

/** Idioma del juego que cuenta: el elegido a mano ('auto' = el del diario). Devuelve el código o null si no se sabe. */
function effectiveGame(pref, detected) {
  if (pref && pref !== 'auto') return pref === 'other' ? 'other' : pref;
  return detected || null;
}

/** Idioma de la app que corresponde a un idioma del juego (los no soportados usan inglés). */
function appFor(game) { return game === 'es' ? 'es' : 'en'; }

/** ¿Avisar de que app y juego no coinciden? Con un idioma del juego que la app no traduce no se avisa. */
function mismatch(app, game) { return !!(game && game !== 'other' && APP_LANGS.includes(game) && app !== game); }

module.exports = { fromFileheader, effectiveGame, appFor, mismatch, APP_LANGS };
