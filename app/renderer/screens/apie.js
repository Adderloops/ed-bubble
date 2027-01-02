'use strict';

/* ---------- A pie ---------- */
// Nombres del juego en español (los mismos que core/odymods.js).
const SUIT_MODS = {
  suit_increasedmeleedamage: 'Daño cuerpo a cuerpo añadido',
  suit_adsmovementspeed: 'Movimiento de velocidad de Combate',
  suit_improvedarmourrating: 'Resistencia al daño',
  suit_improvedradar: 'Seguimiento Mejorado',
  suit_quieterfootsteps: 'Pasos Silenciosos',
  suit_increasedammoreserves: 'Capacidad de munición adicional',
  suit_backpackcapacity: 'Capacidad De Mochila Adicional',
  suit_improvedbatterycapacity: 'Mejora de capacidad de Batería',
  suit_increasedshieldregen: 'Regeneración de escudo rápida',
  suit_reducedtoolbatteryconsumption: 'Consumo De Batería Reducido',
  suit_improvedjumpassist: 'Mejora de asistencia de salto',
  suit_increasedo2capacity: 'Reservas de oxígeno aumentadas',
  suit_increasedsprintduration: 'Aumento de duración del sprint',
  suit_nightvision: 'Visión Nocturna',
  suit_improvedmeleedamage: 'Daño cuerpo a cuerpo añadido',
  suit_enhancedtracking: 'Seguimiento Mejorado',
  suit_increasedbatterycapacity: 'Mejora de capacidad de Batería',
};
const WEAPON_MODS = {
  weapon_headshotdamage: 'Daño a la cabeza',
  weapon_clipsize: 'Tamaño de cargador',
  weapon_backpackreloading: 'Recarga guardada',
  weapon_scope: 'Visor',
  weapon_suppression_pressurised: 'Silenciador',
  weapon_suppression_unpressurised: 'Enmascaramiento de Audio',
  weapon_handling: 'Manejo rápido',
  weapon_range: 'Mayor Alcance',
  weapon_reloadspeed: 'Velocidad de recarga',
  weapon_stability: 'Estabilidad',
  weapon_accuracy: 'Precisión desde la cadera mejorada',
  weapon_stowedreloading: 'Recarga guardada',
  weapon_audiomasking: 'Enmascaramiento de Audio',
};
const modName = (m) => SUIT_MODS[m] || WEAPON_MODS[m] || String(m).replace(/^(suit|weapon)_/, '').replace(/_/g, ' ');
const SLOT_NAME = { PrimaryWeapon1: 'Principal 1', PrimaryWeapon2: 'Principal 2', SecondaryWeapon: 'Secundaria' };
const gradePill = (g) => (g ? `<span class="grade g${g}">G${g}</span>` : '');
const fmtCrShort = (n) => (n == null ? '' : n >= 1e6 ? `${(n / 1e6).toLocaleString(numLoc(), { maximumFractionDigits: 3 })} M CR` : `${nf(n / 1e3, 0)} k CR`);
/** Línea de mejora al siguiente grado de un traje o arma. */
function upgradeLine(u, grade) {
  if (!grade) return '';
  if (!u) return grade >= 5 ? '<span class="eb dim" style="font-size:10px">Grado máximo</span>' : '';
  return `<span style="display:flex;flex-direction:column;gap:4px">
    <span class="eb ${u.ready ? 'cyan' : 'amber'}" style="font-size:10px">${u.ready ? `Listo para G${u.to}` : `Para G${u.to} faltan ${u.missing}`}${u.credits ? ` · ${fmtCrShort(u.credits)}` : ''}</span>
    <span style="display:flex;flex-wrap:wrap;gap:4px">${u.materials.map((m) => `<span class="upm ${m.ok ? 'ok' : ''}" title="${esc(m.name)}: tienes ${m.have}, hacen falta ${m.need}">${esc(m.name)} <b>${m.have}/${m.need}</b></span>`).join('')}</span>
  </span>`;
}
const LOCK_TABS = [['items', 'Bienes'], ['components', 'Componentes'], ['data', 'Datos'], ['consumables', 'Consumibles']];

