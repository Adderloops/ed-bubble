'use strict';

/**
 * BGS: lo que haces por cada facción en cada sistema, agrupado por tick, y la influencia de
 * las facciones de los sistemas que visitas. Inspirado en BGS-Tally (plugin de EDMC, de aussig, MIT):
 * mismas reglas para repartir cada acción, código propio.
 *
 * Todo sale del Journal (también al arrancar, con el historial). Lo grande (todas las acciones y
 * las facciones de cada sistema visitado) se guarda en propiedades no enumerables, para que no
 * viaje a la ventana ni a la tablet con cada actualización: lo que se pinta sale de view().
 *
 * Tipos de acción (k):
 *   inf / inf2  influencia de misiones (primaria / secundaria), v = puntos con signo, lvl = número de «+»
 *   conflict    misión de guerra o elecciones completada (el juego no da la influencia)
 *   failed      misión fallida            buy     compras en el mercado (v = CR)
 *   trade       beneficio de ventas (v = CR, puede ser negativo)     black   beneficio en el mercado negro
 *   carto       datos de cartografía (CR) exo     datos de exobiología (CR)
 *   bounty      recompensas cobradas (CR) bonds   bonos de combate cobrados (CR)
 *   sar         búsqueda y rescate (v = unidades)
 *   murder      naves asesinadas          murderFoot   asesinatos a pie
 *   scenario    escenario de instalación espacial (a mano, ±1)
 *   gcz / scz   zona de conflicto a pie / en el espacio ganada para la facción (v = 1; size l/m/h;
 *               a pie, name = asentamiento; en el espacio, obj = objetivos secundarios). Como BGS-Tally,
 *               se cuenta al primer bono de combate y se da por ganada: el diario no dice quién gana.
 */

const EVENTS = ['Location', 'FSDJump', 'CarrierJump', 'Docked', 'Undocked', 'MissionAccepted', 'MissionCompleted', 'MissionFailed',
  'RedeemVoucher', 'MarketBuy', 'MarketSell', 'SellExplorationData', 'MultiSellExplorationData', 'SellOrganicData',
  'SearchAndRescue', 'ShipTargeted', 'CommitCrime',
  // zonas de conflicto
  'ApproachSettlement', 'SupercruiseDestinationDrop', 'SupercruiseEntry', 'FactionKillBond', 'CapShipBond', 'Died', 'Resurrect'];
// eventos que en el historial solo sirven para el BGS (el resto del modelo no los usa al arrancar)
const ONLY_BGS = new Set(['ShipTargeted', 'CommitCrime', 'SearchAndRescue', 'ApproachSettlement', 'SupercruiseDestinationDrop', 'SupercruiseEntry']);

/* Zonas de conflicto (mismas reglas que BGS-Tally) */
const CZ_TIMEOUT = 5 * 60000; // sin bonos en 5 min, ya no estás en esa zona
const CZ_GROUND_LOW = 5000; const CZ_GROUND_MED = 38000; // bono por baja a pie: < 5.000 baja, < 38.000 media, si no alta
const CZ_CAPTAIN = new Set(['$LUASC_Scenario_Warzone_NPC_WarzoneGeneral_Emp;', '$LUASC_Scenario_Warzone_NPC_WarzoneGeneral_Fed;', '$LUASC_Scenario_Warzone_NPC_WarzoneGeneral_Ind;']);
const CZ_SPECOPS = new Set(['$LUASC_Scenario_Warzone_NPC_SpecOps_A;', '$LUASC_Scenario_Warzone_NPC_SpecOps_B;', '$LUASC_Scenario_Warzone_NPC_SpecOps_G;', '$LUASC_Scenario_Warzone_NPC_SpecOps_D;']);
const CZ_CORRESPONDENT = '$LUASC_Scenario_Warzone_NPC_WarzoneCorrespondent;';
const CZ_SIZE = { l: 'baja', m: 'media', h: 'alta' };

const KEEP_DAYS = 21; // acciones guardadas (bastan para el tick actual, el anterior y unos cuantos más)
const MAX_ACTS = 6000;
const MAX_HIST = 8; // cambios de influencia guardados por sistema
const MAX_TICKS = 30;
const PF = "Pilots' Federation Local Branch";
const CONFLICT_STATES = new Set(['War', 'CivilWar', 'Election']);

