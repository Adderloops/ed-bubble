'use strict';

/* ---------- Equipo: tu nave, builds y lista de deseos ---------- */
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
  const tab = ['mine', 'builds', 'wish', 'route'].includes(ui.eqTab) ? ui.eqTab : 'mine';
  const nB = (ui.builds || []).length;
  const right = tab === 'mine'
    ? `<span style="margin-left:auto;display:flex;gap:8px;align-items:center"><span class="eb dim">Exportar</span>
        <button type="button" class="tab small" data-shipexp="coriolis" title="Abre tu nave actual, con su ingeniería, en coriolis.io (en tu navegador)">Abrir en Coriolis</button><button type="button" class="tab small" data-shipexp="edsy" title="Abre tu nave actual, con su ingeniería, en edsy.org (en tu navegador)">Abrir en EDSY</button><button type="button" class="tab small" data-shipexp="slef" title="Copia tu nave en formato SLEF al portapapeles, para pegarla en Inara, EDSY o Coriolis">Copiar SLEF</button></span>`
    : `<span style="margin-left:auto;display:flex;gap:8px;align-items:center"><button type="button" class="tab small on" data-bimport="1" title="${IMPORT_TIP}">Importar build</button></span>`;
  const msg = ui.eqMsg ? `<span class="eb ${ui.eqMsg.ok ? 'cyan' : 'red'}" style="font-size:11px">${esc(ui.eqMsg.text)}</span>` : '';
  const tabs = `<section class="pn card" style="gap:8px"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">${[['mine', 'Tu nave'], ['builds', `Builds${nB ? ` · ${nB}` : ''}`], ['wish', `Lista de deseos${v.live && v.live.wishUnseen ? ` · ${v.live.wishUnseen} en vivo` : ''}`], ['route', 'Ruta de ingenieros']].map(([k, t]) => `<button type="button" class="tab ${tab === k ? 'on' : ''}" data-eqtab="${k}">${t}</button>`).join('')}${right}</div>${msg}</section>`;
  if (!D) return `<div style="display:flex;flex-direction:column;gap:12px;height:100%">${tabs}<section class="pn card"><div class="empty">${loadFail.shipData && loadFail.shipData.n >= 3 ? 'No se pudieron cargar los datos de naves.' : 'Cargando datos de naves…'}</div></section></div>`;
  const body = tab === 'builds' ? eqBuilds(s, D) : tab === 'wish' ? eqWish(s, D) : tab === 'route' ? eqRoute(s, D) : eqMine(s, v, D);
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
/** Cambios de la build que ya has hecho en tu nave de ese tipo (se mira en vivo). */
function wishDone(s, b, it) {
  const f = (s.fleet || {})[b.ship];
  const h = f && (f.modules || []).find((m) => m.slot && m.slot.toLowerCase() === it.slot.toLowerCase());
  if (it.kind === 'remove') return !!f && (!h || !h.item);
  if (!h || h.item !== it.item) return false;
  if (it.kind === 'eng') return !!(h.eng && h.eng.bp === it.eng.bp && (h.eng.level || 0) >= (it.eng.level || 0) && (!it.eng.exp || h.eng.exp === it.eng.exp));
  return true;
}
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
const groupTitle = (D, ship, slot, item) => EQ_GROUPS[slotRank(D, ship, slot, item, internalOrder(D, ship))[0]][1];
/** Rótulo del grupo cada vez que cambia la lista (también al empezar una página). */
function groupHead(title, cnt) { return `<span class="eb cyan eq-gh" style="grid-column:1/-1;display:flex;justify-content:space-between;padding:6px 2px 0;border-bottom:1px solid var(--cyandim,currentColor)"><span>${esc(title)}</span>${cnt != null ? `<span class="num soft">${cnt}</span>` : ''}</span>`; }
function buildSel() { const list = ui.builds || []; return list.find((b) => b.id === ui.buildSel) || list[0] || null; }
function eqBuilds(s, D) {
  const list = ui.builds || [];
  if (!list.length) return `<section class="pn card" style="flex:1"><div class="empty" style="flex-direction:column;gap:10px"><span class="va" style="font-size:20px;color:var(--soft)">Aún no has importado ninguna build</span><span style="font-size:14px;max-width:720px;text-align:center">En EDSY (Export › SLEF) o Coriolis (Export › SLEF) copia el texto, o copia un enlace de importación, y pulsa «Importar build». ED BUBBLE la compara con tu nave del mismo tipo y crea su lista de deseos. Se guarda hasta que la borres.</span><button type="button" class="tab on" data-bimport="1" title="${IMPORT_TIP}">Importar build</button></div></section>`;
  const sel = buildSel();
  const { items, pager } = bdPage('builds', list, 8);
  const buyN = (b) => (b.wish || []).filter((it) => (it.kind === 'buy' || it.kind === 'add') && !wishDone(s, b, it)).length;
  const engN = (b) => (b.wish || []).filter((it) => it.eng && it.eng.bp && it.kind !== 'remove' && !wishDone(s, b, it)).length;
  const rows = items.map((b) => {
    const pend = (b.wish || []).filter((it) => !wishDone(s, b, it)).length;
    const on = sel && b.id === sel.id;
    return `<button type="button" class="in plan-row ${on ? 'sel' : ''}" data-buildsel="${esc(b.id)}" style="display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:12px 14px">
      <span style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><span style="display:flex;flex-direction:column;min-width:0;text-align:left"><span class="va" style="font-size:20px">${esc(or(b.name, b.shipName))}</span><span class="eb dim" style="font-size:10px">${esc(b.shipName)} · ${esc(or(b.app, 'Importada'))} · ${fmtDate(b.at)}</span></span><span class="eb ${pend ? 'amber' : 'cyan'}">${pend ? `${nf(pend)} cambios` : 'Hecha'}</span></span>
      <span style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Por comprar', nf(buyN(b)), buyN(b) ? 'amber' : 'cyan')}${stat('Ingeniería', nf(engN(b)), engN(b) ? 'amber' : 'cyan')}${stat('Ingenieros', (() => { const r = routeFor(b); return r === 'loading' || r.error ? '…' : nf(r.stops.length); })())}</span></button>`;
  }).join('');
  let detail = '';
  if (sel) {
    const L = sel.modules || [];
    const { items: mods, pager: mp } = bdPage('bmods', gameSort(D, sel.ship, L, (m) => m.item), 20);
    let lastG = null;
    const modsHtml = mods.map((m) => { const g = groupTitle(D, sel.ship, m.slot, m.item); const h = g !== lastG ? groupHead(g) : ''; lastG = g; return h + modRow(D, m.slot, m, null); }).join('');
    const confirm = ui.buildDel === sel.id;
    detail = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="eb">${esc(sel.shipName)} · ${esc(or(sel.app, 'Importada'))}</span><span class="ti" style="font-size:24px">${esc(or(sel.name, sel.shipName))}</span>
        <span class="soft" style="font-size:13px">${sel.against ? `Comparada con tu ${esc(sel.shipName)}${sel.against.name ? ` «${esc(sel.against.name)}»` : ''}` : `No tienes una ${esc(sel.shipName)}: la lista de deseos es la build entera`}</span></span>
        <span style="display:flex;gap:6px">${confirm ? `<button type="button" class="tab small" data-bdel="${esc(sel.id)}" style="border-color:var(--red,#ff4b4b);color:var(--red,#ff4b4b)">Sí, borrar</button><button type="button" class="tab small" data-bdelno="1">No</button>` : `<button type="button" class="tab small" data-eqtab="wish">Lista de deseos</button><button type="button" class="tab small" data-bdelask="${esc(sel.id)}">Borrar</button>`}</span></div>
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Módulos de la build · ${nf(L.length)}</span>${mp}</div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px">${modsHtml}</div>
    </section>`;
  }
  return `<div style="flex:1;display:grid;grid-template-columns:minmax(0,0.8fr) minmax(0,1.2fr);gap:12px;min-height:0">
    <section class="pn card" style="min-height:0;overflow:hidden"><div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Builds guardadas</span>${pager}</div><div style="display:flex;flex-direction:column;gap:8px">${rows}</div>
      ${sel ? (() => {
        const pend = (sel.wish || []).filter((it) => !wishDone(s, sel, it));
        const cnt = EQ_GROUPS.map(([, t]) => [t, pend.filter((it) => groupTitle(D, sel.ship, it.slot, it.item || it.from) === t).length]);
        const total = pend.filter((it) => it.kind === 'buy' || it.kind === 'add').reduce((a, it) => a + ((D.modules[it.item] && D.modules[it.item].s && D.modules[it.item].s.cost) || 0), 0);
        return `<div class="in" style="display:flex;flex-direction:column;gap:6px;padding:12px 14px"><span class="eb">Lo que falta, en el orden del juego</span>${cnt.map(([t, n]) => `<span style="display:flex;justify-content:space-between;font-size:15px;${n ? '' : 'opacity:.45'}"><span>${esc(t)}</span><span class="num ${n ? 'amber' : 'cyan'}">${n ? nf(n) : '✓'}</span></span>`).join('')}<span style="display:flex;justify-content:space-between;border-top:1px solid var(--cyandim,currentColor);padding-top:6px"><span class="eb">Precio normal de lo que falta</span><span class="num">${total ? fmtCr(total) : '—'}</span></span></div>`;
      })() : ''}
      ${sel ? `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px"><button type="button" class="plot-btn" style="width:100%" data-eqtab="wish">Qué comprar</button><button type="button" class="nav-btn" style="width:100%" data-eqtab="route">Ruta de ingenieros</button></div>` : ''}
      <span class="note" style="margin-top:auto">Se guardan en tu equipo hasta que las borres. La comparación es con la última vez que el diario vio tu nave de ese tipo.</span></section>
    ${detail}</div>`;
}
/** Ruta de ingenieros de la build (se calcula en el proceso principal con tu nave, tus rangos y dónde estás; se vuelve a pedir si cambia algo). */
function routeFor(b) {
  const loc = ui.snap && ui.snap.state && ui.snap.state.location;
  const pend = (b.wish || []).filter((it) => !wishDone(ui.snap && ui.snap.state ? { fleet: ui.snap.state.fleet } : {}, b, it)).length;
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
    <span class="note" style="margin-top:auto">Se eligen los ingenieros que cubren toda la build con el recorrido más corto, empezando donde estás. Distancias en línea recta entre sistemas.</span></section>`;
  const mods = cur.mods.map((m) => `<div class="in eq-mod"><span class="eb dim" style="font-size:10px">${esc(slotName(m.slot))}</span><span class="va" style="font-size:15px">${esc(modLabel(D, m.item).text)}</span><span class="eb cyan" style="font-size:11px;line-height:1.4">${EI_NUT}${esc(engText(m.eng))}</span></div>`).join('');
  const right = `<section class="pn card" style="min-height:0;overflow:hidden">
    <span class="eb">Parada ${stops.indexOf(cur) + 1} de ${stops.length}</span><span class="ti " style="font-size:22px">${esc(cur.name)}</span>
    <span class="soft" style="font-size:14px">${esc(cur.site)} · ${esc(cur.system)}${cur.permit ? ' · necesita permiso' : ''}</span>
    ${cur.status === 'unlocked' ? '' : cur.status === 'rank' ? `<div class="in" style="padding:8px 12px;border-color:var(--amber);display:flex;flex-direction:column;gap:2px"><span class="eb amber">Tu rango con él es ${esc(cur.rank ?? '?')}</span><span style="font-size:13px">Para el grado que pide la build tienes que subirle la reputación antes (mejoras de módulos, entregas o datos).</span></div>` : `<div class="in" style="padding:8px 12px;border-color:var(--amber);display:flex;flex-direction:column;gap:2px"><span class="eb amber">Antes hay que desbloquearlo</span><span style="font-size:13px">${esc(cur.unlock || '')}</span></div>`}
    <span class="eb">Ingenierizar aquí · ${cur.mods.length}</span>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px">${mods}</div>
    <div style="display:flex;gap:8px;margin-top:auto"><button type="button" class="plot-btn" style="width:170px" data-trplot="1" data-sys="${esc(cur.system)}">Trazar ruta</button><button type="button" class="nav-btn" style="width:170px" data-copy="1" data-name="${esc(cur.system)}">Copiar sistema</button></div></section>`;
  return `<div style="flex:1;display:grid;grid-template-columns:minmax(0,0.9fr) minmax(0,1.1fr);gap:12px;min-height:0">${left}${right}</div>`;
}
const WISH_KIND = { buy: ['Cambiar', 'amber'], add: ['Montar', 'amber'], remove: ['Quitar', 'soft'], eng: ['Ingeniería', 'cyan'] };
function eqWish(s, D) {
  const list = ui.builds || [];
  if (!list.length) return eqBuilds(s, D);
  const sel = buildSel();
  const idx = list.indexOf(sel);
  const nav = `<div style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-buildstep="-1" ${idx <= 0 ? 'disabled' : ''}>‹</button><span style="display:flex;flex-direction:column;min-width:0;flex:1"><span class="va nowrap" style="font-size:16px">${esc(or(sel.name, sel.shipName))}</span><span class="eb dim nowrap" style="font-size:10px">${esc(sel.shipName)} · build ${idx + 1} de ${list.length}</span></span><button type="button" class="pg" data-buildstep="1" ${idx >= list.length - 1 ? 'disabled' : ''}>›</button></div>`;
  const wish = (sel.wish || []).map((it, i) => ({ ...it, i, done: wishDone(s, sel, it) }));
  const pend = wish.filter((x) => !x.done);
  const order = gameSort(D, sel.ship, wish, (x) => x.item || x.from); // en el orden del juego; lo ya hecho queda en su sitio, atenuado
  const { items, pager } = bdPage('wish', order, 11);
  const cur = order.find((x) => x.i === ui.wishSel) || order.find((x) => !x.done) || null;
  const total = pend.filter((x) => x.kind === 'buy' || x.kind === 'add').reduce((a, x) => a + ((D.modules[x.item] && D.modules[x.item].s && D.modules[x.item].s.cost) || 0), 0);
  let lastG = null;
  const rows = items.map((x) => {
    const g = groupTitle(D, sel.ship, x.slot, x.item || x.from); const gh = g !== lastG ? `<span class="eb cyan" style="padding:6px 2px 0;border-bottom:1px solid var(--cyandim,currentColor)">${esc(g)}</span>` : ''; lastG = g;
    const [kt, kc] = WISH_KIND[x.kind] || ['', ''];
    const to = x.item ? modLabel(D, x.item).text : 'Dejar vacía';
    const from = x.from ? modLabel(D, x.from).text : 'Vacía';
    return `<div style="display:flex;flex-direction:column;gap:4px">${gh}<button type="button" class="in plan-row ${cur && x.i === cur.i ? 'sel' : ''}" data-wishsel="${x.i}" style="grid-template-columns:minmax(0,1fr) 92px;${x.done ? 'opacity:.5' : ''}">
      <span style="display:flex;flex-direction:column;min-width:0;text-align:left"><span class="va" style="font-size:15px">${x.done ? '✓ ' : ''}${esc(x.kind === 'eng' ? to : to)}</span><span class="eb dim" style="font-size:10px;line-height:1.4">${esc(slotName(x.slot))} · ${x.kind === 'eng' ? `ahora: ${esc(x.fromEng ? engText(x.fromEng) : 'sin ingeniería')}` : `ahora: ${esc(from)}`}</span>${x.eng && x.eng.bp ? `<span class="eb cyan" style="font-size:11px;line-height:1.4">${EI_NUT.replace('class="ei ei-nut"', 'class="ei ei-nut" style="margin-right:4px"')}${esc(engText(x.eng))}</span>` : ''}</span>
      <span class="eb ${x.done ? 'cyan' : kc}" style="text-align:right">${x.done ? 'Hecho' : kt}</span></button></div>`;
  }).join('') || '<span class="soft" style="font-size:14px">Tu nave ya es igual que esta build.</span>';
  const left = `<section class="pn card" style="min-height:0;overflow:hidden">${nav}
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Pendientes', nf(pend.length), pend.length ? 'amber' : 'cyan')}${stat('Hechos', nf(wish.length - pend.length))}${stat('Precio normal', total ? fmtCr(total) : '—')}</div>
      ${(() => { const sh = ((ui.snap && ui.snap.view.live && ui.snap.view.live.wish) || {})[String(sel.ship || '').toLowerCase()] || []; return sh.length ? `<span class="nowrap cyan" style="font-size:13px" title="Astilleros que la vendían hace poco (EDDN)">${esc(sel.shipName)} a la venta: ${esc(sh[0].station || '—')} · ${esc(sh[0].system)}${sh[0].dist != null ? ` · ${nf(sh[0].dist, 1)} al` : ''} · ${liveAgo(sh[0].t)}</span>` : ''; })()}
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Lo que cambia</span>${pager}</div>
      <div style="display:flex;flex-direction:column;gap:4px">${rows}</div></section>`;
  return `<div style="flex:1;display:grid;grid-template-columns:minmax(0,0.9fr) minmax(0,1.1fr);gap:12px;min-height:0">${left}${wishBuy(s, D, sel, cur)}</div>`;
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
  if (!it) return box('<div class="empty">Elige un cambio de la lista.</div>');
  const to = it.item ? modLabel(D, it.item) : null;
  const head = `<span class="eb">${esc(slotName(it.slot))}</span><span class="ti" style="font-size:22px">${esc(to ? to.text : 'Dejar la ranura vacía')}</span>${to && to.sub ? `<span class="eb dim">${esc(to.sub)}</span>` : ''}`;
  if (it.kind === 'remove') return box(`${head}<span class="soft" style="font-size:15px">La build no lleva nada en esta ranura: puedes venderlo o guardarlo en el almacén de módulos.</span>`);
  const eng = it.eng && it.eng.bp ? `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:8px 12px"><span class="eb">Ingeniería de la build</span><span class="cyan">${esc(engText(it.eng))}</span>${it.kind === 'eng' && it.fromEng ? `<span class="eb dim" style="font-size:10px">Ahora: ${esc(engText(it.fromEng))}</span>` : ''}</div>` : '';
  if (it.kind === 'eng') return box(`${head}${eng}<span class="note">Ya tienes el módulo: solo falta la ingeniería. En Ingenieros puedes ver quién la hace y qué materiales pide.</span><button type="button" class="tab small" data-goto="ingenieros" style="align-self:flex-start">Ir a Ingenieros</button>`);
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
      <div style="display:flex;flex-direction:column;gap:4px">${items.map((x) => `<button type="button" class="in buyrow ${buyKey(x) === ui.buyPick ? 'on' : ''}" data-buypick="${esc(buyKey(x))}" style="display:grid;grid-template-columns:minmax(0,1fr) 120px 150px;gap:10px;align-items:center;padding:6px 12px;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer">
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

