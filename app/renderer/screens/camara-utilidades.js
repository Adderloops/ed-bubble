'use strict';

/* ---------- Cámara: botones de la cámara de la nave y la cámara libre, y ayuda ---------- */
function camBtn(id, label, big) {
  const a = actAttrs(id);
  return `<button type="button" class="act bt-big${a.cls || ''}" data-act="${id}" ${a.dis} title="${esc(a.title)}" style="${big ? 'min-height:64px;font-size:16px' : ''}">${btArt(id)}<span class="bt-lb">${label}</span>${a.key ? `<span class="k">${esc(a.key)}</span>` : ''}</button>`;
}
function screenCamara(s, v) {
  const fl = s.status.flags || {};
  const where = fl.isOnFoot ? ['cam_foot', 'Cámara a pie'] : fl.isInSRV ? ['cam_srv', 'Cámara del SRV'] : ['cam_ship', 'Cámara de la nave'];
  const main = `<main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">
      <section class="pn card">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Abrir la cámara</span><span class="eb">${fl.isOnFoot ? 'Vas a pie' : fl.isInSRV ? 'Vas en el SRV' : 'Vas en la nave'}</span></div>
        <div style="display:grid;grid-template-columns:minmax(0,2fr) repeat(3,minmax(0,1fr));gap:8px">${camBtn(where[0], where[1], true)}${camBtn('cam_prev', '‹ Anterior', true)}${camBtn('cam_next', 'Siguiente ›', true)}${camBtn('cam_quit', 'Salir', true)}</div>
      </section>
      <section class="pn card">
        <span class="ti" style="font-size:16px">Cámaras fijas</span>
        <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => camBtn(`cam_${n}`, `Cámara ${n}`)).join('')}</div>
        <span class="note">Las diez posiciones de la cámara de la nave (dentro y alrededor). Desde cualquiera de ellas puedes pasar a la cámara libre.</span>
      </section>
      <section class="pn card" style="flex:1;min-height:0">
        <span class="ti" style="font-size:16px">Cámara libre</span>
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${camBtn('cam_free', 'Cámara libre', true)}${camBtn('cam_hud', 'Ocultar interfaz', true)}${camBtn('cam_rel', 'Fijar a la nave', true)}${camBtn('cam_world', 'Fijar al mundo', true)}${camBtn('cam_fast', 'Más velocidad')}${camBtn('cam_slow', 'Menos velocidad')}${camBtn('cam_zin', 'Acercar')}${camBtn('cam_zout', 'Alejar')}${camBtn('cam_fup', 'Más desenfoque')}${camBtn('cam_fdown', 'Menos desenfoque')}</div>
        ${motivoHtml(Object.keys((ui.controls && ui.controls.actions) || {}).filter((k) => k.startsWith('cam_')))}
        <span style="margin-top:auto">${feedbackLine()}</span>
      </section>
    </main>`;
  const H = ui.controls && ui.controls.cameraHelp;
  const helpRows = H ? H.map((g) => `<span class="eb" style="margin-top:4px">${g.group}</span>${g.items.map((x) => `<div style="display:flex;justify-content:space-between;gap:10px;font-size:13px;padding:1px 0"><span class="nowrap">${esc(x.label.replace(/^Cámara( libre)?: /, ''))}</span><span class="num ${x.key ? (x.key === 'mando' ? 'soft' : 'cyan') : 'dim'}" style="font-size:12px">${x.key ? esc(x.key) : 'sin asignar'}</span></div>`).join('')}`).join('') : '<span class="soft" style="font-size:14px">Cargando tus controles…</span>';
  const right = `<aside class="pn card" style="min-height:0;overflow:hidden">
      <span class="ti" style="font-size:16px">Ayuda</span>
      <div style="display:flex;flex-direction:column;gap:5px;font-size:13px;line-height:1.35">
        <span>1. Abre la cámara de la nave y elige una de las diez posiciones fijas.</span>
        <span>2. Pasa a la cámara libre para moverla por donde quieras; la nave se queda parada.</span>
        <span>3. «Fijar a la nave» hace que la cámara viaje con ella; «Fijar al mundo», que se quede en su sitio mientras la nave se mueve.</span>
        <span>4. Captura de pantalla: F10 (Alt+F10 en alta resolución). Ctrl+Alt+G oculta toda la interfaz fuera de la cámara.</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:1px">${helpRows}</div>
      <span class="note" style="margin-top:auto">Teclas de tu preset de controles. «mando»: asignado solo al HOTAS o al mando.</span>
    </aside>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 460px;gap:12px;min-height:0">${main}${right}</div>`;
}

