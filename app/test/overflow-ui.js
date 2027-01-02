'use strict';

/**
 * Prueba de desbordes de la interfaz (fase 2 de smoke-ui): abre app/renderer en Chromium de verdad (Playwright) con datos simulados,
 * recorre TODAS las secciones y sus pestañas en cada skin y mide qué botón, texto o panel se sale de su panel o de la ventana
 * (ver overflow-audit.js). Sirve para que no vuelva a pasar lo de «botones cortados» sin enterarnos.
 *
 * Ejecutar:  node app/test/overflow-ui.js            (matriz de CI: 13 skins × ventana del PC, vertical y tablet)
 *            OVERFLOW_FULL=1 node app/test/overflow-ui.js   (las 40 skins, 5 tamaños, fuentes × formas de botón; media hora)
 * Variables: OVERFLOW_SKINS=nave-green,aura  OVERFLOW_SECTIONS=mineria  OVERFLOW_STATES=Rhino  OVERFLOW_VIEWPORTS=ventana,vertical
 *            OVERFLOW_SHOTS=carpeta (captura de cada fallo)  OVERFLOW_ALLSHOTS=carpeta (captura de TODO)  OVERFLOW_DEBUG=1 (HTML del elemento)
 * Necesita playwright (en la nube ya viene; en local `npm i -D playwright` y `npx playwright install chromium`). Sin él se salta, salvo CI.
 */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const audit = require('./overflow-audit');
const textAudit = require('./text-audit');
const fx = require('./ui-fixtures');
const model = require('../../core/model');
const derive = require('../../core/derive');
const mining = require('../../core/mining');
const builds = require('../../core/builds');
const engroute = require('../../core/engroute');
const shipdata = require('../../core/data/shipdata.json');

// Una build importada grande (con ingeniería y nombres largos) para que Builds, Lista de deseos y Ruta de ingenieros se midan llenas
const BUILD = (() => {
  const m = (slot, item, bp, exp) => ({ slot, item, eng: bp ? { bp, level: 5, exp: exp || null } : null });
  const modules = [m('Armour', 'explorer_nx_armour_grade2', 'Armour_Advanced', 'special_armour_chunky'), m('PowerPlant', 'int_powerplant_size8_class5', 'PowerPlant_Stealth', 'special_powerplant_lightweight'),
    m('MainEngines', 'int_engine_size7_class5_gravityoptimised_mkii', 'Engine_Dirty', 'special_engine_lightweight'), m('FrameShiftDrive', 'int_hyperdrive_overcharge_size8_class5_overchargebooster_mkii', 'FSD_LongRange', 'special_fsd_heavy'),
    m('LifeSupport', 'int_lifesupport_size5_class2', 'LifeSupport_LightWeight'), m('PowerDistributor', 'int_powerdistributor_size7_class2', 'PowerDistributor_PriorityEngines', 'special_powerdistributor_lightweight'),
    m('Radar', 'int_sensors_size8_class2', 'Sensor_LightWeight'), m('FuelTank', 'int_fueltank_size7_class3'), m('LargeHardpoint1', 'hpt_multicannon_fixed_large', 'Weapon_Overcharged', 'special_incendiary_rounds'),
    m('MediumHardpoint1', 'hpt_pulselaser_fixed_medium'), m('TinyHardpoint1', 'hpt_shieldbooster_size0_class5', 'ShieldBooster_HeavyDuty', 'special_shieldbooster_chunky'), m('TinyHardpoint2', 'hpt_plasmapointdefence_turret_tiny', 'Misc_LightWeight'),
    m('Slot01_Size7', 'int_fuelscoop_size7_class5'), m('Slot02_Size6', 'int_shieldgenerator_size6_class5', 'ShieldGenerator_Optimised', 'special_shield_lightweight'), m('Slot03_Size6', 'int_repairer_size6_class5'),
    m('Slot04_Size5', 'int_guardianfsdbooster_size5'), m('Slot05_Size5', 'int_fighterbay_size5_class1'), m('Slot06_Size5', 'int_buggybay_size4_class2'), m('Slot14_Size1', 'int_detailedsurfacescanner_tiny', 'Sensor_Expanded')];
  const b = { id: 'b1', at: '2026-12-28T16:00:00Z', ship: 'explorer_nx', shipName: 'Caspian Explorer', name: 'Exploración de largo alcance muy lejos', app: 'EDMH', modules, against: null };
  b.wish = builds.diff(b, []);
  return b;
})();
const ROUTE = engroute.plan(BUILD, shipdata, { 'Felicity Farseer': { progress: 'Unlocked', rank: 5 }, 'Lei Cheung': { progress: 'Unlocked', rank: 3 } }, [0, 0, 0]);

