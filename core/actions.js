'use strict';

/**
 * ED BUBBLE · acciones que la app puede ejecutar en el juego.
 * Cada acción es una lista de pasos: una acción del .binds que pulsar, o una
 * espera. Al ejecutar se trae el juego al frente y se pulsan las teclas que el
 * comandante tiene asignadas en SU preset de controles.
 */

const { bindLabel } = require('./binds');
const { canSend, pressOps } = require('./keysender');

const press = (bind) => ({ press: bind });
const wait = (ms) => ({ wait: ms });

const ACTIONS = {
  // Interruptores (su estado viene de Status.json)
  gear:        { label: 'Tren de aterrizaje', steps: [press('LandingGearToggle')] },
  fa:          { label: 'Asistencia de vuelo', steps: [press('ToggleFlightAssist')] },
  hardpoints:  { label: 'Armamento', steps: [press('DeployHardpointToggle')] },
  lights:      { label: 'Luces', steps: [press('ShipSpotLightToggle')] },
  scoop:       { label: 'Recolector de carga', steps: [press('ToggleCargoScoop')] },
  nightvision: { label: 'Visión nocturna', steps: [press('NightVisionToggle')] },
  // Acciones
  heatsink:    { label: 'Disipador de calor', steps: [press('DeployHeatSink')] },
  silent:      { label: 'Modo silencioso', steps: [press('ToggleButtonUpInput')] },
  eject:       { label: 'Expulsar toda la carga', steps: [press('EjectAllCargo')], confirm: true },
  nextsys:     { label: 'Siguiente sistema de la ruta', steps: [press('TargetNextRouteSystem')] },
  // Combate. «Fijar planta de energía»: como el botón de la página Combate de Touch Portal,
  // 6 pulsaciones de «subsistema anterior» (en el juego no hay tecla directa para la planta).
  powerplant:  { label: 'Fijar planta de energía', steps: [press('CyclePreviousSubsystem'), wait(40), press('CyclePreviousSubsystem'), wait(40), press('CyclePreviousSubsystem'), wait(40), press('CyclePreviousSubsystem'), wait(40), press('CyclePreviousSubsystem'), wait(40), press('CyclePreviousSubsystem')] },
  wing1:       { label: 'Fijar objetivo de mi compañero', steps: [press('TargetWingman0'), wait(250), press('SelectTargetsTarget')] },
  wing2:       { label: 'Objetivo del compañero 2', steps: [press('TargetWingman1'), wait(250), press('SelectTargetsTarget')] },
  wing3:       { label: 'Objetivo del compañero 3', steps: [press('TargetWingman2'), wait(250), press('SelectTargetsTarget')] },
  wingtarget:  { label: 'Objetivo del compañero fijado', steps: [press('SelectTargetsTarget')] },
  // Órdenes al caza
  f_orders:    { label: 'Abrir órdenes del caza', steps: [press('OpenOrders')] },
  f_defend:    { label: 'Caza: defenderme', steps: [press('OrderDefensiveBehaviour')] },
  f_attack:    { label: 'Caza: atacar a discreción', steps: [press('OrderAggressiveBehaviour')] },
  f_focus:     { label: 'Caza: atacar mi objetivo', steps: [press('OrderFocusTarget')] },
  f_hold:      { label: 'Caza: alto el fuego', steps: [press('OrderHoldFire')] },
  f_pos:       { label: 'Caza: mantener posición', steps: [press('OrderHoldPosition')] },
  f_follow:    { label: 'Caza: seguirme', steps: [press('OrderFollow')] },
  f_dock:      { label: 'Caza: volver a la nave', steps: [press('OrderRequestDock')] },
  // SRV (Scarab, Scorpion, Nomad, Rhino)
  srv_brake:    { label: 'Freno de mano', steps: [press('AutoBreakBuggyButton')] },
  srv_assist:   { label: 'Asistencia a la conducción', steps: [press('ToggleDriveAssist')] },
  srv_turret:   { label: 'Vista de torreta', steps: [press('ToggleBuggyTurretButton')] },
  srv_lights:   { label: 'Faros', steps: [press('HeadlightsBuggyButton')] },
  srv_scoop:    { label: 'Recolector de carga (SRV)', steps: [press('ToggleCargoScoop_Buggy')] },
  srv_analysis: { label: 'Modo análisis (SRV)', steps: [press('PlayerHUDModeToggle_Buggy')] },
  srv_ship:     { label: 'Llamar o despedir la nave', steps: [press('RecallDismissShip')] },
  srv_sysmap:   { label: 'Mapa del sistema (SRV)', steps: [press('SystemMapOpen_Buggy')] },
  srv_galmap:   { label: 'Mapa galáctico (SRV)', steps: [press('GalaxyMapOpen_Buggy')] },
  srv_target:   { label: 'Fijar objetivo (SRV)', steps: [press('SelectTarget_Buggy')] },
  srv_eject:    { label: 'Expulsar toda la carga (SRV)', steps: [press('EjectAllCargo_Buggy')], confirm: true },
  // Cámara de la nave y cámara libre
  cam_ship:     { label: 'Cámara de la nave', steps: [press('PhotoCameraToggle')] },
  cam_srv:      { label: 'Cámara del SRV', steps: [press('PhotoCameraToggle_Buggy')] },
  cam_foot:     { label: 'Cámara a pie', steps: [press('PhotoCameraToggle_Humanoid')] },
  cam_prev:     { label: 'Cámara anterior', steps: [press('VanityCameraScrollLeft')] },
  cam_next:     { label: 'Cámara siguiente', steps: [press('VanityCameraScrollRight')] },
  cam_1: { label: 'Cámara 1', steps: [press('VanityCameraOne')] },
  cam_2: { label: 'Cámara 2', steps: [press('VanityCameraTwo')] },
  cam_3: { label: 'Cámara 3', steps: [press('VanityCameraThree')] },
  cam_4: { label: 'Cámara 4', steps: [press('VanityCameraFour')] },
  cam_5: { label: 'Cámara 5', steps: [press('VanityCameraFive')] },
  cam_6: { label: 'Cámara 6', steps: [press('VanityCameraSix')] },
  cam_7: { label: 'Cámara 7', steps: [press('VanityCameraSeven')] },
  cam_8: { label: 'Cámara 8', steps: [press('VanityCameraEight')] },
  cam_9: { label: 'Cámara 9', steps: [press('VanityCameraNine')] },
  cam_10: { label: 'Cámara 10', steps: [press('VanityCameraTen')] },
  cam_free:     { label: 'Cámara libre', steps: [press('ToggleFreeCam')] },
  cam_hud:      { label: 'Ocultar interfaz (cámara libre)', steps: [press('FreeCamToggleHUD')] },
  cam_quit:     { label: 'Salir de la cámara', steps: [press('QuitCamera')] },
  cam_rel:      { label: 'Fijar a la nave', steps: [press('FixCameraRelativeToggle')] },
  cam_world:    { label: 'Fijar al mundo', steps: [press('FixCameraWorldToggle')] },
  cam_fast:     { label: 'Más velocidad', steps: [press('FreeCamSpeedInc')] },
  cam_slow:     { label: 'Menos velocidad', steps: [press('FreeCamSpeedDec')] },
  cam_zin:      { label: 'Acercar', steps: [press('FreeCamZoomIn')] },
  cam_zout:     { label: 'Alejar', steps: [press('FreeCamZoomOut')] },
  cam_fup:      { label: 'Más desenfoque', steps: [press('FStopDec')] },
  cam_fdown:    { label: 'Menos desenfoque', steps: [press('FStopInc')] },
  // Macro de la página Vuelo de Touch Portal: panel izquierdo → pestaña de
  // contactos → solicitar atraque.
  dock:        { label: 'Solicitar atraque', steps: [press('FocusLeftPanel'), wait(450), press('CyclePreviousPanel'), wait(250), press('CyclePreviousPanel'), wait(300), press('UI_Right'), wait(250), press('UI_Select')] },
  // Último paso de la secuencia de atraque: cuando el control te concede plataforma, se cierra el panel de contactos.
  dock_back:   { label: 'Cerrar panel tras atraque', steps: [press('UI_Back')] },
};

