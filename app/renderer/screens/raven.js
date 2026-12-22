'use strict';

/* ---------- Colonización · Raven Colonial (solo lectura) ----------
 * Trae los proyectos activos del comandante desde ravencolonial.com (canal ed:raven) y deja elegir en la app cuáles se hacen ahora:
 *  - casilla = proyecto activo (entra en la «Materiales Colonización»); × = quitar de la lista (se recupera con «Mostrar ocultos»);
 *  - los proyectos completados (por ti o por otro comandante) salen solos y quedan en «Completados».
 * Nada se envía a Raven. La selección se guarda en los ajustes (ravenPaused / ravenHidden). */
const RAVEN_REFRESH_MS = 2 * 60 * 1000;
const RAVEN_C = '#7fd6ff';

function ravenEnsure(force) {
  if (!window.edbubble || !window.edbubble.raven) return;
  const R = ui.raven;
  if (R && R.loading) return;
  // si la última lectura falló (p. ej. aún no se conocía al comandante al arrancar) se reintenta pronto, no a los 5 minutos
  if (R && !force && Date.now() - R.at < (R.ok === false ? 15 * 1000 : RAVEN_REFRESH_MS)) return;
  ui.raven = { ...(R || {}), loading: true, at: Date.now() };
  if (!ui.ravenNames && window.edbubble.commodityList) {
    window.edbubble.commodityList().then((l) => { ui.ravenNames = {}; for (const x of l || []) ui.ravenNames[x.key] = x.es || x.en; render(); }).catch(() => { ui.ravenNames = {}; });
  }
  window.edbubble.raven(!!force).then((r) => {
    ui.raven = { ...(r || { ok: false, error: 'Sin respuesta' }), loading: false, at: Date.now() };
    render();
  }).catch((e) => { ui.raven = { ok: false, error: String(e && e.message || e), loading: false, at: Date.now() }; render(); });
}

const ravenIds = (k) => (ui.prefs && Array.isArray(ui.prefs[k]) ? ui.prefs[k] : []);
/** Lista de Raven; un proyecto también cuenta como completado si tu juego da por terminada esa construcción (mismo MarketID). */
function ravenList() {
  if (!(ui.raven && ui.raven.ok && Array.isArray(ui.raven.list))) return [];
  const fin = new Set((ui.snap && ui.snap.view.col && ui.snap.view.col.finished) || []);
  return ui.raven.list.map((p) => (!p.complete && p.marketId && fin.has(String(p.marketId)) ? { ...p, complete: true, progress: 1, remaining: 0 } : p));
}
/** Proyectos que haces ahora: marcados, no quitados y no completados. */
function ravenActive() {
  // La MISMA selección que tienes en Raven Colonial y en SrvSurvey (ColonyData de SrvSurvey): el proyecto principal si hay uno; si no, todos los
  // activos menos los que ocultaste en Raven. Aquí solo se puede restar (casilla = pausar, × = quitar): nada entra que Raven no te haya marcado.
  // Si no se pudo leer esa selección, no se cuenta nada (mejor vacío que meter un proyecto que no elegiste).
  const R = ui.raven;
  if (!(R && R.ok && R.selOk)) return [];
  const paused = new Set(ravenIds('ravenPaused')); const hid = new Set(ravenIds('ravenHidden'));
  const live = ravenList().filter((p) => !p.complete);
  const prim = R.primary ? live.find((p) => p.buildId === R.primary) : null;
  const sel = prim ? [prim] : live.filter((p) => !(R.hidden || []).includes(p.buildId));
  return sel.filter((p) => !paused.has(p.buildId) && !hid.has(p.buildId));
}
/** Motivo por el que Raven NO te lo tiene seleccionado (o '' si sí): no es el principal, o lo ocultaste en Raven. */
function ravenNotInRaven(p) {
  const R = ui.raven; if (!(R && R.selOk) || p.complete) return '';
  const prim = R.primary && ravenList().some((x) => x.buildId === R.primary && !x.complete);
  if (prim) return p.buildId === R.primary ? '' : 'no es tu principal en Raven';
  return (R.hidden || []).includes(p.buildId) ? 'oculto en Raven' : '';
}
function ravenSet(key, ids) { setPref(key, [...new Set(ids)]); }
function ravenName(key) { return (ui.ravenNames && ui.ravenNames[key]) || key.replace(/^./, (c) => c.toUpperCase()); }