let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  if (process.env.CI) { console.log('FALLA  overflow-ui: falta playwright'); process.exit(1); }
  console.log('overflow-ui: se salta (falta playwright)'); process.exit(0);
}

const RENDERER = path.join(__dirname, '..', 'renderer');
const FULL = !!process.env.OVERFLOW_FULL;
const only = (v) => (v ? String(v).split(',').filter(Boolean) : null);
const ONLY_SKINS = only(process.env.OVERFLOW_SKINS); const ONLY_SECS = only(process.env.OVERFLOW_SECTIONS);
const SHOTS = process.env.OVERFLOW_SHOTS || '';
const HARVEST = process.env.I18N_HARVEST ? new Set() : null; // I18N_HARVEST=archivo.json: guarda todos los textos vistos (para traducirlos)

/* ---------- escenarios de Minería con TODOS los botones a la vista ---------- */
function mineScenario(kind) {
  const radius = 3300000; const pos = { lat: 12.34, lon: -40.52, body: 'Alpha Centauri A 1', radius, heading: 261 };
  const near = (dLat, dLon) => ({ lat: pos.lat + dLat, lon: pos.lon + dLon });
  const minerals = ['monazite', 'alexandrite', 'painite', 'platinum', 'lowtemperaturediamond', 'grandidierite'];
  const fleet = minerals.map((m, i) => ({ id: `s${i}`, mineral: m, type: ['Monacita', 'Alejandrita', 'Painita', 'Platino', 'Diamantes de baja temp.', 'Grandidierita'][i], zone: (i % 3) + 1, rigs: 3 + (i % 3), amount: 'Alta', density: 'Media', ...near((i - 3) * 0.0009, (i % 3 - 1) * 0.0012), own: i === 4, depleted: i === 5 }));
  const sites = mining.sitesView(fleet, pos, radius);
  const rigs = [near(0.0003, 0.0002), near(-0.0004, 0.0005), near(0.0006, -0.0004)];
  const guide = mining.rigGuide(rigs, pos, radius, 75);
  const ghosts = mining.ghostView([near(0.001, 0.001), near(0.0012, -0.0008)], pos, radius);
  const live = { session: { body: pos.body, system: { name: 'Alpha Centauri' }, start_t: 1, site_signal: 2, srv_type: 'mev_rhino' }, saved_at: Date.now() / 1000 - 12, summary: { rigs: 9, collections: 41, tonnes: 188, duration_s: 5400, tonnes_per_collection: 4.6, cycle_s_median: 190, terrain: 'Escarpado', type_names: { monazite: 'Monacita', painite: 'Painita' }, tonnes_by_type: { monazite: 120, painite: 68 }, spacing: { nn_mean_m: 130, nn_min_m: 60 }, sinuosity_median: 1.6, segments: [{ sinuosity: 2.1 }], rig_list: [] }, refined: [] };
  const analysis = mining.analysis({ ...live, session: { ...live.session, refined: [{ t: Date.now() / 1000 - 100 }, { t: Date.now() / 1000 - 900 }], loads: [20, 30] } }, 75);
  const explore = { pts: [[0, 0], [100, 80], [200, 150], [260, 300]], scanM: 2000, km2: 41.3, pct: 63, borderM: 3200, center: { x: 400, y: 700, src: 'plugin' }, rings: [1000, 2000, 3000], autoRange: 5000 };
  const mine = {
    target: { body: pos.body, count: 6, selected: 2 }, pos: { lat: pos.lat, lon: pos.lon, body: pos.body }, marked: 3, known: 2, knownList: 2,
    guide, ghosts, analysis, saved: { at: 1, count: 9, days: 12, ready: false, late: false }, zone: 2, sites, explore,
  };
  const skull = { found: true, live: mining.liveView(live), zoneTarget: { body: pos.body, index: 2 }, anchors: {}, web: { configured: true, status: null, host: 'skullmining.example' }, sites: fleet, sitesKey: `x|${pos.body}`, sitesAt: Date.now() };
  const noWeb = { ...skull, web: { configured: false, status: null, host: '' } };
  const prospects = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ at: new Date(Date.UTC(2026, 11, 1, 12, i)).toISOString(), content: 'Alto', remaining: 90 - i, motherlode: i === 1 ? 'Platino' : null, materials: [{ name: 'Platino', pct: 21.4 }, { name: 'Osmio', pct: 11.2 }, { name: 'Paladio', pct: 8.5 }] }));
  const miningState = { lastAt: new Date(Date.UTC(2026, 11, 1, 12, 59)).toISOString(), since: new Date(Date.UTC(2026, 11, 1, 11, 0)).toISOString(), prospects, refined: { platinum: { name: 'Platino', tonnes: 44 }, osmium: { name: 'Osmio', tonnes: 12 }, painite: { name: 'Painita', tonnes: 9 } }, drones: { prospector: 12, collection: 20 }, cracked: 2 };
  const base = { skull, noWeb, mine, miningState };
  if (kind === 'sin-datos') return { skull: { found: false, live: null, web: { configured: false } }, mine: { ...mine, sites: null, guide: { count: 0, nearest: null, ok: true, minM: 75, rigs: [], northUp: false }, ghosts: [], marked: 0, known: 0, analysis: null, saved: null, explore: null, zone: null }, miningState: null };
  return base;
}

