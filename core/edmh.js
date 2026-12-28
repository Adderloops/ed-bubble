'use strict';

/**
 * Importar builds de Elite Dangerous Odyssey Materials Helper (EDMH), la opción «copy ship to clipboard».
 *
 * Lo que copia EDMH es un enlace corto («https://link.edomh.nl/XXXX») que redirige (302, cabecera Location)
 * a «edomh://ship/?DATOS»; DATOS es base64 (url-safe) de JSON comprimido con zlib:
 *   { event: 'ship', version: 3, shipConfiguration: { name, shipType: 'EXPLORER_NX', hardpointSlots, utilitySlots,
 *     coreSlots, optionalSlots } }
 * cada ranura: { index, id: 'PULSE_LASER_1_F_F', modification: [{ type: 'HEAVY_DUTY', grade: 'GRADE_5' }],
 *   experimentalEffect: [{ type: 'SUPER_CAPACITOR' }] }.
 * Los ids y los nombres de ingeniería son de EDMH (no del diario): aquí se traducen a los del juego con los
 * nombres de módulo de shipdata.json y los de las recetas de core/shipblueprints.js.
 * Formato visto en enlaces reales (Caspian, 2026-12-28); el código de EDMH es público (jixxed/ed-odyssey-materials-helper)
 * pero el modelo de naves vive en otra librería suya.
 */

const zlib = require('zlib');
const builds = require('./builds');
const bp = require('./shipblueprints');

const SHORT = /https?:\/\/link\.edomh\.nl\/[A-Za-z0-9_-]+/i;
const DEEP = /edomh:\/\/ship\/?\?([A-Za-z0-9_\-+/=%]+)/i;
const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** ¿Lo copiado parece un enlace de EDMH? */
const isLink = (text) => SHORT.test(String(text || '')) || DEEP.test(String(text || ''));

/** Cabecera Location de un enlace corto (sin seguirla: apunta a un esquema edomh:// que no es web). */
async function resolveShort(url, fetchImpl) {
  const res = await fetchImpl(url, { redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'ED-BUBBLE' } });
  const loc = res.headers && res.headers.get ? res.headers.get('location') : null;
  if (!loc || !DEEP.test(loc)) throw new Error('El enlace de EDMH no se pudo abrir. Copia la nave otra vez con «copy ship to clipboard».');
  return loc;
}

/** Datos de la nave a partir de un enlace edomh://ship/?… (síncrono). */
function decodeDeep(text) {
  const m = DEEP.exec(String(text || ''));
  if (!m) return null;
  const b64 = decodeURIComponent(m[1]).replace(/-/g, '+').replace(/_/g, '/');
  const raw = zlib.inflateSync(Buffer.from(b64, 'base64'), { maxOutputLength: 4 * 1024 * 1024 });
  return JSON.parse(raw.toString('utf8'));
}

/* ---------- Naves ---------- */
function shipKey(type, D) {
  const t = String(type || '').toLowerCase();
  if (D.ships[t]) return t;
  const flat = norm(t);
  for (const k of Object.keys(D.ships)) if (norm(k) === flat) return k;
  for (const [k, s] of Object.entries(D.ships)) if (norm(s.n) === flat) return k;
  return null;
}

/* ---------- Módulos ---------- */
// Letra de calidad → clase; los módulos del catálogo traen la letra en m.r
const STD = { POWER_PLANT: 'Power Plant', THRUSTERS: 'Thrusters', FRAME_SHIFT_DRIVE: 'Frame Shift Drive', FRAME_SHIFT_DRIVE_OVERCHARGE: 'Frame Shift Drive (SCO)', LIFE_SUPPORT: 'Life Support', POWER_DISTRIBUTOR: 'Power Distributor', SENSORS: 'Sensors', FUEL_TANK: 'Fuel Tank', FRAME_SHIFT_DRIVE_BOOSTER: 'Guardian FSD Booster', FIGHTER_HANGAR: 'Vessel Hangar' };

function findModule(D, id) {
  const raw = String(id || '');
  const mkii = /_MK_II\b/.test(raw);
  let s = raw.replace(/_MK_II\b/, '').replace(/_V\d+_PRE$/, '');
  // casos sin tamaño en el nombre
  if (/^ADVANCED_DOCKING_COMPUTER$/.test(s)) return 'int_dockingcomputer_advanced';
  if (/^STANDARD_DOCKING_COMPUTER$/.test(s)) return 'int_dockingcomputer_standard';
  if (/^SUPERCRUISE_ASSIST$/.test(s)) return 'int_supercruiseassist';
  if (/^CARGO_HATCH$/.test(s)) return null;
  // blindaje: EXPLORER_NX_ARMOUR_GRADE_2 → explorer_nx_armour_grade2
  if (/_ARMOUR_/.test(s)) { const k = s.toLowerCase().replace('grade_', 'grade'); return D.modules[k] ? k : null; }
  let m = /^(.+?)_(\d)_([FGT])_([A-I])$/.exec(s); // armas: PULSE_LASER_1_F_F → clase, montaje, calidad
  let name; let size; let rating; let mount = null;
  if (m) { name = m[1]; size = Number(m[2]); mount = { F: 'Fixed', G: 'Gimballed', T: 'Turreted' }[m[3]]; rating = m[4]; } else {
    m = /^(.+?)_(\d)_([A-I])$/.exec(s);
    if (!m) return null;
    name = m[1]; size = Number(m[2]); rating = m[3];
  }
  const want = norm(STD[name] || (name === 'DETAILED_SURFACE_SCANNER' ? 'Detailed Surface Scanner' : name.replace(/_/g, ' ')));
  const cands = Object.entries(D.modules).filter(([, mod]) => {
    const nm = norm(mod.n);
    // las variantes Mk II llevan más palabras en medio («Mk II Gravity Optimised Thrusters»): vale el final del nombre
    if (nm !== want && !(mkii && nm.startsWith('mkii') && nm.endsWith(want))) return false;
    if (mod.cl != null && Number(mod.cl) !== size && !(size === 0 && mod.c === 'utility')) return false;
    if (mount && mod.m !== mount) return false;
    if (mod.r && mod.r !== rating) return false;
    return true;
  }).map(([k]) => k);
  if (!cands.length) return null;
  const pick = cands.filter((k) => /^mk ?ii /i.test(D.modules[k].n) === mkii);
  return (pick.length ? pick : cands).sort((a, b) => /_free$/.test(a) - /_free$/.test(b) || a.length - b.length)[0];
}

