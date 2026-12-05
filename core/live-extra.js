'use strict';

/**
 * ED BUBBLE · más datos en vivo de EDDN (complemento de core/live.js).
 *
 *  - Ruta de comercio: precio y stock actuales en cada parada de la ruta de Spansh.
 *  - Lista de deseos: dónde se acaba de ver un módulo o una nave que buscas (outfitting/2, shipyard/2).
 *  - Portanaves: dónde se ha visto cada uno (señales del FSS, atraques, saltos, mercados) y los que sigues.
 *  - Bartenders de portanaves: materiales de Odyssey a la venta (fcmaterials_journal/1 y _capi/1).
 *  - Señales del FSS: zonas de combate, RES y balizas comprometidas por sistema.
 *  - Códice: especies biológicas registradas por otros (codexentry/1).
 *  - Escaneos: cuerpos destacados y señales biológicas por sistema (Scan, SAASignalsFound, fssbodysignals/1).
 *
 * Las coordenadas las pone core/live.js (posOf). No sabe nada de Electron.
 */

const { GENUS } = require('./exobio');

const LIMIT = { stfacts: 60000, settlements: 60000, mods: 5000, carriers: 20000, bars: 3000, signals: 15000, codex: 30000, scans: 30000, names: 3000 };
const AGE = {
  mods: 7 * 86400000, carrier: 7 * 86400000, bar: 3 * 86400000, codex: 60 * 86400000, scan: 60 * 86400000,
  signal: { cz: 3 * 86400000, ppcz: 7 * 86400000, res: 30 * 86400000, cnb: 7 * 86400000, other: 2 * 86400000 },
};
const SITE_RE = /^[^:]{4,48}?(?:construct|constru[cç]|sitio|obra|chantier|baustelle|cantiere)[^:]{0,30}:\s*/i;
// tipo de señal de estación del FSS -> tipo del Journal
const SIGNAL_STATION = [[/coriolis/i, 'Coriolis'], [/orbis/i, 'Orbis'], [/cylinder|ocellus/i, 'Ocellus'], [/bernal/i, 'Bernal'], [/dodec/i, 'Dodec'], [/asteroid/i, 'AsteroidBase'], [/megaship/i, 'MegaShip'], [/^outpost$/i, 'Outpost']];
const CALLSIGN = /([A-Z0-9]{3}-[A-Z0-9]{3})\s*$/;

