'use strict';

/* ---------- Equipo: tu nave, builds y ruta de ingenieros ---------- */
const CORE_SLOTS = [['PowerPlant', 'Planta de energía'], ['MainEngines', 'Propulsores'], ['FrameShiftDrive', 'Motor FSD'], ['LifeSupport', 'Soporte vital'], ['PowerDistributor', 'Distribuidor'], ['Radar', 'Sensores'], ['FuelTank', 'Tanque de combustible'], ['Armour', 'Blindaje']];
const HP_SIZE = { Huge: 'enorme', Large: 'grande', Medium: 'mediano', Small: 'pequeño' };
function loadShipData() {
  if (ui.shipData || !window.edbubble || !window.edbubble.shipData || loadBlocked('shipData')) return;
  ui.shipData = 'loading';
  window.edbubble.shipData().then((r) => { ui.shipData = r; delete loadFail.shipData; render(); }).catch(() => { ui.shipData = null; loadFailed('shipData'); });
  loadRecipes();
}
const modNameEs = (D, n) => D.es[String(n).toLowerCase().replace(/[^a-z0-9]/g, '')] || n;
function modLabel(D, item) {
  const m = D.modules[item];
  if (!m) return { text: item, sub: '' };
  const mount = m.m ? ` · ${{ Fixed: 'fija', Gimballed: 'cardán', Turreted: 'torreta' }[m.m] || m.m}` : '';
  return { text: `${m.cl}${m.r} ${modNameEs(D, m.n)}`, sub: `${m.n}${mount}` };
}
/** Icono del efecto experimental (EDAssets). Se busca por palabras clave del id/nombre; sin coincidencia no se muestra. */
const FX_RULES = [
  [/corros/, 'corrosion'], [/incendiary|thermal_?(attack|shock)|thermal shock|thermal cascade|thermal conduit/, 'thermal-attack'],
  [/emissive|drag|increased/, 'increased-emissions'], [/mass_?lock|mass lock|lock_?down/, 'mass-locked'],
  [/scramble|phasing|lock_?breaker|target.?lock|ion_?disrupt|ion disrupt/, 'target-interferance'],
  [/overload|oversized|multi.?servo|targeting/, 'targeting-overload'],
  [/feedback|cascade|resonance|dispersal|distortion|screening|force_?shell|high_?yield|inertial|penetrator|impact|plasma|choking|flechette|radiant/, 'impulse-attack'],
  [/regen/, 'regeneration'], [/reflective|resistive|shield.*(boost|resist)|blast|thermo|kinetic|fast.?charge|lo-?draw|stripped|cluster|rapid|reinforc/, 'shield-reboot'],
  [/fsd|drive|mass_?manager|deep.?charge|stripped|sensor.?link|thermal.?spread|double.?braced|faster.?fsd|fuel/, 'fsd-reboot'],
  [/armou?r|deep.?plating|layered|reflective_?plating|metal.?composite|hull|chunky|plating/, 'hull-breach'],
  [/engine|thruster|drag|boost/, 'engine-disruption'], [/sensor|detection|scan|wake/, 'sensor-disruption'],
  [/damage|internal|concord/, 'internal-damage'],
];
function fxIcon(e) {
  const k = `${e.exp || ''} ${e.expName || ''}`.toLowerCase();
  if (!k.trim()) return '';
  const r = FX_RULES.find(([re]) => re.test(k));
  return r ? `<i class="ei-fx fx-${r[1]}"></i>` : '';
}
function engLine(e) {
  if (!e || !e.bp) return '';
  const R = ui.recipes && ui.recipes !== 'loading' ? ui.recipes : null;
  const bp = R && R.blueprints[e.bp] ? R.blueprints[e.bp].name : e.bp.replace(/^[^_]*_/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
  const ex = e.exp ? (R && R.specials[e.exp] ? R.specials[e.exp].name : (e.expName || e.exp)) : '';
  return `<span class="eb cyan" style="font-size:10px;white-space:normal;line-height:1.3">${esc(bp)} G${esc(e.level ?? '?')}${e.pinned ? EI_PIN : ''}${ex ? ` · ${esc(ex)}${EI_EXP}${fxIcon(e)}` : ''}</span>`;
}
/** Iconos de Equipo (EDAssets: tipo de montaje y de daño; fan-made, ver THIRD_PARTY_NOTICES.md). Se pintan con máscaras CSS en el color de la skin. */
const EI_NUT = '<span class="ei ei-nut" title="Módulo con ingeniería"></span>';
const EI_EXP = '<svg class="ei ei-exp" viewBox="340 395 574 462" aria-label="Efecto experimental"><g fill="none" stroke="currentColor" stroke-width="59"><path d="M347 431C450 431 583 540 583 627C583 715 450 822 347 822"/><path d="M907 431C804 431 670 540 670 627C670 715 804 822 907 822"/></g><g fill="currentColor"><circle cx="388" cy="627" r="41"/><circle cx="866" cy="627" r="41"/></g></svg>';
const EI_PIN = '<svg class="ei ei-pin" viewBox="11 8 16 24" aria-label="Fijada"><g fill="currentColor"><rect x="16.6" y="9.4" width="2.4" height="15"/><rect x="19.6" y="9.6" width="6" height="3.8"/></g><path d="M13.2 20.8V26.6L17.9 29.6L22.8 26.6V20.8" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
// tipo de daño por grupo de arma (campo g de shipdata.json); los grupos que no están aquí no llevan icono de daño
const W_DMG = { kinetic: ['mc', 'advmc', 'axmc', 'axmce', 'fc', 'rg', 'gsc', 'ggc', 'abl'], thermal: ['pl', 'ul', 'bl', 'pa', 'gpc', 'ml'], explosive: ['c', 'mr', 'amr', 'axmr', 'axmre', 'nl', 'rfl', 'scl', 'sdm', 'tp', 'tbem'] };
const W_DMG_ES = { kinetic: 'Daño cinético', thermal: 'Daño térmico', explosive: 'Daño explosivo' };
const W_MOUNT = { Fixed: ['fixed', 'Montaje fijo'], Gimballed: ['gimballed', 'Montaje con cardán'], Turreted: ['turret', 'Montaje en torreta'] };
/** Tipo de módulo de ingeniería (clave de core/shipengineers.js) a partir del id del módulo del juego; null si ningún ingeniero lo mejora. */
const ENG_MOD_RULES = [
  [/^hpt_pulselaserburst_/, 'Burst Laser'], [/^hpt_pulselaser_/, 'Pulse Laser'], [/^hpt_beamlaser_/, 'Beam Laser'],
  [/^hpt_multicannon_/, 'Multi Cannon'], [/^hpt_cannon_/, 'Cannon'], [/^hpt_railgun_/, 'Rail Gun'], [/^hpt_slugshot_/, 'Fragment Cannon'],
  [/^hpt_plasmaaccelerator_/, 'Plasma Accelerator'], [/^hpt_minelauncher_/, 'Mine Launcher'], [/^hpt_mininglaser_/, 'Mining Laser'],
  [/^hpt_basicmissilerack_/, 'Missile Rack (Seeker)'], [/^hpt_(dumbfire|drunk)missilerack_/, 'Missile Rack (Dumbfire)'],
  [/^hpt_advancedtorppylon_/, 'Torpedo Pylon'], [/^hpt_causticmissile_/, 'Enzyme Missile Rack'], [/^hpt_mining_abrblstr_/, 'Abrasion Blaster'],
  [/^hpt_chafflauncher_/, 'Chaff Launcher'], [/^hpt_electroniccountermeasure_/, 'Electronic Countermeasure'], [/^hpt_heatsinklauncher_/, 'Heat Sink Launcher'],
  [/^hpt_plasmapointdefence_/, 'Point Defence'], [/^hpt_shieldbooster_/, 'Shield Booster'], [/^hpt_causticsinklauncher_/, 'Caustic Sink Launcher'],
  [/^hpt_cloudscanner_/, 'Frame Shift Wake Scanner'], [/^hpt_cargoscanner_/, 'Manifest Scanner'],
  [/^int_guardianpowerplant/, 'Guardian Power Plant'], [/^int_guardianpowerdistributor/, 'Guardian Power Distributor'], [/^int_guardianfsdbooster/, 'Guardian Frame Shift Drive Booster'],
  [/^int_guardianhullreinforcement/, 'Guardian Hull Reinforcement Package'], [/^int_guardianmodulereinforcement/, 'Guardian Module Reinforcement Package'], [/^int_guardianshieldreinforcement/, 'Guardian Shield Reinforcement Package'],
  [/^int_powerplant_/, 'Power Plant'], [/^int_engine_/, 'Thrusters'], [/^int_hyperdrive_/, 'Frame Shift Drive'], [/^int_lifesupport_/, 'Life Support'],
  [/^int_powerdistributor_/, 'Power Distributor'], [/^int_sensors_/, 'Sensors'], [/^int_shieldgenerator_/, 'Shield Generator'], [/^int_shieldcellbank_/, 'Shield Cell Bank'],
  [/^int_(corrosionproof)?cargorack_/, 'Cargo Rack'], [/^int_fuelscoop_/, 'Fuel Scoop'], [/^int_refinery_/, 'Refinery'], [/^int_fsdinterdictor_/, 'Frame Shift Drive Interdictor'],
  [/^int_(metaalloy)?hullreinforcement_/, 'Hull Reinforcement Package'], [/^int_modulereinforcement_/, 'Module Reinforcement Package'], [/^int_detailedsurfacescanner_/, 'Detailed Surface Scanner'],
  [/^int_repairer_/, 'Auto Field Maintenance Unit'], [/^int_dronecontrol_collection_/, 'Collector Limpet Controller'], [/^int_dronecontrol_fueltransfer_/, 'Fuel Transfer Limpet Controller'],
  [/^int_dronecontrol_prospector_/, 'Prospector Limpet Controller'], [/^int_dronecontrol_(resourcesiphon|hatchbreaker)_/, 'Hatch Breaker Limpet Controller'],
  [/_armour_/, 'Armour'],
];
function engKeyOf(D, item, keys) {
  const id = String(item || '').toLowerCase();
  for (const [re, k] of ENG_MOD_RULES) if (re.test(id)) return keys.has(k) ? k : null;
  const m = D && D.modules && D.modules[item];
  if (m && m.n) { const n = String(m.n).toLowerCase().replace(/[^a-z0-9]/g, ''); for (const k of keys) if (k.toLowerCase().replace(/[^a-z0-9]/g, '') === n) return k; }
  return null;
}
function weaponIcons(D, item) {
  const m = D && D.modules && D.modules[item];
  if (!m || m.c !== 'hardpoint') return '';
  const dmg = Object.keys(W_DMG).find((k) => W_DMG[k].includes(m.g));
  const mt = W_MOUNT[m.m];
  if (!dmg && !mt) return '';
  return `<span class="wi">${dmg ? `<span class="wic ${dmg}" title="${W_DMG_ES[dmg]}"></span>` : ''}${mt ? `<span class="wic ${mt[0]}" title="${mt[1]}"></span>` : ''}</span>`;
}
function slotName(slot) {
  const core = CORE_SLOTS.find(([k]) => k === slot);
  if (core) return core[1];
  let m = /^(Huge|Large|Medium|Small)(Mining)?Hardpoint(\d+)$/.exec(slot);
  if (m) return `Anclaje ${m[2] ? 'minero ' : ''}${HP_SIZE[m[1]]} ${m[3]}`;
  m = /^TinyHardpoint(\d+)$/.exec(slot);
  if (m) return `Apoyo ${m[1]}`;
  m = /^Slot(\d+)_Size(\d+)$/.exec(slot);
  if (m) return `Interno ${Number(m[1])} · clase ${m[2]}`;
  m = /^Military0?(\d+)$/.exec(slot);
  if (m) return `Militar ${m[1]}`;
  m = /^LimpetController0?(\d+)$/.exec(slot);
  if (m) return 'Control de drones';
  m = /^FighterBay0?(\d+)$/.exec(slot);
  if (m) return 'Hangar';
  if (slot === 'Armour') return 'Blindaje';
  if (slot === 'PlanetaryApproachSuite') return 'Aproximación planetaria';
  m = /^Cargo(\d+)$/.exec(slot);
  if (m) return `Bodega fija ${Number(m[1])}`;
  return slot;
}
const IMPORT_TIP = 'Copia la build y pulsa aquí: se lee del portapapeles.&#10;EDSY: Export › SLEF › copiar el texto.&#10;Coriolis: Export › SLEF › copiar el texto.&#10;Inara: en la ficha de tu nave, exportar en SLEF.&#10;También sirven los enlaces de importación de EDSY («edsy.org/#/I=…») y de Coriolis («coriolis.io/import?data=…»), y un evento Loadout del diario.&#10;EDMH: «copy ship to clipboard» (enlace link.edomh.nl).&#10;Los enlaces cortos de Coriolis («coriolis.io/outfit/…?code=…») no se pueden leer.';
function screenEquipo(s, v) {
  loadShipData(); loadBuilds();
  const D = ui.shipData && ui.shipData !== 'loading' ? ui.shipData : null;
  const tab = ui.eqTab === 'wish' ? 'builds' : ['mine', 'builds', 'route'].includes(ui.eqTab) ? ui.eqTab : 'mine';
  const nB = (ui.builds || []).length;
  const right = tab === 'mine'
    ? `<span style="margin-left:auto;display:flex;gap:8px;align-items:center"><span class="eb dim">Exportar</span>
        <button type="button" class="tab small" data-shipexp="coriolis" title="Abre tu nave actual, con su ingeniería, en coriolis.io (en tu navegador)">Abrir en Coriolis</button><button type="button" class="tab small" data-shipexp="edsy" title="Abre tu nave actual, con su ingeniería, en edsy.org (en tu navegador)">Abrir en EDSY</button><button type="button" class="tab small" data-shipexp="slef" title="Copia tu nave en formato SLEF al portapapeles, para pegarla en Inara, EDSY o Coriolis">Copiar SLEF</button></span>`
    : `<span style="margin-left:auto;display:flex;gap:8px;align-items:center"><button type="button" class="tab small on" data-bimport="1" title="${IMPORT_TIP}">Importar build</button></span>`;
  const msg = ui.eqMsg ? `<span class="eb ${ui.eqMsg.ok ? 'cyan' : 'red'}" style="font-size:11px">${esc(ui.eqMsg.text)}</span>` : '';
  const tabs = `<section class="pn card" style="gap:8px"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">${[['mine', 'Tu nave'], ['builds', `Builds${nB ? ` · ${nB}` : ''}${v.live && v.live.wishUnseen ? ` · ${v.live.wishUnseen} en vivo` : ''}`], ['route', 'Ruta de ingenieros']].map(([k, t]) => `<button type="button" class="tab ${tab === k ? 'on' : ''}" data-eqtab="${k}">${t}</button>`).join('')}${right}</div>${msg}</section>`;
  if (!D) return `<div style="display:flex;flex-direction:column;gap:12px;height:100%">${tabs}<section class="pn card"><div class="empty">${loadFail.shipData && loadFail.shipData.n >= 3 ? 'No se pudieron cargar los datos de naves.' : 'Cargando datos de naves…'}</div></section></div>`;
  const body = tab === 'builds' ? eqBuilds(s, D) : tab === 'route' ? eqRoute(s, D) : eqMine(s, v, D);
  return `<div class="${tab === 'mine' ? '' : 'eqb'}" style="display:flex;flex-direction:column;gap:12px;min-height:0;height:100%">${tabs}${body}</div>${tab === 'mine' ? eqOverlays(s, D) : ''}`;
}
const IC_ENG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';
const IC_BUY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 4h3l2.4 11h10l2-8H7"/><circle cx="10" cy="19.5" r="1.6"/><circle cx="17" cy="19.5" r="1.6"/></svg>';
/** Tu nave: menú al pulsar un módulo (ver ingeniero / dónde comprarlo) y cuadro de «dónde comprarlo». */
function eqOverlays(s, D) {
  let h = '';
  const M = ui.eqMenu;
  if (M) {
    const l = M.item ? modLabel(D, M.item).text : M.slot;
    h += `<div class="eqmenu" style="left:${Math.round(M.x)}px;top:${Math.round(M.y)}px"><span class="t nowrap">${esc(slotName(M.slot))} · ${esc(l)}</span>${M.key ? `<button type="button" data-eqact="eng">${IC_ENG}Ver ingeniero</button>` : ''}<button type="button" data-eqact="buy">${IC_BUY}Dónde comprarlo</button></div>`;
  }
  const B = ui.eqBuy;
  if (B) h += `<div class="eqmodal" data-eqclose="bg"><div class="eqbox">${wishBuy(s, D, null, { kind: 'swap', slot: B.slot, item: B.item, own: true })}<button type="button" class="tab small eqx" data-eqclose="x">Cerrar ✕</button></div></div>`;
  return h;
}
function loadBuilds() {
  if (ui.builds || ui.buildsLoading || !window.edbubble || !window.edbubble.builds || loadBlocked('builds')) return;
  ui.buildsLoading = true;
  window.edbubble.builds().then((b) => { ui.builds = b || []; ui.buildsLoading = false; delete loadFail.builds; render(); }).catch(() => { ui.buildsLoading = false; loadFailed('builds'); });
}
function bdPager(key, page, pages) {
  return pages > 1 ? `<span style="display:flex;align-items:center;gap:6px"><button type="button" class="pg" data-bdpg="${key}" data-d="-1" ${page === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${page + 1}/${pages}</span><button type="button" class="pg" data-bdpg="${key}" data-d="1" ${page >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
}
function bdPage(key, list, per) {
  per = fitN(`bd_${key}`, per, `[data-bdpg="${key}"]`);
  const pages = Math.max(1, Math.ceil(list.length / per)); const k = `bd_${key}`;
  ui[k] = Math.min(ui[k] || 0, pages - 1);
  return { items: list.slice(ui[k] * per, ui[k] * per + per), pager: bdPager(key, ui[k], pages) };
}
function modRow(D, slot, m, size, link) {
  if (!m) return `<div class="in eq-mod" style="opacity:.55"><span class="eb dim" style="font-size:10px">${esc(slotName(slot))}${size != null && !/^Slot/.test(slot) && /Hardpoint|Slot|Military|Cargo/.test(slot) ? '' : ''}</span><span class="nowrap soft" style="font-size:15px;font-style:italic">Vacío</span></div>`;
  const l = modLabel(D, m.item);
  const wi = weaponIcons(D, m.item);
  let go = '';
  if (link && m.item) {
    const E = ui.snap && ui.snap.view && ui.snap.view.engineers;
    const keys = new Set(E ? Object.values(E.modules || {}).flat().map((x) => x.key) : []);
    const k = slot === 'Armour' ? (keys.has('Armour') ? 'Armour' : null) : engKeyOf(D, m.item, keys);
    go = ` data-eqitem="${esc(m.item)}" data-eqslot="${esc(slot)}" data-engmod="${esc(k || '')}" data-engname="${esc((m.eng && m.eng.engineer) || '')}" title="Pulsa: ver ingeniero o dónde comprarlo"`;
  }
  return `<div class="in eq-mod ${m.on === false ? 'off' : ''}${wi ? ' hw' : ''}${go ? ' eqgo' : ''}"${go}>${wi}<span class="eb dim" style="font-size:10px">${esc(slotName(slot))}${m.on === false ? ' · apagado' : ''}</span><span class="va nowrap" style="font-size:15px" title="${esc(l.sub)}">${esc(l.text)}${m.eng && m.eng.bp ? EI_NUT : ''}</span>${engLine(m.eng)}</div>`;
}
function eqMine(s, v, D) {
  const S = s.ship || {};
  const sh = D.ships[String(S.type || '').toLowerCase()] || null;
  const L = v.shipLayout;
  if (!S.type || !L || !(S.modules || []).length) return '<section class="pn card"><div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin datos de tu nave</span><span style="font-size:14px">El juego los escribe al empezar la partida y al cambiar de nave o de módulos.</span></div></section>';
  const mods = S.modules || [];
  const engN = mods.filter((m) => m.eng && m.eng.bp).length;
  const free = [...L.core, ...L.hard, ...L.opt].filter((x) => !x.module).length;
  const hero = `<section class="pn card" style="gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px">
        <span style="display:flex;flex-direction:column;gap:2px;min-width:0"><span class="eb">${esc(sh ? sh.n : S.typeLocalised || S.type)}${S.ident ? ` · ${esc(S.ident)}` : ''}${sh && sh.spec ? ` · ${esc(sh.spec.manufacturer)}` : ''}</span><span class="ti nowrap" style="font-size:30px">${esc(or(S.name, sh ? sh.n : S.type))}</span></span>
        <div style="display:grid;grid-template-columns:repeat(6,auto);gap:8px">${stat('Salto máx.', S.maxJumpRange ? `${nf(S.maxJumpRange, 2)} al` : '—', 'cyan')}${stat('Carga', S.cargoCapacity != null ? `${nf(S.cargoCapacity)} t` : '—')}${stat('Casco · último dato', S.hull != null ? `${nf(S.hull * 100)} %` : '—')}${stat('Reembolso', S.rebuy != null ? `${nf(S.rebuy)} cr` : '—')}${stat('Ingeniería', `${engN} / ${mods.length}`)}${stat('Ranuras libres', nf(free), free ? 'amber' : '')}</div>
      </div></section>`;
  const PER = 13;
  const IC_HP = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.5"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/><circle cx="12" cy="12" r="1.8"/></svg>';
  const IC_UT = '<svg viewBox="0 0 24 24"><path d="M12 2l8 4.5v9L12 20l-8-4.5v-9z"/><path d="M12 8v6M9 11h6"/></svg>';
  const col = (title, list, key, cls) => {
    const { items, pager } = bdPage(`mine_${key}`, list, PER);
    const filled = list.filter((x) => x.module).length;
    const head = cls ? `<span class="sh">${key === 'ut' ? IC_UT : IC_HP}<span class="ti" style="font-size:16px">${title}</span><span class="cnt">${filled} / ${list.length}</span></span>${pager}` : `<span class="ti" style="font-size:16px">${title}</span>${pager}`;
    return `<section class="pn card eq-fit ${cls || ''}" style="min-height:0;overflow:hidden"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px">${head}</div><div class="eq-list" style="display:flex;flex-direction:column;gap:4px">${items.map((x) => modRow(D, x.slot, x.module, x.size, true)).join('') || '<div class="empty">—</div>'}</div></section>`;
  };
  const hpL = L.hard.filter((x) => !/^TinyHardpoint/.test(x.slot));
  const utL = L.hard.filter((x) => /^TinyHardpoint/.test(x.slot));
  const mid = `<div style="display:grid;grid-template-rows:minmax(0,${Math.max(1, hpL.length) + 0.5}fr) minmax(0,${Math.max(1, utL.length) + 0.5}fr);gap:12px;min-height:0">${col('Anclajes', hpL, 'hp', 'eq-sub hp')}${col('Apoyo', utL, 'ut', 'eq-sub ut')}</div>`;
  return `${hero}<div style="flex:1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;min-height:0">${col('Internos principales', L.core, 'core')}${mid}${col('Internos opcionales', L.opt, 'opt')}</div>`;
}
const fmtDate = (iso) => (iso ? `${String(iso).slice(8, 10)}-${String(iso).slice(5, 7)}-${String(iso).slice(0, 4)}` : '—');
/** La build al día con tu nave (lo comprado, hecho; lo comprado sin ingeniería, pendiente de ingeniería). */
const wishNow = (s, b) => window.buildHecho.alDia(b, window.buildHecho.naveActual(s, b.ship));
/* ---------- Orden del juego: Anclajes, Apoyo, Internos principales, Internos opcionales y Hangares de vehículos ---------- */
const EQ_GROUPS = [['hp', 'Anclajes'], ['ut', 'Apoyo'], ['core', 'Internos principales'], ['opt', 'Internos opcionales'], ['veh', 'Hangares de vehículos']];
const HP_RANK = { Huge: 4, Large: 3, Medium: 2, Small: 1, Tiny: 0 };
/** Posición de cada ranura interna en la nave, en el orden en que el juego las enseña (mismas reglas de nombre que core/builds.js). */
function internalOrder(D, ship) {
  const sh = D.ships[String(ship || '').toLowerCase()];
  const out = {};
  if (!sh || !sh.slots) return out;
  const NAMED = { Military: 'Military', Limpets: 'LimpetController', Fighter: 'FighterBay', Cargo: 'Cargo' };
  let n = 1; const named = {};
  (sh.slots.internal || []).forEach((x, i) => {
    const cl = typeof x === 'number' ? x : x.cl; const name = typeof x === 'object' ? x.name : null;
    if (name === 'PlanetaryApproachSuite') out.PlanetaryApproachSuite = i;
    else if (name && NAMED[name]) { named[name] = (named[name] || 0) + 1; out[`${NAMED[name]}${String(named[name]).padStart(2, '0')}`] = i; }
    else { out[`Slot${String(n).padStart(2, '0')}_Size${cl}`] = i; n += 1; }
  });
  return out;
}
/** [grupo, posición dentro del grupo] de una ranura. `item` (o el módulo que lleva ahora) decide si es un hangar de vehículos. */
function slotRank(D, ship, slot, item, tpl) {
  let m = /^(Huge|Large|Medium|Small|Tiny)(Mining)?Hardpoint(\d+)$/.exec(slot);
  if (m) return [m[1] === 'Tiny' ? 1 : 0, (9 - HP_RANK[m[1]]) * 100 + Number(m[3])];
  const ci = CORE_SLOTS.findIndex(([k]) => k === slot);
  if (ci >= 0) return [2, slot === 'Armour' ? -1 : ci];
  const pos = tpl && tpl[slot] != null ? tpl[slot] : 500;
  return [/^int_(buggybay|fighterbay)/i.test(String(item || '')) || /^FighterBay/.test(slot) ? 4 : 3, pos];
}
/** Ordena [{slot, item?}] como el juego. */
function gameSort(D, ship, list, itemOf) {
  const tpl = internalOrder(D, ship);
  const key = (x) => slotRank(D, ship, x.slot, itemOf(x), tpl);
  return list.map((x, i) => ({ x, k: key(x), i })).sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.i - b.i).map((o) => o.x);
}
function buildSel() { const list = ui.builds || []; return list.find((b) => b.id === ui.buildSel) || list[0] || null; }
/** Builds: todos los módulos en el orden del juego (se pueden pulsar) y, al lado, lo que toca hacer con el elegido. */
function eqBuilds(s, D) {
  const list = ui.builds || [];
  if (!list.length) return `<section class="pn card" style="flex:1"><div class="empty" style="flex-direction:column;gap:10px"><span class="va" style="font-size:20px;color:var(--soft)">Aún no has importado ninguna build</span><span style="font-size:14px;max-width:720px;text-align:center">En EDSY (Export › SLEF) o Coriolis (Export › SLEF) copia el texto, o copia un enlace de importación, y pulsa «Importar build». ED BUBBLE la compara con tu nave del mismo tipo y te dice qué comprar. Se guarda hasta que la borres.</span><button type="button" class="tab on" data-bimport="1" title="${IMPORT_TIP}">Importar build</button></div></section>`;
  const sel = buildSel();
  const idx = list.indexOf(sel);
  const now = wishNow(s, sel);
  const mods = gameSort(D, sel.ship, now.filter((x) => !(x.kind === 'remove' && x.done)), (x) => x.item || x.from);
  const pend = now.filter((x) => !x.done);
  const buy = pend.filter((x) => x.kind === 'buy' || x.kind === 'add');
  const engN = pend.filter((x) => x.eng && x.eng.bp && x.kind !== 'remove').length;
  const total = buy.reduce((a, x) => a + ((D.modules[x.item] && D.modules[x.item].s && D.modules[x.item].s.cost) || 0), 0);
  const only = !!ui.buildOnly;
  const shown = only ? mods.filter((x) => !x.done) : mods;
  const cur = shown.find((x) => x.orig === ui.buildMod) || shown.find((x) => !x.done && x.kind !== 'eng') || shown.find((x) => !x.done) || shown[0] || null;
  const row = (x) => {
    const [st, sc] = x.done ? ['✓ Puesto', 'cyan'] : x.kind === 'eng' ? ['Ingeniería', 'cyan'] : x.kind === 'remove' ? ['Quitar', 'soft'] : ['Comprar', 'amber'];
    const moved = x.slot !== x.orig ? ` · lo llevas en ${slotName(x.slot)}` : '';
    return `<button type="button" class="in bx-row ${cur && x.orig === cur.orig ? 'sel' : ''} ${x.done ? 'ok' : x.kind === 'buy' || x.kind === 'add' ? 'todo' : ''}" data-bmod="${esc(x.orig)}">
      <span class="bx-top"><span class="eb dim">${esc(slotName(x.orig) + moved)}</span><span class="eb ${sc}">${st}</span></span>
      <span class="va" style="font-size:15px">${esc(modLabel(D, x.item || x.from).text)}</span>
      ${x.eng && x.eng.bp ? `<span class="eb ${x.done ? 'dim' : 'cyan'}" style="font-size:10px;line-height:1.35">${esc(engText(x.eng))}</span>` : ''}</button>`;
  };
  const order = internalOrder(D, sel.ship);
  const groupOfX = (x) => EQ_GROUPS[slotRank(D, sel.ship, x.orig, x.item || x.from, order)[0]][0];
  const inG = (list2, k) => list2.filter((x) => groupOfX(x) === k);
  const headRow = (k) => {
    const all = inG(mods, k); const n = all.filter((x) => !x.done && (x.kind === 'buy' || x.kind === 'add')).length;
    const note = !all.length ? 'la build no lleva' : n ? `${n} por comprar` : 'nada por comprar';
    return `<span class="bx-gh"><span class="eb cyan">${EQ_GROUPS.find(([g]) => g === k)[1]}</span><span class="eb ${n ? 'amber' : 'dim'}">${note}</span></span>`;
  };
  const col = (keys, id) => {
    const entries = keys.flatMap((k) => inG(shown, k));
    const { items, pager } = bdPage(`bx_${id}`, entries, 20);
    // cada fila lleva dentro su rótulo de grupo (así la lista se reparte en páginas sin separarlos)
    let last = null;
    const rows = items.map((x) => { const k = groupOfX(x); const h = k !== last ? headRow(k) : ''; last = k; return `<div class="bx-item">${h}${row(x)}</div>`; }).join('');
    // los grupos sin módulos se anuncian también
    const first = keys.findIndex((k) => inG(shown, k).length);
    const none = (before) => keys.filter((k, i) => !inG(shown, k).length && (first < 0 || i < first) === before).map(headRow).join('');
    return `<section class="pn card bx-col">${none(true)}<div class="bx-list" data-fitlist="bd_bx_${id}">${rows}</div>${none(false)}${pager ? `<div style="margin-top:auto;display:flex;justify-content:center">${pager}</div>` : ''}</section>`;
  };
  const confirm = ui.buildDel === sel.id;
  const against = sel.against ? `comparada con tu ${sel.shipName}${sel.against.name ? ` «${sel.against.name}»` : ''}` : window.buildHecho.naveActual(s, sel.ship) ? `comparada con tu ${sel.shipName}` : `no tienes una ${sel.shipName}: es la build entera`;
  const sh = ((ui.snap && ui.snap.view.live && ui.snap.view.live.wish) || {})[String(sel.ship || '').toLowerCase()] || [];
  const bar = `<section class="pn card bx-bar">
      <span class="bx-sel"><button type="button" class="pg" data-buildstep="-1" ${idx <= 0 ? 'disabled' : ''}>‹</button><span style="display:flex;flex-direction:column;min-width:0;flex:1"><span class="va" style="font-size:20px">${esc(or(sel.name, sel.shipName))}</span><span class="eb dim" style="font-size:10px">${esc(sel.shipName)} · ${esc(or(sel.app, 'Importada'))} · ${fmtDate(sel.at)} · build ${idx + 1} de ${list.length} · ${esc(against)}</span></span><button type="button" class="pg" data-buildstep="1" ${idx >= list.length - 1 ? 'disabled' : ''}>›</button></span>
      ${stat('Por comprar', nf(buy.length), buy.length ? 'amber' : 'cyan')}${stat('Ingeniería', nf(engN), engN ? 'amber' : 'cyan')}${stat('Precio normal de lo que falta', total ? fmtCr(total) : '—')}
      <span class="bx-btns"><button type="button" class="tab ${only ? '' : 'on'}" data-buildonly="0">Toda la build</button><button type="button" class="tab ${only ? 'on' : ''}" data-buildonly="1">Solo lo que falta</button><button type="button" class="nav-btn" style="width:190px" data-eqtab="route">Ruta de ingenieros</button>${confirm ? `<button type="button" class="tab small" data-bdel="${esc(sel.id)}" style="border-color:var(--red,#ff4b4b);color:var(--red,#ff4b4b)">Sí, borrar</button><button type="button" class="tab small" data-bdelno="1">No</button>` : `<button type="button" class="tab small" data-bdelask="${esc(sel.id)}">Borrar</button>`}</span>
      ${sh.length ? `<span class="cyan" style="flex-basis:100%;font-size:13px" title="Astilleros que la vendían hace poco (EDDN)">${esc(sel.shipName)} a la venta: ${esc(sh[0].station || '—')} · ${esc(sh[0].system)}${sh[0].dist != null ? ` · ${nf(sh[0].dist, 1)} al` : ''} · ${liveAgo(sh[0].t)}</span>` : ''}</section>`;
  const it = !cur ? null : cur.done ? { ...cur, kind: 'swap', own: true } : cur;
  return `<div style="flex:1;display:flex;flex-direction:column;gap:10px;min-height:0">${bar}<div class="bx-grid">${col(['hp', 'ut'], 'arm')}${col(['core'], 'core')}${col(['opt', 'veh'], 'opt')}<div class="bx-buy">${it ? wishBuy(s, D, sel, it) : '<section class="pn card"><div class="empty">Ya no falta nada: tu nave es igual que esta build.</div></section>'}</div></div></div>`;
}
/** Ruta de ingenieros de la build (se calcula en el proceso principal con tu nave, tus rangos y dónde estás; se vuelve a pedir si cambia algo). */
function routeFor(b) {
  const loc = ui.snap && ui.snap.state && ui.snap.state.location;
  const pend = wishNow((ui.snap && ui.snap.state) || {}, b).map((it) => (it.done ? '' : `${it.kind}:${it.slot}:${it.fromEng ? `${it.fromEng.bp}${it.fromEng.level}` : ''}`)).join();
  const key = `${b.id}|${(loc && loc.system) || ''}|${pend}|${JSON.stringify((ui.snap && ui.snap.state && ui.snap.state.engineering && ui.snap.state.engineering.ranks) || {})}`;
  const c = ui.routes && ui.routes[b.id];
  if (c && c.key === key && c.data) return c.data;
  if (!(c && c.key === key && c.loading) && window.edbubble && window.edbubble.buildRoute) {
    (ui.routes = ui.routes || {})[b.id] = { key, loading: true, data: null };
    window.edbubble.buildRoute(b.id).then((r) => { ui.routes[b.id] = { key, data: r && r.ok ? r.route : { error: (r && r.error) || 'No se pudo calcular la ruta.' } }; render(); }).catch(() => { ui.routes[b.id] = { key, data: { error: 'No se pudo calcular la ruta.' } }; render(); });
  }
  return 'loading';
}
/** Ruta de ingenieros: a qué ingenieros ir, en qué orden (el recorrido más corto) y qué módulo ingenierizar en cada uno. */
function eqRoute(s, D) {
  const list = ui.builds || [];
  if (!list.length) return eqBuilds(s, D);
  const sel = buildSel();
  const idx = list.indexOf(sel);
  const nav = `<div style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-buildstep="-1" ${idx <= 0 ? 'disabled' : ''}>‹</button><span style="display:flex;flex-direction:column;min-width:0;flex:1"><span class="va" style="font-size:16px">${esc(or(sel.name, sel.shipName))}</span><span class="eb dim " style="font-size:10px">${esc(sel.shipName)} · build ${idx + 1} de ${list.length}</span></span><button type="button" class="pg" data-buildstep="1" ${idx >= list.length - 1 ? 'disabled' : ''}>›</button></div>`;
  const R = routeFor(sel);
  if (R === 'loading') return `<div style="flex:1;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-height:0"><section class="pn card">${nav}${busyBox('Calculando la ruta…')}</section></div>`;
  if (R && R.error) return `<div style="flex:1;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-height:0"><section class="pn card">${nav}<div class="empty" style="color:var(--amber)">${esc(R.error)}</div></section></div>`;
  const farText = (f) => `${f.who.join(' o ') || 'nadie'}${f.colonia ? ' (Colonia)' : ' (burbuja)'}`;
  const restHtml = R && R.rest && R.rest.length ? `<span class="eb amber" style="line-height:1.5">${R.rest.map((x) => `${esc(slotName(x.slot))}: ya tiene G${x.far.max}, el G${x.far.level} solo lo hace ${esc(farText(x.far))}`).join('<br>')}</span>` : '';
  if (restHtml && !R.stops.length) return `<div style="flex:1;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-height:0"><section class="pn card">${nav}<div class="empty" style="flex-direction:column;gap:8px"><span>Aquí ya no queda nada que ingenierizar.</span>${restHtml}</div></section></div>`;
  if (!R || !R.stops || !R.stops.length) return `<div style="flex:1;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-height:0"><section class="pn card">${nav}<div class="empty">Esta build no necesita ingeniería que no tengas ya.</div></section></div>`;
  const stops = R.stops;
  const cur = stops[ui.routeSel || 0] || stops[0];
  const nMods = stops.reduce((a, x) => a + x.mods.length, 0);
  const total = R.total;
  const { items, pager } = bdPage('route', stops.map((x, i) => ({ ...x, i })), 7);
  const rows = items.map((x) => `<button type="button" class="in plan-row ${x.i === (ui.routeSel || 0) ? 'sel' : ''}" data-routesel="${x.i}" style="grid-template-columns:34px minmax(0,1fr) 132px">
      <span class="num cyan" style="font-size:20px">${x.i + 1}</span>
      <span style="display:flex;flex-direction:column;min-width:0;text-align:left"><span class="va" style="font-size:15px">${esc(x.name)}</span><span class="eb dim " style="font-size:10px">${esc(x.system)} · ${x.dist ? `${nf(x.dist, 1)} al desde ${x.i ? 'el anterior' : 'aquí'}` : x.i ? 'mismo sistema' : 'estás aquí'}</span><span class="eb cyan " style="font-size:11px;line-height:1.4">${x.mods.length} módulo${x.mods.length === 1 ? '' : 's'}</span></span>
      <span class="eb ${x.status === 'unlocked' ? 'cyan' : 'amber'}" style="text-align:right">${x.status === 'unlocked' ? 'Listo' : x.status === 'rank' ? 'Subir rango' : 'Desbloquear'}</span></button>`).join('');
  const left = `<section class="pn card" style="min-height:0;overflow:hidden">${nav}
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Paradas', nf(stops.length), 'cyan')}${stat('Recorrido', `${nf(total, 1)} al`)}${stat('Módulos', nf(nMods))}</div>
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Orden de visita · acaba en ${esc(stops[stops.length - 1].name)}</span>${pager}</div>
    <div style="display:flex;flex-direction:column;gap:4px">${rows}</div>
    ${R.unsolved && R.unsolved.length ? `<span class="eb amber">Sin ingeniero para: ${esc(R.unsolved.map((u) => slotName(u.slot)).join(', '))}</span>` : ''}
    ${restHtml}
    <span class="note" style="margin-top:auto">Se eligen los ingenieros que cubren toda la build con el recorrido más corto, empezando donde estás. Distancias en línea recta entre sistemas.</span></section>`;
  const mods = cur.mods.map((m) => `<div class="in eq-mod"><span class="eb dim" style="font-size:10px">${esc(slotName(m.slot))}</span><span class="va" style="font-size:15px">${esc(modLabel(D, m.item).text)}</span><span class="eb cyan" style="font-size:11px;line-height:1.4">${EI_NUT}${esc(engText(m.eng))}</span>${m.far ? `<span class="eb amber" style="font-size:11px;line-height:1.4">Aquí hasta G${m.far.max} · el G${m.far.level} solo lo hace ${esc(farText(m.far))}</span>` : ''}</div>`).join('');
  const right = `<section class="pn card" style="min-height:0;overflow:hidden">
    <span class="eb">Parada ${stops.indexOf(cur) + 1} de ${stops.length}</span><span class="ti " style="font-size:22px">${esc(cur.name)}</span>
    <span class="soft" style="font-size:14px">${esc(cur.site)} · ${esc(cur.system)}${cur.permit ? ' · necesita permiso' : ''}</span>
    ${cur.status === 'unlocked' ? '' : cur.status === 'rank' ? `<div class="in" style="padding:8px 12px;border-color:var(--amber);display:flex;flex-direction:column;gap:2px"><span class="eb amber">Tu rango con él es ${esc(cur.rank ?? '?')}</span><span style="font-size:13px">Para el grado que pide la build tienes que subirle la reputación antes (mejoras de módulos, entregas o datos).</span></div>` : `<div class="in" style="padding:8px 12px;border-color:var(--amber);display:flex;flex-direction:column;gap:2px"><span class="eb amber">Antes hay que desbloquearlo</span><span style="font-size:13px">${esc(cur.unlock || '')}</span></div>`}
    <span class="eb">Ingenierizar aquí · ${cur.mods.length}</span>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px">${mods}</div>
    <div style="display:flex;gap:8px;margin-top:auto"><button type="button" class="plot-btn" style="width:170px" data-trplot="1" data-sys="${esc(cur.system)}">Trazar ruta</button><button type="button" class="nav-btn" style="width:170px" data-copy="1" data-name="${esc(cur.system)}">Copiar sistema</button></div></section>`;
  return `<div style="flex:1;display:grid;grid-template-columns:minmax(0,0.9fr) minmax(0,1.1fr);gap:12px;min-height:0">${left}${right}</div>`;
}
function engText(e) {
  if (!e || !e.bp) return '';
  const R = ui.recipes && ui.recipes !== 'loading' ? ui.recipes : null;
  const bp = R && R.blueprints[e.bp] ? R.blueprints[e.bp].name : String(e.bp).replace(/^[^_]*_/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
  const ex = e.exp ? (R && R.specials[e.exp] ? R.specials[e.exp].name : e.exp) : '';
  return `${bp} G${e.level ?? '?'}${ex ? ` · ${ex}` : ''}`;
}
const BUY_DIST = [[0, 'Todas'], [20, '20 al'], [50, '50 al'], [100, '100 al']];
const buyKey = (x) => `${x.station}|${x.system}`;
function wishBuy(s, D, b, it) {
  const box = (inner) => `<section class="pn card" style="min-height:0;overflow:hidden">${inner}</section>`;
  if (!it) return box('<div class="empty">Elige un módulo.</div>');
  const to = it.item ? modLabel(D, it.item) : null;
  const head = `<span class="eb">${esc(slotName(it.slot))}</span><span class="ti" style="font-size:22px">${esc(to ? to.text : 'Dejar la ranura vacía')}</span>${to && to.sub ? `<span class="eb dim">${esc(to.sub)}</span>` : ''}${it.done ? '<span class="eb cyan">✓ Ya lo tienes puesto</span>' : ''}`;
  if (it.kind === 'remove') return box(`${head}<span class="soft" style="font-size:15px">La build no lleva nada en esta ranura: puedes venderlo o guardarlo en el almacén de módulos.</span>`);
  const eng = it.eng && it.eng.bp ? `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:8px 12px"><span class="eb">Ingeniería de la build</span><span class="cyan">${esc(engText(it.eng))}</span>${it.kind === 'eng' && it.fromEng ? `<span class="eb dim" style="font-size:10px">Ahora: ${esc(engText(it.fromEng))}</span>` : ''}</div>` : '';
  if (it.kind === 'eng') return box(`${head}${eng}<span class="note">Ya tienes el módulo: solo falta la ingeniería. En Ingenieros puedes ver quién la hace y qué materiales pide.</span><span style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="tab small" data-goto="ingenieros">Ir a Ingenieros</button><button type="button" class="tab small" data-eqtab="route">Ruta de ingenieros</button></span>`);
  // dónde comprar
  const q = ui.buy || {};
  if (q.item !== it.item && !q.loading) {
    ui.buy = { item: it.item, loading: true };
    if (window.edbubble && window.edbubble.buySearch) window.edbubble.buySearch(it.item).then((r) => { if (ui.buy && ui.buy.item === it.item) { ui.buy = { item: it.item, ...r }; render(); } }).catch((e) => { ui.buy = { item: it.item, ok: false, error: e.message }; render(); });
  }
  const B = ui.buy || {};
  const dist = ui.buyDist ?? 0; const sort = ui.buySort || 'dist'; const large = !!ui.buyLarge;
  const filt = `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      ${BUY_DIST.map(([d, t]) => `<button type="button" class="tab small ${dist === d ? 'on' : ''}" data-buydist="${d}">${t}</button>`).join('')}
      <span style="width:8px"></span><button type="button" class="tab small ${sort === 'dist' ? 'on' : ''}" data-buysort="dist">Más cerca</button><button type="button" class="tab small ${sort === 'price' ? 'on' : ''}" data-buysort="price">Más barato</button>
      <span style="width:8px"></span><button type="button" class="tab small ${large ? 'on' : ''}" data-buylarge="1">Plataforma L</button></div>`;
  let list;
  if (B.loading) list = busyBox();
  else if (B.ok === false) list = `<div class="empty" style="color:var(--amber)">${esc(B.error || 'No se pudo buscar.')}</div>`;
  else {
    let r = (B.results || []).filter((x) => (!dist || (x.distance ?? 0) <= dist) && (!large || x.pad === 'L'));
    r = r.slice().sort(sort === 'price' ? (a, c) => (a.price ?? 9e15) - (c.price ?? 9e15) || (a.distance ?? 0) - (c.distance ?? 0) : (a, c) => (a.distance ?? 0) - (c.distance ?? 0));
    const { items, pager } = bdPage('buy', r, 7);
    const best = r.reduce((m, x) => Math.max(m, x.discount || 0), 0);
    list = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">${nf(r.length)} estaciones${B.ref ? ` · desde ${esc(B.ref)}` : ''}${best ? ` · <span class="cyan">hasta −${best} %</span>` : ''}</span>${pager}</div>
      <div data-fitlist="bd_buy" style="display:flex;flex-direction:column;gap:4px">${items.map((x) => `<button type="button" class="in buyrow ${buyKey(x) === ui.buyPick ? 'on' : ''}" data-buypick="${esc(buyKey(x))}" style="display:grid;grid-template-columns:minmax(0,1fr) 120px 150px;gap:10px;align-items:center;padding:6px 12px;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap">${esc(x.station)} <span class="soft" style="font-size:12px">· ${esc(x.pad || '?')}${x.carrier ? ' · carrier' : x.planetary ? ' · superficie' : ''}</span></span><span class="eb dim nowrap" style="font-size:10px">${esc(x.system)}${x.ls != null ? ` · ${nf(x.ls)} ls` : ''}${x.power ? ` · ${esc(x.power)}${x.powerState ? ` (${esc(x.powerState)})` : ''}` : ''}</span></span>
        <span class="num soft" style="text-align:right">${x.distance != null ? `${nf(x.distance, 1)} al` : '—'}</span>
        <span style="display:flex;flex-direction:column;align-items:flex-end"><span class="num ${x.discount ? 'cyan' : ''}">${x.price != null ? fmtCr(x.price) : '—'}</span>${x.discount ? `<span class="eb cyan" style="font-size:10px">−${x.discount} %${x.power ? ' · Powerplay' : ''}</span>` : ''}</span></button>`).join('') || '<span class="soft" style="font-size:14px">Ninguna estación con estos filtros entre las 100 más cercanas que lo venden.</span>'}</div>`;
  }
  const base = B.results && B.results[0] ? B.results[0].base : (D.modules[it.item] && D.modules[it.item].s ? D.modules[it.item].s.cost : null);
  const seenLive = ((ui.snap && ui.snap.view.live && ui.snap.view.live.wish) || {})[String(it.item).toLowerCase()] || [];
  const liveBox = seenLive.length ? `<div class="in" style="display:flex;flex-direction:column;gap:3px;padding:8px 12px;border-color:var(--cyandim)"><span class="eb cyan">Visto hace poco (EDDN)</span>${seenLive.slice(0, 2).map((x) => `<span class="nowrap" style="font-size:14px">${x.fresh ? '<span class="eb amber" style="font-size:10px">nuevo</span> ' : ''}${esc(x.station || '—')} <span class="soft">· ${esc(x.system)}${x.dist != null ? ` · ${nf(x.dist, 1)} al` : ''} · ${liveAgo(x.t)}</span></span>`).join('')}</div>` : '';
  const pk = (B.results || []).find((x) => buyKey(x) === ui.buyPick) || null;
  let bar = '';
  {
    if (pk) {
      const hereP = ui.snap && clean(ui.snap.state.location.system || '').toLowerCase() === String(pk.system || '').toLowerCase();
      const dis = hereP || (ui.plot && ui.plot.running) || !plotReady();
      const tip = hereP ? 'Ya estás en ese sistema' : !plotReady() ? 'Tienes que asignar en el juego las teclas para trazar ruta: mira Teclas pendientes en Ajustes' : `Trazar ruta a ${pk.system}`;
      const dd = (k, val) => (val != null && val !== '' ? ` data-${k}="${esc(String(val))}"` : '');
      const fb = ui.navFeedback && Date.now() - ui.navFeedback.at < 3000 ? `<span class="eb cyan">${esc(ui.navFeedback.text)}</span>` : '';
      bar = `<div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:6px;border-color:var(--amber)"><div style="display:flex;align-items:center;gap:10px"><span class="nowrap" style="font-size:15px;flex:1;min-width:0">${esc(siteName(pk.station))} <span class="soft">· ${esc(pk.system)}</span></span>
        <button type="button" class="plot-btn" style="width:150px" data-trplot="1"${dd('sys', pk.system)}${dd('st', pk.station)}${dd('dist', pk.distance)}${dd('ls', pk.ls)}${dd('pad', pk.pad)}${dd('price', pk.price)}${dd('comm', to ? to.text : '')}${dd('action', 'Comprar')}${dd('label', 'Equipo')} ${dis ? 'disabled' : ''} title="${esc(tip)}">${hereP ? 'En este sistema' : 'Trazar ruta'}</button>
        <button type="button" class="nav-btn" style="width:150px" data-copy="1" data-name="${esc(pk.system)}" title="Copia el sistema para pegarlo en el mapa galáctico">Copiar sistema</button></div>${plotLine()}${fb}</div>`;
    } else bar = '<span class="eb dim">Pulsa una estación para trazar la ruta o copiar su sistema.</span>';
  }
  return box(`${head}${bar}<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Precio normal', base ? fmtCr(base) : '—')}${it.own ? '' : stat('Ahora en la ranura', it.from ? modLabel(D, it.from).text : 'Vacía')}</div>${eng}${liveBox}${filt}${list}
    <span class="note" style="margin-top:auto">Datos de Spansh (las 100 estaciones más cercanas que lo venden). El descuento compara con el precio normal; si el sistema tiene potencia, suele ser de Powerplay.</span>`);
}

