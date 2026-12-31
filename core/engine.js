'use strict';

/**
 * Motor de datos de ED BUBBLE. Sigue en vivo el Journal y los JSON del juego,
 * mantiene un único estado (model.js) y avisa de cada cambio con 'update'
 * (agrupando cambios seguidos para no saturar la interfaz).
 *
 *   const engine = new Engine({ folder });
 *   engine.on('update', ({ state, view }) => …);
 *   engine.start();
 */

const fs = require('fs');
const path = require('path');
const EventEmitter = require('events');

const { JournalTailer, getJournalFolder } = require('./services/journal-tailer');
const StatusReader = require('./services/status-reader');
const model = require('./model');
const derive = require('./derive');
const bgs = require('./bgs');
const rare = require('./rareplanets');

class JsonFileWatcher {
  constructor(file, intervalMs, onData) {
    this.file = file; this.intervalMs = intervalMs; this.onData = onData; this._last = null; this._timer = null;
  }
  start() { this.tick(); this._timer = setInterval(() => this.tick(), this.intervalMs); }
  stop() { if (this._timer) clearInterval(this._timer); this._timer = null; }
  tick() {
    let raw;
    try { raw = fs.readFileSync(this.file, 'utf8'); } catch (e) { return; }
    if (raw === this._last) return;
    let json;
    try { json = JSON.parse(raw); } catch (e) { return; } // a medio escribir: se reintenta
    this._last = raw;
    this.onData(json);
  }
}

class Engine extends EventEmitter {
  constructor(opts = {}) {
    super();
    this.folder = opts.folder || getJournalFolder();
    this.throttleMs = opts.throttleMs ?? 150;
    this.state = model.createState();
    this._pending = null;
    this.rareRules = []; // reglas de la alarma de planetas raros (ajuste rareRules, ver core/rareplanets.js)
    this.tailer = new JournalTailer(this.folder, opts.journalPollMs || 400);
    this.status = new StatusReader(this.folder, opts.statusPollMs || 400);
    this.cargo = new JsonFileWatcher(path.join(this.folder, 'Cargo.json'), 1000, (j) => { model.applyCargo(this.state, j); this.changed(); });
    this.locker = new JsonFileWatcher(path.join(this.folder, 'ShipLocker.json'), 1500, (j) => { model.applyLocker(this.state, j, 'locker'); this.changed(); });
    this.backpack = new JsonFileWatcher(path.join(this.folder, 'Backpack.json'), 1500, (j) => { model.applyLocker(this.state, j, 'backpack'); this.changed(); });
    this.market = new JsonFileWatcher(path.join(this.folder, 'Market.json'), 1500, (j) => { model.applyMarket(this.state, j); this.changed(); });
    this.navroute = new JsonFileWatcher(path.join(this.folder, 'NavRoute.json'), 1000, (j) => { model.applyNavRoute(this.state, j); this.changed(); });

    this.tailer.on('event', (e) => {
      const b = bgs.apply(this.state, e); // BGS: tu actividad por facción y la influencia de cada sistema (core/bgs.js)
      const m = model.applyEvent(this.state, e);
      // alarma de planetas raros: solo eventos de ahora (al abrir la app se relee el Journal en curso y no debe avisar de lo viejo)
      const fresh = !e.timestamp || Date.now() - Date.parse(e.timestamp) < 120000 || !Number.isFinite(Date.parse(e.timestamp));
      const r = fresh && this.rareRules.length ? rare.onJournal(this.state, e, this.rareRules) : [];
      if (r.length) this.emit('rare', r);
      if (m || b || r.length) this.changed();
    });
    this.tailer.on('file-changed', (file) => {
      this.state.connection.journal = true;
      this.state.connection.journalFile = path.basename(file);
      this.changed();
    });
    this.tailer.on('error', (err) => { this.state.connection.journal = false; this.emit('warning', err.message); this.changed(); });
  }

