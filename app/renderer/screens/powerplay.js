'use strict';

/* ---------- Powerplay ---------- */
const PP_STATE = { Exploited: 'Explotado', Fortified: 'Fortificado', Stronghold: 'Stronghold', Unoccupied: 'Sin ocupar' };
const fmtCut = (ms) => { const d = ms - Date.now(); if (d <= 0) return 'ahora'; const h = Math.floor(d / 3600000); return h >= 24 ? `${Math.floor(h / 24)} d ${h % 24} h` : `${h} h ${Math.floor((d % 3600000) / 60000)} min`; };

function screenPowerplay(s, v) {
  const p = v.powerplay; const y = p.system;
  const pilot = p.pilot;
  const right = `
    <aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">
      <section class="pn card">
        <span class="ti" style="font-size:16px">Piloto</span>
        ${powerOf(pilot.power) ? `<div style="display:flex;gap:14px;align-items:center">${powerPortrait(pilot.power, 84)}<span style="display:flex;flex-direction:column;gap:4px;min-width:0"><span style="display:flex;align-items:center;gap:8px">${powerEmblem(pilot.power, 34)}<span class="va nowrap" style="font-size:19px;color:${powerOf(pilot.power)[1]}">${esc(pilot.power)}</span></span><span class="soft" style="font-size:13px">${powerOf(pilot.power)[2]}</span></span></div>` : ''}
        <div class="kv" style="font-size:16px">
          ${powerOf(pilot.power) ? '' : `<span class="eb" style="font-size:10px">Potencia</span><span class="amber">${esc(or(pilot.power))}</span>`}
          <span class="eb" style="font-size:10px">Rango</span><span class="num">${or(pilot.rank)}</span>
          <span class="eb" style="font-size:10px">Para subir</span><span class="num">${pilot.toNext ? `${nf(pilot.toNext.remainingMerits)} méritos` : '—'}</span>
          <span class="eb" style="font-size:10px">Méritos</span><span class="num">${nf(pilot.merits)}</span>
          <span class="eb" style="font-size:10px">Esta sesión</span><span class="num cyan">+${nf(pilot.session)}${pilot.sessionCp ? ` <span class="soft" style="font-size:13px">≈ ${nf(pilot.sessionCp)} PC</span>` : ''}</span>
          <span class="eb" style="font-size:10px">Este ciclo</span><span class="num">${nf(pilot.cycleMerits || 0)}${pilot.cycleCp ? ` <span class="soft" style="font-size:13px">≈ ${nf(pilot.cycleCp)} PC</span>` : ''}</span>
        </div>
        ${pilot.toNext && pilot.rankStart != null ? `<span class="bar" style="height:8px"><span style="width:${Math.max(0, Math.min(1, (pilot.merits - pilot.rankStart) / Math.max(1, pilot.toNext.requiredMerits - pilot.rankStart))) * 100}%;background:var(--amber)"></span></span><span class="eb dim" style="font-size:10px">Rango ${pilot.toNext.nextRank} a ${nf(pilot.toNext.requiredMerits)} méritos</span>` : ''}
      </section>
      <section class="pn card">
        <span class="ti" style="font-size:16px">Sistema seguido</span>
        <span class="va nowrap" style="font-size:18px">${esc(p.tracked || '—')}</span>
        <span class="soft" style="font-size:13px">${p.pinned ? 'Se mantiene aunque saltes a otro sistema.' : 'Sin fijar: se muestra el sistema actual si tiene Powerplay.'}</span>
        <div style="display:flex;gap:8px">
          ${p.canTrackHere ? `<button type="button" class="nav-btn" style="flex:1" data-pptrack="${esc(p.here)}">Seguir ${esc(p.here)}</button>` : ''}
          ${p.pinned ? '<button type="button" class="nav-btn" style="width:150px" data-pptrack="">Dejar de fijar</button>' : ''}
        </div>
      </section>
      ${(() => {
        const T = v.trade; const P = T.pp;
        const kind = P.kind ? PP_KIND[P.kind][0] : '—';
        const line = !P.power ? 'Sin potencia jurada.' : !T.market ? 'Al atracar y abrir el mercado, la app marca qué mercancías de tu bodega dan méritos aquí.' : T.pp.meritCount ? `${nf(T.pp.meritCount)} mercancía${T.pp.meritCount === 1 ? '' : 's'} de tu bodega dan méritos en esta estación.` : 'Nada de tu bodega da méritos en esta estación.';
        return `<section class="pn card">
          <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Méritos por comercio</span><button type="button" class="tab small" data-goto="comercio">Abrir en Comercio</button></div>
          <span style="display:flex;gap:6px;flex-wrap:wrap"><span class="eb ${P.kind === 'reinforcement' ? 'cyan' : P.kind === 'undermining' ? 'amber' : 'dim'}">Aquí: ${kind}</span>${P.finance ? '<span class="eb cyan">Finanzas +50 %</span>' : ''}</span>
          <span style="font-size:14px;line-height:1.35">${line}</span>
        </section>`;
      })()}
      <section class="pn card" style="flex:1;min-height:0;overflow:hidden">
        <span class="ti" style="font-size:16px">Sistemas con datos</span>
        <div style="display:flex;flex-direction:column;gap:4px">
          ${ppKnownSystems(s, p).slice(0, 4).map((r) => `<button type="button" class="pick ${r.name === p.tracked ? 'on' : ''}" data-pptrack="${esc(r.name)}" title="Seguir este sistema"><span class="nowrap">${esc(r.name)}</span><span class="num soft nowrap" style="font-size:12px;letter-spacing:0">${esc(r.label)}</span></button>`).join('') || '<span class="soft" style="font-size:14px">Entra en un sistema con Powerplay para ver sus datos.</span>'}
        </div>
        <span class="note" style="margin-top:auto">Topes medidos en tus diarios: Explotado 350.000 · Fortificado 650.000 · Stronghold 1.000.000 PC (la guía de Inara da cifras aproximadas: ~333.333 por tramo). Adquisición: 120.000 PC. El diario solo da estos datos al entrar en el sistema.</span>
      </section>
    </aside>`;
  if (!y) {
    const A = p.acquisition;
    const top = A ? ppAcquisitionCards(A, p) : `<section class="pn card"><span class="ti" style="font-size:16px">Control del sistema</span><div class="empty" style="flex-direction:column;gap:8px;padding:30px 0"><span class="va" style="font-size:20px;color:var(--soft)">Sin sistema que seguir</span><span style="font-size:15px">Entra en un sistema con Powerplay (o elige uno de la lista) para ver su progreso de control.</span></div></section>`;
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 460px;gap:12px;min-height:0"><main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">${top}${ppTabsCard(s, v, p, null)}</main>${right}</div>`;
  }
  const pct = (x) => `${nf(x * 100, 1)} %`;
  const segColor = { 0: '#0c1b2e', 1: '#2a7fa3', 2: '#49c7e8', 3: '#ff4b4b' };
  const segs = y.segments.map((k) => `<span style="flex:1;height:28px;background:${segColor[k]};border:1px solid ${k ? 'transparent' : 'var(--line2)'};border-radius:2px;${k === 2 ? 'box-shadow:0 0 8px rgba(73,199,232,.6)' : ''}"></span>`).join('');
  const scale = [0, 0.25, 0.5, 0.75, 1].map((f) => `<span class="num soft" style="font-size:12px">${nf(y.cap * f)}</span>`).join('');
  const prev = y.previous;
  const bar = (label, cur, old, col) => {
    const mx = Math.max(cur || 0, (old && old.v) || 0, 1);
    return `<div style="display:grid;grid-template-columns:120px minmax(0,1fr) 110px;gap:10px;align-items:center">
      <span class="eb">${label}</span>
      <span style="display:flex;flex-direction:column;gap:3px"><span class="bar" style="height:10px"><span style="width:${(cur / mx) * 100}%;background:${col}"></span></span>${old ? `<span class="bar" style="height:6px;opacity:.5"><span style="width:${(old.v / mx) * 100}%;background:${col}"></span></span>` : ''}</span>
      <span class="num" style="text-align:right">${nf(cur)}${old ? `<br><span class="soft" style="font-size:12px">${nf(old.v)}</span>` : ''}</span></div>`;
  };
  const head = y.nextState
    ? `<span class="num amber" style="font-size:36px">Faltan ${nf(y.remaining)} PC <span class="soft" style="font-size:20px">≈ ${nf(ppMer(y.remaining))} méritos</span></span><span class="soft" style="font-size:15px">${esc(y.name)} está ${esc((PP_STATE[y.state] || y.state).toLowerCase())} al ${pct(y.progress)}. Al llegar al 100 % sube a ${esc(PP_STATE[y.nextState])} en el siguiente corte del jueves y el sobrante pasa al estado nuevo.</span>`
    : `<span class="num amber" style="font-size:36px">Nivel máximo</span><span class="soft" style="font-size:15px">${esc(y.name)} es Stronghold al ${pct(y.progress)}. El progreso protege el sistema frente al undermining.</span>`;
  const main = `
    <main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">
      <section class="pn card" style="border-left:3px solid var(--amber)">
        <span class="eb" style="display:flex;align-items:center;gap:6px">${powerEmblem(y.power, 20)}Control del sistema · ${esc(y.power || '—')}${y.stale ? ' · <span class="yellow">datos de un ciclo anterior</span>' : ''}</span>
        <span class="ti nowrap" style="font-size:32px">${esc(y.name)}</span>
        <div style="display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:20px;align-items:end">
          <div style="display:flex;flex-direction:column;gap:6px">${head}</div>
          <div style="display:flex;flex-direction:column;gap:4px;text-align:right"><span class="eb">Siguiente estado</span><span class="va" style="font-size:22px">${esc(y.nextState ? PP_STATE[y.nextState] : '—')}</span><span class="eb dim" style="font-size:10px">Tope ${nf(y.cap)} PC · datos ${String(y.at).slice(0, 10)} ${hhmm(y.at)} UTC</span></div>
        </div>
      </section>
      <section class="pn card">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Progreso · ${esc(PP_STATE[y.state] || y.state)}</span><span class="num amber" style="font-size:34px">${pct(y.progress)}</span></div>
        <div style="display:flex;gap:4px">${segs}</div>
        <div style="display:flex;justify-content:space-between">${scale}</div>
        <div style="display:flex;gap:18px;flex-wrap:wrap"><span class="eb"><span style="color:#2a7fa3">■</span> Antes del ciclo · ${pct(y.baseProgress)}</span><span class="eb"><span class="cyan">■</span> Ganado este ciclo</span><span class="eb"><span class="red">■</span> Perdido</span></div>
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
          ${stat('Puntos de control', `${nf(y.totalCp)}`)}${stat('Refuerzo', `+${nf(y.reinforcement)}`, 'cyan')}${stat('Undermining', y.undermining ? `−${nf(y.undermining)}` : '0', y.undermining ? 'red' : '')}${stat('Neto del ciclo', `${y.net >= 0 ? '+' : '−'}${nf(Math.abs(y.net))}`, y.net >= 0 ? 'cyan' : 'red')}
        </div>
      </section>
      ${ppTabsCard(s, v, p, y)}
    </main>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 460px;gap:12px;min-height:0">${main}${right}</div>`;
}

/* Powerplay: sistemas conocidos (control y adquisición), de más reciente a más antiguo */
function ppKnownSystems(s, p) {
  const out = [];
  for (const [name, list] of Object.entries(s.powerplay.systems || {})) { const x = list[list.length - 1]; out.push({ name, at: x.at, label: `${PP_STATE[x.control.state] || x.control.state} · ${nf(x.control.progress * 100, 1)} %` }); }
  for (const [name, list] of Object.entries(s.powerplay.conflicts || {})) {
    if (s.powerplay.systems && s.powerplay.systems[name]) continue;
    const x = list[list.length - 1]; const mine = x.powers.find((q) => q.power === p.pilot.power); const lead = mine || x.powers[0];
    out.push({ name, at: x.at, label: `Adquisición · ${lead ? `${mine ? 'tú' : String(lead.power).split(' ').pop()} ${nf(lead.progress * 100, 1)} %` : '—'}` });
  }
  return out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

/* Equivalencia de la app: 1 PC ≈ 4 méritos (exploración 6); se redondea a centenas porque es una estimación */
const ppMer = (cp) => Math.round((cp * 4) / 100) * 100;

/* Adquisición: cada potencia frente a los 120.000 PC para reclamar el sistema */
function ppAcquisitionCards(A, p) {
  const pct = (x) => `${nf(x * 100, 1)} %`;
  const mine = A.powers.find((x) => x.mine);
  const head = mine
    ? (mine.cp >= A.cap ? `<span class="num cyan" style="font-size:36px">Umbral alcanzado</span><span class="soft" style="font-size:15px">Tu potencia tiene ${nf(mine.cp)} PC. Si es la que más tiene en el corte del jueves, el sistema pasa a ser suyo.</span>`
      : `<span class="num amber" style="font-size:36px">Faltan ${nf(mine.toClaim)} PC <span class="soft" style="font-size:20px">≈ ${nf(ppMer(mine.toClaim))} méritos</span></span><span class="soft" style="font-size:15px">Tu potencia lleva ${nf(mine.cp)} de 120.000 PC. Al llegar, se lo queda en el corte del jueves si es la que más tiene; si no llega, lo hecho se guarda para el ciclo siguiente.</span>`)
    : `<span class="num amber" style="font-size:36px">${A.leader ? `${esc(A.leader.power)} · ${pct(A.leader.progress)}` : 'Sin progreso'}</span><span class="soft" style="font-size:15px">${p.pilot.power ? `${esc(p.pilot.power)} no tiene progreso aquí todavía. Para empezar, el sistema debe estar a 20 al de un sistema fortificado de tu potencia o a 30 al de un Stronghold.` : 'Sistema sin potencia: las potencias compiten por quedárselo.'}</span>`;
  const rows = A.powers.slice(0, 4).map((x) => {
    const w = Math.min(1, x.cp / A.cap) * 100;
    const prev = A.previous && A.previous.powers.find((q) => q.power === x.power);
    return `<div style="display:grid;grid-template-columns:230px minmax(0,1fr) 150px;gap:12px;align-items:center">
      <span class="va nowrap ${x.mine ? 'amber' : ''}" style="font-size:16px;display:flex;align-items:center;gap:8px">${powerEmblem(x.power, 24)}${esc(x.power)}</span>
      <span style="position:relative;height:16px;background:#0c1b2e;border:1px solid var(--line2);border-radius:2px;display:block">
        <span style="position:absolute;left:0;top:0;bottom:0;width:${w}%;background:${x.mine ? 'var(--amber)' : 'var(--cyan)'}"></span>
        <span style="position:absolute;left:${(A.contest / A.cap) * 100}%;top:-4px;bottom:-4px;width:2px;background:#ffcf5a" title="35.000 PC: disputado"></span>
      </span>
      <span class="num" style="text-align:right">${nf(x.cp)} PC<br><span class="soft" style="font-size:12px">${pct(x.progress)}${prev ? ` · antes ${pct(prev.progress)}` : ''}</span></span>
    </div>`;
  }).join('');
  return `<section class="pn card" style="border-left:3px solid var(--amber)">
      <span class="eb">Adquisición · sistema sin potencia${A.stale ? ' · <span class="yellow">datos de un ciclo anterior</span>' : ''}</span>
      <span class="ti nowrap" style="font-size:32px">${esc(A.name)}</span>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:20px;align-items:end">
        <div style="display:flex;flex-direction:column;gap:6px">${head}</div>
        <div style="display:flex;flex-direction:column;gap:4px;text-align:right"><span class="eb">Estado</span><span class="va ${A.contested ? 'yellow' : ''}" style="font-size:22px">${A.contested ? 'Disputado' : 'En adquisición'}</span><span class="eb dim" style="font-size:10px;white-space:normal;line-height:1.5">Reclamar 120.000 PC · datos ${String(A.at).slice(0, 10)} ${hhmm(A.at)} UTC</span></div>
      </div>
    </section>
    <section class="pn card">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Potencias que lo intentan</span><span class="eb">faltan ${fmtCut(p.nextCut)} para el corte</span></div>
      ${rows}
      <span class="note">Barra: puntos de control de cada potencia frente a 120.000. Marca amarilla: 35.000 PC; si dos potencias la pasan, el sistema queda disputado y se abren zonas de combate de Powerplay. En el corte se lo queda la que más tenga, si llega a 120.000; si no, el progreso sigue en el ciclo siguiente.</span>
    </section>`;
}

/* Qué da méritos en cada tipo de sistema (guía de Powerplay 2.0 de Inara, logbook 84502; orientativa) */
const PP_ACT = {
  reinforcement: {
    acts: [['Caza de recompensas (cuenta al matar, no al cobrar)', 'combat'], ['Cazar naves de otras potencias', 'combat'], ['Comercio con margen de al menos el 40 %, vendido aquí', 'finance'], ['Vender lo minado en este mismo sistema', 'finance'], ['Transportar mercancías de Powerplay', 'finance'], ['Vender datos de exploración (unos 450.000 CR o más)', 'finance'], ['Vender datos de exobiología', 'finance'], ['Escanear megabarcos (uplog)', 'covert'], ['Hackear holopantallas', 'covert'], ['Reactivar asentamientos apagados', null], ['Escanear naves y estelas', null], ['Misiones de donación', null]],
    ethos: { combat: ['Jerome Archer', 'Arissa Lavigny-Duval', 'Denton Patreus', 'Yuri Grom', 'Archon Delaine'], finance: ['Felicia Winters', 'Aisling Duval', 'Edmund Mahon', 'Li Yong-Rui'], covert: ['Zemina Torval', 'Nakato Kaine', 'Pranav Antal'] },
    no: 'Sin méritos ahora: mercancías raras, entregas de datos o bienes de Odyssey, cápsulas de escape y rescate.',
  },
  undermining: {
    acts: [['Cazar naves de otras potencias (aquí es ilegal: recompensa, pero sin notoriedad)', 'combat'], ['Vender mercancías de menos de 500 CR/t', 'finance'], ['Vender lo minado en este mismo sistema', 'finance'], ['Transportar mercancías de Powerplay', 'finance'], ['Subir malware de Powerplay a puertos de datos', 'covert'], ['Hackear holopantallas', 'covert'], ['Escanear megabarcos (uplog)', 'covert'], ['Cometer delitos', 'covert'], ['Reactivar asentamientos apagados', 'social']],
    ethos: { covert: ['Jerome Archer', 'Yuri Grom'], finance: ['Felicia Winters', 'Zemina Torval', 'Li Yong-Rui'], combat: ['Arissa Lavigny-Duval', 'Edmund Mahon', 'Denton Patreus', 'Archon Delaine'], social: ['Aisling Duval', 'Nakato Kaine', 'Pranav Antal'] },
    no: 'Aquí la caza de recompensas no da méritos. Socavar rinde menos cuanto más fuerte es el sistema y más lejos está de los sistemas de tu potencia.',
  },
  acquisition: {
    acts: [['Caza de recompensas', 'combat'], ['Zonas de combate de Powerplay (solo si está disputado)', 'combat'], ['Cazar naves de otras potencias', 'combat'], ['Vender lo minado en tu sistema fortificado (a 20 al o menos) o Stronghold (a 30 al)', 'finance'], ['Transportar mercancías de Powerplay desde un sistema tuyo en ese alcance', 'finance'], ['Reactivar asentamientos apagados', 'social'], ['Escanear megabarcos (uplog)', 'covert'], ['Hackear holopantallas', 'covert'], ['Subir malware recogido en un sistema tuyo en alcance', 'covert'], ['Escanear naves y estelas (solo si está disputado)', null], ['Comercio con mucho margen (la guía no lo confirma)', 'finance']],
    ethos: { combat: ['Jerome Archer', 'Archon Delaine'], social: ['Felicia Winters', 'Arissa Lavigny-Duval', 'Aisling Duval', 'Nakato Kaine', 'Pranav Antal', 'Li Yong-Rui'], finance: ['Denton Patreus', 'Zemina Torval', 'Edmund Mahon'], covert: ['Yuri Grom'] },
    no: 'El sistema tiene que estar a 20 al de uno fortificado de tu potencia o a 30 al de un Stronghold.',
  },
};
const PP_ETHOS = { combat: 'Combate', finance: 'Finanzas', covert: 'Encubierto', social: 'Social' };

function ppTabsCard(s, v, p, y) {
  const nw = v.live ? v.live.bgsUnseen : 0;
  const watchTab = ['watch', `Vigilados${nw ? ` · ${nw}` : ''}`];
  const tabs = y ? [['hist', 'Historial'], ['act', 'Qué da méritos'], ['mine', 'Tus méritos'], watchTab] : [['act', 'Qué da méritos'], ['mine', 'Tus méritos'], watchTab];
  if (!tabs.some(([k]) => k === ui.ppTab)) ui.ppTab = tabs[0][0];
  const tabRow = `<span style="display:flex;gap:6px">${tabs.map(([k, t]) => `<button type="button" class="tab small ${ui.ppTab === k ? 'on' : ''}" data-pptab="${k}">${t}</button>`).join('')}</span>`;
  let right = ''; let body = '';
  if (ui.ppTab === 'hist') {
    right = `<span class="eb">Corte semanal · jueves 07:00 UTC · faltan ${fmtCut(p.nextCut)}</span>`;
    body = ppHistBody(s, p, y);
  } else if (ui.ppTab === 'watch') {
    right = `<span class="eb ${v.live && v.live.status && v.live.status.connected ? 'cyan' : 'dim'}">${esc(liveStatusText(v.live))}</span>`;
    body = ppWatchBody(s, v);
  } else if (ui.ppTab === 'act') {
    const here = v.trade.pp.kind;
    if (ui.ppActFor !== p.tracked) { ui.ppActFor = p.tracked; ui.ppActKind = null; }
    // por defecto, el tipo del sistema que estás viendo (el seguido), no el de donde estás
    const shown = p.acquisition ? 'acquisition' : y && y.power ? (y.power === p.pilot.power ? 'reinforcement' : 'undermining') : null;
    const kind = ui.ppActKind || shown || here || 'reinforcement';
    const D = PP_ACT[kind];
    const power = p.pilot.power;
    const myEthos = Object.keys(D.ethos).filter((k) => D.ethos[k].includes(power));
    right = `<span style="display:flex;gap:6px">${Object.keys(PP_ACT).map((k) => `<button type="button" class="tab small ${kind === k ? 'on' : ''}" data-ppact="${k}">${PP_KIND[k][0]}${k === here ? ' · aquí' : ''}</button>`).join('')}</span>`;
    const acts = D.acts.map(([t, e]) => {
      const bonus = e && D.ethos[e] && D.ethos[e].includes(power);
      return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) 110px 120px;gap:10px;align-items:center;padding:5px 12px;font-size:14px">
        <span>${esc(t)}</span><span class="eb ${e ? '' : 'dim'}" style="font-size:10px">${e ? PP_ETHOS[e] : '—'}</span><span class="eb ${bonus ? 'cyan' : 'dim'}" style="font-size:11px;text-align:right">${bonus ? '+50 % estimado' : ''}</span></div>`;
    }).join('');
    body = `<div style="display:flex;flex-direction:column;gap:3px">${acts}</div>
      <span class="note">${power ? (myEthos.length ? `${esc(power)} tiene aquí la ética ${myEthos.map((k) => PP_ETHOS[k]).join(' y ')}: esas actividades dan un 50 % más de méritos (estimado).` : `${esc(power)} no tiene ética con bonificación en este tipo de sistema.`) : 'No estás jurado a ninguna potencia.'} ${esc(D.no)} Datos de la guía de Powerplay 2.0 de Inara (orientativos).</span>`;
  } else {
    right = `<span class="eb">Desde el corte del jueves · ≈ PC = méritos ÷ 4 (exploración ÷ 6)</span>`;
    const per = fitN('ppmine', 6); const list = p.cycle || [];
    const pages = Math.max(1, Math.ceil(list.length / per)); ui.ppMinePage = Math.min(ui.ppMinePage || 0, pages - 1);
    const rows = list.slice(ui.ppMinePage * per, (ui.ppMinePage + 1) * per).map((b) => `<div class="in row" style="grid-template-columns:minmax(0,1fr) 140px 140px 150px;height:36px">
      <span class="va nowrap" style="padding-left:12px">${esc(b.system || '—')}</span>
      <span class="num" style="text-align:right">${nf(b.merits)}</span>
      <span class="num cyan" style="text-align:right">≈ ${nf(b.cp)} PC</span>
      <span class="num soft" style="text-align:right;padding-right:12px;font-size:13px">${String(b.last).slice(5, 10)} ${hhmm(b.last)}</span></div>`).join('');
    body = list.length ? `<div class="eb dim" style="display:grid;grid-template-columns:minmax(0,1fr) 140px 140px 150px;font-size:10px;padding:0 12px"><span>Sistema</span><span style="text-align:right">Méritos</span><span style="text-align:right">Puntos de control</span><span style="text-align:right">Último</span></div>
      <div style="display:flex;flex-direction:column;gap:4px">${rows}</div>
      <span style="display:flex;justify-content:space-between;align-items:center"><span class="note">Total del ciclo: ${nf(p.pilot.cycleMerits)} méritos ≈ ${nf(p.pilot.cycleCp)} PC. Lo que haces suma (refuerzo, adquisición) o resta (socavar) en el sistema donde lo ganas.</span>${pager2('ppmine', ui.ppMinePage, pages)}</span>`
      : '<div class="empty" style="font-size:15px">Aún no has ganado méritos en este ciclo.</div>';
  }
  return `<section class="pn card" style="flex:1;min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">${tabRow}${right}</div>
    ${body}
  </section>`;
}

function ppHistBody(s, p, y) {
  const pct = (x) => `${nf(x * 100, 1)} %`;
  const prev = y.previous;
  const bar = (label, cur, old, col) => {
    const mx = Math.max(cur || 0, (old && old.v) || 0, 1);
    return `<div style="display:grid;grid-template-columns:120px minmax(0,1fr) 110px;gap:10px;align-items:center">
      <span class="eb">${label}</span>
      <span style="display:flex;flex-direction:column;gap:3px"><span class="bar" style="height:10px"><span style="width:${(cur / mx) * 100}%;background:${col}"></span></span>${old ? `<span class="bar" style="height:6px;opacity:.5"><span style="width:${(old.v / mx) * 100}%;background:${col}"></span></span>` : ''}</span>
      <span class="num" style="text-align:right">${nf(cur)}${old ? `<br><span class="soft" style="font-size:12px">${nf(old.v)}</span>` : ''}</span></div>`;
  };
  return `${bar('Refuerzo', y.reinforcement, prev && { v: prev.reinforcement }, 'var(--cyan)')}
        ${bar('Undermining', y.undermining, prev && { v: prev.undermining }, 'var(--red,#ff4b4b)')}
        <span class="note">${prev ? `Barra clara: ciclo actual · barra oscura: ciclo anterior (datos del ${String(prev.at).slice(0, 10)}).` : 'Sin datos del ciclo anterior: aparecerán cuando entres en el sistema en dos semanas distintas.'}${y.stale ? ' Los datos son de antes del último corte: entra en el sistema para actualizarlos.' : ''}</span>
        <div style="display:flex;flex-direction:column;gap:4px;min-height:0;overflow:hidden;margin-top:6px">
          <div class="eb dim" style="display:grid;grid-template-columns:190px 140px minmax(0,1fr) 130px 130px;font-size:10px;padding:0 12px"><span>Fecha</span><span>Estado</span><span>Progreso</span><span style="text-align:right">Refuerzo</span><span style="text-align:right">Undermining</span></div>
          ${(s.powerplay.systems[y.name] || []).slice().reverse().slice(0, 7).map((x) => `<div class="in row" style="grid-template-columns:190px 140px minmax(0,1fr) 130px 130px;height:34px">
            <span class="num soft nowrap" style="padding-left:12px">${x.src ? `${String(x.at).slice(8, 10)}/${String(x.at).slice(5, 7)}` : String(x.at).slice(0, 10)} ${hhmm(x.at)}${x.src ? ` <span class="eb dim" style="font-size:9px" title="Dato de ${esc(SRC_ES[x.src] || x.src)}, no de tu visita">${esc(SRC_ES[x.src] || x.src)}</span>` : ''}</span>
            <span>${esc(PP_STATE[x.control.state] || x.control.state)}</span>
            <span style="display:flex;align-items:center;gap:8px"><span class="bar" style="flex:1;height:6px"><span style="width:${Math.min(1, x.control.progress) * 100}%;background:var(--amber)"></span></span><span class="num" style="width:64px;text-align:right">${pct(x.control.progress)}</span></span>
            <span class="num cyan" style="text-align:right">+${nf(x.control.reinforcement)}</span>
            <span class="num ${x.control.undermining ? 'red' : 'soft'}" style="text-align:right;padding-right:12px">${x.control.undermining ? `−${nf(x.control.undermining)}` : '0'}</span>
          </div>`).join('')}
        </div>`;
}
