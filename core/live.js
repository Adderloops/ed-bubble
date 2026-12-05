'use strict';

/**
 * ED BUBBLE · datos en vivo (EDDN, tu Journal y Spansh).
 *
 * Tres vigilantes:
 *  - BGS y Powerplay de los sistemas vigilados: cada vez que alguien salta a
 *    uno (FSDJump/Location/CarrierJump por EDDN, o tú mismo en tu Journal) se
 *    compara con lo último conocido y se anotan los cambios (influencia,
 *    estados de las facciones, facción que controla, potencia y su progreso).
 *  - Materiales de colonización: ofertas de los mercados (commodity/3) de las
 *    mercancías que piden las construcciones, para buscar las más cercanas.
 *  - Mercancías prohibidas por estación: de los mercados de EDDN y del volcado
 *    de Spansh del sistema al que llegas.
 *
 * Coordenadas de los sistemas: de los mensajes que las traen (StarPos) y de
 * Spansh. Todo se guarda en un JSON con límites de tamaño (lo más antiguo sale).
 * No sabe nada de Electron.
 */

const { computeControl } = require('../src/services/powerplay-control');
const { NAMES } = require('./commodities');
const { LiveExtra } = require('./live-extra');

const LIMIT = { coords: 40000, prohib: 20000, offers: 20000, updates: 30 };
const OFFER_MAX_AGE = 3 * 86400000; // una oferta de hace más de 3 días ya no se enseña
const SYSTEM_EVENTS = new Set(['FSDJump', 'Location', 'CarrierJump']);
const STATE_ES = {
  None: 'ninguno', Boom: 'auge', Bust: 'recesión', CivilUnrest: 'disturbios', CivilWar: 'guerra civil', Election: 'elecciones', Expansion: 'expansión',
  Famine: 'hambruna', Investment: 'inversión', Lockdown: 'confinamiento', Outbreak: 'brote', Retreat: 'retirada', War: 'guerra', PirateAttack: 'ataque pirata',
  CivilLiberty: 'libertades civiles', Drought: 'sequía', Blight: 'plaga', InfrastructureFailure: 'fallo de infraestructuras', NaturalDisaster: 'desastre natural',
  PublicHoliday: 'fiesta', Terrorism: 'terrorismo', TerroristAttack: 'atentado', ColdWar: 'guerra fría', Colonisation: 'colonización', HistoricEvent: 'evento histórico',
  Revolution: 'revolución', TechnologicalLeap: 'salto tecnológico', TradeWar: 'guerra comercial',
};
const PP_ES = { Exploited: 'Explotado', Fortified: 'Fortificado', Stronghold: 'Stronghold', Unoccupied: 'Sin ocupar', Contested: 'Disputado', HomeSystem: 'Sistema capital', Prepared: 'Preparado', InPrepareRadius: 'En radio de preparación' };
// estados que cambian el sistema: avisan en la cabecera
const BIG_STATES = new Set(['War', 'CivilWar', 'Election', 'Expansion', 'Retreat', 'Lockdown', 'Outbreak', 'Famine', 'PirateAttack', 'Terrorism', 'TerroristAttack']);

