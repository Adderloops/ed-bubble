'use strict';

/**
 * ED BUBBLE · proceso principal de Electron.
 * Arranca el motor de datos (../core/engine.js) y envía cada actualización a
 * la ventana. La ventana es una ventana normal (no "siempre encima"), pensada
 * para la segunda pantalla; recuerda su posición y tamaño.
 */

const { app, BrowserWindow, ipcMain, screen, clipboard, shell, net, dialog } = require('electron');
if (process.platform === 'win32') app.setAppUserModelId('com.adder.edbubble'); // la barra de tareas agrupa y muestra el icono propio, también en desarrollo
const path = require('path');
const fs = require('fs');
const { Engine } = require('../core/engine');
const binds = require('../core/binds');
const actions = require('../core/actions');
const { KeySender } = require('../core/keysender');
const { createBackoff } = require('../core/backoff');
const { boundsVisible } = require('../core/windowbounds');
const spansh = require('../core/spansh');
const biopredict = require('../core/biopredict');
const { plotRoute } = require('../core/plot');
const geo = require('../core/geo');
const commodities = require('../core/commodities');
const mining = require('../core/mining');
const { EddnReceiver } = require('../core/eddn');
const { LiveData, commodityKey: liveKey } = require('../core/live');
const { WebClientServer } = require('./webserver');
const webAuth = require('../core/sessions'); // PIN de 8 cifras y sesiones de la tablet

/* ---------- Canales con la ventana (y con la tablet) ---------- */
// Cada canal de ipcMain.handle se guarda también aquí para que el cliente web de la tablet
// llame exactamente a las mismas funciones; broadcast() envía a la ventana y a las tablets.
const handlers = new Map();
function handle(ch, fn) { handlers.set(ch, fn); ipcMain.handle(ch, fn); }
let persistSettings = () => {}; // guarda settings.json (se asigna al arrancar)
let bgsStatus = () => null; // BGS: estado del tick de Zoy y del webhook (se asigna al arrancar)
let bgsAutoPost = async () => {}; // BGS: envío automático a Discord al cambiar de tick (se asigna al arrancar)
let web = null; // servidor del cliente web (solo si está activado en Ajustes)
function broadcast(ch, data) {
  if (win && !win.isDestroyed()) win.webContents.send(ch, data);
  if (web) web.send(ch, data);
}

// Registro de incidencias: %APPDATA%\\ed-bubble-app\\ed-bubble.log (máx. ~1 MB)
const LOG_FILE = () => path.join(app.getPath('userData'), 'ed-bubble.log');
function logLine(msg) {
  try {
    const f = LOG_FILE();
    try { if (fs.statSync(f).size > 1024 * 1024) fs.renameSync(f, `${f}.old`); } catch (e) { /* no existe aún */ }
    fs.appendFileSync(f, `${new Date().toISOString()} ${msg}\n`);
  } catch (e) { /* sin registro */ }
}

// Un fallo suelto no debe tumbar la app: se registra y sigue
process.on('uncaughtException', (e) => logLine(`[fatal] ${e && e.stack ? e.stack : e}`));
process.on('unhandledRejection', (e) => logLine(`[promesa] ${e && e.stack ? e.stack : e}`));

const BOUNDS_FILE = () => path.join(app.getPath('userData'), 'window-bounds.json');

function loadBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(BOUNDS_FILE(), 'utf8'));
    // si ya no hay pantalla donde estaba (monitor desconectado), se descarta y se usa la posición por defecto
    return boundsVisible(b, screen.getAllDisplays()) ? b : null;
  } catch (e) { return null; }
}

function saveBounds(win) {
  if (win.isFullScreen() || win.isMinimized()) return; // en pantalla completa o minimizada se guarda el tamaño normal
  try {
    // maximizada: el tamaño «normal» (al restaurar), no el de toda la pantalla
    const max = win.isMaximized();
    fs.writeFileSync(BOUNDS_FILE(), JSON.stringify({ ...(max ? win.getNormalBounds() : win.getBounds()), maximized: max }));
  } catch (e) { /* sin importancia */ }
}

function defaultBounds() {
  // Primera vez: segunda pantalla si existe, si no la principal.
  const displays = screen.getAllDisplays();
  const primary = screen.getPrimaryDisplay();
  const target = displays.find((d) => d.id !== primary.id) || primary;
  const { x, y, width, height } = target.workArea;
  const w = Math.min(1920, width); const h = Math.min(1080, height);
  return { x: x + Math.round((width - w) / 2), y: y + Math.round((height - h) / 2), width: w, height: h, maximized: target.id !== primary.id };
}

// Ajustes del comandante (settings.json en la carpeta de datos de la app)
const DEFAULT_PREFS = {
  autoJump: true,
  jump: { vuelo: true, approach: true, docked: true, depot: true, orbita: true, mineria: true, combate: true, exploracion: true, exobiologia: true, comercio: true, srv: true, apie: true }, // a qué secciones salta solo
  startSection: 'puente', lastSection: 'puente', // al abrir: Puente o la última sección vista
  alerts: { mission: true, dock: true, fuelRoute: true, prohibited: true, bgs: true, colLive: true, trade: true, wish: true, carrier: true, bartender: true }, // avisos opcionales en la cabecera
  eddn: { enabled: true, radius: 40 }, // datos en vivo de EDDN: activado y radio (al) de las ofertas de colonización
  fullscreen: false,
  onlyActive: true, // Estado de Vuelo/SRV: solo los indicadores encendidos
  skin: 'aura', // aspecto de la ventana: aura = Start Blue (por defecto), bridge, holo, industrial, phosphor, amethyst, neon, nave = Scify Blue, nave-amber / nave-green / nave-violet / nave-silver = Scify en otros colores, nave-imperial / nave-nebula / nave-emerald / nave-elite = Scify de tres colores
  layoutMode: 'auto', // orientación de la ventana: auto (según la forma de la ventana) | horizontal | vertical
  skinBtn: 'actual', // forma de los botones de las skins Scify: actual | pildora | escalon
  skinFont: 'rajdhani', // fuente de títulos de las skins Scify (ver SKIN_FONTS en app.js)
  autoUpdate: true, // buscar una versión nueva en GitHub al iniciar
  rigMin: 75, // guía de taladros: distancia mínima entre taladros (m)
  web: { enabled: false }, // cliente web para tablet (servidor en la red local, con PIN)
  bgsAuto: false, // BGS: enviar a Discord el informe de cada tick al terminar (necesita el webhook)
};
let settings = {};
function prefs() {
  const p = { ...DEFAULT_PREFS, ...settings };
  p.jump = { ...DEFAULT_PREFS.jump, ...(settings.jump || {}) };
  p.alerts = { ...DEFAULT_PREFS.alerts, ...(settings.alerts || {}) };
  p.eddn = { ...DEFAULT_PREFS.eddn, ...(settings.eddn || {}) };
  p.web = { ...DEFAULT_PREFS.web, ...(settings.web || {}) };
  if (!settings.jump || settings.jump.apie === undefined) p.jump.apie = p.jump.vuelo; // A pie salía antes con el ajuste de Vuelo: se conserva hasta que se toque
  if (p.skin === 'graphite') p.skin = 'neon'; // Grafito se sustituyó por Neón (2026-11-30)
  delete p.ppTracked; delete p.skull; delete p.bindsFile; delete p.eddnWatch; delete p.eddnCarriers; delete p.webPin; delete p.webPort; // datos internos, no son ajustes de la ventana
  delete p.bgsWebhook; delete p.bgsMy; delete p.bgsExclude; delete p.bgsAutoLast; // BGS: van en el snapshot (view.bgs); la URL del webhook nunca sale del proceso principal
  return p;
}
const SECTION_IDS = ['puente', 'vuelo', 'orbita', 'combate', 'exploracion', 'exobiologia', 'comercio', 'equipo', 'mineria', 'apie', 'ingenieros', 'navegacion', 'colonizacion', 'estacion', 'powerplay', 'bgs', 'misiones', 'ajustes', 'controles', 'srv', 'cmdr', 'carrier', 'camara', 'utilidades'];
/** Valida un ajuste que llega de la ventana; devuelve el valor limpio o undefined. */
function cleanPref(key, value) {
  const bool = (x) => (typeof x === 'boolean' ? x : undefined);
  if (key === 'autoJump' || key === 'autoUpdate' || key === 'fullscreen' || key === 'bgsAuto' || key === 'onlyActive') return bool(value);
  if (key === 'startSection') return ['puente', 'ultima'].includes(value) ? value : undefined;
  if (key === 'lastSection') return SECTION_IDS.includes(value) ? value : undefined;
  if (key === 'skin') return ['aura', 'bridge', 'holo', 'industrial', 'phosphor', 'amethyst', 'neon', 'nave', 'nave-amber', 'nave-green', 'nave-violet', 'nave-silver', 'nave-imperial', 'nave-nebula', 'nave-emerald', 'nave-elite'].includes(value) ? value : undefined;
  if (key === 'layoutMode') return ['auto', 'horizontal', 'vertical'].includes(value) ? value : undefined;
  if (key === 'skinBtn') return ['actual', 'pildora', 'escalon'].includes(value) ? value : undefined;
  if (key === 'skinFont') return ['rajdhani', 'orbitron', 'saira-condensed', 'michroma', 'audiowide', 'oxanium', 'chakra-petch', 'quantico', 'electrolize', 'aldrich', 'goldman', 'tomorrow', 'turret-road', 'jura', 'bai-jamjuree', 'russo-one', 'syncopate'].includes(value) ? value : undefined;
  if (key === 'rigMin') return Number.isFinite(value) && value >= 30 && value <= 200 ? Math.round(value) : undefined;
  const [group, sub] = String(key).split('.');
  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); // 'in' aceptaba claves heredadas como 'toString'
  if (group === 'jump' && own(DEFAULT_PREFS.jump, sub)) return bool(value);
  if (group === 'alerts' && own(DEFAULT_PREFS.alerts, sub)) return bool(value);
  if (key === 'eddn.enabled') return bool(value);
  if (key === 'web.enabled') return bool(value);
  if (key === 'eddn.radius') { const n = Number(value); return Number.isFinite(n) && n >= 10 && n <= 500 ? Math.round(n) : undefined; }
  return undefined;
}

let win = null;
let engine = null;
let last = null;
let plotting = null; // { cancelled } mientras se traza una ruta
// Repostaje en ruta: estaciones con "Refuel" en los sistemas a los que llegas (Spansh)
const fuelStops = { key: null, busy: false, systems: {} };

/* ---------- Minería: plugin Skull Mining de EDMC ---------- */
// Carpeta del plugin: la que tenga skull_tracker.py dentro de los plugins de EDMC
function findSkullDir() {
  if (process.env.ED_BUBBLE_SKULL_DIR) return process.env.ED_BUBBLE_SKULL_DIR;
  const base = path.join(process.env.LOCALAPPDATA || path.join(require('os').homedir(), 'AppData', 'Local'), 'EDMarketConnector', 'plugins');
  try {
    for (const d of fs.readdirSync(base)) {
      if (fs.existsSync(path.join(base, d, 'skull_tracker.py'))) return path.join(base, d);
    }
  } catch (e) { /* EDMC no instalado */ }
  return null;
}
let skull = { dir: null, live: null, zones: null, sites: null, sitesKey: null, sitesAt: 0, sitesBusy: false, sitesStatus: '' };
function readJson(file) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; } }
function skullRead() {
  skull.dir = findSkullDir();
  if (!skull.dir) { skull.live = null; skull.zones = null; return; }
  skull.live = readJson(path.join(skull.dir, 'live_session.json'));
  skull.zones = readJson(path.join(skull.dir, 'zone_state.json'));
}
function skullInfo() {
  return {
    found: !!skull.dir, dir: skull.dir,
    live: mining.liveView(skull.live),
    zoneTarget: skull.zones && skull.zones.zone_target ? skull.zones.zone_target : null,
    anchors: skull.zones && skull.zones.zone_anchors ? skull.zones.zone_anchors : {},
    web: { configured: !!(settings.skull && settings.skull.url && settings.skull.token), status: skull.sitesStatus },
    sites: skull.sites, sitesKey: skull.sitesKey, sitesAt: skull.sitesAt,
  };
}
function sendSkull() { broadcast('ed:skull', skullInfo()); }

/** Sitios de la flota del cuerpo actual, de la web Skullmining (la misma consulta que hace el plugin). */
/**
 * Cuerpo en el que vas a minar: en el que estás, al que te acercas o, en supercrucero, el que tienes
 * fijado como destino en este sistema (así se ven las zonas y los sitios antes de bajar).
 */
