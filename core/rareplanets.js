'use strict';

/**
 * ED BUBBLE · alarma de planetas raros.
 * El comandante configura reglas (clase de cuerpo, atmósfera, vulcanismo y cualquier otro dato del escaneo) y la app avisa cuando
 * entra en un sistema con un cuerpo que las cumple: al escanear con el FSS (evento Scan del diario) o, al llegar, si Spansh ya
 * conoce el sistema. Sin dependencias de Electron para poder probarlo en app/test/run-tests.js.
 *
 * Regla: { id, name, on, color, cls[], atmo[], volc[], maxKnown, terra, landable, rings, bio, geo, first, tidal,
 *          range: { gravity, temp, pressure, mass, radius, dist }: [min|null, max|null], materials[],
 *          fss, known, app, overlay, sound, blink }
 * Dentro de una lista basta con que se cumpla una (O); entre criterios deben cumplirse todos (Y); lo vacío vale para todo.
 * Una regla sin ningún criterio no avisa nunca (evita una alarma que salte con todos los cuerpos).
 */

const CATALOG = require('./data/rare-catalog.json');
const exploration = require('./exploration');

/** Clave para comparar nombres: minúsculas y solo letras y cifras, sin la palabra «atmosphere» ni «volcanism». */
const key = (s) => String(s == null ? '' : s).toLowerCase().replace(/atmosphere|volcanism/g, '').replace(/[^a-z0-9]/g, '');

/* ---------- catálogo (cuántos cuerpos conoce Spansh de cada tipo) ---------- */
const counts = { atmo: new Map(), cls: new Map(), volc: new Map() };
const display = { atmo: new Map(), cls: new Map(), volc: new Map() }; // clave -> nombre como lo escribe Spansh
const names = { atmo: [], cls: [], volc: [] };
for (const [src, dst] of [['atmosphere', 'atmo'], ['subtype', 'cls'], ['volcanism', 'volc']]) {
  for (const [name, n] of Object.entries(CATALOG[src] || {})) {
    if (dst === 'atmo' && /^Thick No atmosphere$/.test(name)) continue;
    const k = key(name);
    counts[dst].set(k, (counts[dst].get(k) || 0) + n);
    if (!display[dst].has(k)) display[dst].set(k, name);
    names[dst].push({ name, known: n });
  }
  names[dst].sort((a, b) => a.known - b.known);
}
// «No atmosphere» y «No volcanism» son lo normal, no cuentan como rareza
const COMMON = new Set(['no']); // key('No atmosphere') y key('No volcanism') (la palabra «atmosphere»/«volcanism» se quita al comparar)

/** Lo que el diario llama de otra manera que Spansh. */
const CLASS_ALIAS = {
  earthlikebody: 'Earth-like world', highmetalcontentbody: 'High metal content world', metalrichbody: 'Metal-rich body', rockyicebody: 'Rocky Ice world',
  sudarskyclassigasgiant: 'Class I gas giant', sudarskyclassiigasgiant: 'Class II gas giant', sudarskyclassiiigasgiant: 'Class III gas giant',
  sudarskyclassivgasgiant: 'Class IV gas giant', sudarskyclassvgasgiant: 'Class V gas giant', heliumrichgasgiant: 'Helium-rich gas giant',
  gasgiantwithwaterbasedlife: 'Gas giant with water-based life', gasgiantwithammoniabasedlife: 'Gas giant with ammonia-based life',
};
const clsKey = (c) => { const k = key(c); return key(CLASS_ALIAS[k] || c); };
const clsName = (c) => { const k = key(c); return CLASS_ALIAS[k] || String(c || ''); };

/** Catálogo para la pantalla: tipos con cuántos cuerpos se conocen, de más raro a más común. */
function catalog() {
  return { date: CATALOG.date, atmo: names.atmo, cls: names.cls, volc: names.volc.filter((x) => !COMMON.has(key(x.name))) };
}

/** Cuántos cuerpos de Spansh tienen esa atmósfera / clase / vulcanismo (null = desconocido). */
const known = (kind, k) => (counts[kind].has(k) ? counts[kind].get(k) : null);

const pretty = (kind, raw, suffix) => { const t = String(raw || '').replace(suffix, '').trim(); return display[kind].get(key(t)) || (t ? t.charAt(0).toUpperCase() + t.slice(1) : t); };

/* ---------- datos de un cuerpo, vengan del diario o de Spansh ---------- */
const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