/* ---------- estados: instantáneas del motor + variantes de Minería ---------- */
function scenarios() {
  const list = fx.SNAPSHOTS.map(([name, mk]) => ({ name, mk, setup: null }));
  const rhino = fx.SNAPSHOTS.find(([n]) => /Rhino/.test(n));
  const atraque = fx.SNAPSHOTS.find(([n]) => /atracado/.test(n));
  const mk = (n, from, fn) => ({ name: n, mk: from[1], setup: fn });
  list.push(mk('Minería · Rhino con todo (overlay, flota, taladros)', rhino, { section: 'mineria', tab: 'surface', mine: 'full', web: true, overlay: true }));
  list.push(mk('Minería · Rhino sin overlay ni web', rhino, { section: 'mineria', tab: 'surface', mine: 'full', web: false, overlay: false }));
  list.push(mk('Minería · Rhino sin datos', rhino, { section: 'mineria', tab: 'surface', mine: 'sin-datos' }));
  list.push(mk('Minería · a bordo en superficie con flota y overlay', atraque, { section: 'mineria', tab: 'surface', mine: 'full', web: true, overlay: true }));
  list.push(mk('Minería · a bordo sin web', atraque, { section: 'mineria', tab: 'surface', mine: 'full', web: false, overlay: true }));
  list.push(mk('Minería · a bordo sin datos', atraque, { section: 'mineria', tab: 'surface', mine: 'sin-datos' }));
  list.push(mk('Minería · nave con prospecciones', atraque, { section: 'mineria', tab: 'ship', mine: 'full', web: true, overlay: true, mining: true }));
  // Powerplay: sistema sin potencia en adquisición (tarjeta «Faltan N PC», estado y línea «Reclamar 120.000 PC · datos …»); con la tuya, con otra y disputado
  const acq = (name, mine, rivals) => ({ name, setup: { section: 'powerplay' }, mk: () => {
    const prog = rivals.map(([p, c]) => ({ Power: p, ConflictProgress: c })).concat(mine ? [{ Power: 'Li Yong-Rui', ConflictProgress: mine }] : []);
    return fx.snapshot(fx.play([...fx.BASE, ...fx.PLACE, { event: 'Powerplay', Power: 'Li Yong-Rui', Rank: 318, Merits: 4765 },
      { event: 'FSDJump', StarSystem: 'Pegasi Sector IH-V c2-28', SystemAddress: 9, StarPos: [0, 0, 0], Population: 1000, PowerplayState: 'Unoccupied', PowerplayConflictProgress: prog },
      { event: 'PowerplayMerits', Power: 'Li Yong-Rui', MeritsGained: 400, TotalMerits: 5165 }]));
  } });
  list.push(acq('Powerplay · adquisición con tu potencia', 0.9103, []));
  list.push(acq('Powerplay · adquisición disputada', 0.5, [['Archon Delaine', 0.3], ['Felicia Winters', 0.4]]));
  list.push(acq('Powerplay · adquisición de otra potencia', 0, [['Archon Delaine', 0.3]]));
  // Todo a la vez: colonización con depósito y proyectos de Raven, exobiología con muestras, combate y crimen
  const rich = () => {
    const res = ['Steel', 'Titanium', 'Aluminium', 'CMM Composite', 'Copper', 'Ceramic Composites', 'Polymers', 'Semiconductors', 'Liquid oxygen', 'Fruit and Vegetables', 'Non-Lethal Weapons', 'Power Generators'];
    const events = [...fx.BASE, ...fx.PLACE, ...fx.FLIGHT, ...fx.COMBAT,
      { event: 'MultiSellExplorationData', TotalEarnings: 3120400, BaseValue: 2900000 }, { event: 'SellOrganicData', BioData: [{ Species: 'x', Value: 5000000, Bonus: 648000 }] }, { event: 'MiningRefined', Type: 'Painite' },
      { event: 'ColonisationConstructionDepot', MarketID: 3700000001, StationName: 'Orbital Construction Site: Prueba', ConstructionProgress: 0.42, ConstructionComplete: false, ConstructionFailed: false, ResourcesRequired: res.map((n, i) => ({ Name: `$${n.toLowerCase().replace(/ /g, '')};`, Name_Localised: n, RequiredAmount: 800 + i * 90, ProvidedAmount: 200 + i * 40, Payment: 1000 + i })) },
      { event: 'ColonisationContribution', MarketID: 3700000001, Contributions: [{ Name: '$steel;', Name_Localised: 'Steel', Amount: 120 }] },
      { event: 'SAASignalsFound', BodyName: 'Alpha Centauri A 1', BodyID: 3, SystemAddress: 1, Signals: [{ Type: '$SAA_SignalType_Biological;', Type_Localised: 'Biológico', Count: 3 }], Genuses: [{ Genus: '$Codex_Ent_Bacterial_Genus_Name;', Genus_Localised: 'Bacterium' }, { Genus: '$Codex_Ent_Fungoids_Genus_Name;', Genus_Localised: 'Fungoida' }, { Genus: '$Codex_Ent_Shrubs_Genus_Name;', Genus_Localised: 'Frutexa' }] },
      { event: 'ScanOrganic', ScanType: 'Log', Genus: '$Codex_Ent_Bacterial_Genus_Name;', Genus_Localised: 'Bacterium', Species: '$Codex_Ent_Bacterial_03_Name;', Species_Localised: 'Bacterium Aurasus', SystemAddress: 1, Body: 3 },
    ];
    return fx.snapshot(fx.play(events));
  };
  list.push({ name: 'rico (colonización + Raven, exobiología, combate)', mk: rich, setup: { rich: true } });
  // Ruta de Spansh importada (Exact Plotter real de Adder: Saha Mati → Crookie JJ-T b3-0) en el punto 8 de 41, con la ruta del juego aparte
  list.push({ name: 'Navegación · ruta de Spansh importada', setup: { section: 'navegacion' }, mk: () => {
    const R = require('../../core/routeimport').parseRoute(fs.readFileSync(path.join(__dirname, 'spansh', 'exact-saha-mati-crookie.json'), 'utf8'), 'x.json').route;
    const st = fx.play([...fx.BASE, ...fx.PLACE]); st.location.system = 'Swoiwns QJ-P d6-14'; st.neutron = { ...R, reached: 7 };
    return fx.snapshot(st);
  } });
  return list;
}

