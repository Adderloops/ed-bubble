'use strict';

/* ED BUBBLE · interfaz (entrega 2: datos en vivo + acciones en el juego) */

const SECTIONS = [
  { id: 'puente', label: 'Puente de mando', home: true, built: true },
  { group: 'Nave' }, { id: 'vuelo', label: 'Vuelo', built: true }, { id: 'orbita', label: 'Órbita planetaria', built: true }, { id: 'combate', label: 'Combate', built: true }, { id: 'equipo', label: 'Equipo', built: true }, { id: 'srv', label: 'SRV', built: true },
  { group: 'Viaje' }, { id: 'navegacion', label: 'Navegación', built: true }, { id: 'estacion', label: 'Estación', built: true }, { id: 'apie', label: 'A pie', built: true },
  { group: 'Actividades' }, { id: 'powerplay', label: 'Powerplay', built: true }, { id: 'bgs', label: 'BGS', built: true }, { id: 'misiones', label: 'Misiones', built: true }, { id: 'comercio', label: 'Comercio', built: true }, { id: 'mineria', label: 'Minería', built: true }, { id: 'exobiologia', label: 'Exobiología', built: true }, { id: 'colonizacion', label: 'Colonización', built: true },
  { group: 'Comandante' }, { id: 'cmdr', label: 'CMDR', built: true }, { id: 'crimen', label: 'Crimen', built: true }, { id: 'ingenieros', label: 'Ingenieros', built: true }, { id: 'carrier', label: 'Carrier', built: true }, { id: 'camara', label: 'Cámara', built: true }, { id: 'utilidades', label: 'Utilidades', built: true }, { id: 'controles', label: 'Controles', built: true }, { id: 'ajustes', label: 'Ajustes', built: true, hidden: true }, // se abre desde la cabecera
];
/** Nombre de la sección en el menú: el botón SRV pasa a ser RHINO o NOMAD según el vehículo desplegado. */
const secLabel = (x) => (x.id === 'srv' && ui.snap && ui.snap.view && typeof srvNavLabel === 'function' ? srvNavLabel(ui.snap.view) : t(x.label));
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
  prefsLoaded: false, setupDismissed: false, setupT0: 0, // Puesta a punto (shared/puesta-a-punto.js)
  setCat: 'salto', setQ: '', // Ajustes: categoría elegida y texto del buscador
  lockTab: 'items', lockPage: 0, lockSrc: 'locker', // a pie: taquilla
  modTarget: 'suit', modPage: 0, modOpen: null, // a pie: mejoras de ingeniero
  engKind: 'ship', engCat: null, engModule: null, engPage: 0, engOpen: null, // pantalla Ingenieros
  recipes: null, engRecipe: null, engBp: null, engExp: false, engExpPage: 0, // recetas de ingeniería de nave
  colMode: null, colCosts: null, planLoc: 'all', planPage: 0, planSel: null, // Colonización: planificar por tipo
  shipData: null, builds: null, buildSel: null, buildDel: null, buildMod: null, buildOnly: false, buy: null, buyDist: 0, buySort: 'dist', buyLarge: false, eqMsg: null, eqTab: 'mine', eqShipPage: 0, eqShip: null, eqCat: 'standard', eqGrpPage: 0, eqGrp: null, eqPages: {}, // Equipo: tu nave, naves y módulos
  skull: null, mineTab: null, mineZone: null, sitesPage: 0, prospPage: 0, skullMsg: null, // minería
  coordText: '', coordMsg: null, // coordenadas en planeta: texto escrito y aviso
  finalDest: null, // estación de destino final: { station, system, ls, pad, icon, label, commodity, supply, price }
  plot: null, // { running, target, text, ok, error }
  extOk: null, // última consulta a Spansh: true / false
  prefs: { autoJump: true, jump: { vuelo: true, approach: true, docked: true, depot: true, orbita: true, mineria: true, combate: true, exploracion: true, exobiologia: true, comercio: true }, rigMin: 75, startSection: 'puente', lastSection: 'puente', alerts: { dock: true, fuelRoute: true, prohibited: true, bgs: true, colLive: true, trade: true, wish: true, carrier: true, bartender: true }, fullscreen: false, skin: 'aura', eddn: { enabled: true, radius: 40 }, web: { enabled: false } },
  bgsWin: 0, bgsSys: null, bgsFac: null, bgsPage: 0, bgsFacPage: 0, bgsMsg: null, // BGS
  watchSel: null, watchPage: 0, watchLogPage: 0, livePage: 0, livePick: null, liveList: [], eddnSt: null, // datos en vivo (EDDN)
  exoBodyPage: 0, exoKnownPage: 0, exoVarPage: 0, exoMid: 'cuerpo', exoSysPage: 0, // Exobiología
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
  if (window.edbubble && window.edbubble.setSetting) window.edbubble.setSetting(key, value).then((p) => { if (p) { ui.prefs = p; ui.autoJump = p.autoJump; render(); } if (/^carrierTwitch\./.test(key)) loadCarrierTwitch(); if (/^obs\./.test(key)) loadObsInfo(); });
}
/** Direcciones de OBS (solo en la ventana del PC). */
function loadObsInfo() { if (window.edbubble && window.edbubble.obsInfo) window.edbubble.obsInfo().then((o) => { ui.obs = o; render(); }).catch(() => {}); }
function loadCarrierTwitch() { if (window.edbubble && window.edbubble.carrierTwitch) window.edbubble.carrierTwitch().then((i) => { ui.ctw = i; render(); }); }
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
const NAV_ICONS = {"misiones": "M5 4h14v16H5zM8 9h8M8 13h8M8 17h5", "puente": "M12 3L19 20L12 16L5 20Z", "vuelo": "M12 3c1 0 1.5 1 1.5 2.5V10l7 4v2l-7-2v4l2 1.5V21l-3.5-1-3.5 1v-1.5l2-1.5v-4l-7 2v-2l7-4V5.5C10.5 4 11 3 12 3z", "orbita": "M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M3.5 16.5c-1-1.7 3-5 8.5-7.5s9.8-2.8 10.5-1.1-3 5-8.5 7.5-9.8 2.8-10.5 1.1z", "combate": "M4 4l10 10M20 4L10 14M3 3h3M3 3v3M21 3h-3M21 3v3M8 16l-3 3M16 16l3 3M6 14l4 4M18 14l-4 4", "equipo": "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z", "srv": "M5 4h14v5H5zM5 10h14v5H5zM5 16h14v4H5zM8 6.5h.01M8 12.5h.01M8 18h.01", "navegacion": "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M16 8l-2.5 6L8 16l2.5-6z", "exploracion": "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M10.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0", "estacion": "M8 7h8v10H8zM12 3v4M12 17v4M4 12h4M16 12h4M10 10h4M10 14h4", "apie": "M10 3h4v8c0 1 2 2 2 4v1H9v-6c0-1 1-2 1-3zM9 19h7v2H9z", "powerplay": "M13 2L4 14h7l-1 8 9-12h-7z", "bgs": "M5 21V3M5 4h12l-2.5 4L17 12H5M9 17h10M9 20h7", "comercio": "M5 20v-8M10 20V8M15 20v-10M20 20V4M3 21h19", "mineria": "M14.5 12.5l-8 8a1.4 1.4 0 0 1-2-2l8-8M15.7 4.3A12.5 12.5 0 0 0 5.5 3a1 1 0 0 0 .1 1.7 22 22 0 0 1 6.3 3.4M17.7 3.7a1 1 0 0 0-1.4 0l-4.6 4.6a1 1 0 0 0 0 1.4l2.6 2.6a1 1 0 0 0 1.4 0l4.6-4.6a1 1 0 0 0 0-1.4zM19.7 8.3a12.5 12.5 0 0 1 1.3 10.2 1 1 0 0 1-1.7-.1 22 22 0 0 0-3.4-6.3", "exobiologia": "M7 3c0 5 10 7 10 12 0 3-2 5-2 6M17 3c0 5-10 7-10 12 0 3 2 5 2 6M8 7h8M8 17h8", "colonizacion": "M3 19h18M5 19a7 7 0 0 1 14 0M9 14l1.5 1M14 13.5l1 1.5M12 10.5v1", "crimen": "M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0zM12 3l-1 2h2z", "cmdr": "M12 2l8.5 5v10L12 22l-8.5-5V7zM12 8l3.5 2v4L12 16l-3.5-2v-4z", "ingenieros": "M6 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M14.5 9a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 14.5c2.8 0 5 2 5 5.5", "carrier": "M2 15h20l-3 3H5zM6 15l2-3h8l2 3M10 12v-2h4v2", "camara": "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M14.3 8l5.7 9.9M9.7 8h11.4M7.4 12l5.7-9.9M9.7 16L4 6.1M14.3 16H2.9M16.6 12l-5.7 9.9", "utilidades": "M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0", "controles": "M4 6h4M12 6h8M4 12h10M18 12h2M4 18h2M10 18h10M8 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0"};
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
  { id: 'placa', label: 'Placa holográfica (grande)' },
  { id: 'pestana', label: 'Pestaña angular (grande)' },
  { id: 'hexagono', label: 'Hexágono (grande)' },
  { id: 'capsula', label: 'Cápsula orbital (grande)' },
];
/** Botones generales (pestañas, cabecera, paginadores) en todas las páginas y skins (el ajuste `skinBtnGen`; reglas en botones-gen.css). */
const SKIN_BTNS_GEN = [
  { id: 'actual', label: 'Botones actuales' },
  { id: 'placa', label: 'Botones placa' },
  { id: 'pestana', label: 'Botones pestaña' },
  { id: 'capsula', label: 'Botones cápsula' },
];
/** Marco de los paneles (el ajuste `skinFrame`; reglas en frames.css). */
const SKIN_FRAMES = [
  { id: 'actual', label: 'Marco actual' },
  { id: 'angular', label: 'Marco angular' },
  { id: 'orbital', label: 'Marco orbital' },
  { id: 'modular', label: 'Marco modular' },
];
/** Pone la skin elegida en el <body> (Start Blue, id 'aura', no lleva atributo: es el estilo base).
 *  Las variantes de color de Scify ('nave-amber', 'nave-green'…) usan las reglas de Scify Blue ('nave') más data-tint. */