// Controles del juego que ED BUBBLE necesita, agrupados por lo que los usa.
// Nombres como en el menú de controles del juego (aproximados).
const BIND_NAMES = {
  LandingGearToggle: 'Tren de aterrizaje', ToggleFlightAssist: 'Asistencia de vuelo', DeployHardpointToggle: 'Desplegar armamento',
  ShipSpotLightToggle: 'Luces', ToggleCargoScoop: 'Recolector de carga', NightVisionToggle: 'Visión nocturna',
  DeployHeatSink: 'Disipador de calor', ToggleButtonUpInput: 'Modo silencioso', EjectAllCargo: 'Expulsar toda la carga',
  TargetNextRouteSystem: 'Siguiente sistema de la ruta', FocusLeftPanel: 'Panel izquierdo', CyclePreviousPanel: 'Pestaña anterior',
  UI_Up: 'Interfaz: arriba', UI_Right: 'Interfaz: derecha', UI_Select: 'Interfaz: seleccionar',
  CyclePreviousSubsystem: 'Subsistema anterior', TargetWingman0: 'Compañero 1', TargetWingman1: 'Compañero 2', TargetWingman2: 'Compañero 3', SelectTargetsTarget: 'Objetivo del compañero',
  OpenOrders: 'Órdenes del caza', OrderDefensiveBehaviour: 'Caza: defender', OrderAggressiveBehaviour: 'Caza: agresivo', OrderFocusTarget: 'Caza: atacar mi objetivo',
  OrderHoldFire: 'Caza: alto el fuego', OrderHoldPosition: 'Caza: mantener posición', OrderFollow: 'Caza: seguirme', OrderRequestDock: 'Caza: volver a la nave',
  GalaxyMapOpen: 'Mapa galáctico', CamZoomIn: 'Cámara: acercar', CamZoomOut: 'Cámara: alejar',
  AutoBreakBuggyButton: 'SRV: freno de mano', ToggleDriveAssist: 'SRV: asistencia a la conducción', ToggleBuggyTurretButton: 'SRV: torreta', HeadlightsBuggyButton: 'SRV: faros',
  ToggleCargoScoop_Buggy: 'SRV: recolector de carga', PlayerHUDModeToggle_Buggy: 'SRV: modo análisis', RecallDismissShip: 'Llamar / despedir la nave', SystemMapOpen_Buggy: 'SRV: mapa del sistema',
  PhotoCameraToggle: 'Cámara de la nave', PhotoCameraToggle_Buggy: 'Cámara del SRV', PhotoCameraToggle_Humanoid: 'Cámara a pie', VanityCameraScrollLeft: 'Cámara anterior', VanityCameraScrollRight: 'Cámara siguiente',
  ToggleFreeCam: 'Cámara libre', FreeCamToggleHUD: 'Cámara libre: ocultar interfaz', QuitCamera: 'Salir de la cámara', FixCameraRelativeToggle: 'Cámara: fijar a la nave', FixCameraWorldToggle: 'Cámara: fijar al mundo',
  FreeCamSpeedInc: 'Cámara libre: más velocidad', FreeCamSpeedDec: 'Cámara libre: menos velocidad', FreeCamZoomIn: 'Cámara libre: acercar', FreeCamZoomOut: 'Cámara libre: alejar', FStopDec: 'Cámara: más desenfoque', FStopInc: 'Cámara: menos desenfoque',
  MoveFreeCamForward: 'Cámara libre: adelante', MoveFreeCamBackwards: 'Cámara libre: atrás', MoveFreeCamLeft: 'Cámara libre: izquierda', MoveFreeCamRight: 'Cámara libre: derecha', MoveFreeCamUp: 'Cámara libre: subir', MoveFreeCamDown: 'Cámara libre: bajar',
  PitchCameraUp: 'Cámara: mirar arriba', PitchCameraDown: 'Cámara: mirar abajo', YawCameraLeft: 'Cámara: girar a la izquierda', YawCameraRight: 'Cámara: girar a la derecha', RollCameraLeft: 'Cámara: inclinar a la izquierda', RollCameraRight: 'Cámara: inclinar a la derecha',
  ToggleReverseThrottleInputFreeCam: 'Cámara libre: invertir avance',
  VanityCameraOne: 'Cámara 1', VanityCameraTwo: 'Cámara 2', VanityCameraThree: 'Cámara 3', VanityCameraFour: 'Cámara 4', VanityCameraFive: 'Cámara 5',
  VanityCameraSix: 'Cámara 6', VanityCameraSeven: 'Cámara 7', VanityCameraEight: 'Cámara 8', VanityCameraNine: 'Cámara 9', VanityCameraTen: 'Cámara 10',
  GalaxyMapOpen_Buggy: 'SRV: mapa galáctico', SelectTarget_Buggy: 'SRV: fijar objetivo', EjectAllCargo_Buggy: 'SRV: expulsar carga',
};
const CHECK_GROUPS = [
  { name: 'Vuelo', binds: ['LandingGearToggle', 'ToggleFlightAssist', 'DeployHardpointToggle', 'ShipSpotLightToggle', 'ToggleCargoScoop', 'NightVisionToggle', 'DeployHeatSink', 'ToggleButtonUpInput', 'EjectAllCargo', 'TargetNextRouteSystem', 'FocusLeftPanel', 'CyclePreviousPanel', 'UI_Right', 'UI_Select'] },
  { name: 'Combate', binds: ['CyclePreviousSubsystem', 'TargetWingman0', 'TargetWingman1', 'TargetWingman2', 'SelectTargetsTarget'] },
  { name: 'Caza', binds: ['OpenOrders', 'OrderDefensiveBehaviour', 'OrderAggressiveBehaviour', 'OrderFocusTarget', 'OrderHoldFire', 'OrderHoldPosition', 'OrderFollow', 'OrderRequestDock'] },
  { name: 'SRV', binds: ['AutoBreakBuggyButton', 'ToggleDriveAssist', 'ToggleBuggyTurretButton', 'HeadlightsBuggyButton', 'ToggleCargoScoop_Buggy', 'PlayerHUDModeToggle_Buggy', 'RecallDismissShip', 'SystemMapOpen_Buggy', 'GalaxyMapOpen_Buggy', 'SelectTarget_Buggy', 'EjectAllCargo_Buggy'] },
  { name: 'Cámara', binds: ['PhotoCameraToggle', 'PhotoCameraToggle_Buggy', 'PhotoCameraToggle_Humanoid', 'VanityCameraScrollLeft', 'VanityCameraScrollRight', 'VanityCameraOne', 'VanityCameraTwo', 'VanityCameraThree', 'VanityCameraFour', 'VanityCameraFive', 'VanityCameraSix', 'VanityCameraSeven', 'VanityCameraEight', 'VanityCameraNine', 'VanityCameraTen', 'ToggleFreeCam', 'FreeCamToggleHUD', 'QuitCamera', 'FixCameraRelativeToggle', 'FixCameraWorldToggle', 'FreeCamSpeedInc', 'FreeCamSpeedDec', 'FreeCamZoomIn', 'FreeCamZoomOut', 'FStopDec', 'FStopInc'] },
  { name: 'Trazar ruta', binds: require('./plot').NEEDED },
];