const KINDS = ['inf', 'inf2', 'conflict', 'failed', 'buy', 'trade', 'black', 'carto', 'exo', 'bounty', 'bonds', 'sar', 'murder', 'murderFoot', 'scenario', 'gcz', 'scz'];
// acciones que perjudican a la facción
const NEGATIVE = new Set(['failed', 'murder', 'murderFoot']);

function create() {
  return { ticks: [], my: null, exclude: [], ver: 0 };
}

/** Datos internos (no enumerables): acciones, sistemas, misiones y contexto. */
function store(state) {
  if (!state._bgs) {
    Object.defineProperty(state, '_bgs', {
      value: { acts: [], manual: [], sys: {}, names: {}, missions: {}, targets: {}, ctx: { addr: null, name: null, stationFaction: null, stationType: null, docked: false, cz: null, target: null } },
      enumerable: false, writable: true, configurable: true,
    });
  }
  if (!state.bgs) state.bgs = create();
  return state._bgs;
}

const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
const key = (a) => (a == null ? null : String(a));
const tsMs = (t) => { const n = Date.parse(t); return Number.isFinite(n) ? n : Date.now(); };

function addAct(state, B, a) {
  if (!a.f || !a.addr) return false;
  if (!Number.isFinite(Date.parse(a.at))) return false; // sin fecha válida no se sabe en qué tick cae: se descarta en vez de contarla como de ahora
  B.acts.push(a);
  // recorte: lo antiguo y lo que sobra
  const since = tsMs(a.at) - KEEP_DAYS * 86400000;
  if (B.acts.length > MAX_ACTS || tsMs(B.acts[0].at) < since) B.acts = B.acts.filter((x) => tsMs(x.at) >= since).slice(-MAX_ACTS);
  state.bgs.ver += 1;
  return true;
}

/** ¿La facción está en el sistema? (si no hay datos del sistema, se da por buena) */
function inSystem(B, addr, faction) {
  const s = B.sys[key(addr)];
  if (!s || !s.factions.length) return true;
  return s.factions.some((f) => f.name === faction);
}

function snapshot(state, B, e) {
  const addr = key(e.SystemAddress); if (!addr) return;
  B.names[addr] = e.StarSystem || B.names[addr] || null;
  if (!Array.isArray(e.Factions)) return;
  const factions = e.Factions.filter((f) => f && f.Name && f.Name !== PF).map((f) => ({
    name: f.Name,
    inf: Number.isFinite(Number(f.Influence)) ? Number(f.Influence) : null,
    state: f.FactionState || 'None',
    active: (f.ActiveStates || []).map((x) => x.State).filter(Boolean),
    pending: (f.PendingStates || []).map((x) => x.State).filter(Boolean),
    recovering: (f.RecoveringStates || []).map((x) => x.State).filter(Boolean),
    gov: f.Government || null, allegiance: f.Allegiance || null,
    happiness: f.Happiness_Localised || null, rep: Number.isFinite(Number(f.MyReputation)) ? Number(f.MyReputation) : null,
  })).sort((a, b) => (b.inf || 0) - (a.inf || 0));
  const conflicts = (e.Conflicts || []).filter((c) => c && c.Faction1 && c.Faction2).map((c) => ({
    type: c.WarType || null, status: c.Status || null,
    f1: { name: c.Faction1.Name, won: num(c.Faction1.WonDays), stake: c.Faction1.Stake || '' },
    f2: { name: c.Faction2.Name, won: num(c.Faction2.WonDays), stake: c.Faction2.Stake || '' },
  }));
  const prev = B.sys[addr];
  const hist = prev ? prev.hist.slice() : [];
  const inf = Object.fromEntries(factions.map((f) => [f.name, f.inf]));
  const lastH = hist[hist.length - 1];
  const same = lastH && Object.keys(inf).length === Object.keys(lastH.inf).length && Object.entries(inf).every(([n, v]) => lastH.inf[n] === v);
  if (!same) { hist.push({ at: e.timestamp || null, inf }); if (hist.length > MAX_HIST) hist.splice(0, hist.length - MAX_HIST); }
  B.sys[addr] = {
    addr, name: e.StarSystem || null, at: e.timestamp || null, factions, conflicts,
    controlling: (e.SystemFaction && e.SystemFaction.Name) || null,
    population: e.Population ?? null, economy: e.SystemEconomy_Localised || null, government: e.SystemGovernment_Localised || null, security: e.SystemSecurity_Localised || null,
    hist,
  };
  state.bgs.ver += 1;
}

