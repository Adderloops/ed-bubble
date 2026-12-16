'use strict';

/* ED BUBBLE · canales IPC: minería (Skull Mining). Código movido tal cual desde main.js (C2: trocear main.js); lo compartido llega por ctx. */

const { shell } = require('electron');

function register(ctx) {
  const { broadcast, handle, minePos, mineView, readEdmcSkull, saveSettings, sendSkull, skull, skullInfo, skullRead, skullSites } = ctx;
  // Minería (Skull Mining)
  handle('ed:skull', () => { skullRead(); return skullInfo(); });
  handle('ed:skull-connect', () => {
    const r = readEdmcSkull();
    if (r.ok) { ctx.settings.skull = { url: r.url, token: r.token }; saveSettings(); if (ctx.engine) skullSites(ctx.engine.snapshot(), true); }
    return r.ok ? { ok: true } : r;
  });
  handle('ed:skull-disconnect', () => { delete ctx.settings.skull; saveSettings(); skull.sites = null; skull.sitesStatus = ''; sendSkull(); return true; });
  handle('ed:rig', (_e, op) => {
    const pos = minePos((ctx.last || ctx.engine.snapshot()).state);
    if (pos && ctx.rigs.body !== pos.body) ctx.rigs = ctx.rigsCore.fresh(pos.body);
    const r = ctx.rigsCore.apply(ctx.rigs, String(op), pos, ctx.getRigHist(), Date.now(), ctx.knownRigs(pos));
    ctx.rigs = r.st; ctx.setRigHist(r.hist);
    if (String(op) === 'forget') ctx.rigs.hidden = [...ctx.rigs.hidden, ...ctx.seenRigs(pos).map(ctx.rigsCore.keyOf)]; // olvidado: que no vuelvan a entrar solos
    else if (pos) ctx.saveSeen(pos);
    if (ctx.last) { ctx.last.view.mine = mineView(ctx.last); broadcast('ed:update', ctx.last); }
    return ctx.rigs.list.length;
  });
  handle('ed:skull-refresh', () => { if (ctx.engine) skullSites(ctx.engine.snapshot(), true); return true; });
  handle('ed:open-skull-web', () => shell.openExternal('https://skullflota.github.io/SkullMining/'));
  // relectura de los archivos del plugin cada 5 s (los guarda cada 20 s durante una sesión)
  skullRead(); setInterval(() => { skullRead(); sendSkull(); }, 5000);
}

module.exports = { register };