  /**
   * Historial: repasa los Journals anteriores (últimas semanas) solo para
   * recuperar lo que no está en la sesión actual: construcciones de colonización,
   * última estación atracada e ingenieros. Lo demás sale del Journal en curso.
   */
  loadHistory({ maxFiles = 25, maxDays = 45, maxBytes = 60 * 1024 * 1024 } = {}) {
    const KEEP = ['Location', 'Docked', 'Undocked', 'ColonisationConstructionDepot', 'EngineerProgress', 'EngineerCraft', 'FSDJump', 'Powerplay', 'Loadout', 'ModuleBuy', 'ModuleSell', 'ModuleStore', 'ModuleRetrieve', 'ModuleSwap', 'MassModuleStore',
      // a pie: equipos, trajes y armas (no hay evento con todo lo que tienes)
      'SuitLoadout', 'SwitchSuitLoadout', 'CreateSuitLoadout', 'RenameSuitLoadout', 'DeleteSuitLoadout', 'LoadoutEquipModule', 'LoadoutRemoveModule', 'BuySuit', 'SellSuit', 'UpgradeSuit', 'BuyWeapon', 'SellWeapon', 'UpgradeWeapon',
      // materiales de ingeniería de nave: el total al arrancar el juego y lo que cambia después
      'Materials', 'MaterialCollected', 'MaterialDiscarded', 'MaterialTrade', 'Synthesis', 'TechnologyBroker', 'ScientificResearch', 'EngineerContribution', 'MissionCompleted',
      // combate: bonos y recompensas por cobrar, y misiones de masacre en curso
      'MissionAccepted', 'MissionRedirected', 'MissionAbandoned', 'MissionFailed', 'Missions', 'Bounty', 'FactionKillBond', 'CapShipBond', 'RedeemVoucher', 'Died',
      // exploración: datos sin vender desde la última venta (cartografía y exobiología)
      'Scan', 'SAAScanComplete', 'ScanOrganic', 'SellOrganicData', 'SellExplorationData', 'MultiSellExplorationData', 'FSSDiscoveryScan', 'FSSAllBodiesFound', 'FSSBodySignals', 'SAASignalsFound',
      // comercio: lo que pagaste por la bodega y dónde minaste
      'MarketBuy', 'MarketSell', 'MiningRefined', 'EjectCargo',
      // Powerplay: méritos ganados en cada sistema (para los puntos de control del ciclo)
      'PowerplayMerits',
      // BGS: lo que solo usa core/bgs.js (el resto de sus eventos ya está en la lista)
      'SearchAndRescue', 'ShipTargeted', 'CommitCrime',
      // crimen (core/crime.js): deuda por jurisdicción desde 4.5
      'CrimeConfirm', 'CrimeBountyPayoff', 'Resurrect', 'ApproachSettlement', 'SupercruiseDestinationDrop', 'SupercruiseEntry',
      // CMDR: rangos, reputación, estadísticas, escuadrón y flota
      'Rank', 'Progress', 'Promotion', 'Reputation', 'Statistics', 'SquadronStartup', 'JoinedSquadron', 'LeftSquadron', 'SquadronPromotion', 'SquadronDemotion', 'KickedFromSquadron', 'DisbandedSquadron', 'StoredShips', 'ShipyardSwap', 'ShipyardBuy', 'ShipyardSell', 'SellShipOnRebuy', 'ShipyardTransfer', 'SetUserShipName',
      // Carrier
      'CarrierLocation', 'CarrierStats', 'CarrierJumpRequest', 'CarrierJumpCancelled', 'CarrierJump', 'CarrierDepositFuel', 'CarrierFinance', 'CarrierBankTransfer', 'CarrierCrewServices', 'CarrierDockingPermission', 'CarrierNameChange', 'CarrierDecommission', 'CarrierCancelDecommission'];
    const KEEP_SET = new Set(KEEP);
    const CRIME_ONLY = new Set(['CommitCrime', 'CrimeConfirm', 'CrimeBountyPayoff']);
    const EVENT_RE = /"event":"([A-Za-z0-9_]+)"/;
    const CARRIER = /^Carrier/;
    const CMDR = new Set(['Rank', 'Progress', 'Promotion', 'Reputation', 'Statistics', 'SquadronStartup', 'JoinedSquadron', 'LeftSquadron', 'SquadronPromotion', 'SquadronDemotion', 'KickedFromSquadron', 'DisbandedSquadron', 'StoredShips', 'ShipyardSwap', 'ShipyardBuy', 'ShipyardSell', 'SellShipOnRebuy', 'ShipyardTransfer', 'SetUserShipName']);
    const TRADE = new Set(['MarketBuy', 'MarketSell', 'MiningRefined', 'EjectCargo']);
    // (si al arrancar sigues en el último sistema del historial, sus cuerpos ya escaneados se conservan)
    const EXPLORE = new Set(['Scan', 'SAAScanComplete', 'ScanOrganic', 'SellOrganicData', 'SellExplorationData', 'MultiSellExplorationData', 'FSSDiscoveryScan', 'FSSAllBodiesFound', 'FSSBodySignals', 'SAASignalsFound']);
    let files;
    try { files = fs.readdirSync(this.folder).filter((f) => /^Journal\..*\.log$/.test(f)).sort(); } catch (e) { return 0; }
    files = files.slice(0, -1); // el último lo lee el tailer en vivo
    const since = Date.now() - maxDays * 86400000;
    const picked = [];
    let bytes = 0;
    for (const f of files.reverse()) {
      if (picked.length >= maxFiles) break;
      let st; try { st = fs.statSync(path.join(this.folder, f)); } catch (e) { continue; }
      if (st.mtimeMs < since || bytes + st.size > maxBytes) break;
      picked.unshift(f); bytes += st.size;
    }
    let n = 0;
    let histSys = { system: null, address: null }; // sistema de cada evento antiguo (para lo minado)
    for (const f of picked) {
      let text; try { text = fs.readFileSync(path.join(this.folder, f), 'utf8'); } catch (e) { this.emit('warning', `no se pudo leer ${f}: ${e.message}`); continue; }
      for (const line of text.split(/\r?\n/)) {
        // el nombre del evento se saca con una expresión y se busca en un Set (antes se recorría KEEP entero por cada línea: segundos al arrancar)
        const em = line && EVENT_RE.exec(line);
        if (!em || !KEEP_SET.has(em[1])) continue;
        let e; try { e = JSON.parse(line); } catch (x) { continue; }
        if (!KEEP.includes(e.event)) continue;
        // BGS: todas sus acciones de los diarios recientes (el tick actual y los anteriores)
        if (bgs.EVENTS.includes(e.event)) bgs.apply(this.state, e);
        if (CRIME_ONLY.has(e.event)) { require('./crime').apply(this.state, e); n += 1; continue; }
        if (bgs.ONLY_BGS.has(e.event)) { n += 1; continue; }
        // de los saltos antiguos solo interesa el control de Powerplay (no cuentan como sesión)
        // de los sistemas antiguos solo cuenta lo que queda sin vender (no los cuerpos del sistema actual)
        if (EXPLORE.has(e.event)) require('./exploration').apply(this.state, e);
        if (e.event === 'FSDJump' || e.event === 'Location' || e.event === 'CarrierJump') histSys = { system: e.StarSystem || null, address: e.SystemAddress ?? null };
        if (TRADE.has(e.event)) { require('./trade').apply(this.state, { ...e, _system: histSys.system, _address: histSys.address }); n += 1; continue; }
        if (EXPLORE.has(e.event)) { n += 1; continue; }
        if (CARRIER.test(e.event)) { require('./carrier').apply(this.state, e); n += 1; continue; }
        if (CMDR.has(e.event)) { require('./cmdr').apply(this.state, e); n += 1; continue; }
        if (e.event === 'PowerplayMerits') { model.applyEvent(this.state, { ...e, _system: histSys.system, _hist: true }); n += 1; continue; }
        if (e.event === 'FSDJump') { require('./exploration').apply(this.state, e); model.recordControl(this.state, e); model.recordJumpFuel(this.state, e); }
        else model.applyEvent(this.state, e);
        n += 1;
      }
    }
    // lo de sesiones pasadas no es "sesión" ni "ahora"
    this.state.log = [];
    this.state.location.docked = false;
    this.state.colonisation.current = null;
    this.state.session.bounties = 0;
    require('./combat').afterHistory(this.state);
    require('./crime').afterHistory(this.state);
    this.state.marketOpen = false; // el mercado abierto solo cuenta si lo abres con la app en marcha (evento Market en directo)
    return n;
  }