function apply(state, e) {
  if (!e || !EVENTS.includes(e.event)) return false;
  const B = store(state);
  const C = B.ctx;
  const at = e.timestamp || new Date().toISOString();
  const here = (f, k, v, extra) => addAct(state, B, { at, addr: C.addr, f, k, v, ...extra });
  switch (e.event) {
    case 'Location': case 'FSDJump': case 'CarrierJump': {
      const moved = e.SystemAddress != null && key(e.SystemAddress) !== C.addr;
      if (e.SystemAddress != null) { C.addr = key(e.SystemAddress); C.name = e.StarSystem || null; }
      snapshot(state, B, e);
      C.docked = !!e.Docked;
      if (e.Docked || e.event === 'CarrierJump') {
        if (moved) { C.stationFaction = null; C.stationType = null; } // un Docked sin StationFaction no hereda la del sistema anterior
        if (e.StationFaction) C.stationFaction = e.StationFaction.Name || null;
        if (e.StationType) C.stationType = e.StationType;
      } else if (e.event === 'FSDJump' || moved) { C.stationFaction = null; C.stationType = null; }
      return true;
    }
    case 'Docked':
      if (e.SystemAddress != null) { C.addr = key(e.SystemAddress); C.name = e.StarSystem || C.name; B.names[C.addr] = C.name; }
      C.stationFaction = (e.StationFaction && e.StationFaction.Name) || null;
      C.stationType = e.StationType || null; C.docked = true;
      return false;
    case 'Undocked':
      C.docked = false;
      return false;
    case 'MissionAccepted':
      if (e.MissionID == null) return false;
      B.missions[String(e.MissionID)] = { faction: e.Faction || null, target: e.TargetFaction || null, addr: C.addr, name: e.Name || null, at };
      // misiones muy antiguas que nunca terminaron (el Journal no siempre las cierra)
      for (const [id, m] of Object.entries(B.missions)) if (tsMs(at) - tsMs(m.at) > 40 * 86400000) delete B.missions[id];
      return false;
    case 'MissionCompleted': {
      const m = B.missions[String(e.MissionID)] || null;
      let any = false;
      for (const fe of e.FactionEffects || []) {
        const fac = fe.Faction || (m && m.target) || '';
        if (!fac) continue;
        const primary = fac === e.Faction;
        const infs = Array.isArray(fe.Influence) ? fe.Influence : [];
        if (infs.length) {
          for (const x of infs) {
            const lvl = String(x.Influence || '').replace(/[^+]/g, '').length;
            if (!lvl || x.SystemAddress == null) continue;
            const good = x.Trend === 'UpGood' || x.Trend === 'DownGood';
            any = addAct(state, B, { at, addr: key(x.SystemAddress), f: fac, k: primary ? 'inf' : 'inf2', v: good ? lvl : -lvl, lvl }) || any;
          }
        } else if (primary && m && m.addr) {
          // guerra y elecciones: el juego no da la influencia; cuenta si la facción está en conflicto
          const s = B.sys[m.addr];
          const f = s && s.factions.find((x) => x.name === fac);
          const inConflict = (f && CONFLICT_STATES.has(f.state)) || (s && s.conflicts.some((c) => c.status === 'active' && (c.f1.name === fac || c.f2.name === fac)));
          if (inConflict) any = addAct(state, B, { at, addr: m.addr, f: fac, k: 'conflict', v: 1 }) || any;
        }
      }
      delete B.missions[String(e.MissionID)];
      return any;
    }
    case 'MissionFailed': {
      const m = B.missions[String(e.MissionID)];
      delete B.missions[String(e.MissionID)];
      if (!m || !m.faction || !m.addr) return false;
      return addAct(state, B, { at, addr: m.addr, f: m.faction, k: 'failed', v: 1 });
    }
    case 'RedeemVoucher': {
      let any = false;
      const half = C.stationType === 'FleetCarrier'; // en un portanaves se cobra la mitad para la facción
      if (e.Type === 'bounty') {
        for (const x of e.Factions || []) {
          if (!x.Faction || !inSystem(B, C.addr, x.Faction)) continue;
          any = here(x.Faction, 'bounty', half ? num(x.Amount) / 2 : num(x.Amount)) || any;
        }
      } else if (e.Type === 'CombatBond') {
        const list = Array.isArray(e.Factions) && e.Factions.length ? e.Factions.map((x) => ({ f: x.Faction, a: x.Amount })) : [{ f: e.Faction, a: e.Amount }];
        for (const x of list) if (x.f && inSystem(B, C.addr, x.f)) any = here(x.f, 'bonds', num(x.a)) || any;
      }
      return any;
    }
    case 'MarketBuy':
      if (!C.stationFaction || !inSystem(B, C.addr, C.stationFaction)) return false;
      return here(C.stationFaction, 'buy', num(e.TotalCost), { n: num(e.Count) });
    case 'MarketSell': {
      if (!C.stationFaction || !inSystem(B, C.addr, C.stationFaction)) return false;
      const profit = num(e.TotalSale) - num(e.Count) * num(e.AvgPricePaid);
      return here(C.stationFaction, e.BlackMarket ? 'black' : 'trade', profit, { n: num(e.Count) });
    }
    case 'SellExplorationData': case 'MultiSellExplorationData': {
      if (!C.stationFaction || !inSystem(B, C.addr, C.stationFaction)) return false;
      const v = Math.max(num(e.TotalEarnings), num(e.BaseValue) + num(e.Bonus));
      return v > 0 ? here(C.stationFaction, 'carto', v) : false;
    }
    case 'SellOrganicData': {
      if (!C.stationFaction || !inSystem(B, C.addr, C.stationFaction)) return false;
      const v = (e.BioData || []).reduce((a, x) => a + num(x.Value) + num(x.Bonus), 0);
      return v > 0 ? here(C.stationFaction, 'exo', v) : false;
    }
    case 'SearchAndRescue':
      if (!C.stationFaction || !inSystem(B, C.addr, C.stationFaction) || !num(e.Count)) return false;
      return here(C.stationFaction, 'sar', num(e.Count), { item: e.Name_Localised || e.Name || null });
    case 'ShipTargeted':
      if (e.TargetLocked) C.target = null;
      if (e.PilotName) C.target = { pilot: e.PilotName, faction: e.Faction || null };
      // la facción de la nave: el CommitCrime de un asesinato trae la del sistema, no la de la víctima
      if (e.Faction && e.PilotName_Localised) {
        B.targets[e.PilotName_Localised] = e.Faction;
        const ks = Object.keys(B.targets); if (ks.length > 60) delete B.targets[ks[0]];
      }
      return false;
    case 'CommitCrime':
      if (e.CrimeType === 'murder') {
        const f = B.targets[e.Victim]; if (!f) return false;
        delete B.targets[e.Victim];
        return inSystem(B, C.addr, f) ? here(f, 'murder', 1) : false;
      }
      if (e.CrimeType === 'onFoot_murder' && e.Faction) return inSystem(B, C.addr, e.Faction) ? here(e.Faction, 'murderFoot', 1) : false;
      return false;
    /* ---- zonas de conflicto ---- */
    case 'SupercruiseEntry': case 'Died': case 'Resurrect':
      C.cz = null; C.target = null; return false;
    case 'ApproachSettlement':
      C.cz = { kind: 'ground', at, name: e.Name_Localised || e.Name || null, acts: {} };
      return false;
    case 'SupercruiseDestinationDrop': {
      const t = String(e.Type || '').toLowerCase();
      const m = /^\$warzone_pointrace_(low|med|high)/.exec(t);
      C.cz = m ? { kind: 'space', at, size: m[1][0], acts: {}, done: {} } : null;
      C.target = null; // la nave fijada antes de llegar no es de esta zona
      return false;
    }
    case 'FactionKillBond': {
      const cz = C.cz;
      if (!cz || /thargoid/i.test(String(e.VictimFaction || ''))) return false;
      if (tsMs(at) - tsMs(cz.at) > CZ_TIMEOUT) { C.cz = null; return false; }
      cz.at = at;
      const fac = e.AwardingFaction || '';
      if (!fac || !inSystem(B, C.addr, fac)) return false;
      if (cz.kind === 'ground') {
        const size = num(e.Reward) < CZ_GROUND_LOW ? 'l' : num(e.Reward) < CZ_GROUND_MED ? 'm' : 'h';
        const a = cz.acts[fac];
        // en equipo los bonos se reparten: la zona sube de tamaño si luego llega un bono mayor, nunca baja
        if (a) { if ('lmh'.indexOf(size) > 'lmh'.indexOf(a.size)) { a.size = size; state.bgs.ver += 1; return true; } return false; }
        cz.acts[fac] = { at, addr: C.addr, f: fac, k: 'gcz', v: 1, size, name: cz.name };
        return addAct(state, B, cz.acts[fac]);
      }
      // en el espacio: la zona cuenta una vez; los objetivos secundarios, por la última nave fijada (puede fallar: el orden del diario no es fiable)
      let changed = false;
      let a = cz.acts[fac];
      if (!a) { a = cz.acts[fac] = { at, addr: C.addr, f: fac, k: 'scz', v: 1, size: cz.size, obj: { capt: 0, specops: 0, prop: 0, cs: 0 } }; changed = addAct(state, B, a); }
      const T = C.target;
      if (T && T.faction !== fac && e.VictimFaction !== fac) {
        const kind = CZ_CAPTAIN.has(T.pilot) ? 'capt' : CZ_SPECOPS.has(T.pilot) ? 'specops' : T.pilot === CZ_CORRESPONDENT ? 'prop' : null;
        if (kind && !cz.done[kind]) { cz.done[kind] = true; a.obj[kind] += 1; state.bgs.ver += 1; changed = true; }
      }
      return changed;
    }
    case 'CapShipBond': {
      const cz = C.cz;
      if (!cz || cz.kind !== 'space') return false;
      if (tsMs(at) - tsMs(cz.at) > CZ_TIMEOUT) { C.cz = null; return false; } // como en FactionKillBond: sin bonos en 5 min ya no estás en la zona
      const fac = e.AwardingFaction || '';
      if (!fac || !inSystem(B, C.addr, fac)) return false;
      cz.at = at;
      let a = cz.acts[fac];
      if (!a) { a = cz.acts[fac] = { at, addr: C.addr, f: fac, k: 'scz', v: 1, size: cz.size, obj: { capt: 0, specops: 0, prop: 0, cs: 0 } }; addAct(state, B, a); }
      a.obj.cs += 1; state.bgs.ver += 1;
      return true;
    }
    default: return false;
  }
}

