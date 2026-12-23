'use strict';

/* ---------- Combate ---------- */
const CB_PER = { kills: 6, cobrar: 3, masacre: 3, conflictos: 2, cerca: 5 };
function cbPager(key, page, pages) {
  return pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-cbpg="${key}" data-d="-1" ${page === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${page + 1}/${pages}</span><button type="button" class="pg" data-cbpg="${key}" data-d="1" ${page >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
}
function cbPage(key, list) {
  const per = fitN(`cb_${key}`, CB_PER[key], `[data-cbpg="${key}"]`); const pages = Math.max(1, Math.ceil(list.length / per));
  const k = `cb_${key}`; ui[k] = Math.min(ui[k] || 0, pages - 1);
  return { items: list.slice(ui[k] * per, ui[k] * per + per), pager: cbPager(key, ui[k], pages) };
}
function cbBar(label, pct, col) {
  const r = pct == null ? null : Math.max(0, Math.min(100, pct));
  return `<div style="display:flex;flex-direction:column;gap:4px"><div style="display:flex;justify-content:space-between"><span class="eb">${label}</span><span class="num" style="font-size:18px;color:${col}">${r == null ? '—' : `${nf(r)} %`}</span></div><span class="bar" style="height:10px"><span style="width:${r || 0}%;background:${col}"></span></span></div>`;
}
const agoText = (iso) => { if (!iso) return ''; const sec = Math.max(0, (Date.now() - Date.parse(iso)) / 1000); return sec < 60 ? 'ahora' : sec < 3600 ? `hace ${Math.round(sec / 60)} min` : `${String(iso).slice(0, 10)} ${hhmm(iso)}`; };

function cbAct(id, label, extra = '', icon = '') {
  const a = actAttrs(id);
  const ic = icon ? `<i class="nic nic-${icon}"></i><span class="lb">${label}</span>` : label;
  return `<button type="button" class="act${a.cls || ''} ${extra}${icon ? ' act-ic' : ''}" data-act="${id}" ${a.dis} title="${esc(a.title)}">${ic}${a.key ? `<span class="k">${esc(a.key)}</span>` : ''}</button>`;
}
/** Iconos de los comandos del caza (EDAssets). */
const FIGHTER_IC = { f_focus: 'attack_target', f_attack: 'engage_at_will', f_defend: 'defend', f_hold: 'hold_position', f_pos: 'maintain_formation', f_follow: 'follow_me', f_dock: 'recall_fighter', f_orders: 'switch' };
const FIGHTER = [['f_focus', 'Atacar mi objetivo'], ['f_attack', 'Atacar a discreción'], ['f_defend', 'Defenderme'], ['f_hold', 'Alto el fuego'], ['f_pos', 'Mantener posición'], ['f_follow', 'Seguirme'], ['f_dock', 'Volver a la nave'], ['f_orders', 'Abrir órdenes']];
/* ---------- SRV: vehículo, volver a la nave, materiales en bruto y controles ---------- */
const SRV_TOGGLES = [['Freno de mano', 'isSRVHandbrake', 'srv_brake'], ['Asist. conducción', 'isSRVDriveAssist', 'srv_assist'], ['Torreta', 'isSRVUsingTurretView', 'srv_turret'], ['Faros', 'areLightsOn', 'srv_lights'], ['Visión noct.', 'isNightVision', 'nightvision'], ['Recolector', 'isCargoScoopDeployed', 'srv_scoop'], ['Modo análisis', 'isHUDInAnalysisMode', 'srv_analysis']];
const SRV_ACTIONS = [['Llamar / despedir nave', 'srv_ship'], ['Fijar objetivo', 'srv_target'], ['Mapa del sistema', 'srv_sysmap'], ['Mapa galáctico', 'srv_galmap'], ['Expulsar carga', 'srv_eject']];
/** Pestañas de la página: SRV (Scarab y Scorpion), Rhino y Nomad. Cada una adapta controles, escáner y armas al vehículo. */
const SRV_TABS = [['srv', 'SRV'], ['rhino', 'RHINO'], ['nomad', 'NOMAD']];
const srvTabOf = (V) => (V && V.deployed ? (V.kind === 'rhino' ? 'rhino' : V.kind === 'nomad' ? 'nomad' : 'srv') : null);
/** Nombre del botón del menú: SRV, RHINO o NOMAD según lo que tengas desplegado. */
function srvNavLabel(v) {
  const t = srvTabOf(v && v.srv);
  return t === 'rhino' ? 'Rhino' : t === 'nomad' ? 'Nomad' : 'SRV';
}
const SRV_TOGGLES_NOMAD = ['srv_lights', 'nightvision', 'srv_analysis'];
const SRV_ACTIONS_NOMAD = [['Llamar / despedir nave', 'srv_ship'], ['Mapa del sistema', 'srv_sysmap'], ['Mapa galáctico', 'srv_galmap'], ['Cámara del vehículo', 'cam_srv']];
function screenSrv(s, v) {
  const V = v.srv; const st = s.status; const fl = st.flags || {};
  const dep = srvTabOf(V);
  // la pestaña sigue al vehículo desplegado; solo se puede previsualizar otra hasta que cambie el vehículo
  if (ui.srvTabFor !== dep) { ui.srvTabFor = dep; ui.srvTab = null; }
  const tab = ui.srvTab || dep;
  const live = !!tab && tab === dep;
  const inSrv = live;
  const tabsBar = `<section class="pn card" style="flex-direction:row;align-items:center;gap:8px;padding:8px 12px;flex:0 0 auto">${SRV_TABS.map(([k, l]) => `<button type="button" class="tab ${tab === k ? 'on' : ''}" data-srvtab="${k}">${l}${dep === k ? ' <span class="dot on"></span>' : ''}</button>`).join('')}<span class="soft" style="margin-left:auto;font-size:13px">${dep ? 'El punto marca lo que tienes desplegado. Pulsa otra pestaña para verla.' : 'Despliega un vehículo desde el panel derecho de la nave.'}</span></section>`;
  if (!tab) {
    const info = { srv: [['Escáner', 'Ondas del SRV: afloramientos y cristales'], ['Armas', 'Torreta y grupo de fuego'], ['Manejo', 'Conducción con freno de mano y asistencia']], rhino: [['Escáner', 'Ondas del SRV y sesión de Skull Mining'], ['Armas', 'Torreta y grupo de fuego'], ['Manejo', 'Conducción; zonas y taladros en Minería']], nomad: [['Escáner', 'Descubrimiento Mk II: señales biológicas'], ['Armas', 'Sin armas'], ['Manejo', 'Vuelo con propulsores; muestras en Exobiología']] };
    const cards = [['srv', 'SRV', 'Scarab y Scorpion: conducción, torreta, escáner de ondas y materiales en bruto.'], ['rhino', 'RHINO', 'Minería de superficie: sesión, taladros y materiales.'], ['nomad', 'NOMAD', 'Exploración y exobiología: Escáner de descubrimiento, brújula y muestras.']].map(([k, t, d]) => `<button type="button" class="pn card" data-srvtab="${k}" style="text-align:left;cursor:pointer;gap:10px"><span class="ti" style="font-size:24px;color:var(--cyan)">${t}</span><span class="soft" style="font-size:15px">${d}</span>${info[k].map(([a, b]) => `<div class="in" style="padding:8px 12px;display:flex;flex-direction:column;gap:2px"><span class="eb">${a}</span><span class="va" style="font-size:15px">${b}</span></div>`).join('')}</button>`).join('');
    const rawAll = srvRawGrid(V, false);
    return `<div style="display:flex;flex-direction:column;gap:12px;min-height:0;flex:1">${tabsBar}
      <section class="pn card" style="flex:0 0 auto"><span class="eb">Vehículo de superficie</span><span class="ti nowrap" style="font-size:34px">Ninguno desplegado</span><span class="soft" style="font-size:15px">Baja a un planeta y despliega un SRV, el Rhino o la Nomad desde el panel derecho de la nave.</span></section>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:12px;flex:1;min-height:0"><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;min-height:0">${cards}</div>${rawAll}</div></div>`;
  }
  const kindName = { srv: 'Vehículo de superficie', rhino: 'Vehículo de minería', nomad: 'Nave de exploración' }[tab];
  const since = live && V.launchedAt ? ` · fuera desde las ${hhmm(V.launchedAt)}` : '';
  const sh = V.ship;
  const shipLine = !sh ? 'Sin datos de dónde está tu nave (aparece al aterrizar).' : sh.present ? `Aparcada en ${esc(clean(sh.body) || 'la superficie')}` : 'Despedida: está en órbita hasta que la llames';
  const title = live ? esc(V.name || (tab === 'srv' ? 'SRV' : tab.toUpperCase())) : tab.toUpperCase();
  const place = live && st.bodyName ? `${esc(clean(st.bodyName))}${st.latitude != null ? ` · ${nf(st.latitude, 4)}, ${nf(st.longitude, 4)}` : ''} · gravedad ${fmtGravity(s)}` : live ? 'Sin datos de posición todavía.' : 'Previsualización: no tienes este vehículo desplegado.';
  const stat = (l, val) => `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:10px 14px;min-width:110px"><span class="eb">${l}</span><span class="num" style="font-size:26px;color:var(--amber)">${val}</span></div>`;
  const nomadStats = tab === 'nomad' && live ? `${stat('Altitud', st.altitude != null ? `${nf(st.altitude, 0)} m` : '—')}${stat('Rumbo', st.heading != null ? `${nf(st.heading, 0)}°` : '—')}` : '';
  const shipBox = `<div class="in" style="display:flex;flex-direction:column;gap:4px;padding:12px 14px;min-width:260px;border-left:3px solid ${sh && sh.present ? 'var(--cyan)' : 'var(--amber)'}">
          <span class="eb">Tu nave</span><span class="va" style="font-size:17px">${live ? shipLine : '—'}</span>
          ${live && V.shipNav && V.shipNav.sameBody && sh && sh.present ? `<span class="num cyan" style="font-size:20px">${fmtDist(V.shipNav.distance)} · rumbo ${nf(V.shipNav.bearing, 0)}°</span>` : ''}</div>`;
  const chips = tab === 'nomad' ? indGrid([{ on: !!fl.areLightsOn, l: 'Faros' }, { on: !!fl.isNightVision, l: 'Visión nocturna' }, { on: !!fl.isHUDInAnalysisMode, l: 'Análisis' }], 4)
    : indGrid([{ on: !!fl.isSRVHandbrake, l: 'Freno de mano' }, { on: !!fl.isSRVDriveAssist, l: 'Asistencia' }, { on: !!fl.isSRVUsingTurretView, l: 'Torreta' }, { on: !!fl.isSRVTurretRetracted, l: 'Torreta recogida' }, { on: !!fl.areLightsOn, l: 'Faros' }, { on: !!fl.isSRVHighBeam, l: 'Largas' }, { on: !!fl.isNightVision, l: 'Visión nocturna' }, { on: !!fl.isHUDInAnalysisMode, l: 'Análisis' }, { on: !!fl.isCargoScoopDeployed, l: 'Recolector' }], 4);
  const headCard = `<section class="pn card" style="border-left:3px solid ${inSrv ? 'var(--cyan)' : 'var(--line2)'};flex:0 0 auto">
      <div style="display:flex;gap:16px;align-items:stretch;justify-content:space-between">
        <div style="display:flex;flex-direction:column;gap:6px;min-width:0;flex:1">
          <span class="eb">${kindName}${since}</span>
          <span class="ti nowrap" style="font-size:34px">${title}</span>
          <span class="soft nowrap" style="font-size:15px">${place}</span>
        </div>
        <div style="display:flex;gap:10px">${nomadStats}${shipBox}</div>
      </div>
      ${live ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${chips}</div>` : ''}
    </section>`;

  // Brújula: a la nave o al destino fijado (la Nomad también a la siguiente muestra desde Exobiología)
  const hasTarget = !!v.surfaceNav;
  const shipOk = !!(live && V.shipNav && sh && sh.present);
  let to = ui.srvTo || (hasTarget ? 'target' : 'ship');
  if (to === 'target' && !hasTarget) to = 'ship';
  const nav = to === 'target' ? v.surfaceNav : V.shipNav;
  const navOk = live && (to === 'target' ? hasTarget : shipOk);
  const toTabs = `<span style="display:flex;gap:6px">${[['ship', 'A la nave', shipOk], ['target', 'Al destino', hasTarget]].map(([k, t, ok]) => `<button type="button" class="tab small ${to === k ? 'on' : ''}" data-srvto="${k}" ${ok ? '' : 'disabled'}>${t}</button>`).join('')}</span>`;
  const compass = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Brújula</span>${toTabs}</div>
      ${navOk ? compassBlock(s, nav) : `<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">${!live ? 'Sin vehículo desplegado' : to === 'ship' ? (sh && !sh.present ? 'La nave está en órbita' : 'No sé dónde está tu nave') : 'Sin destino'}</span><span style="font-size:14px">${!live ? 'La brújula aparece al desplegar este vehículo.' : to === 'ship' ? (sh && !sh.present ? 'Llámala con «Llamar / despedir nave»: al aterrizar, la brújula te lleva hasta ella.' : 'La app guarda dónde aterriza la nave para guiarte de vuelta.') : 'Fija unas coordenadas en Órbita planetaria.'}</span></div>`}
    </section>`;

  // Tarjeta del medio, según el vehículo
  let mid; let below = '';
  if (tab === 'srv') {
    mid = srvRawGrid(V, true);
  } else if (tab === 'rhino') {
    const sk = (ui.skull || {}); const lv = sk.live; const an = (v.mine || {}).analysis;
    const row = (l, val, col) => `<div class="in" style="display:flex;justify-content:space-between;align-items:baseline;padding:8px 12px"><span class="eb">${l}</span><span class="num" style="font-size:20px;${col ? `color:${col}` : ''}">${val}</span></div>`;
    mid = `<section class="pn card" style="min-height:0;overflow:hidden"><span class="ti" style="font-size:16px">Sesión de minería</span>
      ${lv ? `${row('Taladros', nf(lv.rigs ?? 0))}${row('Toneladas', nf(lv.tonnes), 'var(--cyan)')}${row('Últimos 10 min', an ? `+${nf(an.last10)} t` : '—', 'var(--cyan)')}${row('Ciclo', an && an.cycleS ? `${nf(an.cycleS / 60, 1)} min` : '—')}${row('Traspasos', an ? nf(an.transfers) : '—')}` : '<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin datos de Skull Mining</span><span style="font-size:14px">La sesión aparece al minar con el plugin activo.</span></div>'}
      <span style="display:flex;gap:10px;align-items:center;margin-top:auto"><span class="soft" style="font-size:14px;flex:1">Zonas, taladros y radar de exploración están en Minería.</span><button type="button" class="tab small" data-goto="mineria">Abrir Minería</button></span></section>`;
    below = srvRawGrid(V, false, true);
  } else {
    const E = v.exobio || { species: [], current: null };
    const bd = (s.bodies && st.bodyName && s.bodies[st.bodyName]) || null;
    const gen = bd && bd.genuses && bd.genuses.length ? bd.genuses.map((g) => g.name || g.key).join(' · ') : null;
    const spRows = (E.species || []).map((x) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 12px"><span class="va nowrap" style="font-size:16px">${esc(x.species || x.genus)}</span><span class="num ${x.done ? 'cyan' : ''}" style="font-size:18px">${x.done ? 'Completa' : `${nf(Math.min(3, x.step || 0))}/3`}</span></div>`).join('');
    const cur = E.current;
    mid = `<section class="pn card" style="min-height:0;overflow:hidden"><span class="ti" style="font-size:16px">Escáner de descubrimiento Mk II</span>
      <span class="soft" style="font-size:14px">Señales biológicas ${bd && bd.signals ? `del cuerpo · ${bd.signals.filter((x) => /bio/i.test(x.key || x.name || '')).map((x) => nf(x.count)).join('') || '—'}` : 'del cuerpo'}</span>
      <div class="in" style="padding:8px 12px"><span class="eb">Géneros</span><div class="va" style="font-size:16px">${gen ? esc(gen) : (live ? 'Sin géneros conocidos: usa el escáner Mk II' : '—')}</div></div>
      ${cur ? `<div class="in" style="padding:8px 12px;border-left:3px solid ${cur.ok === false ? 'var(--amber)' : 'var(--cyan)'}"><span class="eb">Muestreando</span><div class="va" style="font-size:18px">${esc(cur.species || cur.genus)} · ${nf(cur.step || 0)}/3</div>${cur.nearest != null ? `<div class="num" style="font-size:18px;color:${cur.ok === false ? 'var(--amber)' : 'var(--cyan)'}">${fmtDist(cur.nearest)}${cur.range != null ? ` de ${fmtDist(cur.range)} mínimos` : ''}</div>` : ''}</div>` : ''}
      <div style="display:flex;flex-direction:column;gap:6px;overflow:auto;min-height:0;flex:1">${spRows || '<div class="in empty" style="flex:1"><span class="soft">Aún sin muestras en este cuerpo.</span></div>'}</div>
      <span style="display:flex;gap:10px;align-items:center"><span class="soft" style="font-size:14px;flex:1">Minimapa, muestras y brújula a cada planta están en Exobiología.</span><button type="button" class="tab small" data-goto="exobiologia">Abrir Exobiología</button></span></section>`;
  }

  // Derecha: armas y controles del vehículo
  const fg = st.fireGroup != null ? st.fireGroup + 1 : null;
  const arms = tab === 'nomad'
    ? '<section class="pn card" style="flex:0 0 auto"><span class="ti" style="font-size:16px">Armas</span><div class="in" style="padding:8px 12px"><span class="va" style="font-size:16px">Sin armas</span><div class="note">La ficha oficial de la Nomad no lista ninguna.</div></div></section>'
    : `<section class="pn card" style="flex:0 0 auto"><span class="ti" style="font-size:16px">Armas y torreta</span><div class="in" style="display:flex;justify-content:space-between;padding:8px 12px"><span class="eb">Grupo de fuego</span><span class="num" style="font-size:20px;color:var(--cyan)">${fg != null && live ? nf(fg) : '—'}</span></div><div style="display:grid;grid-template-columns:1fr;gap:6px">${(() => { const a = actAttrs('srv_turret'); return `<button type="button" class="ctl ${fl.isSRVUsingTurretView ? 'on' : ''}${a.cls || ''}" data-act="srv_turret" ${a.dis} title="${esc(a.title)}">${toggleHex('srv_turret')}<span class="ctl-lb" style="display:flex;align-items:center;gap:8px"><span class="dot ${fl.isSRVUsingTurretView ? 'on' : ''}"></span>Torreta</span>${a.key ? `<span class="k">${esc(a.key)}</span>` : ''}</button>`; })()}</div></section>`;
  const tg = tab === 'nomad' ? SRV_TOGGLES.filter((x) => SRV_TOGGLES_NOMAD.includes(x[2])) : SRV_TOGGLES.filter((x) => x[2] !== 'srv_turret');
  const ac = tab === 'nomad' ? SRV_ACTIONS_NOMAD : SRV_ACTIONS;
  const toggles = tg.map(([l, k, id]) => { const a = actAttrs(id); return `<button type="button" class="ctl ${fl[k] ? 'on' : ''}${a.cls || ''}" data-act="${id}" ${a.dis} title="${esc(a.title)}">${toggleHex(id)}<span class="ctl-lb" style="display:flex;align-items:center;gap:8px"><span class="dot ${fl[k] ? 'on' : ''}"></span>${l}</span>${a.key ? `<span class="k">${esc(a.key)}</span>` : ''}</button>`; }).join('');
  const actions = ac.map(([l, id]) => { const a = actAttrs(id); return `<button type="button" class="act${a.cls || ''}" data-act="${id}" ${a.dis} title="${esc(a.title)}">${l}${a.key ? `<span class="k">${esc(a.key)}</span>` : ''}</button>`; }).join('');
  const ctlName = { srv: 'del SRV', rhino: 'del Rhino', nomad: 'de la Nomad' }[tab];
  const right = `<aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">
      ${arms}
      <section class="pn card">
        <span class="ti" style="font-size:16px">Controles ${ctlName}</span>
        <div style="display:grid;grid-template-columns:1fr;gap:6px">${toggles}</div>
        ${feedbackLine()}
        ${motivoHtml([...tg.map((x) => x[2]), ...ac.map((x) => x[1]), 'srv_turret'])}
      </section>
      <section class="pn card" style="flex:1;min-height:0;overflow:auto">
        <span class="ti" style="font-size:16px">Acciones</span>
        <div style="display:grid;grid-template-columns:1fr;gap:6px">${actions}</div>
        <span class="note" style="margin-top:auto">Los botones pulsan tus teclas del juego (las del SRV${tab === 'nomad' ? ', también en la Nomad' : ''}).</span</span>
      </section>
    </aside>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:12px;min-height:0">
    <main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">${tabsBar}${headCard}
      <div style="flex:1;display:grid;grid-template-columns:440px minmax(0,1fr);gap:12px;min-height:0">${compass}${mid}</div>${below}
    </main>${right}</div>`;
}