/** Nombre de un proyecto: el de la estación en el juego si la has visto (Raven usa el nombre que le puso el arquitecto), si no el de Raven. */
function ravenDisplayName(p) {
  const deps = (ui.snap && ui.snap.view.col && ui.snap.view.col.depots) || [];
  const d = p.marketId && deps.find((x) => String(x.marketId) === String(p.marketId));
  return (d && siteName(d.name)) || p.name;
}
/** Proyecto de Raven de esa construcción del juego (mismo MarketID). */
const ravenOf = (d) => ravenList().find((x) => x.marketId && String(x.marketId) === String(d.marketId));
/** Esconder la pestaña de una construcción del juego: Raven la da por terminada o la has quitado con la ×. Las que no marcas siguen
 *  visibles (con la casilla vacía) para poder marcarlas cuando quieras. */
function ravenHideDepot(d) {
  if (ravenSiteDone(d)) return true;
  const p = ravenOf(d);
  if (!p) return false;
  return p.complete || ravenIds('ravenHidden').includes(p.buildId);
}
/** Casilla de la pestaña de una construcción: marcada = cuenta en «Materiales Colonización» y en el overlay. */
function ravenChk(d) {
  const p = ravenOf(d);
  if (!p || p.complete) return '';
  const a = ravenActive().some((x) => x.buildId === p.buildId);
  return `<button type="button" data-ravtoggle="${esc(p.buildId)}" title="${a ? 'Cuenta en el overlay y en Materiales Colonización. Clic para quitarla' : 'No cuenta. Clic para que cuente en el overlay y en Materiales Colonización'}" style="flex:none;width:22px;height:22px;border:2px solid ${a ? 'var(--amber)' : 'var(--line, #3b5a78)'};background:none;color:var(--amber);font-size:16px;line-height:1;padding:0;cursor:pointer">${a ? '✓' : ''}</button>`;
}

/** Una construcción del juego que Raven ya da por terminada (por el nombre del sitio). */
const ravenSiteDone = (d) => !!(ui.raven && Array.isArray(ui.raven.doneSites) && ui.raven.doneSites.includes(String(siteName(d.name) || '').toLowerCase()));

/** Franja bajo el título de una construcción que también existe en Raven (mismo MarketID). */
function ravenStrip(d) {
  const p = ravenList().find((x) => x.marketId && String(x.marketId) === String(d.marketId));
  if (!p) return '';
  return `<div class="in" style="display:flex;align-items:center;gap:14px;padding:7px 12px;border-color:#2f6f8f">
    <span class="eb" style="color:${RAVEN_C}">◆ Raven Colonial</span>
    <span class="nowrap" style="font-size:14px">${p.complete ? '<span class="cyan">Completado</span>' : `Raven dice que faltan <span class="num amber">${nf(p.remaining)} t</span>`}${p.commanders.length ? ` · ${nf(p.commanders.length)} comandantes` : ''}</span>
    <span class="eb dim" style="margin-left:auto">${ui.raven && ui.raven.at ? liveAgo(ui.raven.at) : ''}</span></div>`;
}

