'use strict';

/* ED BUBBLE · canales IPC: datos de naves, builds y recetas. Código movido tal cual desde main.js (C2: trocear main.js); lo compartido llega por ctx. */

const path = require('path');
const fs = require('fs');
const { writeAtomic } = require('../../core/atomic');
const spansh = require('../../core/spansh');
const builds = require('../../core/builds');
const buildHecho = require('../renderer/shared/build-hecho');
const edmh = require('../../core/edmh');
const engroute = require('../../core/engroute');
const { app, clipboard, shell } = require('electron');
const shipdata = require('../../core/data/shipdata.json');
const materialsData = require('../../core/data/materials.json');
const shipengineers = require('../../core/shipengineers');
const model = require('../../core/model');
const colcosts = require('../../core/colcosts');
const raven = require('../../core/raven');
const pkg = require('../package.json');

function register(ctx) {
  const { handle, hereView, logLine } = ctx;
  // recetas de ingeniería de nave (datos fijos; el renderer las pide una vez)
  // naves y módulos (datos fijos: coriolis-data + EDCD FDevIDs), con nombres en español de los módulos conocidos
  handle('ed:shipdata', () => {
    const d = shipdata;
    const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
    const es = {};
    for (const [en, v] of Object.entries(shipengineers.MODULES)) es[norm(en)] = v.es;
    return { ships: d.ships, modules: d.modules, es };
  });
  // Builds importadas y su lista de deseos: se guardan en builds.json hasta que el usuario las borre
  const BUILDS_FILE = path.join(app.getPath('userData'), 'builds.json');
  const readBuilds = () => { try { const b = JSON.parse(fs.readFileSync(BUILDS_FILE, 'utf8')); return Array.isArray(b) ? b : []; } catch (e) { ctx.warnLoad(BUILDS_FILE, e); return []; } };
  const writeBuilds = (b) => { try { writeAtomic(BUILDS_FILE, JSON.stringify(b)); } catch (e) { logLine(`[builds] no se pudo guardar: ${e.message}`); } };
  handle('ed:builds', () => readBuilds());
  handle('ed:build-import', async (e) => {
    const text = String((await clipboard.readText()) || '').slice(0, 2000000);
    // Desde la tablet solo se importa si lo copiado en el PC parece una build válida; si no, un error neutro (sin contenido)
    if (e && e.web && !builds.looksLikeBuild(text) && !edmh.isLink(text)) return { ok: false, error: 'En el portapapeles del PC no hay una build válida. Copia en el PC el texto SLEF (EDSY o Coriolis: Export › SLEF) o el enlace de la build y vuelve a pulsar.' };
    try {
      const b = edmh.isLink(text) ? await edmh.parse(text, shipdata, fetch) : builds.parse(text);
      if (b.skipped && b.skipped.length) logLine(`[builds] EDMH: módulos sin reconocer: ${b.skipped.join(', ')}`);
      const st = ctx.engine.snapshot().state;
      const mine = model.fleetOfType(st.fleet, b.ship);
      const wish = builds.diff(b, mine ? mine.modules : []);
      const item = { id: `b${Date.now().toString(36)}`, at: new Date().toISOString(), ...b, against: mine ? { name: mine.name, ident: mine.ident } : null, wish };
      const list = readBuilds(); list.unshift(item); writeBuilds(list.slice(0, 50));
      return { ok: true, build: item };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  // Ruta de ingenieros de una build: qué ingenieros visitar y en qué orden (core/engroute.js); se calcula con tu nave, tus rangos y dónde estás ahora
  handle('ed:build-route', (_e, id) => {
    const b = readBuilds().find((x) => x.id === id);
    if (!b) return { ok: false, error: 'No encuentro esa build.' };
    const st = ctx.engine.snapshot().state;
    const wish = buildHecho.alDia(b, buildHecho.naveActual(st, b.ship));
    const r = engroute.plan({ ...b, wish }, shipdata, (st.engineering && st.engineering.ranks) || {}, (st.location && st.location.starPos) || null, (it) => it.done);
    return { ok: true, route: r, fromHere: !!(st.location && st.location.starPos) };
  });
  handle('ed:build-delete', (_e, id) => { writeBuilds(readBuilds().filter((b) => b.id !== id)); return true; });
  handle('ed:ship-export', async (_e, kind) => {
    const L = ctx.engine.snapshot().state.ship.loadout;
    if (!L) return { ok: false, error: 'El diario aún no ha escrito los módulos de tu nave.' };
    if (kind === 'slef') { await clipboard.writeText(builds.toSlef(L, pkg.version)); return { ok: true, copied: true }; }
    const url = builds.exportUrl(kind, L);
    if (!url) return { ok: false, error: 'No se pudo crear el enlace.' };
    shell.openExternal(url);
    return { ok: true };
  });
  handle('ed:buy-search', async (_e, item) => {
    const info = builds.moduleInfo(item);
    const st = ctx.engine.snapshot().state;
    const ref = st.location && st.location.system;
    if (!info) return { ok: false, error: 'No conozco ese módulo.' };
    if (!ref) return { ok: false, error: 'Aún no sé en qué sistema estás.' };
    try { return { ok: true, ref, info, results: await spansh.outfitting({ item: String(item).toLowerCase(), info, reference: ref }) }; } catch (e) { return { ok: false, error: e.message }; }
  });
  // mercancías por tipo de construcción de colonización (datos fijos de SrvSurvey / Raven Colonial)
  handle('ed:colcosts', () => colcosts.costList());
  // Raven Colonial (solo lectura): proyectos activos del comandante que juega ahora
  handle('ed:raven', async (e, force) => {
    try {
      const cmdr = ctx.engine.snapshot().state.cmdr.name;
      if (!cmdr) return { ok: false, error: 'Aún no sé quién eres: entra en el juego.' };
      const r = await raven.projects(cmdr, { force: !!force });
      // construcciones del juego que Raven ya da por terminadas (por nombre de sitio, en los sistemas donde tienes obras)
      const done = new Set();
      const addrs = [...new Set(Object.values(ctx.engine.snapshot().state.colonisation.depots).filter((d) => !d.complete && d.systemAddress).map((d) => d.systemAddress))].slice(0, 8);
      for (const a of addrs) {
        try { for (const x of await raven.sites(a)) if (x.status === 'complete') done.add(x.name.toLowerCase()); } catch (e) { /* sin esos datos: solo no se ocultan */ }
      }
      return { ok: true, cmdr, known: r.known, list: r.list, at: r.at || null, doneSites: [...done], primary: r.primary || '', hidden: r.hidden || [], selOk: !!r.selOk };
    } catch (err) { return { ok: false, error: `No se pudo leer Raven: ${err.message}` }; }
  });
  handle('ed:recipes', () => {
    const b = require('../../core/shipblueprints');
    // Nombres del juego en español y máximo que se puede llevar (core/data/materials.json); por símbolo y, si falta, por nombre en inglés.
    const M = materialsData.materials;
    const byEn = {}; for (const v of Object.values(M)) byEn[String(v.en).toLowerCase()] = v;
    const mats = {};
    for (const [k, m] of Object.entries(b.MATS)) { const x = M[k] || byEn[String(m.name).toLowerCase()]; mats[k] = x ? { ...m, es: x.es, max: x.max } : m; }
    return { mats, blueprints: b.BLUEPRINTS, specials: b.SPECIALS, modules: b.MODULE_RECIPES };
  });
  handle('ed:here', () => hereView());
}

module.exports = { register };
