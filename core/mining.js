'use strict';

/**
 * ED BUBBLE · minería.
 *
 * - Superficie (Rhino): lee lo que calcula el plugin Skull Mining de EDMC
 *   (live_session.json y zone_state.json) y los sitios de la flota de la web.
 * - Guía de taladros: distancia a los taladros marcados en la app.
 * - Nave (asteroides): sesión propia a partir del Journal (model.js).
 */

const geo = require('./geo');

/** Zona de una posición: el ancla conocida más cercana del cuerpo, hasta 10 km (como el plugin). */
function zoneAt(anchors, body, lat, lon, radius, maxM = 10000) {
  if (!anchors || !body || lat == null || lon == null || !radius) return null;
  let best = null;
  for (const [key, a] of Object.entries(anchors)) {
    const i = key.lastIndexOf('|');
    if (i < 0 || key.slice(0, i) !== body || !Array.isArray(a)) continue;
    const d = geo.distance(lat, lon, a[0], a[1], radius);
    if (d <= maxM && (!best || d < best.dist)) best = { index: Number(key.slice(i + 1)), dist: d };
  }
  return best ? best.index : null;
}

/** Resumen de la sesión en curso del plugin (live_session.json) para la pantalla. */
function liveView(live, now = Date.now() / 1000) {
  if (!live || !live.session) return null;
  const s = live.session; const sum = live.summary || {};
  const names = sum.type_names || {};
  const byType = Object.entries(sum.tonnes_by_type || {}).map(([k, t]) => ({ key: k, name: names[k] || k, tonnes: t }))
    .sort((a, b) => b.tonnes - a.tonnes);
  const hours = (sum.duration_s || 0) / 3600;
  return {
    body: s.body || null, system: (s.system && (s.system.name || s.system.StarSystem)) || null,
    start: s.start_t || null, savedAt: live.saved_at || null, ageS: live.saved_at ? Math.max(0, now - live.saved_at) : null,
    rigs: sum.rigs ?? null, collections: sum.collections ?? null, tonnes: sum.tonnes ?? 0, byType,
    perHour: hours > 0.05 ? (sum.tonnes || 0) / hours : null, perCollection: sum.tonnes_per_collection ?? null,
    cycleS: sum.cycle_s_median ?? null, terrain: sum.terrain || null, trackM: sum.track_len_m ?? null,
    siteSignal: s.site_signal ?? null, srvType: s.srv_type || null,
    rigList: (sum.rig_list || []).filter((r) => r.lat != null && r.lon != null).map((r) => ({ lat: r.lat, lon: r.lon, type: r.type || null })),
  };
}

/**
 * Guía de taladros: distancia desde la posición actual al taladro más cercano.
 * ok = ya estás a la distancia mínima de todos.
 */
function rigGuide(rigs, pos, radius, minM) {
  if (!pos || pos.lat == null || pos.lon == null || !radius) return null;
  if (!rigs || !rigs.length) return { count: 0, nearest: null, ok: true, minM, rigs: [], northUp: pos.heading == null };
  let nearest = null;
  const all = [];
  rigs.forEach((r, i) => {
    const d = geo.distance(pos.lat, pos.lon, r.lat, r.lon, radius);
    const bearing = geo.bearing(pos.lat, pos.lon, r.lat, r.lon);
    all.push({ index: i + 1, dist: d, rel: pos.heading != null ? geo.relative(bearing, pos.heading) : bearing });
    if (!nearest || d < nearest.dist) nearest = { index: i + 1, dist: d, bearing };
  });
  if (pos.heading != null) nearest.rel = geo.relative(nearest.bearing, pos.heading);
  // rigs: todos los taladros con distancia y ángulo respecto a tu rumbo (para dibujar el mapa de la guía)
  return { count: rigs.length, nearest, ok: nearest.dist >= minM, missing: Math.max(0, minM - nearest.dist), minM, rigs: all, northUp: pos.heading == null };
}

/** Sitios de la vez anterior por colocar: distancia y ángulo desde tu posición, el más cercano primero. */
function ghostView(ghosts, pos, radius) {
  if (!ghosts || !ghosts.length || !pos || pos.lat == null || !radius) return [];
  return ghosts.map((g, i) => {
    const bearing = geo.bearing(pos.lat, pos.lon, g.lat, g.lon);
    return { index: i + 1, lat: g.lat, lon: g.lon, dist: geo.distance(pos.lat, pos.lon, g.lat, g.lon, radius), rel: pos.heading != null ? geo.relative(bearing, pos.heading) : bearing };
  }).sort((a, b) => a.dist - b.dist);
}