const chord = (b) => `${[...b.modifiers].sort().join('+')}|${b.key}`;

/**
 * Revisión de controles: por grupo, cuántos están listos, y la lista de
 * problemas (sin asignar, solo en mando, tecla que no se puede enviar, o
 * tecla compartida entre dos acciones que usa ED BUBBLE).
 */
/** Contexto del juego en el que se usa una tecla: cámara (de la nave o libre), SRV o nave. */
function bindContext(a) {
  if (/^(FreeCam|MoveFreeCam|FStop|VanityCamera|FixCamera|QuitCamera|PitchCamera|YawCamera|RollCamera|ToggleReverseThrottleInputFreeCam|ToggleFreeCam)/.test(a)) return 'camera';
  if (/_Buggy$|Buggy|^ToggleDriveAssist$|^RecallDismissShip$/.test(a)) return 'srv';
  if (/_Humanoid$/.test(a)) return 'foot';
  return 'ship';
}

function checkControls(controls) {
  const kb = (controls && controls.binds) || {};
  const other = (controls && controls.otherDevices) || new Set();
  const all = [...new Set(CHECK_GROUPS.flatMap((g) => g.binds))];
  // una misma tecla puede servir en contextos distintos (nave, SRV, cámara libre): solo choca dentro del mismo
  const byChord = {};
  for (const a of all) if (kb[a]) { const k = `${bindContext(a)}|${chord(kb[a])}`; (byChord[k] = byChord[k] || []).push(a); }
  const statusOf = (a) => {
    const b = kb[a];
    if (!b) return other.has(a) ? { status: 'hotas' } : { status: 'unbound' };
    if (!canSend(b)) return { status: 'unsupported', key: bindLabel(b) };
    const shared = byChord[`${bindContext(a)}|${chord(b)}`].filter((x) => x !== a);
    if (shared.length) return { status: 'shared', key: bindLabel(b), with: shared.map((x) => BIND_NAMES[x] || x) };
    return { status: 'ok', key: bindLabel(b) };
  };
  const st = Object.fromEntries(all.map((a) => [a, statusOf(a)]));
  const groups = CHECK_GROUPS.map((g) => ({ name: g.name, soon: !!g.soon, total: g.binds.length, ready: g.binds.filter((a) => st[a].status === 'ok').length }));
  const problems = [];
  for (const a of all) {
    if (st[a].status === 'ok') continue;
    problems.push({ action: a, label: BIND_NAMES[a] || a, groups: CHECK_GROUPS.filter((g) => g.binds.includes(a)).map((g) => g.name), ...st[a] });
  }
  const items = all.map((a) => ({ action: a, label: BIND_NAMES[a] || a, groups: CHECK_GROUPS.filter((g) => g.binds.includes(a)).map((g) => g.name), ...st[a] }));
  return { groups, problems, items, total: all.length, ready: all.filter((a) => st[a].status === 'ok').length };
}

