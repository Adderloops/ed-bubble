'use strict';

/**
 * ED BUBBLE · proceso principal de Electron.
 * Arranca el motor de datos (../core/engine.js) y envía cada actualización a
 * la ventana. La ventana es una ventana normal (no "siempre encima"), pensada
 * para la segunda pantalla; recuerda su posición y tamaño.
 */

const { app, BrowserWindow, ipcMain, screen, shell, net, globalShortcut } = require('electron');
if (process.platform === 'win32') app.setAppUserModelId('com.adder.edbubble'); // la barra de tareas agrupa y muestra el icono propio, también en desarrollo
const path = require('path');
const fs = require('fs');
const { writeAtomic } = require('../core/atomic');
const os = require('os');
const { execFileSync, spawn } = require('child_process');
const pkg = require('./package.json');
const forgeCore = require('../core/forge');
const { Engine } = require('../core/engine');
const overlayPrefs = require('../core/overlayprefs');
const binds = require('../core/binds');
const actions = require('../core/actions');
const { KeySender } = require('../core/keysender');
const { createBackoff } = require('../core/backoff');
const { boundsVisible } = require('../core/windowbounds');
const spansh = require('../core/spansh');
const biopredict = require('../core/biopredict');
const geo = require('../core/geo');
const commodities = require('../core/commodities');
const mining = require('../core/mining');
const { EddnReceiver } = require('../core/eddn');
const { LiveData, commodityKey: liveKey } = require('../core/live');
const { WebClientServer } = require('./webserver');
const webAuth = require('../core/sessions'); // PIN de 8 cifras y sesiones de la tablet
const obsCore = require('../core/obs'); // overlays como fuentes de navegador de OBS
const { fleetOfType, fleetTypes } = require('../core/model');
const builds = require('../core/builds');
const odymods = require('../core/odymods');
const derive = require('../core/derive');
const exploration = require('../core/exploration');
const canonnCore = require('../core/canonn');
/** Plantas conocidas por otros comandantes (Canonn): una consulta por sistema, guardada en memoria y en canonn-cache.json. */
const canonn = canonnCore.createClient({
  fetchImpl: (url, opts) => ((typeof net !== 'undefined' && net.fetch) ? net.fetch(url, opts) : fetch(url, opts)),
  log: (m) => logLine(m),
  load: () => { try { return JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'canonn-cache.json'), 'utf8')); } catch (e) { return null; } },
  save: (o) => { try { require('../core/atomic').writeAtomic(path.join(app.getPath('userData'), 'canonn-cache.json'), JSON.stringify(o)); } catch (e) { /* sin caché */ } },
});

/* ---------- Canales con la ventana (y con la tablet) ---------- */
// Cada canal de ipcMain.handle se guarda también aquí para que el cliente web de la tablet
// llame exactamente a las mismas funciones; broadcast() envía a la ventana y a las tablets.
const handlers = new Map();
function handle(ch, fn) { handlers.set(ch, fn); ipcMain.handle(ch, fn); }
let persistSettings = () => {}; // guarda settings.json (se asigna al arrancar)
let bgsStatus = () => null; // BGS: estado del tick de Zoy y del webhook (se asigna al arrancar)
let bgsAutoPost = async () => {}; // BGS: envío automático a Discord al cambiar de tick (se asigna al arrancar)
let web = null; // servidor del cliente web (solo si está activado en Ajustes)
let overlayWin = null; // overlay de Materiales Colonización (app/overlay.js): recibe también el estado del juego al momento
function broadcast(ch, data) {
  if (win && !win.isDestroyed()) win.webContents.send(ch, data);
  if (overlayWin && ch === 'ed:update') overlayWin.send(ch, data);
  if (web) web.send(ch, data);
}

// Registro de incidencias: %APPDATA%\\ed-bubble-app\\ed-bubble.log (máx. ~1 MB)
const LOG_FILE = () => path.join(app.getPath('userData'), 'ed-bubble.log');
let lastDestLog = null;
function logLine(msg) {
  try {
    const f = LOG_FILE();
    try { if (fs.statSync(f).size > 1024 * 1024) fs.renameSync(f, `${f}.old`); } catch (e) { /* no existe aún */ }
    fs.appendFileSync(f, `${new Date().toISOString()} ${msg}\n`);
  } catch (e) { /* sin registro */ }
}

// Fallos de disco que antes se tragaban en silencio. Cada mensaje se registra como mucho una vez por minuto
// (guardar la ventana o los ajustes se repite mucho y llenaría el registro). No relanzan nada.
const WARN_EVERY_MS = 60000;
const warnedAt = new Map();
function logLimited(msg) {
  const now = Date.now();
  if (now - (warnedAt.get(msg) || 0) < WARN_EVERY_MS) return;
  if (warnedAt.size > 200) warnedAt.clear();
  warnedAt.set(msg, now);
  logLine(msg);
}
/** No se pudo guardar un fichero (un «no existe» al borrarlo no cuenta). */
function warnSave(file, e) {
  if (e && e.code === 'ENOENT') return;
  logLimited(`[guardado] no se pudo guardar ${path.basename(String(file))}: ${e && e.message}`);
}
/** No se pudo leer un fichero guardado: que aún no exista es lo normal; que esté roto o sin permisos, no. */
function warnLoad(file, e) {
  if (e && e.code === 'ENOENT') return;
  logLimited(`[lectura] no se pudo leer ${path.basename(String(file))}: ${e && e.message}`);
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
  } catch (e) { warnLoad(BOUNDS_FILE(), e); return null; }
}

