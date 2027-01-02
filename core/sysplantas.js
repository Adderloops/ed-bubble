'use strict';

/**
 * ED BUBBLE · plantas del sistema (overlay «Plantas del sistema»): una fila por cuerpo con señales biológicas y, dentro, un bloque por género
 * con su valor (mínimo – máximo si aún no se sabe la especie). Se actualiza solo según llegan el FSS, el DSS y los escaneos.
 *
 * Fuentes: señales y géneros del diario (FSSBodySignals / SAASignalsFound), cuerpos y especies posibles de Spansh y de las reglas de biopredict
 * (state.exploration.sysBio), valor por especie de Spansh / ventas (state.exploration.bioValues) o, si falta, la hoja de pagos del Codex.
 */

const { basePayout } = require('./exosys');

// Clave del género en el diario -> nombre del género en las reglas (el mismo que usa la predicción)
const GENUS = {
  Bacterial: 'Bacterium', Fonticulus: 'Fonticulua', Shrubs: 'Frutexa', Tussocks: 'Tussock', Cactoid: 'Cactoida', Clypeus: 'Clypeus', Conchas: 'Concha',
  Electricae: 'Electricae', Fumerolas: 'Fumerola', Fungoids: 'Fungoida', Osseus: 'Osseus', Recepta: 'Recepta', Stratum: 'Stratum', Tubus: 'Tubus', Aleoids: 'Aleoida',
  Vents: 'Amphora Plant', Sphere: 'Luteolum Anemone', Cone: 'Bark Mounds', Brancae: 'Brain Trees', Ground_Struct_Ice: 'Crystalline Shards', Tubers: 'Roseum Sinuous Tubers',
};
const KEY_OF = Object.fromEntries(Object.entries(GENUS).map(([k, n]) => [n.toLowerCase(), k]));
const genusId = (key) => String(key || '').replace(/^\$Codex_Ent_|_Genus_Name;$|_Name;$/g, '');
const nameKey = (n) => (n ? `n:${String(n).trim().toLowerCase()}` : '');
/** Clave del icono de un género por su nombre («Tussock» -> «Tussocks»); null si no se conoce. */
const keyOfName = (name) => {
  const n = String(name || '').toLowerCase();
  if (KEY_OF[n]) return KEY_OF[n];
  const first = n.split(' ')[0];
  const hit = Object.entries(GENUS).find(([, v]) => v.toLowerCase().split(' ')[0] === first);
  return hit ? hit[0] : null;
};

/** Barras de valor como SrvSurvey: 1 por debajo de 3 M, 2 por debajo de 7 M, 3 por debajo de 12 M y 4 por encima. */
function bars(v) {
  if (v == null) return 0;
  return v < 3e6 ? 1 : v < 7e6 ? 2 : v < 12e6 ? 3 : 4;
}