/** Estado de cada acción con los controles cargados: tecla que se usará, o por qué no se puede. */
function describe(binds) {
  const out = {};
  for (const [id, a] of Object.entries(ACTIONS)) {
    const needed = a.steps.filter((s) => s.press).map((s) => s.press);
    const missing = binds ? needed.filter((n) => !canSend(binds[n])) : needed;
    const first = binds && binds[needed[0]];
    out[id] = {
      label: a.label,
      confirm: !!a.confirm,
      macro: needed.length > 1,
      key: needed.length > 1 ? 'macro' : bindLabel(first),
      available: !!binds && missing.length === 0,
      missing,
    };
  }
  return out;
}

/** La acción con ese id, o null (sin claves heredadas del objeto: «constructor», «toString»…). */
function getAction(id) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(ACTIONS, id) ? ACTIONS[id] : null;
}

/** Operaciones de teclado para una acción, o { error }. */
function build(id, binds) {
  const a = getAction(id);
  if (!a) return { error: 'unknown-action' };
  if (!binds) return { error: 'no-binds' };
  const ops = [{ op: 'focus' }, { op: 'sleep', ms: 120 }];
  for (const s of a.steps) {
    if (s.wait) { ops.push({ op: 'sleep', ms: s.wait }); continue; }
    const b = binds[s.press];
    if (!canSend(b)) return { error: 'no-key', action: s.press };
    ops.push(...pressOps(b));
  }
  return { ops };
}

