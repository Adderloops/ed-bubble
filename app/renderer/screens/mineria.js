'use strict';

/* ---------- Minería ---------- */
const SKULL_PAGE = 5;
const fmtDur = (sec) => { if (sec == null) return '—'; const m = Math.round(sec / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const turnArrow = (rel) => (rel == null ? '' : Math.abs(rel) < 8 ? '↑' : Math.abs(rel) > 165 ? '↓' : rel > 0 ? '↗' : '↖');
const turnText = (rel) => (rel == null ? '' : Math.abs(rel) < 8 ? 'de frente' : Math.abs(rel) > 165 ? 'detrás' : `${Math.round(Math.abs(rel))}° a la ${rel > 0 ? 'derecha' : 'izquierda'}`);
const pager2 = (key, page, pages) => (pages > 1 ? `<span style="display:flex;align-items:center;gap:6px"><button type="button" class="pg" data-mpager="${key}" data-d="-1" ${page === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${page + 1}/${pages}</span><button type="button" class="pg" data-mpager="${key}" data-d="1" ${page >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '');


function screenMineria(s, v) {
  const inSrv = s.status.flags && s.status.flags.isInSRV;
  const shipActive = s.mining && s.mining.lastAt;
  const tab = ui.mineTab || (inSrv ? 'surface' : shipActive ? 'ship' : 'surface');
  const tabs = `<div style="display:flex;gap:8px">
    <button type="button" class="tab ${tab === 'surface' ? 'on' : ''}" data-minetab="surface">Superficie · Rhino</button>
    <button type="button" class="tab ${tab === 'ship' ? 'on' : ''}" data-minetab="ship">Nave · asteroides</button></div>`;
  return `<div style="display:flex;flex-direction:column;gap:12px;min-height:0;height:100%">${tabs}${tab === 'ship' ? mineShip(s) : mineSurface(s, v)}</div>`;
}

function mineSurface(s, v) {
  const k = ui.skull || {};
  const mv = v.mine || {};
  const pos = mv.pos;
  const live = k.live;
  // --- Sesión del plugin
  let sess;
  if (!k.found) {
    sess = `<div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:18px;color:var(--soft)">No encuentro Skull Mining</span><span style="font-size:14px">Instala el plugin en EDMC y ábrelo: ED BUBBLE lee la sesión que calcula.</span></div>`;
  } else if (!live) {
    sess = `<div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:18px;color:var(--soft)">Sin sesión en curso</span><span style="font-size:14px">Baja con el Rhino y empieza a minar. Skull Mining guarda la sesión cada 20 s y aparece aquí.</span></div>`;
  } else {
    const zone = mv.zone ?? live.siteSignal ?? (k.zoneTarget && k.zoneTarget.body === live.body ? k.zoneTarget.index : null);
    sess = `
      <span class="va nowrap" style="font-size:20px">${esc(live.body || '—')}</span>
      <span class="eb ${zone == null ? 'amber' : 'dim'}">${zone == null ? 'Zona desconocida · fíjala como destino en el juego' : `Zona de minería ${zone}`}${live.terrain ? ` · terreno ${esc(live.terrain)}` : ''}</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
        ${stat('Taladros', nf(live.rigs ?? 0))}${stat('Recogidas', nf(live.collections ?? 0))}
        ${stat('Toneladas', nf(live.tonnes), 'cyan')}${stat('t / hora', live.perHour != null ? nf(live.perHour, 0) : '—')}
      </div>
      <div style="display:flex;flex-direction:column;gap:4px">${live.byType.slice(0, 4).map((x) => `<div class="in" style="display:flex;justify-content:space-between;padding:8px 12px"><span class="va">${esc(x.name)}</span><span class="num">${nf(x.tonnes)} t</span></div>`).join('') || '<span class="soft" style="font-size:14px">Aún no has refinado nada.</span>'}</div>
      <span class="eb dim" style="font-size:10px;margin-top:auto">Skull Mining · ${live.perCollection ? `${nf(live.perCollection, 1)} t por recogida · ` : ''}${live.ageS != null ? `actualizado hace ${live.ageS < 60 ? `${Math.round(live.ageS)} s` : fmtDur(live.ageS)}` : ''}</span>`;
  }
  let sessCard = `<section class="pn card" style="min-height:0"><span class="ti" style="font-size:16px">Sesión con el Rhino</span>${sess}</section>`;
  // --- Zonas de minería del cuerpo (antes de bajar: el que tienes fijado o al que te acercas)
  const T = mv.target;
  const zoneSites = {};
  for (const x of mv.sites || []) if (x.zone != null) (zoneSites[x.zone] = zoneSites[x.zone] || []).push(x);
  if (T && (!live || live.body !== T.body)) {
    const n = T.count || 0;
    if (ui.mineZone != null && ui.mineZone > n) ui.mineZone = null;
    const tiles = Array.from({ length: n }, (_, i) => i + 1).map((z) => {
      const list = zoneSites[z] || [];
      const minerals = [...new Set(list.filter((x) => x.usable).map((x) => x.mineral || x.type).filter(Boolean))];
      const sel = T.selected === z; const pick = ui.mineZone === z;
      return `<button type="button" class="in" data-minezone="${z}" style="display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:8px 10px;text-align:left;cursor:pointer;color:var(--va, #e6eef8);${sel ? 'border-color:var(--amber);' : pick ? 'border-color:var(--cyan);' : ''}">
        <span style="display:flex;justify-content:space-between;width:100%"><span class="va ${sel ? 'amber' : ''}" style="font-size:17px">Zona ${z}</span>${sel ? '<span class="eb amber" style="font-size:9px">Fijada</span>' : ''}</span>
        <span class="soft nowrap" style="font-size:11px;max-width:100%;overflow:hidden;text-overflow:ellipsis">${list.length ? esc(minerals.join(' · ') || 'Agotada o no rentable') : 'Sin datos de la flota'}</span>
      </button>`;
    }).join('');
    sessCard = `<section class="pn card" style="min-height:0">
      <span class="ti" style="font-size:16px">Zonas de minería</span>
      <span class="va nowrap" style="font-size:20px">${esc(T.body)}</span>
      ${T.count == null ? '<span class="eb amber">Escanea el cuerpo (FSS o sondas) para saber cuántas zonas tiene</span>' : n ? `<span class="eb dim">${n} zona${n === 1 ? '' : 's'} · la que fijes en el juego sale en ámbar</span>` : '<span class="eb dim">Este cuerpo no tiene zonas de minería</span>'}
      ${n ? `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">${tiles}</div>` : ''}
      <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Debajo de cada zona: lo que la flota ha encontrado allí (Skull Mining). Toca una para ver sus sitios. Lo que contiene cada zona solo lo dice el juego al bajar a órbita.</span>
    </section>`;
  }

  // --- Guía de taladros
  const g = mv.guide;
  let guide;
  if (!pos) guide = '<div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin posición</span><span style="font-size:14px">La guía funciona en la superficie de un planeta.</span></div>';
  else if (!g || !g.nearest) guide = `<div class="in" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px"><span class="num cyan" style="font-size:44px">Libre</span><span class="soft">Sin taladros marcados en este cuerpo</span></div>`;
  else guide = `<div class="in" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border-color:${g.ok ? 'var(--cyan)' : 'var(--amber)'}">
      <span class="eb ${g.ok ? 'cyan' : 'amber'}">${g.ok ? 'Puedes colocar el taladro' : 'Demasiado cerca'}</span>
      <span class="num ${g.ok ? 'cyan' : 'amber'}" style="font-size:52px">${fmtDist(g.nearest.dist)}</span>
      <span class="soft" style="font-size:15px">${g.ok ? `del taladro ${g.nearest.index} (mínimo ${g.minM} m)` : `aléjate ${fmtDist(g.missing)} más del taladro ${g.nearest.index}`}</span>
      <span class="soft" style="font-size:14px">${g.nearest.rel != null ? `Está ${turnText(g.nearest.rel)} ${turnArrow(g.nearest.rel)}` : ''}</span>
    </div>`;
  const guideCard = `<section class="pn card" style="min-height:0">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Guía de taladros</span><span class="eb dim">${mv.marked || 0} marcados${mv.known ? ` · ${mv.known} recogidos` : ''}</span></div>
      ${guide}
      <div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px">
        <button type="button" class="plot-btn" data-rig="add" style="width:100%" ${pos ? '' : 'disabled'}>Taladro aquí</button>
        <button type="button" class="tab" data-rig="undo" ${mv.marked ? '' : 'disabled'}>Deshacer</button>
        <button type="button" class="tab" data-rig="clear" ${mv.marked ? '' : 'disabled'}>Borrar</button>
      </div>
      ${pos ? (mv.marked ? '' : '<span class="eb dim">Aún no hay taladros marcados: «Deshacer» y «Borrar» se activan al marcar el primero.</span>') : '<span class="eb dim">Sin posición todavía: aparece al estar en un anillo con el juego abierto.</span>'}
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <span class="eb dim">Distancia mínima</span>
        <span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-rigmin="-5">−</button><span class="num" style="font-size:18px;min-width:60px;text-align:center">${ui.prefs.rigMin || 75} m</span><button type="button" class="pg" data-rigmin="5">+</button></span>
      </div>
    </section>`;

  // --- Sitios de la flota
  const web = k.web || {};
  let sitesBody;
  if (!web.configured) {
    sitesBody = `<div class="empty" style="flex-direction:column;gap:10px"><span style="font-size:14px">Para ver los sitios de la flota, ED BUBBLE usa la misma URL y clave que tienes en Skull Mining.</span><button type="button" class="tab" data-skull="connect">Usar la conexión de Skull Mining (EDMC)</button>${ui.skullMsg ? `<span class="red" style="font-size:13px">${esc(ui.skullMsg)}</span>` : ''}</div>`;
  } else if (!pos && !T) {
    sitesBody = '<div class="empty">Aparecen al acercarte a un planeta o al fijarlo como destino.</div>';
  } else if (web.status) {
    sitesBody = `<div class="empty" style="flex-direction:column;gap:8px"><span class="red">${esc(web.status)}</span><button type="button" class="tab small" data-skull="refresh">Reintentar</button></div>`;
  } else if (!mv.sites) {
    sitesBody = '<div class="empty">Buscando los sitios de la flota…</div>';
  } else {
    const list = ui.mineZone != null ? mv.sites.filter((x) => x.zone === ui.mineZone) : mv.sites;
    const _pg_sites = fitN('sites', SKULL_PAGE); const pages = Math.max(1, Math.ceil(list.length / _pg_sites));
    ui.sitesPage = Math.min(ui.sitesPage, pages - 1);
    sitesBody = list.length ? list.slice(ui.sitesPage * _pg_sites, (ui.sitesPage + 1) * _pg_sites).map((x) => `
      <div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:6px 12px;${x.usable ? '' : 'opacity:.55'}">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:16px">${esc(x.mineral || x.type || '?')}${x.rigs ? ` ×${x.rigs}` : ''}</span><span class="eb dim nowrap" style="font-size:10px">${x.depleted ? 'Agotado' : x.notWorth ? 'No rentable' : x.zone != null ? `Zona ${x.zone}` : ''}${x.dist != null ? ` · ${turnText(x.rel)}` : ''}</span></span>
        <span class="num" style="font-size:16px">${x.dist != null ? `${fmtDist(x.dist)} ${turnArrow(x.rel)}` : '—'}</span>
        <button type="button" class="tab small" data-spot="${x.lat},${x.lon}" title="Fijar como destino de la brújula (Órbita planetaria)">Fijar</button>
      </div>`).join('') + `<span style="display:flex;justify-content:flex-end">${pager2('sites', ui.sitesPage, pages)}</span>` : '<div class="empty">La flota no tiene sitios en este cuerpo todavía.</div>';
  }
  const sitesCard = `<section class="pn card" style="min-height:0">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Sitios de la flota${ui.mineZone != null ? ` · zona ${ui.mineZone}` : ''}</span>${ui.mineZone != null ? '<button type="button" class="tab small" data-minezone="0">Todas</button>' : ''}${web.configured ? '<button type="button" class="tab small" data-skull="web">Web Skullmining</button>' : ''}</div>
      <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${sitesBody}</div>
      ${web.configured ? '<button type="button" class="tab small" data-skull="disconnect" style="margin-top:auto;align-self:flex-start">Desconectar</button>' : ''}
    </section>`;
  return `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;flex:1;min-height:0">${sessCard}${guideCard}${sitesCard}</div>`;
}

function mineShip(s) {
  const m = s.mining || {};
  const p = (m.prospects || [])[0];
  const pros = p ? `
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Contenido', p.content || '—', /high|alto/i.test(p.content || '') ? 'cyan' : '')}${stat('Queda', p.remaining != null ? `${nf(p.remaining, 0)} %` : '—')}</div>
      ${p.motherlode ? `<div class="in" style="padding:10px 12px;border-color:var(--amber)"><span class="eb amber">Núcleo de</span> <span class="va" style="font-size:18px">${esc(p.motherlode)}</span></div>` : ''}
      <div style="display:flex;flex-direction:column;gap:6px">${p.materials.slice(0, 5).map((x) => `<div style="display:grid;grid-template-columns:140px minmax(0,1fr) 60px;gap:10px;align-items:center"><span class="va nowrap">${esc(x.name)}</span><span class="bar"><span style="width:${Math.min(100, x.pct)}%;background:var(--cyan)"></span></span><span class="num" style="text-align:right">${nf(x.pct, 1)} %</span></div>`).join('')}</div>`
    : '<div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin prospecciones</span><span style="font-size:14px">Lanza un dron prospector a un asteroide.</span></div>';
  const refined = Object.values(m.refined || {}).sort((a, b) => b.tonnes - a.tonnes);
  const total = refined.reduce((a, x) => a + x.tonnes, 0);
  const hours = m.since && m.lastAt ? (Date.parse(m.lastAt) - Date.parse(m.since)) / 3600000 : 0;
  const cap = s.ship.cargoCapacity; const used = (s.cargo && s.cargo.count) || 0;
  const sess = `
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
        ${stat('Refinado', `${nf(total)} t`, 'cyan')}${stat('t / hora', hours > 0.05 ? nf(total / hours, 0) : '—')}
        ${stat('Bodega', cap ? `${nf(used)} / ${nf(cap)} t` : nf(used), cap && used >= cap ? 'amber' : '')}${stat('Drones', `${nf(m.drones ? m.drones.prospector : 0)} P · ${nf(m.drones ? m.drones.collection : 0)} R`)}
      </div>
      <div style="display:flex;flex-direction:column;gap:4px">${refined.slice(0, 5).map((x) => `<div class="in" style="display:flex;justify-content:space-between;padding:8px 12px"><span class="va">${esc(x.name)}</span><span class="num">${nf(x.tonnes)} t</span></div>`).join('') || '<span class="soft" style="font-size:14px">Aún no has refinado nada desde el despegue.</span>'}</div>
      <span class="eb dim" style="font-size:10px;margin-top:auto">Desde el último despegue${m.cracked ? ` · ${m.cracked} núcleos abiertos` : ''}${m.since ? ` · ${fmtDur(hours * 3600)}` : ''}</span>`;
  const list = m.prospects || [];
  const prPer = fitN('prosp', 6); const pages = Math.max(1, Math.ceil(list.length / prPer));
  ui.prospPage = Math.min(ui.prospPage, pages - 1);
  const hist = list.length ? list.slice(ui.prospPage * prPer, (ui.prospPage + 1) * prPer).map((x, i) => {
    const best = x.materials[0];
    return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:6px 12px">
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${best ? `${esc(best.name)} ${nf(best.pct, 1)} %` : '—'}${x.motherlode ? ` · <span class="amber">núcleo de ${esc(x.motherlode)}</span>` : ''}</span><span class="eb dim" style="font-size:10px">${esc(x.content || '')}${x.materials.length > 1 ? ` · ${x.materials.slice(1, 3).map((y) => `${esc(y.name)} ${nf(y.pct, 0)} %`).join(' · ')}` : ''}</span></span>
      <span class="num soft" style="font-size:13px">${x.at ? new Date(x.at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : ''}</span></div>`;
  }).join('') : '<div class="empty">Sin prospecciones desde el despegue.</div>';
  return `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;flex:1;min-height:0">
    <section class="pn card" style="min-height:0"><span class="ti" style="font-size:16px">Última prospección</span>${pros}</section>
    <section class="pn card" style="min-height:0"><span class="ti" style="font-size:16px">Esta sesión</span>${sess}</section>
    <section class="pn card" style="min-height:0"><div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Prospecciones</span>${pager2('prosp', ui.prospPage, pages)}</div><div style="display:flex;flex-direction:column;gap:4px">${hist}</div></section>
  </div>`;
}

async function skullAction(a) {
  const api = window.edbubble; ui.skullMsg = null;
  if (a === 'connect') { const r = await api.skullConnect(); if (!r.ok) ui.skullMsg = r.error; ui.skull = await api.skull(); }
  else if (a === 'disconnect') { await api.skullDisconnect(); ui.skull = await api.skull(); }
  else if (a === 'refresh') await api.skullRefresh();
  else if (a === 'web') await api.openSkullWeb();
  render();
}