/* ---------- ticks, ajustes y anotaciones a mano (llegan de la app) ---------- */

/** Añade un tick (ISO). Devuelve true si es nuevo. */
function addTick(state, iso) {
  store(state);
  const t = tsMs(iso); if (!Number.isFinite(Date.parse(iso))) return false;
  const T = state.bgs.ticks;
  if (T.some((x) => Math.abs(tsMs(x) - t) < 60000)) return false;
  T.push(new Date(t).toISOString());
  T.sort();
  if (T.length > MAX_TICKS) T.splice(0, T.length - MAX_TICKS);
  state.bgs.ver += 1;
  return true;
}
function setTicks(state, list) { store(state); state.bgs.ticks = []; for (const t of list || []) addTick(state, t); }
function setMy(state, name) { store(state); state.bgs.my = name ? String(name).slice(0, 120) : null; state.bgs.ver += 1; }
function setExclude(state, list) { store(state); state.bgs.exclude = Array.isArray(list) ? list.map(String).slice(0, 200) : []; state.bgs.ver += 1; }
/** Anotaciones a mano (escenarios de instalación espacial): [{ at, addr, name, f, k, v }] */
function setManual(state, list) {
  const B = store(state);
  B.manual = (Array.isArray(list) ? list : []).filter((a) => a && a.addr && a.f && KINDS.includes(a.k)).map((a) => ({ at: a.at, addr: key(a.addr), f: a.f, k: a.k, v: num(a.v) }));
  for (const a of list || []) if (a && a.addr && a.name && !B.names[key(a.addr)]) B.names[key(a.addr)] = a.name;
  state.bgs.ver += 1;
}