  start() {
    try { this.historyEvents = this.loadHistory(); } catch (e) { this.emit('warning', `historial: ${e.message}`); }
    this.tailer.start();
    this.status.start((decoded) => { model.applyStatus(this.state, decoded.raw, decoded); this.changed(); });
    this.cargo.start();
    this.navroute.start();
    this.market.start(); this.locker.start(); this.backpack.start();
  }

  stop() { this.tailer.stop(); this.status.stop(); this.cargo.stop(); this.navroute.stop(); this.market.stop(); this.locker.stop(); this.backpack.stop(); }

  /** Sistema de Powerplay que se sigue (se mantiene aunque saltes a otro). */
  setTrackedSystem(name) { this.state.powerplay.tracked = name || null; this.changed(); }

  /**
   * Control de Powerplay de un sistema que llega de fuera (EDDN o Spansh): se mete en su
   * sitio por fecha y no se repite si no ha cambiado nada desde la entrada anterior.
   */
  addRemoteControl(e, src = 'eddn') {
    if (!e || !e.StarSystem || !e.timestamp) return false;
    const { computeControl } = require('./services/powerplay-control');
    const pp = this.state.powerplay;
    const put = (bucket, entry, same, cap) => {
      const list = bucket[e.StarSystem] || (bucket[e.StarSystem] = []);
      if (list.some((x) => x.at === entry.at)) return false;
      const tm = (v) => { const t = Date.parse(v); return Number.isFinite(t) ? t : null; }; // EDDN y Spansh escriben la fecha distinto
      let i = list.findIndex((x) => (tm(x.at) != null && tm(entry.at) != null ? tm(x.at) > tm(entry.at) : String(x.at) > String(entry.at)));
      if (i < 0) i = list.length;
      if (i > 0 && same(list[i - 1], entry)) return false;
      list.splice(i, 0, entry);
      if (list.length > cap) list.splice(0, list.length - cap);
      return true;
    };
    let changed = false;
    const control = computeControl(e);
    if (control) {
      const same = (a, b) => a.power === b.power && ['state', 'progress', 'reinforcement', 'undermining'].every((k) => a.control[k] === b.control[k]);
      changed = put(pp.systems, { at: e.timestamp, control, power: e.ControllingPower || null, powers: e.Powers || [], src }, same, 40) || changed;
    }
    if (Array.isArray(e.PowerplayConflictProgress) && e.PowerplayConflictProgress.length) {
      const { ACQ_CAP } = model;
      if (!pp.conflicts) pp.conflicts = {};
      const powers = e.PowerplayConflictProgress.map((x) => ({ power: x.Power, progress: Number(x.ConflictProgress) || 0, cp: Math.round((Number(x.ConflictProgress) || 0) * ACQ_CAP) })).sort((a, b) => b.progress - a.progress);
      const same = (a, b) => a.powers.length === b.powers.length && a.powers.every((x, j) => x.power === b.powers[j].power && x.progress === b.powers[j].progress);
      changed = put(pp.conflicts, { at: e.timestamp, state: e.PowerplayState || null, powers, src }, same, 20) || changed;
    }
    if (changed) this.changed();
    return changed;
  }