function mineBody(st) {
  const here = clean(st.status.bodyName) || (st.location.approach && st.location.approach.body);
  if (here) return here;
  const d = st.destination || {};
  if (d.body == null || d.system == null || d.system !== st.location.systemAddress) return null;
  const hit = Object.entries(st.bodies || {}).find(([, b]) => b.id === d.body);
  if (hit) return hit[0];
  const sp = ((st.exploration && st.exploration.spansh && st.exploration.spansh.bodies) || []).find((b) => b.bodyId === d.body);
  return sp ? sp.name : clean(d.name);
}
/** Zonas de minería de un cuerpo: cuántas hay (tu escaneo o Spansh) y cuál tienes fijada en el juego. */
function mineZones(st, body) {
  if (!body) return null;
  const jb = (st.bodies || {})[body] || {};
  let count = ((jb.signals || []).find((x) => x.key === 'planetary mining location') || {}).count ?? null;
  if (count == null) {
    const sp = ((st.exploration && st.exploration.spansh && st.exploration.spansh.bodies) || []).find((b) => b.name === body);
    const sig = sp && sp.signals && sp.signals.signals;
    if (sig) count = sig['$PlanetaryMiningLocation_Name;'] || 0;
  }
  // zona fijada como destino: la que lee Skull Mining o, si no, el nombre del destino del juego
  let selected = null;
  const zt = skull.zones && skull.zones.zone_target;
  if (zt && zt.body === body && zt.index != null) selected = Number(zt.index);
  const d = st.destination || {};
  const m = /MiningLocation[^#]*#index=(\d+)/i.exec(String(d.raw || '')) || (/MiningLocation/i.test(String(d.raw || '')) ? /(\d+)\s*$/.exec(String(d.name || '')) : null);
  if (m) selected = Number(m[1]);
  return { body, count, selected };
}
async function skullSites(snap, force) {
  const st = snap.state; const body = mineBody(st);
  const sys = st.location.system; const cmdr = st.cmdr.name;
  const conf = settings.skull || {};
  if (!body || !sys || !conf.url || !conf.token || !cmdr) return;
  const key = `${sys}|${body}`;
  const due = force || key !== skull.sitesKey || Date.now() - skull.sitesAt > 2 * 60 * 1000;
  if (!due || skull.sitesBusy) return;
  if (key !== skull.sitesKey) { skull.sites = null; skull.sitesKey = key; }
  skull.sitesBusy = true;
  try {
    const u = new URL(conf.url);
    for (const [k, v] of Object.entries({ view: 'body', system: sys, body, cmdr, key: conf.token })) u.searchParams.set(k, v);
    const r = await net.fetch(u.toString(), { signal: AbortSignal.timeout(15000) }); // sin respuesta no se queda «ocupado» para siempre
    const txt = await r.text();
    let d = null; try { d = JSON.parse(txt); } catch (e) { /* HTML */ }
    if (!d) skull.sitesStatus = `La URL de la flota no devuelve datos (respuesta ${r.status})`;
    else if (!d.ok) skull.sitesStatus = { auth: 'Clave incorrecta', member: 'Tu CMDR no está en la lista de la flota', token: 'La URL de la flota es antigua' }[d.error] || `La web respondió ${d.error}`;
    else { skull.sites = d.sites || []; skull.sitesStatus = ''; }
  } catch (e) { skull.sitesStatus = `Sin conexión con la web (${e.message})`; logLine(`[skull] sitios: ${e.message}`); }
  skull.sitesAt = Date.now(); skull.sitesBusy = false;
  sendSkull();
}
const clean = (x) => (x ? String(x).trim() : null);

// Guía de taladros: taladros marcados en la app (se borran al cambiar de cuerpo)
let rigs = { body: null, list: [] };
function minePos(st) {
  const s = st.status;
  if (!s.flags || !s.flags.hasLatLong || s.latitude == null || !s.planetRadius) return null;
  return { lat: s.latitude, lon: s.longitude, heading: s.heading, body: clean(s.bodyName), radius: s.planetRadius };
}
/** Lo que la pantalla de Minería necesita en cada actualización (posición, guía, zona, sitios). */
function mineView(snap) {
  const pos = minePos(snap.state);
  if (pos && rigs.body !== pos.body) rigs = { body: pos.body, list: [] };
  const live = mining.liveView(skull.live);
  const known = live && pos && live.body === pos.body ? live.rigList : [];
  const target = pos ? pos.body : mineBody(snap.state);
  const sameBody = target && skull.sitesKey && skull.sitesKey.endsWith(`|${target}`);
  return {
    target: mineZones(snap.state, target),
    pos: pos ? { lat: pos.lat, lon: pos.lon, body: pos.body } : null,
    marked: rigs.list.length, known: known.length,
    guide: pos ? mining.rigGuide([...rigs.list, ...known], pos, pos.radius, settings.rigMin || 75) : null,
    zone: pos && live ? mining.zoneAt(skull.zones && skull.zones.zone_anchors, pos.body, pos.lat, pos.lon, pos.radius) : null,
    sites: sameBody && skull.sites ? mining.sitesView(skull.sites, pos, pos ? pos.radius : null) : null,
  };
}

/**
 * Lee un ajuste de texto de [settings] en el config.toml de EDMC (EDMC 6 guarda ahí la
 * configuración; antes iba en el registro de Windows).
 */
function tomlSetting(text, name) {
  const sec = String(text).split(/^\s*\[/m).find((b) => /^settings\]/.test(b));
  if (!sec) return '';
  const m = sec.match(new RegExp(`^\\s*${name}\\s*=\\s*(?:"((?:[^"\\\\]|\\\\.)*)"|'([^']*)')`, 'm'));
  if (!m) return '';
  if (m[2] != null) return m[2];
  try { return JSON.parse(`"${m[1]}"`); } catch (e) { return m[1]; }
}

/** Copia la URL y la clave de la flota desde la configuración de EDMC (config.toml o, en versiones antiguas, el registro). */
function readEdmcSkull() {
  if (process.platform !== 'win32' && !process.env.ED_BUBBLE_EDMC_CONFIG) return { ok: false, error: 'Solo en Windows' };
  // EDMC 6 y posteriores: %LOCALAPPDATA%\EDMarketConnector\config.toml
  const tomlFile = process.env.ED_BUBBLE_EDMC_CONFIG || path.join(process.env.LOCALAPPDATA || path.join(require('os').homedir(), 'AppData', 'Local'), 'EDMarketConnector', 'config.toml');
  try {
    const text = fs.readFileSync(tomlFile, 'utf8');
    const url = tomlSetting(text, 'skullmining_url').trim(); const token = tomlSetting(text, 'skullmining_token').trim();
    if (url && token) return { ok: true, url, token };
  } catch (e) { /* sin config.toml: EDMC antiguo */ }
  if (process.platform !== 'win32') return { ok: false, error: 'No encuentro la URL o la clave en los ajustes de Skull Mining en EDMC.' };
  // EDMC 5: registro de Windows
  const { execFileSync } = require('child_process');
  const get = (name) => {
    try {
      const out = execFileSync('reg', ['query', 'HKCU\\Software\\Marginal\\EDMarketConnector', '/v', name], { encoding: 'utf8', windowsHide: true });
      const m = out.match(new RegExp(`${name}\\s+REG_\\w+\\s+(.+)`, 'i'));
      return m ? m[1].trim() : '';
    } catch (e) { return ''; }
  };
  const url = get('skullmining_url'); const token = get('skullmining_token');
  if (!url || !token) return { ok: false, error: 'No encuentro la URL o la clave en los ajustes de Skull Mining en EDMC.' };
  return { ok: true, url, token };
}

/* ---------- Datos en vivo: EDDN (core/eddn.js y core/live.js) ---------- */
const live = new LiveData();
let eddn = null; // receptor (solo si está activado en Ajustes)
let liveFile = null;
let liveSaveTimer = null;
let liveCache = { key: null, view: null };
let liveNeedKeys = '';
let pushTimer = null;
// todas las mercancías que puede pedir una construcción: sus ofertas se guardan aunque aún no te falten
const COL_KEYS = (() => { try { return [...new Set(require('../core/colcosts').costList().flatMap((b) => b.cargo.map((c) => c.key)))]; } catch (e) { return []; } })();

let buildsFile = null; // builds.json (lista de deseos de Equipo)
let wishState = { at: 0, sig: null, mods: [], ships: [] };
/** Módulos y naves de tus builds que aún no tienes (para buscarlos en EDDN). Se recalcula cada 10 s como mucho. */
function wishFor(st) {
  const now = Date.now();
  if (now - wishState.at < 10000) return wishState;
  wishState.at = now;
  let list = [];
  try { list = JSON.parse(fs.readFileSync(buildsFile, 'utf8')); } catch (e) { list = []; }
  const fleet = st.fleet || {};
  const { fleetOfType, fleetTypes } = require('../core/model');
  const owned = new Set([...fleetTypes(fleet), ...(((st.cmdr.extra || {}).fleet) || []).map((x) => String(x.type || '').toLowerCase())]);
  const mods = new Map(); const ships = new Map();
  for (const b of Array.isArray(list) ? list : []) {
    const f = fleetOfType(fleet, b.ship);
    for (const it of b.wish || []) {
      if ((it.kind !== 'buy' && it.kind !== 'add') || !it.item) continue;
      const h = f && (f.modules || []).find((m) => m.slot && String(m.slot).toLowerCase() === String(it.slot).toLowerCase());
      if (h && h.item === it.item) continue;
      const sym = String(it.item).toLowerCase();
      if (!mods.has(sym)) { const i = require('../core/builds').moduleInfo(it.item); mods.set(sym, i ? `${i.cls != null ? i.cls : ''}${i.rating || ''} ${i.name}`.trim() : it.item); }
    }
    if (b.ship && !owned.has(String(b.ship).toLowerCase())) ships.set(String(b.ship).toLowerCase(), b.shipName || b.ship);
  }
  const sig = JSON.stringify([[...mods.keys()], [...ships.keys()]]);
  wishState = { at: now, sig, mods: [...mods.keys()], ships: [...ships.keys()], names: Object.fromEntries([...mods, ...ships]) };
  live.x.setWish(wishState.mods, wishState.ships);
  return wishState;
}

/** Materiales de Odyssey que te faltan para las mejoras de ingeniero alcanzables de tu equipo actual. */
function odyWanted(snap) {
  const M = snap.view.mods;
  if (!M) return [];
  const want = new Set();
  for (const r of [M.suit, ...Object.values(M.weapons || {})]) {
    if (!r || !r.free) continue;
    for (const m of r.list || []) if (!m.installed && m.reachable) for (const x of m.materials) if (!x.ok) want.add(x.key);
  }
  return [...want];
}

function eddnPrefs() { return { enabled: true, radius: 40, ...(settings.eddn || {}) }; }
function eddnWatchList() { return Array.isArray(settings.eddnWatch) ? settings.eddnWatch : []; }

function liveSave() {
  if (!liveFile || !live.dirty) return;
  try { fs.writeFileSync(liveFile, JSON.stringify(live.toJSON())); live.dirty = false; } catch (e) { logLine(`[eddn] guardar: ${e.message}`); }
}

/** Materiales que faltan en las construcciones sin terminar: { clave: { name, remaining } }. */
function liveNeeds(snap) {
  const need = {};
  for (const d of (snap.view.col && snap.view.col.depots) || []) {
    if (d.complete || d.failed) continue;
    for (const r of d.resources || []) if (r.remaining > 0) { const n = need[r.key]; need[r.key] = { name: r.name, remaining: Math.max(r.remaining, n ? n.remaining : 0) }; }
  }
  return need;
}

/** Lo que la ventana necesita de los datos en vivo (se recalcula solo si algo ha cambiado). */
function liveViewFor(snap) {
  const st = snap.state; const P = eddnPrefs();
  const origin = Array.isArray(st.location.starPos) ? st.location.starPos : null;
  const need = liveNeeds(snap);
  const keys = Object.keys(need).sort();
  const nk = keys.join(',');
  if (nk !== liveNeedKeys) { liveNeedKeys = nk; live.setTrackKeys([...COL_KEYS, ...keys]); }
  const cargo = (st.cargo && st.cargo.inventory) || [];
  const here = st.location.system || null;
  // configuración de los vigilantes que dependen del estado: ruta de comercio y lista de deseos
  live.x.setTradeRoute(st.tradeRoute && st.tradeRoute.hops, liveKey);
  const wish = wishFor(st);
  const wantMats = odyWanted(snap);
  const legs = (st.routeFull && st.routeFull.length ? st.routeFull : st.route || []).map((x) => x.system);
  const dest = legs.length ? legs[legs.length - 1] : null; // destino de la ruta trazada
  const base = [origin && origin.join(','), nk, P.radius, P.enabled, here, cargo.map((i) => i.key).join(','), eddn ? `${eddn.status().connected}|${eddn.status().error}` : '-', wish.sig, wantMats.join(','), legs.join(','), st.tradeRoute && st.tradeRoute.at].join('|');
  const key = `${live.version}|${base}`;
  if (liveCache.key === key) return liveCache.view;
  const now = Date.now();
  // muchos mensajes seguidos: como mucho un recálculo cada 2 s si solo han cambiado los datos de EDDN
  if (liveCache.base === base && liveCache.view && now - liveCache.at < 2000) return liveCache.view;
  const offers = live.offersNear(keys, origin, P.radius, now).map((o) => ({ station: o.station, system: o.sysName, key: o.key, name: need[o.key].name, stock: o.stock, buy: o.buy, t: o.t, rx: o.rx, carrier: o.carrier, dist: o.dist, fresh: o.rx > live.seen.col }));
  const names = Object.fromEntries(cargo.map((i) => [i.key, i.name]));
  const prohibitedHere = here ? live.prohibitedIn(here, cargo.map((i) => i.key)).sort((a, b) => b.t - a.t).slice(0, 40).map((x) => ({ ...x, names: x.keys.map((k) => names[k] || k) })) : [];
  const watch = live.watchView(origin, now);
  const view = {
    enabled: P.enabled, radius: P.radius, status: eddn ? eddn.status() : { running: false, connected: false },
    watch, here, hereWatched: here ? live.isWatched(here) : false, tracked: st.powerplay.tracked || null,
    trackedWatched: st.powerplay.tracked ? live.isWatched(st.powerplay.tracked) : false,
    offers, colUnseen: offers.filter((o) => o.fresh).length, bgsUnseen: watch.reduce((t, w) => t + w.unseen, 0),
    prohibitedHere, hasOrigin: !!origin, seen: { ...live.seen },
    alertInfo: { bgs: live.bgsAlert(now), need, cap: st.ship.cargoCapacity || 0 },
    // más datos de EDDN
    trade: live.x.tradeView(),
    tradeInfo: st.tradeRoute && st.tradeRoute.hops ? { at: Date.parse(st.tradeRoute.at) || 0, hops: st.tradeRoute.hops, from: Math.max(0, st.tradeRoute.hops.findIndex((h) => String(h.from.station).toLowerCase() === String(st.location.station || '').toLowerCase())) } : null,
    wish: live.x.wishView(origin, now), wishNames: wish.names || {},
    carriers: { followed: live.x.followedView(origin), here: here ? live.x.carriersIn(here, origin, now) : [], dest: dest && dest !== here ? live.x.carriersIn(dest, origin, now) : [], destName: dest && dest !== here ? dest : null },
    bars: live.x.barsNear(origin, 100, wantMats, now).map((b) => ({ ...b, match: b.match.map((x) => ({ ...x, name: require('../core/odymods').MAT_NAMES[x.key] || x.key })) })), wantMats,
    signals: live.x.signalsNear(origin, 80, now),
    codexHere: here ? live.x.codexIn(here) : {}, codexNear: live.x.codexNear(origin, 100, now),
    route: live.x.routeView(legs, now),
    xseen: { ...live.x.seen },
  };
  view.wishUnseen = Object.values(view.wish).flat().filter((x) => x.fresh).length;
  view.carrierUnseen = view.carriers.followed.filter((c) => c.fresh).length;
  view.barUnseen = view.bars.filter((b) => b.fresh && b.match.length).length;
  liveCache = { key, base, at: now, view };
  return view;
}

/** Avisos de la cabecera que salen de los datos en vivo. */
function liveAlerts(L) {
  const out = [];
  if (L.prohibitedHere.length) {
    const names = [...new Set(L.prohibitedHere.flatMap((x) => x.names))];
    out.push({ level: 'warn', kind: 'prohibited', goto: 'comercio', text: names.length === 1 ? `Prohibido aquí: ${names[0]}` : `Prohibido aquí: ${names.length} mercancías`,
      title: `${L.prohibitedHere.slice(0, 6).map((x) => `${x.station || 'Estación'}: ${x.names.join(', ')}`).join(' · ')}${L.prohibitedHere.length > 6 ? ` · y ${L.prohibitedHere.length - 6} estaciones más` : ''}` });
  }
  const b = L.alertInfo.bgs;
  if (b) {
    const t = `${b.system}: ${b.text}`;
    out.push({ level: 'warn', kind: 'bgs', goto: 'powerplay', tab: 'watch', text: t.length > 70 ? `${t.slice(0, 68)}…` : t, title: b.more ? `Y ${b.more} cambio${b.more === 1 ? '' : 's'} más en tus sistemas vigilados` : t });
  }
  const { need, cap } = L.alertInfo;
  const hit = L.offers.find((o) => o.fresh && Date.now() - o.rx < 3600000 && o.stock >= Math.min(need[o.key].remaining, cap || need[o.key].remaining));
  if (hit) out.push({ level: 'info', kind: 'colLive', goto: 'colonizacion', tab: 'live', text: `${hit.name}: ${Math.round(hit.stock).toLocaleString('es-ES')} t a ${hit.dist.toFixed(0)} al`, title: `${hit.station} · ${hit.system} (EDDN)` });
  const now = Date.now();
  const nf0 = (x) => Math.round(x).toLocaleString('es-ES');
  // ruta de comercio: una parada pendiente que ha empeorado desde que se calculó
  const R = L.tradeInfo;
  if (R) {
    const bad = Object.values(L.trade).filter((x) => x.bad && x.hop >= R.from && x.t > R.at).sort((a, b) => a.hop - b.hop)[0];
    if (bad) {
      const where = bad.kind === 'buy' ? R.hops[bad.hop].from.station : R.hops[bad.hop].to.station;
      const text = bad.price === 0 ? `Ruta: ${bad.kind === 'buy' ? 'ya no venden' : 'ya no compran'} ${bad.name} en ${where}`
        : bad.short ? `Ruta: ${bad.kind === 'buy' ? 'solo' : 'demanda de'} ${nf0(bad.qty)} t de ${bad.name} en ${where}`
          : `Ruta: ${bad.name} en ${where} a ${nf0(bad.price)} cr (${bad.delta > 0 ? '+' : '−'}${Math.abs(bad.delta * 100).toFixed(0)} %)`;
      out.push({ level: 'warn', kind: 'trade', goto: 'comercio', text, title: `Tramo ${bad.hop + 1} · previsto ${nf0(bad.planned)} cr para ${nf0(bad.amount)} t (EDDN)` });
    }
  }
  // lista de deseos: dónde se acaba de ver algo que buscas
  const w = Object.entries(L.wish).flatMap(([sym, list]) => list.map((x) => ({ ...x, sym }))).filter((x) => x.fresh && now - x.rx < 3600000).sort((a, b) => (a.dist ?? 1e9) - (b.dist ?? 1e9))[0];
  if (w) out.push({ level: 'info', kind: 'wish', goto: 'equipo', tab: 'wish', text: `${L.wishNames[w.sym] || w.sym}: ${w.station}${w.dist != null ? ` (${nf0(w.dist)} al)` : ''}`, title: `${w.kind === 'ship' ? 'Nave' : 'Módulo'} de tu lista de deseos · ${w.system} (EDDN)` });
  // portanaves que sigues: ha cambiado de sistema
  const c = L.carriers.followed.filter((x) => x.fresh && now - x.rx < 2 * 3600000).sort((a, b) => b.rx - a.rx)[0];
  if (c) out.push({ level: 'info', kind: 'carrier', goto: 'carrier', tab: 'others', text: `${c.name || c.cs} → ${c.system}${c.dist != null ? ` (${nf0(c.dist)} al)` : ''}`, title: `${c.cs}${c.prev ? ` · antes en ${c.prev}` : ''} (EDDN)` });
  // bartender cerca con un material que te falta
  const b2 = L.bars.find((x) => x.fresh && x.match.length && now - x.rx < 3600000);
  if (b2) {
    const MAT = require('../core/odymods').MAT_NAMES;
    out.push({ level: 'info', kind: 'bartender', goto: 'carrier', tab: 'others', text: `Bartender: ${MAT[b2.match[0].key] || b2.match[0].key}${b2.match.length > 1 ? ` y ${b2.match.length - 1} más` : ''} (${nf0(b2.dist)} al)`, title: `${b2.name || b2.cs} · ${b2.system} (EDDN)` });
  }
  return out;
}

/** Añade al snapshot los datos en vivo y sus avisos. */
function decorateLive(snap) {
  if (!snap || !snap.view) return snap;
  // destino del juego en este sistema sin coordenadas conocidas: las que hayamos visto antes (tuyas o de EDDN)
  try {
    const d = snap.state.destination || {};
    if (d.name && d.system != null && d.system === snap.state.location.systemAddress && !(snap.state.settlements || {})[String(d.name).toLowerCase()]) {
      const hit = live.x.settlementAt(d.system, d.name);
      if (hit && engine) setImmediate(() => engine.addSettlement({ ...hit, src: 'eddn' }));
    }
  } catch (e) { logLine(`[eddn] asentamiento: ${e.message}`); }
  if (!snap.view.baseAlerts) snap.view.baseAlerts = snap.view.alerts;
  if (snap.view.bgs) snap.view.bgs.net = bgsStatus(); // BGS: estado del tick y si hay webhook (sin la URL)
  try {
    snap.view.live = liveViewFor(snap);
    snap.view.alerts = require('../core/derive').sortAlerts([...snap.view.baseAlerts, ...liveAlerts(snap.view.live)]);
  } catch (e) { logLine(`[eddn] vista: ${e.message}`); }
  return snap;
}

/** Reenvía a la ventana el último snapshot con los datos en vivo al día (como mucho una vez por segundo). */
function pushLive() {
  liveCache.at = 0; // que el próximo recálculo no espere
  if (pushTimer) return;
  pushTimer = setTimeout(() => {
    pushTimer = null;
    if (!last) return;
    decorateLive(last);
    broadcast('ed:update', last);
  }, 1000);
}

function onEddnMessage(m) {
  const r = live.ingest(m);
  if (r.stfact != null) hereFactsChanged();
  if (r.system) {
    if (r.system.event && engine) engine.addRemoteControl(r.system.event, 'eddn');
    if (r.system.items.length) pushLive();
  }
  if (r.offers.length && last) {
    const need = liveNeeds(last);
    if (r.offers.some((o) => need[o.key])) pushLive();
  }
  if (r.trade || r.mods || r.bar) pushLive();
  if (r.carrier && last && (r.carrier.followed || String(r.carrier.sysName).toLowerCase() === String(last.state.location.system || '').toLowerCase())) pushLive();
  // el mercado de una estación de tu sistema puede cambiar el aviso de prohibidos
  if (r.market && last && last.state.location.system && String(m.message.systemName || '').toLowerCase() === String(last.state.location.system).toLowerCase()) pushLive();
}

function eddnApply() {
  const P = eddnPrefs();
  if (P.enabled && !eddn) {
    // solo desarrollo: ED_BUBBLE_EDDN=host:puerto (p. ej. un servidor de prueba local)
    const dev = /^([^:]+):(\d+)$/.exec(process.env.ED_BUBBLE_EDDN || '');
    eddn = new EddnReceiver(dev ? { host: dev[1], port: Number(dev[2]) } : {});
    eddn.on('message', onEddnMessage);
    eddn.on('consumer-error', (e) => logLine(`[eddn] error al procesar un mensaje: ${e && e.stack ? e.stack : e}`));
    eddn.on('status', (st) => { if (st.error) logLine(`[eddn] ${st.error}`); liveCache.key = null; pushLive(); });
    eddn.start();
    logLine('[eddn] receptor activado');
  } else if (!P.enabled && eddn) {
    eddn.stop(); eddn.removeAllListeners(); eddn = null;
    logLine('[eddn] receptor desactivado');
  }
  liveCache.key = null;
  pushLive();
}

/** Foto de partida de un sistema vigilado (Spansh), para tener con qué comparar desde el principio. */
async function seedWatched(name) {
  try {
    const y = await spansh.system(name);
    if (!y || y.id64 == null) return;
    const d = await spansh.dump(y.id64);
    if (!d) return;
    const r = live.seedFromDump(d);
    if (r && r.event && engine) engine.addRemoteControl(r.event, 'spansh');
    liveCache.key = null; pushLive();
  } catch (e) { logLine(`[eddn] Spansh para ${name}: ${e.message}`); }
}

const backoff = createBackoff({ log: (m) => logLine(m) });
const spanshOffline = () => process.env.ED_BUBBLE_OFFLINE === '1';
const spanshWait = (k) => backoff.wait(k);
const spanshFail = (k, l, e) => backoff.fail(k, l, e);
const spanshOk = (k) => backoff.ok(k);

/** Estaciones y portanaves del sistema actual (Spansh), para la tarjeta de Vuelo. */
let hereInfo = null; let hereName = null;
async function lookHere(snap) {
  const name = snap.state.location.system;
  if (!name || name === hereName || spanshOffline() || spanshWait(`here:${name}`)) return;
  hereName = name; hereInfo = null;
  try {
    const y = await spansh.system(name);
    if (hereName !== name) return;
    const sa = y && y.id64 != null ? y.id64 : snap.state.location.systemAddress ?? null;
    hereInfo = y ? { system: y.name, id64: sa, stations: y.stations, at: Date.now() } : { system: name, id64: sa, stations: [], at: Date.now() };
    spanshOk(`here:${name}`);
  } catch (e) {
    spanshFail(`here:${name}`, `sistema ${name}`, e);
    if (hereName !== name) return; // respuesta de un sistema que ya no es el actual: no pisa el estado del nuevo
    hereInfo = { system: name, error: e.message }; hereName = null;
  }
  broadcast('ed:here', hereView());
}

/**
 * Estaciones de Spansh corregidas con lo que ha visto el juego (tu diario o EDDN): obras que siguen en obras,
 * construcciones ya terminadas, asentamientos de superficie y estaciones que Spansh aún no tiene.
 */
function withFacts(y) {
  if (!y || y.id64 == null || !Array.isArray(y.stations)) return y;
  const f = live.x.factsFor(y.id64);
  return f.length ? { ...y, stations: spansh.applyFacts(y.stations, f) } : y;
}
const hereView = () => (hereInfo && !hereInfo.error ? withFacts(hereInfo) : hereInfo);
let hereFactsRev = 0;
/** Si lo último que ha visto el juego es del sistema actual, se vuelve a mandar la lista. */
function hereFactsChanged() {
  const rev = live.x.factsRev || 0;
  if (rev === hereFactsRev) return;
  hereFactsRev = rev;
  if (hereInfo && hereInfo.id64 != null && String(live.x.lastFactSa) === String(hereInfo.id64)) broadcast('ed:here', hereView());
}

/** Valores de especies biológicas que aún no se saben (predichas en este cuerpo, muestreadas o sin vender), desde Spansh. */
const bioValTried = new Set();
let bioValBusy = false;
async function lookBioValues(snap) {
  if (bioValBusy || spanshOffline()) return;
  const X = snap.state.exploration;
  const nk = require('../core/exploration').nameKey;
  const names = new Set();
  for (const x of X.unsold.bio) if (x.name) names.add(x.name);
  for (const g of Object.values(snap.state.bio || {})) for (const x of Object.values(g)) if (x.species) names.add(x.species);
  const here = snap.state.status.bodyName || (snap.state.location.approach || {}).body;
  const info = here && bodyInfo[here];
  if (info) for (const p of info.predictions || []) if (p.species) names.add(p.species);
  const sb = X.sysBio && X.sysBio.address === snap.state.location.systemAddress ? X.sysBio.bodies : {};
  for (const l of Object.values(sb)) for (const n of l) names.add(n.species);
  const todo = [...names].filter((n) => / /.test(n) && X.bioValues[nk(n)] == null && !bioValTried.has(n.toLowerCase()) && !spanshWait(`bioval:${n.toLowerCase()}`)).slice(0, 12);
  if (!todo.length) return;
  bioValBusy = true;
  for (const n of todo) {
    // solo se da por consultada si Spansh respondió; si falla, se reintenta con espera creciente (core/backoff.js)
    try {
      const v = await spansh.speciesValue(n);
      bioValTried.add(n.toLowerCase()); spanshOk(`bioval:${n.toLowerCase()}`);
      if (v) engine.learnBioValues({ [nk(n)]: v });
    } catch (e) { spanshFail(`bioval:${n.toLowerCase()}`, `valor de ${n}`, e); }
  }
  bioValBusy = false;
}

/** Exploración: cuerpos del sistema actual según Spansh (los que aún no has escaneado y si alguien lo ha subido). */
let exploreLooked = null;
let saveExplore = () => {};
let commNames = {};
let learnCommodityNames = () => {};
async function lookExplore(snap) {
  const addr = snap.state.exploration && snap.state.exploration.system.address;
  if (addr == null || addr === exploreLooked || spanshOffline() || spanshWait(`explore:${addr}`)) return;
  exploreLooked = addr;
  try {
    const d = await spansh.dump(addr);
    if (exploreLooked !== addr) return;
    if (d) live.addDumpStations(d); // mercancías prohibidas de cada estación (aviso de carga prohibida)
    engine.setSpanshSystem(addr, d && Array.isArray(d.bodies) ? d.bodies : null);
    spanshOk(`explore:${addr}`);
  } catch (e) {
    if (exploreLooked !== addr) return; // ya estás en otro sistema: este fallo no es de ahora
    if (/ 404/.test(e.message)) engine.setSpanshSystem(addr, null);
    else { engine.setSpanshSystem(addr, null, e.message); exploreLooked = null; spanshFail(`explore:${addr}`, 'volcado para Exploración', e); }
  }
}

/** Gravedad del cuerpo al que te acercas, desde Spansh (Status.json solo la da a pie). */
let bodyLooked = null;
let bodyPartial = false; // la última consulta a Spansh falló: se reintenta cuando acabe la espera
const bodyInfo = {}; // por nombre, para la ventana aunque se abra después de la consulta
/**
 * Especies posibles de un cuerpo (reglas de SrvSurvey) con los géneros ya conocidos: los del DSS (diario) o,
 * si no, los que otros subieron a Spansh. Sin predicción si el cuerpo no se puede pisar o si sus señales
 * (FSS, tuyo o de Spansh) no incluyen ninguna biológica.
 */
function predictBody(me, list, pos, jb, rawDump, bioScans) {
  jb = jb || {};
  const genusKeys = (jb.genuses || []).length ? jb.genuses.map((g) => g.key) : ((rawDump && rawDump.signals && rawDump.signals.genuses) || []);
  const genusName = (g) => GENUS_KEYS[String(g || '').replace(/^\$Codex_Ent_|(_Genus)?_Name;$/g, '')];
  const known = {
    genus: genusKeys.map(genusName).filter(Boolean),
    // especie ya muestreada, indexada por el género real de las reglas (no por la primera palabra del nombre)
    species: Object.fromEntries(Object.values(bioScans || {}).filter((x) => x.species && genusName(x.genusKey)).map((x) => [genusName(x.genusKey), x.species])),
  };
  const jSig = jb.signals || null;
  const bioCount = ((jSig || []).find((x) => x.key === 'biological') || {}).count || 0;
  const dSig = rawDump && rawDump.signals && rawDump.signals.signals ? rawDump.signals.signals : null;
  const spBio = dSig ? dSig['$SAA_SignalType_Biological;'] || 0 : 0;
  known.allGenusKnown = known.genus.length > 0 && known.genus.length >= (bioCount || spBio);
  const noBio = !bioCount && !spBio && !known.genus.length && !!((jSig && jSig.length) || (dSig && Object.keys(dSig).length));
  const predictions = me.landable === false || noBio ? [] : biopredict.predict(biopredict.bodyProps(me, list, pos), known);
  return { knownGenus: known.genus, predictions, noBio, bio: bioCount || spBio };
}

/** Especies posibles de cada cuerpo del sistema con señales biológicas (para Exobiología › Este sistema). */
let sysBioLooked = null;
let sysBioPartial = false; // se calculó sin el volcado de Spansh porque falló: se reintenta cuando acabe la espera
async function lookSystemBio(snap) {
  const addr = snap.state.location.systemAddress;
  if (addr == null) return;
  const bodies = snap.state.bodies || {};
  const key = `${addr}|${Object.values(bodies).filter((x) => x.scan).length}|${Object.values(bodies).reduce((n, x) => n + (x.genuses || []).length, 0)}`;
  const dumpKey = `dump:${addr}`;
  if (key === sysBioLooked && !(sysBioPartial && !spanshOffline() && !spanshWait(dumpKey))) return;
  sysBioLooked = key; sysBioPartial = false;
  let dumpSys = null;
  if (!spanshOffline() && !spanshWait(dumpKey)) {
    try { dumpSys = await spansh.dump(addr); spanshOk(dumpKey); } catch (e) { if (/ 404/.test(e.message)) spanshOk(dumpKey); else { sysBioPartial = true; spanshFail(dumpKey, 'volcado del sistema', e); } } // sin Spansh: solo el diario
  } else if (!spanshOffline()) sysBioPartial = true;
  try {
    const all = new Map();
    for (const x of (dumpSys && dumpSys.bodies) || []) all.set(x.bodyId, biopredict.normBody(x, 'spansh'));
    for (const x of Object.values(bodies)) if (x.scan && x.scan.BodyID != null && (x.scan.SystemAddress == null || x.scan.SystemAddress === addr)) all.set(x.scan.BodyID, biopredict.normBody(x.scan, 'journal'));
    const list = [...all.values()];
    const pos = snap.state.location.starPos || (dumpSys && dumpSys.coords ? [dumpSys.coords.x, dumpSys.coords.y, dumpSys.coords.z] : null);
    const out = {};
    for (const me of list) {
      if (me.star) continue;
      const jb = Object.values(bodies).find((x) => x.id === me.id) || {};
      const rawDump = ((dumpSys && dumpSys.bodies) || []).find((x) => x.bodyId === me.id);
      const r = predictBody(me, list, pos, jb, rawDump, (snap.state.bio || {})[me.id]);
      if (!r.bio) continue;
      const seen = new Map(); for (const p of r.predictions) if (!seen.has(p.species)) seen.set(p.species, { genus: p.genus, species: p.species });
      out[me.id] = [...seen.values()];
    }
    engine.setSystemBio(addr, out);
  } catch (e) { logLine(`[bio] predicción del sistema: ${e.message}`); }
}

async function lookBody(snap) {
  let a = snap.state.location.approach;
  // sin ApproachBody (p. ej. la app se abrió ya en la superficie): el cuerpo de Status.json y su BodyID del escaneo
  if (!a || a.bodyId == null) {
    const name = snap.state.status && snap.state.status.bodyName;
    const jb = name && snap.state.bodies && snap.state.bodies[name];
    if (jb && jb.id != null && snap.state.location.systemAddress != null) a = { body: name, bodyId: jb.id, systemAddress: snap.state.location.systemAddress };
  }
  const id = a && a.bodyId != null && a.systemAddress != null ? spansh.bodyId64(a.systemAddress, a.bodyId) : null;
  if (!id) return;
  // se vuelve a calcular si llegan escaneos nuevos del sistema (FSS, sondas) o géneros del DSS
  const bodies = snap.state.bodies || {};
  const jb = bodies[a.body] || {};
  const key = `${id}|${Object.values(bodies).filter((x) => x.scan).length}|${(jb.genuses || []).length}|${Object.keys((snap.state.bio || {})[a.bodyId] || {}).length}`;
  const bodyKey = `body:${id}`; const dumpKey = `dump:${a.systemAddress}`;
  if (key === bodyLooked && !(bodyPartial && !spanshOffline() && !spanshWait(bodyKey) && !spanshWait(dumpKey))) return;
  bodyLooked = key; bodyPartial = false;
  let info = { body: a.body };
  if (!spanshOffline() && !spanshWait(bodyKey)) {
    try { const b = await spansh.body(id); spanshOk(bodyKey); if (b) info = { ...b, body: a.body }; } catch (e) { if (/ 404/.test(e.message)) spanshOk(bodyKey); else { bodyPartial = true; spanshFail(bodyKey, `cuerpo ${a.body}`, e); } }
  } else if (!spanshOffline()) bodyPartial = true;
  if (info.species) engine.learnBioValues(Object.fromEntries(info.species.filter((x) => x.species && x.value).map((x) => [require('../core/exploration').nameKey(x.species), x.value])));
  // predicción de exobiología con los datos del diario y, para lo que falte, el volcado de Spansh
  try {
    let dumpSys = null;
    if (!spanshOffline() && !spanshWait(dumpKey)) {
      try { dumpSys = await spansh.dump(a.systemAddress); spanshOk(dumpKey); } catch (e) { if (/ 404/.test(e.message)) spanshOk(dumpKey); else { bodyPartial = true; spanshFail(dumpKey, 'volcado del sistema', e); } }
    } else if (!spanshOffline()) bodyPartial = true;
    const all = new Map();
    for (const x of (dumpSys && dumpSys.bodies) || []) all.set(x.bodyId, biopredict.normBody(x, 'spansh'));
    for (const x of Object.values(bodies)) if (x.scan && x.scan.BodyID != null && (x.scan.SystemAddress == null || x.scan.SystemAddress === a.systemAddress)) all.set(x.scan.BodyID, biopredict.normBody(x.scan, 'journal'));
    const list = [...all.values()];
    const me = all.get(a.bodyId);
    if (me && !me.star) {
      // si Spansh no tenía la ficha del cuerpo, sus datos físicos salen del volcado
      if (info.gravity == null && me.gravity != null) info.gravity = me.gravity * 10 / 9.80665;
      if (info.temperature == null && me.temp != null) info.temperature = me.temp;
      if (info.radius == null && me.radius != null) info.radius = me.radius / 1000;
      if (!info.subtype && me.planetClass) info.subtype = me.planetClass;
      const pos = snap.state.location.starPos || (dumpSys && dumpSys.coords ? [dumpSys.coords.x, dumpSys.coords.y, dumpSys.coords.z] : null);
      const rawDump = ((dumpSys && dumpSys.bodies) || []).find((x) => x.bodyId === a.bodyId);
      const r = predictBody(me, list, pos, jb, rawDump, (snap.state.bio || {})[a.bodyId]);
      info.knownGenus = r.knownGenus;
      info.predictions = r.predictions;
      if (r.noBio) info.noBio = true;
      info.predictionSource = jb.scan ? 'journal' : 'spansh';
      info.region = biopredict.regionName(biopredict.regionAt(pos));
    }
  } catch (e) { logLine(`[bio] predicción: ${e.message}`); }
  bodyInfo[a.body] = info;
  broadcast('ed:body', bodyInfo[a.body]);
}
// claves de género del juego (SAASignalsFound) → nombre de género de las reglas
const GENUS_KEYS = { Bacterial: 'Bacterium', Fonticulus: 'Fonticulua', Shrubs: 'Frutexa', Tussocks: 'Tussock', Cactoid: 'Cactoida', Clypeus: 'Clypeus', Conchas: 'Concha',
  Electricae: 'Electricae', Fumerolas: 'Fumerola', Fungoids: 'Fungoida', Osseus: 'Osseus', Recepta: 'Recepta', Stratum: 'Stratum', Tubus: 'Tubus', Aleoids: 'Aleoida',
  Vents: 'Amphora Plant', Sphere: 'Luteolum Anemone', Cone: 'Bark Mounds', Brancae: 'Brain Trees', Ground_Struct_Ice: 'Crystalline Shards', Tubers: 'Roseum Sinuous Tubers' };

async function lookFuelStops(snap) {
  const p = snap.view.fuelPlan;
  if (!p || p.ok || process.env.ED_BUBBLE_OFFLINE === '1' || spanshWait('fuelstops')) return;
  const route = snap.state.route;
  const cands = route.slice(0, p.reachable + 1).map((x) => x.system).reverse().slice(0, 25); // los más lejanos primero
  const key = cands.join('|');
  if (fuelStops.key === key || fuelStops.busy) return;
  fuelStops.key = key; fuelStops.busy = true;
  for (const name of cands) {
    if (fuelStops.systems[name] !== undefined) continue;
    try {
      const y = await spansh.system(name);
      const st = y ? y.stations.filter((x) => x.services && x.services.refuel && !/carrier/i.test(x.type || '')).sort((a, b) => (a.distance ?? 1e12) - (b.distance ?? 1e12)) : [];
      fuelStops.systems[name] = st.length ? { name: st[0].name, label: st[0].label, ls: st[0].distance, pad: st[0].pad, icon: st[0].icon, count: st.length } : null;
    } catch (e) { fuelStops.key = null; spanshFail('fuelstops', 'paradas de combustible', e); break; } // sin red: se reintenta con espera creciente
    spanshOk('fuelstops');
    broadcast('ed:fuelstops', fuelStops.systems);
  }
  fuelStops.busy = false;
}
let controls = { error: 'Cargando controles…' };
const keys = new KeySender({ simulate: process.env.ED_BUBBLE_SIMULATE === '1' || undefined });

/** Lee los controles (preset activo del juego o archivo elegido) y avisa a la ventana. */
let controlsRetry = null;
function loadControls() {
  clearTimeout(controlsRetry); controlsRetry = null;
  const prev = controls;
  const next = settings.bindsFile ? binds.loadFile(settings.bindsFile) : binds.loadActive(process.env.ED_BINDINGS_FOLDER || undefined);
  // Lectura fallida a mitad de que el juego reescriba el archivo: se conservan los controles buenos y se reintenta
  // (si no, «Trazar ruta» queda desactivado y falla con «faltan teclas» hasta el siguiente cambio en la carpeta)
  if (next.error && (next.code === 'read' || next.code === 'format') && prev && prev.binds && !prev.error) {
    logLine(`[controles] ${next.error} · se conservan los anteriores y se reintenta`);
    controlsRetry = setTimeout(loadControls, 3000);
    return;
  }
  controls = next;
  controls.source = settings.bindsFile ? 'file' : 'auto';
  if (controls.error) { console.warn('[controles]', controls.error); logLine(`[controles] ${controls.error}`); }
  else console.log(`[controles] preset ${controls.preset} (${Object.keys(controls.binds).length} acciones de teclado)`);
  watchControls();
  broadcast('ed:controls', controlsInfo());
}

function controlsInfo() {
  return {
    preset: controls.preset || null, error: controls.error || null, code: controls.code || null,
    source: controls.source, file: controls.file || null, folder: controls.folder || null,
    defaultFolder: process.env.ED_BINDINGS_FOLDER || binds.defaultBindingsFolder(),
    simulate: keys.simulate, actions: actions.describe(controls.binds), check: controls.error ? null : actions.checkControls(controls),
    cameraHelp: controls.error ? null : actions.cameraHelp(controls),
    names: actions.BIND_NAMES,
  };
}

/** Recarga los controles cuando el comandante los cambia en el juego (vigila su carpeta). */
let ctlWatch = null;
function watchControls() {
  const folder = controls.folder || process.env.ED_BINDINGS_FOLDER || binds.defaultBindingsFolder();
  if (ctlWatch && ctlWatch.folder === folder) return;
  if (ctlWatch) { try { ctlWatch.w.close(); } catch (e) { /* ya cerrado */ } ctlWatch = null; }
  let t = null;
  try {
    ctlWatch = { folder, w: fs.watch(folder, () => { clearTimeout(t); t = setTimeout(loadControls, 800); }) };
  } catch (e) { console.warn('[controles] no puedo vigilar', folder, e.message); }
}

/* ---------- Cliente web para tablet ---------- */
// Canales que la tablet no puede usar: abren diálogos o ventanas en el PC, o tocan el propio servidor
const WEB_DENY = new Set(['ed:bgs-webhook-paste', 'ed:bgs-webhook-clear', 'ed:binds-import', 'ed:link-pick-file', 'ed:link-pick-icon', 'ed:display-move', 'ed:open-data', 'ed:binds-folder', 'ed:web-newpin', 'ed:web-qr-url']);
// PIN: siempre de 8 cifras; si en los ajustes hay uno de 6 (versiones anteriores) se cambia por uno de 8 (las tablets ya emparejadas siguen entrando con su token)
function webPin() {
  if (!/^\d{8}$/.test(String(settings.webPin || ''))) { settings.webPin = webAuth.newPin(); persistSettings(); }
  return settings.webPin;
}
// Sesiones de las tablets (solo los hashes de los tokens, en web-sessions.json de la carpeta de datos)
let webSessions = null;
function getWebSessions() {
  if (!webSessions) webSessions = webAuth.createSessions({ file: path.join(app.getPath('userData'), 'web-sessions.json'), log: (m) => { console.warn(m); logLine(m); } });
  return webSessions;
}
let webQrUrl = null; // dirección elegida para el QR (solo en esta sesión de la app)
/** Estado del servidor de la tablet. El PIN solo se enseña en la ventana del PC (ctx.web = pedido desde una tablet). */
function webInfo(ctx) {
  const on = !!(settings.web && settings.web.enabled);
  const st = web ? web.status() : { running: false, port: Number(settings.webPort) || 8742, urls: [], clients: [], error: null };
  const pc = on && !(ctx && ctx.web);
  // QR para la tablet (solo en la ventana del PC, como el PIN): la dirección con el PIN detrás de «#», que no viaja al servidor
  // dirección del QR: la que se haya elegido en Ajustes (si sigue existiendo) o la primera de la lista (la de la LAN de casa, ver core/lan.js)
  const base = (st.urls || []).includes(webQrUrl) ? webQrUrl : (st.urls || [])[0] || null;
  let qr = null;
  if (pc && base) { try { qr = require('../core/qr').svg(`${base}/#pin=${webPin()}`); } catch (e) { logLine(`[tablet] QR: ${e.message}`); } }
  return { enabled: on, pin: pc ? webPin() : null, qr, qrUrl: pc ? base : null, ...st };
}
/** Avisa del estado de la tablet: a la ventana con el PIN, a las tablets sin él. */
function broadcastWeb() {
  if (win && !win.isDestroyed()) win.webContents.send('ed:web', webInfo());
  if (web) web.send('ed:web', webInfo({ web: true }));
}
/** Arranca o para el servidor de la tablet según Ajustes. */
let webClosing = null; // el servidor anterior aún arrancando que se está cerrando (su puerto sigue ocupado hasta entonces)
async function webApply() {
  const on = !!(settings.web && settings.web.enabled);
  if (!on) {
    if (web) { const w = web; web = null; const pending = w.starting; w.stop(); if (pending) webClosing = pending.then(() => {}, () => {}); }
    broadcastWeb(); return;
  }
  if (webClosing) { await webClosing; webClosing = null; }
  if (!web) {
    webPin();
    web = new WebClientServer({
      port: Number(settings.webPort) || 8742,
      rendererDir: path.join(__dirname, 'renderer'),
      extraRoots: [['/node_modules/@fontsource/', path.join(__dirname, 'node_modules', '@fontsource')]], // en desarrollo (en el instalador van en renderer/fontsource)
      handlers, deny: WEB_DENY, denySettings: new Set(['web.enabled']),
      getPin: () => settings.webPin,
      sessions: getWebSessions(),
      version: require('./package.json').version,
      initial: () => [['ed:update', last], ['ed:controls', controlsInfo()], ['ed:skull', skullInfo()], ['ed:here', hereView()], ['ed:fuelstops', fuelStops.systems]],
      log: (m) => { console.log(m); logLine(m); },
      onChange: () => broadcastWeb(),
    });
  }
  await web.start();
  broadcastWeb();
}

function createWindow() {
  const b = loadBounds() || defaultBounds();
  win = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height,
    minWidth: 960, minHeight: 540,
    backgroundColor: '#04080f',
    title: 'ED BUBBLE',
    icon: path.join(__dirname, 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png'),
    show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.removeMenu(); // sin barra de menú: Alt no debe hacer nada en esta ventana
  if (b.maximized) win.maximize();
  if (settings.fullscreen) win.setFullScreen(true);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  // No robar el foco al juego al abrir: se muestra sin activarse.
  win.once('ready-to-show', () => win.showInactive());
  for (const ev of ['resize', 'move']) win.on(ev, () => saveBounds(win));
  win.on('close', () => saveBounds(win));
  win.webContents.on('did-finish-load', () => { if (last) win.webContents.send('ed:update', last); });

  // Solo para desarrollo: ED_BUBBLE_SHOT=carpeta guarda capturas de cada
  // pantalla y cierra la app (sirve para revisar el diseño sin el juego).
  if (process.env.ED_BUBBLE_SHOT) {
    win.webContents.once('did-finish-load', async () => {
      const out = process.env.ED_BUBBLE_SHOT;
      await new Promise((r) => setTimeout(r, 2500));
      for (const sec of ['puente', 'vuelo', 'orbita', 'equipo', 'mineria', 'apie', 'ingenieros', 'navegacion', 'colonizacion', 'estacion', 'powerplay', 'ajustes', 'controles']) {
        await win.webContents.executeJavaScript(`ui.section='${sec}'; ui.autoJump=false; if ('${sec}' === 'ajustes') loadSettingsInfo(); render();`);
        await new Promise((r) => setTimeout(r, 400));
        const img = await win.webContents.capturePage();
        fs.writeFileSync(path.join(out, `${sec}.png`), img.toPNG());
      }
      // ED_BUBBLE_SHOT_FINAL=json: Vuelo con un destino final (para revisar el diseño)
      if (process.env.ED_BUBBLE_SHOT_FINAL) {
        await win.webContents.executeJavaScript(`ui.section='vuelo'; ui.finalDest=${process.env.ED_BUBBLE_SHOT_FINAL}; render();`);
        await new Promise((r) => setTimeout(r, 400));
        fs.writeFileSync(path.join(out, 'destino.png'), (await win.webContents.capturePage()).toPNG());
      }
      // ED_BUBBLE_SHOT_MATERIAL=clave: Colonización con ese material elegido (dónde comprar)
      if (process.env.ED_BUBBLE_SHOT_MATERIAL) {
        await win.webContents.executeJavaScript(`ui.section='colonizacion'; ui.colSel=${JSON.stringify(process.env.ED_BUBBLE_SHOT_MATERIAL)}; ui.colAside='buy'; render();`);
        await new Promise((r) => setTimeout(r, 3000));
        await win.webContents.executeJavaScript('ui.mk.pick=1; render();');
        await new Promise((r) => setTimeout(r, 400));
        fs.writeFileSync(path.join(out, 'comprar.png'), (await win.webContents.capturePage()).toPNG());
      }
      // ED_BUBBLE_SHOT_SYSTEM=nombre: busca ese sistema en Navegación y captura la ficha
      if (process.env.ED_BUBBLE_SHOT_SYSTEM) {
        const n = JSON.stringify(process.env.ED_BUBBLE_SHOT_SYSTEM);
        await win.webContents.executeJavaScript(`ui.section='navegacion'; render(); const el=document.getElementById('nav-search'); el.focus(); el.value=${n}.slice(0, 16); el.dispatchEvent(new Event('input', { bubbles: true }));`);
        await new Promise((r) => setTimeout(r, 3000));
        fs.writeFileSync(path.join(out, 'buscador.png'), (await win.webContents.capturePage()).toPNG());
        await win.webContents.executeJavaScript(`selectSystem(${n});`);
        await new Promise((r) => setTimeout(r, 4000));
        for (const tab of ['stations', 'factions', 'bodies']) {
          await win.webContents.executeJavaScript(`ui.sysTab='${tab}'; ui.sysPage=0; render();`);
          await new Promise((r) => setTimeout(r, 400));
          fs.writeFileSync(path.join(out, `sistema-${tab}.png`), (await win.webContents.capturePage()).toPNG());
        }
        await win.webContents.executeJavaScript("ui.sysTab='stations'; ui.sysKinds=['Asentamiento','Construcción en superficie']; ui.sysLarge=true; render();");
        await new Promise((r) => setTimeout(r, 400));
        fs.writeFileSync(path.join(out, 'sistema-filtro.png'), (await win.webContents.capturePage()).toPNG());
      }
      app.quit();
    });
  }
}

/**
 * Lista completa de nebulosas (EDAstro, la misma fuente que SrvSurvey) para predecir Electricae y otras
 * especies que viven cerca de una nebulosa. Se descarga una vez por semana y se guarda; sin red se usa
 * la lista que trae la app.
 */
async function loadNebulae() {
  const file = path.join(app.getPath('userData'), 'nebulae.json');
  let cached = null;
  try { cached = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { /* aún no hay */ }
  if (cached && cached.list) biopredict.setNebulae(cached.list);
  if (process.env.ED_BUBBLE_OFFLINE === '1') return;
  if (cached && cached.at && Date.now() - cached.at < 7 * 86400000) return;
  try {
    const r = await fetch('https://edastro.com/mapcharts/files/nebulae-coordinates.csv', { headers: { 'User-Agent': 'ED-BUBBLE' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    // columnas: Name, System, X, Y, Z, Type
    const list = (await r.text()).split(/\r?\n/).slice(1).map((l) => l.split(',')).filter((p) => p.length >= 5)
      .map((p) => [Number(p[2]), Number(p[3]), Number(p[4])]).filter((v) => v.every(Number.isFinite));
    if (list.length > 100) { biopredict.setNebulae(list); fs.writeFileSync(file, JSON.stringify({ at: Date.now(), list })); }
  } catch (e) { logLine(`[nebulosas] ${e.message}`); }
}

// Una sola instancia: dos apps a la vez leerían los mismos diarios y se pisarían ajustes y el puerto web.
// Las ejecuciones de desarrollo (simulación, capturas) no la usan para poder lanzarse con la app abierta.
const SINGLE = !process.env.ED_BUBBLE_SIMULATE && !process.env.ED_BUBBLE_SHOT;
if (SINGLE && !app.requestSingleInstanceLock()) app.quit();
else if (SINGLE) {
  app.on('second-instance', () => {
    if (!win || win.isDestroyed()) return;
    if (win.isMinimized()) win.restore();
    win.show(); win.focus();
  });
}

app.whenReady().then(() => {
  if (SINGLE && !app.hasSingleInstanceLock()) return; // la segunda instancia no arranca nada
  loadNebulae();
  // Ajustes guardados: se leen lo primero (los controles dependen de ellos)
  const SETTINGS_FILE = path.join(app.getPath('userData'), 'settings.json');
  try { settings = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) || {}; } catch (e) { /* sin ajustes */ }
  spansh.setFetch((url, opts) => net.fetch(url, opts));
  // Solo desarrollo: ED_BUBBLE_SPANSH_FIXTURE=carpeta con search.json y suggest.json (sin red)
  if (process.env.ED_BUBBLE_SPANSH_FIXTURE) {
    const dir = process.env.ED_BUBBLE_SPANSH_FIXTURE;
    spansh.setFetch(async (url) => new Response(fs.readFileSync(path.join(dir, /field_values/.test(url) ? 'suggest.json' : /stations\/search/.test(url) ? 'markets.json' : /api\/body\//.test(url) ? 'body.json' : 'search.json'))));
  }
  engine = new Engine({ folder: process.env.ED_JOURNAL_FOLDER || undefined });
  // Flota: los módulos de cada nave que has usado (para comparar builds), guardados entre sesiones
  // porque el historial que se lee al arrancar solo cubre los últimos diarios
  const FLEET_FILE = path.join(app.getPath('userData'), 'fleet.json');
  try { engine.state.fleet = JSON.parse(fs.readFileSync(FLEET_FILE, 'utf8')) || {}; } catch (e) { /* aún no hay */ }
  let fleetSaved = JSON.stringify(engine.state.fleet || {});
  engine.on('update', (snap) => {
    last = snap;
    const fj = JSON.stringify(snap.state.fleet || {});
    if (fj !== fleetSaved) { fleetSaved = fj; try { fs.writeFileSync(FLEET_FILE, fj); } catch (e) { /* no se guarda */ } }
    snap.view.mine = mineView(snap);
    decorateLive(snap);
    broadcast('ed:update', snap);
    lookFuelStops(snap);
    lookBody(snap);
    lookHere(snap);
    lookExplore(snap);
    lookBioValues(snap);
    lookSystemBio(snap);
    saveExplore(snap);
    skullSites(snap);
    // destino fijado sin cuerpo: se completa al llegar a uno
    const nt = geo.adoptBody(snap.state.surfaceTarget, snap.state);
    if (nt) {
      engine.setSurfaceTarget(nt);
      try { fs.writeFileSync(path.join(app.getPath('userData'), 'surface-target.json'), JSON.stringify(nt)); } catch (e) { /* no se guarda */ }
      logLine(`[destino] cuerpo completado: ${nt.body}`);
    }
  });
  // Exploración: valores de especies aprendidos (ventas, Spansh) y ruta de neutrones, guardados entre sesiones
  const BIOVAL_FILE = path.join(app.getPath('userData'), 'biovalues.json');
  // Nombres de las mercancías en el idioma del juego, aprendidos de los mercados y la bodega
  const CNAMES_FILE = path.join(app.getPath('userData'), 'commnames.json');
  commNames = readJson(CNAMES_FILE) || {};
  learnCommodityNames = (st) => {
    let changed = false;
    const add = (key, name) => { if (key && name && commodities.NAMES[key] && commNames[key] !== name && !/^\$/.test(name)) { commNames[key] = name; changed = true; } };
    for (const i of (st.market && st.market.items) || []) add(i.key, i.name);
    for (const i of (st.cargo && st.cargo.inventory) || []) add(i.key, i.name);
    if (changed) { try { fs.writeFileSync(CNAMES_FILE, JSON.stringify(commNames)); } catch (e) { /* no se guarda */ } }
  };
  // Carrier: si el historial reciente no trae su gestión (CarrierStats), buscarla en diarios más antiguos
  setTimeout(() => { try { if (engine.findOldCarrierStats()) logLine('[carrier] datos de gestión recuperados de un diario antiguo'); } catch (e) { logLine(`[carrier] ${e.message}`); } }, 6000);
  // y de los diarios (compras, ventas, bodega, recogidas): una sola pasada al arrancar, en segundo plano
  setTimeout(() => {
    try {
      const dir = engine.folder;
      const files = fs.readdirSync(dir).filter((f) => /^Journal\..*\.log$/.test(f)).sort().slice(-80);
      const re = /"(?:Type|Name)":"\$?([A-Za-z0-9_]+?)(?:_name;)?",\s*"(?:Type|Name)_Localised":"([^"]+)"/g;
      let changed = false;
      for (const f of files) {
        const txt = fs.readFileSync(path.join(dir, f), 'utf8');
        for (const m of txt.matchAll(re)) {
          const key = m[1].toLowerCase().replace(/[^a-z0-9]/g, '');
          if (commodities.NAMES[key] && !commNames[key]) { commNames[key] = m[2]; changed = true; }
        }
      }
      if (changed) fs.writeFileSync(CNAMES_FILE, JSON.stringify(commNames));
    } catch (e) { logLine(`[mercancías] nombres: ${e.message}`); }
  }, 4000);
  const NEUTRON_FILE = path.join(app.getPath('userData'), 'neutron.json');
  try { engine.learnBioValues(JSON.parse(fs.readFileSync(BIOVAL_FILE, 'utf8'))); } catch (e) { /* aún no hay */ }
  try { engine.setNeutronRoute(JSON.parse(fs.readFileSync(NEUTRON_FILE, 'utf8'))); } catch (e) { /* sin ruta */ }
  // carrier y CMDR: lo último conocido (CarrierStats o la flota pueden ser de hace semanas); el historial lo pone al día
  const CARRIER_FILE = path.join(app.getPath('userData'), 'carrier.json');
  const CMDR_FILE = path.join(app.getPath('userData'), 'cmdr.json');
  try { const c = JSON.parse(fs.readFileSync(CARRIER_FILE, 'utf8')); if (c && typeof c === 'object') engine.state.carrier = { ...engine.state.carrier, ...c, jump: null }; } catch (e) { /* aún no hay */ }
  try { const c = JSON.parse(fs.readFileSync(CMDR_FILE, 'utf8')); if (c && typeof c === 'object') engine.state.cmdr.extra = { ...engine.state.cmdr.extra, ...c }; } catch (e) { /* aún no hay */ }
  let carrierSaved = null; let cmdrSaved = null;
  let bioSaved = -1; let neutronSaved = JSON.stringify(engine.state.neutron || null);
  const SAMPLES_FILE = path.join(app.getPath('userData'), 'biosamples.json');
  let samplesRestored = false; let samplesSaved = null;
  saveExplore = (snap) => {
    // posiciones de las muestras biológicas: se guardan y, al reabrir en el mismo sistema, se recuperan
    const addr = snap.state.location.systemAddress;
    if (!samplesRestored && addr != null) {
      samplesRestored = true;
      try { const sv = JSON.parse(fs.readFileSync(SAMPLES_FILE, 'utf8')); if (sv && sv.address === addr) engine.restoreBioSamples(sv.bio); } catch (e) { /* no hay */ }
    } else if (samplesRestored && addr != null) {
      const sj = JSON.stringify({ address: addr, bio: snap.state.bio || {} });
      if (sj !== samplesSaved) { samplesSaved = sj; try { fs.writeFileSync(SAMPLES_FILE, sj); } catch (e) { /* no se guarda */ } }
    }
    const X = snap.state.exploration;
    if (X.bioValuesChanged !== bioSaved) { bioSaved = X.bioValuesChanged; try { fs.writeFileSync(BIOVAL_FILE, JSON.stringify(X.bioValues)); } catch (e) { /* no se guarda */ } }
    learnCommodityNames(snap.state);
    const cj = JSON.stringify(snap.state.carrier || null);
    if (cj !== carrierSaved) { carrierSaved = cj; try { fs.writeFileSync(CARRIER_FILE, cj); } catch (e) { /* no se guarda */ } }
    const mj = JSON.stringify(snap.state.cmdr.extra || null);
    if (mj !== cmdrSaved) { cmdrSaved = mj; try { fs.writeFileSync(CMDR_FILE, mj); } catch (e) { /* no se guarda */ } }
    const nj = JSON.stringify(snap.state.neutron || null);
    if (nj !== neutronSaved) { neutronSaved = nj; try { if (snap.state.neutron) fs.writeFileSync(NEUTRON_FILE, nj); else fs.unlinkSync(NEUTRON_FILE); } catch (e) { /* no se guarda */ } }
  };
  handle('ed:neutron-plot', async (_e, opts) => {
    const st = (last || engine.snapshot()).state;
    const to = String((opts && opts.to) || '').trim().slice(0, 80);
    const from = String((opts && opts.from) || st.location.system || '').trim().slice(0, 80);
    const range = Number(opts && opts.range) || st.ship.maxJumpRange;
    if (!to) return { ok: false, error: 'Escribe el sistema de destino' };
    if (!from) return { ok: false, error: 'Aún no sé en qué sistema estás' };
    if (!range) return { ok: false, error: 'Aún no sé el alcance de salto de tu nave (sale al cargar la partida)' };
    try {
      const r = await spansh.neutronRoute({ from, to, range: Math.round(range * 100) / 100, efficiency: 60 });
      if (!r.jumps.length) return { ok: false, error: 'Spansh no encontró ruta' };
      engine.setNeutronRoute({ ...r, at: new Date().toISOString(), reached: 0 });
      return { ok: true };
    } catch (e) { logLine(`[spansh] ruta de neutrones: ${e.message}`); return { ok: false, error: /400|422/.test(e.message) ? 'Spansh no conoce ese sistema' : e.message }; }
  });
  handle('ed:neutron-clear', () => { engine.setNeutronRoute(null); return true; });
  // Comercio: dónde vender (Spansh) y ruta de comercio (planificador de Spansh)
  const TRADE_FILE = path.join(app.getPath('userData'), 'traderoute.json');
  try { engine.setTradeRoute(JSON.parse(fs.readFileSync(TRADE_FILE, 'utf8'))); } catch (e) { /* sin ruta */ }
  const shipPad = (st) => { try { const sd = require('../core/data/shipdata.json').ships[st.ship.type]; return sd && sd.spec && sd.spec.class === 3 ? 'L' : 'M'; } catch (e) { return 'M'; } };
  handle('ed:trade-sell', async (_e, q) => {
    const st = (last || engine.snapshot()).state;
    const here = st.location.system;
    if (!here) return { ok: false, error: 'Aún no sé en qué sistema estás' };
    const name = commodities.englishName(q && q.key) || String((q && q.name) || '').slice(0, 80);
    try {
      const list = await spansh.sellSearch({ commodity: name, reference: here, minPrice: Number(q && q.minPrice) || 1, power: q && q.merits ? st.powerplay.power : null, largePad: shipPad(st) === 'L' });
      return { ok: true, list, commodity: name };
    } catch (e) { logLine(`[spansh] dónde vender ${name}: ${e.message}`); return { ok: false, error: e.message }; }
  });
  // Comercio · comprar: lista de mercancías (inglés para Spansh + el nombre del juego que hayas visto en mercados y bodega)
  handle('ed:commodity-list', () => Object.entries(commodities.NAMES).map(([key, en]) => ({ key, en, es: commNames[key] || null })));
  handle('ed:trade-route', async (_e, q) => {
    const st = (last || engine.snapshot()).state;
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
      engine.setTradeRoute(r);
      try { fs.writeFileSync(TRADE_FILE, JSON.stringify(r)); } catch (e) { /* no se guarda */ }
      return { ok: true };
    } catch (e) { logLine(`[spansh] ruta de comercio: ${e.message}`); return { ok: false, error: e.message }; }
  });
  handle('ed:trade-route-clear', () => { engine.setTradeRoute(null); try { fs.unlinkSync(TRADE_FILE); } catch (e) { /* no había */ } return true; });
  engine.on('warning', (msg) => { console.warn('[engine]', msg); logLine(`[motor] ${msg}`); });
  engine.tailer.on('listener-error', ({ event, error }) => logLine(`[journal] error al procesar ${event || 'evento sin nombre'}: ${error && error.stack ? error.stack : error}`));
  // Datos en vivo (EDDN): lo guardado, los sistemas vigilados y tus propios saltos
  liveFile = path.join(app.getPath('userData'), 'eddn-live.json');
  try { live.load(JSON.parse(fs.readFileSync(liveFile, 'utf8'))); } catch (e) { /* aún no hay */ }
  live.setWatch(eddnWatchList()); live.dirty = false;
  live.setPowerplaySystems([settings.ppTracked]);
  live.setTrackKeys(COL_KEYS);
  buildsFile = path.join(app.getPath('userData'), 'builds.json');
  live.x.setFollow(settings.eddnCarriers || []);
  engine.tailer.on('event', (e) => {
    const v0 = live.version;
    const r = live.journal(e);
    hereFactsChanged();
    // cambios del BGS, o tus propios portanaves, bartenders y señales (sin EDMC)
    if ((r && r.items.length) || (live.version !== v0 && ['Docked', 'Location', 'CarrierJump', 'FCMaterials', 'FSSSignalDiscovered'].includes(e.event))) pushLive();
  });
  liveSaveTimer = setInterval(liveSave, 5 * 60000); // cada 5 min (y al cerrar)
  for (const n of eddnWatchList()) if (!live.bgs[n.toLowerCase()] || !live.bgs[n.toLowerCase()].snap) seedWatched(n);
  engine.start();
  // control de Powerplay de los vigilados guardado de otras sesiones (EDDN no repite lo antiguo)
  for (const W of Object.values(live.bgs)) {
    const S = W.snap;
    if (S && S.ppState) engine.addRemoteControl({ timestamp: S.at, StarSystem: W.name, ControllingPower: S.power, Powers: S.powers, PowerplayState: S.ppState, PowerplayStateControlProgress: S.progress, PowerplayStateReinforcement: S.reinf, PowerplayStateUndermining: S.underm }, S.src);
  }
  if (process.env.ED_BUBBLE_OFFLINE !== '1') eddnApply();
  // ---------- BGS (core/bgs.js): tick de CMDR Zoy, tu facción, lo excluido, escenarios a mano e informe para Discord ----------
  const bgsLib = require('../core/bgs');
  const BGS_TICKS_FILE = path.join(app.getPath('userData'), 'bgs-ticks.json');
  const BGS_MANUAL_FILE = path.join(app.getPath('userData'), 'bgs-manual.json');
  const bgsNet = { fetchedAt: null, error: null, busy: false, postedAt: 0, posting: false, autoPending: null, autoTries: 0, autoError: null };
  const bgsBackoff = createBackoff({ log: (m) => logLine(m.replace('[spansh]', '[bgs]')) });
  bgsStatus = () => ({ fetchedAt: bgsNet.fetchedAt, error: bgsNet.error, webhook: bgsLib.isWebhook(settings.bgsWebhook), auto: !!settings.bgsAuto, autoLast: settings.bgsAutoLast || null, autoError: bgsNet.autoError || null });
  engine.setBgsTicks(readJson(BGS_TICKS_FILE) || []);
  let bgsManual = readJson(BGS_MANUAL_FILE) || [];
  engine.setBgsManual(bgsManual);
  if (settings.bgsMy) engine.setBgsMy(settings.bgsMy);
  if (Array.isArray(settings.bgsExclude)) engine.setBgsExclude(settings.bgsExclude);
  // Tick de la galaxia: detector de CMDR Zoy (el mismo que usa BGS-Tally); cada 10 min, con espera creciente si falla
  const bgsTick = async () => {
    if (process.env.ED_BUBBLE_OFFLINE === '1' || bgsNet.busy || bgsBackoff.wait('bgs-tick')) return;
    bgsNet.busy = true;
    try {
      const r = await net.fetch('http://tick.infomancer.uk/galtick.json', { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const t = bgsLib.parseGalTick(await r.json());
      if (!t) throw new Error('respuesta sin tick');
      bgsBackoff.ok('bgs-tick');
      bgsNet.fetchedAt = new Date().toISOString(); bgsNet.error = null;
      if (engine.addBgsTick(t)) {
        try { fs.writeFileSync(BGS_TICKS_FILE, JSON.stringify(engine.state.bgs.ticks)); } catch (e) { /* no se guarda */ }
        logLine(`[bgs] tick nuevo: ${t}`);
        if (settings.bgsAuto) bgsNet.autoPending = t; // informe del tick que acaba de terminar
      } else engine.changed();
      if (bgsNet.autoPending) bgsAutoPost();
    } catch (e) {
      bgsNet.error = e.message; bgsBackoff.fail('bgs-tick', 'tick de BGS', e); engine.changed();
    } finally { bgsNet.busy = false; }
  };
  setTimeout(bgsTick, 5000);
  setInterval(bgsTick, 10 * 60000);
  handle('ed:bgs-tick-refresh', () => { bgsBackoff.ok('bgs-tick'); bgsTick(); return true; });
  handle('ed:bgs-my', (_e, name) => {
    settings.bgsMy = name ? String(name).slice(0, 120) : null;
    if (!settings.bgsMy) delete settings.bgsMy;
    engine.setBgsMy(settings.bgsMy || null); persistSettings();
    return true;
  });
  // Excluir del informe un sistema («dirección») o una facción de un sistema («dirección|facción»)
  handle('ed:bgs-exclude', (_e, k) => {
    const id = String(k || '').slice(0, 160); if (!id) return false;
    const list = Array.isArray(settings.bgsExclude) ? settings.bgsExclude.slice() : [];
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.push(id);
    settings.bgsExclude = list.slice(-200); engine.setBgsExclude(settings.bgsExclude); persistSettings();
    return true;
  });
  // Escenarios de instalación espacial (el juego no los registra): +1 / −1 a mano
  handle('ed:bgs-manual', (_e, q) => {
    const addr = q && q.addr != null ? String(q.addr).slice(0, 30) : null; const f = q && q.faction ? String(q.faction).slice(0, 120) : null;
    const d = Number(q && q.d) < 0 ? -1 : 1;
    if (!addr || !f) return false;
    const since = Date.now() - 30 * 86400000;
    bgsManual = bgsManual.filter((a) => Date.parse(a.at) >= since).slice(-500);
    // −1 solo deshace lo anotado en este tick (nunca deja el total en negativo)
    const T = engine.state.bgs.ticks; const from = T.length ? Date.parse(T[T.length - 1]) : Date.now() - 86400000;
    if (d < 0 && bgsManual.filter((a) => a.addr === addr && a.f === f && Date.parse(a.at) >= from).reduce((s, a) => s + a.v, 0) <= 0) return false;
    bgsManual.push({ at: new Date().toISOString(), addr, name: q.name ? String(q.name).slice(0, 120) : null, f, k: 'scenario', v: d });
    try { fs.writeFileSync(BGS_MANUAL_FILE, JSON.stringify(bgsManual)); } catch (e) { logLine(`[bgs] no se guardó lo anotado: ${e.message}`); }
    engine.setBgsManual(bgsManual);
    return true;
  });
  const bgsReport = (which, only = null) => {
    const st = engine.snapshot().state;
    const w = which === 'prev' || which === 'cur' ? which : Math.max(0, Math.min(bgsLib.MAX_WINS - 1, Math.floor(Number(which)) || 0)); // 'cur', 'prev' o el número del tick del historial
    return bgsLib.report(engine.bgsView(), w, { cmdr: st.cmdr && st.cmdr.name, only });
  };
  // Copia el informe al portapapeles del PC (también desde la tablet: se pega luego en el PC)
  handle('ed:bgs-copy', async (_e, which) => {
    const text = bgsReport(which);
    if (!text) return { ok: false, error: 'No hay actividad que contar en este tick.' };
    await clipboard.writeText(text);
    return { ok: true };
  });
  // Webhook de Discord: solo se guarda desde el PC (pegando la URL), nunca viaja a la ventana ni a la tablet
  handle('ed:bgs-webhook-paste', async () => {
    const url = String((await clipboard.readText()) || '').trim();
    if (!bgsLib.isWebhook(url)) return { ok: false, error: 'En el portapapeles no hay una URL de webhook de Discord (https://discord.com/api/webhooks/…). En Discord: Ajustes del canal › Integraciones › Webhooks › Copiar URL.' };
    settings.bgsWebhook = url; persistSettings(); engine.changed();
    return { ok: true };
  });
  handle('ed:bgs-webhook-clear', () => { delete settings.bgsWebhook; persistSettings(); engine.changed(); return true; });
  // Envía un texto al webhook (troceado); lo usan el botón y el envío automático
  // from: primera parte que falta por enviar (un reintento no repite las que ya salieron). Si falla, devuelve `sent` (partes ya enviadas)
  const bgsSend = async (text, label, from = 0) => {
    const url = settings.bgsWebhook;
    if (!bgsLib.isWebhook(url)) return { ok: false, error: 'Configura el webhook de Discord (pantalla BGS, en el PC).' };
    if (bgsNet.posting) return { ok: false, error: 'Ya se está enviando.' };
    const parts = bgsLib.splitDiscord(text);
    bgsNet.posting = true;
    let sent = Math.min(from, parts.length);
    try {
      for (let i = sent; i < parts.length; i += 1) {
        if (i > sent) await new Promise((r) => setTimeout(r, 1200)); // límite de Discord: pocos mensajes seguidos por webhook
        const r = await net.fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'ED BUBBLE · BGS', content: parts[i], allowed_mentions: { parse: [] } }), signal: AbortSignal.timeout(15000) });
        if (!r.ok) throw new Error(r.status === 404 ? 'el webhook ya no existe (404)' : r.status === 429 ? 'Discord pide esperar (429)' : `HTTP ${r.status}`);
        sent = i + 1;
      }
      bgsNet.postedAt = Date.now();
      logLine(`[bgs] ${label} enviado a Discord (${parts.length} mensaje${parts.length === 1 ? '' : 's'})`);
      return { ok: true, parts: parts.length };
    } catch (e) {
      logLine(`[bgs] Discord (${label}): ${e.message}`);
      return { ok: false, error: `No se pudo enviar: ${e.message}`, sent };
    } finally { bgsNet.posting = false; }
  };
  // opts.mine: solo tu facción (la marcada como «Mi facción»)
  handle('ed:bgs-post', async (_e, which, opts) => {
    if (!bgsLib.isWebhook(settings.bgsWebhook)) return { ok: false, error: 'Configura el webhook de Discord (pantalla BGS, en el PC).' };
    if (Date.now() - bgsNet.postedAt < 15000) return { ok: false, error: 'Espera unos segundos antes de volver a enviar.' };
    const only = opts && opts.mine ? engine.state.bgs.my : null;
    if (opts && opts.mine && !only) return { ok: false, error: 'Primero marca tu facción («Marcar como mi facción»).' };
    const text = bgsReport(which, only);
    if (!text) return { ok: false, error: only ? `${only} no tiene actividad tuya en este tick.` : 'No hay actividad que contar en este tick.' };
    return bgsSend(text, only ? 'informe de tu facción' : 'informe');
  });
  // Envío automático: al llegar un tick nuevo, el informe del tick que acaba de terminar (una sola vez por tick;
  // si Discord falla, se reintenta en las siguientes consultas del tick, hasta 6 veces)
  bgsAutoPost = async () => {
    const t = bgsNet.autoPending;
    if (!t || bgsNet.posting) return;
    if (!settings.bgsAuto || !bgsLib.isWebhook(settings.bgsWebhook) || (settings.bgsAutoLast && settings.bgsAutoLast.tick === t)) { bgsNet.autoPending = null; return; }
    const v = engine.bgsView();
    const i = (v.wins || []).findIndex((w) => w.to != null && Math.abs(w.to - Date.parse(t)) < 60000);
    // en un reintento se reutiliza el mismo texto y se sigue por la parte que faltó (si no, se repetirían mensajes ya enviados)
    if (bgsNet.autoFor !== t) { bgsNet.autoFor = t; bgsNet.autoText = null; bgsNet.autoSent = 0; }
    const text = bgsNet.autoText || (i > 0 ? bgsLib.report(v, i, { cmdr: (engine.state.cmdr || {}).name }) : '');
    bgsNet.autoText = text || null;
    const done = (r) => { bgsNet.autoPending = null; bgsNet.autoTries = 0; bgsNet.autoText = null; bgsNet.autoSent = 0; settings.bgsAutoLast = { tick: t, at: new Date().toISOString(), sent: r }; persistSettings(); engine.changed(); };
    if (!text) { done(false); return; } // sin actividad en ese tick: no se envía nada
    const r = await bgsSend(text, 'informe automático', bgsNet.autoSent || 0);
    if (!r.ok && r.sent) bgsNet.autoSent = r.sent;
    if (r.ok) { bgsNet.autoError = null; done(true); return; }
    bgsNet.autoError = r.error; bgsNet.autoTries = (bgsNet.autoTries || 0) + 1;
    if (bgsNet.autoTries >= 6) { logLine('[bgs] envío automático abandonado tras 6 intentos'); bgsNet.autoPending = null; bgsNet.autoTries = 0; bgsNet.autoText = null; bgsNet.autoSent = 0; }
    engine.changed();
  };
  // El renderer no muestra errores de estas listas: al llegar al límite se avisa con un cuadro y no se guarda nada
  const LIST_MAX = 30;
  const listFull = (what) => {
    dialog.showMessageBox(win && !win.isDestroyed() ? win : undefined, { type: 'info', title: 'ED BUBBLE', message: `Ya sigues ${LIST_MAX} ${what}, el máximo.`, detail: 'Quita alguno de la lista para añadir otro.', buttons: ['Aceptar'] }).catch(() => {});
  };
  handle('ed:eddn-watch', (_e, name, on) => {
    const n = String(name || '').trim().slice(0, 120);
    if (!n) return eddnWatchList();
    const list = eddnWatchList().filter((x) => x.toLowerCase() !== n.toLowerCase());
    if (on) {
      if (list.length >= LIST_MAX) { listFull('sistemas vigilados'); return eddnWatchList(); }
      list.push(n);
    }
    settings.eddnWatch = list;
    saveSettings();
    live.setWatch(settings.eddnWatch);
    if (on) seedWatched(n);
    liveCache.key = null; pushLive();
    return settings.eddnWatch;
  });
  handle('ed:eddn-status', () => (eddn ? eddn.status() : null));
  handle('ed:eddn-follow', (_e, callsign, on) => {
    const cs = String(callsign || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(cs)) return settings.eddnCarriers || [];
    const list = (settings.eddnCarriers || []).filter((x) => x !== cs);
    if (on) {
      if (list.length >= LIST_MAX) { listFull('portanaves'); return settings.eddnCarriers || []; }
      list.push(cs);
    }
    settings.eddnCarriers = list;
    saveSettings();
    live.x.setFollow(settings.eddnCarriers);
    liveCache.key = null; pushLive();
    return settings.eddnCarriers;
  });
  handle('ed:eddn-seen', (_e, kind) => { live.markSeen(kind); liveCache.key = null; pushLive(); return true; });
  handle('ed:snapshot', () => last || decorateLive(engine.snapshot()));
  loadControls();
  keys.on('warning', (m) => console.warn('[teclas]', m));
  keys.start();
  handle('ed:web-info', (e) => webInfo(e));
  // Elegir con qué dirección se genera el QR (solo desde la ventana del PC; la tablet no puede)
  handle('ed:web-qr-url', (e, url) => { if (web && web.urls().includes(url)) webQrUrl = url; return webInfo(); });
  // Nuevo PIN (8 cifras) = cerrar la sesión de todas las tablets: se revocan todos los tokens y se las desconecta
  handle('ed:web-newpin', () => { delete settings.webPin; webPin(); getWebSessions().revokeAll(); for (const c of web ? [...web.clients] : []) web.drop(c); logLine('[tablet] PIN nuevo: sesiones de las tablets cerradas'); broadcastWeb(); return webInfo(); });
  ipcMain.on('ed:log', (_e, msg) => { console.warn('[ventana]', msg); logLine(`[ventana] ${msg}`); });
  handle('ed:controls', () => controlsInfo());
  handle('ed:run', async (_e, id, confirmed) => {
    if (plotting) return { ok: false, error: 'plot-busy' };
    // las acciones destructivas (expulsar la carga) exigen la confirmación en el propio servidor: la tablet también llega aquí
    const act = actions.getAction(String(id));
    if (act && act.confirm && confirmed !== true) return { ok: false, error: 'needs-confirm' };
    const built = actions.build(String(id), controls.binds);
    if (built.error) return { ok: false, error: built.error, action: built.action };
    const res = await keys.run(built.ops);
    if (!res.ok) { console.warn(`[teclas] ${id}: ${res.error}`); logLine(`[teclas] ${id}: ${res.error}`); }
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

  /* ---------- Utilidades: accesos directos del comandante (webs y programas, con su icono) ---------- */
  const LINKS_FILE = path.join(app.getPath('userData'), 'links.json');
  const ICON_DIR = path.join(app.getPath('userData'), 'linkicons');
  const readLinks = () => { try { const l = JSON.parse(fs.readFileSync(LINKS_FILE, 'utf8')); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const writeLinks = (l) => { try { fs.writeFileSync(LINKS_FILE, JSON.stringify(l, null, 1)); } catch (e) { logLine(`[accesos] no se guardan: ${e.message}`); } };
  const iconData = (f) => { try { return f ? `data:image/png;base64,${fs.readFileSync(path.join(ICON_DIR, path.basename(f))).toString('base64')}` : null; } catch (e) { return null; } };
  const saveIcon = (id, img) => {
    if (!img || img.isEmpty()) return null;
    fs.mkdirSync(ICON_DIR, { recursive: true });
    const f = `${String(id).replace(/[^a-z0-9]/gi, '')}.png`;
    const sz = img.getSize(); const r = img.resize(sz.width >= sz.height ? { width: Math.min(128, sz.width) } : { height: Math.min(128, sz.height) });
    fs.writeFileSync(path.join(ICON_DIR, f), r.toPNG());
    return f;
  };
  const linkLib = require('../core/links');
  handle('ed:links', () => readLinks().map((l) => ({ ...l, iconData: iconData(l.icon) })));
  // Desde la tablet (e.web) solo se guardan accesos web http/https: nunca programas ni archivos (ver core/links.js)
  handle('ed:link-save', (e, link) => {
    const list = readLinks();
    const r = linkLib.planSave(link, list, { web: !!(e && e.web) });
    if (!r.ok) { if (e && e.web) logLine(`[accesos] tablet ${e.ip || ''}: guardado rechazado (${r.error})`); return r; }
    const l = r.link; const i = list.findIndex((x) => x.id === l.id);
    if (i >= 0) list[i] = l; else list.push(l);
    writeLinks(list);
    return { ok: true, id: l.id };
  });
  handle('ed:link-delete', (_e, id) => {
    id = linkLib.cleanId(id);
    const list = readLinks(); const l = list.find((x) => x.id === id);
    if (l && l.icon) { try { fs.unlinkSync(path.join(ICON_DIR, path.basename(l.icon))); } catch (e) { /* ya no está */ } }
    writeLinks(list.filter((x) => x.id !== id));
    return true;
  });
  handle('ed:link-move', (_e, id, d) => {
    id = linkLib.cleanId(id);
    const list = readLinks(); const i = list.findIndex((x) => x.id === id); const j = i + (d > 0 ? 1 : -1);
    if (i < 0 || j < 0 || j >= list.length) return false;
    [list[i], list[j]] = [list[j], list[i]]; writeLinks(list); return true;
  });
  handle('ed:link-open', async (_e, id) => {
    const l = readLinks().find((x) => x.id === id);
    if (!l) return { ok: false, error: 'Acceso no encontrado' };
    if (l.kind === 'url') { if (!/^https?:\/\//i.test(l.target)) return { ok: false, error: 'Dirección no válida' }; shell.openExternal(l.target); return { ok: true }; }
    if (!fs.existsSync(l.target)) return { ok: false, error: 'El programa o archivo ya no está en esa ruta' };
    const err = await shell.openPath(l.target);
    return err ? { ok: false, error: err } : { ok: true };
  });
  // elegir un programa o archivo: devuelve la ruta y su icono de Windows (si lo tiene)
  handle('ed:link-pick-file', async (_e, id) => {
    const r = await dialog.showOpenDialog(win, { title: 'Elige el programa o archivo', defaultPath: process.env.ProgramFiles || app.getPath('home'), properties: ['openFile'] });
    if (r.canceled || !r.filePaths[0]) return null;
    const file = r.filePaths[0];
    let icon = null;
    try { icon = saveIcon(id, await app.getFileIcon(file, { size: 'large' })); } catch (e) { /* sin icono */ }
    return { target: file, name: path.basename(file).replace(/\.(exe|lnk|url|bat|cmd)$/i, ''), icon, iconData: iconData(icon) };
  });
  handle('ed:link-pick-icon', async (_e, id) => {
    const r = await dialog.showOpenDialog(win, { title: 'Elige una imagen para el icono', defaultPath: app.getPath('pictures'), filters: [{ name: 'Imágenes', extensions: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'ico', 'webp'] }], properties: ['openFile'] });
    if (r.canceled || !r.filePaths[0]) return null;
    const { nativeImage } = require('electron');
    const icon = saveIcon(id, nativeImage.createFromPath(r.filePaths[0]));
    return icon ? { icon, iconData: iconData(icon) } : { error: 'No he podido leer esa imagen' };
  });

  // Spansh: sugerencias y ficha (con la distancia desde el sistema actual)
  handle('ed:suggest', async (_e, q) => {
    try { return { ok: true, results: await spansh.suggest(String(q || '').slice(0, 80)) }; } catch (e) { return { ok: false, error: e.message }; }
  });
  handle('ed:system', async (_e, name) => {
    const here = last && last.state.location.system;
    try { return { ok: true, system: withFacts(await spansh.system(String(name || '').slice(0, 120), here || undefined)) }; } catch (e) { return { ok: false, error: e.message }; }
  });
  handle('ed:markets', async (_e, q) => {
    const here = last && last.state.location.system;
    if (!here) return { ok: false, error: 'Sin sistema actual (abre el juego)' };
    try {
      // Spansh solo entiende los nombres en inglés: se traduce desde el símbolo interno
      const commodity = commodities.englishName(q && q.symbol) || String((q && q.commodity) || '').slice(0, 80);
      // varias a la vez (Comercio › Dónde comprar): estaciones que venden todas
      const many = q && Array.isArray(q.symbols) && q.symbols.length > 1 ? q.symbols.slice(0, 5).map((x, i) => commodities.englishName(x) || String((q.names && q.names[i]) || '').slice(0, 80)).filter(Boolean) : null;
      const list = await spansh.markets({ commodity, commodities: many, reference: here, minSupply: Number(q && q.minSupply) || 1, largePad: !!(q && q.largePad) });
      return { ok: true, list, reference: here };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  // Trazar ruta en el mapa galáctico
  const plotStatus = (st) => { broadcast('ed:plot-status', st); };
  handle('ed:plot', async (_e, name, distance) => {
    const target = String(name || '').trim().slice(0, 120);
    if (!target) return { ok: false, error: 'no-target' };
    if (plotting) return { ok: false, error: 'plot-busy' };
    plotting = { cancelled: false, target };
    plotStatus({ running: true, target, text: 'Preparando' });
    const job = plotting;
    let res;
    try {
      res = await plotRoute(target, Number(distance) || 0, {
        keys,
        binds: controls.binds,
        getState: () => (last || engine.snapshot()).state,
        clipboard,
        onStep: (text) => plotStatus({ running: true, target, text }),
        isCancelled: () => job.cancelled,
      });
    } catch (e) {
      res = { ok: false, error: e.message || 'plot-failed' }; // si algo falla fuera de plotRoute no se queda «ocupado» para siempre
    } finally {
      plotting = null;
    }
    plotStatus({ running: false, target, ...res });
    if (!res.ok) { console.warn('[ruta]', target, res); logLine(`[ruta] ${target} ${JSON.stringify(res)}`); }
    return res;
  });
  // Ajustes guardados (sistema de Powerplay seguido, …)
  const saveSettings = () => { try { fs.writeFileSync(`${SETTINGS_FILE}.tmp`, JSON.stringify(settings, null, 2)); fs.renameSync(`${SETTINGS_FILE}.tmp`, SETTINGS_FILE); } catch (e) { logLine(`[ajustes] ${e.message}`); } };
  persistSettings = saveSettings;
  if (settings.ppTracked) engine.setTrackedSystem(settings.ppTracked);
  handle('ed:pp-track', (_e, name) => {
    settings.ppTracked = name ? String(name).slice(0, 120) : null;
    engine.setTrackedSystem(settings.ppTracked);
    live.setPowerplaySystems([settings.ppTracked]);
    saveSettings();
    return true;
  });
  handle('ed:settings', () => prefs());
  handle('ed:settings-set', (_e, key, value) => {
    const v = cleanPref(key, value);
    if (v === undefined) return prefs();
    const [group, sub] = String(key).split('.');
    if (sub) settings[group] = { ...(settings[group] || {}), [sub]: v }; else settings[key] = v;
    saveSettings();
    if (key === 'fullscreen' && win && !win.isDestroyed()) win.setFullScreen(v);
    if (group === 'eddn') eddnApply();
    if (group === 'web') webApply();
    if (key === 'bgsAuto' && engine) engine.changed();
    return prefs();
  });
  // Pantallas conectadas: para mover la ventana a otra
  const displayList = () => {
    const prim = screen.getPrimaryDisplay().id;
    const cur = win && !win.isDestroyed() ? screen.getDisplayMatching(win.getBounds()).id : null;
    return screen.getAllDisplays().sort((a, b) => a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y)
      .map((d, i) => ({ id: d.id, n: i + 1, label: d.label || '', width: d.size.width, height: d.size.height, scale: d.scaleFactor, primary: d.id === prim, current: d.id === cur }));
  };
  handle('ed:displays', () => displayList());
  handle('ed:display-move', (_e, id) => {
    const d = screen.getAllDisplays().find((x) => x.id === Number(id));
    if (!d || !win || win.isDestroyed()) return displayList();
    const full = win.isFullScreen();
    if (full) win.setFullScreen(false);
    if (win.isMaximized()) win.unmaximize();
    win.setBounds(d.workArea);
    win.maximize();
    if (full) setTimeout(() => win.setFullScreen(true), 300);
    saveBounds(win);
    return displayList();
  });
  // Controles: importar un .binds, volver al preset activo del juego, releer, abrir carpeta
  handle('ed:binds-import', async () => {
    const def = controls.folder || binds.defaultBindingsFolder();
    const r = await dialog.showOpenDialog(win, { title: 'Elige tu archivo de controles de Elite Dangerous', defaultPath: fs.existsSync(def) ? def : app.getPath('home'), filters: [{ name: 'Controles de Elite Dangerous', extensions: ['binds'] }], properties: ['openFile'] });
    if (r.canceled || !r.filePaths[0]) return { ok: false, canceled: true };
    const test = binds.loadFile(r.filePaths[0]);
    if (test.error) return { ok: false, error: test.error };
    settings.bindsFile = r.filePaths[0]; saveSettings(); loadControls();
    return { ok: true };
  });
  handle('ed:binds-auto', () => { delete settings.bindsFile; saveSettings(); loadControls(); return true; });
  handle('ed:binds-reload', () => { loadControls(); return true; });
  handle('ed:binds-folder', () => {
    const f = controls.folder || binds.defaultBindingsFolder();
    return fs.existsSync(f) ? shell.openPath(f) : 'No existe la carpeta';
  });
  handle('ed:bodies', () => bodyInfo);
  // recetas de ingeniería de nave (datos fijos; el renderer las pide una vez)
  // naves y módulos (datos fijos: coriolis-data + EDCD FDevIDs), con nombres en español de los módulos conocidos
  handle('ed:shipdata', () => {
    const d = require('../core/data/shipdata.json');
    const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
    const es = {};
    for (const [en, v] of Object.entries(require('../core/shipengineers').MODULES)) es[norm(en)] = v.es;
    return { ships: d.ships, modules: d.modules, es };
  });
  // Builds importadas y su lista de deseos: se guardan en builds.json hasta que el usuario las borre
  const builds = require('../core/builds');
  const BUILDS_FILE = path.join(app.getPath('userData'), 'builds.json');
  const readBuilds = () => { try { const b = JSON.parse(fs.readFileSync(BUILDS_FILE, 'utf8')); return Array.isArray(b) ? b : []; } catch (e) { return []; } };
  const writeBuilds = (b) => { try { fs.writeFileSync(BUILDS_FILE, JSON.stringify(b)); } catch (e) { logLine(`[builds] no se pudo guardar: ${e.message}`); } };
  handle('ed:builds', () => readBuilds());
  handle('ed:build-import', async (e) => {
    const text = String((await clipboard.readText()) || '').slice(0, 2000000);
    // Desde la tablet solo se importa si lo copiado en el PC parece una build válida; si no, un error neutro (sin contenido)
    if (e && e.web && !builds.looksLikeBuild(text)) return { ok: false, error: 'En el portapapeles del PC no hay una build válida. Copia en el PC el texto SLEF (EDSY o Coriolis: Export › SLEF) o el enlace de la build y vuelve a pulsar.' };
    try {
      const b = builds.parse(text);
      const st = engine.snapshot().state;
      const mine = require('../core/model').fleetOfType(st.fleet, b.ship);
      const wish = builds.diff(b, mine ? mine.modules : []);
      const item = { id: `b${Date.now().toString(36)}`, at: new Date().toISOString(), ...b, against: mine ? { name: mine.name, ident: mine.ident } : null, wish };
      const list = readBuilds(); list.unshift(item); writeBuilds(list.slice(0, 50));
      return { ok: true, build: item };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  handle('ed:build-delete', (_e, id) => { writeBuilds(readBuilds().filter((b) => b.id !== id)); return true; });
  handle('ed:ship-export', async (_e, kind) => {
    const L = engine.snapshot().state.ship.loadout;
    if (!L) return { ok: false, error: 'El diario aún no ha escrito los módulos de tu nave.' };
    if (kind === 'slef') { await clipboard.writeText(builds.toSlef(L, require('./package.json').version)); return { ok: true, copied: true }; }
    const url = builds.exportUrl(kind, L);
    if (!url) return { ok: false, error: 'No se pudo crear el enlace.' };
    shell.openExternal(url);
    return { ok: true };
  });
  handle('ed:buy-search', async (_e, item) => {
    const info = builds.moduleInfo(item);
    const st = engine.snapshot().state;
    const ref = st.location && st.location.system;
    if (!info) return { ok: false, error: 'No conozco ese módulo.' };
    if (!ref) return { ok: false, error: 'Aún no sé en qué sistema estás.' };
    try { return { ok: true, ref, info, results: await spansh.outfitting({ item: String(item).toLowerCase(), info, reference: ref }) }; } catch (e) { return { ok: false, error: e.message }; }
  });
  // mercancías por tipo de construcción de colonización (datos fijos de SrvSurvey / Raven Colonial)
  handle('ed:colcosts', () => require('../core/colcosts').costList());
  handle('ed:recipes', () => {
    const b = require('../core/shipblueprints');
    // Nombres del juego en español y máximo que se puede llevar (core/data/materials.json); por símbolo y, si falta, por nombre en inglés.
    const M = require('../core/data/materials.json').materials;
    const byEn = {}; for (const v of Object.values(M)) byEn[String(v.en).toLowerCase()] = v;
    const mats = {};
    for (const [k, m] of Object.entries(b.MATS)) { const x = M[k] || byEn[String(m.name).toLowerCase()]; mats[k] = x ? { ...m, es: x.es, max: x.max } : m; }
    return { mats, blueprints: b.BLUEPRINTS, specials: b.SPECIALS, modules: b.MODULE_RECIPES };
  });
  handle('ed:here', () => hereView());
  // Minería (Skull Mining)
  handle('ed:skull', () => { skullRead(); return skullInfo(); });
  handle('ed:skull-connect', () => {
    const r = readEdmcSkull();
    if (r.ok) { settings.skull = { url: r.url, token: r.token }; saveSettings(); if (engine) skullSites(engine.snapshot(), true); }
    return r.ok ? { ok: true } : r;
  });
  handle('ed:skull-disconnect', () => { delete settings.skull; saveSettings(); skull.sites = null; skull.sitesStatus = ''; sendSkull(); return true; });
  handle('ed:rig', (_e, op) => {
    const pos = minePos((last || engine.snapshot()).state);
    if (op === 'add' && pos) { if (rigs.body !== pos.body) rigs = { body: pos.body, list: [] }; rigs.list.push({ lat: pos.lat, lon: pos.lon, t: Date.now() }); if (rigs.list.length > 50) rigs.list.shift(); }
    else if (op === 'undo') rigs.list.pop();
    else if (op === 'clear') rigs.list = [];
    if (last) { last.view.mine = mineView(last); broadcast('ed:update', last); }
    return rigs.list.length;
  });
  handle('ed:skull-refresh', () => { if (engine) skullSites(engine.snapshot(), true); return true; });
  handle('ed:open-skull-web', () => shell.openExternal('https://skullflota.github.io/SkullMining/'));
  // relectura de los archivos del plugin cada 5 s (los guarda cada 20 s durante una sesión)
  skullRead(); setInterval(() => { skullRead(); sendSkull(); }, 5000);
  handle('ed:open-data', () => shell.openPath(app.getPath('userData')));
  // Coordenadas de destino en un planeta (se guardan entre sesiones)
  const TARGET_FILE = path.join(app.getPath('userData'), 'surface-target.json');
  try { engine.setSurfaceTarget(JSON.parse(fs.readFileSync(TARGET_FILE, 'utf8'))); } catch (e) { /* sin destino guardado */ }
  // Desde la tablet solo se entrega el portapapeles del PC si es una coordenada (nunca texto arbitrario: podría ser una contraseña)
  handle('ed:clipboard-read', async (e) => {
    const text = String((await clipboard.readText()) || '');
    if (e && e.web) return geo.coordsOnly(text) || '';
    return text.slice(0, 200);
  });
  handle('ed:target-set', (_e, text) => {
    const c = geo.parseCoords(String(text || '').slice(0, 200));
    if (!c) return { ok: false, error: 'No entiendo esas coordenadas. Ejemplo: 12.345, -67.89' };
    const st = (last || engine.snapshot()).state;
    const t = { ...c, body: st.status.bodyName || null, at: new Date().toISOString() };
    engine.setSurfaceTarget(t);
    try { fs.writeFileSync(TARGET_FILE, JSON.stringify(t)); } catch (e) { /* no se guarda */ }
    return { ok: true, target: t };
  });
  handle('ed:target-clear', () => { engine.setSurfaceTarget(null); try { fs.unlinkSync(TARGET_FILE); } catch (e) { /* ya no estaba */ } return true; });
  handle('ed:plot-cancel', () => { if (plotting) plotting.cancelled = true; return true; });
  handle('ed:info', () => ({ version: require('./package.json').version, journalFolder: engine.folder, log: LOG_FILE() }));
  logLine(`[inicio] ED BUBBLE ${require('./package.json').version} · Journal: ${engine.folder}`);
  webApply();
  createWindow();
  // Actualizador: avisa en la ventana si hay una release más nueva en GitHub (ver updater.js)
  {
    const { Updater } = require('./updater');
    const installed = app.isPackaged && process.platform === 'win32';
    const updater = new Updater({
      current: process.env.ED_BUBBLE_FAKE_VERSION || require('./package.json').version, // la variable solo sirve para probar el aviso
      fetch: (u, o) => net.fetch(u, o),
      canInstall: installed,
      onState: (st) => { if (win && !win.isDestroyed()) win.webContents.send('ed:updater', st); },
      install: (file) => {
        // Instalación silenciosa: el instalador cierra esta app, copia los archivos y la vuelve a abrir
        require('child_process').spawn(file, ['/S'], { detached: true, stdio: 'ignore' }).unref();
        app.quit();
      },
    });
    ipcMain.handle('ed:updater-state', () => updater.state);
    ipcMain.handle('ed:updater-download', () => { updater.download().catch((e) => logLine(`[actualizador] ${e.message}`)); return true; });
    ipcMain.handle('ed:updater-cancel', () => { updater.cancel(); return true; });
    ipcMain.handle('ed:updater-install', () => updater.installNow());
    ipcMain.handle('ed:updater-open', () => { if (updater.state.page && /^https:\/\/github\.com\//.test(updater.state.page)) shell.openExternal(updater.state.page); return true; });
    if (prefs().autoUpdate) setTimeout(() => updater.check().then((st) => { if (st.lastError) logLine(`[actualizador] ${st.lastError}`); }), 4000);
  }
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => {
  if (engine) engine.stop();
  if (eddn) eddn.stop();
  if (web) web.stop();
  clearInterval(liveSaveTimer); liveSave();
  keys.stop();
  app.quit();
});
