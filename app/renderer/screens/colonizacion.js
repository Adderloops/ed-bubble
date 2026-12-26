'use strict';

/* ---------- Colonización ---------- */
const COL_PAGE = 14;

function screenColonizacion(s, v) {
  ravenEnsure();
  if (ui.colMode !== 'plan' && !v.col.depots.some((d) => !ravenHideDepot(d)) && ravenActive().length) return screenColObras(s, v);
  if (ui.colMode === 'plan' || (!v.col.depots.some((d) => !ravenHideDepot(d)) && ui.colMode !== 'obras')) return screenColPlan(s, v);
  return screenColObras(s, v);
}

/* ---------- Colonización: planificar una construcción ---------- */
const PLAN_PAGE = 11;
const LOC_ES = { orbital: 'Orbital', surface: 'Superficie' };
function screenColPlan(s, v) {
  const c = v.col;
  if (!ui.colCosts && window.edbubble && window.edbubble.colCosts) { ui.colCosts = 'loading'; window.edbubble.colCosts().then((r) => { ui.colCosts = r; render(); }).catch(() => { ui.colCosts = null; }); }
  const all = Array.isArray(ui.colCosts) ? ui.colCosts : [];
  const list = all.filter((b) => ui.planLoc === 'all' || b.location === ui.planLoc);
  const _pg_plan = fitN('plan', PLAN_PAGE); const pages = Math.max(1, Math.ceil(list.length / _pg_plan));
  ui.planPage = Math.min(ui.planPage, pages - 1);
  const cap = c.capacity || 0;
  const sel = list.find((b) => b.key === ui.planSel) || list[0];
  const head = `<section class="pn card" style="gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
        <span style="display:flex;flex-direction:column;gap:2px"><span class="ti" style="font-size:20px">Planificar una construcción</span><span class="eb dim">Mercancías de referencia por tipo · el juego puede pedir algo más o algo menos, y el puerto primario cuesta más</span></span>
        <span style="display:flex;gap:8px;align-items:center">${[['all', 'Todas'], ['orbital', 'Orbitales'], ['surface', 'Superficie']].map(([k, t]) => `<button type="button" class="tab small ${ui.planLoc === k ? 'on' : ''}" data-planloc="${k}">${t}</button>`).join('')}
        <button type="button" class="tab small" data-colmode="obras">‹ Mis construcciones</button></span>
      </div>
    </section>`;
  const rows = list.slice(ui.planPage * _pg_plan, (ui.planPage + 1) * _pg_plan).map((b) => `<button type="button" class="in plan-row ${sel && b.key === sel.key ? 'sel' : ''}" data-plansel="${esc(b.key)}">
      <span style="display:flex;flex-direction:column;min-width:0;text-align:left"><span class="va nowrap" style="font-size:16px">${esc(b.name)}</span><span class="eb dim" style="font-size:10px">${esc(LOC_ES[b.location] || b.location)} · nivel ${b.tier}</span></span>
      <span class="num soft" style="text-align:right">${nf(b.total)} t</span>
      <span class="num cyan" style="text-align:right">${cap ? `≈ ${nf(Math.ceil(b.total / cap))}` : '—'}</span>
    </button>`).join('') || `<div class="empty">${ui.colCosts === 'loading' ? 'Cargando…' : 'Sin datos de costes.'}</div>`;
  const listCard = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div class="plan-row head"><span class="eb">Tipo</span><span class="eb" style="text-align:right">Total</span><span class="eb" style="text-align:right">Viajes${cap ? ` (${nf(cap)} t)` : ''}</span></div>
      <div style="display:flex;flex-direction:column;gap:4px">${rows}</div>
      <span style="display:flex;justify-content:space-between;align-items:center;margin-top:auto"><span class="eb dim" style="font-size:10px">Datos: Raven Colonial / SrvSurvey (GPLv3)</span>${pager2('plan', ui.planPage, pages)}</span>
    </section>`;
  let detail = '<div class="empty">Elige un tipo de construcción.</div>';
  if (sel) {
    const max = Math.max(1, ...sel.cargo.map((x) => x.t));
    detail = `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><span style="display:flex;flex-direction:column;gap:2px;min-width:0"><span class="ti" style="font-size:22px">${esc(sel.name)}</span><span class="eb dim">${esc(sel.en)} · ${esc(LOC_ES[sel.location] || sel.location)} · nivel ${sel.tier}</span></span></div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Total', `${nf(sel.total)} t`, 'amber')}${stat('Mercancías', nf(sel.cargo.length))}${stat(`Viajes${cap ? ` (${nf(cap)} t)` : ''}`, cap ? `≈ ${nf(Math.ceil(sel.total / cap))}` : '—', 'cyan')}</div>
      <div style="display:flex;flex-direction:column;gap:3px">${sel.cargo.map((x) => `<div class="plan-cargo"><span class="nowrap">${esc(x.name)}</span><span class="bar" style="height:6px"><span style="width:${(x.t / max) * 100}%;background:var(--amber)"></span></span><span class="num" style="text-align:right">${nf(x.t)} t</span></div>`).join('')}</div>`;
  }
  return `<div style="display:flex;flex-direction:column;gap:12px;min-height:0;height:100%">${head}
    <div style="flex:1;display:grid;grid-template-columns:minmax(0,1fr) 560px;gap:12px;min-height:0">${listCard}<section class="pn card" style="min-height:0;overflow:hidden">${detail}</section></div></div>`;
}

function screenColObras(s, v) {
  const c = { ...v.col, depots: v.col.depots.filter((d) => !ravenHideDepot(d)) }; // sin las que Raven ya da por terminadas
  const act = ravenActive();
  const shop = act.length > 0 && (ui.colView === 'shop' || !c.depots.length);
  if (!c.depots.length && !shop) {
    // sin obras en el juego y ningún proyecto marcado: se enseña la lista de Raven para poder marcarlos (si no, no habría forma de empezar)
    const msg = `<div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:22px;color:var(--soft)">Sin construcciones todavía</span><span style="font-size:15px;text-align:center">Atraca en una construcción (orbital o de superficie) y aquí aparecerán sus materiales, lo que falta y los viajes.${window.edbubble && window.edbubble.raven ? '<br>Aquí a la derecha salen tus proyectos de Raven.' : ''}</span></div>`;
    if (!(window.edbubble && window.edbubble.raven)) return `<section class="pn card"><span class="ti" style="font-size:16px">Colonización</span>${msg}</section>`;
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 500px;gap:12px;min-height:0">
      <section class="pn card" style="min-height:0"><span class="ti" style="font-size:16px">Colonización</span>${msg}</section>
      <aside class="pn card" style="min-height:0;min-width:0;overflow:hidden"><div style="display:flex;gap:5px"><span class="tab small on" style="white-space:nowrap;padding:0 6px;letter-spacing:0">◆ Raven</span><button type="button" class="tab small" data-colmode="plan" style="margin-left:auto;white-space:nowrap;padding:0 6px;letter-spacing:0" title="Mercancías de referencia por tipo de construcción">Planificar</button></div>${ravenPanel()}</aside></div>`;
  }
  if (c.depots.length && (!ui.colDepot || !c.depots.find((d) => d.marketId === ui.colDepot))) ui.colDepot = c.current && c.depots.find((d) => d.marketId === c.current) ? c.current : c.depots[0].marketId;
  const d = shop ? ravenShop(act, c) : c.depots.find((x) => x.marketId === ui.colDepot);
  const typeLabel = STATION_TYPES[d.type] || (d.type ? d.type : 'Construcción');
  const shopTab = act.length ? `<button type="button" class="tab small ${shop ? 'on' : ''}" data-colview="shop" style="color:${RAVEN_C};white-space:nowrap">◆ Materiales Colonización · ${act.length} ${act.length === 1 ? 'activo' : 'activos'}</button>` : '';
  // fila de pestañas + acceso rápido al overlay de materiales a la derecha (visible en todas las pestañas)
  const tabs = `<div style="display:flex;gap:12px;align-items:center"><div style="flex:1;min-width:0;display:flex;gap:6px 8px;flex-wrap:wrap;overflow:visible;align-items:center">${shopTab}${c.depots.length && (c.depots.length > 1 || shopTab) ? depotTabs(c.depots, shop ? null : d).map((x) => `<span style="display:inline-flex;align-items:center;gap:4px;flex:none${ravenChk(x) && !ravenActive().some((y) => ravenOf(x) && y.buildId === ravenOf(x).buildId) ? ';opacity:.6' : ''}">${ravenChk(x)}<button type="button" class="tab small ${!shop && x.marketId === d.marketId ? 'on' : ''}" data-depot="${esc(x.marketId)}" data-colview="depot"><span class="nowrap" style="max-width:260px;display:inline-block;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom">${esc(siteName(x.name) || x.marketId)}</span> · ${pct(x.progress, 0)}</button></span>`).join('') : ''}</div>${ovChip('overlay', 'materiales')}</div>`;
  const shipCap = c.capacity;
  const depotHere = !!(d.system && s.location.system && clean(d.system).toLowerCase() === clean(s.location.system).toLowerCase());
  const hero = shop ? ravenShopHero(d, act, c, tabs) : `
    <section class="pn card" style="gap:10px">
      ${tabs}
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:20px;align-items:end">
        <div style="display:flex;gap:16px;align-items:center;min-width:0">
        ${d.build ? `<img src="icons/${d.build.icon}.png" alt="" class="stimg${d.complete ? '' : ' building'}" title="${esc(d.build.name)}" style="width:72px;height:72px;object-fit:contain;flex:none">` : ''}
        <div style="display:flex;flex-direction:column;gap:4px;min-width:0">
          <span class="eb">${esc(typeLabel)}${d.build ? ` · ${esc(d.build.name)}` : ''} · ${esc(clean(d.system) || '—')}${d.complete ? ' · <span class="cyan">Completada</span>' : d.failed ? ' · <span class="red">Fallida</span>' : ''}</span>
          <span class="ti nowrap" style="font-size:34px">${esc(siteName(d.name) || '—')}</span>
          <span class="eb dim">Datos del juego · última visita ${d.at ? `${String(d.at).slice(0, 10)} ${hhmm(d.at)} UTC` : '—'}</span>
        </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">
          <span class="num amber" style="font-size:64px;line-height:1">${nf((d.progress || 0) * 100, 1)}<span style="font-size:30px"> %</span></span>
          ${d.system && !depotHere ? `<button type="button" class="plot-btn" style="width:240px;height:40px" data-depotplot="1" ${(ui.plot && ui.plot.running) || !plotReady() ? 'disabled' : ''} title="${!plotReady() ? 'Tienes que asignar en el juego las teclas para trazar ruta: mira Teclas pendientes en Ajustes' : `Trazar ruta a ${esc(clean(d.system))}`}">Trazar ruta de vuelta${plotFalta()}</button>` : ''}
        </div>
      </div>
      ${d.system && !depotHere ? plotLine() : ''}
      ${ravenStrip(d)}
      <span class="bar" style="height:14px"><span style="width:${(d.progress || 0) * 100}%;background:var(--amber)"></span></span>
      <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px">
        ${stat('Faltan', `${nf(d.remaining)} t`, 'amber')}${stat('Entregado', `${nf(d.provided)} t`)}${stat('Total', `${nf(d.required)} t`)}${stat('Materiales completos', `${d.done} / ${d.resources.length}`)}${stat(`Viajes${shipCap ? ` (${nf(shipCap)} t)` : ''}`, d.trips != null ? `≈ ${nf(d.trips)}` : '—', 'cyan')}
      </div>
    </section>`;

  const _pg_col = shop ? 1 : fitN('col', COL_PAGE); const pages = Math.max(1, Math.ceil(d.resources.length / _pg_col));
  if (!shop) ui.colPage = Math.min(ui.colPage || 0, pages - 1);
  const pickSt = ui.colAside === 'buy' && ui.mkShown && ui.mk && ui.mk.pick != null ? ui.mkShown[ui.mk.pick] : null;
  const hereKeys = new Set(pickSt && pickSt.others ? pickSt.others.map((o) => o.key) : []);
  const rows = d.resources.slice(ui.colPage * _pg_col, (ui.colPage + 1) * _pg_col).map((r) => {
    const done = r.remaining === 0;
    const carry = r.aboard > 0 && !done;
    const sel = ui.colSel === r.key;
    const sel2 = !!ui.colSel2 && ui.colSel2 === r.key;
    return `<div class="in row mat" data-mat="${esc(r.key)}" style="user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none;grid-template-columns:minmax(0,1fr) 110px 110px 120px 200px 110px 90px;height:40px;${done ? 'opacity:.45;' : ''}${sel ? 'border-color:var(--amber);box-shadow:0 0 0 1px var(--amber) inset;' : sel2 ? 'border-color:var(--cyan);box-shadow:0 0 0 1px var(--cyan) inset;' : carry ? 'border-left:3px solid var(--cyan);border-color:var(--cyandim)' : ''}">
      <span class="va nowrap" style="font-size:16px;padding-left:12px">${sel || sel2 ? `<span class="num" style="display:inline-flex;width:24px;height:24px;border-radius:12px;align-items:center;justify-content:center;font-size:14px;color:#000;background:${sel ? 'var(--amber)' : 'var(--cyan)'};margin-right:8px">${sel ? 1 : 2}</span>` : ''}${esc(r.name)}${hereKeys.has(r.key) && !done ? ' <span class="eb cyan" style="font-size:10px;margin-left:10px" title="La estación elegida también lo vende">● aquí</span>' : ''}${carry ? ' <span class="eb cyan" style="font-size:10px">a bordo</span>' : ''}</span>
      <span class="num soft" style="text-align:right">${nf(r.required)}</span>
      <span class="num soft" style="text-align:right">${nf(r.provided)}</span>
      <span class="num ${done ? 'cyan' : 'amber'}" style="text-align:right">${done ? '✓' : nf(r.remaining)}</span>
      <span style="display:flex;align-items:center;gap:8px;padding-left:16px"><span class="bar" style="flex:1;height:8px"><span style="width:${Math.min(1, r.ratio) * 100}%;background:${done ? 'var(--cyandim)' : 'var(--amber)'}"></span></span><span class="num soft" style="width:52px;text-align:right;font-size:13px">${nf(r.ratio * 100, 0)} %</span></span>
      <span class="num ${carry ? 'cyan' : 'dim'}" style="text-align:right">${r.aboard ? nf(r.aboard) : '—'}</span>
      <span class="num soft" style="text-align:right;padding-right:12px">${done ? '' : r.trips != null ? nf(r.trips) : '—'}</span>
    </div>`;
  }).join('');
  const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-pager="col" data-d="-1" ${ui.colPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.colPage + 1}/${pages}</span><button type="button" class="pg" data-pager="col" data-d="1" ${ui.colPage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  const table = shop ? ravenShopTable(d, act) : `
    <section class="pn card" style="flex:1;min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Materiales</span><span class="eb ${ui.colSel2 ? 'cyan' : 'dim'}">${ui.colSel2 ? 'Buscando las estaciones que venden los dos · pulsa un material para volver a uno' : 'Pulsa un material para ver dónde comprarlo · mantén pulsado otro para buscar los dos a la vez'}</span>${pager}</div>
      <div class="eb dim" style="display:grid;grid-template-columns:minmax(0,1fr) 110px 110px 120px 200px 110px 90px;font-size:10px">
        <span style="padding-left:12px">Material</span><span style="text-align:right">Pedido</span><span style="text-align:right">Entregado</span><span style="text-align:right">Faltan (t)</span><span style="padding-left:16px">Progreso</span><span style="text-align:right">A bordo</span><span style="text-align:right;padding-right:12px">Viajes</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${rows}</div>
    </section>`;

  const useful = c.cargo.filter((i) => i.useful);
  const other = c.cargo.filter((i) => !i.useful);
  const usefulT = useful.reduce((a, i) => a + i.count, 0);
  const cargoRows = c.cargo.length
    ? [...useful, ...other].slice(0, 16).map((i) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid var(--inline)">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="nowrap" style="font-size:15px">${esc(i.name)}</span><span class="eb ${i.useful ? 'cyan' : 'dim'}" style="font-size:10px">${i.useful ? 'La construcción lo necesita' : 'No lo pide esta construcción'}${i.stolen ? ' · <span class="red">robada</span>' : ''}</span></span>
        <span class="num ${i.useful ? 'cyan' : 'soft'}">${nf(i.count)} t</span></div>`).join('')
    : '<div class="empty">Bodega vacía.</div>';
  const cargoCard = `
    <div style="display:flex;flex-direction:column;gap:10px;min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="eb">Bodega</span><span class="num soft">${nf(c.cargoCount)} / ${nf(c.capacity)} t</span></div>
      ${c.cargo.length ? `<span class="eb ${usefulT ? 'cyan' : 'dim'}">${usefulT ? `${nf(usefulT)} t útiles para la construcción` : 'Nada de lo que llevas lo pide la construcción actual'}</span>` : ''}
      <div style="display:flex;flex-direction:column;min-height:0">${cargoRows}</div>
    </div>`;
  const contrib = c.contributions.slice(0, 18).map((x) => `<div style="display:grid;grid-template-columns:52px minmax(0,1fr) 90px;gap:8px;align-items:baseline;font-size:14px">
      <span class="num dim">${hhmm(x.at)}</span><span class="nowrap">${esc(x.items.map((i) => i.name).join(', '))} <span class="soft">· ${esc(siteName(x.depot) || '')}</span></span><span class="num cyan" style="text-align:right">${nf(x.total)} t</span></div>`).join('');
  const sessionCard = `
    <div style="display:flex;flex-direction:column;gap:10px;min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="eb">Entregas de la sesión</span><span class="eb">Sesión · <span class="num cyan" style="font-size:16px;letter-spacing:0">${nf(s.session.deliveredToConstruction)} t</span></span></div>
      <div style="display:flex;flex-direction:column;gap:8px;min-height:0">${contrib || '<div class="empty">Aún no has entregado nada en esta sesión.</div>'}</div>
    </div>`;

  return `
  <div style="display:grid;grid-template-columns:minmax(0,1fr) 500px;gap:12px;min-height:0">
    <main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">${hero}${table}</main>
    <aside class="pn card" style="min-height:0;min-width:0;overflow:hidden">
      <div style="display:flex;gap:5px">
        ${[['raven', '◆ Raven'], ['buy', 'Comprar'], ['live', `En vivo${v.live && v.live.colUnseen ? ` · ${v.live.colUnseen}` : ''}`], ['cargo', 'A bordo'], ['log', 'Entregas']].map(([k, t]) => `<button type="button" class="tab small ${ui.colAside === k ? 'on' : ''}" data-colaside="${k}" style="white-space:nowrap;padding:0 6px;letter-spacing:0"${k === 'cargo' ? ` title="${nf(c.cargoCount)} t en la bodega"` : ''}>${t}</button>`).join('')}
        <button type="button" class="tab small" data-colmode="plan" style="margin-left:auto;white-space:nowrap;padding:0 6px;letter-spacing:0" title="Mercancías de referencia por tipo de construcción">Planificar</button>
      </div>
      ${ui.colAside === 'raven' ? ravenPanel() : ui.colAside === 'buy' ? buyPanel(s, d, c) : ui.colAside === 'live' ? livePanel(s, d, c, v) : ui.colAside === 'cargo' ? cargoCard : sessionCard}
    </aside>
  </div>`;
}


