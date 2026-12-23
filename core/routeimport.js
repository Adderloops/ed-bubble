'use strict';

/*
 * ED BUBBLE · importar rutas exportadas por otros programas (CSV o JSON).
 * Entiende el Exact Plotter y el Neutron Plotter de Spansh (CSV y JSON), y de forma tolerante
 * cualquier CSV/JSON con una columna o campo con el nombre del sistema (SrvSurvey, OD Explorer…).
 * Devuelve { ok, route: { from, to, range, jumps: [{ system, jumps, neutron, left, dist, ... }] }, format } o { ok:false, error }.
 * Es la misma forma que state.neutron, así que la ruta importada se sigue sola al saltar.
 */

const MAX_JUMPS = 5000;

/** CSV con comillas; separador , ; o tabulador (el que más aparezca en la cabecera). */
function parseCsv(text) {
  const t = String(text).replace(/^﻿/, '');
  const head = t.split(/\r?\n/, 1)[0] || '';
  const sep = [',', ';', '\t'].map((c) => [c, head.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = []; let cell = ''; let q = false;
  for (let i = 0; i < t.length; i += 1) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i += 1; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i += 1; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => String(x).trim() !== ''));
}

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const num = (v) => { if (v == null || v === '') return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const yes = (v) => v === true || /^(yes|si|sí|true|1|y)$/i.test(String(v == null ? '' : v).trim());
const NAME_KEYS = ['systemname', 'system', 'name', 'starsystem', 'sistema', 'nombre', 'target', 'destination'];

function pick(obj, keys) {
  const m = {}; Object.keys(obj).forEach((k) => { m[norm(k)] = obj[k]; });
  for (const k of keys) if (m[k] !== undefined && m[k] !== null && m[k] !== '') return m[k];
  return undefined;
}

/** Filas (objetos con claves libres) -> saltos. */
function fromRecords(recs) {
  const jumps = [];
  for (const r of recs) {
    const name = pick(r, NAME_KEYS);
    if (name == null || typeof name === 'object') continue;
    const system = String(name).trim();
    if (!system) continue;
    const dist = num(pick(r, ['distance', 'distancetoarrival', 'distancejumped', 'dist', 'ly']));
    const left = num(pick(r, ['distanceremaining', 'distanceleft', 'distancetodestination', 'remaining', 'left']));
    const nj = num(pick(r, ['jumps', 'saltos']));
    const j = { system, jumps: nj != null ? nj : (jumps.length ? 1 : 0), neutron: yes(pick(r, ['neutronstar', 'hasneutron', 'neutron'])), left, dist: jumps.length ? dist : null };
    const fuelLeft = num(pick(r, ['fuelleft', 'fuelintank'])); const fuelUsed = num(pick(r, ['fuelused']));
    if (fuelLeft != null) j.fuel = fuelLeft;
    if (fuelUsed != null) j.fuelUsed = fuelUsed;
    const ref = pick(r, ['refuel', 'mustrefuel']); if (ref !== undefined && yes(ref)) j.refuel = true;
    const inj = pick(r, ['inject', 'mustinject']); if (inj !== undefined && (yes(inj) || num(inj) > 0)) j.inject = true;
    const x = num(pick(r, ['x'])); const y = num(pick(r, ['y'])); const z = num(pick(r, ['z']));
    if (x != null && y != null && z != null) j.pos = [x, y, z];
    jumps.push(j);
  }
  return jumps;
}

function finish(jumps, format, extra = {}) {
  if (jumps.length < 2) return { ok: false, error: 'La ruta importada necesita al menos dos sistemas' };
  if (jumps.length > MAX_JUMPS) return { ok: false, error: `Demasiados sistemas (${jumps.length}); el máximo es ${MAX_JUMPS}` };
  // si el archivo no trae la distancia que queda, se calcula con las coordenadas (si las hay) o se deja vacía
  if (jumps.every((j) => j.left == null) && jumps.every((j) => j.pos)) {
    let acc = 0;
    for (let i = jumps.length - 1; i >= 0; i -= 1) {
      jumps[i].left = acc;
      if (i > 0) { const a = jumps[i - 1].pos; const b = jumps[i].pos; acc += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
    }
  }
  jumps.forEach((j) => { delete j.pos; if (j.fuel == null) delete j.fuel; if (j.fuelUsed == null) delete j.fuelUsed; });
  return { ok: true, format, route: { from: jumps[0].system, to: jumps[jumps.length - 1].system, range: null, efficiency: null, total: jumps.length - 1, imported: true, ...extra, jumps } };
}

function fromJson(data) {
  if (data && data.result && Array.isArray(data.result.jumps)) { // Spansh Exact Plotter
    const p = data.parameters || {};
    const jumps = data.result.jumps.map((j) => ({ system: j.name, jumps: 1, neutron: !!j.has_neutron, left: num(j.distance_to_destination), dist: num(j.distance), fuel: num(j.fuel_in_tank), fuelUsed: num(j.fuel_used), refuel: !!j.must_refuel, inject: !!j.must_inject, pos: [j.x, j.y, j.z] })).filter((j) => j.system);
    if (jumps.length) jumps[0].jumps = 0;
    const r = finish(jumps, 'spansh-exact');
    if (r.ok) { r.route.range = null; if (p.max_fuel_per_jump) r.route.maxFuelPerJump = p.max_fuel_per_jump; }
    return r;
  }
  if (data && data.result && Array.isArray(data.result.system_jumps)) { // Spansh Neutron Plotter
    const R = data.result;
    const r = finish(R.system_jumps.map((j) => ({ system: j.system, jumps: j.jumps || 0, neutron: !!j.neutron_star, left: num(j.distance_left), dist: num(j.distance_jumped) })), 'spansh-neutron');
    if (r.ok && num(R.range)) r.route.range = num(R.range);
    return r;
  }
  let arr = null;
  if (Array.isArray(data)) arr = data;
  else if (data && typeof data === 'object') for (const k of ['route', 'Route', 'jumps', 'systems', 'waypoints', 'result', 'data']) { if (Array.isArray(data[k])) { arr = data[k]; break; } if (data[k] && Array.isArray(data[k].jumps)) { arr = data[k].jumps; break; } }
  if (!arr) return { ok: false, error: 'No encuentro una lista de sistemas en el JSON' };
  const recs = arr.map((x) => (typeof x === 'string' ? { name: x } : x)).filter((x) => x && typeof x === 'object');
  return finish(fromRecords(recs), 'json');
}

function fromCsv(text) {
  const rows = parseCsv(text);
  if (!rows.length) return { ok: false, error: 'El archivo está vacío' };
  const head = rows[0].map(norm);
  if (head.some((h) => NAME_KEYS.includes(h))) {
    const recs = rows.slice(1).map((r) => { const o = {}; rows[0].forEach((h, i) => { o[h] = r[i]; }); return o; });
    const r = finish(fromRecords(recs), head.includes('fuelleft') || head.includes('refuel') ? 'spansh-exact' : head.includes('jumps') ? 'spansh-neutron' : 'csv');
    return r;
  }
  // sin cabecera: un sistema por línea (primera columna)
  return finish(rows.map((r, i) => ({ system: String(r[0]).trim(), jumps: i ? 1 : 0, neutron: false, left: null, dist: null })).filter((j) => j.system), 'lista');
}

/** text: contenido del archivo; name: nombre del archivo (solo para decidir CSV/JSON si hace falta). */
function parseRoute(text, name = '') {
  const s = String(text || '').replace(/^﻿/, '');
  if (!s.trim()) return { ok: false, error: 'El archivo está vacío' };
  const looksJson = /^[\s]*[[{]/.test(s) || /\.json$/i.test(name);
  if (looksJson) { try { return fromJson(JSON.parse(s)); } catch (e) { if (/\.json$/i.test(name)) return { ok: false, error: 'JSON no válido' }; } }
  return fromCsv(s);
}

module.exports = { parseRoute, parseCsv, fromJson };