const slotPill = (m) => (m ? `<span class="eb ${m.free ? 'cyan' : 'dim'}" style="font-size:10px" title="Ranuras para mejoras de ingeniero: una por grado a partir de G2">${m.used}/${m.slots} ranuras</span>` : '');
const ACCESS = { yes: ['cyan', 'Con acceso'], known: ['amber', 'Conocido, sin acceso'], no: ['dim', 'Sin desbloquear'] };
const MOD_PAGE = 7;
/** Mejoras de ingeniero para la pieza elegida del equipo (traje o arma). */
function modsPanel(l, mods) {
  const target = ui.modTarget === 'suit' ? 'suit' : l.weapons.find((w) => String(w.id) === String(ui.modTarget)) ? ui.modTarget : 'suit';
  const piece = target === 'suit' ? l.suit : l.weapons.find((w) => String(w.id) === String(target));
  const m = mods ? (target === 'suit' ? mods.suit : mods.weapons[piece.id]) : null;
  const picks = `<div style="display:flex;gap:6px;flex-wrap:wrap">${[['suit', 'Traje'], ...l.weapons.map((w) => [w.id, SLOT_NAME[w.slot] || w.name])].map(([k, t]) => `<button type="button" class="tab small ${String(k) === String(target) ? 'on' : ''}" data-modtarget="${esc(k)}">${esc(t)}</button>`).join('')}</div>`;
  if (!m) return `${picks}<div class="empty">Sin datos de este equipo.</div>`;
  const TYPE = { kinetic: 'cinética', laser: 'láser', plasma: 'plasma' };
  const slotsLine = !m.slots ? `<span class="eb amber">En G1 no tiene ranuras: súbelo a G2 para montar la primera mejora</span>`
    : !m.free ? `<span class="eb amber">Las ${m.slots} ranuras están ocupadas${m.slots < 4 ? `: sube a G${m.slots + 2} para otra mejora` : ''}</span>`
    : `<span class="eb cyan">${m.free} ranura${m.free > 1 ? 's' : ''} libre${m.free > 1 ? 's' : ''} de ${m.slots}${m.type ? ` · arma ${TYPE[m.type]}` : ''}</span>`;
  const open = ui.modOpen && m.list.find((x) => x.id === ui.modOpen);
  if (open) {
    return `${picks}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:18px">${esc(open.name)}</span><span class="eb dim" style="font-size:10px">${esc(open.en)}</span></span><button type="button" class="tab small" data-modopen="">‹ Volver</button></div>
      <span class="eb ${open.installed ? 'dim' : open.ready ? 'cyan' : 'amber'}">${open.installed ? 'Ya la lleva' : open.ready ? 'Tienes todos los materiales' : `Faltan ${open.missing}`}</span>
      <span style="display:flex;flex-wrap:wrap;gap:4px">${open.materials.map((x) => `<span class="upm ${x.ok ? 'ok' : ''}">${esc(x.name)} <b>${x.have}/${x.need}</b></span>`).join('')}</span>
      <span class="eb dim" style="margin-top:4px">Ingenieros que la montan</span>
      <div style="display:flex;flex-direction:column;gap:4px">${open.engineers.map((e) => `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:7px 12px">
        <span style="display:flex;justify-content:space-between;gap:8px"><span class="va nowrap">${esc(e.name)}</span><span class="eb ${ACCESS[e.access][0]}" style="font-size:10px">${ACCESS[e.access][1]}</span></span>
        <span class="soft nowrap" style="font-size:12px">${esc(e.site)} · ${esc(e.system)}${e.colonia ? ' · Colonia' : ''}</span>
        ${e.access !== 'yes' && e.unlock ? `<span class="soft" style="font-size:12px">${esc(e.unlock)}</span>` : ''}
      </div>`).join('')}</div>`;
  }
  const avail = m.list.filter((x) => !x.installed);
  const _pg_mod = fitN('mod', MOD_PAGE); const pages = Math.max(1, Math.ceil(avail.length / _pg_mod));
  ui.modPage = Math.min(ui.modPage, pages - 1);
  const rows = avail.slice(ui.modPage * _pg_mod, (ui.modPage + 1) * _pg_mod).map((x) => {
    const eng = x.engineers.find((e) => e.access === 'yes');
    const state = x.installed ? ['dim', 'Montada'] : x.ready ? ['cyan', 'Listo'] : ['amber', `Faltan ${x.missing}`];
    return `<button type="button" class="in modrow" data-modopen="${esc(x.id)}" style="display:flex;flex-direction:column;gap:2px;padding:7px 12px;text-align:left">
      <span style="display:flex;justify-content:space-between;gap:8px;width:100%"><span class="va nowrap">${esc(x.name)}</span><span class="eb ${state[0]}" style="font-size:10px">${state[1]}</span></span>
      <span class="soft nowrap" style="font-size:12px">${eng ? `${esc(eng.name)} · ${esc(eng.system)}` : 'Ningún ingeniero con acceso'}</span>
    </button>`;
  }).join('') || '<div class="empty">Ya lleva todas las mejoras posibles</div>';
  return `${picks}${slotsLine}<div style="display:flex;flex-direction:column;gap:4px">${rows}</div>
    <span style="display:flex;justify-content:space-between;align-items:center;margin-top:auto"><span class="eb dim" style="font-size:10px">Toca una mejora para ver materiales e ingenieros</span>${pager2('mod', ui.modPage, pages)}</span>`;
}