/** Controles de la cámara para la ayuda de la sección Cámara: tecla de cada uno, «mando» o null. */
const CAMERA_HELP = [
  ['Abrir y cambiar', ['PhotoCameraToggle', 'VanityCameraScrollLeft', 'VanityCameraScrollRight', 'QuitCamera']],
  ['Cámara libre', ['ToggleFreeCam', 'MoveFreeCamForward', 'MoveFreeCamBackwards', 'MoveFreeCamLeft', 'MoveFreeCamRight', 'MoveFreeCamUp', 'MoveFreeCamDown', 'FreeCamSpeedInc', 'FreeCamSpeedDec', 'ToggleReverseThrottleInputFreeCam']],
  ['Mirar', ['PitchCameraUp', 'PitchCameraDown', 'YawCameraLeft', 'YawCameraRight', 'RollCameraLeft', 'RollCameraRight']],
  ['Encuadre', ['FreeCamZoomIn', 'FreeCamZoomOut', 'FStopDec', 'FStopInc', 'FixCameraRelativeToggle', 'FixCameraWorldToggle', 'FreeCamToggleHUD']],
];
function cameraHelp(controls) {
  const kb = (controls && controls.binds) || {};
  const other = (controls && controls.otherDevices) || new Set();
  return CAMERA_HELP.map(([group, list]) => ({ group, items: list.map((a) => ({ action: a, label: BIND_NAMES[a] || a, key: kb[a] ? bindLabel(kb[a]) : other.has(a) ? 'mando' : null })) }));
}

module.exports = { ACTIONS, getAction, CHECK_GROUPS, BIND_NAMES, describe, build, checkControls, cameraHelp };