/* ---------- la página ---------- */
const PREFS = {
  ...fx.PREFS, radarOverlay: { enabled: true, x: 100, y: 55, scale: 60, frame: false, bg: false, opacity: 100, range: 0 },
  tutorial: { on: false, seen: {} }, overlay: { enabled: false }, brujulaOverlay: { enabled: true }, exoOverlay: { enabled: true }, rareOverlay: { enabled: true }, sysOverlay: { enabled: true }, valOverlay: { enabled: true },
  carrierTwitch: { enabled: true, file: '', template: '' },
  lang: process.env.OVERFLOW_LANG === 'en' ? 'en' : 'es', // OVERFLOW_LANG=en: mide la app en inglés
};
function initScript(snap, isWeb, unbound) {
  const esWords = PREFS.lang === 'en' ? require('./es-words.json') : null; // palabras españolas que no deben salir con la app en inglés
  const data = JSON.stringify({ obs: fx.OBS_INFO, build: BUILD, route: ROUTE, snap, prefs: PREFS, real: { ...fx.REAL, controls: unbound ? fx.REAL.controls : fx.REAL.controlsBound }, isWeb });
  return `(() => { window.__ES_WORDS = ${JSON.stringify(esWords)}; const D = ${data}; window.__OBS = D.obs;
    const ok = (v) => () => Promise.resolve(v);
    const known = { snapshot: ok(D.snap), settings: ok(D.prefs), setSetting: ok(D.prefs), controls: ok(D.real.controls), displays: ok([]), info: ok({ version: '0.7.0', journalFolder: '', log: '' }),
      carrierTwitch: ok({ enabled: true, file: 'C:\\\\Users\\\\NombreDeUsuarioMuyLargo\\\\Documents\\\\ED BUBBLE\\\\carrier.txt', customFile: false, template: 'Mi carrier {nombre} ({indicativo}) está en {sistema}. {salto}', preview: 'Mi carrier ESPERANZA (K7X-42Z) está en Merope. Salto a Sol programado a las 21:45.', at: '2026-12-26T16:08:00Z', error: null }),
      eddnStatus: ok(null), webInfo: ok(null), obsInfo: ok(D.obs), bodies: ok({}), skull: ok(null), here: ok(null), links: ok([]), commodityList: ok(D.real.commodityList), shipData: ok(D.real.shipData),
      builds: ok([D.build]), buildRoute: ok({ ok: true, route: D.route }), recipes: ok(D.real.recipes), colCosts: ok(D.real.colCosts), clipboardRead: ok(''), copy: ok(true), open: ok(true), log: () => {} };
    window.edbubble = new Proxy(known, { get(t, k) {
      if (k === 'isWeb') return D.isWeb || undefined;
      if (typeof k !== 'string' || k === 'then') return undefined;
      if (/^on[A-Z]/.test(k)) return () => {};
      return k in t ? t[k] : () => Promise.resolve(null);
    } });
    window.__errs = []; window.addEventListener('error', (e) => window.__errs.push(String(e.message)));
  })();`;
}

