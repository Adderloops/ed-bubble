'use strict';

/* ---------- Vuelo ---------- */
const INDICATORS = [
  ['Atracado', 'isDocked'], ['Aterrizado', 'isLanded'], ['Escudos', 'areShieldsUp'], ['Supercrucero', 'isSupercruise'], ['En ala', 'isInWing'], ['Modo silenc.', 'isSilentRunning'],
  ['Recog. comb.', 'isScoopingFuel'], ['Bloq. masa', 'isFSDMassLocked'], ['Carga FSD', 'isFSDCharging'], ['Enfriam. FSD', 'isFSDCooldown'], ['Comb. bajo', 'isLowFuel', 1], ['Sobrecalent.', 'isOverHeating', 1],
  ['En peligro', 'isInDanger', 1], ['Interdictado', 'isBeingInterdicted', 1], ['Saltando FSD', 'isFSDJump'], ['SRV luces lar.', 'isSRVHighBeam'], ['Alt. radio medio', 'isAltitudeFromAverageRadius'],
];
const TOGGLES = [['Tren aterr.', 'isLandingGearDown', 'gear'], ['FA off', 'isFlightAssistOff', 'fa'], ['Armamento', 'areHardpointsDeployed', 'hardpoints'], ['Luces', 'areLightsOn', 'lights'], ['Recolector', 'isCargoScoopDeployed', 'scoop'], ['Visión noct.', 'isNightVision', 'nightvision']];
const TOGGLE_ICONS = {
  gear: 'M5 19h14M8 19l2-6h4l2 6M12 13V5',
  fa: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M6 6l12 12',
  hardpoints: 'M4 15l8-8 8 8M8 15v4M16 15v4M12 7v12',
  lights: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  scoop: 'M5 9h14v10H5zM9 9V5h6v4M12 12v4M10 14l2 2 2-2',
  nightvision: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  srv_brake: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M10 16V8h3a2 2 0 0 1 0 4h-3',
  srv_assist: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12v8M12 12l7-2M12 12l-7-2',
  srv_turret: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 2v6M12 16v6M2 12h6M16 12h6',
  srv_lights: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  srv_scoop: 'M5 9h14v10H5zM9 9V5h6v4M12 12v4M10 14l2 2 2-2',
  srv_analysis: 'M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0M16 16l5 5',
};
/** Icono hexagonal de los interruptores (solo se ve en la skin Nave). */
const TOGGLE_SVG = {
  gear: '<path class="s2" d="M1.5 22.5h21"/><path d="M7.5 2.5h9L19 8H5z"/><g class="lg"><path d="M6.5 8L3 21M17.5 8L21 21"/><path d="M1.5 21.2h4M18.5 21.2h4"/></g><g class="dr"><path class="ac" d="M12 10v7"/><path class="ac" d="M9 14.2l3 3 3-3"/></g>',
  fa: '<g class="rot s2"><path d="M4.5 9A8 8 0 0 1 19 7.5M19.5 15A8 8 0 0 1 5 16.5"/><path d="M19 3v4.5h-4.5M5 21v-4.5h4.5"/></g><path d="M12 7l4 10-4-2.4L8 17z"/><path class="ac" d="M3.5 20.5L20.5 3.5" stroke-width="2.2"/>',
  hardpoints: '<g class="rot"><circle cx="12" cy="12" r="7.5"/></g><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/><circle class="ac" cx="12" cy="12" r="1.8"/>',
  lights: '<path d="M9 18h6M10 21.5h4"/><path d="M12 2.5a6.5 6.5 0 0 0-3.6 11.9V18h7.2v-3.6A6.5 6.5 0 0 0 12 2.5z"/><g class="bm s2"><path d="M2 8h2.5M19.5 8H22M4 2.5l2 1.8M20 2.5l-2 1.8"/></g>',
  scoop: '<path d="M3 15v6h18v-6"/><path class="s2" d="M3 15l-1.5-3.5M21 15l1.5-3.5"/><g class="dr"><path class="ac" d="M12 2.5v11"/><path class="ac" d="M7.8 9.5L12 13.7l4.2-4.2"/></g>',
  nightvision: '<path d="M1.5 13S5.5 7 12 7s10.5 6 10.5 6-4 6-10.5 6S1.5 13 1.5 13z"/><circle cx="12" cy="13" r="3"/><path class="ac" d="M19.5 1.5a3.3 3.3 0 1 0 3.2 4.6A4.3 4.3 0 0 1 19.5 1.5z"/><g class="sc"><path class="s2" d="M6.5 13h11"/></g>',
};
const TOGGLE_ALIAS = { srv_lights: 'lights', srv_scoop: 'scoop' };
/** Icono hexagonal de los interruptores (solo se ve en la skin Nave). */
function toggleHex(id) {
  const m = TOGGLE_SVG[TOGGLE_ALIAS[id] || id];
  const d = TOGGLE_ICONS[id];
  const svg = m ? `<svg class="tgi" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${m}</svg>`
    : d ? `<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>` : '';
  return `<span class="hxw"><span class="hxb"></span><span class="hxo"><span class="hxi">${svg}</span></span><span class="bt-art hx-art" aria-hidden="true"><span class="bt-fill"></span>${BT_HEX}</span></span>`;
}
const ACTIONS = [['Disipador de calor', 'heatsink'], ['Modo silencioso', 'silent'], ['Expulsar carga', 'eject'], ['Siguiente sistema', 'nextsys'], ['Solicitar atraque', 'dock']];

