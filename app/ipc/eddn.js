'use strict';

/* ED BUBBLE · canales IPC: EDDN (vigilados y seguidos). Código movido tal cual desde main.js (C2: trocear main.js); lo compartido llega por ctx. */

const { dialog } = require('electron');

function register(ctx) {
  const { eddnWatchList, handle, live, pushLive, saveSettings, seedWatched } = ctx;
  // El renderer no muestra errores de estas listas: al llegar al límite se avisa con un cuadro y no se guarda nada
  const LIST_MAX = 30;
  const listFull = (what) => {
    dialog.showMessageBox(ctx.win && !ctx.win.isDestroyed() ? ctx.win : undefined, { type: 'info', title: 'ED BUBBLE', message: `Ya sigues ${LIST_MAX} ${what}, el máximo.`, detail: 'Quita alguno de la lista para añadir otro.', buttons: ['Aceptar'] }).catch(() => {});
  };
  handle('ed:eddn-watch', (_e, name, on) => {
    const n = String(name || '').trim().slice(0, 120);
    if (!n) return eddnWatchList();
    const list = eddnWatchList().filter((x) => x.toLowerCase() !== n.toLowerCase());
    if (on) {
      if (list.length >= LIST_MAX) { listFull('sistemas vigilados'); return eddnWatchList(); }
      list.push(n);
    }
    ctx.settings.eddnWatch = list;
    saveSettings();
    live.setWatch(ctx.settings.eddnWatch);
    if (on) seedWatched(n);
    ctx.liveCache.key = null; pushLive();
    return ctx.settings.eddnWatch;
  });
  handle('ed:eddn-status', () => (ctx.eddn ? ctx.eddn.status() : null));
  handle('ed:eddn-follow', (_e, callsign, on) => {
    const cs = String(callsign || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(cs)) return ctx.settings.eddnCarriers || [];
    const list = (ctx.settings.eddnCarriers || []).filter((x) => x !== cs);
    if (on) {
      if (list.length >= LIST_MAX) { listFull('portanaves'); return ctx.settings.eddnCarriers || []; }
      list.push(cs);
    }
    ctx.settings.eddnCarriers = list;
    saveSettings();
    live.x.setFollow(ctx.settings.eddnCarriers);
    ctx.liveCache.key = null; pushLive();
    return ctx.settings.eddnCarriers;
  });
  handle('ed:eddn-seen', (_e, kind) => { live.markSeen(kind); ctx.liveCache.key = null; pushLive(); return true; });
}

module.exports = { register };