function saveBounds(win) {
  if (win.isFullScreen() || win.isMinimized()) return; // en pantalla completa o minimizada se guarda el tamaño normal
  try {
    // maximizada: el tamaño «normal» (al restaurar), no el de toda la pantalla
    const max = win.isMaximized();
    writeAtomic(BOUNDS_FILE(), JSON.stringify({ ...(max ? win.getNormalBounds() : win.getBounds()), maximized: max }));
  } catch (e) { warnSave(BOUNDS_FILE(), e); }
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
  lang: 'es', gameLang: 'auto', langAsked: false, // idioma de la app y del juego; langAsked = ya se hizo la pregunta del idioma
  startSection: 'puente', lastSection: 'puente', // al abrir: Puente o la última sección vista
  alerts: { mission: true, dock: true, fuelRoute: true, prohibited: true, bgs: true, trade: true }, // avisos opcionales en la cabecera
  overlay: { enabled: false, x: 100, y: 0, scale: 100, frame: true, bg: true, opacity: 85, onlyMarket: true }, // overlay de la lista de compra sobre el juego (ventana aparte)
  radarOverlay: { enabled: true, x: 100, y: 55, scale: 60, frame: false, bg: false, opacity: 100, range: 0, sweep: true, north: true }, // overlay del radar de minería (arriba a la derecha, justo debajo de la brújula)
  brujulaOverlay: { enabled: false, x: 100, y: 0, scale: 100, frame: false, bg: false, opacity: 100 }, // overlay de la brújula de superficie (sin marco ni fondo por defecto)
  exoOverlay: { enabled: false, x: 0, y: 100, scale: 100, frame: true, bg: true, opacity: 85 }, // overlay del radar de muestras de exobiología
  sysOverlay: { enabled: true, x: 0, y: 0, scale: 100, frame: false, bg: false, opacity: 90 }, // overlay de plantas del sistema (cuerpos con plantas y su valor; siempre visible mientras haya plantas)
  valMin: 500000, // planetas valiosos: valor mínimo en CR al cartografiar para marcar un planeta como objetivo (Navegación › Exploración y overlay)
  valOverlay: { enabled: true, x: 0, y: 30, scale: 100, frame: true, bg: true, opacity: 90 }, // overlay de planetas valiosos (sale al llegar a un sistema con planetas por encima del filtro)
  overlayAvoid: { enabled: true, ignore: [], sig: '' }, // que los overlays no se pisen (app/overlay-layout.js): activado, pares que dejaste pisarse y a qué posiciones corresponde
  rareRules: [], // alarma de planetas raros: reglas del comandante (core/rareplanets.js)
  rareOverlay: { enabled: true, x: 100, y: 0, scale: 100, frame: true, bg: true, opacity: 95 }, // overlay de la alarma de planetas raros (sale solo al saltar una alarma)
  ravenActive: [], ravenPaused: [], ravenHidden: [], // Raven Colonial (solo lectura): proyectos que haces ahora (casilla) y proyectos quitados de la lista (×)
  eddn: { enabled: true, radius: 40 }, // datos en vivo de EDDN: activado y radio (al) de las ofertas de colonización
  fullscreen: false,
  onlyActive: true, // Estado de Vuelo/SRV: solo los indicadores encendidos
  skin: 'aura', // aspecto de la ventana: aura = Start Blue (por defecto), bridge, holo, industrial, phosphor, amethyst, neon, nave = Scify Blue, nave-amber / nave-green / nave-violet / nave-silver = Scify en otros colores, nave-imperial / nave-nebula / nave-emerald / nave-elite = Scify de tres colores
  layoutMode: 'auto', // orientación de la ventana: auto (según la forma de la ventana) | horizontal | vertical
  forge: { id: 'cyberpunk', v: 'dark' }, // Skin Forge: skin de fábrica + variante + ajustes propios
  forgeFav: [], forgeLast: null, forgeMine: [], // Forge: favoritas, última usada, skins guardadas por el usuario
  skinBtnGen: 'actual', // botones generales (pestañas, cabecera, paginadores): actual | placa | pestana | capsula
  skinFrame: 'actual', // marco de los paneles: actual | angular | orbital | modular
  skinBtn: 'actual', // forma de los botones de las skins Scify: actual | pildora | escalon | placa | pestana | hexagono | capsula
  skinFont: 'rajdhani', // fuente de títulos de las skins Scify (ver SKIN_FONTS en app.js)
  autoUpdate: true, // buscar una versión nueva en GitHub al iniciar
  rigMin: 75, // guía de taladros: distancia mínima entre taladros (m)
  rigButton: 'middle', // botón del ratón que marca taladros en el Rhino ('off' = ninguno)
  mineGuide: 'auto', // a dónde guía en el Rhino: 'auto' (el rentable más cercano) o 'manual' (el que elijas)
  carrierTwitch: { enabled: false, file: '', template: '' }, // archivo de texto con la ubicación del carrier para el bot del chat de Twitch (app/carrier-twitch.js); file vacío = Documentos\\ED BUBBLE\\carrier.txt
  web: { enabled: false }, // cliente web para tablet (servidor en la red local, con PIN)
  obs: { enabled: false, always: true, lan: false }, // overlays para OBS (fuentes de navegador, direcciones con clave; core/obs.js): activado, mostrar aunque el juego no esté delante, permitir otro PC
  bgsAuto: false, // BGS: enviar a Discord el informe de cada tick al terminar (necesita el webhook)
  novedadesSeen: '', // Novedades: última versión cuyas novedades se enseñaron (shared/novedades.js); instalación nueva = ya al día
  setupSeenVersion: '', // Puesta a punto: última versión para la que se enseñó la ventana (vacío = nunca; ver shared/puesta-a-punto.js)
};
let settings = {};
function prefs() {
  const p = { ...DEFAULT_PREFS, ...settings };
  p.jump = { ...DEFAULT_PREFS.jump, ...(settings.jump || {}) };
  p.alerts = { ...DEFAULT_PREFS.alerts, ...(settings.alerts || {}) };
  p.overlayAvoid = { ...DEFAULT_PREFS.overlayAvoid, ...(settings.overlayAvoid || {}) };
  p.eddn = { ...DEFAULT_PREFS.eddn, ...(settings.eddn || {}) };
  p.web = { ...DEFAULT_PREFS.web, ...(settings.web || {}) };
  p.obs = obsCore.normalize(settings.obs);
  p.carrierTwitch = { ...DEFAULT_PREFS.carrierTwitch, ...(settings.carrierTwitch || {}) };
  // Overlays: x / y = posición (0-100 %), scale = tamaño (50-200 %), frame = con marco; los ajustes antiguos se convierten (core/overlayprefs.js)
  const ovl = overlayPrefs.normalize;
  p.overlay = ovl(DEFAULT_PREFS.overlay, settings.overlay);
  p.radarOverlay = ovl(DEFAULT_PREFS.radarOverlay, settings.radarOverlay);
  p.brujulaOverlay = ovl(DEFAULT_PREFS.brujulaOverlay, settings.brujulaOverlay);
  p.exoOverlay = ovl(DEFAULT_PREFS.exoOverlay, settings.exoOverlay);
  p.rareOverlay = ovl(DEFAULT_PREFS.rareOverlay, settings.rareOverlay);
  p.sysOverlay = ovl(DEFAULT_PREFS.sysOverlay, settings.sysOverlay);
  p.valOverlay = ovl(DEFAULT_PREFS.valOverlay, settings.valOverlay);
  p.rareRules = require('../core/rareplanets').cleanRules(settings.rareRules) || [];
  if (!settings.jump || settings.jump.apie === undefined) p.jump.apie = p.jump.vuelo; // A pie salía antes con el ajuste de Vuelo: se conserva hasta que se toque
  if (p.skin === 'graphite') p.skin = 'neon'; // Grafito se sustituyó por Neón (2026-11-30)
  delete p.ppTracked; delete p.skull; delete p.bindsFile; delete p.eddnWatch; delete p.eddnCarriers; delete p.webPin; delete p.webPort; delete p.obsKey; // datos internos, no son ajustes de la ventana
  delete p.rareLog; delete p.bgsWebhook; delete p.bgsMy; delete p.bgsExclude; delete p.bgsAutoLast; // BGS: van en el snapshot (view.bgs); la URL del webhook nunca sale del proceso principal
  return p;
}
const SECTION_IDS = ['puente', 'crimen', 'vuelo', 'orbita', 'combate', 'exploracion', 'exobiologia', 'comercio', 'equipo', 'mineria', 'apie', 'ingenieros', 'navegacion', 'colonizacion', 'estacion', 'powerplay', 'bgs', 'misiones', 'ajustes', 'controles', 'srv', 'cmdr', 'carrier', 'camara', 'utilidades'];
/** Ajuste `tutorial`: { on: bool, seen: { id de sección: versión 1-99 } }. null borra lo visto y vuelve a enseñar la introducción. */
function cleanTutorial(v) {
  if (v === null) return null;
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const seen = {};
  if (v.seen && typeof v.seen === 'object') for (const [k, n] of Object.entries(v.seen)) if (SECTION_IDS.includes(k) && Number.isInteger(n) && n >= 1 && n <= 99) seen[k] = n;
  return { on: v.on !== false, seen };
}
/** Valida un ajuste que llega de la ventana; devuelve el valor limpio o undefined. */
function cleanPref(key, value) {
  const bool = (x) => (typeof x === 'boolean' ? x : undefined);
  if (key === 'autoJump' || key === 'autoUpdate' || key === 'fullscreen' || key === 'bgsAuto' || key === 'onlyActive') return bool(value);
  if (key === 'lang') return ['es', 'en'].includes(value) ? value : undefined; // idioma de la app (renderer/shared/i18n.js)
  if (key === 'gameLang') return ['auto', 'es', 'en', 'other'].includes(value) ? value : undefined; // idioma del juego: 'auto' = el del diario
  if (key === 'langAsked') return typeof value === 'boolean' ? value : undefined;
  if (key === 'startSection') return ['puente', 'ultima'].includes(value) ? value : undefined;
  if (key === 'lastSection') return SECTION_IDS.includes(value) ? value : undefined;
  if (key === 'skin') return ['aura', 'bridge', 'holo', 'industrial', 'phosphor', 'amethyst', 'neon', 'nave', 'nave-amber', 'nave-green', 'nave-violet', 'nave-silver', 'nave-imperial', 'nave-nebula', 'nave-emerald', 'nave-elite', 'forge'].includes(value) ? value : undefined;
  if (key === 'forge') return forgeCore.cleanForge(value) || undefined;
  if (key === 'forgeLast') return value === null ? null : (forgeCore.cleanForge(value) || undefined);
  if (key === 'forgeFav') return forgeCore.cleanFav(value);
  if (key === 'forgeMine') return forgeCore.cleanMine(value);
  if (key === 'layoutMode') return ['auto', 'horizontal', 'vertical'].includes(value) ? value : undefined;
  if (key === 'skinBtnGen') return ['actual', 'placa', 'pestana', 'capsula'].includes(value) ? value : undefined;
  if (key === 'skinFrame') return ['actual', 'angular', 'orbital', 'modular'].includes(value) ? value : undefined;
  if (key === 'skinBtn') return ['actual', 'pildora', 'escalon', 'placa', 'pestana', 'hexagono', 'capsula'].includes(value) ? value : undefined;
  if (key === 'skinFont') return ['rajdhani', 'orbitron', 'saira-condensed', 'michroma', 'audiowide', 'oxanium', 'chakra-petch', 'quantico', 'electrolize', 'aldrich', 'goldman', 'tomorrow', 'turret-road', 'jura', 'bai-jamjuree', 'russo-one', 'syncopate'].includes(value) ? value : undefined;
  if (key === 'tutorial') return cleanTutorial(value); // consejos de cada página (renderer/tutorial.js): { on, seen: { sección: versión } }; null = volver a la introducción
  if (key === 'novedadesSeen') return typeof value === 'string' && /^[0-9A-Za-z.+-]{0,40}$/.test(value) ? value : undefined;
  if (key === 'setupSeenVersion') return typeof value === 'string' && /^[0-9A-Za-z.+-]{0,40}$/.test(value) ? value : undefined;
  if (key === 'ravenActive' || key === 'ravenPaused' || key === 'ravenHidden') return Array.isArray(value) ? [...new Set(value.filter((x) => typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x)))].slice(0, 200) : undefined;
  if (key === 'rigButton') return ['middle', 'back', 'forward', 'off'].includes(value) ? value : undefined;
  if (key === 'mineGuide') return ['auto', 'manual'].includes(value) ? value : undefined;
  if (key === 'valMin') return Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 1e9 ? Math.round(Number(value)) : undefined;
  if (key === 'rigMin') return Number.isFinite(value) && value >= 30 && value <= 200 ? Math.round(value) : undefined;
  const [group, sub] = String(key).split('.');
  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); // 'in' aceptaba claves heredadas como 'toString'
  if (group === 'jump' && own(DEFAULT_PREFS.jump, sub)) return bool(value);
  if (group === 'alerts' && own(DEFAULT_PREFS.alerts, sub)) return bool(value);
  if (key === 'rareRules') return require('../core/rareplanets').cleanRules(value);
  if (/^(overlay|radarOverlay|brujulaOverlay|exoOverlay|rareOverlay|sysOverlay|valOverlay)\./.test(key)) return overlayPrefs.clean(key, value);
  if (group === 'carrierTwitch') return require('../core/carrier').twitchClean(key, value);
  if (key === 'overlayAvoid.enabled') return bool(value);
  if (key === 'eddn.enabled') return bool(value);
  if (key === 'web.enabled') return bool(value);
  if (group === 'obs') return obsCore.cleanPref(key, value);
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
  const base = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'EDMarketConnector', 'plugins');
  try {
    for (const d of fs.readdirSync(base)) {
      if (fs.existsSync(path.join(base, d, 'skull_tracker.py'))) return path.join(base, d);
    }
  } catch (e) { /* EDMC no instalado */ }
  return null;
}
let skull = { dir: null, live: null, zones: null, sites: null, sitesKey: null, sitesAt: 0, sitesBusy: false, sitesStatus: '' };
function readJson(file) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { warnLoad(file, e); return null; } }
function skullRead() {
  skull.dir = findSkullDir();
  if (!skull.dir) { skull.live = null; skull.zones = null; return; }
  skull.live = readJson(path.join(skull.dir, 'live_session.json'));
  skull.zones = readJson(path.join(skull.dir, 'zone_state.json'));
}
function skullInfo() {
  return {
    found: !!skull.dir, dir: skull.dir,
    live: mining.liveView(rhinoLive()),
    liveSrc: rhinoLive() === skull.live ? 'plugin' : 'app',
    zoneTarget: skull.zones && skull.zones.zone_target ? skull.zones.zone_target : null,
    anchors: skull.zones && skull.zones.zone_anchors ? skull.zones.zone_anchors : {},
    web: { configured: !!(settings.skull && settings.skull.url && settings.skull.token), status: skull.sitesStatus, host: (() => { try { return new URL(settings.skull.url).host; } catch (e) { return ''; } })() },
    sites: skull.sites, sitesKey: skull.sitesKey, sitesAt: skull.sitesAt,
  };
}
function sendSkull() { broadcast('ed:skull', skullInfo()); }