/** Sitios de la flota con distancia y dirección desde tu posición, del más cercano al más lejano. */
function sitesView(sites, pos, radius) {
  const list = (sites || []).filter((s) => s.lat != null && s.lon != null).map((s) => {
    const out = { ...s, usable: !s.depleted && !s.notWorth };
    if (pos && pos.lat != null && radius) {
      out.dist = geo.distance(pos.lat, pos.lon, s.lat, s.lon, radius);
      out.bearing = geo.bearing(pos.lat, pos.lon, s.lat, s.lon);
      if (pos.heading != null) out.rel = geo.relative(out.bearing, pos.heading);
    }
    return out;
  });
  return list.sort((a, b) => (a.dist ?? 1e12) - (b.dist ?? 1e12));
}

/**
 * Cuerpo en el que vas a minar. En la superficie (con latitud y longitud) manda el cuerpo donde estás; antes de bajar,
 * manda el planeta que tienes fijado como destino en este sistema, aunque sigas cerca de otro; sin destino, el cuerpo
 * en el que estás o al que te acercas.
 */
function mineBody(st) {
  const clean = (x) => (x ? String(x).trim() : null);
  const here = clean(st.status.bodyName) || (st.location.approach && st.location.approach.body) || null;
  const onSurface = !!(st.status.flags && st.status.flags.hasLatLong);
  if (here && onSurface) return here;
  const d = st.destination || {};
  if (d.body != null && d.system != null && d.system === st.location.systemAddress) {
    const hit = Object.entries(st.bodies || {}).find(([, b]) => b.id === d.body);
    if (hit) return hit[0];
    const sp = ((st.exploration && st.exploration.spansh && st.exploration.spansh.bodies) || []).find((b) => b.bodyId === d.body);
    const name = sp ? sp.name : clean(d.name);
    if (name) return name;
  }
  return here;
}

/** Minerales que acepta la web de la flota (mismos ids que el plugin Skull Mining). */
const MINERALS = [['monazite', 'Monacita'], ['alexandrite', 'Alejandrita'], ['grandidierite', 'Grandidierita'], ['iridium', 'Iridio'],
  ['periclasedunite', 'Dunita de periclasa'], ['thortveitite', 'Thortveitita'], ['serendibite', 'Serendibita'], ['rhodplumsite', 'Rhodplumsita'],
  ['diamond', 'Diamante'], ['lowtemperaturediamond', 'Diamantes de baja temp.'], ['sapphire', 'Zafiro'], ['ruby', 'Rubí'], ['helium', 'Helio'],
  ['helium3', 'Helio-3'], ['bastnasite', 'Bastnasita'], ['platinum', 'Platino'], ['osmium', 'Osmio'], ['tritium', 'Tritio'], ['palladium', 'Paladio'],
  ['gold', 'Oro'], ['quartzpyroxenite', 'Piroxenita de cuarzo'], ['jadeite', 'Jadeíta'], ['deuterium', 'Deuterio'], ['magnesite', 'Magnesita'],
  ['silver', 'Plata'], ['olivine', 'Olivino'], ['samarium', 'Samario'], ['tantalum', 'Tantalio'], ['thorium', 'Torio'], ['uranium', 'Uranio'],
  ['titanium', 'Titanio'], ['uraninite', 'Uraninita'], ['methanolmonohydratecrystals', 'Cristales de metanol'], ['hematite', 'Hematita'],
  ['lithium', 'Litio'], ['copper', 'Cobre'], ['water', 'Agua']];
const AMOUNTS = ['Alta', 'Media', 'Baja', 'Agotado'];
const DENSITIES = ['Alta', 'Media', 'Baja'];

/** Registro «mark» que espera la web de la flota (como el formulario del plugin). null + error si algo no vale. */
function markRecord(f, pos, ctx, now) {
  if (!pos) return { error: 'Para marcar el sitio tienes que estar en la superficie' };
  if (!f || !MINERALS.some((m) => m[0] === f.mineral)) return { error: 'Elige el mineral del sitio' };
  if ((f.amount && !AMOUNTS.includes(f.amount)) || (f.density && !DENSITIES.includes(f.density))) return { error: 'Valor no válido' };
  const one = !!f.one_rig;
  const rigs = one ? 1 : Math.max(0, Math.min(9, Math.round(Number(f.rigs) || 0))) || null;
  const zone = f.zone === '' || f.zone == null ? null : Number(f.zone);
  return { rec: { time: new Date(now).toISOString().replace(/\.\d+Z$/, 'Z'), cmdr: ctx.cmdr, system: ctx.system, body: pos.body,
    zone: Number.isFinite(zone) ? zone : null, lat: pos.lat, lon: pos.lon, planet_radius_m: pos.radius, type: f.mineral, rigs,
    amount: f.amount || null, density: f.density || null, session_tonnes: 0, one_rig: one,
    planet_class: null, gravity_g: null, temp_k: null, volcanism: null, mining_locations_on_body: null, site_signal: null } };
}

module.exports = { mineBody, zoneAt, liveView, rigGuide, ghostView, sitesView, MINERALS, AMOUNTS, DENSITIES, markRecord };
