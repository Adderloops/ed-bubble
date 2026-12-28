'use strict';

/**
 * Ruta de ingenieros para una build: qué ingenieros visitar y en qué orden para dejar la nave como la build
 * con el recorrido más corto (años luz en línea recta entre sus sistemas), empezando donde está el jugador.
 *
 * Datos: core/shipengineers.js (qué módulos mejora cada ingeniero y hasta qué grado) y core/data/engineer-coords.json
 * (coordenadas de los 25 sistemas, sacadas de Spansh). El tiempo real de viaje depende del FSD y de las rutas;
 * la distancia es la mejor aproximación sin conocer eso.
 *
 * Método: cubrir todos los módulos con ingenieros (cobertura de conjuntos) y ordenar las paradas; se prueban muchas
 * combinaciones al azar (con semilla fija, así el resultado no cambia entre ejecuciones), se mejora cada orden con 2-opt
 * y se queda la más corta. Un ingeniero que aún no tienes desbloqueado, o al que le falta rango para el grado pedido,
 * cuesta más (sumas en PENALTY) para que solo se use si no hay otra forma de cubrir ese módulo.
 *
 * Burbuja y Colonia están a 22.000 años luz: la ruta solo usa ingenieros de la zona donde estás. Si el grado que
 * pide la build solo lo da uno de la otra zona, se hace aquí el grado más alto posible y se avisa (far).
 */

const se = require('./shipengineers');
const COORDS = require('./data/engineer-coords.json');

const PENALTY = { locked: 900, rank: 250 };
const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Nombre de módulo de shipengineers.js (en inglés) para un módulo del juego, o null si ningún ingeniero lo mejora. */
function engineerModule(D, item) {
  const mod = D.modules[item];
  if (!mod) return null;
  if (/_armour_/i.test(item)) return 'Armour';
  const n = norm(mod.n.replace(/ \(SCO\)$/, ''));
  for (const k of Object.keys(se.MODULES)) if (norm(k) === n || (n.startsWith('mkii') && n.endsWith(norm(k)))) return k;
  return null;
}

/** Trabajo pendiente: [{ slot, item, module, level, eng }] de la lista de deseos que pide ingeniería y aún no está hecho. */
function jobs(build, D, done) {
  const out = [];
  for (const it of build.wish || []) {
    if (!it.eng || !it.eng.bp || it.kind === 'remove') continue;
    if (done && done(it)) continue;
    const module = engineerModule(D, it.item);
    if (!module) continue;
    out.push({ slot: it.slot, item: it.item, module, level: Number(it.eng.level) || 5, eng: it.eng, now: it.fromEng || null });
  }
  return out;
}

function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/**
 * build: { wish }, D: shipdata, ranks: state.engineering.ranks, start: [x,y,z] | null, done(it): ya hecho.
 * Devuelve { total, stops: [{ name, site, system, permit, colonia, dist, status, rank, unlock, mods: [{ slot, item, eng, far }] }], unsolved: [jobs],
 *   rest: [{ slot, item, eng, far }] }. far = { max, level, who, colonia }: aquí solo hasta max; el grado level lo hacen who.
 * rest son los que ya tienen aquí todo lo posible.
 */
