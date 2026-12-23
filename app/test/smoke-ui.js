'use strict';

/**
 * Prueba de humo de la interfaz (C7): carga app/renderer (index.html y todos sus scripts) en jsdom con un snapshot de ejemplo del
 * motor y pinta TODAS las secciones de SECTIONS en cada skin, sin Electron ni el juego.
 *
 * Falla si:
 *  - render() lanza (la app lo captura con reportError → «Error al pintar …» en la cabecera),
 *  - hay excepciones sin capturar o console.error mientras se pinta,
 *  - una sección no pinta nada.
 *
 * Qué NO comprueba: desbordes y medidas (jsdom no tiene layout; eso sería una fase 2 con un navegador real).
 *
 * Ejecutar: node app/test/smoke-ui.js   (también se ejecuta dentro de `npm test` de la raíz)
 * Necesita jsdom (devDependency de app/: `npm install` en app/). Sin jsdom se salta, salvo en CI (CI=true), donde falla.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

let JSDOM;
try { ({ JSDOM } = require('jsdom')); } catch (e) {
  if (process.env.CI) { console.log('FALLA  smoke-ui: falta jsdom (npm ci en app/)'); process.exit(1); }
  console.log('smoke-ui: se salta (falta jsdom; ejecuta `npm install` en app/ para activarla)');
  process.exit(0);
}

const model = require('../../core/model');
const derive = require('../../core/derive');

const t0 = Date.now();
const RENDERER = process.env.SMOKE_RENDERER || path.join(__dirname, '..', 'renderer'); // SMOKE_RENDERER: solo para comprobar que la prueba detecta errores

/* ---------- estados de ejemplo ---------- */
const T = (n) => new Date(Date.UTC(2026, 11, 1, 12, 0, n)).toISOString();
function play(events, state = model.createState()) {
  let i = 0;
  for (const e of events) model.applyEvent(state, { timestamp: T(i++), ...e });
  return state;
}
const MODULES = [
  { Slot: 'Armour', Item: 'anaconda_armour_grade3', On: true, Health: 1 },
  { Slot: 'PowerPlant', Item: 'int_powerplant_size8_class5', On: true, Health: 1, Engineering: { BlueprintName: 'PowerPlant_Boosted', Level: 5, ExperimentalEffect: 'special_powerplant_cooled' } },
  { Slot: 'MainEngines', Item: 'int_engine_size7_class5', On: true, Health: 1 },
  { Slot: 'FrameShiftDrive', Item: 'int_hyperdrive_size7_class5', On: true, Health: 1, Engineering: { BlueprintName: 'FSD_LongRange', Level: 5, ExperimentalEffect: 'special_fsd_heavy' } },
  { Slot: 'LifeSupport', Item: 'int_lifesupport_size5_class2', On: true, Health: 1 },
  { Slot: 'PowerDistributor', Item: 'int_powerdistributor_size8_class5', On: true, Health: 1 },
  { Slot: 'Radar', Item: 'int_sensors_size8_class2', On: true, Health: 1 },
  { Slot: 'FuelTank', Item: 'int_fueltank_size5_class3', On: true, Health: 1 },
  { Slot: 'LargeHardpoint1', Item: 'hpt_beamlaser_gimbal_large', On: true, Health: 1, Priority: 0 },
  { Slot: 'MediumHardpoint1', Item: 'hpt_multicannon_gimbal_medium', On: true, Health: 1, Priority: 0 },
  { Slot: 'TinyHardpoint1', Item: 'hpt_heatsinklauncher_turret_tiny', On: true, Health: 1, Priority: 0 },
  { Slot: 'Slot01_Size8', Item: 'int_cargorack_size8_class1', On: true, Health: 1 },
  { Slot: 'Slot02_Size6', Item: 'int_shieldgenerator_size6_class5', On: true, Health: 1 },
  { Slot: 'Slot03_Size5', Item: 'int_fuelscoop_size5_class5', On: true, Health: 1 },
  { Slot: 'PaintJob', Item: 'paintjob_anaconda_default' },
];
const BASE = [
  { event: 'Fileheader', part: 1, language: 'es/ES', gameversion: '4.5.0.0' },
  { event: 'Commander', Name: 'Prueba', FID: 'F123' },
  { event: 'LoadGame', Commander: 'Prueba', Ship: 'anaconda', ShipID: 1, ShipName: 'Humo', ShipIdent: 'HM-01', FuelLevel: 32, FuelCapacity: 64, GameMode: 'Solo', Credits: 123456789, Loan: 0 },
  { event: 'Rank', Combat: 6, Trade: 13, Explore: 7, Soldier: 5, Exobiologist: 7, Empire: 9, Federation: 13, CQC: 0 },
  { event: 'Progress', Combat: 73, Trade: 100, Explore: 9, Soldier: 72, Exobiologist: 0, Empire: 29, Federation: 90, CQC: 0 },
  { event: 'Reputation', Empire: 40, Federation: 60, Alliance: 20, Independent: 10 },
  { event: 'Powerplay', Power: 'Li Yong-Rui', Rank: 100, Merits: 1000, TimePledged: 100000 },
  { event: 'Loadout', Ship: 'anaconda', ShipID: 1, ShipName: 'Humo', ShipIdent: 'HM-01', HullValue: 140000000, ModulesValue: 90000000, Rebuy: 12000000, Modules: MODULES },
  { event: 'Materials', Raw: [{ Name: 'iron', Count: 30 }, { Name: 'sulphur', Count: 12 }], Manufactured: [{ Name: 'chemicalprocessors', Count: 3 }], Encoded: [{ Name: 'disruptedwakeechoes', Count: 8 }] },
  { event: 'Missions', Active: [], Failed: [], Complete: [] },
];
const PLACE = [
  { event: 'Location', StarSystem: 'Sol', SystemAddress: 10477373803, StarPos: [0, 0, 0], Body: 'Mercury', BodyType: 'Planet', Docked: false, SystemAllegiance: 'Federation', SystemEconomy: '$economy_HighTech;', SystemGovernment: '$government_Democracy;', SystemSecurity: '$SYSTEM_SECURITY_high;', Population: 22780919531, Factions: [{ Name: 'Mother Gaia', FactionState: 'None', Government: 'Democracy', Influence: 0.5, Allegiance: 'Federation', Happiness: '$Faction_HappinessBand2;', MyReputation: 20 }, { Name: 'Sol Workers', FactionState: 'Boom', Government: 'Labour', Influence: 0.3, Allegiance: 'Federation', Happiness: '$Faction_HappinessBand2;' }] },
  { event: 'Docked', StationName: 'Daedalus', StationType: 'Orbis', StarSystem: 'Sol', SystemAddress: 10477373803, MarketID: 128016384, StationServices: ['dock', 'refuel', 'repair', 'commodities', 'outfitting', 'shipyard', 'engineer'], StationEconomy: '$economy_HighTech;', DistFromStarLS: 500, LandingPads: { Small: 17, Medium: 18, Large: 9 } },
  { event: 'Cargo', Vessel: 'Ship', Count: 40, Inventory: [{ Name: 'gold', Name_Localised: 'Oro', Count: 30 }, { Name: 'painite', Count: 10 }] },
  { event: 'MissionAccepted', Faction: 'Mother Gaia', Name: 'Mission_Delivery', LocalisedName: 'Entrega de prueba', MissionID: 1, Expiry: new Date(Date.UTC(2026, 11, 1, 12, 40)).toISOString(), DestinationSystem: 'Alpha Centauri', DestinationStation: 'Hutton Orbital', Influence: 'High', Reputation: 'Med', Reward: 450000 },
  { event: 'MissionAccepted', Faction: 'Sol Workers', Name: 'Mission_Massacre', LocalisedName: 'Masacre de prueba', MissionID: 2, Expiry: new Date(Date.UTC(2026, 11, 8, 12, 0)).toISOString(), TargetFaction: 'Piratas', KillCount: 20, Influence: 'Med', Reputation: 'Low', Reward: 1200000 },
];
const FLIGHT = [
  { event: 'Undocked', StationName: 'Daedalus', MarketID: 128016384 },
  { event: 'StartJump', JumpType: 'Hyperspace', StarSystem: 'Alpha Centauri', StarClass: 'G' },
  { event: 'FSDJump', StarSystem: 'Alpha Centauri', SystemAddress: 1, StarPos: [3.03, -0.09, 3.16], JumpDist: 4.38, FuelUsed: 1.2, FuelLevel: 30.8, Population: 10000, SystemAllegiance: 'Alliance', Factions: [] },
  { event: 'FSSDiscoveryScan', Progress: 0.5, BodyCount: 5, NonBodyCount: 2, SystemName: 'Alpha Centauri' },
  { event: 'Scan', ScanType: 'Detailed', BodyName: 'Alpha Centauri A 1', BodyID: 3, StarSystem: 'Alpha Centauri', SystemAddress: 1, DistanceFromArrivalLS: 220, PlanetClass: 'High metal content body', TerraformState: '', Landable: true, SurfaceGravity: 9.8, SurfaceTemperature: 300, MassEM: 1.2, Radius: 6500000, WasDiscovered: false, WasMapped: false },
];
const COMBAT = [
  { event: 'Bounty', Target: 'federation_dropship', VictimFaction: 'Piratas', TotalReward: 50000, Rewards: [{ Faction: 'Mother Gaia', Reward: 50000 }] },
  { event: 'ShieldState', ShieldsUp: false },
  { event: 'HullDamage', Health: 0.8, PlayerPilot: true, Fighter: false },
];

