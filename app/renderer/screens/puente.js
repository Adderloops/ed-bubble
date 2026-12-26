'use strict';

/* ---------- Puente de mando ---------- */
function screenPuente(s, v) {
  const f = v.fuel; const r = v.route; const c = v.colonisation; const pp = s.powerplay;
  const hull = s.ship.hull;
  const routeRows = r.legs.length
    ? r.legs.slice(0, 7).map((l) => `<div class="in row" style="grid-template-columns:52px 44px minmax(0,1fr) 120px 150px;${l.here ? 'border-color:#8a5a1e;border-left:3px solid var(--amber)' : ''}">
        <span class="num" style="padding-left:12px;color:${l.here ? 'var(--amber)' : 'var(--eb)'}">${String(l.index).padStart(2, '0')}</span>
        <span class="starc ${l.scoopable === false ? 'no' : l.scoopable == null ? 'unk' : ''}">${esc(or(l.starClass, '?'))}</span>
        <span class="va nowrap" style="font-size:18px">${esc(l.system)}</span>
        <span class="num" style="text-align:right">${l.here ? 'aquí' : `${nf(l.distance, 1)} al`}</span>
        <span class="eb" style="text-align:right;padding-right:14px;color:${l.scoopable === false ? 'var(--amber)' : l.scoopable ? 'var(--cyan)' : 'var(--dim)'}">${l.scoopable === false ? 'No recogible' : l.scoopable ? 'Recogible' : 'Desconocida'}</span></div>`).join('')
      + (r.legs.length > 7 ? `<span class="note">+${r.legs.length - 7} saltos más hasta ${esc(r.destination)}</span>` : '')
    : '<div class="empty">Sin ruta trazada. Traza una en el mapa galáctico y aparecerá aquí.</div>';

  const log = s.log.slice(0, 9).map((l) => `<span class="num dim">${hhmm(l.at)}</span><span class="nowrap"><span class="va ${l.level === 'warn' ? 'yellow' : l.level === 'danger' ? 'red' : ''}">${esc(l.title)}</span> <span class="soft">${esc(clean(l.detail) ? '· ' + clean(l.detail) : '')}</span></span>`).join('');

  const ppCtl = pp.control;
  const ppCard = ppCtl
    ? `<span class="ti" style="font-size:24px">Faltan ${nf(ppCtl.remaining)} PC</span>
       <span style="display:flex;justify-content:space-between;align-items:baseline"><span class="soft" style="font-size:15px">${tr(ppCtl.state)} › ${tr(ppCtl.nextState)}</span><span class="num cyan" style="font-size:24px">${pct(ppCtl.progress)}</span></span>
       <span class="bar"><span style="width:${Math.min(100, ppCtl.baseProgress * 100)}%;background:#2a7fa3"></span><span style="left:${Math.min(100, ppCtl.baseProgress * 100)}%;width:${Math.max(0, Math.min(100, (ppCtl.progress - ppCtl.baseProgress) * 100))}%;background:var(--green)"></span></span>`
    : `<span class="va" style="font-size:18px">${esc(clean(s.location.system) || '—')}: ${tr(s.location.powerplayState)}</span><span class="soft" style="font-size:14px">El progreso aparece al entrar en un sistema con Powerplay activo.</span>`;

  const colCard = c
    ? `<span class="ti" style="font-size:24px">Faltan ${nf(c.remaining)} t</span>
       <span style="display:flex;justify-content:space-between;align-items:baseline"><span class="soft nowrap" style="font-size:15px">${esc(siteName(c.name) || 'Construcción')}</span><span class="num cyan" style="font-size:24px">${pct(c.progress)}</span></span>
       <span class="bar"><span style="width:${(c.progress || 0) * 100}%;background:#2a7fa3"></span></span>`
    : '<span class="soft" style="font-size:14px">Sin construcciones de colonización en esta sesión.</span>';

  return `
  <div style="display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:12px;min-height:0">
   <div style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">
    <div class="pn" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:14px 0">
      ${idCell('Comandante', or(s.cmdr.name), `${nf(s.cmdr.credits)} CR`)}
      ${idCell('Nave', or(s.ship.name), `${shipName(s.ship.type, s.ship.typeLocalised)} · ${or(s.ship.ident)}`)}
      ${idCell(s.location.docked ? 'Atracado en' : 'Destino', clean(s.location.docked ? s.location.station : s.destination.name) || '—', s.location.docked ? (STATION_TYPES[s.location.stationType] || or(s.location.stationType)) : (s.destination.name ? 'Destino fijado' : 'Sin destino'))}
      ${idCell('Powerplay', or(pp.power), pp.rank != null ? `Rango ${pp.rank} · ${nf(pp.merits)} méritos` : '—', true, powerEmblem(pp.power, 40))}
    </div>
    <section class="pn hero">
      <div style="display:flex;flex-direction:column;gap:10px;min-width:0">
        <span class="eb" style="display:flex;align-items:center;gap:8px"><span class="dot on"></span>Ahora · cambia solo según el estado del juego</span>
        <span class="ti title">${esc(v.mode.label)}</span>
        <span class="soft nowrap" style="font-size:17px">${esc(nowText(s, v))}</span>
      </div>
      <div class="in accent" style="display:flex;flex-direction:column;gap:4px;padding:14px 16px">
        <span class="eb">Sección para este estado</span>
        <span class="va" style="font-size:22px">${esc((SECTIONS.find((x) => x.id === v.mode.section) || {}).label || '—')}</span>
        <span class="eb" style="font-size:10px;color:var(--dim)">${BUILT.has(v.mode.section) ? 'Salto automático disponible' : 'Sección aún no construida'}</span>
      </div>
    </section>
    <div style="flex:1;display:grid;grid-template-columns:380px minmax(0,1fr);gap:12px;min-height:0">
     <div style="display:flex;flex-direction:column;gap:12px;min-height:0">
      <section class="pn card">
        <span class="ti" style="font-size:16px">Estado de la nave</span>
        ${meter('Casco', hull != null ? pct(hull, 0) : '—', hull, hull != null && hull < 0.5 ? 'danger' : 'on')}
        ${meter('Escudos', s.status.flags.areShieldsUp ? 'Arriba' : (s.status.flags.areShieldsUp === false ? 'Caídos' : '—'), s.status.flags.areShieldsUp ? 1 : 0, 'on')}
        ${meter('Combustible', `${nf(f.main, 1)} / ${nf(f.cap, 0)} t`, f.ratio, f.ratio != null && f.ratio < 0.25 ? 'warn' : 'on')}
        ${meter('Carga', `${nf(s.cargo.count)} / ${nf(s.ship.cargoCapacity)} t`, s.ship.cargoCapacity ? s.cargo.count / s.ship.cargoCapacity : null, 'on')}
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
          ${stat('Tren', s.status.flags.isLandingGearDown ? 'Bajado' : 'Arriba')}${stat('Armas', s.status.flags.areHardpointsDeployed ? 'Fuera' : 'Dentro')}${stat('Salto máx.', `${nf(s.ship.maxJumpRange, 2)} al`)}
        </div>
      </section>
      ${controlsPanel()}
     </div>
      <section class="pn card">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Ruta trazada</span><span class="eb">${r.legs.length ? `${r.jumps} saltos · ${nf(r.distance, 1)} al · ${esc(r.destination)}` : ''}</span></div>
        <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${routeRows}</div>
        <span class="note" style="margin-top:auto">Desde NavRoute.json · cian = combustible recogible, ámbar = no recogible</span>
      </section>
    </div>
   </div>
   <aside class="pn" style="padding:14px;display:flex;flex-direction:column;gap:12px;min-height:0">
     <div class="in" style="padding:12px 14px"><span class="eb">Consola derecha</span><div class="ti" style="font-size:18px">Actividades</div></div>
     <div class="in accent" style="padding:16px;display:flex;flex-direction:column;gap:10px"><span class="eb">Powerplay · ${esc(clean(pp.system) || '—')}</span>${ppCard}</div>
     <div class="in" style="padding:16px;display:flex;flex-direction:column;gap:10px"><span class="eb">Colonización</span>${colCard}</div>
     <div class="in" style="flex:1;padding:16px;display:flex;flex-direction:column;gap:10px;min-height:0;overflow:hidden">
       <span class="ti" style="font-size:15px">Registro</span>
       <div style="display:grid;grid-template-columns:52px minmax(0,1fr);gap:9px 12px;font-size:14px;align-items:baseline">${log || '<span class="dim">—</span>'}</div>
     </div>
     <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
       ${stat('Saltos sesión', nf(s.session.jumps))}${stat('Distancia', `${nf(s.session.distance, 0)} al`)}${stat('Entregas', `${nf(s.session.deliveredToConstruction)} t`)}
     </div>
   </aside>
  </div>`;
}