/** Datos comparables de un cuerpo a partir de un evento Scan del diario (b: lo que ya se sabe de sus señales, opcional). */
function factsFromScan(e, b) {
  if (!e || !e.PlanetClass) return null;
  const giant = /gas giant|water giant/i.test(e.PlanetClass);
  const sig = (b && b.signals) || [];
  const cnt = (k) => sig.filter((x) => x.key === k).reduce((n, x) => n + (x.count || 0), 0);
  return {
    src: 'fss', name: e.BodyName || null, bodyId: e.BodyID ?? null, system: e.StarSystem || null, address: e.SystemAddress ?? null,
    cls: clsName(e.PlanetClass), clsKey: clsKey(e.PlanetClass),
    atmoKey: giant ? null : key(e.Atmosphere || 'no atmosphere'), atmo: giant ? null : pretty('atmo', e.Atmosphere || 'No atmosphere', / atmosphere$/i),
    volcKey: giant ? null : key(e.Volcanism || 'no volcanism'), volc: giant ? null : pretty('volc', e.Volcanism || 'No volcanism', / volcanism$/i),
    terra: e.TerraformState === 'Terraformable', landable: !!e.Landable,
    gravity: e.SurfaceGravity != null ? num(e.SurfaceGravity) / 9.80665 : null, temp: num(e.SurfaceTemperature), pressure: e.SurfacePressure != null ? num(e.SurfacePressure) / 101325 : null,
    mass: num(e.MassEM), radius: e.Radius != null ? num(e.Radius) / 1000 : null, dist: num(e.DistanceFromArrivalLS),
    rings: Array.isArray(e.Rings) ? e.Rings.length > 0 : false, tidal: e.TidalLock === true,
    materials: Array.isArray(e.Materials) ? e.Materials.map((m) => String(m.Name || '').toLowerCase()) : [],
    first: e.WasDiscovered === false ? true : e.WasDiscovered === true ? false : null,
    bio: b && b.signals ? cnt('biological') : null, geo: b && b.signals ? cnt('geological') : null,
  };
}

/** Lo mismo desde un cuerpo del volcado de Spansh (api/dump). */
function factsFromSpansh(sb, sys) {
  if (!sb || sb.type !== 'Planet' || !sb.subType) return null;
  const giant = /gas giant|water giant/i.test(sb.subType);
  const sig = (sb.signals && sb.signals.signals) || {};
  const cnt = (re) => Object.entries(sig).filter(([k]) => re.test(k)).reduce((n, [, v]) => n + (v || 0), 0);
  // el volcado trae la atmósfera en atmosphereType (puede faltar: entonces solo cuenta la composición)
  const atmo = giant ? null : sb.atmosphereType || null;
  // sin atmosphereType ni composición: cuerpo sin atmósfera; con composición pero sin tipo: se desconoce
  const atmoN = atmo || (giant || sb.atmosphereComposition ? null : 'No atmosphere'); const atmoK = atmoN ? key(atmoN) : null;
  const volc = giant ? null : sb.volcanismType || 'No volcanism';
  return {
    src: 'spansh', name: sb.name || null, bodyId: sb.bodyId ?? null, system: (sys && sys.name) || null, address: (sys && sys.address) ?? null,
    cls: sb.subType, clsKey: key(sb.subType), atmoKey: atmoK, atmo: atmoN,
    volcKey: volc ? key(volc) : null, volc,
    terra: /^candidate/i.test(String(sb.terraformingState || '')) || /^terraformable$/i.test(String(sb.terraformingState || '')), landable: !!sb.isLandable,
    gravity: num(sb.gravity), temp: num(sb.surfaceTemperature), pressure: num(sb.surfacePressure), mass: num(sb.earthMasses), radius: num(sb.radius), dist: num(sb.distanceToArrival),
    rings: Array.isArray(sb.rings) ? sb.rings.length > 0 : false, tidal: sb.rotationalPeriodTidallyLocked === true,
    materials: sb.materials ? Object.keys(sb.materials).map((m) => m.toLowerCase()) : [],
    first: null, bio: cnt(/Biological/i), geo: cnt(/Geological/i),
  };
}

/* ---------- reglas ---------- */
const RANGES = ['gravity', 'temp', 'pressure', 'mass', 'radius', 'dist'];
const RANGE_LIMITS = { gravity: [0, 50], temp: [0, 100000], pressure: [0, 1e6], mass: [0, 1e5], radius: [0, 1e6], dist: [0, 1e8] };
const COLORS = ['auto', '#ff4fd8', '#ff7a3d', '#4be08a', '#39d5ff', '#f2c200', '#ffffff'];
const BLINK = ['seen', '30', '120'];

