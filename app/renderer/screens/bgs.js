'use strict';

/* ---------- BGS: tu actividad por tick y la influencia de las facciones (core/bgs.js) ---------- */
const BGS_ROWS = [
  ['inf', 'Misiones · INF', 'pts'], ['inf2', 'INF secundaria', 'pts'], ['conflict', 'Misiones de guerra o elecciones', 'n'],
  ['trade', 'Comercio (beneficio)', 'cr'], ['buy', 'Compras', 'cr'], ['black', 'Mercado negro', 'cr'], ['carto', 'Cartografía', 'cr'], ['exo', 'Exobiología', 'cr'],
  ['bounty', 'Recompensas', 'cr'], ['bonds', 'Bonos de combate', 'cr'], ['sar', 'Búsqueda y rescate', 'n'], ['scenario', 'Escenarios (a mano)', 'n'],
  ['failed', 'Misiones fallidas', 'bad'], ['murder', 'Naves asesinadas', 'bad'], ['murderFoot', 'Asesinatos a pie', 'bad'],
];
const BGS_CONFLICT = { war: 'Guerra', civilwar: 'Guerra civil', election: 'Elecciones' };
const BGS_CZ_SIZE = { h: 'alta', m: 'media', l: 'baja' };
const bgsCzSizes = (S) => ['h', 'm', 'l'].filter((k) => S && S[k]).map((k) => `${S[k]} ${BGS_CZ_SIZE[k]}`).join(', ');
const bgsCzObj = (o) => (o ? [[o.capt, 'capitán', 'capitanes'], [o.specops, 'ala de op. especiales', 'alas de op. especiales'], [o.prop, 'propagandista', 'propagandistas'], [o.cs, 'nave capital', 'naves capitales']].filter(([n]) => n).map(([n, a, b2]) => (n === 1 ? a : `${n} ${b2}`)).join(', ') : '');
const bgsSigned = (n) => (n > 0 ? `+${nf(n)}` : n < 0 ? `−${nf(-n)}` : '0');
const bgsCr = (n) => (n < 0 ? `−${fmtCrShort(-n)}` : fmtCrShort(n));
const bgsTickTxt = (iso) => { const d = new Date(iso); if (!Number.isFinite(d.getTime())) return '—'; const p = (x) => String(x).padStart(2, '0'); return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`; };
function bgsSay(ok, text) { ui.bgsMsg = { ok, text, at: Date.now() }; render(); setTimeout(render, 6100); }

function screenBgs(s, v) {
  const G = v.bgs;
  if (!G) return '<div class="empty">Cargando…</div>';
  const net = G.net || {};
  const wins = G.wins && G.wins.length ? G.wins : [{ ...G.win.cur, systems: G.cur }, { ...G.win.prev, systems: G.prev }];
  const wi = Math.max(0, Math.min(wins.length - 1, Number(ui.bgsWin) || 0)); ui.bgsWin = wi;
  const which = wi === 0 ? 'cur' : 'prev'; // para los textos: este tick o uno anterior
  const W = wins[wi];
  const list = W.systems.slice();
  // el sistema actual va siempre el primero (aunque aún no hayas hecho nada en él)
  if (G.here && !list.some((x) => x.addr === G.here) && G.systems[G.here]) list.unshift({ addr: G.here, name: G.hereName, factions: [], n: 0, excluded: false, last: null, onlyHere: true });
  else if (G.here) { const i = list.findIndex((x) => x.addr === G.here); if (i > 0) list.unshift(list.splice(i, 1)[0]); }
  if (!ui.bgsSys || !list.some((x) => x.addr === ui.bgsSys)) ui.bgsSys = list.length ? list[0].addr : null;
  const sel = list.find((x) => x.addr === ui.bgsSys) || null;
  const info = sel ? G.systems[sel.addr] : null;
  const isWeb = !!(window.edbubble && window.edbubble.isWeb);

  // ---- cabecera: tick, ventana, informe
  const tickLine = G.tick ? `Tick ${bgsTickTxt(G.tick)} · ${liveAgo(G.tick)}` : 'Tick desconocido';
  const tickSub = net.error ? `<span class="red">Detector de tick sin respuesta (${esc(net.error)})</span>` : net.fetchedAt ? `Comprobado ${liveAgo(net.fetchedAt)} · detector de CMDR Zoy` : 'Consultando el detector de tick de CMDR Zoy…';
  const msg = ui.bgsMsg && Date.now() - ui.bgsMsg.at < 6000 ? `<span class="eb ${ui.bgsMsg.ok ? 'cyan' : 'red'}" style="max-width:420px;min-width:0;white-space:normal;text-align:right;font-size:10px">${esc(ui.bgsMsg.text)}</span>` : '';
  const winTxt = W.noTick ? 'Últimas 24 h (sin tick)' : wi ? `${bgsTickTxt(W.from)}${W.approx ? ' (aprox.)' : ''} → ${bgsTickTxt(W.to)}${W.gap ? ' · varios ticks (app cerrada)' : ''}` : `Desde ${bgsTickTxt(W.from)}`;
  const winName = wi === 0 ? 'Este tick' : wi === 1 ? 'Tick anterior' : `Hace ${wi} ticks`;
  const head = `<section class="pn card" style="flex-direction:row;align-items:center;gap:12px;flex-wrap:nowrap;overflow:hidden">
      <span style="display:flex;flex-direction:column;gap:2px;min-width:0"><span class="va nowrap" style="font-size:18px">${esc(tickLine)}</span><span class="soft nowrap" style="font-size:12px">${tickSub}</span></span>
      <button type="button" class="pg" data-bgs="tick" title="Volver a consultar el tick">⟳</button>
      <span style="display:flex;gap:6px;margin-left:12px;align-items:center;flex-shrink:0">
        <button type="button" class="tab small ${wi === 0 ? 'on' : ''}" data-bgs="win" data-v="0" style="white-space:nowrap;flex-shrink:0">Este tick</button>
        <button type="button" class="pg" data-bgs="win" data-v="${wi + 1}" ${wi >= wins.length - 1 ? 'disabled' : ''} title="Tick anterior">‹</button>
        <span style="display:flex;flex-direction:column;min-width:150px;align-items:center"><span class="va nowrap" style="font-size:15px">${winName}</span><span class="num soft nowrap" style="font-size:12px">${nf(W.n || 0)} acci${W.n === 1 ? 'ón' : 'ones'} · ${wi + 1}/${wins.length}</span></span>
        <button type="button" class="pg" data-bgs="win" data-v="${wi - 1}" ${wi === 0 ? 'disabled' : ''} title="Tick siguiente">›</button>
      </span>
      ${msg ? '' : `<span class="eb dim nowrap" style="min-width:0;overflow:hidden;text-overflow:ellipsis">${esc(winTxt)}</span>`}
      <span style="flex:1"></span>${msg}
      <button type="button" class="tab small" data-bgs="copy" style="white-space:nowrap;flex-shrink:0" title="Copia el informe al portapapeles del PC">Copiar informe</button>
      ${G.my ? `<button type="button" class="tab small" data-bgs="post" data-v="mine" style="white-space:nowrap;flex-shrink:0;${net.webhook ? '' : 'opacity:.55'}" title="Envía a Discord solo lo que has hecho por ${esc(G.my)}">Enviar ⚑ mi facción</button>` : ''}
      <button type="button" class="tab small" data-bgs="post" title="${net.webhook ? 'Envía el informe al canal de Discord configurado' : 'Configura el webhook de Discord abajo, a la derecha'}" style="white-space:nowrap;flex-shrink:0;${net.webhook ? '' : 'opacity:.55'}">Enviar a Discord</button>
    </section>`;

  // ---- sistemas
  const per = fitN('bgssys', 7); const pages = Math.max(1, Math.ceil(list.length / per));
  ui.bgsPage = Math.min(ui.bgsPage || 0, pages - 1);
  const sysRows = list.slice(ui.bgsPage * per, (ui.bgsPage + 1) * per).map((x) => {
    const I = G.systems[x.addr];
    const conf = I && I.conflicts.length ? I.conflicts.map((c) => BGS_CONFLICT[c.type] || c.type).join(', ') : '';
    const sub = x.onlyHere ? 'Sistema actual · sin actividad' : `${nf(x.n)} acci${x.n === 1 ? 'ón' : 'ones'}${x.addr === G.here ? ' · actual' : ''}`;
    return `<button type="button" class="pick ${x.addr === ui.bgsSys ? 'on' : ''}" data-bgs="sys" data-v="${esc(x.addr)}" style="height:auto;padding:6px 10px;display:flex;flex-direction:column;align-items:stretch;gap:2px;text-align:left;${x.excluded ? 'opacity:.5' : ''}">
        <span class="va nowrap" style="font-size:16px">${esc(x.name || `Sistema ${x.addr}`)}</span>
        <span style="display:flex;justify-content:space-between;gap:8px"><span class="soft nowrap" style="font-size:13px">${esc(sub)}${x.excluded ? ' · fuera del informe' : ''}</span>${conf ? `<span class="eb amber nowrap" style="font-size:10px">${esc(conf)}</span>` : ''}</span>
      </button>`;
  }).join('') || `<span class="soft" style="font-size:14px;line-height:1.4">${which === 'prev' ? 'Sin actividad en ese tick.' : 'Aún no hay actividad en este tick. Entrega misiones, vende o cobra bonos y aparecerá aquí.'}</span>`;
  const sysCard = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Sistemas</span>${pager2('bgssys', ui.bgsPage, pages)}</div>
      <div style="display:flex;flex-direction:column;gap:6px;min-height:0">${sysRows}</div>
      ${sel && !sel.onlyHere ? `<button type="button" class="tab small" data-bgs="excl" data-v="${esc(sel.addr)}" style="margin-top:auto;align-self:flex-start">${sel.excluded ? 'Incluir en el informe' : 'Quitar del informe'}</button>` : ''}
    </section>`;

  // ---- facciones del sistema elegido
  let facCard;
  if (!info) {
    facCard = `<section class="pn card" style="min-height:0"><span class="ti" style="font-size:16px">Facciones</span><div class="empty" style="flex-direction:column;gap:8px"><span style="font-size:15px;text-align:center;line-height:1.4">${sel ? `Sin datos de facciones de ${esc(sel.name || sel.addr)}: aparecen al saltar al sistema.` : 'Salta a un sistema para ver sus facciones.'}</span></div></section>`;
  } else {
    const fper = fitN('bgsfac', 8); const fpages = Math.max(1, Math.ceil(info.factions.length / fper));
    ui.bgsFacPage = Math.min(ui.bgsFacPage || 0, fpages - 1);
    const maxInf = Math.max(0.01, ...info.factions.map((f) => f.inf || 0));
    const act = new Set(((sel && sel.factions) || []).map((f) => f.name));
    const rows = info.factions.slice(ui.bgsFacPage * fper, (ui.bgsFacPage + 1) * fper).map((f) => {
      const d = f.delta != null && Math.abs(f.delta) >= 0.0005 ? `<span class="num ${f.delta > 0 ? 'cyan' : 'red'}" style="font-size:13px">${f.delta > 0 ? '+' : '−'}${nf(Math.abs(f.delta) * 100, 1)}</span>` : '';
      const states = [f.state && f.state !== 'None' ? tr(f.state) : null, ...f.pending.filter((x) => x !== f.state).map((x) => `pendiente: ${tr(x)}`), ...f.recovering.map((x) => `recuperando: ${tr(x)}`)].filter(Boolean).slice(0, 3).join(' · ');
      const ctrl = f.name === info.controlling;
      return `<button type="button" class="pick ${ui.bgsFac === f.name ? 'on' : ''}" data-bgs="fac" data-v="${esc(f.name)}" style="height:auto;padding:6px 10px;display:flex;flex-direction:column;align-items:stretch;gap:3px;text-align:left;${f.my ? 'border-color:var(--cyan)' : ''}">
          <span style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><span class="nowrap ${f.my ? 'cyan' : ctrl ? 'amber' : ''}" style="font-size:15px">${f.my ? '⚑ ' : ''}${esc(f.name)}${act.has(f.name) ? ' <span class="eb cyan" style="font-size:10px">tu actividad</span>' : ''}</span><span style="display:flex;gap:8px;align-items:baseline"><span class="num" style="font-size:15px">${f.inf != null ? `${nf(f.inf * 100, 1)} %` : '—'}</span>${d}</span></span>
          <span class="bar" style="height:6px"><span style="width:${((f.inf || 0) / maxInf) * 100}%;background:${f.my ? 'var(--cyan)' : ctrl ? 'var(--amber)' : 'var(--soft)'}"></span></span>
          <span class="soft nowrap" style="font-size:12px">${esc(states || 'Sin estado')}${ctrl ? ' · controla el sistema' : ''}${f.happiness ? ` · ${esc(f.happiness)}` : ''}</span>
        </button>`;
    }).join('');
    const conflicts = info.conflicts.map((c) => `<span class="amber" style="font-size:14px">${esc(BGS_CONFLICT[c.type] || c.type)}${c.status === 'pending' ? ' (pendiente)' : ''}: ${esc(c.f1.name)} <span class="num">${c.f1.won}–${c.f2.won}</span> ${esc(c.f2.name)}${c.f1.stake || c.f2.stake ? ` <span class="soft" style="font-size:12px">· en juego: ${esc([c.f1.stake, c.f2.stake].filter(Boolean).join(' / '))}</span>` : ''}</span>`).join('');
    // ¿EDDN tiene datos más nuevos que tu última visita? (sistemas vigilados)
    const Wt = v.live && v.live.watch ? v.live.watch.find((w) => String(w.name).toLowerCase() === String(info.name).toLowerCase()) : null;
    const newer = Wt && Wt.at && Wt.src !== 'journal' && Date.parse(Wt.at) > Date.parse(info.at) + 60000;
    const mine = info.factions.find((f) => f.my);
    const myLine = G.my ? (mine ? (info.myRank === 1 ? `<span class="cyan" style="font-size:14px">⚑ ${esc(G.my)} es la primera.</span>` : `<span style="font-size:14px">⚑ ${esc(G.my)}: puesto ${info.myRank}, a <span class="num amber">${nf(info.myGap * 100, 1)}</span> puntos de la primera.</span>`) : '') : '';
    facCard = `<section class="pn card" style="min-height:0;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="ti nowrap" style="font-size:16px">Facciones · ${esc(info.name || '')}</span>${pager2('bgsfac', ui.bgsFacPage, fpages)}</div>
        <span class="eb dim" style="font-size:10px">Tu última visita ${liveAgo(info.at)}${info.refAt ? ` · variación frente al ${bgsTickTxt(info.refAt)}` : ''}${info.government ? ` · ${esc(info.government)}` : ''}${info.population ? ` · ${nf(info.population)} hab.` : ''}</span>
        ${conflicts ? `<div style="display:flex;flex-direction:column;gap:2px">${conflicts}</div>` : ''}${myLine}
        <div style="display:flex;flex-direction:column;gap:5px;min-height:0">${rows}</div>
        ${newer ? `<span class="yellow" style="font-size:13px;margin-top:auto">EDDN trae datos más recientes (${liveAgo(Wt.at)}): <button type="button" class="tab small" data-goto="powerplay" data-gotab="watch">Ver en Vigilados</button></span>` : ''}
      </section>`;
  }

  // ---- tu actividad por facción
  const facs = (sel && sel.factions) || [];
  if (!ui.bgsFac || !(facs.some((f) => f.name === ui.bgsFac) || (info && info.factions.some((f) => f.name === ui.bgsFac)))) ui.bgsFac = facs.length ? facs[0].name : (info && info.factions[0] ? info.factions[0].name : null);
  const F = facs.find((f) => f.name === ui.bgsFac) || null;
  const lines = F ? BGS_ROWS.filter(([k]) => F[k]).map(([k, t, kind]) => {
    const val = kind === 'cr' ? bgsCr(F[k]) : kind === 'pts' ? bgsSigned(F[k]) : nf(F[k]);
    const cls = kind === 'bad' || F[k] < 0 ? 'red' : 'cyan';
    const extra = k === 'inf' && F.lvl ? F.lvl.map((n, i) => (n ? `${n}×${'+'.repeat(i)}` : '')).filter(Boolean).join(' ') : '';
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:baseline;padding:4px 0;border-bottom:1px solid var(--inline)"><span class="${kind === 'bad' ? 'red' : ''}" style="font-size:15px">${t}${extra ? ` <span class="soft" style="font-size:12px">(${extra})</span>` : ''}</span><span class="num ${cls}" style="font-size:16px">${val}</span></div>`;
  }).join('') + [['gcz', 'Zonas de conflicto a pie', F.gczSize, F.settlements && F.settlements.length ? F.settlements.join(', ') : ''], ['scz', 'Zonas de conflicto en el espacio', F.sczSize, bgsCzObj(F.czObj)]].filter(([k]) => F[k]).map(([k, t, S, sub]) => `<div style="display:flex;flex-direction:column;gap:1px;padding:4px 0;border-bottom:1px solid var(--inline)">
      <span style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:baseline"><span style="font-size:15px">${t}</span><span class="num cyan" style="font-size:16px">${nf(F[k])}</span></span>
      <span class="soft" style="font-size:12px;line-height:1.3">${esc(bgsCzSizes(S))}${sub ? ` · ${esc(sub)}` : ''}</span></div>`).join('') : '';
  const isMy = G.my && ui.bgsFac === G.my;
  const others = facs.filter((f) => f.name !== ui.bgsFac).slice(0, 4).map((f) => `<button type="button" class="tab small" data-bgs="fac" data-v="${esc(f.name)}" style="max-width:100%;overflow:hidden;text-overflow:ellipsis">${esc(f.name)}</button>`).join('');
  const hook = isWeb ? '' : `<div class="in" style="padding:8px 10px;display:flex;flex-direction:column;gap:6px;margin-top:auto">
      <span style="display:flex;justify-content:space-between;align-items:center"><span class="eb">Discord</span><span class="eb ${net.webhook ? 'cyan' : 'dim'}">${net.webhook ? 'Webhook configurado' : 'Sin webhook'}</span></span>
      <span style="display:flex;gap:6px"><button type="button" class="tab small" data-bgs="hook">${net.webhook ? 'Cambiar (pegar URL)' : 'Pegar URL del webhook'}</button>${net.webhook ? '<button type="button" class="tab small" data-bgs="unhook">Quitar</button>' : ''}</span>
      ${net.webhook ? `<span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="font-size:14px">Envío automático al cambiar de tick</span><button type="button" class="tab small ${net.auto ? 'on' : ''}" data-bgs="auto" data-v="${net.auto ? '0' : '1'}">${net.auto ? 'Activado' : 'Desactivado'}</button></span>
      <span class="soft" style="font-size:12px;line-height:1.35">${net.autoError ? `<span class="red">Último intento: ${esc(net.autoError)}</span>` : net.autoLast ? `Tick ${bgsTickTxt(net.autoLast.tick)}: ${net.autoLast.sent ? `enviado ${liveAgo(net.autoLast.at)}` : 'sin actividad, no se envió nada'}` : net.auto ? 'Al detectar el tick nuevo se envía el informe del que acaba de terminar.' : 'Con la app abierta, envía el informe de cada tick al terminar.'}</span>` : ''}
      <span class="soft" style="font-size:12px;line-height:1.35">Copia la URL en Discord (canal › Integraciones › Webhooks) y pulsa «Pegar». Se guarda solo en este PC.</span>
    </div>`;
  const actCard = `<section class="pn card" style="min-height:0;overflow:hidden">
      <span class="ti nowrap" style="font-size:16px">Tu actividad${ui.bgsFac ? ` · ${esc(ui.bgsFac)}` : ''}</span>
      ${F && F.excluded ? '<span class="eb dim">Fuera del informe</span>' : ''}
      ${lines ? `<div style="display:flex;flex-direction:column;min-height:0">${lines}</div>` : `<span class="soft" style="font-size:14px;line-height:1.4">${ui.bgsFac ? `Nada para ${esc(ui.bgsFac)} ${which === 'prev' ? 'en ese tick' : 'en este tick'}.` : 'Elige una facción.'}</span>`}
      ${others ? `<span style="display:flex;gap:6px;flex-wrap:wrap">${others}</span>` : ''}
      ${ui.bgsFac && sel ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
        ${which === 'cur' ? `<button type="button" class="tab small" data-bgs="scen" data-v="1" title="Escenario de instalación espacial ganado (el juego no lo registra)">Escenario +1</button>
        <button type="button" class="tab small" data-bgs="scen" data-v="-1" title="Deshacer un escenario anotado en este tick">−1</button>` : ''}
        <button type="button" class="tab small ${isMy ? 'on' : ''}" data-bgs="my" data-v="${isMy ? '' : esc(ui.bgsFac)}">${isMy ? '⚑ Mi facción' : 'Marcar como mi facción'}</button>
        ${F ? `<button type="button" class="tab small" data-bgs="excl" data-v="${esc(`${sel.addr}|${ui.bgsFac}`)}">${F.excluded ? 'Incluir en el informe' : 'Quitar del informe'}</button>` : ''}
      </div>` : ''}
      ${hook}
    </section>`;

  return `<div style="display:flex;flex-direction:column;gap:12px;min-height:0;height:100%">
    ${head}
    <div style="display:grid;grid-template-columns:380px minmax(0,1fr) 460px;gap:12px;min-height:0;flex:1">${sysCard}${facCard}${actCard}</div>
    <span class="note">Cuenta lo que haces por cada facción con las reglas de BGS-Tally: misiones (influencia por «+»), comercio, cartografía, exobiología, recompensas, bonos, rescate, zonas de conflicto, asesinatos y misiones fallidas. Zonas: cuentan al primer bono y se dan por ganadas (el diario no dice quién gana); objetivos secundarios aproximados. Influencia: la de tu última visita y su cambio frente a la anterior.</span>
  </div>`;
}

async function bgsClick(b) {
  const d = b.dataset; const E = window.edbubble; const a = d.bgs;
  const G = ui.snap && ui.snap.view && ui.snap.view.bgs;
  if (a === 'win') { ui.bgsWin = Math.max(0, Number(d.v) || 0); ui.bgsPage = 0; ui.bgsFacPage = 0; render(); return; }
  if (a === 'auto') { setPref('bgsAuto', d.v === '1'); return; }
  if (a === 'sys') { ui.bgsSys = d.v; ui.bgsFac = null; ui.bgsFacPage = 0; render(); return; }
  if (a === 'fac') { ui.bgsFac = d.v; render(); return; }
  if (a === 'tick') { await E.bgsTickRefresh(); bgsSay(true, 'Consultando el tick…'); return; }
  if (a === 'my') { await E.bgsMy(d.v || null); return; }
  if (a === 'excl') { await E.bgsExclude(d.v); return; }
  if (a === 'scen') {
    const name = G && G.systems[ui.bgsSys] ? G.systems[ui.bgsSys].name : null;
    await E.bgsManual({ addr: ui.bgsSys, name, faction: ui.bgsFac, d: Number(d.v) });
    bgsSay(true, Number(d.v) > 0 ? `Escenario anotado para ${ui.bgsFac}` : 'Escenario quitado');
    return;
  }
  const which = Math.max(0, Number(ui.bgsWin) || 0); // número del tick del historial (0 = este)
  if (a === 'copy') { const r = await E.bgsCopy(which); bgsSay(!!(r && r.ok), r && r.ok ? 'Informe copiado en el portapapeles del PC' : (r && r.error) || 'No se pudo copiar'); return; }
  if (a === 'post') {
    if (!(G && G.net && G.net.webhook)) { bgsSay(false, E.isWeb ? 'Configura el webhook de Discord desde el PC (pantalla BGS).' : 'Primero pega la URL del webhook de Discord (abajo, a la derecha).'); return; }
    bgsSay(true, 'Enviando a Discord…');
    const mine = d.v === 'mine';
    const r = await E.bgsPost(which, mine ? { mine: true } : undefined);
    bgsSay(!!(r && r.ok), r && r.ok ? `Enviado a Discord${mine ? ` (solo ${G.my})` : ''}${r.parts > 1 ? ` (${r.parts} mensajes)` : ''}` : (r && r.error) || 'No se pudo enviar');
    return;
  }
  if (a === 'hook') { const r = await E.bgsWebhookPaste(); bgsSay(!!(r && r.ok), r && r.ok ? 'Webhook de Discord guardado' : (r && r.error) || 'No se pudo guardar'); return; }
  if (a === 'unhook') { await E.bgsWebhookClear(); bgsSay(true, 'Webhook quitado'); }
}
