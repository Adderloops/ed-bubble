'use strict';

/* ED BUBBLE · canales IPC: neutrones y comercio. Código movido tal cual desde main.js (C2: trocear main.js); lo compartido llega por ctx. */

const path = require('path');
const commodities = require('../../core/commodities');
const fs = require('fs');
const { writeAtomic } = require('../../core/atomic');
const spansh = require('../../core/spansh');
const { app, dialog } = require('electron');
const { parseRoute } = require('../../core/routeimport');
const shipdata = require('../../core/data/shipdata.json');
const builds = require('../../core/builds');
const { fsdParams } = require('../../core/shipfsd');

function register(ctx) {
  const { handle, logLine } = ctx;
  handle('ed:neutron-plot', async (_e, opts) => {
    const st = (ctx.last || ctx.engine.snapshot()).state;
    const to = String((opts && opts.to) || '').trim().slice(0, 80);
    const from = String((opts && opts.from) || st.location.system || '').trim().slice(0, 80);
    const range = Number(opts && opts.range) || st.ship.maxJumpRange;
    if (!to) return { ok: false, error: 'Escribe el sistema de destino' };
    if (!from) return { ok: false, error: 'Aún no sé en qué sistema estás' };
    if (!range) return { ok: false, error: 'Aún no sé el alcance de salto de tu nave (sale al cargar la partida)' };
    try {
      const r = await spansh.neutronRoute({ from, to, range: Math.round(range * 100) / 100, efficiency: 60 });
      if (!r.jumps.length) return { ok: false, error: 'Spansh no encontró ruta' };
      ctx.engine.setNeutronRoute({ ...r, at: new Date().toISOString(), reached: 0 });
      return { ok: true };
    } catch (e) { logLine(`[spansh] ruta de neutrones: ${e.message}`); return { ok: false, error: /400|422/.test(e.message) ? 'Spansh no conoce ese sistema' : e.message }; }
  });
  // Datos de la nave para rellenar el formulario de Rutas de Spansh (solo lo que la app ya sabe)
  handle('ed:spansh-ship', () => {
    const st = (ctx.last || ctx.engine.snapshot()).state;
    const f = fsdParams(st.ship.loadout);
    const sco = (st.ship.loadout && st.ship.loadout.Modules || []).some((m) => /overchargebooster_mkii/i.test(m.Item || ''));
    return { ok: true, range: st.ship.maxJumpRange || null, from: st.location.system || '', cargo: Math.round((st.cargo && st.cargo.count) || 0), reserve: 0, mk2: sco, fsd: f.ok ? f.fsd : null, fsdError: f.ok ? null : f.error, ship: st.ship.typeLocalised || st.ship.type || null, name: st.ship.name || null };
  });
  // Calcula la ruta en Spansh (Neutron o Galaxy Plotter) y la carga como ruta trazada
  handle('ed:spansh-plot', async (_e, o) => {
    o = o || {};
    const st = (ctx.last || ctx.engine.snapshot()).state;
    const clip = (x) => String(x || '').trim().slice(0, 80);
    const from = clip(o.from) || clip(st.location.system); const to = clip(o.to);
    if (!to) return { ok: false, error: 'Escribe el sistema de destino' };
    if (!from) return { ok: false, error: 'Aún no sé en qué sistema estás' };
    try {
      if (o.mode === 'galaxy') {
        const f = fsdParams(st.ship.loadout);
        if (!f.ok) return f;
        const L = st.ship.loadout;
        const d = await spansh.galaxyRoute({ from, to, ship: f.params, shipBuild: builds.toSlef(L, require('../../package.json').version),
          cargo: o.cargo, reserve: o.reserve, alreadySupercharged: !!o.alreadySupercharged, useSupercharge: o.useSupercharge !== false, injections: !!o.injections, injectionsWhenRequired: !!o.injectionsWhenRequired,
          excludeSecondary: !!o.excludeSecondary, refuelEveryScoopable: o.refuelEveryScoopable !== false, algorithm: o.algorithm, maxTime: o.maxTime });
        const p = require('../../core/routeimport').fromJson(d);
        if (!p.ok) return p;
        ctx.engine.setNeutronRoute({ ...p.route, kind: 'galaxy', algorithm: o.algorithm || 'beam', at: new Date().toISOString(), reached: 0 });
        return { ok: true };
      }
      const range = Number(o.range) || st.ship.maxJumpRange;
      if (!range) return { ok: false, error: 'Aún no sé el alcance de salto de tu nave (sale al cargar la partida)' };
      const vias = (Array.isArray(o.vias) ? o.vias : []).map(clip).filter(Boolean).slice(0, 20);
      const r = await spansh.neutronRoute({ from, to, range: Math.round(range * 100) / 100, vias, overcharge: !!o.overcharge });
      if (!r.jumps.length) return { ok: false, error: 'Spansh no encontró ruta' };
      ctx.engine.setNeutronRoute({ ...r, kind: 'neutron', at: new Date().toISOString(), reached: 0 });
      return { ok: true };
    } catch (e) { logLine(`[spansh] ruta (${o.mode || 'neutron'}): ${e.message}`); return { ok: false, error: /400|422/.test(e.message) ? 'Spansh no conoce ese sistema (o no puede hacer esa ruta)' : e.message }; }
  });
  // Importar una ruta exportada por otro programa (Spansh, SrvSurvey, OD Explorer…) en CSV o JSON
  handle('ed:route-import', async () => {
    const r = await dialog.showOpenDialog(ctx.win, { title: 'Elige el archivo de la ruta', defaultPath: app.getPath('downloads'), filters: [{ name: 'Rutas (CSV, JSON)', extensions: ['csv', 'json', 'txt'] }], properties: ['openFile'] });
    if (r.canceled || !r.filePaths[0]) return { ok: false, canceled: true };
    let text;
    try { if (fs.statSync(r.filePaths[0]).size > 20 * 1024 * 1024) return { ok: false, error: 'El archivo es demasiado grande' }; text = fs.readFileSync(r.filePaths[0], 'utf8'); } catch (e) { return { ok: false, error: `No he podido leer el archivo: ${e.message}` }; }
    const p = parseRoute(text, path.basename(r.filePaths[0]));
    if (!p.ok) return p;
    ctx.engine.setNeutronRoute({ ...p.route, at: new Date().toISOString(), reached: 0 });
    return { ok: true, format: p.format, count: p.route.jumps.length, to: p.route.to };
  });
  // Exobiología del sistema (Spansh): cuerpos con vida, especies y ubicaciones conocidas; y destino preparado
  handle('ed:exo-system', async (_e, name) => {
    const st = (ctx.last || ctx.engine.snapshot()).state;
    const q = String(name || '').trim().slice(0, 120);
    try {
      let addr = st.location.systemAddress; let sysName = st.location.system;
      if (q && q.toLowerCase() !== String(sysName || '').toLowerCase()) { const sy = await spansh.system(q); if (!sy || sy.id64 == null) return { ok: false, error: 'Spansh no conoce ese sistema' }; addr = sy.id64; sysName = sy.name; }
      if (addr == null) return { ok: false, error: 'Aún no sé en qué sistema estás' };
      const d = await spansh.dump(addr);
      if (!d) return { ok: false, error: 'Spansh no tiene datos de ese sistema' };
      return { ok: true, system: d.name || sysName, bodies: require('../../core/exosys').fromDump(d) };
    } catch (e) { logLine(`[spansh] exobiología del sistema: ${e.message}`); return { ok: false, error: e.message }; }
  });
  // Variantes de plantas por región (lo descubierto y lo que falta); se pide al abrir la pestaña, no viaja en cada snapshot
  handle('ed:bio-variants', () => { try { return require('../../core/biovariants').view((ctx.last || ctx.engine.snapshot()).state); } catch (e) { logLine(`[variantes] ${e.message}`); return null; } });
  // Página abierta en la ventana principal: los overlays de plantas solo salen con la página Exobiología
  handle('ed:page-set', (_e, id) => { ctx.uiPage = String(id || '').slice(0, 40); return true; });
  handle('ed:page', () => ctx.uiPage || '');
  handle('ed:exo-plan', (_e, p) => {
    if (!p) { ctx.engine.setExoPlan(null); return { ok: true }; }
    const lat = Number(p.lat); const lon = Number(p.lon);
    if (!p.body || !Number.isFinite(lat) || !Number.isFinite(lon)) return { ok: false, error: 'Ubicación no válida' };
    ctx.engine.setExoPlan({ system: String(p.system || '').slice(0, 120), body: String(p.body).slice(0, 120), species: String(p.species || '').slice(0, 80), lat, lon, at: new Date().toISOString() });
    return { ok: true };
  });
  handle('ed:neutron-clear', () => { ctx.engine.setNeutronRoute(null); return true; });
  // Comercio: dónde vender (Spansh) y ruta de comercio (planificador de Spansh)
  const TRADE_FILE = path.join(app.getPath('userData'), 'traderoute.json');
  try { ctx.engine.setTradeRoute(JSON.parse(fs.readFileSync(TRADE_FILE, 'utf8'))); } catch (e) { ctx.warnLoad(TRADE_FILE, e); }
  const shipPad = (st) => { try { const sd = shipdata.ships[st.ship.type]; return sd && sd.spec && sd.spec.class === 3 ? 'L' : 'M'; } catch (e) { return 'M'; } };
  handle('ed:trade-sell', async (_e, q) => {
    const st = (ctx.last || ctx.engine.snapshot()).state;
    const here = st.location.system;
    if (!here) return { ok: false, error: 'Aún no sé en qué sistema estás' };
    const name = commodities.englishName(q && q.key) || String((q && q.name) || '').slice(0, 80);
    try {
      const list = await spansh.sellSearch({ commodity: name, reference: here, minPrice: Number(q && q.minPrice) || 1, power: q && q.merits ? st.powerplay.power : null, largePad: shipPad(st) === 'L' });
      return { ok: true, list, commodity: name };
    } catch (e) { logLine(`[spansh] dónde vender ${name}: ${e.message}`); return { ok: false, error: e.message }; }
  });
  // Comercio · comprar: lista de mercancías (inglés para Spansh + el nombre del juego que hayas visto en mercados y bodega)
  handle('ed:commodity-list', () => Object.entries(commodities.NAMES).map(([key, en]) => ({ key, en, es: ctx.commNames[key] || null })));
  handle('ed:trade-route', async (_e, q) => {
    const st = (ctx.last || ctx.engine.snapshot()).state;
    const L = st.location;
    if (!L.docked || !L.station) return { ok: false, error: 'Atraca en una estación para calcular desde ella' };
    // entradas acotadas (llegan de la ventana o de la tablet)
    const lim = (v, min, max, def) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, n)) : def; };
    const cargo = lim(q && q.cargo, 1, 5000, st.ship.cargoCapacity);
    const range = lim(q && q.range, 1, 500, st.ship.maxJumpRange);
    const capital = lim(q && q.capital, 0, 1e12, st.cmdr.credits || 0);
    if (!cargo) return { ok: false, error: 'Tu nave no tiene bodega' };
    if (!range) return { ok: false, error: 'Aún no sé el alcance de salto de tu nave' };
    try {
      const hops = await spansh.tradeRoute({ system: L.system, station: L.station, capital, cargo, range: Math.floor(range * 10) / 10, hops: Math.floor(lim(q && q.hops, 1, 10, 4)), largePad: shipPad(st) === 'L', planetary: !(q && q.noPlanetary) });
      if (!hops.length) return { ok: false, error: 'Spansh no encontró ninguna ruta con beneficio' };
      const r = { at: new Date().toISOString(), params: { cargo, range, capital, pad: shipPad(st) }, hops };
      ctx.engine.setTradeRoute(r);
      try { writeAtomic(TRADE_FILE, JSON.stringify(r)); } catch (e) { ctx.warnSave(TRADE_FILE, e); }
      return { ok: true };
    } catch (e) { logLine(`[spansh] ruta de comercio: ${e.message}`); return { ok: false, error: e.message }; }
  });
  handle('ed:trade-route-clear', () => { ctx.engine.setTradeRoute(null); try { fs.unlinkSync(TRADE_FILE); } catch (e) { ctx.warnSave(TRADE_FILE, e); } return true; });
}

module.exports = { register };