/** Suma de lo que falta en los proyectos activos, con la misma forma que una construcción del juego (para Comprar / En vivo). */
// Categoría de cada mercancía de colonización, como en el mercado del juego (la misma tabla que SrvSurvey, ColonyData.mapCargoType)
const RAVEN_CAT = (() => {
  const m = {
    Chemicals: 'liquidoxygen pesticides surfacestabilisers water',
    'Consumer Items': 'evacuationshelter survivalequipment',
    Foods: 'animalmeat coffee fish foodcartridges fruitandvegetables grain tea',
    'Industrial Materials': 'ceramiccomposites cmmcomposite insulatingmembrane polymers semiconductors superconductors',
    'Legal Drugs': 'beer liquor wine',
    Machinery: 'buildingfabricators cropharvesters emergencypowercells geologicalequipment microbialfurnaces heliostaticfurnaces mineralextractors powergenerators thermalcoolingunits waterpurifiers',
    Medicines: 'agriculturalmedicines basicmedicines combatstabilisers combatstabilizers',
    Metals: 'aluminium copper steel titanium',
    Technology: 'advancedcatalysers autofabricators bioreducinglichen computercomponents hazardousenvironmentsuits landenrichmentsystems terrainenrichmentsystems medicaldiagnosticequipment microcontrollers muonimager mutomimager resonatingseparators robotics structuralregulators',
    Textiles: 'militarygradefabrics',
    Waste: 'biowaste',
    Weapons: 'battleweapons nonlethalweapons reactivearmour',
  };
  const out = {}; for (const [cat, keys] of Object.entries(m)) for (const k of keys.split(' ')) out[k] = cat;
  return out;
})();

/** Ordena como el mercado del juego (y SrvSurvey): por categoría y, dentro, por nombre; con el nombre de categoría del juego
 *  (Market.json, en el idioma del juego) cuando lo tenemos, y si no el de la tabla. Lo que no tiene categoría va al final. */
function ravenMarketOrder(resources, market) {
  const loc = {}; for (const i of (market && market.items) || []) if (i.category) loc[i.key] = i.category;
  const cat = (k) => loc[k] || RAVEN_CAT[k] || '\uffff';
  const cmp = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' });
  return [...resources].sort((a, b) => cmp(cat(a.key), cat(b.key)) || cmp(String(a.name || a.key), String(b.name || b.key)));
}

function ravenShop(act, c) {
  const aboard = {}; for (const i of c.cargo || []) aboard[i.key] = (aboard[i.key] || 0) + i.count;
  const cap = c.capacity || 0;
  const map = new Map();
  const names = {};
  for (const p of act) {
    // Raven solo se entera de una entrega cuando alguien la sube (SrvSurvey...); si el juego ya ha visto esta obra, lo que falta
    // es lo menor de las dos cifras (lo que falta solo baja), así lo que entregas se ve al momento
    const g = p.marketId && (c.depots || []).find((d) => String(d.marketId) === String(p.marketId));
    const game = {};
    if (g) for (const r of g.resources || []) { game[r.key] = Math.max(0, r.remaining != null ? r.remaining : (r.required || 0) - (r.provided || 0)); if (r.name) names[r.key] = r.name; }
    for (const r of p.resources) {
      const rem = r.key in game ? Math.min(r.remaining, game[r.key]) : r.remaining;
      if (rem <= 0) continue;
      const e = map.get(r.key) || { key: r.key, name: ravenName(r.key), remaining: 0, by: {} };
      e.remaining += rem; e.by[p.buildId] = (e.by[p.buildId] || 0) + rem; map.set(r.key, e);
    }
  }
  for (const e of map.values()) if (names[e.key]) e.name = names[e.key]; // el nombre que da el juego, igual que en la tabla de la obra
  const resources = [...map.values()].sort((a, b) => b.remaining - a.remaining || a.name.localeCompare(b.name))
    .map((r) => ({ ...r, required: r.remaining, provided: 0, ratio: 0, aboard: aboard[r.key] || 0, trips: cap ? Math.ceil(r.remaining / cap) : null }));
  const remaining = resources.reduce((a, r) => a + r.remaining, 0);
  const useful = resources.reduce((a, r) => a + Math.min(r.aboard, r.remaining), 0);
  return { marketId: 'raven-shop', name: 'Materiales Colonización', resources, remaining, trips: cap ? Math.ceil(remaining / cap) : null, useful, system: null, type: null, progress: 0, complete: false, done: 0 };
}