function view(state, explo) {
  const X = state.exploration || {};
  const addr = X.system && X.system.address;
  const sysName = (X.system && X.system.name) || (state.location && state.location.system) || null;
  const bodiesIn = ((explo && explo.bodies) || []).filter((b) => b.kind !== 'star' && (b.bio || 0) > 0);
  const valueOf = (species) => { const v = (X.bioValues || {})[nameKey(species)]; return v != null ? v : basePayout(species); };
  const isNewSp = require('./biovariants').isNewSpecies;
  const haveKnown = Object.keys(state.bioVariants || {}).length > 0; // el historial de diarios se lee al arrancar: hasta que llegue, no se marca nada como nuevo
  const unsold = ((X.unsold && X.unsold.bio) || []).filter((x) => x.system === addr);
  const short = (n) => { const s = String(sysName || ''); const t = String(n || ''); return s && t.toLowerCase().startsWith(s.toLowerCase()) ? t.slice(s.length).trim() || t : t; };

  // El códex del juego cuenta cada VARIANTE (color): una especie que ya tienes puede dar una entrada nueva. Eso solo se sabe al escanearla (CodexEntry con IsNewEntry).
  const scanNew = (b, names) => (state.bioScans || []).some((c) => c.isNew && String(c.body || '').toLowerCase() === String(b.name || '').toLowerCase()
    && (!names.length || names.some((n) => String(n).toLowerCase() === String(c.name || '').split(' - ')[0].trim().toLowerCase())));
  const out = [];
  for (const b of bodiesIn) {
    // géneros que ya sabes (DSS): se enseñan aunque no haya predicción
    const known = new Map();
    for (const g of b.genuses || []) { const id = genusId(g.key); const nm = GENUS[id] || g.name || id; known.set(nm.toLowerCase(), nm); }
    // especies ya analizadas aquí (del diario sin vender y de las muestras de esta sesión)
    const done = new Map(); // género(min) -> { species, variant }
    for (const x of unsold.filter((y) => y.body === b.id)) { const nm = GENUS[genusId(x.genusKey)] || x.genus || String(x.name || '').split(' ')[0]; done.set(String(nm).toLowerCase(), { species: x.name || x.species, variant: x.variant || null }); }
    for (const x of Object.values((state.bio || {})[b.id] || {})) {
      if (!(x.step >= 3) || !x.species) continue;
      const nm = GENUS[genusId(x.genusKey)] || x.genus || String(x.species).split(' ')[0];
      done.set(String(nm).toLowerCase(), { species: x.species, variant: x.variant || null });
    }
    // especies posibles por género
    const cand = new Map();
    for (const p of b.predSpecies || []) {
      if (!p.genus) continue;
      const k = p.genus.toLowerCase();
      if (known.size && !known.has(k)) continue; // con el DSS hecho, solo los géneros confirmados
      const g = cand.get(k) || { name: p.genus, species: [] };
      if (!g.species.includes(p.species)) g.species.push(p.species);
      cand.set(k, g);
    }
    for (const [k, nm] of known) if (!cand.has(k)) cand.set(k, { name: nm, species: [] });
    for (const [k, d] of done) if (!cand.has(k)) cand.set(k, { name: String(d.species || k).split(' ')[0], species: [d.species] });

    const genera = [...cand.entries()].map(([k, g]) => {
      const d = done.get(k) || null;
      const vals = (d ? [d.species] : g.species).map(valueOf).filter((v) => v != null);
      const lo = vals.length ? Math.min(...vals) : null; const hi = vals.length ? Math.max(...vals) : null;
      const names = d ? [d.species] : g.species;
      return { key: keyOfName(g.name), name: g.name, done: !!d, species: d ? d.species : names.length === 1 ? names[0] : null, variant: d && d.variant ? String(d.variant).split(' - ').slice(1).join(' - ') || String(d.variant) : null,
        lo, hi, bars: bars(hi), confirmed: known.has(k) || !!d, fresh: !d && ((haveKnown && names.length > 0 && names.every((s) => isNewSp(state, s) === true)) || scanNew(b, names)) };
    }).sort((a, c) => (c.hi || 0) - (a.hi || 0));
    // Con 5 señales y 8 géneros posibles solo hay 5 plantas: el mínimo son los 5 más baratos y el máximo los 5 más caros (como SrvSurvey).
    // Los géneros confirmados (DSS) o ya analizados están seguros; solo se elige entre los demás.
    const sure = genera.filter((g) => g.confirmed || g.done); const free = genera.filter((g) => !(g.confirmed || g.done));
    const room = Math.max(0, (b.bio || 0) - sure.length);
    const pick = (f, asc) => (free.length > room ? free.map((g) => g[f] || 0).sort((x, y) => (asc ? x - y : y - x)).slice(0, room) : free.map((g) => g[f] || 0));
    const total = (f, asc) => sure.reduce((n, g) => n + (g[f] || 0), 0) + pick(f, asc).reduce((n, v) => n + v, 0);
    const doneN = genera.filter((g) => g.done).length;
    out.push({ id: b.id, name: b.name, short: short(b.name), signals: b.bio, genera, lo: genera.length ? total('lo', true) : null, hi: genera.length ? total('hi', false) : null,
      doneN, allDone: genera.length > 0 && genera.every((g) => g.done) && doneN >= b.bio, fresh: genera.some((g) => g.fresh && !g.done) });
  }
  out.sort((a, c) => (c.hi || 0) - (a.hi || 0) || String(a.short).localeCompare(String(c.short), 'en', { numeric: true }));
  const total = (f) => out.reduce((n, b) => n + (b[f] || 0), 0);
  // estado de la consulta de señales: 'pending' (aún no hay resultado de este sistema), 'partial' (Spansh no respondió) o 'ok'
  const lookup = X.sysBio && addr != null && X.sysBio.address === addr ? (X.sysBio.partial ? 'partial' : 'ok') : 'pending';
  return { system: sysName, address: addr ?? null, lookup, bodies: out, signals: out.reduce((n, b) => n + b.signals, 0), lo: total('lo'), hi: total('hi'),
    totalBodies: (explo && explo.system && explo.system.total) ?? null, allDone: out.length > 0 && out.every((b) => b.allDone) };
}

module.exports = { view, bars, keyOfName, GENUS };
