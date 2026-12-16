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

/** Mapa de la guía de taladros: tú en el centro mirando arriba; cada taladro con su círculo de distancia mínima. */
function rigMap(g, gh) {
  gh = gh || [];
  const S = 300, c = S / 2, minM = g.minM;
  const far = Math.max(0, ...g.rigs.map((r) => r.dist), ...gh.map((r) => r.dist));
  const range = Math.max(minM * 1.6, Math.min(far * 1.15, minM * 3.2));
  const k = (c - 8) / range;
  let grid = '';
  const step = minM >= 60 ? 50 : 25;
  for (let m = step; m < range; m += step) grid += `<circle cx="${c}" cy="${c}" r="${m * k}" fill="none" stroke="var(--line, #1f3350)" stroke-width="1" stroke-dasharray="2 5" opacity=".7"/>`;
  const items = g.rigs.map((r) => {
    const a = (r.rel * Math.PI) / 180, d = r.dist;
    const x = c + Math.sin(a) * d * k, y = c - Math.cos(a) * d * k;
    const out = d > range;
    const inside = d < minM;
    const col = inside ? 'var(--red, #ff5d5d)' : 'var(--cyan)';
    if (out) {
      const e = (c - 10) / d;
      return `<rect x="${c + Math.sin(a) * d * e - 3}" y="${c - Math.cos(a) * d * e - 3}" width="6" height="6" fill="none" stroke="#fff"/>`;
    }
    return `<circle cx="${x}" cy="${y}" r="${minM * k}" fill="${inside ? 'rgba(255,93,93,.10)' : 'none'}" stroke="${col}" stroke-width="${inside ? 2.5 : 2}"/>
      <rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="#fff" stroke="#000"/><text x="${x}" y="${y - 10}" text-anchor="middle" fill="#fff" font-size="14" font-family="inherit">${r.index}</text>`;
  }).join('');
  const ghosts = gh.map((r) => {
    const a = (r.rel * Math.PI) / 180, x = c + Math.sin(a) * r.dist * k, y = c - Math.cos(a) * r.dist * k;
    if (r.dist > range) return '';
    return `<circle cx="${x}" cy="${y}" r="${minM * k}" fill="none" stroke="var(--amber, #ffc857)" stroke-width="2" stroke-dasharray="7 6"/><rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="none" stroke="var(--amber, #ffc857)"/>`;
  }).join('');
  const toNext = gh[0] && gh[0].dist <= range ? `<line x1="${c}" y1="${c}" x2="${c + Math.sin((gh[0].rel * Math.PI) / 180) * gh[0].dist * k}" y2="${c - Math.cos((gh[0].rel * Math.PI) / 180) * gh[0].dist * k}" stroke="var(--amber, #ffc857)" stroke-dasharray="4 4"/>` : '';
  return `<svg viewBox="0 0 ${S} ${S}" style="width:100%;max-width:420px;aspect-ratio:1;align-self:center;background:#0b1626;border:1px solid var(--line, #1f3350);border-radius:6px">
    ${grid}${ghosts}${items}${toNext}
    <polygon points="${c},${c - 12} ${c - 9},${c + 9} ${c},${c + 4} ${c + 9},${c + 9}" fill="var(--amber, #ffc857)" stroke="#000"/>
    <text x="8" y="16" fill="var(--soft, #8aa)" font-size="12" font-family="inherit">${g.northUp ? 'Norte arriba' : 'Arriba = hacia donde miras'}</text>
    <text x="${S - 8}" y="${S - 8}" text-anchor="end" fill="var(--soft, #8aa)" font-size="12" font-family="inherit">círculo = ${minM} m</text></svg>`;
}

