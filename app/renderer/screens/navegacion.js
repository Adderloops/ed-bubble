'use strict';

const tx = (es, vars) => t(es, vars); // alias: dentro de las funciones de esta pantalla «t» es el objetivo de FSD (variable local)

/* ---------- Navegación: dónde estoy y adónde voy ---------- */
const NAV_PAGE = 13;

function screenNavegacion(s, v) {
  const L = s.location; const r = v.route;
  const sys = clean(L.system);
  const [scTxt, scCls] = v.scoopableHere == null ? ['—', 'dim'] : v.scoopableHere ? ['Recogible', 'cyan'] : ['No recogible', 'amber'];
  const where = L.docked ? `Atracado en ${siteName(L.station)}` : L.landed ? `Aterrizado en ${clean(L.body)}` : clean(L.body) ? `Cerca de ${clean(L.body)}` : 'En el espacio';
  const nb = ui.navFeedback && Date.now() - ui.navFeedback.at < 3000 ? ui.navFeedback.text : '';
  const linkBtn = (site, label) => `<button type="button" class="nav-btn" data-link="${site}" ${sys ? '' : 'disabled'}>${label}</button>`;
  const sysCard = `
    <section class="pn card" style="border-left:3px solid var(--amber)">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="eb">Sistema actual</span><span class="eb dim">Journal · ${hhmm(s.connection.lastEventAt)} UTC</span></div>
      <span class="ti nowrap" style="font-size:30px">${esc(sys || '—')}</span>
      <span class="soft nowrap" style="font-size:15px">${esc(where)}</span>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
        ${stat('Estrella', or(L.starClass))}${stat('Combustible', scTxt, scCls)}${stat('Población', nf(L.population))}${stat('Seguridad', tr(L.security))}
      </div>
      <div class="kv" style="font-size:15px">
        <span class="eb" style="font-size:10px">Alianza</span><span>${esc(tr(L.allegiance))}</span>
        <span class="eb" style="font-size:10px">Gobierno</span><span>${esc(tr(L.government))}</span>
        <span class="eb" style="font-size:10px">Economía</span><span>${esc(tr(L.economy))}${L.secondEconomy ? ' / ' + esc(tr(L.secondEconomy)) : ''}</span>
        <span class="eb" style="font-size:10px">Facción</span><span class="nowrap">${esc(or(L.faction))} · ${esc(tr(L.factionState))}</span>
        <span class="eb" style="font-size:10px">Powerplay</span><span class="amber">${esc(tr(L.powerplayState))}${L.controllingPower ? ' · ' + esc(L.controllingPower) : ''}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
        <button type="button" class="nav-btn" data-copy="1" ${sys ? '' : 'disabled'}>Copiar nombre</button>${linkBtn('inara', 'Inara')}${linkBtn('spansh', 'Spansh')}${linkBtn('edsm', 'EDSM')}
      </div>
      <span class="eb cyan" style="min-height:14px">${esc(nb)}</span>
    </section>`;
  const t = s.fsdTarget;
  const tScoop = t.starClass ? /^[KGBFOAM](_|$)/.test(t.starClass) : null;
  const targetCard = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Objetivo de salto</span>
      ${t.name ? `<div style="display:flex;align-items:center;gap:14px">
          <span class="starc ${tScoop === false ? 'no' : tScoop == null ? 'unk' : ''}" style="width:40px;height:40px;border-radius:20px;font-size:14px">${esc(or(t.starClass, '?')).slice(0, 3)}</span>
          <span style="display:flex;flex-direction:column;min-width:0"><span class="ti nowrap" style="font-size:22px">${esc(t.name)}</span><span class="eb ${tScoop === false ? 'amber' : tScoop ? 'cyan' : 'dim'}">${tScoop == null ? 'Estrella desconocida' : tScoop ? 'Combustible recogible' : 'Combustible no recogible'}${t.remainingJumps != null ? ` · quedan ${t.remainingJumps} saltos` : ''}</span></span>
        </div>` : '<span class="soft" style="font-size:15px">Sin objetivo. Fíjalo en el mapa galáctico o con "Siguiente sistema".</span>'}
    </section>`;
  const searchCard = searchPanel(s);

  let routeBody;
  if (!r.legs.length) {
    routeBody = '<div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:20px;color:var(--soft)">Sin ruta trazada</span><span style="font-size:14px">Traza una en el mapa galáctico y aparecerá aquí.</span></div>';
  } else {
    if (ui.navRouteKey !== r.destination + r.legs.length) { ui.navRouteKey = r.destination + r.legs.length; ui.navPage = 0; }
    const fp = v.fuelPlan;
    // sin recolector: combustible con el que llegas a cada sistema (en lugar de "recogible")
    const after = fp ? new Map(fp.legs.map((x) => [x.index, x.fuelAfter])) : null;
    const fuelCol = (l) => {
      if (after) {
        if (l.here) return `<span class="num soft">${nf(fp.have, 1)} t</span>`;
        const f = after.get(l.index);
        return f == null ? '<span></span>' : f < 0 ? '<span class="eb red">no llegas</span>' : `<span class="num ${f < 2 ? 'yellow' : 'cyan'}">${nf(f, 1)} t</span>`;
      }
      return `<span class="eb" style="color:${l.scoopable === false ? 'var(--amber)' : l.scoopable ? 'var(--cyan)' : 'var(--dim)'}">${l.scoopable === false ? 'No recogible' : l.scoopable ? 'Recogible' : 'Desconocida'}</span>`;
    };
    const per = fitN('nav', fp && !fp.ok ? 10 : NAV_PAGE);
    const pages = Math.ceil(r.legs.length / per);
    ui.navPage = Math.min(ui.navPage || 0, pages - 1);
    let acc = 0; const cum = r.legs.map((l) => { acc += l.here ? 0 : (l.distance || 0); return acc; });
    const rows = r.legs.slice(ui.navPage * per, (ui.navPage + 1) * per).map((l) => {
      const next = l.index === 1 && r.legs[0].here;
      const short = fp && fp.shortAt != null && l.index >= fp.shortAt;
      const mark = l.here ? 'border-left:3px solid var(--amber);border-color:#8a5a1e' : next ? 'border-left:3px solid var(--cyan);border-color:var(--cyandim)' : '';
      return `<div class="in row" style="grid-template-columns:52px 44px minmax(0,1fr) 150px 110px 120px;height:44px;${mark}${short ? 'background:rgba(255,75,75,.08);' : ''}">
        <span class="num" style="padding-left:12px;color:${l.here ? 'var(--amber)' : next ? 'var(--cyan)' : 'var(--eb)'}">${String(l.index).padStart(2, '0')}</span>
        <span class="starc ${l.scoopable === false ? 'no' : l.scoopable == null ? 'unk' : ''}">${esc(or(l.starClass, '?')).slice(0, 3)}</span>
        <span class="va nowrap" style="font-size:17px">${esc(l.system)}${l.here ? ' <span class="eb amber" style="font-size:10px">aquí</span>' : next ? ' <span class="eb cyan" style="font-size:10px">siguiente</span>' : ''}${fp && fp.shortAt === l.index ? ' <span class="eb red" style="font-size:10px">sin combustible</span>' : ''}${fp && !fp.ok && ui.fuelStops[l.system] ? ' <span class="eb yellow" style="font-size:10px">⛽ repostar</span>' : ''}${routeLiveBadge(l.system)}</span>
        ${fuelCol(l)}
        <span class="num" style="text-align:right">${l.here ? '—' : `${nf(l.distance, 2)} al`}</span>
        <span class="num soft" style="text-align:right;padding-right:14px">${nf(cum[l.index], 1)} al</span></div>`;
    }).join('');
    const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-pager="nav" data-d="-1" ${ui.navPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.navPage + 1}/${pages}</span><button type="button" class="pg" data-pager="nav" data-d="1" ${ui.navPage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
    const noScoop = r.legs.filter((l) => !l.here && l.scoopable === false).length;
    routeBody = `
      <div class="in" style="padding:12px 14px 6px;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="eb amber">${esc(routeProgressText(r))}</span><span class="eb dim">Combustible: <span class="cyan">●</span> recogible · <span class="amber">●</span> no recogible</span></div>
        ${routeGraph(r, 920, true)}
      </div>
      ${fp && !fp.ok ? fuelBlock(s, v) : ''}
      <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) minmax(0,2fr);gap:8px">
        ${stat('Saltos', nf(r.jumps))}${stat('Distancia', `${nf(r.distance, 1)} al`)}${stat('No recogibles', nf(noScoop), noScoop ? 'amber' : 'cyan')}${statName('Destino', r.destination, 21)}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span class="eb dim" style="display:grid;grid-template-columns:52px 44px minmax(0,1fr) 150px;width:calc(100% - 330px)"><span style="padding-left:12px">#</span><span>Estr.</span><span>Sistema</span><span>${fp ? 'Combustible al llegar' : ''}</span></span>${pager}
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${rows}</div>
      <span class="note" style="margin-top:auto">Desde NavRoute.json · salto y distancia acumulada · cian = combustible recogible, ámbar = no recogible</span>`;
  }

  const NSP = v.neutron;
  if (NSP && !ui.navSeenN) { ui.navSeenN = true; ui.navTab = 'spansh'; } else if (!NSP) ui.navSeenN = false; // con una ruta de Spansh activa, esa pestaña va primero y se abre sola
  const spTab = `<button type="button" class="tab ${ui.navTab === 'spansh' ? 'on' : ''}" data-navtab="spansh">${NSP ? `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--cyan);margin-right:6px"></span>Ruta de Spansh · <span>${esc(NSP.to)}</span>` : 'Rutas de Spansh'}</button>`;
  const gameWarn = NSP && ui.navTab === 'route' ? `<div style="display:flex;align-items:center;gap:12px;padding:10px 14px;border:1px solid var(--amber);background:rgba(255,176,46,.1)"><span class="amber" style="font-weight:800;letter-spacing:.06em;font-size:13px">ESTA ES LA RUTA DEL JUEGO, NO LA DE SPANSH</span><span class="soft" style="flex:1;min-width:0;font-size:13px">${r.legs.length ? tx('El juego tiene trazados {n} saltos hasta <b>{d}</b>.', { n: nf(r.jumps), d: esc(r.destination) }) : tx('El juego no tiene ninguna ruta trazada.')} ${NSP.jumpsLeft === 1 ? tx('Tu ruta de Spansh a <b>{d}</b> tiene {n} salto por delante.', { d: esc(NSP.to), n: nf(NSP.jumpsLeft) }) : tx('Tu ruta de Spansh a <b>{d}</b> tiene {n} saltos por delante.', { d: esc(NSP.to), n: nf(NSP.jumpsLeft) })}</span><button type="button" class="tab nowrap" style="color:var(--cyan)" data-navtab="spansh">Ver la ruta de Spansh</button></div>` : '';
  return `
  <div style="display:grid;grid-template-columns:600px minmax(0,1fr);gap:12px;min-height:0">
    <div style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">${sysCard}${targetCard}${searchCard}</div>
    <section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;gap:8px;align-items:center">
        ${NSP ? spTab : ''}<button type="button" class="tab ${ui.navTab === 'route' ? 'on' : ''}" data-navtab="route">${NSP ? 'Ruta del juego' : 'Ruta trazada'}</button>
        <button type="button" class="tab ${ui.navTab === 'explo' ? 'on' : ''}" data-navtab="explo">Exploración</button>
        ${NSP ? '' : spTab}
        ${rarosTabButton(v)}
        ${ui.sel ? `<button type="button" class="tab ${ui.navTab === 'system' ? 'on' : ''}" data-navtab="system"><span class="nowrap" style="max-width:420px;display:inline-block;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom">${esc(ui.sel.name)}</span></button>` : ''}
        <span style="margin-left:auto">${plotLine()}</span>
      </div>
      ${gameWarn}
      ${ui.navTab === 'system' && ui.sel ? systemDetail(s) : ui.navTab === 'spansh' ? neutronBody(s, v) : ui.navTab === 'raros' ? rarosTab(s, v) : ui.navTab === 'explo' ? exploTab(s, v) : routeBody}
    </section>
  </div>`;
}

/* ---------- buscador (Spansh) y ficha de sistema ---------- */
const distTo = (a, b) => (a && b ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) : null);
const ls = (d) => (d == null ? '—' : d >= 100000 ? `${nf(d / 1000, 0)} mil ls` : `${nf(d, 0)} ls`);

function searchPanel(s) {
  const q = ui.search;
  const here = s.location.starPos;
  let list;
  if (q.error) list = `<div class="empty"><span class="red">${esc(q.error)}</span></div>`;
  else if (q.q.trim().length < 3) list = '<div class="empty" style="font-size:14px">Escribe al menos 3 letras del nombre del sistema.</div>';
  else if (q.loading && !q.results.length) list = busyBox();
  else if (!q.results.length) list = '<div class="empty">Sin resultados.</div>';
  else {
    list = q.results.map((r, i) => {
      const d = distTo(here, r.pos);
      const on = ui.sel && ui.sel.name.toLowerCase() === r.name.toLowerCase();
      return `<button type="button" class="pick ${on ? 'on' : ''}" data-pick="${i}"><span class="nowrap">${esc(r.name)}</span><span class="num soft">${d != null ? `${nf(d, d < 100 ? 2 : 1)} al` : ''}</span></button>`;
    }).join('');
  }
  return `
    <section class="pn card" style="flex:1;min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Buscar sistema</span><span class="eb dim">Spansh</span></div>
      <input id="nav-search" class="search" type="text" spellcheck="false" autocomplete="off" placeholder="Nombre del sistema…" value="${esc(q.q)}">
      <div style="display:flex;flex-direction:column;gap:4px;min-height:0;overflow:hidden">${list}</div>
    </section>`;
}

const PLOT_ERRORS = {
  cancelled: 'Cancelado', 'not-confirmed': 'El juego no confirmó la ruta (revisa el mapa)', 'focus-lost': 'El juego perdió el foco: detenido',
  'focus-failed': 'No he podido traer el juego al frente', 'game-not-running': 'El juego no está abierto', 'no-key': 'Faltan teclas (mira Controles en el Puente)',
  'plot-busy': 'Ya se está trazando una ruta', timeout: 'El ayudante de teclas no responde',
};

/** Pestañas de construcciones: primero las que están en curso, luego las terminadas o fallidas; la elegida siempre se ve. */
function depotTabs(depots, sel) {
  const done = (x) => x.complete || x.failed || (x.progress || 0) >= 1;
  const list = [...depots.filter((x) => !done(x)), ...depots.filter(done)];
  const shown = list.slice(0, 6);
  if (sel && !shown.includes(sel)) shown[shown.length - 1] = sel;
  return shown;
}

/** Construcción de colonización tuya con ese nombre (para saber qué se construye: Dodec, asentamiento…). */
function depotByName(name) {
  const n = String(siteName(name) || '').toLowerCase().trim();
  const D = ui.snap && ui.snap.view.col && ui.snap.view.col.depots;
  return n && D ? D.find((d) => String(siteName(d.name) || '').toLowerCase().trim() === n) || null : null;
}
/**
 * Icono de una estación. Las que están en construcción llevan el icono de lo que se construye (si es tuya y se
 * puede deducir) en color ámbar con borde discontinuo, para distinguirlas de las terminadas.
 */
/** Nota bajo el nombre de una estación: obra parada, tipo sin confirmar o visto en el juego. */
function stNote(st) {
  if (st.staleSince) return ` · sin datos desde ${esc(st.staleSince.slice(5, 7))}/${esc(st.staleSince.slice(0, 4))}`;
  if (st.guess && !st.live) return ' · sin confirmar';
  return '';
}
function stTip(st) {
  const t = st.staleSince ? `Sigue en obras en el juego (lleva el prefijo «Construction Site»), pero Spansh no tiene datos desde el ${st.staleSince}: obra parada o abandonada, o nadie con EDMC ha pasado por allí.`
    : st.guess && !st.live ? `Spansh no sabe el tipo exacto${st.body ? ` (está en ${st.body})` : ''}. Se confirma en cuanto tú o alguien con EDMC atraque o se acerque.`
    : st.live ? 'Corregido con lo que ha visto el juego (tu diario o EDDN).' : '';
  return t ? ` title="${esc(t)}"` : '';
}

function stationImg(icon, opts, size) {
  let building = /^Construcción|ConstructionDepot|Construction/i.test(`${opts.label || ''} ${opts.type || ''} ${opts.name || ''}`);
  let title = opts.label || '';
  if (building) {
    const d = depotByName(opts.name);
    if (d && d.build) icon = d.build.icon;
    // terminada en el juego aunque Spansh aún la tenga como construcción
    if (d && (d.complete || (d.progress || 0) >= 1)) { building = false; title = d.build ? d.build.name : title; } else title = d && d.build ? `En construcción: ${d.build.name}` : 'En construcción';
  }
  else {
    // terminada y tuya: el icono de lo que se construyó (Spansh aún no sabe el tipo exacto)
    const d = /^(Estación (de superficie|orbital)|Asentamiento)$/.test(opts.label || '') ? depotByName(opts.name) : null;
    if (d && d.build) { icon = d.build.icon; title = d.build.name; }
  }
  if (!icon) return '';
  return `<img src="icons/${icon}.png" alt="" class="stimg${building ? ' building' : ''}" title="${esc(title)}" style="width:${size}px;height:${size}px;object-fit:contain">`;
}

/** Botones «Ruta» (traza la ruta a ese sistema y deja la estación como destino final) y «Copiar» (el sistema). */
function trRowBtns(x, extra) {
  const here = ui.snap && clean(ui.snap.state.location.system || '').toLowerCase() === String(x.system || '').toLowerCase();
  const dis = here || (ui.plot && ui.plot.running) || !plotReady();
  const tip = here ? 'Ya estás en ese sistema' : !plotReady() ? 'Tienes que asignar en el juego las teclas para trazar ruta: mira Teclas pendientes en Ajustes' : `Trazar ruta a ${x.system}`;
  const d = (k, val) => (val != null && val !== '' ? ` data-${k}="${esc(String(val))}"` : '');
  return `<span style="display:flex;gap:4px"><button type="button" class="tab small" data-trplot="1"${d('sys', x.system)}${d('st', x.station)}${d('dist', x.distance)}${d('ls', x.ls)}${d('pad', x.pad)}${d('price', extra && extra.price)}${d('supply', extra && extra.supply)}${d('comm', extra && extra.comm)}${d('action', extra && extra.action)}${d('label', extra && extra.label)} ${dis ? 'disabled' : ''} title="${esc(tip)}">${here ? 'Aquí' : 'Ruta'}</button><button type="button" class="tab small" data-copy="1" data-name="${esc(x.system)}" title="Copiar el sistema">Copiar</button></span>`;
}

function plotLine() {
  const p = ui.plot;
  if (!p) return '';
  if (p.running) return `<span style="display:flex;align-items:center;gap:10px"><span class="eb yellow">Trazando · ${esc(p.text || '')}</span><button type="button" class="pg" data-plotcancel="1" style="width:auto;padding:0 10px;font-family:Rajdhani;font-size:12px;font-weight:700;letter-spacing:.08em">CANCELAR</button></span>`;
  if (Date.now() - (p.at || 0) > 8000) return '';
  return p.ok ? `<span class="eb cyan">Ruta trazada a ${esc(p.target)}</span>` : `<span class="eb red">No trazada: ${esc(PLOT_ERRORS[p.error] || p.error)}</span>`;
}

function plotReady() {
  const c = ui.controls && ui.controls.check;
  const g = c && c.groups.find((x) => x.name === 'Trazar ruta');
  return g ? g.ready === g.total : false;
}

function systemDetail(s) {
  const sel = ui.sel;
  if (sel.loading) return busyBox('Consultando Spansh…');
  if (sel.error) return `<div class="empty" style="flex-direction:column;gap:6px"><span class="red">${esc(sel.error)}</span><span style="font-size:14px">Reintenta en unos segundos.</span></div>`;
  const y = sel.system;
  const isHere = s.location.system && sel.name.toLowerCase() === s.location.system.toLowerCase();
  const missing = !plotReady() && ui.controls && ui.controls.check ? ui.controls.check.problems.filter((p) => p.groups.includes('Trazar ruta')).map((p) => p.label) : [];
  const head = (extra) => `${missing.length ? `<div class="in" style="padding:8px 12px;border-color:#5a4524"><span class="eb yellow">Trazar ruta desactivado · falta tecla de teclado para: ${esc(missing.join(', '))} (Opciones › Controles)</span></div>` : ''}
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px">
      <div style="display:flex;flex-direction:column;gap:4px;min-width:0">
        <span class="ti nowrap" style="font-size:28px">${esc(sel.name)}</span>
        ${extra}
      </div>
      <div style="display:flex;gap:8px;flex:none">
        <button type="button" class="nav-btn" style="width:120px" data-copy="1" data-name="${esc(sel.name)}">Copiar</button>
        <button type="button" class="nav-btn" style="width:100px" data-link="inara" data-name="${esc(sel.name)}">Inara</button>
        <button type="button" class="nav-btn" style="width:100px" data-link="spansh" data-name="${esc(sel.name)}" data-address="${esc(y && y.id64)}">Spansh</button>
        <button type="button" class="plot-btn" data-plot="1" ${isHere || (ui.plot && ui.plot.running) || !plotReady() ? 'disabled' : ''} title="${isHere ? 'Ya estás en este sistema' : !plotReady() ? 'Faltan teclas para trazar ruta: mira Controles en el Puente de mando' : 'Abre el mapa galáctico y traza la ruta'}">Trazar ruta${isHere ? '' : plotFalta()}</button>
      </div>
    </div>`;
  if (!y) return `${head('<span class="eb yellow">Spansh no conoce este sistema</span>')}<div class="empty" style="font-size:14px">Puedes trazar la ruta igualmente si el nombre es exacto.</div>`;

  const d = y.distance != null ? y.distance : distTo(s.location.starPos, y.pos);
  const scoop = y.starClass ? /^[KGBFOAM](_|$)/.test(y.starClass) : null;
  const pp = y.powers.length ? `${y.powers.map(esc).join(', ')} · ${tr(y.powerState)}` : tr(y.powerState) || '—';
  const conflict = y.conflict.length ? ` · ${y.conflict.map((c) => `${esc(c.power)} ${nf(c.progress * 100, 1)} %`).join(', ')}` : '';
  const upd = y.updatedAt ? `Spansh · actualizado ${String(y.updatedAt).slice(0, 10)}` : 'Spansh';
  const extra = `<span class="eb">${d != null ? `A ${nf(d, d < 100 ? 2 : 1)} al de ti` : 'Distancia desconocida'}${y.needsPermit ? ' · <span class="red">requiere permiso</span>' : ''} · ${esc(upd)}</span>`;

  const stats = `
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
      ${stat('Estrella', or(y.starClass), scoop === false ? 'amber' : scoop ? 'cyan' : '')}${stat('Combustible', scoop == null ? '—' : scoop ? 'Recogible' : 'No recogible', scoop === false ? 'amber' : scoop ? 'cyan' : 'dim')}${stat('Población', nf(y.population))}${stat('Seguridad', tr(y.security))}
      ${stat('Alianza', tr(y.allegiance))}${stat('Gobierno', tr(y.government))}${stat('Economía', tr(y.economy))}${stat('Economía 2.ª', tr(y.secondEconomy))}
    </div>
    <div class="in" style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:12px"><span class="eb">Powerplay</span><span class="amber nowrap" style="font-size:16px">${pp}${conflict}</span></div>`;

  const tabs = [['stations', `Estaciones · ${ui.sysKinds.length || ui.sysLarge ? `${y.stations.filter((st) => (!ui.sysKinds.length || ui.sysKinds.includes(st.label)) && (!ui.sysLarge || st.pad === 'L')).length}/` : ''}${y.stations.length}`], ['factions', `Facciones · ${y.factions.length}`], ['bodies', `Cuerpos · ${y.bodyCount}`], ['spansh', 'Ruta de Spansh hasta aquí']];
  const { bar, shown, filtering } = stationFilter(y.stations, 'sys');
  const spTab = ui.sysTab === 'spansh';
  const filterBar = ui.sysTab === 'stations' && y.stations.length > 1 ? bar : '';
  const per = fitN(`sys_${ui.sysTab}`, { stations: 7, factions: 9, bodies: 11, spansh: 7 }[ui.sysTab], '[data-pager="sys"]');
  const items = spTab ? [] : ui.sysTab === 'stations' ? shown : ui.sysTab === 'factions' ? y.factions : y.bodies;
  const pages = Math.max(1, Math.ceil(items.length / per));
  ui.sysPage = Math.min(ui.sysPage, pages - 1);
  const slice = items.slice(ui.sysPage * per, (ui.sysPage + 1) * per);
  let rows;
  if (!items.length) rows = `<div class="empty">${ui.sysTab === 'stations' ? (filtering ? 'Ninguna estación con este filtro.' : 'Sin estaciones conocidas.') : ui.sysTab === 'factions' ? 'Sin facciones (sistema sin poblar).' : 'Sin cuerpos registrados.'}</div>`;
  else if (ui.sysTab === 'stations') {
    rows = slice.map((st) => {
      const sv = st.services;
      const chip = (on, t) => (on ? `<span class="svc">${t}</span>` : '');
      return `<div class="in row" style="grid-template-columns:64px minmax(0,1fr) 64px 110px 250px;height:64px">
        <span style="display:flex;justify-content:center">${stationImg(st.icon, { label: st.label, type: st.type, name: st.name }, 48) || '<span class="starc unk">?</span>'}</span>
        <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:17px">${esc(siteName(st.name))}</span><span class="eb nowrap" style="font-size:10px"${stTip(st)}>${esc(st.label)}${stNote(st)}${st.faction ? ` · ${esc(st.faction)}` : ''}</span></span>
        <span class="pad pad-${st.pad || 'x'}">${st.pad || '?'}</span>
        <span class="num" style="text-align:right">${ls(st.distance)}</span>
        <span style="display:flex;gap:4px;justify-content:flex-end;padding-right:10px;flex-wrap:nowrap">${chip(sv.market, 'Mercado')}${chip(sv.shipyard, 'Astillero')}${chip(sv.outfitting, 'Equipam.')}</span>
      </div>`;
    }).join('');
  } else if (ui.sysTab === 'factions') {
    rows = slice.map((f) => `<div class="in row" style="grid-template-columns:minmax(0,1fr) 220px 150px 200px;height:52px;${f.controlling ? 'border-left:3px solid var(--amber)' : ''}">
        <span style="display:flex;flex-direction:column;min-width:0;padding-left:12px"><span class="va nowrap" style="font-size:16px">${esc(f.name)}</span><span class="eb" style="font-size:10px">${f.controlling ? '<span class="amber">Controla el sistema</span> · ' : ''}${esc(tr(f.allegiance))}</span></span>
        <span style="display:flex;align-items:center;gap:8px"><span class="bar" style="flex:1;height:8px"><span style="width:${(f.influence || 0) * 100}%;background:${f.controlling ? 'var(--amber)' : '#2a7fa3'}"></span></span><span class="num" style="width:62px;text-align:right">${nf((f.influence || 0) * 100, 1)} %</span></span>
        <span class="soft" style="text-align:right">${esc(tr(f.state))}</span>
        <span class="soft nowrap" style="text-align:right;padding-right:12px">${esc(tr(f.government))}</span>
      </div>`).join('');
  } else {
    const short = (n) => (n.toLowerCase().startsWith(y.name.toLowerCase()) ? n.slice(y.name.length).trim() || n : n);
    rows = slice.map((b) => `<div class="in row" style="grid-template-columns:minmax(0,1fr) 300px 130px;height:40px">
        <span class="va nowrap" style="font-size:16px;padding-left:12px">${b.mainStar ? '★ ' : ''}${esc(short(b.name) || b.name)}</span>
        <span class="soft nowrap">${esc(tr(b.subtype || b.type) || '—')}</span>
        <span class="num" style="text-align:right;padding-right:12px">${ls(b.distance)}</span>
      </div>`).join('');
  }
  const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-pager="sys" data-d="-1" ${ui.sysPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.sysPage + 1}/${pages}</span><button type="button" class="pg" data-pager="sys" data-d="1" ${ui.sysPage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  return `${head(extra)}${stats}
    <div style="display:flex;gap:8px;align-items:center">${tabs.map(([k, t]) => `<button type="button" class="tab small ${ui.sysTab === k ? 'on' : ''}" data-systab="${k}">${t}</button>`).join('')}<span style="margin-left:auto">${pager}</span></div>${filterBar}
    ${spTab ? `<div style="display:flex;flex-direction:column;gap:10px;min-height:0">${spanshForm(s, false, sel.name)}</div>` : `<div style="display:flex;flex-direction:column;gap:4px;min-height:0">${rows}</div>`}`;
}
