'use strict';

/** Estados de ejemplo del motor y datos reales que comparten smoke-ui.js (jsdom) y overflow-ui.js (Chromium). */

const model = require('../../core/model');
const derive = require('../../core/derive');

/* ---------- estados de ejemplo ---------- */
const T = (n) => new Date(Date.UTC(2026, 11, 1, 12, 0, n)).toISOString();
function play(events, state = model.createState()) {
  let i = 0;
  for (const e of events) model.applyEvent(state, { timestamp: T(i++), ...e });
  return state;
}
const MODULES = [
  { Slot: 'Armour', Item: 'anaconda_armour_grade3', On: true, Health: 1 },
  { Slot: 'PowerPlant', Item: 'int_powerplant_size8_class5', On: true, Health: 1, Engineering: { BlueprintName: 'PowerPlant_Boosted', Level: 5, ExperimentalEffect: 'special_powerplant_cooled' } },
  { Slot: 'MainEngines', Item: 'int_engine_size7_class5', On: true, Health: 1 },
  { Slot: 'FrameShiftDrive', Item: 'int_hyperdrive_size7_class5', On: true, Health: 1, Engineering: { BlueprintName: 'FSD_LongRange', Level: 5, ExperimentalEffect: 'special_fsd_heavy' } },
  { Slot: 'LifeSupport', Item: 'int_lifesupport_size5_class2', On: true, Health: 1 },
  { Slot: 'PowerDistributor', Item: 'int_powerdistributor_size8_class5', On: true, Health: 1 },
  { Slot: 'Radar', Item: 'int_sensors_size8_class2', On: true, Health: 1 },
  { Slot: 'FuelTank', Item: 'int_fueltank_size5_class3', On: true, Health: 1 },
  { Slot: 'LargeHardpoint1', Item: 'hpt_beamlaser_gimbal_large', On: true, Health: 1, Priority: 0 },
  { Slot: 'MediumHardpoint1', Item: 'hpt_multicannon_gimbal_medium', On: true, Health: 1, Priority: 0 },
  { Slot: 'TinyHardpoint1', Item: 'hpt_heatsinklauncher_turret_tiny', On: true, Health: 1, Priority: 0 },
  { Slot: 'Slot01_Size8', Item: 'int_cargorack_size8_class1', On: true, Health: 1 },
  { Slot: 'Slot02_Size6', Item: 'int_shieldgenerator_size6_class5', On: true, Health: 1 },
  { Slot: 'Slot03_Size5', Item: 'int_fuelscoop_size5_class5', On: true, Health: 1 },
  { Slot: 'PaintJob', Item: 'paintjob_anaconda_default' },
];
const BASE = [
  { event: 'Fileheader', part: 1, language: 'es/ES', gameversion: '4.5.0.0' },
  { event: 'Commander', Name: 'Prueba', FID: 'F123' },
  { event: 'LoadGame', Commander: 'Prueba', Ship: 'anaconda', ShipID: 1, ShipName: 'Humo', ShipIdent: 'HM-01', FuelLevel: 32, FuelCapacity: 64, GameMode: 'Solo', Credits: 123456789, Loan: 0 },
  { event: 'Rank', Combat: 6, Trade: 13, Explore: 7, Soldier: 5, Exobiologist: 7, Empire: 9, Federation: 13, CQC: 0 },
  { event: 'Progress', Combat: 73, Trade: 100, Explore: 9, Soldier: 72, Exobiologist: 0, Empire: 29, Federation: 90, CQC: 0 },
  { event: 'Reputation', Empire: 40, Federation: 60, Alliance: 20, Independent: 10 },
  { event: 'Powerplay', Power: 'Li Yong-Rui', Rank: 100, Merits: 1000, TimePledged: 100000 },
  { event: 'Loadout', Ship: 'anaconda', ShipID: 1, ShipName: 'Humo', ShipIdent: 'HM-01', HullValue: 140000000, ModulesValue: 90000000, Rebuy: 12000000, Modules: MODULES },
  { event: 'Materials', Raw: [{ Name: 'iron', Count: 30 }, { Name: 'sulphur', Count: 12 }], Manufactured: [{ Name: 'chemicalprocessors', Count: 3 }], Encoded: [{ Name: 'disruptedwakeechoes', Count: 8 }] },
  { event: 'Missions', Active: [], Failed: [], Complete: [] },
];
const PLACE = [
  { event: 'Location', StarSystem: 'Sol', SystemAddress: 10477373803, StarPos: [0, 0, 0], Body: 'Mercury', BodyType: 'Planet', Docked: false, SystemAllegiance: 'Federation', SystemEconomy: '$economy_HighTech;', SystemGovernment: '$government_Democracy;', SystemSecurity: '$SYSTEM_SECURITY_high;', Population: 22780919531, Factions: [{ Name: 'Mother Gaia', FactionState: 'None', Government: 'Democracy', Influence: 0.5, Allegiance: 'Federation', Happiness: '$Faction_HappinessBand2;', MyReputation: 20 }, { Name: 'Sol Workers', FactionState: 'Boom', Government: 'Labour', Influence: 0.3, Allegiance: 'Federation', Happiness: '$Faction_HappinessBand2;' }] },
  { event: 'Docked', StationName: 'Daedalus', StationType: 'Orbis', StarSystem: 'Sol', SystemAddress: 10477373803, MarketID: 128016384, StationServices: ['dock', 'refuel', 'repair', 'commodities', 'outfitting', 'shipyard', 'engineer'], StationEconomy: '$economy_HighTech;', DistFromStarLS: 500, LandingPads: { Small: 17, Medium: 18, Large: 9 } },
  { event: 'Cargo', Vessel: 'Ship', Count: 40, Inventory: [{ Name: 'gold', Name_Localised: 'Oro', Count: 30 }, { Name: 'painite', Count: 10 }] },
  { event: 'MissionAccepted', Faction: 'Mother Gaia', Name: 'Mission_Delivery', LocalisedName: 'Entrega de prueba', MissionID: 1, Expiry: new Date(Date.UTC(2026, 11, 1, 12, 40)).toISOString(), DestinationSystem: 'Alpha Centauri', DestinationStation: 'Hutton Orbital', Influence: 'High', Reputation: 'Med', Reward: 450000 },
  { event: 'MissionAccepted', Faction: 'Sol Workers', Name: 'Mission_Massacre', LocalisedName: 'Masacre de prueba', MissionID: 2, Expiry: new Date(Date.UTC(2026, 11, 8, 12, 0)).toISOString(), TargetFaction: 'Piratas', KillCount: 20, Influence: 'Med', Reputation: 'Low', Reward: 1200000 },
];
const FLIGHT = [
  { event: 'Undocked', StationName: 'Daedalus', MarketID: 128016384 },
  { event: 'StartJump', JumpType: 'Hyperspace', StarSystem: 'Alpha Centauri', StarClass: 'G' },
  { event: 'FSDJump', StarSystem: 'Alpha Centauri', SystemAddress: 1, StarPos: [3.03, -0.09, 3.16], JumpDist: 4.38, FuelUsed: 1.2, FuelLevel: 30.8, Population: 10000, SystemAllegiance: 'Alliance', Factions: [] },
  { event: 'FSSDiscoveryScan', Progress: 0.5, BodyCount: 5, NonBodyCount: 2, SystemName: 'Alpha Centauri' },
  { event: 'Scan', ScanType: 'Detailed', BodyName: 'Alpha Centauri A 1', BodyID: 3, StarSystem: 'Alpha Centauri', SystemAddress: 1, DistanceFromArrivalLS: 220, PlanetClass: 'High metal content body', TerraformState: '', Landable: true, SurfaceGravity: 9.8, SurfaceTemperature: 300, MassEM: 1.2, Radius: 6500000, WasDiscovered: false, WasMapped: false },
];
const COMBAT = [
  { event: 'Bounty', Target: 'federation_dropship', VictimFaction: 'Piratas', TotalReward: 50000, Rewards: [{ Faction: 'Mother Gaia', Reward: 50000 }] },
  { event: 'ShieldState', ShieldsUp: false },
  { event: 'HullDamage', Health: 0.8, PlayerPilot: true, Fighter: false },
];

