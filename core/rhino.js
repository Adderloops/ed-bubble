'use strict';

/**
 * ED BUBBLE · sesiones con el Rhino sin el plugin Skull Mining, y lo que la página de Minería saca de ellas
 * (mineral y taladros para el formulario del sitio, sitios minados y ficha de un sitio).
 * La sesión propia tiene la forma del live_session.json del plugin para que la pantalla la lea igual (mining.liveView).
 * Mismos umbrales que el plugin: dos toneladas a menos de 23,5 m son el mismo taladro; taladros a menos de 150 m, el mismo sitio.
 */

const geo = require('./geo');

const RIG_M = 23.5;
const SITE_M = 150;
const BURST_S = 20;          // una recogida es una ráfaga: un hueco mayor empieza otra
const IDLE_S = 15 * 60;      // sin refinar este tiempo, la siguiente tonelada abre sesión nueva
const DEFAULT_T = 11.5;      // toneladas por recogida cuando aún no hay datos propios

const typeOf = (raw) => String(raw || '').trim().toLowerCase().replace(/^\$/, '').replace(/;$/, '').replace(/_name$/, '');
const isRhino = (st) => !!(st.status && st.status.flags && st.status.flags.isInSRV && /rhino/i.test((st.srv && st.srv.type) || ''));

/** Apunta una tonelada refinada con el Rhino (evento MiningRefined en directo). Devuelve true si la apunta. */
function refined(state, e, now = Date.now()) {
  const S = state.status || {};
  if (!isRhino(state) || S.latitude == null || S.longitude == null || !S.planetRadius || !S.bodyName) return false;
  const t = e.timestamp ? Date.parse(e.timestamp) / 1000 : now / 1000;
  if (Math.abs(now / 1000 - t) > 120) return false; // historial: la posición de ahora no es la de entonces
  let s = state.rhinoSession;
  if (!s || s.body !== S.bodyName || t - s.end > IDLE_S) s = state.rhinoSession = { body: S.bodyName, system: (state.location && state.location.system) || null, radius: S.planetRadius, start: t, end: t, refined: [], names: {} };
  const type = typeOf(e.Type);
  s.names[type] = e.Type_Localised || type;
  s.refined.push({ t, type, lat: S.latitude, lon: S.longitude });
  if (s.refined.length > 3000) s.refined.shift();
  s.end = t;
  return true;
}

/** Agrupa puntos por cercanía (el primero de cada grupo hace de centro, que se va promediando). */
function group(points, radius, maxM) {
  const out = [];
  for (const p of points) {
    let g = out.find((q) => geo.distance(q.lat, q.lon, p.lat, p.lon, radius) <= maxM);
    if (!g) { g = { lat: p.lat, lon: p.lon, n: 0, types: {} }; out.push(g); }
    g.n += 1;
    g.lat += (p.lat - g.lat) / g.n; g.lon += (p.lon - g.lon) / g.n;
    g.types[p.type] = (g.types[p.type] || 0) + 1;
  }
  for (const g of out) g.type = Object.keys(g.types).sort((a, b) => g.types[b] - g.types[a])[0];
  return out;
}

const collections = (list) => list.reduce((n, r, i) => n + (i === 0 || r.t - list[i - 1].t > BURST_S || r.type !== list[i - 1].type ? 1 : 0), 0);

/** Sitios minados en la sesión: [{ lat, lon, type, rigs, tonnes }]. */
function minedSites(session) {
  if (!session || !session.refined.length) return [];
  const rigs = group(session.refined, session.radius, RIG_M);
  return group(rigs.map((r) => ({ lat: r.lat, lon: r.lon, type: r.type })), session.radius, SITE_M)
    .map((s) => ({ lat: s.lat, lon: s.lon, type: s.type, rigs: Math.min(9, s.n), tonnes: session.refined.filter((r) => r.type === s.type && geo.distance(r.lat, r.lon, s.lat, s.lon, session.radius) <= SITE_M).length }));
}

/** La sesión propia con la forma del archivo del plugin. null si no hay o lleva demasiado parada. */
function liveLike(session, now = Date.now()) {
  if (!session || !session.refined.length || now / 1000 - session.end > IDLE_S) return null;
  const rigs = group(session.refined, session.radius, RIG_M);
  const byType = {};
  for (const r of session.refined) byType[r.type] = (byType[r.type] || 0) + 1;
  const n = collections(session.refined);
  const nn = rigs.map((a) => Math.min(...rigs.filter((b) => b !== a).map((b) => geo.distance(a.lat, a.lon, b.lat, b.lon, session.radius)))).filter(Number.isFinite);
  return {
    saved_at: session.end,
    session: { body: session.body, system: { name: session.system }, start_t: session.start, refined: session.refined, loads: [], srv_type: 'mev_rhino' },
    summary: {
      tonnes: session.refined.length, tonnes_by_type: byType, type_names: session.names, duration_s: session.end - session.start,
      rigs: rigs.length, collections: n, tonnes_per_collection: n ? session.refined.length / n : null,
      rig_list: rigs.map((r) => ({ lat: r.lat, lon: r.lon, type: r.type })),
      spacing: nn.length ? { nn_min_m: Math.min(...nn), nn_mean_m: nn.reduce((a, b) => a + b, 0) / nn.length } : {},
    },
  };
}