const tri = (v) => (v === true || v === false ? v : null);
const list = (v, max = 80) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string' && x.length > 0 && x.length < 80))].slice(0, max) : []);

/** Limpia una regla que llega de la ventana o del archivo de ajustes; null si no vale. */
function cleanRule(r) {
  if (!r || typeof r !== 'object') return null;
  const id = /^[A-Za-z0-9_-]{1,24}$/.test(String(r.id || '')) ? String(r.id) : null;
  if (!id) return null;
  const out = {
    id, name: String(r.name || 'Alarma').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Alarma', on: r.on !== false,
    color: COLORS.includes(r.color) ? r.color : 'auto',
    cls: list(r.cls), atmo: list(r.atmo), volc: list(r.volc),
    maxKnown: Number.isInteger(r.maxKnown) && r.maxKnown >= 1 && r.maxKnown <= 100000000 ? r.maxKnown : null,
    terra: tri(r.terra), landable: tri(r.landable), rings: tri(r.rings), bio: tri(r.bio), geo: tri(r.geo), first: tri(r.first), tidal: tri(r.tidal),
    range: {}, materials: list(r.materials, 20).map((x) => x.toLowerCase()),
    fss: r.fss !== false, known: r.known !== false, app: r.app !== false, overlay: r.overlay !== false, sound: r.sound !== false,
    blink: BLINK.includes(String(r.blink)) ? String(r.blink) : 'seen',
  };
  for (const k of RANGES) {
    const a = r.range && Array.isArray(r.range[k]) ? r.range[k] : null;
    if (!a) continue;
    const [lo, hi] = RANGE_LIMITS[k];
    const f = (x) => (x == null || x === '' || !Number.isFinite(Number(x)) ? null : Math.min(hi, Math.max(lo, Number(x))));
    const min = f(a[0]); const max = f(a[1]);
    if (min != null || max != null) out.range[k] = [min, max];
  }
  return out;
}
function cleanRules(v) {
  if (!Array.isArray(v)) return undefined;
  const seen = new Set(); const out = [];
  for (const r of v) { const c = cleanRule(r); if (c && !seen.has(c.id)) { seen.add(c.id); out.push(c); } }
  return out.slice(0, 40);
}

/** ¿Tiene la regla algún criterio? (si no, nunca avisa) */
function hasCriteria(r) {
  return !!(r.cls.length || r.atmo.length || r.volc.length || r.maxKnown || r.materials.length || Object.keys(r.range).length
    || ['terra', 'landable', 'rings', 'bio', 'geo', 'first', 'tidal'].some((k) => r[k] != null));
}

/** Cuántos cuerpos conocidos tiene el tipo más raro de este cuerpo (atmósfera, clase o vulcanismo). */
function rarity(f) {
  let best = null; let what = null;
  const test = (kind, k, label) => {
    if (!k || COMMON.has(k)) return;
    const n = known(kind, k);
    if (n != null && (best == null || n < best)) { best = n; what = label; }
  };
  test('atmo', f.atmoKey, f.atmo); test('cls', f.clsKey, f.cls); test('volc', f.volcKey, f.volc);
  return { known: best, what };
}

/** ¿Cumple el cuerpo la regla? Devuelve false o { why: [...] } con lo que lo hace destacar. */
function matches(rule, f) {
  if (!rule || !f || !hasCriteria(rule)) return false;
  const why = [];
  const has = (arr, k) => arr.some((x) => key(x) === k || clsKey(x) === k);
  if (rule.cls.length) { if (!has(rule.cls, f.clsKey)) return false; why.push(f.cls); }
  if (rule.atmo.length) { if (!f.atmoKey || !rule.atmo.some((x) => key(x) === f.atmoKey)) return false; why.push(f.atmo); }
  if (rule.volc.length) { if (!f.volcKey || !rule.volc.some((x) => key(x) === f.volcKey)) return false; why.push(f.volc); }
  if (rule.maxKnown) { const r = rarity(f); if (r.known == null || r.known >= rule.maxKnown) return false; why.push(r.what); }
  for (const k of ['terra', 'landable', 'rings', 'tidal']) {
    if (rule[k] == null) continue;
    if (!!f[k] !== rule[k]) return false;
    if (rule[k]) why.push({ terra: 'terraformable', landable: 'aterrizable', rings: 'con anillos', tidal: 'bloqueado por marea' }[k]);
  }
  for (const k of ['bio', 'geo']) {
    if (rule[k] == null) continue;
    if (f[k] == null) return false; // sin datos de señales todavía: se vuelve a mirar cuando lleguen
    if ((f[k] > 0) !== rule[k]) return false;
    if (rule[k]) why.push(k === 'bio' ? 'señales biológicas' : 'señales geológicas');
  }
  if (rule.first != null) { if (f.first == null || f.first !== rule.first) return false; if (rule.first) why.push('primer descubrimiento'); }
  for (const k of RANGES) {
    const rg = rule.range[k]; if (!rg) continue;
    if (f[k] == null) return false;
    if (rg[0] != null && f[k] < rg[0]) return false;
    if (rg[1] != null && f[k] > rg[1]) return false;
  }
  if (rule.materials.length && !rule.materials.some((m) => f.materials.includes(m))) return false;
  return { why: why.filter(Boolean) };
}