function plan(build, D, ranks, start, done) {
  let J = jobs(build, D, done);
  if (!J.length) return { total: 0, stops: [], unsolved: [], rest: [] };
  const list = se.shipList(ranks || {}, null);
  const pos = (e) => COORDS[e.system];
  // coste extra de usar a un ingeniero para un trabajo
  const extra = (e, j) => {
    if (e.status === 'unlocked') return e.rank != null && e.rank < j.level ? PENALTY.rank : 0;
    return PENALTY.locked;
  };
  // zona: en Colonia o (lo normal) en la burbuja
  const inColonia = !!start && dist(start, COORDS.Luchtaine) < 2000;
  const gradeOf = (e, module) => { const m = e.mods.find((x) => x.key === module); return m && pos(e) ? m.grade : 0; };
  const rest = [];
  J = J.filter((j) => {
    const local = list.filter((e) => !!e.colonia === inColonia && gradeOf(e, j.module));
    if (!local.length) return true; // nadie de tu zona lo mejora: no queda otra que ir a la otra
    j.local = true;
    const max = Math.max(...local.map((e) => gradeOf(e, j.module)));
    if (max >= j.level) return true;
    const who = list.filter((e) => !!e.colonia !== inColonia && gradeOf(e, j.module) >= j.level).map((e) => e.name);
    j.far = { max, level: j.level, who, colonia: !inColonia };
    j.level = max;
    const n = j.now;
    if (n && n.bp === j.eng.bp && (n.level || 0) >= max && (!j.eng.exp || n.exp === j.eng.exp)) { rest.push({ slot: j.slot, item: j.item, eng: j.eng, far: j.far }); return false; }
    return true;
  });
  const can = (e, j) => gradeOf(e, j.module) >= j.level && (!j.local || !!e.colonia === inColonia);
  const cands = J.map((j) => list.filter((e) => can(e, j)));
  const unsolved = J.filter((_, i) => !cands[i].length);
  const idx = J.map((_, i) => i).filter((i) => cands[i].length);
  if (!idx.length) return { total: 0, stops: [], unsolved, rest };
  const s0 = start || null;
  const length = (order) => {
    let t = 0; let p = s0;
    for (const e of order) { if (p) t += dist(p, pos(e)); p = pos(e); }
    return t;
  };
  const twoOpt = (order) => {
    let best = order.slice(); let bl = length(best); let improved = true;
    while (improved) {
      improved = false;
      for (let i = 0; i < best.length - 1; i++) for (let k = i + 1; k < best.length; k++) {
        const c = best.slice(0, i).concat(best.slice(i, k + 1).reverse(), best.slice(k + 1));
        const l = length(c);
        if (l + 1e-9 < bl) { best = c; bl = l; improved = true; }
      }
    }
    return best;
  };
  const rnd = mulberry(20261228);
  let best = null;
  const tries = 160;
  for (let t = 0; t < tries; t++) {
    // asignación al azar ponderada: cada trabajo elige entre sus ingenieros; se prefiere el que ya cubre más trabajos
    const chosen = new Map(); // nombre → { e, items: [i] }
    const order = idx.slice().sort(() => rnd() - 0.5);
    // paso 1: ingeniero que más trabajos sin cubrir resuelve (con algo de azar) hasta cubrirlos todos
    const left = new Set(order);
    while (left.size) {
      let pickE = null; let pickScore = -Infinity;
      const pool = new Set(); for (const i of left) for (const e of cands[i]) pool.add(e);
      for (const e of pool) {
        const cover = [...left].filter((i) => cands[i].includes(e));
        const pen = cover.reduce((a, i) => a + extra(e, J[i]), 0) / cover.length;
        const near = s0 ? dist(s0, pos(e)) : 0;
        const score = cover.length * 400 - pen - near * 0.2 + (t === 0 ? 0 : (rnd() - 0.5) * 500);
        if (score > pickScore) { pickScore = score; pickE = e; }
      }
      const cover = [...left].filter((i) => cands[i].includes(pickE));
      chosen.set(pickE.name, { e: pickE, items: cover });
      for (const i of cover) left.delete(i);
    }
    // paso 2: quitar ingenieros que ya no hacen falta (otros cubren sus trabajos)
    for (const [n, c] of [...chosen]) {
      const others = [...chosen.values()].filter((x) => x.e.name !== n);
      if (c.items.every((i) => others.some((o) => cands[i].includes(o.e)))) {
        for (const i of c.items) { const o = others.find((x) => cands[i].includes(x.e)); if (!o.items.includes(i)) o.items.push(i); }
        chosen.delete(n);
      }
    }
    // orden: vecino más cercano y 2-opt
    const es = [...chosen.values()].map((c) => c.e);
    const seq = []; let p = s0; const rest = es.slice();
    while (rest.length) {
      let bi = 0; let bd = Infinity;
      rest.forEach((e, i) => { const d = p ? dist(p, pos(e)) : 0; if (d < bd) { bd = d; bi = i; } });
      const [e] = rest.splice(bi, 1); seq.push(e); p = pos(e);
    }
    const ord = twoOpt(seq);
    const pen = [...chosen.values()].reduce((a, c) => a + c.items.reduce((b, i) => b + extra(c.e, J[i]), 0), 0);
    const cost = length(ord) + pen;
    if (!best || cost < best.cost) {
      // cada trabajo va al ingeniero de la ruta que lo hace antes (menos viaje con el módulo sin ingenierizar)
      const inRoute = ord.map((e) => e.name);
      const assign = new Map(ord.map((e) => [e.name, []]));
      for (const i of idx) { const e = ord.find((x) => cands[i].includes(x)); if (e) assign.get(e.name).push(i); }
      best = { cost, ord, assign, inRoute };
    }
  }
  let prev = s0; let total = 0;
  const stops = best.ord.filter((e) => best.assign.get(e.name).length).map((e) => {
    const d = prev ? dist(prev, pos(e)) : 0; total += d; prev = pos(e);
    return {
      name: e.name, site: e.site, system: e.system, permit: !!e.permit, colonia: !!e.colonia, dist: d,
      status: e.status !== 'unlocked' ? 'locked' : best.assign.get(e.name).some((i) => e.rank != null && e.rank < J[i].level) ? 'rank' : 'unlocked', rank: e.rank, unlock: e.unlock || null,
      mods: best.assign.get(e.name).map((i) => ({ slot: J[i].slot, item: J[i].item, eng: J[i].eng, far: J[i].far || null })),
    };
  });
  return { total, stops, unsolved, rest };
}

module.exports = { plan, jobs, engineerModule, COORDS };
