'use strict';

/**
 * ED BUBBLE · ubicaciones de plantas conocidas por otros comandantes (Canonn, https://canonn.science).
 * Endpoint público de lectura: query/getSystemPoi?system=NOMBRE&odyssey=Y (el mismo que usa SrvSurvey para sus plantas).
 * Respuesta: { codex: [...], ScanOrganic: [...], SAAsignals: [...] }; cada fila de planta lleva body (el cuerpo SIN el nombre del sistema,
 * p. ej. «C 3 a»), english_name, hud_category «Biology» y latitude/longitude como TEXTO (a veces null).
 * Las posiciones son donde estaba el comandante al escanear, no la planta exacta.
 * Se pide una vez por sistema (caché en memoria y en disco) y cualquier fallo se queda en «sin datos».
 */

const BASE = 'https://us-central1-canonn-api-236217.cloudfunctions.net/query/getSystemPoi';
const UA = 'ED-BUBBLE (https://github.com/Adderloops/ed-bubble)';
const TIMEOUT = 12000;
const TTL = 6 * 3600 * 1000; // las posiciones casi no cambian
const FAIL_WAIT = 5 * 60 * 1000;
const MAX_SYSTEMS = 60;

/** Del JSON de Canonn: { bodies: { 'Sistema C 3 a': [{ species, variant, lat, lon }] }, bio: { 'Sistema C 3 a': n } } */
function parse(json, system) {
  const out = { system, bodies: {}, bio: {} };
  if (!json || typeof json !== 'object') return out;
  const full = (b) => (b == null || b === '' ? null : String(b).toLowerCase().startsWith(String(system).toLowerCase()) ? String(b) : `${system} ${b}`);
  const seen = new Set();
  const add = (row, isScan) => {
    if (!row || row.hud_category !== 'Biology') return;
    const lat = Number(row.latitude); const lon = Number(row.longitude);
    const body = full(row.body);
    if (!body || row.latitude == null || row.longitude == null || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
    const parts = String(row.english_name || '').split(' - ');
    const species = parts[0].trim(); if (!species) return;
    const k = `${body}|${species}|${lat.toFixed(4)}|${lon.toFixed(4)}`;
    if (seen.has(k)) return; seen.add(k);
    (out.bodies[body] = out.bodies[body] || []).push({ species, variant: isScan && parts[1] ? parts[1].trim() : null, lat, lon });
  };
  for (const r of json.codex || []) add(r, false);
  for (const r of json.ScanOrganic || []) add(r, true);
  for (const r of json.SAAsignals || []) {
    if (r && r.hud_category === 'Biology' && r.body) { const b = full(r.body); out.bio[b] = Math.max(out.bio[b] || 0, Number(r.count) || 0); }
  }
  return out;
}

const near = (a, b) => Math.abs(a.lat - b.lat) < 1e-3 && Math.abs(a.lon - b.lon) < 1e-3; // ~40 m en un planeta de 2400 km

/**
 * Junta las plantas de Canonn con las especies que ya trae Spansh para un cuerpo (sin sustituirlas ni repetir la misma planta).
 * species: [{ species, value?, count?, points:[{lat,lon,src?}] }] -> devuelve una lista nueva; cada punto lleva src: 'spansh' | 'canonn' | 'ambos'.
 */
function merge(species, plants, valueOf) {
  const out = (species || []).map((x) => {
    const pts = (x.points && x.points.length ? x.points : x.lat != null && x.lon != null ? [{ lat: x.lat, lon: x.lon }] : []).map((p) => ({ ...p, src: p.src || 'spansh' }));
    return { ...x, points: pts };
  });
  for (const pl of plants || []) {
    let x = out.find((y) => String(y.species).toLowerCase() === pl.species.toLowerCase());
    if (!x) out.push(x = { species: pl.species, genus: null, value: valueOf ? valueOf(pl.species) : null, count: 0, points: [] });
    const dup = x.points.find((p) => near(p, pl));
    if (dup) { if (dup.src === 'spansh') dup.src = 'ambos'; continue; }
    x.points.push({ lat: pl.lat, lon: pl.lon, src: 'canonn', variant: pl.variant || undefined });
    x.count = (x.count || 0) + 1;
  }
  return out.filter((x) => x.points.length);
}

/** Cliente con caché. opts: { fetchImpl, log, load(): objeto guardado, save(obj) }. */
function createClient(opts = {}) {
  const fetchImpl = opts.fetchImpl || ((...a) => fetch(...a));
  const log = opts.log || (() => {});
  const mem = new Map(); // sistema(min) -> { at, data }
  const pending = new Map();
  let failUntil = 0; let failLogged = false;
  try { const d = opts.load && opts.load(); if (d && typeof d === 'object') for (const [k, v] of Object.entries(d)) if (v && v.data) mem.set(k, v); } catch (e) { /* sin caché de disco */ }
  const persist = () => {
    if (!opts.save) return;
    const keep = [...mem.entries()].sort((a, b) => b[1].at - a[1].at).slice(0, MAX_SYSTEMS);
    try { opts.save(Object.fromEntries(keep)); } catch (e) { /* no pasa nada */ }
  };

  /** Plantas del sistema ({bodies, bio}) o null si no hay red / no se conoce. Una sola consulta por sistema. */
  async function system(name) {
    const sys = String(name || '').trim(); if (!sys) return null;
    const key = sys.toLowerCase();
    const c = mem.get(key);
    if (c && Date.now() - c.at < TTL) return c.data;
    if (pending.has(key)) return pending.get(key);
    if (Date.now() < failUntil) return c ? c.data : null;
    const p = (async () => {
      try {
        const res = await fetchImpl(`${BASE}?system=${encodeURIComponent(sys)}&odyssey=Y`, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT) });
        if (!res.ok) throw new Error(`Canonn respondió ${res.status}`);
        const data = parse(await res.json(), sys);
        mem.set(key, { at: Date.now(), data }); persist(); failLogged = false;
        return data;
      } catch (e) {
        failUntil = Date.now() + FAIL_WAIT;
        if (!failLogged) { failLogged = true; log(`[canonn] sin datos de plantas: ${e.message}`); }
        return c ? c.data : null;
      } finally { pending.delete(key); }
    })();
    pending.set(key, p);
    return p;
  }
  return { system };
}

module.exports = { parse, merge, createClient, BASE };