function snapshot(state) {
  state.updatedAt = new Date(Date.UTC(2026, 11, 1, 13, 0, 0)).toISOString();
  return { state, view: derive.view(state) };
}

/** En la superficie con un vehículo desplegado (pestañas SRV / RHINO / NOMAD de la página SRV). */
function onSurface(type, launch, flags, extra) {
  const st = play([...BASE, ...PLACE, ...FLIGHT, launch]);
  Object.assign(st.status, { bodyName: 'Alpha Centauri A 1', latitude: 12.34, longitude: -40.52, altitude: 361, heading: 261, planetRadius: 3300000, fireGroup: 0, flags, ...extra });
  return snapshot(st);
}
const SNAPSHOTS = [
  ['vacío (recién arrancado)', () => snapshot(model.createState())],
  ['comandante atracado', () => snapshot(play([...BASE, ...PLACE]))],
  ['en vuelo y combate', () => snapshot(play([...BASE, ...PLACE, ...FLIGHT, ...COMBAT]))],
  ['en vuelo con escudos caídos, registro variado y Powerplay', () => {
    const st = play([...BASE, ...PLACE, ...FLIGHT, ...COMBAT,
      { event: 'FSDJump', StarSystem: 'Sistema fortificado', SystemAddress: 77, StarPos: [10, 0, 4], JumpDist: 9.5, FuelUsed: 1.1, FuelLevel: 29, Population: 5000, PowerplayState: 'Fortified', ControllingPower: 'Li Yong-Rui', Powers: ['Li Yong-Rui'], Factions: [] },
      { event: 'SupercruiseEntry', StarSystem: 'Sistema fortificado' }, { event: 'SupercruiseExit', Body: 'Sistema fortificado 1', BodyType: 'Planet' },
      { event: 'ApproachBody', Body: 'Sistema fortificado 1', BodyID: 2, StarSystem: 'Sistema fortificado' }, { event: 'Touchdown', PlayerControlled: true, Body: 'Sistema fortificado 1', Latitude: 1, Longitude: 2 },
      { event: 'Liftoff', PlayerControlled: true, Body: 'Sistema fortificado 1' }, { event: 'LeaveBody', Body: 'Sistema fortificado 1', BodyID: 2, StarSystem: 'Sistema fortificado' },
      { event: 'DockingRequested', StationName: 'Daedalus' }, { event: 'DockingGranted', StationName: 'Daedalus', LandingPad: 12 }, { event: 'DockingDenied', StationName: 'Daedalus', Reason: 'NoSpace' },
      { event: 'Interdicted', Submitted: false, Interdictor: 'Pirata', IsPlayer: false }, { event: 'EscapeInterdiction', Interdictor: 'Pirata' }, { event: 'Shutdown' }]);
    st.status.flags = { areShieldsUp: false, isSupercruise: true };
    model.applyNavRoute(st, { Route: [{ StarSystem: 'Sistema fortificado', StarClass: 'K', StarPos: [10, 0, 4] }, { StarSystem: 'Barnard', StarClass: 'N', StarPos: [20, 0, 4] }] });
    return snapshot(st);
  }],
  ['exploración con planetas valiosos, primeros y cartografiados', () => snapshot(play([...BASE, ...PLACE, ...FLIGHT,
    { event: 'Scan', ScanType: 'Detailed', BodyName: 'Alpha Centauri B 1', BodyID: 4, StarSystem: 'Alpha Centauri', SystemAddress: 1, DistanceFromArrivalLS: 410, PlanetClass: 'Earth-like world', TerraformState: '', Landable: false, WasDiscovered: false, WasMapped: false, SurfaceGravity: 9.2, Radius: 6100000, MassEM: 1.1 },
    { event: 'Scan', ScanType: 'Detailed', BodyName: 'Alpha Centauri B 2', BodyID: 5, StarSystem: 'Alpha Centauri', SystemAddress: 1, DistanceFromArrivalLS: 520, PlanetClass: 'High metal content body', TerraformState: 'Terraformable', Landable: false, WasDiscovered: true, WasMapped: false, SurfaceGravity: 11, Radius: 6500000, MassEM: 1.3 },
    { event: 'Scan', ScanType: 'Detailed', BodyName: 'Alpha Centauri B 3', BodyID: 6, StarSystem: 'Alpha Centauri', SystemAddress: 1, DistanceFromArrivalLS: 640, PlanetClass: 'Water world', TerraformState: '', Landable: false, WasDiscovered: false, WasMapped: false, SurfaceGravity: 8, Radius: 5800000, MassEM: 0.9 },
    { event: 'SAAScanComplete', BodyName: 'Alpha Centauri B 1', BodyID: 4, ProbesUsed: 5, EfficiencyTarget: 6 },
    { event: 'SAAScanComplete', BodyName: 'Alpha Centauri B 3', BodyID: 6, ProbesUsed: 6, EfficiencyTarget: 6 }]))],
  ['en el Scarab', () => onSurface('testbuggy', { event: 'LaunchSRV', SRVType: 'testbuggy', SRVType_Localised: 'SRV Scarab', Loadout: 'starter', ID: 1, PlayerControlled: true }, { isInSRV: true, areLightsOn: true })],
  ['en el Rhino', () => onSurface('mev_rhino', { event: 'LaunchSRV', SRVType: 'mev_rhino', SRVType_Localised: 'Rhino', Loadout: 'starter', ID: 2, PlayerControlled: true }, { isInSRV: true })],
  ['en la Nomad', () => onSurface('lander01', { event: 'LaunchVessel', VesselType: 'lander01', VesselType_Localised: 'Nomad', Loadout: 'starter', ID: 31, PlayerControlled: true }, { isInSRV: true, isNightVision: true })],
];