function screenApie(s, v) {
  const st = s.status; const fl = st.flags || {};
  const onFoot = fl.isOnFoot;
  const pct = (x) => (x == null || x === '' ? '—' : `${nf(Number(x) * 100, 0)} %`);
  const tempC = st.temperature != null && st.temperature !== '' ? `${nf(Number(st.temperature) - 273.15, 0)} °C` : '—';
  const low = (x) => x != null && x !== '' && Number(x) < 0.25;
  const left = `
    <section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;gap:10px"><span class="ti" style="font-size:16px">Estado</span><span class="eb ${onFoot ? 'cyan' : 'dim'}">${onFoot ? 'A pie' : 'En la nave'}</span></div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
        ${stat('Oxígeno', pct(st.oxygen), low(st.oxygen) ? 'red' : '')}${stat('Salud', pct(st.health), low(st.health) ? 'red' : '')}
        ${stat('Temperatura', tempC)}${stat('Gravedad', fmtGravity(s))}
      </div>
      ${onFoot ? `<span class="eb dim nowrap">${esc(clean(st.bodyName) || '')}${st.latitude != null ? ` · ${nf(st.latitude, 4)}, ${nf(st.longitude, 4)}` : ''}</span>` : ''}
      ${v.surfaceNav ? compassBlock(s, v.surfaceNav) : `<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:17px;color:var(--soft)">Sin destino</span><span style="font-size:14px">Fija unas coordenadas en Órbita planetaria y aquí verás la brújula.</span></div>`}
    </section>`;

  const of = s.onfoot || {};
  const l = of.loadout != null ? of.loadouts[of.loadout] : null;
  let eq;
  if (!l) eq = '<div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin equipo conocido</span><span style="font-size:14px">Aparece al elegir un equipo en el casillero o al bajar de la nave.</span></div>';
  else {
    eq = `
      <span class="eb dim">Equipo · ${esc(l.name || '—')}</span>
      <div class="in modpick ${ui.lockSrc === 'mods' && ui.modTarget === 'suit' ? 'sel' : ''}" data-modtarget="suit" style="display:flex;flex-direction:column;gap:6px;padding:10px 12px">
        <span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="va" style="font-size:20px">${esc(l.suit.name)}</span><span style="display:flex;gap:6px;align-items:center">${slotPill(v.mods && v.mods.suit)}${gradePill(l.suit.grade)}</span></span>
        <span style="display:flex;flex-wrap:wrap;gap:5px">${l.suit.mods.map((m) => `<span class="chip">${esc(modName(m))}</span>`).join('') || '<span class="soft" style="font-size:13px">Sin mejoras</span>'}</span>
        ${upgradeLine(v.upgrades && v.upgrades.suit, l.suit.grade)}
      </div>
      ${l.weapons.map((w) => `<div class="in modpick ${ui.lockSrc === 'mods' && String(ui.modTarget) === String(w.id) ? 'sel' : ''}" data-modtarget="${esc(w.id)}" style="display:flex;flex-direction:column;gap:6px;padding:10px 12px">
        <span style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:17px">${esc(w.name)}</span><span class="eb dim" style="font-size:10px">${esc(SLOT_NAME[w.slot] || w.slot || '')}</span></span><span style="display:flex;gap:6px;align-items:center">${slotPill(v.mods && v.mods.weapons[w.id])}${gradePill(w.grade)}</span></span>
        <span style="display:flex;flex-wrap:wrap;gap:5px">${w.mods.map((m) => `<span class="chip">${esc(modName(m))}</span>`).join('') || '<span class="soft" style="font-size:13px">Sin mejoras</span>'}</span>
        ${upgradeLine(v.upgrades && v.upgrades.weapons[w.id], w.grade)}
      </div>`).join('')}`;
  }
  const others = Object.values(of.loadouts || {}).filter((x) => x !== l);
  const eqCard = `<section class="pn card" style="min-height:0;overflow:hidden">
      <span class="ti" style="font-size:16px">Equipo actual</span>${eq}
      ${others.length ? `<span class="eb dim" style="margin-top:auto">Otros equipos: ${others.slice(0, 4).map((x) => `${esc(x.name)} (${esc(x.suit.name)} G${x.suit.grade || '?'})`).join(' · ')}</span>` : ''}
    </section>`;

  // Taquilla o mochila
  const src = ui.lockSrc === 'backpack' && of.backpack ? of.backpack : of.locker;
  let lock;
  if (!src) lock = '<div class="empty">El juego aún no ha guardado tu taquilla (ShipLocker.json).</div>';
  else {
    const list = src[ui.lockTab] || [];
    const per = fitN('lock', 10); const pages = Math.max(1, Math.ceil(list.length / per));
    ui.lockPage = Math.min(ui.lockPage, pages - 1);
    lock = `
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">${LOCK_TABS.map(([k, t]) => `<button type="button" class="tab small ${ui.lockTab === k ? 'on' : ''}" data-locktab="${k}" style="white-space:nowrap;min-width:0" title="${(src[k] || []).reduce((a, x) => a + x.count, 0)} en total">${t}</button>`).join('')}</div>
      <span class="eb dim">${nf(list.reduce((a, x) => a + x.count, 0))} en total · ${list.length} tipos</span>
      <div style="display:flex;flex-direction:column;gap:4px">${list.slice(ui.lockPage * per, (ui.lockPage + 1) * per).map((x) => `<div class="in" style="display:flex;justify-content:space-between;gap:10px;padding:7px 12px"><span class="va nowrap">${esc(x.name)}${x.mission ? ' <span class="eb amber" style="font-size:10px">misión</span>' : ''}</span><span class="num">${nf(x.count)}</span></div>`).join('') || '<div class="empty">Vacío</div>'}</div>
      <span style="display:flex;justify-content:flex-end;margin-top:auto">${pager2('lock', ui.lockPage, pages)}</span>`;
  }
  const hasPack = of.backpack && ['items', 'components', 'data', 'consumables'].some((k) => (of.backpack[k] || []).length);
  const showMods = ui.lockSrc === 'mods' && l;
  const title = showMods ? 'Mejoras de ingeniero' : ui.lockSrc === 'backpack' && hasPack ? 'Mochila' : 'Taquilla de la nave';
  const lockCard = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="ti nowrap" style="font-size:16px">${title}</span>
        <span style="display:flex;gap:6px"><button type="button" class="tab small ${!showMods && ui.lockSrc !== 'backpack' ? 'on' : ''}" data-locksrc="locker">Taquilla</button>${hasPack ? `<button type="button" class="tab small ${!showMods && ui.lockSrc === 'backpack' ? 'on' : ''}" data-locksrc="backpack">Mochila</button>` : ''}${l ? `<button type="button" class="tab small ${showMods ? 'on' : ''}" data-locksrc="mods">Mejoras</button>` : ''}</span></div>
      ${showMods ? modsPanel(l, v.mods) : lock}
    </section>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);gap:12px;min-height:0;height:100%">${left}${eqCard}${lockCard}</div>`;
}
