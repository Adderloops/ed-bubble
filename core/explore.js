'use strict';

/**
 * ED BUBBLE · exploración con el Rhino (como el minimapa de EDRhinoSpotter).
 *
 * Cada posición del Rhino pinta un disco de SCAN_M (el alcance del escáner) en una máscara de 50 m por píxel anclada en el
 * primer punto del mapa. «Pintado» = has pasado a menos de SCAN_M, no que el juego confirme un escaneo (el juego no lo dice).
 * Un cuerpo puede tener varios mapas (varios sitios de minería): se sigue el que alcanza tu posición (REACH_M desde su origen).
 * Centro y borde los marca el jugador; si no hay centro, se usa el ancla de zona del plugin Skull Mining cuando hay una cerca.
 * Sin dependencias: se prueba en app/test/run-tests.js.
 */

const SCAN_M = 2000;          // alcance del escáner (cifra de la comunidad; Frontier no la publica)
const REACH_M = 10000;        // mitad del lado del mapa desde su origen
const PX_M = 50;              // metros por píxel de la máscara
const PX = (2 * REACH_M) / PX_M;
const STAMP_M = 250;          // un disco cada tanto recorrido
const FIRST_RING_M = 3750;    // círculos a recorrer alrededor del centro (como RhinoSpotter)
const RING_STEP_M = 1750;
const MAX_MAPS_PER_BODY = 12;
const MAX_BODIES = 40;

const rad = (d) => (d * Math.PI) / 180;

/** Metros (este, norte) de (lat, lon) respecto al origen de un mapa. Tierra plana: a 10 km el error es menor que el borde de un disco. */
function xy(map, lat, lon) {
  const k = (rad(1) * map.radius);
  const dl = ((lon - map.origin[1] + 540) % 360) - 180; // la vuelta corta
  return [dl * k * Math.cos(rad(map.origin[0])), (lat - map.origin[0]) * k];
}

function newMap(lat, lon, radius) {
  return { origin: [lat, lon], radius, center: null, centerSrc: null, borderM: null, stamps: [], saved: Date.now() };
}

/** Máscara y datos en memoria de un mapa guardado. */
function live(map) {
  const L = { map, mask: new Uint8Array(PX * PX), last: null, ver: 0, cache: null };
  const clip = clipOf(L);
  for (const [la, lo] of map.stamps) { const [x, y] = xy(map, la, lo); disc(L.mask, x, y, clip); }
  return L;
}

/** Pinta un disco; devuelve cuántas celdas nuevas. clip = {x,y,r} en metros: lo de fuera no se pinta. */
function disc(mask, x, y, clip) {
  const cx = (x + REACH_M) / PX_M; const cy = (REACH_M - y) / PX_M; const r = SCAN_M / PX_M; let n = 0;
  const x0 = Math.max(0, Math.floor(cx - r)); const x1 = Math.min(PX - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r)); const y1 = Math.min(PX - 1, Math.ceil(cy + r));
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    if ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 > r * r) continue;
    if (clip) { const mx = (i + 0.5) * PX_M - REACH_M; const my = REACH_M - (j + 0.5) * PX_M; if ((mx - clip.x) ** 2 + (my - clip.y) ** 2 > clip.r * clip.r) continue; }
    const o = j * PX + i; if (!mask[o]) { mask[o] = 1; n++; }
  }
  return n;
}

function clipOf(L) { const m = L.map; if (!m.center || !m.borderM) return null; const [x, y] = xy(m, m.center[0], m.center[1]); return { x, y, r: m.borderM }; }

/** Pinta la posición actual si ha recorrido STAMP_M desde el último disco. true si hubo terreno nuevo. */
function paint(L, lat, lon) {
  const [x, y] = xy(L.map, lat, lon);
  if (Math.abs(x) > REACH_M || Math.abs(y) > REACH_M) return false;
  if (L.last && Math.hypot(x - L.last[0], y - L.last[1]) < STAMP_M) return false;
  L.last = [x, y];
  if (!disc(L.mask, x, y, clipOf(L))) return false;
  L.map.stamps.push([Math.round(lat * 1e6) / 1e6, Math.round(lon * 1e6) / 1e6]); L.map.saved = Date.now(); L.ver++; L.cache = null;
  return true;
}

/** Vuelve a pintar todo desde los puntos (al mover el centro o el borde: lo que cae fuera del borde se descarta). */
function rebuild(L) {
  const m = L.map; const clip = clipOf(L); const keep = []; L.mask = new Uint8Array(PX * PX);
  for (const [la, lo] of m.stamps) { const [x, y] = xy(m, la, lo); if (clip && Math.hypot(x - clip.x, y - clip.y) > clip.r) continue; disc(L.mask, x, y, clip); keep.push([la, lo]); }
  m.stamps = keep; L.ver++; L.cache = null;
}

/** km² pintados y % del sitio (solo con centro y borde). Se calcula una vez por cambio. */
function stats(L) {
  if (L.cache && L.cache.ver === L.ver) return L.cache;
  let n = 0; for (let i = 0; i < L.mask.length; i++) n += L.mask[i];
  const clip = clipOf(L); let pct = null;
  if (clip) {
    let inside = 0; let done = 0;
    const r2 = (clip.r / PX_M) ** 2; const cx = (clip.x + REACH_M) / PX_M; const cy = (REACH_M - clip.y) / PX_M;
    for (let j = Math.max(0, Math.floor(cy - clip.r / PX_M)); j <= Math.min(PX - 1, Math.ceil(cy + clip.r / PX_M)); j++) for (let i = Math.max(0, Math.floor(cx - clip.r / PX_M)); i <= Math.min(PX - 1, Math.ceil(cx + clip.r / PX_M)); i++) {
      if ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 > r2) continue;
      inside++; if (L.mask[j * PX + i]) done++;
    }
    pct = inside ? Math.round((100 * done) / inside) : null;
  }
  L.cache = { ver: L.ver, km2: n * (PX_M / 1000) ** 2, pct };
  return L.cache;
}