function snapshot(state) {
  state.updatedAt = new Date(Date.UTC(2026, 11, 1, 13, 0, 0)).toISOString();
  return { state, view: derive.view(state) };
}

/** En la superficie con un vehículo desplegado (pestañas SRV / RHINO / NOMAD de la página SRV). */
function onSurface(type, launch, flags, extra) {
  const st = play([...BASE, ...PLACE, ...FLIGHT, launch]);
  Object.assign(st.status, { bodyName: 'Alpha Centauri A 1', latitude: 12.34, longitude: -40.52, altitude: 361, heading: 261, planetRadius: 3300000, fireGroup: 0, flags, ...extra });
  return snapshot(st);
}
const SNAPSHOTS = [
  ['vacío (recién arrancado)', () => snapshot(model.createState())],
  ['comandante atracado', () => snapshot(play([...BASE, ...PLACE]))],
  ['en vuelo y combate', () => snapshot(play([...BASE, ...PLACE, ...FLIGHT, ...COMBAT]))],
  ['en el Scarab', () => onSurface('testbuggy', { event: 'LaunchSRV', SRVType: 'testbuggy', SRVType_Localised: 'SRV Scarab', Loadout: 'starter', ID: 1, PlayerControlled: true }, { isInSRV: true, areLightsOn: true })],
  ['en el Rhino', () => onSurface('mev_rhino', { event: 'LaunchSRV', SRVType: 'mev_rhino', SRVType_Localised: 'Rhino', Loadout: 'starter', ID: 2, PlayerControlled: true }, { isInSRV: true })],
  ['en la Nomad', () => onSurface('lander01', { event: 'LaunchVessel', VesselType: 'lander01', VesselType_Localised: 'Nomad', Loadout: 'starter', ID: 31, PlayerControlled: true }, { isInSRV: true, isNightVision: true })],
];

