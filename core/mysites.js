'use strict';

/**
 * ED BUBBLE · sitios de minería marcados por el propio comandante (sin necesidad de Skull Mining).
 * Almacén: { "sistema|cuerpo": [ { id, lat, lon, type, rigs, zone, amount, density, one_rig, time } ] }.
 * Se ven en la lista, el radar y el overlay junto a los de la flota (con etiqueta «PROPIO»).
 */

const geo = require('./geo');

const MAX_PER_BODY = 200;
const DUP_M = 30; // marcar otra vez el mismo mineral a menos de esto sustituye al anterior
const keyOf = (system, body) => `${system || '?'}|${body || '?'}`;

/** Añade (o actualiza) el sitio de un registro de mining.markRecord. Devuelve el almacén nuevo. */
function add(store, rec, radius) {
  const key = keyOf(rec.system, rec.body);
  const list = (store[key] || []).filter((s) => !(s.type === rec.type && radius && geo.distance(s.lat, s.lon, rec.lat, rec.lon, radius) < DUP_M));
  list.push({ id: `${rec.time}|${rec.lat.toFixed(6)},${rec.lon.toFixed(6)}`, lat: rec.lat, lon: rec.lon, type: rec.type, rigs: rec.rigs, zone: rec.zone, amount: rec.amount, density: rec.density, one_rig: !!rec.one_rig, time: rec.time });
  return { ...store, [key]: list.slice(-MAX_PER_BODY) };
}

/** Guarda como sitios propios los depósitos minados (sin Skull Mining). Si ya hay uno del mismo mineral a menos de maxM, solo sube sus taladros. */
function addMined(store, system, body, mined, radius, now, maxM = 150) {
  const key = keyOf(system, body);
  let list = store[key] || []; let changed = false;
  for (const m of mined) {
    const same = list.find((s) => s.type === m.type && radius && geo.distance(s.lat, s.lon, m.lat, m.lon, radius) <= maxM);
    if (!same) { list = [...list, { id: `mined|${m.lat.toFixed(6)},${m.lon.toFixed(6)}`, lat: m.lat, lon: m.lon, type: m.type, rigs: m.rigs, zone: m.zone ?? null, time: new Date(now).toISOString() }]; changed = true; }
    else if ((m.rigs || 0) > (same.rigs || 0)) { list = list.map((s) => (s === same ? { ...s, rigs: m.rigs } : s)); changed = true; }
  }
  return changed ? { ...store, [key]: list.slice(-MAX_PER_BODY) } : store;
}

/** Quita un sitio propio por su id. */
function remove(store, id) {
  const out = {}; let changed = false;
  for (const [k, list] of Object.entries(store)) { const l = list.filter((s) => s.id !== id); if (l.length !== list.length) changed = true; out[k] = l; }
  return changed ? out : store;
}

/**
 * Los sitios propios de un cuerpo en el mismo formato que los de la flota (los que ya tenga la flota, a menos de DUP_M, no se repiten).
 * names: [[id, nombre]] de los minerales.
 */
function view(store, system, body, names, fleet, radius) {
  const nm = new Map(names || []);
  const f = (fleet || []).filter((s) => s.lat != null && s.lon != null);
  return (store[keyOf(system, body)] || [])
    .filter((s) => !(radius && f.some((q) => (q.type === s.type || q.mineral === s.type) && geo.distance(q.lat, q.lon, s.lat, s.lon, radius) < DUP_M)))
    .map((s) => ({ ...s, mineral: nm.get(s.type) || s.type, own: true, depleted: s.amount === 'Agotado', notWorth: false }));
}

module.exports = { add, addMined, remove, view, keyOf };