/* ---------- vista ---------- */

const MAX_WINS = 10; // ticks del historial que se muestran (el actual y 9 anteriores)
const GAP = 30 * 3600000; // un tramo de más de 30 h entre ticks conocidos: la app estuvo cerrada y hay varios ticks dentro

/**
 * Ventanas de tiempo, de la más nueva a la más antigua: [0] el tick actual (desde el último), [1] el anterior…
 * Antes del primer tick conocido, una de 24 h marcada «aprox.». Sin ningún tick: últimas 24 h.
 */
function histWindows(ticks, now = Date.now(), max = MAX_WINS) {
  const T = (ticks || []).map(tsMs).filter((t) => t <= now + 60000).sort((a, b) => a - b);
  if (!T.length) return [{ from: now - 86400000, to: Infinity, noTick: true }, { from: now - 2 * 86400000, to: now - 86400000, noTick: true, approx: true }];
  const out = [{ from: T[T.length - 1], to: Infinity }];
  for (let i = T.length - 1; i > 0 && out.length < max; i -= 1) out.push({ from: T[i - 1], to: T[i], gap: T[i] - T[i - 1] > GAP });
  if (out.length < max) out.push({ from: T[0] - 86400000, to: T[0], approx: true });
  return out;
}
/** Tick actual y anterior (compatibilidad). */
function windows(ticks, now = Date.now()) { const H = histWindows(ticks, now, 2); return { cur: H[0], prev: H[1] }; }

