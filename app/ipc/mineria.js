'use strict';

/* ED BUBBLE · canales IPC: minería (Skull Mining). Código movido tal cual desde main.js (C2: trocear main.js); lo compartido llega por ctx. */

const { shell, net } = require('electron');
const mining = require('../../core/mining');
const rhino = require('../../core/rhino');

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
  // Conexión escrita a mano (para quien no usa EDMC en este PC); la clave nunca vuelve a la pantalla
  handle('ed:skull-set', (_e, url, token) => {
    url = String(url || '').trim(); token = String(token || '').trim();
    let ok = false; try { ok = new URL(url).protocol === 'https:'; } catch (e) { /* no es una URL */ }
    if (!ok) return { ok: false, error: 'La URL de la flota tiene que empezar por https://' };
    if (!token) return { ok: false, error: 'Falta la clave de la flota' };
    ctx.settings.skull = { url, token }; saveSettings(); skull.sites = null; skull.sitesStatus = ''; sendSkull();
    if (ctx.engine) skullSites(ctx.engine.snapshot(), true);
    return { ok: true };
  });
  // Marcar el sitio donde estás y enviarlo a la web de la flota (mismo registro que el formulario del plugin)
  handle('ed:skull-mark', async (_e, f) => {
    const conf = ctx.settings.skull || {};
    const st = (ctx.last || ctx.engine.snapshot()).state;
    let pos = minePos(st);
    if (f && f.regen) { // «está regenerado»: el mismo sitio de antes, con la cantidad que ves
      const g = pos && rhino.regenForm(mineView(ctx.last || ctx.engine.snapshot()).sites, String(f.regen), f.amount, mining.MINERALS, f.density);
      if (!g) return { ok: false, error: 'Para marcarlo como regenerado tienes que estar en el sitio' };
      pos = { ...pos, lat: g.site.lat, lon: g.site.lon }; f = g.form;
    }
    const r = mining.markRecord(f, pos, { cmdr: st.cmdr.name, system: st.location.system }, Date.now());
    if (r.error) return { ok: false, error: r.error };
    // siempre se guarda en la app (así lo ven también quienes no tienen Skull Mining); si hay flota, además se envía
    ctx.setMySites(ctx.mysites.add(ctx.getMySites(), r.rec, pos.radius));
    if (ctx.last) { ctx.last.view.mine = mineView(ctx.last); broadcast('ed:update', ctx.last); }
    if (!conf.url || !conf.token) return { ok: true, local: true };
    try {
      const res = await net.fetch(conf.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token: conf.token, kind: 'mark', data: r.rec }), signal: AbortSignal.timeout(30000) });
      const txt = await res.text();
      if (res.status === 200 && txt.replace(/ /g, '').includes('"ok":true')) { if (ctx.engine) skullSites(ctx.engine.snapshot(), true); return { ok: true }; }
      return { ok: false, saved: true, error: `Guardado en la app, pero la flota no lo aceptó: ${txt.replace(/ /g, '').includes('"error":"token"') ? 'clave incorrecta' : `la web respondió ${res.status}`}` };
    } catch (e) { return { ok: false, saved: true, error: `Guardado en la app, pero sin conexión con la flota (${e.message})` }; }
  });
  // Borrar un sitio propio (los de la flota no se pueden borrar desde aquí)
  handle('ed:site-del', (_e, id) => {
    ctx.setMySites(ctx.mysites.remove(ctx.getMySites(), String(id)));
    if (ctx.last) { ctx.last.view.mine = mineView(ctx.last); broadcast('ed:update', ctx.last); }
    return true;
  });
  const rigOp = (op) => {
    const pos = minePos((ctx.last || ctx.engine.snapshot()).state);
    if (pos && ctx.rigs.body !== pos.body) ctx.rigs = ctx.rigsCore.fresh(pos.body);
    const r = ctx.rigsCore.apply(ctx.rigs, String(op), pos, ctx.getRigHist(), Date.now(), ctx.knownRigs(pos));
    ctx.rigs = r.st; ctx.setRigHist(r.hist);
    if (String(op) === 'forget') ctx.rigs.hidden = [...ctx.rigs.hidden, ...ctx.seenRigs(pos).map(ctx.rigsCore.keyOf)]; // olvidado: que no vuelvan a entrar solos
    else if (pos) ctx.saveSeen(pos);
    if (ctx.last) { ctx.last.view.mine = mineView(ctx.last); broadcast('ed:update', ctx.last); }
    return ctx.rigs.list.length;
  };
  ctx.rigOp = rigOp;
  handle('ed:rig', (_e, op) => rigOp(op));
  // Exploración con el Rhino: marcar el centro / el borde del sitio o borrar lo recorrido
  handle('ed:explore', (_e, op) => {
    const ok = ctx.exploreOp(String(op));
    if (ctx.last) { ctx.last.view.mine = mineView(ctx.last); broadcast('ed:update', ctx.last); }
    return ok;
  });
  handle('ed:skull-refresh', () => { if (ctx.engine) skullSites(ctx.engine.snapshot(), true); return true; });
  handle('ed:open-skull-web', () => shell.openExternal('https://skullflota.github.io/SkullMining/'));
  // relectura de los archivos del plugin cada 5 s (los guarda cada 20 s durante una sesión)
  skullRead(); setInterval(() => { skullRead(); sendSkull(); }, 5000);
}

module.exports = { register };