/* ---------- ruta trazada compacta (Vuelo) ---------- */
function routeCard(r, perPage) {
  perPage = fitN('route', perPage);
  const head = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Ruta trazada</span>`;
  if (!r.legs.length) {
    return `<div class="in" style="flex:1;padding:14px;display:flex;flex-direction:column;gap:10px;min-height:0">${head}</div>
      <div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin ruta</span><span style="font-size:14px">Traza una en el mapa galáctico y aparecerá aquí.</span></div></div>`;
  }
  if (ui.routeKey !== r.destination + r.legs.length) { ui.routeKey = r.destination + r.legs.length; ui.routePage = 0; }
  const pages = Math.ceil(r.legs.length / perPage);
  ui.routePage = Math.min(ui.routePage || 0, pages - 1);
  const noScoop = r.legs.slice(1).filter((l) => l.scoopable === false).length;
  const rows = r.legs.slice(ui.routePage * perPage, (ui.routePage + 1) * perPage).map((l) => {
    const next = l.index === 1;
    const mark = l.here ? 'border-left:3px solid var(--amber);border-color:#8a5a1e' : next ? 'border-left:3px solid var(--cyan);border-color:var(--cyandim)' : '';
    return `<div class="in row" style="grid-template-columns:38px 36px minmax(0,1fr) 78px;height:40px;${mark}">
      <span class="num" style="padding-left:8px;font-size:13px;color:${l.here ? 'var(--amber)' : next ? 'var(--cyan)' : 'var(--eb)'}">${String(l.index).padStart(2, '0')}</span>
      <span class="starc ${l.scoopable === false ? 'no' : l.scoopable == null ? 'unk' : ''}" style="width:24px;height:24px;font-size:11px">${esc(or(l.starClass, '?')).slice(0, 2)}</span>
      <span class="va nowrap" style="font-size:15px">${esc(l.system)}${routeLiveBadge(l.system)}</span>
      <span class="num" style="text-align:right;padding-right:10px;font-size:14px">${l.here ? 'aquí' : `${nf(l.distance, 1)} al`}</span></div>`;
  }).join('');
  const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-pager="route" data-d="-1" ${ui.routePage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.routePage + 1}/${pages}</span><button type="button" class="pg" data-pager="route" data-d="1" ${ui.routePage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  return `<div class="in" style="flex:1;padding:14px;display:flex;flex-direction:column;gap:8px;min-height:0;overflow:hidden">
    ${head}${pager}</div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">
      ${stat('Saltos', nf(r.jumps))}${stat('Distancia', `${nf(r.distance, 0)} al`)}${stat('No recogibles', nf(noScoop), noScoop ? 'amber' : 'cyan')}
    </div>
    <span class="eb nowrap" style="font-size:11px">Destino · <span class="va" style="letter-spacing:0;text-transform:none;font-size:14px;color:var(--text,#fff)">${esc(r.destination)}</span></span>
    <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${rows}</div>
  </div>`;
}

/** Lo que otros comandantes han escaneado hace poco en un sistema de la ruta (EDDN). */
function routeLiveBadge(name) {
  const R = ui.snap && ui.snap.view.live && ui.snap.view.live.route;
  const x = R && R[String(name || '').toLowerCase()];
  if (!x || (!x.notable.length && !x.bio)) return '';
  const tags = [...x.notable, ...(x.bio ? [`Bio ×${x.bioSignals}`] : [])];
  return ` <span class="eb cyan" style="font-size:10px;letter-spacing:.04em" title="${esc(`Escaneado por otros (EDDN) ${liveAgo(x.t)}: ${tags.join(', ')}${x.bio ? ` (${x.bio} cuerpo${x.bio === 1 ? '' : 's'} con señales biológicas)` : ''}`)}">${esc(tags.slice(0, 2).join(' · '))}${tags.length > 2 ? ' …' : ''}</span>`;
}

/* ---------- revisión de controles (Puente de mando) ---------- */
const CTL_PAGE = 2;
const CTL_ORDER = { unbound: 0, hotas: 1, unsupported: 2, shared: 3, ok: 4 };
const CTL_STATUS = {
  unbound: ['Sin asignar', 'red'],
  hotas: ['Solo en mando', 'yellow'],
  unsupported: ['Tecla no enviable', 'yellow'],
  shared: ['Tecla compartida', 'yellow'],
  ok: ['Lista', 'cyan'],
};

function controlsPanel() {
  const c = ui.controls;
  const head = (right) => `<div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Controles</span>${right}</div>`;
  if (!c) return `<section class="pn card" style="flex:1;min-height:0">${head('')}<div class="empty">Leyendo tus controles…</div></section>`;
  if (c.error || !c.check) return `<section class="pn card" style="flex:1;min-height:0">${head('<button type="button" class="tab small" data-goto="controles">Guía</button>')}<div class="empty" style="flex-direction:column;gap:8px"><span class="red">${esc(c.error || 'Sin datos')}</span><span style="font-size:14px">Sin controles no se pueden pulsar los botones.</span><button type="button" class="tab" data-goto="controles">Preparar mis controles</button></div></section>`;
  const k = c.check;
  const groups = k.groups.map((g) => {
    const full = g.ready === g.total;
    return `<div class="in" style="padding:6px 10px;display:flex;justify-content:space-between;align-items:center;gap:6px">
      <span class="va nowrap" style="font-size:14px">${esc(g.name)}${g.soon ? ' <span class="eb dim" style="font-size:10px">entrega 3</span>' : ''}</span>
      <span class="num ${full ? 'cyan' : 'yellow'}" style="font-size:16px">${full ? '✓ ' : ''}${g.ready} / ${g.total}</span></div>`;
  }).join('');
  let body;
  if (!k.problems.length) {
    body = `<div class="empty" style="flex-direction:column;gap:6px"><span class="va cyan" style="font-size:18px">Todo listo</span><span style="font-size:14px">Todas las acciones que usa ED BUBBLE tienen tecla de teclado.</span></div>`;
  } else {
    const _pg_ctl = fitN('ctl', CTL_PAGE, '[data-ctlpage]'); const pages = Math.ceil(k.problems.length / _pg_ctl);
    ui.ctlPage = Math.min(ui.ctlPage || 0, pages - 1);
    const sorted = k.problems.slice().sort((a, b) => CTL_ORDER[a.status] - CTL_ORDER[b.status]);
    const rows = sorted.slice(ui.ctlPage * _pg_ctl, ui.ctlPage * _pg_ctl + _pg_ctl).map((p) => {
      const [txt, cls] = CTL_STATUS[p.status] || [p.status, 'yellow'];
      const sub = p.status === 'shared' ? `${esc(p.key)} · también ${esc(p.with.join(', '))}` : p.status === 'unsupported' ? esc(p.key) : esc(p.groups.join(' · '));
      return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--inline)">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="nowrap" style="font-size:15px">${esc(p.label)}</span><span class="eb dim" style="font-size:10px;letter-spacing:.08em;white-space:normal;line-height:1.25">${sub}</span></span>
        <span class="eb ${cls}" style="font-size:11px">${txt}</span></div>`;
    }).join('');
    const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-ctlpage="-1" ${ui.ctlPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.ctlPage + 1}/${pages}</span><button type="button" class="pg" data-ctlpage="1" ${ui.ctlPage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
    body = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="eb yellow">${k.problems.length} por revisar</span>${pager}</div><div style="display:flex;flex-direction:column;min-height:0">${rows}</div>`;
  }
  return `<section class="pn card" style="flex:1;min-height:0;overflow:hidden">
    ${head(`<span style="display:flex;align-items:center;gap:10px"><span class="eb dim">Preset ${esc(c.preset)}</span><button type="button" class="tab small" data-goto="controles">Guía</button></span>`)}
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">${groups}</div>
    ${body}
    <span class="note nowrap" style="margin-top:auto">Corrígelas en Opciones › Controles; se releen solas.</span>
  </section>`;
}

/* Potencias de Powerplay: emblema y retrato (de las capturas del juego de Adder) y su color en el mapa */
const POWERS = {
  'Aisling Duval': ['aisling', '#00ffff', 'Imperio'], 'Edmund Mahon': ['mahon', '#00ff1b', 'Alianza'], 'Li Yong-Rui': ['lyr', '#00ffc3', 'Independiente'],
  'Arissa Lavigny-Duval': ['ald', '#ff00ff', 'Imperio'], 'Nakato Kaine': ['kaine', '#d5ff00', 'Alianza'], 'Pranav Antal': ['antal', '#ffff00', 'Independiente'],
  'Yuri Grom': ['grom', '#ff9c00', 'Independiente'], 'Jerome Archer': ['archer', '#ff00ff', 'Federación'], 'Felicia Winters': ['winters', '#ffff00', 'Federación'],
  'Archon Delaine': ['delaine', '#ff0000', 'Independiente'], 'Zemina Torval': ['torval', '#00b7ff', 'Imperio'], 'Denton Patreus': ['patreus', '#00ffff', 'Imperio'],
};
const powerOf = (name) => (name && (POWERS[name] || POWERS[Object.keys(POWERS).find((k) => k.toLowerCase() === String(name).toLowerCase())])) || null;
/** Emblema de una potencia (img) o '' si no la conozco. */
function powerEmblem(name, size = 28) {
  const P = powerOf(name);
  return P ? `<img src="powers/${P[0]}.png" alt="" title="${esc(name)}" style="width:${size}px;height:${size}px;object-fit:contain;flex:none;vertical-align:middle">` : '';
}
function powerPortrait(name, size = 96) {
  const P = powerOf(name);
  return P ? `<img src="powers/${P[0]}-retrato.jpg" alt="" style="width:${size}px;height:${Math.round(size * 1.06)}px;object-fit:cover;flex:none;border:1px solid var(--line2);border-bottom:3px solid ${P[1]};border-radius:2px">` : '';
}

function idCell(label, value, sub, last, icon) {
  if (icon) return `<div style="display:flex;align-items:center;gap:12px;padding:0 18px;min-width:0;${last ? '' : 'border-right:1px solid var(--inline)'}">${icon}<span style="display:flex;flex-direction:column;min-width:0"><span class="eb">${esc(label)}</span><span class="va nowrap" style="font-size:19px">${esc(value)}</span><span class="eb nowrap" style="font-size:10px;color:var(--dim)">${esc(sub)}</span></span></div>`;
  return `<div style="display:flex;flex-direction:column;padding:0 18px;min-width:0;${last ? '' : 'border-right:1px solid var(--inline)'}"><span class="eb">${esc(label)}</span><span class="va nowrap" style="font-size:19px">${esc(value)}</span><span class="eb nowrap" style="font-size:10px;color:var(--dim)">${esc(sub)}</span></div>`;
}
function meter(label, value, ratio, cls) {
  return `<div style="display:flex;flex-direction:column;gap:6px"><div style="display:flex;justify-content:space-between"><span class="eb">${esc(label)}</span><span class="num" style="font-size:17px">${esc(value)}</span></div>${seg(ratio, cls)}</div>`;
}
function stat(label, value, cls = '') {
  const t = String(value == null ? '' : value);
  const size = t.length > 10 ? Math.max(11, Math.floor((18 * 10) / t.length)) : 18; // valores largos (población, créditos…): la letra se ajusta para que quepan enteros
  return `<div class="in stat"${t.length > 10 ? ` title="${esc(t)}"` : ''}><span class="eb" style="font-size:10px">${esc(label)}</span><span class="num ${cls}" style="font-size:${size}px">${esc(value)}</span></div>`;
}
/** Como stat, para nombres largos (sistemas): la letra se ajusta para que quepa entero y el nombre completo sale al pasar el ratón. */
function statName(label, value, chars = 18, style = '') {
  const v = String(value || '—');
  const size = Math.max(12, Math.min(18, Math.floor((18 * chars) / Math.max(v.length, 1))));
  return `<div class="in stat" title="${esc(v)}" style="${style}"><span class="eb" style="font-size:10px">${esc(label)}</span><span class="num" style="font-size:${size}px">${esc(v)}</span></div>`;
}
function nowText(s, v) {
  const st = clean(s.location.station);
  switch (v.mode.key) {
    case 'docked': return `En ${st || 'una estación'} · ${clean(s.location.system) || ''}`;
    case 'supercruise': return s.destination.name ? `Hacia ${clean(s.destination.name)}` : `En ${clean(s.location.system) || ''}`;
    case 'approach': return `Atraque concedido en ${clean(s.docking.station)} · plataforma ${s.docking.pad}`;
    case 'dockrange': return v.mode.distance != null ? `${clean(v.mode.target) || 'Destino'} a ${nf(v.mode.distance / 1000, 1)} km · pide atraque` : `${clean(v.mode.target) || 'Estación'} · distancia desconocida · pide atraque si te deja`;
    case 'jump': return `Saltando a ${s.fsdTarget.name || '…'}`;
    case 'landed': return `En ${clean(s.location.body) || 'superficie'}`;
    default: return clean(s.location.body) || clean(s.location.system) || '';
  }
}