const emptyF = () => ({ inf: 0, inf2: 0, lvl: [0, 0, 0, 0, 0, 0], conflict: 0, failed: 0, buy: 0, trade: 0, black: 0, carto: 0, exo: 0, bounty: 0, bonds: 0, sar: 0, murder: 0, murderFoot: 0, scenario: 0,
  gcz: 0, scz: 0, gczSize: { l: 0, m: 0, h: 0 }, sczSize: { l: 0, m: 0, h: 0 }, settlements: [], czObj: { capt: 0, specops: 0, prop: 0, cs: 0 }, n: 0, last: null });

/** Suma las acciones de una ventana por sistema y facción. */
function tally(acts, w, exclude = []) {
  const ex = new Set(exclude);
  const systems = {};
  for (const a of acts) {
    const t = tsMs(a.at);
    if (t < w.from || t >= w.to) continue;
    const s = systems[a.addr] || (systems[a.addr] = { addr: a.addr, factions: {}, n: 0, last: null });
    const f = s.factions[a.f] || (s.factions[a.f] = emptyF());
    if (a.k === 'inf' || a.k === 'inf2') { f[a.k] += a.v; if (a.k === 'inf' && a.lvl >= 1 && a.lvl <= 5) f.lvl[a.lvl] += a.v > 0 ? 1 : -1; } else if (a.k === 'gcz' || a.k === 'scz') {
      f[a.k] += 1; if (a.size in f[`${a.k}Size`]) f[`${a.k}Size`][a.size] += 1;
      if (a.k === 'gcz' && a.name && !f.settlements.includes(a.name)) f.settlements.push(a.name);
      if (a.obj) for (const k of Object.keys(f.czObj)) f.czObj[k] += a.obj[k] || 0;
    } else f[a.k] += a.v;
    f.n += 1; s.n += 1;
    if (!f.last || a.at > f.last) f.last = a.at;
    if (!s.last || a.at > s.last) s.last = a.at;
  }
  return Object.values(systems).map((s) => ({
    ...s,
    excluded: ex.has(s.addr),
    factions: Object.entries(s.factions).map(([name, f]) => ({ name, ...f, excluded: ex.has(s.addr) || ex.has(`${s.addr}|${name}`) })).sort((a, b) => b.n - a.n),
  })).sort((a, b) => String(b.last).localeCompare(String(a.last)));
}

/** Facciones de un sistema con la variación frente al último cambio de influencia anterior. */
function systemInfo(B, addr, my) {
  const s = B.sys[key(addr)];
  if (!s) return null;
  const cur = s.hist[s.hist.length - 1];
  const ref = s.hist.length > 1 ? s.hist[s.hist.length - 2] : null;
  const factions = s.factions.map((f) => {
    const before = ref && ref.inf[f.name] != null ? ref.inf[f.name] : null;
    return { ...f, delta: before != null && f.inf != null ? f.inf - before : null, my: !!my && f.name === my };
  });
  const lead = factions[0] || null;
  const mine = my ? factions.find((f) => f.name === my) : null;
  return {
    addr: s.addr, name: s.name, at: s.at, refAt: ref ? ref.at : null, infAt: cur ? cur.at : null,
    controlling: s.controlling, population: s.population, economy: s.economy, government: s.government, security: s.security,
    factions, conflicts: s.conflicts.filter((c) => c.status === 'active' || c.status === 'pending'),
    myGap: mine && lead && mine.inf != null && lead.inf != null ? lead.inf - mine.inf : null,
    myRank: mine ? factions.indexOf(mine) + 1 : null,
  };
}