/* ---------- stubs de window.edbubble ---------- */
const PREFS = {
  autoJump: false, startSection: 'puente', lastSection: 'puente', skin: 'aura', skinFont: 'rajdhani', skinBtn: 'actual', layoutMode: 'auto',
  jump: {}, alerts: { mission: true, dock: true, fuelRoute: true, prohibited: true, bgs: true, trade: true },
  rigMin: 75, web: { enabled: false }, bgsAuto: false, onlyActive: true, fullscreen: false, autoUpdate: false, setupSeenVersion: '0.7.0',
};
/** Datos que en la app real da main.js (reutilizan los mismos módulos de core/). */
function realData() {
  const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
  const sd = require('../../core/data/shipdata.json');
  const es = {};
  for (const [en, v] of Object.entries(require('../../core/shipengineers').MODULES)) es[norm(en)] = v.es;
  const b = require('../../core/shipblueprints');
  const M = require('../../core/data/materials.json').materials;
  const mats = {};
  for (const [k, m] of Object.entries(b.MATS)) mats[k] = M[k] ? { ...m, es: M[k].es, max: M[k].max } : m;
  const actions = require('../../core/actions');
  const controls = { preset: 'Prueba', error: null, code: null, source: 'default', file: null, folder: null, defaultFolder: '', simulate: false, actions: actions.describe({}), check: actions.checkControls({ binds: {} }), cameraHelp: actions.cameraHelp({ binds: {} }), names: actions.BIND_NAMES };
  return {
    shipData: { ships: sd.ships, modules: sd.modules, es },
    recipes: { mats, blueprints: b.BLUEPRINTS, specials: b.SPECIALS, modules: b.MODULE_RECIPES },
    colCosts: require('../../core/colcosts').costList(),
    commodityList: Object.entries(require('../../core/commodities').NAMES).map(([key, en]) => ({ key, en, es: null })),
    controls,
  };
}
const REAL = realData();

function makeApi(win, log, snap, loops) {
  const resolved = (v) => () => Promise.resolve(v);
  const known = {
    log: (m) => { log.push(String(m)); },
    snapshot: resolved(snap), settings: resolved({ ...PREFS }), setSetting: resolved({ ...PREFS }),
    controls: resolved(REAL.controls),
    displays: resolved([]), info: resolved({ version: '0.7.0', journalFolder: '', log: '' }), eddnStatus: resolved(null), webInfo: resolved(null),
    bodies: resolved({}), skull: resolved(null), here: resolved(null), links: resolved([]), commodityList: resolved(REAL.commodityList),
    shipData: resolved(REAL.shipData), builds: resolved([]), recipes: resolved(REAL.recipes), colCosts: resolved(REAL.colCosts),
    clipboardRead: resolved(''), copy: resolved(true), open: resolved(true),
  };
  const calls = {};
  return new Proxy(known, {
    get(t, k) {
      if (k === 'isWeb') return known.__web === true ? true : undefined; // la prueba de Ajustes lo activa para ver la pantalla de la tablet
      if (typeof k !== 'string' || k === 'then' || k === 'webLocal') return undefined;
      if (/^on[A-Z]/.test(k)) return () => {}; // suscripciones: no hacen nada
      const f = k in t ? t[k] : () => Promise.resolve(null);
      // Una petición que se repite sin parar (render → petición → render…) es un bucle: se corta y se avisa.
      return (...a) => {
        calls[k] = (calls[k] || 0) + 1;
        if (calls[k] === 400) loops.push(`la interfaz llama sin parar a edbubble.${k}() (más de 400 veces: bucle de peticiones)`);
        if (calls[k] > 400) return new Promise(() => {});
        return f(...a);
      };
    },
  });
}

