'use strict';

/* ED BUBBLE · interfaz (entrega 2: datos en vivo + acciones en el juego) */

const SECTIONS = [
  { id: 'puente', label: 'Puente de mando', home: true, built: true },
  { group: 'Nave' }, { id: 'vuelo', label: 'Vuelo', built: true }, { id: 'orbita', label: 'Órbita planetaria', built: true }, { id: 'combate', label: 'Combate', built: true }, { id: 'equipo', label: 'Equipo', built: true }, { id: 'srv', label: 'SRV', built: true },
  { group: 'Viaje' }, { id: 'navegacion', label: 'Navegación', built: true }, { id: 'exploracion', label: 'Exploración', built: true }, { id: 'estacion', label: 'Estación', built: true }, { id: 'apie', label: 'A pie', built: true },
  { group: 'Actividades' }, { id: 'powerplay', label: 'Powerplay', built: true }, { id: 'bgs', label: 'BGS', built: true }, { id: 'misiones', label: 'Misiones', built: true }, { id: 'comercio', label: 'Comercio', built: true }, { id: 'mineria', label: 'Minería', built: true }, { id: 'exobiologia', label: 'Exobiología', built: true }, { id: 'colonizacion', label: 'Colonización', built: true },
  { group: 'Comandante' }, { id: 'cmdr', label: 'CMDR', built: true }, { id: 'ingenieros', label: 'Ingenieros', built: true }, { id: 'carrier', label: 'Carrier', built: true }, { id: 'camara', label: 'Cámara', built: true }, { id: 'utilidades', label: 'Utilidades', built: true }, { id: 'controles', label: 'Controles', built: true }, { id: 'ajustes', label: 'Ajustes', built: true, hidden: true }, // se abre desde la cabecera
];
const BUILT = new Set(SECTIONS.filter((s) => s.built).map((s) => s.id));

const ui = {
  section: 'puente', autoJump: true, lastModeKey: null, snap: null, controls: null, armed: null, flash: null, feedback: null,
  search: { q: '', results: [], loading: false, error: null, seq: 0 }, // buscador de Navegación
  sel: null, // sistema elegido: { name, loading, system, error }
  navTab: 'route', sysTab: 'stations', sysPage: 0,
  sysKinds: [], sysLarge: false, // filtro de estaciones: tipos elegidos (vacío = todos) y solo plataforma L
  colDepot: null, colPage: 0, // Colonización: construcción elegida y página de materiales
  colAside: 'buy', colSel: null, // pestaña de la derecha y material elegido
  mk: { key: null, loading: false, list: [], error: null, page: 0, pick: null }, // dónde comprar
  mkFilter: { large: null, surface: true, carriers: false, smart: false },
  fuelStops: {}, // sistema -> estación con repostaje (Spansh) o null
  bodyInfo: {}, // datos de cuerpos desde Spansh (gravedad…), por nombre
  here: null, herePage: 0, hereKinds: [], hereLarge: false, // estaciones y portanaves del sistema actual (Spansh)
  bioPage: 0,
  lockTab: 'items', lockPage: 0, lockSrc: 'locker', // a pie: taquilla
  modTarget: 'suit', modPage: 0, modOpen: null, // a pie: mejoras de ingeniero
  engKind: 'ship', engCat: null, engModule: null, engPage: 0, engOpen: null, // pantalla Ingenieros
  recipes: null, engRecipe: null, engBp: null, engExp: false, engExpPage: 0, // recetas de ingeniería de nave
  colMode: null, colCosts: null, planLoc: 'all', planPage: 0, planSel: null, // Colonización: planificar por tipo
  shipData: null, builds: null, buildSel: null, buildDel: null, wishSel: null, buy: null, buyDist: 0, buySort: 'dist', buyLarge: false, eqMsg: null, eqTab: 'mine', eqShipPage: 0, eqShip: null, eqCat: 'standard', eqGrpPage: 0, eqGrp: null, eqPages: {}, // Equipo: tu nave, naves y módulos
  skull: null, mineTab: null, mineZone: null, sitesPage: 0, prospPage: 0, skullMsg: null, // minería
  coordText: '', coordMsg: null, // coordenadas en planeta: texto escrito y aviso
  finalDest: null, // estación de destino final: { station, system, ls, pad, icon, label, commodity, supply, price }
  plot: null, // { running, target, text, ok, error }
  extOk: null, // última consulta a Spansh: true / false
  prefs: { autoJump: true, jump: { vuelo: true, approach: true, docked: true, depot: true, orbita: true, mineria: true, combate: true, exploracion: true, exobiologia: true, comercio: true }, rigMin: 75, startSection: 'puente', lastSection: 'puente', alerts: { dock: true, fuelRoute: true, prohibited: true, bgs: true, colLive: true, trade: true, wish: true, carrier: true, bartender: true }, fullscreen: false, skin: 'aura', eddn: { enabled: true, radius: 40 }, web: { enabled: false } },
  bgsWin: 0, bgsSys: null, bgsFac: null, bgsPage: 0, bgsFacPage: 0, bgsMsg: null, // BGS
  watchSel: null, watchPage: 0, watchLogPage: 0, livePage: 0, livePick: null, liveList: [], eddnSt: null, // datos en vivo (EDDN)
  exoBodyPage: 0, exoKnownPage: 0, exoSysPage: 0, // Exobiología
  trTab: 'cargo', trPage: 0, trWhere: null, trWherePage: 0, trRoute: null, trRoutePage: null, trSide: 'route', trBuy: { q: '', sels: [], large: null, surface: true, carriers: false, cargo: false, page: 0 }, trBuyPage: 0, // Comercio
  xTab: 'all', xBodyPage: 0, xCartoPage: 0, xBioPage: 0, xNrPage: 0, nrDest: '', nrSug: [], nr: null, // Exploración
  displays: null, info: null, // Ajustes: pantallas conectadas y datos de la app
  web: null, // Ajustes: cliente web para tablet (dirección, PIN, tablets conectadas)
};

/** Cambia un ajuste y lo guarda (settings.json). */
function setPref(key, value) {
  const [g, k] = key.split('.');
  if (k) ui.prefs[g] = { ...ui.prefs[g], [k]: value }; else ui.prefs[key] = value;
  if (key === 'autoJump') { ui.autoJump = value; if (value) ui.lastModeKey = null; }
  render();
  if (window.edbubble && window.edbubble.setSetting) window.edbubble.setSetting(key, value).then((p) => { if (p) { ui.prefs = p; ui.autoJump = p.autoJump; render(); } });
}
/* ---------- Skins (aspecto) ---------- */
const SKINS = [
  { id: 'aura', label: 'Start Blue', sub: 'Por defecto', sw: ['#0e2036', '#f0a443', '#49c7e8'] },
  { id: 'bridge', label: 'Command Bridge', sub: 'Ámbar cálido', sw: ['#15120e', '#ff9a2e', '#58c9e6'] },
  { id: 'holo', label: 'Holographic', sub: 'Holograma azul', sw: ['#0a2a4c', '#5fd0ff', '#8fdcff'] },
  { id: 'industrial', label: 'Industrial', sub: 'Metal y naranja', sw: ['#1b1f24', '#f28c28', '#43c6d8'] },
  { id: 'phosphor', label: 'Fósforo', sub: 'Verde de terminal', sw: ['#04100a', '#3dff8f', '#b7ffd6'] },
  { id: 'amethyst', label: 'Amatista', sub: 'Violeta y dorado', sw: ['#1a1030', '#b48cff', '#f2c14e'] },
  { id: 'neon', label: 'Neón', sub: 'Magenta y lima eléctricos', sw: ['#160a33', '#ff2fd0', '#b6ff3c'] },
  { id: 'nave', label: 'Scify Blue', sub: 'HUD de nave, cian (en desarrollo)', sw: ['#0c3a52', '#39d5ff', '#ff4d6d'] },
  { id: 'nave-amber', label: 'Scify Amber', sub: 'HUD de nave, ámbar clásico de Elite', sw: ['#402309', '#ff9539', '#ff4d6d'] },
  { id: 'nave-green', label: 'Scify Green', sub: 'HUD de nave, verde', sw: ['#0b3f23', '#3efa96', '#ff4d6d'] },
  { id: 'nave-violet', label: 'Scify Violet', sub: 'HUD de nave, violeta', sw: ['#2d104e', '#a45bf6', '#ff4d6d'] },
  { id: 'nave-silver', label: 'Scify Silver', sub: 'HUD de nave, plata', sw: ['#2c3033', '#929ea6', '#ff4d6d'] },
  { id: 'nave-imperial', label: 'Scify Imperial', sub: 'Marino, oro y marfil', sw: ['#142346', '#f0be48', '#6d747e'] },
  { id: 'nave-nebula', label: 'Scify Nebula', sub: 'Índigo, oro rosa y turquesa', sw: ['#211941', '#db7b64', '#409f98'] },
  { id: 'nave-emerald', label: 'Scify Emerald', sub: 'Esmeralda, champán y granate', sw: ['#0f412f', '#dbb66d', '#955562'] },
  { id: 'nave-elite', label: 'Scify Elite', sub: 'Grafito, ámbar de Elite y cian', sw: ['#20262b', '#ff9239', '#2c91b3'] },
];
/** Iconos del menú lateral (los muestra la skin Scify, id 'nave'). */
const NAV_ICONS = {"misiones": "M5 4h14v16H5zM8 9h8M8 13h8M8 17h5", "puente": "M12 3L19 20L12 16L5 20Z", "vuelo": "M12 3c1 0 1.5 1 1.5 2.5V10l7 4v2l-7-2v4l2 1.5V21l-3.5-1-3.5 1v-1.5l2-1.5v-4l-7 2v-2l7-4V5.5C10.5 4 11 3 12 3z", "orbita": "M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M3.5 16.5c-1-1.7 3-5 8.5-7.5s9.8-2.8 10.5-1.1-3 5-8.5 7.5-9.8 2.8-10.5 1.1z", "combate": "M4 4l10 10M20 4L10 14M3 3h3M3 3v3M21 3h-3M21 3v3M8 16l-3 3M16 16l3 3M6 14l4 4M18 14l-4 4", "equipo": "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z", "srv": "M5 4h14v5H5zM5 10h14v5H5zM5 16h14v4H5zM8 6.5h.01M8 12.5h.01M8 18h.01", "navegacion": "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M16 8l-2.5 6L8 16l2.5-6z", "exploracion": "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M10.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0", "estacion": "M8 7h8v10H8zM12 3v4M12 17v4M4 12h4M16 12h4M10 10h4M10 14h4", "apie": "M10 3h4v8c0 1 2 2 2 4v1H9v-6c0-1 1-2 1-3zM9 19h7v2H9z", "powerplay": "M13 2L4 14h7l-1 8 9-12h-7z", "bgs": "M5 21V3M5 4h12l-2.5 4L17 12H5M9 17h10M9 20h7", "comercio": "M5 20v-8M10 20V8M15 20v-10M20 20V4M3 21h19", "mineria": "M14.5 12.5l-8 8a1.4 1.4 0 0 1-2-2l8-8M15.7 4.3A12.5 12.5 0 0 0 5.5 3a1 1 0 0 0 .1 1.7 22 22 0 0 1 6.3 3.4M17.7 3.7a1 1 0 0 0-1.4 0l-4.6 4.6a1 1 0 0 0 0 1.4l2.6 2.6a1 1 0 0 0 1.4 0l4.6-4.6a1 1 0 0 0 0-1.4zM19.7 8.3a12.5 12.5 0 0 1 1.3 10.2 1 1 0 0 1-1.7-.1 22 22 0 0 0-3.4-6.3", "exobiologia": "M7 3c0 5 10 7 10 12 0 3-2 5-2 6M17 3c0 5-10 7-10 12 0 3 2 5 2 6M8 7h8M8 17h8", "colonizacion": "M3 19h18M5 19a7 7 0 0 1 14 0M9 14l1.5 1M14 13.5l1 1.5M12 10.5v1", "cmdr": "M12 2l8.5 5v10L12 22l-8.5-5V7zM12 8l3.5 2v4L12 16l-3.5-2v-4z", "ingenieros": "M6 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M14.5 9a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 14.5c2.8 0 5 2 5 5.5", "carrier": "M2 15h20l-3 3H5zM6 15l2-3h8l2 3M10 12v-2h4v2", "camara": "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M14.3 8l5.7 9.9M9.7 8h11.4M7.4 12l5.7-9.9M9.7 16L4 6.1M14.3 16H2.9M16.6 12l-5.7 9.9", "utilidades": "M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0", "controles": "M4 6h4M12 6h8M4 12h10M18 12h2M4 18h2M10 18h10M8 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0"};
/** Renders de naves y vehículos: obra original de Carlos (CMDR Adder), © todos los derechos reservados. Tipo del Journal → archivo en renderer/ships/. */
const SHIP_RENDERS = {"mediumsmuggler01": "copperhead.png", "copperhead": "copperhead.png", "adder": "adder.png", "typex_3": "alliance-challenger.png", "typex": "alliance-chieftain.png", "typex_2": "alliance-crusader.png", "anaconda": "anaconda.png", "asp": "asp-explorer.png", "asp_scout": "asp-scout.png", "belugaliner": "beluga-liner.png", "cobramkiii": "cobra-mk-iii.png", "cobramkiv": "cobra-mk-iv.png", "diamondbackxl": "diamondback-explorer.png", "diamondback": "diamondback-scout.png", "dolphin": "dolphin.png", "eagle": "eagle-mk-ii.png", "federation_dropship_mkii": "federal-assault-ship.png", "federation_corvette": "federal-corvette.png", "federation_dropship": "federal-dropship.png", "federation_gunship": "federal-gunship.png", "ferdelance": "fer-de-lance.png", "hauler": "hauler.png", "empire_trader": "imperial-clipper.png", "empire_courier": "imperial-courier.png", "cutter": "imperial-cutter.png", "empire_eagle": "imperial-eagle.png", "independant_trader": "keelback.png", "krait_mkii": "krait-mk-ii.png", "krait_light": "krait-phantom.png", "mamba": "mamba.png", "orca": "orca.png", "python": "python.png", "testbuggy": "scarab.png", "combat_multicrew_srv_01": "scorpion.png", "sidewinder": "sidewinder-mk-i.png", "type9_military": "type-10-defender.png", "type6": "type-6-transporter.png", "type7": "type-7-transporter.png", "type9": "type-9-heavy.png", "viper": "viper-mk-iii.png", "viper_mkiv": "viper-mk-iv.png", "vulture": "vulture.png", "explorer_nx": "caspian-explorer.png", "cobramkv": "cobra-mk-v.png", "corsair": "corsair.png", "smallcombat01_nx": "kestrel-mk-ii.png", "mandalay": "mandalay.png", "panthermkii": "panther-clipper-mk-ii.png", "python_nx": "python-mk-ii.png", "lakonminer": "type-11-prospector.png", "type8": "type-8-transporter.png", "type10": "type-10-defender.png"};
function shipRender(type) {
  const f = SHIP_RENDERS[String(type || '').toLowerCase()];
  return f ? `<img class="ship-img" src="ships/${f}" alt="">` : '';
}
/** Render por nombre ("Federal Assault Ship" → federal-assault-ship.png), para naves de las que solo llega el nombre. */
const RENDER_BY_SLUG = Object.fromEntries(Object.values(SHIP_RENDERS).map((f) => [f.replace(/\.png$/, ''), f]));
function shipRenderByName(name) {
  const slug = String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const f = RENDER_BY_SLUG[slug] || SHIP_RENDERS[slug.replace(/-/g, '_')];
  return f ? `<img class="ship-img" src="ships/${f}" alt="">` : '';
}
/** Fuentes de títulos para las skins Scify (archivos en renderer/fonts, declaradas en scify-fonts.css; el ajuste `skinFont` se guarda en settings.json). */
const SKIN_FONTS = [
  { id: 'rajdhani', label: 'Rajdhani' },
  { id: 'orbitron', label: 'Orbitron' },
  { id: 'saira-condensed', label: 'Saira Condensed' },
  { id: 'michroma', label: 'Michroma' },
  { id: 'audiowide', label: 'Audiowide' },
  { id: 'oxanium', label: 'Oxanium' },
  { id: 'chakra-petch', label: 'Chakra Petch' },
  { id: 'quantico', label: 'Quantico' },
  { id: 'electrolize', label: 'Electrolize' },
  { id: 'aldrich', label: 'Aldrich' },
  { id: 'goldman', label: 'Goldman' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'turret-road', label: 'Turret Road' },
  { id: 'jura', label: 'Jura' },
  { id: 'bai-jamjuree', label: 'Bai Jamjuree' },
  { id: 'russo-one', label: 'Russo One' },
  { id: 'syncopate', label: 'Syncopate' },
];
/** Forma de los botones de las skins Scify (el ajuste `skinBtn` se guarda en settings.json; reglas en scify-fx.css). */
const SKIN_BTNS = [
  { id: 'actual', label: 'Actual' },
  { id: 'pildora', label: 'Píldora' },
  { id: 'escalon', label: 'Escalón' },
];
/** Pone la skin elegida en el <body> (Start Blue, id 'aura', no lleva atributo: es el estilo base).
 *  Las variantes de color de Scify ('nave-amber', 'nave-green'…) usan las reglas de Scify Blue ('nave') más data-tint. */
function applySkin() {
  const id = (ui.prefs && ui.prefs.skin) || 'aura';
  const m = /^nave-(\w+)$/.exec(id);
  const skin = m ? 'nave' : id; const tint = m ? m[1] : null;
  const b = document.body.dataset;
  if (skin === 'aura') delete b.skin; else if (b.skin !== skin) b.skin = skin;
  if (!tint) delete b.tint; else if (b.tint !== tint) b.tint = tint;
  const sf = (ui.prefs && ui.prefs.skinFont) || 'rajdhani';
  if (b.sfont !== sf) b.sfont = sf; // fuente de títulos (solo la usan las skins Scify)
  const sb = (ui.prefs && ui.prefs.skinBtn) || 'actual';
  if (b.sbtn !== sb) b.sbtn = sb; // forma de los botones (solo la usan las skins Scify)
}
/** ¿Se salta solo a la sección de esta situación? */
function jumpAllowed(key) {
  const g = key === 'approach' || key === 'dockrange' ? 'approach' : key === 'docked' ? 'docked' : key === 'docked-depot' ? 'depot' : key === 'orbit' || key === 'landed' ? 'orbita' : key === 'rhino' || key === 'mining' ? 'mineria' : key === 'combat' ? 'combate' : key === 'explore' ? 'exploracion' : key === 'exobio' || key === 'exobio-srv' ? 'exobiologia' : key === 'docked-market' ? 'comercio' : key === 'srv' ? 'srv' : key === 'onfoot' ? 'apie' : 'vuelo';
  return ui.prefs.jump[g] !== false;
}
/** Abre una sección. La recuerda para la próxima vez solo si la elige el usuario (no en saltos automáticos) y no es «ajustes». */
function goSection(id, auto = false) {
  if (ui.section === id) return;
  ui.eqMenu = null; ui.eqBuy = null;
  if (id === 'ajustes') ui.prevSection = ui.section;
  ui.section = id;
  if (id === 'ajustes') loadSettingsInfo();
  if (!auto && id !== 'ajustes' && window.edbubble && window.edbubble.setSetting) window.edbubble.setSetting('lastSection', id);
}
function loadSettingsInfo() {
  if (!window.edbubble || !window.edbubble.displays) return;
  window.edbubble.displays().then((d) => { ui.displays = d; render(); });
  window.edbubble.info().then((i) => { ui.info = i; render(); });
  if (window.edbubble.eddnStatus) window.edbubble.eddnStatus().then((st) => { ui.eddnSt = st; render(); });
  if (window.edbubble.webInfo) window.edbubble.webInfo().then((w) => { ui.web = w; render(); });
}

/* ---------- utilidades ---------- */
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (s) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim());
// "Orbital Construction Site: Sisters' Pride" -> "Sisters' Pride" (también si el prefijo viene en otro idioma)
const SITE_PREFIX = /^[^:]{4,48}?(?:construct|constru[cç]|sitio|obra|chantier|baustelle|cantiere|budow|строит)[^:]{0,30}:\s*/i;
const siteName = (s) => clean(s) && clean(s).replace(SITE_PREFIX, '');
const nf = (n, d = 0) => (n == null || Number.isNaN(Number(n)) ? '—' : Number(n).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d }));
const hhmm = (iso) => (iso ? String(iso).slice(11, 16) : '--:--');
const pct = (r, d = 1) => (r == null ? '—' : `${nf(r * 100, d)} %`);
const or = (v, alt = '—') => (v == null || v === '' ? alt : v);

const SHIP_NAMES = { mediumsmuggler01: 'Copperhead', panthermkii: 'Panther Mk II', smallcombat01_nx: 'Kestrel Mk II', type9: 'Type-9 Heavy', type10: 'Type-10 Defender', anaconda: 'Anaconda', python: 'Python', python_nx: 'Python Mk II', cutter: 'Imperial Cutter', federation_corvette: 'Federal Corvette', krait_mkii: 'Krait Mk II', mandalay: 'Mandalay', corsair: 'Corsair', asp: 'Asp Explorer', dolphin: 'Dolphin', type8: 'Type-8 Transporter', explorer_nx: 'Caspian Explorer' };
const shipName = (t, loc) => loc || SHIP_NAMES[String(t || '').toLowerCase()] || (t ? String(t).replace(/_/g, ' ') : '—');

const STATION_TYPES = {
  Coriolis: 'Coriolis', Orbis: 'Orbis', Bernal: 'Ocellus', Ocellus: 'Ocellus', Dodec: 'Dodec', Outpost: 'Puesto orbital', AsteroidBase: 'Base en asteroide', MegaShip: 'Meganave', FleetCarrier: 'Fleet carrier',
  CraterPort: 'Puerto planetario', CraterOutpost: 'Puesto planetario', OnFootSettlement: 'Asentamiento', SurfaceStation: 'Estación de superficie',
  SpaceConstructionDepot: 'Construcción orbital', PlanetaryConstructionDepot: 'Construcción en superficie',
};
const DIAGRAM_TYPES = new Set(['Coriolis', 'Orbis', 'Bernal', 'Ocellus', 'Dodec']);
const ES = { Independent: 'Independiente', Federation: 'Federación', Empire: 'Imperio', Alliance: 'Alianza', Expansion: 'Expansión', Boom: 'Auge', Bust: 'Recesión', None: 'Ninguno', Election: 'Elecciones', War: 'Guerra', CivilWar: 'Guerra civil', Investment: 'Inversión', Retreat: 'Retirada', Lockdown: 'Confinamiento', Outbreak: 'Brote', Famine: 'Hambruna', CivilUnrest: 'Disturbios', PirateAttack: 'Ataque pirata', Unoccupied: 'Sin ocupar', Exploited: 'Explotado', Fortified: 'Fortificado', Stronghold: 'Bastión', 'Low Security': 'Baja', 'Medium Security': 'Media', 'High Security': 'Alta', Low: 'Baja', Medium: 'Media', High: 'Alta', Anarchy: 'Anarquía', Lawless: 'Sin ley',
  Corporate: 'Corporativo', Communism: 'Comunismo', Democracy: 'Democracia', Dictatorship: 'Dictadura', Feudal: 'Feudal', Patronage: 'Mecenazgo', Theocracy: 'Teocracia', Confederacy: 'Confederación', Cooperative: 'Cooperativa', 'Prison colony': 'Colonia penitenciaria', Prison: 'Prisión',
  'High Tech': 'Alta tecnología', Industrial: 'Industrial', Extraction: 'Extracción', Refinery: 'Refinería', Agriculture: 'Agricultura', Tourism: 'Turismo', Military: 'Militar', Service: 'Servicios', Colony: 'Colonia', Terraforming: 'Terraformación',
  'High metal content world': 'Mundo rico en metales pesados', 'Metal-rich body': 'Cuerpo rico en metales', 'Rocky body': 'Cuerpo rocoso', 'Icy body': 'Cuerpo helado', 'Rocky Ice world': 'Mundo de roca y hielo', 'Rocky ice world': 'Mundo de roca y hielo',
  'Water world': 'Mundo de agua', 'Earth-like world': 'Mundo tipo Tierra', 'Ammonia world': 'Mundo de amoníaco', 'Water giant': 'Gigante de agua', 'Helium-rich gas giant': 'Gigante gaseoso rico en helio', 'Gas giant with water-based life': 'Gigante gaseoso con vida acuática', 'Gas giant with ammonia-based life': 'Gigante gaseoso con vida de amoníaco',
  'Class I gas giant': 'Gigante gaseoso clase I', 'Class II gas giant': 'Gigante gaseoso clase II', 'Class III gas giant': 'Gigante gaseoso clase III', 'Class IV gas giant': 'Gigante gaseoso clase IV', 'Class V gas giant': 'Gigante gaseoso clase V' };
const tr = (v) => (v == null ? '—' : ES[v] || v);

/** Retraso negativo de animación según el reloj: las animaciones CSS no se reinician en cada render. */
function phase(ms) { return `-${((Date.now() % ms) / 1000).toFixed(2)}s`; }

/** Rueda de combustible (solo se ve en la skin Nave): 40 marcas en 270°, anillo interior girando. */
function fuelWheel(f) {
  const C = 84, R = 66, n = 40;
  const ratio = f.ratio == null ? 0 : Math.max(0, Math.min(1, f.ratio));
  const lit = Math.round(ratio * n);
  const low = ratio < 0.25;
  let ticks = '';
  for (let i = 0; i < n; i++) {
    const a = (135 + (270 * i) / (n - 1)) * Math.PI / 180;
    const big = i % 5 === 0;
    const r1 = R - (big ? 15 : 10);
    const on = i < lit;
    ticks += `<line class="${on ? (low ? 'fw-on fw-low' : 'fw-on') : 'fw-off'}${on && i === lit - 1 ? ' fw-tip' : ''}" x1="${(C + Math.cos(a) * r1).toFixed(1)}" y1="${(C + Math.sin(a) * r1).toFixed(1)}" x2="${(C + Math.cos(a) * R).toFixed(1)}" y2="${(C + Math.sin(a) * R).toFixed(1)}"/>`;
  }
  return `<div class="fuel-wheel"><svg width="168" height="168" viewBox="0 0 168 168">
    <circle class="fw-spin" cx="${C}" cy="${C}" r="${R - 24}" style="animation-delay:${phase(14000)}"/>
    <circle class="fw-ring" cx="${C}" cy="${C}" r="${R + 6}"/>
    ${ticks}
    <text x="${C}" y="${C - 14}" text-anchor="middle" class="fw-lb">COMBUSTIBLE</text>
    <text x="${C}" y="${C + 12}" text-anchor="middle" class="fw-num">${nf(f.main, 2)}</text>
    <text x="${C}" y="${C + 30}" text-anchor="middle" class="fw-cap">/ ${nf(f.cap, 0)} t</text>
  </svg></div>`;
}

/** Retículo de objetivo alrededor del render de la nave (solo skin Nave). */
const RETICLE = `<svg class="reticle" viewBox="0 0 220 150" aria-hidden="true">
  <path d="M4 26V4h22M194 4h22v22M216 124v22h-22M26 146H4v-22"/>
  <path class="rt-tick" d="M110 4v8M110 138v8M4 75h8M208 75h8"/>
  <line class="rt-scan" x1="14" y1="4" x2="206" y2="4"/>
</svg>`;

function seg(ratio, cls = 'on') {
  const n = ratio == null ? 0 : Math.round(Math.max(0, Math.min(1, ratio)) * 10);
  return `<div class="seg">${Array.from({ length: 10 }, (_, i) => `<span class="${i < n ? cls : ''}"></span>`).join('')}</div>`;
}

/* ---------- cabecera y menú ---------- */
/** Los avisos que no caben en la cabecera se esconden y se resumen en un chip «+N» (el texto completo, en su globo). */
function fitAlerts(box) {
  const items = [...box.querySelectorAll('.alert')];
  if (items.length < 2) return;
  const scale = box.getBoundingClientRect().width / (box.offsetWidth || 1) || 1;
  const right = (el) => (el.getBoundingClientRect().right - box.getBoundingClientRect().left) / scale;
  const limit = box.clientWidth - 16;
  if (right(items[items.length - 1]) <= limit) return;
  const room = limit - 70; // sitio para el chip
  let keep = 0;
  while (keep < items.length - 1 && right(items[keep]) <= room) keep += 1;
  keep = Math.max(1, keep);
  const hidden = items.slice(keep);
  const title = hidden.map((x) => x.textContent).join(' · ');
  ui.alertsHidden = hidden.map((x) => x.outerHTML); // se enseñan en el desplegable del chip «+N»
  for (const x of hidden) x.style.display = 'none';
  box.insertAdjacentHTML('beforeend', `<span class="alert warn alert-more" data-alertmore="1" title="${esc(title)}" style="cursor:pointer">+${hidden.length} ▾</span>`);
}
/** Desplegable con las alertas que no caben en la cabecera (se abre con el chip «+N», se cierra a los 8 s o al pulsar fuera). */
function renderAlertPop() {
  const old = document.getElementById('alert-pop'); if (old) old.remove();
  const box = $('hdr-alerts'); const hdr = box && box.parentElement;
  if (!ui.alertPop || !hdr || !ui.alertsHidden || !ui.alertsHidden.length || !box.querySelector('.alert-more')) { ui.alertPop = false; return; }
  hdr.insertAdjacentHTML('beforeend', `<div id="alert-pop" class="pn alert-pop">${ui.alertsHidden.join('')}</div>`);
  const pop = document.getElementById('alert-pop');
  pop.style.left = `${box.offsetLeft}px`; pop.style.top = `${box.offsetTop + box.offsetHeight + 6}px`; pop.style.width = `${Math.min(460, box.offsetWidth)}px`;
  for (const x of pop.querySelectorAll('.alert')) x.style.display = '';
  clearTimeout(ui.alertPopT); ui.alertPopT = setTimeout(() => { ui.alertPop = false; renderAlertPop(); }, 8000);
}
function renderHeader(s, v) {
  $('hdr-section').textContent = `ED BUBBLE · ${SECTIONS.find((x) => x.id === ui.section).label}`;
  $('hdr-settings').classList.toggle('on', ui.section === 'ajustes');
  $('hdr-system').textContent = or(clean(s.location.system), 'Esperando al juego…');
  const a = v.alerts.filter((x) => !x.kind || ui.prefs.alerts[x.kind] !== false);
  $('hdr-alerts').innerHTML = a.length
    ? `<span class="eb">Alertas</span>${a.map((x) => {
      const go = x.goto || (x.level === 'info' ? 'vuelo' : null);
      const title = x.title || (x.level === 'info' && !x.goto ? 'Ver el esquema de atraque en Vuelo' : '');
      return `<span class="alert ${x.level}"${go ? ` data-goto="${go}"` : ''}${x.tab ? ` data-gotab="${esc(x.tab)}"` : ''}${title ? ` title="${esc(title)}"` : ''}${go && x.level !== 'info' ? ' style="cursor:pointer"' : ''}>${esc(x.text)}</span>`;
    }).join('')}`
    : '<span class="eb dim">Alertas</span><span class="va soft" style="font-size:17px">Sin alertas activas</span>';
  ui.alertsHidden = null;
  fitAlerts($('hdr-alerts'));
  renderAlertPop();
  const recent = s.connection.lastEventAt && (Date.now() - Date.parse(s.connection.lastEventAt) < 15 * 60 * 1000);
  const lamp = (on, label, title) => `<span class="eb lamp ${on ? 'cyan' : ''}" title="${esc(title)}"><span class="dot ${on ? 'on' : ''}"></span>${label}</span>`;
  $('hdr-lamps').innerHTML = lamp(s.connection.journal, 'Journal', s.connection.journalFile || 'Sin Journal')
    + lamp(s.connection.status && recent, 'Juego en vivo', recent ? 'Eventos en los últimos 15 min' : 'Sin eventos recientes')
    + lamp(ui.extOk === true, 'Datos externos', ui.extOk === true ? 'Spansh responde' : ui.extOk === false ? 'Spansh no responde' : 'Sin consultas a Spansh todavía')
    + (v.live && v.live.enabled ? lamp(!!(v.live.status && v.live.status.connected), 'EDDN', liveStatusText(v.live)) : '');
}

function railBtn(x, live) {
  const on = x.id === ui.section ? ' on' : '';
  const pin = x.id === ui.pinned ? ' pinned' : '';
  const dis = x.built ? '' : ' disabled title="Próximamente"';
  const dot = live === x.id ? '<span class="dot on"></span>' : '';
  const ico = pin ? PIN_ICON : '';
  const tip = x.built ? ` title="${pin ? 'Fijada: mantén pulsado 2 s para soltarla' : 'Mantén pulsado 2 s para fijar esta página'}"` : '';
  const nic = NAV_ICONS[x.id] ? `<span class="nv-ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${NAV_ICONS[x.id]}"></path></svg></span>` : '';
  return `<button type="button" class="nv${on}${pin}${x.home ? ' home' : ''}" data-sec="${x.id}"${dis}${tip}>${nic}<span class="nv-lb">${x.label}</span>${ico || dot}</button>`;
}
function autojumpNote() {
  return `<span class="note foot" id="autojump">${ui.pinned ? `Página fijada: <b class="cyan">${esc((SECTIONS.find((x) => x.id === ui.pinned) || {}).label || '')}</b> · el salto automático espera` : `Salto automático a la sección: <b class="${ui.autoJump ? 'cyan' : 'dim'}">${ui.autoJump ? 'activado' : 'desactivado'}</b>`}</span>`;
}
/** Menú vertical: Puente + un botón por grupo (Nave, Viaje…); el grupo de la sección actual enseña su nombre y se despliega al pulsarlo. */
function railPortraitHtml(live) {
  const groups = []; let g = null; let home = null;
  for (const x of SECTIONS) {
    if (x.group) { g = { name: x.group, items: [] }; groups.push(g); continue; }
    if (x.hidden) continue;
    if (x.home) home = x; else if (g) g.items.push(x);
  }
  const cur = SECTIONS.find((x) => x.id === ui.section) || {};
  const bar = (home ? railBtn(home, live).replace('class="nv', 'class="nv rb') : '') + groups.map((gr) => {
    const isCur = gr.items.some((x) => x.id === ui.section);
    const pinned = gr.items.some((x) => x.id === ui.pinned);
    const open = ui.railOpen === gr.name;
    const lb = isCur ? `<small>${esc(gr.name)} ▾</small><b>${esc(cur.label || '')}</b>` : `${esc(gr.name)} ▾`;
    return `<button type="button" class="nv rb rg${isCur ? ' cur' : ''}${open ? ' open' : ''}" data-grp="${esc(gr.name)}"><span class="nv-lb">${lb}</span>${pinned ? PIN_ICON : ''}</button>`;
  }).join('');
  const og = groups.find((x) => x.name === ui.railOpen);
  const drop = og ? `<div class="rdrop">${og.items.map((x) => railBtn(x, live)).join('')}${autojumpNote()}</div>` : '';
  return `<div class="rbar">${bar}</div>${drop}`;
}
function renderRail(v) {
  const live = v ? v.mode.section : null;
  const html = ui.portrait
    ? railPortraitHtml(live)
    : SECTIONS.map((x) => (x.group ? `<span class="gp">${x.group}</span>` : x.hidden ? '' : railBtn(x, live))).join('') + autojumpNote();
  // solo se repinta si cambia: así la barra de la pulsación larga no se reinicia cada segundo
  if (html !== ui.railHtml) {
    ui.railHtml = html; $('rail').innerHTML = html;
    if (ui.hold) { const b = $('rail').querySelector(`button[data-sec="${ui.hold.sec}"]`); if (b) b.classList.add('holding'); }
  }
}
const PIN_ICON = '<svg class="pin" viewBox="0 0 16 16" width="15" height="15" aria-label="Fijada"><path d="M10.5 1.5l4 4-2 1-2.5 2.5.5 3.5-1.5 1.5L6 11l-4 4-1-1 4-4-3-3 1.5-1.5 3.5.5L9.5 3.5z" fill="currentColor"/></svg>';

/* ---------- Puente de mando ---------- */
function screenPuente(s, v) {
  const f = v.fuel; const r = v.route; const c = v.colonisation; const pp = s.powerplay;
  const hull = s.ship.hull;
  const routeRows = r.legs.length
    ? r.legs.slice(0, 7).map((l) => `<div class="in row" style="grid-template-columns:52px 44px minmax(0,1fr) 120px 150px;${l.here ? 'border-color:#8a5a1e;border-left:3px solid var(--amber)' : ''}">
        <span class="num" style="padding-left:12px;color:${l.here ? 'var(--amber)' : 'var(--eb)'}">${String(l.index).padStart(2, '0')}</span>
        <span class="starc ${l.scoopable === false ? 'no' : l.scoopable == null ? 'unk' : ''}">${esc(or(l.starClass, '?'))}</span>
        <span class="va nowrap" style="font-size:18px">${esc(l.system)}</span>
        <span class="num" style="text-align:right">${l.here ? 'aquí' : `${nf(l.distance, 1)} al`}</span>
        <span class="eb" style="text-align:right;padding-right:14px;color:${l.scoopable === false ? 'var(--amber)' : l.scoopable ? 'var(--cyan)' : 'var(--dim)'}">${l.scoopable === false ? 'No recogible' : l.scoopable ? 'Recogible' : 'Desconocida'}</span></div>`).join('')
      + (r.legs.length > 7 ? `<span class="note">+${r.legs.length - 7} saltos más hasta ${esc(r.destination)}</span>` : '')
    : '<div class="empty">Sin ruta trazada. Traza una en el mapa galáctico y aparecerá aquí.</div>';

  const log = s.log.slice(0, 9).map((l) => `<span class="num dim">${hhmm(l.at)}</span><span class="nowrap"><span class="va ${l.level === 'warn' ? 'yellow' : l.level === 'danger' ? 'red' : ''}">${esc(l.title)}</span> <span class="soft">${esc(clean(l.detail) ? '· ' + clean(l.detail) : '')}</span></span>`).join('');

  const ppCtl = pp.control;
  const ppCard = ppCtl
    ? `<span class="ti" style="font-size:24px">Faltan ${nf(ppCtl.remaining)} PC</span>
       <span style="display:flex;justify-content:space-between;align-items:baseline"><span class="soft" style="font-size:15px">${tr(ppCtl.state)} › ${tr(ppCtl.nextState)}</span><span class="num cyan" style="font-size:24px">${pct(ppCtl.progress)}</span></span>
       <span class="bar"><span style="width:${Math.min(100, ppCtl.baseProgress * 100)}%;background:#2a7fa3"></span><span style="left:${Math.min(100, ppCtl.baseProgress * 100)}%;width:${Math.max(0, Math.min(100, (ppCtl.progress - ppCtl.baseProgress) * 100))}%;background:var(--green)"></span></span>`
    : `<span class="va" style="font-size:18px">${esc(clean(s.location.system) || '—')}: ${tr(s.location.powerplayState)}</span><span class="soft" style="font-size:14px">El progreso aparece al entrar en un sistema con Powerplay activo.</span>`;

  const colCard = c
    ? `<span class="ti" style="font-size:24px">Faltan ${nf(c.remaining)} t</span>
       <span style="display:flex;justify-content:space-between;align-items:baseline"><span class="soft nowrap" style="font-size:15px">${esc(siteName(c.name) || 'Construcción')}</span><span class="num cyan" style="font-size:24px">${pct(c.progress)}</span></span>
       <span class="bar"><span style="width:${(c.progress || 0) * 100}%;background:#2a7fa3"></span></span>`
    : '<span class="soft" style="font-size:14px">Sin construcciones de colonización en esta sesión.</span>';

  return `
  <div style="display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:12px;min-height:0">
   <div style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">
    <div class="pn" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:14px 0">
      ${idCell('Comandante', or(s.cmdr.name), `${nf(s.cmdr.credits)} CR`)}
      ${idCell('Nave', or(s.ship.name), `${shipName(s.ship.type, s.ship.typeLocalised)} · ${or(s.ship.ident)}`)}
      ${idCell(s.location.docked ? 'Atracado en' : 'Destino', clean(s.location.docked ? s.location.station : s.destination.name) || '—', s.location.docked ? (STATION_TYPES[s.location.stationType] || or(s.location.stationType)) : (s.destination.name ? 'Destino fijado' : 'Sin destino'))}
      ${idCell('Powerplay', or(pp.power), pp.rank != null ? `Rango ${pp.rank} · ${nf(pp.merits)} méritos` : '—', true, powerEmblem(pp.power, 40))}
    </div>
    <section class="pn hero">
      <div style="display:flex;flex-direction:column;gap:10px;min-width:0">
        <span class="eb" style="display:flex;align-items:center;gap:8px"><span class="dot on"></span>Ahora · cambia solo según el estado del juego</span>
        <span class="ti title">${esc(v.mode.label)}</span>
        <span class="soft nowrap" style="font-size:17px">${esc(nowText(s, v))}</span>
      </div>
      <div class="in accent" style="display:flex;flex-direction:column;gap:4px;padding:14px 16px">
        <span class="eb">Sección para este estado</span>
        <span class="va" style="font-size:22px">${esc((SECTIONS.find((x) => x.id === v.mode.section) || {}).label || '—')}</span>
        <span class="eb" style="font-size:10px;color:var(--dim)">${BUILT.has(v.mode.section) ? 'Salto automático disponible' : 'Sección aún no construida'}</span>
      </div>
    </section>
    <div style="flex:1;display:grid;grid-template-columns:380px minmax(0,1fr);gap:12px;min-height:0">
     <div style="display:flex;flex-direction:column;gap:12px;min-height:0">
      <section class="pn card">
        <span class="ti" style="font-size:16px">Estado de la nave</span>
        ${meter('Casco', hull != null ? pct(hull, 0) : '—', hull, hull != null && hull < 0.5 ? 'danger' : 'on')}
        ${meter('Escudos', s.status.flags.areShieldsUp ? 'Arriba' : (s.status.flags.areShieldsUp === false ? 'Caídos' : '—'), s.status.flags.areShieldsUp ? 1 : 0, 'on')}
        ${meter('Combustible', `${nf(f.main, 1)} / ${nf(f.cap, 0)} t`, f.ratio, f.ratio != null && f.ratio < 0.25 ? 'warn' : 'on')}
        ${meter('Carga', `${nf(s.cargo.count)} / ${nf(s.ship.cargoCapacity)} t`, s.ship.cargoCapacity ? s.cargo.count / s.ship.cargoCapacity : null, 'on')}
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
          ${stat('Tren', s.status.flags.isLandingGearDown ? 'Bajado' : 'Arriba')}${stat('Armas', s.status.flags.areHardpointsDeployed ? 'Fuera' : 'Dentro')}${stat('Salto máx.', `${nf(s.ship.maxJumpRange, 2)} al`)}
        </div>
      </section>
      ${controlsPanel()}
     </div>
      <section class="pn card">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Ruta trazada</span><span class="eb">${r.legs.length ? `${r.jumps} saltos · ${nf(r.distance, 1)} al · ${esc(r.destination)}` : ''}</span></div>
        <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${routeRows}</div>
        <span class="note" style="margin-top:auto">Desde NavRoute.json · cian = combustible recogible, ámbar = no recogible</span>
      </section>
    </div>
   </div>
   <aside class="pn" style="padding:14px;display:flex;flex-direction:column;gap:12px;min-height:0">
     <div class="in" style="padding:12px 14px"><span class="eb">Consola derecha</span><div class="ti" style="font-size:18px">Actividades</div></div>
     <div class="in accent" style="padding:16px;display:flex;flex-direction:column;gap:10px"><span class="eb">Powerplay · ${esc(clean(pp.system) || '—')}</span>${ppCard}</div>
     <div class="in" style="padding:16px;display:flex;flex-direction:column;gap:10px"><span class="eb">Colonización</span>${colCard}</div>
     <div class="in" style="flex:1;padding:16px;display:flex;flex-direction:column;gap:10px;min-height:0;overflow:hidden">
       <span class="ti" style="font-size:15px">Registro</span>
       <div style="display:grid;grid-template-columns:52px minmax(0,1fr);gap:9px 12px;font-size:14px;align-items:baseline">${log || '<span class="dim">—</span>'}</div>
     </div>
     <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
       ${stat('Saltos sesión', nf(s.session.jumps))}${stat('Distancia', `${nf(s.session.distance, 0)} al`)}${stat('Entregas', `${nf(s.session.deliveredToConstruction)} t`)}
     </div>
   </aside>
  </div>`;
}

/* ---------- ruta trazada compacta (Vuelo) ---------- */
function routeCard(r, perPage) {
  perPage = fitN('route', perPage);
  const head = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Ruta trazada</span>`;
  if (!r.legs.length) {
    return `<div class="in" style="flex:1;padding:14px;display:flex;flex-direction:column;gap:10px;min-height:0">${head}</div>
      <div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin ruta</span><span style="font-size:14px">Traza una en el mapa galáctico y aparecerá aquí.</span></div></div>`;
  }
  if (ui.routeKey !== r.destination + r.legs.length) { ui.routeKey = r.destination + r.legs.length; ui.routePage = 0; }
  const pages = Math.ceil(r.legs.length / perPage);
  ui.routePage = Math.min(ui.routePage || 0, pages - 1);
  const noScoop = r.legs.slice(1).filter((l) => l.scoopable === false).length;
  const rows = r.legs.slice(ui.routePage * perPage, (ui.routePage + 1) * perPage).map((l) => {
    const next = l.index === 1;
    const mark = l.here ? 'border-left:3px solid var(--amber);border-color:#8a5a1e' : next ? 'border-left:3px solid var(--cyan);border-color:var(--cyandim)' : '';
    return `<div class="in row" style="grid-template-columns:38px 36px minmax(0,1fr) 78px;height:40px;${mark}">
      <span class="num" style="padding-left:8px;font-size:13px;color:${l.here ? 'var(--amber)' : next ? 'var(--cyan)' : 'var(--eb)'}">${String(l.index).padStart(2, '0')}</span>
      <span class="starc ${l.scoopable === false ? 'no' : l.scoopable == null ? 'unk' : ''}" style="width:24px;height:24px;font-size:11px">${esc(or(l.starClass, '?')).slice(0, 2)}</span>
      <span class="va nowrap" style="font-size:15px">${esc(l.system)}${routeLiveBadge(l.system)}</span>
      <span class="num" style="text-align:right;padding-right:10px;font-size:14px">${l.here ? 'aquí' : `${nf(l.distance, 1)} al`}</span></div>`;
  }).join('');
  const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-pager="route" data-d="-1" ${ui.routePage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.routePage + 1}/${pages}</span><button type="button" class="pg" data-pager="route" data-d="1" ${ui.routePage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  return `<div class="in" style="flex:1;padding:14px;display:flex;flex-direction:column;gap:8px;min-height:0;overflow:hidden">
    ${head}${pager}</div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">
      ${stat('Saltos', nf(r.jumps))}${stat('Distancia', `${nf(r.distance, 0)} al`)}${stat('No recogibles', nf(noScoop), noScoop ? 'amber' : 'cyan')}
    </div>
    <span class="eb nowrap" style="font-size:11px">Destino · <span class="va" style="letter-spacing:0;text-transform:none;font-size:14px;color:var(--text,#fff)">${esc(r.destination)}</span></span>
    <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${rows}</div>
  </div>`;
}

/** Lo que otros comandantes han escaneado hace poco en un sistema de la ruta (EDDN). */
function routeLiveBadge(name) {
  const R = ui.snap && ui.snap.view.live && ui.snap.view.live.route;
  const x = R && R[String(name || '').toLowerCase()];
  if (!x || (!x.notable.length && !x.bio)) return '';
  const tags = [...x.notable, ...(x.bio ? [`Bio ×${x.bioSignals}`] : [])];
  return ` <span class="eb cyan" style="font-size:10px;letter-spacing:.04em" title="${esc(`Escaneado por otros (EDDN) ${liveAgo(x.t)}: ${tags.join(', ')}${x.bio ? ` (${x.bio} cuerpo${x.bio === 1 ? '' : 's'} con señales biológicas)` : ''}`)}">${esc(tags.slice(0, 2).join(' · '))}${tags.length > 2 ? ' …' : ''}</span>`;
}

/* ---------- revisión de controles (Puente de mando) ---------- */
const CTL_PAGE = 2;
const CTL_ORDER = { unbound: 0, hotas: 1, unsupported: 2, shared: 3, ok: 4 };
const CTL_STATUS = {
  unbound: ['Sin asignar', 'red'],
  hotas: ['Solo en mando', 'yellow'],
  unsupported: ['Tecla no enviable', 'yellow'],
  shared: ['Tecla compartida', 'yellow'],
  ok: ['Lista', 'cyan'],
};

function controlsPanel() {
  const c = ui.controls;
  const head = (right) => `<div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Controles</span>${right}</div>`;
  if (!c) return `<section class="pn card" style="flex:1;min-height:0">${head('')}<div class="empty">Leyendo tus controles…</div></section>`;
  if (c.error || !c.check) return `<section class="pn card" style="flex:1;min-height:0">${head('<button type="button" class="tab small" data-goto="controles">Guía</button>')}<div class="empty" style="flex-direction:column;gap:8px"><span class="red">${esc(c.error || 'Sin datos')}</span><span style="font-size:14px">Sin controles no se pueden pulsar los botones.</span><button type="button" class="tab" data-goto="controles">Preparar mis controles</button></div></section>`;
  const k = c.check;
  const groups = k.groups.map((g) => {
    const full = g.ready === g.total;
    return `<div class="in" style="padding:6px 10px;display:flex;justify-content:space-between;align-items:center;gap:6px">
      <span class="va nowrap" style="font-size:14px">${esc(g.name)}${g.soon ? ' <span class="eb dim" style="font-size:10px">entrega 3</span>' : ''}</span>
      <span class="num ${full ? 'cyan' : 'yellow'}" style="font-size:16px">${full ? '✓ ' : ''}${g.ready} / ${g.total}</span></div>`;
  }).join('');
  let body;
  if (!k.problems.length) {
    body = `<div class="empty" style="flex-direction:column;gap:6px"><span class="va cyan" style="font-size:18px">Todo listo</span><span style="font-size:14px">Todas las acciones que usa ED BUBBLE tienen tecla de teclado.</span></div>`;
  } else {
    const _pg_ctl = fitN('ctl', CTL_PAGE, '[data-ctlpage]'); const pages = Math.ceil(k.problems.length / _pg_ctl);
    ui.ctlPage = Math.min(ui.ctlPage || 0, pages - 1);
    const sorted = k.problems.slice().sort((a, b) => CTL_ORDER[a.status] - CTL_ORDER[b.status]);
    const rows = sorted.slice(ui.ctlPage * _pg_ctl, ui.ctlPage * _pg_ctl + _pg_ctl).map((p) => {
      const [txt, cls] = CTL_STATUS[p.status] || [p.status, 'yellow'];
      const sub = p.status === 'shared' ? `${esc(p.key)} · también ${esc(p.with.join(', '))}` : p.status === 'unsupported' ? esc(p.key) : esc(p.groups.join(' · '));
      return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--inline)">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="nowrap" style="font-size:15px">${esc(p.label)}</span><span class="eb dim nowrap" style="font-size:10px;letter-spacing:.08em">${sub}</span></span>
        <span class="eb ${cls}" style="font-size:11px">${txt}</span></div>`;
    }).join('');
    const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-ctlpage="-1" ${ui.ctlPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.ctlPage + 1}/${pages}</span><button type="button" class="pg" data-ctlpage="1" ${ui.ctlPage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
    body = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="eb yellow">${k.problems.length} por revisar</span>${pager}</div><div style="display:flex;flex-direction:column;min-height:0">${rows}</div>`;
  }
  return `<section class="pn card" style="flex:1;min-height:0;overflow:hidden">
    ${head(`<span style="display:flex;align-items:center;gap:10px"><span class="eb dim">Preset ${esc(c.preset)}</span><button type="button" class="tab small" data-goto="controles">Guía</button></span>`)}
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">${groups}</div>
    ${body}
    <span class="note nowrap" style="margin-top:auto">Corrígelas en Opciones › Controles; se releen solas.</span>
  </section>`;
}

/* Potencias de Powerplay: emblema y retrato (de las capturas del juego de Adder) y su color en el mapa */
const POWERS = {
  'Aisling Duval': ['aisling', '#00ffff', 'Imperio'], 'Edmund Mahon': ['mahon', '#00ff1b', 'Alianza'], 'Li Yong-Rui': ['lyr', '#00ffc3', 'Independiente'],
  'Arissa Lavigny-Duval': ['ald', '#ff00ff', 'Imperio'], 'Nakato Kaine': ['kaine', '#d5ff00', 'Alianza'], 'Pranav Antal': ['antal', '#ffff00', 'Independiente'],
  'Yuri Grom': ['grom', '#ff9c00', 'Independiente'], 'Jerome Archer': ['archer', '#ff00ff', 'Federación'], 'Felicia Winters': ['winters', '#ffff00', 'Federación'],
  'Archon Delaine': ['delaine', '#ff0000', 'Independiente'], 'Zemina Torval': ['torval', '#00b7ff', 'Imperio'], 'Denton Patreus': ['patreus', '#00ffff', 'Imperio'],
};
const powerOf = (name) => (name && (POWERS[name] || POWERS[Object.keys(POWERS).find((k) => k.toLowerCase() === String(name).toLowerCase())])) || null;
/** Emblema de una potencia (img) o '' si no la conozco. */
function powerEmblem(name, size = 28) {
  const P = powerOf(name);
  return P ? `<img src="powers/${P[0]}.png" alt="" title="${esc(name)}" style="width:${size}px;height:${size}px;object-fit:contain;flex:none;vertical-align:middle">` : '';
}
function powerPortrait(name, size = 96) {
  const P = powerOf(name);
  return P ? `<img src="powers/${P[0]}-retrato.jpg" alt="" style="width:${size}px;height:${Math.round(size * 1.06)}px;object-fit:cover;flex:none;border:1px solid var(--line2);border-bottom:3px solid ${P[1]};border-radius:2px">` : '';
}

function idCell(label, value, sub, last, icon) {
  if (icon) return `<div style="display:flex;align-items:center;gap:12px;padding:0 18px;min-width:0;${last ? '' : 'border-right:1px solid var(--inline)'}">${icon}<span style="display:flex;flex-direction:column;min-width:0"><span class="eb">${esc(label)}</span><span class="va nowrap" style="font-size:19px">${esc(value)}</span><span class="eb nowrap" style="font-size:10px;color:var(--dim)">${esc(sub)}</span></span></div>`;
  return `<div style="display:flex;flex-direction:column;padding:0 18px;min-width:0;${last ? '' : 'border-right:1px solid var(--inline)'}"><span class="eb">${esc(label)}</span><span class="va nowrap" style="font-size:19px">${esc(value)}</span><span class="eb nowrap" style="font-size:10px;color:var(--dim)">${esc(sub)}</span></div>`;
}
function meter(label, value, ratio, cls) {
  return `<div style="display:flex;flex-direction:column;gap:6px"><div style="display:flex;justify-content:space-between"><span class="eb">${esc(label)}</span><span class="num" style="font-size:17px">${esc(value)}</span></div>${seg(ratio, cls)}</div>`;
}
function stat(label, value, cls = '') {
  return `<div class="in stat"><span class="eb" style="font-size:10px">${esc(label)}</span><span class="num ${cls}" style="font-size:18px">${esc(value)}</span></div>`;
}
/** Como stat, para nombres largos (sistemas): la letra se ajusta para que quepa entero y el nombre completo sale al pasar el ratón. */
function statName(label, value, chars = 18, style = '') {
  const v = String(value || '—');
  const size = Math.max(12, Math.min(18, Math.floor((18 * chars) / Math.max(v.length, 1))));
  return `<div class="in stat" title="${esc(v)}" style="${style}"><span class="eb" style="font-size:10px">${esc(label)}</span><span class="num" style="font-size:${size}px">${esc(v)}</span></div>`;
}
function nowText(s, v) {
  const st = clean(s.location.station);
  switch (v.mode.key) {
    case 'docked': return `En ${st || 'una estación'} · ${clean(s.location.system) || ''}`;
    case 'supercruise': return s.destination.name ? `Hacia ${clean(s.destination.name)}` : `En ${clean(s.location.system) || ''}`;
    case 'approach': return `Atraque concedido en ${clean(s.docking.station)} · plataforma ${s.docking.pad}`;
    case 'dockrange': return v.mode.distance != null ? `${clean(v.mode.target) || 'Destino'} a ${nf(v.mode.distance / 1000, 1)} km · pide atraque` : `${clean(v.mode.target) || 'Estación'} · distancia desconocida · pide atraque si te deja`;
    case 'jump': return `Saltando a ${s.fsdTarget.name || '…'}`;
    case 'landed': return `En ${clean(s.location.body) || 'superficie'}`;
    default: return clean(s.location.body) || clean(s.location.system) || '';
  }
}

/* ---------- Vuelo ---------- */
const INDICATORS = [
  ['Atracado', 'isDocked'], ['Aterrizado', 'isLanded'], ['Escudos', 'areShieldsUp'], ['Supercrucero', 'isSupercruise'], ['En ala', 'isInWing'], ['Modo silenc.', 'isSilentRunning'],
  ['Recog. comb.', 'isScoopingFuel'], ['Bloq. masa', 'isFSDMassLocked'], ['Carga FSD', 'isFSDCharging'], ['Enfriam. FSD', 'isFSDCooldown'], ['Comb. bajo', 'isLowFuel', 1], ['Sobrecalent.', 'isOverHeating', 1],
  ['En peligro', 'isInDanger', 1], ['Interdictado', 'isBeingInterdicted', 1], ['Saltando FSD', 'isFSDJump'], ['SRV luces lar.', 'isSRVHighBeam'], ['Alt. radio medio', 'isAltitudeFromAverageRadius'],
];
const TOGGLES = [['Tren aterr.', 'isLandingGearDown', 'gear'], ['FA off', 'isFlightAssistOff', 'fa'], ['Armamento', 'areHardpointsDeployed', 'hardpoints'], ['Luces', 'areLightsOn', 'lights'], ['Recolector', 'isCargoScoopDeployed', 'scoop'], ['Visión noct.', 'isNightVision', 'nightvision']];
const TOGGLE_ICONS = {
  gear: 'M5 19h14M8 19l2-6h4l2 6M12 13V5',
  fa: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M6 6l12 12',
  hardpoints: 'M4 15l8-8 8 8M8 15v4M16 15v4M12 7v12',
  lights: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  scoop: 'M5 9h14v10H5zM9 9V5h6v4M12 12v4M10 14l2 2 2-2',
  nightvision: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  srv_brake: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M10 16V8h3a2 2 0 0 1 0 4h-3',
  srv_assist: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12v8M12 12l7-2M12 12l-7-2',
  srv_turret: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 2v6M12 16v6M2 12h6M16 12h6',
  srv_lights: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  srv_scoop: 'M5 9h14v10H5zM9 9V5h6v4M12 12v4M10 14l2 2 2-2',
  srv_analysis: 'M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0M16 16l5 5',
};
/** Icono hexagonal de los interruptores (solo se ve en la skin Nave). */
const TOGGLE_SVG = {
  gear: '<path class="s2" d="M1.5 22.5h21"/><path d="M7.5 2.5h9L19 8H5z"/><g class="lg"><path d="M6.5 8L3 21M17.5 8L21 21"/><path d="M1.5 21.2h4M18.5 21.2h4"/></g><g class="dr"><path class="ac" d="M12 10v7"/><path class="ac" d="M9 14.2l3 3 3-3"/></g>',
  fa: '<g class="rot s2"><path d="M4.5 9A8 8 0 0 1 19 7.5M19.5 15A8 8 0 0 1 5 16.5"/><path d="M19 3v4.5h-4.5M5 21v-4.5h4.5"/></g><path d="M12 7l4 10-4-2.4L8 17z"/><path class="ac" d="M3.5 20.5L20.5 3.5" stroke-width="2.2"/>',
  hardpoints: '<g class="rot"><circle cx="12" cy="12" r="7.5"/></g><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/><circle class="ac" cx="12" cy="12" r="1.8"/>',
  lights: '<path d="M9 18h6M10 21.5h4"/><path d="M12 2.5a6.5 6.5 0 0 0-3.6 11.9V18h7.2v-3.6A6.5 6.5 0 0 0 12 2.5z"/><g class="bm s2"><path d="M2 8h2.5M19.5 8H22M4 2.5l2 1.8M20 2.5l-2 1.8"/></g>',
  scoop: '<path d="M3 15v6h18v-6"/><path class="s2" d="M3 15l-1.5-3.5M21 15l1.5-3.5"/><g class="dr"><path class="ac" d="M12 2.5v11"/><path class="ac" d="M7.8 9.5L12 13.7l4.2-4.2"/></g>',
  nightvision: '<path d="M1.5 13S5.5 7 12 7s10.5 6 10.5 6-4 6-10.5 6S1.5 13 1.5 13z"/><circle cx="12" cy="13" r="3"/><path class="ac" d="M19.5 1.5a3.3 3.3 0 1 0 3.2 4.6A4.3 4.3 0 0 1 19.5 1.5z"/><g class="sc"><path class="s2" d="M6.5 13h11"/></g>',
};
const TOGGLE_ALIAS = { srv_lights: 'lights', srv_scoop: 'scoop' };
/** Icono hexagonal de los interruptores (solo se ve en la skin Nave). */
function toggleHex(id) {
  const m = TOGGLE_SVG[TOGGLE_ALIAS[id] || id];
  const d = TOGGLE_ICONS[id];
  const svg = m ? `<svg class="tgi" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${m}</svg>`
    : d ? `<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>` : '';
  return `<span class="hxw"><span class="hxb"></span><span class="hxo"><span class="hxi">${svg}</span></span></span>`;
}
const ACTIONS = [['Disipador de calor', 'heatsink'], ['Modo silencioso', 'silent'], ['Expulsar carga', 'eject'], ['Siguiente sistema', 'nextsys'], ['Solicitar atraque', 'dock']];

const ERRORS = {
  'needs-confirm': 'Hace falta confirmar la acción: púlsala otra vez',
  'game-not-running': 'El juego no está abierto',
  'focus-failed': 'No he podido traer el juego al frente',
  'focus-lost': 'El juego perdió el foco: acción detenida',
  'no-binds': 'No he podido leer tus controles',
  'no-key': 'Esa acción no tiene tecla de teclado en tu preset',
  timeout: 'El ayudante de teclas no responde',
  'helper-exited': 'El ayudante de teclas se ha cerrado; reintenta',
};

/** Atributos de un botón de acción según los controles cargados. */
function actAttrs(id) {
  const a = ui.controls && ui.controls.actions && ui.controls.actions[id];
  if (!a) return { dis: 'disabled', key: '…', title: 'Cargando controles' };
  if (!a.available) return { dis: 'disabled', key: 'sin tecla', title: `Tienes que asignar una tecla del teclado dentro del juego para que funcione (Opciones › Controles): ${a.missing.map((m) => (ui.controls.names && ui.controls.names[m]) || m).join(', ')}. Las pendientes están en Ajustes.` };
  const armed = ui.armed && ui.armed.id === id;
  return { dis: '', key: armed ? 'pulsa otra vez' : '', title: a.macro ? `${a.label} (macro de varias teclas)` : `${a.label} · ${a.key}`, cls: `${armed ? ' armed' : ''}${ui.flash && ui.flash.id === id ? (ui.flash.ok ? ' sent' : ' failed') : ''}` };
}

function feedbackLine() {
  const c = ui.controls;
  if (ui.feedback) return `<span class="eb ${ui.feedback.ok ? 'cyan' : 'red'}">${esc(ui.feedback.text)}</span>`;
  if (!c) return '<span class="eb dim">Cargando controles…</span>';
  if (c.error) return `<span class="eb red">${esc(c.error)}</span>`;
  return `<span class="eb dim">Preset ${esc(c.preset)}${c.simulate ? ' · SIMULACIÓN' : ''} · clic para pulsar en el juego</span>`;
}

async function runAction(id) {
  const a = ui.controls && ui.controls.actions[id];
  if (!a || !a.available || !window.edbubble) return;
  if (a.confirm && !(ui.armed && ui.armed.id === id)) {
    ui.armed = { id, until: Date.now() + 3000 };
    setTimeout(() => { if (ui.armed && ui.armed.id === id && Date.now() >= ui.armed.until) { ui.armed = null; render(); } }, 3050);
    render(); return;
  }
  ui.armed = null;
  const res = await window.edbubble.run(id, !!a.confirm);
  const at = Date.now();
  ui.flash = { id, ok: res.ok, at };
  ui.feedback = { ok: res.ok, at, text: res.ok ? `${a.label}: enviado${res.simulated ? ' (simulación)' : ''}` : `${a.label}: ${ERRORS[res.error] || res.error}` };
  setTimeout(() => { if (ui.flash && ui.flash.at === at) { ui.flash = null; render(); } }, 700);
  setTimeout(() => { if (ui.feedback && ui.feedback.at === at) { ui.feedback = null; render(); } }, 4000);
  render();
}

/** Indicadores de estado: con "solo activos" se muestran únicamente los encendidos, más grandes cuanto menos haya. */
function indGrid(items, base) {
  const onlyAct = ui.prefs.onlyActive !== false;
  const chip = (i, st) => `<span class="chip ${i.on ? (i.warn ? 'warnon' : 'on') : ''}"${st ? ` style="${st}"` : ''}><span class="dot ${i.on ? (i.warn ? 'warn' : 'on') : ''}"></span>${i.l}</span>`;
  if (!onlyAct) return `<div style="display:grid;grid-template-columns:repeat(${base},minmax(0,1fr));gap:6px">${items.map((i) => chip(i)).join('')}</div>`;
  const act = items.filter((i) => i.on); const n = act.length;
  if (!n) return '<div class="in" style="display:flex;align-items:center;justify-content:center;min-height:56px;width:100%;box-sizing:border-box"><span class="soft" style="font-size:15px">Sin indicadores activos</span></div>';
  const [cols, h, f] = n <= 3 ? [3, 84, 20] : n <= 6 ? [3, 64, 17] : n <= 12 ? [4, 50, 15] : [base, 38, 13];
  return `<div style="display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:8px">${act.map((i) => chip(i, `height:${h}px;font-size:${f}px`)).join('')}</div>`;
}
function screenVuelo(s, v) {
  const fl = s.status.flags || {};
  const f = v.fuel;
  const docking = s.docking.active;
  // esquema en los tipos con mapa o regla, y en cualquier otro (bases en asteroide…) si esa plataforma está comprobada
  const showDiagram = docking && (DIAGRAM_TYPES.has(s.docking.stationType) || /dodec/i.test(s.docking.stationType || '') || (v.dockPad && v.dockPad.source === 'comprobada'));
  const inds = indGrid(INDICATORS.map(([l, k, w]) => ({ l, on: !!fl[k], warn: !!w })), 6);
  const toggles = TOGGLES.map(([l, k, id]) => { const a = actAttrs(id); return `<button type="button" class="ctl ${fl[k] ? 'on' : ''}${a.cls || ''}" data-act="${id}" ${a.dis} title="${esc(a.title)}">${toggleHex(id)}<span class="ctl-lb" style="display:flex;align-items:center;gap:8px"><span class="dot ${fl[k] ? 'on' : ''}"></span>${l}</span>${a.key ? `<span class="k">${esc(a.key)}</span>` : ''}</button>`; }).join('');
  const actions = ACTIONS.map(([l, id]) => { const a = actAttrs(id); const hot = id === 'dock' && v.mode.key === 'dockrange' && v.mode.distance != null && !a.dis ? ' armed in-range' : ''; /* a distancia de atraque CONOCIDA (puerto de superficie a <= 7,5 km): amarillo y se mueve (tilt); en estaciones orbitales no se sabe la distancia y no se anima; el retraso negativo sigue el compás aunque se repinte */ return `<button type="button" class="act${a.cls || ''}${hot}"${hot ? ` style="animation-delay:-${(Date.now() % 1800) / 1000}s"` : ''} data-act="${id}" ${a.dis} title="${esc(a.title)}">${l}${a.key ? `<span class="k">${esc(a.key)}</span>` : ''}</button>`; }).join('');
  const dock = s.docking;
  const dockCard = docking ? `
    <section class="pn card" style="flex:1;min-height:0;align-items:center">
      <div style="display:flex;justify-content:space-between;width:100%"><span class="ti" style="font-size:16px">Atraque concedido</span><span class="eb">${esc(STATION_TYPES[dock.stationType] || dock.stationType || '—')}</span></div>
      <span class="va" style="font-size:20px;align-self:flex-start">${esc(siteName(dock.station) || '—')}</span>
      ${showDiagram ? `${dockingSvg(dock.pad, 430, v.dockPadHour, v.dockPad && v.dockPad.depth)}
        ${v.dockPad && v.dockPad.depth != null ? `<span class="eb amber">${['Junto a la entrada', 'Cerca de la entrada', 'A media profundidad', 'Hacia el fondo', 'Al fondo'][v.dockPad.depth]} · plataforma ${({ S: 'pequeña', M: 'mediana', L: 'grande' })[v.dockPad.size]}</span>` : ''}
        <div style="display:flex;justify-content:space-between;width:430px"><span class="eb" style="color:#ff6b6b">● Luz roja</span><span class="eb dim">Vista al entrar</span><span class="eb" style="color:#3be37a">Luz verde ●</span></div>`
      : dock.stationType !== 'AsteroidBase' ? `${padFlowSvg(dock.pad, 430, PAD_BLUE_TYPES.has(dock.stationType) ? 'blue' : 'amber')}
        <span class="eb amber">Plataforma ${String(Number(dock.pad) || 0).padStart(2, '0')} · busca el holograma naranja</span>`
      : `<div class="empty" style="flex-direction:column;gap:10px"><span class="eb">Plataforma</span><span class="num amber" style="font-size:120px;line-height:1">${String(Number(dock.pad) || 0).padStart(2, '0')}</span><span style="font-size:14px">${dock.stationType === 'AsteroidBase' ? 'Aún no sé dónde está esta plataforma en las bases en asteroide: dime a qué hora la ves al entrar y la añado.' : 'Sin esquema para este tipo de estación.'}</span></div>`}
    </section>` : '';
  const approachCard = hereCard(s);

  const r = v.route;
  const nextLeg = r.legs.length ? (r.legs[0].here ? r.legs[1] : r.legs[0]) : null;
  const tgtName = nextLeg ? nextLeg.system : s.fsdTarget.name;
  const tgtClass = nextLeg ? nextLeg.starClass : s.fsdTarget.starClass;
  const tgtScoop = tgtClass ? (nextLeg ? nextLeg.scoopable : null) : null;
  const scoopTxt = (c) => { const sc = c == null ? null : /^[KGBFOAM](_|$)/.test(c); return sc == null ? ['Desconocida', 'dim'] : sc ? ['Recogible', 'cyan'] : ['No recogible', 'amber']; };
  const [stxt, scls] = scoopTxt(tgtClass);
  const nextCard = `
    <section class="pn card">
      <div style="display:flex;justify-content:space-between"><span class="ti" style="font-size:16px">Próximo salto</span><span class="eb dim">Ruta completa en Navegación</span></div>
      ${tgtName ? `
      <div style="display:flex;align-items:center;gap:14px">
        <span class="starc ${scls === 'amber' ? 'no' : scls === 'dim' ? 'unk' : ''}" style="width:44px;height:44px;border-radius:22px;font-size:15px">${esc(or(tgtClass, '?')).slice(0, 3)}</span>
        <span style="display:flex;flex-direction:column;min-width:0"><span class="ti nowrap" style="font-size:24px">${esc(tgtName)}</span><span class="eb ${scls}">Combustible ${stxt.toLowerCase()}</span></span>
      </div>
      ${r.legs.length ? `<div style="display:flex;flex-direction:column;gap:2px"><span class="eb amber" style="font-size:11px">${esc(routeProgressText(r))}</span>${routeGraph(r, 516, false)}</div>` : ''}
      ${fuelBlock(s, v)}
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
        ${stat('Distancia', nextLeg && nextLeg.distance != null ? `${nf(nextLeg.distance, 2)} al` : '—')}${stat('Saltos restantes', r.legs.length ? nf(r.jumps) : or(s.fsdTarget.remainingJumps))}${statName('Destino', r.destination || tgtName, 32, 'grid-column:1/-1')}
      </div>${finalStrip(s)}` : `<div class="empty" style="flex-direction:column;gap:6px;padding:18px"><span class="va" style="font-size:18px;color:var(--soft)">Sin objetivo de salto</span><span style="font-size:14px">Fija un sistema o traza una ruta en el mapa galáctico.</span></div>`}
    </section>`;

  return `
  <div style="display:grid;grid-template-columns:minmax(0,1fr) 560px;gap:12px;min-height:0">
   <main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">
    <section class="pn hero vuelo-hero" style="grid-template-columns:minmax(0,1fr) 340px">
      <div style="display:flex;flex-direction:column;gap:8px;min-width:0"><span class="eb" style="display:flex;align-items:center;gap:8px"><span class="dot on"></span>Modo de vuelo</span><span class="ti title">${esc(v.mode.label)}</span></div>
      <div class="ship-slot">${RETICLE}${shipRender(s.ship.type)}</div>
      <div class="in accent kv" style="padding:12px 14px">
        <span class="eb" style="font-size:10px">Nave</span><span class="va nowrap" style="font-size:15px">${esc(or(s.ship.name))} · ${esc(shipName(s.ship.type, s.ship.typeLocalised))}</span>
        <span class="eb" style="font-size:10px">Alcance máximo</span><span class="num">${nf(s.ship.maxJumpRange, 2)} al</span>
        <span class="eb" style="font-size:10px">Carga</span><span class="num">${nf(s.cargo.count)} / ${nf(s.ship.cargoCapacity)} t</span>
        <span class="eb" style="font-size:10px">Sistema</span><span class="va nowrap" style="font-size:15px">${esc(clean(s.location.system) || '—')}</span>
      </div>
    </section>
    <section class="pn card vuelo-estado" style="flex:1;min-height:0;justify-content:space-between">
      <div style="display:flex;flex-direction:column;gap:10px">
        <div style="display:flex;justify-content:space-between"><span class="ti" style="font-size:16px">Estado</span><span class="eb dim">${ui.prefs.onlyActive !== false ? 'Solo los indicadores activos' : 'Los 17 indicadores de la página Vuelo'}</span></div>
        ${inds}
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <div style="display:flex;justify-content:space-between"><span class="ti" style="font-size:16px">Interruptores</span>${feedbackLine()}</div>
        <div class="tg-grid" style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px">${toggles}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <span class="ti" style="font-size:16px">Acciones</span>
        <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px">${actions}</div>
      </div>
    </section>
    <section class="pn card fuel-pn">
      <div class="fuel-head" style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Combustible</span><span class="num" style="font-size:30px">${nf(f.main, 2)} <span class="soft" style="font-size:18px">/ ${nf(f.cap, 0)} t</span></span></div>
      ${fuelWheel(f)}
      ${seg(f.ratio, f.ratio != null && f.ratio < 0.25 ? 'warn' : 'on').replace('height: 12px', 'height:18px')}
      <div class="fuel-stats" style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px">
        ${stat('Reserva', `${nf(f.reservoir, 2)} t`)}${stat('Último salto', f.lastUsed != null ? `${nf(f.lastUsed, 2)} t` : '—')}${stat('Distancia últ.', f.lastDistance != null ? `${nf(f.lastDistance, 2)} al` : '—')}
        ${stat(f.jumpsAtMax ? 'Saltos a alcance máx.' : 'Saltos con esto', f.jumpsLeft != null ? `≈ ${f.jumpsLeft}` : '—')}${stat('Recogida', f.scooping ? 'Activa' : 'Inactiva', f.scooping ? 'cyan' : 'dim')}${stat('Hasta destino', r.legs.length ? `${r.jumps} saltos` : 'Sin ruta', r.legs.length ? '' : 'dim')}
      </div>
    </section>
   </main>
   <aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">
     ${arrivedCard(s) || nextCard}
     ${docking ? dockCard : approachCard}
   </aside>
  </div>`;
}

/* ---------- gráfico de saltos de la ruta (SVG) ---------- */
function routeGraph(r, width, big = true) {
  const legs = r.fullLegs || [];
  if (legs.length < 2) return '';
  const H = big ? 74 : 52; const y = big ? 30 : 22; const pad = 14;
  const span = width - pad * 2;
  let acc = 0; const xs = legs.map((l, i) => { if (i) acc += l.distance || 0; return acc; });
  const total = acc || 1;
  const X = (i) => pad + (r.fullDistance ? xs[i] / total : i / (legs.length - 1)) * span;
  const cur = legs.findIndex((l) => l.current);
  const ci = cur < 0 ? 0 : cur;
  const dense = legs.length > 45;
  const col = (l) => (l.scoopable === false ? '#f0a443' : l.scoopable ? '#49c7e8' : '#5d7590');
  const nodes = legs.map((l, i) => {
    const x = X(i).toFixed(1);
    if (i === 0 || i === legs.length - 1 || i === ci || i === ci + 1) return '';
    if (l.done) return dense ? '' : `<circle cx="${x}" cy="${y}" r="2.5" fill="#4d6a52"/>`;
    return dense ? `<line x1="${x}" y1="${y - 5}" x2="${x}" y2="${y + 5}" stroke="${col(l)}" stroke-width="1.5"/>`
      : `<circle cx="${x}" cy="${y}" r="${big ? 4 : 3}" fill="#06101c" stroke="${col(l)}" stroke-width="1.6"/>`;
  }).join('');
  const xe = X(legs.length - 1); const xc = X(ci); const xn = ci + 1 < legs.length ? X(ci + 1) : null;
  const end = legs[legs.length - 1];
  const fs = big ? 12 : 10;
  const nm = (t, n) => esc(String(t || '').length > n ? `${String(t).slice(0, n - 1)}…` : t || '');
  return `<svg width="${width}" height="${H}" viewBox="0 0 ${width} ${H}" style="display:block;overflow:visible">
    <defs><filter id="rg-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <line x1="${pad}" y1="${y}" x2="${xc.toFixed(1)}" y2="${y}" stroke="#4d6a52" stroke-width="4" stroke-linecap="round"/>
    <line x1="${xc.toFixed(1)}" y1="${y}" x2="${xe.toFixed(1)}" y2="${y}" stroke="#2a7fa3" stroke-width="4" stroke-linecap="round"/>
    <line class="rg-todo" x1="${xc.toFixed(1)}" y1="${y}" x2="${xe.toFixed(1)}" y2="${y}" style="animation-delay:${phase(1400)}"/>
    ${nodes}
    <circle cx="${pad}" cy="${y}" r="5" fill="#06101c" stroke="#7d9a6a" stroke-width="2"/>
    ${xn != null && ci + 1 < legs.length - 1 ? `<circle class="rg-next" cx="${xn.toFixed(1)}" cy="${y}" r="${big ? 8 : 6}" style="animation-delay:${phase(1600)}" fill="#06101c" stroke="${col(legs[ci + 1])}" stroke-width="2.5" filter="url(#rg-glow)"/><circle cx="${xn.toFixed(1)}" cy="${y}" r="2.5" fill="${col(legs[ci + 1])}"/>` : ''}
    <circle cx="${xe.toFixed(1)}" cy="${y}" r="${big ? 9 : 7}" fill="#06101c" stroke="${col(end)}" stroke-width="2"/><circle cx="${xe.toFixed(1)}" cy="${y}" r="${big ? 4 : 3}" fill="${col(end)}"/>
    <g filter="url(#rg-glow)"><circle cx="${xc.toFixed(1)}" cy="${y}" r="${big ? 7 : 5.5}" fill="#f0a443"/></g>
    <path class="rg-ship" d="M${(xc - 5).toFixed(1)} ${y - (big ? 15 : 12)}l5 6l5 -6z" fill="#f0a443" style="animation-delay:${phase(1200)}"/>
    <text x="${pad - 4}" y="${H - 4}" font-family="Share Tech Mono" font-size="${fs}" fill="#7f9bb8">${big ? nm(legs[0].system, 26) : 'origen'}</text>
    <text x="${(xe + 4).toFixed(1)}" y="${H - 4}" text-anchor="end" font-family="Share Tech Mono" font-size="${fs}" fill="#cfe3f5">${big ? nm(end.system, 26) + ' · ' : ''}${nf(r.fullDistance, 1)} al</text>
  </svg>`;
}

/** Línea de texto del progreso: "Salto 2 de 19 · quedan 560 al". */
function routeProgressText(r) {
  const next = Math.min(r.totalJumps, r.doneJumps + 1);
  const left = Math.max(0, r.fullDistance - r.doneDistance);
  return r.doneJumps >= r.totalJumps ? 'Destino alcanzado' : `Salto ${next} de ${r.totalJumps} · quedan ${nf(left, 1)} al`;
}

/* ---------- Navegación: dónde estoy y adónde voy ---------- */
const NAV_PAGE = 13;

function screenNavegacion(s, v) {
  const L = s.location; const r = v.route;
  const sys = clean(L.system);
  const [scTxt, scCls] = v.scoopableHere == null ? ['—', 'dim'] : v.scoopableHere ? ['Recogible', 'cyan'] : ['No recogible', 'amber'];
  const where = L.docked ? `Atracado en ${siteName(L.station)}` : L.landed ? `Aterrizado en ${clean(L.body)}` : clean(L.body) ? `Cerca de ${clean(L.body)}` : 'En el espacio';
  const nb = ui.navFeedback && Date.now() - ui.navFeedback.at < 3000 ? ui.navFeedback.text : '';
  const linkBtn = (site, label) => `<button type="button" class="nav-btn" data-link="${site}" ${sys ? '' : 'disabled'}>${label}</button>`;
  const sysCard = `
    <section class="pn card" style="border-left:3px solid var(--amber)">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="eb">Sistema actual</span><span class="eb dim">Journal · ${hhmm(s.connection.lastEventAt)} UTC</span></div>
      <span class="ti nowrap" style="font-size:30px">${esc(sys || '—')}</span>
      <span class="soft nowrap" style="font-size:15px">${esc(where)}</span>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
        ${stat('Estrella', or(L.starClass))}${stat('Combustible', scTxt, scCls)}${stat('Población', nf(L.population))}${stat('Seguridad', tr(L.security))}
      </div>
      <div class="kv" style="font-size:15px">
        <span class="eb" style="font-size:10px">Alianza</span><span>${esc(tr(L.allegiance))}</span>
        <span class="eb" style="font-size:10px">Gobierno</span><span>${esc(tr(L.government))}</span>
        <span class="eb" style="font-size:10px">Economía</span><span>${esc(tr(L.economy))}${L.secondEconomy ? ' / ' + esc(tr(L.secondEconomy)) : ''}</span>
        <span class="eb" style="font-size:10px">Facción</span><span class="nowrap">${esc(or(L.faction))} · ${esc(tr(L.factionState))}</span>
        <span class="eb" style="font-size:10px">Powerplay</span><span class="amber">${esc(tr(L.powerplayState))}${L.controllingPower ? ' · ' + esc(L.controllingPower) : ''}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
        <button type="button" class="nav-btn" data-copy="1" ${sys ? '' : 'disabled'}>Copiar nombre</button>${linkBtn('inara', 'Inara')}${linkBtn('spansh', 'Spansh')}${linkBtn('edsm', 'EDSM')}
      </div>
      <span class="eb cyan" style="min-height:14px">${esc(nb)}</span>
    </section>`;
  const t = s.fsdTarget;
  const tScoop = t.starClass ? /^[KGBFOAM](_|$)/.test(t.starClass) : null;
  const targetCard = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Objetivo de salto</span>
      ${t.name ? `<div style="display:flex;align-items:center;gap:14px">
          <span class="starc ${tScoop === false ? 'no' : tScoop == null ? 'unk' : ''}" style="width:40px;height:40px;border-radius:20px;font-size:14px">${esc(or(t.starClass, '?')).slice(0, 3)}</span>
          <span style="display:flex;flex-direction:column;min-width:0"><span class="ti nowrap" style="font-size:22px">${esc(t.name)}</span><span class="eb ${tScoop === false ? 'amber' : tScoop ? 'cyan' : 'dim'}">${tScoop == null ? 'Estrella desconocida' : tScoop ? 'Combustible recogible' : 'Combustible no recogible'}${t.remainingJumps != null ? ` · quedan ${t.remainingJumps} saltos` : ''}</span></span>
        </div>` : '<span class="soft" style="font-size:15px">Sin objetivo. Fíjalo en el mapa galáctico o con "Siguiente sistema".</span>'}
    </section>`;
  const searchCard = searchPanel(s);

  let routeBody;
  if (!r.legs.length) {
    routeBody = '<div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:20px;color:var(--soft)">Sin ruta trazada</span><span style="font-size:14px">Traza una en el mapa galáctico y aparecerá aquí.</span></div>';
  } else {
    if (ui.navRouteKey !== r.destination + r.legs.length) { ui.navRouteKey = r.destination + r.legs.length; ui.navPage = 0; }
    const fp = v.fuelPlan;
    // sin recolector: combustible con el que llegas a cada sistema (en lugar de "recogible")
    const after = fp ? new Map(fp.legs.map((x) => [x.index, x.fuelAfter])) : null;
    const fuelCol = (l) => {
      if (after) {
        if (l.here) return `<span class="num soft">${nf(fp.have, 1)} t</span>`;
        const f = after.get(l.index);
        return f == null ? '<span></span>' : f < 0 ? '<span class="eb red">no llegas</span>' : `<span class="num ${f < 2 ? 'yellow' : 'cyan'}">${nf(f, 1)} t</span>`;
      }
      return `<span class="eb" style="color:${l.scoopable === false ? 'var(--amber)' : l.scoopable ? 'var(--cyan)' : 'var(--dim)'}">${l.scoopable === false ? 'No recogible' : l.scoopable ? 'Recogible' : 'Desconocida'}</span>`;
    };
    const per = fitN('nav', fp && !fp.ok ? 10 : NAV_PAGE);
    const pages = Math.ceil(r.legs.length / per);
    ui.navPage = Math.min(ui.navPage || 0, pages - 1);
    let acc = 0; const cum = r.legs.map((l) => { acc += l.here ? 0 : (l.distance || 0); return acc; });
    const rows = r.legs.slice(ui.navPage * per, (ui.navPage + 1) * per).map((l) => {
      const next = l.index === 1 && r.legs[0].here;
      const short = fp && fp.shortAt != null && l.index >= fp.shortAt;
      const mark = l.here ? 'border-left:3px solid var(--amber);border-color:#8a5a1e' : next ? 'border-left:3px solid var(--cyan);border-color:var(--cyandim)' : '';
      return `<div class="in row" style="grid-template-columns:52px 44px minmax(0,1fr) 150px 110px 120px;height:44px;${mark}${short ? 'background:rgba(255,75,75,.08);' : ''}">
        <span class="num" style="padding-left:12px;color:${l.here ? 'var(--amber)' : next ? 'var(--cyan)' : 'var(--eb)'}">${String(l.index).padStart(2, '0')}</span>
        <span class="starc ${l.scoopable === false ? 'no' : l.scoopable == null ? 'unk' : ''}">${esc(or(l.starClass, '?')).slice(0, 3)}</span>
        <span class="va nowrap" style="font-size:17px">${esc(l.system)}${l.here ? ' <span class="eb amber" style="font-size:10px">aquí</span>' : next ? ' <span class="eb cyan" style="font-size:10px">siguiente</span>' : ''}${fp && fp.shortAt === l.index ? ' <span class="eb red" style="font-size:10px">sin combustible</span>' : ''}${fp && !fp.ok && ui.fuelStops[l.system] ? ' <span class="eb yellow" style="font-size:10px">⛽ repostar</span>' : ''}${routeLiveBadge(l.system)}</span>
        ${fuelCol(l)}
        <span class="num" style="text-align:right">${l.here ? '—' : `${nf(l.distance, 2)} al`}</span>
        <span class="num soft" style="text-align:right;padding-right:14px">${nf(cum[l.index], 1)} al</span></div>`;
    }).join('');
    const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-pager="nav" data-d="-1" ${ui.navPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.navPage + 1}/${pages}</span><button type="button" class="pg" data-pager="nav" data-d="1" ${ui.navPage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
    const noScoop = r.legs.filter((l) => !l.here && l.scoopable === false).length;
    routeBody = `
      <div class="in" style="padding:12px 14px 6px;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="eb amber">${esc(routeProgressText(r))}</span><span class="eb dim">Combustible: <span class="cyan">●</span> recogible · <span class="amber">●</span> no recogible</span></div>
        ${routeGraph(r, 920, true)}
      </div>
      ${fp && !fp.ok ? fuelBlock(s, v) : ''}
      <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) minmax(0,2fr);gap:8px">
        ${stat('Saltos', nf(r.jumps))}${stat('Distancia', `${nf(r.distance, 1)} al`)}${stat('No recogibles', nf(noScoop), noScoop ? 'amber' : 'cyan')}${statName('Destino', r.destination, 21)}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span class="eb dim" style="display:grid;grid-template-columns:52px 44px minmax(0,1fr) 150px;width:calc(100% - 330px)"><span style="padding-left:12px">#</span><span>Estr.</span><span>Sistema</span><span>${fp ? 'Combustible al llegar' : ''}</span></span>${pager}
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${rows}</div>
      <span class="note" style="margin-top:auto">Desde NavRoute.json · salto y distancia acumulada · cian = combustible recogible, ámbar = no recogible</span>`;
  }

  return `
  <div style="display:grid;grid-template-columns:600px minmax(0,1fr);gap:12px;min-height:0">
    <div style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">${sysCard}${targetCard}${searchCard}</div>
    <section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;gap:8px;align-items:center">
        <button type="button" class="tab ${ui.navTab === 'route' ? 'on' : ''}" data-navtab="route">Ruta trazada</button>
        ${ui.sel ? `<button type="button" class="tab ${ui.navTab === 'system' ? 'on' : ''}" data-navtab="system"><span class="nowrap" style="max-width:420px;display:inline-block;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom">${esc(ui.sel.name)}</span></button>` : ''}
        <span style="margin-left:auto">${plotLine()}</span>
      </div>
      ${ui.navTab === 'system' && ui.sel ? systemDetail(s) : routeBody}
    </section>
  </div>`;
}

/* ---------- buscador (Spansh) y ficha de sistema ---------- */
const distTo = (a, b) => (a && b ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) : null);
const ls = (d) => (d == null ? '—' : d >= 100000 ? `${nf(d / 1000, 0)} mil ls` : `${nf(d, 0)} ls`);

function searchPanel(s) {
  const q = ui.search;
  const here = s.location.starPos;
  let list;
  if (q.error) list = `<div class="empty"><span class="red">${esc(q.error)}</span></div>`;
  else if (q.q.trim().length < 3) list = '<div class="empty" style="font-size:14px">Escribe al menos 3 letras del nombre del sistema.</div>';
  else if (q.loading && !q.results.length) list = '<div class="empty">Buscando en Spansh…</div>';
  else if (!q.results.length) list = '<div class="empty">Sin resultados.</div>';
  else {
    list = q.results.map((r, i) => {
      const d = distTo(here, r.pos);
      const on = ui.sel && ui.sel.name.toLowerCase() === r.name.toLowerCase();
      return `<button type="button" class="pick ${on ? 'on' : ''}" data-pick="${i}"><span class="nowrap">${esc(r.name)}</span><span class="num soft">${d != null ? `${nf(d, d < 100 ? 2 : 1)} al` : ''}</span></button>`;
    }).join('');
  }
  return `
    <section class="pn card" style="flex:1;min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Buscar sistema</span><span class="eb dim">Spansh</span></div>
      <input id="nav-search" class="search" type="text" spellcheck="false" autocomplete="off" placeholder="Nombre del sistema…" value="${esc(q.q)}">
      <div style="display:flex;flex-direction:column;gap:4px;min-height:0;overflow:hidden">${list}</div>
    </section>`;
}

const PLOT_ERRORS = {
  cancelled: 'Cancelado', 'not-confirmed': 'El juego no confirmó la ruta (revisa el mapa)', 'focus-lost': 'El juego perdió el foco: detenido',
  'focus-failed': 'No he podido traer el juego al frente', 'game-not-running': 'El juego no está abierto', 'no-key': 'Faltan teclas (mira Controles en el Puente)',
  'plot-busy': 'Ya se está trazando una ruta', timeout: 'El ayudante de teclas no responde',
};

/** Pestañas de construcciones: primero las que están en curso, luego las terminadas o fallidas; la elegida siempre se ve. */
function depotTabs(depots, sel) {
  const done = (x) => x.complete || x.failed || (x.progress || 0) >= 1;
  const list = [...depots.filter((x) => !done(x)), ...depots.filter(done)];
  const shown = list.slice(0, 6);
  if (sel && !shown.includes(sel)) shown[shown.length - 1] = sel;
  return shown;
}

/** Construcción de colonización tuya con ese nombre (para saber qué se construye: Dodec, asentamiento…). */
function depotByName(name) {
  const n = String(siteName(name) || '').toLowerCase().trim();
  const D = ui.snap && ui.snap.view.col && ui.snap.view.col.depots;
  return n && D ? D.find((d) => String(siteName(d.name) || '').toLowerCase().trim() === n) || null : null;
}
/**
 * Icono de una estación. Las que están en construcción llevan el icono de lo que se construye (si es tuya y se
 * puede deducir) en color ámbar con borde discontinuo, para distinguirlas de las terminadas.
 */
/** Nota bajo el nombre de una estación: obra parada, tipo sin confirmar o visto en el juego. */
function stNote(st) {
  if (st.staleSince) return ` · sin datos desde ${esc(st.staleSince.slice(5, 7))}/${esc(st.staleSince.slice(0, 4))}`;
  if (st.guess && !st.live) return ' · sin confirmar';
  return '';
}
function stTip(st) {
  const t = st.staleSince ? `Sigue en obras en el juego (lleva el prefijo «Construction Site»), pero Spansh no tiene datos desde el ${st.staleSince}: obra parada o abandonada, o nadie con EDMC ha pasado por allí.`
    : st.guess && !st.live ? `Spansh no sabe el tipo exacto${st.body ? ` (está en ${st.body})` : ''}. Se confirma en cuanto tú o alguien con EDMC atraque o se acerque.`
    : st.live ? 'Corregido con lo que ha visto el juego (tu diario o EDDN).' : '';
  return t ? ` title="${esc(t)}"` : '';
}

function stationImg(icon, opts, size) {
  let building = /^Construcción|ConstructionDepot|Construction/i.test(`${opts.label || ''} ${opts.type || ''} ${opts.name || ''}`);
  let title = opts.label || '';
  if (building) {
    const d = depotByName(opts.name);
    if (d && d.build) icon = d.build.icon;
    // terminada en el juego aunque Spansh aún la tenga como construcción
    if (d && (d.complete || (d.progress || 0) >= 1)) { building = false; title = d.build ? d.build.name : title; } else title = d && d.build ? `En construcción: ${d.build.name}` : 'En construcción';
  }
  else {
    // terminada y tuya: el icono de lo que se construyó (Spansh aún no sabe el tipo exacto)
    const d = /^(Estación (de superficie|orbital)|Asentamiento)$/.test(opts.label || '') ? depotByName(opts.name) : null;
    if (d && d.build) { icon = d.build.icon; title = d.build.name; }
  }
  if (!icon) return '';
  return `<img src="icons/${icon}.png" alt="" class="stimg${building ? ' building' : ''}" title="${esc(title)}" style="width:${size}px;height:${size}px;object-fit:contain">`;
}

/** Botones «Ruta» (traza la ruta a ese sistema y deja la estación como destino final) y «Copiar» (el sistema). */
function trRowBtns(x, extra) {
  const here = ui.snap && clean(ui.snap.state.location.system || '').toLowerCase() === String(x.system || '').toLowerCase();
  const dis = here || (ui.plot && ui.plot.running) || !plotReady();
  const tip = here ? 'Ya estás en ese sistema' : !plotReady() ? 'Tienes que asignar en el juego las teclas para trazar ruta: mira Teclas pendientes en Ajustes' : `Trazar ruta a ${x.system}`;
  const d = (k, val) => (val != null && val !== '' ? ` data-${k}="${esc(String(val))}"` : '');
  return `<span style="display:flex;gap:4px"><button type="button" class="tab small" data-trplot="1"${d('sys', x.system)}${d('st', x.station)}${d('dist', x.distance)}${d('ls', x.ls)}${d('pad', x.pad)}${d('price', extra && extra.price)}${d('supply', extra && extra.supply)}${d('comm', extra && extra.comm)}${d('action', extra && extra.action)}${d('label', extra && extra.label)} ${dis ? 'disabled' : ''} title="${esc(tip)}">${here ? 'Aquí' : 'Ruta'}</button><button type="button" class="tab small" data-copy="1" data-name="${esc(x.system)}" title="Copiar el sistema">Copiar</button></span>`;
}

function plotLine() {
  const p = ui.plot;
  if (!p) return '';
  if (p.running) return `<span style="display:flex;align-items:center;gap:10px"><span class="eb yellow">Trazando · ${esc(p.text || '')}</span><button type="button" class="pg" data-plotcancel="1" style="width:auto;padding:0 10px;font-family:Rajdhani;font-size:12px;font-weight:700;letter-spacing:.08em">CANCELAR</button></span>`;
  if (Date.now() - (p.at || 0) > 8000) return '';
  return p.ok ? `<span class="eb cyan">Ruta trazada a ${esc(p.target)}</span>` : `<span class="eb red">No trazada: ${esc(PLOT_ERRORS[p.error] || p.error)}</span>`;
}

function plotReady() {
  const c = ui.controls && ui.controls.check;
  const g = c && c.groups.find((x) => x.name === 'Trazar ruta');
  return g ? g.ready === g.total : false;
}

function systemDetail(s) {
  const sel = ui.sel;
  if (sel.loading) return '<div class="empty" style="font-size:18px">Consultando Spansh…</div>';
  if (sel.error) return `<div class="empty" style="flex-direction:column;gap:6px"><span class="red">${esc(sel.error)}</span><span style="font-size:14px">Reintenta en unos segundos.</span></div>`;
  const y = sel.system;
  const isHere = s.location.system && sel.name.toLowerCase() === s.location.system.toLowerCase();
  const missing = !plotReady() && ui.controls && ui.controls.check ? ui.controls.check.problems.filter((p) => p.groups.includes('Trazar ruta')).map((p) => p.label) : [];
  const head = (extra) => `${missing.length ? `<div class="in" style="padding:8px 12px;border-color:#5a4524"><span class="eb yellow">Trazar ruta desactivado · falta tecla de teclado para: ${esc(missing.join(', '))} (Opciones › Controles)</span></div>` : ''}
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px">
      <div style="display:flex;flex-direction:column;gap:4px;min-width:0">
        <span class="ti nowrap" style="font-size:28px">${esc(sel.name)}</span>
        ${extra}
      </div>
      <div style="display:flex;gap:8px;flex:none">
        <button type="button" class="nav-btn" style="width:120px" data-copy="1" data-name="${esc(sel.name)}">Copiar</button>
        <button type="button" class="nav-btn" style="width:100px" data-link="inara" data-name="${esc(sel.name)}">Inara</button>
        <button type="button" class="nav-btn" style="width:100px" data-link="spansh" data-name="${esc(sel.name)}" data-address="${esc(y && y.id64)}">Spansh</button>
        <button type="button" class="plot-btn" data-plot="1" ${isHere || (ui.plot && ui.plot.running) || !plotReady() ? 'disabled' : ''} title="${isHere ? 'Ya estás en este sistema' : !plotReady() ? 'Faltan teclas para trazar ruta: mira Controles en el Puente de mando' : 'Abre el mapa galáctico y traza la ruta'}">Trazar ruta</button>
      </div>
    </div>`;
  if (!y) return `${head('<span class="eb yellow">Spansh no conoce este sistema</span>')}<div class="empty" style="font-size:14px">Puedes trazar la ruta igualmente si el nombre es exacto.</div>`;

  const d = y.distance != null ? y.distance : distTo(s.location.starPos, y.pos);
  const scoop = y.starClass ? /^[KGBFOAM](_|$)/.test(y.starClass) : null;
  const pp = y.powers.length ? `${y.powers.map(esc).join(', ')} · ${tr(y.powerState)}` : tr(y.powerState) || '—';
  const conflict = y.conflict.length ? ` · ${y.conflict.map((c) => `${esc(c.power)} ${nf(c.progress * 100, 1)} %`).join(', ')}` : '';
  const upd = y.updatedAt ? `Spansh · actualizado ${String(y.updatedAt).slice(0, 10)}` : 'Spansh';
  const extra = `<span class="eb">${d != null ? `A ${nf(d, d < 100 ? 2 : 1)} al de ti` : 'Distancia desconocida'}${y.needsPermit ? ' · <span class="red">requiere permiso</span>' : ''} · ${esc(upd)}</span>`;

  const stats = `
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
      ${stat('Estrella', or(y.starClass), scoop === false ? 'amber' : scoop ? 'cyan' : '')}${stat('Combustible', scoop == null ? '—' : scoop ? 'Recogible' : 'No recogible', scoop === false ? 'amber' : scoop ? 'cyan' : 'dim')}${stat('Población', nf(y.population))}${stat('Seguridad', tr(y.security))}
      ${stat('Alianza', tr(y.allegiance))}${stat('Gobierno', tr(y.government))}${stat('Economía', tr(y.economy))}${stat('Economía 2.ª', tr(y.secondEconomy))}
    </div>
    <div class="in" style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:12px"><span class="eb">Powerplay</span><span class="amber nowrap" style="font-size:16px">${pp}${conflict}</span></div>`;

  const tabs = [['stations', `Estaciones · ${ui.sysKinds.length || ui.sysLarge ? `${y.stations.filter((st) => (!ui.sysKinds.length || ui.sysKinds.includes(st.label)) && (!ui.sysLarge || st.pad === 'L')).length}/` : ''}${y.stations.length}`], ['factions', `Facciones · ${y.factions.length}`], ['bodies', `Cuerpos · ${y.bodyCount}`]];
  const { bar, shown, filtering } = stationFilter(y.stations, 'sys');
  const filterBar = ui.sysTab === 'stations' && y.stations.length > 1 ? bar : '';
  const per = fitN(`sys_${ui.sysTab}`, { stations: 7, factions: 9, bodies: 11 }[ui.sysTab], '[data-pager="sys"]');
  const items = ui.sysTab === 'stations' ? shown : ui.sysTab === 'factions' ? y.factions : y.bodies;
  const pages = Math.max(1, Math.ceil(items.length / per));
  ui.sysPage = Math.min(ui.sysPage, pages - 1);
  const slice = items.slice(ui.sysPage * per, (ui.sysPage + 1) * per);
  let rows;
  if (!items.length) rows = `<div class="empty">${ui.sysTab === 'stations' ? (filtering ? 'Ninguna estación con este filtro.' : 'Sin estaciones conocidas.') : ui.sysTab === 'factions' ? 'Sin facciones (sistema sin poblar).' : 'Sin cuerpos registrados.'}</div>`;
  else if (ui.sysTab === 'stations') {
    rows = slice.map((st) => {
      const sv = st.services;
      const chip = (on, t) => (on ? `<span class="svc">${t}</span>` : '');
      return `<div class="in row" style="grid-template-columns:64px minmax(0,1fr) 64px 110px 250px;height:64px">
        <span style="display:flex;justify-content:center">${stationImg(st.icon, { label: st.label, type: st.type, name: st.name }, 48) || '<span class="starc unk">?</span>'}</span>
        <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:17px">${esc(siteName(st.name))}</span><span class="eb nowrap" style="font-size:10px"${stTip(st)}>${esc(st.label)}${stNote(st)}${st.faction ? ` · ${esc(st.faction)}` : ''}</span></span>
        <span class="pad pad-${st.pad || 'x'}">${st.pad || '?'}</span>
        <span class="num" style="text-align:right">${ls(st.distance)}</span>
        <span style="display:flex;gap:4px;justify-content:flex-end;padding-right:10px;flex-wrap:nowrap">${chip(sv.market, 'Mercado')}${chip(sv.shipyard, 'Astillero')}${chip(sv.outfitting, 'Equipam.')}</span>
      </div>`;
    }).join('');
  } else if (ui.sysTab === 'factions') {
    rows = slice.map((f) => `<div class="in row" style="grid-template-columns:minmax(0,1fr) 220px 150px 200px;height:52px;${f.controlling ? 'border-left:3px solid var(--amber)' : ''}">
        <span style="display:flex;flex-direction:column;min-width:0;padding-left:12px"><span class="va nowrap" style="font-size:16px">${esc(f.name)}</span><span class="eb" style="font-size:10px">${f.controlling ? '<span class="amber">Controla el sistema</span> · ' : ''}${esc(tr(f.allegiance))}</span></span>
        <span style="display:flex;align-items:center;gap:8px"><span class="bar" style="flex:1;height:8px"><span style="width:${(f.influence || 0) * 100}%;background:${f.controlling ? 'var(--amber)' : '#2a7fa3'}"></span></span><span class="num" style="width:62px;text-align:right">${nf((f.influence || 0) * 100, 1)} %</span></span>
        <span class="soft" style="text-align:right">${esc(tr(f.state))}</span>
        <span class="soft nowrap" style="text-align:right;padding-right:12px">${esc(tr(f.government))}</span>
      </div>`).join('');
  } else {
    const short = (n) => (n.toLowerCase().startsWith(y.name.toLowerCase()) ? n.slice(y.name.length).trim() || n : n);
    rows = slice.map((b) => `<div class="in row" style="grid-template-columns:minmax(0,1fr) 300px 130px;height:40px">
        <span class="va nowrap" style="font-size:16px;padding-left:12px">${b.mainStar ? '★ ' : ''}${esc(short(b.name) || b.name)}</span>
        <span class="soft nowrap">${esc(tr(b.subtype || b.type) || '—')}</span>
        <span class="num" style="text-align:right;padding-right:12px">${ls(b.distance)}</span>
      </div>`).join('');
  }
  const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-pager="sys" data-d="-1" ${ui.sysPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.sysPage + 1}/${pages}</span><button type="button" class="pg" data-pager="sys" data-d="1" ${ui.sysPage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  return `${head(extra)}${stats}
    <div style="display:flex;gap:8px;align-items:center">${tabs.map(([k, t]) => `<button type="button" class="tab small ${ui.sysTab === k ? 'on' : ''}" data-systab="${k}">${t}</button>`).join('')}<span style="margin-left:auto">${pager}</span></div>${filterBar}
    <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${rows}</div>`;
}

/* ---------- Colonización ---------- */
const COL_PAGE = 14;

function screenColonizacion(s, v) {
  if (ui.colMode === 'plan' || (!v.col.depots.length && ui.colMode !== 'obras')) return screenColPlan(s, v);
  return screenColObras(s, v);
}

/* ---------- Colonización: planificar una construcción ---------- */
const PLAN_PAGE = 11;
const LOC_ES = { orbital: 'Orbital', surface: 'Superficie' };
function screenColPlan(s, v) {
  const c = v.col;
  if (!ui.colCosts && window.edbubble && window.edbubble.colCosts) { ui.colCosts = 'loading'; window.edbubble.colCosts().then((r) => { ui.colCosts = r; render(); }).catch(() => { ui.colCosts = null; }); }
  const all = Array.isArray(ui.colCosts) ? ui.colCosts : [];
  const list = all.filter((b) => ui.planLoc === 'all' || b.location === ui.planLoc);
  const _pg_plan = fitN('plan', PLAN_PAGE); const pages = Math.max(1, Math.ceil(list.length / _pg_plan));
  ui.planPage = Math.min(ui.planPage, pages - 1);
  const cap = c.capacity || 0;
  const sel = list.find((b) => b.key === ui.planSel) || list[0];
  const head = `<section class="pn card" style="gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
        <span style="display:flex;flex-direction:column;gap:2px"><span class="ti" style="font-size:20px">Planificar una construcción</span><span class="eb dim">Mercancías de referencia por tipo · el juego puede pedir algo más o algo menos, y el puerto primario cuesta más</span></span>
        <span style="display:flex;gap:8px;align-items:center">${[['all', 'Todas'], ['orbital', 'Orbitales'], ['surface', 'Superficie']].map(([k, t]) => `<button type="button" class="tab small ${ui.planLoc === k ? 'on' : ''}" data-planloc="${k}">${t}</button>`).join('')}
        ${c.depots.length ? '<button type="button" class="tab small" data-colmode="obras">‹ Mis construcciones</button>' : ''}</span>
      </div>
    </section>`;
  const rows = list.slice(ui.planPage * _pg_plan, (ui.planPage + 1) * _pg_plan).map((b) => `<button type="button" class="in plan-row ${sel && b.key === sel.key ? 'sel' : ''}" data-plansel="${esc(b.key)}">
      <span style="display:flex;flex-direction:column;min-width:0;text-align:left"><span class="va nowrap" style="font-size:16px">${esc(b.name)}</span><span class="eb dim" style="font-size:10px">${esc(LOC_ES[b.location] || b.location)} · nivel ${b.tier}</span></span>
      <span class="num soft" style="text-align:right">${nf(b.total)} t</span>
      <span class="num cyan" style="text-align:right">${cap ? `≈ ${nf(Math.ceil(b.total / cap))}` : '—'}</span>
    </button>`).join('') || `<div class="empty">${ui.colCosts === 'loading' ? 'Cargando…' : 'Sin datos de costes.'}</div>`;
  const listCard = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div class="plan-row head"><span class="eb">Tipo</span><span class="eb" style="text-align:right">Total</span><span class="eb" style="text-align:right">Viajes${cap ? ` (${nf(cap)} t)` : ''}</span></div>
      <div style="display:flex;flex-direction:column;gap:4px">${rows}</div>
      <span style="display:flex;justify-content:space-between;align-items:center;margin-top:auto"><span class="eb dim" style="font-size:10px">Datos: Raven Colonial / SrvSurvey (GPLv3)</span>${pager2('plan', ui.planPage, pages)}</span>
    </section>`;
  let detail = '<div class="empty">Elige un tipo de construcción.</div>';
  if (sel) {
    const max = Math.max(1, ...sel.cargo.map((x) => x.t));
    detail = `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><span style="display:flex;flex-direction:column;gap:2px;min-width:0"><span class="ti" style="font-size:22px">${esc(sel.name)}</span><span class="eb dim">${esc(sel.en)} · ${esc(LOC_ES[sel.location] || sel.location)} · nivel ${sel.tier}</span></span></div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Total', `${nf(sel.total)} t`, 'amber')}${stat('Mercancías', nf(sel.cargo.length))}${stat(`Viajes${cap ? ` (${nf(cap)} t)` : ''}`, cap ? `≈ ${nf(Math.ceil(sel.total / cap))}` : '—', 'cyan')}</div>
      <div style="display:flex;flex-direction:column;gap:3px">${sel.cargo.map((x) => `<div class="plan-cargo"><span class="nowrap">${esc(x.name)}</span><span class="bar" style="height:6px"><span style="width:${(x.t / max) * 100}%;background:var(--amber)"></span></span><span class="num" style="text-align:right">${nf(x.t)} t</span></div>`).join('')}</div>`;
  }
  return `<div style="display:flex;flex-direction:column;gap:12px;min-height:0;height:100%">${head}
    <div style="flex:1;display:grid;grid-template-columns:minmax(0,1fr) 560px;gap:12px;min-height:0">${listCard}<section class="pn card" style="min-height:0;overflow:hidden">${detail}</section></div></div>`;
}

function screenColObras(s, v) {
  const c = v.col;
  if (!c.depots.length) {
    return `<section class="pn card"><span class="ti" style="font-size:16px">Colonización</span>
      <div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:22px;color:var(--soft)">Sin construcciones todavía</span><span style="font-size:15px">Atraca en una construcción (orbital o de superficie) y aquí aparecerán sus materiales, lo que falta y los viajes.</span></div></section>`;
  }
  if (!ui.colDepot || !c.depots.find((d) => d.marketId === ui.colDepot)) ui.colDepot = c.current && c.depots.find((d) => d.marketId === c.current) ? c.current : c.depots[0].marketId;
  const d = c.depots.find((x) => x.marketId === ui.colDepot);
  const typeLabel = STATION_TYPES[d.type] || (d.type ? d.type : 'Construcción');
  const tabs = `<div style="display:flex;gap:8px;flex-wrap:nowrap;overflow:hidden;align-items:center">${c.depots.length > 1 ? depotTabs(c.depots, d).map((x) => `<button type="button" class="tab small ${x.marketId === d.marketId ? 'on' : ''}" data-depot="${esc(x.marketId)}"><span class="nowrap" style="max-width:260px;display:inline-block;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom">${esc(siteName(x.name) || x.marketId)}</span> · ${pct(x.progress, 0)}</button>`).join('') : ''}</div>`;
  const shipCap = c.capacity;
  const depotHere = !!(d.system && s.location.system && clean(d.system).toLowerCase() === clean(s.location.system).toLowerCase());
  const hero = `
    <section class="pn card" style="gap:10px">
      ${tabs}
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:20px;align-items:end">
        <div style="display:flex;gap:16px;align-items:center;min-width:0">
        ${d.build ? `<img src="icons/${d.build.icon}.png" alt="" class="stimg${d.complete ? '' : ' building'}" title="${esc(d.build.name)}" style="width:72px;height:72px;object-fit:contain;flex:none">` : ''}
        <div style="display:flex;flex-direction:column;gap:4px;min-width:0">
          <span class="eb">${esc(typeLabel)}${d.build ? ` · ${esc(d.build.name)}` : ''} · ${esc(clean(d.system) || '—')}${d.complete ? ' · <span class="cyan">Completada</span>' : d.failed ? ' · <span class="red">Fallida</span>' : ''}</span>
          <span class="ti nowrap" style="font-size:34px">${esc(siteName(d.name) || '—')}</span>
          <span class="eb dim">Datos del juego · última visita ${d.at ? `${String(d.at).slice(0, 10)} ${hhmm(d.at)} UTC` : '—'}</span>
        </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">
          <span class="num amber" style="font-size:64px;line-height:1">${nf((d.progress || 0) * 100, 1)}<span style="font-size:30px"> %</span></span>
          ${d.system && !depotHere ? `<button type="button" class="plot-btn" style="width:240px;height:40px" data-depotplot="1" ${(ui.plot && ui.plot.running) || !plotReady() ? 'disabled' : ''} title="${!plotReady() ? 'Tienes que asignar en el juego las teclas para trazar ruta: mira Teclas pendientes en Ajustes' : `Trazar ruta a ${esc(clean(d.system))}`}">Trazar ruta de vuelta</button>` : ''}
        </div>
      </div>
      ${d.system && !depotHere ? plotLine() : ''}
      <span class="bar" style="height:14px"><span style="width:${(d.progress || 0) * 100}%;background:var(--amber)"></span></span>
      <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px">
        ${stat('Faltan', `${nf(d.remaining)} t`, 'amber')}${stat('Entregado', `${nf(d.provided)} t`)}${stat('Total', `${nf(d.required)} t`)}${stat('Materiales completos', `${d.done} / ${d.resources.length}`)}${stat(`Viajes${shipCap ? ` (${nf(shipCap)} t)` : ''}`, d.trips != null ? `≈ ${nf(d.trips)}` : '—', 'cyan')}
      </div>
    </section>`;

  const _pg_col = fitN('col', COL_PAGE); const pages = Math.max(1, Math.ceil(d.resources.length / _pg_col));
  ui.colPage = Math.min(ui.colPage || 0, pages - 1);
  const rows = d.resources.slice(ui.colPage * _pg_col, (ui.colPage + 1) * _pg_col).map((r) => {
    const done = r.remaining === 0;
    const carry = r.aboard > 0 && !done;
    const sel = ui.colSel === r.key;
    return `<div class="in row mat" data-mat="${esc(r.key)}" style="grid-template-columns:minmax(0,1fr) 110px 110px 120px 200px 110px 90px;height:40px;${done ? 'opacity:.45;' : ''}${sel ? 'border-color:var(--amber);box-shadow:0 0 0 1px var(--amber) inset;' : carry ? 'border-left:3px solid var(--cyan);border-color:var(--cyandim)' : ''}">
      <span class="va nowrap" style="font-size:16px;padding-left:12px">${esc(r.name)}${carry ? ' <span class="eb cyan" style="font-size:10px">a bordo</span>' : ''}</span>
      <span class="num soft" style="text-align:right">${nf(r.required)}</span>
      <span class="num soft" style="text-align:right">${nf(r.provided)}</span>
      <span class="num ${done ? 'cyan' : 'amber'}" style="text-align:right">${done ? '✓' : nf(r.remaining)}</span>
      <span style="display:flex;align-items:center;gap:8px;padding-left:16px"><span class="bar" style="flex:1;height:8px"><span style="width:${Math.min(1, r.ratio) * 100}%;background:${done ? 'var(--cyandim)' : 'var(--amber)'}"></span></span><span class="num soft" style="width:52px;text-align:right;font-size:13px">${nf(r.ratio * 100, 0)} %</span></span>
      <span class="num ${carry ? 'cyan' : 'dim'}" style="text-align:right">${r.aboard ? nf(r.aboard) : '—'}</span>
      <span class="num soft" style="text-align:right;padding-right:12px">${done ? '' : r.trips != null ? nf(r.trips) : '—'}</span>
    </div>`;
  }).join('');
  const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-pager="col" data-d="-1" ${ui.colPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.colPage + 1}/${pages}</span><button type="button" class="pg" data-pager="col" data-d="1" ${ui.colPage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  const table = `
    <section class="pn card" style="flex:1;min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Materiales</span><span class="eb dim">Pulsa un material para ver dónde comprarlo</span>${pager}</div>
      <div class="eb dim" style="display:grid;grid-template-columns:minmax(0,1fr) 110px 110px 120px 200px 110px 90px;font-size:10px">
        <span style="padding-left:12px">Material</span><span style="text-align:right">Pedido</span><span style="text-align:right">Entregado</span><span style="text-align:right">Faltan (t)</span><span style="padding-left:16px">Progreso</span><span style="text-align:right">A bordo</span><span style="text-align:right;padding-right:12px">Viajes</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${rows}</div>
    </section>`;

  const useful = c.cargo.filter((i) => i.useful);
  const other = c.cargo.filter((i) => !i.useful);
  const usefulT = useful.reduce((a, i) => a + i.count, 0);
  const cargoRows = c.cargo.length
    ? [...useful, ...other].slice(0, 16).map((i) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid var(--inline)">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="nowrap" style="font-size:15px">${esc(i.name)}</span><span class="eb ${i.useful ? 'cyan' : 'dim'}" style="font-size:10px">${i.useful ? 'La construcción lo necesita' : 'No lo pide esta construcción'}${i.stolen ? ' · <span class="red">robada</span>' : ''}</span></span>
        <span class="num ${i.useful ? 'cyan' : 'soft'}">${nf(i.count)} t</span></div>`).join('')
    : '<div class="empty">Bodega vacía.</div>';
  const cargoCard = `
    <div style="display:flex;flex-direction:column;gap:10px;min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="eb">Bodega</span><span class="num soft">${nf(c.cargoCount)} / ${nf(c.capacity)} t</span></div>
      ${c.cargo.length ? `<span class="eb ${usefulT ? 'cyan' : 'dim'}">${usefulT ? `${nf(usefulT)} t útiles para la construcción` : 'Nada de lo que llevas lo pide la construcción actual'}</span>` : ''}
      <div style="display:flex;flex-direction:column;min-height:0">${cargoRows}</div>
    </div>`;
  const contrib = c.contributions.slice(0, 18).map((x) => `<div style="display:grid;grid-template-columns:52px minmax(0,1fr) 90px;gap:8px;align-items:baseline;font-size:14px">
      <span class="num dim">${hhmm(x.at)}</span><span class="nowrap">${esc(x.items.map((i) => i.name).join(', '))} <span class="soft">· ${esc(siteName(x.depot) || '')}</span></span><span class="num cyan" style="text-align:right">${nf(x.total)} t</span></div>`).join('');
  const sessionCard = `
    <div style="display:flex;flex-direction:column;gap:10px;min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="eb">Entregas de la sesión</span><span class="eb">Sesión · <span class="num cyan" style="font-size:16px;letter-spacing:0">${nf(s.session.deliveredToConstruction)} t</span></span></div>
      <div style="display:flex;flex-direction:column;gap:8px;min-height:0">${contrib || '<div class="empty">Aún no has entregado nada en esta sesión.</div>'}</div>
    </div>`;

  return `
  <div style="display:grid;grid-template-columns:minmax(0,1fr) 500px;gap:12px;min-height:0">
    <main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">${hero}${table}</main>
    <aside class="pn card" style="min-height:0;min-width:0;overflow:hidden">
      <div style="display:flex;gap:5px">
        ${[['buy', 'Comprar'], ['live', `En vivo${v.live && v.live.colUnseen ? ` · ${v.live.colUnseen}` : ''}`], ['cargo', 'A bordo'], ['log', 'Entregas']].map(([k, t]) => `<button type="button" class="tab small ${ui.colAside === k ? 'on' : ''}" data-colaside="${k}" style="white-space:nowrap;padding:0 9px"${k === 'cargo' ? ` title="${nf(c.cargoCount)} t en la bodega"` : ''}>${t}</button>`).join('')}
        <button type="button" class="tab small" data-colmode="plan" style="margin-left:auto;white-space:nowrap;padding:0 9px" title="Mercancías de referencia por tipo de construcción">Planificar</button>
      </div>
      ${ui.colAside === 'buy' ? buyPanel(s, d, c) : ui.colAside === 'live' ? livePanel(s, d, c, v) : ui.colAside === 'cargo' ? cargoCard : sessionCard}
    </aside>
  </div>`;
}


/* ---------- Datos en vivo (EDDN): sistemas vigilados y ofertas de colonización ---------- */
const SRC_ES = { eddn: 'EDDN', journal: 'tu diario', spansh: 'Spansh' };
function liveStatusText(L) {
  if (!L || !L.enabled) return 'EDDN desactivado (Ajustes)';
  const st = L.status || {};
  if (st.connected) return 'EDDN conectado';
  return st.error ? `EDDN sin conexión · ${st.error}` : 'Conectando a EDDN…';
}
/** «hace 5 min», «hace 3 h»… (acepta milisegundos o fecha ISO) */
function liveAgo(t) {
  const at = typeof t === 'number' ? t : Date.parse(t);
  if (!Number.isFinite(at)) return '—';
  const m = Math.round((Date.now() - at) / 60000);
  return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 48 * 60 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`;
}

function ppWatchBody(s, v) {
  const L = v.live;
  if (!L) return '<div class="empty">Cargando…</div>';
  const addBtns = [];
  if (L.here && !L.hereWatched) addBtns.push(`<button type="button" class="tab small" data-watchadd="${esc(L.here)}" title="Anotar los cambios de BGS y Powerplay de este sistema">+ Vigilar ${esc(L.here)}</button>`);
  if (L.tracked && L.tracked !== L.here && !L.trackedWatched) addBtns.push(`<button type="button" class="tab small" data-watchadd="${esc(L.tracked)}">+ Vigilar ${esc(L.tracked)}</button>`);
  const adds = addBtns.length ? `<span style="display:flex;gap:6px;flex-wrap:nowrap;overflow:hidden">${addBtns.join('')}</span>` : '';
  if (!L.watch.length) {
    return `<div class="empty" style="flex-direction:column;gap:10px;padding:16px 0"><span class="va" style="font-size:19px;color:var(--soft)">Sin sistemas vigilados</span>
      <span style="font-size:14px;max-width:720px;text-align:center;line-height:1.4">Vigila tus sistemas (los de tu colonia o los de tu flota) y la app anotará cada cambio de influencia, estado de las facciones, facción que controla y Powerplay: con lo que envían otros comandantes por EDDN, con tus propios saltos y, para empezar, con los datos de Spansh.</span>${adds}</div>`;
  }
  const per = fitN('watch', 4); const pages = Math.max(1, Math.ceil(L.watch.length / per));
  ui.watchPage = Math.min(ui.watchPage || 0, pages - 1);
  if (!ui.watchSel || !L.watch.some((w) => w.name === ui.watchSel)) ui.watchSel = L.watch[0].name;
  const seen = (L.seen && L.seen.bgs) || 0;
  const rows = L.watch.slice(ui.watchPage * per, (ui.watchPage + 1) * per).map((w) => {
    const on = w.name === ui.watchSel;
    const pp = w.power ? `${esc(w.power)} · ${esc(PP_STATE[w.ppState] || w.ppState || '—')}${w.progress != null ? ` ${nf(w.progress * 100, 1)} %` : ''}` : 'Sin potencia';
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 34px;gap:4px">
      <button type="button" class="pick ${on ? 'on' : ''}" data-watchsel="${esc(w.name)}" style="height:auto;padding:6px 10px;display:flex;flex-direction:column;align-items:stretch;gap:2px;text-align:left">
        <span style="display:flex;justify-content:space-between;gap:8px"><span class="va nowrap" style="font-size:16px">${esc(w.name)}${w.unseen ? ` <span class="eb amber" style="font-size:10px">${w.unseen} nuevo${w.unseen === 1 ? '' : 's'}</span>` : ''}</span><span class="num soft nowrap" style="font-size:12px">${w.dist != null ? `${nf(w.dist, 0)} al` : ''}</span></span>
        <span class="nowrap soft" style="font-size:13px">${w.controlling ? `${esc(w.controlling)}${w.ctrlInf != null ? ` · ${nf(w.ctrlInf * 100, 1)} %` : ''}` : 'Sin datos de facciones todavía'}</span>
        <span style="display:flex;justify-content:space-between;gap:8px"><span class="nowrap" style="font-size:13px">${pp}</span><span class="eb dim nowrap" style="font-size:10px">${w.at ? `${liveAgo(w.at)} · ${SRC_ES[w.src] || w.src}` : 'esperando datos'}</span></span>
      </button>
      <button type="button" class="pg" data-watchdel="${esc(w.name)}" title="Dejar de vigilar ${esc(w.name)}" style="height:auto">×</button>
    </div>`;
  }).join('');
  const W = L.watch.find((w) => w.name === ui.watchSel);
  // cambios del sistema elegido: una línea por fecha y una por cambio
  const lines = [];
  for (const u of W.updates) {
    lines.push({ head: true, text: `${String(u.at || '').slice(8, 10)}/${String(u.at || '').slice(5, 7)} ${hhmm(u.at)} UTC · ${SRC_ES[u.src] || u.src}${u.from === 'spansh' ? ' · frente a Spansh' : ''}`, fresh: u.rx > seen && u.src !== 'spansh' });
    for (const it of u.items) lines.push({ level: it.level, text: it.text });
  }
  const lper = fitN('watchlog', 14); const lpages = Math.max(1, Math.ceil(lines.length / lper));
  ui.watchLogPage = Math.min(ui.watchLogPage || 0, lpages - 1);
  const log = lines.length
    ? lines.slice(ui.watchLogPage * lper, (ui.watchLogPage + 1) * lper).map((x) => (x.head
      ? `<span class="eb ${x.fresh ? 'amber' : 'dim'}" style="font-size:10px;margin-top:4px">${esc(x.text)}${x.fresh ? ' · nuevo' : ''}</span>`
      : `<span class="nowrap ${x.level === 'warn' ? 'yellow' : ''}" style="font-size:14px;padding-left:10px" title="${esc(x.text)}">${esc(x.text)}</span>`)).join('')
    : `<span class="soft" style="font-size:14px;line-height:1.4">Sin cambios todavía. Se anotan cuando alguien salta a ${esc(W.name)} y algo ha cambiado desde el último dato.</span>
       ${W.factions.length ? `<div style="display:flex;flex-direction:column;gap:2px;margin-top:6px">${W.factions.slice(0, 6).map((f) => `<span style="display:grid;grid-template-columns:minmax(0,1fr) 70px 120px;gap:8px;font-size:13px"><span class="nowrap ${f.name === W.controlling ? 'amber' : ''}">${esc(f.name)}</span><span class="num" style="text-align:right">${f.inf != null ? `${nf(f.inf * 100, 1)} %` : '—'}</span><span class="soft nowrap">${esc(tr(f.state))}</span></span>`).join('')}</div>` : ''}`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:14px;min-height:0;flex:1">
      <div style="display:flex;flex-direction:column;gap:6px;min-height:0;min-width:0">
        ${adds}
        ${rows}
        <span style="display:flex;justify-content:flex-end;margin-top:auto">${pager2('watch', ui.watchPage, pages)}</span>
      </div>
      <div class="in" style="display:flex;flex-direction:column;gap:2px;padding:8px 12px;min-height:0;min-width:0;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti nowrap" style="font-size:15px">Cambios · ${esc(W.name)}</span>${pager2('watchlog', ui.watchLogPage, lpages)}</div>
        ${log}
      </div>
    </div>
    <span class="note">Influencia: cambios de medio punto o más. En amarillo, lo que también sale en la cabecera (guerras, elecciones, expansión, retirada, cambio de control, undermining fuerte). Para el progreso de control del sistema seguido, la pestaña Historial ya incluye lo que llega por EDDN.</span>`;
}

function livePanel(s, d, c, v) {
  const L = v.live;
  const head = (sub) => `<div style="display:flex;flex-direction:column;gap:4px"><span class="ti nowrap" style="font-size:22px">En vivo · EDDN</span><span class="eb">${sub}</span></div>`;
  if (!L || !L.enabled) return `${head('Mercados que se actualizan ahora')}<div class="empty" style="flex-direction:column;gap:10px"><span style="font-size:14px">Los datos en vivo están desactivados.</span><button type="button" class="tab small" data-goto="ajustes">Activar en Ajustes</button></div>`;
  const status = liveStatusText(L);
  if (!L.hasOrigin) return `${head(esc(status))}<div class="empty" style="font-size:14px">Aún no sé dónde estás: entra en el juego.</div>`;
  const need = new Map(d.resources.filter((r) => r.remaining > 0).map((r) => [r.key, r]));
  const cap = c.capacity || 0;
  const only = ui.colSel && need.has(ui.colSel) ? ui.colSel : null;
  const list = L.offers.filter((o) => need.has(o.key) && (!ui.liveOnly || !only || o.key === only));
  ui.liveList = list;
  const chips = only ? `<div style="display:flex;gap:6px"><button type="button" class="tab small ${!ui.liveOnly ? 'on' : ''}" data-liveonly="0">Todo lo que falta</button><button type="button" class="tab small ${ui.liveOnly ? 'on' : ''}" data-liveonly="1">Solo ${esc(need.get(only).name)}</button></div>` : '';
  const sub = `Radio ${nf(L.radius)} al · ${esc(status)}`;
  if (!need.size) return `${head(sub)}<div class="empty" style="font-size:14px">A esta construcción no le falta nada.</div>`;
  if (!list.length) {
    return `${head(sub)}${chips}<div class="empty" style="flex-direction:column;gap:8px"><span style="font-size:14px;line-height:1.4;text-align:center">Aún no ha llegado ningún mercado cercano con lo que falta. Aparecen cuando un comandante atraca con EDMC (u otra herramienta) en una estación a menos de ${nf(L.radius)} al y la oferta tiene menos de 3 días.</span><span class="soft" style="font-size:13px">Mientras tanto, la pestaña Comprar busca en Spansh.</span></div>`;
  }
  const per = fitN('live', 6); const pages = Math.max(1, Math.ceil(list.length / per));
  ui.livePage = Math.min(ui.livePage || 0, pages - 1);
  const rows = list.slice(ui.livePage * per, (ui.livePage + 1) * per).map((o) => {
    const i = list.indexOf(o); const r = need.get(o.key);
    const full = o.stock >= Math.min(r.remaining, cap || r.remaining);
    return `<button type="button" class="mkrow ${ui.livePick === i ? 'on' : ''}" data-livepick="${i}">
      <span style="display:flex;justify-content:center">${o.carrier ? '<img src="icons/carrier.png" alt="" style="width:34px;height:34px;object-fit:contain" title="Portanaves">' : ''}</span>
      <span style="display:flex;flex-direction:column;min-width:0;text-align:left">
        <span class="va nowrap" style="font-size:16px">${esc(siteName(o.station) || '—')}${o.fresh ? ' <span class="eb amber" style="font-size:10px">nuevo</span>' : ''}</span>
        <span class="eb nowrap" style="font-size:10px;letter-spacing:.06em;overflow:hidden;text-overflow:ellipsis">${esc(r.name)} · ${nf(o.dist, 1)} al · ${esc(o.system)}</span>
      </span>
      <span style="display:flex;flex-direction:column;align-items:flex-end">
        <span class="num ${full ? 'cyan' : 'yellow'}">${nf(o.stock)} t</span>
        <span class="eb soft" style="font-size:10px;letter-spacing:.04em">${nf(o.buy)} cr</span>
        <span class="eb dim" style="font-size:10px;letter-spacing:.04em">${liveAgo(o.t)}</span>
      </span>
    </button>`;
  }).join('');
  const pick = ui.livePick != null ? list[ui.livePick] : null;
  const here = pick && s.location.system && pick.system.toLowerCase() === String(s.location.system).toLowerCase();
  const action = pick ? `
    <div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:8px;border-color:var(--amber)">
      <span class="nowrap" style="font-size:15px">${esc(siteName(pick.station))} <span class="soft">· ${esc(pick.system)}</span></span>
      <div style="display:flex;gap:8px">
        <button type="button" class="plot-btn" style="flex:1" data-liveplot="${ui.livePick}" ${here || (ui.plot && ui.plot.running) || !plotReady() ? 'disabled' : ''} title="${here ? 'Ya estás en ese sistema' : !plotReady() ? 'Faltan teclas para trazar ruta: mira Teclas pendientes en Ajustes' : 'Trazar ruta hasta ese sistema'}">${here ? 'En este sistema' : 'Trazar ruta'}</button>
        <button type="button" class="nav-btn" style="width:120px" data-copy="1" data-name="${esc(pick.system)}" title="Copia el sistema para pegarlo en el mapa galáctico">Copiar sistema</button>
      </div>
      ${plotLine()}
    </div>` : '<span class="eb dim">Pulsa una estación para trazar la ruta hasta ella.</span>';
  return `${head(sub)}${chips}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="eb dim nowrap">Lo más reciente primero · cian: llena tu bodega o cubre lo que falta</span>${pager2('live', ui.livePage, pages)}</div>
    <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${rows}</div>
    <div style="margin-top:auto">${action}</div>`;
}

/* ---------- Colonización: dónde comprar (Spansh) ---------- */
const LARGE_SHIPS = new Set(['anaconda', 'anacondamkii', 'cutter', 'federation_corvette', 'type9', 'type9_military', 'type7', 'belugaliner', 'panthermkii', 'empire_trader', 'orca', 'explorer_nx']);
const MK_PAGE = 7;
const daysAgo = (iso) => (iso ? Math.floor((Date.now() - Date.parse(iso)) / 86400000) : null);
const ageText = (n) => (n == null ? '—' : n < 1 ? 'hoy' : n === 1 ? 'ayer' : n < 60 ? `hace ${n} d` : `hace ${Math.round(n / 30)} meses`);

function marketQuery(res, c) {
  const large = ui.mkFilter.large != null ? ui.mkFilter.large : LARGE_SHIPS.has(String((ui.snap && ui.snap.state.ship.type) || '').toLowerCase());
  const minSupply = Math.min(res.remaining, c.capacity || res.remaining) || 1;
  // el sistema actual va en la clave: Spansh mide las distancias desde donde estás, y «Optimizado» depende de ellas
  const here = (ui.snap && ui.snap.state.location.system) || '';
  return { commodity: res.name, symbol: res.key, minSupply, largePad: large, key: `${res.key || res.name}|${minSupply}|${large}|${here}` };
}

async function loadMarkets(q) {
  ui.mk = { key: q.key, loading: true, list: [], error: null, page: 0, pick: null };
  render();
  const r = await window.edbubble.markets(q);
  if (ui.mk.key !== q.key) return;
  ui.extOk = r.ok;
  ui.mk = { ...ui.mk, loading: false, list: r.ok ? r.list : [], error: r.ok ? null : r.error, reference: r.reference };
  render();
}

function buyPanel(s, d, c) {
  const res = d.resources.find((r) => r.key === ui.colSel);
  if (!res) return '<div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:18px;color:var(--soft)">Elige un material</span><span style="font-size:14px">Pulsa un material de la tabla y aquí verás las estaciones más cercanas que lo venden, con stock y precio.</span></div>';
  const q = marketQuery(res, c);
  if (ui.mk.key !== q.key && !ui.mk.loading) setTimeout(() => loadMarkets(q), 0);
  const f = ui.mkFilter;
  const large = q.largePad;
  const chip = (k, on, t) => `<button type="button" class="tab small ${on ? 'on' : ''}" data-mkf="${k}">${t}</button>`;
  const smartR = (s.ship.maxJumpRange && s.ship.loadout && s.ship.loadout.UnladenMass && c.capacity)
    ? (s.ship.maxJumpRange * (s.ship.loadout.UnladenMass + Math.min(s.ship.fuelCapacity || 0, 8))) / (s.ship.loadout.UnladenMass + c.capacity + (s.status.fuelMain != null ? s.status.fuelMain : (s.ship.fuelCapacity || 0))) : null;
  const head = `
    <div style="display:flex;flex-direction:column;gap:4px">
      <span class="ti nowrap" style="font-size:22px">${esc(res.name)}</span>
      <span class="eb">${res.remaining ? `Faltan ${nf(res.remaining)} t · stock mínimo ${nf(q.minSupply)} t` : '<span class="cyan">Completado en esta construcción</span>'}</span>
    </div>
    <div style="display:flex;gap:6px">${chip('large', large, 'Plataforma L')}${chip('surface', f.surface, 'Superficie')}${chip('carriers', f.carriers, 'Carriers')}<button type="button" class="tab small ${f.smart ? 'on' : ''}" data-mkf="smart" title="Filtro optimizado&#10;Muestra solo estaciones orbitales (sin superficie ni carriers), en sistemas a los que llegas Y de los que vuelves de un solo salto con la bodega llena${smartR ? ` (tu alcance cargado: ${smartR.toFixed(1)} al)` : ''}.&#10;Las ordena por distancia a la estrella de llegada (Ls) y, si empatan, por precio. La primera es la que menos tardas en alcanzar en supercrucero.">⚡ Optimizado</button></div>`;
  if (ui.mk.loading || ui.mk.key !== q.key) return `${head}<div class="empty">Buscando en Spansh…</div>`;
  if (ui.mk.error) return `${head}<div class="empty"><span class="red">${esc(ui.mk.error)}</span></div>`;
  // Filtro optimizado: solo orbitales a un salto con la bodega llena (ida y vuelta), por Ls y luego por precio
  let list = ui.mk.list.filter((m) => (f.surface || !m.planetary) && (f.carriers || !m.carrier));
  if (f.smart) {
    list = list.filter((m) => !m.planetary && !m.carrier && m.ls != null && (smartR == null || m.distance == null || m.distance <= smartR))
      .sort((a, b) => a.ls - b.ls || (a.price ?? 9e15) - (b.price ?? 9e15));
  }
  ui.mkShown = list;
  if (!list.length) return `${head}<div class="empty" style="font-size:14px">Ninguna estación cercana con ese stock. Prueba a quitar filtros.</div>`;
  const _pg_mk = fitN('mk', MK_PAGE); const pages = Math.ceil(list.length / _pg_mk);
  ui.mk.page = Math.min(ui.mk.page, pages - 1);
  const cap = c.capacity || 0;
  const rows = list.slice(ui.mk.page * _pg_mk, (ui.mk.page + 1) * _pg_mk).map((m) => {
    const i = list.indexOf(m);
    const age = daysAgo(m.updatedAt);
    const on = ui.mk.pick === i;
    return `<button type="button" class="mkrow mkls ${on ? 'on' : ''}" data-mkpick="${i}">
      <span style="display:flex;justify-content:center">${m.icon ? `<img src="icons/${m.icon}.png" alt="" style="width:38px;height:38px;object-fit:contain">` : ''}</span>
      <span style="display:flex;flex-direction:column;min-width:0;text-align:left">
        <span class="va nowrap" style="font-size:16px">${f.smart && i === 0 ? '<span class="eb cyan" style="font-size:10px">★ MEJOR</span> ' : ''}${esc(siteName(m.station))} <span class="pad pad-${m.pad || 'x'}" style="display:inline-flex;width:22px;height:20px;font-size:12px;vertical-align:middle">${m.pad || '?'}</span></span>
        <span class="eb nowrap" style="font-size:10px;letter-spacing:.06em;overflow:hidden;text-overflow:ellipsis">${nf(m.distance, 1)} al · ${esc(m.system)}</span>
      </span>
      <span class="num ${m.ls != null && m.ls >= 5000 ? 'amber' : 'cyan'}" style="text-align:right;font-size:15px"${m.ls != null && m.ls >= 5000 ? ' title="Lejos de la estrella de llegada: varios minutos de supercrucero"' : ''}>${m.ls != null ? `${nf(m.ls, 0)} ls` : '—'}</span>
      <span style="display:flex;flex-direction:column;align-items:flex-end">
        <span class="num ${cap && m.supply >= cap ? 'cyan' : 'yellow'}">${nf(m.supply)} t</span>
        <span class="eb soft" style="font-size:10px;letter-spacing:.04em">${nf(m.price)} cr</span>
        <span class="eb ${age != null && age > 30 ? 'yellow' : 'dim'}" style="font-size:10px;letter-spacing:.04em">${ageText(age)}</span>
      </span>
    </button>`;
  }).join('');
  const pick = ui.mk.pick != null ? list[ui.mk.pick] : null;
  const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-pager="mk" data-d="-1" ${ui.mk.page === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.mk.page + 1}/${pages}</span><button type="button" class="pg" data-pager="mk" data-d="1" ${ui.mk.page >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  const here = s.location.system && pick && pick.system.toLowerCase() === s.location.system.toLowerCase();
  const action = pick ? `
    <div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:8px;border-color:var(--amber)">
      <span class="nowrap" style="font-size:15px">${esc(siteName(pick.station))} <span class="soft">· ${esc(pick.system)}</span></span>
      <div style="display:flex;gap:8px">
        <button type="button" class="plot-btn" style="flex:1" data-mkplot="1" ${here || (ui.plot && ui.plot.running) || !plotReady() ? 'disabled' : ''} title="${here ? 'Ya estás en ese sistema' : !plotReady() ? 'Faltan teclas para trazar ruta: mira Controles en el Puente de mando' : 'Trazar ruta hasta ese sistema'}">${here ? 'En este sistema' : 'Trazar ruta'}</button>
        <button type="button" class="nav-btn" style="width:120px" data-copy="1" data-name="${esc(pick.system)}" title="Copia el sistema para pegarlo en el mapa galáctico">Copiar sistema</button>
      </div>
      ${plotLine()}
    </div>` : '<span class="eb dim">Pulsa una estación para trazar la ruta hasta ella.</span>';
  return `${head}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;min-width:0"><span class="eb dim nowrap" style="min-width:0;overflow:hidden;text-overflow:ellipsis">Spansh · más cercanas a ti</span>${pager}</div>
    <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${rows}</div>
    <div style="margin-top:auto">${action}</div>`;
}

/* ---------- combustible de la ruta (sin recolector) ---------- */
/** Estación para repostar más lejana dentro de lo que alcanzas. */
function bestFuelStop(s, p) {
  const route = s.route || [];
  for (let i = Math.min(p.reachable, route.length - 1); i >= 0; i -= 1) {
    const st = ui.fuelStops[route[i].system];
    if (st) return { system: route[i].system, index: i, ...st };
  }
  const pending = route.slice(0, p.reachable + 1).some((x) => ui.fuelStops[x.system] === undefined);
  return pending ? 'buscando' : null;
}

function fuelBlock(s, v) {
  const p = v.fuelPlan;
  if (!p) {
    if (s.ship.hasFuelScoop === false && s.route.length > 1) return '<span class="eb dim" style="font-size:10px">Combustible: haz un par de saltos con esta nave para calcular su consumo.</span>';
    return '';
  }
  if (p.ok) return `<span class="eb cyan" style="font-size:11px">Sin recolector · combustible suficiente para la ruta (sobran ${nf(p.spare, 1)} t)</span>`;
  const stop = bestFuelStop(s, p);
  const where = stop === 'buscando' ? '<span class="soft">Buscando estaciones con repostaje en la ruta…</span>'
    : stop ? `Reposta en <b>${esc(siteName(stop.name))}</b> · ${esc(stop.system)} · ${nf(stop.ls, 0)} ls${stop.index === 0 ? ' (aquí)' : ` (salto ${stop.index})`}`
    : '<span class="red">Ninguna estación con repostaje en los sistemas a los que llegas: cambia la ruta.</span>';
  const danger = p.jumpsOk <= 1;
  return `<div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:4px;border-color:${danger ? 'var(--red,#ff4b4b)' : '#8a7a1e'}">
      <span class="eb ${danger ? 'red' : 'yellow'}">Sin recolector · no llegas al destino</span>
      <span style="font-size:15px">Combustible para <b>${p.jumpsOk} de ${p.jumpsLeft}</b> saltos (hasta ${esc(p.reachableSystem || '—')}). La ruta pide ≈ ${nf(p.need, 1)} t y tienes ${nf(p.have, 1)} t${p.fitsFullTank === false ? `; no cabe ni con el depósito lleno (${nf(p.capacity, 0)} t)` : ''}.</span>
      <span style="font-size:15px">${where}</span>
    </div>`;
}

/* ---------- coordenadas en planeta y brújula ---------- */
const fmtDist = (m) => (m == null ? '—' : m < 1000 ? `${nf(m, 0)} m` : m < 100000 ? `${nf(m / 1000, 1)} km` : `${nf(m / 1000, 0)} km`);

/** Gravedad (g) del cuerpo: a pie la da Status.json; si no, el escaneo del Journal o Spansh. */
function bodyGravity(s) {
  if (s.status.gravity != null) return Number(s.status.gravity);
  const n = s.status.bodyName || (s.location.approach && s.location.approach.body);
  if (!n) return null;
  const sc = s.bodies && s.bodies[n];
  if (sc && sc.gravity != null) return sc.gravity;
  const sp = ui.bodyInfo[n];
  return sp && sp.gravity != null ? sp.gravity : null;
}
const fmtGravity = (s) => { const g = bodyGravity(s); return g == null ? '—' : `${nf(g, g < 1 ? 2 : 1)} g`; };

function coordControls(s, inputOnly) {
  const t = inputOnly ? null : s.surfaceTarget;
  const msg = ui.coordMsg && Date.now() - ui.coordMsg.at < 5000 ? `<span class="eb ${ui.coordMsg.ok ? 'cyan' : 'red'}">${esc(ui.coordMsg.text)}</span>` : '';
  if (t) {
    const other = t.body && s.status.bodyName && t.body !== s.status.bodyName;
    return `<div class="in" style="padding:10px 12px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;border-color:#5a4524">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="num amber" style="font-size:18px">${nf(t.lat, 4)} · ${nf(t.lon, 4)}</span><span class="eb nowrap" style="font-size:10px">${t.body ? esc(clean(t.body)) : 'Cuerpo sin indicar'}${other ? ' · <span class="red">estás en otro cuerpo</span>' : ''}</span></span>
        <span style="display:flex;gap:6px"><button type="button" class="nav-btn" style="width:120px" data-coord="pasteset" title="Fija como destino las coordenadas que tengas copiadas">Pegar nuevas</button><button type="button" class="nav-btn" style="width:96px" data-coord="clear">Quitar</button></span>
      </div>${msg}`;
  }
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 96px 96px;gap:8px">
      <input id="coord-input" class="search" type="text" spellcheck="false" autocomplete="off" placeholder="Lat, Long  (ej. 12.345, -67.89)" value="${esc(ui.coordText)}">
      <button type="button" class="nav-btn" data-coord="paste">Pegar</button>
      <button type="button" class="nav-btn" data-coord="set" style="color:#1a1402;background:var(--amber);border-color:var(--amber)">Fijar</button>
    </div>${msg}`;
}

function compassSvg(nav, size) {
  const C = 160; const hd = nav.heading || 0;
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const a = i * 5; const major = a % 30 === 0; const mid = a % 10 === 0;
    const len = major ? 18 : mid ? 10 : 5;
    return `<line x1="${C}" y1="${C - 132}" x2="${C}" y2="${C - 132 + len}" stroke="${major ? '#9fc2e0' : mid ? '#3d6488' : '#25405e'}" stroke-width="${major ? 2.2 : 1.2}" transform="rotate(${a} ${C} ${C})"/>`;
  }).join('');
  const label = (txt, a, col) => `<text x="${C}" y="${C - 98}" text-anchor="middle" dominant-baseline="middle" font-family="Rajdhani" font-weight="700" font-size="17" fill="${col}" transform="rotate(${a} ${C} ${C}) rotate(${-a + hd} ${C} ${C - 98})">${txt}</text>`;
  const arc = (r, a1, a2) => {
    const p = (a) => [C + r * Math.sin((a * Math.PI) / 180), C - r * Math.cos((a * Math.PI) / 180)];
    const [x1, y1] = p(a1); const [x2, y2] = p(a2);
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };
  const rel = nav.relative; const on = rel != null && Math.abs(rel) <= 8;
  const col = on ? '#49c7e8' : '#f0a443';
  return `<svg viewBox="0 0 320 320" width="${size}" height="${size}" style="display:block;flex:none;overflow:visible">
    <defs>
      <filter id="cglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <linearGradient id="cswp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--cyan,#39d5ff)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--cyan,#39d5ff)" stop-opacity=".28"/></linearGradient>
      <radialGradient id="cbg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#0c2038"/><stop offset="1" stop-color="#050d18"/></radialGradient>
    </defs>
    <!-- arcos decorativos exteriores -->
    <path d="${arc(152, 232, 292)}" fill="none" stroke="#2b5379" stroke-width="3"/>
    <path d="${arc(152, 52, 112)}" fill="none" stroke="#2b5379" stroke-width="3"/>
    <path d="${arc(152, 250, 268)}" fill="none" stroke="#49c7e8" stroke-width="3" opacity=".8" filter="url(#cglow)"/>
    <path d="${arc(152, 70, 88)}" fill="none" stroke="#49c7e8" stroke-width="3" opacity=".8" filter="url(#cglow)"/>
    <circle class="nv-only cmp-spin" cx="${C}" cy="${C}" r="157" style="animation-delay:${phase(60000)}"/>
    <circle cx="${C}" cy="${C}" r="142" fill="url(#cbg)" stroke="#1f3a5a"/>
    <g class="nv-only cmp-sweep" style="animation-delay:${phase(7000)}"><path d="M${C} ${C} L${C} ${C - 130} A130 130 0 0 1 ${(C + 130 * Math.sin(Math.PI / 6)).toFixed(1)} ${(C - 130 * Math.cos(Math.PI / 6)).toFixed(1)} Z" fill="url(#cswp)"/><line x1="${C}" y1="${C}" x2="${C}" y2="${C - 130}" style="stroke:var(--nv-hi,#8fe8ff)" stroke-width="1.2"/></g>
    <circle cx="${C}" cy="${C}" r="134" fill="none" stroke="#49c7e8" stroke-width="1.6" opacity=".55" filter="url(#cglow)"/>
    <!-- mira fija -->
    <line x1="${C - 128}" y1="${C}" x2="${C + 128}" y2="${C}" stroke="#1f4a6e" stroke-width="1"/>
    <line x1="${C}" y1="${C - 128}" x2="${C}" y2="${C + 128}" stroke="#1f4a6e" stroke-width="1"/>
    <circle cx="${C}" cy="${C}" r="92" fill="none" stroke="#1f4a6e" stroke-width="1"/>
    <circle cx="${C}" cy="${C}" r="58" fill="none" stroke="#2b5379" stroke-width="1.2"/>
    <!-- anillo que gira con el rumbo -->
    <g transform="rotate(${-hd} ${C} ${C})">
      ${ticks}
      ${label('N', 0, '#ff6b6b')}${label('E', 90, '#cfe3f5')}${label('S', 180, '#cfe3f5')}${label('O', 270, '#cfe3f5')}
      <g transform="rotate(${nav.bearing} ${C} ${C})"><path d="M${C} ${C - 146} l10 14 l-10 14 l-10 -14 z" fill="#f0a443" filter="url(#cglow)"/></g>
    </g>
    <!-- tu rumbo -->
    <path d="M${C} ${C - 160} l11 18 h-22 z" fill="#cfe3f5" filter="url(#cglow)"/>
    ${rel != null ? `<g transform="rotate(${rel} ${C} ${C})" filter="url(#cglow)"><path d="M${C} ${C - 62} l26 36 h-15 v52 h-22 v-52 h-15 z" fill="${col}"/></g>` : ''}
  </svg>`;
}


/** Brújula Scify («Escaneo cuántico»): solo para las skins de la familia Nave/Scify. Los bucles usan phase() para no reiniciarse en cada render. */
function compassSvgScify(nav, size) {
  const C = 160; const hd = nav.heading || 0;
  const rel = nav.relative; const on = rel != null && Math.abs(rel) <= 8;
  const nd = on ? 'var(--cyan)' : '#f0a443';
  const ph = (ms, off) => `animation-delay:-${(((Date.now() % ms) / 1000) + (off || 0)).toFixed(2)}s`;
  const arc = (r, a1, a2) => {
    const p = (a) => [C + r * Math.sin((a * Math.PI) / 180), C - r * Math.cos((a * Math.PI) / 180)];
    const [x1, y1] = p(a1); const [x2, y2] = p(a2);
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };
  const wedge = (r, deg) => `M${C} ${C} L${C} ${C - r} A${r} ${r} 0 0 1 ${(C + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)} ${(C - r * Math.cos((deg * Math.PI) / 180)).toFixed(1)} Z`;
  const wavy = (r, k, amp) => {
    let d = '';
    for (let i = 0; i <= 360; i += 3) { const a = (i * Math.PI) / 180; const rr = r + amp * Math.sin(k * a); d += `${i ? 'L' : 'M'}${(C + rr * Math.sin(a)).toFixed(1)} ${(C - rr * Math.cos(a)).toFixed(1)}`; }
    return d + 'Z';
  };
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const a = i * 5; const major = a % 30 === 0; const mid = a % 10 === 0;
    const len = major ? 16 : mid ? 9 : 4;
    return `<line x1="${C}" y1="${C - 126}" x2="${C}" y2="${C - 126 + len}" stroke="${major ? '#9fc2e0' : mid ? '#3d6488' : '#25405e'}" stroke-width="${major ? 2.2 : 1.2}" transform="rotate(${a} ${C} ${C})"/>`;
  }).join('');
  const label = (txt, a, col) => `<text x="${C}" y="${C - 96}" text-anchor="middle" dominant-baseline="middle" font-family="Rajdhani" font-weight="700" font-size="17" fill="${col}" transform="rotate(${a} ${C} ${C}) rotate(${-a + hd} ${C} ${C - 96})">${txt}</text>`;
  // segmentos exteriores: más cuanto más cerca del destino (a 50 m o menos, todos)
  const dist = nav.distance;
  const nseg = dist == null ? 0 : dist <= 50 ? 12 : Math.max(1, Math.min(12, Math.round(12 * (1 - (Math.log10(dist) - 1.7) / 3.6))));
  const segs = Array.from({ length: 12 }, (_, k) => `<path d="${arc(156, k * 30 + 4, k * 30 + 26)}" fill="none" stroke="var(--cyan)" stroke-width="5" opacity="${k < nseg ? 0.95 : 0.22}"/>`).join('');
  // señal: barras a los lados, más cuanto mejor alineado
  const lit = rel == null ? 0 : Math.round(5 * (1 - Math.abs(rel) / 180) + 0.4);
  const sigCol = lit >= 4 ? 'var(--cyan)' : lit >= 2 ? '#f0a443' : '#ff6b6b';
  const bars = Array.from({ length: 5 }, (_, i) => `<rect x="0" y="${-10 - i * 7}" width="${10 + i * 4}" height="4" fill="${sigCol}" opacity="${i < lit ? 1 : 0.2}"/>`).join('');
  const chev = (k) => `<path class="cq-chev" style="${ph(1600, k * 0.533)}" d="M${C - 9} ${C + 22} l9 -8 l9 8"/>`;
  return `<svg viewBox="0 0 320 320" width="${size}" height="${size}" style="display:block;flex:none;overflow:visible">
    <defs>
      <filter id="qglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <radialGradient id="qbg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#0c2038"/><stop offset="1" stop-color="#050d18"/></radialGradient>
      <linearGradient id="qswp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--cyan)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--cyan)" stop-opacity=".32"/></linearGradient>
    </defs>
    <g class="cq-o cq-sp60" style="${ph(60000)}" opacity=".9">${segs}</g>
    <g class="cq-o cq-sp30r" style="${ph(30000)}"><path d="${arc(148, 20, 110)}" fill="none" style="stroke:var(--cq2)" stroke-width="3" opacity=".8" filter="url(#qglow)"/><path d="${arc(148, 200, 290)}" fill="none" style="stroke:var(--cq2)" stroke-width="3" opacity=".8" filter="url(#qglow)"/></g>
    <circle cx="${C}" cy="${C}" r="140" fill="url(#qbg)" stroke="#1f3a5a"/>
    <g class="cq-o cq-sp14r" style="${ph(14000)}"><circle cx="${C}" cy="${C}" r="128" fill="none" stroke="var(--cyan)" stroke-width="1.4" stroke-dasharray="14 5 2 5" opacity=".8"/></g>
    <g class="cq-o cq-sp9" style="${ph(9000)}"><circle cx="${C}" cy="${C}" r="104" fill="none" style="stroke:var(--cq2)" stroke-width="1.2" stroke-dasharray="30 8" opacity=".8"/></g>
    <g style="mix-blend-mode:screen" filter="url(#qglow)"><g class="cq-o cq-sp20" style="${ph(20000)}"><path d="${wavy(118, 12, 4)}" fill="none" stroke="var(--cyan)" stroke-width="1.6" opacity=".85"/></g><g class="cq-o cq-sp14r" style="${ph(14000)}"><path d="${wavy(118, 9, 4)}" fill="none" style="stroke:var(--cq2)" stroke-width="1.6" opacity=".9"/></g></g>
    <g class="cq-o cq-sweep" style="${ph(4000)}"><path d="${wedge(136, 60)}" fill="url(#qswp)"/></g>
    <circle class="cq-ping" style="${ph(4000)}" cx="${C}" cy="${C}" r="30" fill="none" stroke-width="2" filter="url(#qglow)"/>
    <circle cx="${C}" cy="${C}" r="70" fill="none" stroke="#2b5379" stroke-width="1"/>
    <g transform="rotate(${-hd} ${C} ${C})">
      ${ticks}${label('N', 0, '#ff6b6b')}${label('E', 90, '#cfe3f5')}${label('S', 180, '#cfe3f5')}${label('O', 270, '#cfe3f5')}
      <g transform="rotate(${nav.bearing} ${C} ${C})" filter="url(#qglow)">
        <path d="M${C - 18} ${C - 152} h36 l-7 10 h-22 z" fill="#f0a443"/>
        <path d="M${C - 10} ${C - 140} h20 l-10 17 z" fill="#f0a443" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
        <circle cx="${C}" cy="${C - 129}" r="2.4" fill="#fff"/>
        <path d="M${C - 32} ${C - 146} h-7 v13 M${C + 32} ${C - 146} h7 v13" fill="none" stroke="#f0a443" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path class="cq-pulse" style="${ph(2200)}" d="M${C - 24} ${C - 156} h48" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>
        <line x1="${C}" y1="${C - 120}" x2="${C}" y2="${C - 100}" stroke="#f0a443" stroke-width="1.2" stroke-dasharray="2 3" opacity=".8"/>
      </g>
    </g>
    <path d="M${C} ${C - 132} l-9 -14 h18 z" fill="#cfe3f5" filter="url(#qglow)"/>
    ${rel != null ? `<g class="cq-pulse" style="${ph(2200)}"><g transform="rotate(${rel} ${C} ${C})"><g filter="url(#qglow)" style="color:${nd}">
      <line x1="${C}" y1="${C - 152}" x2="${C}" y2="${C - 76}" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 5" opacity=".7"/>
      <path d="M${C} ${C - 74} L${C + 25} ${C - 20} L${C + 12} ${C - 14} L${C + 14} ${C + 36} L${C} ${C + 24} L${C - 14} ${C + 36} L${C - 12} ${C - 14} L${C - 25} ${C - 20} Z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
      <path d="M${C} ${C - 74} L${C + 25} ${C - 20} L${C + 12} ${C - 14} L${C + 14} ${C + 36} L${C} ${C + 24} Z" fill="currentColor" fill-opacity=".6"/>
      <path d="M${C} ${C - 74} L${C - 25} ${C - 20} L${C - 12} ${C - 14} L${C - 14} ${C + 36} L${C} ${C + 24} Z" fill="currentColor" fill-opacity=".32"/>
      <path d="M${C - 36} ${C - 4} l-9 11 v18 l9 -9 z M${C + 36} ${C - 4} l9 11 v18 l-9 -9 z" fill="currentColor" fill-opacity=".75"/>
      <line x1="${C}" y1="${C - 64}" x2="${C}" y2="${C + 16}" stroke="#fff" stroke-opacity=".85" stroke-width="1.4"/>
      <path d="M${C} ${C - 74} l6 16 h-12 z" fill="#fff" fill-opacity=".92"/>
      <g fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${chev(0)}${chev(1)}${chev(2)}</g>
      <circle cx="${C}" cy="${C}" r="8" fill="#08121f" stroke="currentColor" stroke-width="2"/><circle cx="${C}" cy="${C}" r="3" fill="currentColor"/>
    </g></g></g>` : ''}
    <g transform="translate(-20,${C + 10})">${bars}</g><g transform="translate(${C * 2 + 20},${C + 10}) scale(-1,1)">${bars}</g>
  </svg>`;
}


/* ---------- Fondo de la brújula: el planeta en el que estás (skin Nave) ----------
 * Se dibuja en un canvas propio que sobrevive a cada repintado (se vuelve a meter en .orb-bg).
 * Textura procedural por tipo de planeta (rocoso, hielo, agua, tipo Tierra, gigante gaseoso, caliente),
 * con la semilla del nombre del cuerpo para que cada uno sea siempre igual, y un horizonte curvo que gira despacio.
 */
/* Paletas por clase de planeta [oscuro, medio, claro], sacadas de los renders del juego de la guía visual de
 * exploración (CMDR Fru, actualizada por CMDR Angr): solo los colores, no las imágenes. */
const PLANET_PAL = {"gg_ammonia":[["#422211","#62371e","#9e6e59"],["#432812","#5a361a","#a68f7e"],["#494026","#635634","#837146"],["#4e3a23","#694e2f","#926d3f"],["#2a2313","#35301d","#4d462d"],["#5e4f2f","#7e6c42","#aba79a"],["#7b4c2c","#9f683f","#b1794c"]],"gg_water":[["#41301c","#756851","#b5afa2"],["#382213","#5a3f2a","#a1816c"],["#4a3a33","#695653","#927f81"],["#391f0f","#462614","#542f1a"],["#361d0c","#432612","#573520"],["#745238","#9c7250","#c7a68b"],["#371e13","#4a382f","#90898c"],["#2f221e","#3f312b","#8b7c82"],["#3b281d","#645449","#97877f"]],"gg1":[["#6f4e2f","#906942","#b3895c"],["#724e2c","#91683f","#a67c50"],["#4b2d1b","#6b452c","#8e6241"],["#7e4f3c","#a66f58","#c89073"],["#433131","#896c57","#bf9e7e"],["#4e3a2b","#684f3c","#a59a93"],["#3d1f46","#502a5d","#60336b"],["#563634","#8e5e51","#b08071"],["#1d143e","#241950","#766989"],["#241541","#372257","#4f346e"],["#81674c","#a38665","#baada1"],["#463e39","#5c524c","#887e79"],["#2a2041","#342852","#433663"],["#693b4e","#864e67","#985c75"],["#4a2a43","#6a3e60","#b37a8a"],["#24193d","#2f2258","#6b6083"],["#3d2c31","#644c46","#a6846b"],["#664e3f","#96775a","#bea28b"],["#3e324c","#524466","#9d898b"],["#4f4254","#62536a","#6e5e73"],["#6c5641","#a08363","#b9ab9c"],["#4e4039","#8f7c7a","#c9bbbb"],["#573921","#765130","#b5987d"]],"gg2":[["#665a53","#867770","#a09087"],["#8c7b6e","#b3a193","#cbbaab"],["#666772","#8c8e9a","#a3a4af"],["#867c7e","#a89d9f","#c3b8ba"],["#5d524f","#837570","#b2a5a2"],["#7a6e79","#9b8f9b","#b2a6b2"],["#757784","#9395a3","#a7a9b6"],["#71727d","#9597a3","#aaabb7"]],"gg3":[["#13143b","#1b1d54","#8a809f"],["#281f1d","#3b2c27","#856c63"],["#231f21","#2c282c","#a5918b"],["#17152e","#765654","#b68576"],["#25171e","#2c1c23","#998799"],["#472834","#634657","#877189"],["#202333","#3d3e4c","#9b9ba7"],["#1d1d2d","#25243d","#2b2b4e"],["#141743","#171c52","#202666"],["#111737","#151c47","#4f547f"]],"gg4":[["#443737","#9d9a9e","#b3b2b6"],["#320f15","#391319","#ad92a9"],["#2b1319","#452a30","#9a727c"],["#271718","#291819","#2e1e1f"],["#221820","#2e272e","#92848d"],["#342420","#54423c","#9b8b81"],["#311114","#371619","#9d7f82"]],"gg5":[["#57494b","#736265","#9e888e"],["#5c4d4f","#786669","#ad9cab"],["#4e4143","#6f5e61","#a596a4"],["#4b3e41","#736265","#ad9ead"],["#5a4b4d","#786568","#ac9bab"]],"gg_watergiant":[["#36261b","#453326","#543d31"],["#17102f","#151236","#252251"]],"gg_helium":[["#a2826d","#c1a28b","#d3b59e"],["#391d0e","#442211","#512a17"],["#171936","#1c1f40","#272845"],["#74543a","#916c4e","#b8926c"],["#4b2e1b","#5e3e26","#906e51"],["#4a3420","#674f35","#ada099"],["#5d402b","#785439","#9f7a59"]],"hmc":[["#2a2323","#3f3331","#51423f"],["#444843","#4d4d47","#5a5952"],["#372e2c","#463a39","#574c4b"],["#5e5249","#8b614e","#9c705e"],["#33343e","#46444a","#79767c"],["#463831","#62534e","#9d9090"],["#a88964","#cdb089","#e0d0c1"],["#633b20","#875633","#bb916d"],["#433227","#5c4233","#7c6152"],["#7a4c51","#9b6062","#9f7e96"],["#403c4e","#62596e","#8c839b"],["#674f33","#8b6c42","#9e7f59"],["#9a7850","#c7a671","#debf87"],["#474a43","#555449","#616055"],["#3a3b38","#504a47","#6c6562"],["#5d3215","#74411b","#7f4922"],["#3e4159","#4e4e66","#5e5c74"],["#525a5b","#676c6f","#72777a"],["#745230","#9f7546","#b88e58"],["#62516a","#7f627c","#896c87"],["#574846","#654f4c","#6c5855"],["#424243","#484749","#525051"],["#43424b","#acaeb7","#fbfcfd"],["#241e1a","#2c241f","#332c26"],["#583426","#9d664b","#cf9f82"],["#5c402f","#997053","#c89f7f"],["#6b4a2c","#ab7f52","#d0a87e"],["#4e372d","#966a55","#ca9f87"],["#562e27","#a35e4d","#d89e8f"],["#583028","#a7614f","#d99f91"],["#855e38","#b2885c","#d1ab81"],["#755139","#a77c5f","#cba382"],["#372821","#644837","#857978"],["#774631","#b1795c","#d3a385"],["#3b231a","#684031","#91919c"],["#734d3b","#a77a62","#cea48b"],["#8c4b3b","#bc7765","#dda497"],["#32241e","#574035","#767172"],["#894738","#ba7361","#dca395"],["#392523","#5b3832","#675d5e"]],"water":[["#1d2a42","#2a3a58","#384766"],["#131d2d","#1d2738","#cdced4"],["#414959","#5f677c","#a7a6b2"],["#26314f","#33426b","#4b5984"],["#333e4a","#394554","#434e5e"],["#313840","#404952","#5a626a"],["#2c394d","#42526b","#6e7e97"],["#4f4a51","#5c5961","#858182"],["#303662","#353b6a","#3d4173"],["#212631","#313845","#464855"]],"metalrich":[["#542e24","#9f5e45","#cb957b"],["#4d382c","#957059","#caa389"],["#292c38","#737784","#f1f5fc"],["#3c312a","#63554a","#908177"],["#3b1513","#5d1f1d","#914e4c"],["#79412d","#b16e53","#d0987d"],["#6d4d39","#a98066","#cea78d"],["#312722","#5b3f2e","#82848b"],["#2e201f","#57352a","#8a8990"],["#1c1b25","#1f1f2a","#22222e"]],"earth":[["#2b3f4c","#364957","#6e7986"],["#294253","#395063","#6c7e90"],["#46656d","#52707b","#5e7d89"],["#2b3b40","#3f494b","#6e7173"],["#233c52","#314961","#77889d"]],"ammonia":[["#3f3131","#504043","#74656c"],["#533927","#674c3a","#967d6e"],["#4d3527","#5f483c","#8e786f"]],"icy":[["#988e85","#b3a9a0","#c2b8ae"],["#736057","#887366","#958072"],["#806668","#a68588","#b89596"],["#845263","#a36c83","#b07991"],["#855469","#b6809a","#ca92ad"],["#86576c","#b77f99","#ca92ad"]],"rocky":[["#575d73","#767891","#8889a2"],["#ab9383","#ceb9a8","#dcc9b8"],["#58575b","#818186","#b1afb8"],["#904d17","#c9842f","#e7b566"],["#322829","#774922","#9a989d"]]};
function planetPalette(cls, name) {
  const k = String(cls || '').toLowerCase();
  const key = /water based life/.test(k) ? 'gg_water' : /ammonia based life/.test(k) ? 'gg_ammonia' : /class v\b/.test(k) ? 'gg5' : /class iv/.test(k) ? 'gg4'
    : /class iii/.test(k) ? 'gg3' : /class ii\b/.test(k) ? 'gg2' : /class i\b/.test(k) ? 'gg1' : /water giant/.test(k) ? 'gg_watergiant' : /helium/.test(k) ? 'gg_helium'
      : /gas giant/.test(k) ? 'gg1' : /water world/.test(k) ? 'water' : /earth/.test(k) ? 'earth' : /ammonia/.test(k) ? 'ammonia' : /icy|ice/.test(k) ? 'icy'
        : /high metal/.test(k) ? 'hmc' : /metal.rich/.test(k) ? 'metalrich' : /rocky/.test(k) ? 'rocky' : null;
  const list = key && PLANET_PAL[key];
  if (!list || !list.length) return null;
  return list[planetSeed(name || cls) % list.length];
}
const planetBg = { canvas: null, key: null, tex: null, map: null, w: 0, h: 0, t0: performance.now(), raf: 0, last: 0 };
function planetSeed(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function planetNoise(seed) {
  // ruido de valor 2D en una rejilla que se repite en horizontal (para que la textura cierre al dar la vuelta)
  const N = 64; const g = new Float32Array(N * N); let x = seed || 1;
  for (let i = 0; i < g.length; i += 1) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; g[i] = ((x >>> 0) % 10000) / 10000; }
  const sm = (t) => t * t * (3 - 2 * t);
  const at = (i, j) => g[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
  const v = (u, w, f) => { const X = u * f; const Y = w * f; const i = Math.floor(X); const j = Math.floor(Y); const fx = sm(X - i); const fy = sm(Y - j);
    const p = Math.round(f); const a = at(i % p, j); const b = at((i + 1) % p, j); const c = at(i % p, j + 1); const d = at((i + 1) % p, j + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  return (u, w, oct = 5) => { let s = 0; let amp = 0.5; let f = 4; for (let o = 0; o < oct; o += 1) { s += amp * v(u, w, f); amp *= 0.5; f *= 2; } return s; };
}
/** Color del acento de la skin (variable CSS del <body>) como [r,g,b]; se recalcula solo al cambiar de skin o de tinte. */
const skinToneCache = {};
function skinTone(v, fallback) {
  const key = `${document.body.dataset.skin || ''}/${document.body.dataset.tint || ''}${v}`;
  if (!skinToneCache[key]) { const c = getComputedStyle(document.body).getPropertyValue(v).trim(); skinToneCache[key] = hexRgb(/^#[0-9a-f]{6}$/i.test(c) ? c : fallback); }
  return skinToneCache[key];
}
function hexRgb(h) { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mixRgb(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function planetTexture(P) {
  const W = 512; const H = 256; const tex = new Uint8ClampedArray(W * H * 3);
  const seed = planetSeed(P.key); const n = planetNoise(seed); const n2 = planetNoise(seed ^ 0x9e3779b9);
  const base = hexRgb(P.col);
  const dark = P.pal ? hexRgb(P.pal[0]) : mixRgb(base, [0, 0, 0], 0.55); const light = P.pal ? hexRgb(P.pal[2]) : mixRgb(base, [255, 255, 255], 0.35);
  const kinds = String(P.kind);
  // cráteres para los rocosos y helados
  const craters = [];
  if (/rock|ice/.test(kinds)) { let x = seed; for (let i = 0; i < 90; i += 1) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; const u = (x % 1000) / 1000; x = (Math.imul(x, 1664525) + 1013904223) >>> 0; const w = 0.12 + ((x % 1000) / 1000) * 0.76; x = (Math.imul(x, 1664525) + 1013904223) >>> 0; craters.push([u, w, 0.006 + ((x % 1000) / 1000) ** 3 * 0.05]); } }
  for (let y = 0; y < H; y += 1) {
    const w = y / H;
    for (let xx = 0; xx < W; xx += 1) {
      const u = xx / W; let c;
      if (/gas/.test(kinds)) {
        const band = Math.sin((w * 18 + n(u, w, 3) * 2.2) * Math.PI) * 0.5 + 0.5;
        const swirl = n2(u * 2, w, 4);
        c = mixRgb(mixRgb(dark, light, band), base, 0.35 + swirl * 0.3);
      } else if (/earth/.test(kinds)) {
        const h = n(u, w, 6);
        c = h > 0.52 ? mixRgb([58, 110, 52], [150, 130, 90], Math.min(1, (h - 0.52) * 5)) : mixRgb(mixRgb(dark, [18, 50, 110], 0.4), mixRgb(base, [40, 100, 170], 0.4), h / 0.52);
        if (w < 0.08 || w > 0.92) c = mixRgb(c, [235, 242, 248], 0.85);
        const cl = n2(u * 2, w * 2, 5); if (cl > 0.55) c = mixRgb(c, [245, 248, 252], Math.min(0.85, (cl - 0.55) * 4));
      } else if (/water/.test(kinds)) {
        const h = n(u, w, 5); c = mixRgb(dark, light, h);
        const cl = n2(u * 2 + w, w * 3, 5); if (cl > 0.5) c = mixRgb(c, [240, 245, 250], Math.min(0.8, (cl - 0.5) * 3));
      } else if (/ice/.test(kinds)) {
        const h = n(u, w, 6); const ridge = 1 - Math.abs(n2(u, w, 5) * 2 - 1);
        c = mixRgb(mixRgb(dark, light, h), [255, 255, 255], 0.25); if (ridge > 0.86) c = mixRgb(c, [90, 130, 160], (ridge - 0.86) * 4);
      } else {
        const h = n(u, w, 6); c = mixRgb(dark, light, Math.min(1, h * 1.15));
        const m = n2(u * 3, w * 3, 3); if (m > 0.62) c = mixRgb(c, dark, 0.4);
      }
      for (const [cu, cw, r] of craters) {
        let du = Math.abs(u - cu); if (du > 0.5) du = 1 - du; du *= 2; const dw = w - cw; const d = Math.sqrt(du * du + dw * dw) / r;
        if (d < 1.15) c = d < 0.85 ? mixRgb(c, dark, 0.35) : mixRgb(c, light, 0.45);
      }
      const i = (y * W + xx) * 3; tex[i] = c[0]; tex[i + 1] = c[1]; tex[i + 2] = c[2];
    }
  }
  return { data: tex, W, H };
}
function planetMap(w, h) {
  // horizonte: un planeta grande cuyo borde queda al 42 % de la altura (detrás de la brújula), inclinado para ver su cara
  const R = w * 0.95; const cx = w * 0.5; const cy = h * 0.42 + R; const tilt = -0.75;
  const ct = Math.cos(tilt); const st = Math.sin(tilt);
  const L = [-0.45, -0.55, 0.7]; const ln = Math.hypot(...L); L[0] /= ln; L[1] /= ln; L[2] /= ln;
  const m = { lon: new Float32Array(w * h), lat: new Float32Array(w * h), shade: new Float32Array(w * h), rim: new Float32Array(w * h) };
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const k = y * w + x; const dx = (x - cx) / R; const dy = (y - cy) / R; const d2 = dx * dx + dy * dy;
    if (d2 > 1) { const out = Math.sqrt(d2) - 1; m.shade[k] = -1; m.rim[k] = Math.max(0, 1 - out * 60); continue; }
    const nz = Math.sqrt(1 - d2);
    const ny = dy * ct - nz * st; const nz2 = dy * st + nz * ct; // girar el planeta para ver más superficie
    m.lat[k] = Math.asin(Math.max(-1, Math.min(1, -ny))); m.lon[k] = Math.atan2(dx, nz2);
    m.shade[k] = Math.max(0.06, dx * L[0] + dy * L[1] + nz * L[2]);
    m.rim[k] = Math.pow(1 - nz, 3);
  }
  return m;
}
function planetDraw(now) {
  const B = planetBg; const cv = B.canvas; if (!cv || !cv.isConnected || !B.tex) return;
  const ctx = cv.getContext('2d'); const { w, h, map: M, tex: T, P } = B;
  const img = ctx.createImageData(w, h); const o = img.data;
  const spin = ((now - B.t0) / 1000) * 0.012; // radianes por segundo: una vuelta cada ~9 min
  const atm = skinTone(P.atmo ? '--nv-hi' : '--cyan', P.atmo ? '#8fe8ff' : '#39d5ff');
  for (let k = 0; k < w * h; k += 1) {
    const sh = M.shade[k]; const p = k * 4;
    if (sh < 0) { const r = M.rim[k] * (P.atmo ? 0.9 : 0.5); o[p] = atm[0]; o[p + 1] = atm[1]; o[p + 2] = atm[2]; o[p + 3] = r * 255; continue; }
    let u = (M.lon[k] + spin) / (2 * Math.PI); u -= Math.floor(u);
    const v = 0.5 - M.lat[k] / Math.PI;
    const ti = (Math.min(T.H - 1, Math.floor(v * T.H)) * T.W + Math.floor(u * T.W)) * 3;
    const rim = M.rim[k] * (P.atmo ? 0.75 : 0.35);
    o[p] = T.data[ti] * sh * (1 - rim) + atm[0] * rim; o[p + 1] = T.data[ti + 1] * sh * (1 - rim) + atm[1] * rim; o[p + 2] = T.data[ti + 2] * sh * (1 - rim) + atm[2] * rim; o[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}
function planetLoop(now) {
  const B = planetBg; B.raf = 0;
  if (!B.canvas || !B.canvas.isConnected) return; // fuera de Órbita: se para
  if (now - B.last > 66) { B.last = now; planetDraw(now); } // ~15 imágenes por segundo bastan para un giro tan lento
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) B.raf = requestAnimationFrame(planetLoop);
}
function planetBgAttach() {
  const host = document.querySelector('.orb-bg');
  const P = ui.orbPlanet;
  if (!host || !P || getComputedStyle(host).display === 'none') return;
  const B = planetBg;
  if (!B.canvas) { B.canvas = document.createElement('canvas'); B.canvas.className = 'orb-planet'; }
  if (B.canvas.parentNode !== host) host.appendChild(B.canvas);
  // resolución baja (se escala con suavizado): el horizonte no necesita más y así va ligero
  const r = host.getBoundingClientRect(); const w = Math.max(160, Math.round(r.width / 2)); const h = Math.max(120, Math.round(r.height / 2));
  if (w !== B.w || h !== B.h) { B.w = w; B.h = h; B.canvas.width = w; B.canvas.height = h; B.map = planetMap(w, h); }
  if (B.key !== P.key) { B.key = P.key; B.P = P; B.tex = planetTexture(P); }
  if (!B.raf) { planetDraw(performance.now()); B.raf = requestAnimationFrame(planetLoop); }
}

function compassBlock(s, nav) {
  if (!nav.sameBody) return '<div class="in empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">El destino está en otro cuerpo</span><span style="font-size:14px">La brújula aparecerá al acercarte al cuerpo donde lo fijaste.</span></div>';
  const rel = nav.relative;
  const ahead = rel != null && Math.abs(rel) <= 5;
  const turn = rel == null ? 'Sin rumbo' : ahead ? 'De frente' : Math.abs(rel) >= 165 ? 'Detrás · da la vuelta' : `Gira ${nf(Math.abs(rel), 0)}° a la ${rel > 0 ? 'derecha' : 'izquierda'}`;
  const box = (label, value, cls) => `<div class="chamf"><div style="padding:8px 10px;display:flex;flex-direction:column;gap:2px"><span class="eb" style="font-size:10px">${label}</span><span class="num ${cls || ''}" style="font-size:20px">${value}</span></div></div>`;
  return `<div class="orb-wrap" style="display:flex;flex-direction:column;align-items:center;gap:12px;min-height:0;flex:1;justify-content:center;position:relative">
      <div class="orb-bg" aria-hidden="true"></div>
      ${document.body.dataset.skin === 'nave' ? compassSvgScify(nav, 370) : compassSvg(nav, 370)}
      <div style="display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:8px;width:100%">
        <div class="chamf amber"><div style="padding:12px 14px;display:flex;flex-direction:column;gap:6px;height:100%">
          <span class="eb">Distancia</span>
          <span class="num amber" style="font-size:40px;line-height:1">${fmtDist(nav.distance)}</span>
          <span class="va ${ahead ? 'cyan' : ''}" style="font-size:18px">${turn}</span>
        </div></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          ${box('Rumbo obj.', `${nf(nav.bearing, 0)}°`, 'amber')}${box('Tu rumbo', nav.heading != null ? `${nav.heading}°` : '—')}
          ${box('Altitud', s.status.altitude != null ? fmtDist(s.status.altitude) : '—')}${box('Gravedad', fmtGravity(s))}
        </div>
      </div>
    </div>`;
}

async function coordAction(kind) {
  const say = (ok, text) => { ui.coordMsg = { ok, text, at: Date.now() }; render(); setTimeout(render, 5100); };
  if (kind === 'paste') {
    let text = '';
    try { text = (await window.edbubble.clipboardRead()) || ''; } catch (e) { reportError('pegar', e.message); }
    if (!text.trim()) { say(false, document.documentElement.classList.contains('web') ? 'En el portapapeles del PC no hay unas coordenadas. Copia en el PC algo como 12.345, -67.89 (o Lat: 12.3 Lon: 45.6) y vuelve a pulsar.' : 'El portapapeles está vacío o no tiene texto'); return; }
    ui.coordText = text.trim(); render(); return;
  }
  if (kind === 'pasteset') {
    // cambiar de destino de una vez con lo copiado (p. ej. mientras vas a otro sitio)
    let text = '';
    try { text = (await window.edbubble.clipboardRead()) || ''; } catch (e) { reportError('pegar', e.message); }
    if (!text.trim()) { say(false, document.documentElement.classList.contains('web') ? 'En el portapapeles del PC no hay unas coordenadas. Copia en el PC algo como 12.345, -67.89 (o Lat: 12.3 Lon: 45.6) y vuelve a pulsar.' : 'El portapapeles está vacío o no tiene texto'); return; }
    const r = await window.edbubble.targetSet(text.trim());
    if (r.ok) ui.coordText = '';
    say(r.ok, r.ok ? 'Destino cambiado' : r.error);
    return;
  }
  if (kind === 'clear') { await window.edbubble.targetClear(); ui.coordText = ''; say(true, 'Destino quitado'); return; }
  const r = await window.edbubble.targetSet(ui.coordText);
  say(r.ok, r.ok ? 'Destino fijado' : r.error);
}

/* Filtro de estaciones por tipo con iconos (Navegación y Vuelo). scope: 'sys' | 'here' */
const KIND_ORDER = ['Coriolis', 'Orbis', 'Ocellus', 'Dodec', 'Base en asteroide', 'Puesto orbital', 'Puerto planetario', 'Puesto planetario', 'Asentamiento', 'Estación orbital', 'Estación de superficie', 'Probablemente terminada', 'Construcción orbital', 'Construcción en superficie', 'Construcción', 'Meganave', 'Portanaves bastión', 'Fleet carrier'];
function stationFilter(list, scope, compact) {
  const K = scope === 'here' ? 'hereKinds' : 'sysKinds'; const Lk = scope === 'here' ? 'hereLarge' : 'sysLarge';
  const kinds = [];
  for (const st of list) {
    const k = kinds.find((x) => x.label === st.label);
    if (k) k.n += 1; else kinds.push({ label: st.label, icon: st.icon, obra: /^Construcción/.test(st.label), bastion: !!st.bastion, n: 1 });
  }
  const ord = (l) => { const i = KIND_ORDER.indexOf(l); return i < 0 ? 99 : i; };
  kinds.sort((a, b) => ord(a.label) - ord(b.label));
  ui[K] = ui[K].filter((k) => kinds.some((x) => x.label === k));
  const shown = list.filter((st) => (!ui[K].length || ui[K].includes(st.label)) && (!ui[Lk] || st.pad === 'L'));
  const filtering = ui[K].length > 0 || ui[Lk];
  const tag = (k) => (k.obra ? `<span class="kf-obra">${compact ? 'Constr.' : 'Construcción'}</span>` : k.bastion ? '<span class="kf-obra">Bastión</span>' : '');
  const bar = `
    <div class="kf-bar${compact ? ' sm' : ''}">
      <button type="button" class="kf all${filtering ? '' : ' on'}" data-kind="" data-kscope="${scope}" title="Todas">Todas</button>
      ${kinds.map((k) => `<button type="button" class="kf${ui[K].includes(k.label) ? ' on' : ''}" data-kind="${esc(k.label)}" data-kscope="${scope}" title="${esc(k.label)}">${k.icon ? `<img src="icons/${k.icon}.png" alt=""${/^Construcción/.test(k.label) ? ' class="stimg building"' : ''}>` : '<span class="soft">?</span>'}${tag(k)}<span class="num">${k.n}</span></button>`).join('')}
      <button type="button" class="kf${ui[Lk] ? ' on' : ''}" data-kind="L" data-kscope="${scope}" title="Solo con plataforma grande" style="margin-left:auto"><span class="pad pad-L" style="width:${compact ? 20 : 24}px;height:${compact ? 20 : 24}px;font-size:${compact ? 11 : 13}px">L</span>Solo L</button>
    </div>`;
  return { bar, shown, filtering, kinds };
}

/* ---------- Vuelo: estaciones y portanaves del sistema actual (Spansh) ---------- */
const HERE_PAGE = 10; // las filas se encogen si falta altura (antes eran 6 y sobraba media tarjeta)
function hereCard(s) {
  const h = ui.here;
  const sys = clean(s.location.system);
  const fresh = h && h.system && sys && h.system.toLowerCase() === sys.toLowerCase();
  let body;
  const all = fresh && h.stations ? h.stations : [];
  const { bar, shown: list, filtering } = stationFilter(all, 'here', true);
  const pages = Math.max(1, Math.ceil(list.length / HERE_PAGE));
  ui.herePage = Math.min(ui.herePage, pages - 1);
  if (!sys) body = '<div class="empty">Sin sistema actual.</div>';
  else if (!fresh) body = `<div class="empty">${h && h.error ? `Spansh no responde: ${esc(h.error)}` : 'Buscando estaciones en Spansh…'}</div>`;
  else if (!list.length) body = `<div class="empty">${filtering ? 'Ninguna con este filtro.' : 'Spansh no tiene estaciones en este sistema.'}</div>`;
  else {
    body = list.slice(ui.herePage * HERE_PAGE, (ui.herePage + 1) * HERE_PAGE).map((st) => `
      <div class="in st-row" style="display:grid;grid-template-columns:40px minmax(0,1fr) auto 34px;gap:10px;align-items:center;padding:2px 10px;min-height:0;overflow:hidden;line-height:1.15${st.bastion ? ';border-color:#5a4524' : ''}">
        ${stationImg(st.icon, { label: st.label, type: st.type, name: st.name }, 38) || '<span></span>'}
        <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:16px">${esc(siteName(st.name))}</span><span class="eb nowrap ${st.bastion ? 'amber' : 'dim'}" style="font-size:10px"${stTip(st)}>${esc(st.label)}${stNote(st)}${st.bastion && st.faction ? ` · ${esc(st.faction)}` : ''}</span></span>
        <span class="num soft" style="font-size:14px">${st.distance != null ? `${nf(st.distance, 0)} ls` : '—'}</span>
        <span class="pad pad-${st.pad || 'x'}">${st.pad || '?'}</span>
      </div>`).join('');
  }
  const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:6px"><button type="button" class="pg" data-pager="here" data-d="-1" ${ui.herePage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.herePage + 1}/${pages}</span><button type="button" class="pg" data-pager="here" data-d="1" ${ui.herePage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  return `
    <section class="pn card" style="flex:1;min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><span class="ti nowrap" style="font-size:16px">En este sistema${fresh ? ` <span class="eb dim">· ${filtering ? `${list.length}/` : ''}${all.length}</span>` : ''}</span>${pager}</div>
      ${fresh && all.length > 1 ? bar : ''}
      ${list.length && fresh ? `<div style="display:grid;grid-template-rows:repeat(${HERE_PAGE},minmax(0,58px));gap:4px;flex:1 1 0;min-height:0">${body}</div>` : `<div style="display:flex;flex-direction:column;gap:4px;min-height:0">${body}</div>`}
      ${fresh && list.some((x) => x.carrier && !x.bastion) ? '<span class="soft" style="font-size:12px;margin-top:auto">Según Spansh: los portanaves de jugadores pueden haberse movido.</span>' : ''}
    </section>`;
}

/* ---------- Órbita planetaria ---------- */
const SIGNAL_LABEL = { biological: 'Biológicas', geological: 'Geológicas', human: 'Humanas', thargoid: 'Thargoid', guardian: 'Guardianes', other: 'Otras', planetanomaly: 'Anomalías', 'planetary mining location': 'Zonas de minería' };
const sigKey = (x) => (x.key || String(x.name || '').toLowerCase());
const fmtCr = (n) => (n == null ? '—' : n >= 1e6 ? `${nf(n / 1e6, 1)} M CR` : `${nf(n)} CR`);

function orbitBody(s) {
  const name = clean(s.status.bodyName) || (s.location.approach && s.location.approach.body) || null;
  if (!name) return null;
  const jb = (s.bodies && s.bodies[name]) || {};
  const sp = ui.bodyInfo[name] || null;
  // señales: las del Journal (escaneo) y, si falta alguna, las de Spansh
  // si el cuerpo tiene señales registradas (tu FSS o Spansh) y falta un tipo, de ese tipo no hay ninguna
  const anySig = (jb.signals && jb.signals.length) || (sp && sp.signals && sp.signals.length);
  const count = (k) => {
    const x = (jb.signals || []).find((y) => sigKey(y) === k) || ((sp && sp.signals) || []).find((y) => sigKey(y) === k);
    return x ? x.count : k === 'biological' && sp && sp.noBio ? 0 : anySig && k !== 'planetary mining location' ? 0 : null;
  };
  const signals = jb.signals || (sp && sp.signals) || [];
  // anillos: puntos calientes del Journal (DSS) o de Spansh
  const ringNames = jb.rings && jb.rings.length ? jb.rings : sp && sp.rings ? sp.rings.map((r) => r.name) : [];
  const rings = ringNames.map((rn) => {
    const jr = s.bodies && s.bodies[rn];
    const spr = sp && sp.rings && sp.rings.find((r) => r.name === rn);
    const hot = jr && jr.signals && jr.signals.length ? jr.signals : spr ? spr.signals : [];
    return { name: rn, short: rn.startsWith(name) ? rn.slice(name.length).trim() : rn, type: spr && spr.type, hotspots: hot };
  });
  const scans = jb.id != null && s.bio ? s.bio[jb.id] || {} : {};
  return { name, jb, sp, signals, bio: count('biological'), geo: count('geological'), zones: count('planetary mining location'), rings, scans };
}

function screenOrbita(s, v) {
  const fl = s.status.flags || {};
  const b = orbitBody(s);
  const near = fl.hasLatLong;
  const approachStats = near
    ? `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
         ${stat('Altitud', s.status.altitude != null ? fmtDist(s.status.altitude) : '—')}${stat('Rumbo', s.status.heading != null ? `${s.status.heading}°` : '—')}
         ${stat('Latitud', nf(s.status.latitude, 4))}${stat('Longitud', nf(s.status.longitude, 4))}
       </div>`
    : '';
  const left = `
    <section class="pn card" style="min-height:0;overflow:hidden">
      ${(() => {
        // destino del juego y tus coordenadas a la vez: se ven los dos y eliges a cuál apunta la brújula
        const G = v.navGame; const M = v.navManual;
        const key = `${G ? G.name : ''}|${s.surfaceTarget ? `${s.surfaceTarget.lat},${s.surfaceTarget.lon}` : ''}`;
        if (ui.navPickKey !== key) { ui.navPickKey = key; ui.navPick = null; }
        const pick = G && M ? (ui.navPick || (v.navTarget && v.navTarget.kind) || 'game') : G ? 'game' : 'manual';
        ui.navNow = pick === 'game' ? (G && G.nav) : (M ? M.nav : v.surfaceNav);
        const gameBox = G ? `<button type="button" class="in" data-navpick="game" style="all:unset;box-sizing:border-box;cursor:pointer;padding:8px 12px;display:flex;flex-direction:column;gap:2px;border:1px solid ${pick === 'game' ? 'var(--cyan)' : 'var(--line, #1f3a5a)'};background:rgba(6,20,34,.6)"><span class="va nowrap cyan" style="font-size:17px">${esc(siteName(G.name) || G.name)}</span><span class="eb dim nowrap" style="font-size:10px">${esc(clean(G.body) || '')} · fijado en el juego${M ? (pick === 'game' ? ' · la brújula apunta aquí' : ' · pulsa para apuntar aquí') : ''}</span></button>` : '';
        const pend = !G && v.gamePending ? `<div class="in" style="padding:8px 12px;display:flex;flex-direction:column;gap:2px;border-color:#5a4524"><span class="va nowrap amber" style="font-size:17px">${esc(siteName(v.gamePending.name) || v.gamePending.name)}</span><span class="eb dim" style="font-size:10px;line-height:1.4">Fijado en el juego, pero aún sin coordenadas: Spansh no lo tiene. Aparecen al acercarte (el juego las da al aproximarte) o en cuanto otro comandante lo envíe por EDDN.${M ? '' : ' Si las tienes, pégalas abajo.'}</span></div>` : '';
        const manualPick = G && M ? `<span class="eb ${pick === 'manual' ? 'amber' : 'dim'} nowrap" style="font-size:10px;cursor:pointer" data-navpick="manual">${pick === 'manual' ? 'La brújula apunta a tus coordenadas' : 'Pulsa aquí para apuntar a tus coordenadas'}</span>` : '';
        return `<div style="display:flex;justify-content:space-between;gap:10px"><span class="ti nowrap" style="font-size:16px">Destino en superficie</span><span class="eb dim">${G && M ? 'Juego y coordenadas' : G || v.gamePending ? 'Destino del juego' : s.surfaceTarget ? 'Destino fijado' : 'Pega o escribe unas coordenadas'}</span></div>
      ${gameBox}${pend}${coordControls(s)}${manualPick}`;
      })()}
      ${approachStats}
      ${ui.navNow ? compassBlock(s, ui.navNow) : near ? '<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin destino fijado</span><span style="font-size:14px">Fija unas coordenadas o una especie de la lista de exobiología y aparecerá la brújula.</span></div>' : '<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Lejos de un planeta</span><span style="font-size:14px">La brújula funciona al entrar en la órbita del cuerpo (vuelo orbital, planeo o en superficie).</span></div>'}
    </section>`;

  if (!b) {
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 640px;gap:12px;min-height:0">${left}
      <section class="pn card"><span class="ti" style="font-size:16px">Cuerpo</span><div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">No estás cerca de un cuerpo</span><span style="font-size:14px">Al acercarte a un planeta verás su gravedad, exobiología y minería.</span></div></section></div>`;
  }
  const jb = b.jb; const sp = b.sp || {};
  const cls = jb.planetClass || sp.subtype || '—';
  const temp = jb.temperature != null ? jb.temperature : sp.temperature;
  const atmo = jb.atmosphere != null ? jb.atmosphere : sp.atmosphere;
  const landable = jb.landable != null ? jb.landable : sp.landable;
  const planetLook = (c) => { const k = String(c || '').toLowerCase();
    if (/sudarsky class v/.test(k)) return ['#7a2a1c', 'gas hot'];
    if (/sudarsky class iv/.test(k)) return ['#d9783a', 'gas'];
    if (/sudarsky class iii/.test(k)) return ['#3f78c8', 'gas'];
    if (/sudarsky class ii/.test(k)) return ['#e8dcc8', 'gas'];
    if (/sudarsky class i/.test(k)) return ['#c9a878', 'gas'];
    if (/water giant/.test(k)) return ['#2f9aa8', 'gas'];
    if (/helium/.test(k)) return ['#d9d2a8', 'gas'];
    if (/gas giant/.test(k)) return ['#c9a878', 'gas'];
    if (/water world/.test(k)) return ['#2a6fb8', 'water'];
    if (/earth/.test(k)) return ['#2a6fb8', 'earth'];
    if (/ammonia/.test(k)) return ['#a89a58', 'water'];
    if (/rocky ice|rocky ice/.test(k)) return ['#a9b8c4', 'ice'];
    if (/icy|ice/.test(k)) return ['#cfe8f2', 'ice'];
    if (/high metal/.test(k)) return ['#8a6048', 'rock'];
    if (/metal.rich/.test(k)) return ['#6a5a52', 'rock'];
    if (/rocky/.test(k)) return ['#8c8478', 'rock'];
    return ['#6f8ea3', 'rock']; };
  const [pcol0, pkind] = planetLook(jb.planetClass || sp.subtype);
  // colores reales de cada clase (guía visual de exploración de CMDR Fru / CMDR Angr), elegidos por el nombre del cuerpo
  const ppal = planetPalette(jb.planetClass || sp.subtype, b && b.name);
  const pcol = ppal ? ppal[1] : pcol0;
  // fondo de la brújula (skin Nave): este planeta, con su color, su tipo y si tiene atmósfera
  ui.orbPlanet = { key: `${b && b.name}|${pcol}|${pkind}`, col: pcol, pal: ppal, kind: pkind, atmo: !!(atmo && !/^no atmo|^none|^$/i.test(String(atmo))) };
  const bodyCard = `
    <section class="pn card has-orb">
      <span class="planet-orb ${pkind}" style="--pc:${pcol}" aria-hidden="true"></span>
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><span class="ti nowrap" style="font-size:16px">Cuerpo</span><span class="eb ${landable ? 'cyan' : 'dim'}">${landable == null ? '' : landable ? 'Se puede aterrizar' : 'No se puede aterrizar'}</span></div>
      <span class="va nowrap" style="font-size:22px">${esc(b.name)}</span>
      <span class="eb dim nowrap">${esc(cls)}${atmo ? ` · ${esc(atmo)}` : ''}</span>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
        ${stat('Gravedad', fmtGravity(s))}${stat('Temperatura', temp != null ? `${nf(temp, 0)} K` : '—')}${stat('Radio', (jb.radius || sp.radius || s.status.planetRadius) ? `${nf(jb.radius ? jb.radius / 1000 : sp.radius || s.status.planetRadius / 1000, 0)} km` : '—')}
      </div>
      ${jb.gravity == null && jb.temperature == null && sp.gravity == null && sp.temperature == null ? `<div class="in" style="display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-color:var(--amber);border-left:3px solid var(--amber)">
        <span class="eb amber">Este cuerpo no está escaneado en Spansh</span>
        <span style="font-size:14px">Nadie ha subido aún sus datos, y en tu diario tampoco hay escaneo. <b>Escanéalo con el FSS</b> (o con sondas, el DSS) y la gravedad, la temperatura y el resto aparecerán aquí. Si usas EDMC, tu escaneo llegará también a Spansh para los demás.</span>
      </div>` : ''}
    </section>`;

  // Exobiología: señales, géneros (DSS), muestras tomadas y especies conocidas (Spansh)
  const genuses = jb.genuses || [];
  const scanned = Object.entries(b.scans);
  const species = sp.species || [];
  // predicción de especies (core/biopredict.js con las reglas de SrvSurvey), agrupada por especie
  const preds = sp.predictions || [];
  const predGroups = [];
  for (const p of preds) {
    let g = predGroups.find((x) => x.species === p.species);
    if (!g) predGroups.push(g = { species: p.species, genus: p.genus, variants: [], unsure: true });
    if (p.variant) g.variants.push(p.variant);
    if (!p.unsure) g.unsure = false;
  }
  const GENUS_OF = { Bacterial: 'Bacterium', Fonticulus: 'Fonticulua', Shrubs: 'Frutexa', Tussocks: 'Tussock', Cactoid: 'Cactoida', Clypeus: 'Clypeus', Conchas: 'Concha', Electricae: 'Electricae', Fumerolas: 'Fumerola', Fungoids: 'Fungoida', Osseus: 'Osseus', Recepta: 'Recepta', Stratum: 'Stratum', Tubus: 'Tubus', Aleoids: 'Aleoida', Vents: 'Amphora Plant', Sphere: 'Luteolum Anemone', Cone: 'Bark Mounds', Brancae: 'Brain Trees', Ground_Struct_Ice: 'Crystalline Shards', Tubers: 'Roseum Sinuous Tubers' };
  const predForGenus = (g) => { const k = GENUS_OF[String(g.key || '').replace(/^\$Codex_Ent_|_Genus_Name;$/g, '')]; return k ? predGroups.filter((x) => x.genus === k) : []; };
  const dots = (n) => `<span style="display:inline-flex;gap:4px">${[1, 2, 3].map((i) => `<span class="dot ${i <= n ? 'on' : ''}"></span>`).join('')}</span>`;
  const bioRows = [
    ...scanned.map(([, x]) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(x.species || x.genus)}</span><span class="eb dim" style="font-size:10px">${x.step >= 3 ? 'Análisis completo' : `Muestra ${x.step} de 3`}</span></span>${dots(x.step)}</div>`),
    ...genuses.filter((g) => !b.scans[g.key]).map((g) => { const pg = predForGenus(g); return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(g.name)}</span>${pg.length ? `<span class="eb cyan nowrap" style="font-size:10px" title="${esc(pg.map((x) => `${x.species}: ${x.variants.join(', ')}`).join(' · '))}">Posible: ${esc(shortSpList(pg))}</span>` : ''}</span><span class="eb dim" style="font-size:10px">Sin muestras</span></div>`; }),
    ...(genuses.length || scanned.length || species.length || b.bio === 0 ? [] : predGroups.map((x) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:6px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(x.species)}</span><span class="eb dim nowrap" style="font-size:10px">${esc(x.variants.join(', '))}</span></span><span class="eb ${x.unsure ? 'amber' : 'cyan'}" style="font-size:10px" title="${x.unsure ? 'Faltan datos del cuerpo (por ejemplo, la composición de la atmósfera): escanéalo para afinar' : ''}">${x.unsure ? 'Posible ?' : 'Posible'}</span></div>`)),
    ...(genuses.length || scanned.length ? [] : species.map((x) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:6px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(x.species)}</span><span class="eb dim" style="font-size:10px">${fmtCr(x.value)} · ${x.count} conocida${x.count === 1 ? '' : 's'}</span></span>${x.lat != null ? `<button type="button" class="tab small" data-spot="${x.lat},${x.lon}" title="Fijar como destino la primera posición conocida">Fijar</button>` : '<span></span>'}</div>`)),
  ];
  const BIO_PAGE = fitN('bio', 4);
  const bioPages = Math.max(1, Math.ceil(bioRows.length / BIO_PAGE));
  ui.bioPage = Math.min(ui.bioPage, bioPages - 1);
  const bioPager = bioPages > 1 ? `<span style="display:flex;align-items:center;gap:6px"><button type="button" class="pg" data-pager="bio" data-d="-1" ${ui.bioPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.bioPage + 1}/${bioPages}</span><button type="button" class="pg" data-pager="bio" data-d="1" ${ui.bioPage >= bioPages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  const bioSource = scanned.length || genuses.length ? `Tus escaneos${predGroups.length ? ' · posibles especies: reglas de SrvSurvey' : ''}` : species.length ? 'Especies conocidas · Spansh' : predGroups.length && b.bio !== 0 ? `Predicción con las reglas de SrvSurvey · datos ${sp.predictionSource === 'journal' ? 'de tu escaneo' : 'de Spansh'}${sp.region ? ` · ${sp.region}` : ''}` : '';
  const bioCard = `
    <section class="pn card" style="min-height:0">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Exobiología</span><span style="display:flex;gap:8px;align-items:center">${bioPager}<button type="button" class="tab small" data-goto="exobiologia">Abrir</button></span></div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Señales biológicas', b.bio != null ? nf(b.bio) : '—', b.bio ? 'cyan' : '')}${stat('Muestras completas', `${scanned.filter(([, x]) => x.step >= 3).length}${b.bio ? ` / ${b.bio}` : ''}`)}</div>
      ${bioSource ? `<span class="eb dim" style="font-size:10px">${bioSource}</span>` : ''}
      <div style="display:flex;flex-direction:column;gap:4px">${bioRows.slice(ui.bioPage * BIO_PAGE, (ui.bioPage + 1) * BIO_PAGE).join('') || `<span class="soft" style="font-size:14px">${b.bio ? 'Escanea el cuerpo con el DSS para ver los géneros.' : 'Sin señales biológicas conocidas.'}</span>`}</div>
    </section>`;

  const ringRows = b.rings.map((r) => `<div class="in" style="display:flex;flex-direction:column;gap:4px;padding:8px 12px">
      <span style="display:flex;justify-content:space-between;gap:10px"><span class="va nowrap" style="font-size:15px">${esc(r.short || r.name)}</span><span class="eb dim" style="font-size:10px">${esc(r.type || '')}</span></span>
      <span style="display:flex;flex-wrap:wrap;gap:6px">${r.hotspots.length ? r.hotspots.map((h) => `<span class="chip on" style="font-size:12px">${esc(h.name)} × ${h.count}</span>`).join('') : '<span class="soft" style="font-size:13px">Sin puntos calientes conocidos (escanea el anillo con el DSS)</span>'}</span>
    </div>`).slice(0, 2).join('');
  const mineCard = `
    <section class="pn card" style="min-height:0">
      <span class="ti" style="font-size:16px">Minería</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Señales geológicas', b.geo != null ? nf(b.geo) : '—', b.geo ? 'cyan' : '')}${stat('Zonas de minería', b.zones != null ? nf(b.zones) : '—', b.zones ? 'cyan' : '')}</div>
      ${ringRows || '<span class="soft" style="font-size:14px">Este cuerpo no tiene anillos.</span>'}
    </section>`;

  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 640px;gap:12px;min-height:0">
    ${left}
    <div style="display:flex;flex-direction:column;gap:12px;min-height:0">${bodyCard}${bioCard}${mineCard}</div>
  </div>`;
}

/* ---------- A pie ---------- */
// Nombres del juego en español (los mismos que core/odymods.js).
const SUIT_MODS = {
  suit_increasedmeleedamage: 'Daño cuerpo a cuerpo añadido',
  suit_adsmovementspeed: 'Movimiento de velocidad de Combate',
  suit_improvedarmourrating: 'Resistencia al daño',
  suit_improvedradar: 'Seguimiento Mejorado',
  suit_quieterfootsteps: 'Pasos Silenciosos',
  suit_increasedammoreserves: 'Capacidad de munición adicional',
  suit_backpackcapacity: 'Capacidad De Mochila Adicional',
  suit_improvedbatterycapacity: 'Mejora de capacidad de Batería',
  suit_increasedshieldregen: 'Regeneración de escudo rápida',
  suit_reducedtoolbatteryconsumption: 'Consumo De Batería Reducido',
  suit_improvedjumpassist: 'Mejora de asistencia de salto',
  suit_increasedo2capacity: 'Reservas de oxígeno aumentadas',
  suit_increasedsprintduration: 'Aumento de duración del sprint',
  suit_nightvision: 'Visión Nocturna',
  suit_improvedmeleedamage: 'Daño cuerpo a cuerpo añadido',
  suit_enhancedtracking: 'Seguimiento Mejorado',
  suit_increasedbatterycapacity: 'Mejora de capacidad de Batería',
};
const WEAPON_MODS = {
  weapon_headshotdamage: 'Daño a la cabeza',
  weapon_clipsize: 'Tamaño de cargador',
  weapon_backpackreloading: 'Recarga guardada',
  weapon_scope: 'Visor',
  weapon_suppression_pressurised: 'Silenciador',
  weapon_suppression_unpressurised: 'Enmascaramiento de Audio',
  weapon_handling: 'Manejo rápido',
  weapon_range: 'Mayor Alcance',
  weapon_reloadspeed: 'Velocidad de recarga',
  weapon_stability: 'Estabilidad',
  weapon_accuracy: 'Precisión desde la cadera mejorada',
  weapon_stowedreloading: 'Recarga guardada',
  weapon_audiomasking: 'Enmascaramiento de Audio',
};
const modName = (m) => SUIT_MODS[m] || WEAPON_MODS[m] || String(m).replace(/^(suit|weapon)_/, '').replace(/_/g, ' ');
const SLOT_NAME = { PrimaryWeapon1: 'Principal 1', PrimaryWeapon2: 'Principal 2', SecondaryWeapon: 'Secundaria' };
const gradePill = (g) => (g ? `<span class="grade g${g}">G${g}</span>` : '');
const fmtCrShort = (n) => (n == null ? '' : n >= 1e6 ? `${(n / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 3 })} M CR` : `${nf(n / 1e3, 0)} k CR`);
/** Línea de mejora al siguiente grado de un traje o arma. */
function upgradeLine(u, grade) {
  if (!grade) return '';
  if (!u) return grade >= 5 ? '<span class="eb dim" style="font-size:10px">Grado máximo</span>' : '';
  return `<span style="display:flex;flex-direction:column;gap:4px">
    <span class="eb ${u.ready ? 'cyan' : 'amber'}" style="font-size:10px">${u.ready ? `Listo para G${u.to}` : `Para G${u.to} faltan ${u.missing}`}${u.credits ? ` · ${fmtCrShort(u.credits)}` : ''}</span>
    <span style="display:flex;flex-wrap:wrap;gap:4px">${u.materials.map((m) => `<span class="upm ${m.ok ? 'ok' : ''}" title="${esc(m.name)}: tienes ${m.have}, hacen falta ${m.need}">${esc(m.name)} <b>${m.have}/${m.need}</b></span>`).join('')}</span>
  </span>`;
}
const LOCK_TABS = [['items', 'Bienes'], ['components', 'Componentes'], ['data', 'Datos'], ['consumables', 'Consumibles']];

const slotPill = (m) => (m ? `<span class="eb ${m.free ? 'cyan' : 'dim'}" style="font-size:10px" title="Ranuras para mejoras de ingeniero: una por grado a partir de G2">${m.used}/${m.slots} ranuras</span>` : '');
const ACCESS = { yes: ['cyan', 'Con acceso'], known: ['amber', 'Conocido, sin acceso'], no: ['dim', 'Sin desbloquear'] };
const MOD_PAGE = 7;
/** Mejoras de ingeniero para la pieza elegida del equipo (traje o arma). */
function modsPanel(l, mods) {
  const target = ui.modTarget === 'suit' ? 'suit' : l.weapons.find((w) => String(w.id) === String(ui.modTarget)) ? ui.modTarget : 'suit';
  const piece = target === 'suit' ? l.suit : l.weapons.find((w) => String(w.id) === String(target));
  const m = mods ? (target === 'suit' ? mods.suit : mods.weapons[piece.id]) : null;
  const picks = `<div style="display:flex;gap:6px;flex-wrap:wrap">${[['suit', 'Traje'], ...l.weapons.map((w) => [w.id, SLOT_NAME[w.slot] || w.name])].map(([k, t]) => `<button type="button" class="tab small ${String(k) === String(target) ? 'on' : ''}" data-modtarget="${esc(k)}">${esc(t)}</button>`).join('')}</div>`;
  if (!m) return `${picks}<div class="empty">Sin datos de este equipo.</div>`;
  const TYPE = { kinetic: 'cinética', laser: 'láser', plasma: 'plasma' };
  const slotsLine = !m.slots ? `<span class="eb amber">En G1 no tiene ranuras: súbelo a G2 para montar la primera mejora</span>`
    : !m.free ? `<span class="eb amber">Las ${m.slots} ranuras están ocupadas${m.slots < 4 ? `: sube a G${m.slots + 2} para otra mejora` : ''}</span>`
    : `<span class="eb cyan">${m.free} ranura${m.free > 1 ? 's' : ''} libre${m.free > 1 ? 's' : ''} de ${m.slots}${m.type ? ` · arma ${TYPE[m.type]}` : ''}</span>`;
  const open = ui.modOpen && m.list.find((x) => x.id === ui.modOpen);
  if (open) {
    return `${picks}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:18px">${esc(open.name)}</span><span class="eb dim" style="font-size:10px">${esc(open.en)}</span></span><button type="button" class="tab small" data-modopen="">‹ Volver</button></div>
      <span class="eb ${open.installed ? 'dim' : open.ready ? 'cyan' : 'amber'}">${open.installed ? 'Ya la lleva' : open.ready ? 'Tienes todos los materiales' : `Faltan ${open.missing}`}</span>
      <span style="display:flex;flex-wrap:wrap;gap:4px">${open.materials.map((x) => `<span class="upm ${x.ok ? 'ok' : ''}">${esc(x.name)} <b>${x.have}/${x.need}</b></span>`).join('')}</span>
      <span class="eb dim" style="margin-top:4px">Ingenieros que la montan</span>
      <div style="display:flex;flex-direction:column;gap:4px">${open.engineers.map((e) => `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:7px 12px">
        <span style="display:flex;justify-content:space-between;gap:8px"><span class="va nowrap">${esc(e.name)}</span><span class="eb ${ACCESS[e.access][0]}" style="font-size:10px">${ACCESS[e.access][1]}</span></span>
        <span class="soft nowrap" style="font-size:12px">${esc(e.site)} · ${esc(e.system)}${e.colonia ? ' · Colonia' : ''}</span>
        ${e.access !== 'yes' && e.unlock ? `<span class="soft" style="font-size:12px">${esc(e.unlock)}</span>` : ''}
      </div>`).join('')}</div>`;
  }
  const avail = m.list.filter((x) => !x.installed);
  const _pg_mod = fitN('mod', MOD_PAGE); const pages = Math.max(1, Math.ceil(avail.length / _pg_mod));
  ui.modPage = Math.min(ui.modPage, pages - 1);
  const rows = avail.slice(ui.modPage * _pg_mod, (ui.modPage + 1) * _pg_mod).map((x) => {
    const eng = x.engineers.find((e) => e.access === 'yes');
    const state = x.installed ? ['dim', 'Montada'] : x.ready ? ['cyan', 'Listo'] : ['amber', `Faltan ${x.missing}`];
    return `<button type="button" class="in modrow" data-modopen="${esc(x.id)}" style="display:flex;flex-direction:column;gap:2px;padding:7px 12px;text-align:left">
      <span style="display:flex;justify-content:space-between;gap:8px;width:100%"><span class="va nowrap">${esc(x.name)}</span><span class="eb ${state[0]}" style="font-size:10px">${state[1]}</span></span>
      <span class="soft nowrap" style="font-size:12px">${eng ? `${esc(eng.name)} · ${esc(eng.system)}` : 'Ningún ingeniero con acceso'}</span>
    </button>`;
  }).join('') || '<div class="empty">Ya lleva todas las mejoras posibles</div>';
  return `${picks}${slotsLine}<div style="display:flex;flex-direction:column;gap:4px">${rows}</div>
    <span style="display:flex;justify-content:space-between;align-items:center;margin-top:auto"><span class="eb dim" style="font-size:10px">Toca una mejora para ver materiales e ingenieros</span>${pager2('mod', ui.modPage, pages)}</span>`;
}

function screenApie(s, v) {
  const st = s.status; const fl = st.flags || {};
  const onFoot = fl.isOnFoot;
  const pct = (x) => (x == null || x === '' ? '—' : `${nf(Number(x) * 100, 0)} %`);
  const tempC = st.temperature != null && st.temperature !== '' ? `${nf(Number(st.temperature) - 273.15, 0)} °C` : '—';
  const low = (x) => x != null && x !== '' && Number(x) < 0.25;
  const left = `
    <section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;gap:10px"><span class="ti" style="font-size:16px">Estado</span><span class="eb ${onFoot ? 'cyan' : 'dim'}">${onFoot ? 'A pie' : 'En la nave'}</span></div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
        ${stat('Oxígeno', pct(st.oxygen), low(st.oxygen) ? 'red' : '')}${stat('Salud', pct(st.health), low(st.health) ? 'red' : '')}
        ${stat('Temperatura', tempC)}${stat('Gravedad', fmtGravity(s))}
      </div>
      ${onFoot ? `<span class="eb dim nowrap">${esc(clean(st.bodyName) || '')}${st.latitude != null ? ` · ${nf(st.latitude, 4)}, ${nf(st.longitude, 4)}` : ''}</span>` : ''}
      ${v.surfaceNav ? compassBlock(s, v.surfaceNav) : `<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:17px;color:var(--soft)">Sin destino</span><span style="font-size:14px">Fija unas coordenadas en Órbita planetaria y aquí verás la brújula.</span></div>`}
    </section>`;

  const of = s.onfoot || {};
  const l = of.loadout != null ? of.loadouts[of.loadout] : null;
  let eq;
  if (!l) eq = '<div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin equipo conocido</span><span style="font-size:14px">Aparece al elegir un equipo en el casillero o al bajar de la nave.</span></div>';
  else {
    eq = `
      <span class="eb dim">Equipo · ${esc(l.name || '—')}</span>
      <div class="in modpick ${ui.lockSrc === 'mods' && ui.modTarget === 'suit' ? 'sel' : ''}" data-modtarget="suit" style="display:flex;flex-direction:column;gap:6px;padding:10px 12px">
        <span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="va" style="font-size:20px">${esc(l.suit.name)}</span><span style="display:flex;gap:6px;align-items:center">${slotPill(v.mods && v.mods.suit)}${gradePill(l.suit.grade)}</span></span>
        <span style="display:flex;flex-wrap:wrap;gap:5px">${l.suit.mods.map((m) => `<span class="chip">${esc(modName(m))}</span>`).join('') || '<span class="soft" style="font-size:13px">Sin mejoras</span>'}</span>
        ${upgradeLine(v.upgrades && v.upgrades.suit, l.suit.grade)}
      </div>
      ${l.weapons.map((w) => `<div class="in modpick ${ui.lockSrc === 'mods' && String(ui.modTarget) === String(w.id) ? 'sel' : ''}" data-modtarget="${esc(w.id)}" style="display:flex;flex-direction:column;gap:6px;padding:10px 12px">
        <span style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:17px">${esc(w.name)}</span><span class="eb dim" style="font-size:10px">${esc(SLOT_NAME[w.slot] || w.slot || '')}</span></span><span style="display:flex;gap:6px;align-items:center">${slotPill(v.mods && v.mods.weapons[w.id])}${gradePill(w.grade)}</span></span>
        <span style="display:flex;flex-wrap:wrap;gap:5px">${w.mods.map((m) => `<span class="chip">${esc(modName(m))}</span>`).join('') || '<span class="soft" style="font-size:13px">Sin mejoras</span>'}</span>
        ${upgradeLine(v.upgrades && v.upgrades.weapons[w.id], w.grade)}
      </div>`).join('')}`;
  }
  const others = Object.values(of.loadouts || {}).filter((x) => x !== l);
  const eqCard = `<section class="pn card" style="min-height:0;overflow:hidden">
      <span class="ti" style="font-size:16px">Equipo actual</span>${eq}
      ${others.length ? `<span class="eb dim" style="margin-top:auto">Otros equipos: ${others.slice(0, 4).map((x) => `${esc(x.name)} (${esc(x.suit.name)} G${x.suit.grade || '?'})`).join(' · ')}</span>` : ''}
    </section>`;

  // Taquilla o mochila
  const src = ui.lockSrc === 'backpack' && of.backpack ? of.backpack : of.locker;
  let lock;
  if (!src) lock = '<div class="empty">El juego aún no ha guardado tu taquilla (ShipLocker.json).</div>';
  else {
    const list = src[ui.lockTab] || [];
    const per = fitN('lock', 10); const pages = Math.max(1, Math.ceil(list.length / per));
    ui.lockPage = Math.min(ui.lockPage, pages - 1);
    lock = `
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">${LOCK_TABS.map(([k, t]) => `<button type="button" class="tab small ${ui.lockTab === k ? 'on' : ''}" data-locktab="${k}" style="white-space:nowrap;min-width:0" title="${(src[k] || []).reduce((a, x) => a + x.count, 0)} en total">${t}</button>`).join('')}</div>
      <span class="eb dim">${nf(list.reduce((a, x) => a + x.count, 0))} en total · ${list.length} tipos</span>
      <div style="display:flex;flex-direction:column;gap:4px">${list.slice(ui.lockPage * per, (ui.lockPage + 1) * per).map((x) => `<div class="in" style="display:flex;justify-content:space-between;gap:10px;padding:7px 12px"><span class="va nowrap">${esc(x.name)}${x.mission ? ' <span class="eb amber" style="font-size:10px">misión</span>' : ''}</span><span class="num">${nf(x.count)}</span></div>`).join('') || '<div class="empty">Vacío</div>'}</div>
      <span style="display:flex;justify-content:flex-end;margin-top:auto">${pager2('lock', ui.lockPage, pages)}</span>`;
  }
  const hasPack = of.backpack && ['items', 'components', 'data', 'consumables'].some((k) => (of.backpack[k] || []).length);
  const showMods = ui.lockSrc === 'mods' && l;
  const title = showMods ? 'Mejoras de ingeniero' : ui.lockSrc === 'backpack' && hasPack ? 'Mochila' : 'Taquilla de la nave';
  const lockCard = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="ti nowrap" style="font-size:16px">${title}</span>
        <span style="display:flex;gap:6px"><button type="button" class="tab small ${!showMods && ui.lockSrc !== 'backpack' ? 'on' : ''}" data-locksrc="locker">Taquilla</button>${hasPack ? `<button type="button" class="tab small ${!showMods && ui.lockSrc === 'backpack' ? 'on' : ''}" data-locksrc="backpack">Mochila</button>` : ''}${l ? `<button type="button" class="tab small ${showMods ? 'on' : ''}" data-locksrc="mods">Mejoras</button>` : ''}</span></div>
      ${showMods ? modsPanel(l, v.mods) : lock}
    </section>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);gap:12px;min-height:0;height:100%">${left}${eqCard}${lockCard}</div>`;
}

/* ---------- Minería ---------- */
const SKULL_PAGE = 5;
const fmtDur = (sec) => { if (sec == null) return '—'; const m = Math.round(sec / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const turnArrow = (rel) => (rel == null ? '' : Math.abs(rel) < 8 ? '↑' : Math.abs(rel) > 165 ? '↓' : rel > 0 ? '↗' : '↖');
const turnText = (rel) => (rel == null ? '' : Math.abs(rel) < 8 ? 'de frente' : Math.abs(rel) > 165 ? 'detrás' : `${Math.round(Math.abs(rel))}° a la ${rel > 0 ? 'derecha' : 'izquierda'}`);
const pager2 = (key, page, pages) => (pages > 1 ? `<span style="display:flex;align-items:center;gap:6px"><button type="button" class="pg" data-mpager="${key}" data-d="-1" ${page === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${page + 1}/${pages}</span><button type="button" class="pg" data-mpager="${key}" data-d="1" ${page >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '');


function screenMineria(s, v) {
  const inSrv = s.status.flags && s.status.flags.isInSRV;
  const shipActive = s.mining && s.mining.lastAt;
  const tab = ui.mineTab || (inSrv ? 'surface' : shipActive ? 'ship' : 'surface');
  const tabs = `<div style="display:flex;gap:8px">
    <button type="button" class="tab ${tab === 'surface' ? 'on' : ''}" data-minetab="surface">Superficie · Rhino</button>
    <button type="button" class="tab ${tab === 'ship' ? 'on' : ''}" data-minetab="ship">Nave · asteroides</button></div>`;
  return `<div style="display:flex;flex-direction:column;gap:12px;min-height:0;height:100%">${tabs}${tab === 'ship' ? mineShip(s) : mineSurface(s, v)}</div>`;
}

function mineSurface(s, v) {
  const k = ui.skull || {};
  const mv = v.mine || {};
  const pos = mv.pos;
  const live = k.live;
  // --- Sesión del plugin
  let sess;
  if (!k.found) {
    sess = `<div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:18px;color:var(--soft)">No encuentro Skull Mining</span><span style="font-size:14px">Instala el plugin en EDMC y ábrelo: ED BUBBLE lee la sesión que calcula.</span></div>`;
  } else if (!live) {
    sess = `<div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:18px;color:var(--soft)">Sin sesión en curso</span><span style="font-size:14px">Baja con el Rhino y empieza a minar. Skull Mining guarda la sesión cada 20 s y aparece aquí.</span></div>`;
  } else {
    const zone = mv.zone ?? live.siteSignal ?? (k.zoneTarget && k.zoneTarget.body === live.body ? k.zoneTarget.index : null);
    sess = `
      <span class="va nowrap" style="font-size:20px">${esc(live.body || '—')}</span>
      <span class="eb ${zone == null ? 'amber' : 'dim'}">${zone == null ? 'Zona desconocida · fíjala como destino en el juego' : `Zona de minería ${zone}`}${live.terrain ? ` · terreno ${esc(live.terrain)}` : ''}</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
        ${stat('Taladros', nf(live.rigs ?? 0))}${stat('Recogidas', nf(live.collections ?? 0))}
        ${stat('Toneladas', nf(live.tonnes), 'cyan')}${stat('t / hora', live.perHour != null ? nf(live.perHour, 0) : '—')}
      </div>
      <div style="display:flex;flex-direction:column;gap:4px">${live.byType.slice(0, 4).map((x) => `<div class="in" style="display:flex;justify-content:space-between;padding:8px 12px"><span class="va">${esc(x.name)}</span><span class="num">${nf(x.tonnes)} t</span></div>`).join('') || '<span class="soft" style="font-size:14px">Aún no has refinado nada.</span>'}</div>
      <span class="eb dim" style="font-size:10px;margin-top:auto">Skull Mining · ${live.perCollection ? `${nf(live.perCollection, 1)} t por recogida · ` : ''}${live.ageS != null ? `actualizado hace ${live.ageS < 60 ? `${Math.round(live.ageS)} s` : fmtDur(live.ageS)}` : ''}</span>`;
  }
  let sessCard = `<section class="pn card" style="min-height:0"><span class="ti" style="font-size:16px">Sesión con el Rhino</span>${sess}</section>`;
  // --- Zonas de minería del cuerpo (antes de bajar: el que tienes fijado o al que te acercas)
  const T = mv.target;
  const zoneSites = {};
  for (const x of mv.sites || []) if (x.zone != null) (zoneSites[x.zone] = zoneSites[x.zone] || []).push(x);
  if (T && (!live || live.body !== T.body)) {
    const n = T.count || 0;
    if (ui.mineZone != null && ui.mineZone > n) ui.mineZone = null;
    const tiles = Array.from({ length: n }, (_, i) => i + 1).map((z) => {
      const list = zoneSites[z] || [];
      const minerals = [...new Set(list.filter((x) => x.usable).map((x) => x.mineral || x.type).filter(Boolean))];
      const sel = T.selected === z; const pick = ui.mineZone === z;
      return `<button type="button" class="in" data-minezone="${z}" style="display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:8px 10px;text-align:left;cursor:pointer;color:var(--va, #e6eef8);${sel ? 'border-color:var(--amber);' : pick ? 'border-color:var(--cyan);' : ''}">
        <span style="display:flex;justify-content:space-between;width:100%"><span class="va ${sel ? 'amber' : ''}" style="font-size:17px">Zona ${z}</span>${sel ? '<span class="eb amber" style="font-size:9px">Fijada</span>' : ''}</span>
        <span class="soft nowrap" style="font-size:11px;max-width:100%;overflow:hidden;text-overflow:ellipsis">${list.length ? esc(minerals.join(' · ') || 'Agotada o no rentable') : 'Sin datos de la flota'}</span>
      </button>`;
    }).join('');
    sessCard = `<section class="pn card" style="min-height:0">
      <span class="ti" style="font-size:16px">Zonas de minería</span>
      <span class="va nowrap" style="font-size:20px">${esc(T.body)}</span>
      ${T.count == null ? '<span class="eb amber">Escanea el cuerpo (FSS o sondas) para saber cuántas zonas tiene</span>' : n ? `<span class="eb dim">${n} zona${n === 1 ? '' : 's'} · la que fijes en el juego sale en ámbar</span>` : '<span class="eb dim">Este cuerpo no tiene zonas de minería</span>'}
      ${n ? `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">${tiles}</div>` : ''}
      <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Debajo de cada zona: lo que la flota ha encontrado allí (Skull Mining). Toca una para ver sus sitios. Lo que contiene cada zona solo lo dice el juego al bajar a órbita.</span>
    </section>`;
  }

  // --- Guía de taladros
  const g = mv.guide;
  let guide;
  if (!pos) guide = '<div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin posición</span><span style="font-size:14px">La guía funciona en la superficie de un planeta.</span></div>';
  else if (!g || !g.nearest) guide = `<div class="in" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px"><span class="num cyan" style="font-size:44px">Libre</span><span class="soft">Sin taladros marcados en este cuerpo</span></div>`;
  else guide = `<div class="in" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border-color:${g.ok ? 'var(--cyan)' : 'var(--amber)'}">
      <span class="eb ${g.ok ? 'cyan' : 'amber'}">${g.ok ? 'Puedes colocar el taladro' : 'Demasiado cerca'}</span>
      <span class="num ${g.ok ? 'cyan' : 'amber'}" style="font-size:52px">${fmtDist(g.nearest.dist)}</span>
      <span class="soft" style="font-size:15px">${g.ok ? `del taladro ${g.nearest.index} (mínimo ${g.minM} m)` : `aléjate ${fmtDist(g.missing)} más del taladro ${g.nearest.index}`}</span>
      <span class="soft" style="font-size:14px">${g.nearest.rel != null ? `Está ${turnText(g.nearest.rel)} ${turnArrow(g.nearest.rel)}` : ''}</span>
    </div>`;
  const guideCard = `<section class="pn card" style="min-height:0">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Guía de taladros</span><span class="eb dim">${mv.marked || 0} marcados${mv.known ? ` · ${mv.known} recogidos` : ''}</span></div>
      ${guide}
      <div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px">
        <button type="button" class="plot-btn" data-rig="add" style="width:100%" ${pos ? '' : 'disabled'}>Taladro aquí</button>
        <button type="button" class="tab" data-rig="undo" ${mv.marked ? '' : 'disabled'}>Deshacer</button>
        <button type="button" class="tab" data-rig="clear" ${mv.marked ? '' : 'disabled'}>Borrar</button>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <span class="eb dim">Distancia mínima</span>
        <span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-rigmin="-5">−</button><span class="num" style="font-size:18px;min-width:60px;text-align:center">${ui.prefs.rigMin || 75} m</span><button type="button" class="pg" data-rigmin="5">+</button></span>
      </div>
    </section>`;

  // --- Sitios de la flota
  const web = k.web || {};
  let sitesBody;
  if (!web.configured) {
    sitesBody = `<div class="empty" style="flex-direction:column;gap:10px"><span style="font-size:14px">Para ver los sitios de la flota, ED BUBBLE usa la misma URL y clave que tienes en Skull Mining.</span><button type="button" class="tab" data-skull="connect">Usar la conexión de Skull Mining (EDMC)</button>${ui.skullMsg ? `<span class="red" style="font-size:13px">${esc(ui.skullMsg)}</span>` : ''}</div>`;
  } else if (!pos && !T) {
    sitesBody = '<div class="empty">Aparecen al acercarte a un planeta o al fijarlo como destino.</div>';
  } else if (web.status) {
    sitesBody = `<div class="empty" style="flex-direction:column;gap:8px"><span class="red">${esc(web.status)}</span><button type="button" class="tab small" data-skull="refresh">Reintentar</button></div>`;
  } else if (!mv.sites) {
    sitesBody = '<div class="empty">Buscando los sitios de la flota…</div>';
  } else {
    const list = ui.mineZone != null ? mv.sites.filter((x) => x.zone === ui.mineZone) : mv.sites;
    const _pg_sites = fitN('sites', SKULL_PAGE); const pages = Math.max(1, Math.ceil(list.length / _pg_sites));
    ui.sitesPage = Math.min(ui.sitesPage, pages - 1);
    sitesBody = list.length ? list.slice(ui.sitesPage * _pg_sites, (ui.sitesPage + 1) * _pg_sites).map((x) => `
      <div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:6px 12px;${x.usable ? '' : 'opacity:.55'}">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:16px">${esc(x.mineral || x.type || '?')}${x.rigs ? ` ×${x.rigs}` : ''}</span><span class="eb dim nowrap" style="font-size:10px">${x.depleted ? 'Agotado' : x.notWorth ? 'No rentable' : x.zone != null ? `Zona ${x.zone}` : ''}${x.dist != null ? ` · ${turnText(x.rel)}` : ''}</span></span>
        <span class="num" style="font-size:16px">${x.dist != null ? `${fmtDist(x.dist)} ${turnArrow(x.rel)}` : '—'}</span>
        <button type="button" class="tab small" data-spot="${x.lat},${x.lon}" title="Fijar como destino de la brújula (Órbita planetaria)">Fijar</button>
      </div>`).join('') + `<span style="display:flex;justify-content:flex-end">${pager2('sites', ui.sitesPage, pages)}</span>` : '<div class="empty">La flota no tiene sitios en este cuerpo todavía.</div>';
  }
  const sitesCard = `<section class="pn card" style="min-height:0">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Sitios de la flota${ui.mineZone != null ? ` · zona ${ui.mineZone}` : ''}</span>${ui.mineZone != null ? '<button type="button" class="tab small" data-minezone="0">Todas</button>' : ''}${web.configured ? '<button type="button" class="tab small" data-skull="web">Web Skullmining</button>' : ''}</div>
      <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${sitesBody}</div>
      ${web.configured ? '<button type="button" class="tab small" data-skull="disconnect" style="margin-top:auto;align-self:flex-start">Desconectar</button>' : ''}
    </section>`;
  return `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;flex:1;min-height:0">${sessCard}${guideCard}${sitesCard}</div>`;
}

function mineShip(s) {
  const m = s.mining || {};
  const p = (m.prospects || [])[0];
  const pros = p ? `
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Contenido', p.content || '—', /high|alto/i.test(p.content || '') ? 'cyan' : '')}${stat('Queda', p.remaining != null ? `${nf(p.remaining, 0)} %` : '—')}</div>
      ${p.motherlode ? `<div class="in" style="padding:10px 12px;border-color:var(--amber)"><span class="eb amber">Núcleo de</span> <span class="va" style="font-size:18px">${esc(p.motherlode)}</span></div>` : ''}
      <div style="display:flex;flex-direction:column;gap:6px">${p.materials.slice(0, 5).map((x) => `<div style="display:grid;grid-template-columns:140px minmax(0,1fr) 60px;gap:10px;align-items:center"><span class="va nowrap">${esc(x.name)}</span><span class="bar"><span style="width:${Math.min(100, x.pct)}%;background:var(--cyan)"></span></span><span class="num" style="text-align:right">${nf(x.pct, 1)} %</span></div>`).join('')}</div>`
    : '<div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin prospecciones</span><span style="font-size:14px">Lanza un dron prospector a un asteroide.</span></div>';
  const refined = Object.values(m.refined || {}).sort((a, b) => b.tonnes - a.tonnes);
  const total = refined.reduce((a, x) => a + x.tonnes, 0);
  const hours = m.since && m.lastAt ? (Date.parse(m.lastAt) - Date.parse(m.since)) / 3600000 : 0;
  const cap = s.ship.cargoCapacity; const used = (s.cargo && s.cargo.count) || 0;
  const sess = `
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
        ${stat('Refinado', `${nf(total)} t`, 'cyan')}${stat('t / hora', hours > 0.05 ? nf(total / hours, 0) : '—')}
        ${stat('Bodega', cap ? `${nf(used)} / ${nf(cap)} t` : nf(used), cap && used >= cap ? 'amber' : '')}${stat('Drones', `${nf(m.drones ? m.drones.prospector : 0)} P · ${nf(m.drones ? m.drones.collection : 0)} R`)}
      </div>
      <div style="display:flex;flex-direction:column;gap:4px">${refined.slice(0, 5).map((x) => `<div class="in" style="display:flex;justify-content:space-between;padding:8px 12px"><span class="va">${esc(x.name)}</span><span class="num">${nf(x.tonnes)} t</span></div>`).join('') || '<span class="soft" style="font-size:14px">Aún no has refinado nada desde el despegue.</span>'}</div>
      <span class="eb dim" style="font-size:10px;margin-top:auto">Desde el último despegue${m.cracked ? ` · ${m.cracked} núcleos abiertos` : ''}${m.since ? ` · ${fmtDur(hours * 3600)}` : ''}</span>`;
  const list = m.prospects || [];
  const prPer = fitN('prosp', 6); const pages = Math.max(1, Math.ceil(list.length / prPer));
  ui.prospPage = Math.min(ui.prospPage, pages - 1);
  const hist = list.length ? list.slice(ui.prospPage * prPer, (ui.prospPage + 1) * prPer).map((x, i) => {
    const best = x.materials[0];
    return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:6px 12px">
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${best ? `${esc(best.name)} ${nf(best.pct, 1)} %` : '—'}${x.motherlode ? ` · <span class="amber">núcleo de ${esc(x.motherlode)}</span>` : ''}</span><span class="eb dim" style="font-size:10px">${esc(x.content || '')}${x.materials.length > 1 ? ` · ${x.materials.slice(1, 3).map((y) => `${esc(y.name)} ${nf(y.pct, 0)} %`).join(' · ')}` : ''}</span></span>
      <span class="num soft" style="font-size:13px">${x.at ? new Date(x.at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : ''}</span></div>`;
  }).join('') : '<div class="empty">Sin prospecciones desde el despegue.</div>';
  return `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;flex:1;min-height:0">
    <section class="pn card" style="min-height:0"><span class="ti" style="font-size:16px">Última prospección</span>${pros}</section>
    <section class="pn card" style="min-height:0"><span class="ti" style="font-size:16px">Esta sesión</span>${sess}</section>
    <section class="pn card" style="min-height:0"><div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Prospecciones</span>${pager2('prosp', ui.prospPage, pages)}</div><div style="display:flex;flex-direction:column;gap:4px">${hist}</div></section>
  </div>`;
}

async function skullAction(a) {
  const api = window.edbubble; ui.skullMsg = null;
  if (a === 'connect') { const r = await api.skullConnect(); if (!r.ok) ui.skullMsg = r.error; ui.skull = await api.skull(); }
  else if (a === 'disconnect') { await api.skullDisconnect(); ui.skull = await api.skull(); }
  else if (a === 'refresh') await api.skullRefresh();
  else if (a === 'web') await api.openSkullWeb();
  render();
}

/* ---------- BGS: tu actividad por tick y la influencia de las facciones (core/bgs.js) ---------- */
const BGS_ROWS = [
  ['inf', 'Misiones · INF', 'pts'], ['inf2', 'INF secundaria', 'pts'], ['conflict', 'Misiones de guerra o elecciones', 'n'],
  ['trade', 'Comercio (beneficio)', 'cr'], ['buy', 'Compras', 'cr'], ['black', 'Mercado negro', 'cr'], ['carto', 'Cartografía', 'cr'], ['exo', 'Exobiología', 'cr'],
  ['bounty', 'Recompensas', 'cr'], ['bonds', 'Bonos de combate', 'cr'], ['sar', 'Búsqueda y rescate', 'n'], ['scenario', 'Escenarios (a mano)', 'n'],
  ['failed', 'Misiones fallidas', 'bad'], ['murder', 'Naves asesinadas', 'bad'], ['murderFoot', 'Asesinatos a pie', 'bad'],
];
const BGS_CONFLICT = { war: 'Guerra', civilwar: 'Guerra civil', election: 'Elecciones' };
const BGS_CZ_SIZE = { h: 'alta', m: 'media', l: 'baja' };
const bgsCzSizes = (S) => ['h', 'm', 'l'].filter((k) => S && S[k]).map((k) => `${S[k]} ${BGS_CZ_SIZE[k]}`).join(', ');
const bgsCzObj = (o) => (o ? [[o.capt, 'capitán', 'capitanes'], [o.specops, 'ala de op. especiales', 'alas de op. especiales'], [o.prop, 'propagandista', 'propagandistas'], [o.cs, 'nave capital', 'naves capitales']].filter(([n]) => n).map(([n, a, b2]) => (n === 1 ? a : `${n} ${b2}`)).join(', ') : '');
const bgsSigned = (n) => (n > 0 ? `+${nf(n)}` : n < 0 ? `−${nf(-n)}` : '0');
const bgsCr = (n) => (n < 0 ? `−${fmtCrShort(-n)}` : fmtCrShort(n));
const bgsTickTxt = (iso) => { const d = new Date(iso); if (!Number.isFinite(d.getTime())) return '—'; const p = (x) => String(x).padStart(2, '0'); return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`; };
function bgsSay(ok, text) { ui.bgsMsg = { ok, text, at: Date.now() }; render(); setTimeout(render, 6100); }

function screenBgs(s, v) {
  const G = v.bgs;
  if (!G) return '<div class="empty">Cargando…</div>';
  const net = G.net || {};
  const wins = G.wins && G.wins.length ? G.wins : [{ ...G.win.cur, systems: G.cur }, { ...G.win.prev, systems: G.prev }];
  const wi = Math.max(0, Math.min(wins.length - 1, Number(ui.bgsWin) || 0)); ui.bgsWin = wi;
  const which = wi === 0 ? 'cur' : 'prev'; // para los textos: este tick o uno anterior
  const W = wins[wi];
  const list = W.systems.slice();
  // el sistema actual va siempre el primero (aunque aún no hayas hecho nada en él)
  if (G.here && !list.some((x) => x.addr === G.here) && G.systems[G.here]) list.unshift({ addr: G.here, name: G.hereName, factions: [], n: 0, excluded: false, last: null, onlyHere: true });
  else if (G.here) { const i = list.findIndex((x) => x.addr === G.here); if (i > 0) list.unshift(list.splice(i, 1)[0]); }
  if (!ui.bgsSys || !list.some((x) => x.addr === ui.bgsSys)) ui.bgsSys = list.length ? list[0].addr : null;
  const sel = list.find((x) => x.addr === ui.bgsSys) || null;
  const info = sel ? G.systems[sel.addr] : null;
  const isWeb = !!(window.edbubble && window.edbubble.isWeb);

  // ---- cabecera: tick, ventana, informe
  const tickLine = G.tick ? `Tick ${bgsTickTxt(G.tick)} · ${liveAgo(G.tick)}` : 'Tick desconocido';
  const tickSub = net.error ? `<span class="red">Detector de tick sin respuesta (${esc(net.error)})</span>` : net.fetchedAt ? `Comprobado ${liveAgo(net.fetchedAt)} · detector de CMDR Zoy` : 'Consultando el detector de tick de CMDR Zoy…';
  const msg = ui.bgsMsg && Date.now() - ui.bgsMsg.at < 6000 ? `<span class="eb ${ui.bgsMsg.ok ? 'cyan' : 'red'}" style="max-width:420px;min-width:0;white-space:normal;text-align:right;font-size:10px">${esc(ui.bgsMsg.text)}</span>` : '';
  const winTxt = W.noTick ? 'Últimas 24 h (sin tick)' : wi ? `${bgsTickTxt(W.from)}${W.approx ? ' (aprox.)' : ''} → ${bgsTickTxt(W.to)}${W.gap ? ' · varios ticks (app cerrada)' : ''}` : `Desde ${bgsTickTxt(W.from)}`;
  const winName = wi === 0 ? 'Este tick' : wi === 1 ? 'Tick anterior' : `Hace ${wi} ticks`;
  const head = `<section class="pn card" style="flex-direction:row;align-items:center;gap:12px;flex-wrap:nowrap;overflow:hidden">
      <span style="display:flex;flex-direction:column;gap:2px;min-width:0"><span class="va nowrap" style="font-size:18px">${esc(tickLine)}</span><span class="soft nowrap" style="font-size:12px">${tickSub}</span></span>
      <button type="button" class="pg" data-bgs="tick" title="Volver a consultar el tick">⟳</button>
      <span style="display:flex;gap:6px;margin-left:12px;align-items:center;flex-shrink:0">
        <button type="button" class="tab small ${wi === 0 ? 'on' : ''}" data-bgs="win" data-v="0" style="white-space:nowrap;flex-shrink:0">Este tick</button>
        <button type="button" class="pg" data-bgs="win" data-v="${wi + 1}" ${wi >= wins.length - 1 ? 'disabled' : ''} title="Tick anterior">‹</button>
        <span style="display:flex;flex-direction:column;min-width:150px;align-items:center"><span class="va nowrap" style="font-size:15px">${winName}</span><span class="num soft nowrap" style="font-size:12px">${nf(W.n || 0)} acci${W.n === 1 ? 'ón' : 'ones'} · ${wi + 1}/${wins.length}</span></span>
        <button type="button" class="pg" data-bgs="win" data-v="${wi - 1}" ${wi === 0 ? 'disabled' : ''} title="Tick siguiente">›</button>
      </span>
      ${msg ? '' : `<span class="eb dim nowrap" style="min-width:0;overflow:hidden;text-overflow:ellipsis">${esc(winTxt)}</span>`}
      <span style="flex:1"></span>${msg}
      <button type="button" class="tab small" data-bgs="copy" style="white-space:nowrap;flex-shrink:0" title="Copia el informe al portapapeles del PC">Copiar informe</button>
      ${G.my ? `<button type="button" class="tab small" data-bgs="post" data-v="mine" style="white-space:nowrap;flex-shrink:0;${net.webhook ? '' : 'opacity:.55'}" title="Envía a Discord solo lo que has hecho por ${esc(G.my)}">Enviar ⚑ mi facción</button>` : ''}
      <button type="button" class="tab small" data-bgs="post" title="${net.webhook ? 'Envía el informe al canal de Discord configurado' : 'Configura el webhook de Discord abajo, a la derecha'}" style="white-space:nowrap;flex-shrink:0;${net.webhook ? '' : 'opacity:.55'}">Enviar a Discord</button>
    </section>`;

  // ---- sistemas
  const per = fitN('bgssys', 7); const pages = Math.max(1, Math.ceil(list.length / per));
  ui.bgsPage = Math.min(ui.bgsPage || 0, pages - 1);
  const sysRows = list.slice(ui.bgsPage * per, (ui.bgsPage + 1) * per).map((x) => {
    const I = G.systems[x.addr];
    const conf = I && I.conflicts.length ? I.conflicts.map((c) => BGS_CONFLICT[c.type] || c.type).join(', ') : '';
    const sub = x.onlyHere ? 'Sistema actual · sin actividad' : `${nf(x.n)} acci${x.n === 1 ? 'ón' : 'ones'}${x.addr === G.here ? ' · actual' : ''}`;
    return `<button type="button" class="pick ${x.addr === ui.bgsSys ? 'on' : ''}" data-bgs="sys" data-v="${esc(x.addr)}" style="height:auto;padding:6px 10px;display:flex;flex-direction:column;align-items:stretch;gap:2px;text-align:left;${x.excluded ? 'opacity:.5' : ''}">
        <span class="va nowrap" style="font-size:16px">${esc(x.name || `Sistema ${x.addr}`)}</span>
        <span style="display:flex;justify-content:space-between;gap:8px"><span class="soft nowrap" style="font-size:13px">${esc(sub)}${x.excluded ? ' · fuera del informe' : ''}</span>${conf ? `<span class="eb amber nowrap" style="font-size:10px">${esc(conf)}</span>` : ''}</span>
      </button>`;
  }).join('') || `<span class="soft" style="font-size:14px;line-height:1.4">${which === 'prev' ? 'Sin actividad en ese tick.' : 'Aún no hay actividad en este tick. Entrega misiones, vende o cobra bonos y aparecerá aquí.'}</span>`;
  const sysCard = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Sistemas</span>${pager2('bgssys', ui.bgsPage, pages)}</div>
      <div style="display:flex;flex-direction:column;gap:6px;min-height:0">${sysRows}</div>
      ${sel && !sel.onlyHere ? `<button type="button" class="tab small" data-bgs="excl" data-v="${esc(sel.addr)}" style="margin-top:auto;align-self:flex-start">${sel.excluded ? 'Incluir en el informe' : 'Quitar del informe'}</button>` : ''}
    </section>`;

  // ---- facciones del sistema elegido
  let facCard;
  if (!info) {
    facCard = `<section class="pn card" style="min-height:0"><span class="ti" style="font-size:16px">Facciones</span><div class="empty" style="flex-direction:column;gap:8px"><span style="font-size:15px;text-align:center;line-height:1.4">${sel ? `Sin datos de facciones de ${esc(sel.name || sel.addr)}: aparecen al saltar al sistema.` : 'Salta a un sistema para ver sus facciones.'}</span></div></section>`;
  } else {
    const fper = fitN('bgsfac', 8); const fpages = Math.max(1, Math.ceil(info.factions.length / fper));
    ui.bgsFacPage = Math.min(ui.bgsFacPage || 0, fpages - 1);
    const maxInf = Math.max(0.01, ...info.factions.map((f) => f.inf || 0));
    const act = new Set(((sel && sel.factions) || []).map((f) => f.name));
    const rows = info.factions.slice(ui.bgsFacPage * fper, (ui.bgsFacPage + 1) * fper).map((f) => {
      const d = f.delta != null && Math.abs(f.delta) >= 0.0005 ? `<span class="num ${f.delta > 0 ? 'cyan' : 'red'}" style="font-size:13px">${f.delta > 0 ? '+' : '−'}${nf(Math.abs(f.delta) * 100, 1)}</span>` : '';
      const states = [f.state && f.state !== 'None' ? tr(f.state) : null, ...f.pending.filter((x) => x !== f.state).map((x) => `pendiente: ${tr(x)}`), ...f.recovering.map((x) => `recuperando: ${tr(x)}`)].filter(Boolean).slice(0, 3).join(' · ');
      const ctrl = f.name === info.controlling;
      return `<button type="button" class="pick ${ui.bgsFac === f.name ? 'on' : ''}" data-bgs="fac" data-v="${esc(f.name)}" style="height:auto;padding:6px 10px;display:flex;flex-direction:column;align-items:stretch;gap:3px;text-align:left;${f.my ? 'border-color:var(--cyan)' : ''}">
          <span style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><span class="nowrap ${f.my ? 'cyan' : ctrl ? 'amber' : ''}" style="font-size:15px">${f.my ? '⚑ ' : ''}${esc(f.name)}${act.has(f.name) ? ' <span class="eb cyan" style="font-size:10px">tu actividad</span>' : ''}</span><span style="display:flex;gap:8px;align-items:baseline"><span class="num" style="font-size:15px">${f.inf != null ? `${nf(f.inf * 100, 1)} %` : '—'}</span>${d}</span></span>
          <span class="bar" style="height:6px"><span style="width:${((f.inf || 0) / maxInf) * 100}%;background:${f.my ? 'var(--cyan)' : ctrl ? 'var(--amber)' : 'var(--soft)'}"></span></span>
          <span class="soft nowrap" style="font-size:12px">${esc(states || 'Sin estado')}${ctrl ? ' · controla el sistema' : ''}${f.happiness ? ` · ${esc(f.happiness)}` : ''}</span>
        </button>`;
    }).join('');
    const conflicts = info.conflicts.map((c) => `<span class="amber" style="font-size:14px">${esc(BGS_CONFLICT[c.type] || c.type)}${c.status === 'pending' ? ' (pendiente)' : ''}: ${esc(c.f1.name)} <span class="num">${c.f1.won}–${c.f2.won}</span> ${esc(c.f2.name)}${c.f1.stake || c.f2.stake ? ` <span class="soft" style="font-size:12px">· en juego: ${esc([c.f1.stake, c.f2.stake].filter(Boolean).join(' / '))}</span>` : ''}</span>`).join('');
    // ¿EDDN tiene datos más nuevos que tu última visita? (sistemas vigilados)
    const Wt = v.live && v.live.watch ? v.live.watch.find((w) => String(w.name).toLowerCase() === String(info.name).toLowerCase()) : null;
    const newer = Wt && Wt.at && Wt.src !== 'journal' && Date.parse(Wt.at) > Date.parse(info.at) + 60000;
    const mine = info.factions.find((f) => f.my);
    const myLine = G.my ? (mine ? (info.myRank === 1 ? `<span class="cyan" style="font-size:14px">⚑ ${esc(G.my)} es la primera.</span>` : `<span style="font-size:14px">⚑ ${esc(G.my)}: puesto ${info.myRank}, a <span class="num amber">${nf(info.myGap * 100, 1)}</span> puntos de la primera.</span>`) : '') : '';
    facCard = `<section class="pn card" style="min-height:0;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="ti nowrap" style="font-size:16px">Facciones · ${esc(info.name || '')}</span>${pager2('bgsfac', ui.bgsFacPage, fpages)}</div>
        <span class="eb dim" style="font-size:10px">Tu última visita ${liveAgo(info.at)}${info.refAt ? ` · variación frente al ${bgsTickTxt(info.refAt)}` : ''}${info.government ? ` · ${esc(info.government)}` : ''}${info.population ? ` · ${nf(info.population)} hab.` : ''}</span>
        ${conflicts ? `<div style="display:flex;flex-direction:column;gap:2px">${conflicts}</div>` : ''}${myLine}
        <div style="display:flex;flex-direction:column;gap:5px;min-height:0">${rows}</div>
        ${newer ? `<span class="yellow" style="font-size:13px;margin-top:auto">EDDN trae datos más recientes (${liveAgo(Wt.at)}): <button type="button" class="tab small" data-goto="powerplay" data-gotab="watch">Ver en Vigilados</button></span>` : ''}
      </section>`;
  }

  // ---- tu actividad por facción
  const facs = (sel && sel.factions) || [];
  if (!ui.bgsFac || !(facs.some((f) => f.name === ui.bgsFac) || (info && info.factions.some((f) => f.name === ui.bgsFac)))) ui.bgsFac = facs.length ? facs[0].name : (info && info.factions[0] ? info.factions[0].name : null);
  const F = facs.find((f) => f.name === ui.bgsFac) || null;
  const lines = F ? BGS_ROWS.filter(([k]) => F[k]).map(([k, t, kind]) => {
    const val = kind === 'cr' ? bgsCr(F[k]) : kind === 'pts' ? bgsSigned(F[k]) : nf(F[k]);
    const cls = kind === 'bad' || F[k] < 0 ? 'red' : 'cyan';
    const extra = k === 'inf' && F.lvl ? F.lvl.map((n, i) => (n ? `${n}×${'+'.repeat(i)}` : '')).filter(Boolean).join(' ') : '';
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:baseline;padding:4px 0;border-bottom:1px solid var(--inline)"><span class="${kind === 'bad' ? 'red' : ''}" style="font-size:15px">${t}${extra ? ` <span class="soft" style="font-size:12px">(${extra})</span>` : ''}</span><span class="num ${cls}" style="font-size:16px">${val}</span></div>`;
  }).join('') + [['gcz', 'Zonas de conflicto a pie', F.gczSize, F.settlements && F.settlements.length ? F.settlements.join(', ') : ''], ['scz', 'Zonas de conflicto en el espacio', F.sczSize, bgsCzObj(F.czObj)]].filter(([k]) => F[k]).map(([k, t, S, sub]) => `<div style="display:flex;flex-direction:column;gap:1px;padding:4px 0;border-bottom:1px solid var(--inline)">
      <span style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:baseline"><span style="font-size:15px">${t}</span><span class="num cyan" style="font-size:16px">${nf(F[k])}</span></span>
      <span class="soft" style="font-size:12px;line-height:1.3">${esc(bgsCzSizes(S))}${sub ? ` · ${esc(sub)}` : ''}</span></div>`).join('') : '';
  const isMy = G.my && ui.bgsFac === G.my;
  const others = facs.filter((f) => f.name !== ui.bgsFac).slice(0, 4).map((f) => `<button type="button" class="tab small" data-bgs="fac" data-v="${esc(f.name)}" style="max-width:100%;overflow:hidden;text-overflow:ellipsis">${esc(f.name)}</button>`).join('');
  const hook = isWeb ? '' : `<div class="in" style="padding:8px 10px;display:flex;flex-direction:column;gap:6px;margin-top:auto">
      <span style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Discord</span><span class="eb ${net.webhook ? 'cyan' : 'dim'}">${net.webhook ? 'Webhook configurado' : 'Sin webhook'}</span></span>
      <span style="display:flex;gap:6px"><button type="button" class="tab small" data-bgs="hook">${net.webhook ? 'Cambiar (pegar URL)' : 'Pegar URL del webhook'}</button>${net.webhook ? '<button type="button" class="tab small" data-bgs="unhook">Quitar</button>' : ''}</span>
      ${net.webhook ? `<span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="font-size:14px">Envío automático al cambiar de tick</span><button type="button" class="tab small ${net.auto ? 'on' : ''}" data-bgs="auto" data-v="${net.auto ? '0' : '1'}">${net.auto ? 'Activado' : 'Desactivado'}</button></span>
      <span class="soft" style="font-size:12px;line-height:1.35">${net.autoError ? `<span class="red">Último intento: ${esc(net.autoError)}</span>` : net.autoLast ? `Tick ${bgsTickTxt(net.autoLast.tick)}: ${net.autoLast.sent ? `enviado ${liveAgo(net.autoLast.at)}` : 'sin actividad, no se envió nada'}` : net.auto ? 'Al detectar el tick nuevo se envía el informe del que acaba de terminar.' : 'Con la app abierta, envía el informe de cada tick al terminar.'}</span>` : ''}
      <span class="soft" style="font-size:12px;line-height:1.35">Copia la URL en Discord (canal › Integraciones › Webhooks) y pulsa «Pegar». Se guarda solo en este PC.</span>
    </div>`;
  const actCard = `<section class="pn card" style="min-height:0;overflow:hidden">
      <span class="ti nowrap" style="font-size:16px">Tu actividad${ui.bgsFac ? ` · ${esc(ui.bgsFac)}` : ''}</span>
      ${F && F.excluded ? '<span class="eb dim">Fuera del informe</span>' : ''}
      ${lines ? `<div style="display:flex;flex-direction:column;min-height:0">${lines}</div>` : `<span class="soft" style="font-size:14px;line-height:1.4">${ui.bgsFac ? `Nada para ${esc(ui.bgsFac)} ${which === 'prev' ? 'en ese tick' : 'en este tick'}.` : 'Elige una facción.'}</span>`}
      ${others ? `<span style="display:flex;gap:6px;flex-wrap:wrap">${others}</span>` : ''}
      ${ui.bgsFac && sel ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
        ${which === 'cur' ? `<button type="button" class="tab small" data-bgs="scen" data-v="1" title="Escenario de instalación espacial ganado (el juego no lo registra)">Escenario +1</button>
        <button type="button" class="tab small" data-bgs="scen" data-v="-1" title="Deshacer un escenario anotado en este tick">−1</button>` : ''}
        <button type="button" class="tab small ${isMy ? 'on' : ''}" data-bgs="my" data-v="${isMy ? '' : esc(ui.bgsFac)}">${isMy ? '⚑ Mi facción' : 'Marcar como mi facción'}</button>
        ${F ? `<button type="button" class="tab small" data-bgs="excl" data-v="${esc(`${sel.addr}|${ui.bgsFac}`)}">${F.excluded ? 'Incluir en el informe' : 'Quitar del informe'}</button>` : ''}
      </div>` : ''}
      ${hook}
    </section>`;

  return `<div style="display:flex;flex-direction:column;gap:12px;min-height:0;height:100%">
    ${head}
    <div style="display:grid;grid-template-columns:380px minmax(0,1fr) 460px;gap:12px;min-height:0;flex:1">${sysCard}${facCard}${actCard}</div>
    <span class="note">Cuenta lo que haces por cada facción con las reglas de BGS-Tally: misiones (influencia por «+»), comercio, cartografía, exobiología, recompensas, bonos, rescate, zonas de conflicto, asesinatos y misiones fallidas. Zonas: cuentan al primer bono y se dan por ganadas (el diario no dice quién gana); objetivos secundarios aproximados. Influencia: la de tu última visita y su cambio frente a la anterior.</span>
  </div>`;
}

async function bgsClick(b) {
  const d = b.dataset; const E = window.edbubble; const a = d.bgs;
  const G = ui.snap && ui.snap.view && ui.snap.view.bgs;
  if (a === 'win') { ui.bgsWin = Math.max(0, Number(d.v) || 0); ui.bgsPage = 0; ui.bgsFacPage = 0; render(); return; }
  if (a === 'auto') { setPref('bgsAuto', d.v === '1'); return; }
  if (a === 'sys') { ui.bgsSys = d.v; ui.bgsFac = null; ui.bgsFacPage = 0; render(); return; }
  if (a === 'fac') { ui.bgsFac = d.v; render(); return; }
  if (a === 'tick') { await E.bgsTickRefresh(); bgsSay(true, 'Consultando el tick…'); return; }
  if (a === 'my') { await E.bgsMy(d.v || null); return; }
  if (a === 'excl') { await E.bgsExclude(d.v); return; }
  if (a === 'scen') {
    const name = G && G.systems[ui.bgsSys] ? G.systems[ui.bgsSys].name : null;
    await E.bgsManual({ addr: ui.bgsSys, name, faction: ui.bgsFac, d: Number(d.v) });
    bgsSay(true, Number(d.v) > 0 ? `Escenario anotado para ${ui.bgsFac}` : 'Escenario quitado');
    return;
  }
  const which = Math.max(0, Number(ui.bgsWin) || 0); // número del tick del historial (0 = este)
  if (a === 'copy') { const r = await E.bgsCopy(which); bgsSay(!!(r && r.ok), r && r.ok ? 'Informe copiado en el portapapeles del PC' : (r && r.error) || 'No se pudo copiar'); return; }
  if (a === 'post') {
    if (!(G && G.net && G.net.webhook)) { bgsSay(false, E.isWeb ? 'Configura el webhook de Discord desde el PC (pantalla BGS).' : 'Primero pega la URL del webhook de Discord (abajo, a la derecha).'); return; }
    bgsSay(true, 'Enviando a Discord…');
    const mine = d.v === 'mine';
    const r = await E.bgsPost(which, mine ? { mine: true } : undefined);
    bgsSay(!!(r && r.ok), r && r.ok ? `Enviado a Discord${mine ? ` (solo ${G.my})` : ''}${r.parts > 1 ? ` (${r.parts} mensajes)` : ''}` : (r && r.error) || 'No se pudo enviar');
    return;
  }
  if (a === 'hook') { const r = await E.bgsWebhookPaste(); bgsSay(!!(r && r.ok), r && r.ok ? 'Webhook de Discord guardado' : (r && r.error) || 'No se pudo guardar'); return; }
  if (a === 'unhook') { await E.bgsWebhookClear(); bgsSay(true, 'Webhook quitado'); }
}

/* ---------- Powerplay ---------- */
const PP_STATE = { Exploited: 'Explotado', Fortified: 'Fortificado', Stronghold: 'Stronghold', Unoccupied: 'Sin ocupar' };
const fmtCut = (ms) => { const d = ms - Date.now(); if (d <= 0) return 'ahora'; const h = Math.floor(d / 3600000); return h >= 24 ? `${Math.floor(h / 24)} d ${h % 24} h` : `${h} h ${Math.floor((d % 3600000) / 60000)} min`; };

function screenPowerplay(s, v) {
  const p = v.powerplay; const y = p.system;
  const pilot = p.pilot;
  const right = `
    <aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">
      <section class="pn card">
        <span class="ti" style="font-size:16px">Piloto</span>
        ${powerOf(pilot.power) ? `<div style="display:flex;gap:14px;align-items:center">${powerPortrait(pilot.power, 84)}<span style="display:flex;flex-direction:column;gap:4px;min-width:0"><span style="display:flex;align-items:center;gap:8px">${powerEmblem(pilot.power, 34)}<span class="va nowrap" style="font-size:19px;color:${powerOf(pilot.power)[1]}">${esc(pilot.power)}</span></span><span class="soft" style="font-size:13px">${powerOf(pilot.power)[2]}</span></span></div>` : ''}
        <div class="kv" style="font-size:16px">
          ${powerOf(pilot.power) ? '' : `<span class="eb" style="font-size:10px">Potencia</span><span class="amber">${esc(or(pilot.power))}</span>`}
          <span class="eb" style="font-size:10px">Rango</span><span class="num">${or(pilot.rank)}</span>
          <span class="eb" style="font-size:10px">Para subir</span><span class="num">${pilot.toNext ? `${nf(pilot.toNext.remainingMerits)} méritos` : '—'}</span>
          <span class="eb" style="font-size:10px">Méritos</span><span class="num">${nf(pilot.merits)}</span>
          <span class="eb" style="font-size:10px">Esta sesión</span><span class="num cyan">+${nf(pilot.session)}${pilot.sessionCp ? ` <span class="soft" style="font-size:13px">≈ ${nf(pilot.sessionCp)} PC</span>` : ''}</span>
          <span class="eb" style="font-size:10px">Este ciclo</span><span class="num">${nf(pilot.cycleMerits || 0)}${pilot.cycleCp ? ` <span class="soft" style="font-size:13px">≈ ${nf(pilot.cycleCp)} PC</span>` : ''}</span>
        </div>
        ${pilot.toNext && pilot.rankStart != null ? `<span class="bar" style="height:8px"><span style="width:${Math.max(0, Math.min(1, (pilot.merits - pilot.rankStart) / Math.max(1, pilot.toNext.requiredMerits - pilot.rankStart))) * 100}%;background:var(--amber)"></span></span><span class="eb dim" style="font-size:10px">Rango ${pilot.toNext.nextRank} a ${nf(pilot.toNext.requiredMerits)} méritos</span>` : ''}
      </section>
      <section class="pn card">
        <span class="ti" style="font-size:16px">Sistema seguido</span>
        <span class="va nowrap" style="font-size:18px">${esc(p.tracked || '—')}</span>
        <span class="soft" style="font-size:13px">${p.pinned ? 'Se mantiene aunque saltes a otro sistema.' : 'Sin fijar: se muestra el sistema actual si tiene Powerplay.'}</span>
        <div style="display:flex;gap:8px">
          ${p.canTrackHere ? `<button type="button" class="nav-btn" style="flex:1" data-pptrack="${esc(p.here)}">Seguir ${esc(p.here)}</button>` : ''}
          ${p.pinned ? '<button type="button" class="nav-btn" style="width:150px" data-pptrack="">Dejar de fijar</button>' : ''}
        </div>
      </section>
      ${(() => {
        const T = v.trade; const P = T.pp;
        const kind = P.kind ? PP_KIND[P.kind][0] : '—';
        const line = !P.power ? 'Sin potencia jurada.' : !T.market ? 'Al atracar y abrir el mercado, la app marca qué mercancías de tu bodega dan méritos aquí.' : T.pp.meritCount ? `${nf(T.pp.meritCount)} mercancía${T.pp.meritCount === 1 ? '' : 's'} de tu bodega dan méritos en esta estación.` : 'Nada de tu bodega da méritos en esta estación.';
        return `<section class="pn card">
          <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Méritos por comercio</span><button type="button" class="tab small" data-goto="comercio">Abrir en Comercio</button></div>
          <span style="display:flex;gap:6px;flex-wrap:wrap"><span class="eb ${P.kind === 'reinforcement' ? 'cyan' : P.kind === 'undermining' ? 'amber' : 'dim'}">Aquí: ${kind}</span>${P.finance ? '<span class="eb cyan">Finanzas +50 %</span>' : ''}</span>
          <span style="font-size:14px;line-height:1.35">${line}</span>
        </section>`;
      })()}
      <section class="pn card" style="flex:1;min-height:0;overflow:hidden">
        <span class="ti" style="font-size:16px">Sistemas con datos</span>
        <div style="display:flex;flex-direction:column;gap:4px">
          ${ppKnownSystems(s, p).slice(0, 4).map((r) => `<button type="button" class="pick ${r.name === p.tracked ? 'on' : ''}" data-pptrack="${esc(r.name)}" title="Seguir este sistema"><span class="nowrap">${esc(r.name)}</span><span class="num soft nowrap" style="font-size:13px">${esc(r.label)}</span></button>`).join('') || '<span class="soft" style="font-size:14px">Entra en un sistema con Powerplay para ver sus datos.</span>'}
        </div>
        <span class="note" style="margin-top:auto">Topes medidos en tus diarios: Explotado 350.000 · Fortificado 650.000 · Stronghold 1.000.000 PC (la guía de Inara da cifras aproximadas: ~333.333 por tramo). Adquisición: 120.000 PC. El diario solo da estos datos al entrar en el sistema.</span>
      </section>
    </aside>`;
  if (!y) {
    const A = p.acquisition;
    const top = A ? ppAcquisitionCards(A, p) : `<section class="pn card"><span class="ti" style="font-size:16px">Control del sistema</span><div class="empty" style="flex-direction:column;gap:8px;padding:30px 0"><span class="va" style="font-size:20px;color:var(--soft)">Sin sistema que seguir</span><span style="font-size:15px">Entra en un sistema con Powerplay (o elige uno de la lista) para ver su progreso de control.</span></div></section>`;
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 460px;gap:12px;min-height:0"><main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">${top}${ppTabsCard(s, v, p, null)}</main>${right}</div>`;
  }
  const pct = (x) => `${nf(x * 100, 1)} %`;
  const segColor = { 0: '#0c1b2e', 1: '#2a7fa3', 2: '#49c7e8', 3: '#ff4b4b' };
  const segs = y.segments.map((k) => `<span style="flex:1;height:28px;background:${segColor[k]};border:1px solid ${k ? 'transparent' : 'var(--line2)'};border-radius:2px;${k === 2 ? 'box-shadow:0 0 8px rgba(73,199,232,.6)' : ''}"></span>`).join('');
  const scale = [0, 0.25, 0.5, 0.75, 1].map((f) => `<span class="num soft" style="font-size:12px">${nf(y.cap * f)}</span>`).join('');
  const prev = y.previous;
  const bar = (label, cur, old, col) => {
    const mx = Math.max(cur || 0, (old && old.v) || 0, 1);
    return `<div style="display:grid;grid-template-columns:120px minmax(0,1fr) 110px;gap:10px;align-items:center">
      <span class="eb">${label}</span>
      <span style="display:flex;flex-direction:column;gap:3px"><span class="bar" style="height:10px"><span style="width:${(cur / mx) * 100}%;background:${col}"></span></span>${old ? `<span class="bar" style="height:6px;opacity:.5"><span style="width:${(old.v / mx) * 100}%;background:${col}"></span></span>` : ''}</span>
      <span class="num" style="text-align:right">${nf(cur)}${old ? `<br><span class="soft" style="font-size:12px">${nf(old.v)}</span>` : ''}</span></div>`;
  };
  const head = y.nextState
    ? `<span class="num amber" style="font-size:36px">Faltan ${nf(y.remaining)} PC</span><span class="soft" style="font-size:15px">${esc(y.name)} está ${esc((PP_STATE[y.state] || y.state).toLowerCase())} al ${pct(y.progress)}. Al llegar al 100 % sube a ${esc(PP_STATE[y.nextState])} en el siguiente corte del jueves y el sobrante pasa al estado nuevo.</span>`
    : `<span class="num amber" style="font-size:36px">Nivel máximo</span><span class="soft" style="font-size:15px">${esc(y.name)} es Stronghold al ${pct(y.progress)}. El progreso protege el sistema frente al undermining.</span>`;
  const main = `
    <main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">
      <section class="pn card" style="border-left:3px solid var(--amber)">
        <span class="eb" style="display:flex;align-items:center;gap:6px">${powerEmblem(y.power, 20)}Control del sistema · ${esc(y.power || '—')}${y.stale ? ' · <span class="yellow">datos de un ciclo anterior</span>' : ''}</span>
        <span class="ti nowrap" style="font-size:32px">${esc(y.name)}</span>
        <div style="display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:20px;align-items:end">
          <div style="display:flex;flex-direction:column;gap:6px">${head}</div>
          <div style="display:flex;flex-direction:column;gap:4px;text-align:right"><span class="eb">Siguiente estado</span><span class="va" style="font-size:22px">${esc(y.nextState ? PP_STATE[y.nextState] : '—')}</span><span class="eb dim" style="font-size:10px">Tope ${nf(y.cap)} PC · datos ${String(y.at).slice(0, 10)} ${hhmm(y.at)} UTC</span></div>
        </div>
      </section>
      <section class="pn card">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Progreso · ${esc(PP_STATE[y.state] || y.state)}</span><span class="num amber" style="font-size:34px">${pct(y.progress)}</span></div>
        <div style="display:flex;gap:4px">${segs}</div>
        <div style="display:flex;justify-content:space-between">${scale}</div>
        <div style="display:flex;gap:18px;flex-wrap:wrap"><span class="eb"><span style="color:#2a7fa3">■</span> Antes del ciclo · ${pct(y.baseProgress)}</span><span class="eb"><span class="cyan">■</span> Ganado este ciclo</span><span class="eb"><span class="red">■</span> Perdido</span></div>
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
          ${stat('Puntos de control', `${nf(y.totalCp)}`)}${stat('Refuerzo', `+${nf(y.reinforcement)}`, 'cyan')}${stat('Undermining', y.undermining ? `−${nf(y.undermining)}` : '0', y.undermining ? 'red' : '')}${stat('Neto del ciclo', `${y.net >= 0 ? '+' : '−'}${nf(Math.abs(y.net))}`, y.net >= 0 ? 'cyan' : 'red')}
        </div>
      </section>
      ${ppTabsCard(s, v, p, y)}
    </main>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 460px;gap:12px;min-height:0">${main}${right}</div>`;
}

/* Powerplay: sistemas conocidos (control y adquisición), de más reciente a más antiguo */
function ppKnownSystems(s, p) {
  const out = [];
  for (const [name, list] of Object.entries(s.powerplay.systems || {})) { const x = list[list.length - 1]; out.push({ name, at: x.at, label: `${PP_STATE[x.control.state] || x.control.state} · ${nf(x.control.progress * 100, 1)} %` }); }
  for (const [name, list] of Object.entries(s.powerplay.conflicts || {})) {
    if (s.powerplay.systems && s.powerplay.systems[name]) continue;
    const x = list[list.length - 1]; const mine = x.powers.find((q) => q.power === p.pilot.power); const lead = mine || x.powers[0];
    out.push({ name, at: x.at, label: `Adquisición · ${lead ? `${mine ? 'tú' : String(lead.power).split(' ').pop()} ${nf(lead.progress * 100, 1)} %` : '—'}` });
  }
  return out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

/* Adquisición: cada potencia frente a los 120.000 PC para reclamar el sistema */
function ppAcquisitionCards(A, p) {
  const pct = (x) => `${nf(x * 100, 1)} %`;
  const mine = A.powers.find((x) => x.mine);
  const head = mine
    ? (mine.cp >= A.cap ? `<span class="num cyan" style="font-size:36px">Umbral alcanzado</span><span class="soft" style="font-size:15px">Tu potencia tiene ${nf(mine.cp)} PC. Si es la que más tiene en el corte del jueves, el sistema pasa a ser suyo.</span>`
      : `<span class="num amber" style="font-size:36px">Faltan ${nf(mine.toClaim)} PC</span><span class="soft" style="font-size:15px">Tu potencia lleva ${nf(mine.cp)} de 120.000 PC. Al llegar, se lo queda en el corte del jueves si es la que más tiene; si no llega, lo hecho se guarda para el ciclo siguiente.</span>`)
    : `<span class="num amber" style="font-size:36px">${A.leader ? `${esc(A.leader.power)} · ${pct(A.leader.progress)}` : 'Sin progreso'}</span><span class="soft" style="font-size:15px">${p.pilot.power ? `${esc(p.pilot.power)} no tiene progreso aquí todavía. Para empezar, el sistema debe estar a 20 al de un sistema fortificado de tu potencia o a 30 al de un Stronghold.` : 'Sistema sin potencia: las potencias compiten por quedárselo.'}</span>`;
  const rows = A.powers.slice(0, 4).map((x) => {
    const w = Math.min(1, x.cp / A.cap) * 100;
    const prev = A.previous && A.previous.powers.find((q) => q.power === x.power);
    return `<div style="display:grid;grid-template-columns:230px minmax(0,1fr) 150px;gap:12px;align-items:center">
      <span class="va nowrap ${x.mine ? 'amber' : ''}" style="font-size:16px;display:flex;align-items:center;gap:8px">${powerEmblem(x.power, 24)}${esc(x.power)}</span>
      <span style="position:relative;height:16px;background:#0c1b2e;border:1px solid var(--line2);border-radius:2px;display:block">
        <span style="position:absolute;left:0;top:0;bottom:0;width:${w}%;background:${x.mine ? 'var(--amber)' : 'var(--cyan)'}"></span>
        <span style="position:absolute;left:${(A.contest / A.cap) * 100}%;top:-4px;bottom:-4px;width:2px;background:#ffcf5a" title="35.000 PC: disputado"></span>
      </span>
      <span class="num" style="text-align:right">${nf(x.cp)} PC<br><span class="soft" style="font-size:12px">${pct(x.progress)}${prev ? ` · antes ${pct(prev.progress)}` : ''}</span></span>
    </div>`;
  }).join('');
  return `<section class="pn card" style="border-left:3px solid var(--amber)">
      <span class="eb">Adquisición · sistema sin potencia${A.stale ? ' · <span class="yellow">datos de un ciclo anterior</span>' : ''}</span>
      <span class="ti nowrap" style="font-size:32px">${esc(A.name)}</span>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:20px;align-items:end">
        <div style="display:flex;flex-direction:column;gap:6px">${head}</div>
        <div style="display:flex;flex-direction:column;gap:4px;text-align:right"><span class="eb">Estado</span><span class="va ${A.contested ? 'yellow' : ''}" style="font-size:22px">${A.contested ? 'Disputado' : 'En adquisición'}</span><span class="eb dim" style="font-size:10px">Reclamar 120.000 PC · datos ${String(A.at).slice(0, 10)} ${hhmm(A.at)} UTC</span></div>
      </div>
    </section>
    <section class="pn card">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Potencias que lo intentan</span><span class="eb">faltan ${fmtCut(p.nextCut)} para el corte</span></div>
      ${rows}
      <span class="note">Barra: puntos de control de cada potencia frente a 120.000. Marca amarilla: 35.000 PC; si dos potencias la pasan, el sistema queda disputado y se abren zonas de combate de Powerplay. En el corte se lo queda la que más tenga, si llega a 120.000; si no, el progreso sigue en el ciclo siguiente.</span>
    </section>`;
}

/* Qué da méritos en cada tipo de sistema (guía de Powerplay 2.0 de Inara, logbook 84502; orientativa) */
const PP_ACT = {
  reinforcement: {
    acts: [['Caza de recompensas (cuenta al matar, no al cobrar)', 'combat'], ['Cazar naves de otras potencias', 'combat'], ['Comercio con margen de al menos el 40 %, vendido aquí', 'finance'], ['Vender lo minado en este mismo sistema', 'finance'], ['Transportar mercancías de Powerplay', 'finance'], ['Vender datos de exploración (unos 450.000 CR o más)', 'finance'], ['Vender datos de exobiología', 'finance'], ['Escanear megabarcos (uplog)', 'covert'], ['Hackear holopantallas', 'covert'], ['Reactivar asentamientos apagados', null], ['Escanear naves y estelas', null], ['Misiones de donación', null]],
    ethos: { combat: ['Jerome Archer', 'Arissa Lavigny-Duval', 'Denton Patreus', 'Yuri Grom', 'Archon Delaine'], finance: ['Felicia Winters', 'Aisling Duval', 'Edmund Mahon', 'Li Yong-Rui'], covert: ['Zemina Torval', 'Nakato Kaine', 'Pranav Antal'] },
    no: 'Sin méritos ahora: mercancías raras, entregas de datos o bienes de Odyssey, cápsulas de escape y rescate.',
  },
  undermining: {
    acts: [['Cazar naves de otras potencias (aquí es ilegal: recompensa, pero sin notoriedad)', 'combat'], ['Vender mercancías de menos de 500 CR/t', 'finance'], ['Vender lo minado en este mismo sistema', 'finance'], ['Transportar mercancías de Powerplay', 'finance'], ['Subir malware de Powerplay a puertos de datos', 'covert'], ['Hackear holopantallas', 'covert'], ['Escanear megabarcos (uplog)', 'covert'], ['Cometer delitos', 'covert'], ['Reactivar asentamientos apagados', 'social']],
    ethos: { covert: ['Jerome Archer', 'Yuri Grom'], finance: ['Felicia Winters', 'Zemina Torval', 'Li Yong-Rui'], combat: ['Arissa Lavigny-Duval', 'Edmund Mahon', 'Denton Patreus', 'Archon Delaine'], social: ['Aisling Duval', 'Nakato Kaine', 'Pranav Antal'] },
    no: 'Aquí la caza de recompensas no da méritos. Socavar rinde menos cuanto más fuerte es el sistema y más lejos está de los sistemas de tu potencia.',
  },
  acquisition: {
    acts: [['Caza de recompensas', 'combat'], ['Zonas de combate de Powerplay (solo si está disputado)', 'combat'], ['Cazar naves de otras potencias', 'combat'], ['Vender lo minado en tu sistema fortificado (a 20 al o menos) o Stronghold (a 30 al)', 'finance'], ['Transportar mercancías de Powerplay desde un sistema tuyo en ese alcance', 'finance'], ['Reactivar asentamientos apagados', 'social'], ['Escanear megabarcos (uplog)', 'covert'], ['Hackear holopantallas', 'covert'], ['Subir malware recogido en un sistema tuyo en alcance', 'covert'], ['Escanear naves y estelas (solo si está disputado)', null], ['Comercio con mucho margen (la guía no lo confirma)', 'finance']],
    ethos: { combat: ['Jerome Archer', 'Archon Delaine'], social: ['Felicia Winters', 'Arissa Lavigny-Duval', 'Aisling Duval', 'Nakato Kaine', 'Pranav Antal', 'Li Yong-Rui'], finance: ['Denton Patreus', 'Zemina Torval', 'Edmund Mahon'], covert: ['Yuri Grom'] },
    no: 'El sistema tiene que estar a 20 al de uno fortificado de tu potencia o a 30 al de un Stronghold.',
  },
};
const PP_ETHOS = { combat: 'Combate', finance: 'Finanzas', covert: 'Encubierto', social: 'Social' };

function ppTabsCard(s, v, p, y) {
  const nw = v.live ? v.live.bgsUnseen : 0;
  const watchTab = ['watch', `Vigilados${nw ? ` · ${nw}` : ''}`];
  const tabs = y ? [['hist', 'Historial'], ['act', 'Qué da méritos'], ['mine', 'Tus méritos'], watchTab] : [['act', 'Qué da méritos'], ['mine', 'Tus méritos'], watchTab];
  if (!tabs.some(([k]) => k === ui.ppTab)) ui.ppTab = tabs[0][0];
  const tabRow = `<span style="display:flex;gap:6px">${tabs.map(([k, t]) => `<button type="button" class="tab small ${ui.ppTab === k ? 'on' : ''}" data-pptab="${k}">${t}</button>`).join('')}</span>`;
  let right = ''; let body = '';
  if (ui.ppTab === 'hist') {
    right = `<span class="eb">Corte semanal · jueves 07:00 UTC · faltan ${fmtCut(p.nextCut)}</span>`;
    body = ppHistBody(s, p, y);
  } else if (ui.ppTab === 'watch') {
    right = `<span class="eb ${v.live && v.live.status && v.live.status.connected ? 'cyan' : 'dim'}">${esc(liveStatusText(v.live))}</span>`;
    body = ppWatchBody(s, v);
  } else if (ui.ppTab === 'act') {
    const here = v.trade.pp.kind;
    if (ui.ppActFor !== p.tracked) { ui.ppActFor = p.tracked; ui.ppActKind = null; }
    // por defecto, el tipo del sistema que estás viendo (el seguido), no el de donde estás
    const shown = p.acquisition ? 'acquisition' : y && y.power ? (y.power === p.pilot.power ? 'reinforcement' : 'undermining') : null;
    const kind = ui.ppActKind || shown || here || 'reinforcement';
    const D = PP_ACT[kind];
    const power = p.pilot.power;
    const myEthos = Object.keys(D.ethos).filter((k) => D.ethos[k].includes(power));
    right = `<span style="display:flex;gap:6px">${Object.keys(PP_ACT).map((k) => `<button type="button" class="tab small ${kind === k ? 'on' : ''}" data-ppact="${k}">${PP_KIND[k][0]}${k === here ? ' · aquí' : ''}</button>`).join('')}</span>`;
    const acts = D.acts.map(([t, e]) => {
      const bonus = e && D.ethos[e] && D.ethos[e].includes(power);
      return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) 110px 120px;gap:10px;align-items:center;padding:5px 12px;font-size:14px">
        <span>${esc(t)}</span><span class="eb ${e ? '' : 'dim'}" style="font-size:10px">${e ? PP_ETHOS[e] : '—'}</span><span class="eb ${bonus ? 'cyan' : 'dim'}" style="font-size:11px;text-align:right">${bonus ? '+50 % estimado' : ''}</span></div>`;
    }).join('');
    body = `<div style="display:flex;flex-direction:column;gap:3px">${acts}</div>
      <span class="note">${power ? (myEthos.length ? `${esc(power)} tiene aquí la ética ${myEthos.map((k) => PP_ETHOS[k]).join(' y ')}: esas actividades dan un 50 % más de méritos (estimado).` : `${esc(power)} no tiene ética con bonificación en este tipo de sistema.`) : 'No estás jurado a ninguna potencia.'} ${esc(D.no)} Datos de la guía de Powerplay 2.0 de Inara (orientativos).</span>`;
  } else {
    right = `<span class="eb">Desde el corte del jueves · ≈ PC = méritos ÷ 4 (exploración ÷ 6)</span>`;
    const per = fitN('ppmine', 6); const list = p.cycle || [];
    const pages = Math.max(1, Math.ceil(list.length / per)); ui.ppMinePage = Math.min(ui.ppMinePage || 0, pages - 1);
    const rows = list.slice(ui.ppMinePage * per, (ui.ppMinePage + 1) * per).map((b) => `<div class="in row" style="grid-template-columns:minmax(0,1fr) 140px 140px 150px;height:36px">
      <span class="va nowrap" style="padding-left:12px">${esc(b.system || '—')}</span>
      <span class="num" style="text-align:right">${nf(b.merits)}</span>
      <span class="num cyan" style="text-align:right">≈ ${nf(b.cp)} PC</span>
      <span class="num soft" style="text-align:right;padding-right:12px;font-size:13px">${String(b.last).slice(5, 10)} ${hhmm(b.last)}</span></div>`).join('');
    body = list.length ? `<div class="eb dim" style="display:grid;grid-template-columns:minmax(0,1fr) 140px 140px 150px;font-size:10px;padding:0 12px"><span>Sistema</span><span style="text-align:right">Méritos</span><span style="text-align:right">Puntos de control</span><span style="text-align:right">Último</span></div>
      <div style="display:flex;flex-direction:column;gap:4px">${rows}</div>
      <span style="display:flex;justify-content:space-between;align-items:center"><span class="note">Total del ciclo: ${nf(p.pilot.cycleMerits)} méritos ≈ ${nf(p.pilot.cycleCp)} PC. Lo que haces suma (refuerzo, adquisición) o resta (socavar) en el sistema donde lo ganas.</span>${pager2('ppmine', ui.ppMinePage, pages)}</span>`
      : '<div class="empty" style="font-size:15px">Aún no has ganado méritos en este ciclo.</div>';
  }
  return `<section class="pn card" style="flex:1;min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">${tabRow}${right}</div>
    ${body}
  </section>`;
}

function ppHistBody(s, p, y) {
  const pct = (x) => `${nf(x * 100, 1)} %`;
  const prev = y.previous;
  const bar = (label, cur, old, col) => {
    const mx = Math.max(cur || 0, (old && old.v) || 0, 1);
    return `<div style="display:grid;grid-template-columns:120px minmax(0,1fr) 110px;gap:10px;align-items:center">
      <span class="eb">${label}</span>
      <span style="display:flex;flex-direction:column;gap:3px"><span class="bar" style="height:10px"><span style="width:${(cur / mx) * 100}%;background:${col}"></span></span>${old ? `<span class="bar" style="height:6px;opacity:.5"><span style="width:${(old.v / mx) * 100}%;background:${col}"></span></span>` : ''}</span>
      <span class="num" style="text-align:right">${nf(cur)}${old ? `<br><span class="soft" style="font-size:12px">${nf(old.v)}</span>` : ''}</span></div>`;
  };
  return `${bar('Refuerzo', y.reinforcement, prev && { v: prev.reinforcement }, 'var(--cyan)')}
        ${bar('Undermining', y.undermining, prev && { v: prev.undermining }, 'var(--red,#ff4b4b)')}
        <span class="note">${prev ? `Barra clara: ciclo actual · barra oscura: ciclo anterior (datos del ${String(prev.at).slice(0, 10)}).` : 'Sin datos del ciclo anterior: aparecerán cuando entres en el sistema en dos semanas distintas.'}${y.stale ? ' Los datos son de antes del último corte: entra en el sistema para actualizarlos.' : ''}</span>
        <div style="display:flex;flex-direction:column;gap:4px;min-height:0;overflow:hidden;margin-top:6px">
          <div class="eb dim" style="display:grid;grid-template-columns:190px 140px minmax(0,1fr) 130px 130px;font-size:10px;padding:0 12px"><span>Fecha</span><span>Estado</span><span>Progreso</span><span style="text-align:right">Refuerzo</span><span style="text-align:right">Undermining</span></div>
          ${(s.powerplay.systems[y.name] || []).slice().reverse().slice(0, 7).map((x) => `<div class="in row" style="grid-template-columns:190px 140px minmax(0,1fr) 130px 130px;height:34px">
            <span class="num soft nowrap" style="padding-left:12px">${x.src ? `${String(x.at).slice(8, 10)}/${String(x.at).slice(5, 7)}` : String(x.at).slice(0, 10)} ${hhmm(x.at)}${x.src ? ` <span class="eb dim" style="font-size:9px" title="Dato de ${esc(SRC_ES[x.src] || x.src)}, no de tu visita">${esc(SRC_ES[x.src] || x.src)}</span>` : ''}</span>
            <span>${esc(PP_STATE[x.control.state] || x.control.state)}</span>
            <span style="display:flex;align-items:center;gap:8px"><span class="bar" style="flex:1;height:6px"><span style="width:${Math.min(1, x.control.progress) * 100}%;background:var(--amber)"></span></span><span class="num" style="width:64px;text-align:right">${pct(x.control.progress)}</span></span>
            <span class="num cyan" style="text-align:right">+${nf(x.control.reinforcement)}</span>
            <span class="num ${x.control.undermining ? 'red' : 'soft'}" style="text-align:right;padding-right:12px">${x.control.undermining ? `−${nf(x.control.undermining)}` : '0'}</span>
          </div>`).join('')}
        </div>`;
}

/* ---------- Combate ---------- */
const CB_PER = { kills: 6, cobrar: 3, masacre: 3, conflictos: 2, cerca: 5 };
function cbPager(key, page, pages) {
  return pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-cbpg="${key}" data-d="-1" ${page === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${page + 1}/${pages}</span><button type="button" class="pg" data-cbpg="${key}" data-d="1" ${page >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
}
function cbPage(key, list) {
  const per = fitN(`cb_${key}`, CB_PER[key], `[data-cbpg="${key}"]`); const pages = Math.max(1, Math.ceil(list.length / per));
  const k = `cb_${key}`; ui[k] = Math.min(ui[k] || 0, pages - 1);
  return { items: list.slice(ui[k] * per, ui[k] * per + per), pager: cbPager(key, ui[k], pages) };
}
function cbBar(label, pct, col) {
  const r = pct == null ? null : Math.max(0, Math.min(100, pct));
  return `<div style="display:flex;flex-direction:column;gap:4px"><div style="display:flex;justify-content:space-between"><span class="eb">${label}</span><span class="num" style="font-size:18px;color:${col}">${r == null ? '—' : `${nf(r)} %`}</span></div><span class="bar" style="height:10px"><span style="width:${r || 0}%;background:${col}"></span></span></div>`;
}
const agoText = (iso) => { if (!iso) return ''; const sec = Math.max(0, (Date.now() - Date.parse(iso)) / 1000); return sec < 60 ? 'ahora' : sec < 3600 ? `hace ${Math.round(sec / 60)} min` : `${String(iso).slice(0, 10)} ${hhmm(iso)}`; };

function cbAct(id, label, extra = '', icon = '') {
  const a = actAttrs(id);
  const ic = icon ? `<i class="nic nic-${icon}"></i><span class="lb">${label}</span>` : label;
  return `<button type="button" class="act${a.cls || ''} ${extra}${icon ? ' act-ic' : ''}" data-act="${id}" ${a.dis} title="${esc(a.title)}">${ic}${a.key ? `<span class="k">${esc(a.key)}</span>` : ''}</button>`;
}
/** Iconos de los comandos del caza (EDAssets). */
const FIGHTER_IC = { f_focus: 'attack_target', f_attack: 'engage_at_will', f_defend: 'defend', f_hold: 'hold_position', f_pos: 'maintain_formation', f_follow: 'follow_me', f_dock: 'recall_fighter', f_orders: 'switch' };
const FIGHTER = [['f_focus', 'Atacar mi objetivo'], ['f_attack', 'Atacar a discreción'], ['f_defend', 'Defenderme'], ['f_hold', 'Alto el fuego'], ['f_pos', 'Mantener posición'], ['f_follow', 'Seguirme'], ['f_dock', 'Volver a la nave'], ['f_orders', 'Abrir órdenes']];
/* ---------- SRV: vehículo, volver a la nave, materiales en bruto y controles ---------- */
const SRV_TOGGLES = [['Freno de mano', 'isSRVHandbrake', 'srv_brake'], ['Asist. conducción', 'isSRVDriveAssist', 'srv_assist'], ['Torreta', 'isSRVUsingTurretView', 'srv_turret'], ['Faros', 'areLightsOn', 'srv_lights'], ['Visión noct.', 'isNightVision', 'nightvision'], ['Recolector', 'isCargoScoopDeployed', 'srv_scoop'], ['Modo análisis', 'isHUDInAnalysisMode', 'srv_analysis']];
const SRV_ACTIONS = [['Llamar / despedir nave', 'srv_ship'], ['Fijar objetivo', 'srv_target'], ['Mapa del sistema', 'srv_sysmap'], ['Mapa galáctico', 'srv_galmap'], ['Expulsar carga', 'srv_eject']];
function screenSrv(s, v) {
  const V = v.srv; const st = s.status; const fl = st.flags || {};
  const inSrv = !!fl.isInSRV || V.deployed;
  const chip = (on, t, warn) => `<span class="chip ${on ? (warn ? 'warnon' : 'on') : ''}"><span class="dot ${on ? (warn ? 'warn' : 'on') : ''}"></span>${t}</span>`;
  const chips = indGrid([{ on: !!fl.isSRVHandbrake, l: 'Freno de mano' }, { on: !!fl.isSRVDriveAssist, l: 'Asistencia' }, { on: !!fl.isSRVUsingTurretView, l: 'Torreta' }, { on: !!fl.isSRVTurretRetracted, l: 'Torreta recogida' }, { on: !!fl.areLightsOn, l: 'Faros' }, { on: !!fl.isSRVHighBeam, l: 'Largas' }, { on: !!fl.isNightVision, l: 'Visión nocturna' }, { on: !!fl.isHUDInAnalysisMode, l: 'Análisis' }, { on: !!fl.isCargoScoopDeployed, l: 'Recolector' }], 4);
  const sh = V.ship;
  const shipLine = !sh ? 'Sin datos de dónde está tu nave (aparece al aterrizar).' : sh.present ? `Aparcada en ${esc(clean(sh.body) || 'la superficie')}` : 'Despedida: está en órbita hasta que la llames';
  const since = V.launchedAt ? ` · fuera desde las ${hhmm(V.launchedAt)}` : '';
  const head = `<section class="pn card" style="border-left:3px solid ${inSrv ? 'var(--cyan)' : 'var(--line2)'}">
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:20px;align-items:end">
        <div style="display:flex;flex-direction:column;gap:6px;min-width:0">
          <span class="eb">Vehículo de superficie${since}</span>
          <span class="ti nowrap" style="font-size:34px">${inSrv ? esc(V.name || 'SRV') : 'Sin SRV desplegado'}</span>
          <span class="soft nowrap" style="font-size:15px">${st.bodyName ? `${esc(clean(st.bodyName))}${st.latitude != null ? ` · ${nf(st.latitude, 4)}, ${nf(st.longitude, 4)}` : ''} · gravedad ${fmtGravity(s)}` : 'Baja a la superficie y despliega un SRV desde el panel derecho de la nave.'}</span>
        </div>
        <div class="in" style="display:flex;flex-direction:column;gap:4px;padding:12px 14px;border-left:3px solid ${sh && sh.present ? 'var(--cyan)' : 'var(--amber)'}">
          <span class="eb">Tu nave</span>
          <span class="va" style="font-size:17px">${shipLine}</span>
          ${V.shipNav && V.shipNav.sameBody && sh && sh.present ? `<span class="num cyan" style="font-size:20px">${fmtDist(V.shipNav.distance)} · rumbo ${nf(V.shipNav.bearing, 0)}°</span>` : ''}
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${chips}</div>
      ${V.kind === 'rhino' ? '<span style="display:flex;gap:10px;align-items:center"><span class="soft" style="font-size:14px">Con el Rhino se mina en la superficie: las zonas y los taladros están en Minería.</span><button type="button" class="tab small" data-goto="mineria">Abrir Minería</button></span>' : V.kind === 'nomad' ? '<span style="display:flex;gap:10px;align-items:center"><span class="soft" style="font-size:14px">La Nomad es para exobiología: minimapa, muestras y brújula en Exobiología.</span><button type="button" class="tab small" data-goto="exobiologia">Abrir Exobiología</button></span>' : ''}
    </section>`;

  // Brújula: a la nave o al destino fijado
  const hasTarget = !!v.surfaceNav; // tus coordenadas o el destino fijado en el juego
  const shipOk = !!(V.shipNav && sh && sh.present);
  let to = ui.srvTo || (hasTarget ? 'target' : 'ship');
  if (to === 'target' && !hasTarget) to = 'ship';
  const nav = to === 'target' ? v.surfaceNav : V.shipNav;
  const navOk = to === 'target' ? hasTarget : shipOk;
  const toTabs = `<span style="display:flex;gap:6px">${[['ship', 'A la nave', shipOk], ['target', 'Al destino', hasTarget]].map(([k, t, ok]) => `<button type="button" class="tab small ${to === k ? 'on' : ''}" data-srvto="${k}" ${ok ? '' : 'disabled'}>${t}</button>`).join('')}</span>`;
  const compass = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Brújula</span>${toTabs}</div>
      ${navOk ? compassBlock(s, nav) : `<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">${to === 'ship' ? (sh && !sh.present ? 'La nave está en órbita' : 'No sé dónde está tu nave') : 'Sin destino'}</span><span style="font-size:14px">${to === 'ship' ? (sh && !sh.present ? 'Llámala con «Llamar / despedir nave»: al aterrizar, la brújula te lleva hasta ella.' : 'La app guarda dónde aterriza la nave para guiarte de vuelta.') : 'Fija unas coordenadas en Órbita planetaria.'}</span></div>`}
    </section>`;

  // Materiales en bruto: 7 categorías × 4 grados
  const raw = V.raw; const known = raw.some((x) => x.count != null);
  const byCat = {}; for (const x of raw) (byCat[x.cat] = byCat[x.cat] || [])[x.grade - 1] = x;
  const cell = (x) => {
    if (!x) return '<span></span>';
    const f = x.count != null ? x.count / x.max : 0;
    const col = f >= 1 ? 'var(--cyan)' : f >= 0.5 ? '#2a7fa3' : f > 0 ? 'var(--amber)' : 'var(--line2)';
    return `<div class="in" style="display:flex;flex-direction:column;gap:3px;padding:5px 8px;${x.got ? 'border-color:var(--cyan)' : ''}">
      <span style="display:flex;justify-content:space-between;gap:6px"><span class="va nowrap" style="font-size:14px">${esc(x.name)}</span>${x.got ? `<span class="num cyan" style="font-size:12px">+${nf(x.got)}</span>` : ''}</span>
      <span style="display:flex;justify-content:space-between;align-items:center;gap:6px"><span class="bar" style="flex:1;height:5px"><span style="width:${Math.min(1, f) * 100}%;background:${col}"></span></span><span class="num soft" style="font-size:12px">${x.count != null ? nf(x.count) : '—'}/${x.max}</span></span>
    </div>`;
  };
  const grid = Object.keys(byCat).sort((a, b) => a - b).map((c) => `<span class="eb dim" style="font-size:10px;align-self:center">Elem. ${c}</span>${[0, 1, 2, 3].map((g) => cell(byCat[c][g])).join('')}`).join('');
  const mats = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Materiales en bruto</span><span class="eb">${V.collected.length ? `Esta salida: +${nf(V.collected.reduce((t, x) => t + x.n, 0))}` : 'Grado 1 → 4'}</span></div>
      <div style="display:grid;grid-template-columns:64px repeat(4,minmax(0,1fr));gap:5px">
        <span></span>${[1, 2, 3, 4].map((g) => `<span class="eb dim" style="font-size:10px;text-align:center">Grado ${g}</span>`).join('')}
        ${grid}
      </div>
      <span class="note" style="margin-top:auto">${known ? 'Cantidad que llevas / máximo. En cian, lo recogido en esta salida.' : 'Las cantidades aparecen al iniciar el juego (evento Materials).'} Los afloramientos y cristales se buscan con el escáner de ondas del SRV.</span>
    </section>`;

  const toggles = SRV_TOGGLES.map(([l, k, id]) => { const a = actAttrs(id); return `<button type="button" class="ctl ${fl[k] ? 'on' : ''}${a.cls || ''}" data-act="${id}" ${a.dis} title="${esc(a.title)}">${toggleHex(id)}<span class="ctl-lb" style="display:flex;align-items:center;gap:8px"><span class="dot ${fl[k] ? 'on' : ''}"></span>${l}</span>${a.key ? `<span class="k">${esc(a.key)}</span>` : ''}</button>`; }).join('');
  const actions = SRV_ACTIONS.map(([l, id]) => { const a = actAttrs(id); return `<button type="button" class="act${a.cls || ''}" data-act="${id}" ${a.dis} title="${esc(a.title)}">${l}${a.key ? `<span class="k">${esc(a.key)}</span>` : ''}</button>`; }).join('');
  const right = `<aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">
      <section class="pn card">
        <span class="ti" style="font-size:16px">Controles del SRV</span>
        <div style="display:grid;grid-template-columns:1fr;gap:6px">${toggles}</div>
        ${feedbackLine()}
      </section>
      <section class="pn card" style="flex:1;min-height:0">
        <span class="ti" style="font-size:16px">Acciones</span>
        <div style="display:grid;grid-template-columns:1fr;gap:6px">${actions}</div>
        <span class="note" style="margin-top:auto">Los botones pulsan tus teclas del juego (las del SRV). El estado de cada interruptor viene de Status.json.</span>
      </section>
    </aside>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:12px;min-height:0">
    <main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">${head}
      <div style="flex:1;display:grid;grid-template-columns:440px minmax(0,1fr);gap:12px;min-height:0">${compass}${mats}</div>
    </main>${right}</div>`;
}

/* ---------- CMDR: rangos, reputación, estadísticas y flota ---------- */
const LEGAL = { Clean: 'Limpio', IllegalCargo: 'Carga ilegal', Speeding: 'Exceso de velocidad', Wanted: 'Buscado', Hostile: 'Hostil', PassengerWanted: 'Pasajero buscado', Warrant: 'Orden de busca' };
const fmtTime = (sec) => { if (!sec) return '—'; const h = Math.floor(sec / 3600); return h >= 48 ? `${nf(Math.floor(h / 24))} d ${h % 24} h` : `${h} h ${Math.floor((sec % 3600) / 60)} min`; };
function fmtStat(r) {
  if (r.unit === 'cr') return fmtCr(r.value);
  if (r.unit === 'ly') return `${nf(r.value, 0)} al`;
  if (r.unit === 'm') return r.value >= 1000 ? `${nf(r.value / 1000, 1)} km` : `${nf(r.value)} m`;
  if (r.unit === 'time') return fmtTime(r.value);
  return nf(r.value);
}
function screenCmdr(s, v) {
  const C = v.cmdr;
  const box = (label, value, cls) => `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:10px 12px;min-width:0"><span class="eb" style="font-size:10px">${label}</span><span class="va nowrap ${cls || ''}" style="font-size:19px">${value}</span></div>`;
  const pp = v.powerplay.pilot;
  const head = `<section class="pn card" style="border-left:3px solid var(--amber)">
      <span class="eb">Comandante</span>
      <span class="ti nowrap" style="font-size:36px">${esc(C.name || '—')}</span>
      <div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px">
        ${box('Créditos', fmtCr(C.credits), 'cyan')}${box('Patrimonio', fmtCr(C.wealth))}${box('Escuadrón', C.squadron ? esc(C.squadron.name) : '—')}${box('Rango escuadrón', C.squadron && C.squadron.rank ? esc(C.squadron.rank) : '—')}${box('Powerplay', pp.power ? `${powerEmblem(pp.power, 20)} ${esc(pp.power)} · ${nf(pp.rank)}` : '—')}${box('Estado legal', esc(LEGAL[C.legalState] || C.legalState || '—'), C.legalState && C.legalState !== 'Clean' ? 'red' : '')}
      </div>
    </section>`;

  const rk = C.ranks.length ? C.ranks.map((r) => `<div class="in" style="display:flex;flex-direction:column;gap:5px;padding:9px 12px;min-width:0">
      <span style="display:flex;justify-content:space-between;gap:8px"><span class="eb">${r.label}</span><span class="num soft" style="font-size:12px">${r.progress != null ? `${nf(r.progress)} %` : ''}</span></span>
      <span class="va nowrap ${r.top ? 'amber' : ''}" style="font-size:19px">${esc(r.name || '—')}</span>
      <span class="bar" style="height:6px"><span style="width:${r.progress || 0}%;background:var(--amber)"></span></span>
      <span class="soft nowrap" style="font-size:12px">${r.next ? `Siguiente: ${esc(r.next)}` : 'Rango máximo'}</span>
    </div>`).join('') : '<div class="empty" style="grid-column:1/-1">Los rangos aparecen al iniciar el juego (evento Rank).</div>';
  const ranks = `<section class="pn card"><span class="ti" style="font-size:16px">Rangos</span><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${rk}</div></section>`;

  const repRows = C.rep.length ? C.rep.map((r) => {
    const x = r.value == null ? 0 : r.value; const w = Math.abs(x) / 2; const pos = x >= 0;
    const col = x >= 35 ? 'var(--cyan)' : x >= 4 ? '#2a7fa3' : x > -35 ? 'var(--soft)' : 'var(--red,#ff4b4b)';
    return `<div style="display:grid;grid-template-columns:130px minmax(0,1fr) 140px;gap:10px;align-items:center">
      <span class="va" style="font-size:16px">${r.label}</span>
      <span style="position:relative;height:12px;background:#0c1b2e;border:1px solid var(--line2);border-radius:2px;display:block"><span style="position:absolute;top:0;bottom:0;${pos ? 'left:50%' : `left:${50 - w}%`};width:${w}%;background:${col}"></span><span style="position:absolute;left:50%;top:-3px;bottom:-3px;width:1px;background:#56708e"></span></span>
      <span class="num" style="text-align:right">${r.level ? esc(r.level) : '—'} <span class="soft" style="font-size:12px">${r.value != null ? nf(r.value, 0) : ''}</span></span></div>`;
  }).join('') : '<div class="empty">Aparece al iniciar el juego (evento Reputation).</div>';
  const rep = `<section class="pn card"><span class="ti" style="font-size:16px">Reputación con las superpotencias</span>${repRows}<span class="note" style="margin-top:auto">De −100 (hostil) a +100 (aliado). Sube con misiones para cada superpotencia; los rangos de la Federación y el Imperio se ganan con sus misiones de ascenso.</span></section>`;

  const G = C.stats; let statCard;
  if (!G.length) statCard = '<section class="pn card"><span class="ti" style="font-size:16px">Estadísticas</span><div class="empty">Aparecen al iniciar el juego (evento Statistics).</div></section>';
  else {
    ui.cmdrStat = Math.max(0, Math.min(ui.cmdrStat || 0, G.length - 1));
    const g = G[ui.cmdrStat];
    statCard = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Estadísticas · ${g.label}</span>
        <span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-cmdrstat="-1">‹</button><span class="num soft" style="font-size:13px">${ui.cmdrStat + 1}/${G.length}</span><button type="button" class="pg" data-cmdrstat="1">›</button></span></div>
      <span style="display:flex;gap:4px;flex-wrap:wrap">${G.map((x, i) => `<button type="button" class="tab small ${i === ui.cmdrStat ? 'on' : ''}" data-cmdrstatgo="${i}">${x.label}</button>`).join('')}</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">${g.rows.map((r) => `<div class="in" style="display:flex;justify-content:space-between;gap:10px;padding:7px 12px;font-size:14px"><span class="nowrap">${esc(r.name)}</span><span class="num">${fmtStat(r)}</span></div>`).join('')}</div>
      <span class="note" style="margin-top:auto">Datos del juego al iniciar la partida${C.statsAt ? ` (${String(C.statsAt).slice(0, 10)} ${hhmm(C.statsAt)} UTC)` : ''}. Tiempo jugado: ${fmtTime(C.timePlayed)}.</span>
    </section>`;
  }

  // Flota
  const per = fitN('cmdrfleet', 9); const F = C.fleet;
  const pages = Math.max(1, Math.ceil(F.length / per)); ui.cmdrFleetPage = Math.min(ui.cmdrFleetPage || 0, pages - 1);
  const rows = F.slice(ui.cmdrFleetPage * per, (ui.cmdrFleetPage + 1) * per).map((x) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:7px 12px;${x.current ? 'border-color:var(--amber);border-left:3px solid var(--amber)' : ''}">
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:16px">${esc(x.name || shipName(x.type, x.typeName))}${x.current ? ' <span class="eb amber" style="font-size:10px">· pilotando</span>' : ''}</span>
      <span class="soft nowrap" style="font-size:12px">${x.name ? `${esc(shipName(x.type, x.typeName))} · ` : ''}${x.inTransit ? 'en traslado' : esc(x.station ? `${x.station} · ${x.system || ''}` : x.system || '—')}</span></span>
      <span class="num soft" style="font-size:13px;text-align:right">${x.value ? fmtCr(x.value) : ''}${x.hot ? '<br><span class="red" style="font-size:11px">caliente</span>' : ''}</span>
    </div>`).join('');
  const fleet = `<aside class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Tu flota · ${nf(F.length)}</span><span class="eb">${C.fleetValue ? fmtCr(C.fleetValue) : ''}</span></div>
      ${F.length ? `<div style="display:flex;flex-direction:column;gap:4px">${rows}</div>` : '<div class="empty" style="flex-direction:column;gap:6px;font-size:14px"><span>Abre el astillero en cualquier estación y la app verá todas tus naves y dónde están.</span></div>'}
      <span style="display:flex;justify-content:space-between;align-items:center;margin-top:auto"><span class="note">${C.fleetAt ? `Del astillero de ${esc(C.fleetStation || '—')} (${String(C.fleetAt).slice(0, 10)}), con los cambios de nave posteriores.` : ''}</span>${pager2('cmdrfleet', ui.cmdrFleetPage, pages)}</span>
    </aside>`;

  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 520px;gap:12px;min-height:0">
    <main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">${head}${ranks}
      <div style="flex:1;display:grid;grid-template-columns:minmax(0,0.85fr) minmax(0,1.15fr);gap:12px;min-height:0">${rep}${statCard}</div>
    </main>${fleet}</div>`;
}

/** Nombres cortos de especies (sin el género delante). Si al quitar la primera palabra dos coinciden (p. ej. "Luteolum Anemone" y "Croceum Anemone"), se usa el nombre completo. */
function shortSpList(list) {
  const short = list.map((x) => String(x.species).split(' ').slice(1).join(' ') || x.species);
  return list.map((x, i) => (short.indexOf(short[i]) !== short.lastIndexOf(short[i]) ? x.species : short[i])).join(' · ');
}
/* ---------- Carrier: tu fleet carrier ---------- */
const fmtLeft = (ms) => { if (ms == null) return '—'; const t = Math.round(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
function carrierDistance(sys) {
  if (!sys) return null;
  ui.fcDist = ui.fcDist || {};
  // la distancia se calcula desde el sistema actual: la clave incluye ambos para no mostrar una distancia vieja tras saltar
  const here = (ui.snap && ui.snap.state && ui.snap.state.location && ui.snap.state.location.system) || '';
  const key = `${sys}|${here}`;
  const hit = ui.fcDist[key];
  if (hit && typeof hit === 'object' && hit.at && Date.now() - hit.at > 30000) delete ui.fcDist[key]; // un fallo se reintenta pasado un rato
  if (!(key in ui.fcDist)) {
    ui.fcDist[key] = undefined;
    const done = (d) => { ui.fcDist[key] = d == null ? { fail: true, at: Date.now() } : d; render(); };
    window.edbubble.system(sys).then((r) => done(r && r.ok && r.system ? r.system.distance : null)).catch(() => done(null));
  }
  const v = ui.fcDist[key];
  return v && typeof v === 'object' ? null : v;
}

/* ---------- Carrier: otros portanaves (EDDN) ---------- */
function fcRow(c, opts = {}) {
  const ago = c.t ? liveAgo(c.t) : 'sin datos aún';
  return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 10px">
    <span style="display:flex;flex-direction:column;min-width:0">
      <span class="va nowrap" style="font-size:15px">${c.name ? `${esc(c.name)} <span class="num amber" style="font-size:12px">${esc(c.cs)}</span>` : `<span class="num amber">${esc(c.cs)}</span>`}${c.fresh && opts.fresh !== false ? ' <span class="eb amber" style="font-size:10px">nuevo</span>' : ''}${c.bartender ? ' <span class="eb cyan" style="font-size:10px">bartender</span>' : ''}</span>
      <span class="eb dim nowrap" style="font-size:10px">${c.system ? `${esc(c.system)}${c.dist != null ? ` · ${nf(c.dist, 1)} al` : ''} · ${ago}${c.prev ? ` · antes en ${esc(c.prev)}` : ''}` : 'Aún no ha aparecido en EDDN'}</span>
    </span>
    <span style="display:flex;gap:4px">${c.system && opts.route !== false ? trRowBtns({ system: c.system, station: c.cs, distance: c.dist }, { label: 'Portanaves' }) : ''}<button type="button" class="tab small" data-fcfollow="${esc(c.cs)}" data-on="${c.followed ? '0' : '1'}" title="${c.followed ? 'Dejar de seguir' : 'Seguir: aviso cuando cambie de sistema'}">${c.followed ? '×' : 'Seguir'}</button></span>
  </div>`;
}

function screenCarrierOthers(s, v, hasOwn) {
  const L = v.live;
  const top = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="ti" style="font-size:20px">Otros portanaves · EDDN</span>
    <span style="display:flex;gap:8px;align-items:center"><span class="eb ${L && L.status && L.status.connected ? 'cyan' : 'dim'}">${esc(liveStatusText(L))}</span>${hasOwn ? '<button type="button" class="tab small" data-fctab="mine">Tu carrier</button>' : ''}</span></div>`;
  if (!L || !L.enabled) return `<section class="pn card">${top}<div class="empty" style="flex-direction:column;gap:10px"><span style="font-size:14px">Los datos en vivo están desactivados.</span><button type="button" class="tab small" data-goto="ajustes">Activar en Ajustes</button></div>${hasOwn ? '' : '<span class="note">No veo ningún fleet carrier tuyo: si tienes uno, aparece al iniciar el juego (evento CarrierLocation).</span>'}</section>`;
  const C = L.carriers;
  // seguidos
  const fper = fitN('fcfol', 11); const fpages = Math.max(1, Math.ceil(C.followed.length / fper)); ui.fcFolPage = Math.min(ui.fcFolPage || 0, fpages - 1);
  const followed = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Los que sigues</span>${pager2('fcfol', ui.fcFolPage, fpages)}</div>
      <div style="display:flex;gap:6px"><input id="fc-follow" class="search" type="text" spellcheck="false" autocomplete="off" maxlength="7" placeholder="Indicativo (XXX-XXX)" value="${esc(ui.fcFollowText || '')}" style="flex:1;height:36px;font-size:15px"><button type="button" class="tab small" data-fcfollowadd="1" ${/^[A-Za-z0-9]{3}-[A-Za-z0-9]{3}$/.test(ui.fcFollowText || '') ? '' : 'disabled'} title="Escribe el indicativo de un portanaves (p. ej. el de tu flota o un amigo)">Seguir</button></div>
      <div style="display:flex;flex-direction:column;gap:4px">${C.followed.slice(ui.fcFolPage * fper, (ui.fcFolPage + 1) * fper).map((c) => fcRow(c)).join('') || '<span class="soft" style="font-size:14px;line-height:1.4">Sigue un portanaves (el de tu flota, el de un amigo) y la cabecera avisará cuando cambie de sistema. Lo verás cuando alguien lo detecte, atraque en él o compre en su mercado.</span>'}</div>
      <span class="note" style="margin-top:auto">Su posición sale de lo que envían otros comandantes por EDDN: puede tardar en aparecer si nadie pasa por allí.</span>
    </section>`;
  // en tu sistema y en tu destino
  const nmax = C.destName ? 6 : 13;
  const list = (arr, empty) => (arr.length ? arr.slice(0, nmax).map((c) => fcRow(c, { fresh: false })).join('') + (arr.length > nmax ? `<span class="eb dim">y ${arr.length - nmax} más</span>` : '') : `<span class="soft" style="font-size:13px">${empty}</span>`);
  const near = `<section class="pn card" style="min-height:0;overflow:hidden">
      <span class="ti" style="font-size:16px">En ${esc(L.here || 'tu sistema')}</span>
      <div style="display:flex;flex-direction:column;gap:4px">${list(C.here, 'Ningún portanaves visto aquí en los últimos dos días.')}</div>
      ${C.destName ? `<span class="ti" style="font-size:16px;margin-top:8px">En tu destino · ${esc(C.destName)}</span><div style="display:flex;flex-direction:column;gap:4px">${list(C.dest, 'Ningún portanaves visto allí en los últimos dos días.')}</div>` : ''}
    </section>`;
  // bartenders
  const bper = fitN('fcbar', 9); const bpages = Math.max(1, Math.ceil(L.bars.length / bper)); ui.fcBarPage = Math.min(ui.fcBarPage || 0, bpages - 1);
  const bars = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Bartenders cerca</span>${pager2('fcbar', ui.fcBarPage, bpages)}</div>
      <span class="eb dim">${L.wantMats.length ? `Te faltan ${nf(L.wantMats.length)} materiales para las mejoras de tu equipo` : 'Equipo sin mejoras pendientes alcanzables'} · menos de 100 al</span>
      <div style="display:flex;flex-direction:column;gap:4px">${L.bars.slice(ui.fcBarPage * bper, (ui.fcBarPage + 1) * bper).map((b) => `<div class="in" style="display:flex;flex-direction:column;gap:3px;padding:6px 10px;${b.match.length ? 'border-color:var(--cyandim)' : ''}">
          <span style="display:flex;justify-content:space-between;gap:8px"><span class="va nowrap" style="font-size:15px">${b.name ? `${esc(b.name)} <span class="num amber" style="font-size:12px">${esc(b.cs)}</span>` : `<span class="num amber">${esc(b.cs)}</span>`}${b.fresh ? ' <span class="eb amber" style="font-size:10px">nuevo</span>' : ''}</span>${trRowBtns({ system: b.system, station: b.cs, distance: b.dist }, { label: 'Bartender' })}</span>
          <span class="eb dim nowrap" style="font-size:10px">${esc(b.system)} · ${nf(b.dist, 1)} al · ${liveAgo(b.t)} · ${nf(b.count)} a la venta</span>
          ${b.match.length ? `<span class="cyan nowrap" style="font-size:13px" title="${esc(b.match.map((x) => `${x.name} · ${x.stock} · ${x.price} cr`).join('\n'))}">${b.match.slice(0, 4).map((x) => `${esc(x.name)} ×${nf(x.stock)}`).join(' · ')}${b.match.length > 4 ? ` y ${b.match.length - 4} más` : ''}</span>` : ''}
        </div>`).join('') || '<span class="soft" style="font-size:14px;line-height:1.4">Ningún bartender cerca todavía. Aparecen cuando un comandante abre el bartender de un portanaves con EDMC (u otra herramienta).</span>'}</div>
      <span class="note" style="margin-top:auto">En cian, lo que te falta para las mejoras de ingeniero de tu traje y tus armas (A pie).</span>
    </section>`;
  return `<div style="display:flex;flex-direction:column;gap:12px;min-height:0;height:100%">
      <section class="pn card">${top}</section>
      <div style="flex:1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;min-height:0">${followed}${near}${bars}</div>
    </div>`;
}

function screenCarrier(s, v) {
  const F = v.carrier;
  if (ui.fcTab === 'others' || (!F.has && ui.fcTab !== 'mine')) return screenCarrierOthers(s, v, F.has);
  if (!F.has) {
    return `<section class="pn card"><span class="ti" style="font-size:16px">Carrier</span><div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:20px;color:var(--soft)">No veo ningún fleet carrier tuyo</span><span style="font-size:15px">Si tienes uno, aparece al iniciar el juego (evento CarrierLocation). Los datos de combustible, espacio, finanzas y servicios llegan al abrir la gestión del carrier.</span></div></section>`;
  }
  const L = F.location || {};
  const dist = F.here ? 0 : carrierDistance(L.system);
  const box = (label, value, cls) => `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:10px 12px;min-width:0"><span class="eb" style="font-size:10px">${label}</span><span class="va nowrap ${cls || ''}" style="font-size:19px">${value}</span></div>`;
  const head = `<section class="pn card" style="border-left:3px solid var(--amber)">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px">
        <span style="display:flex;flex-direction:column;gap:4px;min-width:0"><span class="eb">Fleet carrier${F.decommission ? ' · <span class="red">desmantelamiento pendiente</span>' : ''}</span><span class="ti nowrap" style="font-size:34px">${esc(F.name || 'Tu carrier')}</span><span class="num amber" style="font-size:18px">${esc(F.callsign || '')}</span></span>
        <span style="display:flex;gap:8px"><button type="button" class="tab small" data-fctab="others">Otros portanaves${v.live && (v.live.carrierUnseen + v.live.barUnseen) ? ` · ${v.live.carrierUnseen + v.live.barUnseen}` : ''}</button>${F.callsign ? `<button type="button" class="tab small" data-copy="1" data-name="${esc(F.callsign)}">Copiar indicativo</button>` : ''}${L.system ? `<button type="button" class="tab small" data-copy="1" data-name="${esc(L.system)}">Copiar sistema</button>` : ''}</span>
      </div>
      <div style="display:grid;grid-template-columns:minmax(0,2fr) repeat(3,minmax(0,1fr));gap:8px">
        ${box('Está en', `${esc(L.system || '—')}${L.assumed ? ' <span class="soft" style="font-size:12px">(salto hecho)</span>' : ''}`)}${box('Distancia', F.here ? 'En tu sistema' : dist == null ? '—' : `${nf(dist, 1)} al`, F.here ? 'cyan' : '')}${box('Atraque', esc(F.docking || '—'))}${box('Capitán', esc(F.captain || '—'))}
      </div>
    </section>`;

  const J = F.jump;
  const jumpCard = `<section class="pn card" style="${J ? 'border-color:#8a5a1e' : ''}">
      <span class="ti" style="font-size:16px">Salto</span>
      ${J ? `<span class="eb">Salto programado a</span><span class="va nowrap" style="font-size:22px">${esc(J.system || '—')}</span><span class="soft nowrap" style="font-size:13px">${esc(J.body || '')}</span>
        <span class="num amber" style="font-size:48px;line-height:1">${fmtLeft(J.left)}</span><span class="soft" style="font-size:13px">Salida a las ${hhmm(J.departure)} UTC. Si estás a bordo, quédate atracado o despega antes.</span>`
      : `<span class="va" style="font-size:18px;color:var(--soft)">Sin salto programado</span>${F.lastJump ? `<span class="soft" style="font-size:14px">Último salto: ${esc(F.lastJump.system)} · ${String(F.lastJump.at).slice(0, 10)} ${hhmm(F.lastJump.at)}</span>` : ''}<span class="note" style="margin-top:auto">Al programar un salto en el juego, aquí verás la cuenta atrás.</span>`}
    </section>`;

  const fuelPct = F.fuel != null ? F.fuel / F.fuelMax : null;
  const fuelCard = `<section class="pn card">
      <span class="ti" style="font-size:16px">Tritio</span>
      <span class="num ${fuelPct != null && fuelPct < 0.2 ? 'red' : 'cyan'}" style="font-size:40px;line-height:1">${F.fuel != null ? `${nf(F.fuel)} t` : '—'}</span>
      <span class="bar" style="height:12px"><span style="width:${(fuelPct || 0) * 100}%;background:${fuelPct != null && fuelPct < 0.2 ? 'var(--red,#ff4b4b)' : 'var(--cyan)'}"></span></span>
      <span class="soft" style="font-size:13px">de ${nf(F.fuelMax)} t en el depósito · alcance ${F.jumpRange != null ? `${nf(F.jumpRange)} al` : '—'}</span>
      <span class="note" style="margin-top:auto">El tritio que llevas en la bodega del carrier no cuenta hasta que lo pasas al depósito.</span>
    </section>`;

  const S = F.space;
  const seg = (n, col, label) => (n ? `<span title="${label}" style="flex:${n};background:${col}"></span>` : '');
  const spaceCard = `<section class="pn card">
      <span class="ti" style="font-size:16px">Espacio</span>
      ${S ? `<span style="display:flex;height:16px;border:1px solid var(--line2);border-radius:2px;overflow:hidden;background:#0c1b2e">${seg(S.crew, '#56708e', 'Tripulación')}${seg(S.cargo, 'var(--amber)', 'Carga')}${seg(S.reserved, '#8a5a1e', 'Reservado')}${seg(S.ships, '#2a7fa3', 'Paquetes de naves')}${seg(S.modules, 'var(--cyan)', 'Paquetes de módulos')}${seg(S.free, '#0c1b2e', 'Libre')}</span>
        <div class="kv" style="font-size:15px">
          <span class="eb" style="font-size:10px">Libre</span><span class="num cyan">${nf(S.free)} t</span>
          <span class="eb" style="font-size:10px">Carga</span><span class="num amber">${nf(S.cargo)} t</span>
          <span class="eb" style="font-size:10px">Tripulación</span><span class="num">${nf(S.crew)} t</span>
          ${S.reserved ? `<span class="eb" style="font-size:10px">Reservado</span><span class="num">${nf(S.reserved)} t</span>` : ''}
          ${S.ships || S.modules ? `<span class="eb" style="font-size:10px">Paquetes</span><span class="num">${nf((S.ships || 0) + (S.modules || 0))} t</span>` : ''}
          <span class="eb" style="font-size:10px">Total</span><span class="num">${nf(S.total)} t</span>
        </div>` : '<div class="empty" style="font-size:14px">Abre la gestión del carrier en el juego para ver el espacio.</div>'}
    </section>`;

  const Fi = F.finance;
  const finCard = `<section class="pn card">
      <span class="ti" style="font-size:16px">Finanzas</span>
      ${Fi ? `<div class="kv" style="font-size:15px">
          <span class="eb" style="font-size:10px">Saldo</span><span class="num cyan">${fmtCr(Fi.balance)}</span>
          <span class="eb" style="font-size:10px">Reserva</span><span class="num">${fmtCr(Fi.reserve)}${Fi.reservePct != null ? ` <span class="soft" style="font-size:12px">(${nf(Fi.reservePct)} %)</span>` : ''}</span>
          <span class="eb" style="font-size:10px">Disponible</span><span class="num">${fmtCr(Fi.available)}</span>
          <span class="eb" style="font-size:10px">Tasas</span><span class="num soft">rearme ${nf(Fi.taxes.rearm || 0)} % · repostaje ${nf(Fi.taxes.refuel || 0)} % · reparación ${nf(Fi.taxes.repair || 0)} %</span>
        </div>` : '<div class="empty" style="font-size:14px">Abre la gestión del carrier para ver las finanzas.</div>'}
      ${F.statsAt ? `<span class="note" style="margin-top:auto">Datos de la gestión del carrier del ${String(F.statsAt).slice(0, 10)} ${hhmm(F.statsAt)} UTC.</span>` : ''}
    </section>`;

  const crew = F.crew.length ? F.crew.map((c) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 12px">
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px;${c.active ? '' : 'color:var(--soft)'}">${esc(c.label)}</span>${c.name ? `<span class="soft nowrap" style="font-size:12px">${esc(c.name)}</span>` : ''}</span>
      <span class="eb ${c.active ? (c.enabled ? 'cyan' : 'yellow') : 'dim'}" style="font-size:10px">${c.active ? (c.enabled ? 'Activo' : 'En pausa') : 'No instalado'}</span>
    </div>`).join('') : '<div class="empty" style="font-size:14px">Abre la gestión del carrier para ver los servicios.</div>';
  const per = fitN('fclog', 5); const LG = F.log;
  const lpages = Math.max(1, Math.ceil(LG.length / per)); ui.fcLogPage = Math.min(ui.fcLogPage || 0, lpages - 1);
  const logRows = LG.slice(ui.fcLogPage * per, (ui.fcLogPage + 1) * per).map((x) => `<div style="display:grid;grid-template-columns:96px minmax(0,1fr);gap:8px;font-size:13px"><span class="num soft">${String(x.at).slice(5, 10)} ${hhmm(x.at)}</span><span class="nowrap">${esc(x.text)}</span></div>`).join('');
  const right = `<aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">
      <section class="pn card" style="min-height:0;overflow:hidden">
        <span class="ti" style="font-size:16px">Servicios</span>
        <div style="display:flex;flex-direction:column;gap:3px">${crew}</div>
      </section>
      <section class="pn card" style="flex:1;min-height:0;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Registro</span>${pager2('fclog', ui.fcLogPage, lpages)}</div>
        ${LG.length ? `<div style="display:flex;flex-direction:column;gap:6px">${logRows}</div>` : '<span class="soft" style="font-size:14px">Saltos, tritio, servicios y movimientos de dinero del carrier.</span>'}
        ${F.squadron ? `<span class="note" style="margin-top:auto">Carrier del escuadrón: en ${esc(F.squadron.system || '—')}.</span>` : ''}
      </section>
    </aside>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:12px;min-height:0">
    <main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">${head}
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">${jumpCard}${fuelCard}</div>
      <div style="flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;min-height:0">${spaceCard}${finCard}</div>
    </main>${right}</div>`;
}

/* ---------- Cámara: botones de la cámara de la nave y la cámara libre, y ayuda ---------- */
function camBtn(id, label, big) {
  const a = actAttrs(id);
  return `<button type="button" class="act${a.cls || ''}" data-act="${id}" ${a.dis} title="${esc(a.title)}" style="${big ? 'min-height:64px;font-size:16px' : ''}">${label}${a.key ? `<span class="k">${esc(a.key)}</span>` : ''}</button>`;
}
function screenCamara(s, v) {
  const fl = s.status.flags || {};
  const where = fl.isOnFoot ? ['cam_foot', 'Cámara a pie'] : fl.isInSRV ? ['cam_srv', 'Cámara del SRV'] : ['cam_ship', 'Cámara de la nave'];
  const main = `<main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">
      <section class="pn card">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Abrir la cámara</span><span class="eb">${fl.isOnFoot ? 'Vas a pie' : fl.isInSRV ? 'Vas en el SRV' : 'Vas en la nave'}</span></div>
        <div style="display:grid;grid-template-columns:minmax(0,2fr) repeat(3,minmax(0,1fr));gap:8px">${camBtn(where[0], where[1], true)}${camBtn('cam_prev', '‹ Anterior', true)}${camBtn('cam_next', 'Siguiente ›', true)}${camBtn('cam_quit', 'Salir', true)}</div>
      </section>
      <section class="pn card">
        <span class="ti" style="font-size:16px">Cámaras fijas</span>
        <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => camBtn(`cam_${n}`, `Cámara ${n}`)).join('')}</div>
        <span class="note">Las diez posiciones de la cámara de la nave (dentro y alrededor). Desde cualquiera de ellas puedes pasar a la cámara libre.</span>
      </section>
      <section class="pn card" style="flex:1;min-height:0">
        <span class="ti" style="font-size:16px">Cámara libre</span>
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${camBtn('cam_free', 'Cámara libre', true)}${camBtn('cam_hud', 'Ocultar interfaz', true)}${camBtn('cam_rel', 'Fijar a la nave', true)}${camBtn('cam_world', 'Fijar al mundo', true)}${camBtn('cam_fast', 'Más velocidad')}${camBtn('cam_slow', 'Menos velocidad')}${camBtn('cam_zin', 'Acercar')}${camBtn('cam_zout', 'Alejar')}${camBtn('cam_fup', 'Más desenfoque')}${camBtn('cam_fdown', 'Menos desenfoque')}</div>
        <span style="margin-top:auto">${feedbackLine()}</span>
      </section>
    </main>`;
  const H = ui.controls && ui.controls.cameraHelp;
  const helpRows = H ? H.map((g) => `<span class="eb" style="margin-top:4px">${g.group}</span>${g.items.map((x) => `<div style="display:flex;justify-content:space-between;gap:10px;font-size:13px;padding:1px 0"><span class="nowrap">${esc(x.label.replace(/^Cámara( libre)?: /, ''))}</span><span class="num ${x.key ? (x.key === 'mando' ? 'soft' : 'cyan') : 'dim'}" style="font-size:12px">${x.key ? esc(x.key) : 'sin asignar'}</span></div>`).join('')}`).join('') : '<span class="soft" style="font-size:14px">Cargando tus controles…</span>';
  const right = `<aside class="pn card" style="min-height:0;overflow:hidden">
      <span class="ti" style="font-size:16px">Ayuda</span>
      <div style="display:flex;flex-direction:column;gap:5px;font-size:13px;line-height:1.35">
        <span>1. Abre la cámara de la nave y elige una de las diez posiciones fijas.</span>
        <span>2. Pasa a la cámara libre para moverla por donde quieras; la nave se queda parada.</span>
        <span>3. «Fijar a la nave» hace que la cámara viaje con ella; «Fijar al mundo», que se quede en su sitio mientras la nave se mueve.</span>
        <span>4. Captura de pantalla: F10 (Alt+F10 en alta resolución). Ctrl+Alt+G oculta toda la interfaz fuera de la cámara.</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:1px">${helpRows}</div>
      <span class="note" style="margin-top:auto">Teclas de tu preset de controles. «mando»: asignado solo al HOTAS o al mando.</span>
    </aside>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 460px;gap:12px;min-height:0">${main}${right}</div>`;
}

/* ---------- Utilidades: accesos directos, calculadoras, relojes y enlaces rápidos ---------- */
const LINK_PAGE = 18;
/** Cargas por IPC que fallan: se reintentan con espera (5 s, 10 s, 20 s) y se abandonan tras 3 fallos, para no repetirlas en cada render. */
const loadFail = {};
function loadBlocked(key) { const f = loadFail[key]; return !!f && (f.n >= 3 || Date.now() < f.until); }
function loadFailed(key) { const f = loadFail[key] || { n: 0 }; f.n += 1; f.until = Date.now() + 5000 * 2 ** (f.n - 1); loadFail[key] = f; }
function loadLinks() { ui.linksLoading = true; window.edbubble.links().then((l) => { ui.links = l || []; ui.linksLoading = false; delete loadFail.links; render(); }).catch(() => { ui.linksLoading = false; loadFailed('links'); }); }
function linkTile(l, edit) {
  const ico = l.iconData ? `<img src="${l.iconData}" alt="" style="width:56px;height:56px;object-fit:contain">` : `<span class="ti" style="width:56px;height:56px;display:flex;align-items:center;justify-content:center;font-size:30px;border:1px solid var(--line2);border-radius:4px">${esc((l.name || '?').slice(0, 1).toUpperCase())}</span>`;
  return `<button type="button" class="in" data-linkid="${esc(l.id)}" title="${esc(l.target)}" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:8px;min-width:0;cursor:pointer;${edit ? 'border-style:dashed;border-color:var(--amber)' : ''}${ui.linkEdit && ui.linkEdit.id === l.id ? ';background:#2a1c0c' : ''}">
    ${ico}<span class="va nowrap" style="font-size:13px;max-width:100%">${esc(l.name || l.target)}</span></button>`;
}
function linkEditor() {
  const E = ui.linkEdit;
  const kindBtn = (k, t) => `<button type="button" class="tab small ${E.kind === k ? 'on' : ''}" data-linkkind="${k}">${t}</button>`;
  const ico = E.iconData ? `<img src="${E.iconData}" alt="" style="width:64px;height:64px;object-fit:contain">` : '<span class="soft" style="width:64px;height:64px;display:flex;align-items:center;justify-content:center;border:1px dashed var(--line2);font-size:11px">Sin icono</span>';
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:18px">
    <div style="display:flex;flex-direction:column;gap:8px;min-width:0">
      <span style="display:flex;gap:6px;align-items:center"><span class="ti" style="font-size:16px;margin-right:8px">${E.isNew ? 'Nuevo acceso' : 'Editar acceso'}</span>${kindBtn('url', 'Web')}${kindBtn('file', 'Programa o archivo')}</span>
      <input id="link-name" class="search" type="text" maxlength="40" spellcheck="false" placeholder="Nombre" value="${esc(E.name)}">
      ${E.kind === 'url' ? `<input id="link-target" class="search" type="text" spellcheck="false" placeholder="Dirección (ej. inara.cz)" value="${esc(E.target)}">`
        : `<span style="display:flex;gap:8px;align-items:center"><button type="button" class="nav-btn" style="width:170px" data-linkact="pickfile">Elegir programa…</button><span class="soft nowrap" style="font-size:12px;min-width:0" title="${esc(E.target)}">${esc(E.target || 'Ninguno elegido')}</span></span>`}
      ${E.error ? `<span class="eb red">${esc(E.error)}</span>` : ''}
    </div>
    <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-start">
      <span class="eb">Icono</span>
      <span style="display:flex;gap:10px;align-items:center">${ico}<span style="display:flex;flex-direction:column;gap:4px"><button type="button" class="tab small" data-linkact="pickicon">Elegir imagen…</button>${E.icon ? '<button type="button" class="tab small" data-linkact="noicon">Quitar icono</button>' : ''}</span></span>
      <span style="display:flex;gap:6px;margin-top:14px"><button type="button" class="tab small on" data-linkact="save">Guardar</button><button type="button" class="tab small" data-linkact="cancel">Cancelar</button>${E.isNew ? '' : '<button type="button" class="tab small" data-linkact="delete" style="color:var(--red,#ff4b4b)">Borrar</button>'}</span>
    </div>
  </div>`;
}
function utilClocks(s, v) {
  const now = new Date();
  const two = (n) => String(n).padStart(2, '0');
  const gameDate = `${two(now.getUTCDate())}/${two(now.getUTCMonth() + 1)}/${now.getUTCFullYear() + 1286}`;
  const left = (ms) => { const t = Math.max(0, ms); const d = Math.floor(t / 86400000); const h = Math.floor((t % 86400000) / 3600000); const m = Math.floor((t % 3600000) / 60000); return `${d ? `${d} d ` : ''}${h} h ${two(m)} min`; };
  const cut = v.powerplay.nextCut;
  const sess = s.session.startedAt ? Date.now() - Date.parse(s.session.startedAt) : null;
  const row = (label, value, sub) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 12px"><span style="display:flex;flex-direction:column"><span class="eb" style="font-size:10px">${label}</span>${sub ? `<span class="soft" style="font-size:11px">${sub}</span>` : ''}</span><span class="num" style="font-size:18px">${value}</span></div>`;
  return `<section class="pn card">
      <span class="ti" style="font-size:16px">Relojes y ciclos</span>
      ${row('Hora del juego (UTC)', `${two(now.getUTCHours())}:${two(now.getUTCMinutes())}:${two(now.getUTCSeconds())}`, gameDate)}
      ${row('Hora local', `${two(now.getHours())}:${two(now.getMinutes())}`)}
      ${row('Corte de Powerplay', left(cut - Date.now()), 'Jueves 07:00 UTC')}
      ${row('Mantenimiento semanal', left(cut - Date.now()), 'Los jueves por la mañana (UTC); el juego cierra unas horas')}
      ${row('Esta sesión', sess != null ? left(sess) : '—', s.session.startedAt ? `Desde las ${hhmm(s.session.startedAt)} UTC` : 'Al iniciar el juego')}
      <span class="note">El tick diario del BGS no tiene hora fija; el juego no lo anuncia en el diario.</span>
    </section>`;
}
function utilQuickLinks(s) {
  const L = s.location; const sys = clean(L.system); const st = s.station || null;
  const docked = L.docked && st;
  const btn = (attrs, label, on) => `<button type="button" class="nav-btn" ${attrs} ${on ? '' : 'disabled'}>${label}</button>`;
  const fb = ui.navFeedback && Date.now() - ui.navFeedback.at < 3000 ? `<span class="eb cyan">${esc(ui.navFeedback.text)}</span>` : '';
  return `<section class="pn card">
      <span class="ti" style="font-size:16px">Enlaces rápidos</span>
      <span class="eb">Sistema · ${esc(sys || '—')}</span>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">${btn('data-link="inara"', 'Inara', sys)}${btn('data-link="spansh"', 'Spansh', sys)}${btn('data-link="edsm"', 'EDSM', sys)}</div>
      <span class="eb">Estación · ${docked ? esc(st.name) : 'no estás atracado'}</span>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">${btn(`data-stlink="inara"`, 'Inara', docked)}${btn(`data-stlink="spansh"`, 'Spansh', docked && st.marketId)}${btn(`data-copy="1" data-name="${esc(sys || '')}"`, 'Copiar sistema', sys)}</div>
      ${fb}
    </section>`;
}
const fmtMins = (sec) => { const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`; };
function utilCalc(s, v) {
  const tab = ui.calcTab || 'dist';
  const tabs = [['dist', 'Distancia'], ['range', 'Alcance de salto'], ['trip', 'Tiempo de viaje']].map(([k, t]) => `<button type="button" class="tab small ${tab === k ? 'on' : ''}" data-calctab="${k}">${t}</button>`).join('');
  const sh = s.ship; const lo = sh.loadout || {};
  const R0 = sh.maxJumpRange; const U = lo.UnladenMass; const capC = sh.cargoCapacity || 0; const capF = sh.fuelCapacity || 0;
  // alcance aproximado: inversamente proporcional a la masa (sin potenciador guardián exacto)
  const rangeWith = (cargo, fuel) => (R0 && U ? (R0 * (U + Math.min(capF, 8))) / (U + cargo + fuel) : null);
  const cargoNow = s.cargo ? s.cargo.count : 0; const fuelNow = s.status.fuelMain != null ? s.status.fuelMain : capF;
  let body = '';
  if (tab === 'dist') {
    const C = ui.calc || {}; const r = C.res;
    body = `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 120px;gap:8px">
        <input id="calc-a" class="search" type="text" spellcheck="false" placeholder="Desde (vacío: donde estás)" value="${esc(C.a || '')}">
        <input id="calc-b" class="search" type="text" spellcheck="false" placeholder="Hasta (sistema)" value="${esc(C.b || '')}">
        <button type="button" class="nav-btn" data-calcgo="1" style="color:#1a1402;background:var(--amber);border-color:var(--amber)">Calcular</button>
      </div>
      ${r ? (r.error ? `<span class="eb red">${esc(r.error)}</span>` : r.busy ? '<span class="soft">Buscando en Spansh…</span>' : `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Distancia', `${nf(r.d, 2)} al`, 'cyan')}${stat('Saltos con tu nave', r.jumps != null ? `≈ ${nf(r.jumps)}` : '—')}${stat('Tiempo', r.jumps != null ? `≈ ${fmtMins(r.jumps * 50)}` : '—')}</div><span class="soft" style="font-size:13px">${esc(r.a)} → ${esc(r.b)}. Saltos en línea recta con tu alcance actual; la ruta real puede necesitar alguno más.</span>`) : '<span class="soft" style="font-size:14px">Escribe dos sistemas (los nombres exactos) y pulsa Calcular. Coordenadas de Spansh.</span>'}`;
  } else if (tab === 'range') {
    const c = ui.calcCargo != null ? ui.calcCargo : cargoNow;
    body = R0 && U ? `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${stat('Vacío', `${nf(rangeWith(0, Math.min(capF, 8)), 2)} al`, 'cyan')}${stat('Ahora', `${nf(rangeWith(cargoNow, fuelNow), 2)} al`)}${stat(`Con ${nf(c)} t`, `${nf(rangeWith(c, capF), 2)} al`, 'amber')}${stat('Bodega llena', `${nf(rangeWith(capC, capF), 2)} al`)}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${[0, 0.25, 0.5, 0.75, 1].map((f) => { const t = Math.round(capC * f); return `<button type="button" class="tab small ${c === t ? 'on' : ''}" data-calccargo="${t}">${nf(t)} t</button>`; }).join('')}<button type="button" class="tab small" data-calccargo="${cargoNow}">Lo que llevas (${nf(cargoNow)} t)</button></div>
        <span class="soft" style="font-size:13px">${esc(shipName(sh.type, sh.typeLocalised))}: masa sin carga ${nf(U, 1)} t, bodega ${nf(capC)} t, tanque ${nf(capF)} t. Estimación por masa a partir del alcance máximo del juego (${nf(R0, 2)} al); «Con… t» supone el tanque lleno.</span>`
      : '<span class="soft" style="font-size:14px">Hace falta el equipamiento de tu nave (evento Loadout, al iniciar el juego o al cambiar de nave).</span>';
  } else {
    const d = ui.calcTripD != null ? ui.calcTripD : 1000;
    const r = rangeWith(cargoNow, fuelNow);
    const jumps = r ? Math.ceil(d / (r * 0.95)) : null;
    body = `<div style="display:flex;gap:6px;flex-wrap:wrap">${[100, 500, 1000, 5000, 10000, 22000].map((x) => `<button type="button" class="tab small ${d === x ? 'on' : ''}" data-calctrip="${x}">${nf(x)} al</button>`).join('')}</div>
      ${r ? `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Saltos', `≈ ${nf(jumps)}`, 'cyan')}${stat('A 45 s el salto', fmtMins(jumps * 45))}${stat('A 60 s el salto', fmtMins(jumps * 60))}</div>
        <span class="soft" style="font-size:13px">Con tu alcance actual (${nf(r, 2)} al) y un 5 % de margen. Una ruta de neutrones (en Exploración) lo reduce mucho en viajes largos.</span>` : '<span class="soft" style="font-size:14px">Hace falta el equipamiento de tu nave (evento Loadout).</span>'}`;
  }
  return `<section class="pn card" style="flex:1;min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Calculadoras</span><span style="display:flex;gap:6px">${tabs}</span></div>
      ${body}
    </section>`;
}
async function calcDistance(s) {
  const C = ui.calc = ui.calc || {};
  const a = (C.a || '').trim() || clean(s.location.system); const b = (C.b || '').trim();
  if (!a || !b) { C.res = { error: 'Escribe el sistema de destino' }; render(); return; }
  C.res = { busy: true }; render();
  const [ra, rb] = await Promise.all([window.edbubble.system(a), window.edbubble.system(b)]);
  const pa = ra && ra.ok && ra.system && ra.system.pos; const pb = rb && rb.ok && rb.system && rb.system.pos;
  if (!pa || !pb) { C.res = { error: `Spansh no conoce ${!pa ? a : b}` }; render(); return; }
  const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]);
  const sh = s.ship; const lo = sh.loadout || {};
  const r = sh.maxJumpRange && lo.UnladenMass ? (sh.maxJumpRange * (lo.UnladenMass + Math.min(sh.fuelCapacity || 0, 8))) / (lo.UnladenMass + (s.cargo ? s.cargo.count : 0) + (s.status.fuelMain != null ? s.status.fuelMain : sh.fuelCapacity || 0)) : null;
  C.res = { a: ra.system.name, b: rb.system.name, d, jumps: r ? Math.ceil(d / (r * 0.95)) : null };
  render();
}
function screenUtilidades(s, v) {
  if (!ui.links && !ui.linksLoading && !loadBlocked('links')) loadLinks();
  const list = ui.links || []; const edit = !!ui.linkEditMode;
  const all = edit ? [...list, { id: '__add', add: true }] : list;
  const pages = Math.max(1, Math.ceil(all.length / LINK_PAGE)); ui.linkPage = Math.min(ui.linkPage || 0, pages - 1);
  const slice = all.slice(ui.linkPage * LINK_PAGE, (ui.linkPage + 1) * LINK_PAGE);
  const tiles = slice.map((l) => (l.add ? '<button type="button" class="in" data-linkact="new" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border-style:dashed;cursor:pointer"><span class="ti" style="font-size:34px">+</span><span class="eb">Añadir</span></button>' : linkTile(l, edit)));
  while (tiles.length < LINK_PAGE) tiles.push('<span class="in" style="opacity:.35"></span>');
  const msg = ui.linkMsg && Date.now() - ui.linkMsg.at < 4000 ? `<span class="eb ${ui.linkMsg.ok ? 'cyan' : 'red'}">${esc(ui.linkMsg.text)}</span>` : '';
  const links = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Accesos directos</span>
        <span style="display:flex;gap:8px;align-items:center">${msg}${edit && ui.linkEdit && !ui.linkEdit.isNew ? `<button type="button" class="pg" data-linkmove="-1" title="Mover antes">‹</button><button type="button" class="pg" data-linkmove="1" title="Mover después">›</button>` : ''}${pager2('links', ui.linkPage, pages)}<button type="button" class="tab small ${edit ? 'on' : ''}" data-linkact="edit">${edit ? 'Terminar' : 'Editar'}</button></span></div>
      <div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:8px;flex:1;min-height:0">${tiles.join('')}</div>
      ${`<span class="note">${edit ? 'Pulsa un acceso para cambiarlo o «+» para añadir uno: una web o un programa de tu PC, con la imagen que quieras de icono.' : list.length ? 'Pulsa un acceso para abrirlo. «Editar» para añadir, cambiar u ordenar.' : 'Añade tus webs y programas (Inara, EDMC, EDDiscovery, Discord…) con «Editar».'}</span>`}
    </section>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:12px;min-height:0">
    <main style="display:grid;grid-template-rows:minmax(0,1.35fr) minmax(0,1fr);gap:12px;min-width:0;min-height:0">${links}${edit && ui.linkEdit ? `<section class="pn card" style="min-height:0;overflow:hidden">${linkEditor()}</section>` : utilCalc(s, v)}</main>
    <aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">${utilClocks(s, v)}${utilQuickLinks(s)}</aside>
  </div>`;
}

async function utilClick(b) {
  const d = b.dataset; const S = ui.snap && ui.snap.state;
  const say = (ok, text) => { ui.linkMsg = { ok, text, at: Date.now() }; render(); setTimeout(render, 4100); };
  if (d.calctab) { ui.calcTab = d.calctab; render(); return; }
  if (d.calcgo && S) { calcDistance(S); return; }
  if (d.calccargo != null) { ui.calcCargo = Number(d.calccargo); render(); return; }
  if (d.calctrip != null) { ui.calcTripD = Number(d.calctrip); render(); return; }
  if (d.stlink && S && S.station) { const ok = await window.edbubble.openStation({ site: d.stlink, name: S.station.name, market: S.station.marketId }); ui.navFeedback = { text: ok ? 'Abriendo en el navegador' : 'No se pudo abrir', at: Date.now() }; render(); setTimeout(render, 3100); return; }
  if (d.linkmove && ui.linkEdit) { await window.edbubble.linkMove(ui.linkEdit.id, Number(d.linkmove)); loadLinks(); return; }
  if (d.linkkind && ui.linkEdit) { ui.linkEdit.kind = d.linkkind; ui.linkEdit.target = ''; render(); return; }
  if (d.linkid) {
    const l = (ui.links || []).find((x) => x.id === d.linkid); if (!l) return;
    if (ui.linkEditMode) { ui.linkEdit = { ...l, isNew: false, error: null }; render(); return; }
    const r = await window.edbubble.linkOpen(l.id);
    say(r.ok, r.ok ? `Abriendo ${l.name || l.target}` : r.error);
    return;
  }
  const a = d.linkact;
  if (a === 'edit') { ui.linkEditMode = !ui.linkEditMode; ui.linkEdit = null; render(); return; }
  if (a === 'new') { ui.linkEdit = { id: Date.now().toString(36), name: '', kind: 'url', target: '', icon: null, iconData: null, isNew: true }; render(); return; }
  const E = ui.linkEdit; if (!E) return;
  if (a === 'cancel') { ui.linkEdit = null; render(); return; }
  if (a === 'pickfile') { const r = await window.edbubble.linkPickFile(E.id); if (r && r.pcOnly) { E.error = r.error; render(); return; } if (r) { E.target = r.target; if (!E.name) E.name = r.name; if (r.icon && !E.icon) { E.icon = r.icon; E.iconData = r.iconData; } render(); } return; }
  if (a === 'pickicon') { const r = await window.edbubble.linkPickIcon(E.id); if (r && r.icon) { E.icon = r.icon; E.iconData = r.iconData; render(); } else if (r && r.error) { E.error = r.error; render(); } return; }
  if (a === 'noicon') { E.icon = null; E.iconData = null; render(); return; }
  if (a === 'delete') { await window.edbubble.linkDelete(E.id); ui.linkEdit = null; loadLinks(); return; }
  if (a === 'save') {
    const r = await window.edbubble.linkSave({ id: E.id, name: E.name, kind: E.kind, target: E.target, icon: E.icon });
    if (!r.ok) { E.error = r.error; render(); return; }
    ui.linkEdit = null; loadLinks();
  }
}

/* ---------- Comercio: mercado de la estación, bodega, Powerplay, sesión y ruta de comercio ---------- */
const PP_KIND = { reinforcement: ['Refuerzo', 'Sistema de tu potencia'], undermining: ['Socavar', 'Sistema de otra potencia'], acquisition: ['Adquisición', 'Sin potencia que lo controle'] };
const TRADE_PAGE = 12; // las listas del mercado traen como mucho 12: caben en una página (las filas se encogen si hace falta)
const fmtPct = (x) => (x == null || !isFinite(x) ? '—' : `${x >= 0 ? '+' : ''}${nf(x * 100, 0)} %`);
const ageIso = (iso) => { const t = Date.parse(iso || ''); if (!t) return ''; const h = (Date.now() - t) / 3600000; return h < 1 ? 'hace <1 h' : h < 48 ? `hace ${nf(h, 0)} h` : `hace ${nf(h / 24, 0)} días`; };

function screenComercio(s, v) {
  const T = v.trade;
  const M = T.market;
  // ---- mercado: pestañas
  const tabs = [['cargo', 'Tu bodega', T.cargo.length], ['cheap', 'Barato para comprar', M ? M.cheap.length : 0], ['demand', 'Mucha demanda', M ? M.demand.length : 0]];
  if (M && T.pp.kind === 'undermining') tabs.push(['ppcheap', 'Para socavar', M.cheapPP.length]);
  // sin mercado (has despegado o saltado) solo queda «Tu bodega», aunque estuvieras en otra pestaña
  const tab = M && tabs.some(([k]) => k === ui.trTab) ? ui.trTab : 'cargo';
  let rows = [];
  if (tab === 'cargo') {
    rows = T.cargo.map((c) => {
      const margin = c.paid > 0 && c.sell != null ? c.sell / c.paid - 1 : null;
      const why = c.merit && c.merit.why ? c.merit.why : '';
      const sub = [c.mined ? `Minado en ${c.mined.system || '?'}` : c.stolen ? 'Robado' : c.mission ? 'De misión' : '', c.merit && c.merit.ok ? `Méritos: ${why}` : c.merit && c.merit.ok === null ? why : ''].filter(Boolean).join(' · ');
      // columnas compactas: el nombre necesita sitio (la columna de Mercado es más estrecha)
      return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) 56px 150px 136px;gap:10px;align-items:center;padding:2px 12px;min-height:0;overflow:hidden;line-height:1.12;${c.merit && c.merit.ok ? 'border-left:3px solid var(--cyan)' : ''}">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px" title="${esc(c.name)}">${esc(c.name)}</span><span class="nowrap ${c.merit && c.merit.ok ? 'cyan' : 'soft'}" style="font-size:11px" title="${esc(why)}">${esc(sub)}</span></span>
        <span class="num" style="font-size:15px;text-align:right">${nf(c.count)} t</span>
        <span style="display:flex;flex-direction:column;align-items:flex-end;min-width:0"><span class="num nowrap" style="font-size:14px" title="${c.total ? `Todo: ${esc(fmtCr(c.total))}` : ''}">${c.sell ? `Aquí ${fmtCr(c.sell)}` : 'Aquí —'}</span><span class="nowrap soft" style="font-size:11px">pagaste ${c.paid != null ? fmtCr(Math.round(c.paid)) : c.mined ? 'minado' : '—'}${margin != null ? ` · <span class="${margin >= 0.4 ? 'cyan' : margin < 0 ? 'red' : ''}">${fmtPct(margin)}</span>` : ''}</span></span>
        <button type="button" class="tab small" style="white-space:nowrap" data-trwhere="${esc(c.key)}" data-trname="${esc(c.name)}" data-trmin="${Math.round(Math.max(c.sell || 0, c.paid || 0))}">Dónde vender</button>
      </div>`;
    });
  } else {
    const list = tab === 'cheap' ? M.cheap : tab === 'demand' ? M.demand : M.cheapPP;
    rows = list.map((i) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) 150px 96px 136px;gap:10px;align-items:center;padding:2px 12px;min-height:0;overflow:hidden;line-height:1.12">
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px" title="${esc(i.name)}">${esc(i.name)}</span><span class="soft nowrap" style="font-size:11px">${esc(i.category || '')}</span></span>
      <span style="display:flex;flex-direction:column;align-items:flex-end;min-width:0"><span class="nowrap" style="font-size:14px"><span class="eb dim" style="font-size:9px">${tab === 'demand' ? 'Te pagan' : 'Compra'}</span> <span class="num">${fmtCr(tab === 'demand' ? i.sell : i.buy)}</span></span><span class="nowrap soft" style="font-size:11px">media ${fmtCr(i.mean)} · <span class="cyan">${tab === 'demand' ? fmtPct(i.over) : tab === 'cheap' ? fmtPct(-i.off) : ''}</span></span></span>
      <span style="display:flex;flex-direction:column;align-items:flex-end"><span class="eb dim" style="font-size:9px">${tab === 'demand' ? 'Demanda' : 'Existencias'}</span><span class="num" style="font-size:14px">${nf(tab === 'demand' ? i.demand : i.stock)}</span></span>
      ${tab === 'demand' ? '<span></span>' : `<button type="button" class="tab small" style="white-space:nowrap" data-trwhere="${esc(i.key)}" data-trname="${esc(i.name)}" data-trmin="${Math.round(i.buy * 1.4)}" title="Dónde venderlo con al menos un 40 % de margen">Dónde vender</button>`}
    </div>`);
  }
  const pages = Math.max(1, Math.ceil(rows.length / TRADE_PAGE)); ui.trPage = Math.min(ui.trPage || 0, pages - 1);
  const empty = tab === 'cargo' ? 'La bodega está vacía.' : 'Nada destacable en este mercado.';
  const head = M ? `${esc(M.station || T.station || '')} · ${nf(M.count)} mercancías · ${ageIso(M.at)}` : T.docked ? 'Abre el mercado de mercancías en el juego para ver sus precios' : 'Atraca y abre el mercado para ver precios';
  const left = `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="ti nowrap" style="font-size:16px;cursor:help" title="«Pagaste»: precio medio de tus compras (diarios de los últimos 45 días). Margen sobre lo que pagaste. «Barato»: al menos un 15 % por debajo de la media de la galaxia; «Mucha demanda»: al menos un 10 % por encima.">Mercado <span class="soft" style="font-size:13px">ⓘ</span></span><span class="eb ${M ? 'dim' : 'amber'} nowrap">${head}</span></div>
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${stat('En la bodega', `${nf(T.cargo.reduce((n, c) => n + c.count, 0))} t`)}${stat('Valor aquí', M ? fmtCr(T.cargoValue) : '—', T.cargoValue ? 'cyan' : '')}${stat('Ganancia si vendes aquí', M ? fmtCr(T.cargo.reduce((n, c) => n + (c.profit || 0), 0)) : '—')}${stat('Dan méritos aquí', T.pp.kind ? nf(T.pp.meritCount) : '—', T.pp.meritCount ? 'cyan' : '')}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;gap:6px">${tabs.map(([k, t, n]) => `<button type="button" class="tab small ${tab === k ? 'on' : ''}" data-trtab="${k}" ${k !== 'cargo' && !M ? 'disabled' : ''}>${t} · ${n}</button>`).join('')}</span>${pager2('trade', ui.trPage, pages)}</div>
    ${rows.length ? `<div class="tr-rows" style="display:grid;grid-template-rows:repeat(${TRADE_PAGE},minmax(0,50px));gap:4px;flex:1 1 0;min-height:0">${rows.slice(ui.trPage * TRADE_PAGE, (ui.trPage + 1) * TRADE_PAGE).join('')}</div>` : `<div class="empty">${empty}</div>`}
  </section>`;

  // ---- Powerplay y sesión
  const P = T.pp;
  const kind = P.kind ? PP_KIND[P.kind] : null;
  const rule = P.kind === 'reinforcement' ? 'Vende con al menos un 40 % de margen sobre lo que pagaste (se puede comprar en cualquier sitio). Los minerales cuentan si los minaste en este sistema.'
    : P.kind === 'undermining' ? 'Vende mercancías de menos de 500 CR/t para socavar. Los minerales cuentan si los minaste en este sistema.'
    : P.kind === 'acquisition' ? 'Solo cuentan los minerales minados en un sistema fortificado (a 20 al) o bastión (a 30 al) de tu potencia.'
    : P.power ? 'Este sistema no es de ninguna potencia: aquí el comercio no da méritos.' : 'Júrate a una potencia para ganar méritos comerciando.';
  const S = T.session;
  const mid = `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;min-height:0">
    <section class="pn card" style="min-height:0">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Powerplay</span>${P.power ? `<span class="eb dim nowrap">${esc(P.power)}</span>` : ''}</div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Este sistema', kind ? kind[0] : '—', P.kind === 'reinforcement' ? 'cyan' : P.kind === 'undermining' ? 'amber' : '')}${stat('Estado', P.state || '—')}</div>
      ${P.finance ? '<span class="eb cyan">Ética Finanzas: +50 % de méritos (estimado) por comerciar aquí</span>' : ''}
      <span style="font-size:14px;line-height:1.35">${rule}</span>
      <span class="soft" style="font-size:12px;line-height:1.35">En «Tu bodega», «Dónde vender» busca también estaciones de sistemas de refuerzo de tu potencia (méritos). Reglas de la guía de Powerplay 2.0 de Inara (orientativas).</span>
    </section>
    <section class="pn card" style="min-height:0">
      <span class="ti" style="font-size:16px">Sesión</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Ganancia', fmtCr(Math.round(S.profit)), S.profit > 0 ? 'cyan' : S.profit < 0 ? 'red' : '')}${stat('Vendido', fmtCr(S.sold))}${stat('Comprado', fmtCr(S.bought))}${stat('Toneladas vendidas', `${nf(S.tons)} t`)}</div>
      ${T.rankName ? meter(`Rango de comercio · ${T.rankName}`, T.progress != null ? `${nf(T.progress)} %` : '', (T.progress || 0) / 100, 'on') : ''}
      <span class="soft" style="font-size:12px;margin-top:auto">Desde que iniciaste el juego. Ganancia = venta − lo que pagaste (dato del juego).</span>
    </section>
  </div>`;
  // Mercado arriba y Powerplay y Sesión debajo, en paralelo; a la derecha, comprar, vender o ruta (con sitio para las distancias)
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 920px;gap:12px;min-height:0;height:100%"><div style="display:grid;grid-template-rows:minmax(0,1fr) auto;gap:12px;min-height:0">${left}${mid}</div>${ui.trWhere ? tradeWhereCard(s, v) : ui.trSide === 'buy' ? tradeBuyCard(s, v) : tradeRouteCard(s, v)}</div>`;
}

/* Filas de estaciones de Comercio (comprar y vender): columnas propias para la distancia al sistema y la de llegada. */
const TR_COLS = 'grid-template-columns:minmax(0,1fr) 78px 92px 34px 96px 112px 156px;gap:10px;align-items:center';
function trHead(qty) {
  return `<div class="eb dim" style="display:grid;${TR_COLS};padding:0 10px;font-size:10px"><span>Estación</span><span style="text-align:right">Distancia</span><span style="text-align:right">Llegada</span><span style="text-align:center">Pad</span><span style="text-align:right">Precio</span><span style="text-align:right">${qty}</span><span></span></div>`;
}
function trRow(x, price, qty, btns, extra) {
  const far = x.ls != null && x.ls >= 5000;
  const kind = x.carrier ? 'carrier' : x.planetary ? 'superficie' : '';
  const sub = [esc(x.system), kind, extra || '', ageIso(x.updatedAt)].filter(Boolean).join(' · ');
  return `<div class="in" style="display:grid;${TR_COLS};padding:6px 10px">
    <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(x.station)}</span><span class="soft nowrap" style="font-size:11px">${sub}</span></span>
    <span class="num" style="text-align:right;font-size:15px">${x.distance != null ? `${nf(x.distance, 1)} al` : '—'}</span>
    <span class="num ${far ? 'amber' : ''}" style="text-align:right;font-size:15px"${far ? ' title="Lejos de la estrella de llegada: varios minutos de supercrucero"' : ''}>${x.ls != null ? `${nf(x.ls)} ls` : '—'}</span>
    <span class="num" style="text-align:center;font-size:15px">${esc(x.pad || '?')}</span>
    <span class="num cyan" style="text-align:right;font-size:15px">${price}</span>
    <span class="num soft" style="text-align:right;font-size:13px">${qty}</span>
    ${btns}
  </div>`;
}

function tradeWhereCard(s, v) {
  const W = ui.trWhere;
  const list = (W.list || []).slice().sort((a, b) => (b.sell || 0) - (a.sell || 0));
  const _pg_trwhere = fitN('trwhere', BUY_PAGE); const pages = Math.max(1, Math.ceil(list.length / _pg_trwhere)); ui.trWherePage = Math.min(ui.trWherePage || 0, pages - 1);
  const rows = list.slice(ui.trWherePage * _pg_trwhere, (ui.trWherePage + 1) * _pg_trwhere).map((x) => trRow(x, fmtCr(x.sell), nf(x.demand), trRowBtns(x, { comm: W.name, action: 'Vender' }), x.power ? esc(x.powerState || '') : '')).join('');
  return `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="ti nowrap" style="font-size:16px">Dónde vender · ${esc(W.name)}</span><button type="button" class="tab small" data-trwhereclose="1">Volver</button></div>
    <div style="display:flex;gap:6px"><button type="button" class="tab small ${W.merits ? '' : 'on'}" data-trmerits="0">Mejor precio</button><button type="button" class="tab small ${W.merits ? 'on' : ''}" data-trmerits="1" ${v.trade.pp.power ? '' : 'disabled'}>Para méritos${v.trade.pp.power ? ` (${esc(v.trade.pp.power)})` : ''}</button></div>
    <span class="soft" style="font-size:12px">${W.merits ? `Sistemas de refuerzo de tu potencia que pagan al menos ${fmtCr(W.min)} (40 % sobre lo que pagaste)` : `Estaciones que pagan al menos ${fmtCr(W.min)}`}, de la más cara a la más barata.</span>
    ${W.busy ? '<div class="empty">Buscando en Spansh…</div>' : W.error ? `<div class="empty red">${esc(W.error)}</div>` : rows ? `<div style="display:flex;flex-direction:column;gap:4px">${trHead('Demanda')}${rows}</div><span style="display:flex;justify-content:flex-end">${pager2('trwhere', ui.trWherePage, pages)}</span>` : '<div class="empty">Nadie compra esto cerca a ese precio.</div>'}
    <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Precios de Spansh (los sube quien juega con EDMC u otras herramientas): fíjate en la antigüedad. Sin portanaves; plataforma según tu nave.</span>
  </section>`;
}

function tradeRouteCard(s, v) {
  const R = s.tradeRoute;
  const busy = ui.trRoute && ui.trRoute.busy;
  const msg = ui.trRoute && ui.trRoute.error ? `<span class="eb red">${esc(ui.trRoute.error)}</span>` : busy ? '<span class="eb cyan">Calculando la ruta en Spansh…</span>' : '';
  if (!R) {
    return `<section class="pn card" style="min-height:0;overflow:hidden">
      ${trSideTabs()}
      <span style="font-size:14px;line-height:1.35">El planificador de comercio de Spansh busca, desde esta estación, una cadena de compras y ventas con la mayor ganancia.</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Bodega', s.ship.cargoCapacity ? `${nf(s.ship.cargoCapacity)} t` : '—')}${stat('Alcance', s.ship.maxJumpRange ? `${nf(s.ship.maxJumpRange, 1)} al` : '—')}${stat('Dinero', s.cmdr.credits != null ? fmtCr(s.cmdr.credits) : '—')}${statName('Desde', clean(s.location.station) || '—', 16)}</div>
      <button type="button" class="act" data-trroute="1" ${busy || !v.trade.docked ? 'disabled' : ''} style="height:56px">${busy ? 'Calculando…' : v.trade.docked ? 'Calcular ruta (4 tramos)' : 'Atraca para calcular'}</button>
      ${msg}
      <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Usa tu nave actual (bodega, alcance y tamaño de plataforma), todo tu dinero y precios de menos de 3 días. Sin portanaves; incluye puertos planetarios.</span>
    </section>`;
  }
  const here = String(s.location.station || '').toLowerCase();
  const at = R.hops.findIndex((h) => String(h.from.station).toLowerCase() === here);
  const pages = Math.max(1, Math.ceil(R.hops.length / 3)); ui.trRoutePage = Math.min(ui.trRoutePage ?? Math.max(0, Math.floor(at / 3)), pages - 1);
  const rows = R.hops.slice(ui.trRoutePage * 3, ui.trRoutePage * 3 + 3).map((h, j) => {
    const i = ui.trRoutePage * 3 + j;
    return `<div class="in" style="display:flex;flex-direction:column;gap:4px;padding:8px 12px;${i === at ? 'border-color:var(--amber);border-left:4px solid var(--amber)' : ''}">
      <span style="display:flex;justify-content:space-between;gap:8px"><span class="eb ${i === at ? 'amber' : 'dim'}">Tramo ${i + 1}${i === at ? ' · estás aquí' : ''}</span><span class="num cyan" style="font-size:15px">+${fmtCr(h.profit)}</span></span>
      <span class="soft nowrap" style="font-size:12px">${esc(h.from.station)} (${esc(h.from.system)})</span>
      <span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="va nowrap" style="font-size:14px">→ ${esc(h.to.station)} · ${esc(h.to.system)}</span>${trRowBtns({ system: h.to.system, station: h.to.station, distance: h.distance })}</span>
      <span class="soft" style="font-size:12px">${h.goods.map((g) => `${esc(g.name)} ×${nf(g.amount)} (${fmtCr(g.buy)} → ${fmtCr(g.sell)})`).join(' · ')} · ${nf(h.distance, 1)} al${h.to.ls != null ? ` · ${nf(h.to.ls)} ls` : ''}</span>
      ${tradeLiveLine(v, h, i, R)}
    </div>`;
  }).join('');
  const total = R.hops.reduce((n, h) => n + (h.profit || 0), 0);
  return `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center">${trSideTabs()}${pager2('trroute', ui.trRoutePage, pages)}</div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Ganancia total', fmtCr(total), 'cyan')}${stat('Tramos', nf(R.hops.length))}${stat('Calculada', ageIso(R.at) || '—')}</div>
    <div style="display:flex;flex-direction:column;gap:4px">${rows}</div>
    ${msg}
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:auto"><button type="button" class="tab" data-trroute="1" ${busy || !v.trade.docked ? 'disabled' : ''}>Recalcular</button><button type="button" class="tab" data-trrouteclear="1">Borrar ruta</button></div>
  </section>`;
}
/** Precio y stock actuales (EDDN) de las paradas de un tramo de la ruta. */
function tradeLiveLine(v, h, i, R) {
  const T = (v.live && v.live.trade) || {};
  const since = Date.parse(R.at) || 0;
  const parts = [];
  for (const g of h.goods) {
    for (const k of ['buy', 'sell']) {
      const x = Object.values(T).find((y) => y.hop === i && y.kind === k && y.name === g.name);
      if (!x || x.t <= since) continue;
      const pct = x.delta != null ? ` (${x.delta > 0 ? '+' : '−'}${nf(Math.abs(x.delta * 100), 0)} %)` : '';
      const what = x.price === 0 ? (k === 'buy' ? 'ya no se vende' : 'ya no se compra') : `${k === 'buy' ? 'compra' : 'venta'} ${fmtCr(x.price)}${pct} · ${nf(x.qty)} t ${k === 'buy' ? 'en stock' : 'de demanda'}`;
      parts.push(`<span class="${x.bad ? 'red' : 'cyan'}" title="${esc(`${g.name} · dato de EDDN`)}">${h.goods.length > 1 ? `${esc(g.name)}: ` : ''}${what} · ${liveAgo(x.t)}</span>`);
    }
  }
  return parts.length ? `<span class="nowrap" style="font-size:12px;display:flex;gap:10px;overflow:hidden"><span class="eb dim" style="font-size:10px">En vivo</span>${parts.join('')}</span>` : '';
}
function trSideTabs() {
  return `<span style="display:flex;gap:6px">${[['route', 'Ruta de comercio'], ['buy', 'Dónde comprar']].map(([k, t]) => `<button type="button" class="tab small ${ui.trSide === k ? 'on' : ''}" data-trside="${k}">${t}</button>`).join('')}</span>`;
}
const foldText = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
/** Mercancías que coinciden con lo escrito (nombre del juego o en inglés); primero las que empiezan así. */
function commodityMatches(q, n = 8) {
  const f = foldText(q);
  if (f.length < 2 || !ui.comList) return [];
  const score = (c) => { const a = foldText(c.es); const b = foldText(c.en); return a.startsWith(f) || b.startsWith(f) ? 0 : a.includes(f) || b.includes(f) ? 1 : 9; };
  return ui.comList.map((c) => [score(c), c]).filter(([k]) => k < 9).sort((x, y) => x[0] - y[0] || (x[1].es || x[1].en).localeCompare(y[1].es || y[1].en)).slice(0, n).map(([, c]) => c);
}
const BUY_PAGE = 12;
const BUY_MAX = 5; // mercancías a la vez en «Dónde comprar» (la estación tiene que vender todas)
/** Añade una mercancía a la búsqueda (sin repetir y como mucho BUY_MAX). */
function buyAdd(c) {
  const B = ui.trBuy;
  if (c && !B.sels.some((x) => x.key === c.key) && B.sels.length < BUY_MAX) B.sels = [...B.sels, c];
  B.q = ''; B.res = null; ui.trBuyPage = 0;
}
function buyQuery(s) {
  const B = ui.trBuy; const S = B.sels;
  const large = B.large != null ? B.large : LARGE_SHIPS.has(String(s.ship.type || '').toLowerCase());
  // «Stock ≥ bodega»: con varias, lo que llena la bodega repartido entre ellas
  const minSupply = B.cargo && s.ship.cargoCapacity ? Math.ceil(s.ship.cargoCapacity / S.length) : 1;
  return { commodity: S[0].en, symbol: S[0].key, symbols: S.map((c) => c.key), names: S.map((c) => c.en), minSupply, largePad: large, key: `${S.map((c) => c.key).join('+')}|${minSupply}|${large}|${s.location.system || ''}` };
}
/** Título de la búsqueda: el nombre (y en inglés) con una; «N mercancías a la vez» con varias. */
function buyTitle(S, label) {
  if (S.length === 1) return `<span class="ti nowrap" style="font-size:20px">${esc(label(S[0]))}${S[0].es && S[0].es !== S[0].en ? ` <span class="soft" style="font-size:13px">${esc(S[0].en)}</span>` : ''}</span>`;
  return `<span class="ti nowrap" style="font-size:20px">${S.length} mercancías a la vez <span class="soft" style="font-size:13px">estaciones que venden todas · precio de 1 t de cada una</span></span>`;
}
async function loadBuy(q) {
  const B = ui.trBuy;
  B.res = { key: q.key, busy: true }; ui.trBuyPage = 0; render();
  const r = await window.edbubble.markets(q);
  if (!ui.trBuy.res || ui.trBuy.res.key !== q.key) return;
  ui.extOk = r.ok;
  ui.trBuy.res = r.ok ? { key: q.key, list: r.list } : { key: q.key, error: r.error };
  render();
}
function tradeBuyCard(s, v) {
  const B = ui.trBuy;
  if (!ui.comList && !ui.comListLoading && !loadBlocked('comList')) { ui.comListLoading = true; window.edbubble.commodityList().then((l) => { ui.comList = l || []; ui.comListLoading = false; delete loadFail.comList; render(); }).catch(() => { ui.comListLoading = false; loadFailed('comList'); }); }
  const label = (c) => c.es || c.en;
  const S = B.sels; const full = S.length >= BUY_MAX;
  const typing = !!B.q.trim();
  const input = `<input id="tr-buy" class="search" type="text" spellcheck="false" autocomplete="off" placeholder="${full ? `Máximo ${BUY_MAX} mercancías` : S.length ? 'Añadir otra mercancía…' : 'Mercancía (ej. Torio o Thorium)…'}" value="${esc(B.q)}" ${full ? 'disabled' : ''}>`;
  // mercancías elegidas: se quitan con ×
  const picked = S.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${S.map((c) => `<button type="button" class="tab small on" data-trbuydel="${esc(c.key)}" title="Quitar ${esc(label(c))}" style="white-space:nowrap">${esc(label(c))} ×</button>`).join('')}${S.length > 1 ? '<button type="button" class="tab small" data-trbuyclear="1">Quitar todas</button>' : ''}</div>` : '';
  let body = '';
  if (typing || !S.length) {
    const m = commodityMatches(B.q).filter((c) => !S.some((x) => x.key === c.key));
    body = m.length ? `<div style="display:flex;flex-direction:column;gap:4px">${m.map((c) => `<button type="button" class="pick" data-trbuypick="${esc(c.key)}"><span class="nowrap">${S.length ? '+ ' : ''}${esc(label(c))}</span><span class="soft nowrap">${c.es && c.es !== c.en ? esc(c.en) : ''}</span></button>`).join('')}</div>`
      : `<div class="empty" style="flex-direction:column;gap:6px;font-size:14px">${B.q.trim().length >= 2 ? 'Ninguna mercancía con ese nombre.' : `Escribe el nombre de la mercancía y elígela de la lista: verás las estaciones más cercanas que la venden, con existencias y precio. Puedes añadir hasta ${BUY_MAX}: saldrán las estaciones que venden todas.`}</div>`;
    if (!ui.comList) body = '<div class="empty">Cargando mercancías…</div>';
  } else {
    const q = buyQuery(s);
    if (!B.res || B.res.key !== q.key) { if (!B.res || !B.res.busy) setTimeout(() => loadBuy(q), 0); }
    const chip = (k, on, t) => `<button type="button" class="tab small ${on ? 'on' : ''}" data-trbuyf="${k}">${t}</button>`;
    const sl = s.ship.loadout || {};
    const smartR = (s.ship.maxJumpRange && sl.UnladenMass && s.ship.cargoCapacity)
      ? (s.ship.maxJumpRange * (sl.UnladenMass + Math.min(s.ship.fuelCapacity || 0, 8))) / (sl.UnladenMass + s.ship.cargoCapacity + (s.status.fuelMain != null ? s.status.fuelMain : (s.ship.fuelCapacity || 0))) : null;
    const smartChip = `<button type="button" class="tab small ${B.smart ? 'on' : ''}" data-trbuyf="smart" title="Filtro optimizado&#10;Muestra solo estaciones orbitales (sin superficie ni carriers) con stock para llenar tu bodega, en sistemas a los que llegas Y de los que vuelves de un solo salto con la bodega llena${smartR ? ` (tu alcance cargado: ${smartR.toFixed(1)} al)` : ''}.&#10;Las ordena por distancia a la estrella de llegada (Ls) y, si empatan, por precio. La primera es la que menos tardas en alcanzar en supercrucero.">⚡ Optimizado</button>`;
    const chips = `<div style="display:flex;gap:6px;flex-wrap:wrap">${chip('large', q.largePad, 'Plataforma L')}${chip('surface', B.surface, 'Superficie')}${chip('carriers', B.carriers, 'Carriers')}${s.ship.cargoCapacity ? chip('cargo', B.cargo, S.length > 1 ? `Stock ≥ ${nf(Math.ceil(s.ship.cargoCapacity / S.length))} t de cada una` : `Stock ≥ ${nf(s.ship.cargoCapacity)} t`) : ''}${smartChip}</div>`;
    let list = '';
    if (!B.res || B.res.busy || B.res.key !== q.key) list = '<div class="empty">Buscando en Spansh…</div>';
    else if (B.res.error) list = `<div class="empty red">${esc(B.res.error)}</div>`;
    else {
      let all = B.res.list.filter((m) => (B.surface || !m.planetary) && (B.carriers || !m.carrier));
      if (B.smart) {
        const need = s.ship.cargoCapacity ? Math.ceil(s.ship.cargoCapacity / S.length) : 1;
        const stock = (m) => ((m.items && m.items.length) ? Math.min(...m.items.map((i) => i.supply || 0)) : (m.supply || 0));
        all = all.filter((m) => !m.planetary && !m.carrier && m.ls != null && stock(m) >= need && (smartR == null || m.distance == null || m.distance <= smartR))
          .sort((a, b) => a.ls - b.ls || (a.price ?? 9e15) - (b.price ?? 9e15));
      }
      const _pg_trbuy = fitN('trbuy', BUY_PAGE); const pages = Math.max(1, Math.ceil(all.length / _pg_trbuy)); ui.trBuyPage = Math.min(ui.trBuyPage || 0, pages - 1);
      const one = S.length === 1;
      const rows = all.slice(ui.trBuyPage * _pg_trbuy, (ui.trBuyPage + 1) * _pg_trbuy).map((x, xi) => {
        const best = B.smart && ui.trBuyPage === 0 && xi === 0;
        if (one) return trRow(x, x.price ? fmtCr(x.price) : '—', nf(x.supply), trRowBtns(x, { price: x.price, supply: x.supply, comm: label(S[0]) }), best ? '★ MEJOR' : '');
        // varias: precio de todas juntas (1 t de cada) y el stock más bajo; debajo, cada una con su precio y stock
        const its = x.items || [];
        const sum = its.every((i) => i.price) ? its.reduce((a, i) => a + i.price, 0) : null;
        const minS = its.length ? Math.min(...its.map((i) => i.supply || 0)) : x.supply;
        const row = trRow(x, sum ? fmtCr(sum) : '—', nf(minS), trRowBtns(x, { comm: S.map(label).join(', ') }), best ? '★ MEJOR' : '');
        const line = `<span class="soft nowrap" style="grid-column:1/-1;font-size:12px;overflow:hidden;text-overflow:ellipsis;margin-top:-2px">${its.map((i, k) => `<span style="color:var(--text)">${esc(label(S[k]) || i.name)}</span> ${i.price ? fmtCr(i.price) : '—'} · ${nf(i.supply)} t`).join('&nbsp;&nbsp;|&nbsp;&nbsp;')}</span>`;
        return row.replace(/<\/div>\s*$/, `${line}</div>`);
      }).join('');
      list = rows ? `<div style="display:flex;flex-direction:column;gap:4px">${trHead(one ? 'Stock' : 'Stock mín.')}${rows}</div><span style="display:flex;justify-content:flex-end">${pager2('trbuy', ui.trBuyPage, pages)}</span>` : `<div class="empty" style="font-size:14px">${one ? 'Ninguna estación cercana la vende con estos filtros. Prueba a quitar alguno.' : 'Ninguna estación cercana vende todas a la vez con estos filtros. Prueba a quitar alguna mercancía o filtro.'}</div>`;
    }
    body = `${buyTitle(S, label)}${chips}${list}`;
  }
  return `<section class="pn card" style="min-height:0;overflow:hidden">
    ${trSideTabs()}
    ${input}
    ${picked}
    ${body}
    <span style="margin-top:auto">${plotLine()}</span>
    <span class="soft" style="font-size:12px;line-height:1.35">De la más cercana a ${esc(s.location.system || 'tu sistema')}. Precios y existencias de Spansh: fíjate en la antigüedad. «Ruta» traza la ruta a ese sistema; «Copiar» copia el sistema.</span>
  </section>`;
}
async function tradeWhere(key, name, min, merits) {
  ui.trWhere = { key, name, min, merits, busy: true }; ui.trWherePage = 0; render();
  const r = await window.edbubble.tradeSell({ key, name, minPrice: min, merits });
  if (!ui.trWhere || ui.trWhere.key !== key || ui.trWhere.merits !== merits) return;
  ui.trWhere = r.ok ? { key, name, min, merits, list: r.list } : { key, name, min, merits, error: r.error };
  render();
}
async function tradeRoutePlot() {
  if (ui.trRoute && ui.trRoute.busy) return;
  ui.trRoute = { busy: true }; render();
  const r = await window.edbubble.tradeRoute({});
  ui.trRoute = r.ok ? null : { error: r.error }; ui.trRoutePage = null; render();
}

/* ---------- Exobiología: muestreo en curso con minimapa, este cuerpo, este sistema y lo que llevas ---------- */
const BIO_GENUS = { Bacterial: 'Bacterium', Fonticulus: 'Fonticulua', Shrubs: 'Frutexa', Tussocks: 'Tussock', Cactoid: 'Cactoida', Clypeus: 'Clypeus', Conchas: 'Concha', Electricae: 'Electricae', Fumerolas: 'Fumerola', Fungoids: 'Fungoida', Osseus: 'Osseus', Recepta: 'Recepta', Stratum: 'Stratum', Tubus: 'Tubus', Aleoids: 'Aleoida', Vents: 'Amphora Plant', Sphere: 'Luteolum Anemone', Cone: 'Bark Mounds', Brancae: 'Brain Trees', Ground_Struct_Ice: 'Crystalline Shards', Tubers: 'Roseum Sinuous Tubers' };
const BIO_RANGE = { Bacterial: 500, Fonticulus: 500, Shrubs: 150, Tussocks: 200, Cactoid: 300, Clypeus: 150, Conchas: 150, Electricae: 1000, Fumerolas: 100, Fungoids: 300, Osseus: 800, Recepta: 150, Stratum: 500, Tubus: 800, Aleoids: 150, Vents: 100, Sphere: 100, Cone: 100, Brancae: 100, Ground_Struct_Ice: 100, Tubers: 100 };
const variantColour = (v) => (v && / - /.test(v) ? String(v).split(' - ').slice(1).join(' - ') : v || '');
const genusKeyId = (k) => String(k || '').replace(/^\$Codex_Ent_|_Genus_Name;$/g, '');
const genusName = (g) => BIO_GENUS[genusKeyId(g.key)] || g.name || genusKeyId(g.key);
/** Valor base de una especie si se sabe (ventas tuyas o Spansh). */
const bioValue = (s, name) => { const V = (s.exploration && s.exploration.bioValues) || {}; return name ? V[`n:${String(name).trim().toLowerCase()}`] ?? null : null; };
const fmtCrShortM = (n) => (n == null ? '¿?' : n >= 1e6 ? `${nf(n / 1e6, 1)} M` : `${nf(n / 1e3, 0)} k`);
const fmtM = (m) => (m == null ? '—' : m >= 1000 ? `${nf(m / 1000, 2)} km` : `${nf(m, 0)} m`);
function haversine(a, b, R) {
  const r = (d) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Valor posible de un cuerpo con sus especies posibles: por género, la más barata y la más cara; suma de los géneros. */
function bioEstimate(s, pred, n) {
  if (!pred || !pred.length) return null;
  const by = {};
  for (const p of pred) { const v = bioValue(s, p.species); const g = by[p.genus] || (by[p.genus] = { min: null, max: null, unknown: false }); if (v == null) { g.unknown = true; continue; } g.min = g.min == null ? v : Math.min(g.min, v); g.max = g.max == null ? v : Math.max(g.max, v); }
  const gs = Object.values(by);
  const known = gs.filter((g) => g.max != null);
  if (!known.length) return null;
  // con n señales solo hay n géneros: los n más caros (máximo) y los n más baratos (mínimo)
  const k = Math.min(n || known.length, known.length);
  const max = known.map((g) => g.max).sort((a, b) => b - a).slice(0, k).reduce((x, y) => x + y, 0);
  const min = known.map((g) => g.min).sort((a, b) => a - b).slice(0, k).reduce((x, y) => x + y, 0);
  return { min, max, unknown: gs.some((g) => g.unknown), genera: gs.length };
}
/** Minimapa: tú en el centro (norte arriba), las muestras con su distancia mínima y la dirección del destino fijado. */
function bioMinimap(s, E, W, H) {
  const pos = E.pos;
  const R = E.radius;
  const all = E.species.flatMap((x) => x.points.map((p) => ({ ...p, x, cur: E.current && x.genusKey === E.current.genusKey })));
  const center = pos || all[all.length - 1] || null;
  if (!center || !R) return `<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin posición</span><span style="font-size:14px">El minimapa aparece en la superficie de un planeta (a pie o en el SRV).</span></div>`;
  const r = (d) => (d * Math.PI) / 180;
  const proj = (p) => ({ x: (p.lon - center.lon) * Math.cos(r(center.lat)) * r(1) * R, y: -(p.lat - center.lat) * r(1) * R });
  const curRange = E.current ? E.current.range || 0 : 0;
  const far = Math.max(150, curRange * 1.6, ...all.filter((p) => p.cur || !p.x.done).map((p) => Math.hypot(proj(p).x, proj(p).y) * 1.2));
  const sc = (Math.min(W, H) / 2 - 14) / far;
  const cx = W / 2; const cy = H / 2;
  const P = (p) => { const q = proj(p); return { x: cx + q.x * sc, y: cy + q.y * sc }; };
  const step = [50, 100, 200, 250, 500, 1000, 2000, 5000].find((v) => v * sc >= 40) || 5000;
  const rings = [1, 2, 3, 4].map((i) => i * step).filter((v) => v * sc < Math.max(W, H)).map((v) => `<circle cx="${cx}" cy="${cy}" r="${v * sc}" fill="none" stroke="rgba(120,170,220,.12)"/><text x="${cx + 4}" y="${cy - v * sc + 12}" fill="rgba(160,190,220,.45)" font-size="10">${fmtM(v)}</text>`).join('');
  const marks = all.map((p) => {
    const q = P(p);
    const range = p.x.range || 0;
    const inside = pos && p.dist != null && p.dist < range;
    // especie en curso: rojo mientras estás dentro de la distancia mínima, verde fuera; otras especies en gris azulado
    const col = p.cur ? (inside ? '#ff5a5a' : '#4be08a') : p.x.done ? 'rgba(120,160,210,.75)' : 'rgba(200,210,230,.6)';
    return `${p.cur ? `<circle cx="${q.x}" cy="${q.y}" r="${range * sc}" fill="${inside ? 'rgba(255,90,90,.14)' : 'rgba(75,224,138,.08)'}" stroke="${col}" stroke-width="2" stroke-dasharray="7 4"/>` : ''}<circle cx="${q.x}" cy="${q.y}" r="${p.cur ? 6 : 4}" fill="${col}"/>`;
  }).join('');
  let target = '';
  if (s.surfaceTarget && (!s.surfaceTarget.body || s.surfaceTarget.body === s.status.bodyName)) {
    const t = P(s.surfaceTarget); const dx = t.x - cx; const dy = t.y - cy; const d = Math.hypot(dx, dy); const lim = Math.min(W, H) / 2 - 12;
    const k = d > lim ? lim / d : 1;
    target = `<g transform="translate(${cx + dx * k},${cy + dy * k})"><path d="M0,-9 L8,6 L-8,6 Z" fill="#ff5ac8" transform="rotate(${(Math.atan2(dx, -dy) * 180) / Math.PI})"/></g>`;
  }
  const me = pos ? `<g transform="translate(${cx},${cy}) rotate(${pos.heading || 0})"><path d="M0,-11 L7,8 L0,4 L-7,8 Z" fill="#fff" stroke="#000" stroke-width="1"/></g>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style="display:block;overflow:hidden;background:#050c16;border:1px solid var(--line2)"><text x="${cx}" y="14" text-anchor="middle" fill="rgba(160,190,220,.6)" font-size="11">N</text>${rings}${marks}${target}${me}</svg>`;
}

const EXO_BODY_PAGE = 7;
function screenExobiologia(s, v) {
  const E = v.exobio;
  const X = v.exploration;
  const b = orbitBody(s);
  const C = E.current;
  // ---- muestreo en curso
  const dots = (n) => `<span style="display:inline-flex;gap:4px">${[1, 2, 3].map((i) => `<span class="dot ${i <= n ? 'on' : ''}"></span>`).join('')}</span>`;
  const xb = b ? X.bodies.find((y) => y.name === b.name) : null;
  const firstFoot = xb && xb.wasFootfalled === false;
  let curHtml;
  if (C) {
    const val = bioValue(s, C.species);
    const okCol = C.ok ? '#4be08a' : C.nearest == null ? 'var(--amber)' : '#ff5a5a';
    curHtml = `<div class="in" style="padding:10px 14px;display:flex;flex-direction:column;gap:6px;border-color:${okCol};border-left:4px solid ${okCol}">
      <span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="va nowrap" style="font-size:22px">${esc(C.species || C.genus)}</span>${dots(C.step)}</span>
      <span style="display:flex;gap:6px;flex-wrap:wrap"><span class="eb dim">${esc(variantColour(C.variant) || C.genus || '')}</span><span class="eb dim">Muestra ${C.step} de 3</span><span class="eb dim">Distancia mínima ${fmtM(C.range)}</span>${val ? `<span class="eb cyan">${fmtCr(val)}${firstFoot ? ' · ×5 si eres el primero' : ''}</span>` : ''}</span>
      <span class="num" style="font-size:26px;color:${okCol}">${C.nearest == null ? 'Sin posición' : C.ok ? 'Ya puedes tomar la siguiente' : `Aléjate ${fmtM(C.need)} más`}</span>
      ${C.nearest != null ? `<span class="soft" style="font-size:13px">Muestra más cercana a ${fmtM(C.nearest)}</span>` : ''}
    </div>`;
  } else {
    curHtml = `<div class="in" style="padding:10px 14px;display:flex;flex-direction:column;gap:4px"><span class="va" style="font-size:18px;color:var(--soft)">Sin muestreo en curso</span><span style="font-size:14px">Saca el escáner genético y toma la primera muestra: aquí verás cuánto alejarte para la siguiente.</span></div>`;
  }
  const left = `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Muestreo</span><span class="eb dim">${esc(b ? b.name : E.bodyName || '')}</span></div>
    ${curHtml}
    <div style="flex:1;min-height:0;display:flex">${bioMinimap(s, E, 560, 640)}</div>
    <span class="soft" style="font-size:12px;line-height:1.35">Círculo: distancia mínima a cada muestra de la especie en curso; rojo mientras estás dentro, verde cuando ya puedes tomar la siguiente. Puntos grises: especies ya analizadas. Flecha rosa: destino fijado.</span>
  </section>`;

  // ---- este cuerpo
  let mid;
  if (!b) mid = `<section class="pn card"><span class="ti" style="font-size:16px">Este cuerpo</span><div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">No estás cerca de un cuerpo</span><span style="font-size:14px">Al acercarte a un planeta con señales biológicas verás aquí sus géneros, especies posibles y su valor.</span></div></section>`;
  else {
    const jb = b.jb; const sp = b.sp || {};
    const genuses = (jb.genuses || []).length ? jb.genuses : (xb && xb.genuses) || [];
    const preds = sp.predictions || [];
    const groups = [];
    for (const p of preds) { let g = groups.find((x) => x.species === p.species); if (!g) groups.push(g = { species: p.species, genus: p.genus, variants: [], unsure: true }); if (p.variant) g.variants.push(p.variant); if (!p.unsure) g.unsure = false; }
    const scans = Object.values(b.scans);
    const rows = [];
    for (const x of scans) { const val = bioValue(s, x.species); rows.push({ v: val || 0, html: `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:7px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(x.species || x.genus)}</span><span class="eb dim nowrap" style="font-size:10px">${esc(variantColour(x.variant))}${x.step >= 3 ? ' · analizada' : ` · muestra ${x.step} de 3`}</span></span><span class="num" style="font-size:14px">${fmtCrShortM(val)}</span>${dots(x.step)}</div>` }); }
    for (const g of genuses) {
      if (b.scans[g.key]) continue;
      const gname = genusName(g);
      const pg = groups.filter((x) => x.genus === gname || String(x.species).startsWith(gname.split(' ')[0]));
      const vals = pg.map((x) => bioValue(s, x.species)).filter((n) => n != null);
      const range = vals.length ? (Math.min(...vals) === Math.max(...vals) ? fmtCrShortM(vals[0]) : `${fmtCrShortM(Math.min(...vals))}–${fmtCrShortM(Math.max(...vals))}`) : '¿?';
      rows.push({ v: vals.length ? Math.max(...vals) : 0, html: `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:7px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(g.name || gname)}</span><span class="eb ${pg.length ? 'cyan' : 'dim'} nowrap" style="font-size:10px" title="${esc(pg.map((x) => `${x.species}: ${x.variants.join(', ')}`).join(' · '))}">${pg.length ? `Posible: ${esc(shortSpList(pg))}` : `Distancia mínima ${fmtM(BIO_RANGE[genusKeyId(g.key)])}`}</span></span><span class="num" style="font-size:14px">${range}</span><span class="eb dim" style="font-size:10px">Pendiente</span></div>` });
    }
    if (!genuses.length && !scans.length) for (const x of groups) { const val = bioValue(s, x.species); rows.push({ v: val || 0, html: `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:7px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(x.species)}</span><span class="eb dim nowrap" style="font-size:10px">${esc(x.variants.join(', '))}</span></span><span class="num" style="font-size:14px">${fmtCrShortM(val)}</span><span class="eb ${x.unsure ? 'amber' : 'cyan'}" style="font-size:10px">${x.unsure ? 'Posible ?' : 'Posible'}</span></div>` }); }
    rows.sort((a, c) => c.v - a.v);
    const _pg_exobody = fitN('exobody', EXO_BODY_PAGE); const pages = Math.max(1, Math.ceil(rows.length / _pg_exobody)); ui.exoBodyPage = Math.min(ui.exoBodyPage || 0, pages - 1);
    // ubicaciones conocidas de otros comandantes (Spansh): la más cercana a ti de cada especie
    const known = (sp.species || []).map((x) => {
      const pts = x.points && x.points.length ? x.points : x.lat != null ? [{ lat: x.lat, lon: x.lon }] : [];
      let best = pts[0] || null; let bd = null;
      if (E.pos && E.radius) for (const p of pts) { const d = haversine(E.pos, p, E.radius); if (bd == null || d < bd) { bd = d; best = p; } }
      return { ...x, best, bd };
    }).filter((x) => x.best);
    const kPer = fitN('exoknown', 3); const kpages = Math.max(1, Math.ceil(known.length / kPer)); ui.exoKnownPage = Math.min(ui.exoKnownPage || 0, kpages - 1);
    const krows = known.slice(ui.exoKnownPage * kPer, ui.exoKnownPage * kPer + kPer).map((x) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:6px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:14px">${esc(x.species)}</span><span class="eb dim nowrap" style="font-size:10px">${fmtCr(x.value)} · ${x.count} conocida${x.count === 1 ? '' : 's'}${x.bd != null ? ` · la más cercana a ${fmtM(x.bd)}` : ''}</span></span><span></span><button type="button" class="tab small" data-spot="${x.best.lat},${x.best.lon}" title="Fijar como destino la ubicación más cercana a ti">Fijar</button></div>`).join('');
    const sysN = clean(X.system.name || s.location.system) || '';
    const others = X.bodies.filter((y) => y.bio > 0 && y.name !== b.name).map((y) => shortBodyName(y.name, sysN));
    const nav = v.surfaceNav && v.surfaceNav.sameBody ? v.surfaceNav : null;
    const rel = nav && nav.relative;
    const navLine = s.surfaceTarget ? `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border-color:#ff5ac8"><span style="display:flex;flex-direction:column"><span class="eb" style="color:#ff5ac8">Destino fijado</span><span class="num" style="font-size:18px">${nav ? `${fmtM(nav.distance)} · ${rel == null ? '' : Math.abs(rel) <= 5 ? 'de frente' : `gira ${nf(Math.abs(rel))}° a la ${rel > 0 ? 'derecha' : 'izquierda'}`}` : 'en otro cuerpo'}</span></span><button type="button" class="tab small" data-coord="clear">Quitar</button></div>` : '';
    mid = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti nowrap" style="font-size:16px">Este cuerpo</span>${pager2('exobody', ui.exoBodyPage, pages)}</div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Señales biológicas', b.bio != null ? nf(b.bio) : '—', b.bio ? 'cyan' : '')}${stat('Analizadas', `${scans.filter((x) => x.step >= 3).length}${b.bio ? ` / ${b.bio}` : ''}`)}${stat('Primera pisada', xb && xb.wasFootfalled != null ? (xb.wasFootfalled ? 'No' : 'Sí · ×5') : '—', firstFoot ? 'cyan' : '')}</div>
      <div style="display:flex;flex-direction:column;gap:4px">${rows.slice(ui.exoBodyPage * _pg_exobody, (ui.exoBodyPage + 1) * _pg_exobody).map((r) => r.html).join('') || `<span class="soft" style="font-size:14px">${b.bio ? 'Escanea el cuerpo con el DSS (sondas) para ver los géneros.' : b.bio === 0 ? `Este cuerpo no tiene señales biológicas.${others.length ? ` En este sistema las hay en ${others.map(esc).join(', ')}.` : ''}` : 'Sin señales biológicas conocidas.'}</span>`}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px"><span class="eb">Ubicaciones de otros comandantes · Spansh</span>${pager2('exoknown', ui.exoKnownPage, kpages)}</div>
      <div style="display:flex;flex-direction:column;gap:4px">${krows || '<span class="soft" style="font-size:13px">Nadie ha subido ubicaciones de plantas de este cuerpo.</span>'}</div>
      ${navLine}
      <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Valores base (Spansh o tus ventas); si eres el primero en pisar el cuerpo, el juego paga hasta 5 veces más. Especies posibles: reglas de SrvSurvey.</span>
    </section>`;
  }

  // ---- este sistema y lo que llevas
  const bioBodies = X.bodies.filter((y) => y.bio > 0).sort((a, c) => c.bio - a.bio || (a.distLs ?? 1e12) - (c.distLs ?? 1e12));
  const sPer = fitN('exosys', 6); const spages = Math.max(1, Math.ceil(bioBodies.length / sPer)); ui.exoSysPage = Math.min(ui.exoSysPage || 0, spages - 1);
  const sysName = clean(X.system.name || s.location.system) || '';
  const srows = bioBodies.slice(ui.exoSysPage * sPer, ui.exoSysPage * sPer + sPer).map((y) => {
    const done = Object.values((s.bio || {})[y.id] || {}).filter((x) => x.step >= 3).length;
    const gens = (y.genuses || []).map((g) => genusName(g)).join(' · ');
    const est = bioEstimate(s, y.predSpecies, y.bio);
    const cx = ((v.live && v.live.codexHere) || {})[y.name] || [];
    return `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px;${b && b.name === y.name ? 'border-color:var(--amber)' : ''}"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:14px">${esc(shortBodyName(y.name, sysName))}</span><span class="soft nowrap" style="font-size:11px">${esc(gens || (y.landable ? 'Aterrizable' : ''))}</span>${cx.length ? `<span class="cyan nowrap" style="font-size:11px" title="${esc(`Registrado en el Códice por otros comandantes (EDDN):\n${cx.join('\n')}`)}">Otros: ${esc(cx.join(' · '))}</span>` : ''}</span><span style="display:flex;flex-direction:column;align-items:flex-end"><span class="num cyan nowrap" style="font-size:15px">${done}/${y.bio}</span><span class="soft nowrap" style="font-size:11px" title="${est ? `Valor posible: de ${fmtCr(est.min)} a ${fmtCr(est.max)}${est.unknown ? ' (faltan valores de algunas especies)' : ''}` : ''}">${est ? `hasta ${fmtCrShortM(est.max)}${est.unknown ? '+' : ''} · ` : ''}bio${y.distLs != null ? ` · ${nf(y.distLs)} ls` : ''}</span></span></div>`;
  }).join('') || '<span class="soft" style="font-size:13px">Ningún cuerpo con señales biológicas conocidas en este sistema.</span>';
  const U = X.unsold.bio;
  const right = `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center"><span style="display:flex;gap:6px"><button type="button" class="tab small ${ui.exoRight !== 'near' ? 'on' : ''}" data-exoright="sys">Este sistema</button><button type="button" class="tab small ${ui.exoRight === 'near' ? 'on' : ''}" data-exoright="near">Cerca · EDDN</button></span>${ui.exoRight === 'near' ? pager2('exonear', ui.exoNearPage || 0, Math.max(1, Math.ceil(((v.live && v.live.codexNear) || []).length / fitN('exonear', 7)))) : pager2('exosys', ui.exoSysPage, spages)}</div>
    ${ui.exoRight === 'near' ? exoNearList(v) : `<div style="display:flex;flex-direction:column;gap:4px">${srows}</div>`}
    <span class="ti" style="font-size:16px;margin-top:8px">Lo que llevas</span>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Muestras sin vender', nf(U.list.length), U.list.length ? 'cyan' : '')}${stat('Valor base', U.list.length ? fmtCr(U.value) + (U.unknown ? ' +¿?' : '') : '—', U.value ? 'cyan' : '')}</div>
    <div style="display:flex;flex-direction:column;gap:4px">${U.list.slice(0, 3).map((x) => `<div class="in" style="display:flex;justify-content:space-between;gap:8px;padding:5px 10px"><span class="va nowrap" style="font-size:13px">${esc(x.name)}</span><span class="num" style="font-size:13px">${fmtCrShortM(x.value)}</span></div>`).join('')}</div>
    ${U.list.length > 3 ? '<button type="button" class="tab small" data-goto="exploracion" style="align-self:flex-start">Ver todas en Exploración</button>' : ''}
    <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Se venden en Vista Genomics. Si mueres, se pierden.</span>
  </section>`;
  return `<div style="display:grid;grid-template-columns:600px minmax(0,1fr) 400px;gap:12px;min-height:0;height:100%">${left}${mid}${right}</div>`;
}

/** Especies que otros comandantes han registrado cerca (Códice por EDDN), la aparición más cercana de cada una. */
function exoNearList(v) {
  const L = v.live;
  if (!L || !L.enabled) return '<span class="soft" style="font-size:13px">Los datos en vivo están desactivados (Ajustes).</span>';
  const list = L.codexNear || [];
  const per = fitN('exonear', 7); const pages = Math.max(1, Math.ceil(list.length / per)); ui.exoNearPage = Math.min(ui.exoNearPage || 0, pages - 1);
  const rows = list.slice(ui.exoNearPage * per, (ui.exoNearPage + 1) * per).map((x) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:5px 10px">
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:14px">${esc(x.name)}${x.count > 1 ? ` <span class="soft" style="font-size:11px">×${nf(x.count)}</span>` : ''}</span><span class="eb dim nowrap" style="font-size:10px">${esc(x.body || x.system)} · ${nf(x.dist, 1)} al · ${liveAgo(x.t)}</span></span>
      ${trRowBtns({ system: x.system, distance: x.dist }, { label: 'Exobiología' })}</div>`).join('');
  return `<div style="display:flex;flex-direction:column;gap:4px">${rows || '<span class="soft" style="font-size:13px;line-height:1.4">Nada todavía a menos de 100 al. Aparece lo que otros comandantes registran en el Códice (EDDN) mientras la app está abierta.</span>'}</div>
    <span class="eb dim" style="font-size:10px">Nombres: los que ha visto tu diario; si no, género y número del Códice</span>`;
}

/* ---------- Exploración: sistema actual, datos sin vender y ruta de neutrones ---------- */
const STAR_CODES = { O: 'Estrella O (azul)', B: 'Estrella B (azul-blanca)', A: 'Estrella A (blanca)', F: 'Estrella F (blanca-amarilla)', G: 'Estrella G (amarilla)', K: 'Estrella K (naranja)', M: 'Estrella M (roja)',
  L: 'Enana marrón L', T: 'Enana marrón T', Y: 'Enana marrón Y', TTS: 'Estrella T Tauri', AeBe: 'Estrella Herbig Ae/Be', N: 'Estrella de neutrones', H: 'Agujero negro', SupermassiveBlackHole: 'Agujero negro supermasivo',
  C: 'Estrella de carbono', CN: 'Estrella de carbono', CJ: 'Estrella de carbono', MS: 'Estrella MS', S: 'Estrella S' };
function starLabel(t) {
  const s = String(t || '');
  if (!s) return 'Estrella';
  if (STAR_CODES[s]) return STAR_CODES[s];
  if (/^D/.test(s) || /white dwarf/i.test(s)) return 'Enana blanca';
  if (/^W/.test(s) || /wolf-rayet/i.test(s)) return 'Estrella Wolf-Rayet';
  if (/neutron/i.test(s)) return 'Estrella de neutrones';
  if (/supermassive/i.test(s)) return 'Agujero negro supermasivo';
  if (/black hole/i.test(s)) return 'Agujero negro';
  if (/t tauri/i.test(s)) return 'Estrella T Tauri';
  if (/herbig/i.test(s)) return 'Estrella Herbig Ae/Be';
  const m = /^([OBAFGKMLTY]) \(/.exec(s);
  if (m) return STAR_CODES[m[1]];
  return s.replace(/ Star$/, '');
}
const shortBodyName = (name, system) => { const n = String(name || ''); const sys = String(system || ''); if (sys && n.toLowerCase() === sys.toLowerCase()) return 'Estrella principal'; return sys && n.toLowerCase().startsWith(sys.toLowerCase() + ' ') ? n.slice(sys.length + 1) : n; };
const X_BODY_PAGE = 10;
const fmtWhen = (iso) => (iso ? `${String(iso).slice(8, 10)}/${String(iso).slice(5, 7)} ${String(iso).slice(11, 16)}` : '—');

function screenExploracion(s, v) {
  const X = v.exploration;
  const sys = X.system;
  const sysName = clean(sys.name || s.location.system) || '—';
  // cuerpos
  const tabs = [['all', 'Todos', X.bodies.length], ['interest', 'De interés', X.bodies.filter((b) => b.interest || b.bio).length], ['todo', 'Sin escanear', X.bodies.filter((b) => !b.scanned).length]];
  const tab = tabs.some(([k]) => k === ui.xTab) ? ui.xTab : 'all';
  const list = tab === 'interest' ? X.bodies.filter((b) => b.interest || b.bio).sort((a, b) => (b.valueMapped || b.value || 0) - (a.valueMapped || a.value || 0)) : tab === 'todo' ? X.bodies.filter((b) => !b.scanned) : X.bodies;
  const _pg_xbody = fitN('xbody', X_BODY_PAGE); const pages = Math.max(1, Math.ceil(list.length / _pg_xbody));
  ui.xBodyPage = Math.min(ui.xBodyPage || 0, pages - 1);
  const spChip = { ok: '<span class="eb dim">En Spansh</span>', missing: '<span class="eb amber">Nadie lo ha subido a Spansh</span>', error: '<span class="eb red">Spansh no responde</span>', pending: '' }[X.spansh] || '';
  const badge = (txt, cls) => `<span class="eb ${cls || 'dim'}" style="font-size:9px">${txt}</span>`;
  const rows = list.slice(ui.xBodyPage * _pg_xbody, (ui.xBodyPage + 1) * _pg_xbody).map((b) => {
    const type = b.kind === 'star' ? starLabel(b.starType) : b.kind === 'planet' ? tr(b.cls) : 'Cuerpo';
    const tags = [
      b.scanned ? (b.first ? badge('Primer descubrimiento', 'cyan') : b.wasDiscovered ? badge('Ya descubierto') : '') : badge('Sin escanear', 'amber'),
      b.kind === 'planet' ? (b.mapped ? badge(b.firstMapped ? 'Primero en cartografiar' : 'Cartografiado', 'cyan') : b.interest ? badge('Cartografiar', 'amber') : '') : '',
      b.terra ? badge('Terraformable', 'cyan') : '',
      b.bio ? badge(`Bio ${b.bio}`, 'cyan') : '', b.geo ? badge(`Geo ${b.geo}`) : '',
      b.landable ? badge('Aterrizable') : '',
    ].join('');
    const val = b.scanned ? `<span class="num ${b.interest ? 'cyan' : ''}" style="font-size:16px">${fmtCr(b.value)}</span>` : `<span class="num soft" style="font-size:15px" title="Valor si lo escaneas tú (sin primer descubrimiento)">~${fmtCr(b.valueScan)}</span>`;
    const more = b.kind === 'planet' && !b.mapped && b.valueMapped ? `<span class="soft" style="font-size:11px">${fmtCr(b.valueMapped)} cartografiado</span>` : '';
    return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1.1fr) 90px minmax(0,1.4fr) 150px;gap:10px;align-items:center;padding:6px 12px;min-height:52px">
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:16px">${esc(shortBodyName(b.name, sysName))}</span><span class="soft nowrap" style="font-size:12px">${esc(type)}</span></span>
      <span class="num soft" style="font-size:14px;text-align:right">${b.distLs != null ? `${nf(b.distLs)} ls` : '—'}</span>
      <span style="display:flex;flex-wrap:wrap;gap:4px">${tags}</span>
      <span style="display:flex;flex-direction:column;align-items:flex-end">${val}${more}</span>
    </div>`;
  }).join('') || `<div class="empty">${tab === 'todo' ? 'Has escaneado todos los cuerpos que se conocen.' : tab === 'interest' ? 'Ningún cuerpo de mucho valor ni con señales biológicas.' : X.spansh === 'pending' ? 'Buscando el sistema en Spansh…' : 'Escanea el sistema con el FSS para ver sus cuerpos.'}</div>`;
  const found = sys.total != null ? `${nf(sys.found)} / ${nf(sys.total)}` : sys.scanned ? nf(sys.scanned) : '—';
  const left = `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="ti nowrap" style="font-size:20px">${esc(sysName)}</span><span style="display:flex;gap:6px">${sys.allFound ? '<span class="eb cyan">Sistema completo</span>' : ''}${spChip}</span></div>
    <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px">${stat('Cuerpos escaneados', found, sys.allFound ? 'cyan' : '')}${stat('Valor escaneado', sys.value ? fmtCr(sys.value) : '—')}${stat('Por cartografiar', nf(sys.mapLeft), sys.mapLeft ? 'amber' : '')}${stat('Ganas cartografiando', sys.mapGain ? `+${fmtCr(sys.mapGain)}` : '—', sys.mapGain ? 'cyan' : '')}${stat('Otras señales', sys.nonBodyCount != null ? nf(sys.nonBodyCount) : '—')}</div>
    ${!sys.honked && X.spansh !== 'ok' ? '<span class="eb amber">Haz el escaneo de descubrimiento (claxon del FSS) para saber cuántos cuerpos hay</span>' : ''}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;gap:6px">${tabs.map(([k, t, n]) => `<button type="button" class="tab small ${tab === k ? 'on' : ''}" data-xtab="${k}">${t} · ${n}</button>`).join('')}</span>${pager2('xbody', ui.xBodyPage, pages)}</div>
    <div style="display:flex;flex-direction:column;gap:5px">${rows}</div>
    <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Valores estimados con la fórmula de la comunidad (primer descubrimiento ×2,6; cartografiar con las sondas objetivo, +25 %). «De interés»: vale más de 300.000 CR cartografiado o tiene señales biológicas. Los cuerpos sin escanear salen de Spansh.</span>
  </section>`;

  // datos sin vender
  const U = X.unsold;
  const cPer = fitN('xcarto', 6); const cpages = Math.max(1, Math.ceil(U.carto.systems.length / cPer)); ui.xCartoPage = Math.min(ui.xCartoPage || 0, cpages - 1);
  const bPer = fitN('xbio', 4); const bpages = Math.max(1, Math.ceil(U.bio.list.length / bPer)); ui.xBioPage = Math.min(ui.xBioPage || 0, bpages - 1);
  const cartoRows = U.carto.systems.slice(ui.xCartoPage * cPer, ui.xCartoPage * cPer + cPer).map((x) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:14px">${esc(x.name || '—')}</span><span class="soft" style="font-size:11px">${nf(x.bodies)} cuerpos${x.first ? ` · ${nf(x.first)} primeros` : ''}${x.mapped ? ` · ${nf(x.mapped)} cartografiados` : ''}</span></span><span class="num" style="font-size:14px">${fmtCr(x.value)}</span></div>`).join('') || '<span class="soft" style="font-size:13px">Nada pendiente de vender.</span>';
  const bioRows = U.bio.list.slice(ui.xBioPage * bPer, ui.xBioPage * bPer + bPer).map((x) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:14px">${esc(x.name)}</span><span class="soft nowrap" style="font-size:11px">${esc([x.variant, x.bodyName || x.systemName].filter(Boolean).join(' · '))}</span></span><span class="num ${x.value ? '' : 'soft'}" style="font-size:14px" title="${x.value ? 'Valor base; si eres el primero en ese cuerpo, el juego paga hasta 5 veces más' : 'Aún no sé su valor: sale al venderla o si Spansh la conoce'}">${x.value ? fmtCr(x.value) : '¿?'}</span></div>`).join('') || '<span class="soft" style="font-size:13px">Ninguna muestra pendiente de vender.</span>';
  const ls = X.lastSale;
  const mid = `<section class="pn card" style="min-height:0;overflow:hidden">
    <span class="ti" style="font-size:16px">Datos sin vender</span>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Cartografía', fmtCr(U.carto.value), U.carto.value ? 'cyan' : '')}${stat('Exobiología', U.bio.list.length ? fmtCr(U.bio.value) + (U.bio.unknown ? ' +¿?' : '') : '—', U.bio.value ? 'cyan' : '')}</div>
    <span class="soft" style="font-size:12px">${U.since ? `Desde el ${fmtWhen(U.since)} UTC` : 'Sin datos pendientes'}${ls ? ` · última venta: ${ls.kind === 'bio' ? 'exobiología' : 'cartografía'}${ls.total != null ? ` por ${fmtCr(ls.total)}` : ''} (${fmtWhen(ls.at)})` : ''}</span>
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb nowrap">Cartografía · ${nf(U.carto.systems.length)} sistemas</span>${pager2('xcarto', ui.xCartoPage, cpages)}</div>
    <div style="display:flex;flex-direction:column;gap:4px">${cartoRows}</div>
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Exobiología · ${nf(U.bio.list.length)} muestras</span>${pager2('xbio', ui.xBioPage, bpages)}</div>
    <div style="display:flex;flex-direction:column;gap:4px">${bioRows}</div>
    <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Estimación con tus diarios de los últimos 45 días. Si mueres, se pierde todo lo que no hayas vendido.</span>
  </section>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 400px 420px;gap:12px;min-height:0;height:100%">${left}${mid}${neutronCard(s, v)}</div>`;
}

function neutronCard(s, v) {
  const N = v.neutron;
  const busy = ui.nr && ui.nr.busy;
  const msg = ui.nr && ui.nr.error ? `<span class="eb red">${esc(ui.nr.error)}</span>` : busy ? '<span class="eb cyan">Calculando la ruta en Spansh…</span>' : '';
  if (!N) {
    const sug = (ui.nrSug || []).slice(0, 5).map((r) => `<button type="button" class="pick" data-nrpick="${esc(r.name)}"><span>${esc(r.name)}</span></button>`).join('');
    return `<section class="pn card" style="min-height:0;overflow:hidden">
      <span class="ti" style="font-size:16px">Ruta de neutrones</span>
      <span class="soft" style="font-size:13px;line-height:1.35">Calcula con el Neutron Plotter de Spansh una ruta que pasa por estrellas de neutrones: al cruzar su chorro, el FSD se sobrecarga y salta cuatro veces más lejos.</span>
      <input id="nr-dest" class="search" type="text" spellcheck="false" autocomplete="off" placeholder="Sistema de destino…" value="${esc(ui.nrDest || '')}">
      ${sug ? `<div style="display:flex;flex-direction:column;gap:4px">${sug}</div>` : ''}
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${statName('Desde', clean(s.location.system) || '—', 16)}${stat('Alcance de salto', s.ship.maxJumpRange ? `${nf(s.ship.maxJumpRange, 2)} al` : '—')}</div>
      <button type="button" class="act" data-nrplot="1" ${busy || !(ui.nrDest || '').trim() ? 'disabled' : ''} style="height:56px">${busy ? 'Calculando…' : 'Calcular ruta'}</button>
      ${msg}
      <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Usa el alcance de tu nave actual y una eficiencia del 60 %. La ruta se guarda hasta que la borres.</span>
    </section>`;
  }
  const rest = N.jumps.slice(N.at + 1);
  const nPer = fitN('xnr', 6); const pages = Math.max(1, Math.ceil(Math.max(0, rest.length - 1) / nPer)); ui.xNrPage = Math.min(ui.xNrPage || 0, pages - 1);
  const up = rest.slice(1).slice(ui.xNrPage * nPer, ui.xNrPage * nPer + nPer).map((j) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 10px"><span class="va nowrap" style="font-size:14px">${esc(j.system)}</span><span style="display:flex;gap:6px;align-items:center">${j.neutron ? '<span class="eb cyan" style="font-size:9px">Neutrones</span>' : ''}<span class="num soft" style="font-size:13px">${nf(j.jumps)} saltos</span></span></div>`).join('');
  const nx = N.next;
  const next = N.arrived ? '<div class="in" style="padding:14px;display:flex;flex-direction:column;gap:4px"><span class="eb cyan">Has llegado</span><span class="va" style="font-size:20px">' + esc(N.to) + '</span></div>'
    : nx ? `<div class="in" style="padding:12px 14px;display:flex;flex-direction:column;gap:6px;border-color:var(--amber)">
        <span class="eb amber">${N.here ? 'Siguiente punto' : 'Vas hacia'}</span>
        <span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="va nowrap" style="font-size:22px">${esc(nx.system)}</span><button type="button" class="nav-btn" style="width:110px" data-copy="1" data-name="${esc(nx.system)}">Copiar</button></span>
        <span style="display:flex;gap:6px">${nx.neutron ? '<span class="eb cyan">Estrella de neutrones</span>' : '<span class="eb dim">Sin neutrones</span>'}<span class="eb dim">${nf(nx.jumps)} saltos</span>${nx.dist != null ? `<span class="eb dim">${nf(nx.dist)} al</span>` : ''}</span>
      </div>` : '';
  return `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span class="ti nowrap" style="font-size:16px">Ruta a ${esc(N.to)}</span><span class="eb dim">${nf(N.range, 2)} al</span></div>
    ${meter('Recorrido', `${nf(N.done * 100)} %`, N.done, 'on')}
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Saltos que quedan', nf(N.jumpsLeft))}${stat('Quedan', N.left != null ? `${nf(N.left)} al` : '—')}${stat('Punto', `${nf(N.at + 1)} / ${nf(N.jumps.length)}`)}</div>
    ${next}
    ${up ? `<div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Después</span>${pager2('xnr', ui.xNrPage, pages)}</div><div style="display:flex;flex-direction:column;gap:4px">${up}</div>` : ''}
    ${msg}
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:auto"><button type="button" class="tab" data-nrreplot="1" ${busy ? 'disabled' : ''}>Recalcular</button><button type="button" class="tab" data-nrclear="1">Borrar ruta</button></div>
  </section>`;
}
async function neutronPlot(to) {
  if (!to || (ui.nr && ui.nr.busy)) return;
  ui.nr = { busy: true }; ui.nrSug = []; render();
  const r = await window.edbubble.neutronPlot({ to });
  ui.nr = r.ok ? null : { error: r.error }; ui.xNrPage = 0;
  if (r.ok) ui.nrDest = '';
  render();
}

function screenCombate(s, v) {
  const c = v.combat || {};
  const t = c.target;
  const f = s.status.flags || {};
  // --- Objetivo
  let tgt;
  if (!t) {
    tgt = '<div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:20px;color:var(--soft)">Sin objetivo</span><span style="font-size:14px">Fija una nave en el juego: aquí verás quién la pilota, su estado legal y su recompensa.</span></div>';
  } else {
    const legalCol = t.hostile ? 'var(--cyan)' : t.legal === 'Clean' ? 'var(--amber)' : 'var(--soft)';
    tgt = `
      <span class="ti nowrap" style="font-size:28px">${esc(t.ship || '—')}</span>
      <span class="soft nowrap" style="font-size:15px">${t.stage >= 1 ? esc(or(t.pilot, 'Piloto desconocido')) : 'Escaneando…'}${t.rank ? ` · <span class="va">${esc(t.rank)}</span>` : ''}</span>
      <div class="kv" style="font-size:16px">
        <span class="eb" style="font-size:10px">Facción</span><span class="nowrap">${esc(or(t.faction))}</span>
        <span class="eb" style="font-size:10px">Estado legal</span><span style="color:${legalCol}">${esc(or(t.legalEs))}${t.legal === 'Clean' ? ' · atacarla es delito' : ''}</span>
        <span class="eb" style="font-size:10px">Recompensa</span><span class="num ${t.bounty ? 'cyan' : 'soft'}">${t.bounty ? fmtCr(t.bounty) : t.stage >= 3 ? 'Ninguna' : '—'}</span>
        ${t.power ? `<span class="eb" style="font-size:10px">Potencia</span><span>${esc(t.power)}</span>` : ''}
      </div>
      ${cbBar('Escudo', t.shield, 'var(--cyan)')}
      ${cbBar('Casco', t.hull, 'var(--amber)')}
      ${t.subsystem ? `<div class="in" style="display:flex;justify-content:space-between;padding:8px 12px"><span class="eb">Subsistema · ${esc(t.subsystem)}</span><span class="num">${t.subHealth != null ? `${nf(t.subHealth)} %` : '—'}</span></div>` : ''}
      ${(() => { const im = shipRender(t.shipId || t.shipType) || shipRenderByName(t.ship); return im ? `<div class="tgt-ship">${RETICLE.replace('<svg ', '<svg preserveAspectRatio="none" ')}${im}</div>` : ''; })()}
      <span class="eb dim" style="font-size:10px;margin-top:auto">${t.stage >= 3 ? 'Escaneo completo' : `Escaneo ${t.stage}/3`} · ${agoText(t.at)}</span>`;
  }
  // Escudo y casco de tu nave no se muestran: el juego los enseña al momento y el diario no los da al día.
  const legal = s.cmdr.legalState;
  const own = `<section class="pn card" style="gap:6px">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Tu estado legal</span><span class="va ${legal && legal !== 'Clean' ? 'amber' : ''}" style="font-size:18px">${esc(legal === 'Clean' ? 'Limpio' : or(legal))}</span></div>
      <span class="nowrap" style="display:block;overflow:hidden">${feedbackLine()}</span>
    </section>`;
  const left = `<aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">
      <section class="pn card" style="flex:1;min-height:0;overflow:hidden;border-left:3px solid ${t && t.hostile ? 'var(--cyan)' : t && t.legal === 'Clean' ? 'var(--amber)' : 'var(--line2)'}"><span class="eb">Objetivo</span>${tgt}</section>
      ${cbAct('powerplant', 'Fijar planta de energía', 'pp')}
      ${cbAct('wing1', 'Fijar objetivo de mi compañero', 'wing')}
      ${own}
    </aside>`;

  // --- Zona y sesión
  const z = c.zone; const S = c.session || {};
  const zoneHead = z
    ? `<span class="ti nowrap" style="font-size:24px">${esc(z.name)}</span>
       <span class="soft" style="font-size:15px">${z.side ? `Luchas por <span class="cyan">${esc(z.side)}</span> contra <span class="red">${esc(z.enemy || '—')}</span>` : z.kind === 'cz' ? 'Elige bando en el panel de funciones: el primer bono dirá por quién luchas.' : 'Las recompensas se cobran en la facción que las emite.'}</span>
       <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
         ${stat('Bajas aquí', nf(z.bonds + z.bounties), 'cyan')}${stat('Créditos aquí', fmtCr(z.bondCr + z.bountyCr), 'cyan')}${stat('Desde', hhmm(z.at))}
       </div>`
    : `<span class="ti" style="font-size:24px;color:var(--soft)">Fuera de zona de combate</span><span class="soft" style="font-size:14px">Al caer en una zona de conflicto o de extracción, aquí se cuentan las bajas y los créditos de esa zona.</span>`;
  const { items: kills, pager: killPager } = cbPage('kills', c.kills || []);
  const mid = `<main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">
      <section class="pn card" style="border-left:3px solid ${z ? 'var(--red,#ff4b4b)' : 'var(--line2)'}"><span class="eb">Zona</span>${zoneHead}</section>
      <section class="pn card">
        <span class="ti" style="font-size:16px">Esta sesión de juego</span>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
          ${stat('Bonos de combate', `${nf(S.bonds)} · ${fmtCr(S.bondCr)}`)}${stat('Recompensas', `${nf(S.bounties)} · ${fmtCr(S.bountyCr)}`)}${stat('Interdicciones', `${nf((S.interdicted || 0) + (S.escaped || 0))}${S.escaped ? ` · ${nf(S.escaped)} evadidas` : ''}`)}${stat('Destruido', nf(S.deaths), S.deaths ? 'red' : '')}
        </div>
      </section>
      <section class="pn card" style="flex:1;min-height:0;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Últimas bajas</span>${killPager}</div>
        <div style="display:flex;flex-direction:column;gap:4px">
          ${kills.map((k) => `<div class="in row" style="grid-template-columns:70px minmax(0,1fr) minmax(0,1fr) 130px;height:38px">
            <span class="num soft" style="padding-left:12px">${hhmm(k.at)}</span>
            <span class="nowrap va">${esc(or(k.ship, k.kind === 'bond' ? 'Nave enemiga' : 'Nave buscada'))}${k.pilot ? ` <span class="soft">· ${esc(k.pilot)}</span>` : ''}</span>
            <span class="nowrap soft">${esc(or(k.faction))}</span>
            <span class="num ${k.kind === 'bond' ? 'amber' : 'cyan'}" style="text-align:right;padding-right:12px">${fmtCr(k.reward)}</span></div>`).join('') || '<span class="soft" style="font-size:14px">Sin bajas en esta sesión.</span>'}
        </div>
        <span class="note" style="margin-top:auto"><span class="amber">■</span> bono de combate · <span class="cyan">■</span> recompensa</span>
      </section>
    </main>`;

  // --- Pestañas de la derecha
  const tab = ui.cbTab || 'cobrar';
  const nMass = (c.massacre || []).length;
  const tabs = `<div style="display:flex;gap:6px">
      <button type="button" class="tab ${tab === 'cobrar' ? 'on' : ''}" data-cbtab="cobrar" style="flex:1;white-space:nowrap;padding:0 6px">Por cobrar</button>
      <button type="button" class="tab ${tab === 'masacre' ? 'on' : ''}" data-cbtab="masacre" style="flex:1;white-space:nowrap;padding:0 6px">Masacres${nMass ? ` <span class="num">${nMass}</span>` : ''}</button>
      <button type="button" class="tab ${tab === 'conflictos' ? 'on' : ''}" data-cbtab="conflictos" style="flex:1;white-space:nowrap;padding:0 6px">Conflictos${c.conflicts && c.conflicts.length ? ` <span class="num">${c.conflicts.length}</span>` : ''}</button>
      <button type="button" class="tab ${tab === 'cerca' ? 'on' : ''}" data-cbtab="cerca" style="flex:1;white-space:nowrap;padding:0 6px" title="Zonas de combate, RES y balizas comprometidas que otros comandantes han detectado cerca (EDDN)">Cerca</button></div>`;
  let body;
  if (tab === 'cobrar') {
    const rows = [...(c.bonds || []).map((x) => ({ ...x, kind: 'bond' })), ...(c.bounties || []).map((x) => ({ ...x, kind: 'bounty' }))];
    const { items, pager } = cbPage('cobrar', rows);
    body = `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Bonos de combate', fmtCr(c.bondsTotal), 'amber')}${stat('Recompensas', fmtCr(c.bountiesTotal), 'cyan')}</div>
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Por facción</span>${pager}</div>
      <div style="display:flex;flex-direction:column;gap:4px">${items.map((x) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="nowrap va">${esc(x.faction)}</span><span class="eb dim" style="font-size:10px">${x.kind === 'bond' ? 'Bonos' : 'Recompensas'} · ${nf(x.n)}</span></span><span class="num ${x.kind === 'bond' ? 'amber' : 'cyan'}">${fmtCr(x.cr)}</span></div>`).join('') || '<span class="soft" style="font-size:14px">Nada pendiente de cobrar.</span>'}</div>
      <span class="note" style="margin-top:auto">Desde 4.5, las recompensas se cobran en cualquier Contacto Administrativo (estación o portaaviones), aunque la facción no esté en el sistema y sin bonus por cobrar en el sistema de origen. Los bonos de combate se cobran en una estación de la facción que los da. Si destruyen tu nave, se pierden.</span>`;
  } else if (tab === 'masacre') {
    const { items, pager } = cbPage('masacre', c.massacre || []);
    const st = (c.stacks || [])[0];
    body = `${st ? `<div class="in" style="display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-color:var(--amber)"><span class="eb">Objetivo · ${esc(st.target)}</span><span class="num amber" style="font-size:26px">${st.left ? `Faltan ${nf(st.left)} bajas` : 'Todas listas'}</span><span class="soft" style="font-size:13px">${nf(st.missions)} misiones de ${nf(Object.keys(st.issuers).length)} facciones · ${fmtCr(st.reward)}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Misiones</span>${pager}</div>
      <div style="display:flex;flex-direction:column;gap:6px">${items.map((m) => `<div class="in" style="display:flex;flex-direction:column;gap:4px;padding:8px 12px;${m.done ? 'border-color:var(--cyan)' : ''}">
          <div style="display:flex;justify-content:space-between;gap:8px"><span class="nowrap va">${esc(m.faction)}</span><span class="num ${m.done ? 'cyan' : ''}">${nf(Math.min(m.kills, m.need))}/${nf(m.need)}</span></div>
          <span class="bar" style="height:6px"><span style="width:${Math.min(1, m.kills / Math.max(1, m.need)) * 100}%;background:${m.done ? 'var(--cyan)' : 'var(--amber)'}"></span></span>
          <span class="eb dim nowrap" style="font-size:10px">Contra ${esc(m.target)} · ${fmtCr(m.reward)}${m.wing ? ' · ala' : ''}${m.done ? ' · <span class="cyan">entrégala</span>' : m.expiry ? ` · vence ${String(m.expiry).slice(5, 10)} ${hhmm(m.expiry)}` : ''}</span></div>`).join('') || '<span class="soft" style="font-size:14px">No tienes misiones de masacre.</span>'}</div>
      <span class="note" style="margin-top:auto">Cada baja cuenta para una misión de cada facción que te la dio, como en el juego. Las bajas que hiciste antes de abrir la app se cuentan desde tus diarios.</span>`;
  } else if (tab === 'cerca') {
    const L = v.live;
    const list = (L && L.signals) || [];
    const { items, pager } = cbPage('cerca', list);
    const col = (k) => (k === 'cz' || k === 'ppcz' ? 'red' : k === 'res' ? 'cyan' : 'yellow');
    body = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">${L && L.enabled ? 'Menos de 80 al · EDDN' : 'EDDN desactivado (Ajustes)'}</span>${pager}</div>
      <div style="display:flex;flex-direction:column;gap:4px">${items.map((x) => `<div class="in" style="display:flex;flex-direction:column;gap:4px;padding:6px 10px">
          <span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="va nowrap" style="font-size:15px">${esc(x.system)} <span class="soft" style="font-size:12px">· ${nf(x.dist, 1)} al</span></span>${trRowBtns({ system: x.system, distance: x.dist }, { label: 'Combate' })}</span>
          <span style="display:flex;gap:6px;flex-wrap:wrap">${x.items.map((y) => `<span class="eb ${col(y.kind)}" style="font-size:10px">${esc(y.label)}</span>`).join('')}<span class="eb dim" style="font-size:10px">${liveAgo(x.t)}</span></span>
        </div>`).join('') || '<span class="soft" style="font-size:14px;line-height:1.4">Nada detectado cerca todavía. Aparece cuando otros comandantes escanean sistemas con el FSS o entran en ellos (EDDN).</span>'}</div>
      <span class="note" style="margin-top:auto">Las zonas de combate duran lo que dura la guerra (se muestran hasta 3 días después de verlas); las RES son fijas.</span>`;
  } else {
    const { items, pager } = cbPage('conflictos', c.conflicts || []);
    body = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">${esc(or(clean(s.location.system), 'Sistema'))}</span>${pager}</div>
      <div style="display:flex;flex-direction:column;gap:8px">${items.map((x) => {
        const side = (y, col) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) 54px;gap:8px;align-items:center"><span style="display:flex;flex-direction:column;min-width:0"><span class="nowrap va">${esc(y.name)}</span><span class="eb dim nowrap" style="font-size:10px">${y.stake ? `En juego: ${esc(y.stake)}` : 'Sin activo en juego'}</span></span><span class="num" style="font-size:22px;color:${col};text-align:right">${nf(y.won)}</span></div>`;
        return `<div class="in" style="display:flex;flex-direction:column;gap:6px;padding:10px 12px"><div style="display:flex;justify-content:space-between"><span class="eb">${esc(x.type)}</span><span class="eb ${x.status === 'En curso' ? 'red' : 'dim'}">${esc(x.status)}</span></div>${side(x.a, 'var(--cyan)')}${side(x.b, 'var(--amber)')}</div>`;
      }).join('') || '<span class="soft" style="font-size:14px">No hay guerras ni elecciones en este sistema.</span>'}</div>
      <span class="note" style="margin-top:auto">Los números grandes son los días ganados de cada bando. El diario los da al entrar en el sistema.</span>`;
  }
  const fighter = `<section class="pn card" style="gap:8px"><div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Caza</span><span class="eb ${c.fighter ? 'cyan' : 'dim'}">${c.fighter ? `Fuera · ${c.fighter.crew ? 'tripulante' : 'tú'}` : 'En el hangar'}</span></div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">${FIGHTER.map(([id, l]) => cbAct(id, l, 'sm', FIGHTER_IC[id])).join('')}</div>
      <span class="note">Para lanzar el caza usa el panel de funciones (derecha) del juego.</span></section>`;
  const right = `<aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">${fighter}<section class="pn card" style="flex:1;min-height:0;overflow:hidden">${tabs}${body}</section></aside>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr) 440px;gap:12px;min-height:0;height:100%">${left}${mid}${right}</div>`;
}

/* ---------- Estación ---------- */
const STATION_ICON = { Coriolis: 'coriolis', Orbis: 'orbis', Bernal: 'ocellus', Ocellus: 'ocellus', Dodec: 'dodec', Outpost: 'outpost', AsteroidBase: 'asteroid', MegaShip: 'megaship', FleetCarrier: 'carrier', CraterPort: 'surface_port', CraterOutpost: 'surface_outpost', OnFootSettlement: 'settlement', SpaceConstructionDepot: 'outpost', PlanetaryConstructionDepot: 'surface_outpost' };
const STATE_ES = { Expansion: 'Expansión', Boom: 'Auge', Bust: 'Quiebra', CivilUnrest: 'Disturbios', CivilWar: 'Guerra civil', War: 'Guerra', Election: 'Elecciones', Lockdown: 'Confinamiento', Outbreak: 'Epidemia', Famine: 'Hambruna', Retreat: 'Retirada', InfrastructureFailure: 'Fallo de infraestructuras', Investment: 'Inversión', PirateAttack: 'Ataque pirata', PublicHoliday: 'Festividad', Drought: 'Sequía', Blight: 'Plaga', None: 'Sin estado' };

function screenEstacion(s, v) {
  const st = v.station;
  if (!st) return '<section class="pn card"><span class="ti" style="font-size:16px">Estación</span><div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:22px;color:var(--soft)">Aún no has atracado</span><span style="font-size:15px">Al atracar en una estación aparecerán aquí sus servicios, su mercado y lo que te interesa comprar o vender.</span></div></section>';
  const icon = STATION_ICON[st.type];
  const econ = st.economies.slice(0, 4);
  const econTotal = st.economies.reduce((a, e) => a + e.proportion, 0) || 1;
  const hero = `
    <section class="pn card" style="display:grid;grid-template-columns:96px minmax(0,1fr) 420px 360px;gap:22px;align-items:center">
      <span style="display:flex;justify-content:center">${stationImg(icon, { type: st.type, name: st.name, label: STATION_TYPES[st.type] }, 88)}</span>
      <span style="display:flex;flex-direction:column;gap:4px;min-width:0">
        <span class="eb">${st.here ? '<span class="cyan">Atracado</span>' : `Último atraque · ${st.at ? `${String(st.at).slice(0, 10)} ${hhmm(st.at)} UTC` : '—'}`}</span>
        <span class="ti nowrap" style="font-size:34px">${esc(siteName(st.name))}</span>
        <span class="eb">${esc(STATION_TYPES[st.type] || st.type || '—')} · ${esc(clean(st.system) || '—')} · ${nf(st.distLs, 0)} ls de la estrella</span>
      </span>
      <div class="kv" style="font-size:15px">
        <span class="eb" style="font-size:10px">Facción</span><span class="nowrap">${esc(or(st.faction))}</span>
        <span class="eb" style="font-size:10px">Estado</span><span class="amber">${esc(STATE_ES[st.factionState] || tr(st.factionState) || '—')}</span>
        <span class="eb" style="font-size:10px">Gobierno</span><span>${esc(tr(st.government) || '—')}</span>
        <span class="eb" style="font-size:10px">Plataformas</span><span class="num">${st.pads.S ?? '—'} S · ${st.pads.M ?? '—'} M · <span class="amber">${st.pads.L ?? '—'} L</span></span>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <span class="eb">Economías</span>
        ${econ.map((e) => `<div style="display:grid;grid-template-columns:130px minmax(0,1fr) 40px;gap:8px;align-items:center"><span class="nowrap" style="font-size:14px">${esc(tr(e.name))}</span><span class="bar" style="height:7px"><span style="width:${(e.proportion / econTotal) * 100}%;background:var(--cyan)"></span></span><span class="num soft" style="font-size:12px;text-align:right">${nf((e.proportion / econTotal) * 100, 0)} %</span></div>`).join('') || '<span class="soft">—</span>'}
      </div>
    </section>`;

  const services = `
    <section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between"><span class="ti" style="font-size:16px">Servicios</span><span class="eb dim">${st.services.filter((x) => x.on).length} de ${st.services.length}</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        ${st.services.map((x) => `<span class="svc-row ${x.on ? 'on' : ''}"><span class="dot ${x.on ? 'on' : ''}"></span>${esc(x.label)}</span>`).join('')}
      </div>
    </section>`;

  const m = st.market;
  const block = (title, right, rows, empty) => `
    <div style="display:flex;flex-direction:column;gap:6px">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="eb amber">${title}</span>${right || ''}</div>
      ${rows || `<span class="soft" style="font-size:14px;padding:4px 0">${empty}</span>`}
    </div>`;
  let market;
  if (!m) {
    market = `<div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:18px;color:var(--soft)">Abre el mercado en el juego</span><span style="font-size:14px">El juego solo guarda los precios de esta estación (Market.json) cuando abres su mercado de mercancías.</span></div>`;
  } else {
    const row = (cols, cells) => `<div class="in row" style="grid-template-columns:${cols};height:34px">${cells}</div>`;
    const vsMean = (p, mean) => (mean ? `<span class="${p >= mean ? 'cyan' : 'yellow'}">${p >= mean ? '+' : ''}${nf(((p - mean) / mean) * 100, 0)} %</span>` : '');
    const dep = m.forDepot.slice(0, 5).map((r) => row('minmax(0,1fr) 120px 140px 110px', `<span class="nowrap" style="padding-left:12px">${esc(r.name)}</span><span class="num amber" style="text-align:right">faltan ${nf(r.remaining)}</span><span class="num cyan" style="text-align:right">${nf(r.stock)} t</span><span class="num soft" style="text-align:right;padding-right:12px">${nf(r.buy)} cr</span>`)).join('');
    const sell = m.sellCargo.slice(0, 5).map((c) => row('minmax(0,1fr) 90px 110px 90px 140px', `<span class="nowrap" style="padding-left:12px">${esc(c.name)}${c.stolen ? ' <span class="eb red" style="font-size:10px">robada</span>' : ''}</span><span class="num soft" style="text-align:right">${nf(c.count)} t</span><span class="num" style="text-align:right">${c.sell ? `${nf(c.sell)} cr` : '<span class="dim">no compra</span>'}</span><span class="num" style="text-align:right">${c.sell ? vsMean(c.sell, c.mean) : ''}</span><span class="num cyan" style="text-align:right;padding-right:12px">${c.total ? `${nf(c.total)} cr` : '—'}</span>`)).join('');
    const best = m.bestSells.slice(0, 6).map((b) => row('minmax(0,1fr) 140px 120px 90px', `<span class="nowrap" style="padding-left:12px">${esc(b.name)}</span><span class="num" style="text-align:right">${nf(b.sell)} cr</span><span class="num soft" style="text-align:right">${nf(b.demand)} t</span><span class="num" style="text-align:right;padding-right:12px">${vsMean(b.sell, b.mean)}</span>`)).join('');
    market = `
      ${block(`Para tu construcción${m.depotName ? ` · ${esc(siteName(m.depotName))}` : ''}`, '<span class="eb dim">faltan · stock · precio</span>', dep, m.depotName ? 'Aquí no se vende nada de lo que le falta a tu construcción.' : 'No tienes construcciones con material pendiente.')}
      ${block('Vender tu carga', m.sellCargo.length ? `<span class="eb">Total <span class="num cyan" style="font-size:15px;letter-spacing:0">${nf(m.sellTotal)} cr</span></span>` : '', sell, 'Bodega vacía.')}
      ${block('Lo que más paga aquí', '<span class="eb dim">precio · demanda · vs media</span>', best, 'Esta estación no compra nada.')}`;
  }
  const marketCard = `
    <section class="pn card" style="min-height:0;overflow:hidden;gap:16px">
      <div style="display:flex;justify-content:space-between"><span class="ti" style="font-size:16px">Mercado</span>${m ? `<span class="eb dim">Market.json · ${String(m.at || '').slice(0, 10) === new Date().toISOString().slice(0, 10) ? '' : `${String(m.at || '').slice(0, 10)} `}${hhmm(m.at)} UTC</span>` : ''}</div>
      ${market}
    </section>`;

  const cg = st.communityGoals;
  const cgCard = `
    <section class="pn card" style="min-height:0;overflow:hidden">
      <span class="ti" style="font-size:16px">Objetivo comunitario</span>
      ${cg.length ? cg.slice(0, 2).map((g) => `<div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:4px">
          <span class="va" style="font-size:16px">${esc(g.title)}</span>
          <span class="eb" style="font-size:10px">${esc(siteName(g.station) || '')} · ${esc(g.system || '')}</span>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:4px">${stat('Nivel', g.tier || '—')}${stat('Tu aporte', nf(g.contribution))}${stat('Tu posición', g.band != null ? `top ${g.band} %` : '—', 'cyan')}</div>
        </div>`).join('') : '<span class="soft" style="font-size:14px">No participas en ningún objetivo comunitario activo.</span>'}
    </section>`;
  // Ingenieros de naves (Horizons, ID 300xxx, grados 1-5) y de equipo a pie (Odyssey, ID 400xxx, sin grados)
  const ranks = Object.entries(st.engineering.ranks || {}).map(([name, r]) => ({ name, ...r }));
  const isSuit = (r) => String(r.id || '').startsWith('4') || ODYSSEY_ENGINEERS.has(r.name);
  const shipEng = ranks.filter((r) => !isSuit(r));
  const suitEng = ranks.filter(isSuit);
  const shipG5 = shipEng.filter((r) => r.progress === 'Unlocked' && r.rank === 5).length;
  const shipUnl = shipEng.filter((r) => r.progress === 'Unlocked').length;
  const suitUnl = suitEng.filter((r) => r.progress === 'Unlocked' || r.progress === 'Invited').length; // en Odyssey «Invited» ya da acceso
  const last = st.engineering.last;
  const engCard = `
    <section class="pn card" style="min-height:0;overflow:hidden">
      <span class="ti" style="font-size:16px">Ingenieros</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">${stat('Naves · grado 5', shipEng.length ? `${shipG5} / ${shipEng.length}` : '—', shipEng.length && shipG5 === shipEng.length ? 'cyan' : '')}${stat('A pie · desbloqueados', suitEng.length ? `${suitUnl} / ${suitEng.length}` : '—')}</div>
      ${shipEng.length ? `<span class="soft" style="font-size:13px;line-height:1.35">${shipG5 === shipEng.length ? '<span class="cyan">Todos los de naves en grado 5.</span>' : `${shipUnl} de ${shipEng.length} de naves desbloqueados.`} Los de a pie no tienen grados.</span>` : ''}
      ${last ? `<div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:2px"><span class="eb" style="font-size:10px">Último trabajo · ${hhmm(last.at)} UTC</span><span class="va" style="font-size:15px">${esc(last.blueprint)} G${esc(last.level)}</span><span class="soft" style="font-size:13px">${esc(last.engineer)}</span></div>` : '<span class="soft" style="font-size:14px">Sin trabajos de ingeniero en esta sesión.</span>'}
      ${st.services.find((x) => x.key === 'engineer' && x.on) ? '<span class="eb cyan">Esta estación tiene ingeniero</span>' : ''}
    </section>`;

  return `
  <div style="display:flex;flex-direction:column;gap:12px;min-height:0">
    ${hero}
    <div style="flex:1;display:grid;grid-template-columns:440px minmax(0,1fr) 420px;gap:12px;min-height:0">
      ${services}
      ${marketCard}
      <div style="display:flex;flex-direction:column;gap:12px;min-height:0">${cgCard}${engCard}</div>
    </div>
  </div>`;
}

/* ---------- Equipo: tu nave, builds y lista de deseos ---------- */
const PAD = { 1: 'S', 2: 'M', 3: 'L' };
const CORE_SLOTS = [['PowerPlant', 'Planta de energía'], ['MainEngines', 'Propulsores'], ['FrameShiftDrive', 'Motor FSD'], ['LifeSupport', 'Soporte vital'], ['PowerDistributor', 'Distribuidor'], ['Radar', 'Sensores'], ['FuelTank', 'Tanque de combustible'], ['Armour', 'Blindaje']];
const HP_SIZE = { Huge: 'enorme', Large: 'grande', Medium: 'mediano', Small: 'pequeño' };
function loadShipData() {
  if (ui.shipData || !window.edbubble || !window.edbubble.shipData || loadBlocked('shipData')) return;
  ui.shipData = 'loading';
  window.edbubble.shipData().then((r) => { ui.shipData = r; delete loadFail.shipData; render(); }).catch(() => { ui.shipData = null; loadFailed('shipData'); });
  loadRecipes();
}
const modNameEs = (D, n) => D.es[String(n).toLowerCase().replace(/[^a-z0-9]/g, '')] || n;
function modLabel(D, item) {
  const m = D.modules[item];
  if (!m) return { text: item, sub: '' };
  const mount = m.m ? ` · ${{ Fixed: 'fija', Gimballed: 'cardán', Turreted: 'torreta' }[m.m] || m.m}` : '';
  return { text: `${m.cl}${m.r} ${modNameEs(D, m.n)}`, sub: `${m.n}${mount}` };
}
/** Icono del efecto experimental (EDAssets). Se busca por palabras clave del id/nombre; sin coincidencia no se muestra. */
const FX_RULES = [
  [/corros/, 'corrosion'], [/incendiary|thermal_?(attack|shock)|thermal shock|thermal cascade|thermal conduit/, 'thermal-attack'],
  [/emissive|drag|increased/, 'increased-emissions'], [/mass_?lock|mass lock|lock_?down/, 'mass-locked'],
  [/scramble|phasing|lock_?breaker|target.?lock|ion_?disrupt|ion disrupt/, 'target-interferance'],
  [/overload|oversized|multi.?servo|targeting/, 'targeting-overload'],
  [/feedback|cascade|resonance|dispersal|distortion|screening|force_?shell|high_?yield|inertial|penetrator|impact|plasma|choking|flechette|radiant/, 'impulse-attack'],
  [/regen/, 'regeneration'], [/reflective|resistive|shield.*(boost|resist)|blast|thermo|kinetic|fast.?charge|lo-?draw|stripped|cluster|rapid|reinforc/, 'shield-reboot'],
  [/fsd|drive|mass_?manager|deep.?charge|stripped|sensor.?link|thermal.?spread|double.?braced|faster.?fsd|fuel/, 'fsd-reboot'],
  [/armou?r|deep.?plating|layered|reflective_?plating|metal.?composite|hull|chunky|plating/, 'hull-breach'],
  [/engine|thruster|drag|boost/, 'engine-disruption'], [/sensor|detection|scan|wake/, 'sensor-disruption'],
  [/damage|internal|concord/, 'internal-damage'],
];
function fxIcon(e) {
  const k = `${e.exp || ''} ${e.expName || ''}`.toLowerCase();
  if (!k.trim()) return '';
  const r = FX_RULES.find(([re]) => re.test(k));
  return r ? `<i class="ei-fx fx-${r[1]}"></i>` : '';
}
function engLine(e) {
  if (!e || !e.bp) return '';
  const R = ui.recipes && ui.recipes !== 'loading' ? ui.recipes : null;
  const bp = R && R.blueprints[e.bp] ? R.blueprints[e.bp].name : e.bp.replace(/^[^_]*_/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
  const ex = e.exp ? (R && R.specials[e.exp] ? R.specials[e.exp].name : (e.expName || e.exp)) : '';
  return `<span class="eb cyan" style="font-size:10px">${esc(bp)} G${esc(e.level ?? '?')}${e.pinned ? EI_PIN : ''}${ex ? ` · ${esc(ex)}${EI_EXP}${fxIcon(e)}` : ''}</span>`;
}
/** Iconos de Equipo (EDAssets: tipo de montaje y de daño; fan-made, ver THIRD_PARTY_NOTICES.md). Se pintan con máscaras CSS en el color de la skin. */
const EI_NUT = '<span class="ei ei-nut" title="Módulo con ingeniería"></span>';
const EI_EXP = '<svg class="ei ei-exp" viewBox="340 395 574 462" aria-label="Efecto experimental"><g fill="none" stroke="currentColor" stroke-width="59"><path d="M347 431C450 431 583 540 583 627C583 715 450 822 347 822"/><path d="M907 431C804 431 670 540 670 627C670 715 804 822 907 822"/></g><g fill="currentColor"><circle cx="388" cy="627" r="41"/><circle cx="866" cy="627" r="41"/></g></svg>';
const EI_PIN = '<svg class="ei ei-pin" viewBox="11 8 16 24" aria-label="Fijada"><g fill="currentColor"><rect x="16.6" y="9.4" width="2.4" height="15"/><rect x="19.6" y="9.6" width="6" height="3.8"/></g><path d="M13.2 20.8V26.6L17.9 29.6L22.8 26.6V20.8" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
// tipo de daño por grupo de arma (campo g de shipdata.json); los grupos que no están aquí no llevan icono de daño
const W_DMG = { kinetic: ['mc', 'advmc', 'axmc', 'axmce', 'fc', 'rg', 'gsc', 'ggc', 'abl'], thermal: ['pl', 'ul', 'bl', 'pa', 'gpc', 'ml'], explosive: ['c', 'mr', 'amr', 'axmr', 'axmre', 'nl', 'rfl', 'scl', 'sdm', 'tp', 'tbem'] };
const W_DMG_ES = { kinetic: 'Daño cinético', thermal: 'Daño térmico', explosive: 'Daño explosivo' };
const W_MOUNT = { Fixed: ['fixed', 'Montaje fijo'], Gimballed: ['gimballed', 'Montaje con cardán'], Turreted: ['turret', 'Montaje en torreta'] };
/** Tipo de módulo de ingeniería (clave de core/shipengineers.js) a partir del id del módulo del juego; null si ningún ingeniero lo mejora. */
const ENG_MOD_RULES = [
  [/^hpt_pulselaserburst_/, 'Burst Laser'], [/^hpt_pulselaser_/, 'Pulse Laser'], [/^hpt_beamlaser_/, 'Beam Laser'],
  [/^hpt_multicannon_/, 'Multi Cannon'], [/^hpt_cannon_/, 'Cannon'], [/^hpt_railgun_/, 'Rail Gun'], [/^hpt_slugshot_/, 'Fragment Cannon'],
  [/^hpt_plasmaaccelerator_/, 'Plasma Accelerator'], [/^hpt_minelauncher_/, 'Mine Launcher'], [/^hpt_mininglaser_/, 'Mining Laser'],
  [/^hpt_basicmissilerack_/, 'Missile Rack (Seeker)'], [/^hpt_(dumbfire|drunk)missilerack_/, 'Missile Rack (Dumbfire)'],
  [/^hpt_advancedtorppylon_/, 'Torpedo Pylon'], [/^hpt_causticmissile_/, 'Enzyme Missile Rack'], [/^hpt_mining_abrblstr_/, 'Abrasion Blaster'],
  [/^hpt_chafflauncher_/, 'Chaff Launcher'], [/^hpt_electroniccountermeasure_/, 'Electronic Countermeasure'], [/^hpt_heatsinklauncher_/, 'Heat Sink Launcher'],
  [/^hpt_plasmapointdefence_/, 'Point Defence'], [/^hpt_shieldbooster_/, 'Shield Booster'], [/^hpt_causticsinklauncher_/, 'Caustic Sink Launcher'],
  [/^hpt_cloudscanner_/, 'Frame Shift Wake Scanner'], [/^hpt_cargoscanner_/, 'Manifest Scanner'],
  [/^int_guardianpowerplant/, 'Guardian Power Plant'], [/^int_guardianpowerdistributor/, 'Guardian Power Distributor'], [/^int_guardianfsdbooster/, 'Guardian Frame Shift Drive Booster'],
  [/^int_guardianhullreinforcement/, 'Guardian Hull Reinforcement Package'], [/^int_guardianmodulereinforcement/, 'Guardian Module Reinforcement Package'], [/^int_guardianshieldreinforcement/, 'Guardian Shield Reinforcement Package'],
  [/^int_powerplant_/, 'Power Plant'], [/^int_engine_/, 'Thrusters'], [/^int_hyperdrive_/, 'Frame Shift Drive'], [/^int_lifesupport_/, 'Life Support'],
  [/^int_powerdistributor_/, 'Power Distributor'], [/^int_sensors_/, 'Sensors'], [/^int_shieldgenerator_/, 'Shield Generator'], [/^int_shieldcellbank_/, 'Shield Cell Bank'],
  [/^int_(corrosionproof)?cargorack_/, 'Cargo Rack'], [/^int_fuelscoop_/, 'Fuel Scoop'], [/^int_refinery_/, 'Refinery'], [/^int_fsdinterdictor_/, 'Frame Shift Drive Interdictor'],
  [/^int_(metaalloy)?hullreinforcement_/, 'Hull Reinforcement Package'], [/^int_modulereinforcement_/, 'Module Reinforcement Package'], [/^int_detailedsurfacescanner_/, 'Detailed Surface Scanner'],
  [/^int_repairer_/, 'Auto Field Maintenance Unit'], [/^int_dronecontrol_collection_/, 'Collector Limpet Controller'], [/^int_dronecontrol_fueltransfer_/, 'Fuel Transfer Limpet Controller'],
  [/^int_dronecontrol_prospector_/, 'Prospector Limpet Controller'], [/^int_dronecontrol_(resourcesiphon|hatchbreaker)_/, 'Hatch Breaker Limpet Controller'],
  [/_armour_/, 'Armour'],
];
function engKeyOf(D, item, keys) {
  const id = String(item || '').toLowerCase();
  for (const [re, k] of ENG_MOD_RULES) if (re.test(id)) return keys.has(k) ? k : null;
  const m = D && D.modules && D.modules[item];
  if (m && m.n) { const n = String(m.n).toLowerCase().replace(/[^a-z0-9]/g, ''); for (const k of keys) if (k.toLowerCase().replace(/[^a-z0-9]/g, '') === n) return k; }
  return null;
}
function weaponIcons(D, item) {
  const m = D && D.modules && D.modules[item];
  if (!m || m.c !== 'hardpoint') return '';
  const dmg = Object.keys(W_DMG).find((k) => W_DMG[k].includes(m.g));
  const mt = W_MOUNT[m.m];
  if (!dmg && !mt) return '';
  return `<span class="wi">${dmg ? `<span class="wic ${dmg}" title="${W_DMG_ES[dmg]}"></span>` : ''}${mt ? `<span class="wic ${mt[0]}" title="${mt[1]}"></span>` : ''}</span>`;
}
function slotName(slot) {
  const core = CORE_SLOTS.find(([k]) => k === slot);
  if (core) return core[1];
  let m = /^(Huge|Large|Medium|Small)(Mining)?Hardpoint(\d+)$/.exec(slot);
  if (m) return `Anclaje ${m[2] ? 'minero ' : ''}${HP_SIZE[m[1]]} ${m[3]}`;
  m = /^TinyHardpoint(\d+)$/.exec(slot);
  if (m) return `Apoyo ${m[1]}`;
  m = /^Slot(\d+)_Size(\d+)$/.exec(slot);
  if (m) return `Interno ${Number(m[1])} · clase ${m[2]}`;
  m = /^Military0?(\d+)$/.exec(slot);
  if (m) return `Militar ${m[1]}`;
  m = /^LimpetController0?(\d+)$/.exec(slot);
  if (m) return 'Control de drones';
  m = /^FighterBay0?(\d+)$/.exec(slot);
  if (m) return 'Hangar';
  if (slot === 'Armour') return 'Blindaje';
  if (slot === 'PlanetaryApproachSuite') return 'Aproximación planetaria';
  m = /^Cargo(\d+)$/.exec(slot);
  if (m) return `Bodega fija ${Number(m[1])}`;
  return slot;
}
const IMPORT_TIP = 'Copia la build y pulsa aquí: se lee del portapapeles.&#10;EDSY: Export › SLEF › copiar el texto.&#10;Coriolis: Export › SLEF › copiar el texto.&#10;Inara: en la ficha de tu nave, exportar en SLEF.&#10;También sirven los enlaces de importación de EDSY («edsy.org/#/I=…») y de Coriolis («coriolis.io/import?data=…»), y un evento Loadout del diario.&#10;Los enlaces cortos de Coriolis («coriolis.io/outfit/…?code=…») no se pueden leer.';
function screenEquipo(s, v) {
  loadShipData(); loadBuilds();
  const D = ui.shipData && ui.shipData !== 'loading' ? ui.shipData : null;
  const tab = ['mine', 'builds', 'wish'].includes(ui.eqTab) ? ui.eqTab : 'mine';
  const nB = (ui.builds || []).length;
  const right = tab === 'mine'
    ? `<span style="margin-left:auto;display:flex;gap:8px;align-items:center"><span class="eb dim">Exportar</span>
        <button type="button" class="tab small" data-shipexp="coriolis" title="Abre tu nave actual, con su ingeniería, en coriolis.io (en tu navegador)">Abrir en Coriolis</button><button type="button" class="tab small" data-shipexp="edsy" title="Abre tu nave actual, con su ingeniería, en edsy.org (en tu navegador)">Abrir en EDSY</button><button type="button" class="tab small" data-shipexp="slef" title="Copia tu nave en formato SLEF al portapapeles, para pegarla en Inara, EDSY o Coriolis">Copiar SLEF</button></span>`
    : `<span style="margin-left:auto;display:flex;gap:8px;align-items:center"><button type="button" class="tab small on" data-bimport="1" title="${IMPORT_TIP}">Importar build</button></span>`;
  const msg = ui.eqMsg ? `<span class="eb ${ui.eqMsg.ok ? 'cyan' : 'red'}" style="font-size:11px">${esc(ui.eqMsg.text)}</span>` : '';
  const tabs = `<section class="pn card" style="gap:8px"><div style="display:flex;gap:8px;align-items:center">${[['mine', 'Tu nave'], ['builds', `Builds${nB ? ` · ${nB}` : ''}`], ['wish', `Lista de deseos${v.live && v.live.wishUnseen ? ` · ${v.live.wishUnseen} en vivo` : ''}`]].map(([k, t]) => `<button type="button" class="tab ${tab === k ? 'on' : ''}" data-eqtab="${k}">${t}</button>`).join('')}${right}</div>${msg}</section>`;
  if (!D) return `<div style="display:flex;flex-direction:column;gap:12px;height:100%">${tabs}<section class="pn card"><div class="empty">${loadFail.shipData && loadFail.shipData.n >= 3 ? 'No se pudieron cargar los datos de naves.' : 'Cargando datos de naves…'}</div></section></div>`;
  const body = tab === 'builds' ? eqBuilds(s, D) : tab === 'wish' ? eqWish(s, D) : eqMine(s, v, D);
  return `<div style="display:flex;flex-direction:column;gap:12px;min-height:0;height:100%">${tabs}${body}</div>${tab === 'mine' ? eqOverlays(s, D) : ''}`;
}
const IC_ENG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';
const IC_BUY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 4h3l2.4 11h10l2-8H7"/><circle cx="10" cy="19.5" r="1.6"/><circle cx="17" cy="19.5" r="1.6"/></svg>';
/** Tu nave: menú al pulsar un módulo (ver ingeniero / dónde comprarlo) y cuadro de «dónde comprarlo». */
function eqOverlays(s, D) {
  let h = '';
  const M = ui.eqMenu;
  if (M) {
    const l = M.item ? modLabel(D, M.item).text : M.slot;
    h += `<div class="eqmenu" style="left:${Math.round(M.x)}px;top:${Math.round(M.y)}px"><span class="t nowrap">${esc(slotName(M.slot))} · ${esc(l)}</span>${M.key ? `<button type="button" data-eqact="eng">${IC_ENG}Ver ingeniero</button>` : ''}<button type="button" data-eqact="buy">${IC_BUY}Dónde comprarlo</button></div>`;
  }
  const B = ui.eqBuy;
  if (B) h += `<div class="eqmodal" data-eqclose="bg"><div class="eqbox">${wishBuy(s, D, null, { kind: 'swap', slot: B.slot, item: B.item, own: true })}<button type="button" class="tab small eqx" data-eqclose="x">Cerrar ✕</button></div></div>`;
  return h;
}
function loadBuilds() {
  if (ui.builds || ui.buildsLoading || !window.edbubble || !window.edbubble.builds || loadBlocked('builds')) return;
  ui.buildsLoading = true;
  window.edbubble.builds().then((b) => { ui.builds = b || []; ui.buildsLoading = false; delete loadFail.builds; render(); }).catch(() => { ui.buildsLoading = false; loadFailed('builds'); });
}
function bdPager(key, page, pages) {
  return pages > 1 ? `<span style="display:flex;align-items:center;gap:6px"><button type="button" class="pg" data-bdpg="${key}" data-d="-1" ${page === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${page + 1}/${pages}</span><button type="button" class="pg" data-bdpg="${key}" data-d="1" ${page >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
}
function bdPage(key, list, per) {
  per = fitN(`bd_${key}`, per, `[data-bdpg="${key}"]`);
  const pages = Math.max(1, Math.ceil(list.length / per)); const k = `bd_${key}`;
  ui[k] = Math.min(ui[k] || 0, pages - 1);
  return { items: list.slice(ui[k] * per, ui[k] * per + per), pager: bdPager(key, ui[k], pages) };
}
function modRow(D, slot, m, size, link) {
  if (!m) return `<div class="in eq-mod" style="opacity:.55"><span class="eb dim" style="font-size:10px">${esc(slotName(slot))}${size != null && !/^Slot/.test(slot) && /Hardpoint|Slot|Military|Cargo/.test(slot) ? '' : ''}</span><span class="nowrap soft" style="font-size:15px;font-style:italic">Vacío</span></div>`;
  const l = modLabel(D, m.item);
  const wi = weaponIcons(D, m.item);
  let go = '';
  if (link && m.item) {
    const E = ui.snap && ui.snap.view && ui.snap.view.engineers;
    const keys = new Set(E ? Object.values(E.modules || {}).flat().map((x) => x.key) : []);
    const k = slot === 'Armour' ? (keys.has('Armour') ? 'Armour' : null) : engKeyOf(D, m.item, keys);
    go = ` data-eqitem="${esc(m.item)}" data-eqslot="${esc(slot)}" data-engmod="${esc(k || '')}" data-engname="${esc((m.eng && m.eng.engineer) || '')}" title="Pulsa: ver ingeniero o dónde comprarlo"`;
  }
  return `<div class="in eq-mod ${m.on === false ? 'off' : ''}${wi ? ' hw' : ''}${go ? ' eqgo' : ''}"${go}>${wi}<span class="eb dim" style="font-size:10px">${esc(slotName(slot))}${m.on === false ? ' · apagado' : ''}</span><span class="va nowrap" style="font-size:15px" title="${esc(l.sub)}">${esc(l.text)}${m.eng && m.eng.bp ? EI_NUT : ''}</span>${engLine(m.eng)}</div>`;
}
function eqMine(s, v, D) {
  const S = s.ship || {};
  const sh = D.ships[String(S.type || '').toLowerCase()] || null;
  const L = v.shipLayout;
  if (!S.type || !L || !(S.modules || []).length) return '<section class="pn card"><div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin datos de tu nave</span><span style="font-size:14px">El juego los escribe al empezar la partida y al cambiar de nave o de módulos.</span></div></section>';
  const mods = S.modules || [];
  const engN = mods.filter((m) => m.eng && m.eng.bp).length;
  const free = [...L.core, ...L.hard, ...L.opt].filter((x) => !x.module).length;
  const hero = `<section class="pn card" style="gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px">
        <span style="display:flex;flex-direction:column;gap:2px;min-width:0"><span class="eb">${esc(sh ? sh.n : S.typeLocalised || S.type)}${S.ident ? ` · ${esc(S.ident)}` : ''}${sh && sh.spec ? ` · ${esc(sh.spec.manufacturer)}` : ''}</span><span class="ti nowrap" style="font-size:30px">${esc(or(S.name, sh ? sh.n : S.type))}</span></span>
        <div style="display:grid;grid-template-columns:repeat(6,auto);gap:8px">${stat('Salto máx.', S.maxJumpRange ? `${nf(S.maxJumpRange, 2)} al` : '—', 'cyan')}${stat('Carga', S.cargoCapacity != null ? `${nf(S.cargoCapacity)} t` : '—')}${stat('Casco · último dato', S.hull != null ? `${nf(S.hull * 100)} %` : '—')}${stat('Reembolso', S.rebuy != null ? `${nf(S.rebuy)} cr` : '—')}${stat('Ingeniería', `${engN} / ${mods.length}`)}${stat('Ranuras libres', nf(free), free ? 'amber' : '')}</div>
      </div></section>`;
  const PER = 13;
  const IC_HP = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.5"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/><circle cx="12" cy="12" r="1.8"/></svg>';
  const IC_UT = '<svg viewBox="0 0 24 24"><path d="M12 2l8 4.5v9L12 20l-8-4.5v-9z"/><path d="M12 8v6M9 11h6"/></svg>';
  const col = (title, list, key, cls) => {
    const { items, pager } = bdPage(`mine_${key}`, list, PER);
    const filled = list.filter((x) => x.module).length;
    const head = cls ? `<span class="sh">${key === 'ut' ? IC_UT : IC_HP}<span class="ti" style="font-size:16px">${title}</span><span class="cnt">${filled} / ${list.length}</span></span>${pager}` : `<span class="ti" style="font-size:16px">${title}</span>${pager}`;
    return `<section class="pn card eq-fit ${cls || ''}" style="min-height:0;overflow:hidden"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px">${head}</div><div class="eq-list" style="display:flex;flex-direction:column;gap:4px">${items.map((x) => modRow(D, x.slot, x.module, x.size, true)).join('') || '<div class="empty">—</div>'}</div></section>`;
  };
  const hpL = L.hard.filter((x) => !/^TinyHardpoint/.test(x.slot));
  const utL = L.hard.filter((x) => /^TinyHardpoint/.test(x.slot));
  const mid = `<div style="display:grid;grid-template-rows:minmax(0,${Math.max(1, hpL.length) + 0.5}fr) minmax(0,${Math.max(1, utL.length) + 0.5}fr);gap:12px;min-height:0">${col('Anclajes', hpL, 'hp', 'eq-sub hp')}${col('Apoyo', utL, 'ut', 'eq-sub ut')}</div>`;
  return `${hero}<div style="flex:1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;min-height:0">${col('Internos principales', L.core, 'core')}${mid}${col('Internos opcionales', L.opt, 'opt')}</div>`;
}
const fmtDate = (iso) => (iso ? `${String(iso).slice(8, 10)}-${String(iso).slice(5, 7)}-${String(iso).slice(0, 4)}` : '—');
/** Cambios de la build que ya has hecho en tu nave de ese tipo (se mira en vivo). */
function wishDone(s, b, it) {
  const f = (s.fleet || {})[b.ship];
  const h = f && (f.modules || []).find((m) => m.slot && m.slot.toLowerCase() === it.slot.toLowerCase());
  if (it.kind === 'remove') return !!f && (!h || !h.item);
  if (!h || h.item !== it.item) return false;
  if (it.kind === 'eng') return !!(h.eng && h.eng.bp === it.eng.bp && (h.eng.level || 0) >= (it.eng.level || 0) && (!it.eng.exp || h.eng.exp === it.eng.exp));
  return true;
}
function buildSel() { const list = ui.builds || []; return list.find((b) => b.id === ui.buildSel) || list[0] || null; }
function eqBuilds(s, D) {
  const list = ui.builds || [];
  if (!list.length) return `<section class="pn card" style="flex:1"><div class="empty" style="flex-direction:column;gap:10px"><span class="va" style="font-size:20px;color:var(--soft)">Aún no has importado ninguna build</span><span style="font-size:14px;max-width:720px;text-align:center">En EDSY (Export › SLEF) o Coriolis (Export › SLEF) copia el texto, o copia un enlace de importación, y pulsa «Importar build». ED BUBBLE la compara con tu nave del mismo tipo y crea su lista de deseos. Se guarda hasta que la borres.</span><button type="button" class="tab on" data-bimport="1" title="${IMPORT_TIP}">Importar build</button></div></section>`;
  const sel = buildSel();
  const { items, pager } = bdPage('builds', list, 8);
  const rows = items.map((b) => {
    const pend = (b.wish || []).filter((it) => !wishDone(s, b, it)).length;
    return `<button type="button" class="in plan-row ${sel && b.id === sel.id ? 'sel' : ''}" data-buildsel="${esc(b.id)}" style="grid-template-columns:minmax(0,1fr) 120px">
      <span style="display:flex;flex-direction:column;min-width:0;text-align:left"><span class="va nowrap" style="font-size:16px">${esc(or(b.name, b.shipName))}</span><span class="eb dim nowrap" style="font-size:10px">${esc(b.shipName)} · ${esc(or(b.app, 'Importada'))} · ${fmtDate(b.at)}</span></span>
      <span class="num ${pend ? 'amber' : 'cyan'}" style="text-align:right">${pend ? `${nf(pend)} cambios` : 'Hecha'}</span></button>`;
  }).join('');
  let detail = '';
  if (sel) {
    const L = sel.modules || [];
    const grp = { core: [], hard: [], opt: [] };
    for (const m of L) grp[/Hardpoint/.test(m.slot) ? 'hard' : (m.slot === 'Armour' || CORE_SLOTS.some(([k]) => k === m.slot)) ? 'core' : 'opt'].push(m);
    const { items: mods, pager: mp } = bdPage('bmods', [...grp.core, ...grp.hard, ...grp.opt], 24);
    const confirm = ui.buildDel === sel.id;
    detail = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="eb">${esc(sel.shipName)} · ${esc(or(sel.app, 'Importada'))}</span><span class="ti nowrap" style="font-size:24px">${esc(or(sel.name, sel.shipName))}</span>
        <span class="soft" style="font-size:13px">${sel.against ? `Comparada con tu ${esc(sel.shipName)}${sel.against.name ? ` «${esc(sel.against.name)}»` : ''}` : `No tienes una ${esc(sel.shipName)}: la lista de deseos es la build entera`}</span></span>
        <span style="display:flex;gap:6px">${confirm ? `<button type="button" class="tab small" data-bdel="${esc(sel.id)}" style="border-color:var(--red,#ff4b4b);color:var(--red,#ff4b4b)">Sí, borrar</button><button type="button" class="tab small" data-bdelno="1">No</button>` : `<button type="button" class="tab small" data-eqtab="wish">Lista de deseos</button><button type="button" class="tab small" data-bdelask="${esc(sel.id)}">Borrar</button>`}</span></div>
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Módulos de la build · ${nf(L.length)}</span>${mp}</div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px">${mods.map((m) => modRow(D, m.slot, m, null)).join('')}</div>
    </section>`;
  }
  return `<div style="flex:1;display:grid;grid-template-columns:minmax(0,0.8fr) minmax(0,1.2fr);gap:12px;min-height:0">
    <section class="pn card" style="min-height:0;overflow:hidden"><div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Builds guardadas</span>${pager}</div><div style="display:flex;flex-direction:column;gap:4px">${rows}</div>
      <span class="note" style="margin-top:auto">Se guardan en tu equipo hasta que las borres. La comparación es con la última vez que el diario vio tu nave de ese tipo.</span></section>
    ${detail}</div>`;
}
const WISH_KIND = { buy: ['Cambiar', 'amber'], add: ['Montar', 'amber'], remove: ['Quitar', 'soft'], eng: ['Ingeniería', 'cyan'] };
function eqWish(s, D) {
  const list = ui.builds || [];
  if (!list.length) return eqBuilds(s, D);
  const sel = buildSel();
  const idx = list.indexOf(sel);
  const nav = `<div style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-buildstep="-1" ${idx <= 0 ? 'disabled' : ''}>‹</button><span style="display:flex;flex-direction:column;min-width:0;flex:1"><span class="va nowrap" style="font-size:16px">${esc(or(sel.name, sel.shipName))}</span><span class="eb dim nowrap" style="font-size:10px">${esc(sel.shipName)} · build ${idx + 1} de ${list.length}</span></span><button type="button" class="pg" data-buildstep="1" ${idx >= list.length - 1 ? 'disabled' : ''}>›</button></div>`;
  const wish = (sel.wish || []).map((it, i) => ({ ...it, i, done: wishDone(s, sel, it) }));
  const pend = wish.filter((x) => !x.done);
  const order = [...pend, ...wish.filter((x) => x.done)];
  const { items, pager } = bdPage('wish', order, 11);
  const cur = order.find((x) => x.i === ui.wishSel) || pend[0] || null;
  const total = pend.filter((x) => x.kind === 'buy' || x.kind === 'add').reduce((a, x) => a + ((D.modules[x.item] && D.modules[x.item].s && D.modules[x.item].s.cost) || 0), 0);
  const rows = items.map((x) => {
    const [kt, kc] = WISH_KIND[x.kind] || ['', ''];
    const to = x.item ? modLabel(D, x.item).text : 'Dejar vacía';
    const from = x.from ? modLabel(D, x.from).text : 'Vacía';
    return `<button type="button" class="in plan-row ${cur && x.i === cur.i ? 'sel' : ''}" data-wishsel="${x.i}" style="grid-template-columns:minmax(0,1fr) 92px;${x.done ? 'opacity:.5' : ''}">
      <span style="display:flex;flex-direction:column;min-width:0;text-align:left"><span class="va nowrap" style="font-size:15px">${x.done ? '✓ ' : ''}${esc(x.kind === 'eng' ? to : to)}</span><span class="eb dim nowrap" style="font-size:10px">${esc(slotName(x.slot))} · ${x.kind === 'eng' ? esc(engText(x.eng)) : `ahora: ${esc(from)}`}</span></span>
      <span class="eb ${x.done ? 'cyan' : kc}" style="text-align:right">${x.done ? 'Hecho' : kt}</span></button>`;
  }).join('') || '<span class="soft" style="font-size:14px">Tu nave ya es igual que esta build.</span>';
  const left = `<section class="pn card" style="min-height:0;overflow:hidden">${nav}
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Pendientes', nf(pend.length), pend.length ? 'amber' : 'cyan')}${stat('Hechos', nf(wish.length - pend.length))}${stat('Precio normal', total ? fmtCr(total) : '—')}</div>
      ${(() => { const sh = ((ui.snap && ui.snap.view.live && ui.snap.view.live.wish) || {})[String(sel.ship || '').toLowerCase()] || []; return sh.length ? `<span class="nowrap cyan" style="font-size:13px" title="Astilleros que la vendían hace poco (EDDN)">${esc(sel.shipName)} a la venta: ${esc(sh[0].station || '—')} · ${esc(sh[0].system)}${sh[0].dist != null ? ` · ${nf(sh[0].dist, 1)} al` : ''} · ${liveAgo(sh[0].t)}</span>` : ''; })()}
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Lo que cambia</span>${pager}</div>
      <div style="display:flex;flex-direction:column;gap:4px">${rows}</div></section>`;
  return `<div style="flex:1;display:grid;grid-template-columns:minmax(0,0.9fr) minmax(0,1.1fr);gap:12px;min-height:0">${left}${wishBuy(s, D, sel, cur)}</div>`;
}
function engText(e) {
  if (!e || !e.bp) return '';
  const R = ui.recipes && ui.recipes !== 'loading' ? ui.recipes : null;
  const bp = R && R.blueprints[e.bp] ? R.blueprints[e.bp].name : String(e.bp).replace(/^[^_]*_/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
  const ex = e.exp ? (R && R.specials[e.exp] ? R.specials[e.exp].name : e.exp) : '';
  return `${bp} G${e.level ?? '?'}${ex ? ` · ${ex}` : ''}`;
}
const BUY_DIST = [[0, 'Todas'], [20, '20 al'], [50, '50 al'], [100, '100 al']];
const buyKey = (x) => `${x.station}|${x.system}`;
function wishBuy(s, D, b, it) {
  const box = (inner) => `<section class="pn card" style="min-height:0;overflow:hidden">${inner}</section>`;
  if (!it) return box('<div class="empty">Elige un cambio de la lista.</div>');
  const to = it.item ? modLabel(D, it.item) : null;
  const head = `<span class="eb">${esc(slotName(it.slot))}</span><span class="ti nowrap" style="font-size:22px">${esc(to ? to.text : 'Dejar la ranura vacía')}</span>${to && to.sub ? `<span class="eb dim">${esc(to.sub)}</span>` : ''}`;
  if (it.kind === 'remove') return box(`${head}<span class="soft" style="font-size:15px">La build no lleva nada en esta ranura: puedes venderlo o guardarlo en el almacén de módulos.</span>`);
  const eng = it.eng && it.eng.bp ? `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:8px 12px"><span class="eb">Ingeniería de la build</span><span class="cyan">${esc(engText(it.eng))}</span>${it.kind === 'eng' && it.fromEng ? `<span class="eb dim" style="font-size:10px">Ahora: ${esc(engText(it.fromEng))}</span>` : ''}</div>` : '';
  if (it.kind === 'eng') return box(`${head}${eng}<span class="note">Ya tienes el módulo: solo falta la ingeniería. En Ingenieros puedes ver quién la hace y qué materiales pide.</span><button type="button" class="tab small" data-goto="ingenieros" style="align-self:flex-start">Ir a Ingenieros</button>`);
  // dónde comprar
  const q = ui.buy || {};
  if (q.item !== it.item && !q.loading) {
    ui.buy = { item: it.item, loading: true };
    if (window.edbubble && window.edbubble.buySearch) window.edbubble.buySearch(it.item).then((r) => { if (ui.buy && ui.buy.item === it.item) { ui.buy = { item: it.item, ...r }; render(); } }).catch((e) => { ui.buy = { item: it.item, ok: false, error: e.message }; render(); });
  }
  const B = ui.buy || {};
  const dist = ui.buyDist ?? 0; const sort = ui.buySort || 'dist'; const large = !!ui.buyLarge;
  const filt = `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      ${BUY_DIST.map(([d, t]) => `<button type="button" class="tab small ${dist === d ? 'on' : ''}" data-buydist="${d}">${t}</button>`).join('')}
      <span style="width:8px"></span><button type="button" class="tab small ${sort === 'dist' ? 'on' : ''}" data-buysort="dist">Más cerca</button><button type="button" class="tab small ${sort === 'price' ? 'on' : ''}" data-buysort="price">Más barato</button>
      <span style="width:8px"></span><button type="button" class="tab small ${large ? 'on' : ''}" data-buylarge="1">Plataforma L</button></div>`;
  let list;
  if (B.loading) list = '<div class="empty">Buscando en Spansh…</div>';
  else if (B.ok === false) list = `<div class="empty" style="color:var(--amber)">${esc(B.error || 'No se pudo buscar.')}</div>`;
  else {
    let r = (B.results || []).filter((x) => (!dist || (x.distance ?? 0) <= dist) && (!large || x.pad === 'L'));
    r = r.slice().sort(sort === 'price' ? (a, c) => (a.price ?? 9e15) - (c.price ?? 9e15) || (a.distance ?? 0) - (c.distance ?? 0) : (a, c) => (a.distance ?? 0) - (c.distance ?? 0));
    const { items, pager } = bdPage('buy', r, 7);
    const best = r.reduce((m, x) => Math.max(m, x.discount || 0), 0);
    list = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">${nf(r.length)} estaciones${B.ref ? ` · desde ${esc(B.ref)}` : ''}${best ? ` · <span class="cyan">hasta −${best} %</span>` : ''}</span>${pager}</div>
      <div style="display:flex;flex-direction:column;gap:4px">${items.map((x) => `<button type="button" class="in buyrow ${buyKey(x) === ui.buyPick ? 'on' : ''}" data-buypick="${esc(buyKey(x))}" style="display:grid;grid-template-columns:minmax(0,1fr) 120px 150px;gap:10px;align-items:center;padding:6px 12px;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap">${esc(x.station)} <span class="soft" style="font-size:12px">· ${esc(x.pad || '?')}${x.carrier ? ' · carrier' : x.planetary ? ' · superficie' : ''}</span></span><span class="eb dim nowrap" style="font-size:10px">${esc(x.system)}${x.ls != null ? ` · ${nf(x.ls)} ls` : ''}${x.power ? ` · ${esc(x.power)}${x.powerState ? ` (${esc(x.powerState)})` : ''}` : ''}</span></span>
        <span class="num soft" style="text-align:right">${x.distance != null ? `${nf(x.distance, 1)} al` : '—'}</span>
        <span style="display:flex;flex-direction:column;align-items:flex-end"><span class="num ${x.discount ? 'cyan' : ''}">${x.price != null ? fmtCr(x.price) : '—'}</span>${x.discount ? `<span class="eb cyan" style="font-size:10px">−${x.discount} %${x.power ? ' · Powerplay' : ''}</span>` : ''}</span></button>`).join('') || '<span class="soft" style="font-size:14px">Ninguna estación con estos filtros entre las 100 más cercanas que lo venden.</span>'}</div>`;
  }
  const base = B.results && B.results[0] ? B.results[0].base : (D.modules[it.item] && D.modules[it.item].s ? D.modules[it.item].s.cost : null);
  const seenLive = ((ui.snap && ui.snap.view.live && ui.snap.view.live.wish) || {})[String(it.item).toLowerCase()] || [];
  const liveBox = seenLive.length ? `<div class="in" style="display:flex;flex-direction:column;gap:3px;padding:8px 12px;border-color:var(--cyandim)"><span class="eb cyan">Visto hace poco (EDDN)</span>${seenLive.slice(0, 2).map((x) => `<span class="nowrap" style="font-size:14px">${x.fresh ? '<span class="eb amber" style="font-size:10px">nuevo</span> ' : ''}${esc(x.station || '—')} <span class="soft">· ${esc(x.system)}${x.dist != null ? ` · ${nf(x.dist, 1)} al` : ''} · ${liveAgo(x.t)}</span></span>`).join('')}</div>` : '';
  const pk = (B.results || []).find((x) => buyKey(x) === ui.buyPick) || null;
  let bar = '';
  {
    if (pk) {
      const hereP = ui.snap && clean(ui.snap.state.location.system || '').toLowerCase() === String(pk.system || '').toLowerCase();
      const dis = hereP || (ui.plot && ui.plot.running) || !plotReady();
      const tip = hereP ? 'Ya estás en ese sistema' : !plotReady() ? 'Tienes que asignar en el juego las teclas para trazar ruta: mira Teclas pendientes en Ajustes' : `Trazar ruta a ${pk.system}`;
      const dd = (k, val) => (val != null && val !== '' ? ` data-${k}="${esc(String(val))}"` : '');
      const fb = ui.navFeedback && Date.now() - ui.navFeedback.at < 3000 ? `<span class="eb cyan">${esc(ui.navFeedback.text)}</span>` : '';
      bar = `<div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:6px;border-color:var(--amber)"><div style="display:flex;align-items:center;gap:10px"><span class="nowrap" style="font-size:15px;flex:1;min-width:0">${esc(siteName(pk.station))} <span class="soft">· ${esc(pk.system)}</span></span>
        <button type="button" class="plot-btn" style="width:150px" data-trplot="1"${dd('sys', pk.system)}${dd('st', pk.station)}${dd('dist', pk.distance)}${dd('ls', pk.ls)}${dd('pad', pk.pad)}${dd('price', pk.price)}${dd('comm', to ? to.text : '')}${dd('action', 'Comprar')}${dd('label', 'Equipo')} ${dis ? 'disabled' : ''} title="${esc(tip)}">${hereP ? 'En este sistema' : 'Trazar ruta'}</button>
        <button type="button" class="nav-btn" style="width:150px" data-copy="1" data-name="${esc(pk.system)}" title="Copia el sistema para pegarlo en el mapa galáctico">Copiar sistema</button></div>${plotLine()}${fb}</div>`;
    } else bar = '<span class="eb dim">Pulsa una estación para trazar la ruta o copiar su sistema.</span>';
  }
  return box(`${head}${bar}<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Precio normal', base ? fmtCr(base) : '—')}${it.own ? '' : stat('Ahora en la ranura', it.from ? modLabel(D, it.from).text : 'Vacía')}</div>${eng}${liveBox}${filt}${list}
    <span class="note" style="margin-top:auto">Datos de Spansh (las 100 estaciones más cercanas que lo venden). El descuento compara con el precio normal; si el sistema tiene potencia, suele ser de Powerplay.</span>`);
}


/* ---------- Misiones activas (iconos de EDAssets, fan-made) ---------- */
const MI_TYPES = [['all', 'Todas'], ['masacre', 'Masacre'], ['entrega', 'Entrega'], ['mineria', 'Minería'], ['otras', 'Otras']];
const MI_REW = [['all', 'Todas'], ['money', 'Dinero'], ['rep', 'Reputación'], ['inf', 'Influencia'], ['mat', 'Materiales']];
const miLeft = (m) => (m.expiry ? Date.parse(m.expiry) - Date.now() : null);
function miTime(ms) {
  if (ms == null) return '—';
  const min = Math.max(1, Math.ceil(ms / 60000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return h < 24 ? `${h}h ${min % 60}m` : `${Math.floor(h / 24)}d ${h % 24}h`;
}
function screenMisiones(s, v) {
  const M = v.missions || { list: [], total: 0 };
  const tp = ui.miType || 'all'; const rw = ui.miRew || 'all'; const so = ui.miSort || 'exp';
  const all = M.list.map((m) => ({ ...m, left: miLeft(m) }));
  let list = all.filter((m) => (tp === 'all' || m.group === tp) && (rw === 'all' || (rw === 'money' ? m.money : rw === 'rep' ? m.rep : rw === 'inf' ? m.inf : m.mat)));
  list = list.slice().sort((a, b) => (so === 'pay' ? b.reward - a.reward : (a.left == null ? 1e15 : a.left) - (b.left == null ? 1e15 : b.left)));
  const soon = all.filter((m) => m.left != null && m.left < 3600000).sort((a, b) => a.left - b.left);
  const per = fitN('mi', 8, '[data-pager="mi"]');
  const pages = Math.max(1, Math.ceil(list.length / per));
  ui.miPage = Math.min(ui.miPage || 0, pages - 1);
  const items = list.slice(ui.miPage * per, ui.miPage * per + per);
  const pager = pages > 1 ? `<span data-pager="mi" style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-mipg="-1" ${ui.miPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.miPage + 1}/${pages}</span><button type="button" class="pg" data-mipg="1" ${ui.miPage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  const tabs = (key, arr, cur) => arr.map(([id, l]) => `<button type="button" class="tab small${cur === id ? ' on' : ''}" data-mi="${key}:${id}">${l}</button>`).join('');
  const tags = (m) => `${m.money ? '<span class="mtag">Dinero</span>' : ''}${m.rep ? '<span class="mtag">Rep.</span>' : ''}${m.inf ? '<span class="mtag">Inf.</span>' : ''}${m.mat ? '<span class="mtag">Mat.</span>' : ''}`;
  const title = (m) => {
    if (m.kind === 'masacre' && m.need != null) return `Contra ${esc(m.target || '—')} · ${nf(Math.min(m.kills || 0, m.need))}/${nf(m.need)} bajas`;
    if (m.commodity) return `${m.count ? `${nf(m.count)} × ` : ''}${esc(m.commodity)}`;
    return esc(m.name || m.label);
  };
  const row = (m) => {
    const urg = m.left != null && m.left < 3600000;
    const pct = m.kind === 'masacre' && m.need ? Math.min(1, (m.kills || 0) / m.need) * 100 : null;
    const dest = m.station ? `${esc(siteName(m.station))} · ${esc(m.system || '')}` : esc(m.system || 'Sin destino');
    return `<button type="button" class="in mrow${ui.miPick === String(m.id) ? ' on' : ''}${urg ? ' urg' : ''}" data-mipick="${esc(String(m.id))}">
      <i class="nic mic mic-${m.icon}"></i>
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:16px">${title(m)}</span><span class="eb dim nowrap" style="font-size:10px">${esc(m.label)} · ${esc(m.faction || '—')}${m.wing ? ' · ala' : ''}${m.done ? ' · <span class="cyan">entrégala</span>' : ''}</span>${pct != null ? `<span class="bar" style="height:5px;margin-top:3px"><span style="width:${pct}%;background:${m.done ? 'var(--cyan)' : 'var(--amber)'}"></span></span>` : ''}</span>
      <span style="display:flex;flex-direction:column;gap:3px;min-width:0"><span class="soft nowrap" style="font-size:14px">${dest}</span><span>${tags(m)}</span></span>
      <span class="num amber nowrap">${fmtCr(m.reward)}</span><span class="num nowrap ${urg ? 'red' : ''}">${miTime(m.left)}</span></button>`;
  };
  const pk = all.find((m) => String(m.id) === ui.miPick) || null;
  let bar = '<span class="eb dim">Pulsa una misión para trazar la ruta a su destino.</span>';
  if (pk) {
    if (!pk.system) bar = `<div class="in" style="padding:10px 12px;border-color:var(--amber)"><span class="soft" style="font-size:14px">Esta misión no tiene un destino al que trazar ruta.</span></div>`;
    else {
      const hereP = clean(s.location.system || '').toLowerCase() === String(pk.system).toLowerCase();
      const dis = hereP || (ui.plot && ui.plot.running) || !plotReady();
      const tip = hereP ? 'Ya estás en ese sistema' : !plotReady() ? 'Tienes que asignar en el juego las teclas para trazar ruta: mira Teclas pendientes en Ajustes' : `Trazar ruta a ${pk.system}`;
      const dd = (k, val) => (val != null && val !== '' ? ` data-${k}="${esc(String(val))}"` : '');
      const fb = ui.navFeedback && Date.now() - ui.navFeedback.at < 3000 ? `<span class="eb cyan">${esc(ui.navFeedback.text)}</span>` : '';
      bar = `<div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:6px;border-color:var(--amber)"><div style="display:flex;align-items:center;gap:10px"><span class="nowrap" style="font-size:15px;flex:1;min-width:0">${pk.station ? `${esc(siteName(pk.station))} <span class="soft">· ${esc(pk.system)}</span>` : esc(pk.system)}</span>
        <button type="button" class="plot-btn" style="width:150px" data-trplot="1"${dd('sys', pk.system)}${dd('st', pk.station)}${dd('label', 'Misión')} ${dis ? 'disabled' : ''} title="${esc(tip)}">${hereP ? 'En este sistema' : 'Trazar ruta'}</button>
        <button type="button" class="nav-btn" style="width:150px" data-copy="1" data-name="${esc(pk.system)}" title="Copia el sistema para pegarlo en el mapa galáctico">Copiar sistema</button></div>${plotLine()}${fb}</div>`;
    }
  }
  const kinds = {};
  for (const m of all) { const k = kinds[m.kind] || (kinds[m.kind] = { icon: m.icon, label: m.label, n: 0 }); k.n += 1; }
  const kindRows = Object.values(kinds).sort((a, b) => b.n - a.n).map((k) => `<span class="in" style="display:flex;align-items:center;gap:8px;padding:6px 10px"><i class="nic mic-${k.icon}" style="width:26px;height:26px;color:var(--cyan)"></i><span class="va" style="font-size:15px">${esc(k.label)}</span><span class="num cyan" style="margin-left:auto">${k.n}</span></span>`).join('') || '<span class="soft" style="font-size:14px">Sin misiones.</span>';
  const soonRows = soon.slice(0, 4).map((m) => `<span class="in" style="display:flex;align-items:center;gap:8px;padding:6px 10px;border-color:var(--red)"><i class="nic mic-${m.icon}" style="width:26px;height:26px;color:var(--red)"></i><span class="va nowrap" style="font-size:15px;flex:1;min-width:0">${title(m)}</span><span class="num red">${miTime(m.left)}</span></span>`).join('') || '<span class="soft" style="font-size:14px">Ninguna en la próxima hora.</span>';
  const main = `<section class="pn card" style="gap:8px;min-height:0;overflow:hidden"><div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Misiones activas</span><span style="display:flex;gap:12px;align-items:center"><span class="eb">${nf(all.length)} misiones${soon.length ? ` · ${nf(soon.length)} caduca${soon.length > 1 ? 'n' : ''} pronto` : ''}</span>${pager}</span></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${tabs('type', MI_TYPES, tp)}<span style="width:8px"></span>${tabs('sort', [['exp', 'Caducan antes'], ['pay', 'Mayor pago']], so)}</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="eb dim">Recompensa</span>${tabs('rew', MI_REW, rw)}</div>
    ${bar}
    <div style="display:flex;flex-direction:column;gap:6px">${items.map(row).join('') || '<span class="soft" style="font-size:14px;line-height:1.4">No hay misiones con esos filtros. La app lee las misiones que aceptas con el juego abierto y las que ya tenías en tus diarios recientes.</span>'}</div></section>`;
  const side = `<aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0"><section class="pn card"><span class="ti" style="font-size:16px">Resumen</span><span class="num amber" style="font-size:34px">${fmtCr(M.total)}</span><span class="eb dim">Pago total si completas todas</span></section>
    <section class="pn card" style="gap:6px"><span class="ti" style="font-size:16px">Por tipo</span>${kindRows}</section>
    <section class="pn card" style="gap:6px"><span class="ti" style="font-size:16px">Caducan en menos de 1 h</span>${soonRows}</section></aside>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:12px;min-height:0;height:100%">${main}${side}</div>`;
}

/* ---------- Ingenieros (naves y a pie) ---------- */
// Retratos recortados de la ficha de ingenieros (los que el usuario tiene a la vista); el resto, iniciales.
// Clase del ingeniero de a pie (estratégico, de fuerza o dinámico), con el color de sus fichas.
const ENG_REP = { mejoras: 'mejoras de módulos', exploracion: 'venta de datos de exploración', mercancias: 'venta de mercancías', recompensas: 'cobro de recompensas', bonos: 'cobro de bonos de combate' };
const ENG_TIPOS = { estrategico: ['Estratégico', '#7ed321'], fuerza: ['De fuerza', '#ff6a1a'], dinamico: ['Dinámico', '#e040d8'] };
function engTipo(e, size) {
  const t = e.tipo && ENG_TIPOS[e.tipo];
  return t ? `<span class="eb" style="font-size:${size}px;color:${t[1]};border-color:${t[1]}">${t[0]}</span>` : '';
}
const PORTRAITS = new Set(['baltanos', 'bill-turner', 'broo-tarquin', 'colonel-bris-dekker', 'didi-vatermann', 'domino-green', 'elvira-martuuk', 'felicity-farseer', 'hera-tani', 'hero-ferrari', 'jude-navarro', 'juri-ishmaak', 'kit-fowler', 'lei-cheung', 'liz-ryder', 'lori-jameson', 'marco-qwent', 'petra-olmanova', 'professor-palin', 'ram-tah', 'rosa-dayette', 'selene-jean', 'the-dweller', 'the-sarge', 'tiana-fortune', 'tod-the-blaster-mcquinn', 'uma-laszlo', 'wellington-beck', 'yarden-bond', 'zacariah-nemo', 'terra-velasquez', 'oden-geiger', 'eleanor-bresa', 'yi-shen', 'mel-brandon', 'chloe-sedesi', 'marsha-hicks', 'etienne-dorn']);
const ENG_CATS = [['H', 'Anclajes'], ['U', 'Apoyo'], ['C', 'Internos principales'], ['O', 'Internos opcionales']];
const ENG_PAGE = 15;
function portrait(e, size) {
  if (PORTRAITS.has(e.slug)) return `<img class="eng-pic" src="engineers/${e.slug}.jpg" alt="" style="width:${size}px;height:${size}px">`;
  const ini = e.name.replace(/'.*?'/g, '').split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('');
  return `<span class="eng-pic eng-ini" style="width:${size}px;height:${size}px;font-size:${Math.round(size / 2.6)}px">${esc(ini)}</span>`;
}
function engStatus(e, kind) {
  if (e.status === 'unlocked') return kind === 'ship' ? ['cyan', e.rank ? `Tu grado ${e.rank}` : 'Desbloqueado'] : ['cyan', 'Con acceso'];
  if (e.status === 'invited') return ['amber', 'Invitado'];
  if (e.status === 'known') return ['amber', 'Conocido'];
  return ['dim', 'Sin datos'];
}
function loadRecipes() {
  if (ui.recipes || !window.edbubble || !window.edbubble.recipes || loadBlocked('recipes')) return;
  ui.recipes = 'loading';
  window.edbubble.recipes().then((r) => { ui.recipes = r; delete loadFail.recipes; render(); }).catch(() => { ui.recipes = null; loadFailed('recipes'); });
}
const matHave = (k, n, have, R) => ((R.mats[k] || {}).untracked ? true : ((have && have[k]) || 0) >= n);
const MAT_TYPE_ES = { Raw: 'elemento', Manufactured: 'fabricado', Encoded: 'codificado' };
/** Material de una receta: nombre del juego en español, lo que tienes / lo que pide, y aviso si estás al máximo. */
const matChip = (k, need, have, R) => {
  const m = R.mats[k] || {}; const name = m.es || m.name || k;
  const info = [m.es && m.name ? m.name : '', MAT_TYPE_ES[m.type] ? `${MAT_TYPE_ES[m.type]} G${m.grade || '?'}` : '', m.max ? `caben ${m.max}` : ''].filter(Boolean).join(' · ');
  if (m.untracked) return `<span class="upm" title="${esc(info)}${info ? ' · ' : ''}No sale en el diario de materiales: compruébalo en el juego">${esc(name)} <b>×${need}</b></span>`;
  const h = (have && have[k]) || 0; const full = m.max && h >= m.max;
  return `<span class="upm ${h >= need ? 'ok' : ''}" title="${esc(info)}${full ? ' · Estás al máximo: lo que recojas de más se pierde' : ''}">${esc(name)} <b>${h}/${need}</b>${full ? ' <span class="eb amber" style="font-size:9px;padding:0 4px">máx.</span>' : ''}</span>`;
};
/** Cuántas veces puedes hacer una receta con lo que llevas (null si no se sabe). */
const recipeRolls = (pairs, have, R) => { if (!have) return null; let n = Infinity; for (const [k, need] of pairs) { if ((R.mats[k] || {}).untracked) continue; n = Math.min(n, Math.floor(((have[k]) || 0) / need)); } return n === Infinity ? null : n; };
/** Recetas de un módulo con el tope de grado del ingeniero y lo que tienes. */
/** Tarjeta del ingeniero abierto con «Trazar ruta» y «Copiar sistema» (se ve también en las recetas). */
function engRouteCard(s, e) {
  const hereP = clean(s.location.system || '').toLowerCase() === String(e.system || '').toLowerCase();
  const dis = hereP || (ui.plot && ui.plot.running) || !plotReady();
  const tip = hereP ? 'Ya estás en ese sistema' : !plotReady() ? 'Tienes que asignar en el juego las teclas para trazar ruta: mira Teclas pendientes en Ajustes' : `Trazar ruta a ${e.system}`;
  return `<div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:8px;border-color:var(--amber)"><div style="display:flex;align-items:center;gap:10px">${portrait(e, 44)}<span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:17px">${esc(e.name)}</span><span class="soft nowrap" style="font-size:13px">${esc(e.site)} · ${esc(e.system)}</span></span></div>
    <div style="display:flex;gap:8px"><button type="button" class="plot-btn" style="flex:1" data-trplot="1" data-sys="${esc(e.system)}" data-st="${esc(e.site)}" data-label="Ingeniero" ${dis ? 'disabled' : ''} title="${esc(tip)}">${hereP ? 'En este sistema' : 'Trazar ruta'}</button><button type="button" class="nav-btn" style="flex:1" data-copy="1" data-name="${esc(e.system)}" title="Copia el sistema para pegarlo en el mapa galáctico">Copiar sistema</button></div>${plotLine()}</div>`;
}
function recipePanel(s, e, module) {
  const R = ui.recipes;
  const back = '<button type="button" class="tab small" data-engrecipe="">‹ Volver</button>';
  if (!R || R === 'loading') return `<div style="display:flex;justify-content:flex-end">${back}</div><div class="empty">Cargando recetas…</div>`;
  const mr = R.modules[module];
  const mod = e.mods.find((m) => m.key === module);
  if (!mr || !mod) return `<div style="display:flex;justify-content:flex-end">${back}</div><div class="empty">Sin recetas para este módulo.</div>`;
  const have = s.materials;
  const bpId = mr.bp.includes(ui.engBp) ? ui.engBp : mr.bp[0];
  const tabs = `<div style="display:flex;gap:6px;flex-wrap:wrap">${mr.bp.map((id) => `<button type="button" class="tab small ${!ui.engExp && id === bpId ? 'on' : ''}" data-engbp="${esc(id)}">${esc(R.blueprints[id].name)}</button>`).join('')}${mr.sp.length ? `<button type="button" class="tab small ${ui.engExp ? 'on' : ''}" data-engexp="1">Experimentales</button>` : ''}</div>`;
  let body;
  let expPager = '';
  if (ui.engExp) {
    const EXP_PAGE = fitN('engexp', 4);
    const pages = Math.max(1, Math.ceil(mr.sp.length / EXP_PAGE));
    ui.engExpPage = Math.min(ui.engExpPage || 0, pages - 1);
    expPager = pager2('engexp', ui.engExpPage, pages);
    body = mr.sp.slice(ui.engExpPage * EXP_PAGE, (ui.engExpPage + 1) * EXP_PAGE).map((id) => { const sp = R.specials[id]; const ok = sp.m.every(([k, n]) => matHave(k, n, have, R)); const rolls = recipeRolls(sp.m, have, R);
      return `<div class="in" style="padding:7px 10px;display:flex;flex-direction:column;gap:4px"><span style="display:flex;justify-content:space-between;gap:8px"><span class="va nowrap">${esc(sp.name)}</span>${have ? `<span class="eb ${ok ? 'cyan' : 'dim'}" style="font-size:10px">${ok ? `Listo · ×${rolls}` : 'Te falta material'}</span>` : ''}</span><span style="display:flex;flex-wrap:wrap;gap:4px">${sp.m.map(([k, n]) => matChip(k, n, have, R)).join('')}</span></div>`; }).join('');
  } else {
    const bp = R.blueprints[bpId];
    const rank = e.status === 'unlocked' ? (e.rank || 0) : 0;
    body = Object.keys(bp.g).map(Number).filter((g) => g <= mod.grade).sort((a, b) => a - b).map((g) => { const ok = bp.g[g].every(([k, n]) => matHave(k, n, have, R));
      return `<div class="in" style="padding:7px 10px;display:grid;grid-template-columns:38px minmax(0,1fr);gap:8px;align-items:center;${g > rank ? 'opacity:.6' : ''}"><span style="display:flex;flex-direction:column;align-items:center;line-height:1"><span class="num ${have && ok ? 'cyan' : ''}" style="font-size:18px">G${g}</span>${have ? `<span class="soft" style="font-size:10px;margin-top:2px" title="Tiradas que puedes hacer con lo que llevas">×${recipeRolls(bp.g[g], have, R)}</span>` : ''}</span><span style="display:flex;flex-wrap:wrap;gap:4px">${bp.g[g].map(([k, n]) => matChip(k, n, have, R)).join('')}${g > rank ? `<span class="eb amber" style="font-size:9px;align-self:center">${rank ? `Necesitas grado ${g} con ${esc(e.name)}` : 'Aún no lo tienes desbloqueado'}</span>` : ''}</span></div>`; }).join('');
  }
  return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:17px">${esc(mod.name)}</span><span class="eb dim" style="font-size:10px">${esc(e.name)} lo hace hasta G${mod.grade}</span></span>${back}</div>
    ${tabs}
    ${have ? '' : '<span class="eb amber">Aún no sé tus materiales: el juego los guarda al empezar la partida</span>'}
    ${!ui.engExp && R.blueprints[bpId].merc ? '<span class="eb amber">Solo para módulos Merc · pide Merc Coin</span>' : ''}
    <div style="display:flex;flex-direction:column;gap:4px">${body}</div>
    ${expPager ? `<span style="display:flex;justify-content:flex-end">${expPager}</span>` : ''}
    <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Cada tirada gasta la receta de su grado; «×N» son las que puedes hacer con lo que llevas. «máx.»: ese material está lleno. Los materiales son los mismos con cualquier ingeniero; él solo pone el grado máximo.</span>`;
}
function screenIngenieros(s, v) {
  const E = v.engineers || { ship: [], suit: [], modules: {} };
  const kind = ui.engKind === 'suit' ? 'suit' : 'ship';
  if (kind === 'ship') loadRecipes();
  const tabs = `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
    <button type="button" class="tab ${kind === 'ship' ? 'on' : ''}" data-engkind="ship">Naves · ${E.ship.length}</button>
    <button type="button" class="tab ${kind === 'suit' ? 'on' : ''}" data-engkind="suit">A pie · ${E.suit.length}</button>
    ${kind === 'ship' ? `<span style="width:16px"></span><button type="button" class="tab small ${!ui.engCat ? 'on' : ''}" data-engcat="">Todo</button>${ENG_CATS.map(([k, t]) => `<button type="button" class="tab small ${ui.engCat === k ? 'on' : ''}" data-engcat="${k}">${t}</button>`).join('')}` : ''}
  </div>`;
  const chips = kind === 'ship' && ui.engCat ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${(E.modules[ui.engCat] || []).map((m) => `<button type="button" class="tab small ${ui.engModule === m.key ? 'on' : ''}" data-engmodule="${esc(m.key)}">${esc(m.name)}</button>`).join('')}</div>` : '';
  let list = kind === 'ship' ? E.ship.slice() : E.suit.slice();
  const mod = kind === 'ship' && ui.engModule ? ui.engModule : null;
  if (mod) {
    list = list.filter((e) => e.mods.some((m) => m.key === mod)).map((e) => ({ ...e, grade: e.mods.find((m) => m.key === mod).grade }));
    const order = { unlocked: 0, invited: 1, known: 2, none: 3 };
    list.sort((a, b) => b.grade - a.grade || order[a.status] - order[b.status] || !!a.colonia - !!b.colonia);
  } else {
    const order = { unlocked: 0, invited: 1, known: 2, none: 3 };
    list.sort((a, b) => order[a.status] - order[b.status] || !!a.colonia - !!b.colonia || a.name.localeCompare(b.name));
  }
  const pages = Math.max(1, Math.ceil(list.length / ENG_PAGE));
  ui.engPage = Math.min(ui.engPage, pages - 1);
  const modName = mod ? ((Object.values(E.modules).flat().find((m) => m.key === mod) || {}).name || mod) : null;
  const cards = list.slice(ui.engPage * ENG_PAGE, (ui.engPage + 1) * ENG_PAGE).map((e) => {
    const [cls, txt] = engStatus(e, kind);
    const extra = mod ? `<span class="num ${e.grade >= 5 ? 'cyan' : ''}" style="font-size:22px">G${e.grade}</span>`
      : kind === 'ship' ? `<span class="soft" style="font-size:12px">${e.mods.length} módulos</span>` : `<span class="soft" style="font-size:12px">${e.suitMods.length} de traje · ${e.weaponMods.length} de arma</span>`;
    return `<button type="button" class="in eng-card ${ui.engOpen === e.slug ? 'sel' : ''}" data-engopen="${e.slug}">
      ${portrait(e, 64)}
      <span style="display:flex;flex-direction:column;gap:3px;min-width:0;flex:1">
        <span style="display:flex;justify-content:space-between;gap:6px;align-items:baseline"><span class="va nowrap" style="font-size:16px">${esc(e.name)}</span><span class="eb ${cls}" style="font-size:10px">${txt}</span></span>
        <span class="soft nowrap" style="font-size:12px">${esc(e.site)} · ${esc(e.system)}</span>
        <span style="display:flex;justify-content:space-between;align-items:center;gap:6px"><span style="display:flex;gap:4px">${e.permit ? '<span class="eb red" style="font-size:9px">Permiso</span>' : ''}${e.colonia ? '<span class="eb dim" style="font-size:9px">Colonia</span>' : ''}${engTipo(e, 9)}</span>${extra}</span>
      </span>
    </button>`;
  }).join('') || '<div class="empty">Ningún ingeniero mejora ese módulo.</div>';
  const open = list.find((e) => e.slug === ui.engOpen) || list[0];
  let detail = '<div class="empty">Elige un ingeniero.</div>';
  if (open) {
    const [cls, txt] = engStatus(open, kind);
    const status = kind === 'ship'
      ? (open.status === 'unlocked' ? `Desbloqueado${open.rank ? ` · tu grado con él: G${open.rank}` : ''}` : open.status === 'invited' ? 'Invitado: te falta el contrato inicial' : open.status === 'known' ? 'Lo conoces, pero aún no tienes acceso' : 'Aún no sabes de él')
      : (open.status === 'unlocked' ? 'Tienes acceso' : open.status === 'known' ? 'Lo conoces, pero aún no tienes acceso' : 'Aún no sabes de él');
    const groups = kind === 'ship'
      ? ENG_CATS.map(([k, t]) => { const ms = open.mods.filter((m) => m.cat === k); return ms.length ? `<span class="eb dim" style="margin-top:6px">${t}</span>${ms.map((m) => { const has = ui.recipes && ui.recipes !== 'loading' && ui.recipes.modules[m.key]; return `<${has ? 'button type="button"' : 'span'} class="eng-mod ${has ? 'click' : ''} ${m.key === mod ? 'on' : ''}" ${has ? `data-engrecipe="${esc(m.key)}"` : ''}><span>${esc(m.name)}${has ? ' <span class="soft">›</span>' : ''}</span><span class="num ${m.grade >= 5 ? 'cyan' : ''}">G${m.grade}</span></${has ? 'button' : 'span'}>`; }).join('')}` : ''; }).join('')
      : `<span class="eb dim" style="margin-top:6px">Traje</span>${open.suitMods.map((m) => `<span class="eng-mod"><span>${esc(m)}</span></span>`).join('')}<span class="eb dim" style="margin-top:6px">Armas</span>${open.weaponMods.map((m) => `<span class="eng-mod"><span>${esc(m)}</span></span>`).join('')}`;
    detail = `
      ${engRouteCard(s, open)}
      <span style="display:flex;gap:6px;flex-wrap:wrap"><span class="eb ${cls}">${status}</span>${engTipo(open, 11)}</span>
      ${open.permit ? '<span class="eb red">Su sistema pide permiso</span>' : ''}${open.colonia ? '<span class="eb dim">Está en Colonia, a unos 22.000 al de la Burbuja</span>' : ''}
      ${open.unlock && open.status !== 'unlocked' ? `<div class="in" style="padding:8px 12px;display:flex;flex-direction:column;gap:4px"><span class="eb amber" style="font-size:10px">Cómo desbloquearlo</span><span style="font-size:13px;line-height:1.35">${esc(open.unlock).replace(/\. (?=(Conocer|Acceso|Desbloqueo):)/g, '.<br>')}</span></div>` : ''}
      ${open.presenta && open.presenta.length ? `<span class="soft" style="font-size:12px">Te presenta a: ${open.presenta.map(esc).join(', ')}</span>` : ''}
      ${open.rep && !(open.status === 'unlocked' && open.rank >= 5) ? `<span class="soft" style="font-size:12px">Sube la reputación con: ${open.rep.map((r) => ENG_REP[r] || r).join(' · ')}</span>` : ''}
      <div style="display:flex;flex-direction:column;gap:2px">${groups}</div>
      ${kind === 'ship' ? '<span class="eb dim" style="font-size:10px;margin-top:auto">Toca un módulo para ver sus recetas y lo que te falta</span>' : ''}`;
    if (kind === 'ship' && ui.engRecipe && open.mods.some((m) => m.key === ui.engRecipe)) detail = engRouteCard(s, open) + recipePanel(s, open, ui.engRecipe);
  }
  const feedback = ui.navFeedback && Date.now() - ui.navFeedback.at < 3000 ? `<span class="eb cyan">${esc(ui.navFeedback.text)}</span>` : '';
  return `<div style="display:flex;flex-direction:column;gap:12px;min-height:0;height:100%">
    <section class="pn card" style="gap:10px">${tabs}${chips}</section>
    <div style="flex:1;display:grid;grid-template-columns:minmax(0,1fr) 420px;gap:12px;min-height:0">
      <section class="pn card" style="min-height:0;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">${mod ? `Quién mejora: ${esc(modName)}` : kind === 'ship' ? 'Ingenieros de naves' : 'Ingenieros de equipo a pie'}</span><span class="eb dim">${list.length} ingenieros</span></div>
        <div class="eng-grid">${cards}</div>
        <span style="display:flex;justify-content:flex-end;margin-top:auto">${pager2('eng', ui.engPage, pages)}</span>
      </section>
      <section class="pn card" style="min-height:0;overflow:hidden">${detail}${feedback}</section>
    </div>
  </div>`;
}

/* ---------- destino final (estación) ---------- */
function finalStrip(s) {
  const f = ui.finalDest;
  if (!f) return '';
  return `<div class="in" style="padding:10px 12px;display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:10px;align-items:center;border-color:#5a4524">
      ${f.icon ? `<img src="icons/${f.icon}.png" alt="" style="width:40px;height:40px;object-fit:contain">` : '<span></span>'}
      <span style="display:flex;flex-direction:column;min-width:0"><span class="eb amber" style="font-size:10px">Destino final</span><span class="va nowrap" style="font-size:16px">${esc(siteName(f.station))} <span class="soft">· ${esc(f.system)}</span></span>${f.commodity ? `<span class="eb" style="font-size:10px">${f.action || 'Comprar'} ${esc(f.commodity)}</span>` : ''}</span>
      <button type="button" class="pg" data-finalclear="1" title="Olvidar destino" style="width:auto;padding:0 8px">✕</button>
    </div>`;
}

function arrivedCard(s) {
  const f = ui.finalDest;
  if (!f || !s.location.system || f.system.toLowerCase() !== s.location.system.toLowerCase()) return '';
  return `
    <section class="pn card" style="border-left:3px solid var(--amber);gap:12px">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Has llegado · ve a la estación</span><button type="button" class="pg" data-finalclear="1" title="Olvidar destino" style="width:auto;padding:0 8px">✕</button></div>
      <div style="display:flex;align-items:center;gap:14px">
        ${f.icon ? `<img src="icons/${f.icon}.png" alt="" style="width:64px;height:64px;object-fit:contain">` : ''}
        <span style="display:flex;flex-direction:column;min-width:0"><span class="ti nowrap" style="font-size:28px">${esc(siteName(f.station))}</span><span class="eb">${esc(f.label || '')} · ${esc(f.system)}</span></span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
        ${stat('Distancia', f.ls != null ? `${nf(f.ls, 0)} ls` : '—', 'cyan')}${stat('Plataforma', f.pad || '?', f.pad === 'L' ? 'amber' : '')}${stat(f.action || 'Comprar', f.commodity || '—')}
      </div>
      ${f.supply != null ? `<span class="eb soft">Stock ${nf(f.supply)} t · ${nf(f.price)} cr/t</span>` : ''}
      <span class="eb dim">Selecciónala en el panel izquierdo › Navegación</span>
    </section>`;
}

/* ---------- esquema de atraque (SVG) ---------- */
/**
 * Puesto orbital y resto de plataformas sin esquema propio (puertos y puestos planetarios, estación de superficie, asentamiento, meganave, fleet carrier…): la plataforma en perspectiva, con el holograma naranja
 * y las líneas amarillas que suben por sus paredes, como las pinta el juego al acercarte.
 * El desfase de la animación sigue el reloj para que no se reinicie cada vez que se repinta la pantalla.
 */
/* azul: plataformas de construcción y meganaves; amarilla: el resto de plataformas sin esquema propio */
const PAD_BLUE_TYPES = new Set(['SpaceConstructionDepot', 'PlanetaryConstructionDepot', 'MegaShip']);
function padFlowSvgBase(padNum, width) {
  const W = 560, H = 480;
  const n = String(Number(padNum) || 0).padStart(2, '0');
  const bl = [50, 372], br = [510, 372], tl = [170, 178], tr = [390, 178];
  const HN = 250, HF = 118; // alto de pared cerca / lejos
  const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const fp = (u, v) => L(L(bl, br, u), L(tl, tr, u), v); // suelo: u izq-der, v cerca-lejos
  const pts = (...p) => p.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
  const CU = .08, CV = .13; // esquinas cortadas (en u y v del suelo)
  const hAt = (v) => HN + (HF - HN) * v;
  const O = [[0, 0], [1, 0], [1, 1 - CV], [1 - CU, 1], [CU, 1], [0, 1 - CV]]; // contorno del suelo
  const OP = O.map(([u, v]) => fp(u, v));
  const floor = pts(...OP);
  const ins = .035; const inset = pts(...O.map(([u, v]) => fp(.5 + (u - .5) * (1 - ins * 2), .5 + (v - .5) * (1 - ins * 2.4))));
  // tramos de pared: todos salvo el borde cercano (abierto)
  const SEG = []; for (let i = 1; i < O.length; i++) { const A = O[i], B = O[(i + 1) % O.length]; SEG.push({ a: fp(A[0], A[1]), b: fp(B[0], B[1]), ha: hAt(A[1]), hb: hAt(B[1]) }); }
  const segPoly = (g) => pts(g.a, g.b, [g.b[0], g.b[1] - g.hb], [g.a[0], g.a[1] - g.ha]);
  const wallsAll = SEG.map((g) => `<polygon points="${segPoly(g)}"/>`).join('');
  const ck = Date.now() % 4000 / 1000;
  const d = (k) => `animation-delay:${(-(ck + k)).toFixed(2)}s`;
  // columnas de datos en las paredes (líneas verticales que parpadean desfasadas)
  const cols = (a, b, ha, hb, count) => { let s = ''; for (let i = 1; i < count; i++) { const t = i / count; const p = L(a, b, t); const h = ha + (hb - ha) * t; s += `<line class="pf-col" style="${d(i * 0.37)}" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${p[0].toFixed(1)}" y2="${(p[1] - h * (0.45 + (i % 4) * 0.14)).toFixed(1)}"/>`; } return s; };
  const bands = (p, q, step, rows) => { let s = ''; for (let k = -rows; k <= 1; k++) s += `M${p[0]},${p[1] + k * step} L${q[0]},${q[1] + k * step} `; return s; };
  // líneas de suelo
  let grid = '';
  for (let i = 1; i < 10; i++) { const a = fp(i / 10, 0), b = fp(i / 10, 1); grid += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`; }
  for (let j = 1; j < 8; j++) { const a = fp(0, (j / 8) ** 1.0), b = fp(1, j / 8); grid += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`; }
  // placas de suelo iluminadas al azar
  let plates = '';
  for (let i = 0; i < 18; i++) { const u = ((i * 7) % 10) / 10, v = ((i * 5) % 8) / 8; const a = fp(u, v), b = fp(u + .1, v), c = fp(u + .1, v + .125), e = fp(u, v + .125); plates += `<polygon class="pf-pl" style="${d(i * 0.53)}" points="${pts(a, b, c, e)}"/>`; }
  // luces de pista a ambos lados
  let lights = '';
  for (let i = 1; i <= 7; i++) { const v = .02 + i / 8 * .96; const a = fp(.02, v), b = fp(.98, v); const r = 4.2 - 2.2 * v; lights += `<circle class="pf-sq" style="${d(i * .17)}" cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="${r.toFixed(1)}"/><circle class="pf-sq" style="${d(i * .17)}" cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}" r="${r.toFixed(1)}"/>`; }
  // franjas de peligro en el borde cercano
  let hz = '';
  for (let i = 0; i < 12; i++) { const u0 = CU + .01 + i * .0545, u1 = u0 + .027; hz += `<polygon points="${pts(fp(u0, .0), fp(u1, .0), fp(u1 + .012, .045), fp(u0 + .012, .045))}"/>`; }
  // elipses del suelo (anillos)
  const C = fp(.5, .46); const el = (rx, extra) => `<ellipse cx="${C[0].toFixed(1)}" cy="${C[1].toFixed(1)}" rx="${rx}" ry="${(rx * .27).toFixed(1)}" ${extra}/>`;
  // chevrons guía (hacia el fondo)
  let chev = '';
  for (let i = 0; i < 4; i++) { const v = .08 + i * .095; const c = fp(.5, v); const s = 1 - i * .14; const w = 34 * s, hh = 9 * s; chev += `<path class="pf-ch" style="${d(i * .28)}" d="M${(c[0] - w).toFixed(1)},${(c[1] + hh).toFixed(1)} L${c[0].toFixed(1)},${(c[1] - hh * 1.2).toFixed(1)} L${(c[0] + w).toFixed(1)},${(c[1] + hh).toFixed(1)} L${(c[0] + w).toFixed(1)},${(c[1] + hh * 2.2).toFixed(1)} L${c[0].toFixed(1)},${(c[1] - hh * 0.0).toFixed(1)} L${(c[0] - w).toFixed(1)},${(c[1] + hh * 2.2).toFixed(1)}Z"/>`; }
  // marcas de graduación del aro exterior
  let ticks = ''; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; const r1 = 150, r2 = i % 4 === 0 ? 138 : 143; ticks += `<line x1="${(C[0] + Math.cos(a) * r1).toFixed(1)}" y1="${(C[1] + Math.sin(a) * r1 * .27).toFixed(1)}" x2="${(C[0] + Math.cos(a) * r2).toFixed(1)}" y2="${(C[1] + Math.sin(a) * r2 * .27).toFixed(1)}"/>`; }
  // partículas
  let parts = ''; for (let i = 0; i < 46; i++) { const x = 60 + (i * 83) % 440, y = 120 + (i * 47) % 250, r = .8 + (i % 3) * .55; parts += `<circle class="pf-pt" style="animation-delay:${(-(i * 0.29 % 5)).toFixed(2)}s" cx="${x}" cy="${y}" r="${r}"/>`; }
  // pilares laterales
  const pylon = (x, flip) => { const s = flip ? -1 : 1; return `<g transform="translate(${x},360)"><polygon points="0,0 ${24 * s},-14 ${24 * s},-62 0,-52" fill="#0b1b3d" stroke="#3b7cff" stroke-width="1.2"/><polygon points="0,0 ${-16 * s},10 ${-16 * s},-40 0,-52" fill="#08142e" stroke="#2c5bd0" stroke-width="1"/><rect class="pf-bl" style="${d(flip ? .5 : 0)}" x="${flip ? -1 : -1}" y="-44" width="3" height="30" fill="#ffa63a"/><circle class="pf-bl" style="${d(flip ? 1 : .4)}" cx="${12 * s}" cy="-56" r="3" fill="#ff7a1a"/><line x1="${4 * s}" y1="-24" x2="${20 * s}" y2="-30" stroke="#5fd0ff" stroke-opacity=".7"/><line x1="${4 * s}" y1="-34" x2="${20 * s}" y2="-40" stroke="#5fd0ff" stroke-opacity=".5"/></g>`; };
  const hx = (cx, cy, rr) => { let p = ''; for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; p += `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)} `; } return p; };
  return `<svg class="pad-flow-svg" viewBox="0 -50 ${W} ${H}" width="${width}" height="${Math.round(width * H / W)}" role="img" aria-label="Plataforma ${n}">
  <defs>
    <radialGradient id="pf-bg" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#103a8c" stop-opacity=".55"/><stop offset="1" stop-color="#020617" stop-opacity="0"/></radialGradient>
    <linearGradient id="pf-w" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#2e8bff" stop-opacity=".5"/><stop offset=".7" stop-color="#2e6bff" stop-opacity=".12"/><stop offset="1" stop-color="#2e6bff" stop-opacity="0"/></linearGradient>
    <linearGradient id="pf-f" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#1a3566"/><stop offset="1" stop-color="#0a1736"/></linearGradient>
    <linearGradient id="pf-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7af0ff" stop-opacity="0"/><stop offset=".5" stop-color="#7af0ff" stop-opacity=".45"/><stop offset="1" stop-color="#7af0ff" stop-opacity="0"/></linearGradient>
    <linearGradient id="pf-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7af0ff" stop-opacity=".35"/><stop offset="1" stop-color="#7af0ff" stop-opacity="0"/></linearGradient>
    <linearGradient id="pf-fade" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".75" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="pf-mk" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect x="0" y="40" width="${W}" height="340" fill="url(#pf-fade)"/></mask>
    ${SEG.map((g, i) => `<clipPath id="pf-s${i}"><polygon points="${segPoly(g)}"/></clipPath>`).join('')}<clipPath id="pf-sall">${wallsAll}</clipPath><clipPath id="pf-cf"><polygon points="${floor}"/></clipPath>
    <filter id="pf-g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="pf-g2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <rect y="-50" width="${W}" height="${H}" fill="url(#pf-bg)"/>
  <!-- paredes (con las esquinas cortadas) -->
  ${SEG.map((g, i) => `<polygon points="${segPoly(g)}" fill="url(#pf-w)"/>`).join('')}
  <g mask="url(#pf-mk)" fill="none" stroke-linecap="round">
    ${SEG.map((g, i) => { const n = Math.max(3, Math.round(Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) / 28)); return `<g clip-path="url(#pf-s${i})"><g>${cols(g.a, g.b, g.ha, g.hb, n)}</g><path class="pf-flow" d="${bands(g.a, g.b, 24, 12)}"/></g>`; }).join('')}
  </g>
  <g clip-path="url(#pf-sall)"><rect class="pf-sweep" x="0" y="0" width="${W}" height="14" fill="#7af0ff"/></g>
  <g fill="none" stroke="#4aa8ff" stroke-width="1.6" filter="url(#pf-g)">
    <polyline points="${pts(...SEG.map((g) => [g.a[0], g.a[1] - g.ha]), [SEG[SEG.length - 1].b[0], SEG[SEG.length - 1].b[1] - SEG[SEG.length - 1].hb])}" stroke-opacity=".85"/>
    ${[...SEG.map((g) => [g.a, g.ha]), [SEG[SEG.length - 1].b, SEG[SEG.length - 1].hb]].map(([p, h]) => `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${p[0].toFixed(1)}" y2="${(p[1] - h).toFixed(1)}"/>`).join('')}
  </g>
  <polyline class="pf-top" points="${pts(...SEG.map((g) => [g.a[0], g.a[1] - g.ha]), [SEG[SEG.length - 1].b[0], SEG[SEG.length - 1].b[1] - SEG[SEG.length - 1].hb])}" fill="none" stroke="#bfefff" stroke-width="3" stroke-dasharray="26 8" filter="url(#pf-g)"/>
  <!-- suelo -->
  <polygon points="${floor}" fill="url(#pf-f)" stroke="#4aa8ff" stroke-width="2.4" filter="url(#pf-g)"/>
  <g clip-path="url(#pf-cf)">${plates}<g stroke="#5f9fff" stroke-opacity=".28" stroke-width="1">${grid}</g>
    <polygon points="${inset}" fill="none" stroke="#7fc4ff" stroke-opacity=".5" stroke-width="1.4"/>
    <polygon class="pf-sweepf" points="${pts(fp(0, 0), fp(1, 0), fp(1, .12), fp(0, .12))}" fill="#7af0ff"/>
  </g>
  <g fill="#ffcf3a" fill-opacity=".85" clip-path="url(#pf-cf)">${hz}</g>
  <!-- marcas centrales -->
  ${el(150, 'fill="none" stroke="#5fd0ff" stroke-opacity=".35" stroke-width="1"')}
  <g stroke="#9fe3ff" stroke-opacity=".7" stroke-width="1.2">${ticks}</g>
  ${el(120, 'fill="none" stroke="#5fd0ff" stroke-width="1.8" filter="url(#pf-g)"')}
  ${el(96, 'fill="none" stroke="#c0392b" stroke-width="5" stroke-dasharray="70 40" class="pf-spin" filter="url(#pf-g)"')}
  ${el(70, 'fill="none" stroke="#ffb347" stroke-width="1.6" stroke-dasharray="3 7" class="pf-spin2"')}
  ${el(46, 'fill="rgba(255,150,30,.10)" stroke="#ff9a1a" stroke-width="1.6" class="pf-pulse" filter="url(#pf-g)"')}
  ${el(46, 'fill="none" stroke="#ffb347" stroke-width="2" class="pf-ping"')}
  <g stroke="#cfeeff" stroke-width="1.6" stroke-linecap="round"><line x1="${C[0] - 14}" y1="${C[1]}" x2="${C[0] + 14}" y2="${C[1]}"/><line x1="${C[0]}" y1="${C[1] - 9}" x2="${C[0]}" y2="${C[1] + 9}"/></g>
  <g fill="#ffa63a" filter="url(#pf-g)">${chev}</g>
  <g fill="#ffb347" filter="url(#pf-g)">${lights}</g>
  <!-- pilares -->
  ${pylon(44, false)}${pylon(516, true)}
  <!-- partículas -->
  <g fill="#9fe3ff">${parts}</g>
  <!-- número por encima de las paredes, separado y sin marco -->
  <polygon points="${pts([236, 24], [324, 24], [tr[0] - 10, tl[1] - HF - 4], [tl[0] + 10, tl[1] - HF - 4])}" fill="url(#pf-cone)" class="pf-pulse"/>
  <g filter="url(#pf-g)">
    <text x="280" y="-58" text-anchor="middle" font-size="11" letter-spacing="9" fill="#8fdcff" font-weight="600">PLATAFORMA</text>
    <g stroke="#4de6ff" stroke-width="1.6" fill="none">
      <path d="M150,-14 H214 L226,-26 H238"/><path d="M410,-14 H346 L334,-26 H322"/>
      <path d="M170,-6 H196" stroke-opacity=".55"/><path d="M390,-6 H364" stroke-opacity=".55"/>
      <path d="M236,22 H324"/><path d="M252,28 H308" stroke-opacity=".5"/>
    </g>
    <g fill="#4de6ff"><rect class="pf-bl" x="140" y="-18" width="6" height="8"/><rect class="pf-bl" style="${d(.4)}" x="130" y="-18" width="6" height="8"/><rect class="pf-bl" x="414" y="-18" width="6" height="8"/><rect class="pf-bl" style="${d(.4)}" x="424" y="-18" width="6" height="8"/><path class="pf-sq" d="M244,-8 l8,-8 v16z"/><path class="pf-sq" style="${d(.5)}" d="M316,-8 l-8,-8 v16z"/></g>
  </g>
  <text class="pf-num" x="280" y="16" text-anchor="middle" font-size="68" font-weight="700" fill="#79f1ff" stroke="#e8ffff" stroke-opacity=".6" stroke-width="1.2" paint-order="stroke" filter="url(#pf-g)" font-family="var(--fnum, 'Share Tech Mono', monospace)" letter-spacing="4">${n}</text>
</svg>`;
}

/* Variante 'blue' (plataformas de construcción y meganaves) o 'amber' (todo lo demás): los colores se invierten. */
const PAD_AMBER_MAP = {
  '#4aa8ff': '#ffb020', '#2e7bff': '#e69500', '#2e6bff': '#e69500', '#2e8bff': '#ffb020', '#5fd0ff': '#ffd04a', '#5f9fff': '#ffc247', '#7fc4ff': '#ffd98a',
  '#8fdcff': '#ffdf8a', '#7af0ff': '#ffe27a', '#79f1ff': '#ffd54a', '#9fe3ff': '#ffe6a0', '#bfefff': '#fff0c0', '#bfffff': '#fff3c4', '#cfeeff': '#fff3c4',
  '#e8ffff': '#fffbe6', '#4de6ff': '#ffc93a', '#3b7cff': '#d99200', '#2c5bd0': '#a87000', '#103a8c': '#7a5200', '#1a3566': '#2e2208', '#0a1736': '#140e04',
  '#0b1b3d': '#241a06', '#08142e': '#1a1204', '#041a33': '#241a06', '#020617': '#0a0600',
  '#ffa63a': '#4aa8ff', '#ffb347': '#5fd0ff', '#ff9a1a': '#2e8bff', '#ff7a1a': '#2e6bff', '#ffcf3a': '#5fd0ff', '#ffd9a0': '#cfeeff', '#ffcf7a': '#9fe3ff',
  'rgba(255,150,30,.10)': 'rgba(74,168,255,.10)'
};
function padFlowSvg(padNum, width, theme) {
  const svg = padFlowSvgBase(padNum, width);
  if (theme !== 'amber') return svg;
  return svg.replace('class="pad-flow-svg"', 'class="pad-flow-svg pf-amber"').replace(/id="pf-/g, 'id="pa-').replace(/url\(#pf-/g, 'url(#pa-')
    .replace(/#[0-9a-fA-F]{6}\b|rgba\(255,150,30,\.10\)/g, (m) => PAD_AMBER_MAP[m.toLowerCase()] || m);
}

function dockingSvg(padNum, width, hour, depth) {
  const pad = Number(padNum) || 0;
  const hot = hour != null ? hour % 12 : -1; // hora de la plataforma (core/pads.js)
  const C = 150; const RP = 94;
  const pt = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
  const spokes = Array.from({ length: 12 }, (_, i) => {
    const [x1, y1] = pt(62, i * 30 + 15); const [x2, y2] = pt(122, i * 30 + 15);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#3a5576" stroke-width="1.2"/>
      <circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="2" fill="#f08a3a"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="2" fill="#f08a3a"/>`;
  }).join('');
  const pads = Array.from({ length: 12 }, (_, i) => {
    const on = i === hot;
    const [x, y] = pt(on && depth != null ? 112 - depth * 10 : RP, i * 30); const h = on ? 12 : 11;
    return `<g${on ? ' filter="url(#glow)"' : ''}>
      <rect x="${(x - h).toFixed(1)}" y="${(y - h).toFixed(1)}" width="${2 * h}" height="${2 * h}" rx="3" fill="${on ? 'rgba(240,164,67,.28)' : '#081627'}" stroke="${on ? '#f0a443' : '#2f7fb0'}" stroke-width="${on ? 2.2 : 1.4}"/>
      <path d="M${x - 3} ${y}h6M${x} ${y - 3}v6" stroke="${on ? '#ffd08a' : '#2f7fb0'}" stroke-width="1"/></g>`;
  }).join('');
  const br = (x, y, dx, dy) => `<path d="M${x} ${y + dy * 9}V${y}H${x + dx * 9}" fill="none" stroke="#49c7e8" stroke-width="1.4"/>`;
  return `<svg viewBox="0 0 300 330" width="${width}" height="${Math.round(width * 330 / 300)}" style="display:block;overflow:visible;flex:none">
    <defs>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <radialGradient id="hub" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#0f2440"/><stop offset="1" stop-color="#06101c"/></radialGradient>
    </defs>
    <g transform="translate(0,15)">
    <circle cx="${C}" cy="${C}" r="134" fill="#06101c" stroke="#1f3a5a" stroke-width="1"/>
    <circle cx="${C}" cy="${C}" r="126" fill="none" stroke="#2b5379" stroke-width="2"/>
    <circle cx="${C}" cy="${C}" r="118" fill="none" stroke="#1f4a6e" stroke-width="1" stroke-dasharray="2 5"/>
    ${spokes}
    <circle cx="${C}" cy="${C}" r="62" fill="url(#hub)" stroke="#2b5379" stroke-width="1.5"/>
    <circle cx="${C}" cy="${C}" r="54" fill="none" stroke="#1f4a6e" stroke-width="1"/>
    ${pads}
    ${br(118, 138, 1, 1)}${br(182, 138, -1, 1)}${br(118, 180, 1, -1)}${br(182, 180, -1, -1)}
    <text x="${C}" y="127" text-anchor="middle" font-family="Rajdhani" font-weight="600" font-size="9" letter-spacing="2.5" fill="#7f9bb8">PLATAFORMA</text>
    <text x="${C}" y="172" text-anchor="middle" font-family="Share Tech Mono" font-size="38" fill="#f0a443" filter="url(#glow)">${String(pad).padStart(2, '0')}</text>
    <path d="M${C - 6} 6l6 9l6 -9z" fill="#49c7e8"/>
    <path d="M${C - 6} 294l6 -9l6 9z" fill="#49c7e8"/>
    <line x1="4" y1="${C}" x2="22" y2="${C}" stroke="#ff4b4b" stroke-width="2"/>
    <circle cx="16" cy="${C}" r="7" fill="#ff4b4b" filter="url(#glow)"/>
    <line x1="278" y1="${C}" x2="296" y2="${C}" stroke="#3be37a" stroke-width="2"/>
    <circle cx="284" cy="${C}" r="7" fill="#3be37a" filter="url(#glow)"/>
    </g>
    <text x="${C}" y="10" text-anchor="middle" font-family="Rajdhani" font-weight="700" font-size="11" letter-spacing="3" fill="#49c7e8">ARRIBA</text>
    <text x="${C}" y="328" text-anchor="middle" font-family="Rajdhani" font-weight="700" font-size="11" letter-spacing="3" fill="#49c7e8">ABAJO</text>
  </svg>`;
}

/* ---------- ciclo de pintado ---------- */
/* Si algo falla al pintar, se avisa en la cabecera y se guarda en ed-bubble.log
   (en lugar de dejar la pantalla congelada sin decir nada). */
const reported = new Set();
function reportError(where, e) {
  const msg = `${where}: ${(e && (e.stack || e.message)) || e}`;
  if (!reported.has(msg) && window.edbubble && window.edbubble.log) { reported.add(msg); window.edbubble.log(msg); }
}
window.addEventListener('error', (ev) => reportError('error', ev.error || ev.message));
window.addEventListener('unhandledrejection', (ev) => reportError('promesa', ev.reason));

// Ingenieros de equipo a pie (Odyssey), por si el Journal no trae EngineerID
const ODYSSEY_ENGINEERS = new Set(['Domino Green', 'Hero Ferrari', 'Jude Navarro', 'Kit Fowler', 'Oden Geiger', 'Terra Velasquez', 'Uma Laszlo', 'Wellington Beck', 'Yarden Bond', 'Baltanos', 'Eleanor Bresa', 'Rosa Dayette', 'Yi Shen']);

/* ---------- Controles: guía e importación de .binds ---------- */
const BINDS_PAGE = 10;
const BINDS_HELP = {
  nofolder: 'El juego aún no ha guardado controles en este PC. Abre Elite Dangerous, entra en Opciones › Controles, cambia cualquier cosa y guarda.',
  nopreset: 'No encuentro qué esquema usas. Abre Opciones › Controles en el juego y guarda tu esquema una vez.',
  builtin: 'Los esquemas que vienen con el juego no se guardan en tu carpeta. En Opciones › Controles cambia cualquier tecla y guarda el esquema con un nombre tuyo: la app lo detectará sola.',
  read: 'No puedo leer el archivo elegido. Importa otro o vuelve a usar el esquema activo del juego.',
  format: 'Ese archivo no es de controles de Elite Dangerous. Elige un archivo .binds.',
};

function screenControles(s, v) {
  const c = ui.controls;
  const step = (n, title, text, state) => `<div class="in" style="display:grid;grid-template-columns:44px minmax(0,1fr);gap:12px;padding:12px 14px;${state === 'now' ? 'border-color:var(--amber)' : ''}">
      <span class="num" style="font-size:26px;color:${state === 'done' ? 'var(--cyan)' : state === 'now' ? 'var(--amber)' : 'var(--eb)'}">${state === 'done' ? '✓' : n}</span>
      <span style="display:flex;flex-direction:column;gap:3px;min-width:0"><span class="va" style="font-size:17px">${title}</span><span class="soft" style="font-size:14px;line-height:1.35">${text}</span></span></div>`;
  const found = c && !c.error;
  const k = found ? c.check : null;
  const allOk = k && k.ready === k.total;
  const guide = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Cómo preparar tus controles</span>
      <span class="soft" style="font-size:14px">ED BUBBLE pulsa por ti las teclas que tienes asignadas en el juego. Para eso necesita leer tu archivo de controles (.binds).</span>
      ${step(1, 'Guarda tu esquema en el juego', 'Opciones › Controles. Si usas uno de los que trae el juego (teclado y ratón, mando…), cambia cualquier tecla y guárdalo con un nombre tuyo: así se crea tu archivo .binds.', found ? 'done' : 'now')}
      ${step(2, 'Asigna teclas de teclado', 'La app envía teclas de teclado, no botones de HOTAS ni de mando. A cada acción marcada «Solo en mando» o «Sin asignar» ponle una tecla en la columna secundaria; la principal puede seguir en tu HOTAS.', !found ? '' : allOk ? 'done' : 'now')}
      ${step(3, 'Guarda y vuelve aquí', 'La app relee tus controles en cuanto el juego los guarda. Si no los encuentra, pulsa «Importar archivo .binds» y elige el tuyo en la carpeta de controles.', allOk ? 'done' : '')}
      ${step(4, 'Juega con Elite en primer plano', 'Las teclas van a la ventana del juego. Si Elite no tiene el foco, la acción se cancela para no escribir en otra ventana.', '')}
      <div class="in" style="padding:10px 14px;display:flex;flex-direction:column;gap:2px"><span class="eb" style="font-size:10px">Carpeta de controles de Elite Dangerous</span><span class="num soft" style="font-size:13px;word-break:break-all">${esc((c && c.defaultFolder) || '%LOCALAPPDATA%\\Frontier Developments\\Elite Dangerous\\Options\\Bindings')}</span></div>
    </section>`;

  const msg = ui.bindsMsg ? `<span class="eb ${ui.bindsMsg.ok ? 'cyan' : 'red'}" style="white-space:normal">${esc(ui.bindsMsg.text)}</span>` : '';
  const status = !c ? '<div class="empty">Leyendo tus controles…</div>' : `
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 240px;gap:16px;align-items:center">
        <span style="display:flex;flex-direction:column;gap:4px;min-width:0">
          <span class="eb">${c.source === 'file' ? 'Archivo importado' : 'Automático · esquema activo del juego'}</span>
          <span class="ti nowrap" style="font-size:30px">${esc(c.preset || 'Sin controles')}</span>
          <span class="soft nowrap" style="font-size:13px" title="${esc(c.file || c.folder || '')}">${esc(c.file || c.folder || '—')}</span>
        </span>
        <span style="display:flex;flex-direction:column;align-items:flex-end">
          ${c.error ? '<span class="num red" style="font-size:30px">Sin leer</span>' : `<span class="num ${allOk ? 'cyan' : 'amber'}" style="font-size:40px">${k.ready} / ${k.total}</span><span class="eb ${allOk ? 'cyan' : 'amber'}">${allOk ? 'Todo listo' : `${k.total - k.ready} por revisar`}</span>`}
        </span>
      </div>
      ${c.error ? `<div class="in" style="padding:12px 14px;border-color:#5a2020;display:flex;flex-direction:column;gap:4px"><span class="red" style="font-size:16px">${esc(c.error)}</span><span class="soft" style="font-size:14px">${esc(BINDS_HELP[c.code] || '')}</span></div>` : ''}
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="plot-btn" style="width:auto;padding:0 18px" data-binds="import">Importar archivo .binds</button>
        ${c.source === 'file' ? '<button type="button" class="tab" data-binds="auto">Usar el esquema activo del juego</button>' : ''}
        <button type="button" class="tab" data-binds="reload">Volver a leer</button>
        <button type="button" class="tab" data-binds="folder">Abrir carpeta</button>
      </div>
      ${msg}`;
  const statusCard = `<section class="pn card"><span class="ti" style="font-size:16px">Tus controles</span>${status}</section>`;

  let list = '';
  if (k) {
    const items = k.items.slice().sort((a, b) => CTL_ORDER[a.status] - CTL_ORDER[b.status] || a.label.localeCompare(b.label));
    const _pg_binds = fitN('binds', BINDS_PAGE); const pages = Math.max(1, Math.ceil(items.length / _pg_binds));
    ui.bindsPage = Math.min(ui.bindsPage || 0, pages - 1);
    const rows = items.slice(ui.bindsPage * _pg_binds, (ui.bindsPage + 1) * _pg_binds).map((it) => {
      const [txt, cls] = CTL_STATUS[it.status] || [it.status, 'yellow'];
      return `<div class="in row" style="grid-template-columns:minmax(0,1fr) 170px 170px 160px;height:46px">
        <span style="display:flex;flex-direction:column;min-width:0;padding-left:12px"><span class="nowrap" style="font-size:16px">${esc(it.label)}</span>${it.status === 'shared' ? `<span class="eb dim nowrap" style="font-size:10px;letter-spacing:.06em">También: ${esc(it.with.join(', '))}</span>` : ''}</span>
        <span class="eb dim nowrap" style="font-size:11px">${esc(it.groups.join(' · '))}</span>
        <span class="num nowrap" style="font-size:15px">${it.key ? esc(it.key) : '<span class="dim">—</span>'}</span>
        <span class="eb ${cls}" style="text-align:right;padding-right:12px;font-size:11px">${txt}</span></div>`;
    }).join('');
    const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-pager="binds" data-d="-1" ${ui.bindsPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.bindsPage + 1}/${pages}</span><button type="button" class="pg" data-pager="binds" data-d="1" ${ui.bindsPage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
    list = `<section class="pn card" style="min-height:0">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Acciones que usa ED BUBBLE</span>${pager}</div>
      <div class="row" style="grid-template-columns:minmax(0,1fr) 170px 170px 160px;height:22px"><span class="eb" style="padding-left:12px;font-size:10px">Acción</span><span class="eb" style="font-size:10px">Se usa en</span><span class="eb" style="font-size:10px">Tecla</span><span class="eb" style="font-size:10px;text-align:right;padding-right:12px">Estado</span></div>
      <div style="display:flex;flex-direction:column;gap:4px">${rows}</div>
    </section>`;
  } else {
    list = `<section class="pn card"><span class="ti" style="font-size:16px">Acciones que usa ED BUBBLE</span><div class="empty">Aparecerán cuando la app lea tus controles.</div></section>`;
  }
  return `<div style="display:grid;grid-template-columns:640px minmax(0,1fr);gap:12px;min-height:0;height:100%">
    ${guide}
    <div style="display:grid;grid-template-rows:auto minmax(0,1fr);gap:12px;min-height:0">${statusCard}${list}</div>
  </div>`;
}

async function bindsAction(a) {
  const api = window.edbubble;
  ui.bindsMsg = null;
  if (a === 'import') {
    const r = await api.bindsImport();
    if (r && r.ok) ui.bindsMsg = { ok: true, text: 'Controles importados. La app usará este archivo y lo vigilará por si cambia.' };
    else if (r && r.error) ui.bindsMsg = { ok: false, text: r.error };
  } else if (a === 'auto') { await api.bindsAuto(); ui.bindsMsg = { ok: true, text: 'Vuelvo a usar el esquema activo del juego.' }; }
  else if (a === 'reload') { await api.bindsReload(); ui.bindsMsg = { ok: true, text: 'Controles leídos de nuevo.' }; }
  else if (a === 'folder') { const e = await api.bindsFolder(); if (e && e.pcOnly) ui.bindsMsg = { ok: false, text: e.error }; else if (e) ui.bindsMsg = { ok: false, text: 'La carpeta de controles no existe todavía: guarda tus controles en el juego una vez.' }; }
  render();
}

/* ---------- Ajustes ---------- */
function setRow(key, label, sub, on, disabled) {
  return `<button type="button" class="set-row${on ? ' on' : ''}" data-set="${key}"${disabled ? ' disabled' : ''}>
    <span style="display:flex;flex-direction:column;gap:2px;min-width:0;text-align:left"><span class="va nowrap" style="font-size:18px">${label}</span>${sub ? `<span class="soft nowrap" style="font-size:13px">${sub}</span>` : ''}</span>
    <span class="sw${on ? ' on' : ''}"></span></button>`;
}

function screenAjustes(s, v) {
  const p = { ...ui.prefs, autoJump: ui.autoJump }; const off = !p.autoJump;
  const jump = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Salto automático</span>
      <span class="soft" style="font-size:14px">La app cambia sola a la sección que corresponde a lo que haces en el juego. Si tocas otra sección, se queda ahí hasta el siguiente cambio.</span>
      ${setRow('autoJump', 'Salto automático', p.autoJump ? 'Activado' : 'Desactivado: la app solo cambia de sección cuando tú la eliges', p.autoJump)}
      <span class="eb" style="margin-top:4px">Saltar a la sección…</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
      ${setRow('jump.vuelo', 'Vuelo', 'Vuelas, saltas o vas en supercrucero', p.jump.vuelo, off)}
      ${setRow('jump.orbita', 'Órbita planetaria', 'Te acercas a un planeta o aterrizas', p.jump.orbita, off)}
      ${setRow('jump.mineria', 'Minería', 'Minas con el Rhino o con la nave', p.jump.mineria, off)}
      ${setRow('jump.combate', 'Combate', 'Armamento desplegado, zona de combate o te atacan', p.jump.combate !== false, off)}
      ${setRow('jump.exobiologia', 'Exobiología', 'Sacas el escáner genético o vas en la Nomad', p.jump.exobiologia !== false, off)}
      ${setRow('jump.apie', 'A pie', 'Bajas de la nave a pie', p.jump.apie !== false, off)}
      ${setRow('jump.srv', 'SRV', 'Bajas en un SRV (sin minería ni exobiología)', p.jump.srv !== false, off)}
      ${setRow('jump.exploracion', 'Exploración', 'Abres el escáner FSS o lanzas sondas DSS', p.jump.exploracion !== false, off)}
      ${setRow('jump.approach', 'Vuelo · atraque', 'Sales del supercrucero junto a una estación, llegas a 7,5 km del puerto o asentamiento fijado, o te conceden el atraque', p.jump.approach, off)}
      ${setRow('jump.docked', 'Estación', 'Atracas en una estación', p.jump.docked, off)}
      ${setRow('jump.comercio', 'Comercio', 'Abres el mercado de mercancías', p.jump.comercio !== false, off)}
      ${setRow('jump.depot', 'Colonización', 'Atracas en una construcción', p.jump.depot, off)}
      </div>
    </section>`;

  const ds = ui.displays;
  const isWeb = !!(window.edbubble && window.edbubble.isWeb);
  const skinPick = (() => { const cur = SKINS.find((k) => k.id === (p.skin || 'aura')) || SKINS[0]; return `<div style="display:flex;align-items:center;gap:10px">
        <span class="skin-sw">${cur.sw.map((c) => `<i style="background:${c}"></i>`).join('')}</span>
        <select id="skin-select" class="skin-select" aria-label="Aspecto de la ventana">${SKINS.map((k) => `<option value="${k.id}"${k.id === cur.id ? ' selected' : ''}>${esc(k.label)} · ${esc(k.sub)}</option>`).join('')}</select>
      </div>`; })();
  const fontPick = `<select id="font-select" class="skin-select" aria-label="Fuente de los títulos">${SKIN_FONTS.map((f) => `<option value="${f.id}"${f.id === (p.skinFont || 'rajdhani') ? ' selected' : ''}>${esc(f.label)}</option>`).join('')}</select>`;
  const btnPick = `<select id="btn-select" class="skin-select" aria-label="Forma de los botones">${SKIN_BTNS.map((f) => `<option value="${f.id}"${f.id === (p.skinBtn || 'actual') ? ' selected' : ''}>${esc(f.label)}</option>`).join('')}</select>`;
  const layoutPick = `<label class="soft" style="display:flex;align-items:center;gap:8px;font-size:13px">Orientación<select id="layout-select" class="skin-select" style="flex:none;height:32px;font-size:14px" aria-label="Orientación de la ventana">${[['auto', 'Automática'], ['horizontal', 'Horizontal'], ['vertical', 'Vertical']].map(([id, l]) => `<option value="${id}"${id === (p.layoutMode || 'auto') ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
  // Tablet: el PC enseña la dirección y el PIN; la tablet, sus propios ajustes de pantalla
  const W = ui.web; const webOn = !!(p.web && p.web.enabled);
  const webSub = !webOn ? 'Usa ED BUBBLE con el dedo desde el navegador de una tablet o un móvil (solo en tu wifi de confianza)'
    : !W ? 'Arrancando…' : W.error ? esc(W.error) : !W.running ? 'Arrancando…'
    : W.clients.length ? `${W.clients.length === 1 ? 'Una tablet conectada' : `${W.clients.length} tablets conectadas`} (${esc(W.clients.map((c) => c.ip).join(', '))})` : 'Esperando a la tablet: abre la dirección en su navegador';
  const webBlock = isWeb ? '' : `
      <span class="eb" style="margin-top:4px">Tablet</span>
      ${setRow('web.enabled', 'Cliente web para tablet', webSub, webOn)}
      ${webOn && W && W.running ? `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:4px 0" class="in" >
        <span style="display:flex;flex-direction:column;gap:2px;min-width:0;padding:6px 0 6px 12px"><span class="eb" style="font-size:10px">Dirección en el navegador de la tablet</span><span class="num cyan nowrap" style="font-size:15px;letter-spacing:-.01em">${esc((W.qrUrl || W.urls[0] || `http://localhost:${W.port}`).replace('http://', ''))}</span>${W.urls.length > 1 ? `<span style="display:flex;flex-wrap:wrap;gap:4px;align-items:center"><span class="soft" style="font-size:12px">Otras direcciones (pulsa una para usarla en el QR):</span>${W.urls.filter((u) => u !== (W.qrUrl || W.urls[0])).slice(0, 4).map((u) => `<button type="button" class="tab small" data-webqrurl="${esc(u)}" title="Genera el QR con esta dirección (por si la primera es de una VPN o una red virtual)">${esc(u.replace('http://', ''))}</button>`).join('')}</span>` : ''}</span>
        <span style="display:flex;flex-direction:column;gap:2px;align-items:center"><span class="eb" style="font-size:10px">PIN</span><span class="num amber" style="font-size:20px;letter-spacing:.06em;white-space:nowrap">${esc(W.pin || '——')}</span></span>
        <span style="display:flex;flex-direction:column;gap:6px;margin-right:8px">${W.qr ? '<button type="button" class="tab small" data-webqr="1" title="Enseña un código QR: la tablet lo lee con la cámara y entra sin escribir la dirección ni el PIN">Código QR</button>' : ''}<button type="button" class="tab small" data-webpin="1" title="Crea un PIN nuevo de 8 cifras y cierra la sesión de todas las tablets (tendrán que escribirlo de nuevo)">Nuevo PIN</button></span>
      </div>
      <span class="soft" style="font-size:12px">Nuevo PIN cierra la sesión en todas las tablets. La conexión no va cifrada (http): úsala solo en tu wifi de confianza o por una VPN.</span>` : ''}`;
  const L0 = isWeb && window.edbubble.webLocal ? window.edbubble.webLocal() : null;
  const tabletScreens = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Pantalla de esta tablet</span>
      <span class="soft" style="font-size:14px">Estos ajustes solo cambian esta tablet. Conectada a ED BUBBLE en <span class="num cyan">${esc(L0 ? L0.host : '')}</span>.</span>
      ${L0 && L0.app ? '' : setRow('fullscreen', 'Pantalla completa', L0 && !L0.fullscreenAvailable ? 'Este navegador no la permite: añade la página a la pantalla de inicio' : 'Sin barras del navegador (se activa al tocar la pantalla)', p.fullscreen)}
      ${setRow('keepAwake', 'Mantener la pantalla encendida', 'Mientras ED BUBBLE está abierto en la tablet', p.keepAwake !== false)}
      ${setRow('haptics', 'Vibrar al pulsar', 'Al tocar un botón que envía una tecla al juego', p.haptics !== false)}
      <span class="eb" style="margin-top:4px">Aspecto · fuente · botones (solo Scify)</span>
      <div style="display:flex;gap:10px;align-items:center"><div style="flex:1.5;min-width:0">${skinPick}</div><div style="flex:1;min-width:0;display:flex">${fontPick}</div><div style="flex:1;min-width:0;display:flex">${btnPick}</div></div>
      <span style="display:flex;gap:8px">${L0 && L0.app ? '<button type="button" class="tab small" data-webpc="1" title="Buscar ED BUBBLE en otro PC de la wifi">Cambiar de PC</button>' : ''}<button type="button" class="tab small" data-webforget="1" title="Cierra la sesión de esta tablet: pedirá el PIN otra vez">Cerrar sesión</button></span>
    </section>`;
  const screens = isWeb ? tabletScreens : `
    <section class="pn card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><span class="ti" style="font-size:16px">Pantalla</span>${layoutPick}</div>
      <span class="soft" style="font-size:14px">Pulsa una pantalla para llevar la ventana allí. La ventana nunca se pone por encima del juego.</span>
      <div style="display:grid;grid-template-columns:repeat(${Math.min(Math.max(ds ? ds.length : 1, 1), 3)},minmax(0,1fr));gap:10px">
        ${ds ? ds.slice(0, 3).map((d) => `<button type="button" class="disp${d.current ? ' on' : ''}" data-display="${d.id}">
          <span class="num" style="font-size:30px;color:${d.current ? 'var(--amber)' : 'var(--eb)'}">${d.n}</span>
          <span class="va" style="font-size:16px">${d.width} × ${d.height}</span>
          <span class="eb" style="font-size:11px">${d.current ? '<span class="amber">Aquí</span>' : 'Mover aquí'}${d.primary ? ' · principal' : ''}</span></button>`).join('') : '<span class="soft">Buscando pantallas…</span>'}
      </div>
      ${ds && ds.length > 3 ? `<span class="soft" style="font-size:13px">Hay ${ds.length} pantallas; se muestran las tres primeras.</span>` : ''}
      ${setRow('fullscreen', 'Pantalla completa', 'Sin bordes ni barra de título', p.fullscreen)}
      ${setRow('onlyActive', 'Mostrar solo indicadores activos', 'Estado de Vuelo y SRV: solo los encendidos, más grandes', p.onlyActive !== false)}
      <span class="eb" style="margin-top:4px">Aspecto · fuente · botones (solo Scify)</span>
      <div style="display:flex;gap:10px;align-items:center"><div style="flex:1.5;min-width:0">${skinPick}</div><div style="flex:1;min-width:0;display:flex">${fontPick}</div><div style="flex:1;min-width:0;display:flex">${btnPick}</div></div>${webBlock}
    </section>`;

  const start = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Al abrir y avisos</span>
      <span class="eb">Al abrir la app, mostrar</span>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button type="button" class="tab${p.startSection !== 'ultima' ? ' on' : ''}" data-set="startSection" data-val="puente">Puente de mando</button>
        <button type="button" class="tab${p.startSection === 'ultima' ? ' on' : ''}" data-set="startSection" data-val="ultima">Última sección</button>
      </div>
      ${isWeb ? '' : setRow('autoUpdate', 'Buscar actualizaciones al iniciar', 'Comprueba en GitHub si hay una versión nueva y te avisa', p.autoUpdate !== false)}
      <span class="eb" style="margin-top:6px">Avisos en la cabecera</span>
      ${setRow('alerts.dock', 'Atraque concedido', 'Número de plataforma, desde cualquier sección', p.alerts.dock)}
      ${setRow('alerts.fuelRoute', 'Combustible en ruta', 'Naves sin recolector: avisa antes de quedarte sin combustible', p.alerts.fuelRoute)}
      ${setRow('alerts.prohibited', 'Carga prohibida', 'Llevas algo que una estación de este sistema prohíbe', p.alerts.prohibited !== false)}

      <span class="soft" style="font-size:13px">Los avisos de peligro (casco, calor, interdicción, ataque…) siempre se muestran.</span>
    </section>`;

  const i = ui.info || {}; const c = ui.controls || {};
  const about = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Idioma e información</span>
      <span class="eb">Idioma</span>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button type="button" class="tab on">Español</button>
        <button type="button" class="tab" disabled title="Próximamente" style="opacity:.45;cursor:default">English · pronto</button>
      </div>
      <div class="kv" style="font-size:15px;margin-top:6px">
        <span class="eb" style="font-size:10px">Versión</span><span class="num">${esc(i.version || '—')}</span>
        <span class="eb" style="font-size:10px">Journal</span><span title="${esc(i.journalFolder || '')}">${esc(i.journalFolder || '—')}</span>
        <span class="eb" style="font-size:10px">Controles</span><span>${esc(c.preset || c.error || '—')}</span>
        <span class="eb" style="font-size:10px">Registro</span><span title="${esc(i.log || '')}">${esc(i.log || '—')}</span>
      </div>
      ${isWeb ? '' : '<button type="button" class="tab" data-opendata style="align-self:flex-start">Abrir carpeta de datos</button>'}
    </section>`;

  // Teclas pendientes: acciones de ED BUBBLE que no se pueden pulsar con tu preset
  const PSTAT = { unbound: 'Sin asignar', hotas: 'Solo en el mando: falta tecla de teclado', unsupported: 'La app no puede pulsar esa tecla', shared: 'Tecla repetida' };
  const probs = (c.check && c.check.problems) || [];
  const per = fitN('keys', 7); const kpages = Math.max(1, Math.ceil(probs.length / per)); ui.keysPage = Math.min(ui.keysPage || 0, kpages - 1);
  const keys = `
    <section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Teclas pendientes de asignar</span>${pager2('keys', ui.keysPage, kpages)}</div>
      ${!c.check ? `<span class="soft" style="font-size:14px">${c.error ? esc(c.error) : 'Cargando tus controles…'}</span>`
        : probs.length ? `<div style="display:flex;flex-direction:column;gap:4px">${probs.slice(ui.keysPage * per, (ui.keysPage + 1) * per).map((x) => `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:6px 12px">
            <span style="display:flex;justify-content:space-between;gap:8px"><span class="va nowrap" style="font-size:15px">${esc(x.label)}</span><span class="eb dim nowrap" style="font-size:10px">${esc(x.groups.join(' · '))}</span></span>
            <span class="${x.status === 'unbound' ? 'yellow' : 'soft'}" style="font-size:12px">${esc(PSTAT[x.status] || x.status)}${x.key ? ` · ${esc(x.key)}` : ''}${x.with ? ` con ${esc(x.with.join(', '))}` : ''}</span></div>`).join('')}</div>`
        : '<span class="cyan" style="font-size:15px">Todas las teclas que usa la app están asignadas.</span>'}
      <span class="note" style="margin-top:auto">Asígnalas en el juego (Opciones › Controles, preset ${esc(c.preset || '—')}). La app relee los controles sola al guardarlos.</span>
    </section>`;

  const E = p.eddn || { enabled: true, radius: 40 }; const est = ui.eddnSt; const L = v.live;
  const eddnCard = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Datos en vivo (EDDN)</span>
      <span class="soft" style="font-size:13px;line-height:1.35">Escucha lo que envían los comandantes con EDMC y otras herramientas: cambios en tus sistemas vigilados (Powerplay › Vigilados), materiales de colonización cerca (Colonización › En vivo) y carga prohibida. Recibe datos sin parar mientras la app está abierta.</span>
      ${setRow('eddn.enabled', 'Datos en vivo', E.enabled ? esc(liveStatusText(L)) : 'Desactivado: solo tu diario y Spansh', E.enabled)}
      ${E.enabled ? `<div class="kv" style="font-size:14px">
        <span class="eb" style="font-size:10px">Mensajes</span><span class="num">${est ? `${nf(est.perMin)} / min` : '—'}</span>
        <span class="eb" style="font-size:10px">Recibido</span><span class="num">${est ? `${nf(est.mb, 1)} MB en esta sesión` : '—'}</span>
        <span class="eb" style="font-size:10px">Vigilados</span><span class="num">${L ? L.watch.length : 0}</span>
      </div>` : ''}
      <span class="eb">Radio para los materiales de colonización</span>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">${[20, 40, 80, 150].map((r) => `<button type="button" class="tab small${Number(E.radius) === r ? ' on' : ''}" data-set="eddn.radius" data-val="${r}">${r} al</button>`).join('')}</div>
      <span class="eb">Avisos de EDDN en la cabecera</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">${[['mission', 'Misiones', 'Una misión caduca en menos de 1 hora'], ['bgs', 'Vigilados', 'Cambios en tus sistemas vigilados (Powerplay › Vigilados)'], ['colLive', 'Colonización', 'Una estación cercana repone lo que le falta a tu construcción'], ['trade', 'Comercio', 'Una parada de tu ruta de comercio ha empeorado'], ['wish', 'Lista de deseos', 'Se acaba de ver un módulo o una nave de tus builds'], ['carrier', 'Portanaves', 'Un portanaves que sigues cambia de sistema'], ['bartender', 'Bartenders', 'Un bartender cercano vende un material que te falta']].map(([k, t, tip]) => {
        const on = p.alerts[k] !== false;
        return `<button type="button" class="set-row${on ? ' on' : ''}" data-set="alerts.${k}" title="${tip}" style="min-height:40px;height:40px;padding:0 10px"><span class="va nowrap" style="font-size:14px">${t}</span><span class="sw${on ? ' on' : ''}"></span></button>`;
      }).join('')}</div>
    </section>`;
  const col = (x) => `<div class="set-col" style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">${x}</div>`;
  // QR de la tablet, grande y encima de todo; se cierra con un clic (lleva el PIN: no se queda a la vista)
  // tamaño del QR: un número entero de píxeles por módulo (sin escalar a fracciones, que los lectores no aguantan), y que quepa en la ventana
  const qrN = W && W.qr ? Number((W.qr.match(/viewBox="0 0 ([0-9]+)/) || [])[1]) || 41 : 41;
  const qrPx = Math.max(1, Math.floor(Math.max(180, Math.min(380, window.innerHeight - 260)) / qrN)) * qrN;
  const qrOverlay = !isWeb && ui.webQr && W && W.qr ? `<div class="web-qr-layer" data-webqr="0" style="position:fixed;inset:0;z-index:50;display:flex;overflow-y:auto;background:rgba(2,8,14,.82);cursor:pointer">
      <div class="pn card" style="display:flex;flex-direction:column;align-items:center;gap:14px;padding:26px 30px;max-width:560px;margin:auto">
        <span class="ti" style="font-size:18px">Conecta la tablet</span>
        <img class="web-qr" src="data:image/svg+xml;utf8,${encodeURIComponent(W.qr)}" alt="Código QR para abrir ED BUBBLE en la tablet" width="${qrPx}" height="${qrPx}" style="width:${qrPx}px;height:${qrPx}px;border-radius:6px;image-rendering:pixelated;flex:none">
        <span class="num cyan nowrap" style="font-size:15px">${esc((W.qrUrl || '').replace('http://', ''))}</span>
        <span class="soft" style="font-size:15px;line-height:1.4;text-align:center">Escanéalo con la cámara de la tablet o del móvil: abre ED BUBBLE en su navegador y entra sin escribir el PIN. Lleva el PIN dentro: no lo enseñes en un directo ni en capturas.</span>
        <span class="eb dim" style="font-size:11px">Clic para cerrar</span>
      </div>
    </div>` : '';
  return `${qrOverlay}<div style="display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,0.9fr);gap:12px;min-height:0;height:100%">${col(jump + about)}${col(screens + start)}${col(eddnCard + keys.replace('<section class="pn card" style="min-height:0;overflow:hidden">', '<section class="pn card" style="min-height:0;overflow:hidden;flex:1">'))}</div>`;
}

function render() {
  try { fit(); renderNow(); planetBgAttach(); } catch (e) {
    reportError(`render(${ui.section})`, e);
    const scr = $('screen'); ui.screenHtml = null;
    if (scr) scr.innerHTML = '<div class="empty" style="flex:1"><span style="font-size:16px">No se ha podido pintar esta pantalla (ver ed-bubble.log). Se reintenta con la próxima actualización.</span></div>';
    const a = $('hdr-alerts');
    if (a) a.innerHTML = `<span class="eb">Alertas</span><span class="alert danger" title="${esc(String(e && e.message))}">Error al pintar ${esc(ui.section)} · ver ed-bubble.log</span>`;
  }
}

function renderNow() {
  applySkin();
  const snap = ui.snap; if (!snap) return;
  const { state: s, view: v } = snap;
  // datos en vivo: lo nuevo se da por visto al salir de su pestaña
  const vw = ui.section === 'powerplay' && ui.ppTab === 'watch';
  const vl = ui.section === 'colonizacion' && ui.colAside === 'live' && ui.colMode !== 'plan';
  if (window.edbubble && window.edbubble.eddnSeen) {
    if (ui.wasWatch && !vw) window.edbubble.eddnSeen('bgs');
    if (ui.wasLive && !vl) window.edbubble.eddnSeen('col');
  }
  ui.wasWatch = vw; ui.wasLive = vl;
  const vwi = ui.section === 'equipo' && ui.eqTab === 'wish';
  const vfc = ui.section === 'carrier' && (ui.fcTab === 'others' || !(v.carrier && v.carrier.has));
  if (window.edbubble && window.edbubble.eddnSeen) {
    if (ui.wasWish && !vwi) window.edbubble.eddnSeen('mods');
    if (ui.wasFc && !vfc) { window.edbubble.eddnSeen('carrier'); window.edbubble.eddnSeen('bar'); }
  }
  ui.wasWish = vwi; ui.wasFc = vfc;
  const typing = document.activeElement && document.activeElement.tagName === 'INPUT' && !!document.activeElement.id;
  if (ui.autoJump && v.mode.key !== ui.lastModeKey && !typing) {
    if (!ui.pinned && ui.lastModeKey !== null && BUILT.has(v.mode.section) && v.mode.section !== ui.section && ui.section !== 'ajustes' && jumpAllowed(v.mode.key)) goSection(v.mode.section, true);
    ui.lastModeKey = v.mode.key;
  }
  // diagnóstico: qué veía la app al conceder un atraque
  if (s.docking.active && !ui.dockLogged) { ui.dockLogged = true; reportError('atraque', `plataforma ${s.docking.pad} · ${s.docking.stationType} · sección ${ui.section} · salto auto ${ui.autoJump ? 'sí' : 'no'} · modo ${v.mode.key}`); }
  if (!s.docking.active) ui.dockLogged = false;
  if (ui.finalDest && s.location.docked && s.location.station && siteName(s.location.station).toLowerCase() === siteName(ui.finalDest.station).toLowerCase()) ui.finalDest = null;
  renderHeader(s, v);
  renderRail(v);
  const typingId = typing ? document.activeElement.id : null;
  const sel = typing ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
  if (document.activeElement && (document.activeElement.id === 'skin-select' || document.activeElement.id === 'font-select' || document.activeElement.id === 'btn-select' || document.activeElement.id === 'layout-select')) return; // no cerrar el desplegable de skins mientras está abierto
  ui.fitUsed = {};
  const html = screenHtml(s, v);
  // Si ni el HTML ni el tamaño/aspecto de la ventana han cambiado desde el último pintado, se deja el DOM como está:
  // evita repintar, medir las listas otra vez y que se reinicien animaciones y scroll en cada actualización del juego.
  const layoutKey = [document.body.className, JSON.stringify(document.body.dataset), ui.stageW, ui.portrait, $('stage').style.height, document.fonts ? document.fonts.status : ''].join('|');
  if (html !== ui.screenHtml || layoutKey !== ui.screenLayoutKey) {
    $('screen').innerHTML = html;
    ui.screenHtml = html; ui.screenLayoutKey = layoutKey;
    fitScreen(s, v);
  }
  if (sel) { const el = $(typingId); if (el) { el.focus(); el.setSelectionRange(sel[0], sel[1]); } }
}

function screenHtml(s, v) {
  return ui.section === 'vuelo' ? screenVuelo(s, v) : ui.section === 'orbita' ? screenOrbita(s, v) : ui.section === 'mineria' ? screenMineria(s, v) : ui.section === 'apie' ? screenApie(s, v) : ui.section === 'navegacion' ? screenNavegacion(s, v) : ui.section === 'colonizacion' ? screenColonizacion(s, v) : ui.section === 'estacion' ? screenEstacion(s, v) : ui.section === 'powerplay' ? screenPowerplay(s, v) : ui.section === 'bgs' ? screenBgs(s, v) : ui.section === 'misiones' ? screenMisiones(s, v) : ui.section === 'ajustes' ? screenAjustes(s, v) : ui.section === 'controles' ? screenControles(s, v) : ui.section === 'equipo' ? screenEquipo(s, v) : ui.section === 'ingenieros' ? screenIngenieros(s, v) : ui.section === 'combate' ? screenCombate(s, v) : ui.section === 'exploracion' ? screenExploracion(s, v) : ui.section === 'exobiologia' ? screenExobiologia(s, v) : ui.section === 'comercio' ? screenComercio(s, v) : ui.section === 'srv' ? screenSrv(s, v) : ui.section === 'cmdr' ? screenCmdr(s, v) : ui.section === 'carrier' ? screenCarrier(s, v) : ui.section === 'camara' ? screenCamara(s, v) : ui.section === 'utilidades' ? screenUtilidades(s, v) : screenPuente(s, v);
}

/* ---------- Listas paginadas que llenan su panel ----------
 * Cada lista paginada pide su tamaño de página con fitN(clave, por defecto). Después de pintar se mide
 * cuánto sitio libre queda debajo de la lista en su panel y, si caben más filas, se repinta con más
 * (y con menos si el panel se desborda). Así la primera página enseña todo lo que cabe. */
ui.fit = {}; ui.fitUsed = {}; ui.fitSel = {};
function fitN(key, def, sel) {
  const n = ui.fit[key] || def;
  ui.fitUsed[key] = n;
  ui.fitSel[key] = sel || `[data-mpager="${key}"],[data-pager="${key}"]`;
  return n;
}
function fitScreen(s, v) {
  if (ui.fitBusy) return;
  ui.fitBusy = true;
  try {
    for (let i = 0; i < 3; i++) {
      if (!fitPass()) break;
      ui.fitUsed = {};
      ui.screenHtml = screenHtml(s, v);
      $('screen').innerHTML = ui.screenHtml;
    }
    eqFontFit();
  } catch (e) { /* medir nunca debe romper la pantalla */ } finally { ui.fitBusy = false; }
}
/** Equipo: letra lo más grande posible dentro de cada cuadro (zoom de la lista, sin cambiar las filas por página). */
function eqFontFit() {
  const lists = document.querySelectorAll('#screen .eq-fit .eq-list');
  for (const L of lists) {
    L.style.setProperty('--eqs', '1');
    const card = L.closest('.eq-fit'); if (!card) continue;
    const cs = getComputedStyle(card);
    const free = () => card.getBoundingClientRect().bottom - parseFloat(cs.paddingBottom || 0) - parseFloat(cs.borderBottomWidth || 0) - L.getBoundingClientRect().bottom;
    const fits = () => free() >= -0.5 && ![...L.querySelectorAll('.nowrap')].some((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width > e.getBoundingClientRect().width + 1; });
    if (!fits()) continue;
    let lo = 1; let hi = 1.9;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      L.style.setProperty('--eqs', String(mid));
      if (fits()) lo = mid; else hi = mid;
    }
    L.style.setProperty('--eqs', String(Math.floor(lo * 100) / 100));
  }
}
function fitPass() {
  const stage = $('stage');
  const k = stage ? stage.getBoundingClientRect().width / (ui.stageW || 1920) || 1 : 1;
  const R = (el) => { const r = el.getBoundingClientRect(); return { top: r.top / k, bottom: r.bottom / k, h: r.height / k }; };
  let changed = false;
  for (const [key, used] of Object.entries(ui.fitUsed)) {
    const P = document.querySelector(`#screen :is(${ui.fitSel[key]})`);
    if (!P) continue; // una sola página: ya cabe todo
    const card = P.closest('.card') || P.closest('section');
    if (!card) continue;
    const L = fitFindList(card, P, used, R);
    if (!L) continue; // página incompleta o lista no reconocible: se deja como está
    const gap = parseFloat(getComputedStyle(L.el).rowGap) || 0;
    const rowH = Math.max(...L.rows.map((r) => R(r).h));
    if (!(rowH > 4)) continue;
    // sitio libre debajo de la lista dentro del panel
    const cs = getComputedStyle(card);
    const inner = R(card).bottom - parseFloat(cs.paddingBottom || 0) - parseFloat(cs.borderBottomWidth || 0);
    const lb = R(L.el).bottom;
    let below = 0;
    for (let el = L.el; el && el !== card; el = el.parentElement) {
      const pg = parseFloat(getComputedStyle(el.parentElement).rowGap) || 0;
      for (let sib = el.nextElementSibling; sib; sib = sib.nextElementSibling) {
        const r = R(sib);
        if (r.h > 0 && r.top >= lb - 1) below += r.h + pg;
      }
    }
    const free = inner - lb - below;
    let n = used;
    // más filas si sobra sitio; menos solo si la propia lista se sale del panel (no por otro contenido)
    if (free >= rowH + gap) n = used + Math.floor((free + 1) / (rowH + gap));
    else if (lb > inner + 1) n = Math.max(1, used - Math.ceil((lb - inner) / (rowH + gap)));
    if (n !== used) { ui.fit[key] = n; changed = true; }
  }
  return changed;
}
/** La lista de una clave: el bloque más cercano a su paginador con exactamente `used` filas parecidas, una debajo de otra. */
function fitFindList(card, P, used, R) {
  const pr = R(P);
  let best = null; let bestD = Infinity;
  for (const el of card.querySelectorAll('*')) {
    if (el.children.length < Math.max(2, used) || el.children.length > used + 1 || el.contains(P) || P.contains(el)) continue;
    const kids = [...el.children];
    const sig = (c) => `${c.tagName}.${(c.classList[0] || '')}`;
    const count = {}; for (const c of kids) count[sig(c)] = (count[sig(c)] || 0) + 1;
    const [top, num] = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
    if (num !== used) continue;
    const rows = kids.filter((c) => sig(c) === top);
    let ok = true;
    for (let i = 1; i < rows.length && ok; i++) ok = R(rows[i]).top >= R(rows[i - 1]).bottom - 1;
    if (!ok) continue;
    const r = R(el);
    const d = pr.top >= r.bottom ? pr.top - r.bottom : r.top >= pr.bottom ? r.top - pr.bottom : 0;
    if (d < bestD) { bestD = d; best = { el, rows }; }
  }
  return best;
}

function fit() {
  const st = $('stage');
  const iw = window.innerWidth; const ih = window.innerHeight;
  // Orientación: automática (ventana más alta que ancha → vertical), o la que se elija en Ajustes
  const mode = (ui.prefs && ui.prefs.layoutMode) || 'auto';
  const portrait = mode === 'vertical' || (mode === 'auto' && ih > iw * 1.05);
  const W = portrait ? 1080 : 1920;
  if (ui.portrait !== portrait || ui.stageW !== W) {
    ui.portrait = portrait; ui.stageW = W; ui.railHtml = null; ui.fit = {}; ui.railOpen = null;
    document.documentElement.classList.toggle('portrait', portrait);
    st.style.width = `${W}px`;
  }
  // En la tablet el escenario crece en alto hasta su proporción (16:10, 4:3…) para no dejar bandas negras; en vertical siempre
  const H = portrait ? Math.round(Math.min(2400, Math.max(1500, (W * ih) / Math.max(1, iw))))
    : window.edbubble && window.edbubble.isWeb ? Math.round(Math.min(1440, Math.max(1080, (1920 * ih) / Math.max(1, iw)))) : 1080;
  st.style.height = `${H}px`;
  const k = Math.min(iw / W, ih / H);
  st.style.transform = `scale(${k})`;
  st.style.left = `${Math.round((iw - W * k) / 2)}px`;
  st.style.top = `${Math.round((ih - H * k) / 2)}px`;
}

/* Cuadro de información al pasar el ratón por un botón desactivado (usa su title) */
(function disabledTip() {
  const tip = document.createElement('div'); tip.id = 'tip'; tip.className = 'tipbox'; document.body.appendChild(tip);
  let cur = null;
  const hide = () => { if (cur && cur.dataset.tipTitle != null && !cur.title) cur.title = cur.dataset.tipTitle; cur = null; tip.style.display = 'none'; };
  document.addEventListener('mousemove', (ev) => {
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    const b = el && el.closest('button:disabled[title], button:disabled[data-tip-title]');
    if (!b) { if (cur) hide(); return; }
    if (b !== cur) {
      hide(); cur = b;
      if (b.title) { b.dataset.tipTitle = b.title; b.removeAttribute('title'); } // sin el globo del sistema
      tip.textContent = b.dataset.tipTitle; tip.style.display = 'block';
    }
    const k = document.getElementById('stage') ? document.getElementById('stage').getBoundingClientRect().width / (ui.stageW || 1920) : 1;
    const w = tip.offsetWidth * k; const h = tip.offsetHeight * k;
    tip.style.transform = `scale(${k})`; tip.style.transformOrigin = '0 0';
    tip.style.left = `${Math.min(window.innerWidth - w - 8, ev.clientX + 14)}px`;
    tip.style.top = `${ev.clientY + 18 + h > window.innerHeight ? ev.clientY - h - 10 : ev.clientY + 18}px`;
  });
  document.addEventListener('mouseleave', hide);
})();

/* Pulsación larga (2 s) en un botón de página: la fija hasta que pinchas en otra o vuelves a mantenerla pulsada */
const PIN_HOLD_MS = 2000;
function holdEnd() { if (ui.hold) { clearTimeout(ui.hold.timer); ui.hold = null; } $('rail').querySelectorAll('.nv.holding').forEach((b) => b.classList.remove('holding')); }
$('rail').addEventListener('pointerdown', (ev) => {
  const b = ev.target.closest('button[data-sec]');
  if (!b || b.disabled || ev.button > 0) return;
  holdEnd(); ui.holdFired = null;
  const sec = b.dataset.sec;
  ui.hold = { sec, timer: setTimeout(() => {
    holdEnd(); ui.holdFired = sec;
    if (ui.pinned === sec) ui.pinned = null;
    else { ui.pinned = sec; goSection(sec); }
    ui.railOpen = null;
    render();
  }, PIN_HOLD_MS) };
  b.classList.add('holding');
});
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('rail').addEventListener(t, () => { if (ui.hold) holdEnd(); });
$('rail').addEventListener('contextmenu', (ev) => ev.preventDefault());
$('rail').addEventListener('click', (ev) => {
  const gb = ev.target.closest('button[data-grp]'); // menú vertical: abre o cierra un grupo
  if (gb) { ui.railOpen = ui.railOpen === gb.dataset.grp ? null : gb.dataset.grp; render(); return; }
  const b = ev.target.closest('button[data-sec]');
  if (!b || b.disabled) return;
  if (ui.holdFired) { ui.holdFired = null; return; } // el clic que cierra la pulsación larga
  if (ui.pinned && ui.pinned !== b.dataset.sec) ui.pinned = null; // pinchar en otra página la suelta
  ui.railOpen = null;
  goSection(b.dataset.sec); render();
});
document.addEventListener('click', (ev) => {
  if (ui.railOpen && ev.target.isConnected && !ev.target.closest('#rail')) { ui.railOpen = null; render(); } // menú vertical: tocar fuera cierra el desplegable
  if (ev.target.closest('#autojump')) { if (ui.pinned) { ui.pinned = null; render(); } else setPref('autoJump', !ui.autoJump); }
  if (ev.target.closest('#hdr-settings')) { goSection(ui.section === 'ajustes' ? (ui.prevSection || 'puente') : 'ajustes'); render(); }
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && (ui.eqMenu || ui.eqBuy)) { ui.eqMenu = null; ui.eqBuy = null; render(); } });
// Buscador: sugerencias de Spansh mientras se escribe (con pausa de 300 ms)
let searchTimer = null;
document.addEventListener('change', (ev) => {
  if (ev.target && ev.target.id === 'skin-select') { const v = ev.target.value; ev.target.blur(); setPref('skin', v); }
  if (ev.target && ev.target.id === 'font-select') { const v = ev.target.value; ev.target.blur(); setPref('skinFont', v); }
  if (ev.target && ev.target.id === 'btn-select') { const v = ev.target.value; ev.target.blur(); setPref('skinBtn', v); }
  if (ev.target && ev.target.id === 'layout-select') { const v = ev.target.value; ev.target.blur(); setPref('layoutMode', v); }
});
document.addEventListener('input', (ev) => {
  if (ev.target.id === 'coord-input') { ui.coordText = ev.target.value; return; }
  if (ev.target.id === 'link-name' && ui.linkEdit) { ui.linkEdit.name = ev.target.value; return; }
  if (ev.target.id === 'link-target' && ui.linkEdit) { ui.linkEdit.target = ev.target.value; return; }
  if (ev.target.id === 'calc-a' || ev.target.id === 'calc-b') { ui.calc = ui.calc || {}; ui.calc[ev.target.id.slice(-1)] = ev.target.value; return; }
  if (ev.target.id === 'tr-buy') { ui.trBuy.q = ev.target.value; render(); return; }
  if (ev.target.id === 'fc-follow') { ui.fcFollowText = ev.target.value.toUpperCase(); render(); return; }
  if (ev.target.id === 'nr-dest') {
    ui.nrDest = ev.target.value; clearTimeout(searchTimer);
    const q = ui.nrDest.trim();
    if (q.length < 3) { ui.nrSug = []; render(); return; }
    searchTimer = setTimeout(async () => { const r = await window.edbubble.suggest(q); if (ui.nrDest.trim() !== q) return; ui.nrSug = r.ok ? r.results : []; render(); }, 300);
    return;
  }
  if (ev.target.id !== 'nav-search') return;
  ui.search.q = ev.target.value;
  clearTimeout(searchTimer);
  const q = ui.search.q.trim();
  if (q.length < 3) { ui.search.seq += 1; ui.search.results = []; ui.search.loading = false; ui.search.error = null; render(); return; }
  ui.search.loading = true;
  searchTimer = setTimeout(async () => {
    const seq = ++ui.search.seq;
    const r = await window.edbubble.suggest(q);
    if (seq !== ui.search.seq) return; // llegó otra búsqueda después
    ui.search.loading = false;
    ui.extOk = r.ok;
    ui.search.error = r.ok ? null : `Spansh no responde (${r.error})`;
    ui.search.results = r.ok ? r.results : [];
    render();
  }, 300);
});
document.addEventListener('keydown', (ev) => {
  if (ev.target.id === 'coord-input' && ev.key === 'Enter') { coordAction('set'); return; }
  if ((ev.target.id === 'calc-a' || ev.target.id === 'calc-b') && ev.key === 'Enter' && ui.snap) { calcDistance(ui.snap.state); return; }
  if (ev.target.id === 'tr-buy' && ev.key === 'Enter') { const c = commodityMatches(ui.trBuy.q, 8).find((x) => !ui.trBuy.sels.some((y) => y.key === x.key)); if (c) { buyAdd(c); render(); } return; }
  if (ev.target.id === 'nr-dest' && ev.key === 'Enter') { neutronPlot((ui.nrDest || '').trim()); return; }
  if (ev.target.id === 'nav-search' && ev.key === 'Enter') {
    const q = ui.search.q.trim();
    const exact = ui.search.results.find((r) => r.name.toLowerCase() === q.toLowerCase());
    if (exact || ui.search.results[0]) selectSystem((exact || ui.search.results[0]).name);
    else if (q.length >= 3) selectSystem(q);
  }
});

async function selectSystem(name) {
  ui.sel = { name, loading: true };
  ui.navTab = 'system'; ui.sysTab = 'stations'; ui.sysPage = 0; ui.sysKinds = []; ui.sysLarge = false;
  render();
  const r = await window.edbubble.system(name);
  if (!ui.sel || ui.sel.name !== name) return;
  ui.extOk = r.ok;
  ui.sel = r.ok ? { name: (r.system && r.system.name) || name, system: r.system } : { name, error: `Spansh no responde (${r.error})` };
  render();
}

// Las acciones responden al pulsar (pointerdown), no al soltar: la pantalla se
// repinta varias veces por segundo en vuelo y un clic normal podría perderse.
document.addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0) return;
  const b = ev.target.closest('button[data-act]');
  if (b && !b.disabled) { ev.preventDefault(); runAction(b.dataset.act); return; }
  const pk = ev.target.closest('button[data-pick]');
  if (pk) { ev.preventDefault(); const r = ui.search.results[Number(pk.dataset.pick)]; if (r) selectSystem(r.name); return; }
  const nt = ev.target.closest('button[data-navtab]');
  if (nt) { ev.preventDefault(); ui.navTab = nt.dataset.navtab; render(); return; }
  const st = ev.target.closest('button[data-systab]');
  if (st) { ev.preventDefault(); ui.sysTab = st.dataset.systab; ui.sysPage = 0; render(); return; }
  const kf = ev.target.closest('button[data-kind]');
  if (kf) {
    ev.preventDefault();
    const k = kf.dataset.kind;
    const here = kf.dataset.kscope === 'here';
    const K = here ? 'hereKinds' : 'sysKinds'; const Lk = here ? 'hereLarge' : 'sysLarge';
    if (k === '') { ui[K] = []; ui[Lk] = false; } else if (k === 'L') ui[Lk] = !ui[Lk];
    else ui[K] = ui[K].includes(k) ? ui[K].filter((x) => x !== k) : [...ui[K], k];
    ui[here ? 'herePage' : 'sysPage'] = 0; render(); return;
  }
  const sp = ev.target.closest('button[data-pager="sys"]');
  if (sp && !sp.disabled) { ev.preventDefault(); ui.sysPage = Math.max(0, ui.sysPage + Number(sp.dataset.d)); render(); return; }
  const pc = ev.target.closest('button[data-plotcancel]');
  if (pc) { ev.preventDefault(); window.edbubble.plotCancel(); return; }
  const pl = ev.target.closest('button[data-plot]');
  if (pl && !pl.disabled && ui.sel) {
    ev.preventDefault();
    const y = ui.sel.system; const here = ui.snap && ui.snap.state.location.starPos;
    const d = y ? (y.distance != null ? y.distance : distTo(here, y.pos)) : 0;
    window.edbubble.plot(ui.sel.name, d || 0);
    return;
  }
  const cmS = ev.target.closest('button[data-cmdrstat], button[data-cmdrstatgo]');
  if (cmS) { const n = (v0) => ((ui.snap && ui.snap.view.cmdr.stats.length) || 1); if (cmS.dataset.cmdrstatgo != null) ui.cmdrStat = Number(cmS.dataset.cmdrstatgo); else ui.cmdrStat = ((ui.cmdrStat || 0) + Number(cmS.dataset.cmdrstat) + n()) % n(); render(); return; }
  const ut = ev.target.closest('button[data-linkid], button[data-linkact], button[data-linkkind], button[data-linkmove], button[data-calctab], button[data-calcgo], button[data-calccargo], button[data-calctrip], button[data-stlink]');
  if (ut && !ut.disabled) { utilClick(ut); return; }
  const srvT = ev.target.closest('button[data-srvto]');
  if (srvT) { ui.srvTo = srvT.dataset.srvto; render(); return; }
  const bgB = ev.target.closest('button[data-bgs]');
  if (bgB && !bgB.disabled) { ev.preventDefault(); bgsClick(bgB); return; }
  const ppT = ev.target.closest('button[data-pptab], button[data-ppact]');
  if (ppT) { if (ppT.dataset.pptab) ui.ppTab = ppT.dataset.pptab; else ui.ppActKind = ppT.dataset.ppact; render(); return; }
  const pt = ev.target.closest('button[data-pptrack]');
  if (pt) { ev.preventDefault(); window.edbubble.ppTrack(pt.dataset.pptrack || null); return; }
  const hp = ev.target.closest('button[data-pager="here"], button[data-pager="bio"]');
  if (hp && !hp.disabled) { ev.preventDefault(); const k = hp.dataset.pager === 'here' ? 'herePage' : 'bioPage'; ui[k] = Math.max(0, ui[k] + Number(hp.dataset.d)); render(); return; }
  if (ui.eqMenu && !ev.target.closest('.eqmenu')) ui.eqMenu = null; // tocar fuera cierra el menú del módulo
  const eqCl = ev.target.closest('[data-eqclose]');
  if (eqCl && (eqCl.dataset.eqclose === 'x' || ev.target === eqCl)) { ev.preventDefault(); ui.eqBuy = null; render(); return; }
  const buyPk = ev.target.closest('[data-buypick]');
  if (buyPk) { ev.preventDefault(); ui.buyPick = buyPk.dataset.buypick; render(); return; }
  const eqAct = ev.target.closest('[data-eqact]');
  if (eqAct) {
    ev.preventDefault(); const M = ui.eqMenu; ui.eqMenu = null;
    if (M && eqAct.dataset.eqact === 'buy') { ui.eqBuy = { slot: M.slot, item: M.item }; ui.buyPick = null; ui.bd_buy = 0; render(); return; }
    if (M && M.key) {
      const key = M.key; const who = String(M.name || '').toLowerCase();
      const E = (ui.snap && ui.snap.view && ui.snap.view.engineers) || { ship: [], modules: {} };
      const cat = Object.keys(E.modules || {}).find((c) => E.modules[c].some((x) => x.key === key)) || null;
      const eng = who ? (E.ship || []).find((e) => e.name.toLowerCase() === who && e.mods.some((m) => m.key === key)) : null;
      ui.engKind = 'ship'; ui.engCat = cat; ui.engModule = key; ui.engPage = 0; ui.engBp = null; ui.engExp = false;
      ui.engOpen = eng ? eng.slug : null; ui.engRecipe = key;
      goSection('ingenieros');
    }
    render(); return;
  }
  const eqRow = ev.target.closest('[data-eqitem]');
  if (eqRow) {
    ev.preventDefault();
    const st = $('stage').getBoundingClientRect(); const k = st.width / (ui.stageW || 1920) || 1; const r = eqRow.getBoundingClientRect();
    const W = st.width / k; const H = st.height / k;
    ui.eqMenu = { slot: eqRow.dataset.eqslot, item: eqRow.dataset.eqitem, key: eqRow.dataset.engmod || '', name: eqRow.dataset.engname || '', x: Math.max(8, Math.min(W - 284, (ev.clientX - st.left) / k - 40)), y: Math.max(8, Math.min(H - 150, (r.bottom - st.top) / k + 4)) };
    render(); return;
  }
  const recBtn = ev.target.closest('[data-engrecipe], [data-engbp], [data-engexp]');
  if (recBtn) {
    ev.preventDefault(); const d = recBtn.dataset;
    if (d.engrecipe != null) { ui.engRecipe = d.engrecipe || null; ui.engBp = null; ui.engExp = false; }
    else if (d.engbp != null) { ui.engBp = d.engbp; ui.engExp = false; }
    else { ui.engExp = true; ui.engExpPage = 0; }
    render(); return;
  }
  const engBtn = ev.target.closest('[data-engkind], [data-engcat], [data-engmodule], [data-engopen]');
  if (engBtn) {
    ev.preventDefault(); const d = engBtn.dataset;
    if (d.engkind != null) { ui.engKind = d.engkind; ui.engPage = 0; ui.engOpen = null; ui.engModule = null; ui.engRecipe = null; }
    else if (d.engcat != null) { ui.engCat = d.engcat || null; ui.engModule = null; ui.engPage = 0; }
    else if (d.engmodule != null) { ui.engModule = ui.engModule === d.engmodule ? null : d.engmodule; ui.engPage = 0; ui.engOpen = null; ui.engRecipe = ui.engModule; ui.engBp = null; ui.engExp = false; }
    else { ui.engOpen = d.engopen; ui.engRecipe = ui.engModule || null; ui.engBp = null; ui.engExp = false; }
    render(); return;
  }
  const modOpenBtn = ev.target.closest('[data-modopen]');
  if (modOpenBtn) { ev.preventDefault(); ui.modOpen = modOpenBtn.dataset.modopen || null; render(); return; }
  const modTgt = ev.target.closest('[data-modtarget]');
  if (modTgt) { ev.preventDefault(); ui.modTarget = modTgt.dataset.modtarget; ui.lockSrc = 'mods'; ui.modPage = 0; ui.modOpen = null; render(); return; }
  const lockTabBtn = ev.target.closest('button[data-locktab], button[data-locksrc]');
  if (lockTabBtn) { ev.preventDefault(); if (lockTabBtn.dataset.locktab) ui.lockTab = lockTabBtn.dataset.locktab; else ui.lockSrc = lockTabBtn.dataset.locksrc; ui.lockPage = 0; render(); return; }
  const miB = ev.target.closest('button[data-mi], button[data-mipg], button[data-mipick]');
  if (miB && !miB.disabled) {
    ev.preventDefault();
    if (miB.dataset.mi) { const [k, val] = miB.dataset.mi.split(':'); ui[k === 'type' ? 'miType' : k === 'rew' ? 'miRew' : 'miSort'] = val; ui.miPage = 0; }
    else if (miB.dataset.mipg) ui.miPage = Math.max(0, (ui.miPage || 0) + Number(miB.dataset.mipg));
    else ui.miPick = ui.miPick === miB.dataset.mipick ? null : miB.dataset.mipick;
    render(); return;
  }
  const cbBtn = ev.target.closest('button[data-cbtab], button[data-cbpg]');
  if (cbBtn && !cbBtn.disabled) {
    ev.preventDefault();
    if (cbBtn.dataset.cbtab) ui.cbTab = cbBtn.dataset.cbtab;
    else { const k = `cb_${cbBtn.dataset.cbpg}`; ui[k] = Math.max(0, (ui[k] || 0) + Number(cbBtn.dataset.d)); }
    render(); return;
  }
  const minTabBtn = ev.target.closest('button[data-minetab]');
  if (minTabBtn) { ev.preventDefault(); ui.mineTab = minTabBtn.dataset.minetab; render(); return; }
  const trB = ev.target.closest('[data-trtab], [data-trwhere], [data-trwhereclose], [data-trmerits], [data-trroute], [data-trrouteclear], [data-trside], [data-trbuypick], [data-trbuydel], [data-trbuyclear], [data-trbuyf]');
  if (trB && !trB.disabled) {
    ev.preventDefault(); const d = trB.dataset;
    if (d.trtab) { ui.trTab = d.trtab; ui.trPage = 0; render(); return; }
    if (d.trwhere) { tradeWhere(d.trwhere, d.trname, Number(d.trmin) || 1, false); return; }
    if (d.trwhereclose) { ui.trWhere = null; render(); return; }
    if (d.trmerits && ui.trWhere) { const W = ui.trWhere; const c = ((ui.snap && ui.snap.view.trade.cargo) || []).find((x) => x.key === W.key); const min = d.trmerits === '1' ? Math.round((c && c.paid ? c.paid : W.min) * 1.4) : (c && c.sell) || W.min; tradeWhere(W.key, W.name, min, d.trmerits === '1'); return; }
    if (d.trside) { ui.trSide = d.trside; ui.trWhere = null; render(); return; }
    if (d.trbuypick) { buyAdd((ui.comList || []).find((x) => x.key === d.trbuypick)); render(); return; }
    if (d.trbuydel) { ui.trBuy.sels = ui.trBuy.sels.filter((x) => x.key !== d.trbuydel); ui.trBuy.res = null; ui.trBuyPage = 0; render(); return; }
    if (d.trbuyclear) { ui.trBuy.sels = []; ui.trBuy.q = ''; ui.trBuy.res = null; ui.trBuyPage = 0; render(); return; }
    if (d.trbuyf) { const B = ui.trBuy; if (d.trbuyf === 'large') { const s0 = ui.snap && ui.snap.state; B.large = !(B.large != null ? B.large : LARGE_SHIPS.has(String((s0 && s0.ship.type) || '').toLowerCase())); } else B[d.trbuyf] = !B[d.trbuyf]; ui.trBuyPage = 0; render(); return; }
    if (d.trroute) { tradeRoutePlot(); return; }
    if (d.trrouteclear) { window.edbubble.tradeRouteClear(); ui.trRoute = null; return; }
  }
  const xBtn = ev.target.closest('[data-xtab], [data-nrplot], [data-nrpick], [data-nrreplot], [data-nrclear]');
  if (xBtn && !xBtn.disabled) {
    ev.preventDefault(); const d = xBtn.dataset;
    if (d.xtab) { ui.xTab = d.xtab; ui.xBodyPage = 0; render(); return; }
    if (d.nrpick) { ui.nrDest = d.nrpick; ui.nrSug = []; neutronPlot(d.nrpick); return; }
    if (d.nrplot) { neutronPlot((ui.nrDest || '').trim()); return; }
    if (d.nrreplot) { const N = ui.snap && ui.snap.view.neutron; if (N) neutronPlot(N.to); return; }
    if (d.nrclear) { window.edbubble.neutronClear(); ui.nr = null; return; }
  }
  const minPgBtn = ev.target.closest('button[data-mpager]');
  if (minPgBtn && !minPgBtn.disabled) { ev.preventDefault(); const k = { sites: 'sitesPage', prosp: 'prospPage', lock: 'lockPage', mod: 'modPage', eng: 'engPage', plan: 'planPage', eqship: 'eqShipPage', eqgrp: 'eqGrpPage', engexp: 'engExpPage', xbody: 'xBodyPage', xcarto: 'xCartoPage', xbio: 'xBioPage', xnr: 'xNrPage', exobody: 'exoBodyPage', exoknown: 'exoKnownPage', exosys: 'exoSysPage', trade: 'trPage', trwhere: 'trWherePage', trroute: 'trRoutePage', trbuy: 'trBuyPage', ppmine: 'ppMinePage', cmdrfleet: 'cmdrFleetPage', fclog: 'fcLogPage', links: 'linkPage', keys: 'keysPage', watch: 'watchPage', watchlog: 'watchLogPage', bgssys: 'bgsPage', bgsfac: 'bgsFacPage', live: 'livePage', fcfol: 'fcFolPage', fcbar: 'fcBarPage', exonear: 'exoNearPage' }[minPgBtn.dataset.mpager];
    if (!k && /^eq(core|hard|opt)$/.test(minPgBtn.dataset.mpager)) { const kk = minPgBtn.dataset.mpager.slice(2); ui.eqPages[kk] = Math.max(0, (ui.eqPages[kk] || 0) + Number(minPgBtn.dataset.d)); render(); return; } ui[k] = Math.max(0, ui[k] + Number(minPgBtn.dataset.d)); render(); return; }
  const rigBtn = ev.target.closest('button[data-rig]');
  if (rigBtn && !rigBtn.disabled) {
    ev.preventDefault();
    window.edbubble.rig(rigBtn.dataset.rig); return;
  }
  const rigMinBtn = ev.target.closest('button[data-rigmin]');
  if (rigMinBtn) { ev.preventDefault(); setPref('rigMin', Math.max(30, Math.min(200, (ui.prefs.rigMin || 75) + Number(rigMinBtn.dataset.rigmin)))); return; }
  const mz = ev.target.closest('[data-minezone]');
  if (mz) { ev.preventDefault(); const z = Number(mz.dataset.minezone); ui.mineZone = !z || ui.mineZone === z ? null : z; ui.sitesPage = 0; render(); return; }
  const skullBtn = ev.target.closest('button[data-skull]');
  if (skullBtn) { ev.preventDefault(); skullAction(skullBtn.dataset.skull); return; }
  const spot = ev.target.closest('button[data-spot]');
  if (spot) { ev.preventDefault(); ui.coordText = spot.dataset.spot.replace(',', ', '); coordAction('set'); return; }
  const npk = ev.target.closest('[data-navpick]');
  if (npk) { ev.preventDefault(); ui.navPick = npk.dataset.navpick; render(); return; }
  const co = ev.target.closest('button[data-coord]');
  if (co) { ev.preventDefault(); coordAction(co.dataset.coord); return; }
  const am = ev.target.closest('[data-alertmore]');
  if (am) { ev.preventDefault(); ui.alertPop = !ui.alertPop; renderAlertPop(); return; }
  if (ui.alertPop && !ev.target.closest('#alert-pop')) { ui.alertPop = false; renderAlertPop(); }
  const go = ev.target.closest('[data-goto]');
  if (go) {
    ev.preventDefault();
    if (go.dataset.gotab && go.dataset.goto === 'powerplay') ui.ppTab = go.dataset.gotab;
    if (go.dataset.gotab && go.dataset.goto === 'colonizacion') { ui.colAside = go.dataset.gotab; ui.colMode = 'obras'; }
    if (go.dataset.gotab && go.dataset.goto === 'equipo') ui.eqTab = go.dataset.gotab;
    if (go.dataset.gotab && go.dataset.goto === 'carrier') ui.fcTab = go.dataset.gotab;
    goSection(go.dataset.goto); render(); return;
  }
  const mt = ev.target.closest('[data-mat]');
  if (mt) { ev.preventDefault(); ui.colSel = mt.dataset.mat; ui.colAside = 'buy'; ui.mk.page = 0; ui.mk.pick = null; render(); return; }
  const bdB = ev.target.closest('button[data-bdpg], button[data-buildsel], button[data-buildstep], button[data-wishsel], button[data-bdelask], button[data-bdelno], button[data-bdel], button[data-buydist], button[data-buysort], button[data-buylarge], button[data-bimport], button[data-shipexp]');
  if (bdB && !bdB.disabled) {
    ev.preventDefault(); const d = bdB.dataset;
    if (d.bdpg) { const k = `bd_${d.bdpg}`; ui[k] = Math.max(0, (ui[k] || 0) + Number(d.d)); }
    else if (d.buildsel) { ui.buildSel = d.buildsel; ui.buildDel = null; ui.wishSel = null; ui.bd_bmods = 0; ui.bd_wish = 0; }
    else if (d.buildstep) { const L = ui.builds || []; const i = Math.max(0, Math.min(L.length - 1, L.indexOf(buildSel()) + Number(d.buildstep))); ui.buildSel = L[i] ? L[i].id : null; ui.wishSel = null; ui.bd_wish = 0; }
    else if (d.wishsel) { ui.wishSel = Number(d.wishsel); ui.bd_buy = 0; }
    else if (d.bdelask) ui.buildDel = d.bdelask;
    else if (d.bdelno) ui.buildDel = null;
    else if (d.bdel) { const id = d.bdel; ui.builds = (ui.builds || []).filter((b) => b.id !== id); ui.buildDel = null; ui.buildSel = null; if (window.edbubble.buildDelete) window.edbubble.buildDelete(id); }
    else if (d.buydist) { ui.buyDist = Number(d.buydist); ui.bd_buy = 0; }
    else if (d.buysort) { ui.buySort = d.buysort; ui.bd_buy = 0; }
    else if (d.buylarge) { ui.buyLarge = !ui.buyLarge; ui.bd_buy = 0; }
    else if (d.bimport) {
      ui.eqMsg = { ok: true, text: 'Leyendo el portapapeles…' };
      window.edbubble.buildImport().then((r) => {
        if (r && r.ok) { ui.builds = [r.build, ...(ui.builds || [])]; ui.buildSel = r.build.id; ui.wishSel = null; ui.bd_builds = 0; ui.eqTab = 'wish'; ui.eqMsg = { ok: true, text: `Build importada: ${r.build.shipName}${r.build.name ? ` «${r.build.name}»` : ''} · ${(r.build.wish || []).length} cambios respecto a tu nave` }; }
        else ui.eqMsg = { ok: false, text: (r && r.error) || 'No se pudo importar.' };
        render();
      });
    } else if (d.shipexp) {
      window.edbubble.shipExport(d.shipexp).then((r) => { ui.eqMsg = r && r.ok ? { ok: true, text: r.copied ? 'SLEF copiado: pégalo en Inara, EDSY o Coriolis.' : `Abierto en ${d.shipexp === 'edsy' ? 'EDSY' : 'Coriolis'}, en tu navegador.` } : { ok: false, text: (r && r.error) || 'No se pudo exportar.' }; render(); });
    }
    render(); return;
  }
  const eqBtn = ev.target.closest('[data-eqtab], [data-eqship], [data-eqcat], [data-eqgrp]');
  if (eqBtn) {
    ev.preventDefault(); const d = eqBtn.dataset;
    if (d.eqtab) { ui.eqTab = d.eqtab; ui.eqMsg = null; ui.eqMenu = null; ui.eqBuy = null; }
    else if (d.eqship) ui.eqShip = d.eqship;
    else if (d.eqcat) { ui.eqCat = d.eqcat; ui.eqGrpPage = 0; ui.eqGrp = null; }
    else ui.eqGrp = d.eqgrp;
    render(); return;
  }
  const planBtn = ev.target.closest('[data-colmode], [data-planloc], [data-plansel]');
  if (planBtn) {
    ev.preventDefault(); const d = planBtn.dataset;
    if (d.colmode) ui.colMode = d.colmode;
    else if (d.planloc) { ui.planLoc = d.planloc; ui.planPage = 0; }
    else ui.planSel = d.plansel;
    render(); return;
  }
  const fct = ev.target.closest('button[data-fctab]');
  if (fct) { ev.preventDefault(); ui.fcTab = fct.dataset.fctab; render(); return; }
  const fcf = ev.target.closest('button[data-fcfollow], button[data-fcfollowadd]');
  if (fcf && !fcf.disabled) {
    ev.preventDefault();
    if (fcf.dataset.fcfollowadd) { window.edbubble.eddnFollow(ui.fcFollowText, true); ui.fcFollowText = ''; } else window.edbubble.eddnFollow(fcf.dataset.fcfollow, fcf.dataset.on === '1');
    return;
  }
  const exr = ev.target.closest('button[data-exoright]');
  if (exr) { ev.preventDefault(); ui.exoRight = exr.dataset.exoright; ui.exoNearPage = 0; render(); return; }
  const ca = ev.target.closest('button[data-colaside]');
  if (ca) { ev.preventDefault(); ui.colAside = ca.dataset.colaside; render(); return; }
  const wa = ev.target.closest('button[data-watchadd], button[data-watchdel]');
  if (wa) { ev.preventDefault(); const add = wa.dataset.watchadd != null; const n = add ? wa.dataset.watchadd : wa.dataset.watchdel; if (add) ui.watchSel = n; window.edbubble.eddnWatch(n, add); return; }
  const ws = ev.target.closest('button[data-watchsel]');
  if (ws) { ev.preventDefault(); ui.watchSel = ws.dataset.watchsel; ui.watchLogPage = 0; render(); return; }
  const lo = ev.target.closest('button[data-liveonly]');
  if (lo) { ev.preventDefault(); ui.liveOnly = lo.dataset.liveonly === '1'; ui.livePage = 0; ui.livePick = null; render(); return; }
  const lp = ev.target.closest('button[data-livepick]');
  if (lp) { ev.preventDefault(); ui.livePick = Number(lp.dataset.livepick); render(); return; }
  const lpl = ev.target.closest('button[data-liveplot]');
  if (lpl && !lpl.disabled) {
    ev.preventDefault();
    const o = ui.liveList[Number(lpl.dataset.liveplot)];
    if (o) { ui.finalDest = { station: o.station, system: o.system, commodity: o.name, supply: o.stock, price: o.buy, label: 'Colonización', icon: o.carrier ? 'carrier' : null }; window.edbubble.plot(o.system, o.dist || 0); }
    return;
  }
  const mf = ev.target.closest('button[data-mkf]');
  if (mf) {
    ev.preventDefault();
    const k = mf.dataset.mkf;
    if (k === 'large') ui.mkFilter.large = !(ui.mkFilter.large != null ? ui.mkFilter.large : LARGE_SHIPS.has(String(ui.snap.state.ship.type || '').toLowerCase()));
    else ui.mkFilter[k] = !ui.mkFilter[k];
    ui.mk.page = 0; ui.mk.pick = null; render(); return;
  }
  const mp = ev.target.closest('button[data-mkpick]');
  if (mp) { ev.preventDefault(); ui.mk.pick = Number(mp.dataset.mkpick); render(); return; }
  const mpg = ev.target.closest('button[data-pager="mk"]');
  if (mpg && !mpg.disabled) { ev.preventDefault(); ui.mk.page = Math.max(0, ui.mk.page + Number(mpg.dataset.d)); ui.mk.pick = null; render(); return; }
  const dpl = ev.target.closest('button[data-depotplot]');
  if (dpl && !dpl.disabled) {
    ev.preventDefault();
    const d = ui.snap && ui.snap.view.col.depots.find((x) => x.marketId === ui.colDepot);
    if (d && d.system) {
      ui.finalDest = { station: d.name, system: clean(d.system), label: 'Construcción' };
      window.edbubble.plot(clean(d.system), 0);
    }
    return;
  }
  const tpl = ev.target.closest('button[data-trplot]');
  if (tpl && !tpl.disabled) {
    ev.preventDefault();
    const d = tpl.dataset; const num = (x) => (x != null && x !== '' ? Number(x) : null);
    ui.finalDest = { station: d.st || null, system: d.sys, ls: num(d.ls), pad: d.pad || null, commodity: d.comm || null, action: d.action || (d.comm ? 'Comprar' : null), price: num(d.price), supply: num(d.supply), label: d.label || 'Comercio' };
    window.edbubble.plot(d.sys, num(d.dist) || 0);
    return;
  }
  const mpl = ev.target.closest('button[data-mkplot]');
  if (mpl && !mpl.disabled) {
    ev.preventDefault();
    const f = ui.mkFilter;
    const list = ui.mkShown || ui.mk.list.filter((m) => (f.surface || !m.planetary) && (f.carriers || !m.carrier));
    const pick = list[ui.mk.pick];
    if (pick) {
      const res = ui.snap.view.col.depots.flatMap((d) => d.resources).find((r) => r.key === ui.colSel);
      ui.finalDest = { station: pick.station, system: pick.system, ls: pick.ls, pad: pick.pad, icon: pick.icon, label: pick.label, commodity: res ? res.name : null, supply: pick.supply, price: pick.price };
      window.edbubble.plot(pick.system, pick.distance || 0);
    }
    return;
  }
  const fc = ev.target.closest('button[data-finalclear]');
  if (fc) { ev.preventDefault(); ui.finalDest = null; render(); return; }
  const dp = ev.target.closest('button[data-depot]');
  if (dp) { ev.preventDefault(); ui.colDepot = dp.dataset.depot; ui.colPage = 0; render(); return; }
  const cpg = ev.target.closest('button[data-pager="col"]');
  if (cpg && !cpg.disabled) { ev.preventDefault(); ui.colPage = Math.max(0, ui.colPage + Number(cpg.dataset.d)); render(); return; }
  const np = ev.target.closest('button[data-pager="nav"]');
  if (np && !np.disabled) { ev.preventDefault(); ui.navPage = Math.max(0, (ui.navPage || 0) + Number(np.dataset.d)); render(); return; }
  const cp = ev.target.closest('button[data-copy]');
  const ln = ev.target.closest('button[data-link]');
  if ((cp || ln) && !(cp || ln).disabled && window.edbubble && ui.snap) {
    ev.preventDefault();
    const L = ui.snap.state.location;
    const own = (cp || ln).dataset.name;
    const name = own || clean(L.system);
    const address = own ? (ln && ln.dataset.address) : L.systemAddress;
    const done = (text) => { ui.navFeedback = { text, at: Date.now() }; render(); setTimeout(render, 3100); };
    if (cp) window.edbubble.copy(name).then(() => done(`Copiado: ${name}`));
    else window.edbubble.open(ln.dataset.link, name, address).then((ok) => done(ok ? `Abriendo ${ln.textContent} en el navegador` : 'No se pudo abrir'));
    return;
  }
  const rp = ev.target.closest('button[data-pager="route"]');
  if (rp && !rp.disabled) { ev.preventDefault(); ui.routePage = Math.max(0, (ui.routePage || 0) + Number(rp.dataset.d)); render(); return; }
  const bd = ev.target.closest('button[data-binds]');
  if (bd) { ev.preventDefault(); bindsAction(bd.dataset.binds); return; }
  const bp = ev.target.closest('button[data-pager="binds"]');
  if (bp && !bp.disabled) { ev.preventDefault(); ui.bindsPage = Math.max(0, (ui.bindsPage || 0) + Number(bp.dataset.d)); render(); return; }
  const sw = ev.target.closest('button[data-set]');
  if (sw && !sw.disabled) {
    ev.preventDefault();
    const key = sw.dataset.set;
    if (sw.dataset.val !== undefined) setPref(key, sw.dataset.val);
    else { const [g, k] = key.split('.'); setPref(key, key === 'onlyActive' ? ui.prefs.onlyActive === false : !(k ? ui.prefs[g][k] : ui.prefs[key])); }
    return;
  }
  const dm = ev.target.closest('button[data-display]');
  if (dm && !dm.disabled) { ev.preventDefault(); window.edbubble.moveToDisplay(Number(dm.dataset.display)).then((d) => { ui.displays = d; render(); }); return; }
  if (ev.target.closest('button[data-opendata]')) { ev.preventDefault(); window.edbubble.openData(); return; }
  const wu = ev.target.closest('button[data-webqrurl]');
  if (wu) { ev.preventDefault(); window.edbubble.webQrUrl(wu.dataset.webqrurl).then((w) => { ui.web = w; ui.webQr = true; render(); }); return; }
  const wq = ev.target.closest('[data-webqr]');
  if (wq) { ev.preventDefault(); ui.webQr = wq.dataset.webqr === '1'; render(); return; }
  if (ev.target.closest('button[data-webpin]')) { ev.preventDefault(); window.edbubble.webNewPin().then((w) => { ui.web = w; render(); }); return; }
  if (ev.target.closest('button[data-webpc]')) { ev.preventDefault(); window.edbubble.webChangePc(); return; }
  if (ev.target.closest('button[data-webforget]')) { ev.preventDefault(); window.edbubble.webForget(); return; }
  const pg = ev.target.closest('button[data-ctlpage]');
  if (pg && !pg.disabled) { ev.preventDefault(); ui.ctlPage = Math.max(0, (ui.ctlPage || 0) + Number(pg.dataset.ctlpage)); render(); }
});
window.addEventListener('resize', () => { fit(); ui.fit = {}; render(); });
setInterval(() => { $('hdr-clock').textContent = `${new Date().toISOString().slice(11, 16)} UTC`; }, 1000);

fit();
renderRail(null);
if (window.edbubble) {
  window.edbubble.onUpdate((snap) => { ui.snap = snap; render(); });
  // Ajustes: mensajes por minuto y MB recibidos de EDDN
  if (window.edbubble.eddnStatus) setInterval(() => { if (ui.section === 'ajustes') window.edbubble.eddnStatus().then((st) => { ui.eddnSt = st; render(); }); }, 5000);
  window.edbubble.onControls((c) => { ui.controls = c; render(); });
  window.edbubble.onFuelStops((x) => { ui.fuelStops = x || {}; render(); });
  if (window.edbubble.onWeb) window.edbubble.onWeb((w) => { ui.web = w; if (ui.section === 'ajustes') render(); });
  if (window.edbubble.bodies) window.edbubble.bodies().then((b) => { ui.bodyInfo = { ...(b || {}), ...ui.bodyInfo }; render(); });
  if (window.edbubble.skull) window.edbubble.skull().then((k) => { ui.skull = k; render(); });
  if (window.edbubble.onSkull) window.edbubble.onSkull((k) => { ui.skull = k; render(); });
  if (window.edbubble.here) window.edbubble.here().then((h) => { if (h) { ui.here = h; render(); } });
  if (window.edbubble.onHere) window.edbubble.onHere((h) => { ui.here = h; ui.herePage = 0; ui.hereKinds = []; ui.hereLarge = false; render(); });
  if (window.edbubble.onBody) window.edbubble.onBody((b) => { if (b && b.body) { ui.bodyInfo[b.body] = b; render(); } });
  window.edbubble.onPlotStatus((p) => {
    ui.plot = { ...p, at: Date.now() };
    if (!p.running && p.ok) ui.navTab = 'route'; // ver la ruta recién trazada
    render();
    if (!p.running) setTimeout(render, 8100);
  });
  window.edbubble.controls().then((c) => { ui.controls = c; render(); });
  if (window.edbubble.settings) window.edbubble.settings().then((p) => {
    if (!p) return;
    ui.prefs = p; ui.autoJump = p.autoJump; applySkin();
    if (p.startSection === 'ultima' && BUILT.has(p.lastSection)) { ui.section = p.lastSection; if (p.lastSection === 'ajustes') loadSettingsInfo(); }
    render();
  });
  window.edbubble.snapshot().then((snap) => { if (snap && !ui.snap) { ui.snap = snap; render(); } });
}