const ERRORS = {
  'needs-confirm': 'Hace falta confirmar la acción: púlsala otra vez',
  'game-not-running': 'El juego no está abierto',
  'focus-failed': 'No he podido traer el juego al frente',
  'focus-lost': 'El juego perdió el foco: acción detenida',
  'no-binds': 'No he podido leer tus controles',
  'no-key': 'Esa acción no tiene tecla de teclado en tu preset',
  timeout: 'El ayudante de teclas no responde',
  'helper-exited': 'El ayudante de teclas se ha cerrado; reintenta',
  'plot-busy': 'Ya hay una ruta trazándose; espera a que termine',
};

/** Atributos de un botón de acción según los controles cargados. */
function actAttrs(id) {
  const a = ui.controls && ui.controls.actions && ui.controls.actions[id];
  if (!a) return { dis: 'disabled', key: ui.controls && ui.controls.error ? 'sin leer' : '…', title: ui.controls && ui.controls.error ? `No he podido leer tus controles: ${ui.controls.error}` : 'Cargando controles' };
  if (ui.controls.error) return { dis: 'disabled', key: 'sin leer', title: `No he podido leer tus controles del juego: ${ui.controls.error}` };
  if (!a.available) return { dis: 'disabled', key: 'sin tecla', title: `Tienes que asignar una tecla del teclado dentro del juego para que funcione (Opciones › Controles): ${a.missing.map((m) => (ui.controls.names && ui.controls.names[m]) || m).join(', ')}. Las pendientes están en Ajustes.` };
  const armed = ui.armed && ui.armed.id === id;
  return { dis: '', key: armed ? 'pulsa otra vez' : '', title: a.macro ? `${a.label} (macro de varias teclas)` : `${a.label} · ${a.key}`, cls: `${armed ? ' armed' : ''}${ui.flash && ui.flash.id === id ? (ui.flash.ok ? ' sent' : ' failed') : ''}` };
}

function feedbackLine() {
  const c = ui.controls;
  if (ui.feedback) return `<span class="eb ${ui.feedback.ok ? 'cyan' : 'red'}">${esc(ui.feedback.text)}</span>`;
  if (!c) return '<span class="eb dim">Cargando controles…</span>';
  if (c.error) return `<span class="eb red">${esc(c.error)}</span>`;
  return `<span class="eb dim">Preset ${esc(c.preset)}${c.simulate ? ' · SIMULACIÓN' : ''} · clic para pulsar en el juego</span>`;
}

async function runAction(id) {
  const a = ui.controls && ui.controls.actions[id];
  if (!a || !a.available || !window.edbubble) return;
  if (a.confirm && !(ui.armed && ui.armed.id === id)) {
    ui.armed = { id, until: Date.now() + 3000 };
    setTimeout(() => { if (ui.armed && ui.armed.id === id && Date.now() >= ui.armed.until) { ui.armed = null; render(); } }, 3050);
    render(); return;
  }
  ui.armed = null;
  const res = await window.edbubble.run(id, !!a.confirm);
  const at = Date.now();
  ui.flash = { id, ok: res.ok, at };
  ui.feedback = { ok: res.ok, at, text: res.ok ? `${a.label}: enviado${res.simulated ? ' (simulación)' : ''}` : `${a.label}: ${ERRORS[res.error] || res.error}` };
  setTimeout(() => { if (ui.flash && ui.flash.at === at) { ui.flash = null; render(); } }, 700);
  setTimeout(() => { if (ui.feedback && ui.feedback.at === at) { ui.feedback = null; render(); } }, 4000);
  render();
}