const VIEWPORTS = [
  { id: 'ventana-1745x960', w: 1745, h: 960 }, // la ventana real de Adder
  { id: 'pantalla-1920x1080', w: 1920, h: 1080 },
  { id: 'vertical-1080x1920', w: 1080, h: 1920 },
  { id: 'tablet-1280x800', w: 1280, h: 800, web: true },
  { id: 'tablet-1024x768', w: 1024, h: 768, web: true },
];

const problems = new Map(); // clave → { ctx, f }
let audits = 0;
const FONTS = ['rajdhani', 'orbitron', 'exo2', 'audiowide', 'michroma'];

async function main() {
  const t0 = Date.now();
  const browser = await chromium.launch();
  try {
    const skinsAll = (await (async () => {
      const p = await (await browser.newContext()).newPage();
      await p.goto(pathToFileURL(path.join(RENDERER, 'index.html')).href);
      return p.evaluate(() => ({ skins: SKINS.map((s) => s.id), forge: Object.keys(FORGE_SKINS), variants: Object.keys(FORGE_VARIANTS), fonts: SKIN_FONTS.map((f) => f.id), sections: SECTIONS.filter((s) => s.id).map((s) => s.id) }));
    })());
    let skins = skinsAll.skins.map((id) => ({ id, label: id, pref: { skin: id } }));
    for (const f of skinsAll.forge) for (const v of skinsAll.variants) skins.push({ id: `forge:${f}:${v}`, label: `forge ${f} ${v}`, pref: { skin: 'forge', forge: process.env.OVERFLOW_FB ? { id: f, v, fb: process.env.OVERFLOW_FB } : { id: f, v } } });
    if (!FULL) { // reducida (CI): la skin por defecto, la de Adder, una de cada familia y los 8 Forge (variante oscura)
      const keep = ['aura', 'holo', 'phosphor', 'nave-green', 'nave-amber'];
      skins = skins.filter((s) => keep.includes(s.id) || /^forge:[a-z-]+:dark$/.test(s.id));
    }
    if (ONLY_SKINS) skins = skins.filter((s) => ONLY_SKINS.some((o) => s.id.includes(o)));
    const secs = ONLY_SECS || skinsAll.sections;
    const fontList = FULL ? skinsAll.fonts : [];
    const btnList = FULL ? ['actual', 'pildora', 'escalon', 'placa', 'pestana', 'hexagono', 'capsula'] : (process.env.OVERFLOW_BTN ? process.env.OVERFLOW_BTN.split(',') : []);
    const states = scenarios().filter((st) => !process.env.OVERFLOW_STATES || process.env.OVERFLOW_STATES.split(',').some((o) => st.name.includes(o)));
    const viewports = VIEWPORTS.filter((v) => (process.env.OVERFLOW_VIEWPORTS ? process.env.OVERFLOW_VIEWPORTS.split(',').some((o) => v.id.includes(o)) : (FULL || /ventana|vertical|tablet-1280/.test(v.id))));

    for (const vp of viewports) {
      for (const st of states) {
        // las variantes de Minería solo tienen sentido en esa sección
        const mineOnly = !!(st.setup && st.setup.section);
        if (mineOnly && ONLY_SECS && !ONLY_SECS.includes(st.setup.section)) continue;
        const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 1 });
        const page = await ctx.newPage();
        const snap = st.mk();
        const sc = st.setup && st.setup.mine ? mineScenario(st.setup.mine) : null;
        await page.addInitScript(initScript(snap, !!vp.web, /vacío/.test(st.name)));
        if (process.env.OVERFLOW_BTNMAIN) await page.addInitScript(`window.__btn = '${process.env.OVERFLOW_BTNMAIN}'`);
        if (process.env.OVERFLOW_BGEN) await page.addInitScript(`window.__bgen = '${process.env.OVERFLOW_BGEN}'`);
        if (process.env.OVERFLOW_FRAME) await page.addInitScript(`window.__frame = '${process.env.OVERFLOW_FRAME}'`);
        await page.goto(pathToFileURL(path.join(RENDERER, 'index.html')).href);
        await page.waitForFunction(() => typeof ui !== 'undefined' && ui.snap && ui.prefsLoaded, null, { timeout: 15000 });
        await page.evaluate(() => { ui.obs = window.__OBS; ui.setupDismissed = true; ui.prefs.setupSeenVersion = '0.7.0'; ui.ctw = { enabled: true, file: 'C:\\Users\\NombreDeUsuarioMuyLargo\\Documents\\ED BUBBLE\\carrier.txt', customFile: false, template: 'Mi carrier {nombre} ({indicativo}) está en {sistema}. {salto}', preview: 'Mi carrier ESPERANZA (K7X-42Z) está en Merope. Salto a Sol programado a las 21:45.', at: '2026-12-26T16:08:00Z', error: null }; });
        // aplicar el escenario de Minería (view.mine, skull, overlay…) a la instantánea de la página
        if (sc) {
          await page.evaluate(([sc, setup]) => {
            ui.snap.view.mine = sc.mine;
            ui.skull = setup.web === false ? sc.noWeb : sc.skull;
            if (sc.miningState) ui.snap.state.mining = sc.miningState;
            ui.mineTab = setup.tab;
            ui.prefs.radarOverlay = { ...ui.prefs.radarOverlay, enabled: setup.overlay !== false };
          }, [sc, st.setup]);
        }
        if (st.setup && st.setup.rich) {
          await page.evaluate(() => {
            const mk = (i, name, type, left, total) => ({ buildId: `b${i}`, name, type, system: 'Alpha Centauri', marketId: i === 0 ? '3700000001' : `37000001${i}`, body: 'A 1', architect: 'CMDR Prueba', complete: false, total, remaining: left, progress: 1 - left / total, resources: [{ key: 'steel', remaining: left / 2 }, { key: 'titanium', remaining: left / 2 }], commanders: ['Prueba', 'Otro'], updatedAt: null });
            ui.raven = { ok: true, selOk: true, primary: null, hidden: [], loading: false, at: Date.now(), list: [mk(0, 'Orbital Construction Site: Prueba', 'Puerto estelar Coriolis', 4200, 9000), mk(1, 'Puesto avanzado comercial muy largo de nombre', 'Instalación de comunicaciones', 800, 3000), mk(2, 'Base', 'Asentamiento industrial', 100, 2500)] };
            ui.ravenNames = {};
          });
        }
        const secList = st.setup && st.setup.section ? [st.setup.section] : secs;
        const runMatrix = async (skin, font, btn) => {
          await page.evaluate(([skin, font, btn]) => {
            ui.prefs = { ...ui.prefs, skin: 'aura', forge: undefined, ...skin, skinFont: font || ui.prefs.skinFont, skinBtn: btn || window.__btn || ui.prefs.skinBtn, skinBtnGen: window.__bgen || 'actual', skinFrame: window.__frame || 'actual' };
          }, [skin.pref, font, btn]);
          for (const sec of secList) {
            const tag = (extra) => `${vp.id} · ${st.name} · ${skin.label}${font ? ` · fuente ${font}` : ''}${btn ? ` · botones ${btn}` : ''} · ${sec}${extra ? ` › ${extra}` : ''}`;
            const measure = async (extra) => {
              const res = await page.evaluate(`(() => { fit(); render(); return [...(${audit.toString()})(), ...(${textAudit.toString()})()]; })()`);
              audits += 1;
              if (HARVEST) for (const x of await page.evaluate('i18nHarvest(document.getElementById("stage"))')) HARVEST.add(x);
              if (process.env.OVERFLOW_ALLSHOTS) { fs.mkdirSync(process.env.OVERFLOW_ALLSHOTS, { recursive: true }); await page.screenshot({ path: path.join(process.env.OVERFLOW_ALLSHOTS, `${vp.id}__${st.name}__${skin.id}__${sec}__${extra || 'inicio'}`.replace(/[^\wáéíóúñ.-]+/g, '_').slice(0, 150) + '.png') }); }
              for (const f of res) {
                const key = `${f.kind}|${f.el}|${f.text}|${f.detail.replace(/\d+/g, 'N')}`;
                const prev = problems.get(key);
                if (prev) { prev.n += 1; prev.skins.add(skin.id); prev.secs.add(sec); prev.vps.add(vp.id); prev.states.add(st.name); } else {
                  problems.set(key, { ctx: tag(extra), f, n: 1, skins: new Set([skin.id]), secs: new Set([sec]), vps: new Set([vp.id]), states: new Set([st.name]) });
                  if (SHOTS) { const file = path.join(SHOTS, `${String(problems.size).padStart(4, '0')}-${sec}.png`); fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: file }).catch(() => {}); problems.get(key).shot = file; }
                }
              }
            };
            await page.evaluate((sec) => { ui.section = sec; ui.screenHtml = null; ui.fit = {}; ui.markOpen = false; }, sec);
            await measure('');
            // pestañas: todas las que haya, y las que salgan dentro de ellas (hasta 40 clics por pantalla)
            const done = new Set();
            for (let n = 0; n < 40; n++) {
              const next = await page.evaluate((done) => {
                const out = [];
                for (const b of document.querySelectorAll('#screen button')) {
                  for (const a of b.attributes) {
                    if (/^data-[a-z0-9]*(tab|mode|view|src|kind)$/.test(a.name) || a.name === 'data-setcat' || a.name === 'data-minetab') { const key = `${a.name}=${a.value}`; if (!done.includes(key) && !b.disabled) out.push({ key, sel: `#screen button[${a.name}="${CSS.escape(a.value)}"]` }); }
                  }
                }
                return out[0] || null;
              }, [...done]);
              if (!next) break;
              done.add(next.key);
              try { await page.click(next.sel, { timeout: 2000, force: true, noWaitAfter: true }); } catch (e) { continue; }
              await measure(next.key);
            }
            // Minería: «Marcar este sitio» abre el formulario; se mide también
            if (sec === 'mineria' && st.setup && st.setup.section) {
              for (const tabv of ['surface', 'ship']) {
                await page.evaluate((t) => { ui.mineTab = t; ui.markOpen = true; ui.screenHtml = null; }, tabv);
                await measure(`${tabv} · formulario Marcar este sitio`);
                await page.evaluate(() => { ui.markOpen = false; ui.screenHtml = null; });
              }
              for (const r of [2000, 5000, 10000]) {
                await page.evaluate((r) => { ui.prefs.radarOverlay = { ...ui.prefs.radarOverlay, range: r }; ui.screenHtml = null; }, r);
                await measure(`alcance ${r}`);
              }
              await page.evaluate(() => { ui.prefs.radarOverlay = { ...ui.prefs.radarOverlay, range: 0 }; });
            }
          }
        };
        for (const skin of skins) await runMatrix(skin, null, null);
        // fuentes y formas de botón: con la skin de Adder (Scify Green) y Forge
        if (FULL) {
          for (const font of fontList) for (const btn of btnList) await runMatrix(skins.find((s) => s.id === 'nave-green') || skins[0], font, btn);
        }
        const errs = await page.evaluate(() => window.__errs);
        for (const e of errs) problems.set(`js|${e}`, { ctx: `${vp.id} · ${st.name}`, f: { kind: 'excepción', el: '', text: e, detail: '' }, n: 1, skins: new Set(), secs: new Set(), vps: new Set([vp.id]), states: new Set([st.name]) });
        await ctx.close();
        process.stdout.write(`  ${vp.id} · ${st.name}: ${audits} medidas, ${problems.size} fallos distintos (${((Date.now() - t0) / 1000).toFixed(0)} s)\n`);
      }
    }
  } finally { await browser.close(); }

  const list = [...problems.values()];
  const secs = ((Date.now() - t0) / 1000).toFixed(0);
  if (list.length) {
    console.log(`FALLA  overflow-ui: ${list.length} problemas distintos en ${audits} medidas (${secs} s)`);
    const by = {};
    for (const p of list) (by[p.f.kind] = by[p.f.kind] || []).push(p);
    for (const [kind, ps] of Object.entries(by)) {
      console.log(`\n  == ${kind} (${ps.length}) ==`);
      for (const p of ps.slice(0, Number(process.env.OVERFLOW_MAX || 80))) {
        const lst = (set, n) => { const a = [...set]; return a.length > n ? `${a.slice(0, n).join(', ')} … (+${a.length - n})` : a.join(', '); };
        console.log(`   · ${p.f.el} «${p.f.text}» ${p.f.detail}  [${p.f.x},${p.f.y} ${p.f.w}×${p.f.h}]${process.env.OVERFLOW_DEBUG ? `\n       html: ${p.f.html}` : ''}\n       primero en: ${p.ctx}\n       skins (${p.skins.size}): ${lst(p.skins, 6)} · pantallas (${p.secs.size}): ${lst(p.secs, 5)} · tamaños: ${lst(p.vps, 5)}${p.shot ? ` → ${p.shot}` : ''}`);
      }
    }
    process.exit(1);
  }
  if (HARVEST) { fs.writeFileSync(process.env.I18N_HARVEST, JSON.stringify([...HARVEST].sort(), null, 1)); console.log(`i18n: ${HARVEST.size} textos guardados en ${process.env.I18N_HARVEST}`); }
  console.log(`OK  overflow-ui: ${audits} medidas, ningún botón, texto ni panel se sale (${secs} s)`);
}
main().catch((e) => { console.log('FALLA  overflow-ui:', e && e.stack || e); process.exit(1); });
