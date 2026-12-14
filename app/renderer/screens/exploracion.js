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

function screenExploracion(s, v) {
  const X = v.exploration;
  const sys = X.system;
  const sysName = clean(sys.name || s.location.system) || '—';
  // cuerpos
  const tabs = [['all', 'Todos', X.bodies.length], ['interest', 'De interés', X.bodies.filter((b) => b.interest || b.bio).length], ['todo', 'Sin escanear', X.bodies.filter((b) => !b.scanned).length]];
  const tab = tabs.some(([k]) => k === ui.xTab) ? ui.xTab : 'all';
  const list = tab === 'interest' ? X.bodies.filter((b) => b.interest || b.bio).sort((a, b) => (b.valueMapped || b.value || 0) - (a.valueMapped || a.value || 0)) : tab === 'todo' ? X.bodies.filter((b) => !b.scanned) : X.bodies;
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
    return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1.1fr) 90px minmax(0,1.4fr) 150px;gap:10px;align-items:center;padding:6px 12px;min-height:52px">
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:16px">${esc(shortBodyName(b.name, sysName))}</span><span class="soft nowrap" style="font-size:12px">${esc(type)}</span></span>
      <span class="num soft" style="font-size:14px;text-align:right">${b.distLs != null ? `${nf(b.distLs)} ls` : '—'}</span>
      <span style="display:flex;flex-wrap:wrap;gap:4px">${tags}</span>
      <span style="display:flex;flex-direction:column;align-items:flex-end">${val}${more}</span>
    </div>`;
  }).join('') || `<div class="empty">${tab === 'todo' ? 'Has escaneado todos los cuerpos que se conocen.' : tab === 'interest' ? 'Ningún cuerpo de mucho valor ni con señales biológicas.' : X.spansh === 'pending' ? 'Buscando el sistema en Spansh…' : 'Escanea el sistema con el FSS para ver sus cuerpos.'}</div>`;
  const found = sys.total != null ? `${nf(sys.found)} / ${nf(sys.total)}` : sys.scanned ? nf(sys.scanned) : '—';
  const left = `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="ti nowrap" style="font-size:20px">${esc(sysName)}</span><span style="display:flex;gap:6px">${sys.allFound ? '<span class="eb cyan">Sistema completo</span>' : ''}${spChip}</span></div>
    <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px">${stat('Cuerpos escaneados', found, sys.allFound ? 'cyan' : '')}${stat('Valor escaneado', sys.value ? fmtCr(sys.value) : '—')}${stat('Por cartografiar', nf(sys.mapLeft), sys.mapLeft ? 'amber' : '')}${stat('Ganas cartografiando', sys.mapGain ? `+${fmtCr(sys.mapGain)}` : '—', sys.mapGain ? 'cyan' : '')}${stat('Otras señales', sys.nonBodyCount != null ? nf(sys.nonBodyCount) : '—')}</div>
    ${!sys.honked && X.spansh !== 'ok' ? '<span class="eb amber">Haz el escaneo de descubrimiento (claxon del FSS) para saber cuántos cuerpos hay</span>' : ''}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;gap:6px">${tabs.map(([k, t, n]) => `<button type="button" class="tab small ${tab === k ? 'on' : ''}" data-xtab="${k}">${t} · ${n}</button>`).join('')}</span>${pager2('xbody', ui.xBodyPage, pages)}</div>
    <div style="display:flex;flex-direction:column;gap:5px">${rows}</div>
    <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Valores estimados con la fórmula de la comunidad (primer descubrimiento ×2,6; cartografiar con las sondas objetivo, +25 %). «De interés»: vale más de 300.000 CR cartografiado o tiene señales biológicas. Los cuerpos sin escanear salen de Spansh.</span>
  </section>`;

  // datos sin vender
  const U = X.unsold;
  const cPer = fitN('xcarto', 6); const cpages = Math.max(1, Math.ceil(U.carto.systems.length / cPer)); ui.xCartoPage = Math.min(ui.xCartoPage || 0, cpages - 1);
  const bPer = fitN('xbio', 4); const bpages = Math.max(1, Math.ceil(U.bio.list.length / bPer)); ui.xBioPage = Math.min(ui.xBioPage || 0, bpages - 1);
  const cartoRows = U.carto.systems.slice(ui.xCartoPage * cPer, ui.xCartoPage * cPer + cPer).map((x) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:14px">${esc(x.name || '—')}</span><span class="soft" style="font-size:11px">${nf(x.bodies)} cuerpos${x.first ? ` · ${nf(x.first)} primeros` : ''}${x.mapped ? ` · ${nf(x.mapped)} cartografiados` : ''}</span></span><span class="num" style="font-size:14px">${fmtCr(x.value)}</span></div>`).join('') || '<span class="soft" style="font-size:13px">Nada pendiente de vender.</span>';
  const bioRows = U.bio.list.slice(ui.xBioPage * bPer, ui.xBioPage * bPer + bPer).map((x) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:14px">${esc(x.name)}</span><span class="soft nowrap" style="font-size:11px">${esc([x.variant, x.bodyName || x.systemName].filter(Boolean).join(' · '))}</span></span><span class="num ${x.value ? '' : 'soft'}" style="font-size:14px" title="${x.value ? 'Valor base; si eres el primero en ese cuerpo, el juego paga hasta 5 veces más' : 'Aún no sé su valor: sale al venderla o si Spansh la conoce'}">${x.value ? fmtCr(x.value) : '¿?'}</span></div>`).join('') || '<span class="soft" style="font-size:13px">Ninguna muestra pendiente de vender.</span>';
  const ls = X.lastSale;
  const mid = `<section class="pn card" style="min-height:0;overflow:hidden">
    <span class="ti" style="font-size:16px">Datos sin vender</span>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Cartografía', fmtCr(U.carto.value), U.carto.value ? 'cyan' : '')}${stat('Exobiología', U.bio.list.length ? fmtCr(U.bio.value) + (U.bio.unknown ? ' +¿?' : '') : '—', U.bio.value ? 'cyan' : '')}</div>
    <span class="soft" style="font-size:12px">${U.since ? `Desde el ${fmtWhen(U.since)} UTC` : 'Sin datos pendientes'}${ls ? ` · última venta: ${ls.kind === 'bio' ? 'exobiología' : 'cartografía'}${ls.total != null ? ` por ${fmtCr(ls.total)}` : ''} (${fmtWhen(ls.at)})` : ''}</span>
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb nowrap">Cartografía · ${nf(U.carto.systems.length)} sistemas</span>${pager2('xcarto', ui.xCartoPage, cpages)}</div>
    <div style="display:flex;flex-direction:column;gap:4px">${cartoRows}</div>
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Exobiología · ${nf(U.bio.list.length)} muestras</span>${pager2('xbio', ui.xBioPage, bpages)}</div>
    <div style="display:flex;flex-direction:column;gap:4px">${bioRows}</div>
    <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Estimación con tus diarios de los últimos 45 días. Si mueres, se pierde todo lo que no hayas vendido.</span>
  </section>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 400px 420px;gap:12px;min-height:0;height:100%">${left}${mid}${rightColumn(s, v)}</div>`;
}