/* ---------- ajustes preparados ---------- */
const PRESETS = [
  { name: 'Muy raras', rule: { maxKnown: 100, color: 'auto' }, text: 'Atmósfera o clase con menos de 100 cuerpos conocidos' },
  { name: 'Raras', rule: { maxKnown: 10000, color: '#ff7a3d' }, text: 'Con menos de 10 000 cuerpos conocidos' },
  { name: 'Amoníaco aterrizable', rule: { atmo: ['Thin Ammonia-rich'], landable: true, color: '#ff7a3d' }, text: 'La atmósfera aterrizable más rara' },
  { name: 'Gigante de helio', rule: { cls: ['Helium gas giant'], color: '#39d5ff' }, text: 'Solo 18 conocidos' },
  { name: 'ELW terraformable con anillos', rule: { cls: ['Earth-like world'], terra: true, rings: true, color: '#4be08a' }, text: 'Mundos tipo Tierra con anillos' },
  { name: 'Géiseres mayores de CO₂', rule: { volc: ['Major Carbon Dioxide Geysers'], color: '#f2c200' }, text: 'Vulcanismo muy raro' },
  { name: 'Valiosas para cartografiar', rule: { cls: ['Earth-like world', 'Water world', 'Ammonia world'], color: '#4be08a' }, text: 'Tipo Tierra, acuático y amoníaco: los que compensa mapear' },
  { name: 'Metálico terraformable', rule: { cls: ['High metal content world'], terra: true, color: '#4be08a' }, text: 'Alto contenido metálico: solo vale mapearlos si son terraformables' },
];

/* ---------- estado y avisos ---------- */
const LOG_MAX = 50;
function ensure(state) {
  if (!state.rare) {
    state.rare = { active: [], log: [] };
    Object.defineProperty(state.rare, 'fired', { value: new Set(), enumerable: false }); // no viaja a la ventana
  }
  return state.rare;
}
const keyOf = (f, rule) => `${f.address ?? ''}|${f.bodyId ?? f.name}|${rule.id}`;

/** Carga el historial guardado de avisos (para que no se repitan al reabrir la app y para «Últimos avisos»). */
function setLog(state, saved) {
  const R = ensure(state);
  R.log = (Array.isArray(saved) ? saved : []).filter((x) => x && typeof x === 'object' && x.id).slice(0, LOG_MAX);
  for (const a of R.log) R.fired.add(a.fkey || a.id);
}

/**
 * Valor aproximado de cartografiar el cuerpo (CR), con la fórmula de la comunidad de core/exploration.js y las sondas justas. Nadie sabe el valor exacto
 * (cambia con el tamaño, la atmósfera, el tipo, el primer descubrimiento y la eficiencia): solo sale para los que compensa mapear
 * (tipo Tierra, acuático, amoníaco y metálico terraformable); null en el resto.
 */
function mapValue(f) {
  if (!f || !f.mass || !/^(earthlikeworld|waterworld|ammoniaworld)$/.test(f.clsKey) && !(f.clsKey === 'highmetalcontentworld' && f.terra)) return null;
  const first = f.first === true;
  const v = exploration.planetValue({ cls: f.cls, terra: !!f.terra, mass: f.mass, first, mapped: true, firstMapped: first, efficient: true });
  return Number.isFinite(v) && v > 0 ? Math.round(v) : null;
}