const sysKey = (n) => String(n || '').trim().toLowerCase();
const symKey = (n) => String(n || '').toLowerCase().replace(/^\$/, '').replace(/_name;?$/, '').replace(/[^a-z0-9_]/g, '');
const matKey = (n) => String(n || '').toLowerCase().replace(/^\$/, '').replace(/_name;?$/, '').replace(/[^a-z0-9]/g, '');
const ms = (iso) => { const t = Date.parse(iso); return Number.isFinite(t) ? t : null; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function setCapped(map, key, value, cap) {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  if (map.size > cap) { const it = map.keys(); for (let i = map.size - cap; i > 0; i -= 1) map.delete(it.next().value); }
}

/** Tipo de señal del FSS que interesa: { kind, level, label } o null. */
function signalKind(name, type) {
  const n = String(name || '');
  let m = /Warzone_PointRace_(Low|Med|High)/i.exec(n);
  if (m) return { kind: 'cz', level: m[1].toLowerCase(), label: `Zona de combate ${{ low: 'baja', med: 'media', high: 'alta' }[m[1].toLowerCase()]}` };
  if (/Warzone_Powerplay/i.test(n)) { m = /_(Low|Med|High)/i.exec(n); return { kind: 'ppcz', level: m ? m[1].toLowerCase() : null, label: `Zona de combate de Powerplay${m ? ` ${{ low: 'baja', med: 'media', high: 'alta' }[m[1].toLowerCase()]}` : ''}` }; }
  if (/MULTIPLAYER_SCENARIO14_TITLE/i.test(n)) return { kind: 'res', level: 'normal', label: 'RES' };
  if (/MULTIPLAYER_SCENARIO77_TITLE/i.test(n)) return { kind: 'res', level: 'low', label: 'RES baja' };
  if (/MULTIPLAYER_SCENARIO78_TITLE/i.test(n)) return { kind: 'res', level: 'high', label: 'RES alta' };
  if (/MULTIPLAYER_SCENARIO79_TITLE/i.test(n)) return { kind: 'res', level: 'haz', label: 'RES peligrosa' };
  if (/MULTIPLAYER_SCENARIO80_TITLE/i.test(n)) return { kind: 'cnb', level: null, label: 'Baliza comprometida' };
  if (/^ResourceExtraction$/i.test(String(type || ''))) return { kind: 'res', level: null, label: 'RES' };
  if (/^Combat$/i.test(String(type || ''))) return { kind: 'cz', level: null, label: 'Zona de combate' };
  return null;
}

/** Cuerpo destacado por su escaneo: etiqueta corta o null. */
function notableBody(e) {
  const pc = String(e.PlanetClass || '');
  const terra = /terraformable/i.test(String(e.TerraformState || '')) || e.TerraformState === 'Terraformable';
  if (/Earthlike/i.test(pc)) return 'ELW';
  if (/^Water world/i.test(pc)) return terra ? 'Agua terraformable' : 'Mundo de agua';
  if (/^Ammonia world/i.test(pc)) return 'Amoníaco';
  if (terra) return 'Terraformable';
  return null;
}

class LiveExtra {
  constructor(base) {
    this.base = base; // LiveData (coordenadas y versión)
    this.route = []; // paradas de la ruta de comercio: { hop, kind: 'buy'|'sell', sys, station, key, name, planned, amount }
    this.trade = new Map(); // `${hop}|${kind}|${key}` -> { price, qty, t, rx }
    this.wantMods = new Set(); this.wantShips = new Set();
    this.mods = new Map(); // `${marketId}|${símbolo}` -> { mid, kind, sym, sysName, station, t, rx }
    this.carriers = new Map(); // indicativo -> { cs, name, sysName, t, rx, prev }
    this.follow = new Set(); // indicativos que sigues
    this.bars = new Map(); // indicativo -> { cs, mid, name, items: [{ key, stock, price }], t, rx }
    this.midCs = new Map(); // marketId -> indicativo
    this.signals = new Map(); // sistema -> { sysName, items: { clave: { kind, level, label, t } } }
    this.codex = new Map(); // `${sistema}|${cuerpo}|${nombre}` -> { name, entry, sysName, body, t }
    this.names = new Map(); // nombre interno de especie -> nombre legible (aprendido del Journal)
    this.scans = new Map(); // sistema -> { sysName, t, n, notable: { cuerpo: etiqueta }, bio: { cuerpo: n } }
    this.seen = { mods: 0, carrier: 0, bar: 0 };
    this.settlements = new Map(); // `${SystemAddress}|${nombre}` -> { name, body, lat, lon, t } (ApproachSettlement: tuyo o de EDDN)
    this.stfacts = new Map(); // `${SystemAddress}|${nombre final}` -> { sa, name, site, type, surface, body, pads, dist, t } (visto en el juego)
  }

  touch() { this.base.touch(); }

  toJSON() {
    return {
      mods: [...this.mods.values()], carriers: [...this.carriers.values()], bars: [...this.bars.values()],
      signals: [...this.signals.entries()], codex: [...this.codex.values()], names: [...this.names.entries()],
      scans: [...this.scans.entries()], seen: this.seen,
      settlements: [...this.settlements.entries()],
      stfacts: [...this.stfacts.entries()],
    };
  }

  load(j, now = Date.now()) {
    if (!j || typeof j !== 'object') return;
    for (const o of j.mods || []) if (o && o.mid && o.sym && now - o.t < AGE.mods) this.mods.set(`${o.mid}|${o.sym}`, o);
    for (const c of j.carriers || []) if (c && c.cs && now - c.t < AGE.carrier) this.carriers.set(c.cs, c);
    for (const b of j.bars || []) if (b && b.cs && now - b.t < AGE.bar) { this.bars.set(b.cs, b); if (b.mid) this.midCs.set(String(b.mid), b.cs); }
    for (const [k, v] of j.signals || []) if (v && v.items) this.signals.set(k, v);
    for (const c of j.codex || []) if (c && c.name && now - c.t < AGE.codex) this.codex.set(`${sysKey(c.sysName)}|${c.body || ''}|${c.name}`, c);
    for (const [k, v] of j.names || []) this.names.set(k, v);
    for (const [k, v] of j.scans || []) if (v && now - v.t < AGE.scan) this.scans.set(k, v);
    if (j.seen) this.seen = { ...this.seen, ...j.seen };
    for (const [k, v] of j.settlements || []) if (v && v.lat != null) this.settlements.set(k, v);
    for (const [k, v] of j.stfacts || []) if (v && v.name) this.stfacts.set(k, v);
  }

  /**
   * Lo que el juego dice de una estación (atraque, acercamiento a superficie, señal del FSS), tuyo o de EDDN.
   * El nombre decide si sigue en obras: con «… Construction Site:» delante, sí; sin él, ya está terminada.
   * Devuelve la dirección del sistema si ha cambiado algo.
   */
  stationFact(sa, rawName, patch, ts, now = Date.now()) {
    if (sa == null || !rawName || CALLSIGN.test(String(rawName))) return null;
    const raw = String(rawName).trim();
    const name = raw.replace(SITE_RE, '').trim();
    if (!name || /^\$/.test(name)) return null;
    const k = `${sa}|${name.toLowerCase()}`;
    const t = ms(ts) || now;
    const prev = this.stfacts.get(k);
    const p = { ...patch };
    for (const x of Object.keys(p)) if (p[x] == null) delete p[x];
    let v;
    if (prev && prev.t > t) v = { ...p, ...prev, surface: prev.surface || !!p.surface }; // lo más nuevo manda; lo viejo solo rellena
    else v = { ...(prev || {}), ...p, sa, name, site: SITE_RE.test(raw) || /constructiondepot/i.test(String(p.type || '')), surface: !!((prev && prev.surface) || p.surface), t };
    if (prev && JSON.stringify(prev) === JSON.stringify(v)) return null;
    setCapped(this.stfacts, k, v, LIMIT.stfacts);
    this.base.dirty = true;
    this.factsRev = (this.factsRev || 0) + 1; this.lastFactSa = sa;
    return sa;
  }

  /** Hechos del juego sobre las estaciones de un sistema (por su dirección, = id64 de Spansh). */
  factsFor(sa) {
    if (sa == null) return [];
    const pre = `${sa}|`; const out = [];
    for (const [k, v] of this.stfacts) if (k.startsWith(pre)) out.push(v);
    return out;
  }

  /** Atraque (Docked, o Location/CarrierJump atracado) en cualquier estación que no sea un portanaves. */
  dockFact(e, now) {
    if (!e || e.StationType === 'FleetCarrier' || !e.StationName) return null;
    const pads = e.LandingPads ? { S: e.LandingPads.Small || 0, M: e.LandingPads.Medium || 0, L: e.LandingPads.Large || 0 } : null;
    return this.stationFact(e.SystemAddress, e.StationName_Localised || e.StationName, { type: e.StationType || null, pads, dist: e.DistFromStarLS ?? null }, e.timestamp, now);
  }

  /** Señales de estación del FSS (llegas al sistema): confirma el nombre y, si es orbital, el tipo. */
  stationSignals(sa, signals, ts, now) {
    let out = null;
    for (const x of signals || []) {
      if (!x.IsStation || x.SignalType === 'FleetCarrier') continue;
      const name = x.SignalName_Localised || x.SignalName;
      const m = SIGNAL_STATION.find(([re]) => re.test(String(x.SignalType || '')));
      const r = this.stationFact(sa, name, { type: m && !SITE_RE.test(String(name)) ? m[1] : null }, x.timestamp || ts, now);
      if (r != null) out = r;
    }
    return out;
  }

  /** Coordenadas de un puerto o asentamiento de superficie (ApproachSettlement tuyo o de otros por EDDN). */
  settlement(e, now = Date.now()) {
    if (!e || !e.Name || e.SystemAddress == null || e.Latitude == null || e.Longitude == null) return null;
    const name = e.Name_Localised || e.Name;
    const k = `${e.SystemAddress}|${String(name).toLowerCase()}`;
    const t = ms(e.timestamp) || now;
    const prev = this.settlements.get(k);
    if (prev && prev.t >= t) return null;
    setCapped(this.settlements, k, { name, body: e.BodyName || null, lat: e.Latitude, lon: e.Longitude, t }, LIMIT.settlements);
    this.base.dirty = true;
    return k;
  }

  settlementAt(systemAddress, name) {
    if (systemAddress == null || !name) return null;
    return this.settlements.get(`${systemAddress}|${String(name).toLowerCase()}`) || null;
  }

  /* ---------- configuración ---------- */

  /** Ruta de comercio de Spansh (state.tradeRoute.hops): paradas de compra y de venta. */
  setTradeRoute(hops, keyOf) {
    this.keyOf = keyOf;
    const pts = [];
    (hops || []).forEach((h, i) => {
      for (const g of h.goods || []) {
        const key = keyOf(g.name);
        pts.push({ hop: i, kind: 'buy', sys: sysKey(h.from.system), station: String(h.from.station || '').toLowerCase(), key, name: g.name, planned: g.buy, amount: g.amount });
        pts.push({ hop: i, kind: 'sell', sys: sysKey(h.to.system), station: String(h.to.station || '').toLowerCase(), key, name: g.name, planned: g.sell, amount: g.amount });
      }
    });
    const sig = JSON.stringify(pts);
    if (sig === this._routeSig) return;
    this._routeSig = sig; this.route = pts; this.trade = new Map();
    this.touch();
  }

  setWish(mods, ships) { this.wantMods = new Set((mods || []).map(symKey)); this.wantShips = new Set((ships || []).map(symKey)); }
  setFollow(list) { this.follow = new Set((list || []).map((x) => String(x).toUpperCase())); }

  /* ---------- entrada ---------- */

  /** Devuelve lo que puede interesar a la ventana: { trade, mods, carrier, bar, signal, codex, scan } (sistemas o listas). */
  ingest(m, now = Date.now()) {
    const msg = m.message; const s = m.schema;
    const out = {};
    if (s === 'commodity/3') {
      out.trade = this.tradeMarket(msg, now);
      if (msg.stationType === 'FleetCarrier' || CALLSIGN.test(String(msg.stationName || ''))) out.carrier = this.sawCarrier(msg.stationName, null, msg.systemName, msg.timestamp, now, msg.marketId);
    } else if (s === 'outfitting/2' || s === 'shipyard/2') out.mods = this.outfit(msg, s === 'shipyard/2', now);
    else if (s === 'fsssignaldiscovered/1') { Object.assign(out, this.fssSignals(msg, now)); const f = this.stationSignals(msg.SystemAddress, msg.signals, msg.timestamp, now); if (f != null) out.stfact = f; }
    else if (s === 'fcmaterials_journal/1' || s === 'fcmaterials_capi/1') out.bar = this.bartender(msg, now);
    else if (s === 'codexentry/1') out.codex = this.codexEntry(msg, now);
    else if (s === 'approachsettlement/1') {
      out.settlement = this.settlement(msg, now);
      const f = this.stationFact(msg.SystemAddress, msg.Name_Localised || msg.Name, { surface: true, body: msg.BodyName || null }, msg.timestamp, now);
      if (f != null) out.stfact = f;
    }
    else if (s === 'fssbodysignals/1') out.scan = this.bodySignals(msg, now);
    else if (s === 'journal/1') {
      const e = msg.event;
      if (e === 'Scan') out.scan = this.scan(msg, now);
      else if (e === 'SAASignalsFound') out.scan = this.bodySignals(msg, now);
      else if ((e === 'Docked' || e === 'CarrierJump' || e === 'Location') && msg.StationType === 'FleetCarrier') out.carrier = this.sawCarrier(msg.StationName, null, msg.StarSystem, msg.timestamp, now, msg.MarketID);
      if ((e === 'Docked' || (e === 'Location' && msg.Docked)) && msg.StationType !== 'FleetCarrier') { const f = this.dockFact(msg, now); if (f != null) out.stfact = f; }
    }
    return out;
  }

  /**
   * Tu Journal: aprende los nombres de las especies (el Códice de EDDN no trae el texto) y, para que funcione
   * también sin EDMC, cuenta tus propios atraques en portanaves, sus bartenders y las señales que detectas.
   */
  journal(e, now = Date.now()) {
    if (!e) return;
    if ((e.event === 'FSDJump' || e.event === 'Location' || e.event === 'CarrierJump') && e.StarSystem) this.curSys = e.StarSystem;
    if (e.event === 'Docked' && e.StarSystem) this.curSys = e.StarSystem;
    // atracado en un portanaves (Docked, o Location/CarrierJump estando atracado)
    if ((e.event === 'Docked' || ((e.event === 'Location' || e.event === 'CarrierJump') && e.Docked)) && e.StationType === 'FleetCarrier' && e.StarSystem) {
      this.sawCarrier(e.StationName, null, e.StarSystem, e.timestamp, now, e.MarketID);
    }
    // bartender del portanaves (mismo formato que fcmaterials_journal/1 de EDDN)
    if (e.event === 'FCMaterials') this.bartender(e, now);
    if (e.event === 'FSDJump' || e.event === 'Location' || e.event === 'CarrierJump') this.curSa = e.SystemAddress ?? null;
    let fact = null;
    if (e.event === 'Docked' || ((e.event === 'Location' || e.event === 'CarrierJump') && e.Docked)) fact = this.dockFact(e, now);
    if (e.event === 'ApproachSettlement') {
      this.settlement(e, now);
      fact = this.stationFact(e.SystemAddress, e.Name_Localised || e.Name, { surface: true, body: e.BodyName || null }, e.timestamp, now);
    }
    if (e.event === 'FSSSignalDiscovered' && e.IsStation) fact = this.stationSignals(e.SystemAddress ?? this.curSa, [e], e.timestamp, now);
    // señales del FSS de tu sistema (el diario escribe una por evento y sin el nombre del sistema)
    if (e.event === 'FSSSignalDiscovered' && this.curSys) this.fssSignals({ StarSystem: this.curSys, timestamp: e.timestamp, signals: [e] }, now);
    const learn = (k, v) => { if (k && v && !/^\$/.test(v) && this.names.get(k) !== v) { setCapped(this.names, k, v, LIMIT.names); this.base.dirty = true; } };
    if (e.event === 'CodexEntry') learn(e.Name, e.Name_Localised);
    if (e.event === 'ScanOrganic') { learn(e.Species, e.Species_Localised); learn(e.Variant, e.Variant_Localised); learn(e.Genus, e.Genus_Localised); }
    return fact != null ? { stfact: fact } : null;
  }

  tradeMarket(msg, now) {
    // sin lista de mercancías (p. ej. un mensaje solo con prohibidos) no se sabe nada de precios
    if (!this.route.length || !msg.systemName || !Array.isArray(msg.commodities) || !msg.commodities.length) return null;
    const sys = sysKey(msg.systemName); const st = String(msg.stationName || '').toLowerCase();
    const pts = this.route.filter((p) => p.sys === sys && p.station === st);
    if (!pts.length) return null;
    const t = ms(msg.timestamp) || now;
    const byKey = new Map((msg.commodities || []).map((c) => [this.keyOf(c.name), c]));
    const changed = [];
    for (const p of pts) {
      const c = byKey.get(p.key);
      const id = `${p.hop}|${p.kind}|${p.key}`;
      const prev = this.trade.get(id);
      if (prev && prev.t > t) continue;
      const v = c ? (p.kind === 'buy' ? { price: Number(c.buyPrice) || 0, qty: Number(c.stock) || 0 } : { price: Number(c.sellPrice) || 0, qty: Number(c.demand) || 0 }) : { price: 0, qty: 0 };
      this.trade.set(id, { ...v, t, rx: now });
      changed.push({ ...p, ...v });
    }
    if (changed.length) this.touch();
    return changed.length ? changed : null;
  }

  outfit(msg, ships, now) {
    const list = ships ? msg.ships : msg.modules;
    if (!Array.isArray(list) || msg.marketId == null) return null;
    const want = ships ? this.wantShips : this.wantMods;
    if (!want.size) return null;
    const mid = String(msg.marketId); const t = ms(msg.timestamp) || now;
    const kind = ships ? 'ship' : 'module';
    const have = new Set(list.map(symKey));
    const fresh = [];
    for (const sym of want) {
      const id = `${mid}|${sym}`;
      const prev = this.mods.get(id);
      if (prev && prev.t > t) continue;
      if (have.has(sym)) {
        setCapped(this.mods, id, { mid, kind, sym, sysName: msg.systemName, station: msg.stationName || null, t, rx: now }, LIMIT.mods);
        if (!prev) fresh.push(this.mods.get(id));
      } else if (prev) this.mods.delete(id);
    }
    if (fresh.length) this.touch();
    return fresh.length ? fresh : null;
  }

  /** Un portanaves visto en un sistema. Devuelve { cs, moved, followed } si es nuevo o ha cambiado de sistema. */
  sawCarrier(nameOrCs, name, system, ts, now, mid) {
    const m = CALLSIGN.exec(String(nameOrCs || '').trim().toUpperCase());
    if (!m || !system) return null;
    const cs = m[1];
    const t = ms(ts) || now;
    const prev = this.carriers.get(cs);
    if (prev && prev.t > t) return null;
    const full = name || (String(nameOrCs).trim().length > 8 ? String(nameOrCs).trim().slice(0, -8).trim() : null);
    const moved = !!(prev && sysKey(prev.sysName) !== sysKey(system));
    const c = { cs, name: full || (prev && prev.name) || null, sysName: system, t, rx: moved || !prev ? now : prev.rx, prev: moved ? prev.sysName : (prev && prev.prev) || null };
    setCapped(this.carriers, cs, c, LIMIT.carriers);
    if (mid != null) this.midCs.set(String(mid), cs);
    if (!prev || moved) { this.touch(); return { cs, moved, followed: this.follow.has(cs), sysName: system }; }
    return null;
  }

  fssSignals(msg, now) {
    const sys = msg.StarSystem;
    if (!sys || !Array.isArray(msg.signals)) return {};
    const out = {};
    let carrier = null; let sig = false;
    const k = sysKey(sys);
    for (const x of msg.signals) {
      if (x.IsStation && (x.SignalType === 'FleetCarrier' || CALLSIGN.test(String(x.SignalName || '')))) {
        const r = this.sawCarrier(x.SignalName, null, sys, x.timestamp || msg.timestamp, now);
        if (r && (!carrier || r.followed)) carrier = r;
        continue;
      }
      const kd = signalKind(x.SignalName, x.SignalType);
      if (!kd) continue;
      const t = ms(x.timestamp || msg.timestamp) || now;
      const S = this.signals.get(k) || { sysName: sys, items: {} };
      const id = String(x.SignalName).replace(/:#index=\d+;?/, '').replace(/;$/, '');
      const prev = S.items[id];
      S.items[id] = { ...kd, t: Math.max(t, prev ? prev.t : 0) };
      setCapped(this.signals, k, S, LIMIT.signals);
      sig = true;
    }
    if (sig) { this.touch(); out.signal = sys; }
    if (carrier) out.carrier = carrier;
    return out;
  }

  bartender(msg, now) {
    const cs0 = String(msg.CarrierID || '').toUpperCase();
    const mid = msg.MarketID != null ? String(msg.MarketID) : null;
    const cs = CALLSIGN.test(cs0) ? CALLSIGN.exec(cs0)[1] : (mid && this.midCs.get(mid)) || null;
    if (!cs) return null;
    let items = [];
    if (Array.isArray(msg.Items)) items = msg.Items.map((x) => ({ key: matKey(x.Name), stock: Number(x.Stock) || 0, price: Number(x.Price) || 0 }));
    else if (msg.Items && msg.Items.sales) {
      const sales = Array.isArray(msg.Items.sales) ? msg.Items.sales : Object.values(msg.Items.sales);
      items = sales.map((x) => ({ key: matKey(x.name || x.Name), stock: Number(x.stock ?? x.Stock) || 0, price: Number(x.price ?? x.Price) || 0 }));
    }
    items = items.filter((x) => x.key && x.stock > 0);
    const t = ms(msg.timestamp) || now;
    const prev = this.bars.get(cs);
    if (prev && prev.t > t) return null;
    if (mid) this.midCs.set(mid, cs);
    const before = new Set(prev ? prev.items.map((x) => x.key) : []);
    setCapped(this.bars, cs, { cs, mid, name: msg.CarrierName || (prev && prev.name) || null, items, t, rx: now }, LIMIT.bars);
    this.touch();
    return { cs, fresh: items.filter((x) => !before.has(x.key)).map((x) => x.key) };
  }

  codexEntry(msg, now) {
    if (!/Biology/i.test(String(msg.Category || '')) || !msg.Name || !msg.System) return null;
    const body = msg.BodyName || null;
    const id = `${sysKey(msg.System)}|${body || ''}|${msg.Name}`;
    const t = ms(msg.timestamp) || now;
    const prev = this.codex.get(id);
    if (prev && prev.t >= t) return null;
    setCapped(this.codex, id, { name: msg.Name, entry: msg.EntryID ?? null, sysName: msg.System, body, t }, LIMIT.codex);
    this.touch();
    return msg.System;
  }

  scanRec(sys) {
    const k = sysKey(sys);
    return this.scans.get(k) || { sysName: sys, t: 0, n: 0, notable: {}, bio: {} };
  }

  scan(e, now) {
    if (!e.StarSystem || !e.BodyName) return null;
    const S = this.scanRec(e.StarSystem);
    const t = ms(e.timestamp) || now;
    S.t = Math.max(S.t, t); S.n += 1;
    const tag = notableBody(e);
    if (tag) S.notable[e.BodyName] = tag;
    setCapped(this.scans, sysKey(e.StarSystem), S, LIMIT.scans);
    this.base.dirty = true;
    return e.StarSystem;
  }

  bodySignals(e, now) {
    const sys = e.StarSystem;
    if (!sys || !e.BodyName || !Array.isArray(e.Signals)) return null;
    const bio = e.Signals.find((x) => /Biological/i.test(String(x.Type || '')));
    if (!bio || !bio.Count) return null;
    const S = this.scanRec(sys);
    S.t = Math.max(S.t, ms(e.timestamp) || now);
    S.bio[e.BodyName] = Math.max(S.bio[e.BodyName] || 0, Number(bio.Count) || 0);
    setCapped(this.scans, sysKey(sys), S, LIMIT.scans);
    this.touch();
    return sys;
  }

  /* ---------- consultas ---------- */

  /** Estado actual de cada parada de la ruta: { `${hop}|${kind}|${key}`: { price, qty, t, delta (fracción), bad } } */
  tradeView() {
    const out = {};
    for (const p of this.route) {
      const id = `${p.hop}|${p.kind}|${p.key}`;
      const v = this.trade.get(id);
      if (!v) continue;
      const delta = p.planned ? (v.price - p.planned) / p.planned : null;
      // peor para ti: comprar más caro, vender más barato, o no hay bastante stock / demanda
      const worse = delta != null && (p.kind === 'buy' ? delta > 0.05 : delta < -0.05);
      const short = v.qty < (p.amount || 0);
      out[id] = { ...v, delta, bad: worse || short || v.price === 0, short, kind: p.kind, name: p.name, hop: p.hop, amount: p.amount, planned: p.planned };
    }
    return out;
  }

  /** Dónde se ha visto lo que buscas: { símbolo: [{ station, system, kind, t, rx, dist }] } (lo más cercano primero). */
  wishView(origin, now = Date.now()) {
    const out = {};
    for (const o of this.mods.values()) {
      if (now - o.t > AGE.mods) continue;
      if (!(o.kind === 'ship' ? this.wantShips : this.wantMods).has(o.sym)) continue;
      const p = this.base.posOf(o.sysName);
      (out[o.sym] || (out[o.sym] = [])).push({ station: o.station, system: o.sysName, kind: o.kind, t: o.t, rx: o.rx, dist: p && origin ? dist(p, origin) : null, fresh: o.rx > this.seen.mods });
    }
    for (const k of Object.keys(out)) out[k].sort((a, b) => (a.dist ?? 1e9) - (b.dist ?? 1e9)).splice(8);
    return out;
  }

  carrierInfo(c, origin) {
    const p = this.base.posOf(c.sysName);
    const b = this.bars.get(c.cs);
    return { cs: c.cs, name: c.name, system: c.sysName, t: c.t, rx: c.rx, prev: c.prev, dist: p && origin ? dist(p, origin) : null, followed: this.follow.has(c.cs), bartender: !!(b && b.items.length), fresh: c.rx > this.seen.carrier };
  }

  /** Portanaves vistos en un sistema (de los últimos días). */
  carriersIn(system, origin, now = Date.now(), maxAge = 2 * 86400000) {
    const k = sysKey(system);
    if (!k) return [];
    const out = [];
    for (const c of this.carriers.values()) if (sysKey(c.sysName) === k && now - c.t < maxAge) out.push(this.carrierInfo(c, origin));
    return out.sort((a, b) => b.t - a.t);
  }

  followedView(origin) {
    return [...this.follow].map((cs) => { const c = this.carriers.get(cs); return c ? this.carrierInfo(c, origin) : { cs, name: null, system: null, t: null, followed: true }; });
  }

  /** Bartenders a menos de `radius` al, con lo que venden de `want` (claves de materiales) primero. */
  barsNear(origin, radius, want, now = Date.now()) {
    if (!origin) return [];
    const W = new Set(want || []);
    const out = [];
    for (const b of this.bars.values()) {
      if (now - b.t > AGE.bar || !b.items.length) continue;
      const c = this.carriers.get(b.cs);
      const p = c && this.base.posOf(c.sysName);
      if (!p) continue;
      const d = dist(p, origin);
      if (d > radius) continue;
      const match = b.items.filter((x) => W.has(x.key));
      out.push({ cs: b.cs, name: b.name || (c && c.name), system: c.sysName, dist: d, t: b.t, rx: b.rx, count: b.items.length, match, fresh: b.rx > this.seen.bar });
    }
    return out.sort((a, b) => b.match.length - a.match.length || a.dist - b.dist).slice(0, 40);
  }

  /** Señales del FSS (zonas de combate, RES…) a menos de `radius` al. */
  signalsNear(origin, radius, now = Date.now()) {
    if (!origin) return [];
    const out = [];
    for (const S of this.signals.values()) {
      const items = Object.values(S.items).filter((x) => now - x.t < (AGE.signal[x.kind] || AGE.signal.other));
      if (!items.length) continue;
      const p = this.base.posOf(S.sysName);
      if (!p) continue;
      const d = dist(p, origin);
      if (d <= radius) out.push({ system: S.sysName, dist: d, t: Math.max(...items.map((x) => x.t)), items: items.sort((a, b) => a.kind.localeCompare(b.kind) || String(a.label).localeCompare(b.label)) });
    }
    return out.sort((a, b) => a.dist - b.dist).slice(0, 60);
  }

  /** Nombre legible de una especie del Códice. */
  speciesName(key) {
    if (this.names.has(key)) return this.names.get(key);
    // sin el nombre aprendido: género y número («Stratum · 07»)
    const m = /^\$Codex_Ent_([A-Za-z_]+?)_(\d+)(?:_([A-Z]))?_Name;$/.exec(String(key || ''));
    if (m) {
      const base = `$Codex_Ent_${m[1]}_${m[2]}_Name;`;
      if (m[3] && this.names.has(base)) return this.names.get(base);
      const g = GENUS[m[1]];
      return `${g ? g[0] : m[1].replace(/_/g, ' ')} · ${m[2]}`;
    }
    return String(key || '').replace(/^\$Codex_Ent_|_Name;$/g, '').replace(/_/g, ' ');
  }

  /** Especies registradas por otros en un sistema: { cuerpo: [nombres] }. */
  codexIn(system) {
    const k = sysKey(system);
    const out = {};
    if (!k) return out;
    for (const c of this.codex.values()) {
      if (sysKey(c.sysName) !== k) continue;
      const list = out[c.body || ''] || (out[c.body || ''] = []);
      const n = this.speciesName(c.name);
      if (!list.includes(n)) list.push(n);
    }
    return out;
  }

  /** Especies vistas cerca: [{ name, count, system, body, dist, t }] (la aparición más cercana de cada una). */
  codexNear(origin, radius, now = Date.now()) {
    if (!origin) return [];
    const best = new Map();
    for (const c of this.codex.values()) {
      if (now - c.t > AGE.codex) continue;
      const p = this.base.posOf(c.sysName);
      if (!p) continue;
      const d = dist(p, origin);
      if (d > radius) continue;
      const name = this.speciesName(c.name);
      const b = best.get(name);
      if (!b) best.set(name, { name, count: 1, system: c.sysName, body: c.body, dist: d, t: c.t });
      else { b.count += 1; if (d < b.dist) Object.assign(b, { system: c.sysName, body: c.body, dist: d }); b.t = Math.max(b.t, c.t); }
    }
    return [...best.values()].sort((a, b) => a.dist - b.dist || b.count - a.count).slice(0, 60);
  }

  /** Datos recientes de los sistemas de una ruta: { sistema (minúsculas): { t, n, notable: [etiquetas], bio: n cuerpos } } */
  routeView(systems, now = Date.now()) {
    const out = {};
    for (const name of systems || []) {
      const S = this.scans.get(sysKey(name));
      if (!S || now - S.t > AGE.scan) continue;
      const tags = {};
      for (const t of Object.values(S.notable)) tags[t] = (tags[t] || 0) + 1;
      out[sysKey(name)] = { t: S.t, n: S.n, notable: Object.entries(tags).map(([t, n]) => (n > 1 ? `${t} ×${n}` : t)), bio: Object.keys(S.bio).length, bioSignals: Object.values(S.bio).reduce((a, x) => a + x, 0) };
    }
    return out;
  }

  markSeen(kind, now = Date.now()) { if (kind in this.seen) { this.seen[kind] = now; this.touch(); } }
}

module.exports = { LiveExtra, signalKind, notableBody, CALLSIGN };