/* ---------- Ingeniería ---------- */
function moduleKey(D, item) {
  const mod = D.modules[item];
  if (!mod) return null;
  if (/_armour_/i.test(item)) return 'Armour';
  const n = norm(mod.n.replace(/ \(SCO\)$/, ''));
  for (const k of Object.keys(bp.MODULE_RECIPES)) if (norm(k) === n || (n.startsWith('mkii') && n.endsWith(norm(k)))) return k;
  return null;
}
/** Receta (id de bp.BLUEPRINTS) cuyo nombre aparece en el tipo de EDMH; gana la que aparece antes y, a igualdad, la más larga. */
function matchBlueprint(key, type) {
  const r = bp.MODULE_RECIPES[key];
  if (!r) return null;
  const t = norm(String(type).replace(/FSD/g, ''));
  let best = null;
  for (const id of r.bp) {
    const nm = norm(bp.BLUEPRINTS[id].name.replace(/FSD/gi, ''));
    const at = nm ? t.indexOf(nm) : -1;
    if (at < 0) continue;
    if (!best || at < best.at || (at === best.at && nm.length > best.len)) best = { id, at, len: nm.length };
  }
  return best ? best.id : null;
}
function matchSpecial(key, type) {
  const r = bp.MODULE_RECIPES[key];
  if (!r) return null;
  const t = norm(type);
  for (const id of r.sp) {
    const nm = norm(bp.SPECIALS[id].name);
    if (nm === t || nm === `${t}s` || `${nm}s` === t || nm.startsWith(t) || t.startsWith(nm)) return id;
  }
  return null;
}
function engOf(D, item, slot) {
  const mod = (slot.modification || [])[0];
  if (!mod) return null;
  const key = moduleKey(D, item);
  const level = Number(String(mod.grade || '').replace(/\D/g, '')) || null;
  const fx = (slot.experimentalEffect || [])[0];
  const bpId = key ? matchBlueprint(key, mod.type) : null;
  const spId = fx && key ? matchSpecial(key, fx.type) : null;
  return { bp: bpId || String(mod.type), level, exp: spId || (fx ? String(fx.type) : null) };
}

/**
 * Convierte la nave de EDMH en una build de ED BUBBLE: { ship, shipName, name, app, modules: [{ slot, item, eng }], skipped }.
 * Los módulos que no se reconocen se anotan en skipped (id de EDMH) para avisar al usuario.
 */
function toBuild(data, D) {
  const sc = data && data.shipConfiguration;
  if (!sc || !sc.shipType) throw new Error('Ese enlace de EDMH no trae una nave.');
  const ship = shipKey(sc.shipType, D);
  if (!ship) throw new Error(`No conozco la nave «${sc.shipType}» de EDMH.`);
  const tpl = builds.slotsFor(ship) || [];
  const core = tpl.filter((t) => t.group === 'core');
  const hard = tpl.filter((t) => t.group === 'hard' && t.size > 0);
  const util = tpl.filter((t) => t.group === 'hard' && t.size === 0);
  const opt = tpl.filter((t) => t.group === 'opt');
  const lists = [[sc.coreSlots, core], [sc.hardpointSlots, hard], [sc.utilitySlots, util], [sc.optionalSlots, opt]];
  const modules = []; const skipped = [];
  for (const [src, slots] of lists) {
    for (const x of src || []) {
      const t = slots[x.index];
      const item = findModule(D, x.id);
      if (!t || !item) { if (x.id && !/^CARGO_HATCH$/.test(x.id)) skipped.push(x.id); continue; }
      modules.push({ slot: t.slot, item, eng: engOf(D, item, x) });
    }
  }
  if (!modules.length) throw new Error('No he podido leer ningún módulo de esa nave de EDMH.');
  return { ship, shipName: D.ships[ship].n, name: String(sc.name || '').replace(/\s*\(SLEF\)\s*$/, '').trim() || null, app: 'EDMH', modules, skipped };
}

/** Texto copiado → build. fetchImpl solo hace falta para enlaces cortos. */
async function parse(text, D, fetchImpl) {
  const t = String(text || '');
  let deep = DEEP.exec(t) ? t : null;
  if (!deep) {
    const s = SHORT.exec(t);
    if (!s) throw new Error('No es un enlace de EDMH.');
    deep = await resolveShort(s[0], fetchImpl);
  }
  let data;
  try { data = decodeDeep(deep); } catch (e) { throw new Error('No he podido leer ese enlace de EDMH. Copia la nave otra vez con «copy ship to clipboard».'); }
  return toBuild(data, D);
}

module.exports = { isLink, parse, toBuild, decodeDeep, resolveShort, findModule };
