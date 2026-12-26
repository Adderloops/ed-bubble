'use strict';

/**
 * ED BUBBLE · archivo de texto con la ubicación del carrier para el chat de Twitch.
 * El streamer activa un interruptor en Ajustes; la app reescribe el archivo cuando cambia la frase y el bot (Streamer.bot) la lee con !carrier.
 */

const fs = require('fs');
const path = require('path');
const carrier = require('../core/carrier');
const { writeAtomic } = require('../core/atomic');

function create({ prefs, documentsDir, getState, logLine = () => {} }) {
  const st = { at: null, error: null, written: null, file: null };
  const cfg = () => prefs().carrierTwitch || {};
  const filePath = () => { const f = String(cfg().file || '').trim(); return f || path.join(documentsDir(), 'ED BUBBLE', 'carrier.txt'); };
  const text = () => carrier.twitchText(carrier.view(getState()), cfg().template);

  /** Escribe el archivo si está activado y la frase (o el archivo) ha cambiado; force = escribir aunque no haya cambiado. */
  function write(force) {
    const C = cfg();
    if (!C.enabled) return false;
    const f = filePath(); const t = text();
    if (!force && t === st.written && f === st.file && !st.error) return false;
    try {
      fs.mkdirSync(path.dirname(f), { recursive: true });
      writeAtomic(f, `${t}\n`);
      Object.assign(st, { at: new Date().toISOString(), error: null, written: t, file: f });
      return true;
    } catch (e) {
      st.error = e.code === 'EACCES' || e.code === 'EPERM' ? 'No tengo permiso para escribir en esa carpeta.' : `No he podido escribir el archivo (${e.code || e.message}).`;
      st.file = f;
      logLine(`[carrier-twitch] ${e.message}`);
      return false;
    }
  }
  const info = () => ({ enabled: !!cfg().enabled, file: filePath(), customFile: !!String(cfg().file || '').trim(), template: cfg().template || carrier.TWITCH_DEFAULT, preview: text(), at: st.at, error: st.error });
  return { write, info, text };
}

module.exports = { create };
