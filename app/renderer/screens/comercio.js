'use strict';

/* ---------- Comercio: mercado de la estación, bodega, Powerplay, sesión y ruta de comercio ---------- */
const PP_KIND = { reinforcement: ['Refuerzo', 'Sistema de tu potencia'], undermining: ['Socavar', 'Sistema de otra potencia'], acquisition: ['Adquisición', 'Sin potencia que lo controle'] };
const TRADE_PAGE = 12; // las listas del mercado traen como mucho 12: caben en una página (las filas se encogen si hace falta)
const fmtPct = (x) => (x == null || !isFinite(x) ? '—' : `${x >= 0 ? '+' : ''}${nf(x * 100, 0)} %`);
const ageIso = (iso) => { const t = Date.parse(iso || ''); if (!t) return ''; const h = (Date.now() - t) / 3600000; return h < 1 ? 'hace <1 h' : h < 48 ? `hace ${nf(h, 0)} h` : `hace ${nf(h / 24, 0)} días`; };

function screenComercio(s, v) {
  const T = v.trade;
  const M = T.market;
  // ---- mercado: pestañas
  const tabs = [['cargo', 'Tu bodega', T.cargo.length], ['cheap', 'Barato para comprar', M ? M.cheap.length : 0], ['demand', 'Mucha demanda', M ? M.demand.length : 0]];
  if (M && T.pp.kind === 'undermining') tabs.push(['ppcheap', 'Para socavar', M.cheapPP.length]);
  // sin mercado (has despegado o saltado) solo queda «Tu bodega», aunque estuvieras en otra pestaña
  const tab = M && tabs.some(([k]) => k === ui.trTab) ? ui.trTab : 'cargo';
  let rows = [];
  if (tab === 'cargo') {
    rows = T.cargo.map((c) => {
      const margin = c.paid > 0 && c.sell != null ? c.sell / c.paid - 1 : null;
      const why = c.merit && c.merit.why ? c.merit.why : '';
      const sub = [c.mined ? `Minado en ${c.mined.system || '?'}` : c.stolen ? 'Robado' : c.mission ? 'De misión' : '', c.merit && c.merit.ok ? `Méritos: ${why}` : c.merit && c.merit.ok === null ? why : ''].filter(Boolean).join(' · ');
      // columnas compactas: el nombre necesita sitio (la columna de Mercado es más estrecha)
      return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) 56px 150px 136px;gap:10px;align-items:center;padding:2px 12px;min-height:0;overflow:hidden;line-height:1.12;${c.merit && c.merit.ok ? 'border-left:3px solid var(--cyan)' : ''}">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px" title="${esc(c.name)}">${esc(c.name)}</span><span class="nowrap ${c.merit && c.merit.ok ? 'cyan' : 'soft'}" style="font-size:11px" title="${esc(why)}">${esc(sub)}</span></span>
        <span class="num" style="font-size:15px;text-align:right">${nf(c.count)} t</span>
        <span style="display:flex;flex-direction:column;align-items:flex-end;min-width:0"><span class="num nowrap" style="font-size:14px" title="${c.total ? `Todo: ${esc(fmtCr(c.total))}` : ''}">${c.sell ? `Aquí ${fmtCr(c.sell)}` : 'Aquí —'}</span><span class="nowrap soft" style="font-size:11px">pagaste ${c.paid != null ? fmtCr(Math.round(c.paid)) : c.mined ? 'minado' : '—'}${margin != null ? ` · <span class="${margin >= 0.4 ? 'cyan' : margin < 0 ? 'red' : ''}">${fmtPct(margin)}</span>` : ''}</span></span>
        <button type="button" class="tab small" style="white-space:nowrap" data-trwhere="${esc(c.key)}" data-trname="${esc(c.name)}" data-trmin="${Math.round(Math.max(c.sell || 0, c.paid || 0))}">Dónde vender</button>
      </div>`;
    });
  } else {
    const list = tab === 'cheap' ? M.cheap : tab === 'demand' ? M.demand : M.cheapPP;
    rows = list.map((i) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) 150px 96px 136px;gap:10px;align-items:center;padding:2px 12px;min-height:0;overflow:hidden;line-height:1.12">
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px" title="${esc(i.name)}">${esc(i.name)}</span><span class="soft nowrap" style="font-size:11px">${esc(i.category || '')}</span></span>
      <span style="display:flex;flex-direction:column;align-items:flex-end;min-width:0"><span class="nowrap" style="font-size:14px"><span class="eb dim" style="font-size:9px">${tab === 'demand' ? 'Te pagan' : 'Compra'}</span> <span class="num">${fmtCr(tab === 'demand' ? i.sell : i.buy)}</span></span><span class="nowrap soft" style="font-size:11px">media ${fmtCr(i.mean)} · <span class="cyan">${tab === 'demand' ? fmtPct(i.over) : tab === 'cheap' ? fmtPct(-i.off) : ''}</span></span></span>
      <span style="display:flex;flex-direction:column;align-items:flex-end"><span class="eb dim" style="font-size:9px">${tab === 'demand' ? 'Demanda' : 'Existencias'}</span><span class="num" style="font-size:14px">${nf(tab === 'demand' ? i.demand : i.stock)}</span></span>
      ${tab === 'demand' ? '<span></span>' : `<button type="button" class="tab small" style="white-space:nowrap" data-trwhere="${esc(i.key)}" data-trname="${esc(i.name)}" data-trmin="${Math.round(i.buy * 1.4)}" title="Dónde venderlo con al menos un 40 % de margen">Dónde vender</button>`}
    </div>`);
  }
  const pages = Math.max(1, Math.ceil(rows.length / TRADE_PAGE)); ui.trPage = Math.min(ui.trPage || 0, pages - 1);
  const empty = tab === 'cargo' ? 'La bodega está vacía.' : 'Nada destacable en este mercado.';
  const head = M ? `${esc(M.station || T.station || '')} · ${nf(M.count)} mercancías · ${ageIso(M.at)}` : T.docked ? 'Abre el mercado de mercancías en el juego para ver sus precios' : 'Atraca y abre el mercado para ver precios';
  const left = `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="ti nowrap" style="font-size:16px;cursor:help" title="«Pagaste»: precio medio de tus compras (diarios de los últimos 45 días). Margen sobre lo que pagaste. «Barato»: al menos un 15 % por debajo de la media de la galaxia; «Mucha demanda»: al menos un 10 % por encima.">Mercado <span class="soft" style="font-size:13px">ⓘ</span></span><span class="eb ${M ? 'dim' : 'amber'} nowrap">${head}</span></div>
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${stat('En la bodega', `${nf(T.cargo.reduce((n, c) => n + c.count, 0))} t`)}${stat('Valor aquí', M ? fmtCr(T.cargoValue) : '—', T.cargoValue ? 'cyan' : '')}${stat('Ganancia si vendes aquí', M ? fmtCr(T.cargo.reduce((n, c) => n + (c.profit || 0), 0)) : '—')}${stat('Dan méritos aquí', T.pp.kind ? nf(T.pp.meritCount) : '—', T.pp.meritCount ? 'cyan' : '')}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;gap:6px">${tabs.map(([k, t, n]) => `<button type="button" class="tab small ${tab === k ? 'on' : ''}" data-trtab="${k}" ${k !== 'cargo' && !M ? 'disabled' : ''}>${t} · ${n}</button>`).join('')}</span>${pager2('trade', ui.trPage, pages)}</div>
    ${rows.length ? `<div class="tr-rows" style="display:grid;grid-template-rows:repeat(${TRADE_PAGE},minmax(0,50px));gap:4px;flex:1 1 0;min-height:0">${rows.slice(ui.trPage * TRADE_PAGE, (ui.trPage + 1) * TRADE_PAGE).join('')}</div>` : `<div class="empty">${empty}</div>`}
  </section>`;

  // ---- Powerplay y sesión
  const P = T.pp;
  const kind = P.kind ? PP_KIND[P.kind] : null;
  const rule = P.kind === 'reinforcement' ? 'Vende con al menos un 40 % de margen sobre lo que pagaste (se puede comprar en cualquier sitio). Los minerales cuentan si los minaste en este sistema.'
    : P.kind === 'undermining' ? 'Vende mercancías de menos de 500 CR/t para socavar. Los minerales cuentan si los minaste en este sistema.'
    : P.kind === 'acquisition' ? 'Solo cuentan los minerales minados en un sistema fortificado (a 20 al) o bastión (a 30 al) de tu potencia.'
    : P.power ? 'Este sistema no es de ninguna potencia: aquí el comercio no da méritos.' : 'Júrate a una potencia para ganar méritos comerciando.';
  const S = T.session;
  const mid = `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;min-height:0">
    <section class="pn card" style="min-height:0">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Powerplay</span>${P.power ? `<span class="eb dim nowrap">${esc(P.power)}</span>` : ''}</div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Este sistema', kind ? kind[0] : '—', P.kind === 'reinforcement' ? 'cyan' : P.kind === 'undermining' ? 'amber' : '')}${stat('Estado', P.state || '—')}</div>
      ${P.finance ? '<span class="eb cyan">Ética Finanzas: +50 % de méritos (estimado) por comerciar aquí</span>' : ''}
      <span style="font-size:14px;line-height:1.35">${rule}</span>
      <span class="soft" style="font-size:12px;line-height:1.35">En «Tu bodega», «Dónde vender» busca también estaciones de sistemas de refuerzo de tu potencia (méritos). Reglas de la guía de Powerplay 2.0 de Inara (orientativas).</span>
    </section>
    <section class="pn card" style="min-height:0">
      <span class="ti" style="font-size:16px">Sesión</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Ganancia', fmtCr(Math.round(S.profit)), S.profit > 0 ? 'cyan' : S.profit < 0 ? 'red' : '')}${stat('Vendido', fmtCr(S.sold))}${stat('Comprado', fmtCr(S.bought))}${stat('Toneladas vendidas', `${nf(S.tons)} t`)}</div>
      ${T.rankName ? meter(`Rango de comercio · ${T.rankName}`, T.progress != null ? `${nf(T.progress)} %` : '', (T.progress || 0) / 100, 'on') : ''}
      <span class="soft" style="font-size:12px;margin-top:auto">Desde que iniciaste el juego. Ganancia = venta − lo que pagaste (dato del juego).</span>
    </section>
  </div>`;
  // Mercado arriba y Powerplay y Sesión debajo, en paralelo; a la derecha, comprar, vender o ruta (con sitio para las distancias)
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 920px;gap:12px;min-height:0;height:100%"><div style="display:grid;grid-template-rows:minmax(0,1fr) auto;gap:12px;min-height:0">${left}${mid}</div>${ui.trWhere ? tradeWhereCard(s, v) : ui.trSide === 'buy' ? tradeBuyCard(s, v) : tradeRouteCard(s, v)}</div>`;
}