/** Indicadores de estado: con "solo activos" se muestran únicamente los encendidos (cuadros compactos con esquinas cortadas, ver .ind-grid en styles.css). */
function indGrid(items, base) {
  const onlyAct = ui.prefs.onlyActive !== false;
  const chip = (i, st) => `<span class="chip ${i.on ? (i.warn ? 'warnon' : 'on') : ''}"${st ? ` style="${st}"` : ''}><span class="dot ${i.on ? (i.warn ? 'warn' : 'on') : ''}"></span>${i.l}</span>`;
  if (!onlyAct) return `<div class="ind-grid">${items.map((i) => chip(i)).join('')}</div>`;
  const act = items.filter((i) => i.on); const n = act.length;
  if (!n) return '<div class="in" style="display:flex;align-items:center;justify-content:center;min-height:56px;width:100%;box-sizing:border-box"><span class="soft" style="font-size:15px">Sin indicadores activos</span></div>';
  return `<div class="ind-grid">${act.map((i) => chip(i)).join('')}</div>`;
}
function screenVuelo(s, v) {
  const fl = s.status.flags || {};
  const f = v.fuel;
  const docking = s.docking.active;
  // esquema en los tipos con mapa o regla, y en cualquier otro (bases en asteroide…) si esa plataforma está comprobada
  const showDiagram = docking && ((DIAGRAM_TYPES.has(s.docking.stationType) && (s.docking.stationType !== 'AsteroidBase' || !!v.dockPad)) || /dodec/i.test(s.docking.stationType || '') || (v.dockPad && v.dockPad.source === 'comprobada'));
  const inds = indGrid(INDICATORS.map(([l, k, w]) => ({ l, on: !!fl[k], warn: !!w })), 6);
  const toggles = TOGGLES.map(([l, k, id]) => { const a = actAttrs(id); return `<button type="button" class="ctl ${fl[k] ? 'on' : ''}${a.cls || ''}" data-act="${id}" ${a.dis} title="${esc(a.title)}">${toggleHex(id)}<span class="ctl-lb" style="display:flex;align-items:center;gap:8px"><span class="dot ${fl[k] ? 'on' : ''}"></span>${l}</span>${a.key ? `<span class="k">${esc(a.key)}</span>` : ''}</button>`; }).join('');
  const actions = ACTIONS.map(([l, id]) => { const a = actAttrs(id); const hot = id === 'dock' && v.mode.key === 'dockrange' && v.mode.distance != null && !a.dis ? ' armed in-range' : ''; /* a distancia de atraque CONOCIDA (puerto de superficie a <= 7,5 km): amarillo y se mueve (tilt); en estaciones orbitales no se sabe la distancia y no se anima; el retraso negativo sigue el compás aunque se repinte */ return `<button type="button" class="act bt-big${a.cls || ''}${hot}"${hot ? ` style="animation-delay:-${(Date.now() % 1800) / 1000}s"` : ''} data-act="${id}" ${a.dis} title="${esc(a.title)}">${btArt(id)}<span class="bt-lb">${l}</span>${a.key ? `<span class="k">${esc(a.key)}</span>` : ''}</button>`; }).join('');
  const dock = s.docking;
  const dockCard = docking ? `
    <section class="pn card" style="flex:1;min-height:0;align-items:center">
      <div style="display:flex;justify-content:space-between;width:100%"><span class="ti" style="font-size:16px">Atraque concedido</span><span class="eb">${esc(STATION_TYPES[dock.stationType] || dock.stationType || '—')}</span></div>
      <span class="va" style="font-size:20px;align-self:flex-start">${esc(siteName(dock.station) || '—')}</span>
      ${showDiagram ? `${dockingSvg(dock.pad, 430, v.dockPadHour, v.dockPad && v.dockPad.depth)}
        ${v.dockPad && v.dockPad.depth != null ? `<span class="eb amber">${['Junto a la entrada', 'Cerca de la entrada', 'A media profundidad', 'Hacia el fondo', 'Al fondo'][v.dockPad.depth]} · plataforma ${({ S: 'pequeña', M: 'mediana', L: 'grande' })[v.dockPad.size]}</span>` : ''}
        <div style="display:flex;justify-content:space-between;width:430px"><span class="eb" style="color:#ff6b6b">● Luz roja</span><span class="eb dim">Vista al entrar</span><span class="eb" style="color:#3be37a">Luz verde ●</span></div>`
      : dock.stationType !== 'AsteroidBase' ? `${padFlowSvg(dock.pad, 430, PAD_BLUE_TYPES.has(dock.stationType) ? 'blue' : 'amber')}
        <span class="eb amber">Plataforma ${String(Number(dock.pad) || 0).padStart(2, '0')} · busca el holograma naranja</span>`
      : `<div class="empty" style="flex-direction:column;gap:10px"><span class="eb">Plataforma</span><span class="num amber" style="font-size:120px;line-height:1">${String(Number(dock.pad) || 0).padStart(2, '0')}</span><span style="font-size:14px">${dock.stationType === 'AsteroidBase' ? 'Aún no sé dónde está esta plataforma en las bases en asteroide: dime a qué hora la ves al entrar y la añado.' : 'Sin esquema para este tipo de estación.'}</span></div>`}
    </section>` : '';
  const approachCard = hereCard(s);

  const r = v.route;
  const nextLeg = r.legs.length ? (r.legs[0].here ? r.legs[1] : r.legs[0]) : null;
  const tgtName = nextLeg ? nextLeg.system : s.fsdTarget.name;
  const tgtClass = nextLeg ? nextLeg.starClass : s.fsdTarget.starClass;
  const scoopTxt = (c) => { const sc = c == null ? null : /^[KGBFOAM](_|$)/.test(c); return sc == null ? ['Desconocida', 'dim'] : sc ? ['Recogible', 'cyan'] : ['No recogible', 'amber']; };
  const [stxt, scls] = scoopTxt(tgtClass);
  const nextCard = `
    <section class="pn card">
      <div style="display:flex;justify-content:space-between"><span class="ti" style="font-size:16px">Próximo salto</span><span class="eb dim">Ruta completa en Navegación</span></div>
      ${tgtName ? `
      <div style="display:flex;align-items:center;gap:14px">
        <span class="starc ${scls === 'amber' ? 'no' : scls === 'dim' ? 'unk' : ''}" style="width:44px;height:44px;border-radius:22px;font-size:15px">${esc(or(tgtClass, '?')).slice(0, 3)}</span>
        <span style="display:flex;flex-direction:column;min-width:0"><span class="ti nowrap" style="font-size:24px">${esc(tgtName)}</span><span class="eb ${scls}">Combustible ${stxt.toLowerCase()}</span></span>
      </div>
      ${r.legs.length ? `<div style="display:flex;flex-direction:column;gap:2px"><span class="eb amber" style="font-size:11px">${esc(routeProgressText(r))}</span>${routeGraph(r, 516, false)}</div>` : ''}
      ${fuelBlock(s, v)}
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
        ${stat('Distancia', nextLeg && nextLeg.distance != null ? `${nf(nextLeg.distance, 2)} al` : '—')}${stat('Saltos restantes', r.legs.length ? nf(r.jumps) : or(s.fsdTarget.remainingJumps))}${statName('Destino', r.destination || tgtName, 32, 'grid-column:1/-1')}
      </div>${finalStrip(s)}` : `<div class="empty" style="flex-direction:column;gap:6px;padding:18px"><span class="va" style="font-size:18px;color:var(--soft)">Sin objetivo de salto</span><span style="font-size:14px">Fija un sistema o traza una ruta en el mapa galáctico.</span></div>`}
    </section>`;

  return `
  <div style="display:grid;grid-template-columns:minmax(0,1fr) 560px;gap:12px;min-height:0">
   <main style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0">
    <section class="pn hero vuelo-hero" style="grid-template-columns:minmax(0,1fr) 340px">
      <div style="display:flex;flex-direction:column;gap:8px;min-width:0"><span class="eb" style="display:flex;align-items:center;gap:8px"><span class="dot on"></span>Modo de vuelo</span><span class="ti title" style="font-size:${String(v.mode.label).length >= 12 ? 40 : String(v.mode.label).length >= 10 ? 44 : 48}px">${esc(v.mode.label)}</span></div>
      <div class="ship-slot">${RETICLE}${shipRender(s.ship.type)}</div>
      <div class="in accent kv" style="padding:12px 14px">
        <span class="eb" style="font-size:10px">Nave</span><span class="va nowrap" style="font-size:15px">${esc(or(s.ship.name))} · ${esc(shipName(s.ship.type, s.ship.typeLocalised))}</span>
        <span class="eb" style="font-size:10px">Alcance máximo</span><span class="num">${nf(s.ship.maxJumpRange, 2)} al</span>
        <span class="eb" style="font-size:10px">Carga</span><span class="num">${nf(s.cargo.count)} / ${nf(s.ship.cargoCapacity)} t</span>
        <span class="eb" style="font-size:10px">Sistema</span><span class="va nowrap" style="font-size:15px">${esc(clean(s.location.system) || '—')}</span>
      </div>
    </section>
    <section class="pn card vuelo-estado" style="flex:1;min-height:0;justify-content:space-between">
      <div style="display:flex;flex-direction:column;gap:10px">
        <div style="display:flex;justify-content:space-between"><span class="ti" style="font-size:16px">Estado</span><span class="eb dim">${ui.prefs.onlyActive !== false ? 'Solo los indicadores activos' : 'Los 17 indicadores de la página Vuelo'}</span></div>
        ${inds}
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <div style="display:flex;justify-content:space-between"><span class="ti" style="font-size:16px">Interruptores</span>${feedbackLine()}</div>
        <div class="tg-grid" style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px">${toggles}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <span class="ti" style="font-size:16px">Acciones</span>
        <div class="act-grid" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px">${actions}</div>
        ${motivoHtml([...ACTIONS.map((x) => x[1]), ...TOGGLES.map((x) => x[2])], 'fino')}
      </div>
    </section>
    <section class="pn card fuel-pn">
      <div class="fuel-head" style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Combustible</span><span class="num" style="font-size:30px">${nf(f.main, 2)} <span class="soft" style="font-size:18px">/ ${nf(f.cap, 0)} t</span></span></div>
      ${fuelWheel(f)}
      ${seg(f.ratio, f.ratio != null && f.ratio < 0.25 ? 'warn' : 'on').replace('height: 12px', 'height:18px')}
      <div class="fuel-stats" style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px">
        ${stat('Reserva', `${nf(f.reservoir, 2)} t`)}${stat('Último salto', f.lastUsed != null ? `${nf(f.lastUsed, 2)} t` : '—')}${stat('Distancia últ.', f.lastDistance != null ? `${nf(f.lastDistance, 2)} al` : '—')}
        ${stat(f.jumpsAtMax ? 'Saltos a alcance máx.' : 'Saltos con esto', f.jumpsLeft != null ? `≈ ${f.jumpsLeft}` : '—')}${stat('Recogida', f.scooping ? 'Activa' : 'Inactiva', f.scooping ? 'cyan' : 'dim')}${stat('Hasta destino', r.legs.length ? `${r.jumps} saltos` : 'Sin ruta', r.legs.length ? '' : 'dim')}
      </div>
    </section>
   </main>
   <aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0">
     ${arrivedCard(s) || nextCard}
     ${docking ? dockCard : approachCard}
   </aside>
  </div>`;
}

