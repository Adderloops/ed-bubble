'use strict';

/**
 * ED BUBBLE · taladros del Rhino marcados en la app y sus ubicaciones guardadas.
 * Estado por cuerpo: { body, list: taladros colocados, ghosts: sitios de la vez anterior por colocar }.
 * Historial: { [cuerpo]: { at, rigs: [{lat, lon}] } }. Los yacimientos se agotan y se recuperan entre 21 y 28 días.
 */

const geo = require('./geo');

const HIT_M = 35;          // colocar un taladro a menos de esto de un sitio anterior lo da por cumplido
const MAX_RIGS = 50;
const DAY = 86400000;

const fresh = (body) => ({ body: body || null, list: [], ghosts: [], hidden: [] });
const keyOf = (r) => `${Number(r.lat).toFixed(6)},${Number(r.lon).toFixed(6)}`;
/** Taladros que el plugin ya conoce (recogidos) y que no has quitado de la pantalla. */
const visibleKnown = (st, known, radius) => (known || []).filter((r) => !(st.hidden || []).includes(keyOf(r))
  // el que ya marcaste tú en ese mismo sitio no se cuenta dos veces cuando el plugin lo registra al recolectar
  && !(radius && st.list.some((m) => geo.distance(m.lat, m.lon, r.lat, r.lon, radius) <= HIT_M)));

function saveOf(st, hist, now) {
  const pts = [...st.list, ...st.ghosts].map((r) => ({ lat: r.lat, lon: r.lon }));
  if (!st.body || !pts.length) return hist;
  return { ...hist, [st.body]: { at: now, rigs: pts } };
}

/** Aplica una operación ('add' | 'undo' | 'clear' | 'load' | 'forget' | 'del:N') y devuelve { st, hist }. */
function apply(st, op, pos, hist, now, known) {
  hist = hist || {};
  st = { ...st, list: [...st.list], ghosts: [...st.ghosts], hidden: [...(st.hidden || [])] };
  const vis = visibleKnown(st, known, pos && pos.radius);
  if (op === 'add' && pos) {
    st.list.push({ lat: pos.lat, lon: pos.lon, t: now });
    if (st.list.length > MAX_RIGS) st.list.shift();
    let best = -1, bd = Infinity;
    st.ghosts.forEach((g, i) => { const d = geo.distance(pos.lat, pos.lon, g.lat, g.lon, pos.radius); if (d < bd) { bd = d; best = i; } });
    if (best >= 0 && bd <= HIT_M) st.ghosts.splice(best, 1);
    hist = saveOf(st, hist, now);
  } else if (op === 'undo') {
    if (st.list.length) { st.list.pop(); hist = saveOf(st, hist, now); }
    else if (vis.length) st.hidden.push(keyOf(vis[vis.length - 1]));
  } else if (/^delk:\d+$/.test(String(op))) {
    const r = vis[Number(String(op).slice(5))];
    if (r) st.hidden.push(keyOf(r));
  } else if (/^del:\d+$/.test(String(op))) {
    const i = Number(String(op).slice(4));
    if (i >= 0 && i < st.list.length) st.list.splice(i, 1);
    hist = saveOf(st, hist, now);
  } else if (op === 'clear') { st.list = []; st.ghosts = []; vis.forEach((r) => st.hidden.push(keyOf(r))); }
  else if (op === 'load') {
    const h = hist[st.body];
    if (h) st.ghosts = h.rigs.filter((g) => !(pos && st.list.some((r) => geo.distance(r.lat, r.lon, g.lat, g.lon, pos.radius) <= HIT_M))).map((g) => ({ lat: g.lat, lon: g.lon }));
  } else if (op === 'forget') {
    hist = { ...hist }; delete hist[st.body]; st.ghosts = [];
  }
  return { st, hist };
}

/** Resumen de lo guardado de un cuerpo para la pantalla. */
function savedInfo(hist, body, now) {
  const h = hist && hist[body];
  if (!h) return null;
  const days = Math.floor((now - h.at) / DAY);
  return { at: h.at, count: h.rigs.length, days, ready: days >= 21, late: days > 28 };
}

/** Suma al historial del cuerpo los taladros que el plugin ha visto recoger (no se dibujan; sirven para «cargar sitios anteriores»).
 *  Devuelve el mismo objeto si no hay nada nuevo. Los que olvidaste (st.hidden) no vuelven. */
function mergeSeen(st, hist, seen, radius, now) {
  hist = hist || {};
  if (!st.body || !radius) return hist;
  const h = hist[st.body];
  const have = h ? h.rigs : [];
  const add = (seen || []).filter((r) => !(st.hidden || []).includes(keyOf(r)));
  if (!add.length) return hist;
  const out = [...have];
  for (const r of add) if (!out.some((g) => geo.distance(g.lat, g.lon, r.lat, r.lon, radius) <= HIT_M)) out.push({ lat: r.lat, lon: r.lon });
  if (out.length === have.length) return hist;
  return { ...hist, [st.body]: { at: now, rigs: out.slice(-MAX_RIGS) } };
}

module.exports = { fresh, apply, savedInfo, mergeSeen, visibleKnown, keyOf, HIT_M, MAX_RIGS };