/** Columna derecha de Exploración: rutas (neutrones / importadas) o exobiología del sistema (Spansh). */
function rightColumn(s, v) {
  const exo = ui.xRight === 'exo';
  const tabs = `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px"><button type="button" class="tab small ${exo ? '' : 'on'}" data-xright="nr">Ruta</button><button type="button" class="tab small ${exo ? 'on' : ''}" data-xright="exo">Exobiología del sistema</button></div>`;
  return `<div style="display:flex;flex-direction:column;gap:8px;min-height:0;min-width:0">${tabs}${exo ? exoSystemCard(s) : neutronCard(s, v)}</div>`;
}
function exoSystemCard(s) {
  const E = ui.exoSys || {};
  if (!E.data && !E.busy && !E.error && !E.asked) { E.asked = true; ui.exoSys = E; setTimeout(() => exoLoad(''), 0); }
  const plan = s.exoPlan;
  const head = `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span class="ti" style="font-size:16px">Exobiología · Spansh</span><span class="eb dim nowrap">${E.data ? esc(clean(E.data.system)) : ''}</span></div>
    <input id="exo-sys" class="search" type="text" spellcheck="false" autocomplete="off" placeholder="Otro sistema… (vacío = el actual)" value="${esc(ui.exoSysQ || '')}">`;
  const msg = E.busy ? '<span class="eb cyan">Consultando Spansh…</span>' : E.error ? `<span class="eb red">${esc(E.error)}</span>` : '';
  const bodies = (E.data && E.data.bodies) || [];
  const per = fitN('xexo', 3); const pages = Math.max(1, Math.ceil(bodies.length / per)); ui.xExoPage = Math.min(ui.xExoPage || 0, pages - 1);
  const rows = bodies.slice(ui.xExoPage * per, (ui.xExoPage + 1) * per).map((b, bi) => {
    const sys = clean(E.data.system) || '';
    const short = String(b.name).startsWith(sys) ? String(b.name).slice(sys.length).trim() || b.name : b.name;
    const sp = b.species.map((x, xi) => {
      const pt = x.points[0]; const on = plan && pt && plan.body === b.name && plan.lat === pt.lat && plan.lon === pt.lon;
      return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;padding:5px 10px;${on ? 'border-color:#ff5ac8' : ''}"><span class="nowrap">${esc(x.species)} <span class="soft" style="font-size:11px">· ${pt ? `${nf(x.count)} ubicación${x.count === 1 ? '' : 'es'}` : 'sin ubicación'}</span></span><span class="num ${x.value ? '' : 'soft'}" style="font-size:13px">${x.value ? fmtCr(x.value) : '¿?'}</span>${pt ? `<button type="button" class="nav-btn" style="width:110px" data-exoplan="${ui.xExoPage * per + bi}:${xi}">${on ? '★ Destino' : 'Destino'}</button>` : '<span style="width:110px"></span>'}</div>`;
    }).join('') || `<span class="soft" style="font-size:12px">Sin especies conocidas en Spansh.</span>`;
    return `<div class="in" style="padding:8px 10px;display:flex;flex-direction:column;gap:5px"><span style="display:flex;justify-content:space-between"><span class="va nowrap">${esc(short)}</span><span class="eb cyan nowrap">${nf(b.bio)} señal${b.bio === 1 ? '' : 'es'} bio</span></span>${sp}</div>`;
  }).join('') || (E.data ? '<div class="empty">Spansh no tiene cuerpos con vida ni ubicaciones en este sistema.</div>' : '');
  const planBox = plan ? `<div class="in" style="padding:8px 12px;border-color:#ff5ac8;display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;flex-direction:column;min-width:0"><span class="eb" style="color:#ff5ac8">Destino preparado</span><span class="nowrap">${esc(plan.species)} · ${esc(plan.body)}</span><span class="soft" style="font-size:12px">Se fija solo al entrar en órbita de ese cuerpo.</span></span><button type="button" class="nav-btn" style="width:90px" data-exoplanclear="1">Quitar</button></div>` : '';
  return `<section class="pn card" style="min-height:0;overflow:hidden">${head}${msg}<div style="display:flex;justify-content:flex-end">${bodies.length > per ? pager2('xexo', ui.xExoPage, pages) : ''}</div><div style="display:flex;flex-direction:column;gap:6px">${rows}</div>${planBox}</section>`;
}
async function exoLoad(name) {
  ui.exoSys = { busy: true, asked: true, data: (ui.exoSys && ui.exoSys.data) || null }; render();
  const r = await window.edbubble.exoSystem(name);
  ui.exoSys = r.ok ? { data: r, asked: true } : { error: r.error, asked: true }; ui.xExoPage = 0; render();
}
async function exoPlanSet(bi, xi) {
  const E = ui.exoSys && ui.exoSys.data; const b = E && E.bodies[bi]; const x = b && b.species[xi]; const pt = x && x.points[0];
  if (!pt) return;
  await window.edbubble.exoPlan({ system: E.system, body: b.name, species: x.species, lat: pt.lat, lon: pt.lon });
}
function neutronCard(s, v) {
  const N = v.neutron;
  const busy = ui.nr && ui.nr.busy;
  const msg = ui.nr && ui.nr.error ? `<span class="eb red">${esc(ui.nr.error)}</span>` : busy ? '<span class="eb cyan">Calculando la ruta en Spansh…</span>' : !(ui.nrDest || '').trim() ? '<span class="eb dim">Escribe el sistema de destino para calcular la ruta.</span>' : '';
  if (!N) {
    const sug = (ui.nrSug || []).slice(0, 5).map((r) => `<button type="button" class="pick" data-nrpick="${esc(r.name)}"><span>${esc(r.name)}</span></button>`).join('');
    return `<section class="pn card" style="min-height:0;overflow:hidden">
      <span class="ti" style="font-size:16px">Ruta de neutrones</span>
      <span class="soft" style="font-size:13px;line-height:1.35">Calcula con el Neutron Plotter de Spansh una ruta que pasa por estrellas de neutrones: al cruzar su chorro, el FSD se sobrecarga y salta cuatro veces más lejos.</span>
      <input id="nr-dest" class="search" type="text" spellcheck="false" autocomplete="off" placeholder="Sistema de destino…" value="${esc(ui.nrDest || '')}">
      ${sug ? `<div style="display:flex;flex-direction:column;gap:4px">${sug}</div>` : ''}
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${statName('Desde', clean(s.location.system) || '—', 16)}${stat('Alcance de salto', s.ship.maxJumpRange ? `${nf(s.ship.maxJumpRange, 2)} al` : '—')}</div>
      <button type="button" class="act" data-nrplot="1" ${busy || !(ui.nrDest || '').trim() ? 'disabled' : ''} style="height:56px">${busy ? 'Calculando…' : 'Calcular ruta'}</button>
      ${msg}
      <button type="button" class="tab" data-routeimport="1" style="height:46px" title="Archivo CSV o JSON exportado de Spansh (Neutron Plotter, Exact Plotter…) u otros programas">Importar ruta de Spansh…</button>
      <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Usa el alcance de tu nave actual y una eficiencia del 60 %. La ruta se guarda hasta que la borres.</span>
    </section>`;
  }
  const rest = N.jumps.slice(N.at + 1);
  const pdis = !!(ui.plot && ui.plot.running) || !plotReady();
  const ptip = plotReady() ? '' : 'Tienes que asignar en el juego las teclas para trazar ruta: mira Teclas pendientes en Ajustes';
  const plotBtn = (name, label) => `<button type="button" class="tab small" data-impplot="${esc(name)}" ${pdis ? 'disabled' : ''} title="${esc(ptip || `Trazar ruta a ${name}`)}">${label}</button>`;
  const nPer = fitN('xnr', 6); const pages = Math.max(1, Math.ceil(Math.max(0, rest.length - 1) / nPer)); ui.xNrPage = Math.min(ui.xNrPage || 0, pages - 1);
  const up = rest.slice(1).slice(ui.xNrPage * nPer, ui.xNrPage * nPer + nPer).map((j) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 10px"><span class="va nowrap" style="font-size:14px">${esc(j.system)}</span><span style="display:flex;gap:6px;align-items:center">${j.neutron ? '<span class="eb cyan" style="font-size:9px">Neutrones</span>' : ''}<span class="num soft" style="font-size:13px">${nf(j.jumps)} saltos</span>${plotBtn(j.system, 'Trazar aquí')}</span></div>`).join('');
  const nx = N.next;
  const next = N.arrived ? '<div class="in" style="padding:14px;display:flex;flex-direction:column;gap:4px"><span class="eb cyan">Has llegado</span><span class="va" style="font-size:20px">' + esc(N.to) + '</span></div>'
    : nx ? `<div class="in" style="padding:12px 14px;display:flex;flex-direction:column;gap:6px;border-color:var(--amber)">
        <span class="eb amber">${N.here ? 'Siguiente punto' : 'Vas hacia'}</span>
        <span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="va nowrap" style="font-size:22px">${esc(nx.system)}</span><span style="display:flex;gap:6px"><button type="button" class="nav-btn" style="width:90px" data-copy="1" data-name="${esc(nx.system)}">Copiar</button>${plotBtn(nx.system, 'Trazar aquí')}</span></span>
        <span style="display:flex;gap:6px">${nx.neutron ? '<span class="eb cyan">Estrella de neutrones</span>' : '<span class="eb dim">Sin neutrones</span>'}<span class="eb dim">${nf(nx.jumps)} saltos</span>${nx.dist != null ? `<span class="eb dim">${nf(nx.dist)} al</span>` : ''}</span>
      </div>` : '';
  return `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span class="ti nowrap" style="font-size:16px">Ruta a ${esc(N.to)}</span><span class="eb dim">${nf(N.range, 2)} al</span></div>
    ${meter('Recorrido', `${nf(N.done * 100)} %`, N.done, 'on')}
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Saltos que quedan', nf(N.jumpsLeft))}${stat('Quedan', N.left != null ? `${nf(N.left)} al` : '—')}${stat('Punto', `${nf(N.at + 1)} / ${nf(N.jumps.length)}`)}</div>
    <button type="button" class="act" data-impplot="${esc(N.to)}" ${pdis || N.arrived ? 'disabled' : ''} style="height:44px" title="${esc(ptip)}">${N.arrived ? 'Has llegado' : `Trazar ruta hasta el destino final · ${esc(N.to)}`}</button>
    ${next}
    ${up ? `<div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Después</span>${pager2('xnr', ui.xNrPage, pages)}</div><div style="display:flex;flex-direction:column;gap:4px">${up}</div>` : ''}
    ${msg}${plotLine()}
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:auto"><button type="button" class="tab" data-nrreplot="1" ${busy ? 'disabled' : ''}>Recalcular</button><button type="button" class="tab" data-nrclear="1">Borrar ruta</button></div>
  </section>`;
}
async function neutronPlot(to) {
  if (!to || (ui.nr && ui.nr.busy)) return;
  ui.nr = { busy: true }; ui.nrSug = []; render();
  const r = await window.edbubble.neutronPlot({ to });
  ui.nr = r.ok ? null : { error: r.error }; ui.xNrPage = 0;
  if (r.ok) ui.nrDest = '';
  render();
}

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
          ${stat('Bonos de combate', `${nf(S.bonds)} · ${fmtCr(S.bondCr)}`)}${stat('Recompensas', `${nf(S.bounties)} · ${fmtCr(S.bountyCr)}`)}${stat('Interdicciones', `${nf((S.interdicted || 0) + (S.escaped || 0))}${S.escaped ? ` · ${nf(S.escaped)} evadidas` : ''}`)}${stat('Destruido', nf(S.deaths), S.deaths ? 'red' : '')}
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
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">${FIGHTER.map(([id, l]) => cbAct(id, l, 'sm', FIGHTER_IC[id])).join('')}</div>
      <span class="note">Para lanzar el caza usa el panel de funciones (derecha) del juego.</span></section>`;
  const right = `<aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">${fighter}<section class="pn card" style="flex:1;min-height:0;overflow:hidden">${tabs}${body}</section></aside>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr) 440px;gap:12px;min-height:0;height:100%">${left}${mid}${right}</div>`;
}