function view(state, now = Date.now()) {
  const B = store(state);
  const H = histWindows(state.bgs.ticks, now);
  const acts = B.manual.length ? B.acts.concat(B.manual) : B.acts;
  const name = (a) => B.names[a] || (B.sys[a] && B.sys[a].name) || null;
  const wins = H.map((w) => {
    const systems = tally(acts, w, state.bgs.exclude);
    for (const x of systems) x.name = name(x.addr);
    return { from: w.from, to: Number.isFinite(w.to) ? w.to : null, approx: !!w.approx, gap: !!w.gap, noTick: !!w.noTick, n: systems.reduce((a, x) => a + x.n, 0), systems };
  });
  const W = { cur: H[0], prev: H[1] };
  const cur = wins[0].systems; const prev = wins[1] ? wins[1].systems : [];
  const addrs = new Set(wins.flatMap((w) => w.systems.map((x) => x.addr)));
  if (B.ctx.addr) addrs.add(B.ctx.addr);
  const systems = {};
  for (const a of addrs) { const info = systemInfo(B, a, state.bgs.my); if (info) systems[a] = info; }
  const T = state.bgs.ticks;
  return {
    ver: state.bgs.ver,
    tick: T.length ? T[T.length - 1] : null,
    prevTick: T.length > 1 ? T[T.length - 2] : null,
    win: { cur: { from: W.cur.from, noTick: !!W.cur.noTick }, prev: { from: W.prev.from, to: W.prev.to, approx: !!W.prev.approx, noTick: !!W.prev.noTick } },
    here: B.ctx.addr, hereName: B.ctx.name, stationFaction: B.ctx.docked ? B.ctx.stationFaction : null,
    my: state.bgs.my,
    cur, prev, systems,
    wins, // historial: [0] = este tick, [1] = el anterior… (cada uno con sus sistemas y facciones)
  };
}

/* ---------- informe para Discord ---------- */

function fmtCr(n) {
  const a = Math.abs(n); const s = n < 0 ? '−' : '';
  if (a >= 1e9) return `${s}${(a / 1e9).toLocaleString('es-ES', { maximumFractionDigits: 2 })} MM CR`;
  if (a >= 1e6) return `${s}${(a / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 1 })} M CR`;
  if (a >= 1e3) return `${s}${Math.round(a / 1e3).toLocaleString('es-ES')} k CR`;
  return `${s}${Math.round(a).toLocaleString('es-ES')} CR`;
}
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');

/** «2 alta, 1 media» */
function czSizes(S) { return ['h', 'm', 'l'].filter((k) => S[k]).map((k) => `${S[k]} ${CZ_SIZE[k]}`).join(', '); }
/** Objetivos secundarios de las zonas en el espacio: «capitán, 2 naves capitales» */
function czObjText(o) {
  const p = [];
  if (o.capt) p.push(o.capt === 1 ? 'capitán' : `${o.capt} capitanes`);
  if (o.specops) p.push(o.specops === 1 ? 'ala de operaciones especiales' : `${o.specops} alas de operaciones especiales`);
  if (o.prop) p.push(o.prop === 1 ? 'propagandista' : `${o.prop} propagandistas`);
  if (o.cs) p.push(o.cs === 1 ? 'nave capital' : `${o.cs} naves capitales`);
  return p.join(', ');
}

/** Partes de la actividad de una facción, en texto: [{ text, bad }] */
function factionParts(f) {
  const out = [];
  if (f.inf) out.push({ text: `INF ${signed(f.inf)}` });
  if (f.inf2) out.push({ text: `INF secundaria ${signed(f.inf2)}` });
  if (f.conflict) out.push({ text: `Misiones de conflicto ${f.conflict}` });
  if (f.trade) out.push({ text: `Comercio ${f.trade < 0 ? 'pérdida ' : ''}${fmtCr(Math.abs(f.trade))}`, bad: f.trade < 0 });
  if (f.buy) out.push({ text: `Compras ${fmtCr(f.buy)}` });
  if (f.black) out.push({ text: `Mercado negro ${fmtCr(f.black)}` });
  if (f.carto) out.push({ text: `Cartografía ${fmtCr(f.carto)}` });
  if (f.exo) out.push({ text: `Exobiología ${fmtCr(f.exo)}` });
  if (f.bounty) out.push({ text: `Recompensas ${fmtCr(f.bounty)}` });
  if (f.bonds) out.push({ text: `Bonos de combate ${fmtCr(f.bonds)}` });
  if (f.sar) out.push({ text: `Rescate ${f.sar}` });
  if (f.gcz) out.push({ text: `ZC a pie ${czSizes(f.gczSize)}${f.settlements.length ? ` (${f.settlements.slice(0, 4).join(', ')}${f.settlements.length > 4 ? '…' : ''})` : ''}` });
  if (f.scz) out.push({ text: `ZC en el espacio ${czSizes(f.sczSize)}${czObjText(f.czObj) ? ` (${czObjText(f.czObj)})` : ''}` });
  if (f.scenario) out.push({ text: `Escenarios ${f.scenario}` });
  if (f.failed) out.push({ text: `Misiones fallidas ${f.failed}`, bad: true });
  if (f.murder) out.push({ text: `Asesinatos ${f.murder}`, bad: true });
  if (f.murderFoot) out.push({ text: `Asesinatos a pie ${f.murderFoot}`, bad: true });
  return out;
}

