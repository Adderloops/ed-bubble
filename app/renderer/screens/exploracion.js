'use strict';


/* ---------- Exploración: sistema actual, datos sin vender y ruta de neutrones ---------- */
const STAR_CODES = { O: 'Estrella O (azul)', B: 'Estrella B (azul-blanca)', A: 'Estrella A (blanca)', F: 'Estrella F (blanca-amarilla)', G: 'Estrella G (amarilla)', K: 'Estrella K (naranja)', M: 'Estrella M (roja)',
  L: 'Enana marrón L', T: 'Enana marrón T', Y: 'Enana marrón Y', TTS: 'Estrella T Tauri', AeBe: 'Estrella Herbig Ae/Be', N: 'Estrella de neutrones', H: 'Agujero negro', SupermassiveBlackHole: 'Agujero negro supermasivo',
  C: 'Estrella de carbono', CN: 'Estrella de carbono', CJ: 'Estrella de carbono', MS: 'Estrella MS', S: 'Estrella S' };
function starLabel(t) {
  const s = String(t || '');
  if (!s) return 'Estrella';
  if (STAR_CODES[s]) return STAR_CODES[s];
  if (/^D/.test(s) || /white dwarf/i.test(s)) return 'Enana blanca';
  if (/^W/.test(s) || /wolf-rayet/i.test(s)) return 'Estrella Wolf-Rayet';
  if (/neutron/i.test(s)) return 'Estrella de neutrones';
  if (/supermassive/i.test(s)) return 'Agujero negro supermasivo';
  if (/black hole/i.test(s)) return 'Agujero negro';
  if (/t tauri/i.test(s)) return 'Estrella T Tauri';
  if (/herbig/i.test(s)) return 'Estrella Herbig Ae/Be';
  const m = /^([OBAFGKMLTY]) \(/.exec(s);
  if (m) return STAR_CODES[m[1]];
  return s.replace(/ Star$/, '');
}
const shortBodyName = (name, system) => { const n = String(name || ''); const sys = String(system || ''); if (sys && n.toLowerCase() === sys.toLowerCase()) return 'Estrella principal'; return sys && n.toLowerCase().startsWith(sys.toLowerCase() + ' ') ? n.slice(sys.length + 1) : n; };
const X_BODY_PAGE = 10;
const fmtWhen = (iso) => (iso ? `${String(iso).slice(8, 10)}/${String(iso).slice(5, 7)} ${String(iso).slice(11, 16)}` : '—');

/** Datos de exploración (cuerpos del sistema y datos sin vender), ahora dentro de Navegación › Exploración. */
function exploTab(s, v) {
  const X = v.exploration;
  const sys = X.system;
  const sysName = clean(sys.name || s.location.system) || '—';
  // cuerpos
  const VM = valMin(ui.prefs); const VT = valTargets(X, VM); const isT = new Set(VT.list.map((b) => b.id)); // planetas valiosos: los que superan el valor que escribe el comandante
  const tabs = [['all', 'Todos', X.bodies.length], ['interest', 'De interés', X.bodies.filter((b) => b.interest || b.bio).length], ['todo', 'Sin escanear', X.bodies.filter((b) => !b.scanned).length], ['obj', '★ Objetivo', VT.list.length]];
  const tab = tabs.some(([k]) => k === ui.xTab) ? ui.xTab : 'all';
  const list = tab === 'obj' ? X.bodies.filter((b) => isT.has(b.id)) : tab === 'interest' ? X.bodies.filter((b) => b.interest || b.bio).sort((a, b) => (b.valueMapped || b.value || 0) - (a.valueMapped || a.value || 0)) : tab === 'todo' ? X.bodies.filter((b) => !b.scanned) : X.bodies;
  const _pg_xbody = fitN('xbody', X_BODY_PAGE); const pages = Math.max(1, Math.ceil(list.length / _pg_xbody));
  ui.xBodyPage = Math.min(ui.xBodyPage || 0, pages - 1);
  const spChip = { ok: '<span class="eb dim">En Spansh</span>', missing: '<span class="eb amber">Nadie lo ha subido a Spansh</span>', error: '<span class="eb red">Spansh no responde</span>', pending: '' }[X.spansh] || '';
  const badge = (txt, cls) => `<span class="eb ${cls || 'dim'}" style="font-size:9px">${txt}</span>`;
  const rows = list.slice(ui.xBodyPage * _pg_xbody, (ui.xBodyPage + 1) * _pg_xbody).map((b) => {
    const type = b.kind === 'star' ? starLabel(b.starType) : b.kind === 'planet' ? tr(b.cls) : 'Cuerpo';
    const tags = [
      b.scanned ? (b.first ? badge('Primer descubrimiento', 'cyan') : b.wasDiscovered ? badge('Ya descubierto') : '') : badge('Sin escanear', 'amber'),
      b.kind === 'planet' ? (b.mapped ? badge(b.firstMapped ? 'Primero en cartografiar' : 'Cartografiado', 'cyan') : b.interest ? badge('Cartografiar', 'amber') : '') : '',
      b.terra ? badge('Terraformable', 'cyan') : '',
      b.bio ? badge(`Bio ${b.bio}`, 'cyan') : '', b.geo ? badge(`Geo ${b.geo}`) : '',
      b.landable ? badge('Aterrizable') : '',
    ].join('');
    const val = b.scanned ? `<span class="num ${b.interest ? 'cyan' : ''}" style="font-size:16px">${fmtCr(b.value)}</span>` : `<span class="num soft" style="font-size:15px" title="Valor si lo escaneas tú (sin primer descubrimiento)">~${fmtCr(b.valueScan)}</span>`;
    const more = b.kind === 'planet' && !b.mapped && b.valueMapped ? `<span class="soft" style="font-size:11px">${fmtCr(b.valueMapped)} cartografiado</span>` : '';
    const hit = isT.has(b.id); const dim = VM > 0 && !hit && tab === 'all';
    return `<div class="in" style="${hit ? 'border-color:var(--amber);box-shadow:inset 3px 0 0 var(--amber);background:rgba(255,176,46,.07);' : dim ? 'opacity:.55;' : ''}display:grid;grid-template-columns:minmax(0,1.1fr) 90px minmax(0,1.4fr) 150px;gap:10px;align-items:center;padding:6px 12px;min-height:52px">
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:16px">${hit ? `<span class="amber">★</span> ` : ''}${esc(shortBodyName(b.name, sysName))}</span><span class="soft nowrap" style="font-size:12px">${esc(type)}</span></span>
      <span class="num soft" style="font-size:14px;text-align:right">${b.distLs != null ? `${nf(b.distLs)} ls` : '—'}</span>
      <span style="display:flex;flex-wrap:wrap;gap:4px">${tags}</span>
      <span style="display:flex;flex-direction:column;align-items:flex-end">${val}${more}</span>
    </div>`;
  }).join('') || `<div class="empty">${tab === 'todo' ? 'Has escaneado todos los cuerpos que se conocen.' : tab === 'obj' ? (X.spansh === 'ok' || sys.honked || X.bodies.length ? 'Ningún planeta de este sistema supera ese valor.' : 'Haz el escaneo FSS: aquí saldrán los planetas que superen ese valor.') : tab === 'interest' ? 'Ningún cuerpo de mucho valor ni con señales biológicas.' : X.spansh === 'pending' ? 'Buscando el sistema en Spansh…' : 'Escanea el sistema con el FSS para ver sus cuerpos.'}</div>`;
  const found = sys.total != null ? `${nf(sys.found)} / ${nf(sys.total)}` : sys.scanned ? nf(sys.scanned) : '—';
  const left = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="ti nowrap" style="font-size:20px">${esc(sysName)}</span><span style="display:flex;gap:6px">${sys.allFound ? '<span class="eb cyan">Sistema completo</span>' : ''}${spChip}</span></div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Cuerpos escaneados', found, sys.allFound ? 'cyan' : '')}${stat('Valor escaneado', sys.value ? fmtCr(sys.value) : '—')}${stat('Por cartografiar', nf(sys.mapLeft), sys.mapLeft ? 'amber' : '')}${stat('Ganas cartografiando', sys.mapGain ? `+${fmtCr(sys.mapGain)}` : '—', sys.mapGain ? 'cyan' : '')}${stat('Otras señales', sys.nonBodyCount != null ? nf(sys.nonBodyCount) : '—')}</div>
    ${!sys.honked && X.spansh !== 'ok' ? '<span class="eb amber" style="white-space:normal">Haz el escaneo de descubrimiento (claxon del FSS) para saber cuántos cuerpos hay</span>' : ''}
    <div class="in" style="display:flex;align-items:center;gap:10px;padding:8px 12px;border-color:var(--amber)"><span class="eb amber nowrap" style="font-size:12px">★ Objetivo</span><span class="soft nowrap" style="font-size:13px">Planetas de más de</span><input type="text" id="val-min" inputmode="numeric" autocomplete="off" value="${nf(VM)}" title="Escribe el valor mínimo y pulsa Intro" style="width:130px;font-size:20px;text-align:right;padding:3px 10px;background:var(--bg0,#050b14);border:1px solid var(--amber);color:var(--amber);font-family:var(--num-font,inherit);font-weight:700"><span class="soft nowrap" style="font-size:13px">CR cartografiado</span><span style="flex:1"></span><span class="soft nowrap" style="font-size:12px">Escribe el valor</span></div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;gap:6px">${tabs.map(([k, t, n]) => `<button type="button" class="tab small nowrap ${tab === k ? 'on' : ''}" style="white-space:nowrap;padding:3px 4px${k === 'obj' ? ';color:var(--amber)' : ''}" data-xtab="${k}">${t} · ${n}</button>`).join('')}</span>${pager2('xbody', ui.xBodyPage, pages)}</div>
    <div style="display:flex;flex-direction:column;gap:5px">${rows}</div>
    <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Valores estimados con la fórmula de la comunidad (primer descubrimiento ×2,6; cartografiar con las sondas objetivo, +25 %). «De interés»: vale más de 300.000 CR cartografiado o tiene señales biológicas. Los cuerpos sin escanear salen de Spansh.</span>
  `;

  // datos sin vender
  const U = X.unsold;
  const cPer = fitN('xcarto', 6); const cpages = Math.max(1, Math.ceil(U.carto.systems.length / cPer)); ui.xCartoPage = Math.min(ui.xCartoPage || 0, cpages - 1);
  const bPer = fitN('xbio', 4); const bpages = Math.max(1, Math.ceil(U.bio.list.length / bPer)); ui.xBioPage = Math.min(ui.xBioPage || 0, bpages - 1);
  const cartoRows = U.carto.systems.slice(ui.xCartoPage * cPer, ui.xCartoPage * cPer + cPer).map((x) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:14px">${esc(x.name || '—')}</span><span class="soft" style="font-size:11px">${nf(x.bodies)} cuerpos${x.first ? ` · ${nf(x.first)} primeros` : ''}${x.mapped ? ` · ${nf(x.mapped)} cartografiados` : ''}</span></span><span class="num" style="font-size:14px">${fmtCr(x.value)}</span></div>`).join('') || '<span class="soft" style="font-size:13px">Nada pendiente de vender.</span>';
  const bioRows = U.bio.list.slice(ui.xBioPage * bPer, ui.xBioPage * bPer + bPer).map((x) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:14px">${esc(x.name)}</span><span class="soft nowrap" style="font-size:11px">${esc([x.variant, x.bodyName || x.systemName].filter(Boolean).join(' · '))}</span></span><span class="num ${x.value ? '' : 'soft'}" style="font-size:14px" title="${x.value ? 'Valor base; si eres el primero en ese cuerpo, el juego paga hasta 5 veces más' : 'Aún no sé su valor: sale al venderla o si Spansh la conoce'}">${x.value ? fmtCr(x.value) : t('¿?')}</span></div>`).join('') || '<span class="soft" style="font-size:13px">Ninguna muestra pendiente de vender.</span>';
  const ls = X.lastSale;
  const mid = `
    <span class="ti" style="font-size:16px">Datos sin vender</span>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Cartografía', fmtCr(U.carto.value), U.carto.value ? 'cyan' : '')}${stat('Exobiología', U.bio.list.length ? fmtCr(U.bio.value) + (U.bio.unknown ? ' +' + t('¿?') : '') : '—', U.bio.value ? 'cyan' : '')}</div>
    <span class="soft" style="font-size:12px">${U.since ? `Desde el ${fmtWhen(U.since)} UTC` : 'Sin datos pendientes'}${ls ? ` · última venta: ${ls.kind === 'bio' ? 'exobiología' : 'cartografía'}${ls.total != null ? ` por ${fmtCr(ls.total)}` : ''} (${fmtWhen(ls.at)})` : ''}</span>
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb nowrap">Cartografía · ${nf(U.carto.systems.length)} sistemas</span>${pager2('xcarto', ui.xCartoPage, cpages)}</div>
    <div style="display:flex;flex-direction:column;gap:4px">${cartoRows}</div>
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Exobiología · ${nf(U.bio.list.length)} muestras</span>${pager2('xbio', ui.xBioPage, bpages)}</div>
    <div style="display:flex;flex-direction:column;gap:4px">${bioRows}</div>
    <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Estimación con tus diarios de los últimos 45 días. Si mueres, se pierde todo lo que no hayas vendido.</span>
  `;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:16px;min-height:0;flex:1"><div style="display:flex;flex-direction:column;gap:8px;min-height:0;min-width:0">${left}</div><div style="display:flex;flex-direction:column;gap:8px;min-height:0;min-width:0">${mid}</div></div>`;
}


/* ---------- Rutas de Spansh: formulario (Neutron Plotter y Galaxy Plotter) ---------- */
const SP_ALGS = [
  ['beam', 'Beam', 'Explora muchas rutas a la vez y se queda con las más prometedoras. Suele dar las mejores y más rápido.'],
  ['fuel', 'Fuel', 'Busca la ruta que gasta menos combustible.'],
  ['fuel_jumps', 'Fuel jumps', 'Reduce el combustible y los saltos a la vez.'],
  ['guided', 'Guided', 'Sigue la línea recta hacia el destino.'],
  ['optimistic', 'Optimistic', 'Supone el mejor caso en cada salto: rápido, pero puede no encontrar ruta.'],
  ['pessimistic', 'Pessimistic', 'Supone el peor caso en cada salto: más seguro, pero más lento.'],
];
const SP_CHECKS = [
  ['superAlready', 'Ya supercargado', 'Sales ya con el FSD sobrecargado (acabas de pasar por una estrella de neutrones).'],
  ['useSuper', 'Usar supercarga', 'Usa estrellas de neutrones para sobrecargar el FSD.'],
  ['injAlways', 'Inyecciones FSD siempre', 'Sintetiza un impulso cada vez que no hay estrella de neutrones.'],
  ['injReq', 'Inyecciones FSD solo si hace falta', 'Sintetiza con moderación cuando no hay estrella de neutrones.'],
  ['exSec', 'Excluir estrellas secundarias', 'Solo repostar y supercargar en la estrella principal del sistema.'],
  ['refuel', 'Repostar en cada scoopable', 'Para a repostar en toda estrella recogible del camino.'],
];
function spState() {
  if (!ui.sp) ui.sp = { mode: 'neutron', from: '', vias: [], to: '', oc: null, range: null, cargo: null, reserve: '0', time: '60', alg: 'beam', chk: { superAlready: false, useSuper: true, injAlways: false, injReq: false, exSec: false, refuel: true }, info: null };
  return ui.sp;
}
function spanshForm(s, hasRoute, fixedDest) {
  const P = spState();
  const key = `${s.ship.type}|${s.ship.name}|${s.ship.maxJumpRange}|${s.ship.fsdSize}`;
  if (P.infoKey !== key && !P.infoBusy) { P.infoBusy = true; window.edbubble.spanshShip().then((r) => { P.info = r; P.infoKey = key; P.infoBusy = false; render(); }).catch(() => { P.infoBusy = false; }); }
  const I = P.info || {};
  const busy = !!(ui.nr && ui.nr.busy);
  const galaxy = P.mode === 'galaxy';
  const dest = fixedDest || (ui.nrDest || '').trim();
  const fld = (label, inner) => `<div style="display:flex;flex-direction:column;gap:4px;min-width:0"><span class="soft" style="font-size:12px">${label}</span>${inner}</div>`;
  const inp = (id, val, ph, extra = '') => `<input id="${id}" class="search" type="text" spellcheck="false" autocomplete="off" placeholder="${esc(ph)}" value="${esc(val)}" ${extra}>`;
  const sug = (ui.nrSug || []).slice(0, 5).map((r) => `<button type="button" class="pick" data-nrpick="${esc(r.name)}"><span>${esc(r.name)}</span></button>`).join('');
  const vias = galaxy ? '' : P.vias.map((v, i) => `<div style="display:flex;gap:8px;align-items:center"><span class="soft nowrap" style="width:48px">Vía ${i + 1}</span>${inp(`sp-via-${i}`, v, 'Sistema intermedio…')}<button type="button" class="tab small" data-sp="viadel:${i}">Quitar</button></div>`).join('');
  const range = P.range != null ? P.range : (I.range != null ? String(Math.round(I.range * 100) / 100) : '');
  const oc = P.oc != null ? P.oc : !!I.mk2;
  const radio = (on, label, k) => `<button type="button" class="tab ${on ? 'on' : ''}" data-sp="${k}" style="flex:1">${label}</button>`;
  let opts;
  if (!galaxy) {
    opts = `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
        ${fld('Alcance de salto (al) · de tu nave, editable', inp('sp-range', range, 'Alcance', 'inputmode="decimal"'))}
        ${fld('Supercarga', `<div style="display:flex;gap:8px">${radio(!oc, 'Normal (×4)', 'oc:0')}${radio(oc, 'Overcharge (×6)', 'oc:1')}</div>`)}
      </div>
      <span class="soft" style="font-size:12px">Overcharge solo si llevas un FSD con supercargador «Overcharge Booster»${I.mk2 ? ' (lo he detectado en tu nave).' : '.'}</span>`;
  } else {
    const cargo = P.cargo != null ? P.cargo : (I.cargo != null ? String(I.cargo) : '0');
    const checks = SP_CHECKS.map(([k, t, d]) => `<button type="button" class="in" data-sp="chk:${k}" style="display:flex;gap:10px;align-items:flex-start;text-align:left;padding:6px 10px;${P.chk[k] ? 'border-color:var(--cyan)' : ''}"><span class="va" style="width:20px;flex:none;color:var(--cyan)">${P.chk[k] ? '✓' : '○'}</span><span style="display:flex;flex-direction:column"><span class="va" style="font-size:14px">${t}</span><span class="soft" style="font-size:11.5px">${d}</span></span></button>`).join('');
    const alg = SP_ALGS.find((a) => a[0] === P.alg) || SP_ALGS[0];
    opts = `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
        ${fld('Carga (t) · de tu nave', inp('sp-cargo', cargo, '0', 'inputmode="decimal"'))}
        ${fld('Combustible de reserva (t)', inp('sp-reserve', P.reserve, '0', 'inputmode="decimal"'))}
        ${fld('Tiempo máximo (s)', inp('sp-time', P.time, '60', 'inputmode="numeric"'))}
      </div>
      <div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px"><span class="soft" style="font-size:12.5px">${I.fsd ? `FSD ${esc(I.fsd)} · leído del equipo de tu nave (con ingeniería)` : `<span class="red">${esc(I.fsdError || 'Esperando el equipo de tu nave…')}</span>`}</span><button type="button" class="tab small" data-sp="slef" title="Copia el SLEF de tu nave por si quieres pegarlo en la web de Spansh">Copiar SLEF</button></div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">${checks}</div>
      <div style="display:grid;grid-template-columns:200px minmax(0,1fr);gap:8px;align-items:end">
        ${fld('Algoritmo', `<select id="sp-alg" class="skin-select" style="height:40px;font-size:15px">${SP_ALGS.map(([k, n]) => `<option value="${k}" ${k === P.alg ? 'selected' : ''}>${n}</option>`).join('')}</select>`)}
        <span class="soft" style="font-size:12px;line-height:1.35">${esc(alg[1])}: ${esc(alg[2])}</span>
      </div>`;
  }
  const msg = P.msg ? `<span class="eb cyan">${esc(P.msg)}</span>` : ui.nr && ui.nr.error ? `<span class="eb red">${esc(ui.nr.error)}</span>` : busy ? `<span class="eb cyan">Calculando la ruta en Spansh… ${galaxy ? 'el Galaxy Plotter puede tardar hasta un par de minutos' : ''}</span>` : !dest ? '<span class="eb dim">Escribe el sistema de destino para calcular la ruta.</span>' : '';
  return `
    ${hasRoute ? '<button type="button" class="tab" data-sp="back" style="align-self:flex-start">← Volver a la ruta actual</button>' : ''}
    <div style="display:flex;gap:8px;align-items:center">
      <span class="eb">Tipo de ruta</span>
      <button type="button" class="tab ${!galaxy ? 'on' : ''}" data-sp="mode:neutron">Neutron Plotter</button>
      <button type="button" class="tab ${galaxy ? 'on' : ''}" data-sp="mode:galaxy">Galaxy Plotter</button>
      <span class="soft" style="margin-left:auto;font-size:13px">Nave: <b class="va">${esc(I.ship || s.ship.typeLocalised || s.ship.type || '—')}${I.name ? ` · «${esc(I.name)}»` : ''}</b></span>
    </div>
    <span class="soft" style="font-size:12.5px;line-height:1.35">${galaxy ? 'Ruta exacta con combustible, repostajes, supercargas e inyecciones, según el equipo real de tu nave.' : 'Ruta por estrellas de neutrones: al cruzar su chorro, el FSD se sobrecarga y salta mucho más lejos.'}</span>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
      ${fld('Origen · vacío = tu sistema actual' + (s.location.system ? ` (${esc(clean(s.location.system))})` : ''), inp('sp-from', P.from, clean(s.location.system) || 'Sistema de origen…'))}
      ${fixedDest ? fld('Destino · este sistema', `<div class="in" style="display:flex;justify-content:space-between;align-items:center;height:42px;padding:0 12px"><span class="va" style="font-size:16px">${esc(fixedDest)}</span><span class="eb cyan">fijo</span></div>`) : fld('Destino', inp('nr-dest', ui.nrDest || '', 'Sistema de destino…'))}
    </div>
    ${sug && !fixedDest ? `<div style="display:flex;flex-direction:column;gap:4px">${sug}</div>` : ''}
    <div style="display:grid;grid-template-columns:repeat(${galaxy || fixedDest ? 1 : 2},minmax(0,1fr));gap:8px">${galaxy ? '' : '<button type="button" class="tab" data-sp="viaadd">＋ Añadir vía</button>'}${fixedDest ? '' : '<button type="button" class="tab" data-sp="swap">⇄ Invertir ruta</button>'}</div>
    ${vias}
    ${opts}
    <button type="button" class="act" data-sp="${fixedDest ? 'gohere' : 'go'}" ${busy || !dest ? 'disabled' : ''} style="height:56px">${busy ? 'Calculando…' : fixedDest ? `Calcular ruta a ${esc(fixedDest)}` : 'Calcular ruta'}</button>
    ${msg}
    ${fixedDest ? '<span class="soft" style="font-size:12px">El resultado se carga como ruta trazada y se sigue solo al saltar (pestaña «Rutas de Spansh»).</span>' : ''}
    ${fixedDest ? '' : `<div style="display:flex;gap:8px;margin-top:auto;align-items:center"><button type="button" class="tab" data-routeimport="1" style="height:46px" title="Archivo CSV o JSON exportado de Spansh (Neutron Plotter, Exact Plotter…) u otros programas">Importar ruta de Spansh…</button><span class="soft" style="font-size:12px;line-height:1.35">La ruta se guarda hasta que la borres.</span></div>`}`;
}
function spPayload(to) {
  const P = spState(); const I = P.info || {};
  const num = (x) => Number(String(x).replace(',', '.'));
  const base = { mode: P.mode, from: (P.from || '').trim(), to };
  if (P.mode === 'galaxy') {
    const c = P.chk;
    return { ...base, cargo: num(P.cargo != null ? P.cargo : (I.cargo || 0)) || 0, reserve: num(P.reserve) || 0, maxTime: num(P.time) || 60, algorithm: P.alg, alreadySupercharged: c.superAlready, useSupercharge: c.useSuper, injections: c.injAlways, injectionsWhenRequired: c.injReq, excludeSecondary: c.exSec, refuelEveryScoopable: c.refuel };
  }
  return { ...base, vias: P.vias.map((v) => v.trim()).filter(Boolean), range: num(P.range != null ? P.range : (I.range || 0)) || null, overcharge: P.oc != null ? P.oc : !!I.mk2 };
}
async function spanshPlot(to, fromSearch) {
  if (!to || (ui.nr && ui.nr.busy)) return;
  ui.nr = { busy: true }; ui.nrSug = []; render();
  const r = await window.edbubble.spanshPlot(spPayload(to));
  ui.nr = r.ok ? null : { error: r.error }; ui.xNrPage = 0;
  if (r.ok) { if (!fromSearch) ui.nrDest = ''; spState().editing = false; if (fromSearch) { ui.navTab = 'spansh'; } }
  render();
}
/** Clics del formulario de Rutas de Spansh (data-sp="accion:valor"). */
function spanshClick(spec) {
  const P = spState(); const [k, v] = [spec.split(':')[0], spec.split(':').slice(1).join(':')];
  if (k === 'new') { P.editing = true; P.msg = null; if (ui.nr && ui.nr.error) ui.nr = null; }
  else if (k === 'back') P.editing = false;
  else if (k === 'mode') { P.mode = v; if (ui.nr && ui.nr.error) ui.nr = null; }
  else if (k === 'chk') P.chk[v] = !P.chk[v];
  else if (k === 'oc') P.oc = v === '1';
  else if (k === 'viaadd') P.vias.push('');
  else if (k === 'viadel') P.vias.splice(Number(v), 1);
  else if (k === 'swap') { const cur = (ui.snap && ui.snap.state.location.system) || ''; const a = (P.from || cur).trim(); P.from = (ui.nrDest || '').trim(); ui.nrDest = a; ui.nrSug = []; if (P.mode === 'neutron' && P.vias.length) P.vias.reverse(); }
  else if (k === 'slef') { window.edbubble.shipExport('slef').then((r) => { P.msg = r && r.ok ? 'SLEF copiado: pégalo en la web de Spansh (Ship Build).' : ((r && r.error) || 'No se pudo copiar.'); render(); }); return; }
  else if (k === 'gohere') { P.msg = null; spanshPlot(ui.sel && ui.sel.name, true); return; }
  else if (k === 'go') { P.msg = null; spanshPlot((ui.nrDest || '').trim()); return; }
  render();
}
/** Escritura en los campos del formulario (sin repintar, para no perder el foco). */
function spanshInput(id, value) {
  const P = spState();
  if (id === 'sp-from') P.from = value; else if (id === 'sp-range') P.range = value; else if (id === 'sp-cargo') P.cargo = value;
  else if (id === 'sp-reserve') P.reserve = value; else if (id === 'sp-time') P.time = value; else if (id === 'sp-alg') { P.alg = value; render(); }
  else if (/^sp-via-\d+$/.test(id)) P.vias[Number(id.slice(7))] = value;
}

/** Contenido de la tarjeta de rutas de Spansh (Navegación › Rutas de Spansh). */
function neutronBody(s, v) {
  const N = v.neutron;
  const busy = ui.nr && ui.nr.busy;
  const msg = ui.nr && ui.nr.error ? `<span class="eb red">${esc(ui.nr.error)}</span>` : busy ? busyInline('Calculando la ruta en Spansh…', 'La ruta está tardando; sigue calculando…') : !(ui.nrDest || '').trim() ? '<span class="eb dim">Escribe el sistema de destino para calcular la ruta.</span>' : '';
  if (!N || spState().editing) return spanshForm(s, !!N);
  const rest = N.jumps.slice(N.at + 1);
  const pdis = !!(ui.plot && ui.plot.running) || !plotReady();
  const ptip = plotReady() ? '' : 'Tienes que asignar en el juego las teclas para trazar ruta: mira Teclas pendientes en Ajustes';
  const plotBtn = (name, label) => `<button type="button" class="tab small" data-impplot="${esc(name)}" ${pdis ? 'disabled' : ''} title="${esc(ptip || `Trazar ruta a ${name}`)}">${label}</button>`;
  const nPer = fitN('xnr', 6); const pages = Math.max(1, Math.ceil(Math.max(0, rest.length - 1) / nPer)); ui.xNrPage = Math.min(ui.xNrPage || 0, pages - 1);
  const up = rest.slice(1).slice(ui.xNrPage * nPer, ui.xNrPage * nPer + nPer).map((j) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 10px"><span class="va nowrap" style="font-size:14px">${esc(j.system)}</span><span style="display:flex;gap:6px;align-items:center">${j.dist != null ? `<span style="display:inline-flex;align-items:baseline;gap:4px;min-width:96px;justify-content:flex-end" title="Distancia del salto hasta este sistema"><b class="cyan num" style="font-size:20px">${nf(Math.round(j.dist))}</b><span class="eb cyan">al</span></span>` : ''}${j.refuel ? '<span class="eb amber" style="font-size:9px">Repostar</span>' : ''}${j.inject ? '<span class="eb amber" style="font-size:9px">Inyección</span>' : ''}${j.neutron ? '<span class="eb cyan" style="font-size:9px">Neutrones</span>' : ''}<span class="num soft" style="font-size:13px">${nf(j.jumps)} ${j.jumps === 1 ? 'salto' : 'saltos'}${j.fuel != null ? ` · ${nf(j.fuel, 1)} t` : ''}</span>${plotBtn(j.system, 'Trazar aquí')}</span></div>`).join('');
  const nx = N.next;
  const next = N.arrived ? '<div class="in" style="padding:14px;display:flex;flex-direction:column;gap:4px"><span class="eb cyan">Has llegado</span><span class="va" style="font-size:20px">' + esc(N.to) + '</span></div>'
    : nx ? `<div class="in" style="padding:12px 14px;display:flex;flex-direction:column;gap:6px;border-color:var(--amber)">
        <span class="eb amber">${N.here ? 'Siguiente punto' : 'Vas hacia'}</span>
        <span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="va nowrap" style="font-size:22px">${esc(nx.system)}</span><span style="display:flex;gap:6px;align-items:center">${nx.dist != null ? `<span style="display:inline-flex;align-items:baseline;gap:4px;margin-right:8px" title="Distancia del salto"><b class="cyan num" style="font-size:26px">${nf(Math.round(nx.dist))}</b><span class="eb cyan">al</span></span>` : ''}<button type="button" class="nav-btn" style="width:90px" data-copy="1" data-name="${esc(nx.system)}">Copiar</button>${plotBtn(nx.system, 'Trazar aquí')}</span></span>
        <span style="display:flex;gap:6px">${nx.neutron ? '<span class="eb cyan">Estrella de neutrones</span>' : '<span class="eb dim">Sin neutrones</span>'}<span class="eb dim">${nf(nx.jumps)} ${nx.jumps === 1 ? 'salto' : 'saltos'}</span></span>
      </div>` : '';
  const nNeu = N.jumps.filter((j) => j.neutron).length; const nRef = N.jumps.filter((j) => j.refuel).length;
  const banner = `<div style="display:flex;align-items:center;gap:12px;padding:8px 14px;border:1px solid var(--cyan);background:rgba(40,200,230,.08);min-width:0"><span class="eb cyan nowrap">${N.imported ? 'Ruta activa · importada de Spansh' : 'Ruta activa · calculada con Spansh'}</span><span class="nowrap" style="min-width:0;overflow:hidden;text-overflow:ellipsis"><b>${esc(N.from)}</b> → <b>${esc(N.to)}</b> · <span>${nf(N.jumps.length)} sistemas</span>${nNeu ? ` · <span>${nf(nNeu)} con neutrones</span>` : ''}${nRef ? ` · <span>${nf(nRef)} repostajes</span>` : ''}</span></div>`;
  return `
    ${banner}
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span class="ti nowrap" style="font-size:16px">Ruta a ${esc(N.to)}${N.kind === 'galaxy' ? ' · Galaxy Plotter' : N.kind === 'neutron' ? ' · Neutron Plotter' : ''}</span><span class="eb dim">${N.range ? `${nf(N.range, 2)} al` : ''}${N.overcharge ? ' · Overcharge' : ''}</span></div>
    ${meter('Recorrido', `${nf(N.done * 100)} %`, N.done, 'on')}
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Saltos que quedan', nf(N.jumpsLeft))}${stat('Quedan', N.left != null ? `${nf(N.left)} al` : '—')}${stat('Punto', `${nf(N.at + 1)} / ${nf(N.jumps.length)}`)}</div>
    ${N.arrived || !nx ? '' : `<div style="display:flex;align-items:center;gap:10px;padding:8px 14px;border:1px solid var(--amber);border-left:4px solid var(--amber);background:rgba(255,176,46,.12)"><span style="font-size:20px;line-height:1;color:var(--amber)">⚠</span><span style="font-size:14px;font-weight:600"><span class="amber" style="font-weight:800">ANTES DE TRAZAR, EN EL MAPA DEL JUEGO:</span> Route Settings › <span class="amber" style="font-weight:800">FSD Boost</span> › <span class="amber" style="font-weight:800">Supercharged</span></span></div>`}
    <button type="button" class="act" data-impplot="${esc(nx ? nx.system : N.to)}" ${pdis || N.arrived || !nx ? 'disabled' : ''} style="height:46px;flex-shrink:0" title="${esc(ptip)}">${N.arrived || !nx ? 'Has llegado' : `${N.here ? 'Trazar el siguiente punto' : 'Trazar el punto al que vas'} · <span>${esc(nx.system)}</span>`}</button>
    ${next}
    ${up ? `<div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Después</span>${pager2('xnr', ui.xNrPage, pages)}</div><div style="display:flex;flex-direction:column;gap:4px">${up}</div>` : ''}
    ${ui.nr && (ui.nr.error || ui.nr.busy) ? msg : ''}${plotLine()}
    <div style="display:grid;grid-template-columns:1.5fr repeat(4,minmax(0,1fr));gap:8px;margin-top:auto;padding-bottom:2px"><button type="button" class="tab nowrap" data-impplot="${esc(N.to)}" ${pdis || N.arrived ? 'disabled' : ''} style="color:var(--amber);border-color:var(--amber)" title="${t('El juego traza su propia ruta hasta {d}, sin pasar por las estrellas de neutrones', { d: esc(N.to) })}">Destino final del juego</button><button type="button" class="tab nowrap" data-sp="new" title="Elegir Neutron o Galaxy Plotter y otro destino">Nueva ruta…</button><button type="button" class="tab nowrap" data-nrreplot="1" ${busy ? 'disabled' : ''}>Recalcular</button><button type="button" class="tab nowrap" data-routeimport="1" title="Archivo CSV o JSON exportado de Spansh u otros programas">Importar ruta…</button><button type="button" class="tab nowrap" data-nrclear="1">Borrar ruta</button></div>`;
}
async function neutronPlot(to) { return spanshPlot(to); }

function screenCombate(s, v) {
  const c = v.combat || {};
  const t = c.target;
  const f = s.status.flags || {};
  // --- Objetivo
  let tgt;
  if (!t) {
    tgt = '<div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:20px;color:var(--soft)">Sin objetivo</span><span style="font-size:14px">Fija una nave en el juego: aquí verás quién la pilota, su estado legal y su recompensa.</span></div>';
  } else {
    const legalCol = t.hostile ? 'var(--cyan)' : t.legal === 'Clean' ? 'var(--amber)' : 'var(--soft)';
    tgt = `
      <span class="ti nowrap" style="font-size:28px">${esc(t.ship || '—')}</span>
      <span class="soft nowrap" style="font-size:15px">${t.stage >= 1 ? esc(or(t.pilot, 'Piloto desconocido')) : 'Escaneando…'}${t.rank ? ` · <span class="va">${esc(t.rank)}</span>` : ''}</span>
      <div class="kv" style="font-size:16px">
        <span class="eb" style="font-size:10px">Facción</span><span class="nowrap">${esc(or(t.faction))}</span>
        <span class="eb" style="font-size:10px">Estado legal</span><span style="color:${legalCol}">${esc(or(t.legalEs))}${t.legal === 'Clean' ? ' · atacarla es delito' : ''}</span>
        <span class="eb" style="font-size:10px">Recompensa</span><span class="num ${t.bounty ? 'cyan' : 'soft'}">${t.bounty ? fmtCr(t.bounty) : t.stage >= 3 ? 'Ninguna' : '—'}</span>
        ${t.power ? `<span class="eb" style="font-size:10px">Potencia</span><span>${esc(t.power)}</span>` : ''}
      </div>
      ${cbBar('Escudo', t.shield, 'var(--cyan)')}
      ${cbBar('Casco', t.hull, 'var(--amber)')}
      ${t.subsystem ? `<div class="in" style="display:flex;justify-content:space-between;padding:8px 12px"><span class="eb">Subsistema · ${esc(t.subsystem)}</span><span class="num">${t.subHealth != null ? `${nf(t.subHealth)} %` : '—'}</span></div>` : ''}
      ${(() => { const im = shipRender(t.shipId || t.shipType) || shipRenderByName(t.ship); return im ? `<div class="tgt-ship">${RETICLE.replace('<svg ', '<svg preserveAspectRatio="none" ')}${im}</div>` : ''; })()}
      <span class="eb dim" style="font-size:10px;margin-top:auto">${t.stage >= 3 ? 'Escaneo completo' : `Escaneo ${t.stage}/3`} · ${agoText(t.at)}</span>`;
  }
  // Escudo y casco de tu nave no se muestran: el juego los enseña al momento y el diario no los da al día.
  const legal = s.cmdr.legalState;
  const own = `<section class="pn card" style="gap:6px">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Tu estado legal</span><span class="va ${legal && legal !== 'Clean' ? 'amber' : ''}" style="font-size:18px">${esc(legal === 'Clean' ? 'Limpio' : or(legal))}</span></div>
      <span class="nowrap" style="display:block;overflow:hidden">${feedbackLine()}</span>
    </section>`;
  const left = `<aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">
      <section class="pn card" style="flex:1;min-height:0;overflow:hidden;border-left:3px solid ${t && t.hostile ? 'var(--cyan)' : t && t.legal === 'Clean' ? 'var(--amber)' : 'var(--line2)'}"><span class="eb">Objetivo</span>${tgt}</section>
      ${cbAct('powerplant', 'Fijar planta de energía', 'pp')}
      ${cbAct('wing1', 'Fijar objetivo de mi compañero', 'wing')}
      ${own}
    </aside>`;

  // --- Zona y sesión
  const z = c.zone; const S = c.session || {};
  const zoneHead = z
    ? `<span class="ti nowrap" style="font-size:24px">${esc(z.name)}</span>
       <span class="soft" style="font-size:15px">${z.side ? `Luchas por <span class="cyan">${esc(z.side)}</span> contra <span class="red">${esc(z.enemy || '—')}</span>` : z.kind === 'cz' ? 'Elige bando en el panel de funciones: el primer bono dirá por quién luchas.' : 'Las recompensas se cobran en la facción que las emite.'}</span>
       <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
         ${stat('Bajas aquí', nf(z.bonds + z.bounties), 'cyan')}${stat('Créditos aquí', fmtCr(z.bondCr + z.bountyCr), 'cyan')}${stat('Desde', hhmm(z.at))}
       </div>`
    : `<span class="ti" style="font-size:24px;color:var(--soft)">Fuera de zona de combate</span><span class="soft" style="font-size:14px">Al caer en una zona de conflicto o de extracción, aquí se cuentan las bajas y los créditos de esa zona.</span>`;
  const { items: kills, pager: killPager } = cbPage('kills', c.kills || []);
  const mid = `<main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">
      <section class="pn card" style="border-left:3px solid ${z ? 'var(--red,#ff4b4b)' : 'var(--line2)'}"><span class="eb">Zona</span>${zoneHead}</section>
      <section class="pn card">
        <span class="ti" style="font-size:16px">Esta sesión de juego</span>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
          ${stat('Bonos de combate', `${nf(S.bonds)} · ${fmtCr(S.bondCr)}`)}${stat('Recompensas', `${nf(S.bounties)} · ${fmtCr(S.bountyCr)}`)}${stat('Interdicciones', `${nf((S.interdicted || 0) + (S.escaped || 0))}${S.escaped ? ` · ${tg('{n} evadidas', { n: nf(S.escaped) })}` : ''}`)}${stat('Destruido', nf(S.deaths), S.deaths ? 'red' : '')}
        </div>
      </section>
      <section class="pn card" style="flex:1;min-height:0;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Últimas bajas</span>${killPager}</div>
        <div style="display:flex;flex-direction:column;gap:4px">
          ${kills.map((k) => `<div class="in row" style="grid-template-columns:70px minmax(0,1fr) minmax(0,1fr) 130px;height:38px">
            <span class="num soft" style="padding-left:12px">${hhmm(k.at)}</span>
            <span class="nowrap va">${esc(or(k.ship, k.kind === 'bond' ? 'Nave enemiga' : 'Nave buscada'))}${k.pilot ? ` <span class="soft">· ${esc(k.pilot)}</span>` : ''}</span>
            <span class="nowrap soft">${esc(or(k.faction))}</span>
            <span class="num ${k.kind === 'bond' ? 'amber' : 'cyan'}" style="text-align:right;padding-right:12px">${fmtCr(k.reward)}</span></div>`).join('') || '<span class="soft" style="font-size:14px">Sin bajas en esta sesión.</span>'}
        </div>
        <span class="note" style="margin-top:auto"><span class="amber">■</span> bono de combate · <span class="cyan">■</span> recompensa</span>
      </section>
    </main>`;

  // --- Pestañas de la derecha
  const tab = ui.cbTab || 'cobrar';
  const nMass = (c.massacre || []).length;
  const tabs = `<div style="display:flex;gap:6px">
      <button type="button" class="tab ${tab === 'cobrar' ? 'on' : ''}" data-cbtab="cobrar" style="flex:1;white-space:nowrap;padding:0 6px">Por cobrar</button>
      <button type="button" class="tab ${tab === 'masacre' ? 'on' : ''}" data-cbtab="masacre" style="flex:1;white-space:nowrap;padding:0 6px">Masacres${nMass ? ` <span class="num">${nMass}</span>` : ''}</button>
      <button type="button" class="tab ${tab === 'conflictos' ? 'on' : ''}" data-cbtab="conflictos" style="flex:1;white-space:nowrap;padding:0 6px">Conflictos${c.conflicts && c.conflicts.length ? ` <span class="num">${c.conflicts.length}</span>` : ''}</button>
      <button type="button" class="tab ${tab === 'cerca' ? 'on' : ''}" data-cbtab="cerca" style="flex:1;white-space:nowrap;padding:0 6px" title="Zonas de combate, RES y balizas comprometidas que otros comandantes han detectado cerca (EDDN)">Cerca</button></div>`;
  let body;
  if (tab === 'cobrar') {
    const rows = [...(c.bonds || []).map((x) => ({ ...x, kind: 'bond' })), ...(c.bounties || []).map((x) => ({ ...x, kind: 'bounty' }))];
    const { items, pager } = cbPage('cobrar', rows);
    body = `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Bonos de combate', fmtCr(c.bondsTotal), 'amber')}${stat('Recompensas', fmtCr(c.bountiesTotal), 'cyan')}</div>
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Por facción</span>${pager}</div>
      <div style="display:flex;flex-direction:column;gap:4px">${items.map((x) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="nowrap va">${esc(x.faction)}</span><span class="eb dim" style="font-size:10px">${x.kind === 'bond' ? 'Bonos' : 'Recompensas'} · ${nf(x.n)}</span></span><span class="num ${x.kind === 'bond' ? 'amber' : 'cyan'}">${fmtCr(x.cr)}</span></div>`).join('') || '<span class="soft" style="font-size:14px">Nada pendiente de cobrar.</span>'}</div>
      <span class="note" style="margin-top:auto">Desde 4.5, las recompensas se cobran en cualquier Contacto Administrativo (estación o portaaviones), aunque la facción no esté en el sistema y sin bonus por cobrar en el sistema de origen. Los bonos de combate se cobran en una estación de la facción que los da. Si destruyen tu nave, se pierden.</span>`;
  } else if (tab === 'masacre') {
    const { items, pager } = cbPage('masacre', c.massacre || []);
    const st = (c.stacks || [])[0];
    body = `${st ? `<div class="in" style="display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-color:var(--amber)"><span class="eb">Objetivo · ${esc(st.target)}</span><span class="num amber" style="font-size:26px">${st.left ? `Faltan ${nf(st.left)} bajas` : 'Todas listas'}</span><span class="soft" style="font-size:13px">${nf(st.missions)} misiones de ${nf(Object.keys(st.issuers).length)} facciones · ${fmtCr(st.reward)}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Misiones</span>${pager}</div>
      <div style="display:flex;flex-direction:column;gap:6px">${items.map((m) => `<div class="in" style="display:flex;flex-direction:column;gap:4px;padding:8px 12px;${m.done ? 'border-color:var(--cyan)' : ''}">
          <div style="display:flex;justify-content:space-between;gap:8px"><span class="nowrap va">${esc(m.faction)}</span><span class="num ${m.done ? 'cyan' : ''}">${nf(Math.min(m.kills, m.need))}/${nf(m.need)}</span></div>
          <span class="bar" style="height:6px"><span style="width:${Math.min(1, m.kills / Math.max(1, m.need)) * 100}%;background:${m.done ? 'var(--cyan)' : 'var(--amber)'}"></span></span>
          <span class="eb dim nowrap" style="font-size:10px">Contra ${esc(m.target)} · ${fmtCr(m.reward)}${m.wing ? ' · ala' : ''}${m.done ? ' · <span class="cyan">entrégala</span>' : m.expiry ? ` · vence ${String(m.expiry).slice(5, 10)} ${hhmm(m.expiry)}` : ''}</span></div>`).join('') || '<span class="soft" style="font-size:14px">No tienes misiones de masacre.</span>'}</div>
      <span class="note" style="margin-top:auto">Cada baja cuenta para una misión de cada facción que te la dio, como en el juego. Las bajas que hiciste antes de abrir la app se cuentan desde tus diarios.</span>`;
  } else if (tab === 'cerca') {
    const L = v.live;
    const list = (L && L.signals) || [];
    const { items, pager } = cbPage('cerca', list);
    const col = (k) => (k === 'cz' || k === 'ppcz' ? 'red' : k === 'res' ? 'cyan' : 'yellow');
    body = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">${L && L.enabled ? 'Menos de 80 al · EDDN' : 'EDDN desactivado (Ajustes)'}</span>${pager}</div>
      <div style="display:flex;flex-direction:column;gap:4px">${items.map((x) => `<div class="in" style="display:flex;flex-direction:column;gap:4px;padding:6px 10px">
          <span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="va nowrap" style="font-size:15px">${esc(x.system)} <span class="soft" style="font-size:12px">· ${nf(x.dist, 1)} al</span></span>${trRowBtns({ system: x.system, distance: x.dist }, { label: 'Combate' })}</span>
          <span style="display:flex;gap:6px;flex-wrap:wrap">${x.items.map((y) => `<span class="eb ${col(y.kind)}" style="font-size:10px">${esc(y.label)}</span>`).join('')}<span class="eb dim" style="font-size:10px">${liveAgo(x.t)}</span></span>
        </div>`).join('') || '<span class="soft" style="font-size:14px;line-height:1.4">Nada detectado cerca todavía. Aparece cuando otros comandantes escanean sistemas con el FSS o entran en ellos (EDDN).</span>'}</div>
      <span class="note" style="margin-top:auto">Las zonas de combate duran lo que dura la guerra (se muestran hasta 3 días después de verlas); las RES son fijas.</span>`;
  } else {
    const { items, pager } = cbPage('conflictos', c.conflicts || []);
    body = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">${esc(or(clean(s.location.system), 'Sistema'))}</span>${pager}</div>
      <div style="display:flex;flex-direction:column;gap:8px">${items.map((x) => {
        const side = (y, col) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) 54px;gap:8px;align-items:center"><span style="display:flex;flex-direction:column;min-width:0"><span class="nowrap va">${esc(y.name)}</span><span class="eb dim nowrap" style="font-size:10px">${y.stake ? `En juego: ${esc(y.stake)}` : 'Sin activo en juego'}</span></span><span class="num" style="font-size:22px;color:${col};text-align:right">${nf(y.won)}</span></div>`;
        return `<div class="in" style="display:flex;flex-direction:column;gap:6px;padding:10px 12px"><div style="display:flex;justify-content:space-between"><span class="eb">${esc(x.type)}</span><span class="eb ${x.status === 'En curso' ? 'red' : 'dim'}">${esc(x.status)}</span></div>${side(x.a, 'var(--cyan)')}${side(x.b, 'var(--amber)')}</div>`;
      }).join('') || '<span class="soft" style="font-size:14px">No hay guerras ni elecciones en este sistema.</span>'}</div>
      <span class="note" style="margin-top:auto">Los números grandes son los días ganados de cada bando. El diario los da al entrar en el sistema.</span>`;
  }
  const fighter = `<section class="pn card" style="gap:8px"><div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Caza</span><span class="eb ${c.fighter ? 'cyan' : 'dim'}">${c.fighter ? `Fuera · ${c.fighter.crew ? 'tripulante' : 'tú'}` : 'En el hangar'}</span></div>
      <div class="act-grid xs" style="display:grid;gap:8px">${FIGHTER.map(([id, l]) => cbAct(id, l, 'sm', FIGHTER_IC[id])).join('')}</div>
      <span class="note">Para lanzar el caza usa el panel de funciones (derecha) del juego.</span></section>`;
  const right = `<aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">${fighter}<section class="pn card" style="flex:1;min-height:0;overflow:hidden">${tabs}${body}</section></aside>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr) 440px;gap:12px;min-height:0;height:100%">${left}${mid}${right}</div>`;
}