/* ---------- gráfico de saltos de la ruta (SVG) ---------- */
function routeGraph(r, width, big = true) {
  const legs = r.fullLegs || [];
  if (legs.length < 2) return '';
  const H = big ? 74 : 52; const y = big ? 30 : 22; const pad = 14;
  const span = width - pad * 2;
  let acc = 0; const xs = legs.map((l, i) => { if (i) acc += l.distance || 0; return acc; });
  const total = acc || 1;
  const X = (i) => pad + (r.fullDistance ? xs[i] / total : i / (legs.length - 1)) * span;
  const cur = legs.findIndex((l) => l.current);
  const ci = cur < 0 ? 0 : cur;
  const dense = legs.length > 45;
  const col = (l) => (l.scoopable === false ? '#f0a443' : l.scoopable ? '#49c7e8' : '#5d7590');
  const nodes = legs.map((l, i) => {
    const x = X(i).toFixed(1);
    if (i === 0 || i === legs.length - 1 || i === ci || i === ci + 1) return '';
    if (l.done) return dense ? '' : `<circle cx="${x}" cy="${y}" r="2.5" fill="#4d6a52"/>`;
    return dense ? `<line x1="${x}" y1="${y - 5}" x2="${x}" y2="${y + 5}" stroke="${col(l)}" stroke-width="1.5"/>`
      : `<circle cx="${x}" cy="${y}" r="${big ? 4 : 3}" fill="#06101c" stroke="${col(l)}" stroke-width="1.6"/>`;
  }).join('');
  const xe = X(legs.length - 1); const xc = X(ci); const xn = ci + 1 < legs.length ? X(ci + 1) : null;
  const end = legs[legs.length - 1];
  const fs = big ? 12 : 10;
  const nm = (t, n) => esc(String(t || '').length > n ? `${String(t).slice(0, n - 1)}…` : t || '');
  return `<svg width="${width}" height="${H}" viewBox="0 0 ${width} ${H}" style="display:block;overflow:visible">
    <defs><filter id="rg-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <line x1="${pad}" y1="${y}" x2="${xc.toFixed(1)}" y2="${y}" stroke="#4d6a52" stroke-width="4" stroke-linecap="round"/>
    <line x1="${xc.toFixed(1)}" y1="${y}" x2="${xe.toFixed(1)}" y2="${y}" stroke="#2a7fa3" stroke-width="4" stroke-linecap="round"/>
    <line class="rg-todo" x1="${xc.toFixed(1)}" y1="${y}" x2="${xe.toFixed(1)}" y2="${y}" style="animation-delay:${phase(1400)}"/>
    ${nodes}
    <circle cx="${pad}" cy="${y}" r="5" fill="#06101c" stroke="#7d9a6a" stroke-width="2"/>
    ${xn != null && ci + 1 < legs.length - 1 ? `<circle class="rg-next" cx="${xn.toFixed(1)}" cy="${y}" r="${big ? 8 : 6}" style="animation-delay:${phase(1600)}" fill="#06101c" stroke="${col(legs[ci + 1])}" stroke-width="2.5" filter="url(#rg-glow)"/><circle cx="${xn.toFixed(1)}" cy="${y}" r="2.5" fill="${col(legs[ci + 1])}"/>` : ''}
    <circle cx="${xe.toFixed(1)}" cy="${y}" r="${big ? 9 : 7}" fill="#06101c" stroke="${col(end)}" stroke-width="2"/><circle cx="${xe.toFixed(1)}" cy="${y}" r="${big ? 4 : 3}" fill="${col(end)}"/>
    <g filter="url(#rg-glow)"><circle cx="${xc.toFixed(1)}" cy="${y}" r="${big ? 7 : 5.5}" fill="#f0a443"/></g>
    <path class="rg-ship" d="M${(xc - 5).toFixed(1)} ${y - (big ? 15 : 12)}l5 6l5 -6z" fill="#f0a443" style="animation-delay:${phase(1200)}"/>
    <text x="${pad - 4}" y="${H - 4}" font-family="Share Tech Mono" font-size="${fs}" fill="#7f9bb8">${big ? nm(legs[0].system, 26) : 'origen'}</text>
    <text x="${(xe + 4).toFixed(1)}" y="${H - 4}" text-anchor="end" font-family="Share Tech Mono" font-size="${fs}" fill="#cfe3f5">${big ? nm(end.system, 26) + ' · ' : ''}${nf(r.fullDistance, 1)} al</text>
  </svg>`;
}

/** Línea de texto del progreso: "Salto 2 de 19 · quedan 560 al". */
function routeProgressText(r) {
  const next = Math.min(r.totalJumps, r.doneJumps + 1);
  const left = Math.max(0, r.fullDistance - r.doneDistance);
  return r.doneJumps >= r.totalJumps ? t('Destino alcanzado') : t('Salto {a} de {b} · quedan {d} al', { a: next, b: r.totalJumps, d: nf(left, 1) });
}