/* Sesión con el Rhino sin plugin (core/rhino.js): se guarda para no perderla al cerrar y, sin flota, sus depósitos pasan a «Mis sitios» */
const rhino = require('../core/rhino');
const RHINO_FILE = () => path.join(app.getPath('userData'), 'rhino-session.json');
let rhinoSaved = null; let rhinoKept = '';
const rhinoState = () => (engine && engine.state) || null;
/** El archivo del plugin si lo hay; si no, la sesión que graba la app. */
function rhinoLive() {
  const st = rhinoState(); const own = st ? rhino.liveLike(st.rhinoSession) : null;
  if (!own) return skull.live;
  return skull.live && (skull.live.saved_at || 0) + 60 >= own.saved_at ? skull.live : own; // con EDMC cerrado el archivo del plugin se queda viejo
}
function rhinoKeep(snap) {
  const st = snap.state;
  if (rhinoSaved === null) { // primera actualización: recuperar lo de antes de cerrar
    const d = readJson(RHINO_FILE()) || {};
    if (d.session && !st.rhinoSession) st.rhinoSession = d.session;
    st.minePrices = { ...(d.prices || {}), ...(st.minePrices || {}) };
    rhinoSaved = '';
  }
  const s = st.rhinoSession;
  const sig = `${s ? `${s.start}|${s.refined.length}` : ''}|${JSON.stringify(st.minePrices || {})}`;
  if (sig !== rhinoSaved) { rhinoSaved = sig; sendSkull(); try { writeAtomic(RHINO_FILE(), JSON.stringify({ session: s || null, prices: st.minePrices || {} })); } catch (e) { warnSave(RHINO_FILE(), e); } }
  const fleet = !!(settings.skull && settings.skull.url && settings.skull.token);
  if (!fleet && s && s.refined.length && `${s.start}|${s.refined.length}` !== rhinoKept) {
    rhinoKept = `${s.start}|${s.refined.length}`;
    const zone = snap.view.mine && snap.view.mine.zone != null ? snap.view.mine.zone : null;
    const next = mysites.addMined(getMySites(), s.system, s.body, rhino.minedSites(s).map((x) => ({ ...x, zone })), s.radius, Date.now());
    if (next !== getMySites()) setMySites(next);
  }
}

/** Sitios de la flota del cuerpo actual, de la web Skullmining (la misma consulta que hace el plugin). */
/**
 * Cuerpo en el que vas a minar (ver core/mining.js › mineBody).
 */
const mineBody = (st) => mining.mineBody(st);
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
  const m = /MiningLocation[^#]*#index=(\d+)/i.exec(String(d.raw || '')) || (/MiningLocation/i.test(String(d.raw || '')) ? /(\d+)\)?\s*$/.exec(String(d.name || '')) : null) || /Mining\s*Location[^()]*\((\d+)\)/i.exec(String(d.name || ''));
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
  let failed = false;
  try {
    const u = new URL(conf.url);
    for (const [k, v] of Object.entries({ view: 'body', system: sys, body, cmdr, key: conf.token })) u.searchParams.set(k, v);
    const r = await net.fetch(u.toString(), { signal: AbortSignal.timeout(30000) }); // sin respuesta no se queda «ocupado» para siempre
    const txt = await r.text();
    let d = null; try { d = JSON.parse(txt); } catch (e) { /* HTML */ }
    if (!d) skull.sitesStatus = `La URL de la flota no devuelve datos (respuesta ${r.status})`;
    else if (!d.ok) skull.sitesStatus = { auth: 'Clave incorrecta', member: 'Tu CMDR no está en la lista de la flota', token: 'La URL de la flota es antigua' }[d.error] || `La web respondió ${d.error}`;
    else { skull.sites = d.sites || []; skull.sitesStatus = ''; logLine(`[skull] sitios de ${body}: ${skull.sites.length}${skull.sites[0] ? ` (campos: ${Object.keys(skull.sites[0]).join(', ')})` : ''}`); }
  } catch (e) { skull.sitesStatus = `Sin conexión con la web (${e.message})`; logLine(`[skull] sitios: ${e.message}`); failed = true; }
  skull.sitesAt = failed ? Date.now() - (2 * 60 * 1000 - 20000) : Date.now(); // si falla, reintenta a los 20 s
  skull.sitesBusy = false;
  sendSkull();
}
const clean = (x) => (x ? String(x).trim() : null);