/* ---------- carga de la interfaz ---------- */
function load(snap, size) {
  const html = fs.readFileSync(path.join(RENDERER, 'index.html'), 'utf8')
    .replace(/<script[^>]*src=[^>]*><\/script>/g, '').replace(/<link[^>]*>/g, '');
  const errors = []; const log = []; const loops = [];
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' });
  const w = dom.window;
  Object.defineProperty(w, 'innerWidth', { value: size[0], configurable: true });
  Object.defineProperty(w, 'innerHeight', { value: size[1], configurable: true });
  w.edbubble = makeApi(w, log, snap, loops);
  w.console.error = (...a) => { errors.push(`console.error: ${a.map(String).join(' ')}`); };
  w.addEventListener('error', (ev) => errors.push(`excepción: ${(ev.error && ev.error.stack) || ev.message}`));
  w.addEventListener('unhandledrejection', (ev) => errors.push(`promesa: ${(ev.reason && ev.reason.stack) || ev.reason}`));
  if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  const ctx = dom.getInternalVMContext();
  const run = (code, file) => new vm.Script(code, { filename: file }).runInContext(ctx);
  // Los scripts de la interfaz, en el orden de index.html (comparten el ámbito global como en el navegador)
  const scripts = [...fs.readFileSync(path.join(RENDERER, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]).filter((f) => !/^web\//.test(f));
  if (!scripts.length) throw new Error('index.html no carga ningún script');
  for (const f of scripts) run(fs.readFileSync(path.join(RENDERER, f), 'utf8'), f);
  return { dom, w, run, errors, log, loops };
}

/* ---------- ejecución ---------- */
const SKIN_IDS = [null];
const problems = [];
let renders = 0;

async function tick(w) { await new Promise((r) => w.setTimeout(r, 0)); }

(async () => {
  const sizes = { horizontal: [1920, 1080], vertical: [1080, 1920] };
  for (const [stateName, mk] of SNAPSHOTS) {
    for (const [orient, size] of Object.entries(sizes)) {
      const snap = mk();
      const { dom, w, run, errors, log, loops } = load(snap, size);
      await tick(w); // deja pasar los .then() del arranque
      const sections = run('SECTIONS.filter((s) => s.id).map((s) => s.id)');
      const skins = run('SKINS.map((s) => s.id)');
      if (sections.length < 20) problems.push(`${stateName}: solo hay ${sections.length} secciones en SECTIONS`);
      // vertical: solo con la skin por defecto y una Scify (el diseño cambia, no el aspecto)
      const skinList = orient === 'vertical' ? ['aura', 'nave'] : skins;
      for (const skin of skinList) {
        for (const sec of sections) {
          const before = errors.length + log.length;
          let html = '';
          try {
            html = run(`ui.prefs = { ...ui.prefs, skin: ${JSON.stringify(skin)} }; ui.section = ${JSON.stringify(sec)}; ui.screenHtml = null; render(); document.getElementById('screen').innerHTML`);
            await tick(w);
          } catch (e) { problems.push(`[${stateName} · ${orient} · ${skin} · ${sec}] render lanzó: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); continue; }
          renders += 1;
          const alerts = run("(document.getElementById('hdr-alerts') || {}).textContent || ''");
          const newErr = [...errors, ...log].slice(before);
          for (const m of newErr) problems.push(`[${stateName} · ${orient} · ${skin} · ${sec}] ${m.split('\n').slice(0, 3).join(' | ')}`);
          if (/Error al pintar/.test(alerts)) problems.push(`[${stateName} · ${orient} · ${skin} · ${sec}] la cabecera dice «Error al pintar»`);
          if (!html || html.length < 50) problems.push(`[${stateName} · ${orient} · ${skin} · ${sec}] la sección no pintó nada`);
        }
      }
      // Ajustes con categorías: cada una pinta, el buscador filtra, y un ajuste de la paleta abre su categoría
      {
        const tag = `[${stateName} · ${orient} · Ajustes]`; const doc = w.document; const eb0 = errors.length + log.length;
        const pane = () => (doc.getElementById('set-pane') || {}).innerHTML || '';
        const render1 = (js) => { run(js); return pane(); };
        for (const web of [false, true]) {
          w.edbubble.__web = web;
          render1("ui.section = 'ajustes'; ui.setCat = 'salto'; ui.setQ = ''; ui.screenHtml = null; render();");
          const ids = [...doc.querySelectorAll('button[data-setcat]')].map((b) => b.dataset.setcat);
          if (ids.length < (web ? 6 : 8)) problems.push(`${tag}${web ? ' (tablet)' : ''} solo hay ${ids.length} categorías`);
          for (const id of ids) {
            run(`ui.setCat = ${JSON.stringify(id)}; ui.setQ = ''; ui.screenHtml = null; render();`);
            const h = pane();
            if (h.length < 200) problems.push(`${tag}${web ? ' (tablet)' : ''} la categoría ${id} no pinta nada`);
            if (!doc.querySelector(`button[data-setcat="${id}"].on`)) problems.push(`${tag} la categoría ${id} no queda marcada`);
          }
          // la búsqueda filtra (sin tildes) y agrupa por categoría
          run("ui.setQ = 'ORBITA'; ui.screenHtml = null; render();");
          const hq = pane();
          if (!/Órbita planetaria/.test(hq) || /Combate<\/span><span class="soft"/.test(hq)) problems.push(`${tag} la búsqueda «ORBITA» no filtra bien`);
          run("ui.setQ = 'zzzqq'; ui.screenHtml = null; render();");
          if (!/Ningún ajuste coincide/.test(pane())) problems.push(`${tag} la búsqueda sin resultados no avisa`);
          run("ui.setQ = 'skin'; ui.screenHtml = null; render();");
          if (!doc.getElementById('skin-select')) problems.push(`${tag} buscar «skin» no muestra el selector de aspecto`);
          run("ui.setQ = ''; ui.setCat = 'aspecto'; ui.screenHtml = null; render();");
          for (const id of ['skin-select', 'font-select', 'btn-select']) if (!doc.getElementById(id)) problems.push(`${tag} falta #${id} en Aspecto`);
          if (!web) { run("ui.setCat = 'pantalla'; ui.screenHtml = null; render();"); if (!doc.getElementById('layout-select') || !doc.querySelector('[data-set="fullscreen"]')) problems.push(`${tag} Pantalla sin layout-select o pantalla completa`); }
          // desde la paleta: «ajuste» → categoría correcta
          run("ui.section = 'puente'; ui.setCat = 'salto'; ui.setQ = 'algo'; render();");
          run("gotoOpen()"); const inp = doc.getElementById('goto-input'); inp.value = web ? 'vibrar' : 'solo indicadores'; inp.dispatchEvent(new w.Event('input', { bubbles: true }));
          inp.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
          const want = web ? 'tablet' : 'pantalla';
          if (run('ui.section') !== 'ajustes' || run('ui.setCat') !== want || run('ui.setQ') !== '') problems.push(`${tag}${web ? ' (tablet)' : ''} la paleta no abre la categoría ${want} (${run('ui.section')}/${run('ui.setCat')})`);
          if (!doc.querySelector(web ? '[data-set="haptics"]' : '[data-set="onlyActive"]')) problems.push(`${tag}${web ? ' (tablet)' : ''} la fila del ajuste no está tras abrir desde la paleta`);
          w.edbubble.__web = false;
        }
        run("ui.section = 'puente'; ui.setCat = 'salto'; ui.setQ = ''; ui.screenHtml = null; render();");
        for (const m of [...errors, ...log].slice(eb0)) problems.push(`${tag} ${m.split('\n').slice(0, 3).join(' | ')}`);
      }
      // Puesta a punto: ventana de primer arranque / novedades, categoría de Ajustes y paleta
      {
        const tag = `[${stateName} · ${orient} · Puesta a punto]`; const doc = w.document; const eb0 = errors.length + log.length;
        const open = () => !!run('SETUP.open'); const dlg = () => doc.querySelector('#setup [role=dialog]');
        const key = (target, init) => target.dispatchEvent(new w.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
        const reset = (seen, ver) => run(`ui.section = 'puente'; ui.prefs = { ...ui.prefs, setupSeenVersion: ${JSON.stringify(seen)} }; ui.info = { ...ui.info, version: ${JSON.stringify(ver)} }; ui.setupDismissed = false; ui.setupT0 = 1; ui.skull = { found: false, web: {} }; if (SETUP.open) setupClose(); ui.screenHtml = null; render();`);
        const allOk = () => run("ui.snap.state.connection.journal = true; ui.skull = { found: true, web: {} }; ui.controls = { ...ui.controls, preset: 'X', check: { ...ui.controls.check, problems: [] } };");
        // ya enseñada (versión actual) y sin versión nueva: no sale
        reset('0.7.0', '0.7.0'); if (open()) problems.push(`${tag} sale aunque ya se enseñó para esta versión`);
        // primer arranque con pendientes: sale como bienvenida
        reset('', '0.7.0');
        if (!open() || !dlg()) problems.push(`${tag} no sale en el primer arranque con comprobaciones pendientes`);
        else {
          const d = dlg().textContent;
          if (!/Bienvenido a ED BUBBLE/.test(d) || !/Ajustes > Puesta a punto/.test(d)) problems.push(`${tag} la bienvenida no tiene título o aviso`);
          if (!dlg().querySelector('[role=progressbar]')) problems.push(`${tag} la bienvenida no tiene barra de progreso`);
          if (!dlg().getAttribute('aria-labelledby') || dlg().getAttribute('aria-modal') !== 'true') problems.push(`${tag} faltan role=dialog / aria-modal / aria-labelledby`);
          if (doc.getElementById('screen').contains(doc.getElementById('setup'))) problems.push(`${tag} la ventana está dentro de #screen`);
          if (!doc.activeElement || !doc.getElementById('setup').contains(doc.activeElement)) problems.push(`${tag} el foco no está dentro de la ventana`);
          key(doc.activeElement, { key: 'Tab' }); if (!doc.getElementById('setup').contains(doc.activeElement)) problems.push(`${tag} Tab saca el foco de la ventana`);
          key(doc.body, { key: 'k', ctrlKey: true }); if (doc.getElementById('goto') && !doc.getElementById('goto').hidden) problems.push(`${tag} Ctrl K abre la paleta con la ventana abierta`);
          key(doc.activeElement, { key: 'Escape' });
          if (open()) problems.push(`${tag} Esc no cierra la ventana`);
          const ov = doc.getElementById('setup'); // cerrada, no puede quedar un velo que tape la app (un display en línea gana al atributo hidden)
          if (!ov.hidden || ov.style.display || ov.children.length) problems.push(`${tag} tras cerrar queda el velo: hidden=${ov.hidden}, display en línea='${ov.style.display}', hijos=${ov.children.length}`);
          if (run('ui.prefs.setupSeenVersion') !== '0.7.0') problems.push(`${tag} «Completar más tarde» no guarda la versión (${run('ui.prefs.setupSeenVersion')})`);
          run('render()'); if (open()) problems.push(`${tag} vuelve a salir tras cerrarla`);
        }
        // todo en orden: no sale aunque sea la primera vez
        reset('', '0.7.0'); allOk(); run('render()'); if (open()) problems.push(`${tag} sale con todo en orden`);
        // versión nueva con una comprobación nueva pendiente: «Novedades» solo con esa
        reset('0.7.0', '0.8.0'); allOk();
        run("SETUP_CHECKS.push({ id: 'prueba', title: 'Función nueva', since: '0.8.0', estado: () => ({ ok: false, dato: 'falta algo' }), accion: { label: 'Ir', sec: 'ajustes', cat: 'tablet' } }); render();");
        if (!open() || !/Novedades de la versión 0\.8\.0/.test((dlg() || { textContent: '' }).textContent)) problems.push(`${tag} no sale «Novedades de la versión 0.8.0» con una comprobación nueva pendiente`);
        else {
          if (doc.querySelectorAll('#setup .in').length !== 1) problems.push(`${tag} «Novedades» debe listar solo la comprobación nueva (${doc.querySelectorAll('#setup .in').length})`);
          if (dlg().querySelector('[role=progressbar]')) problems.push(`${tag} «Novedades» no debe llevar barra de progreso`);
          doc.querySelector('#setup [data-setupgo="prueba"]').click();
          if (open() || run('ui.section') !== 'ajustes' || run('ui.setCat') !== 'tablet') problems.push(`${tag} la acción de una fila no lleva a su categoría de Ajustes`);
        }
        run("SETUP_CHECKS.pop(); ui.setupDismissed = false;");
        // el cliente web de la tablet no la enseña
        w.edbubble.__web = true; reset('', '0.7.0'); if (open()) problems.push(`${tag} sale en el cliente web de la tablet`); w.edbubble.__web = false;
        // categoría de Ajustes: pinta, tiene el botón y «Repetir» reabre la bienvenida
        reset('0.7.0', '0.7.0'); allOk();
        run("ui.section = 'ajustes'; ui.setCat = 'puesta'; ui.setQ = ''; ui.screenHtml = null; render();");
        const pane = (doc.getElementById('set-pane') || {}).innerHTML || '';
        if (!/Repetir el asistente de bienvenida/.test(pane) || !/role="progressbar"/.test(pane)) problems.push(`${tag} la categoría «Puesta a punto» de Ajustes no pinta lista, barra y botón`);
        const rep = doc.querySelector('#set-pane [data-setup="repeat"]'); if (rep) rep.click();
        if (!open() || !/Bienvenido/.test((dlg() || { textContent: '' }).textContent)) problems.push(`${tag} «Repetir el asistente» no reabre la bienvenida`);
        run('render()'); if (!open()) problems.push(`${tag} la ventana abierta a mano se cierra sola al repintar`);
        key(doc.activeElement, { key: 'Escape' });
        // la paleta la encuentra
        run("ui.section = 'puente'; ui.screenHtml = null; render();");
        key(doc.body, { key: 'k', ctrlKey: true });
        const inp = doc.getElementById('goto-input'); inp.value = 'puesta'; inp.dispatchEvent(new w.Event('input', { bubbles: true }));
        const labels = [...doc.querySelectorAll('#goto-list .goto-lab')].map((x) => x.textContent);
        if (!labels.includes('Puesta a punto') || !labels.includes('Abrir puesta a punto')) problems.push(`${tag} la paleta no encuentra «Puesta a punto» y «Abrir puesta a punto» (${labels.join(', ')})`);
        key(inp, { key: 'Enter' });
        if (run('ui.section') !== 'ajustes' || run('ui.setCat') !== 'puesta') problems.push(`${tag} la paleta no abre Ajustes › Puesta a punto`);
        run("ui.section = 'puente'; ui.setCat = 'salto'; ui.setupDismissed = true; ui.screenHtml = null; render();");
        for (const m of [...errors, ...log].slice(eb0)) problems.push(`${tag} ${m.split('\n').slice(0, 3).join(' | ')}`);
      }
      // Motivo visible de los botones apagados (shared/motivos.js)
      {
        const tag = `[${stateName} · ${orient} · Motivo de los botones]`; const doc = w.document; const eb0 = errors.length + log.length;
        run("window.__ctl0 = ui.controls; ui.setupDismissed = true;");
        const pinta = (ctl, sec = 'vuelo') => { w.__ctl = ctl; run(`ui.controls = window.__ctl; ui.section = '${sec}'; ui.screenHtml = null; render();`); const sc = doc.getElementById('screen'); return { txt: sc.textContent, el: sc.querySelector('.motivo'), chips: [...sc.querySelectorAll('[data-act]')].filter((b) => b.disabled).length }; };
        const base = run('window.__ctl0') || { actions: {}, names: {}, check: { items: [], groups: [] } };
        const mk = (mut) => { const c = JSON.parse(JSON.stringify(base)); c.error = null; c.actions = c.actions || {}; c.check = c.check || { items: [], groups: [] }; mut(c); return c; };
        let r = pinta(null);
        if (!r.el || r.el.dataset.motivo !== 'cargando' || !/Cargando controles/.test(r.el.textContent) || r.el.querySelector('[data-motivogo]')) problems.push(`${tag} sin controles cargados debe decir «Cargando controles…» y sin botón`);
        r = pinta(mk((c) => { c.error = 'No encuentro los controles'; c.actions = {}; c.check = null; }));
        if (!r.el || r.el.dataset.motivo !== 'error' || !/No he podido leer tus controles/.test(r.el.textContent) || !/\.binds/.test(r.el.textContent)) problems.push(`${tag} con error de lectura falta el motivo «No he podido leer tus controles»`);
        if (!/sin leer/.test(doc.getElementById('screen').textContent) || /sin tecla/.test(doc.getElementById('screen').textContent)) problems.push(`${tag} con error de lectura los botones deben decir «sin leer», no «sin tecla»`);
        const go = doc.querySelector('#screen [data-motivogo]');
        if (!go) problems.push(`${tag} el error no lleva botón a Ajustes > Teclas`); else { go.click(); if (run('ui.section') !== 'ajustes' || run('ui.setCat') !== 'teclas') problems.push(`${tag} el botón del motivo no abre Ajustes > Teclas (${run('ui.section')}/${run('ui.setCat')})`); }
        r = pinta(mk((c) => { for (const k of Object.keys(c.actions)) { c.actions[k].available = true; c.actions[k].missing = []; } c.actions.heatsink = { ...c.actions.heatsink, label: 'Disipador de calor', available: false, missing: ['DeployHeatSink'] }; c.check.items = [{ action: 'DeployHeatSink', status: 'hotas' }]; }));
        if (!r.el || r.el.dataset.motivo !== 'falta' || !/Falta una tecla de teclado para «Disipador de calor»/.test(r.el.textContent) || !/mando o HOTAS/.test(r.el.textContent)) problems.push(`${tag} falta la tecla de una acción: motivo o detalle HOTAS incorrectos (${r.el ? r.el.textContent.replace(/\s+/g, ' ').slice(0, 120) : 'sin bloque'})`);
        if (r.chips !== 1 && r.el) problems.push(`${tag} solo debe quedar apagado el botón afectado (${r.chips})`);
        r = pinta(mk((c) => { for (const k of Object.keys(c.actions)) { c.actions[k].available = true; c.actions[k].missing = []; } c.actions.heatsink = { ...c.actions.heatsink, label: 'Disipador de calor', available: false, missing: ['DeployHeatSink'] }; c.check.items = [{ action: 'DeployHeatSink', status: 'unbound' }]; }));
        if (!/No tiene tecla de teclado asignada/.test(r.el ? r.el.textContent : '')) problems.push(`${tag} sin asignar debe decir «No tiene tecla de teclado asignada»`);
        r = pinta(mk((c) => { for (const k of Object.keys(c.actions)) { c.actions[k].available = true; c.actions[k].missing = []; } }));
        if (r.el) problems.push(`${tag} con todo en orden no debe mostrar motivo`);
        for (const sec of ['combate', 'camara']) { pinta(null, sec); }
        run("ui.controls = window.__ctl0; ui.section = 'puente'; ui.setCat = 'salto'; ui.screenHtml = null; render();");
        for (const m of [...errors, ...log].slice(eb0)) problems.push(`${tag} ${m.split('\n').slice(0, 3).join(' | ')}`);
      }
      // «Ir a…»: botón en la cabecera, paleta con Ctrl K, búsqueda, Enter navega, Esc cierra
      const errBefore = errors.length + log.length;
      try {
        const tag = `[${stateName} · ${orient} · Ir a…]`;
        const doc = w.document;
        run("ui.prefs = { ...ui.prefs, skin: 'aura' }; ui.section = 'puente'; ui.screenHtml = null; render();");
        const btn = doc.getElementById('hdr-goto');
        if (!btn) problems.push(`${tag} falta el botón #hdr-goto en la cabecera`);
        else if (btn.disabled || !/Ir a/.test(btn.textContent)) problems.push(`${tag} el botón de la cabecera no es «Ir a…» activo`);
        if (/>Audio</.test(doc.getElementById('stage').innerHTML)) problems.push(`${tag} sigue el botón «Audio»`);
        const key = (target, init) => target.dispatchEvent(new w.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
        const type = (text) => { const i = doc.getElementById('goto-input'); i.value = text; i.dispatchEvent(new w.Event('input', { bubbles: true })); };
        const opts = () => [...doc.querySelectorAll('#goto-list [role=option]')].map((o) => o.querySelector('.goto-lab').textContent);
        key(doc.body, { key: 'k', ctrlKey: true });
        const box = doc.getElementById('goto');
        if (!box || box.hidden) problems.push(`${tag} Ctrl K no abre la paleta`);
        else {
          if (box.parentElement.id === 'screen' || doc.getElementById('screen').contains(box)) problems.push(`${tag} la paleta está dentro de #screen`);
          if (!box.querySelector('[role=dialog][aria-label]') || !box.querySelector('[role=listbox]')) problems.push(`${tag} faltan role=dialog / listbox`);
          if (doc.getElementById('goto-input').getAttribute('aria-activedescendant') !== 'goto-o0') problems.push(`${tag} aria-activedescendant no apunta al primer resultado`);
          if (opts().length < 25) problems.push(`${tag} la paleta vacía solo lista ${opts().length} elementos`);
          type('col');
          const r = opts();
          if (r[0] !== 'Colonización') problems.push(`${tag} «col» no pone Colonización primero: ${r.slice(0, 4).join(', ')}`);
          type('orbita'); if (!opts().includes('Órbita planetaria')) problems.push(`${tag} «orbita» (sin tilde) no encuentra Órbita planetaria`);
          type('pdm'); if (opts()[0] !== 'Puente de mando') problems.push(`${tag} las iniciales «pdm» no encuentran Puente de mando`);
          type('ruta tra'); if (!opts().some((x) => /Ruta trazada/.test(x))) problems.push(`${tag} «ruta tra» no encuentra la pestaña Ruta trazada`);
          type('zzzzqq'); if (opts().length) problems.push(`${tag} una búsqueda sin sentido devuelve resultados`);
          type('col');
          key(doc.getElementById('goto-input'), { key: 'ArrowDown' }); key(doc.getElementById('goto-input'), { key: 'ArrowUp' });
          key(doc.getElementById('goto-input'), { key: 'Enter' });
          if (run('ui.section') !== 'colonizacion') problems.push(`${tag} Enter en «col» no lleva a Colonización (sección: ${run('ui.section')})`);
          if (!doc.getElementById('goto').hidden) problems.push(`${tag} la paleta sigue abierta tras Enter`);
          // pestaña: se llega con su estado
          key(doc.body, { key: 'P', ctrlKey: true, shiftKey: true });
          type('vigilados'); key(doc.getElementById('goto-input'), { key: 'Enter' });
          if (run('ui.section') !== 'powerplay' || run('ui.ppTab') !== 'watch') problems.push(`${tag} «vigilados» no abre Powerplay › Vigilados (${run('ui.section')}/${run('ui.ppTab')})`);
          // Esc cierra; con la paleta abierta el salto automático no mueve la sección
          key(doc.body, { key: 'k', ctrlKey: true });
          if (doc.getElementById('goto').hidden) problems.push(`${tag} no se reabre con Ctrl K`);
          key(doc.getElementById('goto-input'), { key: 'Escape' });
          if (!doc.getElementById('goto').hidden) problems.push(`${tag} Esc no cierra la paleta`);
          // ajuste: lleva a Ajustes
          key(doc.body, { key: 'k', ctrlKey: true }); type('pantalla completa'); key(doc.getElementById('goto-input'), { key: 'Enter' });
          if (run('ui.section') !== 'ajustes') problems.push(`${tag} «pantalla completa» no abre Ajustes`);
          // botón de la cabecera
          btn.click();
          if (doc.getElementById('goto').hidden) problems.push(`${tag} el botón «Ir a…» no abre la paleta`);
          key(doc.getElementById('goto-input'), { key: 'Escape' });
        }
      } catch (e) { problems.push(`[${stateName} · ${orient}] la paleta «Ir a…» lanzó: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); }
      for (const m of [...errors, ...log].slice(errBefore)) problems.push(`[${stateName} · ${orient} · Ir a…] ${m.split('\n').slice(0, 3).join(' | ')}`);
      // errores asíncronos del arranque o de los stubs (fuera de un render concreto)
      for (const m of loops) problems.push(`[${stateName} · ${orient}] ${m}`);
      dom.window.close();
    }
  }
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const uniq = [...new Set(problems)];
  if (uniq.length) {
    console.log(`  FALLA  smoke-ui: ${uniq.length} problemas en ${renders} pintados (${secs} s)`);
    for (const p of uniq.slice(0, 60)) console.log(`        ${p}`);
    if (uniq.length > 60) console.log(`        … y ${uniq.length - 60} más`);
    process.exit(1);
  }
  console.log(`  OK  smoke-ui: ${renders} pintados sin errores (${SNAPSHOTS.length} estados × secciones × skins, ${secs} s)`);
})().catch((e) => { console.log(`  FALLA  smoke-ui: ${e && e.stack ? e.stack : e}`); process.exit(1); });