/** Radar de sitios de la flota (como el minimapa de Skull Mining): tú en el centro, arriba = hacia donde miras. */
function siteRadar(list, sel, pos, big) {
  const S = 300, c = S / 2, R = 138;
  const withD = list.filter((x) => x.dist != null);
  const near = big ? withD.filter((x) => x.dist <= 5000).slice(0, 30) : withD.slice(0, 6);
  const range = Math.max(big ? 400 : 120, Math.min(5000, Math.ceil(Math.max(...near.map((x) => x.dist), sel && sel.dist || 0) * 1.1 / 50) * 50));
  const pt = (x) => { const a = ((x.rel != null ? x.rel : x.bearing) * Math.PI) / 180, k = Math.min(x.dist / range, 1) * (R - 8); return [c + Math.sin(a) * k, c - Math.cos(a) * k, x.dist > range]; };
  const col = (x) => (x.depleted ? '#8c8c8c' : x.notWorth ? '#ff5d5d' : ['#4fd1ff', '#b28dff', '#45d483', '#ff9de2', '#7cf0e0', '#9fb8ff', '#c7f08a', '#f0a3ff'][[...String(x.mineral || x.type || '')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 8]);
  let dots = '';
  [...withD].reverse().forEach((x) => {
    const [px, py, out] = pt(x), cl = col(x), isSel = sel && x.lat === sel.lat && x.lon === sel.lon;
    if (isSel) dots += `<line x1="${c}" y1="${c}" x2="${px}" y2="${py}" stroke="#ffd23f" stroke-width="2" stroke-dasharray="6 3"/><circle cx="${px}" cy="${py}" r="11" fill="none" stroke="#ffd23f" stroke-width="2"/>`;
    dots += `<circle cx="${px}" cy="${py}" r="${out ? 4 : 6}" fill="${out ? 'none' : cl}" stroke="${cl}" stroke-width="2"/>`;
    if (!out || isSel) dots += `<text x="${px + 13}" y="${py + 4}" fill="${cl}" font-size="12" font-family="inherit">${esc(x.mineral || x.type || '?')}${x.zone != null ? ` z${x.zone}` : ''}</text>`;
  });
  const north = pos && pos.heading != null ? '' : '';
  return `<svg viewBox="0 0 ${S} ${S}" style="width:100%;max-width:${big ? 500 : 330}px;aspect-ratio:1;align-self:center"><circle cx="${c}" cy="${c}" r="${R}" fill="rgba(6,20,34,.72)" stroke="var(--nv-hi, var(--amber, #ffc857))" stroke-width="2"/><circle cx="${c}" cy="${c}" r="${(R - 8) / 2}" fill="none" stroke="var(--nv-hi, var(--amber, #ffc857))" stroke-dasharray="2 6"/><text x="${c + 5}" y="${c - (R - 8) / 2 - 4}" fill="#fff" font-size="11" font-family="inherit">${fmtDist(range / 2)}</text>${dots}${north}<polygon points="${c},${c - 11} ${c - 8},${c + 8} ${c},${c + 3} ${c + 8},${c + 8}" fill="#fff" stroke="#000"/></svg>`;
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

  // --- Guía de taladros (Rhino): mapa con círculos, colocar / quitar / borrar y sitios de la vez anterior
  const g = mv.guide;
  const gh = mv.ghosts || [];
  const sv = mv.saved;
  let guide;
  if (!pos) guide = '<div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin posición</span><span style="font-size:14px">La guía funciona en la superficie de un planeta.</span></div>';
  else {
    const near = gh[0];
    const info = near ? `<span class="eb cyan">Siguiente: sitio de la vez anterior</span><span class="soft" style="font-size:14px">a ${fmtDist(near.dist)}, ${turnText(near.rel)} ${turnArrow(near.rel)}${g && g.nearest ? (g.ok ? ' · aquí se puede colocar ✔' : ` · aquí aún no: aléjate ${fmtDist(g.missing)} del taladro ${g.nearest.index}`) : ''}</span>`
      : g && g.nearest ? `<span class="eb ${g.ok ? 'cyan' : 'amber'}">${g.ok ? 'Puedes colocar aquí ✔' : 'Demasiado cerca ✖'}</span><span class="soft" style="font-size:14px">${g.ok ? `taladro ${g.nearest.index} a ${fmtDist(g.nearest.dist)} (mínimo ${g.minM} m)` : `aléjate ${fmtDist(g.missing)} del taladro ${g.nearest.index} (está a ${fmtDist(g.nearest.dist)})`}</span>`
      : '<span class="eb cyan">Sin taladros marcados</span><span class="soft" style="font-size:14px">Coloca el primero y pulsa «Taladro colocado aquí».</span>';
    guide = `<div style="display:flex;flex-direction:column;gap:8px;min-height:0">${rigMap(g || { rigs: [], minM: ui.prefs.rigMin || 75, northUp: false }, gh)}
      <div class="in" style="display:flex;flex-direction:column;border-color:${g && g.nearest && !g.ok ? 'var(--amber)' : 'var(--cyan)'};padding:8px 12px">${info}</div></div>`;
  }
  const rows = (mv.marked ? Array.from({ length: mv.marked }, (_, i) => `<div class="in" style="display:flex;align-items:center;justify-content:space-between;padding:3px 10px"><span class="va" style="font-size:14px">Taladro ${i + 1}</span><span class="soft" style="font-size:12px">colocado</span><button type="button" class="pg" data-rig="del:${i}" title="Quitar este taladro y su círculo">×</button></div>`).join('') : '');
  const savedBox = pos && sv ? `<div class="in" style="padding:8px 12px;display:flex;flex-direction:column;gap:6px"><span class="eb">Última vez en este cuerpo</span>
      <span class="soft" style="font-size:13px">${sv.count} taladro${sv.count === 1 ? '' : 's'} guardados hace ${sv.days} día${sv.days === 1 ? '' : 's'} · el yacimiento se recupera entre 21 y 28 días ${sv.ready ? '<b style="color:var(--cyan)">(ya puede estar listo)</b>' : `<b style="color:var(--amber)">(aún faltan ~${21 - sv.days} días)</b>`}</span>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="tab ${gh.length ? '' : 'on'}" data-rig="load">Cargar sitios anteriores</button><button type="button" class="tab" data-rig="forget">Olvidar</button></div></div>` : '';
  const guideCard = `<section class="pn card" style="min-height:0;overflow:auto">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Guía de taladros</span><span class="eb dim">${mv.marked || 0} colocados${gh.length ? ` · ${gh.length} por colocar` : ''}${mv.known ? ` · ${mv.known} recogidos` : ''}</span></div>
      ${guide}
      <button type="button" class="plot-btn" data-rig="add" style="width:100%" ${pos ? '' : 'disabled'}>Taladro colocado aquí</button>
      ${rows}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="tab" data-rig="undo" ${mv.marked ? '' : 'disabled'}>Quitar último</button><button type="button" class="tab" data-rig="clear" ${mv.marked || gh.length ? '' : 'disabled'}>Borrar todos los círculos</button></div>
      ${savedBox}
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <span class="eb dim">Distancia mínima</span>
        <span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-rigmin="-5">−</button><span class="num" style="font-size:18px;min-width:60px;text-align:center">${ui.prefs.rigMin || 75} m</span><button type="button" class="pg" data-rigmin="5">+</button></span>
      </div>
    </section>`;

  // --- Sitios de la flota: radar + lista para elegir
  const web = k.web || {};
  let sitesBody;
  let radar = '';
  let pickedInfo = '';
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
    const key = (x) => `${x.lat},${x.lon}`;
    const sel = list.find((x) => key(x) === ui.mineSite) || null;
    if (list.some((x) => x.dist != null)) radar = siteRadar(list, sel, pos, !(s.status.flags && s.status.flags.isInSRV));
    if (sel && sel.dist != null) pickedInfo = `<div class="in" style="padding:8px 12px;border-color:#ffd23f"><span class="eb" style="color:#ffd23f">→ ${esc(sel.mineral || sel.type || '?')}${sel.zone != null ? ` · zona ${sel.zone}` : ''}</span><br><span class="va">${fmtDist(sel.dist)}</span> <span class="soft" style="font-size:14px">· ${turnText(sel.rel)} ${turnArrow(sel.rel)}</span></div>`;
    const _pg_sites = fitN('sites', SKULL_PAGE); const pages = Math.max(1, Math.ceil(list.length / _pg_sites));
    ui.sitesPage = Math.min(ui.sitesPage, pages - 1);
    sitesBody = list.length ? list.slice(ui.sitesPage * _pg_sites, (ui.sitesPage + 1) * _pg_sites).map((x) => `
      <div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:6px 12px;${x.usable ? '' : 'opacity:.55'}${sel && key(x) === key(sel) ? ';border-color:#ffd23f' : ''}">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:16px">${sel && key(x) === key(sel) ? '★ ' : ''}${esc(x.mineral || x.type || '?')}${x.rigs ? ` ×${x.rigs}` : ''}</span><span class="eb dim nowrap" style="font-size:10px">${x.depleted ? 'Agotado' : x.notWorth ? 'No rentable' : x.zone != null ? `Zona ${x.zone}` : ''}${x.dist != null ? ` · ${turnText(x.rel)}` : ''}</span></span>
        <span class="num" style="font-size:16px">${x.dist != null ? `${fmtDist(x.dist)} ${turnArrow(x.rel)}` : '—'}</span>
        <button type="button" class="tab small ${sel && key(x) === key(sel) ? 'on' : ''}" data-minesite="${x.lat},${x.lon}" title="Elegir este sitio: el radar lo marca y la brújula de la nave apunta a él">${sel && key(x) === key(sel) ? 'Objetivo' : 'Elegir'}</button>
      </div>`).join('') + `<span style="display:flex;justify-content:flex-end">${pager2('sites', ui.sitesPage, pages)}</span>` : '<div class="empty">La flota no tiene sitios en este cuerpo todavía.</div>';
  }
  const zoneChips = ui.mineZone != null ? '<button type="button" class="tab small" data-minezone="0">Todas las zonas</button>' : '';
  const sitesCard = `<section class="pn card" style="min-height:0;overflow:auto">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:34px"><span class="ti" style="font-size:16px">Sitios de la flota${ui.mineZone != null ? ` · zona ${ui.mineZone}` : ''}</span>${zoneChips}${web.configured ? '<button type="button" class="tab small" data-skull="web">Web Skullmining</button>' : ''}</div>
      ${radar}${pickedInfo}
      <div style="display:flex;flex-direction:column;gap:4px;min-height:0">${sitesBody}</div>
      ${web.configured ? '<button type="button" class="tab small" data-skull="disconnect" style="margin-top:auto;align-self:flex-start">Desconectar</button>' : ''}
    </section>`;

  // --- Modo Rhino: franja de sesión + guía de taladros + sitios. Modo nave: brújula + sitios.
  const inRhino = !!(s.status.flags && s.status.flags.isInSRV);
  if (inRhino) {
    const zone = live ? (mv.zone ?? live.siteSignal ?? (k.zoneTarget && k.zoneTarget.body === live.body ? k.zoneTarget.index : null)) : null;
    const st = (l, v2, c) => `<div class="stat" style="padding:6px 12px"><span class="eb">${l}</span><span class="num ${c || ''}" style="font-size:22px">${v2}</span></div>`;
    const strip = !k.found || !live
      ? `<section class="pn card" style="min-height:0;padding:10px 14px;display:flex;flex-direction:row;align-items:center;gap:14px"><span class="ti" style="font-size:16px">Sesión con el Rhino</span><span class="soft" style="font-size:14px">${!k.found ? 'No encuentro Skull Mining: instala el plugin en EDMC y ábrelo.' : 'Sin sesión en curso: empieza a minar y aparece aquí (Skull Mining la guarda cada 20 s).'}</span></section>`
      : `<section class="pn card" style="min-height:0;padding:10px 14px;gap:8px">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px"><span style="min-width:0"><span class="ti" style="font-size:16px">Sesión con el Rhino</span> <span class="va nowrap" style="font-size:16px;margin-left:12px">${esc(live.body || '—')}</span></span><span class="eb ${zone == null ? 'amber' : 'dim'}">${zone == null ? 'Zona desconocida · fíjala como destino en el juego' : `Zona ${zone}`}${live.terrain ? ` · terreno ${esc(live.terrain)}` : ''}${live.perCollection ? ` · ${nf(live.perCollection, 1)} t por recogida` : ''}</span></div>
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) minmax(0,1.6fr);gap:8px">${st('Taladros', nf(live.rigs ?? 0))}${st('Recogidas', nf(live.collections ?? 0))}${st('Toneladas', nf(live.tonnes), 'cyan')}${st('t / hora', live.perHour != null ? nf(live.perHour, 0) : '—')}<div class="stat" style="padding:6px 12px"><span class="eb">Mineral</span><span class="va nowrap" style="font-size:17px">${live.byType.slice(0, 3).map((x) => `${esc(x.name)} ${nf(x.tonnes)} t`).join(' · ') || 'Aún nada refinado'}</span></div></div></section>`;
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);gap:12px;flex:1;min-height:0"><div style="grid-column:1/-1;display:flex;flex-direction:column">${strip}</div>${guideCard}${sitesCard}</div>`;
  }
  const nav = v.surfaceNav;
  const compassCard = `<section class="pn card" style="min-height:0;overflow:hidden"><div style="display:flex;align-items:center;min-height:34px"><span class="ti" style="font-size:16px">Brújula${nav && nav.sameBody ? ' · al sitio elegido' : ''}</span></div>
      ${nav ? compassBlock(s, nav, 500, true) : '<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin destino</span><span style="font-size:14px">Elige un sitio de la flota y la brújula te lleva hasta él al entrar en órbita.</span></div>'}</section>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;flex:1;min-height:0">${compassCard}${sitesCard}</div>`;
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