function ravenShopHero(d, act, c, tabs) {
  const total = ravenList().filter((p) => !p.complete).length;
  const names = act.map((p) => esc(ravenDisplayName(p))).join(' + ');
  const cap = c.capacity;
  return `<section class="pn card" style="gap:10px">${tabs}
    <div style="display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:20px;align-items:end">
      <div style="display:flex;flex-direction:column;gap:4px;min-width:0"><span class="eb">Suma de los proyectos que estás haciendo ahora</span><span class="ti nowrap" style="font-size:34px">Materiales Colonización</span><span class="eb dim nowrap">${names} · Raven ${ui.raven && ui.raven.at ? liveAgo(ui.raven.at) : ''}</span></div>
      <span class="num amber" style="font-size:56px;line-height:1;text-align:right">${nf(d.remaining)}<span style="font-size:28px"> t</span></span></div>
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
      ${stat('Faltan en total', `${nf(d.remaining)} t`, 'amber')}${stat('Proyectos activos', `${act.length} de ${total}`)}${stat(`Viajes con tu nave${cap ? ` (${nf(cap)} t)` : ''}`, d.trips != null ? nf(d.trips) : '—')}${stat('A bordo útil ahora', `${nf(d.useful)} t`, d.useful ? 'cyan' : '')}
    </div></section>`;
}