const sysKey = (n) => String(n || '').trim().toLowerCase();
const stateEs = (s) => STATE_ES[s] || String(s || '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
const pct = (x, d = 1) => `${(x * 100).toFixed(d).replace('.', ',')} %`;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const ms = (iso) => { const t = Date.parse(iso); return Number.isFinite(t) ? t : null; };

/** ¿a no es más nuevo que b? Compara como fechas (EDDN y Spansh escriben el formato distinto); si alguna no se entiende, como texto. */
function atNotNewer(a, b) {
  const x = ms(a); const y = ms(b);
  return x != null && y != null ? x <= y : String(a) <= String(b);
}

/** Clave de mercancía como en model.js («$CMMComposite_name;», «CMMComposite», «CMM Composite» -> «cmmcomposite»). */
let NAME_KEY = null;
function commodityKey(name) {
  const k = String(name || '').toLowerCase().replace(/^\$/, '').replace(/_name;?$/, '').replace(/[^a-z0-9]/g, '');
  if (NAMES[k]) return k;
  if (!NAME_KEY) { NAME_KEY = {}; for (const [kk, en] of Object.entries(NAMES)) NAME_KEY[String(en).toLowerCase()] = kk; }
  return NAME_KEY[String(name || '').trim().toLowerCase()] || k;
}

/** Map con tope: al pasarse, salen las entradas más antiguas (orden de inserción). Devuelve las que salen. */
function setCapped(map, key, value, cap) {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  const out = [];
  if (map.size > cap) {
    const it = map.entries();
    for (let i = map.size - cap; i > 0; i -= 1) { const [k, v] = it.next().value; out.push(v); map.delete(k); }
  }
  return out;
}

/** Foto del BGS y Powerplay de un sistema a partir de un evento tipo Journal. */
function snapOf(e, src) {
  const hasF = Array.isArray(e.Factions);
  return {
    at: e.timestamp || null, src, name: e.StarSystem,
    hasFactions: hasF,
    controlling: (e.SystemFaction && e.SystemFaction.Name) || null,
    factions: hasF ? e.Factions.map((f) => ({
      name: f.Name, inf: typeof f.Influence === 'number' ? f.Influence : null, state: f.FactionState || null,
      active: (f.ActiveStates || []).map((x) => x.State).filter(Boolean),
      pending: (f.PendingStates || []).map((x) => x.State).filter(Boolean),
    })).filter((f) => f.name) : [],
    power: e.ControllingPower || null, powers: Array.isArray(e.Powers) ? e.Powers : [],
    ppState: e.PowerplayState || null,
    progress: typeof e.PowerplayStateControlProgress === 'number' ? e.PowerplayStateControlProgress : null,
    reinf: Number(e.PowerplayStateReinforcement) || 0, underm: Number(e.PowerplayStateUndermining) || 0,
  };
}

/** Cambios entre dos fotos: [{ level: 'warn'|'info', text }]. */
function diffSnaps(a, b) {
  const out = [];
  // p: importancia (el aviso de la cabecera enseña el cambio más importante)
  const add = (level, text, p = 0) => out.push({ level, text, p });
  if (a.hasFactions && b.hasFactions) {
    if (a.controlling && b.controlling && a.controlling !== b.controlling) add('warn', `${b.controlling} pasa a controlar el sistema (antes ${a.controlling})`, 5);
    const A = new Map(a.factions.map((f) => [f.name, f]));
    const B = new Map(b.factions.map((f) => [f.name, f]));
    for (const f of b.factions) if (!A.has(f.name)) add('info', `${f.name} llega al sistema${f.inf != null ? ` (${pct(f.inf)})` : ''}`);
    for (const f of a.factions) if (!B.has(f.name)) add('warn', `${f.name} sale del sistema`, 1);
    for (const f of b.factions) {
      const o = A.get(f.name); if (!o) continue;
      if (o.inf != null && f.inf != null && Math.abs(f.inf - o.inf) >= 0.005) {
        const d = f.inf - o.inf;
        add('info', `${f.name}: ${pct(o.inf)} → ${pct(f.inf)} (${d > 0 ? '+' : '−'}${(Math.abs(d) * 100).toFixed(1).replace('.', ',')})`);
      }
      for (const s of f.active) if (!o.active.includes(s)) add(BIG_STATES.has(s) ? 'warn' : 'info', `${f.name}: empieza ${stateEs(s)}`, 3);
      for (const s of o.active) if (!f.active.includes(s)) add('info', `${f.name}: termina ${stateEs(s)}`);
      for (const s of f.pending) if (!o.pending.includes(s) && !f.active.includes(s)) add(BIG_STATES.has(s) ? 'warn' : 'info', `${f.name}: ${stateEs(s)} pendiente`, 2);
    }
  }
  if (a.power !== b.power && (a.power || b.power)) add('warn', `Potencia que controla: ${a.power || 'ninguna'} → ${b.power || 'ninguna'}`, 4);
  else if (a.ppState && b.ppState && a.ppState !== b.ppState) add('warn', `Powerplay: ${PP_ES[a.ppState] || a.ppState} → ${PP_ES[b.ppState] || b.ppState}`, 4);
  if (a.power === b.power && a.ppState === b.ppState && a.progress != null && b.progress != null && Math.abs(b.progress - a.progress) >= 0.005) {
    add('info', `Progreso de control ${pct(a.progress)} → ${pct(b.progress)}`);
  }
  // undermining del ciclo (se pone a 0 en el corte del jueves: si baja, es otro ciclo)
  if (a.power && a.power === b.power && b.underm > a.underm) {
    const d = b.underm - a.underm;
    if (d >= 1000) add(d >= 10000 ? 'warn' : 'info', `Undermining +${Math.round(d).toLocaleString('es-ES')} PC (${Math.round(b.underm).toLocaleString('es-ES')} en el ciclo)`, 2);
  }
  for (const p of b.powers) if (!a.powers.includes(p) && p !== b.power) add('info', `${p} empieza a actuar en el sistema`);
  return out;
}

/** Volcado de Spansh (api/dump) -> evento tipo Journal (para la foto de partida). */
function dumpToEvent(d) {
  if (!d || !d.name) return null;
  const st = (list) => (list || []).map((x) => ({ State: x.state })).filter((x) => x.State);
  const c = d.coords || {};
  return {
    timestamp: (d.timestamps && (d.timestamps.factions || d.timestamps.powerState)) || d.date || null,
    StarSystem: d.name, SystemAddress: d.id64 ?? null,
    StarPos: [c.x, c.y, c.z].every((v) => typeof v === 'number') ? [c.x, c.y, c.z] : undefined,
    SystemFaction: d.controllingFaction && d.controllingFaction.name ? { Name: d.controllingFaction.name } : undefined,
    Factions: Array.isArray(d.factions) ? d.factions.map((f) => ({ Name: f.name, Influence: f.influence, FactionState: f.state, ActiveStates: st(f.activeStates), PendingStates: st(f.pendingStates) })) : undefined,
    ControllingPower: d.controllingPower || undefined, Powers: d.powers || undefined, PowerplayState: d.powerState || undefined,
    PowerplayStateControlProgress: d.powerStateControlProgress, PowerplayStateReinforcement: d.powerStateReinforcement, PowerplayStateUndermining: d.powerStateUndermining,
  };
}

class LiveData {
  constructor() {
    this.coords = new Map(); // sistema -> { n, p: [x, y, z] }
    this.watch = []; // nombres de los sistemas vigilados (BGS)
    this.pp = new Set(); // sistemas de los que solo interesa Powerplay (el seguido)
    this.bgs = {}; // sistema -> { name, snap, updates: [{ at, rx, src, items }] }
    this.prohib = new Map(); // marketId -> { sys, sysName, station, keys, t, src }
    this.offers = new Map(); // `${marketId}|${clave}` -> { mid, sys, sysName, station, key, stock, buy, t, rx, carrier }
    this.byMarket = new Map(); // marketId -> Set de claves con oferta (para no recorrer todas)
    this.trackKeys = new Set(); // mercancías cuyas ofertas se guardan
    this.seen = { bgs: 0, col: 0 }; // hasta cuándo ha visto el comandante cada vigilante
    this.version = 0; this.dirty = false;
    this.x = new LiveExtra(this); // ruta de comercio, lista de deseos, portanaves, bartenders, señales, Códice, escaneos
  }

  touch() { this.version += 1; this.dirty = true; }

  /* ---------- guardar y cargar ---------- */
  toJSON() {
    return {
      v: 1,
      coords: [...this.coords.values()].map((c) => [c.n, c.p[0], c.p[1], c.p[2]]),
      bgs: this.bgs,
      prohib: [...this.prohib.entries()],
      offers: [...this.offers.values()],
      seen: this.seen,
      x: this.x.toJSON(),
    };
  }

  load(j, now = Date.now()) {
    if (!j || j.v !== 1) return;
    for (const c of j.coords || []) if (Array.isArray(c) && c.length === 4) this.coords.set(sysKey(c[0]), { n: c[0], p: [c[1], c[2], c[3]] });
    if (j.bgs && typeof j.bgs === 'object') this.bgs = j.bgs;
    for (const [k, v] of j.prohib || []) if (v && Array.isArray(v.keys)) this.prohib.set(String(k), v);
    for (const o of j.offers || []) if (o && o.mid && o.key && now - o.t < OFFER_MAX_AGE) this.putOffer(o);
    if (j.seen) this.seen = { ...this.seen, ...j.seen };
    this.x.load(j.x, now);
  }

  /* ---------- configuración ---------- */
  setWatch(list) {
    this.watch = [...new Set((list || []).map((n) => String(n).trim()).filter(Boolean))];
    const keep = new Set(this.watch.map(sysKey));
    for (const k of Object.keys(this.bgs)) if (!keep.has(k)) delete this.bgs[k];
    this.touch();
  }

  setPowerplaySystems(list) { this.pp = new Set((list || []).filter(Boolean).map(sysKey)); }
  setTrackKeys(keys) { this.trackKeys = new Set(keys); }
  isWatched(name) { const k = sysKey(name); return this.watch.some((n) => sysKey(n) === k); }

  addCoords(name, pos) {
    if (!name || !Array.isArray(pos) || pos.length !== 3 || !pos.every((v) => typeof v === 'number')) return;
    const k = sysKey(name);
    const c = this.coords.get(k);
    if (c && c.p[0] === pos[0] && c.p[1] === pos[1] && c.p[2] === pos[2]) return;
    setCapped(this.coords, k, { n: name, p: pos }, LIMIT.coords);
    this.dirty = true;
  }

  posOf(name) { const c = this.coords.get(sysKey(name)); return c ? c.p : null; }

  putOffer(o) {
    const gone = setCapped(this.offers, `${o.mid}|${o.key}`, o, LIMIT.offers);
    (this.byMarket.get(o.mid) || this.byMarket.set(o.mid, new Set()).get(o.mid)).add(o.key);
    for (const g of gone) { const m = this.byMarket.get(g.mid); if (m) { m.delete(g.key); if (!m.size) this.byMarket.delete(g.mid); } } // las más antiguas, por el tope
  }

  dropOffer(mid, key) {
    this.offers.delete(`${mid}|${key}`);
    const s = this.byMarket.get(mid);
    if (s) { s.delete(key); if (!s.size) this.byMarket.delete(mid); }
  }


  /* ---------- entrada de datos ---------- */

  /**
   * Un mensaje de EDDN ({ schema, header, message }). Devuelve lo que ha cambiado:
   *   { system: { name, event, items } | null, offers: [nuevas o repuestas], market: marketId | null }
   */
  ingest(m, now = Date.now()) {
    const msg = m.message;
    const out = { system: null, offers: [], market: null };
    const sys = msg.StarSystem || msg.systemName || msg.SystemName || msg.System;
    if (sys && msg.StarPos) this.addCoords(sys, msg.StarPos);
    if (m.schema === 'journal/1' && SYSTEM_EVENTS.has(msg.event)) out.system = this.systemEvent(msg, 'eddn', now);
    else if (m.schema === 'commodity/3') Object.assign(out, this.market(msg, now));
    Object.assign(out, this.x.ingest(m, now));
    return out;
  }

  /** Tu propio Journal: tus saltos también cuentan (aunque no uses EDMC). */
  journal(e, now = Date.now()) {
    if (e && e.StarSystem && e.StarPos) this.addCoords(e.StarSystem, e.StarPos);
    if (e) this.x.journal(e, now);
    if (!e || !SYSTEM_EVENTS.has(e.event)) return null;
    return this.systemEvent(e, 'journal', now);
  }

  /**
   * FSDJump / Location / CarrierJump de un sistema vigilado o seguido.
   * Devuelve { name, event, items } (items: cambios del BGS) o null si no interesa.
   */
  systemEvent(e, src, now = Date.now()) {
    const k = sysKey(e.StarSystem);
    const watched = this.isWatched(e.StarSystem);
    if (!watched && !this.pp.has(k)) return null;
    if (!watched) return { name: e.StarSystem, event: e, items: [] };
    const W = this.bgs[k] || (this.bgs[k] = { name: e.StarSystem, snap: null, updates: [] });
    const snap = snapOf(e, src);
    if (W.snap && W.snap.at && snap.at && atNotNewer(snap.at, W.snap.at)) return { name: e.StarSystem, event: e, items: [], old: true };
    // sin facciones en el mensaje: se conservan las de la foto anterior
    if (!snap.hasFactions && W.snap && W.snap.hasFactions) { snap.hasFactions = true; snap.factions = W.snap.factions; snap.controlling = W.snap.controlling; }
    const items = W.snap ? diffSnaps(W.snap, snap) : [];
    const from = W.snap ? W.snap.src : null;
    W.snap = snap; W.name = e.StarSystem;
    if (items.length) {
      W.updates.unshift({ at: snap.at, rx: now, src, from, items });
      if (W.updates.length > LIMIT.updates) W.updates.length = LIMIT.updates;
    }
    this.touch();
    return { name: e.StarSystem, event: e, items };
  }

  /** Foto de partida de un sistema vigilado con el volcado de Spansh (si aún no hay nada más nuevo). */
  seedFromDump(d, now = Date.now()) {
    const e = dumpToEvent(d);
    if (!e) return null;
    if (e.StarPos) this.addCoords(e.StarSystem, e.StarPos);
    this.addDumpStations(d);
    return this.systemEvent(e, 'spansh', now);
  }

  /** Mercado de EDDN: prohibidos de la estación y ofertas de las mercancías que se siguen. */
  market(msg, now = Date.now()) {
    const mid = msg.marketId != null ? String(msg.marketId) : null;
    if (!mid || !msg.systemName) return { offers: [], market: null };
    const t = ms(msg.timestamp) || now;
    const sys = sysKey(msg.systemName);
    const carrier = msg.stationType === 'FleetCarrier' || /^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(String(msg.stationName || ''));
    if (Array.isArray(msg.prohibited) && !carrier) {
      const prev = this.prohib.get(mid);
      if (!prev || prev.t <= t) {
        setCapped(this.prohib, mid, { sys, sysName: msg.systemName, station: msg.stationName || null, keys: [...new Set(msg.prohibited.map(commodityKey))], t, src: 'eddn' }, LIMIT.prohib);
        this.touch();
      }
    }
    const fresh = [];
    const list = Array.isArray(msg.commodities) ? msg.commodities : [];
    if (!list.length || !this.trackKeys.size) return { offers: fresh, market: mid };
    const seenKeys = new Set();
    for (const c of list) {
      const key = commodityKey(c.name);
      if (!this.trackKeys.has(key)) continue;
      seenKeys.add(key);
      const id = `${mid}|${key}`;
      const prev = this.offers.get(id);
      if (prev && prev.t > t) continue;
      const stock = Number(c.stock) || 0;
      if (stock <= 0) { if (prev) { this.dropOffer(mid, key); this.touch(); } continue; }
      const o = { mid, sys, sysName: msg.systemName, station: msg.stationName || null, key, stock, buy: Number(c.buyPrice) || 0, t, rx: now, carrier };
      this.putOffer(o);
      // nueva o repuesta (al menos un 25 % más que antes)
      if (!prev || stock >= prev.stock * 1.25) fresh.push(o);
      this.touch();
    }
    // lo que la estación ya no vende
    for (const key of [...(this.byMarket.get(mid) || [])]) {
      const o = this.offers.get(`${mid}|${key}`);
      if (!o) { this.dropOffer(mid, key); continue; }
      if (!seenKeys.has(key) && o.t <= t) { this.dropOffer(mid, key); this.touch(); }
    }
    return { offers: fresh, market: mid };
  }

  /** Estaciones del volcado de Spansh con su lista de prohibidos. */
  addDumpStations(d) {
    if (!d || !d.name) return 0;
    const sys = sysKey(d.name);
    const all = [...(d.stations || []), ...(d.bodies || []).flatMap((b) => b.stations || [])];
    let n = 0;
    for (const st of all) {
      const m = st.market;
      if (!m || !Array.isArray(m.prohibitedCommodities) || st.id == null || /carrier/i.test(String(st.type || ''))) continue; // los portanaves se mueven
      const mid = String(st.id);
      const t = ms(m.updateTime) || 0;
      const prev = this.prohib.get(mid);
      if (prev && prev.t >= t) continue;
      setCapped(this.prohib, mid, { sys, sysName: d.name, station: st.name || null, keys: [...new Set(m.prohibitedCommodities.map(commodityKey))], t, src: 'spansh' }, LIMIT.prohib);
      n += 1;
    }
    if (n) this.touch();
    return n;
  }

  /* ---------- consultas ---------- */

  /** Estaciones del sistema que prohíben alguna de estas mercancías: [{ station, keys, t, src }]. */
  prohibitedIn(system, keys) {
    const k = sysKey(system);
    const want = new Set(keys || []);
    const out = [];
    if (!k || !want.size) return out;
    for (const p of this.prohib.values()) {
      if (p.sys !== k) continue;
      const hit = p.keys.filter((x) => want.has(x));
      if (hit.length) out.push({ station: p.station, keys: hit, t: p.t, src: p.src });
    }
    return out;
  }

  /** Ofertas de estas mercancías a menos de `radius` al de `origin`, de la más reciente a la más antigua. */
  offersNear(keys, origin, radius, now = Date.now(), max = 80) {
    const want = new Set(keys || []);
    if (!want.size || !Array.isArray(origin)) return [];
    const out = [];
    for (const o of this.offers.values()) {
      if (!want.has(o.key) || now - o.t > OFFER_MAX_AGE) continue;
      const p = this.posOf(o.sysName);
      if (!p) continue;
      const d = dist(p, origin);
      if (d <= radius) out.push({ ...o, dist: d });
    }
    out.sort((a, b) => b.t - a.t || a.dist - b.dist);
    return out.slice(0, max);
  }

  /** Resumen de los sistemas vigilados para la ventana. */
  watchView(origin, now = Date.now()) {
    return this.watch.map((name) => {
      const W = this.bgs[sysKey(name)] || null;
      const S = W && W.snap;
      const ctrl = S && S.factions.find((f) => f.name === S.controlling);
      const p = this.posOf(name);
      return {
        name: (W && W.name) || name, at: S ? S.at : null, src: S ? S.src : null,
        controlling: S ? S.controlling : null, ctrlInf: ctrl ? ctrl.inf : null,
        factions: S ? S.factions.slice().sort((a, b) => (b.inf || 0) - (a.inf || 0)).slice(0, 8) : [],
        power: S ? S.power : null, ppState: S ? S.ppState : null, progress: S ? S.progress : null,
        updates: W ? W.updates.slice(0, 12) : [],
        unseen: W ? W.updates.filter((u) => u.rx > this.seen.bgs && u.src !== 'spansh').length : 0,
        dist: p && Array.isArray(origin) ? dist(p, origin) : null,
      };
    });
  }

  /** Último cambio importante (warn) sin ver, para la cabecera. */
  bgsAlert(now = Date.now(), maxAgeMs = 6 * 3600000) {
    let best = null; let more = 0;
    for (const W of Object.values(this.bgs)) {
      for (const u of W.updates) {
        if (u.rx <= this.seen.bgs || now - u.rx > maxAgeMs || u.src === 'spansh') continue;
        const it = u.items.filter((x) => x.level === 'warn').sort((x, y) => (y.p || 0) - (x.p || 0))[0];
        if (!it) continue;
        if (!best || u.rx > best.rx) { if (best) more += 1; best = { rx: u.rx, system: W.name, text: it.text }; } else more += 1;
      }
    }
    return best ? { ...best, more } : null;
  }

  markSeen(kind, now = Date.now()) { if (kind in this.seen) { this.seen[kind] = now; this.touch(); } else this.x.markSeen(kind, now); }
}

module.exports = { LiveData, diffSnaps, snapOf, dumpToEvent, commodityKey, sysKey, OFFER_MAX_AGE };