/** Radios de los círculos a recorrer, de dentro afuera: 2 sin borde; con borde, los que hagan falta para que el escáner llegue a él. */
function ringRadii(borderM) {
  if (!borderM) return [FIRST_RING_M, FIRST_RING_M + RING_STEP_M];
  const r = [FIRST_RING_M];
  while (r[r.length - 1] + SCAN_M < borderM && r.length < 8) r.push(r[r.length - 1] + RING_STEP_M);
  return r;
}

/** Ancla de zona del plugin (zone_anchors: «cuerpo|n» → [lat, lon, t, fuente]) más cercana a pos dentro del mapa, o null. */
function pluginCenter(anchors, body, map, pos) {
  let best = null;
  for (const [key, a] of Object.entries(anchors || {})) {
    const i = key.lastIndexOf('|');
    if (i < 0 || key.slice(0, i) !== body || !Array.isArray(a)) continue;
    const [x, y] = xy(map, a[0], a[1]); if (Math.abs(x) > REACH_M || Math.abs(y) > REACH_M) continue;
    const [px, py] = xy(map, pos.lat, pos.lon); const d = Math.hypot(x - px, y - py);
    if (!best || d < best.d) best = { d, lat: a[0], lon: a[1], zone: Number(key.slice(i + 1)) };
  }
  return best;
}

/**
 * Lo que dibuja el radar: terreno pintado relativo a ti (metros este/norte, norte arriba), centro, borde, círculos y alcance automático.
 */
function view(L, pos, anchors) {
  const m = L.map; const [px, py] = xy(m, pos.lat, pos.lon);
  let center = null;
  if (m.center) { const [x, y] = xy(m, m.center[0], m.center[1]); center = { x: Math.round(x - px), y: Math.round(y - py), src: m.centerSrc || 'manual' }; }
  else { const pc = pluginCenter(anchors, pos.body, m, pos); if (pc) { const [x, y] = xy(m, pc.lat, pc.lon); center = { x: Math.round(x - px), y: Math.round(y - py), src: 'plugin', zone: pc.zone }; } }
  const st = stats(L);
  const pts = m.stamps.map(([la, lo]) => { const [x, y] = xy(m, la, lo); return [Math.round(x - px), Math.round(y - py)]; });
  // con centro y borde el radar abarca todo el sitio; solo con centro, hasta el segundo círculo; sin nada, 5 km
  let autoRange = 5000;
  if (center) {
    const dc = Math.hypot(center.x, center.y); const zone = m.borderM || ringRadii(null)[1];
    // con borde y dentro de la zona: el alcance es la zona (no cambia mientras conduces); fuera, lo que haga falta para verla entera
    const need = m.borderM && dc <= m.borderM ? m.borderM : dc + zone;
    autoRange = Math.min(15000, Math.ceil((need * 1.06) / 500) * 500);
  }
  return { pts, scanM: SCAN_M, km2: Math.round(st.km2 * 10) / 10, pct: st.pct, borderM: m.borderM || null, center, rings: center ? ringRadii(m.borderM) : [], autoRange };
}

/** Todos los mapas guardados: { "sistema|cuerpo": [mapa, …] }. */
function pick(store, key, lat, lon) {
  let best = null;
  for (const m of store[key] || []) { const [x, y] = xy(m, lat, lon); if (Math.abs(x) <= REACH_M && Math.abs(y) <= REACH_M && (!best || m.saved > best.saved)) best = m; }
  return best;
}
function add(store, key, map) {
  const list = store[key] = store[key] || []; list.push(map);
  if (list.length > MAX_MAPS_PER_BODY) list.sort((a, b) => b.saved - a.saved).length = MAX_MAPS_PER_BODY;
  const keys = Object.keys(store); if (keys.length > MAX_BODIES) { keys.sort((a, b) => Math.max(...store[b].map((m) => m.saved)) - Math.max(...store[a].map((m) => m.saved))).slice(MAX_BODIES).forEach((k) => delete store[k]); }
  return map;
}

/** Operaciones del jugador sobre el mapa en curso. Devuelve true si algo cambió. */
function apply(L, op, pos, anchors) {
  const m = L.map;
  if (op === 'center') { m.center = [pos.lat, pos.lon]; m.centerSrc = 'manual'; rebuild(L); return true; }
  if (op === 'border') {
    let c = m.center;
    if (!c) { const pc = pluginCenter(anchors, pos.body, m, pos); if (pc) { c = [pc.lat, pc.lon]; m.center = c; m.centerSrc = 'plugin'; } }
    if (!c) return false;
    const [cx, cy] = xy(m, c[0], c[1]); const [x, y] = xy(m, pos.lat, pos.lon);
    m.borderM = Math.max(500, Math.round(Math.hypot(x - cx, y - cy))); rebuild(L); return true;
  }
  if (op === 'clear') { m.stamps = []; m.center = null; m.centerSrc = null; m.borderM = null; L.mask = new Uint8Array(PX * PX); L.last = null; L.ver++; L.cache = null; return true; }
  return false;
}

module.exports = { SCAN_M, REACH_M, STAMP_M, PX, xy, newMap, live, paint, rebuild, stats, ringRadii, pluginCenter, view, pick, add, apply };
