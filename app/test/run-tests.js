'use strict';

/* Tests del motor de datos de ED BUBBLE (core/). Se ejecutan con `npm test` en app/. */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const model = require('../../core/model');
const derive = require('../../core/derive');
const combat = require('../../core/combat');

let ok = 0; let fail = 0;
function test(name, fn) {
  try { fn(); ok += 1; console.log(`  OK  ${name}`); } catch (e) { fail += 1; console.log(`  FALLA  ${name}\n        ${e.message}`); }
}
const asyncTests = [];
function testAsync(name, fn) { asyncTests.push([name, fn]); }
const ev = (event, extra = {}) => ({ timestamp: '2026-11-22T14:00:00Z', event, ...extra });
const statusRaw = (flags, extra = {}) => ({ Flags: flags, Flags2: 0, Pips: [4, 4, 4], Fuel: { FuelMain: 10, FuelReservoir: 0.5 }, Cargo: 0, LegalState: 'Clean', ...extra });
/** Los scripts de la interfaz, en el orden de index.html (menos el de la tablet, que solo añade el servidor). */
function rendererScripts() {
  const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  return [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]).filter((f) => !/^web\//.test(f));
}
/** Todo el código de la interfaz junto (varias pruebas lo comprueban como texto). */
function readRendererAll() {
  const fs = require('fs'); const path = require('path');
  return rendererScripts().map((f) => fs.readFileSync(path.join(__dirname, '..', 'renderer', f), 'utf8')).join('\n');
}
/** main.js y los módulos de app/ipc/ juntos: varias pruebas comprueban el código fuente como texto. */
function readMainAll() {
  const fsx = require('fs'); const pth = require('path');
  const dir = pth.join(__dirname, '..');
  const parts = [fsx.readFileSync(pth.join(dir, 'main.js'), 'utf8')];
  const ipc = pth.join(dir, 'ipc');
  if (fsx.existsSync(ipc)) for (const f of fsx.readdirSync(ipc).sort()) if (f.endsWith('.js')) parts.push(fsx.readFileSync(pth.join(ipc, f), 'utf8'));
  return parts.join('\n');
}
function decoded(raw) { return require('../../core/services/status-reader').decode(raw); }

test('atracado en una obra (como SrvSurvey): puerto planetario, orbital, nave de colonización o servicio de contribución', () => {
  const dock = (x) => { const s = model.createState(); model.applyEvent(s, { timestamp: new Date().toISOString(), event: 'Docked', MarketID: 1, StarSystem: 'S', ...x }); model.applyStatus(s, { Flags: 1 }, { guiFocus: 'NoFocus', isDocked: 'true' }); return derive.flightMode(s).key; };
  assert.strictEqual(dock({ StationName: 'Planetary Construction Site: Nuevo', StationType: 'PlanetaryConstructionDepot' }), 'docked-depot');
  assert.strictEqual(dock({ StationName: 'Planetary Construction Site: Nuevo', StationType: 'SurfaceStation' }), 'docked-depot');
  assert.strictEqual(dock({ StationName: 'Orbital Construction Site: Alto', StationType: 'SpaceConstructionDepot' }), 'docked-depot');
  assert.strictEqual(dock({ StationName: '$EXT_PANEL_ColonisationShip; Tesla', StationType: 'SurfaceStation' }), 'docked-depot');
  assert.strictEqual(dock({ StationName: 'Raro', StationType: 'Outpost', StationServices: ['dock', 'colonisationcontribution'] }), 'docked-depot');
  assert.strictEqual(dock({ StationName: 'Ziegel', StationType: 'Coriolis', StationServices: ['dock', 'commodities'] }), 'docked');
});

test('mercado abierto como SrvSurvey: evento Market lo abre; cualquier otro foco de Status.json, aunque sea un instante, lo cierra', () => {
  const s = model.createState();
  const now = new Date().toISOString();
  const st = (focus) => model.applyStatus(s, { Flags: 1 }, { guiFocus: focus });
  st('StationServices');
  assert.strictEqual(s.marketOpen, false, 'menú de la estación sin abrir el mercado');
  model.applyEvent(s, { event: 'Market', timestamp: now, MarketID: 5, StationName: 'X' });
  assert.strictEqual(s.marketOpen, true, 'mercado abierto');
  st('StationServices');
  assert.strictEqual(s.marketOpen, true, 'sigue en el mercado');
  st('NoFocus'); st('StationServices'); // salir del mercado al menú: el foco cambia un instante y vuelve
  assert.strictEqual(s.marketOpen, false, 'de vuelta en el menú de la estación: cerrado');
  model.applyEvent(s, { event: 'Market', timestamp: '2020-01-01T00:00:00Z', MarketID: 5, StationName: 'X' });
  assert.strictEqual(s.marketOpen, false, 'un Market de hace horas (relectura al arrancar) no cuenta');
  model.applyEvent(s, { event: 'Market', timestamp: now, MarketID: 5, StationName: 'X' });
  model.applyEvent(s, { event: 'Undocked', timestamp: now, StationName: 'X' });
  assert.strictEqual(s.marketOpen, false, 'al despegar');
});

testAsync('Status.json: los cambios que duran un instante se ven (aviso del sistema además del sondeo)', async () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const StatusReader = require('../../core/services/status-reader');
  const SR = StatusReader.StatusReader || StatusReader;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ebst-'));
  const f = path.join(dir, 'Status.json');
  const w = (g) => fs.writeFileSync(f, JSON.stringify({ timestamp: new Date().toISOString(), event: 'Status', Flags: 1, GuiFocus: g }));
  w(5);
  const seen = [];
  const r = new SR(dir, 5000); // sondeo muy lento: solo el aviso del sistema puede ver el cambio intermedio
  r.start((d) => seen.push(d.guiFocus));
  await new Promise((ok) => setTimeout(ok, 100));
  w(0); await new Promise((ok) => setTimeout(ok, 120)); w(5);
  await new Promise((ok) => setTimeout(ok, 300));
  r.stop(); fs.rmSync(dir, { recursive: true, force: true });
  assert.ok(seen.includes('NoFocus'), `vio: ${seen.join(',')}`);
  assert.strictEqual(seen[seen.length - 1], 'StationServices');
});

test('overlay: solo encima del juego (ventana en primer plano)', () => {
  const { EventEmitter } = require('events');
  const { createWatcher } = require('../foreground');
  let child; const logs = []; let changes = 0;
  const spawnFn = () => { child = new EventEmitter(); child.stdout = new EventEmitter(); child.stdout.setEncoding = () => {}; child.kill = () => child.emit('exit'); return child; };
  const w = createWatcher({ onChange: () => { changes += 1; }, logLine: (l) => logs.push(l), platform: 'win32', spawnFn });
  assert.strictEqual(w.gameInFront(), true, 'sin saberlo todavía, se da por hecho que sí');
  w.start();
  child.stdout.emit('data', '#< CLIXML\r\n<Objs Version="1.1">');
  assert.strictEqual(w.gameInFront(), true, 'lo que no es FG: no cuenta');
  child.stdout.emit('data', 'FG:EliteDangerous64\r\n');
  assert.strictEqual(w.gameInFront(), true);
  child.stdout.emit('data', 'FG:chr'); child.stdout.emit('data', 'ome\r\n');
  assert.strictEqual(w.gameInFront(), false, 'otra ventana delante');
  child.stdout.emit('data', 'FG:\r\n');
  assert.strictEqual(w.gameInFront(), false, 'escritorio');
  w.stop();
  assert.strictEqual(w.gameInFront(), true, 'parado: no bloquea el overlay');
  const off = createWatcher({ onChange: () => {}, logLine: () => {}, platform: 'linux', spawnFn: () => { throw new Error('no debe arrancar'); } });
  off.start(); assert.strictEqual(off.gameInFront(), true);
  assert.ok(changes >= 3);
});

test('vigilante de ventana: parar y arrancar enseguida no deja el proceso nuevo huérfano', () => {
  const { EventEmitter } = require('events');
  const { createWatcher } = require('../foreground');
  const kids = [];
  const spawnFn = () => { const c = new EventEmitter(); c.stdout = new EventEmitter(); c.stdout.setEncoding = () => {}; c.kill = () => { c.killed = true; }; kids.push(c); return c; };
  const w = createWatcher({ onChange: () => {}, logLine: () => {}, platform: 'win32', spawnFn });
  w.start(); w.stop(); w.start();
  kids[0].emit('exit'); // el viejo sale tarde
  kids[1].stdout.emit('data', 'FG:chrome\r\n');
  assert.strictEqual(w.current(), 'chrome', 'el viejo no borra el estado del nuevo');
  w.stop();
  assert.ok(kids[1].killed, 'el nuevo sí se puede parar (no quedó huérfano)');
});

test('escritura atómica: deja el fichero completo y sin .tmp', () => {
  const os = require('os'); const fsx = require('fs'); const pth = require('path');
  const { writeAtomic } = require('../../core/atomic');
  const dir = fsx.mkdtempSync(pth.join(os.tmpdir(), 'edb-atomic-'));
  const f = pth.join(dir, 'x.json');
  writeAtomic(f, '{"a":1}'); writeAtomic(f, '{"a":2}');
  assert.strictEqual(fsx.readFileSync(f, 'utf8'), '{"a":2}');
  assert.deepStrictEqual(fsx.readdirSync(dir), ['x.json']);
  fsx.rmSync(dir, { recursive: true, force: true });
});

test('marcar sitio de la flota: registro como el del plugin; sin superficie, sin mineral o con valores raros se rechaza', () => {
  const mining = require('../../core/mining');
  const pos = { lat: 1.5, lon: -2.5, body: 'X 1', radius: 1737000 };
  const c = { cmdr: 'Adder', system: 'X' };
  const r = mining.markRecord({ mineral: 'iridium', zone: '3', rigs: 4, amount: 'Alta', density: 'Media' }, pos, c, Date.UTC(2026, 11, 1, 12, 0, 0));
  assert.strictEqual(r.rec.time, '2026-12-01T12:00:00Z');
  assert.strictEqual(r.rec.type, 'iridium'); assert.strictEqual(r.rec.zone, 3); assert.strictEqual(r.rec.rigs, 4); assert.strictEqual(r.rec.planet_radius_m, 1737000);
  assert.strictEqual(mining.markRecord({ mineral: 'iridium', one_rig: true, rigs: 5 }, pos, c, 0).rec.rigs, 1);
  assert.ok(mining.markRecord({ mineral: 'iridium' }, null, c, 0).error);
  assert.ok(mining.markRecord({ mineral: '' }, pos, c, 0).error);
  assert.ok(mining.markRecord({ mineral: 'iridium', amount: 'Enorme' }, pos, c, 0).error);
});
test('exploración del Rhino: pinta discos de 2 km, no repite, mide km² y % del sitio, y el centro/borde recortan', () => {
  const ex = require('../../core/explore');
  const R = 1737000; const mPerDeg = (Math.PI / 180) * R;
  const at = (xm, ym) => [ym / mPerDeg, xm / mPerDeg]; // (lat, lon) a xm este / ym norte del origen (ecuador)
  const m = ex.newMap(0, 0, R); const L = ex.live(m);
  assert.ok(ex.paint(L, 0, 0)); assert.ok(!ex.paint(L, ...at(100, 0)), 'menos de 250 m: no pinta');
  const km2 = ex.stats(L).km2; assert.ok(km2 > 11 && km2 < 14, `un disco de 2 km son ~12,6 km² (${km2})`);
  for (let x = 500; x <= 6000; x += 250) ex.paint(L, ...at(x, 0));
  assert.ok(ex.stats(L).km2 > km2 * 2.5);
  const before = m.stamps.length; ex.paint(L, ...at(3000, 0)); assert.strictEqual(m.stamps.length, before, 'terreno ya pintado: no añade punto');
  // centro en (0,0) y borde a 6 km: % del sitio entre 0 y 100, y lo de fuera del borde se descarta al marcar
  const pos = { lat: 0, lon: 0, body: 'B', radius: R };
  assert.ok(ex.apply(L, 'center', pos, {})); assert.ok(ex.apply(L, 'border', { ...pos, lat: 0, lon: 6000 / mPerDeg }, {}));
  assert.ok(Math.abs(m.borderM - 6000) < 5);
  const s = ex.stats(L); assert.ok(s.pct > 20 && s.pct < 60, `pct ${s.pct}`);
  assert.ok(m.stamps.every(([la, lo]) => Math.hypot(la * mPerDeg, lo * mPerDeg) <= 6000 + 1));
  // la vista es relativa al jugador y el alcance automático abarca el sitio entero
  const v = ex.view(L, { lat: 0, lon: 1000 / mPerDeg, body: 'B', radius: R }, {});
  assert.strictEqual(v.center.x, -1000); assert.strictEqual(v.center.src, 'manual'); assert.strictEqual(v.autoRange, 7500, `auto ${v.autoRange}`); // centrado en ti: hasta el borde más lejano de la zona (1000 + 6000 + 6 %, a 500)
  const vf = ex.view(L, { lat: 0, lon: 4000 / mPerDeg, body: 'B', radius: R }, {}); assert.strictEqual(vf.autoRange, 11000, `auto2 ${vf.autoRange}`); // a 5 km del centro, al otro lado: 4000+... la zona entera sigue cabiendo
  assert.deepStrictEqual(ex.ringRadii(null), [3750, 5500]); assert.deepStrictEqual(ex.ringRadii(6000), [3750, 5500, 7250].slice(0, 2)); assert.strictEqual(ex.ringRadii(9000).slice(-1)[0] + 2000 >= 9000, true);
  // persistencia: reconstruir desde los puntos da lo mismo; elegir mapa por alcance
  const L2 = ex.live(JSON.parse(JSON.stringify(m))); assert.strictEqual(ex.stats(L2).km2, s.km2);
  const store = {}; ex.add(store, 'S|B', m);
  assert.strictEqual(ex.pick(store, 'S|B', ...at(2000, 0)), m); assert.strictEqual(ex.pick(store, 'S|B', ...at(30000, 0)), null);
  // sin centro propio: el ancla del plugin sirve de centro; «borde» la fija
  const m3 = ex.newMap(0, 0, R); const L3 = ex.live(m3); const anc = { 'B|2': [0, 2000 / mPerDeg, 1, 'destino'] };
  assert.strictEqual(ex.view(L3, pos, anc).center.src, 'plugin');
  assert.ok(ex.apply(L3, 'border', { ...pos, lat: 3000 / mPerDeg }, anc)); assert.strictEqual(m3.centerSrc, 'plugin');
  assert.ok(!ex.apply(ex.live(ex.newMap(0, 0, R)), 'border', pos, {}), 'sin centro no hay borde');
  assert.ok(ex.apply(L, 'clear', pos, {}) && ex.stats(L).km2 === 0 && !m.center);
});
test('overlays: ajustes antiguos (esquina, S/M/L) se convierten; valores raros se rechazan; la posición libre y la escala caben en pantalla', () => {
  const op = require('../../core/overlayprefs');
  const def = { enabled: false, x: 100, y: 0, scale: 100, frame: true, opacity: 85 };
  assert.deepStrictEqual(op.normalize(def, { enabled: true, pos: 'bl', size: 'l', opacity: 70 }), { enabled: true, x: 0, y: 100, scale: 125, frame: true, opacity: 70 });
  assert.deepStrictEqual(op.normalize(def, { pos: 'tr', size: 's' }), { enabled: false, x: 100, y: 0, scale: 85, frame: true, opacity: 85 });
  assert.strictEqual(op.normalize(def, { pos: 'bl', x: 40 }).x, 40, 'lo nuevo manda sobre lo antiguo');
  assert.deepStrictEqual(op.normalize(def, undefined), def);
  assert.strictEqual(op.clean('overlay.x', 55.4), 55); assert.strictEqual(op.clean('radarOverlay.y', '100'), 100); assert.strictEqual(op.clean('overlay.x', 101), undefined);
  assert.strictEqual(op.clean('radarOverlay.scale', 24), undefined); assert.strictEqual(op.clean('radarOverlay.scale', 200), 200);
  assert.strictEqual(op.clean('overlay.frame', false), false); assert.strictEqual(op.clean('overlay.frame', 'no'), undefined); assert.strictEqual(op.clean('radarOverlay.bg', false), false); assert.strictEqual(op.clean('overlay.bg', 1), undefined);
  assert.strictEqual(op.clean('radarOverlay.onlyMarket', true), undefined, 'solo la lista de compra tiene «solo en el mercado»');
  assert.strictEqual(op.clean('overlay.opacity', 20), undefined); assert.strictEqual(op.clean('overlay.pos', 'tl'), undefined);
  const wa = { x: 0, y: 0, width: 1920, height: 1040 };
  const tl = op.place({ x: 0, y: 0, scale: 100 }, { w: 400, h: 300 }, wa, 20); assert.deepStrictEqual([tl.x, tl.y, tl.w, tl.h], [20, 20, 400, 300]);
  const br = op.place({ x: 100, y: 100, scale: 100 }, { w: 400, h: 300 }, wa, 20); assert.deepStrictEqual([br.x, br.y], [1500, 720]);
  const mid = op.place({ x: 50, y: 50, scale: 100 }, { w: 400, h: 300 }, wa, 20); assert.deepStrictEqual([mid.x, mid.y], [760, 370]);
  const big = op.place({ x: 100, y: 0, scale: 200 }, { w: 400, h: 300 }, wa, 20); assert.deepStrictEqual([big.w, big.h, big.x], [800, 600, 1100]);
  const huge = op.place({ x: 0, y: 0, scale: 200 }, { w: 1200, h: 2000 }, wa, 20); assert.ok(huge.h <= 1000 && huge.w <= 1880 && huge.zoom < 2, 'si no cabe, se reduce');
  assert.ok(op.place({}, { w: 10, h: 10 }, wa, 20).x > 1800, 'sin x/y: arriba a la derecha');
});
test('combustible recogible: KGB FOAM y gigantes sí; enanas blancas, neutrones y T Tauri no', () => {
  for (const c of ['K', 'G', 'B', 'F', 'O', 'A', 'M', 'M_RedGiant', 'K_OrangeGiant']) assert.strictEqual(derive.isScoopable(c), true, c);
  for (const c of ['DA', 'DB', 'N', 'H', 'TTS', 'AeBe', 'L', 'T', 'Y', 'W', 'C', 'MS', 'S']) assert.strictEqual(derive.isScoopable(c), false, c);
  assert.strictEqual(derive.isScoopable(null), null);
});

test('LoadGame + Loadout: nave, alcance y capacidades; el tipo localizado no se arrastra al cambiar de nave', () => {
  const s = model.createState();
  model.applyEvent(s, ev('LoadGame', { Commander: 'Adder', Ship: 'SmallCombat01_NX', Ship_Localised: 'Kestrel Mk II', ShipName: 'K', ShipIdent: 'X', Credits: 100 }));
  model.applyEvent(s, ev('Loadout', { Ship: 'panthermkii', ShipName: 'Sapo volador', ShipIdent: 'Truck', MaxJumpRange: 38.36, FuelCapacity: { Main: 128, Reserve: 1.11 }, CargoCapacity: 1148, HullHealth: 1 }));
  assert.strictEqual(s.ship.type, 'panthermkii');
  assert.strictEqual(s.ship.typeLocalised, null);
  assert.strictEqual(s.ship.cargoCapacity, 1148);
  assert.strictEqual(s.ship.fuelCapacity, 128);
});

test('atraque: DockingGranted activa la columna; Docked, cancelado o denegado la quitan', () => {
  const s = model.createState();
  model.applyEvent(s, ev('DockingGranted', { LandingPad: 7, StationName: 'X', StationType: 'Coriolis' }));
  assert.strictEqual(s.docking.active, true); assert.strictEqual(s.docking.pad, 7);
  model.applyEvent(s, ev('Docked', { StationName: 'X', StationType: 'Coriolis', StarSystem: 'Sol' }));
  assert.strictEqual(s.docking.active, false); assert.strictEqual(s.location.docked, true);
  model.applyEvent(s, ev('DockingGranted', { LandingPad: 3, StationName: 'Y', StationType: 'Orbis' }));
  model.applyEvent(s, ev('DockingCancelled', { StationName: 'Y' }));
  assert.strictEqual(s.docking.active, false);
});

test('FSDJump: sistema, último salto, sesión y objetivo de salto limpio al llegar', () => {
  const s = model.createState();
  model.applyEvent(s, ev('FSDTarget', { Name: 'Sol', StarClass: 'G' }));
  model.applyEvent(s, ev('FSDJump', { StarSystem: 'Sol', JumpDist: 12.5, FuelUsed: 2.1, SystemAllegiance: 'Federation', Population: 100, PowerplayState: 'Unoccupied' }));
  assert.strictEqual(s.location.system, 'Sol');
  assert.strictEqual(s.location.starClass, 'G');
  assert.strictEqual(s.fsdTarget.name, null);
  assert.strictEqual(s.lastJump.fuelUsed, 2.1);
  assert.strictEqual(s.session.jumps, 1);
});

test('sesión de hoy: créditos de partida, ventas de exploración y exobiología, y se pone a cero al cargar partida', () => {
  const st = model.createState();
  const ev = (o) => model.applyEvent(st, { timestamp: '2026-12-28T19:42:00Z', ...o });
  ev({ event: 'LoadGame', Commander: 'X', Credits: 1000000 });
  ev({ event: 'FSDJump', StarSystem: 'A', SystemAddress: 1, StarPos: [0, 0, 0], JumpDist: 10.5 });
  ev({ event: 'MultiSellExplorationData', TotalEarnings: 3000, BaseValue: 2500 });
  ev({ event: 'SellExplorationData', TotalEarnings: 400 });
  ev({ event: 'SellOrganicData', BioData: [{ Species: 'a', Value: 1000, Bonus: 200 }, { Species: 'b', Value: 500, Bonus: 0 }] });
  ev({ event: 'Bounty', TotalReward: 700 });
  const S = st.session;
  assert.strictEqual(S.creditsStart, 1000000);
  assert.strictEqual(S.startedAt, '2026-12-28T19:42:00Z');
  assert.strictEqual(S.jumps, 1);
  assert.strictEqual(S.explorationSold, 3400);
  assert.strictEqual(S.organicSold, 1700);
  assert.strictEqual(S.bounties, 700);
  ev({ event: 'LoadGame', Commander: 'X', Credits: 2500000 });
  assert.deepStrictEqual([S === st.session, st.session.jumps, st.session.explorationSold, st.session.creditsStart], [false, 0, 0, 2500000]);
});

test('colonización: progreso, toneladas que faltan y nombre de la obra por MarketID', () => {
  const s = model.createState();
  model.applyEvent(s, ev('Docked', { StationName: "Orbital Construction Site: Sisters' Pride", StationType: 'SpaceConstructionDepot', MarketID: 42, StarSystem: 'P' }));
  model.applyEvent(s, ev('ColonisationConstructionDepot', { MarketID: 42, ConstructionProgress: 0.25, ResourcesRequired: [
    { Name_Localised: 'Steel', RequiredAmount: 100, ProvidedAmount: 40 }, { Name_Localised: 'Titanium', RequiredAmount: 50, ProvidedAmount: 50 }] }));
  const c = derive.view(s).colonisation;
  assert.strictEqual(c.name, "Orbital Construction Site: Sisters' Pride");
  assert.strictEqual(c.remaining, 60);
  assert.strictEqual(c.progress, 0.25);
});

test('modo de vuelo y sección para AHORA', () => {
  const s = model.createState();
  model.applyStatus(s, statusRaw(1 << 4), decoded(statusRaw(1 << 4)));
  assert.strictEqual(derive.flightMode(s).key, 'supercruise');
  assert.strictEqual(derive.flightMode(s).section, 'vuelo');
  model.applyStatus(s, statusRaw(1), decoded(statusRaw(1)));
  assert.strictEqual(derive.flightMode(s).key, 'docked');
});

test('alertas: combustible bajo, sobrecalentamiento, buscado y carga robada', () => {
  const s = model.createState();
  s.ship.fuelCapacity = 64;
  const raw = statusRaw((1 << 20) | (1 << 24), { LegalState: 'Wanted', Fuel: { FuelMain: 8, FuelReservoir: 0.5 } });
  model.applyStatus(s, raw, decoded(raw));
  model.applyCargo(s, { Count: 4, Inventory: [{ Name: 'gold', Name_Localised: 'Gold', Count: 4, Stolen: 4 }] });
  const t = derive.alerts(s).map((a) => a.text).join(' | ');
  assert.ok(/Combustible bajo/.test(t), t);
  assert.ok(/Sobrecalentamiento/.test(t), t);
  assert.ok(/buscado/.test(t), t);
  assert.ok(/Carga robada a bordo · 4 t/.test(t), t);
});

test('ruta de NavRoute.json: distancias por coordenadas y recorte al sistema actual', () => {
  const s = model.createState();
  s.location.system = 'B';
  model.applyNavRoute(s, { Route: [{ StarSystem: 'A', StarClass: 'K', StarPos: [0, 0, 0] }, { StarSystem: 'B', StarClass: 'DA', StarPos: [3, 4, 0] }, { StarSystem: 'C', StarClass: 'M', StarPos: [3, 4, 12] }] });
  const r = derive.routeView(s);
  assert.strictEqual(r.legs.length, 2);
  assert.strictEqual(r.legs[0].system, 'B');
  assert.strictEqual(r.legs[1].distance, 12);
  assert.strictEqual(r.legs[0].scoopable, false);
});

const binds = require('../../core/binds');
const actions = require('../../core/actions');
const keysender = require('../../core/keysender');
const SAMPLE_BINDS = `<?xml version="1.0" encoding="UTF-8" ?>
<Root PresetName="Demo" MajorVersion="4" MinorVersion="2">
	<LandingGearToggle>
		<Primary Device="SaitekX56Throttle" Key="Joy_9" />
		<Secondary Device="Keyboard" Key="Key_7">
			<Modifier Device="Keyboard" Key="Key_LeftControl" />
		</Secondary>
	</LandingGearToggle>
	<TargetNextRouteSystem>
		<Primary Device="Keyboard" Key="Key_N">
			<Modifier Device="Keyboard" Key="Key_RightControl" />
		</Primary>
		<Secondary Device="{NoDevice}" Key="" />
	</TargetNextRouteSystem>
	<DeployHeatSink>
		<Primary Device="Keyboard" Key="Key_H">
			<Modifier Device="SaitekX56Joystick" Key="Joy_3" />
		</Primary>
		<Secondary Device="{NoDevice}" Key="" />
	</DeployHeatSink>
	<FocusLeftPanel><Primary Device="Keyboard" Key="Key_1" /><Secondary Device="{NoDevice}" Key="" /></FocusLeftPanel>
	<CyclePreviousPanel><Primary Device="Keyboard" Key="Key_PageUp" /><Secondary Device="{NoDevice}" Key="" /></CyclePreviousPanel>
	<UI_Right><Primary Device="Keyboard" Key="Key_D" /><Secondary Device="{NoDevice}" Key="" /></UI_Right>
	<UI_Select><Primary Device="Keyboard" Key="Key_Space" /><Secondary Device="{NoDevice}" Key="" /></UI_Select>
</Root>`;

test('controles: toma la tecla de teclado (Primary o Secondary) con sus modificadores e ignora el HOTAS', () => {
  const b = binds.parseBinds(SAMPLE_BINDS);
  assert.deepStrictEqual(b.LandingGearToggle, { key: 'Key_7', modifiers: ['Key_LeftControl'], slot: 'Secondary' });
  assert.strictEqual(binds.bindLabel(b.TargetNextRouteSystem), 'Ctrl D+N');
  assert.strictEqual(b.DeployHeatSink, undefined, 'un modificador de mando no se puede reproducir');
});

test('controles: esquema del juego sin archivo, archivo importado y archivo que no es de controles', () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edb-binds-'));
  assert.strictEqual(binds.loadActive(path.join(dir, 'no-existe')).code, 'nofolder');
  assert.strictEqual(binds.loadActive(dir).code, 'nopreset');
  fs.writeFileSync(path.join(dir, 'StartPreset.4.start'), 'KeyboardMouseOnly\nKeyboardMouseOnly');
  const b = binds.loadActive(dir);
  assert.strictEqual(b.code, 'builtin'); assert.strictEqual(b.preset, 'KeyboardMouseOnly');
  const f = path.join(dir, 'Amigo.4.2.binds');
  fs.writeFileSync(f, SAMPLE_BINDS);
  const r = binds.loadFile(f);
  assert.ok(!r.error && r.binds.LandingGearToggle);
  assert.strictEqual(binds.presetFromFile(f), 'Amigo');
  const bad = path.join(dir, 'nota.binds'); fs.writeFileSync(bad, 'hola');
  assert.strictEqual(binds.loadFile(bad).code, 'format');
  assert.strictEqual(binds.loadFile(path.join(dir, 'x.binds')).code, 'read');
});

test('controles: elige el preset activo y su archivo de versión más alta', () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edb-binds-'));
  fs.writeFileSync(path.join(dir, 'StartPreset.4.start'), 'Demo\nDemo\nDemo\nDemo');
  fs.writeFileSync(path.join(dir, 'Demo.binds'), '<Root></Root>');
  fs.writeFileSync(path.join(dir, 'Demo.4.2.binds'), SAMPLE_BINDS);
  const r = binds.loadActive(dir);
  assert.strictEqual(r.preset, 'Demo');
  assert.ok(r.file.endsWith('Demo.4.2.binds'));
  assert.ok(r.binds.LandingGearToggle);
});

test('acciones: disponibles solo con tecla de teclado; el atraque es una macro completa', () => {
  const b = binds.parseBinds(SAMPLE_BINDS);
  const d = actions.describe(b);
  assert.strictEqual(d.gear.available, true); assert.strictEqual(d.gear.key, 'Ctrl+7');
  assert.strictEqual(d.heatsink.available, false);
  assert.strictEqual(d.dock.available, true); assert.strictEqual(d.dock.macro, true);
  assert.strictEqual(d.eject.confirm, true);
  assert.strictEqual(actions.build('heatsink', b).error, 'no-key');
});

test('teclas: enfoca el juego primero, pulsa modificador y tecla, y suelta en orden inverso', () => {
  const b = binds.parseBinds(SAMPLE_BINDS);
  const { ops } = actions.build('nextsys', b);
  assert.strictEqual(ops[0].op, 'focus');
  const keys = ops.filter((o) => o.op !== 'sleep' && o.op !== 'focus').map((o) => `${o.op}:${o.sc.toString(16)}${o.ext ? 'e' : ''}`);
  assert.deepStrictEqual(keys, ['down:1de', 'down:31', 'up:31', 'up:1de']);
  const dock = actions.build('dock', b).ops.filter((o) => o.op === 'down').map((o) => o.sc);
  assert.deepStrictEqual(dock, [0x02, 0x49, 0x49, 0x20, 0x39]);
});

test('teclas: en simulación no se envía nada y las órdenes quedan registradas', async () => {
  const k = new keysender.KeySender({ simulate: true });
  const r = await k.run([{ op: 'focus' }]);
  assert.strictEqual(r.ok, true); assert.strictEqual(k.sent.length, 1);
});

test('revisión de controles: sin asignar, solo en mando y tecla compartida entre acciones de ED BUBBLE', () => {
  const kb = binds.parseBinds(SAMPLE_BINDS);
  kb.NightVisionToggle = { key: 'Key_7', modifiers: ['Key_LeftControl'], slot: 'Primary' }; // misma que el tren
  const r = actions.checkControls({ binds: kb, otherDevices: binds.parseOtherDevices(SAMPLE_BINDS) });
  const st = Object.fromEntries(r.problems.map((p) => [p.action, p.status]));
  assert.strictEqual(st.DeployHeatSink, 'unbound', 'modificador de mando: no hay tecla de teclado usable');
  assert.strictEqual(st.EjectAllCargo, 'unbound');
  assert.strictEqual(st.LandingGearToggle, 'shared');
  assert.strictEqual(st.NightVisionToggle, 'shared');
  assert.strictEqual(st.UI_Select, undefined, 'asignada: no es un problema');
  const vuelo = r.groups.find((g) => g.name === 'Vuelo');
  assert.ok(vuelo.ready < vuelo.total);
});

test('revisión de controles: una acción asignada solo al HOTAS se marca como "solo en mando"', () => {
  const xml = '<Root><UI_Up><Primary Device="SaitekX56Joystick" Key="Joy_2" /><Secondary Device="{NoDevice}" Key="" /></UI_Up></Root>';
  const r = actions.checkControls({ binds: binds.parseBinds(xml), otherDevices: binds.parseOtherDevices(xml) });
  assert.strictEqual(r.problems.find((p) => p.action === 'UI_Up').status, 'hotas');
});

test('progreso de la ruta: saltos hechos, que quedan y distancia sin contar el salto ya hecho', () => {
  const s = model.createState();
  s.location.system = 'B';
  model.applyNavRoute(s, { Route: [{ StarSystem: 'A', StarClass: 'K', StarPos: [0, 0, 0] }, { StarSystem: 'B', StarClass: 'G', StarPos: [10, 0, 0] }, { StarSystem: 'C', StarClass: 'DA', StarPos: [30, 0, 0] }, { StarSystem: 'D', StarClass: 'M', StarPos: [60, 0, 0] }] });
  const r = derive.routeView(s);
  assert.strictEqual(r.totalJumps, 3); assert.strictEqual(r.doneJumps, 1);
  assert.strictEqual(r.distance, 50); assert.strictEqual(r.fullDistance, 60); assert.strictEqual(r.doneDistance, 10);
  assert.deepStrictEqual(r.fullLegs.map((l) => (l.done ? 'd' : l.current ? 'c' : '-')).join(''), 'dc--');
  model.applyEvent(s, ev('FSDJump', { StarSystem: 'C', JumpDist: 20, FuelUsed: 1 }));
  const r2 = derive.routeView(s);
  assert.strictEqual(r2.doneJumps, 2); assert.strictEqual(r2.distance, 30);
});

testAsync('dónde comprar: pide a Spansh el material con stock mínimo y plataforma L, y resume cada estación', async () => {
  const sp = require('../../core/spansh');
  let sent = null;
  sp.setFetch(async (url, opts) => { sent = { url, body: JSON.parse(opts.body) }; return { ok: true, json: async () => ({ results: [
    { name: 'Rivera Horizon', system_name: 'HIP 1', type: 'Planetary Port', is_planetary: true, distance: 9.9, distance_to_arrival: 317, has_large_pad: true, market_updated_at: '2026-04-09T00:00:00Z', market: [{ commodity: 'Steel', supply: 5000, buy_price: 3556 }] },
    { name: 'X-1', system_name: 'HIP 2', type: 'Drake-Class Carrier', distance: 12, has_large_pad: true, market: [{ commodity: 'Steel', supply: 9000, buy_price: 3000 }] }] }) }; });
  const l = await sp.markets({ commodity: 'Steel', reference: 'Aquí', minSupply: 1148, largePad: true });
  assert.ok(/stations\/search/.test(sent.url));
  assert.deepStrictEqual(sent.body.filters.market[0].supply.value, ['1148', '1000000000']);
  assert.deepStrictEqual(sent.body.filters.has_large_pad, { value: true });
  assert.strictEqual(l[0].supply, 5000); assert.strictEqual(l[0].price, 3556); assert.strictEqual(l[0].planetary, true); assert.strictEqual(l[0].icon, 'surface_port');
  assert.strictEqual(l[1].carrier, true);
  sp.setFetch((...a) => fetch(...a));
});

testAsync('dónde comprar con varias mercancías: una condición por mercancía y solo estaciones que venden todas', async () => {
  const sp = require('../../core/spansh');
  let sent = null;
  sp.setFetch(async (url, opts) => { sent = { url, body: JSON.parse(opts.body) }; return { ok: true, json: async () => ({ results: [
    { name: 'Todo', system_name: 'A', type: 'Coriolis Starport', distance: 5, market: [{ commodity: 'Steel', supply: 900, buy_price: 3000 }, { commodity: 'Titanium', supply: 500, buy_price: 1200 }] },
    { name: 'Solo acero', system_name: 'B', type: 'Coriolis Starport', distance: 6, market: [{ commodity: 'Steel', supply: 900, buy_price: 3000 }] },
    { name: 'Poco titanio', system_name: 'C', type: 'Coriolis Starport', distance: 7, market: [{ commodity: 'Steel', supply: 900, buy_price: 3000 }, { commodity: 'titanium', supply: 10, buy_price: 1200 }] }] }) }; });
  const l = await sp.markets({ commodities: ['Steel', 'Titanium', 'Steel'], reference: 'Aquí-multi', minSupply: 100 });
  assert.strictEqual(sent.body.filters.market.length, 2);
  assert.deepStrictEqual(sent.body.filters.market.map((m) => m.name), ['Steel', 'Titanium']);
  assert.strictEqual(sent.body.size, 100);
  assert.deepStrictEqual(l.map((x) => x.station), ['Todo']);
  assert.deepStrictEqual(l[0].items, [{ name: 'Steel', supply: 900, price: 3000 }, { name: 'Titanium', supply: 500, price: 1200 }]);
  sp.setFetch((...a) => fetch(...a));
});

testAsync('dónde comprar: cada estación trae los otros materiales pedidos (want) que también vende', async () => {
  const sp = require('../../core/spansh');
  sp.setFetch(async () => ({ ok: true, json: async () => ({ results: [
    { name: 'Hub', system_name: 'A', type: 'Coriolis Starport', distance: 5, market: [{ commodity: 'Steel', supply: 900, buy_price: 3000 }, { commodity: 'Copper', supply: 700, buy_price: 1000 }, { commodity: 'Polymers', supply: 0, buy_price: 800 }, { commodity: 'Gold', supply: 50, buy_price: 9000 }] },
    { name: 'Solo', system_name: 'B', type: 'Coriolis Starport', distance: 6, market: [{ commodity: 'Steel', supply: 900, buy_price: 3000 }] }] }) }));
  const l = await sp.markets({ commodity: 'Steel', reference: 'Aquí-want', minSupply: 100, want: ['Copper', 'Polymers', 'Steel'] });
  assert.deepStrictEqual(l[0].others, [{ name: 'copper', supply: 700, price: 1000 }]); // sin stock no cuenta, ni el material buscado, ni lo no pedido
  assert.deepStrictEqual(l[1].others, []);
  assert.ok(!('_market' in l[0]));
  sp.setFetch((...a) => fetch(...a));
});

// ---- Trazar ruta: con un juego simulado (teclas falsas y estado que reacciona) ----
const plot = require('../../core/plot');
function fakeGame({ confirm = true, loseFocusAt = null } = {}) {
  const state = { status: { guiFocus: 'NoFocus' }, route: [], fsdTarget: { name: null } };
  const kb = binds.parseBinds(SAMPLE_BINDS);
  const bind = (k) => ({ key: k, modifiers: [] });
  Object.assign(kb, { GalaxyMapOpen: bind('Key_M'), CamZoomIn: bind('Key_Insert'), CamZoomOut: bind('Key_Delete'), UI_Up: bind('Key_W') });
  const sent = [];
  let calls = 0;
  const keys = { run: async (ops) => {
    calls += 1;
    if (loseFocusAt && calls === loseFocusAt) return { ok: false, error: 'focus-lost' };
    for (const o of ops) if (o.op === 'down') sent.push(o.sc);
    const downs = ops.filter((o) => o.op === 'down').map((o) => o.sc);
    if (downs.includes(0x32)) state.status.guiFocus = state.status.guiFocus === 'GalaxyMap' ? 'NoFocus' : 'GalaxyMap'; // M = mapa
    const hold = ops.find((o) => o.op === 'sleep' && o.ms >= 1000);
    if (hold && confirm) state.route = [{ system: 'Aquí' }, { system: 'Sol' }];
    return { ok: true };
  } };
  let clip = null;
  return { state, kb, sent, keys, clipboard: { writeText: (t) => { clip = t; } }, clip: () => clip };
}
Object.assign(plot.T, { travelBase: 10, travelPer1000: 5, poll: 5, settle: 5, step: 1, afterSearchSelect: 1, afterPaste: 1, afterEnter: 1, afterRight: 1, mapOpenTimeout: 300, verifyTimeout: 200 });

testAsync('trazar ruta: abre el mapa, pega el nombre, mantiene seleccionar, confirma la ruta y cierra el mapa', async () => {
  const g = fakeGame();
  const steps = [];
  const r = await plot.plotRoute('Sol', 230, { keys: g.keys, binds: g.kb, getState: () => g.state, clipboard: g.clipboard, onStep: (t) => steps.push(t) });
  assert.deepStrictEqual(r, { ok: true });
  assert.strictEqual(g.clip(), 'Sol');
  assert.ok(g.sent.includes(0x2F) && g.sent.includes(0x1C), 'Ctrl+V e Intro');
  assert.strictEqual(g.state.status.guiFocus, 'NoFocus', 'el mapa queda cerrado');
  assert.ok(steps.includes('Trazando la ruta'));
});

testAsync('trazar ruta: si el juego no confirma la ruta, lo dice', async () => {
  const g = fakeGame({ confirm: false });
  const r = await plot.plotRoute('Sol', 0, { keys: g.keys, binds: g.kb, getState: () => g.state, clipboard: g.clipboard });
  assert.strictEqual(r.error, 'not-confirmed');
});

testAsync('trazar ruta: se detiene si el juego pierde el foco, y se puede cancelar', async () => {
  const g = fakeGame({ loseFocusAt: 2 });
  const r = await plot.plotRoute('Sol', 0, { keys: g.keys, binds: g.kb, getState: () => g.state, clipboard: g.clipboard });
  assert.strictEqual(r.error, 'focus-lost');
  const g2 = fakeGame(); let cancel = false;
  const r2 = await plot.plotRoute('Sol', 0, { keys: g2.keys, binds: g2.kb, getState: () => g2.state, clipboard: g2.clipboard, onStep: (t) => { if (t.startsWith('Buscando')) cancel = true; }, isCancelled: () => cancel });
  assert.strictEqual(r2.error, 'cancelled');
});

testAsync('trazar ruta: sin las teclas necesarias no envía nada', async () => {
  const g = fakeGame(); delete g.kb.CamZoomOut;
  const r = await plot.plotRoute('Sol', 0, { keys: g.keys, binds: g.kb, getState: () => g.state, clipboard: g.clipboard });
  assert.strictEqual(r.error, 'no-key'); assert.deepStrictEqual(r.missing, ['CamZoomOut']); assert.strictEqual(g.sent.length, 0);
});

test('atraque concedido: aviso en la cabecera visible desde cualquier sección', () => {
  const s = model.createState();
  model.applyEvent(s, ev('DockingGranted', { LandingPad: 25, StationName: 'Macgregor', StationType: 'Coriolis' }));
  assert.deepStrictEqual(derive.alerts(s)[0], { kind: 'dock', level: 'info', text: 'Atraque · plataforma 25' });
  model.applyEvent(s, ev('Docked', { StationName: 'Macgregor', StationType: 'Coriolis', StarSystem: 'S' }));
  assert.ok(!derive.alerts(s).some((a) => a.level === 'info'));
});

test('historial: recupera obras y última estación de Journals anteriores, sin ensuciar la sesión', () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const { Engine } = require('../../core/engine');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edb-hist-'));
  const L = (o) => JSON.stringify(o);
  fs.writeFileSync(path.join(dir, 'Journal.2026-11-20T100000.01.log'), [
    L({ timestamp: '2026-11-20T10:00:00Z', event: 'Docked', StationName: 'Obra X', StationType: 'SpaceConstructionDepot', StarSystem: 'S', MarketID: 9 }),
    L({ timestamp: '2026-11-20T10:01:00Z', event: 'ColonisationConstructionDepot', MarketID: 9, ConstructionProgress: 0.5, ResourcesRequired: [{ Name: '$steel_name;', Name_Localised: 'Steel', RequiredAmount: 100, ProvidedAmount: 40, Payment: 1 }] }),
    L({ timestamp: '2026-11-20T10:02:00Z', event: 'MarketSell', Type: 'gold', Count: 1, TotalSale: 1 }),
  ].join('\n'));
  fs.writeFileSync(path.join(dir, 'Journal.2026-11-23T100000.01.log'), L({ timestamp: '2026-11-23T10:00:00Z', event: 'Fileheader' }));
  const e = new Engine({ folder: dir });
  const n = e.loadHistory();
  assert.strictEqual(n, 3, 'la venta antigua cuenta para el coste de la bodega');
  assert.strictEqual(e.state.trade.session.sold, 0, 'pero no para la sesión');
  assert.strictEqual(e.state.colonisation.depots['9'].remaining, 60);
  assert.strictEqual(e.state.station.name, 'Obra X');
  assert.strictEqual(e.state.log.length, 0); assert.strictEqual(e.state.location.docked, false);
});

test('coordenadas: lee formatos pegados y calcula rumbo, distancia y giro', () => {
  const geo = require('../../core/geo');
  assert.deepStrictEqual(geo.parseCoords('12.345, -67.89'), { lat: 12.345, lon: -67.89 });
  assert.deepStrictEqual(geo.parseCoords('12,345 -67,89'), { lat: 12.345, lon: -67.89 });
  assert.deepStrictEqual(geo.parseCoords('Lat: -5.5 Lon: 120.25'), { lat: -5.5, lon: 120.25 });
  assert.strictEqual(geo.parseCoords('95, 10'), null);
  assert.strictEqual(geo.parseCoords('hola'), null);
  assert.strictEqual(Math.round(geo.bearing(0, 0, 0, 10)), 90); // al este
  assert.strictEqual(Math.round(geo.bearing(0, 0, 10, 0)), 0); // al norte
  const d = geo.distance(0, 0, 0, 1, 1000000); // 1° de longitud en un planeta de 1.000 km de radio
  assert.ok(Math.abs(d - 17453) < 2);
  assert.strictEqual(geo.relative(90, 350), 100); // giro a la derecha
  assert.strictEqual(geo.relative(10, 40), -30); // giro a la izquierda
  const n = geo.surfaceNav({ latitude: 0, longitude: 0, heading: 0, planetRadius: 1000000, bodyName: 'A 1' }, { lat: 0, lon: 1, body: 'A 1' });
  assert.strictEqual(Math.round(n.relative), 90); assert.strictEqual(n.sameBody, true);
  assert.strictEqual(geo.surfaceNav({ latitude: 0, longitude: 0, heading: 0, bodyName: 'B' }, { lat: 1, lon: 1, body: 'A 1' }).sameBody, false);
});

test('powerplay: corte semanal del jueves 07:00 UTC y sistema seguido con su ciclo anterior', () => {
  assert.strictEqual(new Date(derive.lastWeeklyCut(Date.parse('2026-11-23T13:00:00Z'))).toISOString(), '2026-11-19T07:00:00.000Z');
  assert.strictEqual(new Date(derive.lastWeeklyCut(Date.parse('2026-11-19T06:59:00Z'))).toISOString(), '2026-11-12T07:00:00.000Z');
  const s = model.createState();
  const jump = (at, progress, r, u) => ev('FSDJump', { timestamp: at, StarSystem: 'JN', PowerplayState: 'Fortified', ControllingPower: 'Li Yong-Rui', PowerplayStateControlProgress: progress, PowerplayStateReinforcement: r, PowerplayStateUndermining: u, JumpDist: 1, FuelUsed: 1 });
  model.applyEvent(s, jump('2026-11-15T10:00:00Z', 0.5, 90000, 10000));
  model.applyEvent(s, jump('2026-11-22T10:00:00Z', 0.6, 40000, 0));
  model.applyEvent(s, ev('FSDJump', { timestamp: '2026-11-22T11:00:00Z', StarSystem: 'Otro', JumpDist: 1, FuelUsed: 1 }));
  s.powerplay.tracked = 'JN';
  const p = derive.powerplayView(s, Date.parse('2026-11-23T13:00:00Z'));
  assert.strictEqual(p.system.name, 'JN'); assert.strictEqual(p.system.reinforcement, 40000);
  assert.strictEqual(p.system.previous.reinforcement, 90000); assert.strictEqual(p.system.stale, false);
  assert.strictEqual(p.system.nextState, 'Stronghold');
});

test('combustible: sin recolector avisa dónde te quedas corto; con recolector no', () => {
  const fuel = require('../../core/fuel');
  const s = model.createState();
  model.applyEvent(s, ev('Loadout', { Ship: 'smallcombat01_nx', FuelCapacity: { Main: 16, Reserve: 0.6 }, MaxJumpRange: 23, Modules: [{ Slot: 'FrameShiftDrive', Item: 'int_hyperdrive_overcharge_size4_class5' }] }));
  s.location.system = 'A';
  model.applyEvent(s, ev('FSDJump', { StarSystem: 'B', JumpDist: 22.302, FuelUsed: 3.189156 }));
  model.applyEvent(s, ev('FSDJump', { StarSystem: 'A', JumpDist: 13.768, FuelUsed: 0.983253 }));
  assert.strictEqual(s.ship.hasFuelScoop, false); assert.strictEqual(s.ship.fsdSize, 4);
  const m = fuel.fuelModel(s);
  assert.ok(Math.abs(m.k - 0.00244) < 0.0001, `k = ${m.k}`);
  s.status.fuelMain = 16;
  const R = [{ StarSystem: 'A', StarPos: [0, 0, 0] }];
  for (let i = 1; i <= 7; i += 1) R.push({ StarSystem: `S${i}`, StarPos: [22.2 * i, 0, 0] });
  model.applyNavRoute(s, { Route: R });
  const p = fuel.fuelPlan(s);
  assert.strictEqual(p.ok, false); assert.strictEqual(p.reachableSystem, 'S4'); assert.strictEqual(p.shortSystem, 'S5'); assert.strictEqual(p.fitsFullTank, false);
  assert.ok(derive.alerts(s).some((a) => /Combustible: solo 4 saltos/.test(a.text)));
  assert.strictEqual(derive.fuel(s).jumpsLeft, 4, 'saltos a alcance máximo, no con el último salto');
  s.ship.hasFuelScoop = true;
  assert.strictEqual(fuel.fuelPlan(s), null);
});

test('overlay de plantas: al salir de un planeta (LeaveBody) no manda aunque siga fijado; se limpia al acercarte, quitar el destino o saltar', () => {
  const s = model.createState();
  const dec = (raw) => model.applyStatus(s, raw, {});
  dec({ BodyName: 'X 1 d', Destination: { System: 5, Body: 31, Name: 'X 1 d' } });
  model.applyEvent(s, ev('LeaveBody', { Body: 'X 1 d', BodyID: 31 }));
  assert.deepStrictEqual(s.leftBody, { id: 31, name: 'X 1 d' });
  dec({ Destination: { System: 5, Body: 31, Name: 'X 1 d' } }); // el juego aún lo da como destino: sigue marcado como dejado
  assert.ok(s.leftBody);
  dec({}); // destino quitado
  assert.strictEqual(s.leftBody, null);
  model.applyEvent(s, ev('LeaveBody', { Body: 'X 1 d', BodyID: 31 }));
  model.applyEvent(s, ev('ApproachBody', { StarSystem: 'X', SystemAddress: 5, Body: 'X 1 d', BodyID: 31 }));
  assert.strictEqual(s.leftBody, null);
  model.applyEvent(s, ev('LeaveBody', { Body: 'X 1 d', BodyID: 31 }));
  model.applyEvent(s, ev('FSDJump', { StarSystem: 'Y', SystemAddress: 6, StarPos: [0, 0, 0] }));
  assert.strictEqual(s.leftBody, null);
});

test('gravedad del cuerpo: escaneo del Journal (m/s² -> g), cuerpo en aproximación e id64 para Spansh', () => {
  const s = model.createState();
  model.applyEvent(s, ev('ApproachBody', { StarSystem: 'X', SystemAddress: 2106387827043, Body: 'X 1 a', BodyID: 2 }));
  assert.deepStrictEqual(s.location.approach, { body: 'X 1 a', bodyId: 2, systemAddress: 2106387827043 });
  model.applyEvent(s, ev('Scan', { BodyName: 'X 1 a', BodyID: 2, SurfaceGravity: 0.686466, Radius: 1200000, Landable: true }));
  assert.ok(Math.abs(s.bodies['X 1 a'].gravity - 0.07) < 0.001);
  assert.strictEqual(require('../../core/spansh').bodyId64(2106387827043, 2), '72059700425754979');
  model.applyEvent(s, ev('LeaveBody', { Body: 'X 1 a' }));
  assert.strictEqual(s.location.approach, null);
  model.applyEvent(s, ev('FSDJump', { StarSystem: 'Y', SystemAddress: 5, StarPos: [0, 0, 0] }));
  assert.deepStrictEqual(s.bodies, {});
});

test('destino en superficie: completa el cuerpo al llegar si se fijó sin él', () => {
  const geo = require('../../core/geo');
  const t = { lat: -45.7, lon: 94.6, body: null };
  assert.strictEqual(geo.adoptBody(t, { status: { bodyName: null }, location: { approach: null } }), null);
  assert.strictEqual(geo.adoptBody(t, { status: { bodyName: 'X 1 a' }, location: {} }).body, 'X 1 a');
  assert.strictEqual(geo.adoptBody(t, { status: {}, location: { approach: { body: 'X 2' } } }).body, 'X 2');
  assert.strictEqual(geo.adoptBody({ ...t, body: 'Y' }, { status: { bodyName: 'X 1 a' }, location: {} }), null); // no cambia uno ya puesto
});

test('mercancías: nombre en inglés para Spansh desde el símbolo interno (juego en otro idioma)', () => {
  const { englishName } = require('../../core/commodities');
  assert.strictEqual(englishName('$steel_name;'), 'Steel');
  assert.strictEqual(englishName('cmmcomposite'), 'CMM Composite');
  assert.strictEqual(englishName('$LiquidOxygen_name;'), 'Liquid oxygen');
  assert.strictEqual(englishName('Acero'), null);
});

test('órbita planetaria: señales, géneros, muestras, anillos, modo y portanaves bastión', () => {
  const s = model.createState();
  model.applyEvent(s, ev('Scan', { BodyName: 'X 1', BodyID: 5, PlanetClass: 'Rocky body', SurfaceGravity: 0.98, Landable: true, Rings: [{ Name: 'X 1 A Ring' }] }));
  model.applyEvent(s, ev('SAASignalsFound', { BodyName: 'X 1', BodyID: 5, Signals: [{ Type: '$SAA_SignalType_Biological;', Type_Localised: 'Biológicas', Count: 3 }, { Type: '$SAA_SignalType_Geological;', Count: 2 }], Genuses: [{ Genus: '$Codex_Ent_Stratum_Genus_Name;', Genus_Localised: 'Stratum' }] }));
  model.applyEvent(s, ev('SAASignalsFound', { BodyName: 'X 1 A Ring', BodyID: 6, Signals: [{ Type: 'Platinum', Type_Localised: 'Platino', Count: 2 }] }));
  model.applyEvent(s, ev('ScanOrganic', { ScanType: 'Analyse', Genus: '$Codex_Ent_Stratum_Genus_Name;', Genus_Localised: 'Stratum', Species_Localised: 'Stratum Tectonicas', Body: 5, SystemAddress: 1 }));
  const b = s.bodies['X 1'];
  assert.deepStrictEqual(b.signals.map((x) => [x.key, x.count]), [['biological', 3], ['geological', 2]]);
  assert.strictEqual(b.genuses[0].name, 'Stratum');
  assert.deepStrictEqual(b.rings, ['X 1 A Ring']);
  assert.strictEqual(s.bodies['X 1 A Ring'].signals[0].name, 'Platino');
  assert.strictEqual(s.bio[5]['$Codex_Ent_Stratum_Genus_Name;'].step, 3);
  // modo: con coordenadas en Status.json, la sección es Órbita planetaria
  s.status.flags = { hasLatLong: true };
  assert.strictEqual(derive.flightMode(s).section, 'orbita');
  s.status.flags = { isSupercruise: true };
  assert.strictEqual(derive.flightMode(s).section, 'vuelo');
  // portanaves bastión de Powerplay (Spansh los da como Planetary Outpost)
  const sp = require('../../core/spansh');
  assert.strictEqual(sp.stationKind('Planetary Outpost', 'Stronghold Carrier').label, 'Portanaves bastión');
  assert.strictEqual(sp.stationKind('Planetary Outpost', 'Foo').label, 'Puesto planetario');
});

test('minería: sesión del plugin, zona, guía de taladros, sitios y minería con la nave', () => {
  const m = require('../../core/mining');
  const R = 1480000; const lat0 = -45.7; const lon0 = 94.65;
  const north = (dm) => lat0 + (dm / R) * (180 / Math.PI);
  // sesión del plugin
  const live = { saved_at: 1000, session: { body: 'X 1 a', start_t: 0, site_signal: null, srv_type: 'mev_rhino' }, summary: { rigs: 3, collections: 9, tonnes: 99, tonnes_by_type: { thorium: 99 }, type_names: { thorium: 'Torio' }, duration_s: 3600, rig_list: [{ lat: lat0, lon: lon0, type: 'thorium' }] } };
  const v = m.liveView(live, 1030);
  assert.strictEqual(v.perHour, 99); assert.strictEqual(v.byType[0].name, 'Torio'); assert.strictEqual(v.ageS, 30); assert.strictEqual(v.rigList.length, 1);
  // zona: el ancla más cercana del mismo cuerpo, hasta 10 km
  const anchors = { 'X 1 a|3': [lat0, lon0, 0, 't'], 'X 1 a|5': [north(20000), lon0, 0, 't'], 'Y|1': [lat0, lon0, 0, 't'] };
  assert.strictEqual(m.zoneAt(anchors, 'X 1 a', north(500), lon0, R), 3);
  assert.strictEqual(m.zoneAt(anchors, 'X 1 a', north(40000), lon0, R), null);
  // guía: a 60 m del taladro no se puede; a 80 m sí
  const rigs = [{ lat: lat0, lon: lon0 }];
  const g1 = m.rigGuide(rigs, { lat: north(60), lon: lon0, heading: 0 }, R, 75);
  assert.ok(!g1.ok && Math.round(g1.nearest.dist) === 60 && Math.round(g1.missing) === 15 && Math.abs(g1.nearest.rel) > 165);
  assert.ok(m.rigGuide(rigs, { lat: north(80), lon: lon0 }, R, 75).ok);
  // sitios ordenados por distancia; agotados marcados
  const sv = m.sitesView([{ lat: north(900), lon: lon0, mineral: 'B' }, { lat: north(100), lon: lon0, mineral: 'A', depleted: true }], { lat: lat0, lon: lon0, heading: 0 }, R);
  assert.deepStrictEqual(sv.map((x) => x.mineral), ['A', 'B']); assert.strictEqual(sv[0].usable, false);
  // nave: prospección, drones, refinado; se reinicia al despegar
  const s = model.createState();
  model.applyEvent(s, ev('LaunchDrone', { Type: 'Prospector' }));
  model.applyEvent(s, ev('ProspectedAsteroid', { Materials: [{ Name: 'Platinum', Name_Localised: 'Platino', Proportion: 31.2 }], Content: '$AsteroidMaterialContent_High;', MotherlodeMaterial: 'Monazite' }));
  model.applyEvent(s, ev('MiningRefined', { Type: '$platinum_name;', Type_Localised: 'Platino' }));
  assert.strictEqual(s.mining.prospects[0].content, 'Alto'); assert.strictEqual(s.mining.motherlodes, 1);
  assert.strictEqual(s.mining.refined.platinum.tonnes, 1); assert.strictEqual(s.mining.drones.prospector, 1);
  model.applyEvent(s, ev('Undocked', { StationName: 'X' }));
  assert.deepStrictEqual(s.mining.refined, {});
  // en el Rhino la sección es Minería
  model.applyEvent(s, ev('LaunchSRV', { SRVType: 'mev_rhino' }));
  s.status.flags = { isInSRV: true };
  assert.strictEqual(derive.flightMode(s).section, 'mineria');
});

test('a pie: equipo actual, mejoras de grado, taquilla y estado en Status.json', () => {
  const s = model.createState();
  model.applyEvent(s, ev('SuitLoadout', { SuitID: 1, SuitName: 'tacticalsuit_class3', SuitName_Localised: '$TacticalSuit_Class1_Name;', SuitMods: ['suit_nightvision'], LoadoutID: 9, LoadoutName: 'Combate',
    Modules: [{ SlotName: 'SecondaryWeapon', SuitModuleID: 22, ModuleName: 'wpn_s_pistol_plasma_charged', ModuleName_Localised: 'Manticore Tormentor', Class: 3, WeaponMods: [] },
      { SlotName: 'PrimaryWeapon1', SuitModuleID: 21, ModuleName: 'wpn_m_shotgun_plasma_doublebarrel', ModuleName_Localised: 'Manticore Intimidator', Class: 4, WeaponMods: ['weapon_range'] }] }));
  const l = s.onfoot.loadouts[s.onfoot.loadout];
  assert.strictEqual(l.suit.name, 'Dominator'); assert.strictEqual(l.suit.grade, 3);
  assert.deepStrictEqual(l.weapons.map((w) => w.slot), ['PrimaryWeapon1', 'SecondaryWeapon']);
  model.applyEvent(s, ev('UpgradeSuit', { Name: 'tacticalsuit_class3', SuitID: 1, Class: 4 }));
  model.applyEvent(s, ev('UpgradeWeapon', { Name: 'wpn_s_pistol_plasma_charged', SuitModuleID: 22, Class: 4 }));
  assert.strictEqual(s.onfoot.loadouts[9].suit.grade, 4); assert.strictEqual(s.onfoot.loadouts[9].weapons[1].grade, 4);
  model.applyLocker(s, { timestamp: 't', Items: [{ Name: 'gmeds', Name_Localised: 'G-Meds', Count: 3 }, { Name: 'gmeds', Name_Localised: 'G-Meds', Count: 2, MissionID: 7 }], Components: [{ Name: 'graphene', Count: 5 }], Consumables: [], Data: [] }, 'locker');
  assert.deepStrictEqual(s.onfoot.locker.items[0], { key: 'gmeds', name: 'G-Meds', count: 5, mission: 2 });
  assert.strictEqual(s.onfoot.locker.components[0].name, 'Graphene');
  model.applyStatus(s, { Flags: 0, Flags2: 1, Oxygen: 0.8, Health: 1, Temperature: 250 }, { flags: {} });
  assert.strictEqual(s.status.oxygen, 0.8); assert.strictEqual(s.status.temperature, 250);
});

test('a pie: materiales para subir de grado (trajes por modelo, armas por fabricante)', () => {
  const o = require('../../core/odyssey');
  const locker = { items: [{ key: 'suitschematic', count: 3, mission: 0 }, { key: 'weaponschematic', count: 9, mission: 4 }], components: [{ key: 'aerogel', count: 20, mission: 0 }], data: [] };
  const u = o.nextUpgrade('suit', 'explorationsuit_class2', 2, locker);
  assert.strictEqual(u.to, 3); assert.strictEqual(u.credits, 2250000);
  assert.deepStrictEqual(u.materials.map((m) => [m.key, m.need, m.have]), [['suitschematic', 2, 3], ['healthmonitor', 2, 0], ['manufacturinginstructions', 2, 0], ['aerogel', 5, 20], ['graphene', 5, 0]]);
  assert.strictEqual(u.missing, 9); assert.strictEqual(u.ready, false);
  // los objetos de misión no cuentan
  const w = o.nextUpgrade('weapon', 'wpn_m_sniper_plasma_charged', 4, locker);
  assert.strictEqual(w.materials[0].have, 5); assert.deepStrictEqual(w.materials.map((m) => m.key), ['weaponschematic', 'ionisedgas', 'manufacturinginstructions', 'chemicalsuperbase', 'microelectrode']);
  assert.strictEqual(o.weaponMaker('wpn_m_assaultrifle_laser_fauto'), 'takada');
  assert.strictEqual(o.nextUpgrade('suit', 'tacticalsuit_class5', 5, locker), null);
  // Maverick G1 → G5 (comprobado en Odyssey Materials Helper): 12 de cada común y 28 de Carbon Fibre Plating y Graphene
  const tot = {};
  for (let g = 1; g < 5; g++) for (const m of o.nextUpgrade('suit', 'utilitysuit_class1', g, locker).materials) tot[m.key] = (tot[m.key] || 0) + m.need;
  assert.deepStrictEqual(tot, { suitschematic: 12, healthmonitor: 12, manufacturinginstructions: 12, carbonfibreplating: 28, graphene: 28 });
  // armas G1 → G5 (comprobado en Odyssey Materials Helper con las 11 armas): 12 de cada común y 28 de cada propio
  const sum = (key) => { const t = {}; for (let g = 1; g < 5; g++) for (const m of o.nextUpgrade('weapon', key, g, locker).materials) t[m.key] = (t[m.key] || 0) + m.need; return t; };
  for (const k of ['wpn_m_assaultrifle_kinetic_fauto', 'wpn_m_submachinegun_kinetic_fauto', 'wpn_s_pistol_kinetic_sauto', 'wpn_m_launcher_rocket_sauto'])
    assert.deepStrictEqual(sum(k), { weaponschematic: 12, compressionliquefiedgas: 12, manufacturinginstructions: 12, tungstencarbide: 28, weaponcomponent: 28 }, k);
  for (const k of ['wpn_m_sniper_plasma_charged', 'wpn_m_shotgun_plasma_doublebarrel', 'wpn_m_assaultrifle_plasma_fauto', 'wpn_s_pistol_plasma_charged'])
    assert.deepStrictEqual(sum(k), { weaponschematic: 12, ionisedgas: 12, manufacturinginstructions: 12, chemicalsuperbase: 28, microelectrode: 28 }, k);
  for (const k of ['wpn_m_assaultrifle_laser_fauto', 'wpn_m_submachinegun_laser_fauto', 'wpn_s_pistol_laser_sauto'])
    assert.deepStrictEqual(sum(k), { weaponschematic: 12, ionisedgas: 12, manufacturinginstructions: 12, microelectrode: 28, opticalfibre: 28 }, k);
});

test('a pie: mejoras de ingeniero (materiales por tipo de arma, ranuras, acceso a ingenieros)', () => {
  const m = require('../../core/odymods');
  assert.strictEqual(m.MODS.filter((x) => x.kind === 'suit').length, 14);
  assert.strictEqual(m.MODS.filter((x) => x.kind === 'weapon').length, 11);
  assert.strictEqual(m.ENGINEERS.length, 13);
  // cada mejora la monta al menos un ingeniero, y cada variante tiene materiales
  for (const x of m.MODS) {
    assert.ok(m.ENGINEERS.some((e) => e[x.kind].includes(x.id)), x.id);
    if (x.variants) assert.deepStrictEqual(Object.keys(x.variants).sort(), ['kinetic', 'laser', 'plasma'], x.id);
  }
  const locker = { items: [], components: [{ key: 'weaponcomponent', count: 5, mission: 0 }, { key: 'metalcoil', count: 25, mission: 0 }, { key: 'rdx', count: 40, mission: 0 }], data: [{ key: 'ballisticsdata', count: 16, mission: 0 }, { key: 'topographicalsurveys', count: 14, mission: 0 }] };
  const ranks = { 'Domino Green': { progress: 'Unlocked' }, 'Wellington Beck': { progress: 'Invited' }, 'Rosa Dayette': { progress: 'Known' } };
  // Karma AR-50 en G3 con una mejora: 2 ranuras, 1 libre; Greater Range usa la variante cinética
  const r = m.modsFor('weapon', { key: 'wpn_m_assaultrifle_kinetic_fauto', grade: 3, mods: ['weapon_stability'] }, locker, ranks);
  assert.deepStrictEqual([r.type, r.slots, r.used, r.free], ['kinetic', 2, 1, 1]);
  const range = r.list.find((x) => x.id === 'weapon_range');
  assert.strictEqual(range.en, 'Greater Range (Kinetic)');
  assert.deepStrictEqual(range.materials.map((x) => [x.key, x.need]), [['weaponcomponent', 5], ['metalcoil', 10], ['rdx', 10], ['ballisticsdata', 10], ['topographicalsurveys', 10]]);
  assert.strictEqual(range.ready, true);
  // «Invited» ya da acceso en Odyssey; los de Colonia van detrás
  assert.deepStrictEqual(range.engineers.map((e) => [e.name, e.access]), [['Domino Green', 'yes'], ['Wellington Beck', 'yes'], ['Rosa Dayette', 'known']]);
  assert.strictEqual(r.list.find((x) => x.id === 'weapon_stability').installed, true);
  // Takada (láser) y Manticore (plasma) cogen su variante
  assert.strictEqual(m.modsFor('weapon', { key: 'wpn_s_pistol_laser_sauto', grade: 1, mods: [] }, null, {}).list.find((x) => x.id === 'weapon_range').materials[0].key, 'circuitboard');
  assert.strictEqual(m.modsFor('weapon', { key: 'wpn_m_shotgun_plasma_doublebarrel', grade: 5, mods: [] }, null, {}).list.find((x) => x.id === 'weapon_range').materials[0].key, 'electricalfuse');
  // traje en G1: sin ranuras
  assert.strictEqual(m.modsFor('suit', { key: 'utilitysuit_class1', grade: 1, mods: [] }, null, {}).slots, 0);
});

test('ingenieros de nave: 25, módulos conocidos, filtro por módulo y estado del diario', () => {
  const se = require('../../core/shipengineers');
  assert.strictEqual(se.ENGINEERS.length, 25);
  for (const e of se.ENGINEERS) for (const [m, g] of e.mods) { assert.ok(se.MODULES[m], m); assert.ok(g >= 1 && g <= 5); }
  const ranks = { 'Elvira Martuuk': { progress: 'Unlocked', rank: 5 }, 'Chloe Sedesi': { progress: 'Invited' }, 'Mel Brandon': { progress: 'Known' } };
  const fsd = se.shipList(ranks, 'Frame Shift Drive');
  assert.deepStrictEqual(fsd.map((e) => [e.name, e.grade, e.status]).slice(0, 3), [['Elvira Martuuk', 5, 'unlocked'], ['Mel Brandon', 5, 'known'], ['Felicity Farseer', 5, 'none']]);
  assert.strictEqual(fsd.find((e) => e.name === 'Chloe Sedesi').status, 'invited');
  assert.strictEqual(se.slug("Tod 'The Blaster' McQuinn"), 'tod-the-blaster-mcquinn');
  assert.deepStrictEqual(Object.keys(se.moduleIndex()).sort(), ['C', 'H', 'O', 'U']);
});

test('recetas de nave: materiales por grado, tope del ingeniero y materiales del diario', () => {
  const b = require('../../core/shipblueprints');
  const se = require('../../core/shipengineers');
  // todo material de una receta tiene nombre; los módulos de los ingenieros con recetas existen
  for (const bp of Object.values(b.BLUEPRINTS)) for (const g of Object.values(bp.g)) for (const [k] of g) assert.ok(b.MATS[k], k);
  for (const sp of Object.values(b.SPECIALS)) for (const [k] of sp.m) assert.ok(b.MATS[k], k);
  for (const m of Object.keys(b.MODULE_RECIPES)) if (m !== 'Kill Warrant Scanner') assert.ok(se.MODULES[m], m); // el Kill Warrant Scanner se quitó en 4.5 (ya no está en shipengineers.js)
  // FSD de mayor alcance, G1 a G3 (tope de Professor Palin)
  const r = b.recipesFor('Frame Shift Drive', 3, { disruptedwakeechoes: 2, chemicalprocessors: 1 });
  const lr = r.blueprints.find((x) => x.id === 'FSD_LongRange');
  assert.deepStrictEqual(lr.grades.map((g) => g.grade), [1, 2, 3]);
  assert.deepStrictEqual(lr.grades[0].materials.map((m) => [m.key, m.need, m.ok]), [['disruptedwakeechoes', 1, true]]);
  assert.strictEqual(lr.grades[1].ready, true);
  assert.ok(r.specials.some((x) => x.name === 'Mass Manager'));
  // recetas de Inara: todos los módulos de los ingenieros tienen receta; Merc Coin no cuenta como falta
  for (const m of Object.keys(se.MODULES)) assert.ok(b.MODULE_RECIPES[m], 'sin receta: ' + m);
  const ml = b.recipesFor('Mining Laser', 5, { sulphur: 1, heatdispersionplate: 1, consumerfirmware: 1 }).blueprints[0];
  assert.deepStrictEqual([ml.name, ml.merc, ml.grades.map((g) => g.grade)], ['Long range', true, [2, 3, 4, 5]]);
  assert.strictEqual(ml.grades[0].ready, true);
  assert.deepStrictEqual(b.recipesFor('Guardian Gauss Cannon', 1, {}).blueprints[0].grades[0].materials.map((m) => [m.name, m.need]), [['Hardened Surface Fragments', 2], ['Caustic Crystal', 1]]);
  // materiales del diario: total al arrancar y cambios
  const model = require('../../core/model');
  const s = model.createState();
  model.applyEvent(s, { event: 'Materials', Raw: [{ Name: 'iron', Count: 10 }], Manufactured: [{ Name: 'ChemicalProcessors', Count: 3 }], Encoded: [] });
  model.applyEvent(s, { event: 'MaterialCollected', Category: 'Raw', Name: 'iron', Count: 3 });
  model.applyEvent(s, { event: 'EngineerCraft', Engineer: 'Felicity Farseer', BlueprintName: 'FSD_LongRange', Level: 2, Ingredients: [{ Name: 'chemicalprocessors', Count: 1 }] });
  model.applyEvent(s, { event: 'MaterialTrade', Paid: { Material: 'iron', Quantity: 6 }, Received: { Material: 'nickel', Quantity: 2 } });
  assert.deepStrictEqual(s.materials, { iron: 7, chemicalprocessors: 2, nickel: 2 });
});

test('colonización: costes de referencia por tipo de construcción (SrvSurvey)', () => {
  const cc = require('../../core/colcosts');
  const l = cc.costList();
  assert.strictEqual(l.length, 55);
  for (const b of l) { assert.ok(b.cargo.length > 0, b.en); assert.notStrictEqual(b.name, '', b.en); assert.ok(['orbital', 'surface'].includes(b.location), b.en); }
  const cor = l.find((b) => b.en === 'Coriolis Starport');
  assert.deepStrictEqual([cor.name, cor.tier, cor.cargo[0].name, cor.cargo[0].t], ['Puerto estelar Coriolis', 2, 'Steel', 14076]);
  assert.strictEqual(cor.total, cor.cargo.reduce((a, x) => a + x.t, 0));
  assert.strictEqual(cc.esName('Bio Settlement - Large'), 'Asentamiento biológico grande');
  assert.strictEqual(cc.tripsFor(53723, 1148), 47);
});

test('equipo: naves y módulos (coriolis + EDCD) y módulos montados del Loadout', () => {
  const d = require('../../core/data/shipdata.json');
  assert.ok(Object.keys(d.ships).length >= 49);
  assert.strictEqual(d.ships.anaconda.spec.class, 3);
  assert.deepStrictEqual(d.ships.anaconda.slots.standard, [8, 7, 6, 5, 8, 8, 5]);
  const fsd = d.modules.int_hyperdrive_size5_class5;
  assert.deepStrictEqual([fsd.n, fsd.cl, fsd.r, fsd.c], ['Frame Shift Drive', 5, 'A', 'standard']);
  assert.ok(fsd.s.optmass > 0);
  const model = require('../../core/model');
  const s = model.createState();
  model.applyEvent(s, { event: 'Loadout', Ship: 'anaconda', ShipName: 'Prueba', HullValue: 100, ModulesValue: 50, Modules: [
    { Slot: 'FrameShiftDrive', Item: 'Int_Hyperdrive_Size5_Class5', On: true, Engineering: { BlueprintName: 'FSD_LongRange', Level: 5, ExperimentalEffect: 'special_fsd_heavy' } },
    { Slot: 'PaintJob', Item: 'paintjob_anaconda_default' },
  ] });
  assert.strictEqual(s.ship.modules.length, 1);
  assert.deepStrictEqual([s.ship.modules[0].item, s.ship.modules[0].eng.bp, s.ship.modules[0].eng.level, s.ship.modules[0].eng.exp], ['int_hyperdrive_size5_class5', 'FSD_LongRange', 5, 'special_fsd_heavy']);
  assert.deepStrictEqual(s.ship.shipValue, { hull: 100, modules: 50 });
});

test('plataformas: mapa de puertos estelares (línea, profundidad, tamaño) y comprobadas para la Dodec', () => {
  const pads = require('../../core/pads');
  // comprobadas en el juego (Coriolis): 9 a las 8, 25 a las 12, 27 a la 1
  assert.strictEqual(pads.padHour('Coriolis', 9), 8);
  assert.strictEqual(pads.padHour('Coriolis', 25), 0);
  assert.strictEqual(pads.padHour('Coriolis', 27), 1);
  assert.deepStrictEqual(pads.padInfo('Coriolis', 29), { hour: 1, depth: 3, size: 'M', source: 'mapa' });
  // mapa de GrenadianAngel: 9 L, 18 M, 18 S; la 2 es L en la segunda fila; la 3, pequeña en el anillo interior
  const sizes = Object.keys(pads.STARPORT).map((n) => pads.padInfo('Coriolis', n).size);
  assert.deepStrictEqual(['L', 'M', 'S'].map((z) => sizes.filter((x) => x === z).length), [9, 18, 18]);
  assert.deepStrictEqual(pads.padInfo('Coriolis', 2), { hour: 6, depth: 1, size: 'L', source: 'mapa' });
  assert.deepStrictEqual(pads.padInfo('Ocellus', 3), { hour: 6, depth: 3, size: 'S', source: 'mapa' });
  assert.deepStrictEqual(pads.padInfo('Orbis', 40), { hour: 4, depth: 3, size: 'L', source: 'mapa' });
  assert.strictEqual(pads.padInfo('Orbis', 1).hour, 6); // la 1, bajo la ranura
  assert.deepStrictEqual(pads.padInfo('AsteroidBase', 2), { hour: 6, depth: 0, size: 'L', source: 'mapa' }); // Bogdanov's Folly: la 2 a las 6
  assert.strictEqual(pads.padInfo('AsteroidBase', 24).hour, 0);
  assert.strictEqual(pads.padInfo('AsteroidBase', 37).hour, 3);
  assert.strictEqual(pads.padInfo('AsteroidBase', 19), null); // solo hay 18 plataformas
  const ast = Object.values(pads.ASTEROID).map((p) => 'SML'[p[2] - 1]).join('');
  assert.deepStrictEqual([ast.split('S').length - 1, ast.split('M').length - 1, ast.split('L').length - 1], [4, 8, 6]);
  assert.strictEqual(pads.padInfo('Bernal', 24).hour, 0); // la 24, encima
  assert.strictEqual(pads.padHour('Dodec', 32), 8);
  // Dodec: hora del mapa de puertos estelares, sin profundidad ni tamaño (Cleopatra Vista, 2026-12-04)
  assert.deepStrictEqual(pads.padInfo('Dodec', 2), { hour: 6, depth: null, size: null, source: 'mapa' });
  assert.strictEqual(pads.padHour('Dodec', 24), 0);
  assert.strictEqual(pads.padHour('Dodec', 40), 4);
  assert.strictEqual(pads.padInfo('Dodec', 5).source, 'mapa');
  assert.strictEqual(pads.padInfo('Dodec', 46).source, 'regla');
  assert.strictEqual(pads.padHour('Orbis', 0), null);
});

test('colonización: material a bordo cruzado con la obra, viajes con la bodega y entregas de la sesión', () => {
  const s = model.createState();
  model.applyEvent(s, ev('Loadout', { Ship: 'panthermkii', CargoCapacity: 1000, FuelCapacity: { Main: 128 } }));
  model.applyEvent(s, ev('Docked', { StationName: 'Orbital Construction Site: X', StationType: 'SpaceConstructionDepot', StarSystem: 'S', MarketID: 7 }));
  model.applyEvent(s, ev('ColonisationConstructionDepot', { MarketID: 7, ConstructionProgress: 0.1, ResourcesRequired: [
    { Name: '$CMMComposite_name;', Name_Localised: 'CMM Composite', RequiredAmount: 2500, ProvidedAmount: 0, Payment: 1 },
    { Name: '$water_name;', Name_Localised: 'Water', RequiredAmount: 100, ProvidedAmount: 100, Payment: 1 }] }));
  model.applyCargo(s, { Count: 800, Inventory: [{ Name: 'cmmcomposite', Name_Localised: 'CMM Composite', Count: 600 }, { Name: 'gold', Count: 200 }] });
  model.applyEvent(s, ev('ColonisationContribution', { MarketID: 7, Contributions: [{ Name: '$CMMComposite_name;', Name_Localised: 'CMM Composite', Amount: 400 }] }));
  const c = derive.colonisationView(s);
  const d = c.depots[0];
  assert.strictEqual(d.type, 'SpaceConstructionDepot');
  assert.strictEqual(d.trips, 3); // 2500 t / 1000 t
  assert.strictEqual(d.resources[0].key, 'cmmcomposite'); assert.strictEqual(d.resources[0].aboard, 600);
  assert.strictEqual(d.resources[1].remaining, 0); assert.strictEqual(d.done, 1);
  assert.deepStrictEqual(c.cargo.map((i) => i.useful), [true, false]);
  assert.strictEqual(c.contributions[0].total, 400); assert.strictEqual(s.session.deliveredToConstruction, 400);
  assert.strictEqual(derive.flightMode(s).section, 'colonizacion', 'atracado en una obra -> Colonización');
});

test('Spansh: tipo de estación, icono y plataforma (las obras siempre L)', () => {
  const sp = require('../../core/spansh');
  assert.strictEqual(sp.stationKind('Coriolis Starport').icon, 'coriolis');
  assert.strictEqual(sp.stationKind('Planetary Construction Depot').label, 'Construcción en superficie');
  assert.strictEqual(sp.padSize({ type: 'Space Construction Depot', has_large_pad: false }), 'L');
  assert.strictEqual(sp.padSize({ type: 'Outpost', medium_pads: 2, has_large_pad: false }), 'M');
  const n = sp.normalise({ name: 'X', bodies: [{ is_main_star: true, subtype: 'K (Yellow-Orange) Star' }], stations: [{ name: 'A', distance_to_arrival: 5 }, { name: 'B', type: 'Orbis Starport', distance_to_arrival: 9, has_large_pad: true, has_market: true }] });
  assert.strictEqual(n.starClass, 'K');
  assert.deepStrictEqual(n.stations.map((x) => x.name), ['B'], 'sin tipo ni mercado se descarta');
});

test('combate: objetivo, zona de conflicto, bonos por cobrar, masacres y salto a Combate', () => {
  const s = model.createState();
  const T = (sec) => `2026-11-24T10:00:${String(sec).padStart(2, '0')}Z`;
  model.applyEvent(s, ev('LoadGame', { timestamp: T(0), Commander: 'Adder' }));
  model.applyEvent(s, ev('MissionAccepted', { timestamp: T(1), Name: 'Mission_Massacre_Conflict_CivilWar', Faction: 'A', TargetFaction: 'Z', KillCount: 2, Reward: 1000, MissionID: 1, Expiry: '2099-01-01T00:00:00Z' }));
  model.applyEvent(s, ev('MissionAccepted', { timestamp: T(2), Name: 'Mission_Massacre_Conflict_CivilWar', Faction: 'A', TargetFaction: 'Z', KillCount: 3, Reward: 2000, MissionID: 2, Expiry: '2099-01-01T00:00:00Z' }));
  model.applyEvent(s, ev('MissionAccepted', { timestamp: T(3), Name: 'Mission_Massacre_Conflict_CivilWar', Faction: 'B', TargetFaction: 'Z', KillCount: 2, Reward: 500, MissionID: 3, Expiry: '2099-01-01T00:00:00Z' }));
  model.applyEvent(s, ev('SupercruiseDestinationDrop', { timestamp: T(4), Type: '$Warzone_PointRace_High:#index=1;', Type_Localised: 'Conflict Zone [High Intensity]' }));
  model.applyEvent(s, ev('ShipTargeted', { timestamp: T(5), TargetLocked: true, Ship: 'vulture', ScanStage: 3, PilotName_Localised: 'Fuerzas', PilotRank: 'Master', ShieldHealth: 40, HullHealth: 90, Faction: 'Z', LegalStatus: 'Enemy' }));
  let v = combat.view(s, Date.parse(T(6)));
  assert.strictEqual(v.target.ship, 'Vulture'); assert.strictEqual(v.target.rank, 'Maestro'); assert.strictEqual(v.target.hostile, true);
  assert.strictEqual(v.zone.intensity, 'Alta');
  for (let i = 0; i < 3; i++) model.applyEvent(s, ev('FactionKillBond', { timestamp: T(10 + i), Reward: 100, AwardingFaction: 'Yo', VictimFaction: 'Z' }));
  model.applyEvent(s, ev('Bounty', { timestamp: T(20), Rewards: [{ Faction: 'Policía', Reward: 50 }], TotalReward: 50, Target: 'cobramkiv', VictimFaction: 'Piratas' }));
  v = combat.view(s, Date.parse(T(21)));
  assert.strictEqual(v.zone.side, 'Yo'); assert.strictEqual(v.zone.bonds, 3);
  assert.strictEqual(v.kills[1].ship, 'Vulture', 'la baja por bono toma la nave del último objetivo');
  assert.strictEqual(v.bondsTotal, 300); assert.strictEqual(v.bountiesTotal, 50);
  // A: la misión 1 (2 bajas) se completa y la tercera baja pasa a la 2; B recibe las mismas bajas a la vez
  assert.deepStrictEqual(v.massacre.map((m) => [m.id, m.kills, m.done]), [[1, 2, true], [2, 1, false], [3, 2, true]]);
  assert.strictEqual(v.stacks[0].left, 2);
  assert.strictEqual(derive.flightMode(s).section, 'combate', 'en zona de conflicto -> Combate');
  model.applyEvent(s, ev('RedeemVoucher', { timestamp: T(30), Type: 'CombatBond', Faction: 'Yo', Amount: 300 }));
  model.applyEvent(s, ev('SupercruiseEntry', { timestamp: T(31) }));
  v = combat.view(s, Date.parse(T(32)));
  assert.strictEqual(v.bondsTotal, 0); assert.strictEqual(v.zone, null); assert.strictEqual(v.target, null);
  model.applyEvent(s, ev('Died', { timestamp: T(40) }));
  assert.strictEqual(combat.view(s).bountiesTotal, 0, 'al morir se pierden las recompensas');
  model.applyEvent(s, ev('FSDJump', { timestamp: T(50), StarSystem: 'X', Conflicts: [{ WarType: 'civilwar', Status: 'active', Faction1: { Name: 'A', Stake: 'Base', WonDays: 2 }, Faction2: { Name: 'Z', Stake: '', WonDays: 1 } }] }));
  assert.strictEqual(combat.view(s).conflicts[0].type, 'Guerra civil');
});

test('builds: ranuras de la nave, exportar/importar (EDSY, Coriolis, SLEF) y lista de deseos', () => {
  const B = require('../../core/builds');
  const slots = B.slotsFor('lakonminer').map((x) => x.slot);
  assert.ok(slots.includes('LargeMiningHardpoint1') && slots.includes('MediumHardpoint3') && slots.includes('LimpetController01') && slots.includes('FighterBay01') && slots.includes('Slot10_Size1'));
  const pan = B.slotsFor('panthermkii').map((x) => x.slot);
  assert.ok(pan.includes('Cargo01') && pan.includes('Cargo02') && pan.includes('Slot02_Size7'));
  const mine = [{ slot: 'Armour', item: 'lakonminer_armour_grade1' }, { slot: 'MediumMiningHardpoint1', item: 'hpt_mining_seismchrgwarhd_fixed_medium' }, { slot: 'Slot06_Size4', item: 'int_shieldgenerator_size4_class5', eng: { bp: 'ShieldGenerator_Optimised', level: 5 } }, { slot: 'TinyHardpoint2', item: 'hpt_plasmapointdefence_turret_tiny' }];
  const lay = B.layout('lakonminer', mine);
  assert.strictEqual(lay.hard.find((x) => x.slot === 'LargeMiningHardpoint1').module, null, 'ranura vacía');
  const L = { event: 'Loadout', Ship: 'LakonMiner', ShipName: 'Ideal', Modules: [
    { Slot: 'Armour', Item: 'LakonMiner_Armour_Grade1' }, { Slot: 'MediumMiningHardpoint1', Item: 'hpt_mining_seismchrgwarhd_fixed_medium' },
    { Slot: 'LargeMiningHardpoint1', Item: 'hpt_miningtoolv2_fixed_large' }, { Slot: 'Slot06_Size4', Item: 'int_shieldgenerator_size4_class5_strong' },
    { Slot: 'PaintJob', Item: 'paintjob_x' }] };
  for (const kind of ['edsy', 'coriolis']) {
    const url = B.exportUrl(kind, L);
    assert.ok(url.startsWith(kind === 'edsy' ? 'https://edsy.org/#/I=' : 'https://coriolis.io/import?data='));
    const b = B.parse(url);
    assert.strictEqual(b.ship, 'lakonminer'); assert.strictEqual(b.modules.length, 4, 'sin la pintura');
  }
  const b = B.parse(B.toSlef(L, 'x'));
  assert.strictEqual(b.app, 'ED BUBBLE'); assert.strictEqual(b.name, 'Ideal');
  const d = B.diff(b, mine);
  assert.deepStrictEqual(d.map((x) => [x.slot, x.kind]), [['LargeMiningHardpoint1', 'add'], ['TinyHardpoint2', 'remove'], ['Slot06_Size4', 'buy']]);
  assert.strictEqual(B.itemDone(d[0], [...mine, { slot: 'LargeMiningHardpoint1', item: 'hpt_miningtoolv2_fixed_large' }]), true);
  assert.throws(() => B.parse('https://coriolis.io/outfit/mamba?code=A0p'), /código propio/);
  assert.throws(() => B.parse('hola'), /SLEF/);
  assert.strictEqual(B.moduleInfo('int_cargorack_size6_class1').name, 'Cargo Rack', 'no la versión Merc');
});

test('combate: salto con el armamento desplegado en modo combate y botones de combate y caza', () => {
  const s = model.createState();
  s.status.flags = { areHardpointsDeployed: true, isHUDInAnalysisMode: false };
  assert.strictEqual(derive.flightMode(s).section, 'combate');
  s.status.flags = { areHardpointsDeployed: true, isHUDInAnalysisMode: true };
  assert.notStrictEqual(derive.flightMode(s).section, 'combate', 'en modo análisis (minería) no');
  const acts = require('../../core/actions');
  for (const id of ['powerplant', 'wing1', 'wing2', 'wing3', 'f_orders', 'f_defend', 'f_attack', 'f_focus', 'f_hold', 'f_pos', 'f_follow', 'f_dock']) assert.ok(acts.ACTIONS[id], id);
  const binds = { CyclePreviousSubsystem: { key: 'Key_SemiColon', modifiers: [] }, OrderFocusTarget: { key: 'Key_Numpad_3', modifiers: [] } };
  const d = acts.describe(binds);
  assert.strictEqual(d.powerplant.available, true); assert.strictEqual(d.f_focus.available, true); assert.strictEqual(d.wing1.available, false);
  assert.strictEqual(acts.ACTIONS.powerplant.steps.filter((x) => x.press === 'CyclePreviousSubsystem').length, 6, 'como en Touch Portal');
  // la planta se reconoce por el símbolo del subsistema en ShipTargeted
  model.applyEvent(s, ev('ShipTargeted', { TargetLocked: true, Ship: 'vulture', ScanStage: 3, Subsystem: '$int_powerplant_size4_class3_name;', Subsystem_Localised: 'Power Plant' }));
  assert.ok(/powerplant/.test(s.combat.target.subSym)); assert.strictEqual(s.combat.target.seq, 1);
});

test('casco: el del caza no cuenta como el de tu nave; se guarda la hora del dato', () => {
  const s = model.createState();
  model.applyEvent(s, ev('Loadout', { timestamp: '2026-11-25T12:00:00Z', Ship: 'lakonminer', HullHealth: 1, Modules: [] }));
  model.applyEvent(s, ev('HullDamage', { timestamp: '2026-11-25T12:10:00Z', Health: 0.3, PlayerPilot: false, Fighter: true }));
  model.applyEvent(s, ev('HullDamage', { timestamp: '2026-11-25T12:11:00Z', Health: 0.4, PlayerPilot: true, Fighter: true }));
  assert.strictEqual(s.ship.hull, 1); assert.strictEqual(s.ship.hullAt, '2026-11-25T12:00:00Z');
  model.applyEvent(s, ev('HullDamage', { timestamp: '2026-11-25T12:12:00Z', Health: 0.55, PlayerPilot: true, Fighter: false }));
  assert.strictEqual(s.ship.hull, 0.55);
  model.applyEvent(s, ev('Repair', { timestamp: '2026-11-25T12:20:00Z', Items: ['Hull'], Cost: 100 }));
  assert.strictEqual(s.ship.hull, 1);
});

test('cuerpo: se sabe en qué planeta estás aunque no haya ApproachBody (Location, SupercruiseExit, Touchdown)', () => {
  const s = model.createState();
  model.applyEvent(s, ev('Location', { StarSystem: 'X', SystemAddress: 100, Body: 'X AB 1', BodyID: 7, BodyType: 'Planet', Docked: false }));
  assert.deepStrictEqual(s.location.approach, { body: 'X AB 1', bodyId: 7, systemAddress: 100, near: true });
  const s2 = model.createState();
  model.applyEvent(s2, ev('Location', { StarSystem: 'X', SystemAddress: 100, Body: 'X', BodyID: 0, BodyType: 'Star', Docked: false }));
  assert.strictEqual(s2.location.approach, null, 'una estrella no');
  model.applyEvent(s2, ev('Touchdown', { Body: 'X 2 a', BodyID: 12, SystemAddress: 100, Latitude: 1, Longitude: 2 }));
  assert.strictEqual(s2.location.approach.bodyId, 12);
});

test('exobiología: predicción con las reglas de SrvSurvey (cuerpo del diario)', () => {
  const bp = require('../../core/biopredict');
  assert.ok(bp.criteria().length >= 21, 'reglas cargadas');
  assert.strictEqual(bp.flatStar('M_RedGiant'), 'M'); assert.strictEqual(bp.flatStar('DAB'), 'D'); assert.strictEqual(bp.flatStar('K (Yellow-Orange) Star'), 'K'); assert.strictEqual(bp.flatStar('AeBe'), 'Ae');
  const c = bp.parseClause('  gravity [0.26 ~ 0.57]'); assert.deepStrictEqual([c.op, c.min, c.max], ['range', 0.26, 0.57]);
  assert.strictEqual(bp.parseClause('# comentario'), null);
  const star = bp.normBody({ BodyID: 0, BodyName: 'X A', StarType: 'F', Radius: 8e8, SurfaceTemperature: 6500, DistanceFromArrivalLS: 0 }, 'journal');
  const body = bp.normBody({ BodyID: 3, BodyName: 'X 1', PlanetClass: 'Rocky body', Landable: true, SurfaceGravity: 1.5, SurfaceTemperature: 180, SurfacePressure: 1500, Atmosphere: 'thin carbon dioxide atmosphere', AtmosphereType: 'CarbonDioxide',
    AtmosphereComposition: [{ Name: 'CarbonDioxide', Percent: 99 }, { Name: 'SulphurDioxide', Percent: 1 }], Volcanism: '', Materials: [{ Name: 'iron', Percent: 20 }], Parents: [{ Star: 0 }], DistanceFromArrivalLS: 500, SemiMajorAxis: 1e11 }, 'journal');
  const props = bp.bodyProps(body, [star, body], [0, 0, 0]);
  assert.deepStrictEqual(props.Star, ['F']); assert.strictEqual(props.PrimaryStar, 'F'); assert.strictEqual(props.Region, '18', 'Sol está en Inner Orion Spur');
  const pr = bp.predict(props);
  assert.ok(pr.length > 0, 'predice algo');
  assert.ok(pr.some((p) => p.genus === 'Bacterium'), 'Bacterium en un mundo rocoso con CO2');
  const only = bp.predict(props, { genus: ['Stratum'], allGenusKnown: true });
  assert.ok(only.every((p) => p.genus === 'Stratum'), 'si se conocen los géneros, solo esos');
  assert.strictEqual(bp.inGuardianBubble([1099, -146, -133]), true);
});

test('la interfaz (renderer/*.js, en el orden de index.html) se puede leer sin errores de sintaxis', () => {
  const vm = require('vm');
  for (const f of rendererScripts()) new vm.Script(require('fs').readFileSync(require('path').join(__dirname, '..', 'renderer', f), 'utf8'), { filename: f });
});

test('«Ir a…»: paleta.js va después del pintado y antes de arranque.js, su CSS está enlazado y la tablet la sirve', () => {
  const fs = require('fs'); const path = require('path');
  const order = rendererScripts();
  assert.ok(order.indexOf('shared/render.js') < order.indexOf('shared/paleta.js'), 'paleta.js antes que render.js');
  assert.ok(order.indexOf('shared/paleta.js') < order.indexOf('arranque.js'), 'paleta.js después de arranque.js');
  const dir = path.join(__dirname, '..', 'renderer');
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.ok(html.includes('<link rel="stylesheet" href="paleta.css">') && fs.existsSync(path.join(dir, 'paleta.css')));
  assert.ok(/id="hdr-goto"/.test(html) && !/>Audio</.test(html), 'botón «Ir a…» en lugar de «Audio»');
  assert.ok(/aria-label="Ir a…"/.test(fs.readFileSync(path.join(dir, 'shared', 'paleta.js'), 'utf8')) && /role="listbox"/.test(fs.readFileSync(path.join(dir, 'shared', 'paleta.js'), 'utf8')));
  const { webIndex } = require('../webserver');
  const h = webIndex(html);
  assert.ok(h.indexOf('web/shim.js') < h.indexOf('shared/paleta.js'), 'el shim va antes que la paleta en la tablet');
});

test('Motivos de botones apagados: todos los errores de teclas tienen texto y motivos.js está cargado', () => {
  const vuelo = require('fs').readFileSync(require('path').join(__dirname, '..', 'renderer', 'screens', 'vuelo.js'), 'utf8');
  const tabla = /const ERRORS = \{([\s\S]*?)\n\};/.exec(vuelo);
  assert.ok(tabla, 'no encuentro la tabla ERRORS');
  // todo error que puede devolver ed:run en ipc/sistema.js o core/actions.js debe estar traducido
  const fuentes = require('fs').readFileSync(require('path').join(__dirname, '..', 'ipc', 'sistema.js'), 'utf8') + require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'core', 'actions.js'), 'utf8') + require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'core', 'keysender.js'), 'utf8');
  for (const code of ['plot-busy', 'needs-confirm', 'no-binds', 'no-key', 'game-not-running', 'focus-failed', 'focus-lost']) {
    assert.ok(fuentes.includes(`'${code}'`) || code === 'game-not-running' || code === 'focus-failed' || code === 'focus-lost', `${code} ya no existe en el código`);
    assert.ok(new RegExp(`['"]?${code}['"]?:\\s*'[^']{8,}'`).test(tabla[1]), `ERRORS no traduce ${code}`);
  }
  assert.ok(rendererScripts().includes('shared/motivos.js'));
});

test('Novedades: la versión instalada tiene entrada en novedades-datos.js, el ajuste se valida y la ventana carga antes de la Puesta a punto', () => {
  const fs2 = require('fs'); const path2 = require('path');
  const R = path2.join(__dirname, '..', 'renderer');
  const NOVEDADES_ALL = new Function(`${fs2.readFileSync(path2.join(R, 'novedades-datos.js'), 'utf8')}; return { NOVEDADES, NOVEDADES_EN };`)();
  const { NOVEDADES, NOVEDADES_EN } = NOVEDADES_ALL; // NOVEDADES_EN = las mismas notas en inglés
  const pkg2 = require('../package.json');
  assert.ok(NOVEDADES.some((e) => e.v === pkg2.version), `falta la entrada de ${pkg2.version} en app/renderer/novedades-datos.js (la ventana de Novedades no saldría)`);
  assert.strictEqual(new Set(NOVEDADES.map((e) => e.v)).size, NOVEDADES.length, 'versiones repetidas');
  for (const e of NOVEDADES) for (const [t, d] of [...e.nuevo, ...e.arreglado]) assert.ok(t && d, `entrada vacía en ${e.v}`);
  for (const e of NOVEDADES) { // cada versión, también en inglés y con los mismos elementos (norma: la app es bilingüe)
    const en = NOVEDADES_EN[e.v];
    assert.ok(en, `faltan las notas en inglés de ${e.v}: añade su entrada a NOVEDADES_EN en novedades-datos.js`);
    for (const k of ['nuevo', 'arreglado']) {
      assert.strictEqual((en[k] || []).length, e[k].length, `${e.v}: «${k}» en inglés debe tener ${e[k].length} elementos`);
      for (const [t, d] of en[k]) assert.ok(t && d, `entrada en inglés vacía en ${e.v}`);
    }
  }
  const main = readMainAll();
  assert.ok(/key === 'novedadesSeen'/.test(main) && /novedadesSeen: ''/.test(main));
  const html = fs2.readFileSync(path2.join(R, 'index.html'), 'utf8');
  assert.ok(html.indexOf('shared/novedades.js') > 0 && html.indexOf('shared/novedades.js') < html.indexOf('shared/puesta-a-punto.js'));
  assert.ok(!/#novedades[^{]*\{[^}]*style/.test(fs2.readFileSync(path2.join(R, 'shared', 'novedades.js'), 'utf8')) && !/style\.cssText[^\n]*display:/.test(fs2.readFileSync(path2.join(R, 'shared', 'novedades.js'), 'utf8')), 'no poner display en línea en #novedades');
});

test('Puesta a punto: el ajuste setupSeenVersion se valida, nace vacío y la ventana carga antes de arranque.js', () => {
  const main = readMainAll();
  // cleanPref de main.js, sacada del código y ejecutada con sus dependencias mínimas
  const i = main.indexOf('function cleanPref(key, value) {');
  assert.ok(i > 0, 'no encuentro cleanPref');
  let depth = 0; let j = main.indexOf('{', i);
  for (let k = j; k < main.length; k++) { if (main[k] === '{') depth++; else if (main[k] === '}') { depth--; if (!depth) { j = k + 1; break; } } }
  const clean = new Function('DEFAULT_PREFS', 'SECTION_IDS', `${main.slice(i, j)}; return cleanPref;`)({ jump: {}, alerts: {} }, []);
  assert.strictEqual(clean('setupSeenVersion', ''), '');
  assert.strictEqual(clean('setupSeenVersion', '0.7.0'), '0.7.0');
  assert.strictEqual(clean('setupSeenVersion', '0.8.0-beta.1'), '0.8.0-beta.1');
  for (const mal of [7, null, undefined, {}, [], '0.7.0; rm -rf', '<b>', 'a b', 'x'.repeat(41)]) assert.strictEqual(clean('setupSeenVersion', mal), undefined, String(mal));
  assert.ok(/setupSeenVersion: ''/.test(main), 'valor por defecto vacío');
  assert.ok(/hadSettings \? '0\.7\.0' : ''/.test(main), 'quien ya usaba la app no ve la bienvenida');
  const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'renderer', 'paleta.css'), 'utf8');
  assert.ok(/#setup\[hidden\]\s*\{\s*display:\s*none/.test(css), 'paleta.css debe ocultar #setup[hidden]');
  assert.ok(!/#setup[\s\S]{0,40}style\.cssText[^;]*display/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'renderer', 'shared', 'puesta-a-punto.js'), 'utf8')) && !/style\.cssText[^\n]*display:/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'renderer', 'shared', 'puesta-a-punto.js'), 'utf8')), 'no poner display en línea en #setup (anula hidden)');
  const order = rendererScripts();
  assert.ok(order.indexOf('shared/puesta-a-punto.js') > order.indexOf('shared/render.js') && order.indexOf('shared/puesta-a-punto.js') < order.indexOf('arranque.js'));
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'renderer', 'shared', 'puesta-a-punto.js'), 'utf8');
  assert.ok(/role="dialog" aria-modal="true"/.test(src) && /id: 'journal'/.test(src) && /id: 'teclas'/.test(src) && /id: 'skull'/.test(src) && /id: 'tablet'/.test(src));
});

test('Tablet: se recarga sola cuando el PC se actualiza (huella de la interfaz en la página y en el aviso de conexión)', () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const { WebClientServer, webIndex, assetStamp } = require('../webserver');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edstamp-'));
  fs.writeFileSync(path.join(dir, 'index.html'), '<html lang="es"><head><meta charset="utf-8"></head><body></body></html>'); fs.writeFileSync(path.join(dir, 'app.js'), 'a');
  const a = new WebClientServer({ rendererDir: dir }).stamp;
  assert.ok(/^[0-9a-f]{12}$/.test(a), 'la huella es un texto corto');
  assert.strictEqual(assetStamp(dir), a, 'misma interfaz, misma huella');
  fs.writeFileSync(path.join(dir, 'app.js'), 'bb'); // el PC se actualiza: cambia un fichero
  assert.notStrictEqual(new WebClientServer({ rendererDir: dir }).stamp, a, 'interfaz distinta, huella distinta');
  assert.ok(webIndex(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), a).includes(`<meta name="ed-stamp" content="${a}">`), 'la página lleva su huella');
  assert.ok(!webIndex('<html lang="es"><head><meta charset="utf-8"></head></html>').includes('ed-stamp'), 'sin huella no hay meta');
  const src = fs.readFileSync(path.join(__dirname, '..', 'webserver.js'), 'utf8');
  assert.ok(/t: 'auth', ok: true, version: this\.o\.version \|\| null, stamp: this\.stamp/.test(src), 'el aviso de conexión lleva la huella');
  const shim = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'web', 'shim.js'), 'utf8');
  assert.ok(/m\.stamp !== mine/.test(shim) && /location\.reload\(\)/.test(shim) && /ed-reload/.test(shim), 'la tablet recarga una sola vez si la huella no coincide');
});

test('C1: la página de la tablet mete el shim antes del primer script de la interfaz y mantiene el orden de index.html', () => {
  const { webIndex } = require('../webserver');
  const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  const h = webIndex(html);
  const order = [...h.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
  assert.strictEqual(order[0], 'web/shim.js');
  assert.deepStrictEqual(order.slice(1), rendererScripts());
  assert.strictEqual(order.filter((f) => f === 'web/shim.js').length, 1);
});

test('C1: todos los .js de la interfaz están en index.html (y sin repetir), cada uno con su \'use strict\'', () => {
  const fs = require('fs'); const path = require('path');
  const dir = path.join(__dirname, '..', 'renderer');
  const listed = rendererScripts();
  assert.strictEqual(new Set(listed).size, listed.length, 'scripts repetidos en index.html');
  const found = [];
  const walk = (d, rel) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (['shared', 'screens'].includes(e.name) && rel === '') walk(path.join(d, e.name), e.name + '/'); } else if (e.name.endsWith('.js') && rel !== '') found.push(rel + e.name); } };
  walk(dir, '');
  for (const f of found) assert.ok(listed.includes(f), `${f} no está en index.html`);
  for (const f of listed) assert.ok(/^'use strict';/.test(fs.readFileSync(path.join(dir, f), 'utf8')), `${f} sin 'use strict'`);
  assert.strictEqual(listed[listed.length - 1] === 'updater-ui.js' && listed[listed.length - 2], 'arranque.js', 'arranque.js va el último de los de la interfaz');
});

test('tutorial: los consejos apuntan a secciones que existen y cada uno trae título, texto y selector válido', () => {
  const vm = require('vm');
  const path = require('path');
  const fs = require('fs');
  const dir = path.join(__dirname, '..', 'renderer');
  const ids = [...fs.readFileSync(path.join(dir, 'shared', 'estado.js'), 'utf8').matchAll(/\bid: '([a-z]+)'/g)].map((m) => m[1]);
  const ctx = vm.createContext({});
  vm.runInContext(`${fs.readFileSync(path.join(dir, 'tutorial-textos.js'), 'utf8')}\nthis.R = { TUT_TIPS, TUT_VERSION, TUT_PAGE_VERSION };`, ctx);
  const { TUT_TIPS, TUT_VERSION } = ctx.R;
  assert.ok(Number.isInteger(TUT_VERSION) && TUT_VERSION >= 1 && TUT_VERSION <= 99);
  assert.ok(Object.keys(TUT_TIPS).length >= 5, 'faltan páginas con consejos');
  for (const [sec, tips] of Object.entries(TUT_TIPS)) {
    assert.ok(ids.includes(sec), `consejos para una sección que no existe: ${sec}`);
    assert.ok(tips.length >= 1, `${sec}: sin consejos`);
    for (const t of tips) {
      assert.ok(t.title && t.html, `${sec}: consejo sin título o texto`);
      const sels = t.sel === undefined ? [] : [].concat(t.sel);
      for (const q of sels) assert.ok(typeof q === 'string' && q.length > 2 && !/[{}]/.test(q), `${sec}: selector raro «${q}»`);
    }
  }
});

test('exploración: valor de cuerpos, datos sin vender, venta y muerte', () => {
  const X = require('../../core/exploration');
  const elw = X.planetValue({ cls: 'Earth-like world', mass: 1, first: true, mapped: true, firstMapped: true, efficient: true });
  assert.ok(elw > 4000000 && elw < 5000000, `mundo tipo Tierra cartografiado y descubierto: ${elw}`);
  assert.strictEqual(X.planetValue({ cls: 'Icy body', mass: 0.001 }), 500, 'mínimo 500');
  assert.strictEqual(X.planetClass('Sudarsky class II gas giant'), 'Class II gas giant');
  const m = require('../../core/model');
  const s = m.createState();
  const ev = (e) => m.applyEvent(s, { timestamp: '2026-11-20T10:00:00Z', ...e });
  ev({ event: 'FSDJump', StarSystem: 'Prua Phoe AB-C d1', SystemAddress: 111, StarPos: [0, 0, 0] });
  ev({ event: 'FSSDiscoveryScan', SystemName: 'Prua Phoe AB-C d1', SystemAddress: 111, BodyCount: 3, NonBodyCount: 2, Progress: 0.2 });
  ev({ event: 'Scan', ScanType: 'AutoScan', BodyName: 'Prua Phoe AB-C d1', BodyID: 0, SystemAddress: 111, StarType: 'K', StellarMass: 0.7, DistanceFromArrivalLS: 0, WasDiscovered: false, WasMapped: false });
  ev({ event: 'Scan', ScanType: 'Detailed', BodyName: 'Prua Phoe AB-C d1 1', BodyID: 1, SystemAddress: 111, PlanetClass: 'Water world', TerraformState: 'Terraformable', MassEM: 0.8, DistanceFromArrivalLS: 400, WasDiscovered: false, WasMapped: false });
  ev({ event: 'FSSBodySignals', BodyName: 'Prua Phoe AB-C d1 1', BodyID: 1, SystemAddress: 111, Signals: [{ Type: '$SAA_SignalType_Biological;', Count: 2 }] });
  let v = require('../../core/derive').view(s).exploration;
  assert.strictEqual(v.system.found, 2); assert.strictEqual(v.system.total, 3);
  const ww = v.bodies.find((b) => b.id === 1);
  assert.ok(ww.first && ww.terra && ww.interest && ww.mapLeft && ww.bio === 2, 'mundo de agua terraformable, descubierto, por cartografiar');
  ev({ event: 'SAAScanComplete', BodyName: 'Prua Phoe AB-C d1 1', BodyID: 1, SystemAddress: 111, ProbesUsed: 5, EfficiencyTarget: 7 });
  ev({ event: 'ScanOrganic', ScanType: 'Analyse', Genus: '$Codex_Ent_Stratum_Genus_Name;', Species: '$Codex_Ent_Stratum_07_Name;', Species_Localised: 'Stratum Tectonicas', SystemAddress: 111, Body: 1 });
  v = require('../../core/derive').view(s).exploration;
  assert.ok(v.bodies.find((b) => b.id === 1).mapped);
  assert.strictEqual(v.unsold.carto.systems.length, 1); assert.strictEqual(v.unsold.carto.mapped, 1); assert.strictEqual(v.unsold.carto.first, 2);
  assert.strictEqual(v.unsold.bio.list.length, 1); assert.strictEqual(v.unsold.bio.list[0].value, null, 'valor aún desconocido');
  X.learnBioValues(s, { [X.nameKey('Stratum Tectonicas')]: 19010800 });
  assert.strictEqual(require('../../core/derive').view(s).exploration.unsold.bio.value, 19010800, 'valor aprendido por nombre');
  ev({ event: 'SellOrganicData', BioData: [{ Genus: '$Codex_Ent_Stratum_Genus_Name;', Species: '$Codex_Ent_Stratum_07_Name;', Species_Localised: 'Stratum Tectonicas', Value: 19010800, Bonus: 0 }] });
  ev({ event: 'MultiSellExplorationData', Discovered: [{ SystemName: 'Prua Phoe AB-C d1', NumBodies: 2 }], BaseValue: 1, Bonus: 1, TotalEarnings: 2 });
  v = require('../../core/derive').view(s).exploration;
  assert.strictEqual(v.unsold.carto.systems.length, 0); assert.strictEqual(v.unsold.bio.list.length, 0);
  assert.strictEqual(v.lastSale.kind, 'carto');
  ev({ event: 'Scan', ScanType: 'Detailed', BodyName: 'Prua Phoe AB-C d1 1', BodyID: 1, SystemAddress: 111, PlanetClass: 'Water world', MassEM: 0.8 });
  ev({ event: 'Died' });
  assert.strictEqual(require('../../core/derive').view(s).exploration.unsold.carto.systems.length, 0, 'al morir se pierde');
  s.status.guiFocus = 'FSS mode';
  assert.strictEqual(require('../../core/derive').flightMode(s).section, 'exploracion');
});

test('exobiología: posición de cada muestra, distancia mínima por género y salto con el escáner genético', () => {
  const m = require('../../core/model');
  const s = m.createState();
  const at = (lat, lon) => m.applyStatus(s, { Latitude: lat, Longitude: lon, BodyName: 'B 1', PlanetRadius: 1000000, SelectedWeapon: '$humanoid_sampletool_name;' }, { isOnFoot: 'true' });
  const org = (type) => m.applyEvent(s, { timestamp: '2026-11-20T10:00:00Z', event: 'ScanOrganic', ScanType: type, Genus: '$Codex_Ent_Stratum_Genus_Name;', Genus_Localised: 'Stratum', Species: '$Codex_Ent_Stratum_07_Name;', Species_Localised: 'Stratum Tectonicas', SystemAddress: 1, Body: 5 });
  s.bodies['B 1'] = { id: 5 };
  at(0, 0); org('Log');
  at(0, 0.01); org('Sample');
  at(0, 0.025);
  const E = require('../../core/derive').view(s).exobio;
  assert.strictEqual(E.current.range, 500, 'Stratum: 500 m');
  assert.strictEqual(E.current.points.length, 2);
  assert.ok(Math.abs(E.current.nearest - 261.8) < 1, `más cercana a ~262 m: ${E.current.nearest}`);
  assert.strictEqual(E.current.ok, false); assert.ok(E.current.need > 230 && E.current.need < 245);
  assert.strictEqual(require('../../core/derive').flightMode(s).section, 'exobiologia');
  at(0, 0.03); org('Sample');
  assert.strictEqual(s.bio[5]['$Codex_Ent_Stratum_Genus_Name;'].step, 3, 'la 3.ª muestra es otro «Sample»');
  assert.strictEqual(require('../../core/derive').view(s).exobio.current, null, 'tres muestras: sin muestreo en curso');
  org('Analyse');
  assert.strictEqual(s.bio[5]['$Codex_Ent_Stratum_Genus_Name;'].samples.length, 3, '«Analyse» no es una muestra nueva');
  assert.ok(s.bio[5]['$Codex_Ent_Stratum_Genus_Name;'].analysed);
  org('Log');
  assert.strictEqual(s.bio[5]['$Codex_Ent_Stratum_Genus_Name;'].samples.length, 1, 'una nueva especie empieza de cero');
  assert.strictEqual(require('../../core/exobio').colonyRange('$Codex_Ent_Osseus_Genus_Name;'), 800);
});

test('exobiología: plantas escaneadas (CodexEntry) con coordenadas salen en «Tus escaneos», sin repetir las muestreadas, y se pueden marcar', () => {
  const m = require('../../core/model'); const derive = require('../../core/derive'); const exosys = require('../../core/exosys');
  const s = m.createState();
  m.applyStatus(s, { Latitude: 0, Longitude: 0, BodyName: 'B 1', PlanetRadius: 1000000, Heading: 90 }, { isOnFoot: 'true' });
  s.bodies['B 1'] = { id: 5 };
  const codex = (name, loc, lat, lon) => m.applyEvent(s, { timestamp: '2026-12-23T10:00:00Z', event: 'CodexEntry', Name: name, Name_Localised: loc, Category: '$Codex_Category_Biology;', Latitude: lat, Longitude: lon });
  codex('$Codex_Ent_Cactoid_04_Name;', 'Cactoida Pullulanta', 0, 0.01);
  codex('$Codex_Ent_Cactoid_04_Name;', 'Cactoida Pullulanta', 0, 0.01); // repetido: una sola vez
  codex('$Codex_Ent_Shrubs_03_Name;', 'Frutexa Flammasis', 0.02, 0);
  m.applyEvent(s, { timestamp: '2026-12-23T10:00:00Z', event: 'CodexEntry', Name: '$Codex_Ent_L_Tubers_Name;', Category: '$Codex_Category_Cultural;' }); // sin coordenadas ni biología: se ignora
  let E = derive.view(s).exobio;
  assert.strictEqual(E.scans.length, 2, 'dos plantas escaneadas');
  assert.strictEqual(E.scans[0].name, 'Cactoida Pullulanta'); assert.strictEqual(E.scans[0].genus, 'Cactoid'); assert.ok(E.scans[0].dist > 170 && E.scans[0].dist < 180, '0,01° en un planeta de 1000 km ≈ 175 m');
  assert.ok(E.scans[0].here && !E.scans[0].sampled);
  assert.ok(E.scans[0].dist < E.scans[1].dist, 'ordenadas por cercanía');
  // una muestra tomada en el mismo sitio sustituye al escaneo
  m.applyStatus(s, { Latitude: 0, Longitude: 0.01, BodyName: 'B 1', PlanetRadius: 1000000, Heading: 90 }, { isOnFoot: 'true' });
  m.applyEvent(s, { timestamp: '2026-12-23T10:01:00Z', event: 'ScanOrganic', ScanType: 'Log', Genus: '$Codex_Ent_Cactoid_Genus_Name;', Genus_Localised: 'Cactoida', Species: '$Codex_Ent_Cactoid_04_Name;', Species_Localised: 'Cactoida Pullulanta', Body: 5 });
  E = derive.view(s).exobio;
  assert.strictEqual(E.scans.length, 2); assert.ok(E.scans.some((x) => x.sampled && x.step === 1)); assert.ok(!E.scans.some((x) => !x.sampled && x.genus === 'Cactoid'));
  // marcar: al estar en el cuerpo, el plan pasa a destino de la brújula con el nombre de la planta
  s.exoPlan = { system: 'S', body: 'B 1', species: 'Frutexa Flammasis', lat: 0.02, lon: 0 };
  const pt = exosys.planTarget(s); assert.strictEqual(pt.name, 'Frutexa Flammasis');
  s.surfaceTarget = pt; s.exoPlan = null;
  const v = derive.view(s); assert.strictEqual(v.navTarget.name, 'Frutexa Flammasis'); assert.ok(v.surfaceNav.sameBody && v.surfaceNav.distance > 0);
  // otro sistema: se olvidan
  m.applyEvent(s, { timestamp: '2026-12-23T10:05:00Z', event: 'FSDJump', StarSystem: 'Otro', SystemAddress: 99, StarPos: [1, 1, 1] });
  assert.strictEqual(s.bioScans.length, 0);
});

test('plantas escaneadas de una especie ya analizada en el cuerpo no cuentan como «por muestrear» (diario real 2026-12-30: Tussock Ventusa)', () => {
  const m = require('../../core/model'); const derive = require('../../core/derive');
  const s = m.createState();
  m.applyEvent(s, { timestamp: '2026-12-30T11:00:00Z', event: 'FSDJump', StarSystem: 'Junga', SystemAddress: 7505555952362, StarPos: [1, 1, 1] });
  s.bodies['Junga 16 f'] = { id: 43 };
  m.applyStatus(s, { Latitude: 36.4, Longitude: -134.3, BodyName: 'Junga 16 f', PlanetRadius: 1000000, Heading: 0 }, { isOnFoot: 'true' });
  const cod = (lat, lon) => m.applyEvent(s, { timestamp: '2026-12-30T11:56:00Z', event: 'CodexEntry', Name: '$Codex_Ent_Tussocks_02_Name;', Name_Localised: 'Tussock Ventusa - Green', Category: '$Codex_Category_Biology;', Latitude: lat, Longitude: lon, BodyID: 43, SystemAddress: 7505555952362 });
  cod(36.458344, -134.267853); cod(36.418468, -134.31987);
  let E = derive.view(s).exobio;
  assert.strictEqual(E.scans.filter((x) => x.here && !x.sampled).length, 2, 'antes de analizar: dos escaneos por muestrear');
  const org = (t) => m.applyEvent(s, { timestamp: '2026-12-30T12:00:00Z', event: 'ScanOrganic', ScanType: t, Genus: '$Codex_Ent_Tussocks_Genus_Name;', Genus_Localised: 'Tussock', Species: '$Codex_Ent_Tussocks_02_Name;', Species_Localised: 'Tussock Ventusa', Variant_Localised: 'Tussock Ventusa - Green', SystemAddress: 7505555952362, Body: 43 });
  org('Log'); org('Sample'); org('Sample'); org('Analyse');
  E = derive.view(s).exobio;
  assert.strictEqual(E.scans.filter((x) => x.here && !x.sampled).length, 0, 'tras analizar la especie, esos escaneos ya no están por muestrear');
  assert.ok(E.scans.filter((x) => x.here).every((x) => x.done));
});

test('overlays: ninguno se queda congelado (cada página pide el estado cada poco) y al saltar de sistema no queda nada del anterior', () => {
  const fs = require('fs'); const path = require('path');
  const dir = path.join(__dirname, '../renderer');
  for (const f of fs.readdirSync(dir).filter((x) => /^overlay.*-ui\.js$/.test(x) && x !== 'overlay-aviso-ui.js')) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.ok(/setInterval\([\s\S]{0,120}snapshot\(\)/.test(src), `${f}: debe pedir el estado cada poco (solo la ventana de Materiales recibe ed:update); si no, enseña datos viejos`);
  }
  const m = require('../../core/model'); const derive = require('../../core/derive');
  const s = m.createState();
  m.applyEvent(s, { timestamp: '2026-12-30T11:00:00Z', event: 'FSDJump', StarSystem: 'Junga', SystemAddress: 1, StarPos: [1, 1, 1] });
  m.applyEvent(s, { timestamp: '2026-12-30T11:00:30Z', event: 'Scan', ScanType: 'Detailed', BodyName: 'Junga 16 f', BodyID: 43, SystemAddress: 1, PlanetClass: 'Rocky body', DistanceFromArrivalLS: 100, MassEM: 0.01, SurfaceGravity: 3, Landable: true });
  m.applyEvent(s, { timestamp: '2026-12-30T11:01:00Z', event: 'SAASignalsFound', BodyName: 'Junga 16 f', BodyID: 43, SystemAddress: 1, Signals: [{ Type: '$SAA_SignalType_Biological;', Count: 2 }], Genuses: [{ Genus: '$Codex_Ent_Tussocks_Genus_Name;', Genus_Localised: 'Tussock' }] });
  assert.ok(derive.view(s).sysplantas.bodies.length >= 1, 'en Junga hay plantas');
  m.applyEvent(s, { timestamp: '2026-12-30T12:20:00Z', event: 'FSDJump', StarSystem: 'Paemalites', SystemAddress: 2, StarPos: [2, 2, 2] });
  const v = derive.view(s).sysplantas;
  assert.strictEqual(v.bodies.length, 0, 'en el sistema nuevo no queda ningún cuerpo del anterior');
  assert.strictEqual(v.system, 'Paemalites');
});

test('códex: plantas nuevas (especie sin descubrir en tu región, y IsNewEntry del escaneo de composición)', () => {
  const m = require('../../core/model'); const derive = require('../../core/derive'); const bv = require('../../core/biovariants');
  const s = m.createState();
  m.applyEvent(s, { timestamp: '2026-12-30T11:00:00Z', event: 'FSDJump', StarSystem: 'Sol', SystemAddress: 1, StarPos: [0, 0, 0] });
  assert.strictEqual(bv.isNewSpecies(s, 'Tussock Ventusa'), null, 'sin historial aún no se marca nada como nuevo');
  bv.addBase(s, { [bv.key(18, 'Stratum Tectonicas', 'Emerald')]: 1 });
  assert.strictEqual(bv.isNewSpecies(s, 'Tussock Ventusa'), true, 'especie que no tienes en esta región');
  assert.strictEqual(bv.isNewSpecies(s, 'Stratum Tectonicas'), false, 'otra variante de una especie que ya tienes no es especie nueva');
  s.bodies['Sol 1 a'] = { id: 7 };
  m.applyStatus(s, { Latitude: 0, Longitude: 0, BodyName: 'Sol 1 a', PlanetRadius: 1000000, Heading: 0 }, { isOnFoot: 'true' });
  const cod = (isNew, lat) => m.applyEvent(s, { timestamp: '2026-12-30T11:56:00Z', event: 'CodexEntry', Name: '$Codex_Ent_Tussocks_02_K_Name;', Name_Localised: 'Tussock Ventusa - Green', Category: '$Codex_Category_Biology;', SubCategory: '$Codex_SubCategory_Organic_Structures;', Region: '$Codex_RegionName_18;', Latitude: lat, Longitude: 0.5, BodyID: 7, SystemAddress: 1, IsNewEntry: isNew });
  cod(true, 0.1); cod(false, 0.2);
  let E = derive.view(s).exobio;
  assert.deepStrictEqual(E.scans.map((x) => x.isNew).sort(), [false, true], 'solo el escaneo que descubrió la entrada sale como nueva');
  m.applyEvent(s, { timestamp: '2026-12-30T11:58:00Z', event: 'ScanOrganic', ScanType: 'Log', Genus: '$Codex_Ent_Tussocks_Genus_Name;', Genus_Localised: 'Tussock', Species: '$Codex_Ent_Tussocks_02_Name;', Species_Localised: 'Tussock Ventusa', Variant_Localised: 'Tussock Ventusa - Green', SystemAddress: 1, Body: 7 });
  E = derive.view(s).exobio;
  assert.ok(E.current && E.current.isNew, 'la planta en curso se marca como nueva en tu códex');
});

test('plantas con el juego en español: sin géneros duplicados, con valor y sin falsas «nuevas» (captura 6 F de Swoiphs VF-D d13-4)', () => {
  const m = require('../../core/model'); const derive = require('../../core/derive'); const bv = require('../../core/biovariants');
  const s = m.createState();
  m.applyEvent(s, { timestamp: '2026-12-30T11:00:00Z', event: 'FSDJump', StarSystem: 'Sol', SystemAddress: 1, StarPos: [0, 0, 0] });
  m.applyEvent(s, { timestamp: '2026-12-30T11:00:30Z', event: 'Scan', ScanType: 'Detailed', BodyName: 'Sol 6 f', BodyID: 9, SystemAddress: 1, PlanetClass: 'Rocky body', DistanceFromArrivalLS: 100, MassEM: 0.01, SurfaceGravity: 3, Landable: true });
  const G = (k, loc) => ({ Genus: `$Codex_Ent_${k}_Genus_Name;`, Genus_Localised: loc });
  m.applyEvent(s, { timestamp: '2026-12-30T11:01:00Z', event: 'SAASignalsFound', BodyName: 'Sol 6 f', BodyID: 9, SystemAddress: 1, Signals: [{ Type: '$SAA_SignalType_Biological;', Count: 4 }],
    Genuses: [G('Shrubs', 'Frutexa'), G('Tubus', 'Tubus'), G('Bacterial', 'Bacteria'), G('Tussocks', 'Tussoc')] });
  const sc = (k, n, gl, sl, vl) => ['Log', 'Sample', 'Sample', 'Analyse'].forEach((t) => {
    const e = { timestamp: '2026-12-30T12:00:00Z', event: 'ScanOrganic', ScanType: t, Genus: `$Codex_Ent_${k}_Genus_Name;`, Genus_Localised: gl, Species: `$Codex_Ent_${k}_${n}_Name;`, Species_Localised: sl, Variant: `$Codex_Ent_${k}_${n}_M_Name;`, Variant_Localised: vl, SystemAddress: 1, Body: 9 };
    m.applyEvent(s, e);
  });
  sc('Shrubs', '03', 'Frutexa', 'Frutexa Metallicum', 'Frutexa Metallicum - Lima');
  sc('Tubus', '04', 'Tubus', 'Tubus Rosarium', 'Tubus Rosarium - Gris');
  sc('Bacterial', '01', 'Bacteria', 'Bacteria Aurasus', 'Bacteria Aurasus - Lima');
  sc('Tussocks', '02', 'Tussoc', 'Tussoc Ventusa', 'Tussoc Ventusa - Amarillo');
  bv.addBase(s, { [bv.key(18, 'Tussock Ventusa', 'Yellow')]: 1 });
  const b = derive.view(s).sysplantas.bodies.find((x) => x.id === 9);
  assert.ok(b, 'el cuerpo sale');
  assert.strictEqual(b.genera.length, 4, 'cuatro géneros, sin duplicados («Bacterium»/«Bacteria», «Tussock»/«Tussoc»): ' + b.genera.map((g) => g.name));
  assert.strictEqual(b.doneN, 4, '4 de 4 analizadas');
  assert.ok(b.genera.every((g) => g.done && g.lo != null), 'todas con valor (no «¿?»)');
  const t = b.genera.find((g) => /tussock/i.test(g.name));
  assert.strictEqual(t.species, 'Tussock Ventusa', 'especie en inglés');
  assert.strictEqual(bv.isNewSpecies(s, 'Tussock Ventusa'), false, 'la tienes en el códex aunque el diario esté en español');
  assert.strictEqual(require('../../core/bioname').english('$Codex_Ent_Tussocks_02_K_Name;', 'Tussoc Ventusa - Amarillo'), 'Tussock Ventusa - Yellow');
  const acc = {}; bv.note(acc, { event: 'ScanOrganic', ScanType: 'Analyse', Species: '$Codex_Ent_Tussocks_02_Name;', Genus_Localised: 'Tussoc', Variant_Localised: 'Tussoc Ventusa - Amarillo' }, [0, 0, 0]);
  assert.deepStrictEqual(Object.keys(acc), [bv.key(18, 'Tussock Ventusa', 'Yellow')], 'el índice guarda la especie en inglés');
});

test('nombres de plantas en otros idiomas: géneros raros y colores salen en inglés (tabla de EDMC-BioScan)', () => {
  const b = require('../../core/bioname');
  assert.strictEqual(b.english('$Codex_Ent_Sphere_Name;', 'Anémona Luteolum'), 'Luteolum Anemone');
  assert.strictEqual(b.english('$Codex_Ent_Fonticulus_03_M_Name;', 'Fonticulua upupam - Amatista').toLowerCase(), 'fonticulua upupam - amethyst');
  assert.strictEqual(b.english('$Codex_Ent_Tussocks_02_M_Name;', 'Tussock Ventusa - Gelb'), 'Tussock Ventusa - Yellow');
  assert.strictEqual(b.english('$Codex_Ent_Tussocks_02_M_Name;', 'Tussock Ventusa - Yellow'), 'Tussock Ventusa - Yellow');
  assert.ok(require('../../core/data/bio-payouts.json').values['luteolum anemone'] > 0, 'las plantas raras ya tienen pago base');
});

test('Plantas del sistema sin plantas: dice si consulta, si no hay señales conocidas o si no se pudo consultar', () => {
  const mo = require('../../core/model'); const derive = require('../../core/derive'); const { Engine } = require('../../core/engine');
  const s = mo.createState();
  mo.applyEvent(s, { timestamp: '2026-12-31T11:00:00Z', event: 'FSDJump', StarSystem: 'Col 359', SystemAddress: 7, StarPos: [1, 1, 1] });
  assert.strictEqual(derive.view(s).sysplantas.lookup, 'pending', 'recién llegado: consultando');
  s.exploration.sysBio = { address: 7, bodies: {}, partial: false };
  assert.strictEqual(derive.view(s).sysplantas.lookup, 'ok', 'consulta hecha y sin cuerpos con plantas');
  s.exploration.sysBio = { address: 7, bodies: {}, partial: true };
  assert.strictEqual(derive.view(s).sysplantas.lookup, 'partial', 'Spansh no respondió: no se afirma que no haya');
  s.exploration.sysBio = { address: 6, bodies: {}, partial: false };
  assert.strictEqual(derive.view(s).sysplantas.lookup, 'pending', 'resultado de otro sistema no vale');
  const src = require('fs').readFileSync(require('path').join(__dirname, '../renderer/overlay-sistema-ui.js'), 'utf8');
  for (const k of ['ok', 'pending', 'partial']) assert.ok(src.includes(k + ': ['), 'mensaje del estado ' + k);
  const en = require('fs').readFileSync(require('path').join(__dirname, '../renderer/i18n/en-overlays.js'), 'utf8');
  for (const k of ['No hay señales biológicas conocidas en este sistema.', 'Consultando señales biológicas…', 'No se han podido consultar los datos.']) assert.ok(en.includes(k), 'traducción: ' + k);
});

test('Plantas del sistema: una variante nueva de una especie que ya tienes (IsNewEntry) se marca como nueva al escanearla (Tussock Ignis Lime en AB 7 b)', () => {
  const mo = require('../../core/model'); const derive = require('../../core/derive'); const bv = require('../../core/biovariants');
  const s = mo.createState();
  mo.applyEvent(s, { timestamp: '2026-12-31T11:00:00Z', event: 'FSDJump', StarSystem: 'Drojo', SystemAddress: 1, StarPos: [0, 0, 0] });
  mo.applyEvent(s, { timestamp: '2026-12-31T11:00:30Z', event: 'Scan', ScanType: 'Detailed', BodyName: 'Drojo AB 7 b', BodyID: 9, SystemAddress: 1, PlanetClass: 'Rocky body', DistanceFromArrivalLS: 100, MassEM: 0.01, SurfaceGravity: 3, Landable: true });
  mo.applyEvent(s, { timestamp: '2026-12-31T11:01:00Z', event: 'SAASignalsFound', BodyName: 'Drojo AB 7 b', BodyID: 9, SystemAddress: 1, Signals: [{ Type: '$SAA_SignalType_Biological;', Count: 1 }], Genuses: [{ Genus: '$Codex_Ent_Tussocks_Genus_Name;', Genus_Localised: 'Tussock' }] });
  s.exploration.sysBio = { address: 1, bodies: { 9: [{ genus: 'Tussock', species: 'Tussock Ignis' }] }, partial: false };
  bv.addBase(s, { [bv.key(18, 'Tussock Ignis', 'Emerald')]: 1 });
  const g = () => derive.view(s).sysplantas.bodies.find((x) => x.id === 9).genera[0];
  assert.strictEqual(g().fresh, false, 'antes de escanear: la especie ya la tienes, no se marca');
  s.status.bodyName = 'Drojo AB 7 b';
  mo.applyEvent(s, { timestamp: '2026-12-31T14:13:24Z', event: 'CodexEntry', Name: '$Codex_Ent_Tussocks_03_L_Name;', Name_Localised: 'Tussock Ignis - Lime', Category: '$Codex_Category_Biology;', SubCategory: '$Codex_SubCategory_Organic_Structures;', Region: '$Codex_RegionName_18;', Latitude: 1, Longitude: 1, IsNewEntry: true });
  assert.strictEqual(g().fresh, true, 'el juego dice IsNewEntry: variante nueva -> violeta');
});

test('Plantas del sistema: «posible» (azul) hasta confirmar el género con el DSS y «nueva» (violeta) después; textos en inglés', () => {
  const fs = require('fs'); const path = require('path');
  const exo = fs.readFileSync(path.join(__dirname, '../renderer/screens/exobiologia.js'), 'utf8');
  assert.ok(/maybe = g\.fresh && !g\.confirmed && !g\.done/.test(exo), 'un género sin confirmar con el DSS solo es posible');
  assert.ok(/sure = b\.genera\.some\(\(g\) => g\.fresh && g\.confirmed/.test(exo), 'la tarjeta violeta exige un género confirmado');
  const en = fs.readFileSync(path.join(__dirname, '../renderer/i18n/en-overlays.js'), 'utf8');
  for (const k of ['☆ posible nueva', '☆ POSIBLE', ' · ☆ puede haber plantas nuevas', 'Azul ☆: posible']) assert.ok(en.includes(k), 'traducción: ' + k);
  assert.ok(/\.sy-c\.maybe/.test(fs.readFileSync(path.join(__dirname, '../renderer/overlay.css'), 'utf8')), 'estilo azul de posible');
});

test('Plantas del sistema: el rango de un planeta usa solo tantos géneros como señales (caso B 1: 5 señales, 8 géneros; SrvSurvey da 7,66–37,6 M)', () => {
  const sp = require('../../core/sysplantas'); const bp = require('../../core/biopredict');
  const V = { Stratum: 19010800, Aleoida: 7252500, Tubus: 5727600, Tussock: 3250000, Concha: 2352000, Fungoida: 1670000, Frutexa: 1630000, Bacterium: 1000000 };
  const LO = { Tussock: 1000000 };
  const pred = Object.keys(V).map((g) => ({ genus: g, species: g + ' x' }));
  const state = { exploration: { system: { address: 1, name: 'Grea' }, bioValues: {}, unsold: { bio: [] }, sysBio: null }, bio: {}, bioVariants: {}, bioScans: [] };
  // valores por especie: min y max del género (Tussock tiene dos especies)
  state.exploration.bioValues = Object.fromEntries(Object.entries(V).map(([g, v]) => ['n:' + g.toLowerCase() + ' x', v]));
  const explo = { system: { total: 3 }, bodies: [{ id: 5, name: 'Grea B 1', kind: 'planet', bio: 5, genuses: [], predSpecies: pred }] };
  const v = sp.view(state, explo).bodies[0];
  const near = (a, b) => Math.abs(a - b) < 200000;
  assert.ok(near(v.hi, 19010800 + 7252500 + 5727600 + 3250000 + 2352000), 'máximo: los 5 más caros, no los 8: ' + v.hi);
  assert.ok(near(v.lo, 1000000 + 1630000 + 1670000 + 2352000 + 3250000), 'mínimo: los 5 más baratos, no la suma de los 8: ' + v.lo);
  assert.ok(v.lo < v.hi / 2, 'el mínimo ya no casi coincide con el máximo');
});

test('overlays de brújula y de muestras: ajustes válidos', () => {
  const op = require('../../core/overlayprefs');
  assert.strictEqual(op.clean('brujulaOverlay.frame', true), true); assert.strictEqual(op.clean('exoOverlay.x', 40), 40);
  assert.strictEqual(op.clean('exoOverlay.onlyMarket', true), undefined); assert.strictEqual(op.clean('otroOverlay.x', 1), undefined);
});

test('overlay de plantas del sistema: ajustes válidos y valores del caso real (planeta 5: 20,7 M)', () => {
  const op = require('../../core/overlayprefs');
  assert.strictEqual(op.clean('sysOverlay.enabled', false), false); assert.strictEqual(op.clean('sysOverlay.scale', 120), 120); assert.strictEqual(op.clean('sysOverlay.x', 500), undefined);
  const sp = require('../../core/sysplantas');
  assert.deepStrictEqual([null, 2.9e6, 3e6, 6.9e6, 7e6, 11.9e6, 12e6].map(sp.bars), [0, 1, 2, 2, 3, 3, 4]);
  const state = { location: { system: 'Syn X' }, bioVariants: { '5|stratum tectonicas|lime': 1 }, bio: {},
    exploration: { system: { address: 1, name: 'Syn X' }, bioValues: {}, unsold: { bio: [
      { system: 1, body: 5, genus: 'Bacterium', name: 'Bacterium Cerbrus', variant: 'Bacterium Cerbrus - Lime' }, { system: 1, body: 5, genus: 'Stratum', name: 'Stratum Tectonicas', variant: 'Stratum Tectonicas - Emerald' }] } } };
  const explo = { system: { total: 9 }, bodies: [
    { id: 5, name: 'Syn X 5', kind: 'planet', bio: 2, genuses: [{ key: '$Codex_Ent_Bacterial_Genus_Name;' }, { key: '$Codex_Ent_Stratum_Genus_Name;' }],
      predSpecies: [{ genus: 'Bacterium', species: 'Bacterium Cerbrus' }, { genus: 'Stratum', species: 'Stratum Tectonicas' }, { genus: 'Stratum', species: 'Stratum Frigus' }] },
    { id: 7, name: 'Syn X 7', kind: 'planet', bio: 3, predSpecies: [{ genus: 'Tussock', species: 'Tussock Ventusa' }, { genus: 'Tussock', species: 'Tussock Stigmasis' }, { genus: 'Fungoida', species: 'Fungoida Setisis' }] },
    { id: 8, name: 'Syn X 8', kind: 'planet', bio: 0 }, { id: 1, name: 'Syn X A', kind: 'star', bio: 0 }] };
  const v = sp.view(state, explo);
  assert.strictEqual(v.bodies.length, 2, 'solo los cuerpos con señales biológicas');
  const b5 = v.bodies.find((b) => b.id === 5);
  assert.strictEqual(b5.short, '5'); assert.strictEqual(b5.allDone, true);
  assert.strictEqual(b5.lo, 20700600, 'Bacterium Cerbrus 1,69 M + Stratum Tectonicas 19,01 M = 20,7 M'); assert.strictEqual(b5.hi, 20700600);
  assert.deepStrictEqual(b5.genera.map((g) => [g.name, g.variant, g.done]), [['Stratum', 'Emerald', true], ['Bacterium', 'Lime', true]]);
  const b7 = v.bodies.find((b) => b.id === 7);
  assert.strictEqual(b7.allDone, false); assert.ok(b7.genera.some((g) => g.name === 'Tussock' && g.lo === 3227700 && g.hi === 19010800 && g.bars === 4 && !g.confirmed), 'varias especies posibles: mínimo y máximo');
  assert.ok(b7.fresh, 'especies que nunca has analizado'); assert.strictEqual(v.bodies[0].id, 5, 'ordenados por valor máximo (20,7 M antes que 20,68 M)');
  assert.strictEqual(v.lo, 20700600 + b7.lo); assert.strictEqual(v.signals, 5);
  assert.strictEqual(sp.view({ ...state, exploration: { ...state.exploration, unsold: { bio: [] } } }, { bodies: [] }).bodies.length, 0, 'sin plantas no hay nada que enseñar');
});

test('overlays que no se pisan: se aparta el que llegó después, al hueco libre más cercano', () => {
  const L = require('../../core/overlaylayout'); const wa = { x: 0, y: 0, width: 1920, height: 1080 };
  const sys = { key: 'sysOverlay', prefs: { x: 0, y: 0, scale: 100 }, size: { w: 340, h: 529 }, since: 1 };
  const exo = { key: 'exoOverlay', prefs: { x: 0, y: 30, scale: 100 }, size: { w: 340, h: 588 }, since: 2 };
  let r = L.resolve({ items: [sys, exo], wa });
  assert.deepStrictEqual(Object.keys(r.over), ['exoOverlay'], 'el que llegó después se aparta');
  assert.strictEqual(r.moved[0].blockers[0], 'sysOverlay'); assert.strictEqual(L.direction(r.moved[0]), 'a la derecha');
  const rects = [sys, { ...exo, prefs: { ...exo.prefs, ...r.over.exoOverlay } }].map((i) => require('../../core/overlayprefs').place(i.prefs, i.size, wa, 20));
  assert.ok(!L.overlaps(rects[0], rects[1]), 'ya no se tocan');
  assert.deepStrictEqual(L.resolve({ items: [{ ...sys, since: 3 }, exo], wa }).moved[0].key, 'sysOverlay', 'si el de sistema llega después, es él quien se aparta');
  assert.deepStrictEqual(L.resolve({ items: [sys, { ...exo, prefs: { x: 100, y: 0, scale: 100 } }], wa }).moved, [], 'sin solape no se mueve nadie');
  assert.deepStrictEqual(L.resolve({ items: [sys, exo], wa, ignore: new Set([L.pairKey('sysOverlay', 'exoOverlay')]) }).moved, [], 'un par que dejaste pisarse no se toca');
  // pantalla pequeña: si no cabe sin encoger, se encoge
  const small = { x: 0, y: 0, width: 800, height: 600 };
  r = L.resolve({ items: [{ ...sys, size: { w: 340, h: 400 } }, { ...exo, size: { w: 340, h: 400 } }], wa: small });
  assert.ok(r.moved.length === 1 && (!r.over.exoOverlay.scale || r.over.exoOverlay.scale <= 100));
});

testAsync('overlays que no se pisan: aviso en el juego, Ctrl+Alt+G guarda y Ctrl+Alt+Z recuerda dejarlos como estaban', () => {
  const keys = {}; const saved = []; const avoid = []; let avisos = 0;
  class FakeWin { constructor() { this.destroyed = false; this.webContents = { isLoading: () => false, send: () => { avisos += 1; }, once() {} }; } removeMenu() {} setIgnoreMouseEvents() {} setAlwaysOnTop() {} on() {} loadFile() {} setBounds() {} showInactive() {} hide() {} close() {} isDestroyed() { return this.destroyed; } }
  const prefsObj = { sysOverlay: { x: 0, y: 0, scale: 100 }, exoOverlay: { x: 0, y: 30, scale: 100 }, overlayAvoid: { enabled: true, ignore: [], sig: '' } };
  const mgr = require('../overlay-layout').create({ BrowserWindow: FakeWin, screen: { getPrimaryDisplay: () => ({ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }) },
    globalShortcut: { register: (k, f) => { keys[k] = f; return true; }, unregister: (k) => { delete keys[k]; } }, prefs: () => prefsObj, logLine: () => {},
    saveOverlayPrefs: (m) => saved.push(m), saveAvoid: (v) => { avoid.push(v); Object.assign(prefsObj.overlayAvoid, v); } });
  const ov = (key, prefs, size, since) => ({ state: () => ({ key, visible: true, size, since, prefs }), place() {} });
  mgr.register('sysOverlay', ov('sysOverlay', prefsObj.sysOverlay, { w: 340, h: 529 }, 1)); mgr.register('exoOverlay', ov('exoOverlay', prefsObj.exoOverlay, { w: 340, h: 588 }, 2));
  mgr.changed();
  return new Promise((res) => setTimeout(() => {
    assert.deepStrictEqual(mgr.effective('exoOverlay', prefsObj.exoOverlay).x, 25, 'el de muestras se aparta');
    assert.strictEqual(mgr.effective('sysOverlay', prefsObj.sysOverlay).x, 0, 'el de sistema no se mueve');
    assert.ok(keys['CommandOrControl+Alt+G'] && keys['CommandOrControl+Alt+Z'], 'atajos del aviso activos'); assert.ok(avisos >= 1, 'sale el aviso');
    keys['CommandOrControl+Alt+Z']();
    assert.strictEqual(avoid.length, 1); assert.deepStrictEqual(avoid[0].ignore, ['exoOverlay+sysOverlay']);
    setTimeout(() => {
      assert.strictEqual(mgr.effective('exoOverlay', prefsObj.exoOverlay).x, 0, 'dejado como estaba');
      assert.ok(!keys['CommandOrControl+Alt+G'], 'sin aviso, sin atajos');
      mgr.dispose(); res();
    }, 200);
  }, 250));
});

test('#49 exobiología: nombres de especie sin repetir el género (Sinuous Tubers, Anemone)', () => {
  const bp = require('../../core/biopredict');
  // propiedades con los nombres que lee predict() (los de bodyProps)
  const props = { PlanetClass: 'Rocky body', SurfaceGravity: 0.2, SurfaceTemperature: 300, SurfacePressure: 0, AtmosphereType: 'None', Atmosphere: '', Volcanism: 'minor rocky magma volcanism', Region: '18', Star: ['F'], PrimaryStar: 'F', DistanceFromArrivalLS: 500 };
  const all = bp.predict(props, {});
  const names = all.map((p) => p.species);
  assert.ok(names.includes('Roseum Brain Tree'), `Brain Trees: ${names}`);
  assert.ok(names.includes('Roseum Sinuous Tubers') && names.includes('Bark Mounds'));
  for (const p of all) assert.ok(!/Brain Trees /.test(p.species) && !/(\b\w+ \w+ \w+)\s+\1/.test(p.species) && !/Tubers .*Tubers/.test(p.species), `nombre repetido: ${p.species}`);
  // especie ya muestreada: se indexa por el género real (de varias palabras) y filtra solo ese género
  const f = bp.predict(props, { species: { 'Brain Trees': 'Gypseeum Brain Tree' } });
  const fb = f.filter((p) => p.genus === 'Brain Trees').map((p) => p.species);
  assert.deepStrictEqual(fb, ['Gypseeum Brain Tree'], `filtrado por especie: ${fb}`);
  assert.ok(f.some((p) => p.genus === 'Bark Mounds'), 'los demás géneros no se tocan');
  assert.ok(f.length < all.length, 'el filtro quita especies');
  // especie de una palabra: lleva el género delante
  const co2 = bp.predict({ PlanetClass: 'Rocky body', SurfaceGravity: 0.15, SurfaceTemperature: 180, SurfacePressure: 0.015, Atmosphere: 'thin carbon dioxide', AtmosphereType: 'CarbonDioxide', AtmosphereComposition: { CarbonDioxide: 100 }, Materials: { iron: 20 }, Region: '18', Star: ['F'],PrimaryStar: 'F', DistanceFromArrivalLS: 500 }, {});
  assert.ok(co2.some((p) => /^Bacterium \w+$/.test(p.species)), `Bacterium con nombre completo: ${co2.map((p) => p.species)}`);
});

test('minería: las zonas de minería del escaneo se cuentan con la misma clave que Spansh', () => {
  const m = require('../../core/model');
  const s = m.createState();
  m.applyEvent(s, { timestamp: '2026-11-26T14:04:01Z', event: 'SAASignalsFound', BodyName: 'Pegasi Sector IH-V c2-28 A 1', BodyID: 6, SystemAddress: 7780098314962, Signals: [{ Type: '$PlanetaryMiningLocation_Name;', Type_Localised: 'Planetary Mining Location', Count: 9 }, { Type: '$SAA_SignalType_Human;', Type_Localised: 'Human', Count: 1 }] });
  const sig = s.bodies['Pegasi Sector IH-V c2-28 A 1'].signals;
  assert.strictEqual(sig.find((x) => x.key === 'planetary mining location').count, 9);
  assert.strictEqual(sig.find((x) => x.key === 'human').count, 1);
  m.applyStatus(s, { Destination: { System: 7780098314962, Body: 6, Name: '$SAA_Unknown_Signal:#type=$SAA_SignalType_PlanetaryMiningLocation;:#index=3;', Name_Localised: 'Planetary Mining Location 3' } }, {});
  assert.strictEqual(s.destination.raw.includes('#index=3'), true);
});

test('exobiología: en la Nomad (LaunchVessel lander01) la app va a Exobiología', () => {
  const m = require('../../core/model'); const d = require('../../core/derive');
  const s = m.createState();
  m.applyEvent(s, { timestamp: '2026-11-26T14:32:12Z', event: 'LaunchVessel', VesselType: 'lander01', VesselType_Localised: 'Nomad', Loadout: 'starter', ID: 31, PlayerControlled: true });
  m.applyStatus(s, { Latitude: -38.1, Longitude: -43.3, BodyName: 'Pegasi Sector JN-S b4-7 C 5', PlanetRadius: 6071556 }, { isInSRV: 'true', hasLatLong: 'true' });
  const fm = d.flightMode(s);
  assert.strictEqual(fm.section, 'exobiologia'); assert.strictEqual(fm.label, 'En la Nomad');
  m.applyEvent(s, { timestamp: '2026-11-26T14:40:00Z', event: 'DockVessel', ID: 31 });
  assert.strictEqual(s.srv.type, null);
});

test('minería: con el Rhino siempre es Minería, aunque el cuerpo tenga biología', () => {
  const m = require('../../core/model'); const d = require('../../core/derive');
  const s = m.createState();
  m.applyEvent(s, { timestamp: '2026-11-26T15:00:00Z', event: 'SAASignalsFound', BodyName: 'B 1', BodyID: 3, SystemAddress: 1, Signals: [{ Type: '$SAA_SignalType_Biological;', Count: 3 }, { Type: '$PlanetaryMiningLocation_Name;', Count: 5 }] });
  m.applyEvent(s, { timestamp: '2026-11-26T15:01:00Z', event: 'LaunchSRV', SRVType: 'mev_rhino', SRVType_Localised: 'SRV Rhino', Loadout: 'starter', ID: 26, PlayerControlled: true });
  m.applyStatus(s, { Latitude: 1, Longitude: 2, BodyName: 'B 1', PlanetRadius: 1000000 }, { isInSRV: 'true', hasLatLong: 'true' });
  assert.strictEqual(d.flightMode(s).section, 'mineria');
  m.applyEvent(s, { timestamp: '2026-11-26T15:02:00Z', event: 'DockSRV', ID: 26 });
  m.applyEvent(s, { timestamp: '2026-11-26T15:03:00Z', event: 'LaunchSRV', SRVType: 'testbuggy', SRVType_Localised: 'SRV Scarab', ID: 13 });
  assert.strictEqual(d.flightMode(s).section, 'exobiologia', 'Scarab en un cuerpo con biología');
});

test('comercio: coste de la bodega, margen y méritos de Powerplay al vender', () => {
  const m = require('../../core/model'); const T = require('../../core/trade');
  const s = m.createState();
  const ev = (e) => m.applyEvent(s, { timestamp: '2026-11-26T16:00:00Z', ...e });
  ev({ event: 'LoadGame', timestamp: '2026-11-26T15:00:00Z' });
  ev({ event: 'Powerplay', Power: 'Li Yong-Rui', Rank: 265, Merits: 1 });
  ev({ event: 'Location', StarSystem: 'Mio', SystemAddress: 1, ControllingPower: 'Li Yong-Rui', PowerplayState: 'Stronghold', Docked: false });
  ev({ event: 'MarketBuy', Type: 'gold', Type_Localised: 'Gold', Count: 10, BuyPrice: 40000, TotalCost: 400000 });
  ev({ event: 'MarketBuy', Type: 'biowaste', Count: 10, BuyPrice: 50, TotalCost: 500 });
  ev({ event: 'MiningRefined', Type: '$painite_name;', Type_Localised: 'Painite' });
  m.applyCargo(s, { Count: 21, Inventory: [{ Name: 'gold', Name_Localised: 'Gold', Count: 10 }, { Name: 'biowaste', Count: 10 }, { Name: 'painite', Name_Localised: 'Painite', Count: 1 }] });
  ev({ event: 'Docked', StationName: 'Puerto', StationType: 'Coriolis', StarSystem: 'Mio', SystemAddress: 1, MarketID: 5 });
  m.applyMarket(s, { MarketID: 5, StationName: 'Puerto', StarSystem: 'Mio', Items: [
    { Name: '$gold_name;', Name_Localised: 'Gold', BuyPrice: 0, SellPrice: 57000, MeanPrice: 47000, Stock: 0, Demand: 500 },
    { Name: '$biowaste_name;', Name_Localised: 'Biowaste', BuyPrice: 0, SellPrice: 60, MeanPrice: 400, Stock: 0, Demand: 50 },
    { Name: '$painite_name;', Name_Localised: 'Painite', BuyPrice: 0, SellPrice: 60000, MeanPrice: 50000, Stock: 0, Demand: 50 },
    { Name: '$tea_name;', Name_Localised: 'Tea', BuyPrice: 1000, SellPrice: 900, MeanPrice: 1800, Stock: 900, Demand: 0 } ] });
  let v = require('../../core/derive').view(s).trade;
  assert.strictEqual(v.pp.kind, 'reinforcement'); assert.strictEqual(v.pp.finance, true, 'Li Yong-Rui: Finanzas en refuerzo');
  const by = Object.fromEntries(v.cargo.map((c) => [c.key, c]));
  assert.strictEqual(by.gold.paid, 40000); assert.strictEqual(by.gold.merit.ok, true, 'oro: 42 % de margen');
  assert.strictEqual(by.biowaste.merit.ok, false, 'residuos: 20 %');
  assert.strictEqual(by.painite.merit.ok, true, 'minado aquí');
  assert.strictEqual(v.market.cheap[0].name, 'Tea');
  ev({ event: 'MarketSell', Type: 'gold', Count: 10, SellPrice: 57000, TotalSale: 570000, AvgPricePaid: 40000 });
  v = require('../../core/derive').view(s).trade;
  assert.strictEqual(v.session.profit, 170000); assert.strictEqual(s.trade.costs.gold, undefined);
  s.status.flags = {}; s.location.docked = true; s.station = s.station || {};
  ev({ event: 'Market', StationName: 'Puerto', MarketID: 5 });
  assert.strictEqual(require('../../core/derive').flightMode(s).section, 'comercio');
  assert.strictEqual(T.meritFor({ kind: 'undermining', power: 'X' }, { sell: 300 }, 1000, false).ok, true, 'socavar: menos de 500 CR/t');
});

test('colonización: la construcción toma el nombre nuevo cuando lo cambias', () => {
  const m = require('../../core/model');
  const s = m.createState();
  const ev = (e) => m.applyEvent(s, { timestamp: '2026-11-20T10:00:00Z', ...e });
  ev({ event: 'Docked', StationName: 'Orbital Construction Site: Watabe Depot', StationType: 'SpaceConstructionDepot', StarSystem: 'P', MarketID: 3951365378 });
  ev({ event: 'ColonisationConstructionDepot', MarketID: 3951365378, ConstructionProgress: 0.05, ResourcesRequired: [{ Name: '$steel_name;', RequiredAmount: 100, ProvidedAmount: 5 }] });
  assert.ok(/Watabe/.test(s.colonisation.depots['3951365378'].name));
  ev({ event: 'Docked', timestamp: '2026-11-26T16:07:01Z', StationName: "Orbital Construction Site: Sisters'  Pride", StationType: 'SpaceConstructionDepot', StarSystem: 'P', MarketID: 3951365378 });
  assert.strictEqual(s.colonisation.depots['3951365378'].name, "Orbital Construction Site: Sisters' Pride");
  ev({ event: 'ColonisationConstructionDepot', MarketID: 3951365378, ConstructionProgress: 0.08, ResourcesRequired: [{ Name: '$steel_name;', RequiredAmount: 100, ProvidedAmount: 8 }] });
  assert.strictEqual(s.colonisation.depots['3951365378'].name, "Orbital Construction Site: Sisters' Pride");
});

test('powerplay: adquisición (120.000 PC, disputado a 35.000) y puntos de control de tus méritos', () => {
  const m = require('../../core/model');
  const d = require('../../core/derive');
  const s = m.createState();
  const now = Date.parse('2026-11-27T12:00:00Z');
  const ev = (e) => m.applyEvent(s, { timestamp: '2026-11-27T10:00:00Z', ...e });
  ev({ event: 'Powerplay', Power: 'Li Yong-Rui', Rank: 100, Merits: 1000 });
  ev({ event: 'FSDJump', StarSystem: 'Acq', SystemAddress: 9, Population: 1000, PowerplayState: 'Unoccupied', PowerplayConflictProgress: [{ Power: 'Archon Delaine', ConflictProgress: 0.3 }, { Power: 'Li Yong-Rui', ConflictProgress: 0.5 }] });
  ev({ event: 'PowerplayMerits', Power: 'Li Yong-Rui', MeritsGained: 400, TotalMerits: 1400 });
  ev({ event: 'MultiSellExplorationData', timestamp: '2026-11-27T10:05:00Z', Discovered: [], BaseValue: 1, Bonus: 0, TotalEarnings: 1 });
  ev({ event: 'PowerplayMerits', timestamp: '2026-11-27T10:05:20Z', Power: 'Li Yong-Rui', MeritsGained: 600, TotalMerits: 2000 });
  const p = d.powerplayView(s, now);
  assert.ok(p.acquisition, 'hay adquisición');
  assert.strictEqual(p.acquisition.powers[0].power, 'Li Yong-Rui');
  assert.strictEqual(p.acquisition.powers[0].cp, 60000);
  assert.strictEqual(p.acquisition.powers[0].toClaim, 60000);
  assert.strictEqual(p.acquisition.contested, true, 'dos potencias por encima de 35.000');
  assert.strictEqual(p.cycle[0].system, 'Acq');
  assert.strictEqual(p.cycle[0].merits, 1000);
  assert.strictEqual(p.cycle[0].cp, 200, '400 ÷ 4 + 600 ÷ 6 (exploración)');
  assert.strictEqual(p.pilot.sessionCp, 200);
});

test('SRV: nave aparcada, despedida y materiales recogidos en la salida', () => {
  const m = require('../../core/model');
  const d = require('../../core/derive');
  const s = m.createState();
  const ev = (e) => m.applyEvent(s, { timestamp: '2026-11-27T10:00:00Z', ...e });
  ev({ event: 'Materials', Raw: [{ Name: 'iron', Count: 100 }], Manufactured: [], Encoded: [] });
  ev({ event: 'Touchdown', PlayerControlled: true, Latitude: 10, Longitude: 20, Body: 'B 1', BodyID: 3 });
  ev({ event: 'LaunchSRV', SRVType: 'testbuggy', SRVType_Localised: 'SRV Scarab', PlayerControlled: true });
  ev({ event: 'MaterialCollected', Category: 'Raw', Name: 'iron', Count: 4 });
  let V = d.view(s).srv;
  assert.strictEqual(V.name, 'Scarab');
  assert.strictEqual(V.ship.present, true);
  assert.strictEqual(V.raw.find((x) => x.key === 'iron').count, 104);
  assert.strictEqual(V.raw.find((x) => x.key === 'iron').got, 4);
  ev({ event: 'Liftoff', PlayerControlled: false, Body: 'B 1', BodyID: 3 });
  assert.strictEqual(d.view(s).srv.ship.present, false, 'despedida: en órbita');
  ev({ event: 'Touchdown', PlayerControlled: false, Latitude: 11, Longitude: 21, Body: 'B 1', BodyID: 3 });
  assert.strictEqual(d.view(s).srv.ship.lat, 11, 'vuelve donde aterriza');
  ev({ event: 'DockSRV', SRVType: 'testbuggy' });
  V = d.view(s).srv;
  assert.strictEqual(V.deployed, false);
  assert.strictEqual(V.collected.length, 0);
});

test('CMDR: rangos, reputación y flota con los cambios de nave', () => {
  const m = require('../../core/model');
  const d = require('../../core/derive');
  const C = require('../../core/cmdr');
  assert.strictEqual(C.rankName('Trade', 13), 'Élite V');
  assert.strictEqual(C.rankName('Federation', 14), 'Almirante');
  assert.strictEqual(C.repLevel(99), 'Aliado');
  const s = m.createState();
  const ev = (e) => m.applyEvent(s, { timestamp: '2026-11-27T10:00:00Z', ...e });
  ev({ event: 'Rank', Combat: 6, Trade: 13, Explore: 7, Soldier: 5, Exobiologist: 7, Empire: 9, Federation: 13, CQC: 0 });
  ev({ event: 'Progress', Combat: 73, Trade: 100, Explore: 9, Soldier: 72, Exobiologist: 0, Empire: 29, Federation: 90, CQC: 0 });
  ev({ event: 'Docked', StationName: 'A', StarSystem: 'S1', MarketID: 1, StationType: 'Coriolis' });
  ev({ event: 'StoredShips', StationName: 'A', StarSystem: 'S1', ShipsHere: [{ ShipID: 2, ShipType: 'python', Name: 'Pi', Value: 10 }], ShipsRemote: [{ ShipID: 3, ShipType: 'adder', StarSystem: 'S2', Value: 5 }] });
  ev({ event: 'Loadout', Ship: 'anaconda', ShipID: 1, ShipName: 'Ana', HullValue: 100, ModulesValue: 50, Modules: [] });
  ev({ event: 'ShipyardSwap', ShipType: 'python', ShipID: 2, StoreOldShip: 'anaconda', StoreShipID: 1 });
  ev({ event: 'Loadout', Ship: 'python', ShipID: 2, ShipName: 'Pi', HullValue: 8, ModulesValue: 2, Modules: [] });
  const V = d.view(s).cmdr;
  assert.strictEqual(V.ranks.find((r) => r.kind === 'Combat').name, 'Peligroso');
  assert.strictEqual(V.ranks.find((r) => r.kind === 'Combat').next, 'Letal');
  assert.deepStrictEqual(V.fleet.map((x) => x.id), [2, 3, 1], 'la actual primero; la Anaconda se queda en A');
  assert.strictEqual(V.fleet.find((x) => x.id === 1).station, 'A');
});

test('Carrier para Twitch: frase, ajustes y archivo de texto', () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const m = require('../../core/model'); const C = require('../../core/carrier');
  const s = m.createState();
  const ev = (e) => m.applyEvent(s, { timestamp: '2026-11-27T10:00:00Z', ...e });
  assert.strictEqual(C.twitchText(C.view(s)), 'Todavía no sé dónde está mi carrier.');
  ev({ event: 'CarrierLocation', CarrierType: 'FleetCarrier', CarrierID: 7, StarSystem: 'Merope', SystemAddress: 1, BodyID: 2 });
  ev({ event: 'CarrierStats', CarrierID: 7, Callsign: 'K7X-42Z', Name: 'ESPERANZA', DockingAccess: 'all', FuelLevel: 812, Crew: [] });
  assert.strictEqual(C.twitchText(C.view(s)), 'Mi carrier ESPERANZA (K7X-42Z) está en Merope.');
  ev({ event: 'CarrierJumpRequest', CarrierType: 'FleetCarrier', CarrierID: 7, SystemName: 'Sol', SystemAddress: 3, DepartureTime: '2099-01-01T21:45:00Z' });
  assert.ok(/^Mi carrier ESPERANZA \(K7X-42Z\) está en Merope\. Salto a Sol programado a las \d\d:\d\d\.$/.test(C.twitchText(C.view(s))));
  assert.strictEqual(C.twitchText(C.view(s), '{nombre}: {combustible}\n{sistema} {nada}'), 'ESPERANZA: 812 t de tritio {sistema}'.replace('{sistema}', 'Merope {nada}'), 'una sola línea; las etiquetas desconocidas se dejan');
  assert.strictEqual(C.twitchClean('carrierTwitch.enabled', true), true);
  assert.strictEqual(C.twitchClean('carrierTwitch.enabled', 'si'), undefined);
  assert.strictEqual(C.twitchClean('carrierTwitch.template', 'a\nb'), 'a b');
  assert.strictEqual(C.twitchClean('carrierTwitch.file', 'C:\\Users\\x\\carrier.txt'), 'C:\\Users\\x\\carrier.txt');
  assert.strictEqual(C.twitchClean('carrierTwitch.file', 'a|b'), undefined);
  assert.strictEqual(C.twitchClean('carrierTwitch.otro', 1), undefined);
  // el archivo: solo se escribe si está activado, solo cuando la frase cambia y se crea la carpeta
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edb-ctw-'));
  const P = { carrierTwitch: { enabled: false, file: '', template: '' } };
  const W = require('../carrier-twitch').create({ prefs: () => P, documentsDir: () => dir, getState: () => s });
  const f = path.join(dir, 'ED BUBBLE', 'carrier.txt');
  assert.strictEqual(W.write(), false); assert.ok(!fs.existsSync(f), 'desactivado: no escribe');
  P.carrierTwitch.enabled = true;
  assert.strictEqual(W.write(), true);
  assert.ok(fs.readFileSync(f, 'utf8').startsWith('Mi carrier ESPERANZA (K7X-42Z) está en Merope.'));
  assert.strictEqual(W.write(), false, 'sin cambios no reescribe');
  ev({ event: 'CarrierJumpCancelled', CarrierType: 'FleetCarrier', CarrierID: 7 });
  assert.strictEqual(W.write(), true); assert.strictEqual(fs.readFileSync(f, 'utf8'), 'Mi carrier ESPERANZA (K7X-42Z) está en Merope.\n');
  P.carrierTwitch.file = path.join(dir, 'otra', 'x.txt');
  assert.strictEqual(W.write(), true); assert.ok(fs.existsSync(P.carrierTwitch.file), 'otra ruta: crea la carpeta');
  P.carrierTwitch.file = path.join(f, 'no-se-puede.txt'); // «carrier.txt» es un archivo: no puede ser carpeta
  assert.strictEqual(W.write(), false); assert.ok(W.info().error, 'el fallo se explica en la interfaz');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Carrier: estadísticas, salto programado, tritio y carrier de otro', () => {
  const m = require('../../core/model');
  const C = require('../../core/carrier');
  const s = m.createState();
  const ev = (e) => m.applyEvent(s, { timestamp: '2026-11-27T10:00:00Z', ...e });
  ev({ event: 'CarrierLocation', CarrierType: 'FleetCarrier', CarrierID: 7, StarSystem: 'A', SystemAddress: 1, BodyID: 2 });
  ev({ event: 'CarrierLocation', CarrierType: 'SquadronCarrier', CarrierID: 9, StarSystem: 'Q', SystemAddress: 5, BodyID: 1 });
  ev({ event: 'CarrierStats', CarrierID: 7, Callsign: 'X1Y-23Z', Name: 'NAVE', DockingAccess: 'all', AllowNotorious: false, FuelLevel: 500, JumpRangeCurr: 500, SpaceUsage: { TotalCapacity: 25000, Crew: 1000, Cargo: 10, FreeSpace: 23990 }, Finance: { CarrierBalance: 100 }, Crew: [{ CrewRole: 'Refuel', Activated: true, Enabled: true, CrewName: 'Ana' }] });
  ev({ event: 'CarrierJumpRequest', CarrierType: 'FleetCarrier', CarrierID: 7, SystemName: 'B', SystemAddress: 3, DepartureTime: '2026-11-27T10:15:00Z' });
  let V = C.view(s, Date.parse('2026-11-27T10:05:00Z'));
  assert.strictEqual(V.jump.system, 'B');
  assert.strictEqual(V.jump.left, 600000);
  assert.strictEqual(V.location.system, 'A');
  V = C.view(s, Date.parse('2026-11-27T10:20:00Z'));
  assert.strictEqual(V.location.system, 'B', 'pasada la hora de salida, ya está en B');
  ev({ event: 'CarrierJump', StarSystem: 'Z', MarketID: 99 });
  assert.strictEqual(C.view(s, Date.parse('2026-11-27T10:20:00Z')).location.system, 'B', 'el carrier de otro no mueve el tuyo');
  ev({ event: 'CarrierDepositFuel', CarrierID: 7, Amount: 100, Total: 600 });
  ev({ event: 'CarrierDepositFuel', CarrierID: 7, Amount: 100, Total: 600 });
  V = C.view(s);
  assert.strictEqual(V.fuel, 600);
  assert.strictEqual(V.log.filter((x) => /Tritio/.test(x.text)).length, 1, 'sin duplicados al repasar el historial');
  assert.strictEqual(V.squadron.system, 'Q');
  assert.strictEqual(V.docking, 'Todos');
});

test('controles: la misma tecla en la nave y en la cámara libre no cuenta como repetida', () => {
  const a = require('../../core/actions');
  const k = (key) => ({ key, modifiers: [] });
  const binds = { GalaxyMapOpen: k('Key_L'), FreeCamSpeedInc: k('Key_L'), CamZoomIn: k('Key_Insert'), CamZoomOut: k('Key_Delete'), UI_Up: k('Key_W'), UI_Right: k('Key_D'), UI_Select: k('Key_L') };
  const c = a.checkControls({ binds, otherDevices: new Set() });
  const plot = c.groups.find((g) => g.name === 'Trazar ruta');
  assert.strictEqual(c.items.find((x) => x.action === 'FreeCamSpeedInc').status, 'ok');
  assert.strictEqual(c.items.find((x) => x.action === 'GalaxyMapOpen').status, 'shared', 'con otra tecla de la nave sí choca');
  assert.ok(plot.ready < plot.total);
});

test('#27: al despegar de una estación orbital junto a un planeta no salta a Órbita', () => {
  const m = require('../../core/model');
  const d = require('../../core/derive');
  const s = m.createState();
  const ev = (e) => m.applyEvent(s, { timestamp: '2026-11-27T19:00:00Z', ...e });
  ev({ event: 'FSDJump', StarSystem: 'P', SystemAddress: 1, StarPos: [0, 0, 0] });
  ev({ event: 'SupercruiseExit', StarSystem: 'P', SystemAddress: 1, Body: 'P A 2', BodyID: 7, BodyType: 'Planet' });
  ev({ event: 'Docked', StationName: 'Sitio', StationType: 'SpaceConstructionDepot', StarSystem: 'P', SystemAddress: 1, MarketID: 5 });
  ev({ event: 'Undocked', StationName: 'Sitio', StationType: 'SpaceConstructionDepot', MarketID: 5 });
  s.status.flags = { isInMainShip: true, isShieldsUp: true };
  assert.notStrictEqual(d.flightMode(s).section, 'orbita');
  assert.strictEqual(s.location.approach.body, 'P A 2', 'sigue sabiendo el cuerpo cercano para Spansh');
  ev({ event: 'ApproachBody', StarSystem: 'P', SystemAddress: 1, Body: 'P A 2', BodyID: 7 });
  assert.strictEqual(d.flightMode(s).section, 'orbita', 'con ApproachBody sí');
});

test('#28: Carrier recupera la gestión (CarrierStats) de un diario antiguo', () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const { Engine } = require('../../core/engine');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edb-fc-'));
  fs.writeFileSync(path.join(dir, 'Journal.2026-01-01T000000.01.log'), JSON.stringify({ timestamp: '2026-01-01T00:00:00Z', event: 'CarrierStats', CarrierID: 7, Callsign: 'AAA-111', Name: 'VIEJO', FuelLevel: 100 }) + '\n' + JSON.stringify({ timestamp: '2026-01-01T01:00:00Z', event: 'CarrierStats', CarrierID: 7, Callsign: 'AAA-111', Name: 'NUEVO', FuelLevel: 200 }) + '\n');
  fs.writeFileSync(path.join(dir, 'Journal.2026-11-27T000000.01.log'), JSON.stringify({ timestamp: '2026-11-27T00:00:00Z', event: 'CarrierLocation', CarrierType: 'FleetCarrier', CarrierID: 7, StarSystem: 'A', SystemAddress: 1, BodyID: 1 }) + '\n');
  const e = new Engine({ folder: dir });
  require('../../core/carrier').apply(e.state, { timestamp: '2026-11-27T00:00:00Z', event: 'CarrierLocation', CarrierType: 'FleetCarrier', CarrierID: 7, StarSystem: 'A', SystemAddress: 1, BodyID: 1 });
  assert.strictEqual(e.findOldCarrierStats(), true);
  assert.strictEqual(e.state.carrier.own.name, 'NUEVO', 'el más reciente de ese diario');
  assert.strictEqual(e.state.carrier.own.fuel, 200);
  assert.strictEqual(e.findOldCarrierStats(), false, 'ya tiene datos: no vuelve a buscar');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('colonización: se deduce qué se construye por las mercancías que pide (Dodec)', () => {
  const c = require('../../core/colcosts');
  const dodec = c.costList().find((x) => x.en === 'Dodec Starport');
  const res = dodec.cargo.map((x) => ({ key: x.key, required: Math.round(x.t * 1.07), provided: 0 })); // el juego pide algo más
  const g = c.guessType(res, null);
  assert.strictEqual(g.en, 'Dodec Starport');
  assert.strictEqual(g.icon, 'dodec');
  assert.strictEqual(c.guessType([], null), null);
});

test('ruta de neutrones: recuerda el último punto alcanzado y el siguiente', () => {
  const m = require('../../core/model');
  const s = m.createState();
  s.neutron = { to: 'C', range: 50, jumps: [{ system: 'A', jumps: 0, neutron: false, left: 1000 }, { system: 'B', jumps: 3, neutron: true, left: 600 }, { system: 'C', jumps: 5, neutron: false, left: 0 }], reached: 0 };
  const ev = (e) => m.applyEvent(s, { timestamp: '2026-11-20T10:00:00Z', ...e });
  ev({ event: 'FSDJump', StarSystem: 'B', SystemAddress: 2 });
  ev({ event: 'FSDJump', StarSystem: 'Por el camino', SystemAddress: 3 });
  const n = require('../../core/derive').view(s).neutron;
  assert.strictEqual(n.at, 1); assert.strictEqual(n.next.system, 'C'); assert.strictEqual(n.jumpsLeft, 5); assert.ok(Math.abs(n.done - 0.4) < 1e-9);
});

test('importar rutas: Exact Plotter de Spansh (CSV y JSON), Neutron Plotter, CSV libre y lista de nombres', () => {
  const { parseRoute } = require('../../core/routeimport');
  const csv = '"System Name","Distance","Distance Remaining","Fuel Left","Fuel Used","Refuel","Neutron Star","Inject"\r\n"A","0","100","128","0","No","No","No"\r\n"B, con coma","40","60","120","8","Yes","Yes","No"\r\n"C","60","0","110","9","No","No","Yes"\r\n';
  const c = parseRoute(csv, 'x.csv');
  assert.ok(c.ok); assert.strictEqual(c.format, 'spansh-exact'); assert.strictEqual(c.route.jumps.length, 3);
  assert.strictEqual(c.route.from, 'A'); assert.strictEqual(c.route.to, 'C'); assert.strictEqual(c.route.jumps[1].system, 'B, con coma');
  assert.strictEqual(c.route.jumps[1].neutron, true); assert.strictEqual(c.route.jumps[1].refuel, true); assert.strictEqual(c.route.jumps[2].inject, true); assert.strictEqual(c.route.jumps[1].left, 60);
  const j = parseRoute(JSON.stringify({ result: { jumps: [{ name: 'A', distance: 0, distance_to_destination: 50, has_neutron: false, x: 0, y: 0, z: 0 }, { name: 'B', distance: 50, distance_to_destination: 0, has_neutron: true, x: 50, y: 0, z: 0, must_refuel: true }] } }));
  assert.ok(j.ok); assert.strictEqual(j.route.jumps[1].neutron, true); assert.strictEqual(j.route.jumps[1].dist, 50);
  const n = parseRoute(JSON.stringify({ result: { range: 40, system_jumps: [{ system: 'A', jumps: 0, neutron_star: false, distance_left: 90 }, { system: 'B', jumps: 3, neutron_star: true, distance_left: 0 }] } }));
  assert.ok(n.ok); assert.strictEqual(n.format, 'spansh-neutron'); assert.strictEqual(n.route.range, 40); assert.strictEqual(n.route.jumps[1].jumps, 3);
  const g = parseRoute(JSON.stringify([{ name: 'A', x: 0, y: 0, z: 0 }, { name: 'B', x: 3, y: 4, z: 0 }]), 'r.json');
  assert.ok(g.ok); assert.strictEqual(g.route.jumps[0].left, 5);
  const l = parseRoute('Sol\nAlpha Centauri\nBarnard\'s Star\n');
  assert.ok(l.ok); assert.strictEqual(l.route.to, "Barnard's Star");
  assert.strictEqual(parseRoute('').ok, false); assert.strictEqual(parseRoute('{"a":1}', 'x.json').ok, false); assert.strictEqual(parseRoute('Sol').ok, false);
  // la ruta importada se sigue sola al saltar, igual que la de neutrones
  const m = require('../../core/model'); const s = m.createState(); s.neutron = { ...c.route, reached: 0 };
  m.applyEvent(s, { timestamp: '2026-11-20T10:00:00Z', event: 'FSDJump', StarSystem: 'B, con coma', SystemAddress: 2 });
  const nv = require('../../core/derive').view(s).neutron; assert.strictEqual(nv.at, 1); assert.strictEqual(nv.next.system, 'C');
});

test('exobiología del sistema: cuerpos con vida desde el volcado de Spansh, pago de respaldo y destino al llegar al cuerpo', () => {
  const ex = require('../../core/exosys');
  assert.strictEqual(ex.basePayout('Aleoida Arcus'), 7252500);
  const d = { name: 'Sis', bodies: [
    { bodyId: 5, name: 'Sis A 5', subtype: 'Rocky body', signals: { signals: { '$SAA_SignalType_Biological;': 2 } }, landmarks: [{ subtype: 'Aleoida Arcus', type: 'Aleoida', latitude: 10, longitude: 20 }, { subtype: 'Aleoida Arcus', latitude: 11, longitude: 21 }, { subtype: 'Bacterium Aurasus', value: 1000, latitude: 1, longitude: 2 }] },
    { bodyId: 6, name: 'Sis A 6', signals: [{ name: '$SAA_SignalType_Geological;', count: 3 }] },
    { bodyId: 7, name: 'Sis A 7', signals: [{ name: '$SAA_SignalType_Biological;', count: 1 }], landmarks: [] },
  ] };
  const r = ex.fromDump(d);
  assert.strictEqual(r.length, 2); assert.strictEqual(r[0].name, 'Sis A 5'); assert.strictEqual(r[0].bio, 2);
  assert.strictEqual(r[0].species[0].species, 'Aleoida Arcus'); assert.strictEqual(r[0].species[0].count, 2); assert.strictEqual(r[0].species[0].value, 7252500); assert.strictEqual(r[0].species[0].points[1].lat, 11);
  const st = { exoPlan: { body: 'Sis A 5', lat: 10, lon: 20 }, status: {}, location: { approach: null } };
  assert.strictEqual(ex.planTarget(st), null);
  st.location.approach = { body: 'Sis A 5' };
  const t = ex.planTarget(st); assert.strictEqual(t.lat, 10); assert.strictEqual(t.body, 'Sis A 5');
  st.location.approach = { body: 'Otro' }; assert.strictEqual(ex.planTarget(st), null);
});

test('minería: antes de bajar manda el planeta fijado como destino; en la superficie, el cuerpo donde estás', () => {
  const { mineBody } = require('../../core/mining');
  const st = { status: { bodyName: 'Sis A 1', flags: {} }, location: { systemAddress: 7, approach: { body: 'Sis A 1' } }, destination: { system: 7, body: 4, name: 'Sis A 4' }, bodies: { 'Sis A 4': { id: 4 } } };
  assert.strictEqual(mineBody(st), 'Sis A 4');           // cerca de A 1 pero con A 4 fijado
  st.status.flags = { hasLatLong: true };
  assert.strictEqual(mineBody(st), 'Sis A 1');           // ya en el Rhino sobre A 1
  st.status.flags = {}; st.destination = {};
  assert.strictEqual(mineBody(st), 'Sis A 1');           // sin destino: donde estás
  st.destination = { system: 9, body: 4, name: 'Otro' }; // destino en otro sistema: se ignora
  assert.strictEqual(mineBody(st), 'Sis A 1');
});

test('#30: Spansh da como construcción un puerto ya terminado: sin «Construction Site» ni «Construction Services» es una estación normal', () => {
  const sp = require('../../core/spansh');
  const y = sp.normalise({ name: 'Pegasi Sector IH-V c2-28', stations: [
    { name: 'Watson Munitions Hub', type: 'Planetary Construction Depot', has_market: true, large_pads: 1, services: ['Dock', 'Market', 'Missions'] },
    { name: "Orbital Construction Site: Sisters' Pride", type: 'Space Construction Depot', has_market: true, large_pads: 0, medium_pads: 11, services: ['Dock', 'Market', 'Construction Services'] },
  ] });
  const w = y.stations.find((x) => x.name === 'Watson Munitions Hub');
  assert.strictEqual(w.label, 'Asentamiento'); assert.strictEqual(w.type, null); assert.strictEqual(w.pad, null);
  const p = y.stations.find((x) => /Sisters/.test(x.name));
  assert.strictEqual(p.label, 'Construcción orbital'); assert.strictEqual(p.type, 'Space Construction Depot');
  // en las búsquedas de estaciones los servicios llegan como { name }
  assert.strictEqual(sp.finishedDepot('Planetary Construction Depot', 'X Hub', [{ name: 'Dock' }]), true);
  assert.strictEqual(sp.finishedDepot('Space Construction Depot', 'Orbital Construction Site: Y', [{ name: 'Construction Services' }]), false);
});

test('Órbita: la brújula apunta al puerto o asentamiento que tienes fijado en el juego (Spansh o ApproachSettlement)', () => {
  const m = require('../../core/model'); const d = require('../../core/derive');
  const s = m.createState();
  m.applyEvent(s, { timestamp: '2026-11-30T16:00:00Z', event: 'FSDJump', StarSystem: 'Sol', SystemAddress: 10477373803, StarPos: [0, 0, 0] });
  s.exploration.spansh = { address: 10477373803, bodies: [{ name: 'Mercury', bodyId: 3, stations: [{ name: 'Walz Depot', latitude: -50.540871, longitude: -41.765411 }] }] };
  const st = (dest) => m.applyStatus(s, { Flags: 0, Flags2: 0, Latitude: -50, Longitude: -40, Heading: 90, PlanetRadius: 2440000, BodyName: 'Mercury', Destination: dest }, require('../../core/services/status-reader').decode({ Flags: 0, Flags2: 0, Latitude: -50, Longitude: -40, Heading: 90, PlanetRadius: 2440000, BodyName: 'Mercury' }));
  st({ System: 10477373803, Body: 3, Name: 'Walz Depot' });
  let v = d.view(s);
  assert.strictEqual(v.navTarget.kind, 'game'); assert.strictEqual(v.navTarget.body, 'Mercury');
  assert.ok(v.surfaceNav && v.surfaceNav.sameBody && v.surfaceNav.distance > 0);
  // el diario manda (coordenadas exactas al acercarte)
  m.applyEvent(s, { timestamp: '2026-11-30T16:01:00Z', event: 'ApproachSettlement', Name: 'Walz Depot', BodyName: 'Mercury', Latitude: -50, Longitude: -40.001 });
  v = d.view(s);
  assert.ok(v.surfaceNav.distance < 100);
  // destino en otro sistema o sin destino: vuelven tus coordenadas
  s.surfaceTarget = { lat: 10, lon: 10, body: 'Mercury' };
  st({ System: 999, Body: 1, Name: 'Walz Depot' });
  v = d.view(s); assert.strictEqual(v.navTarget.kind, 'manual');
  st(undefined);
  v = d.view(s); assert.strictEqual(v.navTarget.kind, 'manual');
  // manda lo último: destino del juego fijado y luego coordenadas pegadas (y al revés)
  const stT = (dest, ts) => m.applyStatus(s, { timestamp: ts, Flags: 0, Flags2: 0, Latitude: -50, Longitude: -40, Heading: 90, PlanetRadius: 2440000, BodyName: 'Mercury', Destination: dest }, require('../../core/services/status-reader').decode({ Flags: 0, Flags2: 0, Latitude: -50, Longitude: -40, Heading: 90, PlanetRadius: 2440000, BodyName: 'Mercury' }));
  stT({ System: 10477373803, Body: 3, Name: 'Walz Depot' }, '2026-12-02T10:00:00Z');
  s.surfaceTarget = { lat: 10, lon: 10, body: 'Mercury', at: '2026-12-02T10:05:00.000Z' };
  stT({ System: 10477373803, Body: 3, Name: 'Walz Depot' }, '2026-12-02T10:06:00Z'); // mismo destino: no cuenta como nuevo
  v = d.view(s); assert.strictEqual(v.navTarget.kind, 'manual'); assert.strictEqual(v.navTarget.game, 'Walz Depot');
  stT({ System: 10477373803, Body: 3, Name: 'Otro sitio' }, '2026-12-02T10:07:00Z');
  stT({ System: 10477373803, Body: 3, Name: 'Walz Depot' }, '2026-12-02T10:08:00Z'); // vuelves a fijarlo en el juego
  v = d.view(s); assert.strictEqual(v.navTarget.kind, 'game');
});

test('Órbita → Vuelo: a 7,5 km del puerto o asentamiento fijado en el juego cambia a Vuelo para pedir atraque', () => {
  const m = require('../../core/model'); const d = require('../../core/derive');
  const SR = require('../../core/services/status-reader');
  const s = m.createState();
  m.applyEvent(s, { timestamp: '2026-11-30T16:00:00Z', event: 'FSDJump', StarSystem: 'Sol', SystemAddress: 10477373803, StarPos: [0, 0, 0] });
  s.exploration.spansh = { address: 10477373803, bodies: [{ name: 'Mercury', bodyId: 3, stations: [{ name: 'Walz Depot', latitude: -50.540871, longitude: -41.765411 }] }] };
  const LL = 0x200000; // HasLatLong
  const st = (lat, lon, alt, dest, flags = LL) => { const raw = { Flags: flags, Flags2: 0, Latitude: lat, Longitude: lon, Altitude: alt, Heading: 90, PlanetRadius: 2440000, BodyName: 'Mercury', Destination: dest }; m.applyStatus(s, raw, SR.decode(raw)); };
  const walz = { System: 10477373803, Body: 3, Name: 'Walz Depot' };
  st(-50, -40, 3000, walz);
  assert.strictEqual(d.view(s).mode.key, 'orbit'); // a decenas de km
  st(-50.53, -41.76, 3000, walz);
  let v = d.view(s); assert.strictEqual(v.mode.key, 'dockrange'); assert.strictEqual(v.mode.section, 'vuelo'); assert.ok(v.mode.distance < 7500);
  st(-50.53, -41.76, 9000, walz); // muy alto: aún no
  assert.strictEqual(d.view(s).mode.key, 'orbit');
  st(-50.53, -41.76, 3000, undefined); // sin destino en el juego (coordenadas pegadas no cuentan)
  assert.strictEqual(d.view(s).mode.key, 'orbit');
  st(-50.53, -41.76, 3000, walz, LL | 0x10); // en supercrucero no
  assert.notStrictEqual(d.view(s).mode.key, 'dockrange');
});

test('#33: evadir una interdicción y salir del supercrucero en una estación no lleva a Combate', () => {
  const m = require('../../core/model'); const d = require('../../core/derive');
  const SR = require('../../core/services/status-reader');
  const s = m.createState();
  m.applyEvent(s, { timestamp: '2026-12-02T18:02:52Z', event: 'FSDJump', StarSystem: 'Pegasi Sector IH-V c2-28', SystemAddress: 7780098314962, StarPos: [0, 0, 0] });
  m.applyEvent(s, { timestamp: '2026-12-02T18:05:50Z', event: 'EscapeInterdiction', Interdictor: 'Raskol', IsPlayer: false });
  m.applyEvent(s, { timestamp: '2026-12-02T18:06:18Z', event: 'SupercruiseExit', StarSystem: 'Pegasi Sector IH-V c2-28', SystemAddress: 7780098314962, Body: "Macgregor's Progress", BodyType: 'Station' });
  const raw = { timestamp: '2026-12-02T18:06:30Z', Flags: 0x01000008, Flags2: 0 };
  m.applyStatus(s, raw, SR.decode(raw));
  s.status.timestamp = raw.timestamp; // el modo mide «hace poco» con la hora del Status
  assert.strictEqual(d.view(s).mode.section, 'vuelo');
  // si te someten (o pierdes) la interdicción, sí cuenta
  m.applyEvent(s, { timestamp: '2026-12-02T18:06:20Z', event: 'Interdicted', Submitted: true, Interdictor: 'Raskol', IsPlayer: false });
  assert.strictEqual(d.view(s).mode.section, 'combate');
});

test('Atraque a tiro: al salir del supercrucero junto a una estación orbital, Vuelo y el botón «Solicitar atraque» se mueve', () => {
  const m = require('../../core/model'); const d = require('../../core/derive');
  const SR = require('../../core/services/status-reader');
  const s = m.createState();
  const now = new Date().toISOString();
  m.applyEvent(s, { timestamp: now, event: 'FSDJump', StarSystem: 'Pegasi Sector IH-V c2-28', SystemAddress: 7780098314962, StarPos: [0, 0, 0] });
  const flight = () => { const raw = { Flags: 0x01000008, Flags2: 0 }; m.applyStatus(s, raw, SR.decode(raw)); };
  m.applyEvent(s, { timestamp: now, event: 'SupercruiseExit', StarSystem: 'Pegasi Sector IH-V c2-28', Body: "Macgregor's Progress", BodyType: 'Station' });
  flight();
  let v = d.view(s); assert.strictEqual(v.mode.key, 'dockrange'); assert.strictEqual(v.mode.target, "Macgregor's Progress"); assert.strictEqual(v.mode.distance, null);
  // denegado por distancia: ya no
  m.applyEvent(s, { timestamp: now, event: 'DockingDenied', StationName: "Macgregor's Progress", Reason: 'Distance' });
  assert.notStrictEqual(d.view(s).mode.key, 'dockrange');
  // salir junto a un planeta no cuenta; junto a una estación otra vez sí, y al conceder el atraque pasa a «approach»
  m.applyEvent(s, { timestamp: now, event: 'SupercruiseExit', Body: 'Pegasi Sector IH-V c2-28 A 1', BodyType: 'Planet' });
  assert.notStrictEqual(d.view(s).mode.key, 'dockrange');
  m.applyEvent(s, { timestamp: now, event: 'SupercruiseExit', Body: "Macgregor's Progress", BodyType: 'Station' });
  assert.strictEqual(d.view(s).mode.key, 'dockrange');
  m.applyEvent(s, { timestamp: now, event: 'DockingGranted', StationName: "Macgregor's Progress", StationType: 'Coriolis', LandingPad: 12 });
  assert.strictEqual(d.view(s).mode.key, 'approach');
  // atracado y luego despegado: nada que avisar
  m.applyEvent(s, { timestamp: now, event: 'Docked', StationName: "Macgregor's Progress", StationType: 'Coriolis' });
  m.applyEvent(s, { timestamp: now, event: 'Undocked', StationName: "Macgregor's Progress" });
  flight();
  assert.notStrictEqual(d.view(s).mode.key, 'dockrange');
  // un aviso viejo (más de 10 min) no cuenta
  m.applyEvent(s, { timestamp: new Date(Date.now() - 11 * 60000).toISOString(), event: 'SupercruiseExit', Body: "Macgregor's Progress", BodyType: 'Station' });
  assert.notStrictEqual(d.view(s).mode.key, 'dockrange');
});

test('#63: el aviso de estación orbital se limpia al morir, cambiar de sesión, relogar, saltar en carrier y cerrar el juego', () => {
  const m = require('../../core/model');
  const now = new Date().toISOString();
  for (const e of [{ event: 'Died' }, { event: 'LoadGame', Commander: 'X' }, { event: 'Location', StarSystem: 'Y', SystemAddress: 2, Docked: false }, { event: 'CarrierJump', StarSystem: 'Y', SystemAddress: 2 }, { event: 'Shutdown' }, { event: 'Touchdown', Body: 'P', Latitude: 1, Longitude: 1 }]) {
    const s = m.createState();
    m.applyEvent(s, { timestamp: now, event: 'SupercruiseExit', Body: 'Stn', BodyType: 'Station' });
    assert.ok(s.stationRange, 'antes');
    m.applyEvent(s, { timestamp: now, ...e });
    assert.strictEqual(s.stationRange, null, e.event);
  }
});

test('#63: atraque denegado por distancia solo limpia el aviso si habla de la misma estación', () => {
  const m = require('../../core/model');
  const now = new Date().toISOString();
  const s = m.createState();
  m.applyEvent(s, { timestamp: now, event: 'SupercruiseExit', Body: 'Alfa Station', BodyType: 'Station' });
  m.applyEvent(s, { timestamp: now, event: 'DockingDenied', StationName: 'Otra Estacion', Reason: 'Distance' });
  assert.ok(s.stationRange, 'otra estación: se mantiene');
  m.applyEvent(s, { timestamp: now, event: 'DockingDenied', StationName: 'Alfa Station', Reason: 'NoSpace' });
  assert.ok(s.stationRange, 'otro motivo: se mantiene');
  m.applyEvent(s, { timestamp: now, event: 'DockingDenied', StationName: 'alfa station', Reason: 'Distance' });
  assert.strictEqual(s.stationRange, null);
});

test('#63: estación orbital en órbita baja de un planeta (con coordenadas) también da «a distancia de atraque»', () => {
  const m = require('../../core/model'); const d = require('../../core/derive');
  const SR = require('../../core/services/status-reader');
  const s = m.createState();
  const now = new Date().toISOString();
  m.applyEvent(s, { timestamp: now, event: 'FSDJump', StarSystem: 'Sol', SystemAddress: 10477373803, StarPos: [0, 0, 0] });
  m.applyEvent(s, { timestamp: now, event: 'SupercruiseExit', Body: 'Orbital Stn', BodyType: 'Station' });
  const raw = { Flags: 0x200000, Flags2: 0, Latitude: 10, Longitude: 10, Altitude: 400000, Heading: 0, PlanetRadius: 2440000, BodyName: 'Mercury' };
  m.applyStatus(s, raw, SR.decode(raw));
  const v = d.view(s); assert.strictEqual(v.mode.key, 'dockrange'); assert.strictEqual(v.mode.distance, null);
});

test('#63: histéresis de la distancia de atraque: entra a 7,5 km y no sale hasta 9 km', () => {
  const m = require('../../core/model'); const d = require('../../core/derive');
  const SR = require('../../core/services/status-reader');
  const s = m.createState();
  m.applyEvent(s, { timestamp: '2026-11-30T16:00:00Z', event: 'FSDJump', StarSystem: 'Sol', SystemAddress: 10477373803, StarPos: [0, 0, 0] });
  s.exploration.spansh = { address: 10477373803, bodies: [{ name: 'Mercury', bodyId: 3, stations: [{ name: 'Walz Depot', latitude: -50.540871, longitude: -41.765411 }] }] };
  const walz = { System: 10477373803, Body: 3, Name: 'Walz Depot' };
  const at = (alt) => { const raw = { Flags: 0x200000, Flags2: 0, Latitude: -50.53, Longitude: -41.76, Altitude: alt, Heading: 90, PlanetRadius: 2440000, BodyName: 'Mercury', Destination: walz }; m.applyStatus(s, raw, SR.decode(raw)); return d.view(s).mode.key; };
  const seq = [[8000, 'orbit'], [7400, 'dockrange'], [7600, 'dockrange'], [7400, 'dockrange'], [8900, 'dockrange'], [9200, 'orbit'], [8000, 'orbit'], [7600, 'orbit'], [7400, 'dockrange'], [7700, 'dockrange'], [9500, 'orbit']];
  for (const [alt, want] of seq) assert.strictEqual(at(alt), want, 'altitud ' + alt);
  // cambiar de destino no arrastra la histéresis al nuevo
  s.exploration.spansh.bodies[0].stations.push({ name: 'Otro', latitude: -50.54, longitude: -41.76 });
  at(7400); // dentro de Walz
  const raw = { Flags: 0x200000, Flags2: 0, Latitude: -50.53, Longitude: -41.76, Altitude: 8000, Heading: 90, PlanetRadius: 2440000, BodyName: 'Mercury', Destination: { System: 10477373803, Body: 3, Name: 'Otro' } };
  m.applyStatus(s, raw, SR.decode(raw)); assert.strictEqual(d.view(s).mode.key, 'orbit');
});

test('#67: salir del supercrucero a 9 km no activa «a distancia de atraque» (ni el tilt) hasta bajar de 7,5 km', () => {
  const m = require('../../core/model'); const d = require('../../core/derive');
  const SR = require('../../core/services/status-reader');
  const s = m.createState();
  m.applyEvent(s, { timestamp: '2026-11-30T16:00:00Z', event: 'FSDJump', StarSystem: 'Sol', SystemAddress: 10477373803, StarPos: [0, 0, 0] });
  s.exploration.spansh = { address: 10477373803, bodies: [{ name: 'Mercury', bodyId: 3, stations: [{ name: 'Walz Depot', latitude: -50.540871, longitude: -41.765411 }] }] };
  const walz = { System: 10477373803, Body: 3, Name: 'Walz Depot' };
  const st = (flags, alt) => { const raw = { Flags: flags, Flags2: 0, Latitude: -50.53, Longitude: -41.76, Altitude: alt, Heading: 90, PlanetRadius: 2440000, BodyName: 'Mercury', Destination: walz }; m.applyStatus(s, raw, SR.decode(raw)); return d.view(s).mode; };
  const SC = 0x10, LL = 0x200000;
  // en supercrucero a menos de 7,5 km no se arrastra la histéresis (antes dockNear se guardaba también en supercrucero)
  assert.notStrictEqual(st(SC | LL, 7000).key, 'dockrange');
  assert.strictEqual(s.dockNear, null);
  // te sueltan a 8,8 km: sigue siendo Órbita (antes: dockrange con el límite de 9 km)
  assert.strictEqual(st(LL, 8800).key, 'orbit');
  assert.strictEqual(st(LL, 8800).key, 'orbit');
  // dentro de 7,5 km sí, con distancia conocida (es lo que activa el tilt)
  const m1 = st(LL, 7400); assert.strictEqual(m1.key, 'dockrange'); assert.ok(m1.distance != null && m1.distance < 7500);
  // el tilt del botón solo con distancia conocida: la estación orbital (distancia null) no lo activa
  const src = readRendererAll();
  assert.ok(/v\.mode\.key === 'dockrange' && v\.mode\.distance != null && !a\.dis \? ' armed in-range'/.test(src));
  const o = m.createState();
  m.applyEvent(o, { timestamp: new Date().toISOString(), event: 'SupercruiseExit', StarSystem: 'Sol', Body: 'Coriolis X', BodyType: 'Station' });
  const raw = { Flags: 0x01000008, Flags2: 0 }; m.applyStatus(o, raw, SR.decode(raw));
  const mo = d.view(o).mode; assert.strictEqual(mo.key, 'dockrange'); assert.strictEqual(mo.distance, null);
});

test('#63: sin cuerpo conocido del destino no se da por mismo cuerpo (surfaceNav)', () => {
  const geo = require('../../core/geo');
  const S = { latitude: 0, longitude: 0, heading: 0, planetRadius: 1000000, bodyName: 'A 1' };
  assert.strictEqual(geo.surfaceNav(S, { lat: 0, lon: 1, body: null }), null);
  assert.strictEqual(geo.surfaceNav(S, { lat: 0, lon: 1 }), null);
  assert.strictEqual(geo.surfaceNav(S, { lat: 0, lon: 1, body: 'A 1' }).sameBody, true);
  assert.strictEqual(geo.surfaceNav(S, { lat: 0, lon: 1, body: 'B 2' }).sameBody, false);
});

/* Decodificador QR mínimo e independiente de core/qr.js (tablas del estándar ISO/IEC 18004, nivel M, modo byte):
 * lee el formato (con BCH) de las dos copias, quita la máscara, recorre el zigzag, desentrelaza los bloques, comprueba los
 * síndromes de Reed-Solomon (todos 0) y devuelve el texto. Lanza un Error si algo no cuadra. */
function qrDecode(q) {
  const TABLE = { 1: [26, [[1, 26, 16]]], 2: [44, [[1, 44, 28]]], 3: [70, [[1, 70, 44]]], 4: [100, [[2, 50, 32]]], 5: [134, [[2, 67, 43]]], 6: [172, [[4, 43, 27]]], 7: [196, [[4, 49, 31]]], 8: [242, [[2, 60, 38], [2, 61, 39]]], 9: [292, [[3, 58, 36], [2, 59, 37]]], 10: [346, [[4, 69, 43], [1, 70, 44]]] };
  const ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };
  const EXP = new Array(512); const LOG = new Array(256); let gx = 1;
  for (let i = 0; i < 255; i++) { EXP[i] = gx; LOG[gx] = i; gx <<= 1; if (gx & 256) gx ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (x, y) => (x && y ? EXP[LOG[x] + LOG[y]] : 0);
  const syndromesZero = (cw, n) => { for (let i = 0; i < n; i++) { let s = 0; for (const c of cw) s = mul(s, EXP[i]) ^ c; if (s) return false; } return true; };
  const bchFormat = (d) => { let r = d << 10; for (let i = 14; i >= 10; i--) if ((r >> i) & 1) r ^= 0x537 << (i - 10); return ((d << 10) | r) ^ 0x5412; };
  const bchVersion = (v) => { let r = v << 12; for (let i = 17; i >= 12; i--) if ((r >> i) & 1) r ^= 0x1f25 << (i - 12); return (v << 12) | r; };
  const { size, modules: m, version: v } = q;
  if (!TABLE[v] || size !== 17 + 4 * v) throw new Error('tamaño');
  const g = (x, y) => (m[y][x] ? 1 : 0);
  const fn = Array.from({ length: size }, () => Array(size).fill(0));
  const rect = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (x >= 0 && y >= 0 && x < size && y < size) fn[y][x] = 1; };
  rect(0, 0, 9, 9); rect(size - 8, 0, 8, 9); rect(0, size - 8, 9, 8);
  for (let i = 0; i < size; i++) { fn[6][i] = 1; fn[i][6] = 1; }
  const al = ALIGN[v]; const lastA = al[al.length - 1];
  const alignCentres = []; for (const cy of al) for (const cx of al) { if ((cx === 6 && cy === 6) || (cx === 6 && cy === lastA) || (cy === 6 && cx === lastA)) continue; alignCentres.push([cx, cy]); rect(cx - 2, cy - 2, 5, 5); }
  if (v >= 7) { rect(size - 11, 0, 3, 6); rect(0, size - 11, 6, 3); }
  for (const [cx, cy] of alignCentres) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (g(cx + dx, cy + dy) !== (Math.max(Math.abs(dx), Math.abs(dy)) === 1 ? 0 : 1)) throw new Error('patrón de alineación');
  for (const [ox, oy] of [[0, 0], [size - 7, 0], [0, size - 7]]) for (let dy = 0; dy < 7; dy++) for (let dx = 0; dx < 7; dx++) if (g(ox + dx, oy + dy) !== (Math.max(Math.abs(dx - 3), Math.abs(dy - 3)) === 2 ? 0 : 1)) throw new Error('patrón de posición');
  for (let i = 8; i < size - 8; i++) if (g(i, 6) !== (i % 2 === 0 ? 1 : 0) || g(6, i) !== (i % 2 === 0 ? 1 : 0)) throw new Error('sincronía');
  if (!g(8, size - 8)) throw new Error('módulo oscuro');
  const f1 = []; for (let i = 0; i <= 5; i++) f1[i] = g(8, i); f1[6] = g(8, 7); f1[7] = g(8, 8); f1[8] = g(7, 8); for (let i = 9; i < 15; i++) f1[i] = g(14 - i, 8);
  const f2 = []; for (let i = 0; i < 8; i++) f2[i] = g(size - 1 - i, 8); for (let i = 8; i < 15; i++) f2[i] = g(8, size - 15 + i);
  const val = (arr) => arr.reduce((s, b, i) => s | (b << i), 0);
  if (val(f1) !== val(f2)) throw new Error('las dos copias del formato difieren');
  let mask = -1;
  for (let ec = 0; ec < 4; ec++) for (let mk = 0; mk < 8; mk++) if (bchFormat((ec << 3) | mk) === val(f1)) { if (ec !== 0) throw new Error('nivel de corrección ' + ec); mask = mk; }
  if (mask < 0) throw new Error('formato (BCH) no válido');
  if (v >= 7) {
    let r1 = 0; let r2 = 0;
    for (let i = 0; i < 18; i++) { r1 |= g(size - 11 + (i % 3), Math.floor(i / 3)) << i; r2 |= g(Math.floor(i / 3), size - 11 + (i % 3)) << i; }
    if (r1 !== bchVersion(v) || r2 !== bchVersion(v)) throw new Error('información de versión');
  }
  const MASK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => ((y >> 1) + Math.floor(x / 3)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0, (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0][mask];
  const bits = []; let up = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let k = 0; k < size; k++) { const y = up ? size - 1 - k : k; for (const x of [col, col - 1]) { if (!fn[y][x]) bits.push(g(x, y) ^ (MASK(x, y) ? 1 : 0)); } }
    up = !up;
  }
  const [total, groups] = TABLE[v];
  if (bits.length < total * 8 || bits.length - total * 8 > 7) throw new Error('cantidad de bits ' + bits.length);
  const cw = []; for (let i = 0; i < total; i++) { let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j]; cw.push(b); }
  const blocks = []; for (const [n, tt, d] of groups) for (let i = 0; i < n; i++) blocks.push({ t: tt, d, data: [], ecc: [] });
  const maxD = Math.max(...blocks.map((b) => b.d)); let p = 0;
  for (let i = 0; i < maxD; i++) for (const b of blocks) if (i < b.d) b.data.push(cw[p++]);
  const ne = blocks[0].t - blocks[0].d;
  for (let i = 0; i < ne; i++) for (const b of blocks) b.ecc.push(cw[p++]);
  for (const b of blocks) if (!syndromesZero(b.data.concat(b.ecc), ne)) throw new Error('síndromes de Reed-Solomon distintos de 0');
  const data = [].concat(...blocks.map((b) => b.data));
  let bp = 0; const rd = (n) => { let r = 0; for (let i = 0; i < n; i++) { r = (r << 1) | ((data[bp >> 3] >> (7 - (bp & 7))) & 1); bp++; } return r; };
  if (rd(4) !== 4) throw new Error('modo no es byte');
  const len = rd(v < 10 ? 8 : 16); const out = []; for (let i = 0; i < len; i++) out.push(rd(8));
  if (rd(4) !== 0) throw new Error('terminador');
  while (bp & 7) if (rd(1)) throw new Error('relleno de bits');
  let pad = 0xec; while (bp < data.length * 8) { if (rd(8) !== pad) throw new Error('bytes de relleno'); pad ^= 0xec ^ 0x11; }
  return { text: Buffer.from(out).toString('utf8'), mask, version: v };
}

test('#64: QR de la tablet: se decodifica de verdad (formato BCH, máscara, zigzag, desentrelazado, Reed-Solomon y texto)', () => {
  const qr = require('../../core/qr');
  const urls = ['http://192.168.1.50:8742/#pin=12345678', 'http://192.168.1.34:8742/#pin=12345678', 'http://[2a0c:5a80:1234:5678:abcd:ef01:2345:6789]:8742/#pin=12345678',
    'http://[fe80::1]:8742/#pin=12345678', 'http://mi-pc-con-nombre-largo.local:8742/r/#pin=12345678&x=' + 'abcdefghij'.repeat(12)];
  for (const url of urls) {
    const q = qr.encode(url);
    assert.strictEqual(q.size, q.version * 4 + 17);
    const r = qrDecode(q);
    assert.strictEqual(r.text, url); assert.strictEqual(r.mask, q.mask); assert.strictEqual(r.version, q.version);
    assert.deepStrictEqual(qr.encode(url).modules, q.modules); // determinista
  }
  assert.ok(qr.encode(urls[0]).version >= 2 && qr.encode(urls[0]).version <= 4);
  // el texto con acentos (UTF-8) también vuelve igual
  assert.strictEqual(qrDecode(qr.encode('Estación Año ñ ✓')).text, 'Estación Año ñ ✓');
  const svg = qr.svg(urls[0]); const n = qr.encode(urls[0]).size + 8;
  assert.ok(svg.startsWith('<svg') && svg.includes(`viewBox="0 0 ${n} ${n}"`) && svg.includes('fill="#fff"'));
});

test('#64: QR: capacidad (modo byte, nivel M) en cada versión, y todas las longitudes 1..213 se decodifican', () => {
  const qr = require('../../core/qr');
  for (const [len, ver] of [[14, 1], [15, 2], [26, 2], [27, 3], [42, 3], [43, 4], [62, 4], [213, 10]]) assert.strictEqual(qr.encode('a'.repeat(len)).version, ver, len + ' bytes');
  assert.throws(() => qr.encode('a'.repeat(214)), /demasiado largo/);
  assert.throws(() => qr.encode('é'.repeat(107))); // 214 bytes en UTF-8
  let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed; };
  for (let n = 1; n <= 213; n++) {
    let s = ''; while (s.length < n) s += String.fromCharCode(32 + (rnd() % 95));
    const q = qr.encode(s); const r = qrDecode(q);
    assert.strictEqual(r.text, s, 'longitud ' + n); assert.strictEqual(r.mask, q.mask);
  }
});

test('#66: IP del QR: la LAN de casa va antes que VPN, máquinas virtuales, Bluetooth y hotspot (listas de interfaces simuladas)', () => {
  const { rankAddresses } = require('../../core/lan');
  const I = (address, extra = {}) => ({ address, family: 'IPv4', internal: false, ...extra });
  const first = (ifaces) => rankAddresses(ifaces).map((x) => x.address);
  // Windows típico: VPN y máquinas virtuales con prefijo 192.168 o 10 que antes ganaban
  assert.deepStrictEqual(first({
    'Radmin VPN': [I('26.10.20.30')], 'OpenVPN TAP-Windows6': [I('10.8.0.2')], 'vEthernet (WSL)': [I('172.20.0.1')], 'VMware Network Adapter VMnet1': [I('192.168.40.1')],
    'Bluetooth Network Connection': [I('192.168.44.2')], 'Conexión de área local* 10': [I('192.168.137.1')], 'ProtonVPN': [I('10.2.0.2')], 'NordLynx': [I('10.5.0.2')], 'Wi-Fi': [I('192.168.1.34')],
    Loopback: [I('127.0.0.1', { internal: true })], Auto: [I('169.254.3.4')], v6: [{ address: 'fe80::1', family: 'IPv6', internal: false }],
  })[0], '192.168.1.34');
  // la LAN real sigue primero aunque sea 10.x o 172.x, y entre varias reales manda 192.168 > 10 > 172
  assert.deepStrictEqual(first({ Ethernet: [I('10.0.0.5')], 'Wi-Fi': [I('192.168.1.34')], 'Ethernet 2': [I('172.16.4.4')] }), ['192.168.1.34', '10.0.0.5', '172.16.4.4']);
  assert.strictEqual(first({ 'Ethernet 3': [I('10.0.0.5')], 'WireGuard tunnel': [I('192.168.9.2')] })[0], '10.0.0.5');
  assert.strictEqual(first({ Ethernet: [I('192.168.137.1')], 'Wi-Fi': [I('10.0.0.5')] })[0], '10.0.0.5'); // hotspot de Windows
  assert.strictEqual(first({ Tailscale: [I('100.101.2.3')], Ethernet: [I('172.16.0.9')] })[0], '172.16.0.9'); // 100.64/10
  assert.strictEqual(first({ 'Local Area Connection': [I('192.168.0.7')], 'Local Area Connection* 3': [I('192.168.0.99')] })[0], '192.168.0.7'); // sin asterisco es una red real
  // nada se descarta: si solo hay una red «virtual», sigue ofreciéndose
  assert.deepStrictEqual(first({ 'Radmin VPN': [I('26.10.20.30')] }), ['26.10.20.30']);
  assert.deepStrictEqual(first({}), []);
});

test('#31: obras fantasma de Spansh: se quita la que ya tiene su estación; con prefijo sigue en obras aunque lleve meses sin datos; sin prefijo ya está terminada', () => {
  const sp = require('../../core/spansh');
  const D = (n, d) => Date.parse(`2026-${n}T00:00:00Z`) + (d || 0);
  const raw = [
    { name: 'Orbital Construction Site: Cleopatra Vista', type: 'Space Construction Depot', has_market: true, services: ['Dock', 'Construction Services'] },
    { name: 'Cleopatra Vista', type: 'Dodec Starport', has_market: true, services: ['Dock', 'Shipyard'] },
    { name: 'Orbital Construction Site: Iida Vision', type: 'Space Construction Depot', has_market: true, services: ['Construction Services'] },
    { name: 'Orbital Construction Site: Nueva', type: 'Space Construction Depot', has_market: true, services: ['Construction Services'] },
    { name: 'Herzfeld Sanctuary', type: null, has_market: true, services: ['Dock', 'Construction Services'] },
  ];
  const times = { 'Orbital Construction Site: Cleopatra Vista': D('05-25'), 'Cleopatra Vista': D('11-30'), 'Orbital Construction Site: Iida Vision': D('06-18'), 'Orbital Construction Site: Nueva': D('11-29'), 'Herzfeld Sanctuary': D('06-07') };
  const y = sp.normalise({ name: 'X', stations: raw }, times);
  const by = Object.fromEntries(y.stations.map((x) => [x.name, x]));
  assert.strictEqual(y.stations.filter((x) => /Cleopatra/.test(x.name)).length, 1);
  assert.strictEqual(by['Cleopatra Vista'].label, 'Dodec');
  // con prefijo: sigue en obras (parada), solo se avisa de que no hay datos
  assert.strictEqual(by['Orbital Construction Site: Iida Vision'].label, 'Construcción orbital'); assert.strictEqual(by['Orbital Construction Site: Iida Vision'].staleSince, '2026-06-18');
  assert.strictEqual(by['Orbital Construction Site: Nueva'].label, 'Construcción orbital'); assert.strictEqual(by['Orbital Construction Site: Nueva'].staleSince, null);
  // sin prefijo: terminada, aunque Spansh conserve «Construction Services»; sin plataformas inventadas
  assert.strictEqual(by['Herzfeld Sanctuary'].label, 'Estación orbital'); assert.strictEqual(by['Herzfeld Sanctuary'].pad, null); assert.ok(by['Herzfeld Sanctuary'].guess);
  // la nave de colonización no es una estación terminada
  const y3 = sp.normalise({ name: 'X', stations: [{ name: 'System Colonisation Ship', type: null, has_market: true, services: ['Construction Services'] }] }, null);
  assert.strictEqual(y3.stations[0].label, 'Construcción');
});

test('#32: HIP 109677 (datos reales de Spansh): las 12 estaciones como en el juego, con los asentamientos en su planeta', () => {
  const sp = require('../../core/spansh');
  const T = (d) => ({ t: Date.parse(d) });
  const surf = (b, d) => ({ ...T(d), body: `HIP 109677 ${b}`, lat: 1, lon: 1 });
  const CS = ['Dock', 'Market', 'Construction Services'];
  const raw = [
    { name: 'Orbital Construction Site: Leder Landing', type: 'Space Construction Depot', has_market: true, medium_pads: 11, small_pads: 3, distance_to_arrival: 750, services: CS },
    { name: 'Brambilla Terminal', type: 'Coriolis Starport', has_market: true, has_large_pad: true, distance_to_arrival: 8256, services: ['Dock'] },
    { name: 'Secchi Horizons', type: 'Outpost', medium_pads: 1, distance_to_arrival: 8186, services: ['Dock'] },
    { name: 'Mazzini Relay', type: 'Outpost', medium_pads: 1, distance_to_arrival: 1287, services: ['Dock'] },
    { name: 'Fiorilla Point', distance_to_arrival: 317 },
    { name: 'Brambilla Sanctuary', has_market: true, distance_to_arrival: 317, services: CS },
    { name: 'Rivera Horizon', type: 'Planetary Port', has_market: true, has_large_pad: true, distance_to_arrival: 317, services: ['Dock'] },
    { name: 'Margheriti Depot', type: 'Planetary Construction Depot', has_market: true, has_large_pad: true, large_pads: 1, distance_to_arrival: 8495, services: CS },
    { name: 'Tognazzi Gateway', has_market: true, distance_to_arrival: 8256, services: CS },
    { name: 'Fermi Gateway', distance_to_arrival: 8256 },
    { name: 'Parnenzini Horticultural Holdings', type: 'Settlement', has_market: true, has_large_pad: true, distance_to_arrival: 8549, services: ['Dock'] },
    { name: 'Baruti Defence Installation', type: 'Settlement', has_market: true, medium_pads: 1, distance_to_arrival: 8549, services: ['Dock'] },
  ];
  const meta = {
    'Orbital Construction Site: Leder Landing': T('2026-03-26'), 'Brambilla Terminal': T('2026-12-02'), 'Secchi Horizons': T('2025-10-22'), 'Mazzini Relay': T('2026-12-01'),
    'Fiorilla Point': surf('A 2', '2026-11-11'), 'Brambilla Sanctuary': surf('A 2', '2025-09-14'), 'Rivera Horizon': surf('A 2', '2026-12-02'),
    'Margheriti Depot': surf('B 1', '2025-10-22'), 'Tognazzi Gateway': surf('B 1', '2025-08-07'), 'Fermi Gateway': surf('B 1', '2025-08-08'),
    'Parnenzini Horticultural Holdings': surf('B 2', '2025-08-18'), 'Baruti Defence Installation': surf('B 2', '2025-08-18'),
  };
  const y = sp.normalise({ name: 'HIP 109677', id64: 83516920530, stations: raw }, meta);
  const by = Object.fromEntries(y.stations.map((x) => [x.name.replace(/^.*Site: /, ''), x]));
  assert.strictEqual(y.stations.length, 12);
  assert.strictEqual(by['Leder Landing'].label, 'Construcción orbital'); assert.strictEqual(by['Leder Landing'].staleSince, '2026-03-26');
  for (const n of ['Fiorilla Point', 'Brambilla Sanctuary', 'Margheriti Depot', 'Tognazzi Gateway', 'Fermi Gateway', 'Parnenzini Horticultural Holdings', 'Baruti Defence Installation']) {
    assert.strictEqual(by[n].label, 'Asentamiento', n); assert.strictEqual(by[n].icon, 'settlement', n);
  }
  assert.strictEqual(by['Brambilla Sanctuary'].pad, null); assert.strictEqual(by['Brambilla Sanctuary'].body, 'HIP 109677 A 2');
  assert.strictEqual(by['Margheriti Depot'].pad, null); // las plataformas eran las de la obra
  assert.strictEqual(by['Rivera Horizon'].label, 'Puerto planetario');
  // lo que ve el juego manda: atraque en Rivera, Leder terminada como Coriolis y una estación nueva que Spansh no tiene
  const now = Date.parse('2026-12-02T18:00:00Z');
  const z = sp.applyFacts(y.stations, [
    { name: 'Brambilla Sanctuary', site: false, type: 'OnFootSettlement', pads: { S: 1, M: 0, L: 1 }, t: now },
    { name: 'Leder Landing', site: false, type: 'Coriolis', t: now },
    { name: 'Nueva Vista', site: true, surface: false, t: now, dist: 500 },
    { name: 'Rivera Horizon', site: false, type: 'CraterPort', t: Date.parse('2026-01-01') }, // más viejo que Spansh: no cuenta
  ]);
  const zb = Object.fromEntries(z.map((x) => [x.name.replace(/^.*Site: /, ''), x]));
  assert.strictEqual(zb['Brambilla Sanctuary'].guess, false); assert.strictEqual(zb['Brambilla Sanctuary'].pad, 'L');
  assert.strictEqual(zb['Leder Landing'].label, 'Coriolis'); assert.strictEqual(zb['Leder Landing'].name, 'Leder Landing'); assert.strictEqual(zb['Leder Landing'].staleSince, null);
  assert.strictEqual(zb['Nueva Vista'].label, 'Construcción orbital'); assert.strictEqual(zb['Nueva Vista'].name, 'Orbital Construction Site: Nueva Vista');
  assert.strictEqual(zb['Rivera Horizon'].live, undefined);
  assert.strictEqual(y.stations.find((x) => /Leder/.test(x.name)).label, 'Construcción orbital'); // no toca la lista de entrada
});

test('#32: hechos de estaciones desde tu diario y EDDN (atraque, acercamiento y señales del FSS)', () => {
  const { LiveData } = require('../../core/live');
  const L = new LiveData();
  const now = Date.parse('2026-12-02T18:00:00Z');
  L.journal({ event: 'FSDJump', timestamp: '2026-12-02T17:47:38Z', StarSystem: 'HIP 109677', SystemAddress: 83516920530, StarPos: [1, 2, 3] }, now);
  const r = L.x.journal({ event: 'Docked', timestamp: '2026-12-02T17:50:00Z', StationName: 'Rivera Horizon', StationType: 'CraterPort', SystemAddress: 83516920530, StarSystem: 'HIP 109677', LandingPads: { Small: 4, Medium: 8, Large: 12 }, DistFromStarLS: 317.5 }, now);
  assert.deepStrictEqual(r, { stfact: 83516920530 });
  L.x.journal({ event: 'ApproachSettlement', timestamp: '2026-12-02T17:55:00Z', Name: 'Brambilla Sanctuary', SystemAddress: 83516920530, BodyName: 'HIP 109677 A 2', Latitude: -23, Longitude: -175 }, now);
  L.x.journal({ event: 'FSSSignalDiscovered', timestamp: '2026-12-02T17:47:40Z', SystemAddress: 83516920530, SignalName: 'Orbital Construction Site: Leder Landing', SignalType: 'StationCoriolis', IsStation: true }, now);
  L.x.journal({ event: 'FSSSignalDiscovered', timestamp: '2026-12-02T17:47:40Z', SystemAddress: 83516920530, SignalName: 'ABC-12X', SignalType: 'FleetCarrier', IsStation: true }, now);
  const f = Object.fromEntries(L.x.factsFor(83516920530).map((x) => [x.name, x]));
  assert.deepStrictEqual(Object.keys(f).sort(), ['Brambilla Sanctuary', 'Leder Landing', 'Rivera Horizon']);
  assert.strictEqual(f['Rivera Horizon'].type, 'CraterPort'); assert.strictEqual(f['Rivera Horizon'].pads.L, 12); assert.strictEqual(f['Rivera Horizon'].site, false);
  assert.strictEqual(f['Brambilla Sanctuary'].surface, true); assert.strictEqual(f['Brambilla Sanctuary'].site, false);
  assert.strictEqual(f['Leder Landing'].site, true); assert.strictEqual(f['Leder Landing'].type, undefined);
  // EDDN: alguien atraca en Leder ya terminada (más nuevo): deja de ser obra
  const out = L.x.ingest({ schema: 'journal/1', message: { event: 'Docked', timestamp: '2026-12-02T19:00:00Z', StationName: 'Leder Landing', StationType: 'Coriolis', SystemAddress: 83516920530, StarSystem: 'HIP 109677' } }, now);
  assert.strictEqual(out.stfact, 83516920530);
  assert.strictEqual(L.x.factsFor(83516920530).find((x) => x.name === 'Leder Landing').site, false);
  // un dato más viejo no deshace lo nuevo
  L.x.ingest({ schema: 'approachsettlement/1', message: { timestamp: '2026-11-01T00:00:00Z', Name: 'Rivera Horizon', SystemAddress: 83516920530, StarSystem: 'HIP 109677', BodyName: 'HIP 109677 A 2', Latitude: 9, Longitude: -82 } }, now);
  const rv = L.x.factsFor(83516920530).find((x) => x.name === 'Rivera Horizon');
  assert.strictEqual(rv.type, 'CraterPort'); assert.strictEqual(rv.surface, true);
  // se guardan
  const L2 = new LiveData(); L2.load(JSON.parse(JSON.stringify(L)));
  assert.strictEqual(L2.x.factsFor(83516920530).length, 3);
});

/* ---------- Datos en vivo (EDDN) ---------- */
const liveMod = () => require('../../core/live');
const jumpMsg = (sys, at, extra = {}) => ({ schema: 'journal/1', header: {}, message: { event: 'FSDJump', timestamp: at, StarSystem: sys, StarPos: [10, 0, 0], ...extra } });
const fac = (Name, Influence, act = [], pend = []) => ({ Name, Influence, FactionState: act[0] || 'None', ActiveStates: act.map((State) => ({ State })), PendingStates: pend.map((State) => ({ State })) });

test('EDDN: descarta esquemas de prueba, la galaxia Legacy y lo que no es JSON comprimido', () => {
  const zlib = require('zlib');
  const { decode, schemaName } = require('../../core/eddn');
  const pack = (o) => zlib.deflateSync(Buffer.from(JSON.stringify(o)));
  assert.strictEqual(schemaName('https://eddn.edcd.io/schemas/commodity/3'), 'commodity/3');
  assert.strictEqual(schemaName('https://eddn.edcd.io/schemas/commodity/3/test'), null);
  assert.strictEqual(decode(pack({ $schemaRef: 'https://eddn.edcd.io/schemas/journal/1', header: { gameversion: '4.2.1.0' }, message: { event: 'FSDJump' } })).schema, 'journal/1');
  assert.strictEqual(decode(pack({ $schemaRef: 'https://eddn.edcd.io/schemas/journal/1', header: { gameversion: '3.8.0.407' }, message: { event: 'FSDJump' } })), null);
  assert.strictEqual(decode(pack({ $schemaRef: 'https://eddn.edcd.io/schemas/commodity/3', header: { gameversion: 'CAPI-Legacy-market' }, message: {} })), null);
  assert.strictEqual(decode(Buffer.from('hola')), null);
});

test('EDDN · BGS: cambios de influencia, estados, facción que controla y Powerplay; lo antiguo se ignora', () => {
  const { LiveData } = liveMod();
  const L = new LiveData(); L.setWatch(['Pegasi Sector IH-V c2-28']);
  const sys = 'Pegasi Sector IH-V c2-28';
  const a = L.ingest(jumpMsg(sys, '2026-11-30T10:00:00Z', { SystemFaction: { Name: 'Skull' }, Factions: [fac('Skull', 0.40), fac('Otros', 0.35)], ControllingPower: 'Nakato Kaine', PowerplayState: 'Fortified', PowerplayStateControlProgress: 0.30, PowerplayStateReinforcement: 1000, PowerplayStateUndermining: 0 }), 1000);
  assert.strictEqual(a.system.items.length, 0); // primera foto: nada que comparar
  const b = L.ingest(jumpMsg(sys, '2026-11-30T12:00:00Z', { SystemFaction: { Name: 'Otros' }, Factions: [fac('Skull', 0.33, [], ['Election']), fac('Otros', 0.42, ['War'])], ControllingPower: 'Nakato Kaine', PowerplayState: 'Fortified', PowerplayStateControlProgress: 0.32, PowerplayStateReinforcement: 1000, PowerplayStateUndermining: 15000 }), 2000);
  const t = b.system.items.map((x) => `${x.level}:${x.text}`);
  assert.ok(t.some((x) => x.startsWith('warn:Otros pasa a controlar')), t.join(' | '));
  assert.ok(t.some((x) => x === 'info:Skull: 40,0 % → 33,0 % (−7,0)'), t.join(' | '));
  assert.ok(t.some((x) => x === 'warn:Otros: empieza guerra'));
  assert.ok(t.some((x) => x === 'warn:Skull: elecciones pendiente'));
  assert.ok(t.some((x) => x === 'info:Progreso de control 30,0 % → 32,0 %'));
  assert.ok(t.some((x) => x.startsWith('warn:Undermining +15.000 PC')), t.join(' | '));
  // mensaje atrasado: no cambia nada
  const c = L.ingest(jumpMsg(sys, '2026-11-30T11:00:00Z', { Factions: [fac('Skull', 0.9)] }), 3000);
  assert.strictEqual(c.system.items.length, 0); assert.ok(c.system.old);
  // sin facciones (p. ej. CarrierJump sin datos): se conservan las anteriores y no «salen» del sistema
  const d = L.ingest(jumpMsg(sys, '2026-11-30T13:00:00Z', { ControllingPower: 'Nakato Kaine', PowerplayState: 'Fortified', PowerplayStateControlProgress: 0.32, PowerplayStateUndermining: 15000 }), 4000);
  assert.strictEqual(d.system.items.length, 0);
  const w = L.watchView([10, 0, 0])[0];
  assert.strictEqual(w.controlling, 'Otros'); assert.strictEqual(w.updates.length, 1); assert.strictEqual(w.unseen, 1); assert.strictEqual(w.dist, 0);
  const al = L.bgsAlert(5000); assert.ok(al && al.system === sys);
  L.markSeen('bgs', 5000); assert.strictEqual(L.bgsAlert(6000), null);
  // un sistema que no se vigila no guarda nada
  assert.strictEqual(L.ingest(jumpMsg('Sol', '2026-11-30T12:00:00Z', { Factions: [fac('X', 1)] })).system, null);
});

test('EDDN · mercados: ofertas de materiales cerca, retirada sin stock y prohibidos por estación', () => {
  const { LiveData } = liveMod();
  const L = new LiveData(); L.setTrackKeys(['steel', 'cmmcomposite']);
  L.ingest({ schema: 'journal/1', header: {}, message: { event: 'Docked', timestamp: '2026-11-30T10:00:00Z', StarSystem: 'Cerca', StarPos: [3, 4, 0] } });
  const r = L.ingest({ schema: 'commodity/3', header: {}, message: { systemName: 'Cerca', stationName: 'Puerto', marketId: 128, timestamp: '2026-11-30T10:00:05Z',
    commodities: [{ name: 'Steel', stock: 5000, buyPrice: 400 }, { name: 'Gold', stock: 10, buyPrice: 9000 }, { name: 'CMMComposite', stock: 0 }], prohibited: ['BasicNarcotics', 'Slaves'] } }, 1000);
  assert.strictEqual(r.offers.length, 1); assert.strictEqual(r.offers[0].key, 'steel');
  const near = L.offersNear(['steel'], [0, 0, 0], 10, Date.parse('2026-11-30T11:00:00Z'));
  assert.strictEqual(near.length, 1); assert.strictEqual(near[0].dist, 5);
  assert.strictEqual(L.offersNear(['steel'], [0, 0, 0], 4, Date.parse('2026-11-30T11:00:00Z')).length, 0);
  assert.deepStrictEqual(L.prohibitedIn('cerca', ['basicnarcotics', 'gold'])[0].keys, ['basicnarcotics']);
  // la estación se queda sin acero: la oferta desaparece
  L.ingest({ schema: 'commodity/3', header: {}, message: { systemName: 'Cerca', stationName: 'Puerto', marketId: 128, timestamp: '2026-11-30T10:30:00Z', commodities: [{ name: 'Steel', stock: 0 }] } });
  assert.strictEqual(L.offersNear(['steel'], [0, 0, 0], 10, Date.parse('2026-11-30T11:00:00Z')).length, 0);
  // los portanaves se reconocen por el tipo o por su indicativo
  L.ingest({ schema: 'commodity/3', header: {}, message: { systemName: 'Cerca', stationName: 'K7Q-B2Z', marketId: 3700000001, timestamp: '2026-11-30T10:40:00Z', commodities: [{ name: 'steel', stock: 900 }] } });
  assert.strictEqual(L.offersNear(['steel'], [0, 0, 0], 10, Date.parse('2026-11-30T11:00:00Z'))[0].carrier, true);
});

test('EDDN · prohibidos del volcado de Spansh (nombres en inglés) y el dato más nuevo manda', () => {
  const { LiveData } = liveMod();
  const L = new LiveData();
  const dump = { name: 'Sol', id64: 10477373803, coords: { x: 0, y: 0, z: 0 }, stations: [{ id: 128016384, name: 'Daedalus', market: { prohibitedCommodities: ['Narcotics', 'Battle Weapons'], updateTime: '2026-11-30T06:24:33Z' } }],
    bodies: [{ name: 'Earth', stations: [{ id: 99, name: 'Base', market: { prohibitedCommodities: ['Imperial Slaves'], updateTime: '2026-11-01T00:00:00Z' } }] }] };
  assert.strictEqual(L.addDumpStations(dump), 2);
  assert.deepStrictEqual(L.prohibitedIn('Sol', ['basicnarcotics', 'battleweapons', 'imperialslaves']).map((x) => x.keys.length).sort(), [1, 2]);
  // EDDN más reciente: Daedalus ya no prohíbe narcóticos
  L.ingest({ schema: 'commodity/3', header: {}, message: { systemName: 'Sol', stationName: 'Daedalus', marketId: 128016384, timestamp: '2026-11-30T12:00:00Z', commodities: [], prohibited: ['BattleWeapons'] } });
  assert.deepStrictEqual(L.prohibitedIn('Sol', ['basicnarcotics']).map((x) => x.station), []);
  // y un volcado antiguo no pisa lo nuevo
  L.addDumpStations(dump);
  assert.deepStrictEqual(L.prohibitedIn('Sol', ['basicnarcotics']), []);
});

test('EDDN · se guarda y se recupera (y la foto de Spansh sirve de partida)', () => {
  const { LiveData } = liveMod();
  const L = new LiveData(); L.setWatch(['Sol']); L.setTrackKeys(['steel']);
  const seeded = L.seedFromDump({ name: 'Sol', coords: { x: 0, y: 0, z: 0 }, date: '2026-11-30T10:00:00Z', controllingFaction: { name: 'Mother Gaia' }, factions: [{ name: 'Mother Gaia', influence: 0.29, state: 'Boom', activeStates: [{ state: 'Boom' }] }], controllingPower: 'Jerome Archer', powerState: 'Stronghold', powerStateControlProgress: 0.5 });
  assert.strictEqual(seeded.items.length, 0);
  L.ingest(jumpMsg('Sol', '2026-11-30T12:00:00Z', { StarPos: [0, 0, 0], SystemFaction: { Name: 'Mother Gaia' }, Factions: [fac('Mother Gaia', 0.31, ['Boom'])], ControllingPower: 'Jerome Archer', PowerplayState: 'Stronghold', PowerplayStateControlProgress: 0.5 }), 10);
  const L2 = new LiveData(); L2.load(JSON.parse(JSON.stringify(L.toJSON())), Date.parse('2026-11-30T13:00:00Z')); L2.setWatch(['Sol']);
  const w = L2.watchView(null)[0];
  assert.strictEqual(w.updates[0].from, 'spansh'); assert.ok(/29,0 % → 31,0 %/.test(w.updates[0].items[0].text));
  assert.deepStrictEqual(L2.posOf('SOL'), [0, 0, 0]);
});

test('EDDN · Powerplay: el control que llega de fuera se ordena por fecha y no se repite', () => {
  const { Engine } = require('../../core/engine');
  const eng = new Engine({ folder: require('os').tmpdir() });
  const pp = (at, progress, und = 0) => ({ timestamp: at, StarSystem: 'Vigilado', ControllingPower: 'Nakato Kaine', PowerplayState: 'Fortified', PowerplayStateControlProgress: progress, PowerplayStateReinforcement: 100, PowerplayStateUndermining: und });
  assert.strictEqual(eng.addRemoteControl(pp('2026-11-30T12:00:00Z', 0.40)), true);
  assert.strictEqual(eng.addRemoteControl(pp('2026-11-30T10:00:00Z', 0.38)), true); // atrasado: va antes
  assert.strictEqual(eng.addRemoteControl(pp('2026-11-30T12:30:00Z', 0.40)), false); // sin cambios
  assert.strictEqual(eng.addRemoteControl(pp('2026-11-30T12:00:00Z', 0.40)), false); // repetido
  const list = eng.state.powerplay.systems.Vigilado;
  assert.deepStrictEqual(list.map((x) => x.control.progress), [0.38, 0.40]);
  assert.strictEqual(list[1].src, 'eddn');
  eng.setTrackedSystem('Vigilado');
  const v = require('../../core/derive').powerplayView(eng.state, Date.parse('2026-11-30T13:00:00Z'));
  assert.strictEqual(v.system.progress, 0.40);
  if (eng._pending) clearTimeout(eng._pending);
});

test('EDDN · ruta de comercio: precio y stock de cada parada, y aviso si empeora', () => {
  const { LiveData, commodityKey } = liveMod();
  const L = new LiveData();
  L.x.setTradeRoute([{ from: { system: 'A', station: 'Uno' }, to: { system: 'B', station: 'Dos' }, goods: [{ name: 'Gold', amount: 500, buy: 9000, sell: 12000 }] }], commodityKey);
  const r = L.ingest({ schema: 'commodity/3', header: {}, message: { systemName: 'B', stationName: 'Dos', marketId: 2, timestamp: '2026-11-30T10:00:00Z', commodities: [{ name: 'gold', sellPrice: 11000, demand: 9000 }] } });
  assert.strictEqual(r.trade.length, 1);
  const v = L.x.tradeView()['0|sell|gold'];
  assert.strictEqual(v.price, 11000); assert.ok(v.bad); assert.ok(Math.abs(v.delta + 1000 / 12000) < 1e-9);
  L.ingest({ schema: 'commodity/3', header: {}, message: { systemName: 'A', stationName: 'Uno', marketId: 1, timestamp: '2026-11-30T10:00:00Z', commodities: [{ name: 'Gold', buyPrice: 9100, stock: 200 }] } });
  const b = L.x.tradeView()['0|buy|gold'];
  assert.ok(b.short && b.bad); // solo 200 t de las 500
  // otra estación con el mismo nombre en otro sistema no cuenta
  assert.strictEqual(L.ingest({ schema: 'commodity/3', header: {}, message: { systemName: 'C', stationName: 'Dos', marketId: 3, timestamp: '2026-11-30T10:00:00Z', commodities: [{ name: 'Gold', sellPrice: 1 }] } }).trade, null);
});

test('EDDN · lista de deseos: módulos y naves vistos, y portanaves por señales, atraques y mercados', () => {
  const { LiveData } = liveMod();
  const L = new LiveData();
  L.addCoords('Cerca', [0, 0, 3]);
  L.x.setWish(['Int_FrameShiftDrive_Size5_Class5'], ['python_nx']);
  const r = L.ingest({ schema: 'outfitting/2', header: {}, message: { systemName: 'Cerca', stationName: 'Taller', marketId: 7, timestamp: '2026-11-30T10:00:00Z', modules: ['int_frameshiftdrive_size5_class5', 'hpt_x'] } });
  assert.strictEqual(r.mods.length, 1);
  L.ingest({ schema: 'shipyard/2', header: {}, message: { systemName: 'Cerca', stationName: 'Taller', marketId: 7, timestamp: '2026-11-30T10:00:00Z', ships: ['python_nx'] } });
  const w = L.x.wishView([0, 0, 0], Date.parse('2026-11-30T11:00:00Z'));
  assert.strictEqual(w.int_frameshiftdrive_size5_class5[0].dist, 3); assert.strictEqual(w.python_nx[0].kind, 'ship');
  // ya no lo vende: desaparece
  L.ingest({ schema: 'outfitting/2', header: {}, message: { systemName: 'Cerca', stationName: 'Taller', marketId: 7, timestamp: '2026-11-30T10:30:00Z', modules: ['hpt_x'] } });
  assert.strictEqual(L.x.wishView([0, 0, 0], Date.parse('2026-11-30T11:00:00Z')).int_frameshiftdrive_size5_class5, undefined);
  // portanaves: señal del FSS en un sistema y luego atracado en otro (lo sigues)
  L.x.setFollow(['k7q-b2z']);
  const a = L.ingest({ schema: 'fsssignaldiscovered/1', header: {}, message: { StarSystem: 'Cerca', StarPos: [0, 0, 3], timestamp: '2026-11-30T10:00:00Z', signals: [{ SignalName: 'SKULL ONE K7Q-B2Z', IsStation: true, SignalType: 'FleetCarrier', timestamp: '2026-11-30T10:00:00Z' }, { SignalName: '$Warzone_PointRace_High:#index=1;', timestamp: '2026-11-30T10:00:00Z' }, { SignalName: '$MULTIPLAYER_SCENARIO79_TITLE;' }] } });
  assert.strictEqual(a.carrier.cs, 'K7Q-B2Z'); assert.strictEqual(a.signal, 'Cerca');
  const b = L.ingest({ schema: 'journal/1', header: {}, message: { event: 'Docked', StationType: 'FleetCarrier', StationName: 'K7Q-B2Z', StarSystem: 'Lejos', StarPos: [100, 0, 0], timestamp: '2026-11-30T12:00:00Z', MarketID: 3700000001 } });
  assert.ok(b.carrier.moved && b.carrier.followed);
  const f = L.x.followedView([0, 0, 0])[0];
  assert.strictEqual(f.system, 'Lejos'); assert.strictEqual(f.prev, 'Cerca'); assert.strictEqual(f.name, 'SKULL ONE');
  const sig = L.x.signalsNear([0, 0, 0], 50, Date.parse('2026-11-30T12:00:00Z'));
  assert.deepStrictEqual(sig[0].items.map((x) => x.label).sort(), ['RES peligrosa', 'Zona de combate alta']);
  // bartender del portanaves (por su MarketID), con lo que buscas primero
  L.ingest({ schema: 'fcmaterials_journal/1', header: {}, message: { event: 'FCMaterials', timestamp: '2026-11-30T12:05:00Z', MarketID: 3700000001, CarrierName: 'SKULL ONE', CarrierID: 'K7Q-B2Z', Items: [{ id: 1, Name: '$graphene_name;', Price: 900, Stock: 30, Demand: 0 }, { id: 2, Name: '$carbonfibreplating_name;', Price: 800, Stock: 0 }] } });
  const bars = L.x.barsNear([100, 0, 0], 20, ['graphene'], Date.parse('2026-11-30T13:00:00Z'));
  assert.strictEqual(bars[0].match[0].key, 'graphene'); assert.strictEqual(bars[0].count, 1);
});

test('EDDN · sin EDMC: tu propio atraque en un portanaves, su bartender y tus señales del FSS cuentan', () => {
  const { LiveData } = liveMod();
  const L = new LiveData();
  const ev = (event, x) => L.journal({ timestamp: '2026-11-30T16:00:00Z', event, ...x }, Date.parse('2026-11-30T16:00:01Z'));
  ev('FSDJump', { StarSystem: 'Aquí', StarPos: [1, 0, 0] });
  ev('FSSSignalDiscovered', { SystemAddress: 1, SignalName: '$MULTIPLAYER_SCENARIO78_TITLE;', SignalType: 'ResourceExtraction' });
  ev('Docked', { StationName: 'Q2W-77X', StationType: 'FleetCarrier', StarSystem: 'Aquí', MarketID: 3711111111 });
  ev('FCMaterials', { MarketID: 3711111111, CarrierName: 'MI BAR', CarrierID: 'Q2W-77X', Items: [{ id: 1, Name: '$weaponcomponent_name;', Price: 1500, Stock: 9, Demand: 0 }] });
  const now = Date.parse('2026-11-30T16:05:00Z');
  assert.strictEqual(L.x.carriersIn('Aquí', [1, 0, 0], now)[0].bartender, true);
  const b = L.x.barsNear([1, 0, 0], 10, ['weaponcomponent'], now)[0];
  assert.strictEqual(b.name, 'MI BAR'); assert.strictEqual(b.match[0].stock, 9);
  assert.strictEqual(L.x.signalsNear([1, 0, 0], 10, now)[0].items[0].label, 'RES alta');
});

test('Órbita: asentamiento fijado en el juego que Spansh no tiene: se reconoce, y las coordenadas llegan de EDDN o de una visita anterior', () => {
  const m = require('../../core/model'); const d = require('../../core/derive'); const { LiveData } = liveMod();
  const s = m.createState();
  m.applyEvent(s, { timestamp: '2026-12-02T14:37:19Z', event: 'FSDJump', StarSystem: 'Pegasi Sector IH-V c2-19', SystemAddress: 5306197152466, StarPos: [0, 0, 0] });
  const raw = { timestamp: '2026-12-02T14:46:12Z', Flags: 0, Flags2: 0, Latitude: 34.6, Longitude: 79.8, Heading: 115, Altitude: 112389, BodyName: 'Pegasi Sector IH-V c2-19 A 4', PlanetRadius: 2770409, Destination: { System: 5306197152466, Body: 20, Name: 'Ptaszynski Metallurgic Exchange' } };
  m.applyStatus(s, raw, require('../../core/services/status-reader').decode(raw));
  let v = d.view(s);
  assert.strictEqual(v.surfaceNav, null); assert.strictEqual(v.gamePending.name, 'Ptaszynski Metallurgic Exchange');
  // otro comandante se acercó y lo envió por EDDN
  const L = new LiveData();
  L.ingest({ schema: 'approachsettlement/1', header: {}, message: { timestamp: '2026-11-20T10:00:00Z', event: 'ApproachSettlement', Name: 'Ptaszynski Metallurgic Exchange', SystemAddress: 5306197152466, StarSystem: 'Pegasi Sector IH-V c2-19', StarPos: [0, 0, 0], BodyName: 'Pegasi Sector IH-V c2-19 A 4', Latitude: 30.1, Longitude: 70.2 } });
  const hit = L.x.settlementAt(5306197152466, 'Ptaszynski Metallurgic Exchange');
  assert.strictEqual(hit.lat, 30.1);
  s.settlements[hit.name.toLowerCase()] = { ...hit };
  v = d.view(s);
  assert.strictEqual(v.navTarget.kind, 'game'); assert.ok(v.surfaceNav.sameBody); assert.strictEqual(v.gamePending, null);
  // con coordenadas tuyas en otro cuerpo, la brújula sigue en el del juego (que está en este)
  s.surfaceTarget = { lat: 1, lon: 1, body: 'Otro cuerpo', at: '2026-12-02T15:00:00.000Z' };
  v = d.view(s);
  assert.strictEqual(v.navTarget.kind, 'game'); assert.ok(v.navGame && v.navManual);
});

test('EDDN · Códice y escaneos: especies por sistema con nombres aprendidos del Journal, y datos de la ruta', () => {
  const { LiveData } = liveMod();
  const L = new LiveData();
  L.ingest({ schema: 'codexentry/1', header: {}, message: { event: 'CodexEntry', timestamp: '2026-11-30T10:00:00Z', EntryID: 2420407, Name: '$Codex_Ent_Stratum_07_M_Name;', Category: '$Codex_Category_Biology;', System: 'Ruta 2', StarPos: [5, 0, 0], BodyName: 'Ruta 2 A 1' } });
  assert.deepStrictEqual(L.x.codexIn('ruta 2'), { 'Ruta 2 A 1': ['Stratum · 07'] });
  L.journal({ event: 'ScanOrganic', Species: '$Codex_Ent_Stratum_07_Name;', Species_Localised: 'Stratum Tectonicas', Genus: '$Codex_Ent_Stratum_Genus_Name;' });
  assert.deepStrictEqual(L.x.codexIn('Ruta 2'), { 'Ruta 2 A 1': ['Stratum Tectonicas'] });
  assert.strictEqual(L.x.codexNear([0, 0, 0], 10, Date.parse('2026-11-30T11:00:00Z'))[0].dist, 5);
  L.ingest({ schema: 'journal/1', header: {}, message: { event: 'Scan', timestamp: '2026-11-30T10:00:00Z', StarSystem: 'Ruta 2', StarPos: [5, 0, 0], BodyName: 'Ruta 2 A 2', PlanetClass: 'Earthlike body' } });
  L.ingest({ schema: 'journal/1', header: {}, message: { event: 'Scan', timestamp: '2026-11-30T10:00:00Z', StarSystem: 'Ruta 2', StarPos: [5, 0, 0], BodyName: 'Ruta 2 A 3', PlanetClass: 'High metal content body', TerraformState: 'Terraformable' } });
  L.ingest({ schema: 'fssbodysignals/1', header: {}, message: { event: 'FSSBodySignals', timestamp: '2026-11-30T10:00:00Z', StarSystem: 'Ruta 2', StarPos: [5, 0, 0], BodyName: 'Ruta 2 A 1', Signals: [{ Type: '$SAA_SignalType_Biological;', Count: 3 }] } });
  const R = L.x.routeView(['Ruta 1', 'Ruta 2'], Date.parse('2026-11-30T11:00:00Z'));
  assert.deepStrictEqual(R['ruta 2'].notable.sort(), ['ELW', 'Terraformable']); assert.strictEqual(R['ruta 2'].bioSignals, 3); assert.strictEqual(R['ruta 1'], undefined);
  // y todo se guarda
  const L2 = new LiveData(); L2.load(JSON.parse(JSON.stringify(L.toJSON())), Date.parse('2026-11-30T11:00:00Z'));
  assert.deepStrictEqual(L2.x.codexIn('Ruta 2'), { 'Ruta 2 A 1': ['Stratum Tectonicas'] });
});

testAsync('EDDN · ZeroMQ: saludo, READY, suscripción y mensajes troceados (servidor de prueba)', async () => {
  const net = require('net');
  const { ZmtpSub, greeting, readyCommand } = require('../../core/zmtp');
  const frame = (body, more) => { const h = body.length > 255 ? Buffer.alloc(9) : Buffer.alloc(2); h[0] = (body.length > 255 ? 0x02 : 0) | (more ? 1 : 0); if (body.length > 255) h.writeBigUInt64BE(BigInt(body.length), 1); else h[1] = body.length; return Buffer.concat([h, body]); };
  let subscribed = null;
  const server = net.createServer((c) => {
    let buf = Buffer.alloc(0); let step = 0;
    c.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      if (step === 0 && buf.length >= 64) {
        buf = buf.slice(64); step = 1;
        // saludo y READY del PUB, enviados byte a byte para probar el troceado
        const out = Buffer.concat([greeting(), readyCommand({ 'Socket-Type': 'PUB' })]);
        for (let i = 0; i < out.length; i += 1) c.write(out.slice(i, i + 1));
      }
      if (step === 1) {
        // READY del SUB (orden corta) y luego la suscripción (mensaje 0x01)
        if (buf.length >= 2 && buf[0] === 0x04 && buf.length >= 2 + buf[1]) { buf = buf.slice(2 + buf[1]); step = 2; }
      }
      if (step === 2 && buf.length >= 3) {
        subscribed = buf.slice(2, 2 + buf[1]);
        step = 3;
        c.write(Buffer.concat([frame(Buffer.from('uno')), frame(Buffer.alloc(1000, 7)), frame(Buffer.from('a'), true), frame(Buffer.from('b'))]));
      }
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const sub = new ZmtpSub({ host: '127.0.0.1', port: server.address().port });
  const got = [];
  await new Promise((resolve, reject) => {
    sub.on('message', (f) => { got.push(f); if (got.length === 3) resolve(); });
    sub.on('close', (e) => reject(e || new Error('cerrado')));
    setTimeout(() => reject(new Error('sin mensajes')), 3000);
    sub.connect();
  });
  sub.close(); server.close();
  assert.deepStrictEqual([...subscribed], [1]);
  assert.strictEqual(got[0][0].toString(), 'uno');
  assert.strictEqual(got[1][0].length, 1000);
  assert.deepStrictEqual(got[2].map((x) => x.toString()), ['a', 'b']);
});

const linksLib = require('../../core/links');
const FILE_LINK = { id: 'abc1', name: 'Programa', kind: 'file', target: 'C:\\Windows\\System32\\calc.exe', icon: null };
test('accesos: desde la tablet no se puede crear un acceso de tipo archivo', () => {
  const r = linksLib.planSave({ id: 'n1', name: 'x', kind: 'file', target: 'C:\\Windows\\System32\\cmd.exe' }, [], { web: true });
  assert.strictEqual(r.ok, false);
});
test('accesos: desde la tablet no se puede modificar un acceso de tipo archivo (ni convertirlo en web)', () => {
  assert.strictEqual(linksLib.planSave({ id: 'abc1', kind: 'file', target: 'C:\\malo.exe' }, [FILE_LINK], { web: true }).ok, false);
  assert.strictEqual(linksLib.planSave({ id: 'abc1', kind: 'url', target: 'https://inara.cz' }, [FILE_LINK], { web: true }).ok, false);
  assert.strictEqual(linksLib.planSave({ id: 'a-b/c1', kind: 'url', target: 'https://inara.cz' }, [FILE_LINK], { web: true }).ok, false, 'el id se sanea y coincide con el existente');
});
test('accesos: desde la tablet sí se guardan webs http/https', () => {
  const r = linksLib.planSave({ id: 'n2', name: 'Inara', kind: 'url', target: 'inara.cz/elite' }, [FILE_LINK], { web: true });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.link.target, 'https://inara.cz/elite');
  assert.strictEqual(r.link.kind, 'url');
});
test('accesos: esquemas que no son http/https se rechazan (también desde el PC)', () => {
  for (const t of ['javascript:alert(1)', 'file:///C:/Windows/System32/cmd.exe', 'ms-msdt:/id', 'mailto:a@b.c', 'vbscript:x', 'data:text/html,hi', 'ftp://host/x', 'C:\\Windows\\cmd.exe', 'https://a b', 'https://']) {
    for (const web of [true, false]) assert.strictEqual(linksLib.planSave({ id: 'u1', kind: 'url', target: t }, [], { web }).ok, false, `${t} web=${web}`);
  }
  assert.strictEqual(linksLib.cleanUrl('localhost:8080/x'), 'https://localhost:8080/x');
  assert.strictEqual(linksLib.cleanUrl('HTTP://Example.com'), 'HTTP://Example.com');
});
test('accesos: los ids raros se sanean y los iconos no llevan rutas', () => {
  assert.strictEqual(linksLib.cleanId('../../etc/passwd'), 'etcpasswd');
  assert.strictEqual(linksLib.cleanId({ a: 1 }), '');
  assert.strictEqual(linksLib.cleanId('a'.repeat(40)).length, 24);
  assert.strictEqual(linksLib.cleanId(null), '');
  assert.strictEqual(linksLib.cleanIcon('..\\..\\x.exe'), null);
  assert.strictEqual(linksLib.cleanIcon('../abc1.png'), 'abc1.png');
  const r = linksLib.planSave({ id: '../x', kind: 'url', target: 'https://a.com', icon: '..' }, [], { web: true });
  assert.strictEqual(r.link.id, 'x'); assert.strictEqual(r.link.icon, null);
  assert.strictEqual(linksLib.planSave(null, [], { web: true, now: () => 'z9' }).ok, false);
});
test('accesos: desde el PC se siguen pudiendo crear y editar archivos y webs', () => {
  const r = linksLib.planSave({ id: 'p1', name: 'EDMC', kind: 'file', target: 'C:\\Program Files\\EDMC\\EDMarketConnector.exe', icon: 'p1.png' }, [], {});
  assert.deepStrictEqual(r, { ok: true, link: { id: 'p1', name: 'EDMC', kind: 'file', target: 'C:\\Program Files\\EDMC\\EDMarketConnector.exe', icon: 'p1.png' } });
  assert.strictEqual(linksLib.planSave({ id: 'abc1', kind: 'file', target: 'D:\\otro.exe' }, [FILE_LINK], {}).ok, true);
  assert.strictEqual(linksLib.planSave({ id: 'p2', kind: 'file', target: '  ' }, [], {}).ok, false);
});

/* ---------- PIN de la tablet y portapapeles (seguridad) ---------- */
const rl = require('../../core/ratelimit');

test('PIN tablet: ocho fallos bloquean a la IP; el PIN correcto tampoco entra hasta que caduca', () => {
  const l = rl.createLimiter(); const t0 = 1000000;
  for (let i = 0; i < 7; i++) assert.strictEqual(l.fail('192.168.1.50', t0 + i).ok, true);
  assert.strictEqual(l.fail('192.168.1.50', t0 + 8).ok, false);
  const g = l.check('192.168.1.50', t0 + 1000);
  assert.strictEqual(g.ok, false); assert.strictEqual(g.scope, 'ip');
  assert.strictEqual(l.check('192.168.1.51', t0 + 1000).ok, true); // otra IP normal no se ve afectada
  assert.strictEqual(l.check('192.168.1.50', t0 + rl.WINDOW_MS + 1).ok, true); // caduca
});

test('PIN tablet: «::ffff:» y la misma IPv4 son la misma IP; una IPv6 cuenta por su /64', () => {
  assert.strictEqual(rl.ipKey('::ffff:192.168.1.5'), rl.ipKey('192.168.1.5'));
  assert.strictEqual(rl.ipKey('fe80::1:2:3:4'), rl.ipKey('FE80:0:0:0:ffff::9'));
  assert.notStrictEqual(rl.ipKey('2001:db8:0:1::1'), rl.ipKey('2001:db8:0:2::1'));
  const l = rl.createLimiter();
  for (let i = 0; i < 4; i++) l.fail('::ffff:10.0.0.9', 5000);
  for (let i = 0; i < 4; i++) l.fail('10.0.0.9', 5000);
  assert.strictEqual(l.check('10.0.0.9', 5001).ok, false);
  for (let i = 0; i < 8; i++) l.fail(`2001:db8:1:2::${i + 1}`, 5000); // ocho direcciones de la misma red
  assert.strictEqual(l.check('2001:db8:1:2:aaaa::1', 5001).ok, false);
});

test('PIN tablet: los intentos durante el bloqueo no lo alargan y un acierto reinicia solo esa IP', () => {
  const l = rl.createLimiter(); const t0 = 10000;
  for (let i = 0; i < 8; i++) l.fail('10.0.0.2', t0);
  const a = l.check('10.0.0.2', t0 + 1000).retryMs;
  for (let i = 0; i < 50; i++) l.check('10.0.0.2', t0 + 2000);
  assert.strictEqual(l.check('10.0.0.2', t0 + 1000).retryMs, a);
  l.fail('10.0.0.3', t0); l.success('10.0.0.3');
  assert.strictEqual(l._byIp.has(rl.ipKey('10.0.0.3')), false);
});

test('PIN tablet: límite global con espera creciente aunque cambie la IP', () => {
  const l = rl.createLimiter(); const t0 = 50000;
  for (let i = 0; i < rl.GLOBAL_FREE; i++) l.fail(`10.1.${i}.1`, t0); // 20 IPs distintas, ninguna llega a su límite
  const g1 = l.check('10.9.9.9', t0 + 100);
  assert.strictEqual(g1.ok, false); assert.strictEqual(g1.scope, 'global');
  assert.strictEqual(l.check('10.9.9.9', t0 + 3000).ok, true); // 2 s después puede probar otra vez
  l.fail('10.9.9.9', t0 + 3000);
  const g2 = l.check('10.9.9.8', t0 + 3100);
  assert.strictEqual(g2.ok, false); assert.ok(g2.retryMs > 3000, 'la espera se duplica');
  for (let i = 0; i < 40; i++) l.fail('10.9.9.9', t0 + 3000 + i);
  assert.ok(l.check('10.9.9.7', t0 + 4000).retryMs <= rl.MAX_WAIT_MS);
});

test('PIN tablet: el servidor no mira el PIN tras ocho fallos aunque se reconecte, y no lo escribe en el log', () => {
  const { WebClientServer } = require('../webserver');
  const logs = []; const sent = [];
  const srv = new WebClientServer({ getPin: () => '123456', log: (m) => logs.push(m) });
  const mk = () => ({ sock: {}, ip: '192.168.1.77', authed: false });
  srv.reply = (c, o) => sent.push(o);
  for (let i = 0; i < 8; i++) srv.onMessage(mk(), JSON.stringify({ t: 'auth', pin: '99999' + (i % 10) }));
  const fresh = mk(); // conexión nueva: el contador sigue siendo el de la IP
  srv.onMessage(fresh, JSON.stringify({ t: 'auth', pin: '123456' }));
  assert.strictEqual(sent[sent.length - 1].ok, false); assert.strictEqual(sent[sent.length - 1].locked, true);
  assert.strictEqual(fresh.authed, false);
  assert.ok(!logs.some((m) => /99999|123456/.test(m)), 'el PIN no va al log');
  const ok = { sock: {}, ip: '192.168.1.78', authed: false };
  srv.o.initial = () => []; srv.o.onChange = () => {};
  srv.onMessage(ok, JSON.stringify({ t: 'auth', pin: '123456' }));
  assert.strictEqual(ok.authed, true);
});

/* ---------- PIN de 8 cifras y sesiones de la tablet (core/sessions.js + servidor real) ---------- */
const sess = require('../../core/sessions');

test('PIN: los nuevos son de 8 cifras; el de 6 de versiones anteriores sigue siendo válido', () => {
  for (let i = 0; i < 300; i++) assert.ok(/^[0-9]{8}$/.test(sess.newPin()), 'ocho cifras');
  assert.strictEqual(new Set(Array.from({ length: 50 }, () => sess.newPin())).size > 45, true, 'no se repite');
  assert.strictEqual(sess.isPin('12345678'), true);
  assert.strictEqual(sess.isPin('123456'), true); // PIN antiguo guardado en settings.json
  for (const bad of ['1234567', '123456789', '12345', '', null, undefined, 'abcdefgh', '1234 5678']) assert.strictEqual(sess.isPin(bad), false, String(bad));
});

test('PIN: comparación correcta con 6 y con 8 cifras, sin romperse con longitudes distintas', () => {
  assert.strictEqual(sess.pinMatches('12345678', '12345678'), true);
  assert.strictEqual(sess.pinMatches('12345678', '1234 5678'), true); // cleanPin quita lo que no son cifras
  assert.strictEqual(sess.pinMatches('123456', '123456'), true);
  assert.strictEqual(sess.pinMatches('12345678', '123456'), false);
  assert.strictEqual(sess.pinMatches('123456', '12345678'), false);
  assert.strictEqual(sess.pinMatches('12345678', '12345679'), false);
  assert.strictEqual(sess.pinMatches('12345678', ''), false);
  assert.strictEqual(sess.pinMatches('12345678', undefined), false);
  assert.strictEqual(sess.pinMatches('', ''), false); // sin PIN configurado nada entra
  assert.strictEqual(sess.pinMatches('1234', '1234'), false);
  assert.strictEqual(sess.pinMatches('12345678', '1'.repeat(500)), false);
  const src = require('fs').readFileSync(require.resolve('../../core/sessions'), 'utf8');
  assert.ok(/timingSafeEqual\(sha256\(want\), sha256\(/.test(src), 'se comparan hashes de longitud fija en tiempo constante');
});

test('sesiones: emitir, verificar, renovar, caducar y revocar', () => {
  const day = 24 * 3600 * 1000; const t0 = 1000000;
  const s = sess.createSessions({ ttlMs: 30 * day });
  const a = s.issue(t0);
  assert.ok(sess.TOKEN_RE.test(a.token), 'token base64url de 32 bytes');
  assert.notStrictEqual(a.token, a.hash);
  assert.strictEqual(s.verify(a.token, t0 + 1000), a.hash);
  assert.strictEqual(s.verify(a.token.slice(0, -1) + (a.token.endsWith('A') ? 'B' : 'A'), t0 + 1000), null); // un carácter distinto
  for (const bad of ['', 'x', null, undefined, 123, {}, 'a'.repeat(44), '!'.repeat(43)]) assert.strictEqual(s.verify(bad, t0), null);
  // renovable: usarlo a los 20 días lo deja vivo otros 30
  assert.strictEqual(s.verify(a.token, t0 + 20 * day), a.hash);
  assert.strictEqual(s.verify(a.token, t0 + 49 * day), a.hash);
  // caduca tras 30 días sin usarse
  assert.strictEqual(s.verify(a.token, t0 + 49 * day + 30 * day + 1), null);
  assert.strictEqual(s.count(), 0);
  // revocar una y revocar todas
  const b = s.issue(t0); const c = s.issue(t0);
  s.revoke(b.hash); assert.strictEqual(s.verify(b.token, t0), null); assert.strictEqual(s.verify(c.token, t0), c.hash);
  s.issue(t0); s.revokeAll(); assert.strictEqual(s.count(), 0); assert.strictEqual(s.verify(c.token, t0), null);
  // tope de tablets: se descartan las más antiguas
  const m = sess.createSessions({ maxTokens: 3 });
  const all = [1, 2, 3, 4, 5].map((i) => m.issue(t0 + i));
  assert.strictEqual(m.count(), 3);
  assert.strictEqual(m.verify(all[0].token, t0 + 10), null); assert.strictEqual(m.verify(all[4].token, t0 + 10), all[4].hash);
});

test('sesiones: el archivo solo guarda hashes, se relee y descarta las caducadas', () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edb-sess-')); const file = path.join(dir, 'web-sessions.json');
  try {
    const now = Date.now();
    const s = sess.createSessions({ file });
    const a = s.issue(now); const old = s.issue(now - 40 * 24 * 3600 * 1000);
    const raw = fs.readFileSync(file, 'utf8');
    assert.ok(!raw.includes(a.token) && !raw.includes(old.token), 'el token no está en el archivo');
    assert.ok(raw.includes(a.hash), 'sí su SHA-256');
    assert.strictEqual(a.hash, require('crypto').createHash('sha256').update(a.token).digest('hex'));
    assert.ok(!fs.existsSync(`${file}.tmp`), 'sin temporales');
    const again = sess.createSessions({ file }); // otro arranque de la app
    assert.strictEqual(again.verify(a.token, now), a.hash);
    assert.strictEqual(again.verify(old.token, now), null); // la caducada no vuelve
    again.revokeAll();
    assert.strictEqual(sess.createSessions({ file }).verify(a.token, now), null);
    fs.writeFileSync(file, '{ esto no es json'); // archivo estropeado: sin sesiones, sin romper
    assert.strictEqual(sess.createSessions({ file }).count(), 0);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

/** Cliente WebSocket mínimo para probar el servidor real (mensajes de texto con máscara). */
function wsClient(port) {
  const net = require('net'); const crypto = require('crypto');
  return new Promise((resolve, reject) => {
    const sock = net.connect(port, '127.0.0.1');
    let buf = Buffer.alloc(0); let upgraded = false; const inbox = []; let waiter = null; let closed = false;
    const pump = () => { while (waiter && inbox.length) { const w = waiter; waiter = null; w(inbox.shift()); } };
    sock.on('connect', () => sock.write(`GET /ws HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nOrigin: http://127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${crypto.randomBytes(16).toString('base64')}\r\nSec-WebSocket-Version: 13\r\n\r\n`));
    sock.on('error', () => {}); sock.on('close', () => { closed = true; if (waiter) { const w = waiter; waiter = null; w(null); } });
    sock.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      if (!upgraded) { const i = buf.indexOf('\r\n\r\n'); if (i < 0) return; if (!/^HTTP\/1.1 101/.test(buf.toString('utf8', 0, 12))) { reject(new Error('no hay 101')); return; } buf = buf.subarray(i + 4); upgraded = true; resolve(api); }
      while (buf.length >= 2) {
        let len = buf[1] & 0x7f; let off = 2;
        if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); off = 4; } else if (len === 127) break;
        if (buf.length < off + len) break;
        const op = buf[0] & 0x0f; const body = buf.subarray(off, off + len); buf = buf.subarray(off + len);
        if (op === 0x1) { const m = JSON.parse(body.toString('utf8')); if (m.t !== 'hb') inbox.push(m); }
      }
      pump();
    });
    const api = {
      send(obj) {
        const data = Buffer.from(JSON.stringify(obj)); const mask = crypto.randomBytes(4);
        const head = data.length < 126 ? Buffer.from([0x81, 0x80 | data.length]) : Buffer.from([0x81, 0xfe, data.length >> 8, data.length & 255]);
        sock.write(Buffer.concat([head, mask, Buffer.from(data.map((b, i) => b ^ mask[i & 3]))]));
      },
      next: () => new Promise((res) => { if (inbox.length) res(inbox.shift()); else if (closed) res(null); else { waiter = res; } }),
      close: () => sock.destroy(),
    };
  });
}
async function wsAuth(port, payload) { const c = await wsClient(port); c.send({ t: 'auth', ...payload }); const r = await c.next(); return { c, r }; }

testAsync('tablet (servidor real): emparejar con el PIN de 8 cifras, reconectar con el token y cerrar sesión', async () => {
  const { WebClientServer } = require('../webserver');
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edb-sess-')); const file = path.join(dir, 'web-sessions.json');
  const logs = []; const pin = sess.newPin();
  const sessions = sess.createSessions({ file });
  const srv = new WebClientServer({ port: 0, getPin: () => pin, sessions, log: (m) => logs.push(m), initial: () => [['ed:update', { hola: 1 }]], handlers: new Map([['ed:ping', () => 'pong']]) });
  await srv.start(); const port = srv.server.address().port;
  try {
    const first = await wsAuth(port, { pin });
    assert.strictEqual(first.r.ok, true); assert.ok(sess.TOKEN_RE.test(first.r.token), 'recibe un token');
    const token = first.r.token; first.c.close();
    const second = await wsAuth(port, { token }); // reconecta sin PIN
    assert.strictEqual(second.r.ok, true); assert.strictEqual(second.r.token, undefined, 'no se emite otro token');
    assert.strictEqual((await second.c.next()).ch, 'ed:update'); // y recibe los datos iniciales
    second.c.send({ t: 'call', id: 7, ch: 'ed:ping', args: [] });
    const res = await second.c.next(); assert.strictEqual(res.ok, true); assert.strictEqual(res.result, 'pong');
    assert.ok(!fs.readFileSync(file, 'utf8').includes(token), 'el servidor no guarda el token');
    // «Cerrar sesión» en la tablet: anula su token
    second.c.send({ t: 'logout' }); await new Promise((r) => setTimeout(r, 100));
    const afterLogout = await wsAuth(port, { token }); assert.strictEqual(afterLogout.r.ok, false); assert.strictEqual(afterLogout.r.bad, 'token'); afterLogout.c.close(); second.c.close();
    // Nuevo PIN = revocar todo: el token de otra tablet deja de valer y la conectada se echa
    const other = await wsAuth(port, { pin }); const t2 = other.r.token; assert.ok(t2);
    sessions.revokeAll(); for (const c of [...srv.clients]) srv.drop(c);
    let last = 1; for (let i = 0; i < 5 && last; i++) last = await other.c.next(); assert.strictEqual(last, null, 'la conexión se cierra');
    const revoked = await wsAuth(port, { token: t2 }); assert.strictEqual(revoked.r.ok, false); assert.strictEqual(revoked.r.bad, 'token'); revoked.c.close();
    assert.ok(!logs.some((m) => m.includes(pin) || m.includes(token) || m.includes(t2)), 'ni el PIN ni el token van al registro');
  } finally { srv.stop(); fs.rmSync(dir, { recursive: true, force: true }); }
});

test('OBS: claves, direcciones, ajustes visibles y llamadas permitidas (core/obs.js)', () => {
  const obs = require('../../core/obs'); const fs = require('fs'); const path = require('path');
  const k = obs.newKey(); assert.ok(obs.validKey(k)); assert.notStrictEqual(k, obs.newKey(), 'cada clave es distinta');
  assert.ok(obs.keyMatches(k, k)); assert.ok(!obs.keyMatches(k.replace(/.$/, (c) => (c === 'a' ? 'b' : 'a')), k)); assert.ok(!obs.keyMatches('', k)); assert.ok(!obs.keyMatches(k, undefined), 'sin clave real no entra nadie');
  assert.ok(obs.isLoopback('127.0.0.1') && obs.isLoopback('::1') && obs.isLoopback('::ffff:127.0.0.1')); assert.ok(!obs.isLoopback('192.168.1.20') && !obs.isLoopback(''));
  assert.strictEqual(obs.overlayUrl('http://127.0.0.1:8742/', 'brujula', k, false), `http://127.0.0.1:8742/obs/brujula?k=${k}`);
  assert.ok(obs.overlayUrl('http://x:1', 'radar', k, true).endsWith('&demo=1')); assert.ok(obs.overlayUrl('http://x:1', 'radar', k, false, 'en').endsWith('&l=en')); assert.ok(obs.find('valiosos'), 'Planetas valiosos tiene su dirección');
  for (const o of obs.OVERLAYS) assert.ok(fs.existsSync(path.join(__dirname, '..', 'renderer', o.file)), `existe ${o.file}`);
  assert.strictEqual(new Set(obs.OVERLAYS.map((o) => o.id)).size, obs.OVERLAYS.length, 'ids únicos');
  // ajustes: por defecto desactivado, «mostrar siempre» activado y solo en este PC; solo se aceptan booleanos
  assert.deepStrictEqual(obs.normalize(undefined), { enabled: false, always: true, lan: false });
  assert.strictEqual(obs.cleanPref('obs.lan', true), true); assert.strictEqual(obs.cleanPref('obs.lan', 'si'), undefined); assert.strictEqual(obs.cleanPref('obs.key', true), undefined); assert.strictEqual(obs.cleanPref('web.enabled', true), undefined);
  // una página de OBS solo ve lo necesario para pintar: nada de claves, PIN ni ajustes internos
  const seen = obs.filterPrefs({ skin: 'neon', lang: 'en', overlay: { scale: 120 }, webPin: '12345678', obsKey: k, skull: { token: 'x' }, bgsWebhook: 'https://discord', carrierTwitch: { file: 'C:\\x' }, web: { enabled: true } });
  assert.deepStrictEqual(Object.keys(seen).sort(), ['lang', 'overlay', 'skin']);
  for (const ch of ['ed:run', 'ed:settings-set', 'ed:settings', 'ed:obs-info', 'ed:obs-newkey', 'ed:copy', 'ed:open', 'ed:web-info']) assert.ok(!obs.CALLS.has(ch), `${ch} no lo puede llamar una página de OBS`);
  assert.ok(obs.CALLS.has('ed:snapshot') && obs.CALLS.has('ed:obs-settings') && obs.EVENTS.has('ed:update') && !obs.EVENTS.has('ed:web') && !obs.EVENTS.has('ed:controls'));
});

testAsync('OBS (servidor real): página con clave, WebSocket de solo lectura y sin tocar a las tablets', async () => {
  const { WebClientServer, obsPage } = require('../webserver'); const obs = require('../../core/obs'); const http = require('http'); const path = require('path'); const fs = require('fs');
  const key = obs.newKey(); let on = true; let lan = false; const calls = [];
  const get = (port, p) => new Promise((res, rej) => http.get({ host: '127.0.0.1', port, path: p }, (r) => { let b = ''; r.on('data', (d) => { b += d; }); r.on('end', () => res({ code: r.statusCode, body: b, headers: r.headers })); }).on('error', rej));
  const srv = new WebClientServer({
    port: 0, host: '127.0.0.1', rendererDir: path.join(__dirname, '..', 'renderer'), getPin: () => '12345678', log: () => {}, tabletOn: () => false,
    obs: { isOn: () => on, isLan: () => lan, getKey: () => key },
    initial: () => [['ed:update', { snap: 1 }], ['ed:controls', { secreto: 1 }]],
    handlers: new Map([['ed:snapshot', () => ({ view: 1 })], ['ed:obs-settings', () => ({ skin: 'neon' })], ['ed:run', () => { calls.push('run'); return { ok: true }; }]]),
  });
  await srv.start(); const port = srv.server.address().port;
  try {
    // página: con la clave, sale el overlay con el shim de OBS (y no el de la tablet)
    const ok = await get(port, `/obs/brujula?k=${key}`); assert.strictEqual(ok.code, 200);
    assert.ok(ok.body.includes('web/obs-shim.js') && ok.body.includes('<base href="/r/">') && ok.body.includes('web/obs.css') && ok.body.includes('overlay-brujula-ui.js'));
    assert.ok(!ok.body.includes('web/shim.js'), 'no lleva el shim de la tablet'); assert.ok(/no-store/.test(ok.headers['cache-control']));
    assert.ok(ok.body.indexOf('web/obs-shim.js') < ok.body.indexOf('overlay-brujula-ui.js'), 'el shim va antes del código del overlay');
    for (const o of obs.OVERLAYS) assert.strictEqual((await get(port, `/obs/${o.id}?k=${key}&demo=1`)).code, 200, o.id);
    assert.strictEqual((await get(port, `/obs/brujula?k=${'0'.repeat(32)}`)).code, 403, 'clave mala'); assert.strictEqual((await get(port, '/obs/brujula')).code, 403, 'sin clave');
    assert.ok(/Invalid key/.test((await get(port, `/obs/brujula?k=${'0'.repeat(32)}&l=en`)).body), 'el aviso sale en inglés con ?l=en'); assert.ok(/Clave no válida/.test((await get(port, '/obs/brujula')).body));
    assert.strictEqual((await get(port, `/obs/nada?k=${key}`)).code, 404); assert.strictEqual((await get(port, `/obs/..%2f..%2fmain.js?k=${key}`)).code, 404);
    // con OBS desactivado, nada
    on = false; assert.strictEqual((await get(port, `/obs/brujula?k=${key}`)).code, 404); on = true;
    // la tablet está desactivada: ni la interfaz ni el PIN
    assert.strictEqual((await get(port, '/r/')).code, 404); assert.strictEqual((await get(port, '/')).code, 404);
    const pinTry = await wsAuth(port, { pin: '12345678' }); assert.strictEqual(pinTry.r.ok, false); pinTry.c.close();
    // WebSocket de OBS
    const bad = await wsAuth(port, { obs: 'x'.repeat(32) }); assert.strictEqual(bad.r.ok, false); assert.strictEqual(bad.r.bad, 'key'); bad.c.close();
    const a = await wsAuth(port, { obs: key }); assert.strictEqual(a.r.ok, true); assert.strictEqual(a.r.obs, true); assert.strictEqual(a.r.token, undefined, 'sin token de sesión');
    const first = await a.c.next(); assert.strictEqual(first.ch, 'ed:update'); // solo recibe el estado del juego, no ed:controls
    a.c.send({ t: 'call', id: 1, ch: 'ed:snapshot', args: [] }); const snap = await a.c.next(); assert.deepStrictEqual(snap.result, { view: 1 });
    a.c.send({ t: 'call', id: 2, ch: 'ed:run', args: ['dock'] }); const refused = await a.c.next(); assert.strictEqual(refused.ok, false); assert.deepStrictEqual(calls, [], 'no ejecuta nada');
    srv.send('ed:controls', { x: 1 }); srv.send('ed:web', { pin: '12345678' }); srv.send('ed:update', { snap: 2 });
    const next = await a.c.next(); assert.strictEqual(next.ch, 'ed:update', 'solo le llega ed:update'); assert.deepStrictEqual(next.data, { snap: 2 });
    assert.strictEqual(srv.status().clients.length, 0, 'no cuenta como tablet'); assert.strictEqual(srv.status().obsClients, 1);
    // solo este PC, salvo que se permita la red local
    assert.ok(srv.obsAllowed('127.0.0.1') && srv.obsAllowed('::ffff:127.0.0.1') && !srv.obsAllowed('192.168.1.40')); lan = true; assert.ok(srv.obsAllowed('192.168.1.40')); lan = false;
    // «Crear claves nuevas»: la clave vieja deja de valer al instante
    const old = key; a.c.close();
    const moved = obs.newKey(); srv.o.obs.getKey = () => moved;
    assert.strictEqual((await get(port, `/obs/brujula?k=${old}`)).code, 403); const stale = await wsAuth(port, { obs: old }); assert.strictEqual(stale.r.ok, false); stale.c.close();
    // obsPage no toca el resto de la página
    const raw = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'overlay.html'), 'utf8'); const page = obsPage(raw, 'abc');
    assert.ok(page.includes('name="ed-stamp" content="abc"') && page.includes('connect-src'));
  } finally { srv.stop(); }
});

testAsync('OBS (servidor real): con la tablet activada sigue pidiendo PIN y con OBS desactivado no entra ninguna página', async () => {
  const { WebClientServer } = require('../webserver'); const obs = require('../../core/obs'); const key = obs.newKey();
  const srv = new WebClientServer({ port: 0, getPin: () => '12345678', log: () => {}, tabletOn: () => true, obs: { isOn: () => false, isLan: () => false, getKey: () => key } });
  await srv.start(); const port = srv.server.address().port;
  try {
    const off = await wsAuth(port, { obs: key }); assert.strictEqual(off.r.ok, false); assert.strictEqual(off.r.bad, 'off'); off.c.close();
    const tablet = await wsAuth(port, { pin: '12345678' }); assert.strictEqual(tablet.r.ok, true); assert.ok(tablet.r.token); tablet.c.close();
    assert.strictEqual(srv.status().obsClients, 0);
  } finally { srv.stop(); }
});

testAsync('tablet (servidor real): el PIN de 6 cifras de antes sigue valiendo y se cambia por un token; con 8 cifras no sirven 6', async () => {
  const { WebClientServer } = require('../webserver');
  const srv = new WebClientServer({ port: 0, getPin: () => '246810', log: () => {} });
  await srv.start(); const port = srv.server.address().port;
  try {
    const old = await wsAuth(port, { pin: '246810' }); // tablet con el PIN guardado de una versión anterior
    assert.strictEqual(old.r.ok, true); assert.ok(sess.TOKEN_RE.test(old.r.token), 'recibe token a cambio del PIN antiguo'); old.c.close();
    const viaToken = await wsAuth(port, { token: old.r.token }); assert.strictEqual(viaToken.r.ok, true); viaToken.c.close();
    const bad = await wsAuth(port, { pin: '24681' }); assert.strictEqual(bad.r.ok, false); assert.strictEqual(bad.r.bad, 'pin'); bad.c.close();
    srv.o.getPin = () => '13572468'; // «Nuevo PIN»: ahora de 8 cifras
    const six = await wsAuth(port, { pin: '246810' }); assert.strictEqual(six.r.ok, false); six.c.close();
    const eight = await wsAuth(port, { pin: '13572468' }); assert.strictEqual(eight.r.ok, true); eight.c.close();
  } finally { srv.stop(); }
});

testAsync('tablet (servidor real): los tokens inválidos o caducados cuentan en el limitador igual que un PIN erróneo', async () => {
  const { WebClientServer } = require('../webserver');
  const logs = [];
  const sessions = sess.createSessions({ ttlMs: 1000 });
  const srv = new WebClientServer({ port: 0, getPin: () => '97531864', sessions, log: (m) => logs.push(m) });
  await srv.start(); const port = srv.server.address().port;
  try {
    const good = sessions.issue(Date.now() - 5000); // ya caducado
    const inventado = sess.createSessions().issue().token; // bien formado, pero este servidor no lo conoce
    const fails = [good.token, inventado, 'basura', good.token, inventado, 'x'.repeat(43), good.token, inventado];
    for (const [i, token] of fails.entries()) {
      const r = await wsAuth(port, { token }); assert.strictEqual(r.r.ok, false, `intento ${i}`); assert.strictEqual(r.r.bad, 'token'); r.c.close();
    }
    const locked = await wsAuth(port, { pin: '97531864' }); // ni el PIN correcto entra mientras dura el bloqueo
    assert.strictEqual(locked.r.ok, false); assert.strictEqual(locked.r.locked, true); assert.ok(locked.r.wait > 0); locked.c.close();
    assert.ok(logs.some((m) => /sesión no válida o caducada/.test(m)));
    assert.ok(!logs.some((m) => m.includes('97531864') || m.includes(good.token) || m.includes(inventado)), 'ni el PIN ni el token van al registro');
  } finally { srv.stop(); }
});

test('portapapeles para la tablet: solo coordenadas, normalizadas; el resto no sale', () => {
  const geo = require('../../core/geo');
  assert.strictEqual(geo.coordsOnly('12.345, -67.89'), '12.345, -67.89');
  assert.strictEqual(geo.coordsOnly('  Lat: -5,5 Lon: 120,25 '), '-5.5, 120.25');
  assert.strictEqual(geo.coordsOnly('hunter2 12 34'), null);
  assert.strictEqual(geo.coordsOnly('mi clave es 12 34'), null);
  assert.strictEqual(geo.coordsOnly('1234567'), null);
  assert.strictEqual(geo.coordsOnly('1.5 2.5 ' + 'x'.repeat(60)), null);
  assert.strictEqual(geo.coordsOnly('1.5, 2.5' + ' '.repeat(100) + 'z'), null);
  assert.strictEqual(geo.coordsOnly(''), null);
  assert.strictEqual(geo.coordsOnly(null), null);
});

test('importar build desde la tablet: solo si lo copiado es una build; basura o contraseñas no', () => {
  const builds = require('../../core/builds');
  assert.strictEqual(builds.looksLikeBuild('MiContraseñaSecreta!2026'), false);
  assert.strictEqual(builds.looksLikeBuild(''), false);
  assert.strictEqual(builds.looksLikeBuild('{"foo":1}'), false);
  assert.strictEqual(builds.looksLikeBuild(JSON.stringify([{ header: { appName: 'x' }, data: { Ship: 'python', Modules: [{ Slot: 'Armour', Item: 'python_armour_grade1' }] } }])), true);
});

test('#68: webserver.js no contiene bytes NUL literales (usa la secuencia de escape)', () => {
  const b = require('fs').readFileSync(require('path').join(__dirname, '..', 'webserver.js'));
  assert.strictEqual(b.includes(0), false);
});

test('#69: una bomba zlib o gzip no agota la memoria (EDDN y enlaces de build)', () => {
  const zlib = require('zlib');
  const bomb = zlib.deflateSync(Buffer.alloc(8 * 1024 * 1024, 0x20));
  assert.strictEqual(require('../../core/eddn').decode(bomb), null);
  const gz = zlib.gzipSync(Buffer.alloc(8 * 1024 * 1024, 0x20)).toString('base64');
  assert.throws(() => require('../../core/builds').decodeLink('?data=' + encodeURIComponent(gz)));
});

test('#70: EDDN descarta mensajes con fecha futura y acepta los de ahora', () => {
  const zlib = require('zlib'); const eddn = require('../../core/eddn');
  const mk = (ts) => zlib.deflateSync(Buffer.from(JSON.stringify({ $schemaRef: 'https://eddn.edcd.io/schemas/journal/1', header: { gameversion: '4.0.0.1' }, message: { event: 'FSDJump', timestamp: ts, StarSystem: 'X' } })));
  assert.strictEqual(eddn.decode(mk('2099-01-01T00:00:00Z')), null);
  assert.ok(eddn.decode(mk(new Date().toISOString())));
});

test('#71: el límite global del PIN no deja fuera a una tablet con token (solo cuenta la IP)', () => {
  const { createLimiter } = require('../../core/ratelimit');
  const lim = createLimiter(); const t = 1000;
  for (let i = 0; i < 25; i++) lim.fail(`10.0.0.${i + 1}`, t);
  assert.strictEqual(lim.check('10.0.1.1', t).ok, false); // con PIN, bloqueo global
  assert.strictEqual(lim.check('10.0.1.1', t, { perIpOnly: true }).ok, true); // con token, no
  for (let i = 0; i < 8; i++) lim.fail('10.0.1.2', t, { perIpOnly: true });
  assert.strictEqual(lim.check('10.0.1.2', t, { perIpOnly: true }).ok, false); // pero su IP sí se limita
});

test('#72: coordenadas con el menos tipográfico («−») conservan el signo', () => {
  const geo = require('../../core/geo');
  assert.deepStrictEqual(geo.parseCoords('\u221212.3, 45.6'), { lat: -12.3, lon: 45.6 });
  assert.deepStrictEqual(geo.parseCoords('12.3, \u221245.6'), { lat: 12.3, lon: -45.6 });
});

test('#73: ventana guardada con la barra de título fuera de pantalla no se acepta', () => {
  const { boundsVisible } = require('../../core/windowbounds');
  const d = [{ workArea: { x: 0, y: 0, width: 1920, height: 1040 } }];
  assert.strictEqual(boundsVisible({ x: 100, y: -880, width: 800, height: 1000 }, d), false);
  assert.strictEqual(boundsVisible({ x: 100, y: 50, width: 800, height: 600 }, d), true);
});

test('#74: shim de la tablet: sin conexión los canales {ok} devuelven {ok:false}, no null', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'renderer', 'web', 'shim.js'), 'utf8');
  assert.ok(/const lost = \(ch\) =>/.test(src));
  assert.ok(!/resolve\(null\)/.test(src.replace(/\/\/.*$/gm, '')));
});

test('#83 shim de la tablet: las llamadas en cola caducan (salvo los ajustes)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'renderer', 'web', 'shim.js'), 'utf8');
  assert.ok(/QUEUE_TTL/.test(src) && /DURABLE/.test(src) && src.includes('at: Date.now()'));
});

test('#82 webserver: el manejador de error de arranque se quita al escuchar', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'webserver.js'), 'utf8');
  assert.ok(src.includes("srv.removeListener('error', onStartError)"));
});

test('#89 ed:run exige confirmación en el servidor para las acciones con confirm; el renderer la envía tras armar', () => {
  const fs = require('fs'); const path = require('path');
  const actions = require('../../core/actions');
  assert.ok(actions.ACTIONS.eject.confirm && actions.ACTIONS.srv_eject.confirm);
  const main = readMainAll();
  assert.ok(main.includes("confirmed !== true) return { ok: false, error: 'needs-confirm' }"));
  assert.ok(fs.readFileSync(path.join(__dirname, '..', 'preload.js'), 'utf8').includes("'ed:run', id, confirmed === true"));
  assert.ok(readRendererAll().includes('window.edbubble.run(id, !!a.confirm)'));
});

test('#90 y #91: el portapapeles nulo no lanza y los accesos ({ok}) sin conexión devuelven {ok:false}', () => {
  const fs = require('fs'); const path = require('path');
  const app = readRendererAll();
  assert.strictEqual(app.split("(await window.edbubble.clipboardRead()) || ''").length - 1, 2);
  const shim = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'web', 'shim.js'), 'utf8');
  assert.ok(shim.includes("'ed:link-open', 'ed:link-save'"));
});

test('#97 modelo: LoadGame, Died y Resurrect sueltan el vehículo desplegado', () => {
  for (const evn of ['LoadGame', 'Died', 'Resurrect']) {
    const s = model.createState();
    model.applyEvent(s, ev('LaunchSRV', { SRVType: 'mev_rhino', SRVType_Localised: 'SRV Rhino', PlayerControlled: true }));
    assert.strictEqual(s.srv.type, 'mev_rhino');
    model.applyEvent(s, ev(evn, { Commander: 'X' }));
    assert.strictEqual(s.srv.type, null, evn);
  }
});

test('#98 modelo: PowerplayJoin, PowerplayLeave y PowerplayDefect cambian la potencia', () => {
  const s = model.createState();
  model.applyEvent(s, ev('Powerplay', { Power: 'Li Yong-Rui', Rank: 20, Merits: 123456 }));
  model.applyEvent(s, ev('PowerplayDefect', { FromPower: 'Li Yong-Rui', ToPower: 'Zemina Torval' }));
  assert.deepStrictEqual([s.powerplay.power, s.powerplay.rank, s.powerplay.merits], ['Zemina Torval', 0, 0]);
  model.applyEvent(s, ev('PowerplayLeave', { Power: 'Zemina Torval' }));
  assert.deepStrictEqual([s.powerplay.power, s.powerplay.rank, s.powerplay.merits], [null, null, null]);
  model.applyEvent(s, ev('PowerplayJoin', { Power: 'Felicia Winters' }));
  assert.strictEqual(s.powerplay.power, 'Felicia Winters');
});

test('#99 buscador: al bajar de 3 caracteres se invalida la petición en vuelo', () => {
  const src = readRendererAll();
  assert.ok(src.includes('if (q.length < 3) { ui.search.seq += 1;'));
});

test('#100 BGS Discord: el reintento reanuda desde la parte que falló (comprobación del código)', () => {
  const src = readMainAll();
  assert.ok(src.includes('const bgsSend = async (text, label, from = 0)') && src.includes('bgsNet.autoSent'));
});

test('#101 alertas: «Bajo ataque» solo si te atacan a ti (el caza o la nave nodriza no cuentan)', () => {
  const mk = (target) => { const s = model.createState(); model.applyEvent(s, { event: 'UnderAttack', timestamp: new Date().toISOString(), ...(target ? { Target: target } : {}) }); return derive.alerts(s).some((a) => a.text === 'Bajo ataque'); };
  assert.strictEqual(mk('You'), true);
  assert.strictEqual(mk(undefined), true);
  assert.strictEqual(mk('Fighter'), false);
  assert.strictEqual(mk('Mothership'), false);
});

test('#102 modelo: LaunchVessel de otro (PlayerControlled false) no fija tu vehículo', () => {
  const s = model.createState();
  model.applyEvent(s, ev('LaunchVessel', { VesselType: 'lander01', VesselType_Localised: 'Nomad', PlayerControlled: false }));
  assert.strictEqual(s.srv.type, null);
  model.applyEvent(s, ev('LaunchVessel', { VesselType: 'lander01', VesselType_Localised: 'Nomad', PlayerControlled: true }));
  assert.strictEqual(s.srv.type, 'lander01');
});

testAsync('#103 trazar ruta: si la ruta ya acababa en el destino y no cambia, no se da por confirmada', async () => {
  const g = fakeGame({ confirm: false });
  g.state.route = [{ system: 'Aquí' }, { system: 'Sol' }];
  const r = await plot.plotRoute('Sol', 0, { keys: g.keys, binds: g.kb, getState: () => g.state, clipboard: g.clipboard });
  assert.strictEqual(r.error, 'not-confirmed');
});

test('#104 alertas: se ordenan por gravedad (peligro, aviso, información) conservando el orden dentro de cada grupo', () => {
  const l = [{ level: 'info', text: 'i1' }, { level: 'warn', text: 'w1' }, { level: 'danger', text: 'd1' }, { level: 'warn', text: 'w2' }, { level: 'danger', text: 'd2' }, { level: 'info', kind: 'dock', text: 'dock' }];
  assert.deepStrictEqual(derive.sortAlerts(l).map((a) => a.text), ['d1', 'd2', 'w1', 'w2', 'dock', 'i1']);
  const s = model.createState();
  model.applyEvent(s, { event: 'UnderAttack', timestamp: new Date().toISOString() });
  s.status.flags = { isOverHeating: true, isLowFuel: true };
  assert.strictEqual(derive.alerts(s)[0].level, 'danger');
});

test('alertas: el atraque desaparece al aterrizar y «Combustible bajo» no se repite con el de la ruta', () => {
  const s = model.createState();
  s.docking = { active: true, pad: 12 };
  s.status.flags = {};
  assert.ok(derive.alerts(s).some((a) => a.kind === 'dock'));
  s.status.flags = { isDocked: true };
  assert.ok(!derive.alerts(s).some((a) => a.kind === 'dock'));
  s.docking = null; s.status.flags = { isLowFuel: true };
  assert.ok(derive.alerts(s).some((a) => a.text === 'Combustible bajo'));
  assert.ok(!['colLive', 'wish', 'carrier', 'bartender'].some((k) => derive.alerts(s).some((a) => a.kind === k)));
});

test('#105 ajustes: «A pie» tiene su propio salto automático y hereda el de Vuelo hasta que se toque', () => {
  const fsx = require('fs'); const pth = require('path');
  const main = readMainAll();
  const app = readRendererAll();
  assert.ok(main.includes('srv: true, apie: true') && main.includes('p.jump.apie = p.jump.vuelo'));
  assert.ok(app.includes("key === 'onfoot' ? 'apie'") && app.includes("setRow('jump.apie'"));
});

test('#106 y #107: barras del plan de colonización con máximo seguro y aviso en el cuerpo si falla el pintado', () => {
  const app = readRendererAll();
  assert.ok(app.includes('Math.max(1, ...sel.cargo.map((x) => x.t))'));
  assert.ok(app.includes('No se ha podido pintar esta pantalla'));
  assert.ok(app.includes('function fitAlerts('));
});

test('Minería: el campo Zona del formulario no es number, apunta al escribir y el refresco no rompe el foco', () => {
  const app = readRendererAll();
  assert.ok(!/id="mark-zone"[^>]*type="number"/.test(app), 'un input number lanza InvalidStateError en setSelectionRange');
  assert.ok(app.includes("ev.target.id === 'mark-zone'"));
  assert.ok(/try \{ if \(sel\[0\] != null\) el\.setSelectionRange/.test(app));
});

test('Repintado: lo escrito sin guardar sobrevive y los campos sin id se reencuentran', () => {
  const r = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'shared', 'render.js'), 'utf8');
  assert.ok(r.includes('function collectDrafts(') && r.includes('restoreDrafts(drafts)'));
  assert.ok(r.includes('function fieldKey(') && r.includes('data-rr-'));
  assert.ok(/try \{ if \(sel\[0\] != null\) el\.setSelectionRange/.test(r));
  assert.ok(fs.readFileSync(path.join(__dirname, '..', 'renderer', 'arranque.js'), 'utf8').includes("ev.target.id === 'mark-mineral'"));
});

test('#113 y #114: distancia del carrier por sistema actual, especies sin repetir y paginador de cerca con fitN', () => {
  const app = readRendererAll();
  assert.ok(app.includes('const key = `${sys}|${here}`;'));
  assert.ok(app.includes('function shortSpList('));
  assert.ok(app.includes("fitN('exonear', 7))"));
  assert.ok(app.includes('ui.exoNearPage = 0;'));
});

/* ---------- BGS (core/bgs.js) ---------- */
const bgsT = () => {
  const bgs = require('../../core/bgs');
  const s = model.createState();
  const at = (h, m = 0) => `2026-12-04T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00Z`;
  const jump = (h, inf = [0.4, 0.3, 0.2], extra = {}) => bgs.apply(s, { timestamp: at(h), event: 'FSDJump', StarSystem: 'Pegasi Sector IH-V c2-28', SystemAddress: 111,
    SystemFaction: { Name: 'A' }, Factions: [{ Name: 'A', Influence: inf[0], FactionState: 'Boom' }, { Name: 'B', Influence: inf[1], FactionState: 'None' }, { Name: 'C', Influence: inf[2], FactionState: 'War' }, { Name: "Pilots' Federation Local Branch", Influence: 0 }], ...extra });
  const dock = (h, fac = 'B', type = 'Coriolis') => bgs.apply(s, { timestamp: at(h), event: 'Docked', StarSystem: 'Pegasi Sector IH-V c2-28', SystemAddress: 111, StationFaction: { Name: fac }, StationType: type });
  return { bgs, s, at, jump, dock };
};

test('BGS: misión con +++ para la facción y + secundaria; la fallida resta para la que la dio', () => {
  const { bgs, s, at, jump, dock } = bgsT();
  jump(10); dock(10);
  bgs.apply(s, { timestamp: at(10, 5), event: 'MissionAccepted', MissionID: 1, Faction: 'B', TargetFaction: 'C', Name: 'Mission_Delivery' });
  bgs.apply(s, { timestamp: at(10, 6), event: 'MissionAccepted', MissionID: 2, Faction: 'B', Name: 'Mission_Courier' });
  bgs.apply(s, { timestamp: at(11), event: 'MissionCompleted', MissionID: 1, Faction: 'B', FactionEffects: [
    { Faction: 'B', Influence: [{ SystemAddress: 111, Trend: 'UpGood', Influence: '+++' }] },
    { Faction: '', Influence: [{ SystemAddress: 111, Trend: 'UpGood', Influence: '+' }] }] }); // facción vacía (fallo del juego): la de destino
  bgs.apply(s, { timestamp: at(12), event: 'MissionFailed', MissionID: 2 });
  bgs.addTick(s, at(9));
  const v = bgs.view(s, Date.parse(at(13)));
  const sys = v.cur.find((x) => x.addr === '111');
  const B = sys.factions.find((f) => f.name === 'B'); const C = sys.factions.find((f) => f.name === 'C');
  assert.strictEqual(B.inf, 3); assert.strictEqual(B.lvl[3], 1); assert.strictEqual(B.failed, 1);
  assert.strictEqual(C.inf2, 1);
  assert.strictEqual(sys.name, 'Pegasi Sector IH-V c2-28');
});


test('#92 BGS: CapShipBond respeta el límite de 5 min de la zona de conflicto', () => {
  const { bgs, s, at, jump, dock } = bgsT();
  jump(10);
  bgs.apply(s, { timestamp: at(10), event: 'SupercruiseDestinationDrop', Type: '$Warzone_PointRace_Low;' });
  assert.strictEqual(bgs.apply(s, { timestamp: at(10, 2), event: 'CapShipBond', AwardingFaction: 'A', Reward: 1000 }), true);
  assert.strictEqual(bgs.apply(s, { timestamp: at(10, 20), event: 'CapShipBond', AwardingFaction: 'A', Reward: 1000 }), false, 'más de 5 min después de la última acción');
});

test('#93 BGS: un Location en otro sistema no hereda la facción de la estación anterior', () => {
  const { bgs, s, at, jump, dock } = bgsT();
  jump(10); dock(10, 'B');
  assert.strictEqual(bgs.apply(s, { timestamp: at(11), event: 'MarketBuy', TotalCost: 100, Count: 1 }), true);
  bgs.apply(s, { timestamp: at(12), event: 'Location', StarSystem: 'Otro', SystemAddress: 222, Docked: false });
  assert.strictEqual(bgs.apply(s, { timestamp: at(12, 5), event: 'MarketBuy', TotalCost: 100, Count: 1 }), false);
});

test('#94 BGS: una acción con fecha inválida se descarta', () => {
  const { bgs, s, at, jump, dock } = bgsT();
  jump(10); dock(10, 'B');
  assert.strictEqual(bgs.apply(s, { timestamp: 'no-es-fecha', event: 'MarketBuy', TotalCost: 100, Count: 1 }), false);
});

test('#95 controles: las cámaras 1 a 10 se revisan y tienen nombre', () => {
  const a = require('../../core/actions');
  const c = a.checkControls({ binds: {}, otherDevices: new Set() });
  const it = c.items.find((x) => x.action === 'VanityCameraTen');
  assert.ok(it && it.label === 'Cámara 10' && it.status === 'unbound');
  assert.ok(!('UI_Back' in a.BIND_NAMES));
});
test('atraque: existe el paso final dock_back (UI_Back) para cerrar el panel al concederte plataforma', () => {
  const a = require('../../core/actions');
  assert.deepStrictEqual(a.getAction('dock_back').steps, [{ press: 'UI_Back' }]);
});
test('BGS: comercio (beneficio y pérdida), mercado negro, cartografía y exobiología van a la facción de la estación', () => {
  const { bgs, s, at, jump, dock } = bgsT();
  jump(10); dock(10, 'A');
  bgs.apply(s, { timestamp: at(10, 1), event: 'MarketBuy', Type: 'gold', Count: 10, TotalCost: 90000 });
  bgs.apply(s, { timestamp: at(10, 2), event: 'MarketSell', Type: 'gold', Count: 10, SellPrice: 10000, TotalSale: 100000, AvgPricePaid: 9000 });
  bgs.apply(s, { timestamp: at(10, 3), event: 'MarketSell', Type: 'tea', Count: 2, TotalSale: 1000, AvgPricePaid: 1000 });
  bgs.apply(s, { timestamp: at(10, 4), event: 'MarketSell', Type: 'slaves', Count: 1, TotalSale: 5000, AvgPricePaid: 1000, BlackMarket: true });
  bgs.apply(s, { timestamp: at(10, 5), event: 'MultiSellExplorationData', BaseValue: 1000, Bonus: 500, TotalEarnings: 1200 });
  bgs.apply(s, { timestamp: at(10, 6), event: 'SellOrganicData', BioData: [{ Value: 1000000, Bonus: 0 }, { Value: 500, Bonus: 500 }] });
  const A = bgs.view(s, Date.parse(at(11))).cur[0].factions.find((f) => f.name === 'A');
  assert.strictEqual(A.buy, 90000); assert.strictEqual(A.trade, 10000 - 1000); assert.strictEqual(A.black, 4000);
  assert.strictEqual(A.carto, 1500); assert.strictEqual(A.exo, 1001000);
});

test('BGS: recompensas (mitad en portanaves), bonos, rescate y asesinatos con la facción de la nave fijada', () => {
  const { bgs, s, at, jump, dock } = bgsT();
  jump(10); dock(10, 'A', 'FleetCarrier');
  bgs.apply(s, { timestamp: at(10, 1), event: 'RedeemVoucher', Type: 'bounty', Factions: [{ Faction: 'A', Amount: 1000 }, { Faction: 'Otra de fuera', Amount: 50 }] });
  dock(10, 'A');
  bgs.apply(s, { timestamp: at(10, 2), event: 'RedeemVoucher', Type: 'CombatBond', Faction: 'C', Amount: 300 });
  bgs.apply(s, { timestamp: at(10, 3), event: 'SearchAndRescue', Name: 'occupiedcryopod', Count: 3 });
  bgs.apply(s, { timestamp: at(10, 4), event: 'ShipTargeted', TargetLocked: true, PilotName: '$npc_name_decorate:#name=Bob;', PilotName_Localised: 'Bob', Faction: 'B' });
  bgs.apply(s, { timestamp: at(10, 5), event: 'CommitCrime', CrimeType: 'murder', Faction: 'A', Victim: 'Bob' });
  bgs.apply(s, { timestamp: at(10, 6), event: 'CommitCrime', CrimeType: 'onFoot_murder', Faction: 'C', Victim: 'x' });
  const v = bgs.view(s, Date.parse(at(11)));
  const F = (n) => v.cur[0].factions.find((f) => f.name === n);
  assert.strictEqual(F('A').bounty, 500); assert.strictEqual(F('A').sar, 3);
  assert.strictEqual(F('C').bonds, 300); assert.strictEqual(F('C').murderFoot, 1);
  assert.strictEqual(F('B').murder, 1);
  assert.ok(!v.cur[0].factions.some((f) => f.name === 'Otra de fuera'));
});

test('BGS: misión de guerra sin influencia cuenta como de conflicto', () => {
  const { bgs, s, at, jump } = bgsT();
  jump(10);
  bgs.apply(s, { timestamp: at(10, 1), event: 'MissionAccepted', MissionID: 9, Faction: 'C', Name: 'Mission_Assassinate_Legal_War' });
  bgs.apply(s, { timestamp: at(10, 2), event: 'MissionCompleted', MissionID: 9, Faction: 'C', FactionEffects: [{ Faction: 'C', Influence: [] }] });
  assert.strictEqual(bgs.view(s, Date.parse(at(11))).cur[0].factions[0].conflict, 1);
});

test('BGS: ventanas por tick (actual y anterior) y variación de influencia frente al cambio anterior', () => {
  const { bgs, s, at, jump, dock } = bgsT();
  bgs.setTicks(s, [at(5), at(12)]);
  jump(8, [0.4, 0.3, 0.2]); dock(8, 'B');
  bgs.apply(s, { timestamp: at(9), event: 'MultiSellExplorationData', TotalEarnings: 100 });
  jump(13, [0.38, 0.33, 0.2]); dock(13, 'B');
  bgs.apply(s, { timestamp: at(14), event: 'MultiSellExplorationData', TotalEarnings: 200 });
  bgs.setMy(s, 'B');
  const v = bgs.view(s, Date.parse(at(15)));
  assert.strictEqual(v.cur[0].factions[0].carto, 200);
  assert.strictEqual(v.prev[0].factions[0].carto, 100);
  const info = v.systems['111'];
  const B = info.factions.find((f) => f.name === 'B');
  assert.ok(Math.abs(B.delta - 0.03) < 1e-9); assert.strictEqual(B.my, true);
  assert.ok(Math.abs(info.myGap - 0.05) < 1e-9); assert.strictEqual(info.myRank, 2);
  assert.ok(!info.factions.some((f) => f.name === "Pilots' Federation Local Branch"));
});

test('BGS: lo grande no viaja con el estado (no enumerable) y el tick de Zoy se lee bien', () => {
  const { bgs, s, jump } = bgsT();
  jump(10);
  assert.ok(!Object.keys(s).includes('_bgs'));
  assert.ok(!JSON.stringify(s).includes('Pegasi'));
  assert.strictEqual(bgs.parseGalTick({ lastGalaxyTick: '2026-12-04T14:52:10.123Z' }), '2026-12-04T14:52:10.123Z');
  assert.strictEqual(bgs.parseGalTick({}), null);
  assert.strictEqual(bgs.addTick(s, '2026-12-04T14:52:10Z'), true);
  assert.strictEqual(bgs.addTick(s, '2026-12-04T14:52:40Z'), false); // el mismo tick (menos de un minuto)
});

test('BGS: informe para Discord sin lo excluido; troceado en mensajes de menos de 2000 caracteres', () => {
  const { bgs, s, at, jump, dock } = bgsT();
  bgs.setTicks(s, [at(9)]);
  jump(10); dock(10, 'A');
  bgs.apply(s, { timestamp: at(10, 1), event: 'MultiSellExplorationData', TotalEarnings: 4800000 });
  dock(10, 'B');
  bgs.apply(s, { timestamp: at(10, 2), event: 'MarketSell', Count: 1, TotalSale: 10, AvgPricePaid: 100 });
  let txt = bgs.report(bgs.view(s, Date.parse(at(11))), 'cur', { cmdr: 'Adder' });
  assert.ok(/CMDR Adder/.test(txt)); assert.ok(/\*\*A\*\* \(40 %\): Cartografía 4,8 M CR/.test(txt), txt);
  assert.ok(/🔴 \*\*B\*\*.*\*Comercio pérdida 90 CR\*/.test(txt), txt);
  bgs.setExclude(s, ['111|B']);
  txt = bgs.report(bgs.view(s, Date.parse(at(11))), 'cur');
  assert.ok(!/\*\*B\*\*/.test(txt));
  bgs.setExclude(s, ['111']);
  assert.strictEqual(bgs.report(bgs.view(s, Date.parse(at(11))), 'cur'), '');
  const parts = bgs.splitDiscord(Array.from({ length: 300 }, (_, i) => `línea ${i} ${'x'.repeat(20)}`).join('\n'));
  assert.ok(parts.length > 1 && parts.every((p) => p.length <= 1900));
});

test('BGS: solo se aceptan webhooks de Discord por https', () => {
  const { isWebhook } = require('../../core/bgs');
  assert.ok(isWebhook('https://discord.com/api/webhooks/123456789012345678/abcDEF_ghi-jklmnopqrstuvwxyz0123'));
  assert.ok(isWebhook('https://discordapp.com/api/webhooks/123456789012345678/abcDEF_ghi-jklmnopqrstuvwxyz0123'));
  assert.ok(!isWebhook('http://discord.com/api/webhooks/123456789012345678/abcDEF_ghi-jklmnopqrstuvwxyz0123'));
  assert.ok(!isWebhook('https://evil.com/api/webhooks/123456789012345678/abcDEF_ghi-jklmnopqrstuvwxyz0123'));
  assert.ok(!isWebhook('https://discord.com.evil.com/api/webhooks/1/abc'));
});

test('BGS: escenarios anotados a mano suman y restan', () => {
  const { bgs, s, at, jump } = bgsT();
  bgs.setTicks(s, [at(9)]); jump(10);
  bgs.setManual(s, [{ at: at(10, 1), addr: 111, name: 'Pegasi Sector IH-V c2-28', f: 'A', k: 'scenario', v: 1 }, { at: at(10, 2), addr: 111, f: 'A', k: 'scenario', v: 1 }, { at: at(10, 3), addr: 111, f: 'A', k: 'scenario', v: -1 }]);
  assert.strictEqual(bgs.view(s, Date.parse(at(11))).cur[0].factions[0].scenario, 1);
});

test('BGS: el historial al arrancar recupera las acciones de diarios anteriores', () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edb-bgs-'));
  const L = (o) => JSON.stringify(o);
  const t = new Date(Date.now() - 3600000).toISOString();
  fs.writeFileSync(path.join(dir, 'Journal.2026-12-03T100000.01.log'), [
    L({ timestamp: t, event: 'Location', StarSystem: 'Sol', SystemAddress: 10477373803, Docked: true, StationFaction: { Name: 'Mother Gaia' }, StationType: 'Orbis', Factions: [{ Name: 'Mother Gaia', Influence: 0.5, FactionState: 'Boom' }] }),
    L({ timestamp: t, event: 'ShipTargeted', TargetLocked: true, PilotName_Localised: 'Zed', Faction: 'Mother Gaia' }),
    L({ timestamp: t, event: 'MultiSellExplorationData', TotalEarnings: 777 }),
  ].join('\n'));
  fs.writeFileSync(path.join(dir, 'Journal.2026-12-04T100000.01.log'), '');
  const { Engine } = require('../../core/engine');
  const E = new Engine({ folder: dir });
  E.loadHistory();
  const v = E.bgsView();
  const f = v.cur.concat(v.prev).flatMap((x) => x.factions).find((x) => x.name === 'Mother Gaia');
  assert.ok(f && f.carto === 777);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('BGS: sección junto a Powerplay, canales en la ventana y en la tablet, y el webhook solo desde el PC', () => {
  const fs = require('fs'); const path = require('path');
  const rd = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
  const app = readRendererAll(); const main = readMainAll(); const pre = rd('preload.js'); const shim = rd('renderer', 'web', 'shim.js');
  assert.ok(/\{ id: 'powerplay', label: 'Powerplay', built: true \}, \{ id: 'bgs', label: 'BGS', built: true \}/.test(app));
  assert.ok(/ui\.section === 'bgs' \? screenBgs\(s, v\)/.test(app));
  assert.ok(/const SECTION_IDS = \[[^\]]*'bgs'/.test(main));
  for (const ch of ['bgs-tick-refresh', 'bgs-my', 'bgs-exclude', 'bgs-manual', 'bgs-copy', 'bgs-post', 'bgs-webhook-paste', 'bgs-webhook-clear']) {
    assert.ok(main.includes(`handle('ed:${ch}'`), ch); assert.ok(pre.includes(`'ed:${ch}'`), ch); assert.ok(shim.includes(`c('ed:${ch}')`), ch);
  }
  assert.ok(/const WEB_DENY = new Set\(\['ed:bgs-webhook-paste', 'ed:bgs-webhook-clear',/.test(main));
  assert.ok(/delete p\.bgsWebhook;/.test(main)); // la URL no sale en los ajustes
});

test('BGS ZC a pie: cuenta al primer bono, sube de tamaño con un bono mayor y caduca a los 5 min', () => {
  const { bgs, s, at, jump } = bgsT();
  bgs.setTicks(s, [at(9)]); jump(10);
  bgs.apply(s, { timestamp: at(10, 1), event: 'ApproachSettlement', Name: 'Hope Camp', SystemAddress: 111 });
  bgs.apply(s, { timestamp: at(10, 2), event: 'FactionKillBond', Reward: 3000, AwardingFaction: 'C', VictimFaction: 'B' });
  bgs.apply(s, { timestamp: at(10, 3), event: 'FactionKillBond', Reward: 3000, AwardingFaction: 'C', VictimFaction: 'B' });
  bgs.apply(s, { timestamp: at(10, 4), event: 'FactionKillBond', Reward: 40000, AwardingFaction: 'C', VictimFaction: 'B' });
  bgs.apply(s, { timestamp: at(10, 20), event: 'FactionKillBond', Reward: 40000, AwardingFaction: 'C', VictimFaction: 'B' }); // 16 min después: ya no cuenta
  bgs.apply(s, { timestamp: at(10, 30), event: 'ApproachSettlement', Name: 'Rock Camp', SystemAddress: 111 });
  bgs.apply(s, { timestamp: at(10, 31), event: 'FactionKillBond', Reward: 20000, AwardingFaction: 'C', VictimFaction: 'B' });
  const C = bgs.view(s, Date.parse(at(11))).cur[0].factions.find((f) => f.name === 'C');
  assert.strictEqual(C.gcz, 2); assert.deepStrictEqual(C.gczSize, { l: 0, m: 1, h: 1 });
  assert.deepStrictEqual(C.settlements, ['Hope Camp', 'Rock Camp']);
  assert.ok(/ZC a pie 1 alta, 1 media \(Hope Camp, Rock Camp\)/.test(bgs.report(bgs.view(s, Date.parse(at(11))), 'cur')));
});

test('BGS ZC en el espacio: una por zona, con capitán, operaciones especiales y nave capital; supercrucero la cierra', () => {
  const { bgs, s, at, jump } = bgsT();
  bgs.setTicks(s, [at(9)]); jump(10);
  bgs.apply(s, { timestamp: at(10, 1), event: 'SupercruiseDestinationDrop', Type: '$Warzone_PointRace_High:#index=1;' });
  bgs.apply(s, { timestamp: at(10, 2), event: 'FactionKillBond', Reward: 80000, AwardingFaction: 'C', VictimFaction: 'B' });
  bgs.apply(s, { timestamp: at(10, 3), event: 'ShipTargeted', TargetLocked: true, PilotName: '$LUASC_Scenario_Warzone_NPC_WarzoneGeneral_Fed;', Faction: 'B' });
  bgs.apply(s, { timestamp: at(10, 4), event: 'FactionKillBond', Reward: 80000, AwardingFaction: 'C', VictimFaction: 'B' });
  bgs.apply(s, { timestamp: at(10, 5), event: 'FactionKillBond', Reward: 80000, AwardingFaction: 'C', VictimFaction: 'B' }); // el capitán solo una vez
  bgs.apply(s, { timestamp: at(10, 6), event: 'ShipTargeted', TargetLocked: true, PilotName: '$LUASC_Scenario_Warzone_NPC_SpecOps_A;', Faction: 'B' });
  bgs.apply(s, { timestamp: at(10, 7), event: 'FactionKillBond', Reward: 80000, AwardingFaction: 'C', VictimFaction: 'B' });
  bgs.apply(s, { timestamp: at(10, 8), event: 'CapShipBond', Reward: 9000000, AwardingFaction: 'C', VictimFaction: 'B' });
  bgs.apply(s, { timestamp: at(10, 9), event: 'SupercruiseEntry' });
  bgs.apply(s, { timestamp: at(10, 10), event: 'FactionKillBond', Reward: 80000, AwardingFaction: 'C', VictimFaction: 'B' }); // fuera de la zona
  bgs.apply(s, { timestamp: at(10, 20), event: 'SupercruiseDestinationDrop', Type: '$Warzone_PointRace_Low:#index=2;' });
  bgs.apply(s, { timestamp: at(10, 21), event: 'FactionKillBond', Reward: 1000, AwardingFaction: 'C', VictimFaction: 'B' });
  bgs.apply(s, { timestamp: at(10, 22), event: 'FactionKillBond', Reward: 500, AwardingFaction: 'C', VictimFaction: '$faction_Thargoid;' });
  const v = bgs.view(s, Date.parse(at(11)));
  const C = v.cur[0].factions.find((f) => f.name === 'C');
  assert.strictEqual(C.scz, 2); assert.deepStrictEqual(C.sczSize, { l: 1, m: 0, h: 1 });
  assert.deepStrictEqual(C.czObj, { capt: 1, specops: 1, prop: 0, cs: 1 });
  assert.ok(/ZC en el espacio 1 alta, 1 baja \(capitán, ala de operaciones especiales, nave capital\)/.test(bgs.report(v, 'cur')), bgs.report(v, 'cur'));
});

test('BGS historial: hasta 10 ticks, el más nuevo primero; tramo de más de 30 h marcado y el primero aproximado', () => {
  const { histWindows } = require('../../core/bgs');
  const H = (h) => Date.parse('2026-12-04T00:00:00Z') + h * 3600000;
  const iso = (h) => new Date(H(h)).toISOString();
  const w = histWindows([iso(-72), iso(-24), iso(0)], H(5));
  assert.strictEqual(w.length, 4);
  assert.strictEqual(w[0].from, H(0)); assert.strictEqual(w[0].to, Infinity);
  assert.deepStrictEqual([w[1].from, w[1].to, w[1].gap], [H(-24), H(0), false]);
  assert.deepStrictEqual([w[2].from, w[2].to, w[2].gap], [H(-72), H(-24), true]);
  assert.ok(w[3].approx && w[3].to === H(-72));
  const many = histWindows(Array.from({ length: 20 }, (_, i) => iso(-24 * i)), H(1));
  assert.strictEqual(many.length, 10);
  assert.strictEqual(histWindows([], H(0))[0].noTick, true);
});

test('BGS historial: informe de un tick antiguo por su número', () => {
  const { bgs, s, at, jump, dock } = bgsT();
  bgs.setTicks(s, ['2026-12-02T10:00:00Z', '2026-12-03T10:00:00Z', at(10)]);
  bgs.apply(s, { timestamp: '2026-12-02T12:00:00Z', event: 'FSDJump', StarSystem: 'Pegasi Sector IH-V c2-28', SystemAddress: 111, Factions: [{ Name: 'A', Influence: 0.5 }] });
  bgs.apply(s, { timestamp: '2026-12-02T12:01:00Z', event: 'Docked', StarSystem: 'Pegasi Sector IH-V c2-28', SystemAddress: 111, StationFaction: { Name: 'A' }, StationType: 'Orbis' });
  bgs.apply(s, { timestamp: '2026-12-02T12:02:00Z', event: 'MultiSellExplorationData', TotalEarnings: 2000000 });
  const v = bgs.view(s, Date.parse(at(11)));
  assert.strictEqual(v.wins[2].n, 1); assert.strictEqual(v.wins[0].n, 0);
  const txt = bgs.report(v, 2);
  assert.ok(/tick 02\/12 10:00 UTC → 03\/12 10:00 UTC/.test(txt), txt); assert.ok(/Cartografía 2 M CR/.test(txt), txt);
  assert.strictEqual(bgs.report(v, 0), '');
});

test('BGS: envío automático a Discord con su ajuste, una vez por tick', () => {
  const main = readMainAll();
  assert.ok(/key === 'bgsAuto'( \|\| key === '\w+')*\) return bool\(value\)/.test(main));
  assert.ok(/(?:ctx\.)?settings\.bgsAutoLast && (?:ctx\.)?settings\.bgsAutoLast\.tick === t/.test(main));
  assert.ok(/if \((?:ctx\.)?settings\.bgsAuto\) bgsNet\.autoPending = t;/.test(main));
});

test('BGS: informe solo de tu facción (aunque esté quitada del informe general)', () => {
  const { bgs, s, at, jump, dock } = bgsT();
  bgs.setTicks(s, [at(9)]); jump(10);
  dock(10, 'A'); bgs.apply(s, { timestamp: at(10, 1), event: 'MultiSellExplorationData', TotalEarnings: 1000000 });
  dock(10, 'B'); bgs.apply(s, { timestamp: at(10, 2), event: 'MultiSellExplorationData', TotalEarnings: 2000000 });
  bgs.setExclude(s, ['111|B']);
  const v = bgs.view(s, Date.parse(at(11)));
  const txt = bgs.report(v, 'cur', { only: 'B', cmdr: 'Adder' });
  assert.ok(/\*\*BGS · desde el tick .* · B · CMDR Adder/.test(txt), txt);
  assert.ok(/\*\*B\*\*.*Cartografía 2 M CR/.test(txt)); assert.ok(!/\*\*A\*\*/.test(txt));
  assert.strictEqual(bgs.report(v, 'cur', { only: 'C' }), '');
  const main = readMainAll();
  assert.ok(/const only = opts && opts\.mine \? (?:ctx\.)?engine\.state\.bgs\.my : null;/.test(main));
});

testAsync('#117 webserver: arrancar dos veces seguidas no deja un segundo servidor, y parar durante el arranque no deja uno suelto', async () => {
  const { WebClientServer } = require('../webserver');
  const net = require('net');
  const free = await new Promise((res) => { const t = net.createServer(); t.listen(0, () => { const pt = t.address().port; t.close(() => res(pt)); }); });
  const canConnect = (pt) => new Promise((res) => { const c = net.connect(pt, '127.0.0.1'); c.on('connect', () => { c.destroy(); res(true); }); c.on('error', () => res(false)); });
  const a = new WebClientServer({ port: free, getPin: () => '12345678', log: () => {} });
  const p1 = a.start(); const p2 = a.start();
  assert.strictEqual(p1, p2, 'la segunda llamada espera a la primera');
  const st = await p1;
  assert.strictEqual(st.running, true); assert.strictEqual(st.error, null);
  assert.ok(a.server && await canConnect(free));
  a.stop();
  assert.strictEqual(await canConnect(free), false);
  // stop() mientras arranca: el servidor se cierra al terminar y no queda ninguno escuchando
  const b = new WebClientServer({ port: free, getPin: () => '12345678', log: () => {} });
  const pb = b.start(); b.stop();
  const sb = await pb;
  assert.strictEqual(sb.running, false); assert.strictEqual(b.server, null);
  await new Promise((r) => setTimeout(r, 50));
  assert.strictEqual(await canConnect(free), false, 'el puerto queda libre');
  // y se puede volver a arrancar
  const sb2 = await b.start(); assert.strictEqual(sb2.running, true); b.stop();
});

testAsync('#118 webserver: una conexión sin autenticar se cierra a los 30 s y no admite mensajes grandes', async () => {
  const { WebClientServer } = require('../webserver');
  const srv = new WebClientServer({ port: 0, getPin: () => '12345678', log: () => {} });
  await srv.start(); const port = srv.server.address().port;
  try {
    const c = await wsClient(port);
    await new Promise((r) => setTimeout(r, 50));
    const cl = [...srv.clients][0]; assert.ok(cl && !cl.authed);
    srv.heartbeat(); assert.strictEqual(srv.clients.size, 1, 'recién conectada: sigue');
    cl.since -= 31000; cl.seen = Date.now(); // aunque conteste a los ping
    srv.heartbeat();
    assert.strictEqual(srv.clients.size, 0);
    let last = 1; for (let i = 0; i < 5 && last; i++) last = await c.next(); assert.strictEqual(last, null, 'el servidor cierra');
    const big = await wsClient(port);
    big.send({ t: 'call', id: 1, ch: 'x', args: ['a'.repeat(3000)] });
    let l2 = 1; for (let i = 0; i < 5 && l2; i++) l2 = await big.next(); assert.strictEqual(l2, null, 'mensaje grande sin autenticar: se echa');
    const ok = await wsClient(port); ok.send({ t: 'auth', pin: '00000000' }); assert.strictEqual((await ok.next()).bad, 'pin'); ok.close();
  } finally { srv.stop(); }
});

test('#119 acciones: ids como «constructor» o «toString» no son acciones', () => {
  const actions = require('../../core/actions');
  for (const id of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 7, null]) {
    assert.strictEqual(actions.getAction(id), null, String(id));
    assert.deepStrictEqual(actions.build(id, {}), { error: 'unknown-action' });
  }
  assert.ok(actions.getAction('gear'));
  const main = readMainAll();
  assert.ok(main.includes('actions.getAction(String(id))') && !main.includes('actions.ACTIONS[String(id)]'));
});

testAsync('#120 trazar ruta: si se cancela a mitad, el mapa se cierra; si el juego pierde el foco, no se pulsa nada más', async () => {
  const g = fakeGame(); let cancel = false;
  const r = await plot.plotRoute('Sol', 0, { keys: g.keys, binds: g.kb, getState: () => g.state, clipboard: g.clipboard, onStep: (t) => { if (t.startsWith('Buscando')) cancel = true; }, isCancelled: () => cancel });
  assert.strictEqual(r.error, 'cancelled');
  assert.strictEqual(g.state.status.guiFocus, 'NoFocus', 'el mapa no se queda abierto');
  const g2 = fakeGame({ loseFocusAt: 2 });
  const r2 = await plot.plotRoute('Sol', 0, { keys: g2.keys, binds: g2.kb, getState: () => g2.state, clipboard: g2.clipboard });
  assert.strictEqual(r2.error, 'focus-lost');
  assert.strictEqual(g2.state.status.guiFocus, 'GalaxyMap', 'sin foco no se envían teclas');
});

test('#121 instalador: todo lo que core/ y app/ cargan de src/ y definitions/ está en la lista de stage.js', () => {
  const fs = require('fs'); const path = require('path');
  const repo = path.join(__dirname, '..', '..');
  const stageSrc = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'stage.js'), 'utf8');
  const staged = new Set();
  for (const m of stageSrc.matchAll(/for \(const f of \[([^\]]*)\]\) copy\(`([^`$]*)\$\{f\}([^`]*)`\)/g)) for (const n of m[1].match(/'([^']+)'/g) || []) staged.add(m[2] + n.slice(1, -1) + m[3]);
  for (const m of stageSrc.matchAll(/copy\('([^']+)'\)/g)) staged.add(m[1]);
  assert.ok(staged.has('core'), 'se lee la lista de stage.js');
  const inStage = (rel) => [...staged].some((x) => rel === x || rel.startsWith(`${x}/`));
  const resolveReq = (from, spec) => {
    const base = path.resolve(path.dirname(from), spec);
    for (const c of [base, `${base}.js`, `${base}.json`, path.join(base, 'index.js')]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
    return null;
  };
  const queue = [];
  for (const f of fs.readdirSync(path.join(repo, 'core'))) if (f.endsWith('.js')) queue.push(path.join(repo, 'core', f));
  for (const f of ['main.js', 'preload.js', 'webserver.js']) queue.push(path.join(repo, 'app', f));
  const seen = new Set(); const missing = [];
  while (queue.length) {
    const f = queue.pop();
    if (seen.has(f) || !f.endsWith('.js')) continue;
    seen.add(f);
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/require\(\s*['"](\.[^'"]*)['"]\s*\)/g)) {
      const t = resolveReq(f, m[1]); if (!t) continue;
      const rel = path.relative(repo, t).split(path.sep).join('/');
      if (!/^(src|definitions)\//.test(rel) && !/^app\/(?!node_modules)/.test(rel) && !rel.startsWith('core/')) continue;
      if (/^app\//.test(rel)) { if (!/^app\/(main|preload|webserver|updater|overlay|overlay-layout|carrier-twitch|foreground|mousewatch)\.js$|^app\/ipc\/[a-z]+\.js$|^app\/package\.json$/.test(rel)) missing.push(`${path.relative(repo, f)} -> ${rel} (app/)`); continue; }
      if (!inStage(rel)) missing.push(`${path.relative(repo, f).split(path.sep).join('/')} -> ${rel}`);
      queue.push(t);
    }
  }
  assert.deepStrictEqual(missing, [], `faltan en scripts/stage.js: ${missing.join(' | ')}`);
});

test('taladros: colocar, quitar uno, borrar todos y recordar la ubicación para la vez siguiente', () => {
  const rigs = require('../../core/rigs'); const mining = require('../../core/mining');
  const R = 1737000, k = 1 / 30316; // grados por metro
  const at = (n, e) => ({ lat: n * k, lon: e * k, radius: R, body: 'B 1' });
  let st = rigs.fresh('B 1'), hist = {};
  const step = (op, pos) => { const r = rigs.apply(st, op, pos, hist, 1000); st = r.st; hist = r.hist; };
  step('add', at(0, 0)); step('add', at(90, 0)); step('add', at(0, 90));
  assert.strictEqual(st.list.length, 3);
  step('del:1');
  assert.strictEqual(st.list.length, 2, 'quitar uno');
  assert.strictEqual(hist['B 1'].rigs.length, 2, 'lo guardado sigue al día');
  step('clear');
  assert.strictEqual(st.list.length, 0);
  assert.strictEqual(hist['B 1'].rigs.length, 2, 'borrar los círculos no borra lo guardado');
  step('load', at(500, 500));
  assert.strictEqual(st.ghosts.length, 2, 'se cargan los sitios anteriores');
  step('add', at(1, 1)); // junto al primero: lo da por cumplido
  assert.strictEqual(st.ghosts.length, 1);
  assert.strictEqual(hist['B 1'].rigs.length, 2, 'lo guardado conserva los que faltan por colocar');
  const info = rigs.savedInfo(hist, 'B 1', 1000 + 22 * 86400000);
  assert.strictEqual(info.days, 22); assert.ok(info.ready && !info.late);
  step('forget');
  assert.strictEqual(hist['B 1'], undefined);
  const g = mining.rigGuide([{ lat: 0, lon: 0 }], { lat: 50 * k, lon: 0, heading: 0 }, R, 75);
  assert.strictEqual(g.rigs.length, 1); assert.ok(!g.ok);
  const gv = mining.ghostView([{ lat: 0, lon: 0 }, { lat: 10 * k, lon: 0 }], { lat: 50 * k, lon: 0, heading: 0 }, R);
  assert.ok(gv[0].dist < gv[1].dist);
});

test('taladros recogidos por el plugin: «quitar último», «×» y «borrar todos» los quitan de la pantalla', () => {
  const rigs = require('../../core/rigs');
  const m = 1 / 30316;
  const known = [{ lat: 5 * m, lon: 0 }, { lat: 200 * m, lon: 0 }];
  let r = rigs.apply(rigs.fresh('B 2'), 'undo', null, {}, 1, known);
  assert.strictEqual(rigs.visibleKnown(r.st, known).length, 1, 'quitar último oculta el último recogido');
  r = rigs.apply(r.st, 'clear', null, r.hist, 1, known);
  assert.strictEqual(rigs.visibleKnown(r.st, known).length, 0, 'borrar todos oculta los recogidos');
  assert.strictEqual(rigs.visibleKnown(rigs.apply(rigs.fresh('B 3'), 'delk:0', null, {}, 1, known).st, known).length, 1, '× quita solo ese');
});

test('taladro que marcas y luego recoges: el plugin lo registra en el mismo sitio y no sale duplicado', () => {
  const rigs = require('../../core/rigs');
  const m = 1 / 30316; const R = 1737000;
  const pos = { lat: 100 * m, lon: 0, radius: R };
  const st = rigs.apply(rigs.fresh('B 4'), 'add', pos, {}, 1, []).st;
  const known = [{ lat: 103 * m, lon: 0 }, { lat: 300 * m, lon: 0 }];
  assert.strictEqual(rigs.visibleKnown(st, known, R).length, 1, 'el de 3 m del marcado es el mismo');
  assert.strictEqual(rigs.visibleKnown(st, known).length, 2, 'sin radio no se compara');
});

test('recogidos del plugin: no se dibujan, pero se guardan para cargar los sitios anteriores (sin repetir ni volver tras olvidar)', () => {
  const rigs = require('../../core/rigs');
  const m = 1 / 30316; const R = 1737000;
  const seen = [{ lat: 10 * m, lon: 0 }, { lat: 12 * m, lon: 0 }, { lat: 200 * m, lon: 0 }];
  let st = rigs.fresh('B 5');
  let h = rigs.mergeSeen(st, {}, seen, R, 5);
  assert.strictEqual(h['B 5'].rigs.length, 2, 'dos a menos de 35 m son uno');
  assert.strictEqual(rigs.mergeSeen(st, h, seen, R, 6), h, 'sin novedades no cambia');
  const pos = { lat: 10 * m, lon: 0, radius: R };
  st = rigs.apply(st, 'add', pos, h, 7).st;
  assert.strictEqual(rigs.visibleKnown(st, [], R).length, 0);
  const f = rigs.apply(rigs.fresh('B 5'), 'forget', pos, h, 8);
  assert.strictEqual(f.hist['B 5'], undefined);
  f.st.hidden = seen.map(rigs.keyOf);
  assert.strictEqual(rigs.mergeSeen(f.st, f.hist, seen, R, 9)['B 5'], undefined, 'olvidados no vuelven');
});

test('análisis de la sesión: últimos 10 min, traspasos y consejos de taladros, rodeos y pausas', () => {
  const mining = require('../../core/mining');
  const t0 = 1000000;
  const live = { saved_at: t0, session: { refined: [{ t: t0 - 1200 }, { t: t0 - 900 }, { t: t0 - 500 }, { t: t0 - 100 }], loads: [60, 50] },
    summary: { cycle_s_median: 380, spacing: { nn_min_m: 80, nn_mean_m: 100 }, sinuosity_median: 1.9, segments: [{ from: 3, to: 1, sinuosity: 4.1 }] } };
  const a = mining.analysis(live, 75);
  assert.strictEqual(a.last10, 2); assert.strictEqual(a.transfers, 2); assert.strictEqual(a.transferT, 110); assert.strictEqual(a.cycleS, 380);
  assert.deepStrictEqual(a.tips.map((x) => x.kind), ['rigs', 'route', 'pause']);
  assert.strictEqual(mining.analysis({ saved_at: t0, session: { refined: [], loads: [] }, summary: {} }, 75).tips.length, 0);
  assert.strictEqual(mining.analysis(null, 75), null);
});

test('Skin Forge: validación de la elección, favoritas y skins propias', () => {
  const F = require('../../core/forge');
  assert.strictEqual(F.cleanForge(null), null);
  assert.strictEqual(F.cleanForge([]), null);
  const c = F.cleanForge({ id: 'nope', v: 'x', fb: 'holo', fbtn: 'zz', th: 99, glow: -3, sp: 'a', preset: 'balanced', colors: { a: '#00ffAA', hi: 'red', x: '#000000' }, extra: 1 });
  assert.deepStrictEqual(c, { id: 'cyberpunk', v: 'dark', fb: 'holo', th: 6, glow: 0, colors: { a: '#00ffAA' } });
  assert.deepStrictEqual(F.cleanForge({ id: 'oled', shadow: 7, dens: 'wide' }), { id: 'oled', v: 'dark', shadow: 1, dens: 'wide' });
  assert.strictEqual(F.cleanForge({ id: 'oled', dens: 'zz' }).dens, undefined);
  assert.deepStrictEqual(F.cleanFav(['oled|dark', 'oled|dark', 'zz|dark', 'alien|pastel5', 'alien|nada']), ['oled|dark', 'alien|pastel5']);
  assert.strictEqual(F.cleanFav('x'), undefined);
  const m = F.cleanMine([{ name: '  Mi skin  ', cfg: { id: 'oled' } }, { name: '', cfg: { id: 'oled' } }, { name: 'x', cfg: 5 }]);
  assert.deepStrictEqual(m, [{ name: 'Mi skin', cfg: { id: 'oled', v: 'dark' } }]);
  assert.strictEqual(F.cleanMine(Array.from({ length: 30 }, (_, i) => ({ name: 'n' + i, cfg: { id: 'oled' } }))).length, 20);
});
test('Skin Forge: las 8 skins, 4 variantes y los preajustes se resuelven', () => {
  const R = require('../renderer/forge.js');
  for (const id of Object.keys(R.FORGE_SKINS)) for (const v of Object.keys(R.FORGE_VARIANTS)) {
    const cfg = R.forgeResolve({ id, v });
    for (const k of ['bg', 'pn1', 'pn2', 'a', 'a2', 'hi', 'text', 'soft', 'dim']) assert.ok(/^#[0-9a-fA-F]{6}$/.test(cfg.colors[k]), `${id}/${v}/${k}`);
  }
  assert.ok(!/energy/.test(R.forgeResolve({ id: 'cyberpunk', preset: 'performance' }).fa));
  assert.strictEqual(R.forgeResolve({ id: 'cyberpunk', preset: 'cinematic' }).fi, 3);
  assert.strictEqual(R.forgeResolve({ id: 'cyberpunk', anim: false }).fa, '');
  assert.strictEqual(R.forgeResolve({ id: 'alien', v: 'pastel' }).fbg, 'solid');
  const rd = R.forgeResolve({ id: 'alien', shadow: 0.5, dens: 'compact' }); assert.ok(rd.shadow === 0.5 && rd.dens === 'compact');
  assert.strictEqual(R.forgeResolve({ id: 'alien', fb: 'armor' }).fb, 'armor');
});

test('colonización: atracar en lo que era una obra, ya convertida en estación, la da por terminada', () => {
  const st = model.createState();
  model.applyEvent(st, ev('Docked', { StationName: 'Orbital Construction Site: Herodotus Landing', StationType: 'SpaceConstructionDepot', StarSystem: 'X', MarketID: 77 }));
  model.applyEvent(st, ev('ColonisationConstructionDepot', { MarketID: 77, ConstructionProgress: 0.97, ConstructionComplete: false, ConstructionFailed: false, ResourcesRequired: [{ Name: '$steel_name;', Name_Localised: 'Acero', RequiredAmount: 100, ProvidedAmount: 97, Payment: 1 }] }));
  assert.strictEqual(derive.view(st).col.depots.length, 1);
  model.applyEvent(st, ev('Docked', { StationName: 'Herodotus Landing', StationType: 'Coriolis', StarSystem: 'X', MarketID: 77 }));
  assert.strictEqual(derive.view(st).col.depots.length, 0);
  assert.deepStrictEqual(derive.view(st).col.finished, ['77']);
});

testAsync('Raven Colonial: normaliza los proyectos activos, calcula el progreso y un comandante desconocido da lista vacía', async () => {
  const raven = require('../../core/raven');
  const seen = [];
  raven.setFetch(async (url) => {
    seen.push(url);
    if (/Nadie/.test(url)) return { status: 404, ok: false, json: async () => null };
    return { status: 200, ok: true, json: async () => [
      { buildId: '7cba5bde-3f14-4ec6-a442-0a16c1fef51f', buildName: 'Morais Horizon', buildType: 'decima', systemName: 'Col 285 Sector AX-R c5-2', sumNeed: 18404, maxNeed: 36829, complete: false, commodities: { aluminium: 7000, steel: 0, titanium: 11404 }, commanders: { Adder: [] } },
      { buildId: 'a07932ea-2c0a-4214-9fb7-257c3b76d343', buildName: 'Hecha', sumNeed: 0, maxNeed: 1, complete: true, commodities: {} }, { sinId: 1 },
    ] };
  });
  const r = await raven.projects('Adder Test', { force: true });
  assert.ok(/\/api\/cmdr\/Adder%20Test\/active$/.test(seen[0]));
  assert.strictEqual(r.list.length, 2);
  const m = r.list[0];
  assert.strictEqual(m.name, 'Morais Horizon'); assert.strictEqual(m.remaining, 18404);
  assert.ok(Math.abs(m.progress - 0.5) < 0.001);
  assert.deepStrictEqual(m.resources.map((x) => x.key), ['aluminium', 'titanium']);
  assert.strictEqual(r.list[1].complete, true); assert.strictEqual(r.list[1].progress, 1);
  assert.strictEqual(raven.normalize({ buildId: 'x', sumNeed: 0, maxNeed: 5000, complete: false, commodities: {} }).complete, true); // no falta nada: terminado aunque nadie pulsara Completar
  assert.strictEqual(raven.normalize({ buildId: 'x', sumNeed: 10, maxNeed: 5000, complete: false, timeCompleted: '2026-12-19T10:00:00Z', commodities: {} }).complete, true);
  const n = await raven.projects('Nadie', { force: true });
  assert.deepStrictEqual([n.known, n.list.length], [false, 0]);
  await assert.rejects(() => raven.project('../etc'), /no válido/);
  raven.setFetch(async () => ({ status: 200, ok: true, json: async () => [{ name: 'Hulse Vision', status: 'complete' }, { name: 'Tesla Town', status: 'build' }, { status: 'plan' }] }));
  assert.deepStrictEqual((await raven.sites(633138778810)).map((x) => `${x.name}:${x.status}`), ['Hulse Vision:complete', 'Tesla Town:build']);
});


test('Canonn: lee las plantas de un sistema (muestra real), las pone en su cuerpo y no repite', () => {
  const canonn = require('../../core/canonn');
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, 'canonn-synuefe.json'), 'utf8'));
  const r = canonn.parse(raw, 'Synuefe XO-P c22-17');
  assert.deepStrictEqual(Object.keys(r.bodies).sort(), ['Synuefe XO-P c22-17 AB 4', 'Synuefe XO-P c22-17 C 3 a', 'Synuefe XO-P c22-17 D 3']);
  assert.strictEqual(r.bodies['Synuefe XO-P c22-17 C 3 a'].length, 2, 'dos plantas con posición en C 3 a');
  const st = r.bodies['Synuefe XO-P c22-17 AB 4'];
  assert.strictEqual(st.length, 2, 'la fila sin posición no cuenta');
  assert.deepStrictEqual([st[0].species, st[0].variant, st[0].lat], ['Stratum Tectonicas', 'Lime', -46.72669], 'la variante sale de ScanOrganic y las coordenadas pasan de texto a número');
  assert.strictEqual(r.bio['Synuefe XO-P c22-17 C 5'], 5);
  assert.deepStrictEqual(canonn.parse(null, 'X'), { system: 'X', bodies: {}, bio: {} });
});

test('Canonn + Spansh: se juntan sin repetir la misma planta y cada punto dice de dónde viene', () => {
  const canonn = require('../../core/canonn');
  const spansh = [{ species: 'Roseum Brain Tree', value: 1000, count: 1, points: [{ lat: 19.6476, lon: 135.882 }] }];
  const plants = [{ species: 'Roseum Brain Tree', variant: null, lat: 19.64762, lon: 135.88203 }, { species: 'Roseum Brain Tree', variant: null, lat: -5.8, lon: -68.65 }, { species: 'Fumerola Aquatis', variant: null, lat: 1, lon: 2 }];
  const m = canonn.merge(spansh, plants, (n) => (n === 'Fumerola Aquatis' ? 6280000 : null));
  const bt = m.find((x) => x.species === 'Roseum Brain Tree');
  assert.deepStrictEqual(bt.points.map((p) => p.src), ['ambos', 'canonn'], 'la que coincide se marca como de ambos y no se repite');
  assert.strictEqual(bt.value, 1000, 'el valor de Spansh se respeta');
  const fu = m.find((x) => x.species === 'Fumerola Aquatis');
  assert.deepStrictEqual([fu.value, fu.points[0].src], [6280000, 'canonn'], 'especie nueva con su pago base');
  assert.deepStrictEqual(canonn.merge(null, [], null), []);
});

testAsync('Canonn: una sola consulta por sistema, guarda el resultado y si falla no insiste ni rompe nada', async () => {
  const canonn = require('../../core/canonn');
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, 'canonn-synuefe.json'), 'utf8'));
  let calls = 0; let urls = []; let saved = null; const logs = [];
  const mk = (impl) => canonn.createClient({ fetchImpl: impl, log: (m) => logs.push(m), load: () => saved, save: (o) => { saved = o; } });
  const c = mk(async (url) => { calls += 1; urls.push(url); return { ok: true, json: async () => raw }; });
  const [a, b] = await Promise.all([c.system('Synuefe XO-P c22-17'), c.system('synuefe xo-p c22-17')]);
  assert.strictEqual(calls, 1, 'dos peticiones a la vez, una sola consulta');
  assert.ok(a === b && Object.keys(a.bodies).length === 3);
  assert.ok(/system=Synuefe%20XO-P%20c22-17&odyssey=Y$/.test(urls[0]) && !/cmdr/i.test(urls[0]), 'solo el nombre del sistema, sin datos del comandante');
  await c.system('Synuefe XO-P c22-17'); assert.strictEqual(calls, 1, 'la segunda vez sale de la caché');
  assert.ok(saved && Object.keys(saved).length === 1, 'se guarda en disco');
  const c2 = mk(async () => { calls += 1; throw new Error('sin red'); });
  assert.ok((await c2.system('Synuefe XO-P c22-17')).bodies, 'el reinicio usa lo guardado');
  const c3 = canonn.createClient({ fetchImpl: async () => { calls += 1; throw new Error('sin red'); }, log: (m) => logs.push(m) });
  const before = calls;
  assert.strictEqual(await c3.system('Otro Sistema'), null);
  assert.strictEqual(await c3.system('Otro Sistema'), null);
  assert.strictEqual(calls - before, 1, 'tras un fallo no insiste durante unos minutos');
  assert.strictEqual(logs.filter((m) => /sin red/.test(m)).length, 1, 'el fallo se anota una sola vez');
});

test('variantes por región: se apuntan del diario (Analyse y códex), cuentan por región y el catálogo sale de las reglas', () => {
  const bv = require('../../core/biovariants');
  const bp = require('../../core/biopredict');
  const home = bp.regionAt([0, 0, 0]); // la región de Sol
  assert.strictEqual(bp.regionName(home), 'Inner Orion Spur');
  const jl = [
    { event: 'Location', StarPos: [0, 0, 0] },
    { event: 'ScanOrganic', ScanType: 'Log', Species_Localised: 'Fumerola Aquatis', Variant_Localised: 'Fumerola Aquatis - Cobalt' },
    { event: 'ScanOrganic', ScanType: 'Analyse', Species_Localised: 'Cactoida Lapis', Variant_Localised: 'Cactoida Lapis - Amethyst' },
    { event: 'CodexEntry', Category: '$Codex_Category_Biology;', SubCategory: '$Codex_SubCategory_Organic_Structures;', Name_Localised: 'Fumerola Aquatis - Cobalt', Region: '$Codex_RegionName_3;' },
    { event: 'CodexEntry', Category: '$Codex_Category_Biology;', SubCategory: '$Codex_SubCategory_Geology;', Name_Localised: 'Sulphur Dioxide Fumarole', Region: '$Codex_RegionName_18;' },
  ].map((e) => JSON.stringify(e)).join('\n');
  const acc = {};
  assert.strictEqual(bv.scanText(jl, acc), 2 + 0, 'solo Analyse y la entrada del códex orgánica; Log y geología no cuentan');
  assert.deepStrictEqual(Object.keys(acc).sort(), [`${home}|cactoida lapis|amethyst`, '3|fumerola aquatis|cobalt'].sort());
  const v = bv.view({ bioVariants: acc, location: { starPos: [0, 0, 0] } });
  assert.strictEqual(v.region.name, 'Inner Orion Spur');
  const cl = v.here.species.find((x) => x.species === 'Cactoida Lapis');
  assert.ok(cl && cl.variants.find((q) => q.name === 'Amethyst').have, 'Cactoida Lapis Amethyst: la tienes aquí');
  const fa = v.galaxy.species.find((x) => x.species === 'Fumerola Aquatis');
  assert.ok(fa.variants.find((q) => q.name === 'Cobalt').have, 'en la galaxia cuenta aunque sea de otra región');
  const faHere = v.here.species.find((x) => x.species === 'Fumerola Aquatis');
  assert.ok(!faHere || !faHere.variants.find((q) => q.name === 'Cobalt').have, 'en la Inner Orion Spur no, porque la descubriste en otra región');
  assert.ok(v.here.total < v.galaxy.total && v.here.total > 300, 'el catálogo de una región es menor que el de la galaxia');
  assert.ok(bp.catalog(home).every((x) => x.variants.length > 0));
  // el estado en vivo no viaja en el snapshot (pesa)
  const st = { location: { starPos: [0, 0, 0] } };
  bv.live(st, JSON.parse(jl.split('\n')[2]));
  assert.ok(st.bioVariants && Object.keys(st.bioVariants).length === 1 && !JSON.stringify(st).includes('amethyst'));
});


testAsync('Rutas de Spansh: el FSD sale del Loadout (ingeniería, SCO Mk II, guardián) y coincide con el cálculo de la web', async () => {
  const { fsdParams } = require('../../core/shipfsd');
  const L = (item, mods, boost) => ({ UnladenMass: 512.4, FuelCapacity: { Main: 32, Reserve: 0.63 }, Modules: [{ Slot: 'FrameShiftDrive', Item: item, Engineering: mods ? { Modifiers: mods } : undefined }, ...(boost ? [{ Slot: 'Slot05_Size5', Item: boost }] : [])] });
  const a = fsdParams(L('int_hyperdrive_size5_class5'));
  assert.deepStrictEqual(a.params, { fuel_power: 2.45, fuel_multiplier: 0.012, optimal_mass: 1050, base_mass: 513.03, tank_size: 32, internal_tank_size: 0.63, max_fuel_per_jump: 5, range_boost: 0, supercharge_multiplier: 4, injection_multiplier: 2 });
  const b = fsdParams(L('int_hyperdrive_size5_class5', [{ Label: 'FSDOptimalMass', Value: 1312.5 }, { Label: 'MaxFuelPerJump', Value: 5.4 }], 'int_guardianfsdbooster_size5'));
  assert.strictEqual(b.params.optimal_mass, 1312.5); assert.strictEqual(b.params.max_fuel_per_jump, 5.4); assert.strictEqual(b.params.range_boost, 10.5);
  const c = fsdParams(L('int_hyperdrive_overcharge_size8_class5_overchargebooster_mkii'));
  assert.strictEqual(c.params.supercharge_multiplier, 6); assert.strictEqual(c.params.fuel_power, 2.5025); assert.strictEqual(c.fsd, '8A SCO');
  assert.strictEqual(fsdParams(null).ok, false); assert.strictEqual(fsdParams({ Modules: [] }).ok, false);
});

testAsync('Rutas de Spansh: Neutron (vías, Overcharge, origen y destino como objetos) y Galaxy (opciones de la web) con respuestas reales', async () => {
  const sp = require('../../core/spansh'); const { fromJson } = require('../../core/routeimport');
  const fx = (n) => JSON.parse(fs.readFileSync(path.join(__dirname, 'spansh', n), 'utf8'));
  const calls = [];
  sp.setFetch(async (url, opts = {}) => {
    calls.push({ url, body: opts.body ? Object.fromEntries(new URLSearchParams(opts.body)) : null, vias: opts.body ? new URLSearchParams(opts.body).getAll('via') : [] });
    const json = /api\/results\/N/.test(url) ? fx('neutron-sol-merope.json') : /api\/results\/G/.test(url) ? fx('galaxy-sol-merope.json') : { status: 'queued', job: /generic/.test(url) ? 'G1' : 'N1' };
    return { ok: true, json: async () => json };
  });
  try {
    const n = await sp.neutronRoute({ from: 'Sol', to: 'Merope', range: 40, vias: ['Pléyades'], overcharge: true });
    assert.strictEqual(calls[0].body.supercharge_multiplier, '6'); assert.deepStrictEqual(calls[0].vias, ['Pléyades']);
    assert.strictEqual(n.from, 'Sol'); assert.strictEqual(n.to, 'Merope'); assert.strictEqual(n.total, 11); assert.strictEqual(n.jumps.length, 2);
    const { fsdParams } = require('../../core/shipfsd');
    const f = fsdParams({ UnladenMass: 420, FuelCapacity: { Main: 32, Reserve: 0.63 }, Modules: [{ Slot: 'FrameShiftDrive', Item: 'int_hyperdrive_size5_class5' }] });
    const g = await sp.galaxyRoute({ from: 'Sol', to: 'Merope', ship: f.params, shipBuild: 'SLEF', cargo: 12, reserve: 1, useSupercharge: true, injections: true, algorithm: 'guided', maxTime: 999 });
    const q = calls.find((c) => /generic\/route/.test(c.url)).body;
    assert.strictEqual(q.source, 'Sol'); assert.strictEqual(q.destination, 'Merope'); assert.strictEqual(q.use_injections, '1'); assert.strictEqual(q.is_supercharged, '0'); assert.strictEqual(q.refuel_every_scoopable, '1');
    assert.strictEqual(q.algorithm, 'guided'); assert.strictEqual(q.max_time, '120'); assert.strictEqual(q.cargo, '12'); assert.strictEqual(q.reserve_size, '1'); assert.strictEqual(q.ship_build, 'SLEF'); assert.strictEqual(q.optimal_mass, '1050');
    assert.ok(!('via' in q));
    const r = fromJson(g);
    assert.ok(r.ok); assert.strictEqual(r.route.to, 'Merope'); assert.strictEqual(r.route.jumps.length, 15); assert.strictEqual(r.route.jumps[1].system, 'Tabit'); assert.strictEqual(r.route.jumps[1].refuel, true);
  } finally { sp.setFetch((...a) => fetch(...a)); }
});

/* ---------- alarma de planetas raros (core/rareplanets.js) ---------- */
const rare = require('../../core/rareplanets');
const scanEv = (extra = {}) => ({ timestamp: new Date().toISOString(), event: 'Scan', BodyName: 'Chroalks 5 f', BodyID: 7, SystemAddress: 111, StarSystem: 'Chroalks', PlanetClass: 'Rocky body', Atmosphere: 'thin ammonia rich atmosphere', Volcanism: '', Landable: true, SurfaceGravity: 4.02, TerraformState: '', DistanceFromArrivalLS: 3420, WasDiscovered: false, ...extra });
test('Planetas raros: la rareza sale de Spansh y los nombres del diario casan con los de Spansh', () => {
  const f = rare.factsFromScan(scanEv());
  assert.strictEqual(f.atmo, 'Thin Ammonia-rich'); assert.strictEqual(f.volc, 'No volcanism'); assert.strictEqual(rare.rarity(f).known, 13);
  const g = rare.factsFromScan(scanEv({ PlanetClass: 'Earthlike body', Atmosphere: 'suitable for water based life atmosphere' }));
  assert.strictEqual(g.cls, 'Earth-like world'); assert.strictEqual(g.atmo, 'Suitable for water-based life');
  assert.strictEqual(rare.factsFromScan(scanEv({ PlanetClass: 'Sudarsky class V gas giant', Atmosphere: '' })).atmoKey, null);
});
test('Planetas raros: una regla avisa solo si cumple todos sus criterios y una vacía no avisa nunca', () => {
  const [a, b, c, d] = rare.cleanRules([{ id: 'a', maxKnown: 100 }, { id: 'b', atmo: ['Thin Ammonia-rich'], landable: true, range: { gravity: [0.3, 0.5] } }, { id: 'c', atmo: ['Thin Ammonia-rich'], landable: false }, { id: 'd', name: 'vacía' }]);
  const f = rare.factsFromScan(scanEv());
  assert.ok(rare.matches(a, f)); assert.ok(rare.matches(b, f)); assert.ok(!rare.matches(c, f)); assert.ok(!rare.matches(d, f));
  assert.ok(!rare.matches(a, rare.factsFromScan(scanEv({ Atmosphere: 'thin carbon dioxide atmosphere' }))));
  assert.ok(!rare.matches(b, rare.factsFromScan(scanEv({ SurfaceGravity: 30 })))); // 3 g: fuera del rango
});
test('Planetas raros: cleanRules descarta lo inválido y limita los rangos', () => {
  assert.strictEqual(rare.cleanRules('no'), undefined);
  const [r] = rare.cleanRules([{ id: 'x y' }, { id: 'ok', name: '  ', color: 'rojo', blink: '9', range: { gravity: ['a', 99999], temp: [null, null] }, cls: ['A', 5] }]);
  assert.strictEqual(r.name, 'Alarma'); assert.strictEqual(r.color, 'auto'); assert.strictEqual(r.blink, 'seen'); assert.deepStrictEqual(r.range, { gravity: [null, 50] }); assert.deepStrictEqual(r.cls, ['A']);
});
test('Planetas raros: el motor avisa al escanear, no repite, ignora lo viejo y «Visto» quita el parpadeo', () => {
  const { Engine } = require('../../core/engine');
  const eng = new Engine({ folder: require('os').tmpdir() });
  eng.setRareRules(rare.cleanRules([{ id: 'a', name: 'Muy raras', maxKnown: 100, color: '#ff4fd8' }]));
  const got = []; eng.on('rare', (l) => got.push(...l));
  eng.tailer.emit('event', scanEv());
  assert.strictEqual(got.length, 1); assert.strictEqual(got[0].known, 13);
  eng.tailer.emit('event', scanEv()); // el mismo cuerpo otra vez (escaneo detallado): no repite
  assert.strictEqual(got.length, 1);
  eng.tailer.emit('event', scanEv({ BodyName: 'Chroalks 6', BodyID: 8, timestamp: '2020-01-01T00:00:00Z' })); // reescaneo de un diario viejo
  assert.strictEqual(got.length, 1);
  const al = derive.alerts(eng.state).find((x) => x.level === 'rare');
  assert.ok(al && al.color === '#ff4fd8' && /Thin Ammonia-rich/.test(al.text) && al.tab === 'raros');
  assert.strictEqual(derive.alerts(eng.state)[0].level, 'rare'); // la alerta rara va la primera
  eng.rareSeen(got[0].id);
  assert.ok(!derive.alerts(eng.state).some((x) => x.level === 'rare')); assert.strictEqual(eng.state.rare.log.length, 1);
});
test('Planetas raros: al llegar avisa de lo que Spansh ya conoce y el historial guardado evita repetir', () => {
  const { Engine } = require('../../core/engine');
  const eng = new Engine({ folder: require('os').tmpdir() });
  const rules = rare.cleanRules([{ id: 'h', name: 'Helio', cls: ['Helium gas giant'] }]);
  eng.setRareRules(rules);
  eng.state.exploration.system = { address: 52, name: '52 Herculis' };
  const bodies = [{ type: 'Planet', subType: 'Helium gas giant', bodyId: 1, name: '52 Herculis 1' }, { type: 'Planet', subType: 'Icy body', bodyId: 2, name: '52 Herculis 2', atmosphereType: null, volcanismType: null }];
  const got = []; eng.on('rare', (l) => got.push(...l));
  eng.setSpanshSystem(52, bodies);
  assert.strictEqual(got.length, 1); assert.strictEqual(got[0].src, 'spansh'); assert.strictEqual(got[0].known, 18);
  const saved = eng.state.rare.log;
  const eng2 = new Engine({ folder: require('os').tmpdir() });
  eng2.setRareRules(rules); eng2.setRareLog(saved); eng2.state.exploration.system = { address: 52, name: '52 Herculis' };
  const got2 = []; eng2.on('rare', (l) => got2.push(...l));
  eng2.setSpanshSystem(52, bodies);
  assert.strictEqual(got2.length, 0);
});
test('Planetas raros: las señales biológicas se miran cuando llegan y una regla apagada no avisa', () => {
  const st = model.createState();
  const rules = rare.cleanRules([{ id: 'b', cls: ['Rocky body'], bio: true }, { id: 'off', on: false, cls: ['Rocky body'] }]);
  const e = scanEv(); model.applyEvent(st, e);
  assert.strictEqual(rare.onJournal(st, e, rules).length, 0); // aún sin señales
  const sg = { timestamp: e.timestamp, event: 'FSSBodySignals', BodyName: e.BodyName, BodyID: 7, SystemAddress: 111, Signals: [{ Type: '$SAA_SignalType_Biological;', Count: 2 }] };
  model.applyEvent(st, sg);
  assert.strictEqual(rare.onJournal(st, sg, rules).map((a) => a.ruleId).join(), 'b');
});
test('Planetas raros: valor aproximado de cartografiar solo para los tipos que compensan (Specter)', () => {
  const v = (extra) => rare.mapValue(rare.factsFromScan(scanEv({ MassEM: 1, WasDiscovered: true, ...extra })));
  const ww = v({ PlanetClass: 'Water world', Atmosphere: 'thick water atmosphere' }); const wwT = v({ PlanetClass: 'Water world', Atmosphere: 'thick water atmosphere', TerraformState: 'Terraformable' });
  assert.ok(ww > 300000 && wwT > ww * 2); // terraformable vale bastante más
  assert.ok(v({ PlanetClass: 'Earthlike body', Atmosphere: 'suitable for water based life atmosphere' }) > 1000000 && v({ PlanetClass: 'Ammonia world', Atmosphere: 'ammonia atmosphere' }) > 300000);
  assert.strictEqual(v({ PlanetClass: 'High metal content body', TerraformState: '' }), null); // metálico sin terraformar: no compensa
  assert.ok(v({ PlanetClass: 'High metal content body', TerraformState: 'Terraformable' }) > 300000);
  assert.strictEqual(v({ PlanetClass: 'Rocky body' }), null);
  assert.ok(rare.PRESETS.some((p) => p.rule.cls && p.rule.cls[0] === 'High metal content world' && p.rule.terra === true));
});
test('Planetas raros: la pantalla, el overlay y el ajuste están enlazados', () => {
  const all = readRendererAll();
  assert.ok(/data-navtab="raros"/.test(all) && /rarosTab\(s, v\)/.test(all) && /rareStyle\(x\.color\)/.test(all));
  const main = readMainAll();
  assert.ok(/rareRules/.test(main) && /overlay-rare\.html/.test(main) && /ed:rare/.test(main));
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'renderer', 'overlay-rare.html')));
  assert.strictEqual(require('../../core/overlayprefs').clean('rareOverlay.x', 40), 40);
  { const c = require('../../core/overlayprefs').clean; assert.strictEqual(c('sysOverlay.w', 600), 600); assert.strictEqual(c('sysOverlay.w', 0), 0); assert.strictEqual(c('sysOverlay.w', 99), undefined); assert.strictEqual(c('sysOverlay.h', 5000), undefined); assert.strictEqual(c('exoOverlay.fit', true), true); assert.strictEqual(c('exoOverlay.fit', 1), undefined); }
});

test('Planetas valiosos: el filtro escrito marca los planetas por valor, cuenta los hechos y avisa si falta el FSS', () => {
  const V = require('../renderer/shared/valiosos.js');
  const pl = (id, v, mapped) => ({ id, name: `S ${id}`, kind: 'planet', valueMapped: v, distLs: id * 100, mapped: !!mapped, scanned: true });
  const X = { spansh: 'ok', system: { allFound: true, honked: true, name: 'S' }, bodies: [{ id: 0, kind: 'star', valueMapped: 0 }, pl(1, 120000), pl(2, 900000), pl(3, 1400000, true), pl(4, 500000)] };
  const T = V.valTargets(X, 500000);
  assert.deepStrictEqual(T.list.map((b) => b.id), [2, 3, 4], 'solo planetas, con el valor mínimo incluido');
  assert.strictEqual(T.done, 1); assert.strictEqual(T.left, 2); assert.strictEqual(T.leftValue, 1400000); assert.strictEqual(T.waiting, false);
  assert.strictEqual(V.valTargets(X, 0).list.length, 4, 'con 0 salen todos los planetas');
  assert.strictEqual(V.valTargets(X, 5e6).list.length, 0);
  assert.strictEqual(V.valTargets({ spansh: 'missing', system: { allFound: false }, bodies: [] }, 500000).waiting, true, 'sin Spansh y sin escanear: avisa');
  assert.strictEqual(V.valMin({}), 500000); assert.strictEqual(V.valMin({ valMin: 1200000 }), 1200000); assert.strictEqual(V.valMin({ valMin: -5 }), 500000);
  assert.strictEqual(V.valShort(1400000), '1,4 M'); assert.strictEqual(V.valShort(901281), '901 k');
  const c = require('../../core/overlayprefs').clean; assert.strictEqual(c('valOverlay.enabled', false), false); assert.strictEqual(c('valOverlay.x', 500), undefined);
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'renderer', 'overlay-valiosos.html')));
});

test('Sitios propios de minería: se guardan sin flota, no se repiten, se borran y no duplican los de la flota', () => {
  const my = require('../../core/mysites'); const mining = require('../../core/mining');
  const pos = { lat: 10, lon: 20, body: 'Sol 1 a', radius: 1000000 };
  const rec = mining.markRecord({ mineral: 'platinum', rigs: 3, zone: 2, amount: 'Alta', density: 'Alta' }, pos, { cmdr: 'X', system: 'Sol' }, Date.parse('2026-12-25T10:00:00Z')).rec;
  let st = my.add({}, rec, pos.radius);
  st = my.add(st, { ...rec, time: '2026-12-25T10:05:00Z' }, pos.radius); // el mismo sitio otra vez: sustituye
  let v = my.view(st, 'Sol', 'Sol 1 a', mining.MINERALS, null, pos.radius);
  assert.strictEqual(v.length, 1); assert.strictEqual(v[0].mineral, 'Platino'); assert.strictEqual(v[0].own, true);
  assert.strictEqual(my.view(st, 'Sol', 'Otro', mining.MINERALS).length, 0, 'solo los de ese cuerpo');
  assert.strictEqual(my.view(st, 'Sol', 'Sol 1 a', mining.MINERALS, [{ lat: 10, lon: 20.00001, type: 'platinum' }], pos.radius).length, 0, 'la flota ya lo tiene');
  const sv = mining.sitesView(v, { lat: 10, lon: 20.001, heading: 0 }, pos.radius);
  assert.ok(sv[0].dist > 0 && sv[0].own && sv[0].usable);
  assert.strictEqual(my.view(my.remove(st, v[0].id), 'Sol', 'Sol 1 a', mining.MINERALS).length, 0);
});

test('Rhino sin plugin: sesión propia, formulario, sitios minados guardados solos, destino más cercano y ficha', () => {
  const rhino = require('../../core/rhino'); const mining = require('../../core/mining'); const my = require('../../core/mysites');
  const R = 1000000; const deg = (m) => m / (R * Math.PI / 180);
  const now = Date.parse('2026-12-27T12:00:00Z');
  const st = { status: { flags: { isInSRV: true }, latitude: 0, longitude: 0, planetRadius: R, bodyName: 'Sol 1 a' }, srv: { type: 'mev_rhino' }, location: { system: 'Sol' } };
  const ton = (north, s, type = '$platinum_name;') => { st.status.latitude = deg(north); return rhino.refined(st, { timestamp: new Date(now + s * 1000).toISOString(), Type: type, Type_Localised: 'Platino' }, now + s * 1000); };
  for (let i = 0; i < 5; i++) assert.ok(ton(0, i));
  for (let i = 0; i < 5; i++) ton(80, 100 + i);
  assert.strictEqual(rhino.refined(st, { timestamp: '2026-12-01T00:00:00Z', Type: '$platinum_name;' }, now), false, 'el historial no se apunta');
  const live = rhino.liveLike(st.rhinoSession, now + 200000);
  const v = mining.liveView(live, (now + 200000) / 1000);
  assert.strictEqual(v.tonnes, 10); assert.strictEqual(v.rigs, 2); assert.strictEqual(v.collections, 2); assert.strictEqual(v.perCollection, 5);
  assert.deepStrictEqual(rhino.suggest(live, { lat: 0, lon: 0, body: 'Sol 1 a' }, R), { mineral: 'platinum', rigs: 2 });
  assert.strictEqual(rhino.suggest(live, { lat: deg(900), lon: 0, body: 'Sol 1 a' }, R), null, 'lejos no se rellena nada');
  const mined = rhino.minedSites(st.rhinoSession);
  assert.strictEqual(mined.length, 1); assert.strictEqual(mined[0].rigs, 2); assert.strictEqual(mined[0].tonnes, 10);
  const store = my.addMined({}, 'Sol', 'Sol 1 a', mined, R, now);
  assert.strictEqual(my.addMined(store, 'Sol', 'Sol 1 a', mined, R, now), store, 'no se duplica');
  assert.strictEqual(my.view(store, 'Sol', 'Sol 1 a', mining.MINERALS)[0].mineral, 'Platino');
  assert.strictEqual(rhino.nearestUsable([{ usable: false, dist: 5 }, { usable: true, dist: 90, id: 'b' }, { usable: true, dist: 40, id: 'c' }]).id, 'c');
  const card = rhino.card({ type: 'platinum', mineral: 'Platino', rigs: 4, zone: 3 }, { prices: { platinum: 200000 }, perCollection: 10, minerals: mining.MINERALS });
  assert.strictEqual(card.lapValue, 8000000); assert.strictEqual(card.priceSrc, 'venta');
  assert.strictEqual(rhino.card({ mineral: 'Osmio' }, { minerals: mining.MINERALS }).price, null, 'sin venta no se inventa');
});

test('Sitio agotado: solo junto a él se puede marcar regenerado, con las coordenadas del sitio', () => {
  const rhino = require('../../core/rhino'); const mining = require('../../core/mining'); const my = require('../../core/mysites');
  const site = { lat: 1, lon: 2, mineral: 'Platinum', type: 'platinum', zone: 10, rigs: 4, depleted: true, dist: 40 };
  const g = rhino.regenForm([site], '1,2', 'Media', mining.MINERALS);
  assert.deepStrictEqual(g.form, { mineral: 'platinum', zone: 10, rigs: 4, one_rig: false, amount: 'Media', density: '' });
  assert.strictEqual(rhino.regenForm([site], '1,2', 'Media', mining.MINERALS, 'Baja').form.density, 'Baja');
  assert.ok(!mining.markRecord(g.form, { lat: g.site.lat, lon: g.site.lon, body: 'x', radius: 1 }, {}, 0).error);
  assert.strictEqual(rhino.regenForm([{ ...site, dist: 900 }], '1,2', 'Alta', mining.MINERALS), null);
  assert.strictEqual(rhino.regenForm([site], '1,2', 'Agotado', mining.MINERALS), null);
  assert.strictEqual(rhino.depletedHere([site, { ...site, depleted: false, dist: 1 }]).dist, 40);
  const st = my.add({}, { system: 'S', body: 'B', lat: 1, lon: 2, type: 'platinum', amount: 'Agotado', time: 't' }, 1000000);
  assert.strictEqual(my.view(st, 'S', 'B', mining.MINERALS)[0].depleted, true);
});

test('Botón del ratón: mantener marca, doble clic deshace, un clic solo no hace nada', () => {
  const { detector } = require('../mousewatch');
  let t = 0; const timers = []; const out = [];
  const feed = detector((g) => out.push(g), { now: () => t, later: (fn, ms) => { const x = { fn, at: t + ms }; timers.push(x); return x; }, cancel: (x) => { if (x) x.fn = null; } });
  const go = (ms) => { t += ms; for (const x of timers) if (x.fn && x.at <= t) { const f = x.fn; x.fn = null; f(); } };
  feed(true); go(1100); feed(false);
  go(2000); feed(true); go(100); feed(false);
  go(2000); feed(true); go(100); feed(false); go(150); feed(true); go(100); feed(false);
  assert.deepStrictEqual(out, ['hold', 'double']);
});

testAsync('EDMH: enlace corto y edomh:// se convierten en build con su ingeniería', async () => {
  const zlib = require('zlib');
  const edmh = require('../../core/edmh');
  const D = require('../../core/data/shipdata.json');
  const slot = (index, id, type, fx) => ({ index, id, modification: type ? [{ type, grade: 'GRADE_5' }] : null, experimentalEffect: fx ? [{ type: fx }] : null });
  const data = { event: 'ship', version: 3, shipConfiguration: { name: 'Prueba (SLEF)', shipType: 'EXPLORER_NX',
    coreSlots: [slot(0, 'EXPLORER_NX_ARMOUR_GRADE_2', 'LIGHTWEIGHT', 'DEEP_PLATING'), slot(3, 'FRAME_SHIFT_DRIVE_OVERCHARGE_8_A_MK_II', 'INCREASED_FSD_RANGE', 'MASS_MANAGER')],
    hardpointSlots: [slot(3, 'PULSE_LASER_1_F_F')], utilitySlots: [slot(0, 'SHIELD_BOOSTER_0_E', 'HEAVY_DUTY', 'SUPER_CAPACITOR')],
    optionalSlots: [slot(5, 'FIGHTER_HANGAR_5_D'), slot(6, 'PLANETARY_VEHICLE_HANGAR_4_G'), slot(12, 'SUPERCRUISE_ASSIST'), slot(3, 'FRAME_SHIFT_DRIVE_BOOSTER_5_H'), slot(4, 'MODULO_QUE_NO_EXISTE_3_A')] } };
  const deep = `edomh://ship/?${zlib.deflateSync(JSON.stringify(data)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')}`;
  const asked = [];
  const fakeFetch = async (url, o) => { asked.push([url, o.redirect]); return { headers: { get: (h) => (h === 'location' ? deep : null) } }; };
  assert.ok(edmh.isLink('https://link.edomh.nl/abc123'));
  assert.ok(!edmh.isLink('https://edsy.org/#/I=abc'));
  const b = await edmh.parse('https://link.edomh.nl/abc123', D, fakeFetch);
  assert.deepStrictEqual(asked, [['https://link.edomh.nl/abc123', 'manual']]);
  assert.strictEqual(b.ship, 'explorer_nx');
  assert.strictEqual(b.name, 'Prueba');
  assert.deepStrictEqual(b.skipped, ['MODULO_QUE_NO_EXISTE_3_A']);
  const by = Object.fromEntries(b.modules.map((m) => [m.slot, m]));
  assert.strictEqual(by.FrameShiftDrive.item, 'int_hyperdrive_overcharge_size8_class5_overchargebooster_mkii');
  assert.deepStrictEqual(by.FrameShiftDrive.eng, { bp: 'FSD_LongRange', level: 5, exp: 'special_fsd_heavy' });
  assert.deepStrictEqual(by.Armour.eng, { bp: 'Armour_Advanced', level: 5, exp: 'special_armour_chunky' });
  assert.deepStrictEqual(by.TinyHardpoint1.eng, { bp: 'ShieldBooster_HeavyDuty', level: 5, exp: 'special_shieldbooster_chunky' });
  assert.strictEqual(by.MediumHardpoint3.item, 'hpt_pulselaser_fixed_small');
  assert.strictEqual(Object.values(by).filter((m) => /fighterbay|buggybay|supercruiseassist|guardianfsdbooster/.test(m.item)).length, 4);
  assert.strictEqual((await edmh.parse(deep, D)).modules.length, b.modules.length);
});

test('ruta de ingenieros: cubre todos los módulos, prefiere los desbloqueados y empieza por el más cercano', () => {
  const R = require('../../core/engroute');
  const D = require('../../core/data/shipdata.json');
  const se = require('../../core/shipengineers');
  for (const e of se.ENGINEERS) assert.ok(R.COORDS[e.system], `sin coordenadas: ${e.system}`);
  const wish = [
    { slot: 'FrameShiftDrive', kind: 'buy', item: 'int_hyperdrive_size5_class5', eng: { bp: 'FSD_LongRange', level: 5 } },
    { slot: 'MainEngines', kind: 'buy', item: 'int_engine_size5_class5', eng: { bp: 'Engine_Dirty', level: 3 } },
    { slot: 'Slot01_Size6', kind: 'buy', item: 'int_cargorack_size6_class1', eng: null },
  ];
  const ranks = { 'Felicity Farseer': { progress: 'Unlocked', rank: 5 } };
  const r = R.plan({ wish }, D, ranks, R.COORDS.Deciat);
  assert.deepStrictEqual(r.stops.map((s) => [s.name, s.status, s.mods.map((m) => m.slot)]), [['Felicity Farseer', 'unlocked', ['FrameShiftDrive', 'MainEngines']]]);
  assert.strictEqual(r.total, 0);
  assert.strictEqual(R.plan({ wish }, D, ranks, R.COORDS.Deciat, () => true).stops.length, 0);
  // sin nada desbloqueado sigue saliendo una ruta que lo cubre todo, y el total es la suma de los tramos
  const n = R.plan({ wish }, D, {}, [0, 0, 0]);
  assert.strictEqual(n.stops.reduce((a, s) => a + s.mods.length, 0), 2);
  assert.ok(Math.abs(n.total - n.stops.reduce((a, s) => a + s.dist, 0)) < 1e-6);
  assert.strictEqual(n.stops[0].status, 'locked');
});

test('ruta de ingenieros: desde la burbuja no manda a Colonia; hace el grado más alto de aquí y avisa', () => {
  const R = require('../../core/engroute');
  const D = require('../../core/data/shipdata.json');
  const eng = { bp: 'LifeSupport_LightWeight', level: 5 };
  const wish = [{ slot: 'LifeSupport', kind: 'eng', item: 'int_lifesupport_size5_class2', eng }];
  const r = R.plan({ wish }, D, {}, R.COORDS.Sol);
  assert.deepStrictEqual(r.stops.map((s) => s.name), ['Lori Jameson']);
  assert.deepStrictEqual(r.stops[0].mods[0].far, { max: 4, level: 5, who: ['Etienne Dorn'], colonia: true });
  const hecho = R.plan({ wish: [{ ...wish[0], fromEng: { bp: eng.bp, level: 4, exp: null } }] }, D, {}, R.COORDS.Sol);
  assert.strictEqual(hecho.stops.length, 0);
  assert.strictEqual(hecho.rest.length, 1);
  assert.deepStrictEqual(R.plan({ wish }, D, {}, R.COORDS.Luchtaine).stops.map((s) => s.name), ['Etienne Dorn']);
});

test('Equipo: lo comprado en Outfitting se marca sin esperar al Loadout, y pasa a pendiente de ingeniería', () => {
  const M = require('../../core/model');
  const H = require('../renderer/shared/build-hecho');
  const st = M.createState();
  const mod = (Slot, Item) => ({ Slot, Item });
  M.applyEvent(st, { event: 'Loadout', timestamp: '2026-01-01T10:00:00Z', Ship: 'explorer_nx', ShipID: 36, Modules: [mod('Radar', 'int_sensors_size8_class1'), mod('Slot06_Size5', 'int_cargorack_size5_class1'), mod('Slot12_Size1', 'int_dockingcomputer_advanced'), mod('PlanetaryApproachSuite', 'int_planetapproachsuite_advanced')] });
  const eng = { bp: 'Sensor_LightWeight', level: 5 };
  const build = {
    ship: 'explorer_nx',
    modules: [{ slot: 'Radar', item: 'int_sensors_size8_class2', eng }, { slot: 'Slot06_Size5', item: 'int_fighterbay_size5_class1' }, { slot: 'Slot12_Size1', item: 'int_detailedsurfacescanner_tiny' }, { slot: 'Slot14_Size1', item: 'int_dockingcomputer_advanced' }],
    wish: [{ slot: 'Radar', kind: 'buy', item: 'int_sensors_size8_class2', eng }, { slot: 'Slot06_Size5', kind: 'buy', item: 'int_fighterbay_size5_class1' }, { slot: 'Slot12_Size1', kind: 'buy', item: 'int_detailedsurfacescanner_tiny' }, { slot: 'Slot14_Size1', kind: 'add', item: 'int_dockingcomputer_advanced' }, { slot: 'PlanetaryApproachSuite', kind: 'remove', item: null }],
  };
  const pend = () => H.alDia(build, H.naveActual(st, 'explorer_nx')).filter((x) => !x.done).map((x) => `${x.kind} ${x.slot}`);
  assert.deepStrictEqual(pend(), ['buy Radar', 'buy Slot06_Size5', 'buy Slot12_Size1'], 'el ordenador ya lo llevas en otra ranura; la suite de aproximación no cuenta');
  const buy = (Slot, item) => M.applyEvent(st, { event: 'ModuleBuy', timestamp: '2026-01-01T11:00:00Z', ShipID: 36, Slot, BuyItem: `$${item}_name;` });
  buy('Radar', 'int_sensors_size8_class2');
  buy('Slot06_Size5', 'int_fighterbay_size5_class1_free');
  M.applyEvent(st, { event: 'ModuleSwap', ShipID: 36, FromSlot: 'Slot12_Size1', ToSlot: 'Slot14_Size1', FromItem: '$int_dockingcomputer_advanced_name;', ToItem: 'Null' });
  buy('Slot12_Size1', 'int_detailedsurfacescanner_tiny');
  assert.deepStrictEqual(pend(), ['eng Radar']);
  assert.strictEqual(st.fleet['explorer_nx|36'].modules, st.ship.modules);
  M.applyEvent(st, { event: 'EngineerCraft', Slot: 'Radar', Module: 'int_sensors_size8_class2', BlueprintName: 'Sensor_LightWeight', Level: 5 });
  assert.deepStrictEqual(pend(), []);
  M.applyEvent(st, { event: 'ModuleSell', ShipID: 99, Slot: 'Radar' });
  assert.deepStrictEqual(pend(), [], 'otra nave: no toca la tuya');
  M.applyEvent(st, { event: 'ModuleStore', ShipID: 36, Slot: 'Radar' });
  assert.deepStrictEqual(pend(), ['add Radar']);
});

test('Idioma: el idioma del juego sale del Fileheader del diario y el aviso solo salta si no coincide', () => {
  const I = require('../../core/idioma');
  assert.strictEqual(I.fromFileheader('Spanish/ES (ES)').code, 'es');
  assert.strictEqual(I.fromFileheader('English/UK').code, 'en');
  assert.strictEqual(I.fromFileheader('German/DE').code, 'de');
  assert.strictEqual(I.fromFileheader(''), null);
  assert.strictEqual(I.fromFileheader('Klingon/KL'), null);
  assert.strictEqual(I.effectiveGame('auto', 'es'), 'es');
  assert.strictEqual(I.effectiveGame('en', 'es'), 'en', 'forzado a mano gana al diario');
  assert.strictEqual(I.effectiveGame('auto', null), null);
  assert.strictEqual(I.appFor('es'), 'es'); assert.strictEqual(I.appFor('fr'), 'en');
  assert.strictEqual(I.mismatch('en', 'es'), true); assert.strictEqual(I.mismatch('es', 'es'), false);
  assert.strictEqual(I.mismatch('es', 'fr'), false, 'idioma que la app no traduce: sin aviso');
  const st = model.createState();
  model.applyEvent(st, { event: 'Fileheader', timestamp: '2026-01-01T10:00:00Z', language: 'Spanish/ES (ES)' });
  assert.strictEqual(st.gameLang.code, 'es');
  model.applyEvent(st, { event: 'Fileheader', timestamp: '2026-01-02T10:00:00Z', language: 'English/UK' });
  assert.strictEqual(st.gameLang.code, 'en', 'si cambia el idioma del juego, se actualiza');
});

test('Idioma: gobierno, economía y seguridad se guardan con el valor interno aunque el juego esté en español', () => {
  const st = model.createState();
  model.applyEvent(st, { event: 'Location', timestamp: '2026-01-02T10:00:00Z', StarSystem: 'Sol', SystemAddress: 1, StarPos: [0, 0, 0], SystemEconomy: '$economy_HighTech;', SystemEconomy_Localised: 'Alta tecnología', SystemSecondEconomy: '$economy_None;', SystemSecondEconomy_Localised: 'Ninguno', SystemGovernment: '$government_Democracy;', SystemGovernment_Localised: 'Democracia', SystemSecurity: '$SYSTEM_SECURITY_medium;', SystemSecurity_Localised: 'Seguridad media' });
  assert.deepStrictEqual([st.location.economy, st.location.secondEconomy, st.location.government, st.location.security], ['HighTech', 'None', 'Democracy', 'Medium']);
});

test('Idioma: textos t() — español de origen, inglés si hay traducción y el español si falta', () => {
  const vm = require('vm');
  const src = ['shared/i18n.js', 'i18n/en.js', 'i18n/en-fragmentos.js', 'i18n/en-paginas.js', 'i18n/en-tutorial.js', 'i18n/en-overlays.js'].map((f) => require('fs').readFileSync(require('path').join(__dirname, '..', 'renderer', f), 'utf8')).join('\n');
  const ctx = { document: { documentElement: {}, querySelectorAll: () => [] } }; vm.createContext(ctx);
  vm.runInContext(`${src}\nthis.t = t; this.setAppLang = setAppLang; this.EN = I18N_EN;`, ctx);
  assert.strictEqual(ctx.t('Combate'), 'Combate');
  ctx.setAppLang('en');
  assert.strictEqual(ctx.t('Combate'), 'Combat');
  assert.strictEqual(ctx.t('Nueva versión {v} disponible', { v: '1.0' }), 'New version 1.0 available');
  assert.strictEqual(ctx.t('Texto sin traducir {x}', { x: 3 }), 'Texto sin traducir 3');
  // textos mezclados con datos: se traducen por trozos, sin tocar los nombres ni las {claves}
  vm.runInContext('this.L = i18nLookup', ctx);
  assert.strictEqual(ctx.L('1 saltos · 46,5 al'), '1 jump · 46.5 ly');
  assert.strictEqual(ctx.L('Recogida de combustible · 1,25 t'), 'Fuel scooping · 1.25 t');
  assert.strictEqual(ctx.L('Comercio 1,2 M CR · 3,5 %'), 'Trade 1.2 M CR · 3.5 %');
  assert.strictEqual(ctx.L('Comercio 1,234 CR'), 'Trade 1,234 CR', 'miles en inglés (3 cifras) no se tocan');
  vm.runInContext('this.NL = numLoc', ctx);
  assert.strictEqual(ctx.NL(), 'en-GB');
  ctx.setAppLang('es'); assert.strictEqual(ctx.NL(), 'es-ES'); ctx.setAppLang('en');
  assert.strictEqual(ctx.L('Atracado en Nueva Base'), 'Docked at Nueva Base');
  assert.strictEqual(ctx.L('siguiente'), 'next');
  assert.strictEqual(ctx.L('Test · Raven hace 5 min'), 'Test · Raven 5 min ago');
  assert.strictEqual(ctx.L('{COMBUSTIBLE}'), null, 'las claves entre llaves no se traducen');
  ctx.setAppLang('es');
  assert.strictEqual(ctx.t('Combate'), 'Combate');
  // todas las claves del diccionario con variables usan las mismas variables en inglés
  for (const [es, en] of Object.entries(ctx.EN)) assert.deepStrictEqual((en.match(/\{\w+\}/g) || []).sort(), (es.match(/\{\w+\}/g) || []).sort(), `variables distintas en «${es}»`);
});

(async () => {
  for (const [name, fn] of asyncTests) {
    try { await fn(); ok += 1; console.log(`  OK  ${name}`); } catch (e) { fail += 1; console.log(`  FALLA  ${name}\n        ${e.message}`); }
  }
  console.log(`\n${ok} pruebas OK, ${fail} fallidas.`);
  process.exit(fail ? 1 : 0);
})();