/* ---------- Datos en vivo (EDDN): sistemas vigilados y ofertas de colonización ---------- */
const SRC_ES = { eddn: 'EDDN', journal: 'tu diario', spansh: 'Spansh' };
function liveStatusText(L) {
  if (!L || !L.enabled) return 'EDDN desactivado (Ajustes)';
  const st = L.status || {};
  if (st.connected) return 'EDDN conectado';
  return st.error ? `EDDN sin conexión · ${st.error}` : 'Conectando a EDDN…';
}
/** «hace 5 min», «hace 3 h»… (acepta milisegundos o fecha ISO) */
function liveAgo(t) {
  const at = typeof t === 'number' ? t : Date.parse(t);
  if (!Number.isFinite(at)) return '—';
  const m = Math.round((Date.now() - at) / 60000);
  return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 48 * 60 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`;
}

function ppWatchBody(s, v) {
  const L = v.live;
  if (!L) return '<div class="empty">Cargando…</div>';
  const addBtns = [];
  if (L.here && !L.hereWatched) addBtns.push(`<button type="button" class="tab small" data-watchadd="${esc(L.here)}" title="Anotar los cambios de BGS y Powerplay de este sistema">+ Vigilar ${esc(L.here)}</button>`);
  if (L.tracked && L.tracked !== L.here && !L.trackedWatched) addBtns.push(`<button type="button" class="tab small" data-watchadd="${esc(L.tracked)}">+ Vigilar ${esc(L.tracked)}</button>`);
  const adds = addBtns.length ? `<span style="display:flex;gap:6px;flex-wrap:nowrap;overflow:hidden">${addBtns.join('')}</span>` : '';
  if (!L.watch.length) {
    return `<div class="empty" style="flex-direction:column;gap:10px;padding:16px 0"><span class="va" style="font-size:19px;color:var(--soft)">Sin sistemas vigilados</span>
      <span style="font-size:14px;max-width:720px;text-align:center;line-height:1.4">Vigila tus sistemas (los de tu colonia o los de tu flota) y la app anotará cada cambio de influencia, estado de las facciones, facción que controla y Powerplay: con lo que envían otros comandantes por EDDN, con tus propios saltos y, para empezar, con los datos de Spansh.</span>${adds}</div>`;
  }
  const per = fitN('watch', 4); const pages = Math.max(1, Math.ceil(L.watch.length / per));
  ui.watchPage = Math.min(ui.watchPage || 0, pages - 1);
  if (!ui.watchSel || !L.watch.some((w) => w.name === ui.watchSel)) ui.watchSel = L.watch[0].name;
  const seen = (L.seen && L.seen.bgs) || 0;
  const rows = L.watch.slice(ui.watchPage * per, (ui.watchPage + 1) * per).map((w) => {
    const on = w.name === ui.watchSel;
    const pp = w.power ? `${esc(w.power)} · ${esc(PP_STATE[w.ppState] || w.ppState || '—')}${w.progress != null ? ` ${nf(w.progress * 100, 1)} %` : ''}` : 'Sin potencia';
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 34px;gap:4px">
      <button type="button" class="pick ${on ? 'on' : ''}" data-watchsel="${esc(w.name)}" style="height:auto;padding:6px 10px;display:flex;flex-direction:column;align-items:stretch;gap:2px;text-align:left">
        <span style="display:flex;justify-content:space-between;gap:8px"><span class="va nowrap" style="font-size:16px">${esc(w.name)}${w.unseen ? ` <span class="eb amber" style="font-size:10px">${w.unseen} nuevo${w.unseen === 1 ? '' : 's'}</span>` : ''}</span><span class="num soft nowrap" style="font-size:12px">${w.dist != null ? `${nf(w.dist, 0)} al` : ''}</span></span>
        <span class="nowrap soft" style="font-size:13px">${w.controlling ? `${esc(w.controlling)}${w.ctrlInf != null ? ` · ${nf(w.ctrlInf * 100, 1)} %` : ''}` : 'Sin datos de facciones todavía'}</span>
        <span style="display:flex;justify-content:space-between;gap:8px"><span class="nowrap" style="font-size:13px">${pp}</span><span class="eb dim nowrap" style="font-size:10px">${w.at ? `${liveAgo(w.at)} · ${SRC_ES[w.src] || w.src}` : 'esperando datos'}</span></span>
      </button>
      <button type="button" class="pg" data-watchdel="${esc(w.name)}" title="Dejar de vigilar ${esc(w.name)}" style="height:auto">×</button>
    </div>`;
  }).join('');
  const W = L.watch.find((w) => w.name === ui.watchSel);
  // cambios del sistema elegido: una línea por fecha y una por cambio
  const lines = [];
  for (const u of W.updates) {
    lines.push({ head: true, text: `${String(u.at || '').slice(8, 10)}/${String(u.at || '').slice(5, 7)} ${hhmm(u.at)} UTC · ${SRC_ES[u.src] || u.src}${u.from === 'spansh' ? ' · frente a Spansh' : ''}`, fresh: u.rx > seen && u.src !== 'spansh' });
    for (const it of u.items) lines.push({ level: it.level, text: it.text });
  }
  const lper = fitN('watchlog', 14); const lpages = Math.max(1, Math.ceil(lines.length / lper));
  ui.watchLogPage = Math.min(ui.watchLogPage || 0, lpages - 1);
  const log = lines.length
    ? lines.slice(ui.watchLogPage * lper, (ui.watchLogPage + 1) * lper).map((x) => (x.head
      ? `<span class="eb ${x.fresh ? 'amber' : 'dim'}" style="font-size:10px;margin-top:4px">${esc(x.text)}${x.fresh ? ' · nuevo' : ''}</span>`
      : `<span class="nowrap ${x.level === 'warn' ? 'yellow' : ''}" style="font-size:14px;padding-left:10px" title="${esc(x.text)}">${esc(x.text)}</span>`)).join('')
    : `<span class="soft" style="font-size:14px;line-height:1.4">Sin cambios todavía. Se anotan cuando alguien salta a ${esc(W.name)} y algo ha cambiado desde el último dato.</span>
       ${W.factions.length ? `<div style="display:flex;flex-direction:column;gap:2px;margin-top:6px">${W.factions.slice(0, 6).map((f) => `<span style="display:grid;grid-template-columns:minmax(0,1fr) 70px 120px;gap:8px;font-size:13px"><span class="nowrap ${f.name === W.controlling ? 'amber' : ''}">${esc(f.name)}</span><span class="num" style="text-align:right">${f.inf != null ? `${nf(f.inf * 100, 1)} %` : '—'}</span><span class="soft nowrap">${esc(tr(f.state))}</span></span>`).join('')}</div>` : ''}`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:14px;min-height:0;flex:1">
      <div style="display:flex;flex-direction:column;gap:6px;min-height:0;min-width:0">
        ${adds}
        ${rows}
        <span style="display:flex;justify-content:flex-end;margin-top:auto">${pager2('watch', ui.watchPage, pages)}</span>
      </div>
      <div class="in" style="display:flex;flex-direction:column;gap:2px;padding:8px 12px;min-height:0;min-width:0;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti nowrap" style="font-size:15px">Cambios · ${esc(W.name)}</span>${pager2('watchlog', ui.watchLogPage, lpages)}</div>
        ${log}
      </div>
    </div>
    <span class="note">Influencia: cambios de medio punto o más. En amarillo, lo que también sale en la cabecera (guerras, elecciones, expansión, retirada, cambio de control, undermining fuerte). Para el progreso de control del sistema seguido, la pestaña Historial ya incluye lo que llega por EDDN.</span>`;
}

function livePanel(s, d, c, v) {
  const L = v.live;
  const head = (sub) => `<div style="display:flex;flex-direction:column;gap:4px"><span class="ti nowrap" style="font-size:22px">En vivo · EDDN</span><span class="eb">${sub}</span></div>`;
  if (!L || !L.enabled) return `${head('Mercados que se actualizan ahora')}<div class="empty" style="flex-direction:column;gap:10px"><span style="font-size:14px">Los datos en vivo están desactivados.</span><button type="button" class="tab small" data-goto="ajustes">Activar en Ajustes</button></div>`;
  const status = liveStatusText(L);
  if (!L.hasOrigin) return `${head(esc(status))}<div class="empty" style="font-size:14px">Aún no sé dónde estás: entra en el juego.</div>`;
  const need = new Map(d.resources.filter((r) => r.remaining > 0).map((r) => [r.key, r]));
  const cap = c.capacity || 0;
  const only = ui.colSel && need.has(ui.colSel) ? ui.colSel : null;
  const list = L.offers.filter((o) => need.has(o.key) && (!ui.liveOnly || !only || o.key === only));
  ui.liveList = list;
  const chips = only ? `<div style="display:flex;gap:6px"><button type="button" class="tab small ${!ui.liveOnly ? 'on' : ''}" data-liveonly="0">Todo lo que falta</button><button type="button" class="tab small ${ui.liveOnly ? 'on' : ''}" data-liveonly="1">Solo ${esc(need.get(only).name)}</button></div>` : '';
  const sub = `Radio ${nf(L.radius)} al · ${esc(status)}`;
  if (!need.size) return `${head(sub)}<div class="empty" style="font-size:14px">A esta construcción no le falta nada.</div>`;
  if (!list.length) {
    return `${head(sub)}${chips}<div class="empty" style="flex-direction:column;gap:8px"><span style="font-size:14px;line-height:1.4;text-align:center">Aún no ha llegado ningún mercado cercano con lo que falta. Aparecen cuando un comandante atraca con EDMC (u otra herramienta) en una estación a menos de ${nf(L.radius)} al y la oferta tiene menos de 3 días.</span><span class="soft" style="font-size:13px">Mientras tanto, la pestaña Comprar busca en Spansh.</span></div>`;
  }
  const per = fitN('live', 6); const pages = Math.max(1, Math.ceil(list.length / per));
  ui.livePage = Math.min(ui.livePage || 0, pages - 1);
  const rows = list.slice(ui.livePage * per, (ui.livePage + 1) * per).map((o) => {
    const i = list.indexOf(o); const r = need.get(o.key);
    const full = o.stock >= Math.min(r.remaining, cap || r.remaining);
    return `<button type="button" class="mkrow ${ui.livePick === i ? 'on' : ''}" data-livepick="${i}">
      <span style="display:flex;justify-content:center">${o.carrier ? '<img src="icons/carrier.png" alt="" style="width:34px;height:34px;object-fit:contain" title="Portanaves">' : ''}</span>
      <span style="display:flex;flex-direction:column;min-width:0;text-align:left">
        <span class="va nowrap" style="font-size:16px">${esc(siteName(o.station) || '—')}${o.fresh ? ' <span class="eb amber" style="font-size:10px">nuevo</span>' : ''}</span>
        <span class="eb nowrap" style="font-size:10px;letter-spacing:.06em;overflow:hidden;text-overflow:ellipsis">${esc(r.name)} · ${nf(o.dist, 1)} al · ${esc(o.system)}</span>
      </span>
      <span style="display:flex;flex-direction:column;align-items:flex-end">
        <span class="num ${full ? 'cyan' : 'yellow'}">${nf(o.stock)} t</span>
        <span class="eb soft" style="font-size:10px;letter-spacing:.04em">${nf(o.buy)} cr</span>
        <span class="eb dim" style="font-size:10px;letter-spacing:.04em">${liveAgo(o.t)}</span>
      </span>
    </button>`;
  }).join('');
  const pick = ui.livePick != null ? list[ui.livePick] : null;
  const here = pick && s.location.system && pick.system.toLowerCase() === String(s.location.system).toLowerCase();
  const action = pick ? `
    <div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:8px;border-color:var(--amber)">
      <span class="nowrap" style="font-size:15px">${esc(siteName(pick.station))} <span class="soft">· ${esc(pick.system)}</span></span>
      <div style="display:flex;gap:8px">
        <button type="button" class="plot-btn" style="flex:1" data-liveplot="${ui.livePick}" ${here || (ui.plot && ui.plot.running) || !plotReady() ? 'disabled' : ''} title="${here ? 'Ya estás en ese sistema' : !plotReady() ? 'Faltan teclas para trazar ruta: mira Teclas pendientes en Ajustes' : 'Trazar ruta hasta ese sistema'}">${here ? 'En este sistema' : `Trazar ruta${plotFalta()}`}</button>
        <button type="button" class="nav-btn" style="width:120px" data-copy="1" data-name="${esc(pick.system)}" title="Copia el sistema para pegarlo en el mapa galáctico">Copiar sistema</button>
      </div>
      ${plotLine()}
    </div>` : '<span class="eb dim">Pulsa una estación para trazar la ruta hasta ella.</span>';
  return `${head(sub)}${chips}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="eb dim nowrap">Lo más reciente primero · cian: llena tu bodega o cubre lo que falta</span>${pager2('live', ui.livePage, pages)}</div>
    <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${rows}</div>
    <div style="margin-top:auto">${action}</div>`;
}

/* ---------- Colonización: dónde comprar (Spansh) ---------- */
const LARGE_SHIPS = new Set(['anaconda', 'anacondamkii', 'cutter', 'federation_corvette', 'type9', 'type9_military', 'type7', 'belugaliner', 'panthermkii', 'empire_trader', 'orca', 'explorer_nx']);
const MK_PAGE = 7;
const daysAgo = (iso) => (iso ? Math.floor((Date.now() - Date.parse(iso)) / 86400000) : null);
const ageText = (n) => (n == null ? '—' : n < 1 ? 'hoy' : n === 1 ? 'ayer' : n < 60 ? `hace ${n} d` : `hace ${Math.round(n / 30)} meses`);

function marketQuery(res, c, res2, d) {
  const large = ui.mkFilter.large != null ? ui.mkFilter.large : LARGE_SHIPS.has(String((ui.snap && ui.snap.state.ship.type) || '').toLowerCase());
  const need = (r) => Math.min(r.remaining, c.capacity || r.remaining) || 1;
  // con dos materiales, Spansh pide un único stock mínimo: el menor de los dos, para no perder ninguna estación válida
  const minSupply = res2 ? Math.min(need(res), need(res2)) : need(res);
  // el sistema actual va en la clave: Spansh mide las distancias desde donde estás, y «Optimizado» depende de ellas
  const here = (ui.snap && ui.snap.state.location.system) || '';
  const q = { commodity: res.name, symbol: res.key, minSupply, largePad: large, key: `${res.key || res.name}${res2 ? `+${res2.key || res2.name}` : ''}|${minSupply}|${large}|${here}` };
  if (res2) { q.symbols = [res.key, res2.key]; q.names = [res.name, res2.name]; }
  // el resto de materiales que aún faltan: para enseñar cuáles más vende cada estación
  q.want = (d.resources || []).filter((r) => r.remaining > 0 && r.key !== res.key && !(res2 && r.key === res2.key)).map((r) => r.key);
  q.key += `|w${q.want.join(',')}`;
  return q;
}

async function loadMarkets(q) {
  ui.mk = { key: q.key, loading: true, list: [], error: null, page: 0, pick: null };
  render();
  const r = await window.edbubble.markets(q);
  if (ui.mk.key !== q.key) return;
  ui.extOk = r.ok;
  ui.mk = { ...ui.mk, loading: false, list: r.ok ? r.list : [], error: r.ok ? null : r.error, reference: r.reference };
  render();
}

function buyPanel(s, d, c) {
  const res = d.resources.find((r) => r.key === ui.colSel);
  if (!res) return '<div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:18px;color:var(--soft)">Elige un material</span><span style="font-size:14px">Pulsa un material de la tabla y aquí verás las estaciones más cercanas que lo venden, con stock y precio.</span></div>';
  const res2 = ui.colSel2 ? d.resources.find((r) => r.key === ui.colSel2) : null;
  const q = marketQuery(res, c, res2, d);
  if (ui.mk.key !== q.key && !ui.mk.loading) setTimeout(() => loadMarkets(q), 0);
  const f = ui.mkFilter;
  const large = q.largePad;
  const chip = (k, on, t) => `<button type="button" class="tab small ${on ? 'on' : ''}" data-mkf="${k}">${t}</button>`;
  const smartR = (s.ship.maxJumpRange && s.ship.loadout && s.ship.loadout.UnladenMass && c.capacity)
    ? (s.ship.maxJumpRange * (s.ship.loadout.UnladenMass + Math.min(s.ship.fuelCapacity || 0, 8))) / (s.ship.loadout.UnladenMass + c.capacity + (s.status.fuelMain != null ? s.status.fuelMain : (s.ship.fuelCapacity || 0))) : null;
  const mkTag = (r, col, n) => `<span class="in" style="padding:4px 10px;border-color:var(--${col});display:flex;gap:8px;align-items:center;min-width:0"><span class="ti nowrap" style="font-size:${res2 ? 18 : 22}px">${esc(r.name)}</span>${res2 ? `<button type="button" class="tab small" data-mkdrop="${n}" title="Quitar este material de la búsqueda" style="height:24px;padding:0 6px;letter-spacing:0">×</button>` : ''}</span>`;
  const head = `
    <div style="display:flex;flex-direction:column;gap:4px">
      ${res2 ? `<div style="display:flex;gap:8px;align-items:center;min-width:0">${mkTag(res, 'amber', 1)}<span class="ti" style="font-size:22px;color:var(--soft)">+</span>${mkTag(res2, 'cyan', 2)}</div>` : `<span class="ti nowrap" style="font-size:22px">${esc(res.name)}</span>`}
      <span class="eb">${res2 ? `Stock mínimo ${nf(q.minSupply)} t de cada uno · solo estaciones que venden los dos` : res.remaining ? `Faltan ${nf(res.remaining)} t · stock mínimo ${nf(q.minSupply)} t` : '<span class="cyan">Completado en esta construcción</span>'}</span>
    </div>
    <div style="display:flex;gap:6px">${chip('large', large, 'Plataforma L')}${chip('surface', f.surface, 'Superficie')}${chip('carriers', f.carriers, 'Carriers')}<button type="button" class="tab small ${f.smart ? 'on' : ''}" data-mkf="smart" title="Filtro optimizado&#10;Muestra solo estaciones orbitales (sin superficie ni carriers), en sistemas a los que llegas Y de los que vuelves de un solo salto con la bodega llena${smartR ? ` (tu alcance cargado: ${smartR.toFixed(1)} al)` : ''}.&#10;Las ordena por distancia a la estrella de llegada (Ls) y, si empatan, por precio. La primera es la que menos tardas en alcanzar en supercrucero.">⚡ Optimizado</button></div>`;
  if (ui.mk.loading || ui.mk.key !== q.key) return `${head}<div class="empty">Buscando en Spansh…</div>`;
  if (ui.mk.error) return `${head}<div class="empty"><span class="red">${esc(ui.mk.error)}</span></div>`;
  // Filtro optimizado: solo orbitales a un salto con la bodega llena (ida y vuelta), por Ls y luego por precio
  let list = ui.mk.list.filter((m) => (f.surface || !m.planetary) && (f.carriers || !m.carrier));
  if (f.smart) {
    list = list.filter((m) => !m.planetary && !m.carrier && m.ls != null && (smartR == null || m.distance == null || m.distance <= smartR))
      .sort((a, b) => a.ls - b.ls || (a.price ?? 9e15) - (b.price ?? 9e15));
  }
  ui.mkShown = list;
  if (!list.length) return `${head}<div class="empty" style="font-size:14px">${res2 ? 'Ninguna estación cercana vende los dos con ese stock. Prueba a quitar filtros o quita uno de los materiales.' : 'Ninguna estación cercana con ese stock. Prueba a quitar filtros.'}</div>`;
  const _pg_mk = fitN('mk', MK_PAGE); const pages = Math.ceil(list.length / _pg_mk);
  ui.mk.page = Math.min(ui.mk.page, pages - 1);
  const cap = c.capacity || 0;
  const rows = list.slice(ui.mk.page * _pg_mk, (ui.mk.page + 1) * _pg_mk).map((m) => {
    const i = list.indexOf(m);
    const age = daysAgo(m.updatedAt);
    const on = ui.mk.pick === i;
    return `<button type="button" class="mkrow mkls ${on ? 'on' : ''}"${res2 ? ' style="height:74px;grid-template-columns:46px minmax(0,1fr) 70px 130px"' : ''} data-mkpick="${i}">
      <span style="display:flex;justify-content:center">${m.icon ? `<img src="icons/${m.icon}.png" alt="" style="width:38px;height:38px;object-fit:contain">` : ''}</span>
      <span style="display:flex;flex-direction:column;min-width:0;text-align:left">
        <span class="va nowrap" style="font-size:16px">${f.smart && i === 0 ? '<span class="eb cyan" style="font-size:10px">★ MEJOR</span> ' : ''}${esc(siteName(m.station))}${m.others && m.others.length ? ` <span class="eb cyan" style="font-size:10px">+${m.others.length} más</span>` : ''} <span class="pad pad-${m.pad || 'x'}" style="display:inline-flex;width:22px;height:20px;font-size:12px;vertical-align:middle">${m.pad || '?'}</span></span>
        <span class="eb nowrap" style="font-size:10px;letter-spacing:.06em;overflow:hidden;text-overflow:ellipsis">${nf(m.distance, 1)} al · ${esc(m.system)}</span>
      </span>
      <span class="num ${m.ls != null && m.ls >= 5000 ? 'amber' : 'cyan'}" style="text-align:right;font-size:15px"${m.ls != null && m.ls >= 5000 ? ' title="Lejos de la estrella de llegada: varios minutos de supercrucero"' : ''}>${m.ls != null ? `${nf(m.ls, 0)} ls` : '—'}</span>
      ${res2 && m.items && m.items.length > 1 ? `<span style="display:flex;flex-direction:column;align-items:flex-end;gap:2px">${m.items.map((it, n) => `<span class="num ${it.supply != null && cap && it.supply >= cap ? 'cyan' : 'yellow'}" style="font-size:14px;white-space:nowrap"><span style="color:var(--${n ? 'cyan' : 'amber'});font-size:11px">${n + 1}</span> ${nf(it.supply)} t <span class="eb soft" style="font-size:10px;letter-spacing:.04em">${nf(it.price)} cr</span></span>`).join('')}<span class="eb ${age != null && age > 30 ? 'yellow' : 'dim'}" style="font-size:10px;letter-spacing:.04em">${ageText(age)}</span></span>` : `<span style="display:flex;flex-direction:column;align-items:flex-end">
        <span class="num ${cap && m.supply >= cap ? 'cyan' : 'yellow'}">${nf(m.supply)} t</span>
        <span class="eb soft" style="font-size:10px;letter-spacing:.04em">${nf(m.price)} cr</span>
        <span class="eb ${age != null && age > 30 ? 'yellow' : 'dim'}" style="font-size:10px;letter-spacing:.04em">${ageText(age)}</span>
      </span>`}
    </button>`;
  }).join('');
  const pick = ui.mk.pick != null ? list[ui.mk.pick] : null;
  const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-pager="mk" data-d="-1" ${ui.mk.page === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.mk.page + 1}/${pages}</span><button type="button" class="pg" data-pager="mk" data-d="1" ${ui.mk.page >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  // otros materiales necesarios que vende la estación elegida
  const othersBox = (() => {
    if (!pick) return '';
    const mine = (pick.others || []).map((o) => ({ o, r: d.resources.find((x) => x.key === o.key) })).filter((x) => x.r && x.r.remaining > 0);
    const rowsO = mine.map(({ o, r }) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) 80px 90px 80px;align-items:center;font-size:15px"><span class="nowrap">${esc(r.name)}</span><span class="num amber" style="text-align:right">${nf(r.remaining)}</span><span class="num ${cap && o.supply >= Math.min(r.remaining, cap) ? 'cyan' : 'yellow'}" style="text-align:right">${nf(o.supply)} t</span><span class="num soft" style="text-align:right;font-size:12px">${nf(o.price)} cr</span></div>`).join('');
    const sells = new Set(mine.map((x) => x.r.key));
    const no = d.resources.filter((r) => r.remaining > 0 && r.key !== res.key && !(res2 && r.key === res2.key) && !sells.has(r.key)).map((r) => r.name);
    return `<div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:6px;border-color:var(--cyan)">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="eb cyan nowrap">Otros materiales necesarios</span><span class="num soft nowrap" style="font-size:13px">${mine.length} de ${mine.length + no.length}</span></div>
      ${mine.length ? `<div class="eb dim" style="display:grid;grid-template-columns:minmax(0,1fr) 80px 90px 80px;font-size:10px"><span>Material</span><span style="text-align:right">Faltan</span><span style="text-align:right">Stock</span><span style="text-align:right">Precio</span></div>${rowsO}` : '<span class="eb dim">Esta estación no vende ningún otro material de los que faltan.</span>'}
      ${mine.length && no.length ? `<span class="eb dim" style="font-size:10px">No vende: ${esc(no.join(' · '))}</span>` : ''}
    </div>`;
  })();
  const here = s.location.system && pick && pick.system.toLowerCase() === s.location.system.toLowerCase();
  const action = pick ? `
    <div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:8px;border-color:var(--amber)">
      <span class="nowrap" style="font-size:15px">${esc(siteName(pick.station))} <span class="soft">· ${esc(pick.system)}</span></span>
      <div style="display:flex;gap:8px">
        <button type="button" class="plot-btn" style="flex:1" data-mkplot="1" ${here || (ui.plot && ui.plot.running) || !plotReady() ? 'disabled' : ''} title="${here ? 'Ya estás en ese sistema' : !plotReady() ? 'Faltan teclas para trazar ruta: mira Controles en el Puente de mando' : 'Trazar ruta hasta ese sistema'}">${here ? 'En este sistema' : `Trazar ruta${plotFalta()}`}</button>
        <button type="button" class="nav-btn" style="width:120px" data-copy="1" data-name="${esc(pick.system)}" title="Copia el sistema para pegarlo en el mapa galáctico">Copiar sistema</button>
      </div>
      ${plotLine()}
    </div>` : '<span class="eb dim">Pulsa una estación para trazar la ruta hasta ella.</span>';
  return `${head}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;min-width:0"><span class="eb dim nowrap" style="min-width:0;overflow:hidden;text-overflow:ellipsis">Spansh · más cercanas a ti${res2 ? ` · ${list.length} con los dos` : ''}</span>${pager}</div>
    <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${rows}</div>
    <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px">${othersBox}${action}</div>`;
}