function ravenShopTable(d, act) {
  const COLS = act.slice(0, 3); const extra = act.slice(3);
  const grid = `minmax(0,1fr) ${COLS.map(() => '110px').join(' ')}${extra.length ? ' 90px' : ''} 110px 170px 90px`;
  const per = fitN('col', COL_PAGE); const pages = Math.max(1, Math.ceil(d.resources.length / per));
  ui.colPage = Math.min(ui.colPage || 0, pages - 1);
  const max = Math.max(1, ...d.resources.map((r) => r.remaining));
  const rows = d.resources.slice(ui.colPage * per, (ui.colPage + 1) * per).map((r) => {
    const sel = ui.colSel === r.key; const carry = r.aboard > 0;
    return `<div class="in row mat" data-mat="${esc(r.key)}" style="grid-template-columns:${grid};height:40px;${sel ? 'border-color:var(--amber);' : ''}">
      <span class="va nowrap" style="font-size:16px;padding-left:12px">${esc(r.name)}${carry ? ' <span class="eb cyan" style="font-size:10px">a bordo</span>' : ''}</span>
      ${COLS.map((p) => `<span class="num soft" style="text-align:right">${r.by[p.buildId] ? nf(r.by[p.buildId]) : '—'}</span>`).join('')}
      ${extra.length ? `<span class="num soft" style="text-align:right">${nf(extra.reduce((a, p) => a + (r.by[p.buildId] || 0), 0)) || '—'}</span>` : ''}
      <span class="num amber" style="text-align:right">${nf(r.remaining)}</span>
      <span style="display:flex;align-items:center;padding-left:16px"><span class="bar" style="flex:1;height:8px"><span style="width:${r.remaining / max * 100}%;background:var(--amber)"></span></span></span>
      <span class="num ${carry ? 'cyan' : 'dim'}" style="text-align:right;padding-right:12px">${r.aboard ? nf(r.aboard) : '—'}</span></div>`;
  }).join('');
  const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-pager="col" data-d="-1" ${ui.colPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.colPage + 1}/${pages}</span><button type="button" class="pg" data-pager="col" data-d="1" ${ui.colPage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  return `<section class="pn card" style="flex:1;min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Mercancías por comprar</span><span style="display:flex;gap:12px;align-items:center"><span class="eb dim">Pulsa una para ver dónde comprarla</span>${pager}</span></div>
    <div class="eb dim" style="display:grid;grid-template-columns:${grid};font-size:10px"><span style="padding-left:12px">Mercancía</span>${COLS.map((p) => `<span class="nowrap" style="text-align:right;overflow:hidden;text-overflow:ellipsis">${esc(ravenDisplayName(p))}</span>`).join('')}${extra.length ? '<span style="text-align:right">Otros</span>' : ''}<span style="text-align:right">Faltan (t)</span><span style="padding-left:16px">Reparto</span><span style="text-align:right;padding-right:12px">A bordo</span></div>
    <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${rows}</div></section>`;
}

/** Columna derecha, pestaña «◆ Raven»: mis proyectos con casilla y ×. */
function ravenPanel() {
  const R = ui.raven;
  const head = (sub) => `<div style="display:flex;flex-direction:column;gap:4px"><span class="ti nowrap" style="font-size:22px">Mis proyectos</span><span class="eb">${sub}</span></div>`;
  if (!window.edbubble || !window.edbubble.raven) return `${head('Raven Colonial')}<div class="empty" style="font-size:14px">Raven no está disponible en esta ventana.</div>`;
  if (!R || (R.loading && !R.ok)) return `${head('Raven Colonial')}<div class="empty">Leyendo Raven…</div>`;
  if (!R.ok) return `${head('Raven Colonial')}<div class="empty" style="flex-direction:column;gap:10px"><span class="red" style="font-size:14px;text-align:center">${esc(R.error || 'Error')}</span><button type="button" class="tab small" data-ravrefresh="1">Reintentar</button></div>`;
  if (!R.known) return `${head(`CMDR ${esc(R.cmdr)}`)}<div class="empty" style="flex-direction:column;gap:8px"><span style="font-size:14px;line-height:1.4;text-align:center">Raven no conoce al comandante «${esc(R.cmdr)}». Apúntate a un proyecto en ravencolonial.com y aparecerá aquí.</span><button type="button" class="tab small" data-ravrefresh="1">Actualizar</button></div>`;
  const paused = new Set(ravenIds('ravenPaused')); const hid = new Set(ravenIds('ravenHidden'));
  const all = ravenList();
  const live = all.filter((p) => !p.complete && !hid.has(p.buildId));
  const done = all.filter((p) => p.complete && !hid.has(p.buildId));
  const hidden = all.filter((p) => hid.has(p.buildId));
  const row = (p) => {
    const rv = ravenNotInRaven(p); const a = !rv && !paused.has(p.buildId) && !p.complete;
    return `<div class="in" style="padding:9px 12px;display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:3px 10px;align-items:center;${a ? 'border-color:var(--amber)' : 'opacity:.6'}">
      <button type="button" data-ravtoggle="${esc(p.buildId)}" ${p.complete || rv ? 'disabled' : ''} title="${a ? 'Cuenta en el overlay y en Materiales Colonización. Clic para pausarlo' : 'En pausa. Clic para que vuelva a contar'}" style="grid-row:1/4;width:22px;height:22px;border:2px solid ${a ? 'var(--amber)' : 'var(--line, #3b5a78)'};background:none;color:var(--amber);font-size:16px;line-height:1;padding:0;cursor:pointer">${a ? '✓' : ''}</button>
      <span class="va nowrap" style="font-size:17px">${esc(ravenDisplayName(p))}</span>
      <span style="display:flex;align-items:center;gap:8px;justify-content:flex-end"><span class="num ${a ? 'amber' : 'soft'}" style="font-size:19px">${nf(p.progress * 100, 0)} %</span><button type="button" class="pg" data-ravhide="${esc(p.buildId)}" title="Quitar de mi lista" style="width:22px;height:22px;padding:0">×</button></span>
      <span class="eb dim nowrap" style="font-size:10px">${esc(p.type || '')}</span><span class="eb dim" style="text-align:right;font-size:10px;padding-right:30px">${p.complete ? 'completado' : rv ? esc(rv) : `faltan ${nf(p.remaining)} t`}</span>
      <span class="eb dim nowrap" style="font-size:10px;grid-column:2/4">${esc(p.system || '')}</span></div>`;
  };
  const act = ravenActive(); const shop = ravenShop(act, ui.snap ? ui.snap.view.col : { cargo: [], capacity: 0 });
  const selWarn = R.selOk === false ? '<div class="in" style="padding:8px 12px"><span class="red" style="font-size:13px">No pude leer tu selección de Raven: no cuento ningún proyecto hasta poder. Prueba «Actualizar».</span></div>' : '';
  return `${head(`CMDR ${esc(R.cmdr)} · los de Raven en curso · pausa los que no hagas ahora`)}
    <div style="display:flex;flex-direction:column;gap:6px;min-height:0;overflow:hidden">
      ${selWarn}${live.map(row).join('') || '<div class="empty" style="font-size:14px">Sin proyectos activos en Raven.</div>'}
      ${done.length ? `<button type="button" class="in" data-ravdone="1" style="padding:8px 12px;display:flex;justify-content:space-between;align-items:center;opacity:.85;cursor:pointer"><span class="eb">${ui.ravenDone ? '▾' : '▸'} Completados · ${done.length}</span><span class="eb dim nowrap" style="font-size:10px;overflow:hidden;text-overflow:ellipsis;max-width:240px">${esc(done.map(ravenDisplayName).join(', '))}</span></button>${ui.ravenDone ? done.map(row).join('') : ''}` : ''}
      ${hidden.length ? `<div style="display:flex;justify-content:flex-end"><button type="button" class="tab small" data-ravhidden="1">${ui.ravenHidden ? 'Ocultar quitados' : `Mostrar ocultos (${hidden.length})`}</button></div>${ui.ravenHidden ? hidden.map((p) => `<div class="in" style="padding:8px 12px;display:flex;justify-content:space-between;align-items:center;opacity:.7"><span class="nowrap">${esc(ravenDisplayName(p))}</span><button type="button" class="tab small" data-ravunhide="${esc(p.buildId)}">Recuperar</button></div>`).join('') : ''}` : ''}
    </div>
    <span class="eb dim" style="font-size:10px;line-height:1.5;white-space:normal;text-transform:none;letter-spacing:.02em">Cuenta lo que tienes seleccionado en Raven Colonial, igual que SrvSurvey: tu proyecto principal o, si no hay, todos menos los que ocultaste allí. Para cambiarlo, hazlo en la web de Raven. Aquí la casilla solo pausa un proyecto y la × lo quita de tu lista. Los completados salen solos. Nada de esto se envía a Raven.</span>
    <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px">
      <div class="in" style="padding:8px 12px;display:flex;justify-content:space-between"><span class="eb">Faltan en los activos</span><span class="num amber">${nf(shop.remaining)} t${shop.trips != null ? ` · ${nf(shop.trips)} viajes` : ''}</span></div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="eb dim nowrap" style="font-size:10px">ravencolonial.com · cada 5 min</span><button type="button" class="tab small" data-ravrefresh="1" style="white-space:nowrap">${R.loading ? 'Leyendo…' : 'Actualizar'}</button></div></div>`;
}

document.addEventListener('click', (ev) => {
  const t = ev.target.closest('[data-ravtoggle], [data-ravhide], [data-ravunhide], [data-ravrefresh], [data-ravdone], [data-ravhidden], [data-colview]');
  if (!t) return;
  ev.preventDefault();
  const d = t.dataset;
  if (d.ravtoggle) { const pa = ravenIds('ravenPaused'); ravenSet('ravenPaused', pa.includes(d.ravtoggle) ? pa.filter((x) => x !== d.ravtoggle) : [...pa, d.ravtoggle]); }
  else if (d.ravhide) { ravenSet('ravenHidden', [...ravenIds('ravenHidden'), d.ravhide]); ravenSet('ravenPaused', ravenIds('ravenPaused').filter((x) => x !== d.ravhide)); }
  else if (d.ravunhide) ravenSet('ravenHidden', ravenIds('ravenHidden').filter((x) => x !== d.ravunhide));
  else if (d.ravrefresh) ravenEnsure(true);
  else if (d.ravdone) { ui.ravenDone = !ui.ravenDone; render(); }
  else if (d.ravhidden) { ui.ravenHidden = !ui.ravenHidden; render(); }
  else if (d.colview) { ui.colView = d.colview; ui.colPage = 0; ui.colSel = null; render(); }
});