  /** Posiciones de las muestras biológicas guardadas (el diario no las tiene): se recuperan al reabrir la app en el mismo sistema. */
  restoreBioSamples(saved) {
    let n = 0;
    for (const [body, byGenus] of Object.entries(saved || {})) {
      for (const [g, x] of Object.entries(byGenus || {})) {
        const cur = this.state.bio[body] && this.state.bio[body][g];
        if (cur && x && cur.speciesKey === x.speciesKey && (!cur.samples || !cur.samples.length) && Array.isArray(x.samples) && x.samples.length) { cur.samples = x.samples.slice(0, cur.step); n += 1; }
      }
    }
    if (n) this.changed();
  }

  /** BGS: ticks conocidos, tu facción, lo excluido del informe y lo anotado a mano (ver core/bgs.js). */
  setBgsTicks(list) { bgs.setTicks(this.state, list); this.changed(); }
  addBgsTick(iso) { const n = bgs.addTick(this.state, iso); if (n) this.changed(); return n; }
  setBgsMy(name) { bgs.setMy(this.state, name); this.changed(); }
  setBgsExclude(list) { bgs.setExclude(this.state, list); this.changed(); }
  setBgsManual(list) { bgs.setManual(this.state, list); this.changed(); }
  bgsView() { return bgs.view(this.state); }

  /** Ruta de comercio de Spansh (o null para quitarla). */
  setTradeRoute(r) { this.state.tradeRoute = r || null; this.changed(); }

  /** Ruta de neutrones de Spansh (o null para quitarla). */
  setNeutronRoute(r) { this.state.neutron = r || null; this.changed(); }

  /** Cuerpos del sistema según Spansh (volcado), para Exploración. bodies null: Spansh no lo tiene. */
  /**
   * Carrier: si no hay datos de gestión (CarrierStats) en el historial reciente, busca el último en
   * diarios más antiguos, del más nuevo al más viejo, y para en cuanto lo encuentra.
   */
  findOldCarrierStats() {
    const C = this.state.carrier;
    if (C && C.own && C.own.at) return false;
    let files = [];
    try { files = fs.readdirSync(this.folder).filter((f) => /^Journal\..*\.log$/.test(f)).sort().reverse(); } catch (e) { return false; }
    const want = C && C.own && C.own.id;
    for (const f of files) {
      let txt;
      try { txt = fs.readFileSync(path.join(this.folder, f), 'utf8'); } catch (e) { this.emit('warning', `no se pudo leer ${f}: ${e.message}`); continue; }
      if (!txt.includes('"CarrierStats"')) continue;
      const lines = txt.split('\n').filter((l) => l.includes('"event":"CarrierStats"')).reverse();
      for (const l of lines) {
        let e; try { e = JSON.parse(l); } catch (err) { continue; }
        if (/squadron/i.test(String(e.CarrierType || ''))) continue;
        if (want && e.CarrierID !== want) continue;
        require('./carrier').apply(this.state, e);
        this.changed();
        return true;
      }
    }
    return false;
  }