/* ---------- stubs de window.edbubble ---------- */
const PREFS = {
  autoJump: false, startSection: 'puente', lastSection: 'puente', skin: 'aura', skinFont: 'rajdhani', skinBtn: 'actual', layoutMode: 'auto',
  jump: {}, alerts: { mission: true, dock: true, fuelRoute: true, prohibited: true, bgs: true, trade: true },
  rigMin: 75, web: { enabled: false }, obs: { enabled: true, always: true, lan: false }, bgsAuto: false, onlyActive: true, fullscreen: false, autoUpdate: false, setupSeenVersion: '0.7.0', lang: 'es', gameLang: 'auto', langAsked: true,
};
/** Datos que en la app real da main.js (reutilizan los mismos módulos de core/). */
function realData() {
  const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
  const sd = require('../../core/data/shipdata.json');
  const es = {};
  for (const [en, v] of Object.entries(require('../../core/shipengineers').MODULES)) es[norm(en)] = v.es;
  const b = require('../../core/shipblueprints');
  const M = require('../../core/data/materials.json').materials;
  const mats = {};
  for (const [k, m] of Object.entries(b.MATS)) mats[k] = M[k] ? { ...m, es: M[k].es, max: M[k].max } : m;
  const actions = require('../../core/actions');
  // controles con TODAS las teclas asignadas (como los del jugador) y sin asignar ninguna
  const need = new Set(Object.values(actions.ACTIONS).flatMap((x) => x.steps.filter((st) => st.press).map((st) => st.press)));
  const bound = {}; let ki = 0;
  for (const n of need) bound[n] = { key: `Key_${String.fromCharCode(65 + (ki++ % 26))}`, modifiers: [] };
  const controlsBound = { preset: 'Prueba', error: null, code: null, source: 'file', file: 'Prueba.4.0.binds', folder: 'C:\\Binds', defaultFolder: '', simulate: false, actions: actions.describe(bound), check: actions.checkControls({ binds: bound }), cameraHelp: actions.cameraHelp({ binds: bound }), names: actions.BIND_NAMES };
  const controls = { preset: 'Prueba', error: null, code: null, source: 'default', file: null, folder: null, defaultFolder: '', simulate: false, actions: actions.describe({}), check: actions.checkControls({ binds: {} }), cameraHelp: actions.cameraHelp({ binds: {} }), names: actions.BIND_NAMES };
  return {
    shipData: { ships: sd.ships, modules: sd.modules, es },
    recipes: { mats, blueprints: b.BLUEPRINTS, specials: b.SPECIALS, modules: b.MODULE_RECIPES },
    colCosts: require('../../core/colcosts').costList(),
    commodityList: Object.entries(require('../../core/commodities').NAMES).map(([key, en]) => ({ key, en, es: null })),
    controls, controlsBound,
  };
}
const REAL = realData();


/** Lo que devuelve obsInfo() en la ventana del PC (Ajustes › Overlays en OBS). */
const OBS_INFO = (() => {
  const { OVERLAYS, overlayUrl } = require('../../core/obs'); const key = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
  return { enabled: true, always: true, lan: false, running: true, error: null, port: 8742, base: 'http://127.0.0.1:8742', clients: 2,
    overlays: OVERLAYS.map((o) => ({ id: o.id, label: o.label, w: o.w, h: o.h, url: overlayUrl('http://127.0.0.1:8742', o.id, key, false), demo: overlayUrl('http://127.0.0.1:8742', o.id, key, true) })) };
})();

module.exports = { SNAPSHOTS, PREFS, OBS_INFO, REAL, snapshot, play, onSurface, BASE, PLACE, FLIGHT, COMBAT };
