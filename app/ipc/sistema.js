'use strict';

/* ED BUBBLE · canales IPC: tablet, controles, abrir y copiar. Código movido tal cual desde main.js (C2: trocear main.js); lo compartido llega por ctx. */

const actions = require('../../core/actions');
const { clipboard, ipcMain, shell } = require('electron');

function register(ctx) {
  const { broadcastWeb, controlsInfo, getWebSessions, handle, keys, logLine, webInfo, webPin } = ctx;
  handle('ed:web-info', (e) => webInfo(e));
  // Overlays para OBS (core/obs.js). Las páginas de OBS solo usan ed:obs-settings y ed:obs-state; lo demás es de la ventana del PC.
  handle('ed:obs-settings', () => require('../../core/obs').filterPrefs(ctx.prefs()));
  handle('ed:obs-state', () => ctx.obsState());
  handle('ed:obs-info', () => ctx.obsInfo());
  handle('ed:obs-newkey', () => { // claves nuevas: las direcciones copiadas dejan de valer y las páginas abiertas se desconectan
    ctx.settings.obsKey = require('../../core/obs').newKey(); ctx.saveSettings();
    for (const c of ctx.web ? [...ctx.web.clients] : []) if (c.obs) ctx.web.drop(c);
    logLine('[obs] claves nuevas: las direcciones anteriores ya no valen'); broadcastWeb(); return ctx.obsInfo();
  });
  handle('ed:obs-open', (_e, id) => { // «Vista previa»: la dirección con datos de ejemplo, en el navegador del PC
    const ov = ctx.obsInfo().overlays.find((x) => x.id === String(id));
    if (!ov) return false;
    shell.openExternal(ov.demo); return true;
  });
  // Elegir con qué dirección se genera el QR (solo desde la ventana del PC; la tablet no puede)
  handle('ed:web-qr-url', (e, url) => { if (ctx.web && ctx.web.urls().includes(url)) ctx.webQrUrl = url; return webInfo(); });
  // Nuevo PIN (8 cifras) = cerrar la sesión de todas las tablets: se revocan todos los tokens y se las desconecta
  handle('ed:web-newpin', () => { delete ctx.settings.webPin; webPin(); getWebSessions().revokeAll(); for (const c of ctx.web ? [...ctx.web.clients] : []) ctx.web.drop(c); logLine('[tablet] PIN nuevo: sesiones de las tablets cerradas'); broadcastWeb(); return webInfo(); });
  ipcMain.on('ed:log', (_e, msg) => { console.warn('[ventana]', msg); logLine(`[ventana] ${msg}`); });
  handle('ed:controls', () => controlsInfo());
  handle('ed:run', async (_e, id, confirmed) => {
    if (ctx.plotting) return { ok: false, error: 'plot-busy' };
    // las acciones destructivas (expulsar la carga) exigen la confirmación en el propio servidor: la tablet también llega aquí
    const act = actions.getAction(String(id));
    if (act && act.confirm && confirmed !== true) return { ok: false, error: 'needs-confirm' };
    const built = actions.build(String(id), ctx.controls.binds);
    if (built.error) return { ok: false, error: built.error, action: built.action };
    const res = await keys.run(built.ops);
    if (!res.ok) { console.warn(`[teclas] ${id}: ${res.error}`); logLine(`[teclas] ${id}: ${res.error}`); }
    if (id === 'dock' && res.ok) ctx.dockAskedAt = Date.now(); // si nos conceden plataforma, main cierra el panel (dock_back)
    return res;
  });
  // En Electron 45 el portapapeles es asíncrono (devuelve promesas): hay que esperarlo
  handle('ed:copy', async (_e, text) => { await clipboard.writeText(String(text || '').slice(0, 200)); return true; });
  // Solo se abren estas webs, construidas aquí: la ventana no puede pedir una URL cualquiera.
  handle('ed:open', (_e, req) => {
    const name = encodeURIComponent(String((req && req.name) || '').slice(0, 120));
    const addr = /^\d{1,20}$/.test(String((req && req.address) || '')) ? String(req.address) : null;
    const urls = {
      inara: `https://inara.cz/elite/starsystem/?search=${name}`,
      spansh: addr ? `https://spansh.co.uk/system/${addr}` : `https://spansh.co.uk/search/${name}`,
      edsm: `https://www.edsm.net/en/system?systemName=${name}`,
    };
    const url = urls[req && req.site];
    if (!url || !name) return false;
    shell.openExternal(url);
    return true;
  });
  // Utilidades: estación actual en Inara y Spansh
  handle('ed:open-station', (_e, req) => {
    const name = String((req && req.name) || '').slice(0, 120);
    const market = /^\d{1,20}$/.test(String((req && req.market) || '')) ? String(req.market) : null;
    const url = req && req.site === 'spansh' && market ? `https://spansh.co.uk/station/${market}` : req && req.site === 'inara' && name ? `https://inara.cz/elite/station/?search=${encodeURIComponent(name)}` : null;
    if (!url) return false;
    shell.openExternal(url);
    return true;
  });
}

module.exports = { register };