/* Filas de estaciones de Comercio (comprar y vender): columnas propias para la distancia al sistema y la de llegada. */
const TR_COLS = 'grid-template-columns:minmax(0,1fr) 78px 92px 34px 96px 112px 156px;gap:10px;align-items:center';
function trHead(qty) {
  return `<div class="eb dim" style="display:grid;${TR_COLS};padding:0 10px;font-size:10px"><span>Estación</span><span style="text-align:right">Distancia</span><span style="text-align:right">Llegada</span><span style="text-align:center">Pad</span><span style="text-align:right">Precio</span><span style="text-align:right">${qty}</span><span></span></div>`;
}
function trRow(x, price, qty, btns, extra) {
  const far = x.ls != null && x.ls >= 5000;
  const kind = x.carrier ? 'carrier' : x.planetary ? 'superficie' : '';
  const sub = [esc(x.system), kind, extra || '', ageIso(x.updatedAt)].filter(Boolean).join(' · ');
  return `<div class="in" style="display:grid;${TR_COLS};padding:6px 10px">
    <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(x.station)}</span><span class="soft nowrap" style="font-size:11px">${sub}</span></span>
    <span class="num" style="text-align:right;font-size:15px">${x.distance != null ? `${nf(x.distance, 1)} al` : '—'}</span>
    <span class="num ${far ? 'amber' : ''}" style="text-align:right;font-size:15px"${far ? ' title="Lejos de la estrella de llegada: varios minutos de supercrucero"' : ''}>${x.ls != null ? `${nf(x.ls)} ls` : '—'}</span>
    <span class="num" style="text-align:center;font-size:15px">${esc(x.pad || '?')}</span>
    <span class="num cyan" style="text-align:right;font-size:15px">${price}</span>
    <span class="num soft" style="text-align:right;font-size:13px">${qty}</span>
    ${btns}
  </div>`;
}