/* ---------- Utilidades: accesos directos, calculadoras, relojes y enlaces rápidos ---------- */
const LINK_PAGE = 18;
/** Cargas por IPC que fallan: se reintentan con espera (5 s, 10 s, 20 s) y se abandonan tras 3 fallos, para no repetirlas en cada render. */
const loadFail = {};
function loadBlocked(key) { const f = loadFail[key]; return !!f && (f.n >= 3 || Date.now() < f.until); }
function loadFailed(key) { const f = loadFail[key] || { n: 0 }; f.n += 1; f.until = Date.now() + 5000 * 2 ** (f.n - 1); loadFail[key] = f; }
function loadLinks() { ui.linksLoading = true; window.edbubble.links().then((l) => { ui.links = l || []; ui.linksLoading = false; delete loadFail.links; render(); }).catch(() => { ui.linksLoading = false; loadFailed('links'); }); }
function linkTile(l, edit) {
  const ico = l.iconData ? `<img src="${l.iconData}" alt="" style="width:56px;height:56px;object-fit:contain">` : `<span class="ti" style="width:56px;height:56px;display:flex;align-items:center;justify-content:center;font-size:30px;border:1px solid var(--line2);border-radius:4px">${esc((l.name || '?').slice(0, 1).toUpperCase())}</span>`;
  return `<button type="button" class="in" data-linkid="${esc(l.id)}" title="${esc(l.target)}" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:8px;min-width:0;cursor:pointer;${edit ? 'border-style:dashed;border-color:var(--amber)' : ''}${ui.linkEdit && ui.linkEdit.id === l.id ? ';background:#2a1c0c' : ''}">
    ${ico}<span class="va nowrap" style="font-size:13px;max-width:100%">${esc(l.name || l.target)}</span></button>`;
}
function linkEditor() {
  const E = ui.linkEdit;
  const kindBtn = (k, t) => `<button type="button" class="tab small ${E.kind === k ? 'on' : ''}" data-linkkind="${k}">${t}</button>`;
  const ico = E.iconData ? `<img src="${E.iconData}" alt="" style="width:64px;height:64px;object-fit:contain">` : '<span class="soft" style="width:64px;height:64px;display:flex;align-items:center;justify-content:center;border:1px dashed var(--line2);font-size:11px">Sin icono</span>';
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:18px">
    <div style="display:flex;flex-direction:column;gap:8px;min-width:0">
      <span style="display:flex;gap:6px;align-items:center"><span class="ti" style="font-size:16px;margin-right:8px">${E.isNew ? 'Nuevo acceso' : 'Editar acceso'}</span>${kindBtn('url', 'Web')}${kindBtn('file', 'Programa o archivo')}</span>
      <input id="link-name" class="search" type="text" maxlength="40" spellcheck="false" placeholder="Nombre" value="${esc(E.name)}">
      ${E.kind === 'url' ? `<input id="link-target" class="search" type="text" spellcheck="false" placeholder="Dirección (ej. inara.cz)" value="${esc(E.target)}">`
        : `<span style="display:flex;gap:8px;align-items:center"><button type="button" class="nav-btn" style="width:170px" data-linkact="pickfile">Elegir programa…</button><span class="soft nowrap" style="font-size:12px;min-width:0" title="${esc(E.target)}">${esc(E.target || 'Ninguno elegido')}</span></span>`}
      ${E.error ? `<span class="eb red">${esc(E.error)}</span>` : ''}
    </div>
    <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-start">
      <span class="eb">Icono</span>
      <span style="display:flex;gap:10px;align-items:center">${ico}<span style="display:flex;flex-direction:column;gap:4px"><button type="button" class="tab small" data-linkact="pickicon">Elegir imagen…</button>${E.icon ? '<button type="button" class="tab small" data-linkact="noicon">Quitar icono</button>' : ''}</span></span>
      <span style="display:flex;gap:6px;margin-top:14px"><button type="button" class="tab small on" data-linkact="save">Guardar</button><button type="button" class="tab small" data-linkact="cancel">Cancelar</button>${E.isNew ? '' : '<button type="button" class="tab small" data-linkact="delete" style="color:var(--red,#ff4b4b)">Borrar</button>'}</span>
    </div>
  </div>`;
}
function utilClocks(s, v) {
  const now = new Date();
  const two = (n) => String(n).padStart(2, '0');
  const gameDate = `${two(now.getUTCDate())}/${two(now.getUTCMonth() + 1)}/${now.getUTCFullYear() + 1286}`;
  const left = (ms) => { const t = Math.max(0, ms); const d = Math.floor(t / 86400000); const h = Math.floor((t % 86400000) / 3600000); const m = Math.floor((t % 3600000) / 60000); return `${d ? `${d} d ` : ''}${h} h ${two(m)} min`; };
  const cut = v.powerplay.nextCut;
  const sess = s.session.startedAt ? Date.now() - Date.parse(s.session.startedAt) : null;
  const row = (label, value, sub) => `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 12px"><span style="display:flex;flex-direction:column"><span class="eb" style="font-size:10px">${label}</span>${sub ? `<span class="soft" style="font-size:11px">${sub}</span>` : ''}</span><span class="num" style="font-size:18px">${value}</span></div>`;
  return `<section class="pn card">
      <span class="ti" style="font-size:16px">Relojes y ciclos</span>
      ${row('Hora del juego (UTC)', `${two(now.getUTCHours())}:${two(now.getUTCMinutes())}:${two(now.getUTCSeconds())}`, gameDate)}
      ${row('Hora local', `${two(now.getHours())}:${two(now.getMinutes())}`)}
      ${row('Corte de Powerplay', left(cut - Date.now()), 'Jueves 07:00 UTC')}
      ${row('Mantenimiento semanal', left(cut - Date.now()), 'Los jueves por la mañana (UTC); el juego cierra unas horas')}
      ${row('Esta sesión', sess != null ? left(sess) : '—', s.session.startedAt ? `Desde las ${hhmm(s.session.startedAt)} UTC` : 'Al iniciar el juego')}
      <span class="note">El tick diario del BGS no tiene hora fija; el juego no lo anuncia en el diario.</span>
    </section>`;
}
function utilQuickLinks(s) {
  const L = s.location; const sys = clean(L.system); const st = s.station || null;
  const docked = L.docked && st;
  const btn = (attrs, label, on) => `<button type="button" class="nav-btn" ${attrs} ${on ? '' : 'disabled'}>${label}</button>`;
  const fb = ui.navFeedback && Date.now() - ui.navFeedback.at < 3000 ? `<span class="eb cyan">${esc(ui.navFeedback.text)}</span>` : '';
  return `<section class="pn card">
      <span class="ti" style="font-size:16px">Enlaces rápidos</span>
      <span class="eb">Sistema · ${esc(sys || '—')}</span>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">${btn('data-link="inara"', 'Inara', sys)}${btn('data-link="spansh"', 'Spansh', sys)}${btn('data-link="edsm"', 'EDSM', sys)}</div>
      <span class="eb">Estación · ${docked ? esc(st.name) : 'no estás atracado'}</span>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">${btn(`data-stlink="inara"`, 'Inara', docked)}${btn(`data-stlink="spansh"`, 'Spansh', docked && st.marketId)}${btn(`data-copy="1" data-name="${esc(sys || '')}"`, 'Copiar sistema', sys)}</div>
      ${fb}
    </section>`;
}
const fmtMins = (sec) => { const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`; };
function utilCalc(s, v) {
  const tab = ui.calcTab || 'dist';
  const tabs = [['dist', 'Distancia'], ['range', 'Alcance de salto'], ['trip', 'Tiempo de viaje']].map(([k, t]) => `<button type="button" class="tab small ${tab === k ? 'on' : ''}" data-calctab="${k}">${t}</button>`).join('');
  const sh = s.ship; const lo = sh.loadout || {};
  const R0 = sh.maxJumpRange; const U = lo.UnladenMass; const capC = sh.cargoCapacity || 0; const capF = sh.fuelCapacity || 0;
  // alcance aproximado: inversamente proporcional a la masa (sin potenciador guardián exacto)
  const rangeWith = (cargo, fuel) => (R0 && U ? (R0 * (U + Math.min(capF, 8))) / (U + cargo + fuel) : null);
  const cargoNow = s.cargo ? s.cargo.count : 0; const fuelNow = s.status.fuelMain != null ? s.status.fuelMain : capF;
  let body = '';
  if (tab === 'dist') {
    const C = ui.calc || {}; const r = C.res;
    body = `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 120px;gap:8px">
        <input id="calc-a" class="search" type="text" spellcheck="false" placeholder="Desde (vacío: donde estás)" value="${esc(C.a || '')}">
        <input id="calc-b" class="search" type="text" spellcheck="false" placeholder="Hasta (sistema)" value="${esc(C.b || '')}">
        <button type="button" class="nav-btn" data-calcgo="1" style="color:#1a1402;background:var(--amber);border-color:var(--amber)">Calcular</button>
      </div>
      ${r ? (r.error ? `<span class="eb red">${esc(r.error)}</span>` : r.busy ? '<span class="soft">Buscando en Spansh…</span>' : `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Distancia', `${nf(r.d, 2)} al`, 'cyan')}${stat('Saltos con tu nave', r.jumps != null ? `≈ ${nf(r.jumps)}` : '—')}${stat('Tiempo', r.jumps != null ? `≈ ${fmtMins(r.jumps * 50)}` : '—')}</div><span class="soft" style="font-size:13px">${esc(r.a)} → ${esc(r.b)}. Saltos en línea recta con tu alcance actual; la ruta real puede necesitar alguno más.</span>`) : '<span class="soft" style="font-size:14px">Escribe dos sistemas (los nombres exactos) y pulsa Calcular. Coordenadas de Spansh.</span>'}`;
  } else if (tab === 'range') {
    const c = ui.calcCargo != null ? ui.calcCargo : cargoNow;
    body = R0 && U ? `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${stat('Vacío', `${nf(rangeWith(0, Math.min(capF, 8)), 2)} al`, 'cyan')}${stat('Ahora', `${nf(rangeWith(cargoNow, fuelNow), 2)} al`)}${stat(`Con ${nf(c)} t`, `${nf(rangeWith(c, capF), 2)} al`, 'amber')}${stat('Bodega llena', `${nf(rangeWith(capC, capF), 2)} al`)}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${[0, 0.25, 0.5, 0.75, 1].map((f) => { const t = Math.round(capC * f); return `<button type="button" class="tab small ${c === t ? 'on' : ''}" data-calccargo="${t}">${nf(t)} t</button>`; }).join('')}<button type="button" class="tab small" data-calccargo="${cargoNow}">Lo que llevas (${nf(cargoNow)} t)</button></div>
        <span class="soft" style="font-size:13px">${esc(shipName(sh.type, sh.typeLocalised))}: masa sin carga ${nf(U, 1)} t, bodega ${nf(capC)} t, tanque ${nf(capF)} t. Estimación por masa a partir del alcance máximo del juego (${nf(R0, 2)} al); «Con… t» supone el tanque lleno.</span>`
      : '<span class="soft" style="font-size:14px">Hace falta el equipamiento de tu nave (evento Loadout, al iniciar el juego o al cambiar de nave).</span>';
  } else {
    const d = ui.calcTripD != null ? ui.calcTripD : 1000;
    const r = rangeWith(cargoNow, fuelNow);
    const jumps = r ? Math.ceil(d / (r * 0.95)) : null;
    body = `<div style="display:flex;gap:6px;flex-wrap:wrap">${[100, 500, 1000, 5000, 10000, 22000].map((x) => `<button type="button" class="tab small ${d === x ? 'on' : ''}" data-calctrip="${x}">${nf(x)} al</button>`).join('')}</div>
      ${r ? `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Saltos', `≈ ${nf(jumps)}`, 'cyan')}${stat('A 45 s el salto', fmtMins(jumps * 45))}${stat('A 60 s el salto', fmtMins(jumps * 60))}</div>
        <span class="soft" style="font-size:13px">Con tu alcance actual (${nf(r, 2)} al) y un 5 % de margen. Una ruta de neutrones (en Exploración) lo reduce mucho en viajes largos.</span>` : '<span class="soft" style="font-size:14px">Hace falta el equipamiento de tu nave (evento Loadout).</span>'}`;
  }
  return `<section class="pn card" style="flex:1;min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Calculadoras</span><span style="display:flex;gap:6px">${tabs}</span></div>
      ${body}
    </section>`;
}
async function calcDistance(s) {
  const C = ui.calc = ui.calc || {};
  const a = (C.a || '').trim() || clean(s.location.system); const b = (C.b || '').trim();
  if (!a || !b) { C.res = { error: 'Escribe el sistema de destino' }; render(); return; }
  C.res = { busy: true }; render();
  const [ra, rb] = await Promise.all([window.edbubble.system(a), window.edbubble.system(b)]);
  const pa = ra && ra.ok && ra.system && ra.system.pos; const pb = rb && rb.ok && rb.system && rb.system.pos;
  if (!pa || !pb) { C.res = { error: `Spansh no conoce ${!pa ? a : b}` }; render(); return; }
  const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]);
  const sh = s.ship; const lo = sh.loadout || {};
  const r = sh.maxJumpRange && lo.UnladenMass ? (sh.maxJumpRange * (lo.UnladenMass + Math.min(sh.fuelCapacity || 0, 8))) / (lo.UnladenMass + (s.cargo ? s.cargo.count : 0) + (s.status.fuelMain != null ? s.status.fuelMain : sh.fuelCapacity || 0)) : null;
  C.res = { a: ra.system.name, b: rb.system.name, d, jumps: r ? Math.ceil(d / (r * 0.95)) : null };
  render();
}
function screenUtilidades(s, v) {
  if (!ui.links && !ui.linksLoading && !loadBlocked('links')) loadLinks();
  const list = ui.links || []; const edit = !!ui.linkEditMode;
  const all = edit ? [...list, { id: '__add', add: true }] : list;
  const pages = Math.max(1, Math.ceil(all.length / LINK_PAGE)); ui.linkPage = Math.min(ui.linkPage || 0, pages - 1);
  const slice = all.slice(ui.linkPage * LINK_PAGE, (ui.linkPage + 1) * LINK_PAGE);
  const tiles = slice.map((l) => (l.add ? '<button type="button" class="in" data-linkact="new" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border-style:dashed;cursor:pointer"><span class="ti" style="font-size:34px">+</span><span class="eb">Añadir</span></button>' : linkTile(l, edit)));
  while (tiles.length < LINK_PAGE) tiles.push('<span class="in" style="opacity:.35"></span>');
  const msg = ui.linkMsg && Date.now() - ui.linkMsg.at < 4000 ? `<span class="eb ${ui.linkMsg.ok ? 'cyan' : 'red'}">${esc(ui.linkMsg.text)}</span>` : '';
  const links = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Accesos directos</span>
        <span style="display:flex;gap:8px;align-items:center">${msg}${edit && ui.linkEdit && !ui.linkEdit.isNew ? `<button type="button" class="pg" data-linkmove="-1" title="Mover antes">‹</button><button type="button" class="pg" data-linkmove="1" title="Mover después">›</button>` : ''}${pager2('links', ui.linkPage, pages)}<button type="button" class="tab small ${edit ? 'on' : ''}" data-linkact="edit">${edit ? 'Terminar' : 'Editar'}</button></span></div>
      <div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:8px;flex:1;min-height:0">${tiles.join('')}</div>
      ${`<span class="note">${edit ? 'Pulsa un acceso para cambiarlo o «+» para añadir uno: una web o un programa de tu PC, con la imagen que quieras de icono.' : list.length ? 'Pulsa un acceso para abrirlo. «Editar» para añadir, cambiar u ordenar.' : 'Añade tus webs y programas (Inara, EDMC, EDDiscovery, Discord…) con «Editar».'}</span>`}
    </section>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:12px;min-height:0">
    <main style="display:grid;grid-template-rows:minmax(0,1.35fr) minmax(0,1fr);gap:12px;min-width:0;min-height:0">${links}${edit && ui.linkEdit ? `<section class="pn card" style="min-height:0;overflow:hidden">${linkEditor()}</section>` : utilCalc(s, v)}</main>
    <aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">${utilClocks(s, v)}${utilQuickLinks(s)}</aside>
  </div>`;
}