/** Evalúa un cuerpo con todas las reglas activas; devuelve los avisos nuevos (ya guardados en el estado). */
function evaluate(state, f, rules, now = new Date()) {
  const out = [];
  if (!f) return out;
  const R = ensure(state);
  for (const rule of rules || []) {
    if (!rule.on || (f.src === 'fss' && !rule.fss) || (f.src === 'spansh' && !rule.known)) continue;
    const m = matches(rule, f);
    if (!m) continue;
    const fk = keyOf(f, rule);
    if (R.fired.has(fk)) continue;
    R.fired.add(fk);
    const r = rarity(f);
    const a = {
      id: `${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 6)}`, fkey: fk, ruleId: rule.id, ruleName: rule.name, color: rule.color,
      system: f.system, address: f.address, body: f.name, bodyId: f.bodyId, cls: f.cls, atmo: f.atmo, volc: f.volc && !COMMON.has(key(f.volc)) ? f.volc : null,
      terra: !!f.terra, landable: !!f.landable, rings: !!f.rings, gravity: f.gravity, temp: f.temp, dist: f.dist, known: r.known, rare: r.what, value: mapValue(f), first: f.first === true,
      why: m.why, src: f.src, at: now.toISOString(), seen: false, blink: rule.blink, sound: rule.sound, app: rule.app, overlay: rule.overlay,
    };
    R.active.unshift(a); R.log.unshift({ ...a });
    out.push(a);
  }
  if (out.length) {
    R.active = R.active.slice(0, 12); R.log = R.log.slice(0, LOG_MAX);
  }
  return out;
}

/** Evento Scan (o de señales) del diario en vivo. */
function onJournal(state, e, rules) {
  if (!e || !rules || !rules.length) return [];
  if (e.event === 'Scan') {
    const b = e.BodyName ? state.bodies && state.bodies[e.BodyName] : null;
    return evaluate(state, factsFromScan({ ...e, StarSystem: e.StarSystem || (state.location && state.location.system) }, b), rules);
  }
  if ((e.event === 'FSSBodySignals' || e.event === 'SAASignalsFound') && e.BodyName) {
    const b = state.bodies && state.bodies[e.BodyName];
    if (!b || !b.scan) return []; // aún sin escanear: saldrá con el Scan
    return evaluate(state, factsFromScan({ ...b.scan, StarSystem: (state.location && state.location.system) || null }, b), rules);
  }
  return [];
}

/** Cuerpos del volcado de Spansh de un sistema (al entrar, si alguien ya lo escaneó). */
function onSpansh(state, address, systemName, bodies, rules) {
  const out = [];
  if (!rules || !rules.length || !Array.isArray(bodies)) return out;
  for (const sb of bodies) out.push(...evaluate(state, factsFromSpansh(sb, { name: systemName, address }), rules));
  return out;
}

/** «Visto»: quita el parpadeo de un aviso (o de todos). */
function markSeen(state, id) {
  const R = ensure(state); let n = 0;
  for (const a of R.active) if (!a.seen && (!id || a.id === id)) { a.seen = true; n += 1; }
  for (const a of R.log) if (!a.seen && (!id || a.id === id)) a.seen = true;
  R.active = R.active.filter((a) => !a.seen);
  return n;
}

/** Avisos que siguen parpadeando: los de «hasta pulsar Visto» y los que no han caducado (30 s / 2 min). */
function live(state, nowMs = Date.now()) {
  const R = ensure(state);
  return R.active.filter((a) => !a.seen && (a.blink === 'seen' || nowMs - Date.parse(a.at) < Number(a.blink) * 1000));
}

function view(state) {
  const R = ensure(state);
  return { active: R.active.map((a) => ({ ...a })), log: R.log.slice(0, 20) };
}

/** Texto corto del aviso: «Thin Ammonia-rich · 1 de 13 conocidos». */
function summary(a) {
  const bits = [];
  if (a.atmo && !/^no atmosphere$/i.test(a.atmo)) bits.push(a.atmo);
  if (a.cls) bits.push(a.cls);
  if (a.volc) bits.push(a.volc);
  if (a.terra) bits.push('terraformable');
  if (a.landable) bits.push('aterrizable');
  return bits.join(' · ');
}

module.exports = { mapValue, key, catalog, known, factsFromScan, factsFromSpansh, cleanRule, cleanRules, hasCriteria, matches, rarity, PRESETS, COLORS, ensure, setLog, evaluate, onJournal, onSpansh, markSeen, live, view, summary, COMMON };
