'use strict';

/* ED BUBBLE · canales IPC: destino en planeta, portapapeles e información. Código movido tal cual desde main.js (C2: trocear main.js); lo compartido llega por ctx. */

const path = require('path');
const { writeAtomic } = require('../../core/atomic');
const fs = require('fs');
const geo = require('../../core/geo');
const { app, clipboard, shell } = require('electron');
const pkg = require('../package.json');

function register(ctx) {
  const { LOG_FILE, handle } = ctx;
  handle('ed:open-data', () => shell.openPath(app.getPath('userData')));
  // Coordenadas de destino en un planeta (se guardan entre sesiones)
  const TARGET_FILE = path.join(app.getPath('userData'), 'surface-target.json');
  try { ctx.engine.setSurfaceTarget(JSON.parse(fs.readFileSync(TARGET_FILE, 'utf8'))); } catch (e) { ctx.warnLoad(TARGET_FILE, e); }
  // Desde la tablet solo se entrega el portapapeles del PC si es una coordenada (nunca texto arbitrario: podría ser una contraseña)
  handle('ed:clipboard-read', async (e) => {
    const text = String((await clipboard.readText()) || '');
    if (e && e.web) return geo.coordsOnly(text) || '';
    return text.slice(0, 200);
  });
  handle('ed:target-set', (_e, text, body) => {
    const c = geo.parseCoords(String(text || '').slice(0, 200));
    if (!c) return { ok: false, error: 'No entiendo esas coordenadas. Ejemplo: 12.345, -67.89' };
    const st = (ctx.last || ctx.engine.snapshot()).state;
    const t = { ...c, body: (typeof body === 'string' && body.trim() ? body.trim().slice(0, 120) : null) || st.status.bodyName || null, at: new Date().toISOString() };
    ctx.engine.setSurfaceTarget(t);
    try { writeAtomic(TARGET_FILE, JSON.stringify(t)); } catch (e) { ctx.warnSave(TARGET_FILE, e); }
    return { ok: true, target: t };
  });
  handle('ed:target-clear', () => { ctx.engine.setSurfaceTarget(null); try { fs.unlinkSync(TARGET_FILE); } catch (e) { if (e.code !== 'ENOENT') ctx.warnSave(TARGET_FILE, e); } return true; });
  handle('ed:plot-cancel', () => { if (ctx.plotting) ctx.plotting.cancelled = true; return true; });
  handle('ed:info', () => ({ version: pkg.version, journalFolder: ctx.engine.folder, log: LOG_FILE() }));
}

module.exports = { register };