/** Materiales en bruto: 7 categorías × 4 grados (completa) o una versión compacta de una línea por elemento. */
function srvRawGrid(V, titleCard, compact) {
  const raw = V.raw; const known = raw.some((x) => x.count != null);
  const byCat = {}; for (const x of raw) (byCat[x.cat] = byCat[x.cat] || [])[x.grade - 1] = x;
  const small = compact === true;
  const cell = (x) => {
    if (!x) return '<span></span>';
    const f = x.count != null ? x.count / x.max : 0;
    const col = f >= 1 ? 'var(--cyan)' : f >= 0.5 ? '#2a7fa3' : f > 0 ? 'var(--amber)' : 'var(--line2)';
    if (small) return `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:3px 7px;${x.got ? 'border-color:var(--cyan)' : ''}"><span style="display:flex;justify-content:space-between;gap:6px"><span class="va nowrap" style="font-size:12px">${esc(x.name)}</span><span class="num soft" style="font-size:11px">${x.count != null ? nf(x.count) : '—'}</span></span><span class="bar" style="height:3px"><span style="width:${Math.min(1, f) * 100}%;background:${col}"></span></span></div>`;
    return `<div class="in" style="display:flex;flex-direction:column;gap:3px;padding:5px 8px;${x.got ? 'border-color:var(--cyan)' : ''}">
      <span style="display:flex;justify-content:space-between;gap:6px"><span class="va nowrap" style="font-size:14px">${esc(x.name)}</span>${x.got ? `<span class="num cyan" style="font-size:12px">+${nf(x.got)}</span>` : ''}</span>
      <span style="display:flex;justify-content:space-between;align-items:center;gap:6px"><span class="bar" style="flex:1;height:5px"><span style="width:${Math.min(1, f) * 100}%;background:${col}"></span></span><span class="num soft" style="font-size:12px">${x.count != null ? nf(x.count) : '—'}/${x.max}</span></span>
    </div>`;
  };
  if (small) {
    const cells = raw.map(cell).join('');
    return `<section class="pn card" style="flex:0 0 auto"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Materiales en bruto</span><span class="eb">${V.collected.length ? `Esta salida: +${nf(V.collected.reduce((t, x) => t + x.n, 0))}` : 'Lo que llevas'}</span></div><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px">${cells}</div></section>`;
  }
  const grid = Object.keys(byCat).sort((a, b) => a - b).map((c) => `<span class="eb dim" style="font-size:10px;align-self:center">Elem. ${c}</span>${[0, 1, 2, 3].map((g) => cell(byCat[c][g])).join('')}`).join('');
  return `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Materiales en bruto</span><span class="eb">${V.collected.length ? `Esta salida: +${nf(V.collected.reduce((t, x) => t + x.n, 0))}` : 'Grado 1 → 4'}</span></div>
      <div style="display:grid;grid-template-columns:64px repeat(4,minmax(0,1fr));gap:5px">
        <span></span>${[1, 2, 3, 4].map((g) => `<span class="eb dim" style="font-size:10px;text-align:center">Grado ${g}</span>`).join('')}
        ${grid}
      </div>
      <span class="note" style="margin-top:auto">${known ? 'Cantidad que llevas / máximo. En cian, lo recogido en esta salida.' : 'Las cantidades aparecen al iniciar el juego (evento Materials).'} Los afloramientos y cristales se buscan con el escáner de ondas del SRV.</span>
    </section>`;
}