function tradeWhereCard(s, v) {
  const W = ui.trWhere;
  const list = (W.list || []).slice().sort((a, b) => (b.sell || 0) - (a.sell || 0));
  const _pg_trwhere = fitN('trwhere', BUY_PAGE); const pages = Math.max(1, Math.ceil(list.length / _pg_trwhere)); ui.trWherePage = Math.min(ui.trWherePage || 0, pages - 1);
  const rows = list.slice(ui.trWherePage * _pg_trwhere, (ui.trWherePage + 1) * _pg_trwhere).map((x) => trRow(x, fmtCr(x.sell), nf(x.demand), trRowBtns(x, { comm: W.name, action: 'Vender' }), x.power ? esc(x.powerState || '') : '')).join('');
  return `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="ti nowrap" style="font-size:16px">Dónde vender · ${esc(W.name)}</span><button type="button" class="tab small" data-trwhereclose="1">Volver</button></div>
    <div style="display:flex;gap:6px"><button type="button" class="tab small ${W.merits ? '' : 'on'}" data-trmerits="0">Mejor precio</button><button type="button" class="tab small ${W.merits ? 'on' : ''}" data-trmerits="1" ${v.trade.pp.power ? '' : 'disabled'}>Para méritos${v.trade.pp.power ? ` (${esc(v.trade.pp.power)})` : ''}</button></div>
    <span class="soft" style="font-size:12px">${W.merits ? `Sistemas de refuerzo de tu potencia que pagan al menos ${fmtCr(W.min)} (40 % sobre lo que pagaste)` : `Estaciones que pagan al menos ${fmtCr(W.min)}`}, de la más cara a la más barata.</span>
    ${W.busy ? '<div class="empty">Buscando en Spansh…</div>' : W.error ? `<div class="empty red">${esc(W.error)}</div>` : rows ? `<div style="display:flex;flex-direction:column;gap:4px">${trHead('Demanda')}${rows}</div><span style="display:flex;justify-content:flex-end">${pager2('trwhere', ui.trWherePage, pages)}</span>` : '<div class="empty">Nadie compra esto cerca a ese precio.</div>'}
    <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Precios de Spansh (los sube quien juega con EDMC u otras herramientas): fíjate en la antigüedad. Sin portanaves; plataforma según tu nave.</span>
  </section>`;
}