function applySkin() {
  const id = (ui.prefs && ui.prefs.skin) || 'aura';
  if (id === 'forge' && typeof forgeApply === 'function') { // Skin Forge: capas por variables (se reaplica solo si cambia algo)
    const cfg = forgeResolve(ui.prefs.forge); const key = JSON.stringify(cfg);
    if (document.body.dataset.fkey !== key) { forgeApply(cfg); document.body.dataset.fkey = key; }
    const sf0 = (ui.prefs && ui.prefs.skinFont) || 'rajdhani'; if (document.body.dataset.sfont !== sf0) document.body.dataset.sfont = sf0;
    const sg0 = (ui.prefs && ui.prefs.skinBtnGen) || 'actual'; if (document.body.dataset.sgen !== sg0) document.body.dataset.sgen = sg0;
    const sb0 = (ui.prefs && ui.prefs.skinBtn) || 'actual'; if (document.body.dataset.sbtn !== sb0) document.body.dataset.sbtn = sb0; // botones grandes de Vuelo también en Forge
    return;
  }
  if (document.body.dataset.fkey && typeof forgeClear === 'function') { forgeClear(); delete document.body.dataset.skin; delete document.body.dataset.tint; }
  const m = /^nave-(\w+)$/.exec(id);
  const skin = m ? 'nave' : id; const tint = m ? m[1] : null;
  const b = document.body.dataset;
  if (skin === 'aura') delete b.skin; else if (b.skin !== skin) b.skin = skin;
  if (!tint) delete b.tint; else if (b.tint !== tint) b.tint = tint;
  const sf = (ui.prefs && ui.prefs.skinFont) || 'rajdhani';
  if (b.sfont !== sf) b.sfont = sf; // fuente de títulos (solo la usan las skins Scify)
  const sb = (ui.prefs && ui.prefs.skinBtn) || 'actual';
  if (b.sbtn !== sb) b.sbtn = sb; // forma de los botones (solo la usan las skins Scify)
  const sg = (ui.prefs && ui.prefs.skinBtnGen) || 'actual';
  if (b.sgen !== sg) b.sgen = sg; // botones generales (botones-gen.css)
  const sfr = (ui.prefs && ui.prefs.skinFrame) || 'actual';
  if (b.sfrm !== sfr) b.sfrm = sfr; // marco de los paneles (frames.css)
}
/** Skin Forge: efecto de arranque de panel / parpadeo, solo ~0,9 s al cambiar de sección. */
let forgeBootT = null;
function forgeBoot() {
  if (document.body.dataset.tint !== 'forge') return;
  document.body.classList.add('f-boot'); clearTimeout(forgeBootT);
  forgeBootT = setTimeout(() => document.body.classList.remove('f-boot'), 900);
}
/** ¿Se salta solo a la sección de esta situación? */
function jumpAllowed(key) {
  const g = key === 'approach' || key === 'dockrange' ? 'approach' : key === 'docked' ? 'docked' : key === 'docked-depot' ? 'depot' : key === 'orbit' || key === 'landed' ? 'orbita' : key === 'rhino' || key === 'mining' ? 'mineria' : key === 'combat' ? 'combate' : key === 'explore' ? 'exploracion' : key === 'exobio' || key === 'exobio-srv' ? 'exobiologia' : key === 'docked-market' ? 'comercio' : key === 'srv' ? 'srv' : key === 'onfoot' ? 'apie' : 'vuelo';
  return ui.prefs.jump[g] !== false;
}
/** Abre una sección. La recuerda para la próxima vez solo si la elige el usuario (no en saltos automáticos) y no es «ajustes». */
function goSection(id, auto = false) {
  if (id === 'exploracion') { id = 'navegacion'; ui.navTab = 'explo'; } // la página Exploración ahora es una pestaña de Navegación
  if (ui.section === id) return;
  ui.eqMenu = null; ui.eqBuy = null;
  if (id === 'ajustes') ui.prevSection = ui.section;
  ui.section = id;
  forgeBoot();
  if (id === 'ajustes') loadSettingsInfo();
  if (!auto && id !== 'ajustes' && window.edbubble && window.edbubble.setSetting) window.edbubble.setSetting('lastSection', id);
}
function loadSettingsInfo() {
  if (!window.edbubble || !window.edbubble.displays) return;
  window.edbubble.displays().then((d) => { ui.displays = d; render(); });
  window.edbubble.info().then((i) => { ui.info = i; render(); });
  if (window.edbubble.eddnStatus) window.edbubble.eddnStatus().then((st) => { ui.eddnSt = st; render(); });
  if (window.edbubble.webInfo) window.edbubble.webInfo().then((w) => { ui.web = w; render(); });
  loadCarrierTwitch();
  loadObsInfo();
}
