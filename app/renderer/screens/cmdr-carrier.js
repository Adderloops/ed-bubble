'use strict';

/* ---------- CMDR: rangos, reputación, estadísticas y flota ---------- */
const LEGAL = { Clean: 'Limpio', IllegalCargo: 'Carga ilegal', Speeding: 'Exceso de velocidad', Wanted: 'Buscado', Hostile: 'Hostil', PassengerWanted: 'Pasajero buscado', Warrant: 'Orden de busca' };
const fmtTime = (sec) => { if (!sec) return '—'; const h = Math.floor(sec / 3600); return h >= 48 ? `${nf(Math.floor(h / 24))} d ${h % 24} h` : `${h} h ${Math.floor((sec % 3600) / 60)} min`; };
function fmtStat(r) {
  if (r.unit === 'cr') return fmtCr(r.value);
  if (r.unit === 'ly') return `${nf(r.value, 0)} al`;
  if (r.unit === 'm') return r.value >= 1000 ? `${nf(r.value / 1000, 1)} km` : `${nf(r.value)} m`;
  if (r.unit === 'time') return fmtTime(r.value);
  return nf(r.value);
}
function screenCmdr(s, v) {
  const C = v.cmdr;
  const box = (label, value, cls) => { const plain = String(value).replace(/<[^>]*>/g, '').replace(/&[a-z#0-9]+;/g, 'x'); const size = plain.length > 12 ? Math.max(12, Math.floor((19 * 12) / plain.length)) : 19; return `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:10px 12px;min-width:0"><span class="eb" style="font-size:10px">${label}</span><span class="va nowrap ${cls || ''}" style="font-size:${size}px">${value}</span></div>`; };
  const pp = v.powerplay.pilot;
  const head = `<section class="pn card" style="border-left:3px solid var(--amber)">
      <span class="eb">Comandante</span>
      <span class="ti nowrap" style="font-size:36px">${esc(C.name || '—')}</span>
      <div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px">
        ${box('Créditos', fmtCr(C.credits), 'cyan')}${box('Patrimonio', fmtCr(C.wealth))}${box('Escuadrón', C.squadron ? esc(C.squadron.name) : '—')}${box('Rango escuadrón', C.squadron && C.squadron.rank ? esc(C.squadron.rank) : '—')}${box('Powerplay', pp.power ? `${powerEmblem(pp.power, 20)} ${esc(pp.power)} · ${nf(pp.rank)}` : '—')}${box('Estado legal', esc(LEGAL[C.legalState] || C.legalState || '—'), C.legalState && C.legalState !== 'Clean' ? 'red' : '')}
      </div>
    </section>`;

  const rk = C.ranks.length ? C.ranks.map((r) => `<div class="in" style="display:flex;flex-direction:column;gap:5px;padding:9px 12px;min-width:0">
      <span style="display:flex;justify-content:space-between;gap:8px"><span class="eb">${r.label}</span><span class="num soft" style="font-size:12px">${r.progress != null ? `${nf(r.progress)} %` : ''}</span></span>
      <span class="va nowrap ${r.top ? 'amber' : ''}" style="font-size:19px">${esc(r.name || '—')}</span>
      <span class="bar" style="height:6px"><span style="width:${r.progress || 0}%;background:var(--amber)"></span></span>
      <span class="soft nowrap" style="font-size:12px">${r.next ? `Siguiente: ${esc(r.next)}` : 'Rango máximo'}</span>
    </div>`).join('') : '<div class="empty" style="grid-column:1/-1">Los rangos aparecen al iniciar el juego (evento Rank).</div>';
  const ranks = `<section class="pn card"><span class="ti" style="font-size:16px">Rangos</span><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${rk}</div></section>`;

  const repRows = C.rep.length ? C.rep.map((r) => {
    const x = r.value == null ? 0 : r.value; const w = Math.abs(x) / 2; const pos = x >= 0;
    const col = x >= 35 ? 'var(--cyan)' : x >= 4 ? '#2a7fa3' : x > -35 ? 'var(--soft)' : 'var(--red,#ff4b4b)';
    return `<div style="display:grid;grid-template-columns:130px minmax(0,1fr) 140px;gap:10px;align-items:center">
      <span class="va" style="font-size:16px">${r.label}</span>
      <span style="position:relative;height:12px;background:#0c1b2e;border:1px solid var(--line2);border-radius:2px;display:block"><span style="position:absolute;top:0;bottom:0;${pos ? 'left:50%' : `left:${50 - w}%`};width:${w}%;background:${col}"></span><span style="position:absolute;left:50%;top:-3px;bottom:-3px;width:1px;background:#56708e"></span></span>
      <span class="num" style="text-align:right">${r.level ? esc(r.level) : '—'} <span class="soft" style="font-size:12px">${r.value != null ? nf(r.value, 0) : ''}</span></span></div>`;
  }).join('') : '<div class="empty">Aparece al iniciar el juego (evento Reputation).</div>';
  const rep = `<section class="pn card"><span class="ti" style="font-size:16px">Reputación con las superpotencias</span>${repRows}<span class="note" style="margin-top:auto">De −100 (hostil) a +100 (aliado). Sube con misiones para cada superpotencia; los rangos de la Federación y el Imperio se ganan con sus misiones de ascenso.</span></section>`;

  const G = C.stats; let statCard;
  if (!G.length) statCard = '<section class="pn card"><span class="ti" style="font-size:16px">Estadísticas</span><div class="empty">Aparecen al iniciar el juego (evento Statistics).</div></section>';
  else {
    ui.cmdrStat = Math.max(0, Math.min(ui.cmdrStat || 0, G.length - 1));
    const g = G[ui.cmdrStat];
    statCard = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Estadísticas · ${g.label}</span>
        <span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-cmdrstat="-1">‹</button><span class="num soft" style="font-size:13px">${ui.cmdrStat + 1}/${G.length}</span><button type="button" class="pg" data-cmdrstat="1">›</button></span></div>
      <span style="display:flex;gap:4px;flex-wrap:wrap">${G.map((x, i) => `<button type="button" class="tab small ${i === ui.cmdrStat ? 'on' : ''}" data-cmdrstatgo="${i}">${x.label}</button>`).join('')}</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">${g.rows.map((r) => `<div class="in" style="display:flex;justify-content:space-between;gap:10px;padding:7px 12px;font-size:14px"><span class="nowrap">${esc(r.name)}</span><span class="num">${fmtStat(r)}</span></div>`).join('')}</div>
      <span class="note" style="margin-top:auto">Datos del juego al iniciar la partida${C.statsAt ? ` (${String(C.statsAt).slice(0, 10)} ${hhmm(C.statsAt)} UTC)` : ''}. Tiempo jugado: ${fmtTime(C.timePlayed)}.</span>
    </section>`;
  }

  // Flota
  const per = fitN('cmdrfleet', 9); const F = C.fleet;
  const pages = Math.max(1, Math.ceil(F.length / per)); ui.cmdrFleetPage = Math.min(ui.cmdrFleetPage || 0, pages - 1);
  const rows = F.slice(ui.cmdrFleetPage * per, (ui.cmdrFleetPage + 1) * per).map((x) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:7px 12px;${x.current ? 'border-color:var(--amber);border-left:3px solid var(--amber)' : ''}">
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:16px">${esc(x.name || shipName(x.type, x.typeName))}${x.current ? ' <span class="eb amber" style="font-size:10px">· pilotando</span>' : ''}</span>
      <span class="soft nowrap" style="font-size:12px">${x.name ? `${esc(shipName(x.type, x.typeName))} · ` : ''}${x.inTransit ? 'en traslado' : esc(x.station ? `${x.station} · ${x.system || ''}` : x.system || '—')}</span></span>
      <span class="num soft" style="font-size:13px;text-align:right">${x.value ? fmtCr(x.value) : ''}${x.hot ? '<br><span class="red" style="font-size:11px">caliente</span>' : ''}</span>
    </div>`).join('');
  const fleet = `<aside class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Tu flota · ${nf(F.length)}</span><span class="eb">${C.fleetValue ? fmtCr(C.fleetValue) : ''}</span></div>
      ${F.length ? `<div style="display:flex;flex-direction:column;gap:4px">${rows}</div>` : '<div class="empty" style="flex-direction:column;gap:6px;font-size:14px"><span>Abre el astillero en cualquier estación y la app verá todas tus naves y dónde están.</span></div>'}
      <span style="display:flex;justify-content:space-between;align-items:center;margin-top:auto"><span class="note">${C.fleetAt ? `Del astillero de ${esc(C.fleetStation || '—')} (${String(C.fleetAt).slice(0, 10)}), con los cambios de nave posteriores.` : ''}</span>${pager2('cmdrfleet', ui.cmdrFleetPage, pages)}</span>
    </aside>`;

  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 520px;gap:12px;min-height:0">
    <main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">${head}${ranks}
      <div style="flex:1;display:grid;grid-template-columns:minmax(0,0.85fr) minmax(0,1.15fr);gap:12px;min-height:0">${rep}${statCard}</div>
    </main>${fleet}</div>`;
}

/** Nombres cortos de especies (sin el género delante). Si al quitar la primera palabra dos coinciden (p. ej. "Luteolum Anemone" y "Croceum Anemone"), se usa el nombre completo. */
function shortSpList(list) {
  const short = list.map((x) => String(x.species).split(' ').slice(1).join(' ') || x.species);
  return list.map((x, i) => (short.indexOf(short[i]) !== short.lastIndexOf(short[i]) ? x.species : short[i])).join(' · ');
}
/* ---------- Carrier: tu fleet carrier ---------- */
const fmtLeft = (ms) => { if (ms == null) return '—'; const t = Math.round(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
function carrierDistance(sys) {
  if (!sys) return null;
  ui.fcDist = ui.fcDist || {};
  // la distancia se calcula desde el sistema actual: la clave incluye ambos para no mostrar una distancia vieja tras saltar
  const here = (ui.snap && ui.snap.state && ui.snap.state.location && ui.snap.state.location.system) || '';
  const key = `${sys}|${here}`;
  const hit = ui.fcDist[key];
  if (hit && typeof hit === 'object' && hit.at && Date.now() - hit.at > 30000) delete ui.fcDist[key]; // un fallo se reintenta pasado un rato
  if (!(key in ui.fcDist)) {
    ui.fcDist[key] = undefined;
    const done = (d) => { ui.fcDist[key] = d == null ? { fail: true, at: Date.now() } : d; render(); };
    window.edbubble.system(sys).then((r) => done(r && r.ok && r.system ? r.system.distance : null)).catch(() => done(null));
  }
  const v = ui.fcDist[key];
  return v && typeof v === 'object' ? null : v;
}

/* ---------- Carrier: otros portanaves (EDDN) ---------- */
function fcRow(c, opts = {}) {
  const ago = c.t ? liveAgo(c.t) : 'sin datos aún';
  return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 10px">
    <span style="display:flex;flex-direction:column;min-width:0">
      <span class="va nowrap" style="font-size:15px">${c.name ? `${esc(c.name)} <span class="num amber" style="font-size:12px">${esc(c.cs)}</span>` : `<span class="num amber">${esc(c.cs)}</span>`}${c.fresh && opts.fresh !== false ? ' <span class="eb amber" style="font-size:10px">nuevo</span>' : ''}${c.bartender ? ' <span class="eb cyan" style="font-size:10px">bartender</span>' : ''}</span>
      <span class="eb dim nowrap" style="font-size:10px">${c.system ? `${esc(c.system)}${c.dist != null ? ` · ${nf(c.dist, 1)} al` : ''} · ${ago}${c.prev ? ` · antes en ${esc(c.prev)}` : ''}` : 'Aún no ha aparecido en EDDN'}</span>
    </span>
    <span style="display:flex;gap:4px">${c.system && opts.route !== false ? trRowBtns({ system: c.system, station: c.cs, distance: c.dist }, { label: 'Portanaves' }) : ''}<button type="button" class="tab small" data-fcfollow="${esc(c.cs)}" data-on="${c.followed ? '0' : '1'}" title="${c.followed ? 'Dejar de seguir' : 'Seguir: aviso cuando cambie de sistema'}">${c.followed ? '×' : 'Seguir'}</button></span>
  </div>`;
}

function screenCarrierOthers(s, v, hasOwn) {
  const L = v.live;
  const top = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="ti" style="font-size:20px">Otros portanaves · EDDN</span>
    <span style="display:flex;gap:8px;align-items:center"><span class="eb ${L && L.status && L.status.connected ? 'cyan' : 'dim'}">${esc(liveStatusText(L))}</span>${hasOwn ? '<button type="button" class="tab small" data-fctab="mine">Tu carrier</button>' : ''}</span></div>`;
  if (!L || !L.enabled) return `<section class="pn card">${top}<div class="empty" style="flex-direction:column;gap:10px"><span style="font-size:14px">Los datos en vivo están desactivados.</span><button type="button" class="tab small" data-goto="ajustes">Activar en Ajustes</button></div>${hasOwn ? '' : '<span class="note">No veo ningún fleet carrier tuyo: si tienes uno, aparece al iniciar el juego (evento CarrierLocation).</span>'}</section>`;
  const C = L.carriers;
  // seguidos
  const fper = fitN('fcfol', 11); const fpages = Math.max(1, Math.ceil(C.followed.length / fper)); ui.fcFolPage = Math.min(ui.fcFolPage || 0, fpages - 1);
  const followed = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Los que sigues</span>${pager2('fcfol', ui.fcFolPage, fpages)}</div>
      <div style="display:flex;gap:6px"><input id="fc-follow" class="search" type="text" spellcheck="false" autocomplete="off" maxlength="7" placeholder="Indicativo (XXX-XXX)" value="${esc(ui.fcFollowText || '')}" style="flex:1;height:36px;font-size:15px"><button type="button" class="tab small" data-fcfollowadd="1" ${/^[A-Za-z0-9]{3}-[A-Za-z0-9]{3}$/.test(ui.fcFollowText || '') ? '' : 'disabled'} title="Escribe el indicativo de un portanaves (p. ej. el de tu flota o un amigo)">Seguir</button></div>
      <div style="display:flex;flex-direction:column;gap:4px">${C.followed.slice(ui.fcFolPage * fper, (ui.fcFolPage + 1) * fper).map((c) => fcRow(c)).join('') || '<span class="soft" style="font-size:14px;line-height:1.4">Sigue un portanaves (el de tu flota, el de un amigo) y la cabecera avisará cuando cambie de sistema. Lo verás cuando alguien lo detecte, atraque en él o compre en su mercado.</span>'}</div>
      <span class="note" style="margin-top:auto">Su posición sale de lo que envían otros comandantes por EDDN: puede tardar en aparecer si nadie pasa por allí.</span>
    </section>`;
  // en tu sistema y en tu destino
  const nmax = C.destName ? 6 : 13;
  const list = (arr, empty) => (arr.length ? arr.slice(0, nmax).map((c) => fcRow(c, { fresh: false })).join('') + (arr.length > nmax ? `<span class="eb dim">y ${arr.length - nmax} más</span>` : '') : `<span class="soft" style="font-size:13px">${empty}</span>`);
  const near = `<section class="pn card" style="min-height:0;overflow:hidden">
      <span class="ti" style="font-size:16px">En ${esc(L.here || 'tu sistema')}</span>
      <div style="display:flex;flex-direction:column;gap:4px">${list(C.here, 'Ningún portanaves visto aquí en los últimos dos días.')}</div>
      ${C.destName ? `<span class="ti" style="font-size:16px;margin-top:8px">En tu destino · ${esc(C.destName)}</span><div style="display:flex;flex-direction:column;gap:4px">${list(C.dest, 'Ningún portanaves visto allí en los últimos dos días.')}</div>` : ''}
    </section>`;
  // bartenders
  const bper = fitN('fcbar', 9); const bpages = Math.max(1, Math.ceil(L.bars.length / bper)); ui.fcBarPage = Math.min(ui.fcBarPage || 0, bpages - 1);
  const bars = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Bartenders cerca</span>${pager2('fcbar', ui.fcBarPage, bpages)}</div>
      <span class="eb dim">${L.wantMats.length ? `Te faltan ${nf(L.wantMats.length)} materiales para las mejoras de tu equipo` : 'Equipo sin mejoras pendientes alcanzables'} · menos de 100 al</span>
      <div style="display:flex;flex-direction:column;gap:4px">${L.bars.slice(ui.fcBarPage * bper, (ui.fcBarPage + 1) * bper).map((b) => `<div class="in" style="display:flex;flex-direction:column;gap:3px;padding:6px 10px;${b.match.length ? 'border-color:var(--cyandim)' : ''}">
          <span style="display:flex;justify-content:space-between;gap:8px"><span class="va nowrap" style="font-size:15px">${b.name ? `${esc(b.name)} <span class="num amber" style="font-size:12px">${esc(b.cs)}</span>` : `<span class="num amber">${esc(b.cs)}</span>`}${b.fresh ? ' <span class="eb amber" style="font-size:10px">nuevo</span>' : ''}</span>${trRowBtns({ system: b.system, station: b.cs, distance: b.dist }, { label: 'Bartender' })}</span>
          <span class="eb dim nowrap" style="font-size:10px">${esc(b.system)} · ${nf(b.dist, 1)} al · ${liveAgo(b.t)} · ${nf(b.count)} a la venta</span>
          ${b.match.length ? `<span class="cyan nowrap" style="font-size:13px" title="${esc(b.match.map((x) => `${x.name} · ${x.stock} · ${x.price} cr`).join('\n'))}">${b.match.slice(0, 4).map((x) => `${esc(x.name)} ×${nf(x.stock)}`).join(' · ')}${b.match.length > 4 ? ` y ${b.match.length - 4} más` : ''}</span>` : ''}
        </div>`).join('') || '<span class="soft" style="font-size:14px;line-height:1.4">Ningún bartender cerca todavía. Aparecen cuando un comandante abre el bartender de un portanaves con EDMC (u otra herramienta).</span>'}</div>
      <span class="note" style="margin-top:auto">En cian, lo que te falta para las mejoras de ingeniero de tu traje y tus armas (A pie).</span>
    </section>`;
  return `<div style="display:flex;flex-direction:column;gap:12px;min-height:0;height:100%">
      <section class="pn card">${top}</section>
      <div style="flex:1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;min-height:0">${followed}${near}${bars}</div>
    </div>`;
}

function screenCarrier(s, v) {
  const F = v.carrier;
  if (ui.fcTab === 'others' || (!F.has && ui.fcTab !== 'mine')) return screenCarrierOthers(s, v, F.has);
  if (!F.has) {
    return `<section class="pn card"><span class="ti" style="font-size:16px">Carrier</span><div class="empty" style="flex-direction:column;gap:8px"><span class="va" style="font-size:20px;color:var(--soft)">No veo ningún fleet carrier tuyo</span><span style="font-size:15px">Si tienes uno, aparece al iniciar el juego (evento CarrierLocation). Los datos de combustible, espacio, finanzas y servicios llegan al abrir la gestión del carrier.</span></div></section>`;
  }
  const L = F.location || {};
  const dist = F.here ? 0 : carrierDistance(L.system);
  const box = (label, value, cls) => { const plain = String(value).replace(/<[^>]*>/g, '').replace(/&[a-z#0-9]+;/g, 'x'); const size = plain.length > 12 ? Math.max(12, Math.floor((19 * 12) / plain.length)) : 19; return `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:10px 12px;min-width:0"><span class="eb" style="font-size:10px">${label}</span><span class="va nowrap ${cls || ''}" style="font-size:${size}px">${value}</span></div>`; };
  const head = `<section class="pn card" style="border-left:3px solid var(--amber)">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px">
        <span style="display:flex;flex-direction:column;gap:4px;min-width:0"><span class="eb">Fleet carrier${F.decommission ? ' · <span class="red">desmantelamiento pendiente</span>' : ''}</span><span class="ti nowrap" style="font-size:34px">${esc(F.name || 'Tu carrier')}</span><span class="num amber" style="font-size:18px">${esc(F.callsign || '')}</span></span>
        <span style="display:flex;gap:8px"><button type="button" class="tab small" data-fctab="others">Otros portanaves${v.live && (v.live.carrierUnseen + v.live.barUnseen) ? ` · ${v.live.carrierUnseen + v.live.barUnseen}` : ''}</button>${F.callsign ? `<button type="button" class="tab small" data-copy="1" data-name="${esc(F.callsign)}">Copiar indicativo</button>` : ''}${L.system ? `<button type="button" class="tab small" data-copy="1" data-name="${esc(L.system)}">Copiar sistema</button>` : ''}</span>
      </div>
      <div style="display:grid;grid-template-columns:minmax(0,2fr) repeat(3,minmax(0,1fr));gap:8px">
        ${box('Está en', `${esc(L.system || '—')}${L.assumed ? ' <span class="soft" style="font-size:12px">(salto hecho)</span>' : ''}`)}${box('Distancia', F.here ? 'En tu sistema' : dist == null ? '—' : `${nf(dist, 1)} al`, F.here ? 'cyan' : '')}${box('Atraque', esc(F.docking || '—'))}${box('Capitán', esc(F.captain || '—'))}
      </div>
    </section>`;

  const J = F.jump;
  const jumpCard = `<section class="pn card" style="${J ? 'border-color:#8a5a1e' : ''}">
      <span class="ti" style="font-size:16px">Salto</span>
      ${J ? `<span class="eb">Salto programado a</span><span class="va nowrap" style="font-size:22px">${esc(J.system || '—')}</span><span class="soft nowrap" style="font-size:13px">${esc(J.body || '')}</span>
        <span class="num amber" style="font-size:48px;line-height:1">${fmtLeft(J.left)}</span><span class="soft" style="font-size:13px">Salida a las ${hhmm(J.departure)} UTC. Si estás a bordo, quédate atracado o despega antes.</span>`
      : `<span class="va" style="font-size:18px;color:var(--soft)">Sin salto programado</span>${F.lastJump ? `<span class="soft" style="font-size:14px">Último salto: ${esc(F.lastJump.system)} · ${String(F.lastJump.at).slice(0, 10)} ${hhmm(F.lastJump.at)}</span>` : ''}<span class="note" style="margin-top:auto">Al programar un salto en el juego, aquí verás la cuenta atrás.</span>`}
    </section>`;

  const fuelPct = F.fuel != null ? F.fuel / F.fuelMax : null;
  const fuelCard = `<section class="pn card">
      <span class="ti" style="font-size:16px">Tritio</span>
      <span class="num ${fuelPct != null && fuelPct < 0.2 ? 'red' : 'cyan'}" style="font-size:40px;line-height:1">${F.fuel != null ? `${nf(F.fuel)} t` : '—'}</span>
      <span class="bar" style="height:12px"><span style="width:${(fuelPct || 0) * 100}%;background:${fuelPct != null && fuelPct < 0.2 ? 'var(--red,#ff4b4b)' : 'var(--cyan)'}"></span></span>
      <span class="soft" style="font-size:13px">de ${nf(F.fuelMax)} t en el depósito · alcance ${F.jumpRange != null ? `${nf(F.jumpRange)} al` : '—'}</span>
      <span class="note" style="margin-top:auto">El tritio que llevas en la bodega del carrier no cuenta hasta que lo pasas al depósito.</span>
    </section>`;

  const S = F.space;
  const seg = (n, col, label) => (n ? `<span title="${label}" style="flex:${n};background:${col}"></span>` : '');
  const spaceCard = `<section class="pn card">
      <span class="ti" style="font-size:16px">Espacio</span>
      ${S ? `<span style="display:flex;height:16px;border:1px solid var(--line2);border-radius:2px;overflow:hidden;background:#0c1b2e">${seg(S.crew, '#56708e', 'Tripulación')}${seg(S.cargo, 'var(--amber)', 'Carga')}${seg(S.reserved, '#8a5a1e', 'Reservado')}${seg(S.ships, '#2a7fa3', 'Paquetes de naves')}${seg(S.modules, 'var(--cyan)', 'Paquetes de módulos')}${seg(S.free, '#0c1b2e', 'Libre')}</span>
        <div class="kv" style="font-size:15px">
          <span class="eb" style="font-size:10px">Libre</span><span class="num cyan">${nf(S.free)} t</span>
          <span class="eb" style="font-size:10px">Carga</span><span class="num amber">${nf(S.cargo)} t</span>
          <span class="eb" style="font-size:10px">Tripulación</span><span class="num">${nf(S.crew)} t</span>
          ${S.reserved ? `<span class="eb" style="font-size:10px">Reservado</span><span class="num">${nf(S.reserved)} t</span>` : ''}
          ${S.ships || S.modules ? `<span class="eb" style="font-size:10px">Paquetes</span><span class="num">${nf((S.ships || 0) + (S.modules || 0))} t</span>` : ''}
          <span class="eb" style="font-size:10px">Total</span><span class="num">${nf(S.total)} t</span>
        </div>` : '<div class="empty" style="font-size:14px">Abre la gestión del carrier en el juego para ver el espacio.</div>'}
    </section>`;

  const Fi = F.finance;
  const finCard = `<section class="pn card">
      <span class="ti" style="font-size:16px">Finanzas</span>
      ${Fi ? `<div class="kv" style="font-size:15px">
          <span class="eb" style="font-size:10px">Saldo</span><span class="num cyan">${fmtCr(Fi.balance)}</span>
          <span class="eb" style="font-size:10px">Reserva</span><span class="num">${fmtCr(Fi.reserve)}${Fi.reservePct != null ? ` <span class="soft" style="font-size:12px">(${nf(Fi.reservePct)} %)</span>` : ''}</span>
          <span class="eb" style="font-size:10px">Disponible</span><span class="num">${fmtCr(Fi.available)}</span>
          <span class="eb" style="font-size:10px">Tasas</span><span class="num soft">rearme ${nf(Fi.taxes.rearm || 0)} % · repostaje ${nf(Fi.taxes.refuel || 0)} % · reparación ${nf(Fi.taxes.repair || 0)} %</span>
        </div>` : '<div class="empty" style="font-size:14px">Abre la gestión del carrier para ver las finanzas.</div>'}
      ${F.statsAt ? `<span class="note" style="margin-top:auto">Datos de la gestión del carrier del ${String(F.statsAt).slice(0, 10)} ${hhmm(F.statsAt)} UTC.</span>` : ''}
    </section>`;

  const crew = F.crew.length ? F.crew.map((c) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 12px">
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px;${c.active ? '' : 'color:var(--soft)'}">${esc(c.label)}</span>${c.name ? `<span class="soft nowrap" style="font-size:12px">${esc(c.name)}</span>` : ''}</span>
      <span class="eb ${c.active ? (c.enabled ? 'cyan' : 'yellow') : 'dim'}" style="font-size:10px">${c.active ? (c.enabled ? 'Activo' : 'En pausa') : 'No instalado'}</span>
    </div>`).join('') : '<div class="empty" style="font-size:14px">Abre la gestión del carrier para ver los servicios.</div>';
  const per = fitN('fclog', 5); const LG = F.log;
  const lpages = Math.max(1, Math.ceil(LG.length / per)); ui.fcLogPage = Math.min(ui.fcLogPage || 0, lpages - 1);
  const logRows = LG.slice(ui.fcLogPage * per, (ui.fcLogPage + 1) * per).map((x) => `<div style="display:grid;grid-template-columns:96px minmax(0,1fr);gap:8px;font-size:13px"><span class="num soft">${String(x.at).slice(5, 10)} ${hhmm(x.at)}</span><span class="nowrap">${esc(x.text)}</span></div>`).join('');
  const right = `<aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">
      <section class="pn card" style="min-height:0;overflow:hidden">
        <span class="ti" style="font-size:16px">Servicios</span>
        <div style="display:flex;flex-direction:column;gap:3px">${crew}</div>
      </section>
      <section class="pn card" style="flex:1;min-height:0;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Registro</span>${pager2('fclog', ui.fcLogPage, lpages)}</div>
        ${LG.length ? `<div style="display:flex;flex-direction:column;gap:6px">${logRows}</div>` : '<span class="soft" style="font-size:14px">Saltos, tritio, servicios y movimientos de dinero del carrier.</span>'}
        ${F.squadron ? `<span class="note" style="margin-top:auto">Carrier del escuadrón: en ${esc(F.squadron.system || '—')}.</span>` : ''}
      </section>
    </aside>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:12px;min-height:0">
    <main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">${head}
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">${jumpCard}${fuelCard}</div>
      <div style="flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;min-height:0">${spaceCard}${finCard}</div>
    </main>${right}</div>`;
}