/** Mineral y taladros del sitio donde estás, para rellenar el formulario (como el del plugin). */
function suggest(live, pos, radius) {
  const ref = live && live.session && live.session.refined;
  if (!ref || !pos || !radius || live.session.body !== pos.body) return null;
  const near = ref.filter((r) => r.lat != null && r.lon != null && geo.distance(pos.lat, pos.lon, r.lat, r.lon, radius) <= SITE_M).map((r) => ({ ...r, type: typeOf(r.type) }));
  if (!near.length) return null;
  const rigs = group(near, radius, RIG_M);
  const count = {};
  for (const r of near) count[r.type] = (count[r.type] || 0) + 1;
  const mineral = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
  return { mineral, rigs: Math.min(6, rigs.filter((r) => r.type === mineral).length) || null };
}

/** Sitio rentable (ni agotado ni «no rentable») más cercano. sites ya lleva dist (mining.sitesView). */
function nearestUsable(sites) {
  return (sites || []).filter((s) => s.usable && s.dist != null).sort((a, b) => a.dist - b.dist)[0] || null;
}

/** El sitio agotado en el que estás (a menos de SITE_M), para avisar de que se ha regenerado. */
function depletedHere(sites) {
  return (sites || []).filter((s) => s.depleted && s.dist != null && s.dist <= SITE_M).sort((a, b) => a.dist - b.dist)[0] || null;
}

/** Id del mineral de un sitio (la flota lo manda como id o como nombre). minerals: [[id, nombre]]. */
function mineralId(site, minerals = []) {
  const ids = new Map(minerals.map(([id]) => [id, id]));
  for (const [id, n] of minerals) ids.set(n.toLowerCase(), id);
  for (const v of [site.type, site.mineral]) { const k = typeOf(v); const hit = ids.get(k) || ids.get(k.replace(/[^a-z0-9]/g, '')); if (hit) return hit; }
  return null;
}

/**
 * El registro «mark» de un sitio regenerado: con las coordenadas, el mineral, la zona y los taladros del sitio que ya
 * existía (no con tu posición), y la cantidad que ves. null si no estás junto a ese sitio agotado.
 */
function regenForm(sites, key, amount, minerals, density) {
  const s = (sites || []).find((x) => `${x.lat},${x.lon}` === key);
  if (!s || !s.depleted || s.dist == null || s.dist > SITE_M || amount === 'Agotado') return null;
  return { site: s, form: { mineral: mineralId(s, minerals), zone: s.zone ?? '', rigs: s.rigs || 1, one_rig: !!s.one_rig, amount, density: [density, s.density].find((d) => ['Alta', 'Media', 'Baja'].includes(d)) || '' } };
}

/** Ficha de un sitio: lo que dé la flota y, si no, lo tuyo. Lo que no se sabe queda en null. */
function card(site, { prices = {}, perCollection = null, terrain = null, minerals = [] } = {}) {
  if (!site) return null;
  const type = mineralId(site, minerals) || typeOf(site.type || site.mineral);
  const num = (...v) => { for (const x of v) if (Number.isFinite(Number(x)) && Number(x) > 0) return Number(x); return null; };
  const fleetPrice = num(site.price, site.sellPrice, site.sell_price);
  const price = fleetPrice || num(prices[type]);
  const rigs = num(site.maxRigs, site.max_rigs, site.rigs);
  const tpc = num(perCollection) || DEFAULT_T;
  return {
    mineral: site.mineral || site.type || '?', zone: site.zone ?? null,
    price, priceSrc: fleetPrice ? 'flota' : price ? 'venta' : null,
    maxRigs: rigs,
    lapValue: num(site.lapValue, site.value_per_lap, site.valuePerLap) || (price && rigs ? Math.round(price * rigs * tpc) : null),
    terrain: site.terrain || terrain || null,
  };
}

module.exports = { depletedHere, mineralId, regenForm, refined, liveLike, minedSites, suggest, nearestUsable, card, typeOf, isRhino, SITE_M };