const fmtTick = (iso) => {
  const d = new Date(iso); if (!Number.isFinite(d.getTime())) return '—';
  const p = (x) => String(x).padStart(2, '0');
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`;
};

/**
 * Texto para Discord de una ventana («cur» o «prev») de view(): un bloque por sistema y una línea
 * por facción. Sin lo excluido. Devuelve '' si no hay nada que contar.
 */
function report(v, which = 'cur', { cmdr = null, only = null } = {}) {
  const i = which === 'prev' ? 1 : which === 'cur' ? 0 : Math.max(0, Math.min((v.wins || []).length - 1, Number(which) || 0));
  const W = v.wins && v.wins[i] ? v.wins[i] : { ...(i ? v.win.prev : v.win.cur), systems: i ? v.prev : v.cur };
  // only: solo esa facción (tu facción); entonces no se aplica lo quitado del informe, porque la eliges a propósito
  const list = only ? W.systems : W.systems.filter((s) => !s.excluded);
  const head = W.noTick ? 'últimas 24 h' : i ? `tick ${fmtTick(W.from)}${W.approx ? ' (aprox.)' : ''} → ${fmtTick(W.to)}${W.gap ? ' (varios ticks)' : ''}` : `desde el tick ${fmtTick(W.from)}`;
  const blocks = [];
  for (const s of list) {
    const info = v.systems[s.addr];
    const lines = [];
    for (const f of s.factions) {
      if (only ? f.name !== only : f.excluded) continue;
      const parts = factionParts(f); if (!parts.length) continue;
      const fi = info && info.factions.find((x) => x.name === f.name);
      const inf = fi && fi.inf != null ? ` (${(fi.inf * 100).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %)` : '';
      lines.push(`${parts.some((p) => p.bad) && !parts.some((p) => !p.bad) ? '🔴' : '🟢'} **${f.name}**${inf}: ${parts.map((p) => (p.bad ? `*${p.text}*` : p.text)).join(' · ')}`);
    }
    if (lines.length) blocks.push(`**${s.name || `Sistema ${s.addr}`}**\n${lines.join('\n')}`);
  }
  if (!blocks.length) return '';
  return `**BGS · ${head}**${only ? ` · ${only}` : ''}${cmdr ? ` · CMDR ${cmdr}` : ''}\n\n${blocks.join('\n\n')}`;
}

/** Trocea un texto en mensajes de Discord (máx. 2000 caracteres), sin cortar líneas si se puede. */
function splitDiscord(text, max = 1900) {
  const out = []; let cur = '';
  for (const line of String(text || '').split('\n')) {
    const l = line.length > max ? line.slice(0, max) : line;
    if (cur && cur.length + 1 + l.length > max) { out.push(cur); cur = l; } else cur = cur ? `${cur}\n${l}` : l;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

/** ¿Es una URL de webhook de Discord? (solo https a discord.com / discordapp.com) */
function isWebhook(url) {
  return /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/webhooks\/\d{5,30}\/[\w-]{20,200}$/.test(String(url || '').trim());
}

/** Lee la hora del tick de la respuesta del detector de CMDR Zoy (galtick.json). */
function parseGalTick(json) {
  const raw = json && (json.lastGalaxyTick || json.lastGalaxyTickTime);
  const t = Date.parse(raw);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

module.exports = { histWindows, MAX_WINS, czSizes, czObjText, EVENTS, ONLY_BGS, KINDS, NEGATIVE, create, apply, store, addTick, setTicks, setMy, setExclude, setManual, windows, tally, view, report, factionParts, fmtCr, fmtTick, splitDiscord, isWebhook, parseGalTick };