// Guía de taladros: taladros marcados en la app (se borran al cambiar de cuerpo)
const rigsCore = require('../core/rigs');
const RIGHIST_FILE = () => path.join(app.getPath('userData'), 'rig-history.json');
let rigs = rigsCore.fresh(null);
// botón del ratón en el juego: mantener = «taladro aquí», doble clic = deshacer (ctx.rigOp lo pone ipc/mineria)
const mouseWatch = require('./mousewatch').createMouseWatch({ logLine: (m) => logLine(m), onGesture: (g) => { if (ctx.rigOp) ctx.rigOp(g === 'hold' ? 'add' : 'undo'); } });
let rigHist = null;
// Sitios de minería marcados por el propio comandante (core/mysites.js)
const mysites = require('../core/mysites');
const MYSITES_FILE = () => path.join(app.getPath('userData'), 'my-sites.json');
let mySites = null;
function getMySites() { if (!mySites) mySites = readJson(MYSITES_FILE()) || {}; return mySites; }
function setMySites(v) { mySites = v; try { writeAtomic(MYSITES_FILE(), JSON.stringify(v)); } catch (e) { warnSave('my-sites.json', e); } }
function getRigHist() { if (!rigHist) rigHist = readJson(RIGHIST_FILE()) || {}; return rigHist; }
function setRigHist(h) { if (h === rigHist) return; rigHist = h; try { writeAtomic(RIGHIST_FILE(), JSON.stringify(h)); } catch (e) { warnSave('rig-history.json', e); } }
function minePos(st) {
  const s = st.status;
  if (!s.flags || !s.flags.hasLatLong || s.latitude == null || !s.planetRadius) return null;
  return { lat: s.latitude, lon: s.longitude, heading: s.heading, body: clean(s.bodyName), radius: s.planetRadius };
}
/** Taladros que el plugin ya conoce en el cuerpo donde estás. */
function knownRigs(pos) {
  // Decisión del usuario: la guía solo dibuja los taladros que marca él con «Taladro colocado aquí»; los «recogidos» del plugin no se pintan.
  return [];
}
/** Taladros que el plugin ha visto recoger: no se dibujan, pero se guardan para «cargar sitios anteriores». */
function seenRigs(pos) {
  const live = mining.liveView(rhinoLive());
  return live && pos && live.body === pos.body ? live.rigList : [];
}
function saveSeen(pos) {
  if (!pos) return;
  const h = rigsCore.mergeSeen(rigs, getRigHist(), seenRigs(pos), pos.radius, Date.now());
  setRigHist(h);
}
// Exploración con el Rhino (core/explore.js): terreno recorrido, centro y borde del sitio, por cuerpo
const exploreCore = require('../core/explore');
const EXPLORE_FILE = () => path.join(app.getPath('userData'), 'explore.json');
let exploreStore = null; let exploreL = null; let exploreKey = null; let exploreDirty = 0; let exploreSavedAt = 0;
function exploreSave(force) {
  if (!exploreStore || !exploreDirty) return;
  if (!force && Date.now() - exploreSavedAt < 10000) return;
  exploreSavedAt = Date.now(); exploreDirty = 0;
  try { writeAtomic(EXPLORE_FILE(), JSON.stringify(exploreStore)); } catch (e) { warnSave('explore.json', e); }
}
/** El mapa de exploración que alcanza tu posición (el guardado, o uno nuevo), listo para pintar. */
function exploreFor(st, pos) {
  if (!exploreStore) exploreStore = readJson(EXPLORE_FILE()) || {};
  const key = `${st.location.system || '?'}|${pos.body}`;
  if (exploreL && exploreKey === key) { const [x, y] = exploreCore.xy(exploreL.map, pos.lat, pos.lon); if (Math.abs(x) <= exploreCore.REACH_M && Math.abs(y) <= exploreCore.REACH_M) return exploreL; }
  exploreSave(true);
  let m = exploreCore.pick(exploreStore, key, pos.lat, pos.lon);
  if (!m) { m = exploreCore.add(exploreStore, key, exploreCore.newMap(pos.lat, pos.lon, pos.radius)); exploreDirty = 1; }
  exploreKey = key; exploreL = exploreCore.live(m); return exploreL;
}
/** La Nomad y el Scarab también cuentan como SRV en Status.json: el radar de exploración es solo del Rhino. */
const inRhino = (st) => !!(st.status.flags && st.status.flags.isInSRV && /rhino/i.test((st.srv && st.srv.type) || ''));
/** Pinta si vas en el Rhino y devuelve lo que dibuja el radar (null fuera del Rhino). */
function exploreView(st, pos) {
  if (!pos || !inRhino(st)) return null;
  const L = exploreFor(st, pos);
  if (exploreCore.paint(L, pos.lat, pos.lon)) { exploreDirty = 1; exploreSave(false); }
  return exploreCore.view(L, pos, skull.zones && skull.zones.zone_anchors);
}
/** Lo que la pantalla de Minería necesita en cada actualización (posición, guía, zona, sitios). */
function mineView(snap) {
  const pos = minePos(snap.state);
  if (pos && rigs.body !== pos.body) { rigs = rigsCore.fresh(pos.body); saveSeen(pos); rigs = rigsCore.apply(rigs, 'load', pos, getRigHist(), Date.now()).st; } // al volver a un cuerpo, ya salen los sitios de la última vez
  const live = mining.liveView(rhinoLive());
  saveSeen(pos);
  const known = rigsCore.visibleKnown(rigs, knownRigs(pos), pos && pos.radius);
  const target = pos ? pos.body : mineBody(snap.state);
  const sameBody = target && skull.sitesKey && skull.sitesKey.endsWith(`|${target}`);
  return {
    target: mineZones(snap.state, target),
    pos: pos ? { lat: pos.lat, lon: pos.lon, body: pos.body } : null,
    marked: rigs.list.length, known: known.length, knownList: known.length,
    guide: pos ? mining.rigGuide([...rigs.list, ...known], pos, pos.radius, settings.rigMin || 75) : null,
    ghosts: pos ? mining.ghostView(rigs.ghosts, pos, pos.radius) : [],
    analysis: mining.analysis(rhinoLive(), settings.rigMin || 75),
    suggest: rhino.suggest(rhinoLive(), pos, pos && pos.radius),
    saved: pos ? rigsCore.savedInfo(getRigHist(), pos.body, Date.now()) : null,
    zone: pos && live ? mining.zoneAt(skull.zones && skull.zones.zone_anchors, pos.body, pos.lat, pos.lon, pos.radius) : null,
    zoneUnknown: !!(pos && live && live.body === pos.body && rhino.isRhino(snap.state) && live.siteSignal == null && !(mineZones(snap.state, target) || {}).selected
      && mining.zoneAt(skull.zones && skull.zones.zone_anchors, pos.body, pos.lat, pos.lon, pos.radius) == null),
    sites: (() => { // los de la flota (si hay) y los propios; los propios que la flota ya tiene no se repiten
      const fleet = sameBody && skull.sites ? skull.sites : null;
      const own = target ? mysites.view(getMySites(), snap.state.location.system, target, mining.MINERALS, fleet, pos ? pos.radius : null) : [];
      if (!fleet && !own.length) return null;
      const info = { prices: snap.state.minePrices || {}, perCollection: live && live.perCollection, terrain: live && live.body === target ? live.terrain : null, minerals: mining.MINERALS };
      return mining.sitesView([...(fleet || []), ...own], pos, pos ? pos.radius : null).map((x) => ({ ...x, card: rhino.card(x, info) }));
    })(),
    explore: exploreView(snap.state, pos),
    zoneGoal: null, // lo rellena mineGoal
  };
}

/** Punto de la zona de minería que tienes fijada en el juego: el ancla del plugin o, si no, el centro de los sitios de la flota en esa zona. */
/** La brújula va sola a la zona fijada en el juego, una vez por zona: si luego eliges un sitio, manda tu elección. */
let mineGoalKey = '';
/** «Guiar a: rentable más cercano»: en el Rhino, el destino sigue al sitio rentable que tengas más cerca (nunca pisa uno que fijaste tú). */
function mineAutoNearest(snap) {
  if (settings.mineGuide === 'manual' || !rhino.isRhino(snap.state)) return false;
  const mv = snap.view.mine;
  const s = mv.pos ? rhino.nearestUsable(mv.sites) : null;
  const cur = snap.state.surfaceTarget;
  if (!s) { if (cur && cur.auto === 'cercano' && mv.sites) engine.setSurfaceTarget(null); return false; } // todos agotados: sin destino
  if (cur && !cur.auto) return true;
  if (cur && cur.body === mv.pos.body && cur.lat === s.lat && cur.lon === s.lon) return true;
  engine.setSurfaceTarget({ lat: s.lat, lon: s.lon, body: mv.pos.body, name: s.mineral || s.type || 'Sitio', at: new Date().toISOString(), auto: 'cercano' });
  return true;
}
function mineAutoGoal(snap) {
  if (mineAutoNearest(snap)) return;
  const g = snap.view.mine.zoneGoal;
  const key = g ? `${g.body}|${g.zone}` : '';
  if (key === mineGoalKey) return;
  mineGoalKey = key;
  if (!g) return;
  engine.setSurfaceTarget({ lat: g.lat, lon: g.lon, body: g.body, name: `Zona ${g.zone}`, at: new Date().toISOString(), auto: 'mineria' });
  logLine(`[minería] brújula hacia la zona ${g.zone} de ${g.body} (${g.src})`);
}

