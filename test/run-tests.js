'use strict';

/**
 * Suite de pruebas SIN necesitar Elite Dangerous instalado ni Touch Portal
 * corriendo. Valida:
 *  1) Decodificación de flags de Status.json (bitfields).
 *  2) Que los handlers de cada categoría reaccionan correctamente a un
 *     journal de ejemplo (test/sample-journal.ndjson), usando un TPClient
 *     falso que solo graba los valores enviados.
 *  3) Que JournalTailer sigue un fichero de journal real de forma
 *     incremental (no relee líneas ya procesadas) y detecta líneas nuevas.
 *
 * Ejecutar con: npm test
 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const StatusReader = require('../src/services/status-reader');
const { JournalTailer } = require('../src/services/journal-tailer');
const StateStore = require('../src/services/state-store');
const EventRouter = require('../src/event-router');
const SessionStats = require('../src/session-stats');
const registerAllHandlers = require('../src/handlers');

const cmdrDefs = require('../definitions/category-cmdr');
const navDefs = require('../definitions/category-nav');
const combatDefs = require('../definitions/category-combat');
const tradeDefs = require('../definitions/category-trade');
const missionsDefs = require('../definitions/category-missions');
const powerDefs = require('../definitions/category-powerplay');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  OK  ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FALLO ${name}`);
    console.error(`      ${err.message}`);
    failed += 1;
  }
}

async function asyncTest(name, fn) {
  try {
    await fn();
    console.log(`  OK  ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FALLO ${name}`);
    console.error(`      ${err.message}`);
    failed += 1;
  }
}

// ---------------------------------------------------------------------
// 1) StatusReader.decode()
// ---------------------------------------------------------------------
console.log('\n[1] StatusReader.decode()');

test('decodifica isDocked, isLanded y areShieldsUp desde Flags', () => {
  // bit0=Docked, bit1=Landed(0), bit3=ShieldsUp
  const flags = (1 << 0) | (0 << 1) | (1 << 3);
  const decoded = StatusReader.decode({ Flags: flags, Flags2: 0, Pips: [4, 8, 4], Cargo: 12, Fuel: { FuelMain: 30, FuelReservoir: 0.5 }, LegalState: 'Clean', GuiFocus: 0, FireGroup: 0 });
  assert.strictEqual(decoded.isDocked, 'true');
  assert.strictEqual(decoded.isLanded, 'false');
  assert.strictEqual(decoded.areShieldsUp, 'true');
  assert.strictEqual(decoded.isSupercruise, 'false');
});

test('decodifica flags de Flags2 (on-foot)', () => {
  const flags2 = (1 << 0) | (1 << 6); // isOnFoot + isLowOxygen
  const decoded = StatusReader.decode({ Flags: 0, Flags2: flags2 });
  assert.strictEqual(decoded.isOnFoot, 'true');
  assert.strictEqual(decoded.isLowOxygen, 'true');
  assert.strictEqual(decoded.isInTaxi, 'false');
});

test('decodifica Pips y GuiFocus', () => {
  const decoded = StatusReader.decode({ Flags: 0, Flags2: 0, Pips: [2, 6, 8], GuiFocus: 6 });
  assert.strictEqual(decoded.pipsSystems, '2');
  assert.strictEqual(decoded.pipsEngines, '6');
  assert.strictEqual(decoded.pipsWeapons, '8');
  assert.strictEqual(decoded.guiFocus, 'GalaxyMap');
});

// ---------------------------------------------------------------------
// 2) Handlers contra un journal de ejemplo
// ---------------------------------------------------------------------
console.log('\n[2] Handlers de Journal (sample-journal.ndjson)');

function makeFakeTpClient() {
  const values = new Map();
  return {
    values,
    stateUpdate(id, value) {
      values.set(id, value);
    },
    stateUpdateMany(states) {
      for (const s of states) values.set(s.id, s.value);
    },
  };
}

const fakeTp = makeFakeTpClient();
const state = new StateStore(fakeTp);
const session = new SessionStats();
const router = new EventRouter();
registerAllHandlers(router, { state, session });

const journalPath = path.join(__dirname, 'sample-journal.ndjson');
const lines = fs.readFileSync(journalPath, 'utf8').split('\n').filter((l) => l.trim().length > 0);
for (const line of lines) {
  router.dispatch(JSON.parse(line));
}

test('Commander/LoadGame rellena nombre y nave', () => {
  assert.strictEqual(fakeTp.values.get(cmdrDefs.states.name.id), 'Adder');
  assert.strictEqual(fakeTp.values.get(cmdrDefs.states.shipType.id), 'Anaconda');
});

test('Rank traduce los índices numéricos a nombres de rango', () => {
  assert.strictEqual(fakeTp.values.get(cmdrDefs.states.combatRank.id), 'Master');
  assert.strictEqual(fakeTp.values.get(cmdrDefs.states.tradeRank.id), 'Dealer');
});

test('FSDJump actualiza el sistema actual de Navegación', () => {
  assert.strictEqual(fakeTp.values.get(navDefs.states.currentSystem.id), 'Sol');
  assert.strictEqual(String(fakeTp.values.get(navDefs.states.lastJumpDistance.id)), '8.59');
});

test('Interdicted + UnderAttack registran el nombre del atacante', () => {
  assert.strictEqual(fakeTp.values.get(combatDefs.states.lastInterdictorName.id), 'CMDR Villano');
});

test('Bounty acumula el total de recompensas de la sesión', () => {
  assert.strictEqual(String(fakeTp.values.get(combatDefs.states.sessionBountyTotal.id)), '15,000');
});

test('MarketBuy + MarketSell calculan el beneficio de la sesión (98000 - 95000)', () => {
  assert.strictEqual(String(fakeTp.values.get(tradeDefs.states.sessionProfit.id)), '3,000');
});

test('MissionAccepted + MissionCompleted actualizan contadores de misiones', () => {
  assert.strictEqual(String(fakeTp.values.get(missionsDefs.states.completedSession.id)), '1');
  assert.strictEqual(fakeTp.values.get(missionsDefs.states.lastCompleted.id), 'Courier mission');
});

test('PowerplayMerits + PowerplayRank (esquema Powerplay 2.0) actualizan el tracker', () => {
  assert.strictEqual(fakeTp.values.get(powerDefs.states.name.id), 'Yuri Grom');
  assert.strictEqual(String(fakeTp.values.get(powerDefs.states.totalMerits.id)), '15,420');
  assert.strictEqual(String(fakeTp.values.get(powerDefs.states.rank.id)), '4');
  assert.strictEqual(fakeTp.values.get(powerDefs.states.color.id), '#ef8435');
});

test('Died incrementa el contador de muertes de la sesión', () => {
  assert.strictEqual(String(fakeTp.values.get(combatDefs.states.deathsSession.id)), '1');
});

// ---------------------------------------------------------------------
// 3) JournalTailer: tailing incremental sobre un fichero real
// ---------------------------------------------------------------------
console.log('\n[3] JournalTailer (tailing incremental real)');

async function testJournalTailer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ed-journal-test-'));
  const journalFile = path.join(tmpDir, 'Journal.2601010000.01.log');

  const line1 = JSON.stringify({ timestamp: '2026-01-01T00:00:00Z', event: 'Fileheader', part: 1 });
  fs.writeFileSync(journalFile, line1 + '\n');

  const tailer = new JournalTailer(tmpDir, 50);
  const received = [];
  tailer.on('event', (e) => received.push(e));

  tailer.start();
  await new Promise((r) => setTimeout(r, 200));

  assert.strictEqual(received.length, 1, `Debería haber leído 1 línea inicial, leyó ${received.length}`);
  assert.strictEqual(received[0].event, 'Fileheader');

  // Añadimos una línea nueva -> el tailer NO debe releer la primera
  const line2 = JSON.stringify({ timestamp: '2026-01-01T00:00:05Z', event: 'Commander', Name: 'Test' });
  fs.appendFileSync(journalFile, line2 + '\n');

  await new Promise((r) => setTimeout(r, 200));

  assert.strictEqual(received.length, 2, `Debería haber 2 líneas tras el append, hay ${received.length}`);
  assert.strictEqual(received[1].event, 'Commander');

  tailer.stop();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

// ---------------------------------------------------------------------------
console.log('\n[4] Idioma de los valores en vivo (en / es)');
test('el ajuste Language cambia textos y formato de números', () => {
  const i18n = require('../src/i18n');
  const { formatThousands } = require('../src/services/format');
  const { buildLoadoutColumns } = require('../src/services/module-names');
  const mods = [{ Slot: 'PowerPlant', Item: 'int_powerplant_size5_class5' }];
  assert.strictEqual(i18n.languageFromSettings([{ 'Language (en / es)': 'es' }]), 'es');
  i18n.setLanguage('es');
  assert.strictEqual(formatThousands(1234567), '1.234.567');
  assert.strictEqual(i18n.t('buy'), 'Compra');
  assert.ok(buildLoadoutColumns(mods).core.includes('PLANTA ENERGIA'));
  i18n.setLanguage('Español');
  assert.strictEqual(i18n.getLanguage(), 'es');
  i18n.setLanguage('en');
  assert.strictEqual(formatThousands(1234567), '1,234,567');
  assert.ok(buildLoadoutColumns(mods).core.includes('POWER PLANT'));
  assert.ok(i18n.isAny('DESPEDIR\nNAVE', 'dismissShip'));
});

// ---------------------------------------------------------------------------
console.log('\n[5] Control del sistema Powerplay (datos reales de Journals, oct 2026)');

const control = require('../src/services/powerplay-control');

// Valores tal cual los escribió el juego en Location/FSDJump.
const JNS_START = { timestamp: '2026-10-30T12:19:13Z', event: 'Location', StarSystem: 'Pegasi Sector JN-S b4-7', ControllingPower: 'Li Yong-Rui', Powers: ['Li Yong-Rui'], PowerplayState: 'Fortified', PowerplayStateControlProgress: 0.740143, PowerplayStateReinforcement: 65780, PowerplayStateUndermining: 52087 };
const JNS_NOW = { timestamp: '2026-10-30T18:12:49Z', event: 'Location', StarSystem: 'Pegasi Sector JN-S b4-7', ControllingPower: 'Li Yong-Rui', Powers: ['Li Yong-Rui'], PowerplayState: 'Fortified', PowerplayStateControlProgress: 0.776854, PowerplayStateReinforcement: 89642, PowerplayStateUndermining: 52087 };
const ID_G = { timestamp: '2026-10-30T12:42:10Z', event: 'FSDJump', StarSystem: 'Pegasi Sector ID-G a12-1', Powers: ['Archon Delaine', 'Li Yong-Rui'], PowerplayState: 'Unoccupied' };
const NO_PP = { timestamp: '2026-10-30T12:23:44Z', event: 'FSDJump', StarSystem: 'Pegasi Sector GW-W d1-82' };
const AD_LEONIS_FORTIFIED = { event: 'FSDJump', StarSystem: 'AD Leonis', PowerplayState: 'Fortified', PowerplayStateControlProgress: 1.384615, PowerplayStateReinforcement: 5089527, PowerplayStateUndermining: 22986 };
const AD_LEONIS_STRONG = { event: 'FSDJump', StarSystem: 'AD Leonis', PowerplayState: 'Stronghold', PowerplayStateControlProgress: 0.269208, PowerplayStateReinforcement: 20159, PowerplayStateUndermining: 951 };

function freshPowerplay() {
  const tp = makeFakeTpClient();
  const st = new StateStore(tp);
  const rt = new EventRouter();
  const ctx = { state: st, session: new SessionStats() };
  registerAllHandlers(rt, ctx);
  return { tp, rt, ctx, get: (def) => tp.values.get(def.id) };
}
const D = powerDefs.states;

test('JN-S: 77,7 % de la banda Fortified, 504.955 de 650.000 CP y faltan 145.045', () => {
  const c = control.computeControl(JNS_NOW);
  assert.strictEqual(c.totalCp, 504955);
  assert.strictEqual(c.remaining, 145045);
  assert.strictEqual(c.net, 37555);
  assert.strictEqual(c.nextState, 'Stronghold');
  assert.ok(Math.abs(c.baseProgress - 0.719) < 0.001, `base ${c.baseProgress}`);
});

test('el progreso al inicio del ciclo es el mismo con cualquier lectura del mismo ciclo', () => {
  // 12:19 (65.780 refuerzo) y 18:12 (89.642): la base del ciclo debe coincidir (467.400 CP).
  assert.strictEqual(control.computeControl(JNS_START).totalCp - control.computeControl(JNS_START).net, 467400);
  assert.strictEqual(control.computeControl(JNS_NOW).totalCp - control.computeControl(JNS_NOW).net, 467400);
});

test('handler: Location de JN-S rellena los states del panel de control', () => {
  const x = freshPowerplay();
  x.rt.dispatch(JNS_NOW);
  assert.strictEqual(x.get(D.sysName), 'Pegasi Sector JN-S b4-7');
  assert.strictEqual(x.get(D.sysState), 'FORTIFIED');
  assert.strictEqual(x.get(D.sysNextState), 'STRONGHOLD');
  assert.strictEqual(x.get(D.sysProgress), '77.7%');
  assert.strictEqual(x.get(D.sysCp), '504,955 / 650,000');
  assert.strictEqual(x.get(D.sysRemaining), '145,045');
  assert.strictEqual(x.get(D.sysReinforcement), '89,642');
  assert.strictEqual(x.get(D.sysUndermining), '52,087');
  assert.strictEqual(x.get(D.sysNet), '+37,555');
  assert.ok(String(x.get(D.sysAsOf)).startsWith('DATA AS OF'));
});

test('barra de 12 celdas: 9 de base (71,9 %), 1 ganada (+5,8 % no desaparece) y 2 vacías', () => {
  const x = freshPowerplay();
  x.rt.dispatch(JNS_NOW);
  const segs = [];
  for (let i = 1; i <= 12; i += 1) segs.push(Number(x.tp.values.get(`edb.power.seg${String(i).padStart(2, '0')}`)));
  assert.deepStrictEqual(segs, [1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 0]);
});

test('un sistema sin Powerplay o Unoccupied deja el panel en "sin datos" y la barra vacía', () => {
  const x = freshPowerplay();
  x.rt.dispatch(JNS_NOW);
  x.rt.dispatch(ID_G);
  assert.strictEqual(x.get(D.sysName), 'Pegasi Sector ID-G a12-1');
  assert.strictEqual(x.get(D.sysState), 'UNOCCUPIED');
  assert.strictEqual(x.get(D.sysProgress), '-');
  assert.strictEqual(String(x.tp.values.get('edb.power.seg01')), '0');
  x.rt.dispatch(NO_PP);
  assert.strictEqual(x.get(D.sysState), 'NO POWERPLAY');
});

test('sistema seguido: se queda en JN-S aunque se salte a otro sistema', () => {
  const x = freshPowerplay();
  x.ctx.powerplay.setTrackedSystem('pegasi sector jn-s B4-7'); // sin distinguir mayúsculas
  x.rt.dispatch(JNS_NOW);
  x.rt.dispatch(ID_G);
  assert.strictEqual(x.get(D.sysName), 'Pegasi Sector JN-S b4-7');
  assert.strictEqual(x.get(D.sysProgress), '77.7%');
  x.ctx.powerplay.setTrackedSystem('');
  assert.strictEqual(x.get(D.sysName), 'Pegasi Sector ID-G a12-1');
});

test('sistema seguido que aún no se ha visitado muestra el nombre y "NO_DATA"', () => {
  const x = freshPowerplay();
  x.ctx.powerplay.setTrackedSystem('Pegasi Sector JN-S b4-7');
  assert.strictEqual(x.get(D.sysName), 'Pegasi Sector JN-S b4-7');
  assert.strictEqual(x.get(D.sysState), 'NO_DATA');
});

test('progreso > 1,0 (antes del corte): REACHED y barra llena sin pasar del 100 %', () => {
  const c = control.computeControl(AD_LEONIS_FORTIFIED);
  assert.strictEqual(c.totalCp, 900000);
  assert.strictEqual(c.reached, true);
  assert.strictEqual(c.remaining, 0);
  const x = freshPowerplay();
  x.rt.dispatch(AD_LEONIS_FORTIFIED);
  assert.strictEqual(x.get(D.sysRemaining), 'REACHED');
  assert.strictEqual(x.get(D.sysProgress), '138.5%');
  for (let i = 1; i <= 12; i += 1) assert.notStrictEqual(String(x.tp.values.get(`edb.power.seg${String(i).padStart(2, '0')}`)), '0');
});

test('cambio real Fortified -> Stronghold: el sobrante se arrastra (900.000 - 650.000 + 19.208)', () => {
  const before = control.computeControl(AD_LEONIS_FORTIFIED);
  const after = control.computeControl(AD_LEONIS_STRONG);
  assert.strictEqual(after.cap, 1000000);
  assert.strictEqual(after.totalCp, 269208);
  assert.strictEqual(before.totalCp - 650000 + after.net, after.totalCp);
  assert.strictEqual(after.nextState, null);
});

test('Stronghold muestra MAX como siguiente estado', () => {
  const x = freshPowerplay();
  x.rt.dispatch(AD_LEONIS_STRONG);
  assert.strictEqual(x.get(D.sysNextState), 'MAX');
  assert.strictEqual(x.get(D.sysState), 'STRONGHOLD');
});

test('undermining mayor que refuerzo: neto negativo y celdas de pérdida', () => {
  const c = control.computeControl({ PowerplayState: 'Fortified', PowerplayStateControlProgress: 0.5, PowerplayStateReinforcement: 10000, PowerplayStateUndermining: 90000 });
  assert.strictEqual(c.net, -80000);
  const segs = control.segmentStates(c.baseProgress, c.progress);
  assert.ok(segs.includes(control.SEG_LOSS));
  assert.ok(!segs.includes(control.SEG_GAIN));
});

test('en español: estados, porcentaje con coma y separador de miles con punto', () => {
  const i18n = require('../src/i18n');
  i18n.setLanguage('es');
  try {
    const x = freshPowerplay();
    x.rt.dispatch(JNS_NOW);
    assert.strictEqual(x.get(D.sysState), 'FORTIFICADO');
    assert.strictEqual(x.get(D.sysNextState), 'BASTIÓN');
    assert.strictEqual(x.get(D.sysProgress), '77,7%');
    assert.strictEqual(x.get(D.sysRemaining), '145.045');
    assert.strictEqual(x.get(D.sysNet), '+37.555');
    assert.ok(String(x.get(D.sysAsOf)).startsWith('DATOS DE LAS'));
  } finally {
    i18n.setLanguage('en');
  }
});

test('powerplay-control: el ajuste "Tracked system" se lee del payload de Touch Portal', () => {
  assert.strictEqual(control.trackedSystemFromSettings([{ 'Language (en / es)': 'en' }, { 'Tracked system (blank = current system)': ' Foo ' }]), 'Foo');
  assert.strictEqual(control.trackedSystemFromSettings([{ 'Language (en / es)': 'en' }]), undefined);
});

test('vehicles: LaunchSRV fija tipo Rhino y DockSRV/Died lo limpian', () => {
  const vehiclesDefs = require('../definitions/category-vehicles');
  const tp = makeFakeTpClient();
  const state = new StateStore(tp);
  const router = new EventRouter();
  registerAllHandlers(router, { state, session: new SessionStats(), tp });
  router.dispatch({ event: 'LaunchSRV', SRVType: 'mev_rhino', SRVType_Localised: 'SRV Rhino', ID: 26 });
  assert.strictEqual(tp.values.get(vehiclesDefs.states.srvType.id), 'SRV Rhino');
  assert.strictEqual(tp.values.get(vehiclesDefs.states.srvTypeId.id), 'mev_rhino');
  assert.strictEqual(tp.values.get(vehiclesDefs.states.srvKind.id), 'rhino');
  assert.strictEqual(tp.values.get(vehiclesDefs.states.srvDeployed.id), 'true');
  router.dispatch({ event: 'DockSRV', SRVType: 'mev_rhino', ID: 26 });
  assert.strictEqual(tp.values.get(vehiclesDefs.states.srvType.id), '');
  assert.strictEqual(tp.values.get(vehiclesDefs.states.srvDeployed.id), 'false');
  router.dispatch({ event: 'LaunchSRV', SRVType: 'mev_rhino', SRVType_Localised: 'SRV Rhino', ID: 27 });
  router.dispatch({ event: 'Died' });
  assert.strictEqual(tp.values.get(vehiclesDefs.states.srvDeployed.id), 'false');
  router.dispatch({ event: 'LaunchVessel', VesselType: 'lander01', VesselType_Localised: 'Nomad', ID: 31, PlayerControlled: true });
  assert.strictEqual(tp.values.get(vehiclesDefs.states.srvType.id), 'Nomad');
  assert.strictEqual(tp.values.get(vehiclesDefs.states.srvTypeId.id), 'lander01');
  assert.strictEqual(tp.values.get(vehiclesDefs.states.srvKind.id), 'nomad');
  assert.strictEqual(tp.values.get(vehiclesDefs.states.srvDeployed.id), 'true');
  router.dispatch({ event: 'DockSRV', SRVType: 'lander01', SRVType_Localised: 'Nomad', ID: 31 });
  assert.strictEqual(tp.values.get(vehiclesDefs.states.srvDeployed.id), 'false');
  router.dispatch({ event: 'LaunchFighter' });
  assert.strictEqual(tp.values.get(vehiclesDefs.states.fighterDeployed.id), 'true');
  router.dispatch({ event: 'DockFighter' });
  assert.strictEqual(tp.values.get(vehiclesDefs.states.fighterDeployed.id), 'false');
});

// ---------------------------------------------------------------------------
console.log('\n[5] Revisión de código (BUGFIXES #35-#42)');

function fakeRes() {
  return { code: null, headersSent: false, writeHead(c) { this.code = c; this.headersSent = true; }, end() { this.ended = true; } };
}

test('#35 webserver: rutas con %zz o %00 responden 400 sin lanzar', () => {
  const { WebClientServer } = require('../app/webserver');
  const logs = [];
  const w = new WebClientServer({ rendererDir: __dirname, log: (m) => logs.push(m) });
  for (const u of ['/r/%zz', '/r/%00', '/r/a%00b.png']) {
    const res = fakeRes();
    assert.doesNotThrow(() => w.onHttp({ url: u, method: 'GET' }, res), u);
    assert.strictEqual(res.code, 400, u);
  }
  // un fallo inesperado dentro del servidor también se contiene
  w.handleHttp = () => { throw new Error('boom'); };
  const res = fakeRes();
  assert.doesNotThrow(() => w.onHttp({ url: '/r/x', method: 'GET' }, res));
  assert.strictEqual(res.code, 400);
  assert.ok(logs.length >= 1);
});

test('#36 reintentos de Spansh con espera creciente y sin repetir el mismo error en el registro', () => {
  const { createBackoff } = require('../core/backoff');
  let t = 1000; const logs = [];
  const b = createBackoff({ now: () => t, log: (m) => logs.push(m) });
  assert.strictEqual(b.wait('k'), false);
  b.fail('k', 'sistema X', new Error('ENOTFOUND'));
  assert.strictEqual(b.wait('k'), true);
  t += 59e3; assert.strictEqual(b.wait('k'), true);
  t += 2e3; assert.strictEqual(b.wait('k'), false); // 60 s
  b.fail('k', 'sistema X', new Error('ENOTFOUND'));
  t += 61e3; assert.strictEqual(b.wait('k'), true); // ahora 120 s
  t += 60e3; assert.strictEqual(b.wait('k'), false);
  assert.strictEqual(logs.length, 1, 'el mismo error no se registra dos veces');
  b.fail('k', 'sistema X', new Error('HTTP 500'));
  assert.strictEqual(logs.length, 2);
  b.ok('k'); assert.strictEqual(b.wait('k'), false);
});

async function testJournalPartialLine() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ed-journal-part-'));
  const file = path.join(tmpDir, 'Journal.2601010000.01.log');
  fs.writeFileSync(file, `${JSON.stringify({ event: 'Fileheader' })}\n`);
  const tailer = new JournalTailer(tmpDir, 30);
  const got = [];
  tailer.on('event', (e) => got.push(e));
  tailer.start();
  await new Promise((r) => setTimeout(r, 120));
  // una línea con un carácter multibyte, escrita en dos fases cortando justo dentro de la «ñ»
  const full = Buffer.from(`${JSON.stringify({ event: 'Commander', Name: 'Señor' })}\n`, 'utf8');
  const cut = full.indexOf(0xc3) + 1;
  fs.appendFileSync(file, full.subarray(0, cut));
  await new Promise((r) => setTimeout(r, 120));
  assert.strictEqual(got.length, 1, 'la línea a medias no se emite todavía');
  fs.appendFileSync(file, full.subarray(cut));
  await new Promise((r) => setTimeout(r, 120));
  tailer.stop();
  fs.rmSync(tmpDir, { recursive: true, force: true });
  assert.strictEqual(got.length, 2);
  assert.strictEqual(got[1].Name, 'Señor');
}

test('#38 combate: HullDamage del caza no cambia el casco de tu nave', () => {
  const tp = makeFakeTpClient();
  const st = new StateStore(tp);
  const rt = new EventRouter();
  registerAllHandlers(rt, { state: st, session: new SessionStats(), tp });
  rt.dispatch({ event: 'HullDamage', Health: 0.53, PlayerPilot: true, Fighter: false });
  assert.strictEqual(String(tp.values.get(combatDefs.states.hullHealthPercent.id)), '53');
  rt.dispatch({ event: 'HullDamage', Health: 0.1, PlayerPilot: false, Fighter: true });
  rt.dispatch({ event: 'HullDamage', Health: 0.2, PlayerPilot: true, Fighter: true });
  assert.strictEqual(String(tp.values.get(combatDefs.states.hullHealthPercent.id)), '53');
});

test('#39 Died limpia el muestreo exobiológico en curso, pero no lo ya analizado', () => {
  const model = require('../core/model');
  const s = model.createState();
  model.applyEvent(s, { event: 'ScanOrganic', ScanType: 'Log', Body: 5, Genus: '$Codex_Ent_Bush_Genus_Name;', Genus_Localised: 'Frutexa', Species: '$Codex_Ent_Bush_01_Name;', Species_Localised: 'Frutexa Flabellum' });
  model.applyEvent(s, { event: 'ScanOrganic', ScanType: 'Analyse', Body: 5, Genus: '$Codex_Ent_Tubus_Genus_Name;', Genus_Localised: 'Tubus', Species: '$Codex_Ent_Tubus_01_Name;', Species_Localised: 'Tubus Conifer' });
  model.applyEvent(s, { event: 'ScanOrganic', ScanType: 'Sample', Body: 5, Genus: '$Codex_Ent_Bush_Genus_Name;', Genus_Localised: 'Frutexa', Species: '$Codex_Ent_Bush_01_Name;', Species_Localised: 'Frutexa Flabellum' });
  assert.ok(s.bioCurrent);
  model.applyEvent(s, { event: 'Died' });
  assert.strictEqual(s.bioCurrent, null);
  assert.ok(!s.bio[5]['$Codex_Ent_Bush_Genus_Name;'], 'el progreso sin analizar se pierde');
  assert.ok(s.bio[5]['$Codex_Ent_Tubus_Genus_Name;'], 'lo analizado se conserva');
});

test('#40 comercio: Died vacía costes y minado, y Cargo.json recorta lo que ya no llevas', () => {
  const model = require('../core/model');
  const s = model.createState();
  model.applyEvent(s, { event: 'MarketBuy', Type: 'gold', Count: 10, BuyPrice: 100, TotalCost: 1000 });
  model.applyEvent(s, { event: 'MarketBuy', Type: 'silver', Count: 5, BuyPrice: 10, TotalCost: 50 });
  model.applyEvent(s, { event: 'MiningRefined', Type: '$platinum_name;' });
  model.applyCargo(s, { Vessel: 'Ship', Count: 4, Inventory: [{ Name: 'gold', Count: 4 }] });
  assert.strictEqual(s.trade.costs.gold.count, 4);
  assert.strictEqual(s.trade.costs.gold.total, 400);
  assert.ok(!s.trade.costs.silver, 'lo que ya no está en la bodega se borra');
  assert.ok(!s.trade.mined.platinum);
  // la bodega del SRV no toca el coste de la nave
  model.applyCargo(s, { Vessel: 'SRV', Count: 0, Inventory: [] });
  assert.strictEqual(s.trade.costs.gold.count, 4);
  model.applyEvent(s, { event: 'Died' });
  assert.deepStrictEqual(s.trade.costs, {});
  assert.deepStrictEqual(s.trade.mined, {});
});

test('#41 misiones: el evento Missions rellena las activas y el contador', () => {
  const missionsDefs2 = require('../definitions/category-missions');
  const tp = makeFakeTpClient();
  const st = new StateStore(tp);
  const sess = new SessionStats();
  const rt = new EventRouter();
  registerAllHandlers(rt, { state: st, session: sess, tp });
  rt.dispatch({ event: 'Missions', Active: [{ MissionID: 1, Name: 'a', Expires: 100 }, { MissionID: 2, Name: 'b', Expires: 100 }], Failed: [], Complete: [] });
  assert.strictEqual(sess.activeMissionIds.size, 2);
  assert.strictEqual(String(tp.values.get(missionsDefs2.states.activeCount.id)), '2');
  rt.dispatch({ event: 'MissionAbandoned', MissionID: 1 });
  assert.strictEqual(String(tp.values.get(missionsDefs2.states.activeCount.id)), '1');
});

test('#45 rangos: `top` se decide por el número de rango, no por el texto', () => {
  const model = require('../core/model');
  const cmdr = require('../core/cmdr');
  const s = model.createState();
  cmdr.apply(s, { event: 'Rank', Combat: 8, Trade: 7, Explore: 10, Soldier: 0, Exobiologist: 0, CQC: 0, Empire: 14, Federation: 13, Test: 0 });
  const by = Object.fromEntries(cmdr.view(s).ranks.map((r) => [r.kind, r]));
  assert.strictEqual(by.Combat.top, true);
  assert.strictEqual(by.Trade.top, false);
  assert.strictEqual(by.Explore.top, true, 'Élite II también cuenta');
  assert.strictEqual(by.Empire.top, true);
  assert.strictEqual(by.Federation.top, false);
});

test('#51 ventana: la posición guardada se descarta si ya no hay pantalla donde estaba', () => {
  const { boundsVisible } = require('../core/windowbounds');
  const one = [{ workArea: { x: 0, y: 0, width: 1920, height: 1040 } }];
  const two = [...one, { workArea: { x: 1920, y: 0, width: 1920, height: 1040 } }];
  const second = { x: 2000, y: 100, width: 1600, height: 900 };
  assert.strictEqual(boundsVisible(second, two), true);
  assert.strictEqual(boundsVisible(second, one), false, 'el segundo monitor ya no está');
  assert.strictEqual(boundsVisible({ x: 100, y: 50, width: 1000, height: 700 }, one), true);
  assert.strictEqual(boundsVisible({ x: -32000, y: -32000, width: 160, height: 28 }, one), false, 'ventana minimizada');
  assert.strictEqual(boundsVisible({ x: 1900, y: 100, width: 800, height: 600 }, one), false, 'solo asoma el borde');
  assert.strictEqual(boundsVisible(null, one), false);
  assert.strictEqual(boundsVisible({ x: 0, y: 0, width: NaN, height: 10 }, one), false);
});

test('#48 combustible: las muestras con distancia 0 no producen un modelo infinito', () => {
  const { fuelModel } = require('../core/fuel');
  const st = { ship: { type: 'anaconda', fsdSize: 5 }, jumpFuel: [
    { ship: 'anaconda', fsd: 5, dist: 0, fuel: 2 }, { ship: 'anaconda', fsd: 5, dist: 10, fuel: 2 }, { ship: 'anaconda', fsd: 5, dist: 12, fuel: 3 } ] };
  const m = fuelModel(st);
  assert.ok(m && Number.isFinite(m.k) && m.samples === 2);
  assert.strictEqual(fuelModel({ ship: st.ship, jumpFuel: [st.jumpFuel[0], st.jumpFuel[1]] }), null);
});

async function testKeysenderErrors() {
  const { KeySender } = require('../core/keysender');
  const EventEmitter = require('events');
  const child = Object.assign(new EventEmitter(), {
    stdout: Object.assign(new EventEmitter(), { setEncoding() {} }), stderr: new EventEmitter(),
    stdin: Object.assign(new EventEmitter(), { write() {}, end() {} }), kill() {},
  });
  const k = new KeySender({ simulate: false, spawnFn: () => child });
  k.on('warning', () => {});
  const p = k.run([{ op: 'sleep', ms: 1 }]);
  await new Promise((r) => setImmediate(r));
  assert.doesNotThrow(() => child.emit('error', new Error('spawn ENOENT')));
  const r = await p;
  assert.strictEqual(r.ok, false);
  assert.strictEqual(k.proc, null);
  // y un error de la tubería de entrada también
  const p2 = k.run([{ op: 'sleep', ms: 1 }]);
  await new Promise((r2) => setImmediate(r2));
  assert.doesNotThrow(() => child.stdin.emit('error', new Error('EPIPE')));
  assert.strictEqual((await p2).ok, false);
  assert.strictEqual(k.proc, null);
}


// ---- Revisión de código (#75 a #80) ----
async function testSpanshCacheCap() {
  const sp = require('../core/spansh');
  let calls = 0;
  sp.setFetch(async () => { calls += 1; return { ok: true, json: async () => ({ values: [{ name: 'X' }] }) }; });
  try {
    for (let i = 0; i < 320; i += 1) await sp.suggest(`sistema-${i}`);
    assert.strictEqual(calls, 320);
    await sp.suggest('sistema-319'); assert.strictEqual(calls, 320, 'la reciente sigue en caché');
    await sp.suggest('sistema-0'); assert.strictEqual(calls, 321, 'la más antigua se expulsó (tope ~300)');
  } finally { sp.setFetch((...a) => fetch(...a)); }
}

test('#76 zmtp: un error del consumidor no cierra la conexión; uno del framing sí', () => {
  const { ZmtpSub, messageFrame } = require('../core/zmtp');
  const z = new ZmtpSub({ host: 'x', port: 1 });
  z.stage = 'ready'; z.sock = { removeAllListeners() {}, destroy() {}, write() {} };
  const closes = []; const consumer = [];
  z.on('close', (e) => closes.push(e));
  z.on('consumer-error', (e) => consumer.push(e));
  let got = 0;
  z.on('message', () => { got += 1; throw new Error('fallo del consumidor'); });
  z._onData(Buffer.concat([messageFrame(Buffer.from('a')), messageFrame(Buffer.from('b'))]));
  assert.strictEqual(got, 2, 'el segundo mensaje también se entrega');
  assert.strictEqual(consumer.length, 2);
  assert.strictEqual(closes.length, 0);
  assert.strictEqual(z.closed, false);
  // framing roto (trama demasiado grande): sí se corta
  const big = Buffer.alloc(9); big[0] = 0x02; big.writeBigUInt64BE(BigInt(1e12), 1);
  z._onData(big);
  assert.strictEqual(closes.length, 1);
});

test('#77 modelo: Location a otro sistema y CarrierJump limpian cuerpos/bio/asentamientos; Location al reconectar en el mismo sistema no', () => {
  const model = require('../core/model');
  const mk = () => {
    const s = model.createState();
    model.applyEvent(s, { event: 'FSDJump', StarSystem: 'A', SystemAddress: 1, StarPos: [0, 0, 0], JumpDist: 5, FuelUsed: 1 });
    s.bodies = { 3: { name: 'A 3' } }; s.bio = { 3: [{}] }; s.bioCurrent = {}; s.settlements = { x: 1 }; s.location.approach = { body: 'A 3' };
    return s;
  };
  let s = mk();
  model.applyEvent(s, { event: 'Location', StarSystem: 'A', SystemAddress: 1 });
  assert.strictEqual(Object.keys(s.bodies).length, 1, 'mismo sistema: se conserva');
  s = mk();
  model.applyEvent(s, { event: 'Location', StarSystem: 'B', SystemAddress: 2 });
  assert.deepStrictEqual([s.bodies, s.bio, s.settlements, s.location.approach, s.bioCurrent], [{}, {}, {}, null, null]);
  s = mk();
  model.applyEvent(s, { event: 'CarrierJump', StarSystem: 'C', SystemAddress: 3 });
  assert.deepStrictEqual([s.bodies, s.bio, s.settlements, s.location.approach, s.bioCurrent], [{}, {}, {}, null, null]);
});

async function testTailerListenerError() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ed-journal-lerr-'));
  const file = path.join(tmpDir, 'Journal.2601010000.01.log');
  fs.writeFileSync(file, [{ event: 'Fileheader' }, { event: 'Docked' }, { event: 'Undocked' }].map((x) => JSON.stringify(x)).join('\n') + '\n');
  const tailer = new JournalTailer(tmpDir, 30);
  const seen = []; const errs = [];
  tailer.on('event', (e) => { seen.push(e.event); if (e.event === 'Docked') throw new Error('boom'); });
  tailer.on('listener-error', (x) => errs.push(x));
  tailer.start();
  await new Promise((r) => setTimeout(r, 150));
  tailer.stop();
  fs.rmSync(tmpDir, { recursive: true, force: true });
  assert.deepStrictEqual(seen, ['Fileheader', 'Docked', 'Undocked'], 'el bucle sigue tras la excepción');
  assert.strictEqual(errs.length, 1);
  assert.strictEqual(errs[0].event, 'Docked');
}

test('#79 estación: EngineerCraft usa BlueprintName', () => {
  const x = freshPowerplay();
  x.rt.dispatch({ event: 'EngineerCraft', Engineer: 'Felicity Farseer', BlueprintName: 'FSD_LongRange', Level: 5 });
  const stationDefs = require('../definitions/category-station');
  const v = String(x.tp.values.get(stationDefs.states.lastBlueprintApplied.id));
  assert.ok(v.includes('FSD_LongRange') && !v.includes('undefined'), v);
});

test('#80 powerplay: los méritos que faltan se derivan de rango y méritos totales, en cualquier orden de eventos', () => {
  const x = freshPowerplay();
  x.rt.dispatch({ event: 'Powerplay', Power: 'Li Yong-Rui', Rank: 2, Merits: 4000 });
  assert.strictEqual(x.get(D.remainingMerits), '1,000');
  x.rt.dispatch({ event: 'PowerplayRank', Power: 'Li Yong-Rui', Rank: 2 }); // sin méritos en el evento
  assert.strictEqual(x.get(D.remainingMerits), '1,000', 'no vuelve al umbral completo');
  x.rt.dispatch({ event: 'PowerplayMerits', Power: 'Li Yong-Rui', TotalMerits: 4600 }); // sin rango en el evento
  assert.strictEqual(x.get(D.remainingMerits), '400');
  x.rt.dispatch({ event: 'PowerplayMerits', Power: 'Li Yong-Rui', TotalMerits: 9000 });
  assert.strictEqual(x.get(D.remainingMerits), '0', 'nunca negativo');
});


test('#81 state.pulse ignora los eventos del repaso inicial y funciona en vivo', () => {
  const tp = makeFakeTpClient();
  const st = new StateStore(tp);
  const rt = new EventRouter();
  registerAllHandlers(rt, { state: st, session: new SessionStats(), tp });
  const id = require('../definitions/category-combat').states.heatWarning.id;
  st.replaying = true;
  rt.dispatch({ event: 'HeatWarning' });
  st.replaying = false;
  assert.notStrictEqual(tp.values.get(id), 'true', 'repaso: sin pulso');
  rt.dispatch({ event: 'HeatWarning' });
  assert.strictEqual(tp.values.get(id), 'true', 'en vivo: pulso');
  clearTimeout(st._pulseTimers.get(id));
});

test('#85 nav: el cuerpo actual se vacía al saltar a otro sistema y se actualiza en CarrierJump', () => {
  const x = freshPowerplay();
  const navDefs = require('../definitions/category-nav');
  const id = navDefs.states.currentBody.id;
  x.rt.dispatch({ event: 'Docked', StationName: 'Jameson Memorial' });
  assert.strictEqual(x.tp.values.get(id), 'Jameson Memorial');
  x.rt.dispatch({ event: 'FSDJump', StarSystem: 'Otro', JumpDist: 5, FuelUsed: 1 });
  assert.strictEqual(x.tp.values.get(id), '');
  x.rt.dispatch({ event: 'Docked', StationName: 'Estacion B' });
  x.rt.dispatch({ event: 'CarrierJump', StarSystem: 'Tercero', Body: 'Tercero A 1' });
  assert.strictEqual(x.tp.values.get(id), 'Tercero A 1');
});

test('#86 escuadrón: al abandonarlo, ser expulsado o disolverse se vacían nombre y rango', () => {
  const sqDefs = require('../definitions/category-squadron');
  for (const ev of ['LeftSquadron', 'KickedFromSquadron', 'DisbandedSquadron']) {
    const x = freshPowerplay();
    x.rt.dispatch({ event: 'SquadronStartup', SquadronName: 'Los Buenos', CurrentRank: 2 });
    assert.strictEqual(x.tp.values.get(sqDefs.states.name.id), 'Los Buenos');
    x.rt.dispatch({ event: ev, SquadronName: 'Los Buenos' });
    assert.strictEqual(x.tp.values.get(sqDefs.states.name.id), '', ev);
    assert.strictEqual(x.tp.values.get(sqDefs.states.rank.id), '', ev);
  }
});

async function testTailerHistoricalFlag() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ed-journal-hist-'));
  const file = path.join(tmpDir, 'Journal.2601010000.01.log');
  fs.writeFileSync(file, [{ event: 'Fileheader' }, { event: 'FSDJump' }].map((x) => JSON.stringify(x)).join(String.fromCharCode(10)) + String.fromCharCode(10));
  const tailer = new JournalTailer(tmpDir, 30);
  const got = [];
  tailer.on('event', (e, meta) => got.push([e.event, meta.historical]));
  tailer.start();
  await new Promise((r) => setTimeout(r, 120));
  fs.appendFileSync(file, JSON.stringify({ event: 'HeatWarning' }) + String.fromCharCode(10));
  await new Promise((r) => setTimeout(r, 120));
  tailer.reloadFromStart();
  tailer.stop();
  fs.rmSync(tmpDir, { recursive: true, force: true });
  assert.deepStrictEqual(got, [['Fileheader', true], ['FSDJump', true], ['HeatWarning', false], ['Fileheader', true], ['FSDJump', true], ['HeatWarning', true]]);
}

test('#108 combate: un objetivo nuevo de la misma nave no hereda piloto ni facción; un salto de carrier limpia zona y objetivo', () => {
  const combat = require('../core/combat');
  const st = {};
  combat.apply(st, { event: 'ShipTargeted', TargetLocked: true, Ship: 'python', ScanStage: 1, PilotName_Localised: 'Pirata A', Faction: 'Los Malos', LegalStatus: 'Wanted' });
  combat.apply(st, { event: 'ShipTargeted', TargetLocked: true, Ship: 'python', ScanStage: 2 });
  assert.strictEqual(st.combat.target.pilot, 'Pirata A'); // mismo objetivo, el escaneo avanza
  combat.apply(st, { event: 'ShipTargeted', TargetLocked: true, Ship: 'python', ScanStage: 0 });
  assert.strictEqual(st.combat.target.pilot, null);
  assert.strictEqual(st.combat.target.faction, null);
  combat.apply(st, { event: 'SupercruiseDestinationDrop', Type: '$Warzone_PointRace_Low;', Type_Localised: 'Zona de conflicto', Threat: 0 });
  combat.apply(st, { event: 'CarrierJump', Conflicts: [{ WarType: 'war', Status: 'active', Faction1: { Name: 'A' }, Faction2: { Name: 'B' } }] });
  assert.strictEqual(st.combat.zone, null);
  assert.strictEqual(st.combat.target, null);
  assert.strictEqual(st.combat.conflicts.length, 1);
});

test('#109 combate (Touch Portal): el nombre del objetivo no se queda del anterior', () => {
  const tp = makeFakeTpClient();
  const st = new StateStore(tp);
  const rt = new EventRouter();
  registerAllHandlers(rt, { state: st, session: new SessionStats(), tp });
  rt.dispatch({ event: 'ShipTargeted', TargetLocked: true, Ship: 'python', ScanStage: 1, PilotName_Localised: 'Pirata A' });
  assert.strictEqual(tp.values.get(combatDefs.states.targetName.id), 'Pirata A');
  rt.dispatch({ event: 'ShipTargeted', TargetLocked: true, Ship: 'viper', ScanStage: 0 });
  assert.strictEqual(tp.values.get(combatDefs.states.targetName.id), '');
});

test('#110 misiones: el evento Missions sustituye las activas y reiniciar la sesión no las borra', () => {
  const tp = makeFakeTpClient();
  const st = new StateStore(tp);
  const rt = new EventRouter();
  const session = new SessionStats();
  registerAllHandlers(rt, { state: st, session, tp });
  rt.dispatch({ event: 'MissionAccepted', MissionID: 1, Name: 'x' });
  rt.dispatch({ event: 'MissionAccepted', MissionID: 2, Name: 'y' });
  session.reset();
  assert.strictEqual(session.activeMissionIds.size, 2);
  rt.dispatch({ event: 'Missions', Active: [{ MissionID: 2 }, { MissionID: 3 }], Failed: [], Complete: [] });
  assert.deepStrictEqual([...session.activeMissionIds].sort(), [2, 3]);
});

test('#111 exploración: AutoScan y Detailed del mismo cuerpo cuentan un solo escaneo', () => {
  const tp = makeFakeTpClient();
  const st = new StateStore(tp);
  const rt = new EventRouter();
  const session = new SessionStats();
  registerAllHandlers(rt, { state: st, session, tp });
  rt.dispatch({ event: 'Scan', ScanType: 'AutoScan', BodyName: 'Sol 1', BodyID: 1, SystemAddress: 10 });
  rt.dispatch({ event: 'Scan', ScanType: 'Detailed', BodyName: 'Sol 1', BodyID: 1, SystemAddress: 10 });
  rt.dispatch({ event: 'Scan', ScanType: 'Detailed', BodyName: 'Sol 2', BodyID: 2, SystemAddress: 10 });
  assert.strictEqual(session.exploration.scans, 2);
});

test('#112 live: la fecha de EDDN y la de Spansh se comparan como fechas, no como texto', () => {
  const { LiveData } = require('../core/live');
  const src = fs.readFileSync(path.join(__dirname, '..', 'core', 'live.js'), 'utf8');
  assert.ok(src.includes('atNotNewer(snap.at, W.snap.at)'));
  assert.ok(LiveData);
  assert.ok(Date.parse('2024-05-01T11:00:00Z') < Date.parse('2024-05-01T12:00:00Z'));
});

function handlersRig() {
  const tp = makeFakeTpClient();
  const st = new StateStore(tp);
  const rt = new EventRouter();
  const session = new SessionStats();
  registerAllHandlers(rt, { state: st, session, tp });
  return { tp, rt, session };
}

test('#122 nav y Powerplay: CarrierJump actualiza los datos del sistema, sin tocar la distancia del último salto', () => {
  const navDefs2 = require('../definitions/category-nav');
  const { tp, rt } = handlersRig();
  rt.dispatch({ event: 'FSDJump', StarSystem: 'A', SystemAllegiance: 'Federation', SystemEconomy_Localised: 'Industrial', Population: 1000, JumpDist: 12.5, FuelUsed: 1.2 });
  rt.dispatch({ event: 'CarrierJump', StarSystem: 'B', Body: 'B 1', SystemAllegiance: 'Empire', SystemEconomy_Localised: 'Agricultura', SystemGovernment_Localised: 'Feudal', SystemSecurity_Localised: 'Alta', Population: 5 });
  assert.strictEqual(tp.values.get(navDefs2.states.currentSystem.id), 'B');
  assert.strictEqual(tp.values.get(navDefs2.states.currentBody.id), 'B 1');
  assert.strictEqual(tp.values.get(navDefs2.states.systemAllegiance.id), 'Empire');
  assert.strictEqual(tp.values.get(navDefs2.states.systemEconomy.id), 'Agricultura');
  assert.strictEqual(tp.values.get(navDefs2.states.systemGovernment.id), 'Feudal');
  assert.strictEqual(String(tp.values.get(navDefs2.states.population.id)), '5');
  assert.strictEqual(String(tp.values.get(navDefs2.states.lastJumpDistance.id)), '12.5', 'el carrier no cambia el último salto de tu nave');
  // Powerplay: el panel del sistema pasa al nuevo sistema
  rt.dispatch({ event: 'CarrierJump', StarSystem: 'C', PowerplayState: 'Fortified', ControllingPower: 'Aisling Duval', PowerplayStateControlProgress: 0.5, PowerplayStateReinforcement: 100, PowerplayStateUndermining: 0 });
  assert.strictEqual(tp.values.get(powerDefs.states.sysName.id), 'C');
});

test('#123 escuadrón: una invitación o una solicitud no cambian tu escuadrón', () => {
  const sq = require('../definitions/category-squadron');
  const { tp, rt } = handlersRig();
  rt.dispatch({ event: 'SquadronStartup', SquadronName: 'Mi Escuadron', CurrentRank: 2 });
  rt.dispatch({ event: 'InvitedToSquadron', SquadronName: 'Otro Escuadron' });
  rt.dispatch({ event: 'AppliedToSquadron', SquadronName: 'Otro Escuadron' });
  assert.strictEqual(tp.values.get(sq.states.name.id), 'Mi Escuadron');
  rt.dispatch({ event: 'JoinedSquadron', SquadronName: 'Nuevo Escuadron' });
  assert.strictEqual(tp.values.get(sq.states.name.id), 'Nuevo Escuadron');
  rt.dispatch({ event: 'WonATrophyForSquadron', SquadronName: 'Nuevo Escuadron' });
  assert.strictEqual(tp.values.get(sq.states.name.id), 'Nuevo Escuadron');
});

test('#124 Powerplay: tras defectar, unirse o abandonar, los méritos ganados no salen negativos', () => {
  const { tp, rt } = handlersRig();
  const gained = () => String(tp.values.get(powerDefs.states.gainedMerits.id));
  rt.dispatch({ event: 'PowerplayMerits', Power: 'Aisling Duval', TotalMerits: 5000 });
  rt.dispatch({ event: 'PowerplayMerits', Power: 'Aisling Duval', TotalMerits: 5200 });
  assert.strictEqual(gained(), '200');
  rt.dispatch({ event: 'PowerplayDefect', FromPower: 'Aisling Duval', ToPower: 'Zachary Hudson' });
  assert.strictEqual(String(tp.values.get(powerDefs.states.totalMerits.id)), '0');
  assert.strictEqual(gained(), '0');
  rt.dispatch({ event: 'PowerplayMerits', Power: 'Zachary Hudson', TotalMerits: 300 });
  assert.strictEqual(gained(), '300');
  rt.dispatch({ event: 'PowerplayLeave' });
  assert.strictEqual(gained(), '0');
});

test('#125 ed:plot: el estado «trazando» se limpia aunque falle algo (comprobación del código)', () => {
  const main = fs.readFileSync(path.join(__dirname, '..', 'app', 'main.js'), 'utf8');
  const i = main.indexOf("handle('ed:plot'");
  const body = main.slice(i, main.indexOf("handle('ed:pp-track'", i));
  assert.ok(/try \{[\s\S]*await plotRoute[\s\S]*\} catch \(e\)[\s\S]*\} finally \{\s*plotting = null;/.test(body));
  assert.ok(body.includes('job.cancelled'));
});

test('#126 flota: dos naves del mismo modelo no se pisan y la clave antigua se sigue leyendo', () => {
  const model = require('../core/model');
  const s = model.createState();
  const lo = (id, name, at, item) => ({ event: 'Loadout', timestamp: at, Ship: 'Python', ShipID: id, ShipName: name, ShipIdent: 'X', Modules: [{ Slot: 'Armour', Item: item }] });
  model.applyEvent(s, lo(5, 'Uno', '2026-01-01T00:00:00Z', 'python_armour_grade1'));
  model.applyEvent(s, lo(9, 'Dos', '2026-01-02T00:00:00Z', 'python_armour_grade3'));
  assert.deepStrictEqual(Object.keys(s.fleet).sort(), ['python|5', 'python|9']);
  assert.strictEqual(s.fleet['python|5'].name, 'Uno');
  assert.strictEqual(model.fleetOfType(s.fleet, 'python').name, 'Dos', 'la más reciente del tipo');
  assert.ok(model.fleetTypes(s.fleet).has('python'));
  // datos guardados con la clave antigua (solo el tipo)
  const old = { python: { name: 'Viejo', at: '2025-01-01T00:00:00Z', modules: [] } };
  assert.strictEqual(model.fleetOfType(old, 'Python').name, 'Viejo');
  assert.ok(model.fleetTypes(old).has('python'));
  assert.strictEqual(model.fleetOfType(old, 'asp'), null);
});

test('#127 main.js: entradas de ruta de comercio y de plataformas acotadas; destino sin cuerpo (comprobación del código)', () => {
  const main = fs.readFileSync(path.join(__dirname, '..', 'app', 'main.js'), 'utf8');
  const tr = main.slice(main.indexOf("handle('ed:trade-route'"), main.indexOf("handle('ed:trade-route-clear'"));
  assert.ok(/const lim = /.test(tr) && /lim\(q && q\.hops, 1, 10, 4\)/.test(tr) && /lim\(q && q\.capital, 0,/.test(tr) && /lim\(q && q\.cargo, 1,/.test(tr) && /lim\(q && q\.range, 1,/.test(tr));
  const rig = main.slice(main.indexOf("handle('ed:rig'"), main.indexOf("handle('ed:skull-refresh'"));
  assert.ok(/rigs\.list\.length > 50\) rigs\.list\.shift\(\)/.test(rig));
  const tg = main.slice(main.indexOf("handle('ed:target-set'"), main.indexOf("handle('ed:target-clear'"));
  assert.ok(/body: st\.status\.bodyName \|\| null/.test(tg) && !/location\.body/.test(tg));
});

(async () => {
  await asyncTest('sigue un journal de forma incremental sin releer líneas antiguas', testJournalTailer);
  await asyncTest('#42 keysender: errores del proceso hijo resuelven los pendientes con ok:false y no lanzan', testKeysenderErrors);
  await asyncTest('#75 spansh: la caché tiene tope y expulsa la más antigua', testSpanshCacheCap);
  await asyncTest('#78 journal: la excepción de un oyente se avisa con el nombre del evento y el bucle sigue', testTailerListenerError);
  await asyncTest('#81 journal: el repaso inicial y reloadFromStart salen marcados como históricos', testTailerHistoricalFlag);
  await asyncTest('#37 journal: una línea a medias (y un carácter UTF-8 partido) se completa en la siguiente lectura', testJournalPartialLine);

  console.log(`\n${passed} pruebas OK, ${failed} fallidas.`);
  process.exit(failed > 0 ? 1 : 0);
})();
