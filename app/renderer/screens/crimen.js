'use strict';

/* ---------- Crimen (4.5): deuda por jurisdicción, sucesos, carga ilegal y Record Cleaner cerca ---------- */
const CR_TAG = { crimen: ['CRIMEN', 'r'], confirmado: ['CONFIRMADO', 'r'], pago: ['PAGO', 'c'], policia: ['POLICÍA', 'y'], escaneo: ['ESCANEO', 'y'], prision: ['PRISIÓN', 'd'], muerte: ['DESTRUIDA', 'r'], venta: ['VENTA', 'y'], robada: ['ROBADA', 'r'] };
function crTag(text, tone) {
  const st = { r: 'background:#b8323a;color:#fff', y: 'background:var(--yellow);color:#1a1402', c: 'background:var(--cyan);color:#06101c', g: 'color:var(--green);border:1px solid var(--green)', d: 'background:var(--inline);color:var(--soft)' }[tone] || '';
  return `<span class="eb nowrap" style="font-size:11px;font-weight:700;letter-spacing:.06em;padding:2px 7px;border-radius:2px;${st}">${esc(text)}</span>`;
}
const CR_SEC = (s) => (/high criminal/i.test(s || '') ? 'High Criminal' : /medium criminal/i.test(s || '') ? 'Medium Criminal' : s || '');
function screenCrimen(s, v) {
  const K = v.crime || { juris: [], events: [], cargo: [] };
  const legal = s.cmdr.legalState || 'Clean';
  const legalCls = legal === 'Wanted' ? 'yellow' : legal === 'Hostile' ? 'red' : legal === 'Clean' || legal === 'Allied' ? 'green' : '';
  const L = s.location || {};
  const big = (label, value, cls, sub) => `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:10px 12px;min-width:0"><span class="eb" style="font-size:10px">${label}</span><span class="va nowrap ${cls || ''}" style="font-size:24px">${value}</span>${sub ? `<span class="soft nowrap" style="font-size:12px">${sub}</span>` : ''}</div>`;
  const warn = K.debtElsewhere ? `<div class="in" style="display:flex;gap:10px;align-items:center;padding:8px 12px">${crTag('AVISO', 'y')}<span style="font-size:15px">Tienes deuda en otra jurisdicción: aquí no te buscan, pero puedes pagarla en cualquier Contacto Administrativo.</span></div>`
    : legal === 'Hostile' ? `<div class="in" style="display:flex;gap:10px;align-items:center;padding:8px 12px">${crTag('POWERPLAY', 'r')}<span style="font-size:15px">Hostil: sistema de un Poder rival. No es una multa ni una recompensa.</span></div>` : '';
  const head = `<section class="pn card" style="border-left:3px solid var(--amber);gap:8px"><span class="eb">Estado ahora</span>
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
      ${big('Estado legal', esc(LEGAL[legal] || legal), legalCls)}
      ${big('Deuda confirmada', K.total ? fmtCr(K.total) : 'Ninguna', K.total ? 'yellow' : '', K.pending ? `+ ${fmtCr(K.pending)} sin confirmar` : '')}
      ${big('Sistema', esc(or(L.system)), '', esc([L.security, L.government].filter(Boolean).join(' · ')))}
      ${big('Carga ilegal o robada', K.cargoTons ? `${nf(K.cargoTons)} t` : 'Ninguna', K.cargoTons ? 'yellow' : '', esc(K.cargo.map((c) => c.name).join(', ')))}
    </div>${warn}</section>`;

  // --- Deuda por jurisdicción
  const where = (j) => (j.tier >= 3 ? 'Entregarte o Record Cleaner' : 'Contacto Administrativo');
  const tierTag = (j) => (j.total ? crTag(`T${j.tier} ~`, j.tier >= 3 ? 'r' : 'y') : crTag('?', 'd'));
  const jrows = K.juris.length ? K.juris.map((j) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1.3fr) 70px 100px 70px 110px 54px minmax(0,1.5fr);gap:8px;align-items:center;padding:7px 12px;font-size:14px">
      <span class="nowrap">${esc(j.name)}</span><span class="soft">${esc(j.typeEs)}</span>
      <span class="num" style="text-align:right">${j.bounty ? nf(j.bounty) : '—'}${j.pBounty ? `<span class="soft" style="font-size:11px"> +${nf(j.pBounty)}</span>` : ''}</span>
      <span class="num" style="text-align:right">${j.fine ? nf(j.fine) : '—'}${j.pFine ? `<span class="soft" style="font-size:11px"> +${nf(j.pFine)}</span>` : ''}</span>
      <span>${j.total ? crTag('CONFIRMADA', 'r') : crTag('PENDIENTE', 'y')}</span><span>${tierTag(j)}</span><span class="soft nowrap" style="font-size:13px">${j.total ? where(j) : 'Caduca si te vas sin ser escaneado'}</span></div>`).join('')
    : '<div class="empty" style="flex-direction:column;gap:4px"><span class="va green" style="font-size:18px">Sin deudas</span><span style="font-size:13px">Las multas y recompensas que te pongan aparecerán aquí por facción y Poder.</span></div>';
  const jhead = K.juris.length ? `<div style="display:grid;grid-template-columns:minmax(0,1.3fr) 70px 100px 70px 110px 54px minmax(0,1.5fr);gap:8px;padding:0 12px" class="eb dim"><span style="font-size:10px">Jurisdicción</span><span style="font-size:10px">Tipo</span><span style="font-size:10px;text-align:right">Bounty</span><span style="font-size:10px;text-align:right">Multa</span><span style="font-size:10px">Estado</span><span style="font-size:10px">Tier</span><span style="font-size:10px">Dónde pagarlo</span></div>` : '';
  const debt = `<section class="pn card" style="gap:6px"><span class="ti" style="font-size:16px">Deuda por jurisdicción</span>${jhead}${jrows}
    <span class="note">«~» = Tier estimado (el diario solo da el Tier exacto al pagar). Lo sin confirmar caduca si te vas sin ser escaneado. Al reaparecer tras morir se borran las deudas de facción; las de Poder siguen.</span></section>`;

  // --- Línea de sucesos
  const { items: evs, pager: evPager } = bdPage('crev', K.events || [], 6);
  const evRows = evs.length ? evs.map((x) => { const t = CR_TAG[x.kind] || [x.kind, 'd']; return `<div style="display:flex;gap:10px;align-items:center;padding:6px 4px;border-top:1px solid var(--inline);font-size:14px"><span class="num dim" style="width:48px">${hhmm(x.at)}</span>${crTag(t[0], t[1])}<span class="nowrap" style="flex:1;min-width:0">${esc(x.text)}</span></div>`; }).join('')
    : '<div class="empty" style="font-size:14px">Sin sucesos desde el parche 4.5.</div>';
  const events = `<section class="pn card" style="gap:4px;min-height:0;flex:1"><div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Línea de sucesos</span>${evPager}</div>${evRows}</section>`;

  // --- Carga ilegal / robada
  const ic = '<span style="display:inline-flex;width:18px;height:18px;border:1px solid var(--yellow);color:var(--yellow);border-radius:9px;align-items:center;justify-content:center;font-size:11px;flex:none">!</span>';
  const cRows = K.cargo.length ? K.cargo.map((c) => `<div style="display:flex;gap:10px;align-items:center;padding:6px 4px;border-top:1px solid var(--inline);font-size:14px">${c.stolen ? crTag('ROBADA', 'r') : ic}<span class="nowrap" style="flex:1;min-width:0">${esc(c.name)}${c.illegal && c.stolen ? ' <span class="soft" style="font-size:12px">· ilegal en otros sitios</span>' : ''}</span><span class="num">${nf(c.count)} t</span></div>`).join('')
    : '<span class="soft" style="font-size:14px">Nada ilegal ni robado en la bodega.</span>';
  const sale = K.lastIllegalSale ? `<div class="in" style="padding:6px 12px;font-size:13px;color:var(--yellow)">Última venta ilegal: ${esc(K.lastIllegalSale.black ? 'mercado negro' : 'mercado')} · ${nf(K.lastIllegalSale.count)} t ${esc(K.lastIllegalSale.name)} · ${esc(String(K.lastIllegalSale.at || '').slice(0, 10))}</div>` : '';
  const cargo = `<section class="pn card" style="gap:4px"><span class="ti" style="font-size:16px">Carga ilegal o robada</span>${cRows}${sale}
    <span class="note">«Ilegal en otros sitios» sale del mercado al abrirlo en el juego; el diario no dice dónde es ilegal.</span></section>`;

  // --- Limpiar registro: buscador
  const H = K.here;
  const hereTags = H ? `${crTag(`Contacto Admin.: ${H.admin ? 'sí' : 'no'}`, H.admin ? 'c' : 'd')} ${crTag(`Record Cleaner aquí: ${H.cleaner ? 'sí' : 'no'}`, H.cleaner ? 'g' : 'y')}` : '<span class="eb dim" style="font-size:11px">Atraca para ver si la estación tiene Record Cleaner</span>';
  const Q = ui.cleaner || {};
  const cf = ui.cleanerCat || 'todas';
  let list;
  if (Q.loading) list = '<div class="empty">Buscando en Spansh…</div>';
  else if (Q.ok === false) list = `<div class="empty" style="color:var(--amber)">${esc(Q.error || 'No se pudo buscar.')}</div>`;
  else if (!Q.results) list = '<div class="empty" style="font-size:14px;text-align:center">Pulsa el botón para ver las estaciones más cercanas con Record Cleaner.</div>';
  else {
    const r = Q.results.filter((x) => cf === 'todas' || (x.cat || (x.orbital ? 'orbital' : 'otro')) === cf);
    const { items, pager } = bdPage('clean', r, 6);
    const prob = (x) => (x.confirmed ? crTag(x.seen ? 'VISTA POR TI' : 'CONFIRMADA', 'g') : crTag('PROBABLE', 'y'));
    list = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="eb">${nf(r.length)} estaciones${Q.ref ? ` · desde ${esc(Q.ref)}` : ''}</span>${pager}</div>
      <div style="display:flex;flex-direction:column;gap:4px">${items.map((x) => `<button type="button" class="in buyrow ${cleanKey(x) === ui.cleanerPick ? 'on' : ''}" data-cleanpick="${esc(cleanKey(x))}" style="display:grid;grid-template-columns:minmax(0,1fr) 90px 150px;gap:10px;align-items:center;padding:6px 12px;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap">${esc(x.station)} <span class="soft" style="font-size:12px">· ${esc(x.pad || '?')} · ${esc(x.type || '—')}</span></span><span class="eb dim nowrap" style="font-size:10px">${esc(x.system)}${x.security ? ` · <span class="yellow">${esc(CR_SEC(x.security))}</span>` : ''}${x.ls != null ? ` · ${nf(x.ls)} ls` : ''}</span></span>
        <span class="num soft" style="text-align:right">${x.distance != null ? `${nf(x.distance, 1)} al` : '—'}</span><span style="text-align:right">${prob(x)}</span></button>`).join('') || '<span class="soft" style="font-size:14px">Ninguna estación cerca con estos filtros.</span>'}</div>`;
  }
  const pk = (Q.results || []).find((x) => cleanKey(x) === ui.cleanerPick) || null;
  let bar = '';
  if (pk) {
    const hereP = clean(L.system || '').toLowerCase() === String(pk.system || '').toLowerCase();
    const dis = hereP || (ui.plot && ui.plot.running) || !plotReady();
    const tip = hereP ? 'Ya estás en ese sistema' : !plotReady() ? 'Tienes que asignar en el juego las teclas para trazar ruta: mira Teclas pendientes en Ajustes' : `Trazar ruta a ${pk.system}`;
    const dd = (k, val) => (val != null && val !== '' ? ` data-${k}="${esc(String(val))}"` : '');
    bar = `<div class="in" style="padding:8px 12px;display:flex;flex-direction:column;gap:6px;border-color:var(--amber)"><div style="display:flex;align-items:center;gap:10px"><span class="nowrap" style="font-size:15px;flex:1;min-width:0">${esc(pk.station)} <span class="soft">· ${esc(pk.system)}</span></span>
      <button type="button" class="plot-btn" style="width:140px" data-trplot="1"${dd('sys', pk.system)}${dd('st', pk.station)}${dd('dist', pk.distance)}${dd('ls', pk.ls)}${dd('pad', pk.pad)}${dd('action', 'Limpiar registro')}${dd('label', 'Crimen')} ${dis ? 'disabled' : ''} title="${esc(tip)}">${hereP ? 'En este sistema' : 'Trazar ruta'}</button>
      <button type="button" class="nav-btn" style="width:140px" data-copy="1" data-name="${esc(pk.system)}" title="Copia el sistema para pegarlo en el mapa galáctico">Copiar sistema</button></div>${plotLine()}</div>`;
  }
  const finder = `<section class="pn card" style="gap:8px;flex:1;min-height:0">
    <span class="ti" style="font-size:16px">Limpiar registro</span>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${hereTags}</div>
    <button type="button" class="plot-btn" style="width:100%;flex:none" data-cleansearch="1" ${Q.loading ? 'disabled' : ''}>Buscar estación para limpiar registro</button>
    <div style="display:flex;gap:6px;flex-wrap:wrap">${CLEAN_CATS.map(([k, t, tip]) => `<button type="button" class="tab small ${cf === k ? 'on' : ''}" data-cleancat="${k}" title="${esc(tip)}">${t}</button>`).join('')}</div>
    ${bar}${list}
    <span class="note" style="margin-top:auto">Datos de Spansh: estaciones con el servicio del Record Cleaner (CONFIRMADA) y, en sistemas Medium/High Criminal, estaciones sin datos desde el parche 4.5 (PROBABLE). Las que visites con Record Cleaner quedan como «vista por ti».</span></section>`;

  return `<div style="display:flex;flex-direction:column;gap:12px;min-height:0;height:100%">${head}
    <div style="flex:1;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:12px;min-height:0">
      <main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">${debt}${events}</main>
      <div style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">${finder}${cargo}</div>
    </div></div>`;
}
const cleanKey = (x) => `${x.station}|${x.system}`;
const CLEAN_CATS = [['todas', 'Todas', 'Todos los tipos de estación'], ['orbital', 'Orbitales', 'Coriolis, Orbis, Ocellus, Dodec y bases de asteroides'], ['outpost', 'Outposts', 'Outposts en el espacio'], ['planetario', 'Planetarios', 'Puertos y outposts planetarios'], ['asentamiento', 'Asentamientos', 'Asentamientos de superficie (Odyssey)']];
function cleanerSearch() {
  ui.cleaner = { loading: true }; ui.cleanerPick = null; ui.bd_clean = 0; render();
  if (!window.edbubble || !window.edbubble.cleanerSearch) { ui.cleaner = { ok: false, error: 'No disponible.' }; render(); return; }
  window.edbubble.cleanerSearch().then((r) => { ui.cleaner = r; render(); }).catch((e) => { ui.cleaner = { ok: false, error: e.message }; render(); });
}