function mineGoal(mv, body) {
  const sel = mv && mv.target && mv.target.selected;
  if (sel == null || !body) return null;
  const a = skull.zones && skull.zones.zone_anchors && skull.zones.zone_anchors[`${body}|${sel}`];
  if (Array.isArray(a) && a[0] != null) return { zone: sel, body, lat: a[0], lon: a[1], src: 'ancla' };
  const z = (mv.sites || []).filter((x) => x.zone === sel && x.lat != null);
  if (!z.length) return null;
  return { zone: sel, body, lat: z.reduce((s, x) => s + x.lat, 0) / z.length, lon: z.reduce((s, x) => s + x.lon, 0) / z.length, src: 'sitios' };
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
  const tomlFile = process.env.ED_BUBBLE_EDMC_CONFIG || path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'EDMarketConnector', 'config.toml');
  try {
    const text = fs.readFileSync(tomlFile, 'utf8');
    const url = tomlSetting(text, 'skullmining_url').trim(); const token = tomlSetting(text, 'skullmining_token').trim();
    if (url && token) return { ok: true, url, token };
  } catch (e) { /* sin config.toml: EDMC antiguo */ }
  if (process.platform !== 'win32') return { ok: false, error: 'No encuentro la URL o la clave en los ajustes de Skull Mining en EDMC.' };
  // EDMC 5: registro de Windows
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
  const owned = new Set([...fleetTypes(fleet), ...(((st.cmdr.extra || {}).fleet) || []).map((x) => String(x.type || '').toLowerCase())]);
  const mods = new Map(); const ships = new Map();
  for (const b of Array.isArray(list) ? list : []) {
    const f = fleetOfType(fleet, b.ship);
    for (const it of b.wish || []) {
      if ((it.kind !== 'buy' && it.kind !== 'add') || !it.item) continue;
      const h = f && (f.modules || []).find((m) => m.slot && String(m.slot).toLowerCase() === String(it.slot).toLowerCase());
      if (h && h.item === it.item) continue;
      const sym = String(it.item).toLowerCase();
      if (!mods.has(sym)) { const i = builds.moduleInfo(it.item); mods.set(sym, i ? `${i.cls != null ? i.cls : ''}${i.rating || ''} ${i.name}`.trim() : it.item); }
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
  try { writeAtomic(liveFile, JSON.stringify(live.toJSON())); live.dirty = false; } catch (e) { logLine(`[eddn] guardar: ${e.message}`); }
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
    bars: live.x.barsNear(origin, 100, wantMats, now).map((b) => ({ ...b, match: b.match.map((x) => ({ ...x, name: odymods.MAT_NAMES[x.key] || x.key })) })), wantMats,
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
    snap.view.alerts = derive.sortAlerts([...snap.view.baseAlerts, ...liveAlerts(snap.view.live)]);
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
  const nk = exploration.nameKey;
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
  const basePayout = require('../core/exosys').basePayout;
  const predictions = (me.landable === false || noBio ? [] : biopredict.predict(biopredict.bodyProps(me, list, pos), known)).map((p) => ({ ...p, value: basePayout(p.species) }));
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
    engine.setSystemBio(addr, out, sysBioPartial);
  } catch (e) { logLine(`[bio] predicción del sistema: ${e.message}`); engine.setSystemBio(addr, {}, true); }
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
  if (info.species) engine.learnBioValues(Object.fromEntries(info.species.filter((x) => x.species && x.value).map((x) => [exploration.nameKey(x.species), x.value])));
  // plantas conocidas de otros comandantes: Canonn se junta con lo de Spansh (sin repetir la misma planta); cada punto dice de cuál viene
  try {
    const sysName = snap.state.location.system;
    const cn = sysName ? await canonn.system(sysName) : null;
    const plants = (cn && cn.bodies[a.body]) || [];
    if (plants.length || (info.species && info.species.length)) info.species = canonnCore.merge(info.species, plants, require('../core/exosys').basePayout);
    info.canonn = plants.length;
  } catch (e) { logLine(`[canonn] ${e.message}`); }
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
const WEB_DENY = new Set(['ed:bgs-webhook-paste', 'ed:bgs-webhook-clear', 'ed:binds-import', 'ed:link-pick-file', 'ed:link-pick-icon', 'ed:display-move', 'ed:open-data', 'ed:binds-folder', 'ed:web-newpin', 'ed:web-qr-url', 'ed:obs-info', 'ed:obs-newkey', 'ed:obs-open', 'ed:carrier-twitch-file']);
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
/* ---------- Overlays para OBS (core/obs.js) ---------- */
/** Clave secreta de las direcciones de OBS (se crea la primera vez; «Crear claves nuevas» la cambia y corta las páginas abiertas). */
function obsKey() {
  if (!obsCore.validKey(settings.obsKey)) { settings.obsKey = obsCore.newKey(); persistSettings(); }
  return settings.obsKey;
}
const obsPrefs = () => obsCore.normalize(settings.obs);
// «Mostrar siempre» desactivado: se vigila qué ventana está delante (la misma vigilancia de los overlays del juego)
let obsFg = null;
function obsFgSync() {
  const need = obsPrefs().enabled && !obsPrefs().always;
  if (need && !obsFg) { obsFg = require('./foreground').createWatcher({ logLine, onChange: () => {} }); obsFg.start(); }
  else if (!need && obsFg) { obsFg.stop(); obsFg = null; }
}
app.on('will-quit', () => { if (obsFg) obsFg.stop(); });
/** Lo que enseña Ajustes › Overlays en OBS (solo la ventana del PC: lleva la clave). */
function obsInfo() {
  const o = obsPrefs(); const key = obsKey();
  const st = web ? web.status() : { running: false, error: null, obsClients: 0 };
  const port = web ? web.port : Number(settings.webPort) || 8742;
  const lanUrl = web && web.host === '0.0.0.0' ? web.urls()[0] : null;
  const base = o.lan && lanUrl ? lanUrl : `http://127.0.0.1:${port}`;
  return {
    ...o, running: !!st.running, error: st.error || null, port, base, clients: st.obsClients || 0,
    overlays: obsCore.OVERLAYS.map((ov) => ({ id: ov.id, label: ov.label, w: ov.w, h: ov.h, url: obsCore.overlayUrl(base, ov.id, key, false, settings.lang), demo: obsCore.overlayUrl(base, ov.id, key, true, settings.lang) })),
  };
}

/** Arranca o para el servidor web según Ajustes: lo necesitan la tablet y/o los overlays para OBS. */
let webClosing = null; // el servidor anterior aún arrancando que se está cerrando (su puerto sigue ocupado hasta entonces)
function stopWeb() {
  if (!web) return;
  const w = web; web = null; const pending = w.starting; w.stop();
  if (pending) webClosing = pending.then(() => {}, () => {});
}
async function webApply() {
  const tablet = !!(settings.web && settings.web.enabled);
  const obs = obsPrefs();
  obsFgSync();
  if (!tablet && !obs.enabled) { stopWeb(); broadcastWeb(); return; }
  // Solo la tablet o «Usar OBS desde otro PC» abren el servidor a la red; solo OBS en este PC = solo 127.0.0.1
  const host = tablet || obs.lan ? '0.0.0.0' : '127.0.0.1';
  if (web && web.host !== host) stopWeb();
  if (web && !tablet) for (const c of [...web.clients]) if (!c.obs) web.drop(c); // tablet desactivada con el servidor abierto por OBS: las tablets salen
  if (web && !obs.enabled) for (const c of [...web.clients]) if (c.obs) web.drop(c);
  if (webClosing) { await webClosing; webClosing = null; }
  if (!web) {
    webPin(); obsKey();
    web = new WebClientServer({
      port: Number(settings.webPort) || 8742,
      host,
      rendererDir: path.join(__dirname, 'renderer'),
      extraRoots: [['/node_modules/@fontsource/', path.join(__dirname, 'node_modules', '@fontsource')]], // en desarrollo (en el instalador van en renderer/fontsource)
      handlers, deny: WEB_DENY, denySettings: new Set(['web.enabled', 'obs.enabled', 'obs.always', 'obs.lan']),
      getPin: () => settings.webPin,
      sessions: getWebSessions(),
      tabletOn: () => !!(settings.web && settings.web.enabled),
      obs: { isOn: () => obsPrefs().enabled, isLan: () => obsPrefs().lan, getKey: obsKey },
      version: pkg.version,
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
  try { cached = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { warnLoad(file, e); }
  if (cached && cached.list) biopredict.setNebulae(cached.list);
  if (process.env.ED_BUBBLE_OFFLINE === '1') return;
  if (cached && cached.at && Date.now() - cached.at < 7 * 86400000) return;
  try {
    const r = await fetch('https://edastro.com/mapcharts/files/nebulae-coordinates.csv', { headers: { 'User-Agent': 'ED-BUBBLE' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    // columnas: Name, System, X, Y, Z, Type
    const list = (await r.text()).split(/\r?\n/).slice(1).map((l) => l.split(',')).filter((p) => p.length >= 5)
      .map((p) => [Number(p[2]), Number(p[3]), Number(p[4])]).filter((v) => v.every(Number.isFinite));
    if (list.length > 100) { biopredict.setNebulae(list); writeAtomic(file, JSON.stringify({ at: Date.now(), list })); }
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
  // Lo que comparten los módulos de app/ipc/ (las variables que cambian de valor van con get/set)
  const ctx = {
    LOG_FILE,
    bodyInfo,
    broadcast,
    broadcastWeb,
    cleanPref,
    controlsInfo,
    eddnApply,
    eddnWatchList,
    getWebSessions,
    handle,
    hereView,
    keys,
    live,
    loadControls,
    logLine,
    warnLoad,
    warnSave,
    minePos,
    mineView, getMySites, setMySites, mysites,
    prefs,
    pushLive,
    readEdmcSkull,
    readJson,
    saveBounds,
    saveSettings: (...a) => saveSettings(...a),
    spanshOffline,
    seedWatched,
    sendSkull,
    skull,
    skullInfo,
    skullRead,
    skullSites,
    webApply,
    obsInfo, obsKey, obsPrefs, obsState: () => ({ show: obsPrefs().always || !obsFg || obsFg.gameInFront() }),
    webInfo,
    webPin,
    withFacts,
    get bgsAutoPost() { return bgsAutoPost; }, set bgsAutoPost(v) { bgsAutoPost = v; },
    get bgsStatus() { return bgsStatus; }, set bgsStatus(v) { bgsStatus = v; },
    get commNames() { return commNames; }, set commNames(v) { commNames = v; },
    get controls() { return controls; }, set controls(v) { controls = v; },
    get eddn() { return eddn; }, set eddn(v) { eddn = v; },
    get engine() { return engine; }, set engine(v) { engine = v; },
    get last() { return last; }, set last(v) { last = v; },
    get liveCache() { return liveCache; }, set liveCache(v) { liveCache = v; },
    get persistSettings() { return persistSettings; }, set persistSettings(v) { persistSettings = v; },
    get plotting() { return plotting; }, set plotting(v) { plotting = v; },
    get rigs() { return rigs; }, set rigs(v) { rigs = v; },
    getRigHist, setRigHist, rigsCore, knownRigs, seenRigs, saveSeen,
    exploreOp(op) { const st = (last || (typeof engine !== 'undefined' && engine && engine.snapshot()) || {}).state; const pos = st && minePos(st); if (!pos || !inRhino(st)) return false; const L = exploreFor(st, pos); const r = exploreCore.apply(L, String(op), pos, skull.zones && skull.zones.zone_anchors); if (r) { exploreDirty = 1; exploreSave(true); } return r; },
    get settings() { return settings; }, set settings(v) { settings = v; },
    get web() { return web; }, set web(v) { web = v; },
    get webQrUrl() { return webQrUrl; }, set webQrUrl(v) { webQrUrl = v; },
    get win() { return win; }, set win(v) { win = v; },
  };
  loadNebulae();
  // Ajustes guardados: se leen lo primero (los controles dependen de ellos)
  const SETTINGS_FILE = path.join(app.getPath('userData'), 'settings.json');
  const hadSettings = fs.existsSync(SETTINGS_FILE);
  try { settings = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) || {}; if (Object.keys(settings).length) { try { fs.copyFileSync(SETTINGS_FILE, `${SETTINGS_FILE}.bak`); } catch (e) { /* sin copia */ } } } catch (e) {
    warnLoad(SETTINGS_FILE, e);
    // ajustes ilegibles: se prueba la copia de seguridad (la última lectura buena) antes de empezar de cero
    try { settings = JSON.parse(fs.readFileSync(`${SETTINGS_FILE}.bak`, 'utf8')) || {}; logLine('[ajustes] settings.json estaba dañado; se recuperaron los ajustes de la copia de seguridad'); } catch (e2) { /* sin copia */ }
  }
  // Puesta a punto: instalación nueva = bienvenida (vacío); quien ya usaba la app no la ve por lo que ya existía, solo por comprobaciones de versiones nuevas
  if (settings.novedadesSeen === undefined) settings.novedadesSeen = hadSettings ? '' : pkg.version; // instalación nueva: sin novedades que contar; quien ya usaba la app las ve una vez
  if (settings.setupSeenVersion === undefined) settings.setupSeenVersion = hadSettings ? '0.7.0' : '';
  spansh.setFetch((url, opts) => net.fetch(url, opts));
  require('../core/raven').setFetch((url, opts) => net.fetch(url, opts));
  // Solo desarrollo: ED_BUBBLE_SPANSH_FIXTURE=carpeta con search.json y suggest.json (sin red)
  if (process.env.ED_BUBBLE_SPANSH_FIXTURE) {
    const dir = process.env.ED_BUBBLE_SPANSH_FIXTURE;
    spansh.setFetch(async (url) => new Response(fs.readFileSync(path.join(dir, /field_values/.test(url) ? 'suggest.json' : /stations\/search/.test(url) ? 'markets.json' : /api\/body\//.test(url) ? 'body.json' : 'search.json'))));
  }
  engine = new Engine({ folder: process.env.ED_JOURNAL_FOLDER || undefined });
  // Flota: los módulos de cada nave que has usado (para comparar builds), guardados entre sesiones
  // porque el historial que se lee al arrancar solo cubre los últimos diarios
  const FLEET_FILE = path.join(app.getPath('userData'), 'fleet.json');
  try { engine.state.fleet = JSON.parse(fs.readFileSync(FLEET_FILE, 'utf8')) || {}; } catch (e) { warnLoad(FLEET_FILE, e); }
  let fleetSaved = JSON.stringify(engine.state.fleet || {});
  engine.on('update', (snap) => {
    last = snap;
    // diagnóstico (overlay de plantas): qué escribe el juego en Status.json › Destination al fijar y quitar un destino, junto con el cuerpo cercano
    { const dr = `${(snap.state.destination || {}).rawStatus || 'sin destino'} | cuerpo cercano: ${(snap.state.status || {}).bodyName || '-'}`; if (dr !== lastDestLog) { lastDestLog = dr; logLine(`[destino] ${dr}`); } }
    const fj = JSON.stringify(snap.state.fleet || {});
    if (fj !== fleetSaved) { fleetSaved = fj; try { writeAtomic(FLEET_FILE, fj); } catch (e) { warnSave(FLEET_FILE, e); } }
    snap.view.mine = mineView(snap);
    snap.view.mine.zoneGoal = mineGoal(snap.view.mine, snap.view.mine.target && snap.view.mine.target.body);
    mineAutoGoal(snap);
    rhinoKeep(snap);
    mouseWatch.set(rhino.isRhino(snap.state) ? settings.rigButton || 'middle' : 'off');
    if (ctx.carrierTwitch) ctx.carrierTwitch.write();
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
    // exobiología preparada: al llegar al cuerpo elegido se fija como destino de la brújula
    const pt = require('../core/exosys').planTarget(snap.state);
    if (pt) {
      engine.setSurfaceTarget(pt); engine.setExoPlan(null);
      try { writeAtomic(path.join(app.getPath('userData'), 'surface-target.json'), JSON.stringify(pt)); } catch (e) { warnSave('surface-target.json', e); }
      logLine(`[exobiología] destino fijado en ${pt.body}`);
    }
    // destino fijado sin cuerpo: se completa al llegar a uno
    const nt = geo.adoptBody(snap.state.surfaceTarget, snap.state);
    if (nt) {
      engine.setSurfaceTarget(nt);
      try { writeAtomic(path.join(app.getPath('userData'), 'surface-target.json'), JSON.stringify(nt)); } catch (e) { warnSave('surface-target.json', e); }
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
    if (changed) { try { writeAtomic(CNAMES_FILE, JSON.stringify(commNames)); } catch (e) { warnSave(CNAMES_FILE, e); } }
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
      if (changed) writeAtomic(CNAMES_FILE, JSON.stringify(commNames));
    } catch (e) { logLine(`[mercancías] nombres: ${e.message}`); }
  }, 4000);
  const NEUTRON_FILE = path.join(app.getPath('userData'), 'neutron.json');
  try { engine.learnBioValues(JSON.parse(fs.readFileSync(BIOVAL_FILE, 'utf8'))); } catch (e) { warnLoad(BIOVAL_FILE, e); }
  try { engine.setNeutronRoute(JSON.parse(fs.readFileSync(NEUTRON_FILE, 'utf8'))); } catch (e) { warnLoad(NEUTRON_FILE, e); }
  // carrier y CMDR: lo último conocido (CarrierStats o la flota pueden ser de hace semanas); el historial lo pone al día
  const CARRIER_FILE = path.join(app.getPath('userData'), 'carrier.json');
  const CMDR_FILE = path.join(app.getPath('userData'), 'cmdr.json');
  try { const c = JSON.parse(fs.readFileSync(CARRIER_FILE, 'utf8')); if (c && typeof c === 'object') engine.state.carrier = { ...engine.state.carrier, ...c, jump: null }; } catch (e) { warnLoad(CARRIER_FILE, e); }
  try { const c = JSON.parse(fs.readFileSync(CMDR_FILE, 'utf8')); if (c && typeof c === 'object') engine.state.cmdr.extra = { ...engine.state.cmdr.extra, ...c }; } catch (e) { warnLoad(CMDR_FILE, e); }
  let carrierSaved = null; let cmdrSaved = null;
  let bioSaved = -1; let neutronSaved = JSON.stringify(engine.state.neutron || null);
  const SAMPLES_FILE = path.join(app.getPath('userData'), 'biosamples.json');
  let samplesRestored = false; let samplesSaved = null;
  saveExplore = (snap) => {
    // posiciones de las muestras biológicas: se guardan y, al reabrir en el mismo sistema, se recuperan
    const addr = snap.state.location.systemAddress;
    if (!samplesRestored && addr != null) {
      samplesRestored = true;
      try { const sv = JSON.parse(fs.readFileSync(SAMPLES_FILE, 'utf8')); if (sv && sv.address === addr) engine.restoreBioSamples(sv.bio); } catch (e) { warnLoad(SAMPLES_FILE, e); }
    } else if (samplesRestored && addr != null) {
      const sj = JSON.stringify({ address: addr, bio: snap.state.bio || {} });
      if (sj !== samplesSaved) { samplesSaved = sj; try { writeAtomic(SAMPLES_FILE, sj); } catch (e) { warnSave(SAMPLES_FILE, e); } }
    }
    const X = snap.state.exploration;
    if (X.bioValuesChanged !== bioSaved) { bioSaved = X.bioValuesChanged; try { writeAtomic(BIOVAL_FILE, JSON.stringify(X.bioValues)); } catch (e) { warnSave(BIOVAL_FILE, e); } }
    learnCommodityNames(snap.state);
    const cj = JSON.stringify(snap.state.carrier || null);
    if (cj !== carrierSaved) { carrierSaved = cj; try { writeAtomic(CARRIER_FILE, cj); } catch (e) { warnSave(CARRIER_FILE, e); } }
    const mj = JSON.stringify(snap.state.cmdr.extra || null);
    if (mj !== cmdrSaved) { cmdrSaved = mj; try { writeAtomic(CMDR_FILE, mj); } catch (e) { warnSave(CMDR_FILE, e); } }
    const nj = JSON.stringify(snap.state.neutron || null);
    if (nj !== neutronSaved) { neutronSaved = nj; try { if (snap.state.neutron) writeAtomic(NEUTRON_FILE, nj); else fs.unlinkSync(NEUTRON_FILE); } catch (e) { warnSave(NEUTRON_FILE, e); } }
  };
  require('./ipc/comercio').register(ctx); // neutrones y comercio
  engine.on('warning', (msg) => { console.warn('[engine]', msg); logLimited(`[motor] ${msg}`); });
  engine.tailer.on('listener-error', ({ event, error }) => logLine(`[journal] error al procesar ${event || 'evento sin nombre'}: ${error && error.stack ? error.stack : error}`));
  // Datos en vivo (EDDN): lo guardado, los sistemas vigilados y tus propios saltos
  liveFile = path.join(app.getPath('userData'), 'eddn-live.json');
  try { live.load(JSON.parse(fs.readFileSync(liveFile, 'utf8'))); } catch (e) { warnLoad(liveFile, e); }
  live.setWatch(eddnWatchList()); live.dirty = false;
  live.setPowerplaySystems([settings.ppTracked]);
  live.setTrackKeys(COL_KEYS);
  buildsFile = path.join(app.getPath('userData'), 'builds.json');
  live.x.setFollow(settings.eddnCarriers || []);
  engine.tailer.on('event', (e) => {
    const v0 = live.version;
    const r = live.journal(e);
    // «Solicitar atraque» desde ED BUBBLE: al concederte plataforma, un último «volver atrás» cierra el panel de contactos
    if (e.event === 'DockingDenied' || e.event === 'DockingCancelled' || e.event === 'Docked') ctx.dockAskedAt = 0;
    if (e.event === 'DockingGranted' && ctx.dockAskedAt && Date.now() - ctx.dockAskedAt < 60000 && !plotting) {
      ctx.dockAskedAt = 0;
      setTimeout(() => {
        const b = actions.build('dock_back', ctx.controls.binds);
        if (b.error) { logLine(`[teclas] dock_back: ${b.error}`); return; }
        keys.run(b.ops).then((res) => { if (!res.ok) logLine(`[teclas] dock_back: ${res.error}`); }).catch((er) => logLine(`[teclas] dock_back: ${er.message}`));
      }, 600);
    }
    hereFactsChanged();
    // cambios del BGS, o tus propios portanaves, bartenders y señales (sin EDMC)
    if ((r && r.items.length) || (live.version !== v0 && ['Docked', 'Location', 'CarrierJump', 'FCMaterials', 'FSSSignalDiscovered'].includes(e.event))) pushLive();
  });
  liveSaveTimer = setInterval(liveSave, 5 * 60000); // cada 5 min (y al cerrar)
  for (const n of eddnWatchList()) if (!live.bgs[n.toLowerCase()] || !live.bgs[n.toLowerCase()].snap) seedWatched(n);
  { const t0 = Date.now(); engine.start(); const ms = Date.now() - t0; if (ms > 400) logLine(`[arranque] el historial de diarios tardó ${ms} ms`); }
  // variantes de plantas descubiertas (checklist por región): se leen todos los diarios una vez y luego solo los nuevos
  (async () => {
    const file = path.join(app.getPath('userData'), 'bio-variants.json');
    let cache = {}; try { cache = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { cache = {}; }
    if (cache.v !== 4) cache = { v: 4 }; // v4 (especies raras y colores de otros idiomas), v3, v2: nombres de especie en inglés (antes, con el juego en otro idioma, salían traducidos): se vuelve a leer todo
    try {
      const changed = await require('../core/biovariants').indexFolderAsync(engine.folder, cache) || !fs.existsSync(file);
      engine.setBioVariants(cache.have);
      if (changed) writeAtomic(file, JSON.stringify(cache));
    } catch (e) { logLine(`[variantes] ${e.message}`); }
  })();
  // control de Powerplay de los vigilados guardado de otras sesiones (EDDN no repite lo antiguo)
  for (const W of Object.values(live.bgs)) {
    const S = W.snap;
    if (S && S.ppState) engine.addRemoteControl({ timestamp: S.at, StarSystem: W.name, ControllingPower: S.power, Powers: S.powers, PowerplayState: S.ppState, PowerplayStateControlProgress: S.progress, PowerplayStateReinforcement: S.reinf, PowerplayStateUndermining: S.underm }, S.src);
  }
  if (process.env.ED_BUBBLE_OFFLINE !== '1') eddnApply();
  require('./ipc/bgs').register(ctx); // BGS (Discord, ticks, informe)
  require('./ipc/eddn').register(ctx); // EDDN (vigilados y seguidos)
  handle('ed:snapshot', () => last || decorateLive(engine.snapshot()));
  loadControls();
  keys.on('warning', (m) => console.warn('[teclas]', m));
  keys.start();
  require('./ipc/sistema').register(ctx); // tablet, controles, abrir y copiar

  /* ---------- Utilidades: accesos directos del comandante (webs y programas, con su icono) ---------- */
  require('./ipc/enlaces').register(ctx); // enlaces del usuario

  require('./ipc/navegacion').register(ctx); // búsqueda de sistemas, mercados y trazado de ruta
  // Ajustes guardados (sistema de Powerplay seguido, …)
  const saveSettings = () => { try { fs.writeFileSync(`${SETTINGS_FILE}.tmp`, JSON.stringify(settings, null, 2)); fs.renameSync(`${SETTINGS_FILE}.tmp`, SETTINGS_FILE); } catch (e) { logLine(`[ajustes] ${e.message}`); } };
  persistSettings = saveSettings;
  // Alarma de planetas raros: reglas e historial de avisos guardados; cada aviso nuevo se guarda y suena/parpadea en la ventana
  engine.setRareRules(prefs().rareRules);
  engine.setRareLog(settings.rareLog);
  engine.on('rare', (list) => {
    settings.rareLog = (engine.state.rare && engine.state.rare.log || []).slice(0, 50); saveSettings();
    for (const a of list) logLine(`[raros] ${a.ruleName}: ${a.body || a.system} · ${a.cls || ''} ${a.atmo || ''} (${a.src})`);
    broadcast('ed:rare', list.map((a) => ({ id: a.id, sound: a.sound, app: a.app })));
  });
  ctx.carrierTwitch = require('./carrier-twitch').create({ prefs, documentsDir: () => app.getPath('documents'), getState: () => engine.state, logLine });
  ctx.carrierTwitch.write();
  setInterval(() => ctx.carrierTwitch.write(), 30000); // el salto programado pasa a «hecho» con la hora, sin evento nuevo
  if (settings.ppTracked) engine.setTrackedSystem(settings.ppTracked);
  require('./ipc/ajustes').register(ctx); // ajustes, pantallas y controles del juego
  require('./ipc/datos').register(ctx); // datos de naves, builds y recetas
  require('./ipc/mineria').register(ctx); // minería (Skull Mining)
  app.on('will-quit', () => mouseWatch.stop());
  require('./ipc/utilidades').register(ctx); // destino en planeta, portapapeles e información
  require('./ipc/rareplanets').register(ctx); // alarma de planetas raros
  require('./ipc/crimen').register(ctx); // Crimen: Record Cleaner cerca
  logLine(`[inicio] ED BUBBLE ${pkg.version} · Journal: ${engine.folder}`);
  webApply();
  createWindow();
  // Los 5 overlays son 5 ventanas de Chromium: se crean cuando la ventana principal ya ha cargado (antes competían con ella al arrancar)
  const startOverlays = () => {
    if (ctx.overlay || !win || win.isDestroyed()) return;
    const t0 = Date.now();
    // Que los overlays no se pisen: los que se solapan se apartan solos y sale un aviso en el juego (app/overlay-layout.js)
    const layout = require('./overlay-layout').create({ BrowserWindow, screen, globalShortcut, prefs, logLine,
      saveOverlayPrefs: (map) => { for (const [k, v] of Object.entries(map)) settings[k] = { ...(settings[k] || {}), ...v }; saveSettings(); for (const k of Object.keys(map)) if (ctx[k]) ctx[k].apply(); },
      saveAvoid: (v) => { settings.overlayAvoid = { ...(settings.overlayAvoid || {}), ...v }; saveSettings(); } });
    ctx.overlayLayout = layout;
    // Overlay de la lista de compra (ventana aparte, desactivada por defecto; ver app/overlay.js)
    ctx.overlay = require('./overlay').create({ layout, BrowserWindow, screen, ipcMain, globalShortcut, prefs, logLine });
    overlayWin = ctx.overlay;
    ctx.overlay.registerHotkey();
    ctx.overlay.apply();
    // Overlay del radar de minería (otra ventana, otros ajustes y otro atajo)
    ctx.radarOverlay = require('./overlay').create({ layout, BrowserWindow, screen, ipcMain, globalShortcut, prefs, logLine, key: 'radarOverlay', page: 'overlay-radar.html', hotkey: 'CommandOrControl+Alt+R', name: 'overlay-radar',
      // Re Pág agranda el alcance del radar y Av Pág lo encoge (solo mientras el overlay se ve): Auto · 2 · 5 · 10 km
      rangeKeys: (dir) => { const steps = [0, 2000, 5000, 10000]; const cur = Math.max(0, steps.indexOf(Number((prefs().radarOverlay || {}).range) || 0)); const nx = steps[Math.min(steps.length - 1, Math.max(0, cur + dir))]; if (nx === steps[cur]) return; settings.radarOverlay = { ...(settings.radarOverlay || {}), range: nx }; saveSettings(); ctx.radarOverlay.apply(); if (win && !win.isDestroyed()) win.webContents.send('ed:prefs-changed'); } });
    ctx.radarOverlay.registerHotkey();
    ctx.radarOverlay.apply();
    // Overlays de la brújula (Ctrl+Alt+B) y del radar de muestras de exobiología (Ctrl+Alt+E)
    ctx.brujulaOverlay = require('./overlay').create({ layout, BrowserWindow, screen, ipcMain, globalShortcut, prefs, logLine, key: 'brujulaOverlay', page: 'overlay-brujula.html', hotkey: 'CommandOrControl+Alt+B', name: 'overlay-brujula' });
    ctx.brujulaOverlay.registerHotkey();
    ctx.brujulaOverlay.apply();
    ctx.exoOverlay = require('./overlay').create({ layout, BrowserWindow, screen, ipcMain, globalShortcut, prefs, logLine, key: 'exoOverlay', page: 'overlay-exo.html', hotkey: 'CommandOrControl+Alt+E', name: 'overlay-exo' });
    ctx.exoOverlay.registerHotkey();
    ctx.exoOverlay.apply();
    ctx.rareOverlay = require('./overlay').create({ layout, BrowserWindow, screen, ipcMain, globalShortcut, prefs, logLine, key: 'rareOverlay', page: 'overlay-rare.html', hotkey: 'CommandOrControl+Alt+P', name: 'overlay-rare' });
    ctx.rareOverlay.registerHotkey();
    ctx.rareOverlay.apply();
    ctx.sysOverlay = require('./overlay').create({ layout, BrowserWindow, screen, ipcMain, globalShortcut, prefs, logLine, key: 'sysOverlay', page: 'overlay-sistema.html', hotkey: 'CommandOrControl+Alt+S', name: 'overlay-sistema' });
    ctx.sysOverlay.registerHotkey();
    ctx.sysOverlay.apply();
    ctx.valOverlay = require('./overlay').create({ layout, BrowserWindow, screen, ipcMain, globalShortcut, prefs, logLine, key: 'valOverlay', page: 'overlay-valiosos.html', hotkey: 'CommandOrControl+Alt+V', name: 'overlay-valiosos' });
    ctx.valOverlay.registerHotkey();
    ctx.valOverlay.apply();
    logLine(`[arranque] overlays creados en ${Date.now() - t0} ms · ${(process.uptime()).toFixed(1)} s desde que arrancó el proceso`);
  };
  win.once('ready-to-show', () => logLine(`[arranque] ventana visible a los ${process.uptime().toFixed(1)} s del proceso`));
  win.webContents.once('did-finish-load', () => { logLine(`[arranque] ventana cargada a los ${process.uptime().toFixed(1)} s del proceso`); setTimeout(startOverlays, 300); });
  setTimeout(startOverlays, 10000); // por si la ventana tarda: nunca se quedan sin crear
  win.on('closed', () => { for (const k of ['overlay', 'radarOverlay', 'brujulaOverlay', 'exoOverlay', 'rareOverlay', 'sysOverlay', 'valOverlay']) if (ctx[k]) ctx[k].dispose(); if (ctx.overlayLayout) ctx.overlayLayout.dispose(); });
  // Actualizador: avisa en la ventana si hay una release más nueva en GitHub (ver updater.js)
  {
    const { Updater } = require('./updater');
    const installed = app.isPackaged && process.platform === 'win32';
    const updater = new Updater({
      current: process.env.ED_BUBBLE_FAKE_VERSION || pkg.version, // la variable solo sirve para probar el aviso
      fetch: (u, o) => net.fetch(u, o),
      canInstall: installed,
      onState: (st) => { if (win && !win.isDestroyed()) win.webContents.send('ed:updater', st); },
      install: (file) => {
        // Instalación silenciosa: el instalador cierra esta app, copia los archivos y la vuelve a abrir
        spawn(file, ['/S'], { detached: true, stdio: 'ignore' }).unref();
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
