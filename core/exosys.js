'use strict';

/* ED BUBBLE · Exobiología del sistema: cuerpos con señales biológicas y especies conocidas (volcado de Spansh) + destino preparado. */

let PAY = null;
function payouts() { if (!PAY) { try { PAY = require('./data/bio-payouts.json').values || {}; } catch (e) { PAY = {}; } } return PAY; }
/** Pago base de una especie (hoja de la comunidad; Spansh y tus ventas mandan sobre esto). */
function basePayout(species) { const v = payouts()[String(species || '').trim().toLowerCase()]; return v == null ? null : v; }

const bioCount = (sig) => {
  if (!sig) return 0;
  if (Array.isArray(sig)) return sig.filter((x) => /biolog/i.test(String(x && x.name))).reduce((n, x) => n + (x.count || 0), 0);
  const o = sig.signals && typeof sig.signals === 'object' ? sig.signals : sig;
  return Object.entries(o).filter(([k]) => /biolog/i.test(k)).reduce((n, [, c]) => n + (Number(c) || 0), 0);
};

/** Del volcado de Spansh: [{ id, name, subtype, bio, species: [{ species, genus, value, count, points:[{lat,lon}] }] }] solo de cuerpos con vida o ubicaciones. */
function fromDump(dump) {
  const out = [];
  for (const b of (dump && dump.bodies) || []) {
    const species = [];
    for (const l of b.landmarks || []) {
      if (!l || !l.subtype) continue;
      let x = species.find((y) => y.species === l.subtype);
      if (!x) species.push(x = { species: l.subtype, genus: l.type || null, value: l.value ?? basePayout(l.subtype), count: 0, points: [] });
      x.count += 1;
      if (l.latitude != null && l.longitude != null && x.points.length < 40) x.points.push({ lat: l.latitude, lon: l.longitude });
    }
    const bio = bioCount(b.signals);
    if (!bio && !species.length) continue;
    out.push({ id: b.bodyId ?? null, name: b.name, subtype: b.subtype || null, bio, species: species.sort((a, c) => (c.value || 0) - (a.value || 0)) });
  }
  return out.sort((a, c) => String(a.name).localeCompare(String(c.name), 'en', { numeric: true }));
}

/** Si estás en (o te acercas a) el cuerpo del plan, devuelve el destino de superficie a fijar; si no, null. */
function planTarget(state) {
  const p = state.exoPlan;
  if (!p || !p.body || p.lat == null || p.lon == null) return null;
  const here = (state.status && state.status.bodyName) || (state.location && state.location.approach && state.location.approach.body) || null;
  return here && here === p.body ? { lat: p.lat, lon: p.lon, body: p.body, name: p.species || null, at: new Date().toISOString() } : null;
}

module.exports = { fromDump, basePayout, planTarget, bioCount };