  setSpanshSystem(address, bodies, error) {
    this.state.exploration.spansh = { address, bodies: bodies || null, error: error || null, at: Date.now() };
    // alarma de planetas raros: al llegar a un sistema que otros ya escanearon
    const X = this.state.exploration;
    if (bodies && this.rareRules.length && X.system && X.system.address === address) {
      const r = rare.onSpansh(this.state, address, X.system.name, bodies, this.rareRules);
      if (r.length) this.emit('rare', r);
    }
    this.changed();
  }

  /** Reglas de la alarma de planetas raros (ya validadas) e historial guardado de avisos. */
  setRareRules(rules) { this.rareRules = Array.isArray(rules) ? rules : []; this.changed(); }
  setRareLog(list) { rare.setLog(this.state, list); this.changed(); }
  /** «Visto»: el aviso (o todos) deja de parpadear. */
  rareSeen(id) { if (rare.markSeen(this.state, id)) this.emit('rare-seen'); this.changed(); }
  /** Prueba: lanza un aviso de ejemplo con la primera regla activa (o con uno genérico). */
  rareTest(rule) {
    const f = { src: 'fss', name: 'Sistema de ejemplo 5 f', bodyId: 5, system: 'Sistema de ejemplo', address: -Date.now(), cls: 'Rocky body', clsKey: 'rockybody', atmoKey: 'thinammoniarich', atmo: 'Thin Ammonia-rich', volcKey: 'novolcanism', volc: 'No volcanism', terra: false, landable: true, gravity: 0.41, temp: 214, dist: 3420, materials: [], rings: false };
    const r = rare.evaluate(this.state, f, [{ ...(rule || { id: 'prueba', name: 'Prueba', color: 'auto', blink: '30', sound: true, app: true, overlay: true }), on: true, fss: true, known: true, maxKnown: 100, cls: [], atmo: [], volc: [], materials: [], range: {} }]);
    if (r.length) { this.state.rare.log = this.state.rare.log.filter((x) => !r.some((a) => a.id === x.id)); this.emit('rare', r); this.changed(); } // la prueba no queda en el historial
    return r.length;
  }

  /** Especies posibles de cada cuerpo con señales biológicas del sistema actual: { bodyId: [{ genus, species }] }. */
  /** Variantes ya descubiertas (lo leído de todos los diarios): se suman a lo de la sesión en vivo. */
  setBioVariants(have) { require('./biovariants').addBase(this.state, have); this.changed(); }
  /** partial = la predicción se hizo sin lo que sabe Spansh del sistema (no respondió): «no hay plantas» no se puede afirmar. */
  setSystemBio(address, bodies, partial) { this.state.exploration.sysBio = { address, bodies: bodies || {}, partial: !!partial }; this.changed(); }

  /** Valores de especies biológicas aprendidos de Spansh o guardados. */
  learnBioValues(map) { if (require('./exploration').learnBioValues(this.state, map)) this.changed(); }

  /** Coordenadas de un sitio de superficie de este sistema que la app sabe por otra vía (EDDN, sesiones anteriores). */
  addSettlement(x) {
    if (!x || !x.name || x.lat == null) return;
    const k = String(x.name).toLowerCase();
    if (!this.state.settlements) this.state.settlements = {};
    const p = this.state.settlements[k];
    if (p && p.lat === x.lat && p.lon === x.lon) return;
    this.state.settlements[k] = { name: x.name, body: x.body || null, lat: x.lat, lon: x.lon, marketId: null, src: x.src || null };
    this.changed();
  }

  /** Fija (o quita, con null) las coordenadas de destino en un planeta. */
  setExoPlan(p) { this.state.exoPlan = p || null; this.changed(); }
  setSurfaceTarget(t) { this.state.surfaceTarget = t || null; this.changed(); }

  snapshot() {
    this.state.updatedAt = new Date().toISOString();
    return { state: this.state, view: derive.view(this.state) };
  }

  changed() {
    if (this._pending) return;
    this._pending = setTimeout(() => { this._pending = null; this.emit('update', this.snapshot()); }, this.throttleMs);
  }
}

module.exports = { Engine, getJournalFolder };