async function utilClick(b) {
  const d = b.dataset; const S = ui.snap && ui.snap.state;
  const say = (ok, text) => { ui.linkMsg = { ok, text, at: Date.now() }; render(); setTimeout(render, 4100); };
  if (d.calctab) { ui.calcTab = d.calctab; render(); return; }
  if (d.calcgo && S) { calcDistance(S); return; }
  if (d.calccargo != null) { ui.calcCargo = Number(d.calccargo); render(); return; }
  if (d.calctrip != null) { ui.calcTripD = Number(d.calctrip); render(); return; }
  if (d.stlink && S && S.station) { const ok = await window.edbubble.openStation({ site: d.stlink, name: S.station.name, market: S.station.marketId }); ui.navFeedback = { text: ok ? 'Abriendo en el navegador' : 'No se pudo abrir', at: Date.now() }; render(); setTimeout(render, 3100); return; }
  if (d.linkmove && ui.linkEdit) { await window.edbubble.linkMove(ui.linkEdit.id, Number(d.linkmove)); loadLinks(); return; }
  if (d.linkkind && ui.linkEdit) { ui.linkEdit.kind = d.linkkind; ui.linkEdit.target = ''; render(); return; }
  if (d.linkid) {
    const l = (ui.links || []).find((x) => x.id === d.linkid); if (!l) return;
    if (ui.linkEditMode) { ui.linkEdit = { ...l, isNew: false, error: null }; render(); return; }
    const r = await window.edbubble.linkOpen(l.id);
    say(r.ok, r.ok ? `Abriendo ${l.name || l.target}` : r.error);
    return;
  }
  const a = d.linkact;
  if (a === 'edit') { ui.linkEditMode = !ui.linkEditMode; ui.linkEdit = null; render(); return; }
  if (a === 'new') { ui.linkEdit = { id: Date.now().toString(36), name: '', kind: 'url', target: '', icon: null, iconData: null, isNew: true }; render(); return; }
  const E = ui.linkEdit; if (!E) return;
  if (a === 'cancel') { ui.linkEdit = null; render(); return; }
  if (a === 'pickfile') { const r = await window.edbubble.linkPickFile(E.id); if (r && r.pcOnly) { E.error = r.error; render(); return; } if (r) { E.target = r.target; if (!E.name) E.name = r.name; if (r.icon && !E.icon) { E.icon = r.icon; E.iconData = r.iconData; } render(); } return; }
  if (a === 'pickicon') { const r = await window.edbubble.linkPickIcon(E.id); if (r && r.icon) { E.icon = r.icon; E.iconData = r.iconData; render(); } else if (r && r.error) { E.error = r.error; render(); } return; }
  if (a === 'noicon') { E.icon = null; E.iconData = null; render(); return; }
  if (a === 'delete') { await window.edbubble.linkDelete(E.id); ui.linkEdit = null; loadLinks(); return; }
  if (a === 'save') {
    const r = await window.edbubble.linkSave({ id: E.id, name: E.name, kind: E.kind, target: E.target, icon: E.icon });
    if (!r.ok) { E.error = r.error; render(); return; }
    ui.linkEdit = null; loadLinks();
  }
}