function tradeRouteCard(s, v) {
  const R = s.tradeRoute;
  const busy = ui.trRoute && ui.trRoute.busy;
  const msg = ui.trRoute && ui.trRoute.error ? `<span class="eb red">${esc(ui.trRoute.error)}</span>` : busy ? '<span class="eb cyan">Calculando la ruta en Spansh…</span>' : '';
  if (!R) {
    return `<section class="pn card" style="min-height:0;overflow:hidden">
      ${trSideTabs()}
      <span style="font-size:14px;line-height:1.35">El planificador de comercio de Spansh busca, desde esta estación, una cadena de compras y ventas con la mayor ganancia.</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Bodega', s.ship.cargoCapacity ? `${nf(s.ship.cargoCapacity)} t` : '—')}${stat('Alcance', s.ship.maxJumpRange ? `${nf(s.ship.maxJumpRange, 1)} al` : '—')}${stat('Dinero', s.cmdr.credits != null ? fmtCr(s.cmdr.credits) : '—')}${statName('Desde', clean(s.location.station) || '—', 16)}</div>
      <button type="button" class="act bt-big" data-trroute="1" ${busy || !v.trade.docked ? 'disabled' : ''} style="height:56px">${btArt('')}<span class="bt-lb">${busy ? 'Calculando…' : v.trade.docked ? 'Calcular ruta (4 tramos)' : 'Atraca para calcular'}</span></button>
      ${msg}
      <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Usa tu nave actual (bodega, alcance y tamaño de plataforma), todo tu dinero y precios de menos de 3 días. Sin portanaves; incluye puertos planetarios.</span>
    </section>`;
  }
  const here = String(s.location.station || '').toLowerCase();
  const at = R.hops.findIndex((h) => String(h.from.station).toLowerCase() === here);
  const pages = Math.max(1, Math.ceil(R.hops.length / 3)); ui.trRoutePage = Math.min(ui.trRoutePage ?? Math.max(0, Math.floor(at / 3)), pages - 1);
  const rows = R.hops.slice(ui.trRoutePage * 3, ui.trRoutePage * 3 + 3).map((h, j) => {
    const i = ui.trRoutePage * 3 + j;
    return `<div class="in" style="display:flex;flex-direction:column;gap:4px;padding:8px 12px;${i === at ? 'border-color:var(--amber);border-left:4px solid var(--amber)' : ''}">
      <span style="display:flex;justify-content:space-between;gap:8px"><span class="eb ${i === at ? 'amber' : 'dim'}">Tramo ${i + 1}${i === at ? ' · estás aquí' : ''}</span><span class="num cyan" style="font-size:15px">+${fmtCr(h.profit)}</span></span>
      <span class="soft nowrap" style="font-size:12px">${esc(h.from.station)} (${esc(h.from.system)})</span>
      <span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="va nowrap" style="font-size:14px">→ ${esc(h.to.station)} · ${esc(h.to.system)}</span>${trRowBtns({ system: h.to.system, station: h.to.station, distance: h.distance })}</span>
      <span class="soft" style="font-size:12px">${h.goods.map((g) => `${esc(g.name)} ×${nf(g.amount)} (${fmtCr(g.buy)} → ${fmtCr(g.sell)})`).join(' · ')} · ${nf(h.distance, 1)} al${h.to.ls != null ? ` · ${nf(h.to.ls)} ls` : ''}</span>
      ${tradeLiveLine(v, h, i, R)}
    </div>`;
  }).join('');
  const total = R.hops.reduce((n, h) => n + (h.profit || 0), 0);
  return `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center">${trSideTabs()}${pager2('trroute', ui.trRoutePage, pages)}</div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Ganancia total', fmtCr(total), 'cyan')}${stat('Tramos', nf(R.hops.length))}${stat('Calculada', ageIso(R.at) || '—')}</div>
    <div style="display:flex;flex-direction:column;gap:4px">${rows}</div>
    ${msg}
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:auto"><button type="button" class="tab" data-trroute="1" ${busy || !v.trade.docked ? 'disabled' : ''}>Recalcular</button><button type="button" class="tab" data-trrouteclear="1">Borrar ruta</button></div>
  </section>`;
}
/** Precio y stock actuales (EDDN) de las paradas de un tramo de la ruta. */
function tradeLiveLine(v, h, i, R) {
  const T = (v.live && v.live.trade) || {};
  const since = Date.parse(R.at) || 0;
  const parts = [];
  for (const g of h.goods) {
    for (const k of ['buy', 'sell']) {
      const x = Object.values(T).find((y) => y.hop === i && y.kind === k && y.name === g.name);
      if (!x || x.t <= since) continue;
      const pct = x.delta != null ? ` (${x.delta > 0 ? '+' : '−'}${nf(Math.abs(x.delta * 100), 0)} %)` : '';
      const what = x.price === 0 ? (k === 'buy' ? 'ya no se vende' : 'ya no se compra') : `${k === 'buy' ? 'compra' : 'venta'} ${fmtCr(x.price)}${pct} · ${nf(x.qty)} t ${k === 'buy' ? 'en stock' : 'de demanda'}`;
      parts.push(`<span class="${x.bad ? 'red' : 'cyan'}" title="${esc(`${g.name} · dato de EDDN`)}">${h.goods.length > 1 ? `${esc(g.name)}: ` : ''}${what} · ${liveAgo(x.t)}</span>`);
    }
  }
  return parts.length ? `<span class="nowrap" style="font-size:12px;display:flex;gap:10px;overflow:hidden"><span class="eb dim" style="font-size:10px">En vivo</span>${parts.join('')}</span>` : '';
}
function trSideTabs() {
  return `<span style="display:flex;gap:6px">${[['route', 'Ruta de comercio'], ['buy', 'Dónde comprar']].map(([k, t]) => `<button type="button" class="tab small ${ui.trSide === k ? 'on' : ''}" data-trside="${k}">${t}</button>`).join('')}</span>`;
}
const foldText = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
/** Mercancías que coinciden con lo escrito (nombre del juego o en inglés); primero las que empiezan así. */
function commodityMatches(q, n = 8) {
  const f = foldText(q);
  if (f.length < 2 || !ui.comList) return [];
  const score = (c) => { const a = foldText(c.es); const b = foldText(c.en); return a.startsWith(f) || b.startsWith(f) ? 0 : a.includes(f) || b.includes(f) ? 1 : 9; };
  return ui.comList.map((c) => [score(c), c]).filter(([k]) => k < 9).sort((x, y) => x[0] - y[0] || (x[1].es || x[1].en).localeCompare(y[1].es || y[1].en)).slice(0, n).map(([, c]) => c);
}
const BUY_PAGE = 12;
const BUY_MAX = 5; // mercancías a la vez en «Dónde comprar» (la estación tiene que vender todas)
/** Añade una mercancía a la búsqueda (sin repetir y como mucho BUY_MAX). */
function buyAdd(c) {
  const B = ui.trBuy;
  if (c && !B.sels.some((x) => x.key === c.key) && B.sels.length < BUY_MAX) B.sels = [...B.sels, c];
  B.q = ''; B.res = null; ui.trBuyPage = 0;
}
function buyQuery(s) {
  const B = ui.trBuy; const S = B.sels;
  const large = B.large != null ? B.large : LARGE_SHIPS.has(String(s.ship.type || '').toLowerCase());
  // «Stock ≥ bodega»: con varias, lo que llena la bodega repartido entre ellas
  const minSupply = B.cargo && s.ship.cargoCapacity ? Math.ceil(s.ship.cargoCapacity / S.length) : 1;
  return { commodity: S[0].en, symbol: S[0].key, symbols: S.map((c) => c.key), names: S.map((c) => c.en), minSupply, largePad: large, key: `${S.map((c) => c.key).join('+')}|${minSupply}|${large}|${s.location.system || ''}` };
}
/** Título de la búsqueda: el nombre (y en inglés) con una; «N mercancías a la vez» con varias. */
function buyTitle(S, label) {
  if (S.length === 1) return `<span class="ti nowrap" style="font-size:20px">${esc(label(S[0]))}${S[0].es && S[0].es !== S[0].en ? ` <span class="soft" style="font-size:13px">${esc(S[0].en)}</span>` : ''}</span>`;
  return `<span class="ti nowrap" style="font-size:20px">${S.length} mercancías a la vez <span class="soft" style="font-size:13px">estaciones que venden todas · precio de 1 t de cada una</span></span>`;
}
async function loadBuy(q) {
  const B = ui.trBuy;
  B.res = { key: q.key, busy: true }; ui.trBuyPage = 0; render();
  const r = await window.edbubble.markets(q);
  if (!ui.trBuy.res || ui.trBuy.res.key !== q.key) return;
  setExtOk(r.ok);
  ui.trBuy.res = r.ok ? { key: q.key, list: r.list } : { key: q.key, error: r.error };
  render();
}
function tradeBuyCard(s, v) {
  const B = ui.trBuy;
  if (!ui.comList && !ui.comListLoading && !loadBlocked('comList')) { ui.comListLoading = true; window.edbubble.commodityList().then((l) => { ui.comList = l || []; ui.comListLoading = false; delete loadFail.comList; render(); }).catch(() => { ui.comListLoading = false; loadFailed('comList'); }); }
  const label = (c) => c.es || c.en;
  const S = B.sels; const full = S.length >= BUY_MAX;
  const typing = !!B.q.trim();
  const input = `<input id="tr-buy" class="search" type="text" spellcheck="false" autocomplete="off" placeholder="${full ? `Máximo ${BUY_MAX} mercancías` : S.length ? 'Añadir otra mercancía…' : 'Mercancía (ej. Torio o Thorium)…'}" value="${esc(B.q)}" ${full ? 'disabled' : ''}>`;
  // mercancías elegidas: se quitan con ×
  const picked = S.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${S.map((c) => `<button type="button" class="tab small on" data-trbuydel="${esc(c.key)}" title="Quitar ${esc(label(c))}" style="white-space:nowrap">${esc(label(c))} ×</button>`).join('')}${S.length > 1 ? '<button type="button" class="tab small" data-trbuyclear="1">Quitar todas</button>' : ''}</div>` : '';
  let body = '';
  if (typing || !S.length) {
    const m = commodityMatches(B.q).filter((c) => !S.some((x) => x.key === c.key));
    body = m.length ? `<div style="display:flex;flex-direction:column;gap:4px">${m.map((c) => `<button type="button" class="pick" data-trbuypick="${esc(c.key)}"><span class="nowrap">${S.length ? '+ ' : ''}${esc(label(c))}</span><span class="soft nowrap">${c.es && c.es !== c.en ? esc(c.en) : ''}</span></button>`).join('')}</div>`
      : `<div class="empty" style="flex-direction:column;gap:6px;font-size:14px">${B.q.trim().length >= 2 ? 'Ninguna mercancía con ese nombre.' : `Escribe el nombre de la mercancía y elígela de la lista: verás las estaciones más cercanas que la venden, con existencias y precio. Puedes añadir hasta ${BUY_MAX}: saldrán las estaciones que venden todas.`}</div>`;
    if (!ui.comList) body = '<div class="empty">Cargando mercancías…</div>';
  } else {
    const q = buyQuery(s);
    if (!B.res || B.res.key !== q.key) { if (!B.res || !B.res.busy) setTimeout(() => loadBuy(q), 0); }
    const chip = (k, on, t) => `<button type="button" class="tab small ${on ? 'on' : ''}" data-trbuyf="${k}">${t}</button>`;
    const sl = s.ship.loadout || {};
    const smartR = (s.ship.maxJumpRange && sl.UnladenMass && s.ship.cargoCapacity)
      ? (s.ship.maxJumpRange * (sl.UnladenMass + Math.min(s.ship.fuelCapacity || 0, 8))) / (sl.UnladenMass + s.ship.cargoCapacity + (s.status.fuelMain != null ? s.status.fuelMain : (s.ship.fuelCapacity || 0))) : null;
    const smartChip = `<button type="button" class="tab small ${B.smart ? 'on' : ''}" data-trbuyf="smart" title="Filtro optimizado&#10;Muestra solo estaciones orbitales (sin superficie ni carriers) con stock para llenar tu bodega, en sistemas a los que llegas Y de los que vuelves de un solo salto con la bodega llena${smartR ? ` (tu alcance cargado: ${smartR.toFixed(1)} al)` : ''}.&#10;Las ordena por distancia a la estrella de llegada (Ls) y, si empatan, por precio. La primera es la que menos tardas en alcanzar en supercrucero.">⚡ Optimizado</button>`;
    const chips = `<div style="display:flex;gap:6px;flex-wrap:wrap">${chip('large', q.largePad, 'Plataforma L')}${chip('surface', B.surface, 'Superficie')}${chip('carriers', B.carriers, 'Carriers')}${s.ship.cargoCapacity ? chip('cargo', B.cargo, S.length > 1 ? `Stock ≥ ${nf(Math.ceil(s.ship.cargoCapacity / S.length))} t de cada una` : `Stock ≥ ${nf(s.ship.cargoCapacity)} t`) : ''}${smartChip}</div>`;
    let list = '';
    if (!B.res || B.res.busy || B.res.key !== q.key) list = '<div class="empty">Buscando en Spansh…</div>';
    else if (B.res.error) list = `<div class="empty red">${esc(B.res.error)}</div>`;
    else {
      let all = B.res.list.filter((m) => (B.surface || !m.planetary) && (B.carriers || !m.carrier));
      if (B.smart) {
        const need = s.ship.cargoCapacity ? Math.ceil(s.ship.cargoCapacity / S.length) : 1;
        const stock = (m) => ((m.items && m.items.length) ? Math.min(...m.items.map((i) => i.supply || 0)) : (m.supply || 0));
        all = all.filter((m) => !m.planetary && !m.carrier && m.ls != null && stock(m) >= need && (smartR == null || m.distance == null || m.distance <= smartR))
          .sort((a, b) => a.ls - b.ls || (a.price ?? 9e15) - (b.price ?? 9e15));
      }
      const _pg_trbuy = fitN('trbuy', BUY_PAGE); const pages = Math.max(1, Math.ceil(all.length / _pg_trbuy)); ui.trBuyPage = Math.min(ui.trBuyPage || 0, pages - 1);
      const one = S.length === 1;
      const rows = all.slice(ui.trBuyPage * _pg_trbuy, (ui.trBuyPage + 1) * _pg_trbuy).map((x, xi) => {
        const best = B.smart && ui.trBuyPage === 0 && xi === 0;
        if (one) return trRow(x, x.price ? fmtCr(x.price) : '—', nf(x.supply), trRowBtns(x, { price: x.price, supply: x.supply, comm: label(S[0]) }), best ? '★ MEJOR' : '');
        // varias: precio de todas juntas (1 t de cada) y el stock más bajo; debajo, cada una con su precio y stock
        const its = x.items || [];
        const sum = its.every((i) => i.price) ? its.reduce((a, i) => a + i.price, 0) : null;
        const minS = its.length ? Math.min(...its.map((i) => i.supply || 0)) : x.supply;
        const row = trRow(x, sum ? fmtCr(sum) : '—', nf(minS), trRowBtns(x, { comm: S.map(label).join(', ') }), best ? '★ MEJOR' : '');
        const line = `<span class="soft nowrap" style="grid-column:1/-1;font-size:12px;overflow:hidden;text-overflow:ellipsis;margin-top:-2px">${its.map((i, k) => `<span style="color:var(--text)">${esc(label(S[k]) || i.name)}</span> ${i.price ? fmtCr(i.price) : '—'} · ${nf(i.supply)} t`).join('&nbsp;&nbsp;|&nbsp;&nbsp;')}</span>`;
        return row.replace(/<\/div>\s*$/, `${line}</div>`);
      }).join('');
      list = rows ? `<div style="display:flex;flex-direction:column;gap:4px">${trHead(one ? 'Stock' : 'Stock mín.')}${rows}</div><span style="display:flex;justify-content:flex-end">${pager2('trbuy', ui.trBuyPage, pages)}</span>` : `<div class="empty" style="font-size:14px">${one ? 'Ninguna estación cercana la vende con estos filtros. Prueba a quitar alguno.' : 'Ninguna estación cercana vende todas a la vez con estos filtros. Prueba a quitar alguna mercancía o filtro.'}</div>`;
    }
    body = `${buyTitle(S, label)}${chips}${list}`;
  }
  return `<section class="pn card" style="min-height:0;overflow:hidden">
    ${trSideTabs()}
    ${input}
    ${picked}
    ${body}
    <span style="margin-top:auto">${plotLine()}</span>
    <span class="soft" style="font-size:12px;line-height:1.35">De la más cercana a ${esc(s.location.system || 'tu sistema')}. Precios y existencias de Spansh: fíjate en la antigüedad. «Ruta» traza la ruta a ese sistema; «Copiar» copia el sistema.</span>
  </section>`;
}
async function tradeWhere(key, name, min, merits) {
  ui.trWhere = { key, name, min, merits, busy: true }; ui.trWherePage = 0; render();
  const r = await window.edbubble.tradeSell({ key, name, minPrice: min, merits });
  if (!ui.trWhere || ui.trWhere.key !== key || ui.trWhere.merits !== merits) return;
  ui.trWhere = r.ok ? { key, name, min, merits, list: r.list } : { key, name, min, merits, error: r.error };
  render();
}
async function tradeRoutePlot() {
  if (ui.trRoute && ui.trRoute.busy) return;
  ui.trRoute = { busy: true }; render();
  const r = await window.edbubble.tradeRoute({});
  ui.trRoute = r.ok ? null : { error: r.error }; ui.trRoutePage = null; render();
}
