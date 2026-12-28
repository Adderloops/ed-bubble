'use strict';

/* ---------- combustible de la ruta (sin recolector) ---------- */
/** Estación para repostar más lejana dentro de lo que alcanzas. */
function bestFuelStop(s, p) {
  const route = s.route || [];
  for (let i = Math.min(p.reachable, route.length - 1); i >= 0; i -= 1) {
    const st = ui.fuelStops[route[i].system];
    if (st) return { system: route[i].system, index: i, ...st };
  }
  const pending = route.slice(0, p.reachable + 1).some((x) => ui.fuelStops[x.system] === undefined);
  return pending ? 'buscando' : null;
}

function fuelBlock(s, v) {
  const p = v.fuelPlan;
  if (!p) {
    if (s.ship.hasFuelScoop === false && s.route.length > 1) return '<span class="eb dim" style="font-size:10px">Combustible: haz un par de saltos con esta nave para calcular su consumo.</span>';
    return '';
  }
  if (p.ok) return `<span class="eb cyan" style="font-size:11px">Sin recolector · combustible suficiente para la ruta (sobran ${nf(p.spare, 1)} t)</span>`;
  const stop = bestFuelStop(s, p);
  const where = stop === 'buscando' ? '<span class="soft">Buscando estaciones con repostaje en la ruta…</span>'
    : stop ? `Reposta en <b>${esc(siteName(stop.name))}</b> · ${esc(stop.system)} · ${nf(stop.ls, 0)} ls${stop.index === 0 ? ' (aquí)' : ` (salto ${stop.index})`}`
    : '<span class="red">Ninguna estación con repostaje en los sistemas a los que llegas: cambia la ruta.</span>';
  const danger = p.jumpsOk <= 1;
  return `<div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:4px;border-color:${danger ? 'var(--red,#ff4b4b)' : '#8a7a1e'}">
      <span class="eb ${danger ? 'red' : 'yellow'}">Sin recolector · no llegas al destino</span>
      <span style="font-size:15px">Combustible para <b>${p.jumpsOk} de ${p.jumpsLeft}</b> saltos (hasta ${esc(p.reachableSystem || '—')}). La ruta pide ≈ ${nf(p.need, 1)} t y tienes ${nf(p.have, 1)} t${p.fitsFullTank === false ? `; no cabe ni con el depósito lleno (${nf(p.capacity, 0)} t)` : ''}.</span>
      <span style="font-size:15px">${where}</span>
    </div>`;
}

/* ---------- coordenadas en planeta y brújula ---------- */
const fmtDist = (m) => (m == null ? '—' : m < 1000 ? `${nf(m, 0)} m` : m < 100000 ? `${nf(m / 1000, 1)} km` : `${nf(m / 1000, 0)} km`);

/** Gravedad (g) del cuerpo: a pie la da Status.json; si no, el escaneo del Journal o Spansh. */
function bodyGravity(s) {
  if (s.status.gravity != null) return Number(s.status.gravity);
  const n = s.status.bodyName || (s.location.approach && s.location.approach.body);
  if (!n) return null;
  const sc = s.bodies && s.bodies[n];
  if (sc && sc.gravity != null) return sc.gravity;
  const sp = ui.bodyInfo[n];
  return sp && sp.gravity != null ? sp.gravity : null;
}
const fmtGravity = (s) => { const g = bodyGravity(s); return g == null ? '—' : `${nf(g, g < 1 ? 2 : 1)} g`; };

function coordControls(s, inputOnly) {
  const t = inputOnly ? null : s.surfaceTarget;
  const msg = ui.coordMsg && Date.now() - ui.coordMsg.at < 5000 ? `<span class="eb ${ui.coordMsg.ok ? 'cyan' : 'red'}">${esc(ui.coordMsg.text)}</span>` : '';
  if (t) {
    const other = t.body && s.status.bodyName && t.body !== s.status.bodyName;
    return `<div class="in" style="padding:10px 12px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;border-color:#5a4524">
        <span style="display:flex;flex-direction:column;min-width:0"><span class="num amber" style="font-size:18px">${nf(t.lat, 4)} · ${nf(t.lon, 4)}</span><span class="eb nowrap" style="font-size:10px">${t.body ? esc(clean(t.body)) : 'Cuerpo sin indicar'}${other ? ' · <span class="red">estás en otro cuerpo</span>' : ''}</span></span>
        <span style="display:flex;gap:6px"><button type="button" class="nav-btn" style="width:120px" data-coord="pasteset" title="Fija como destino las coordenadas que tengas copiadas">Pegar nuevas</button><button type="button" class="nav-btn" style="width:96px" data-coord="clear">Quitar</button></span>
      </div>${msg}`;
  }
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 96px 96px;gap:8px">
      <input id="coord-input" class="search" type="text" spellcheck="false" autocomplete="off" placeholder="Lat, Long  (ej. 12.345, -67.89)" value="${esc(ui.coordText)}">
      <button type="button" class="nav-btn" data-coord="paste">Pegar</button>
      <button type="button" class="nav-btn" data-coord="set" style="color:#1a1402;background:var(--amber);border-color:var(--amber)">Fijar</button>
    </div>${msg}`;
}

function compassSvg(nav, size) {
  const C = 160; const hd = nav.heading || 0;
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const a = i * 5; const major = a % 30 === 0; const mid = a % 10 === 0;
    const len = major ? 18 : mid ? 10 : 5;
    return `<line x1="${C}" y1="${C - 132}" x2="${C}" y2="${C - 132 + len}" stroke="${major ? '#9fc2e0' : mid ? '#3d6488' : '#25405e'}" stroke-width="${major ? 2.2 : 1.2}" transform="rotate(${a} ${C} ${C})"/>`;
  }).join('');
  const label = (txt, a, col) => `<text x="${C}" y="${C - 98}" text-anchor="middle" dominant-baseline="middle" font-family="Rajdhani" font-weight="700" font-size="17" fill="${col}" transform="rotate(${a} ${C} ${C}) rotate(${-a + hd} ${C} ${C - 98})">${txt}</text>`;
  const arc = (r, a1, a2) => {
    const p = (a) => [C + r * Math.sin((a * Math.PI) / 180), C - r * Math.cos((a * Math.PI) / 180)];
    const [x1, y1] = p(a1); const [x2, y2] = p(a2);
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };
  const rel = nav.relative; const on = rel != null && Math.abs(rel) <= 8;
  const col = on ? '#49c7e8' : '#f0a443';
  return `<svg viewBox="0 0 320 320" width="${size}" height="${size}" style="display:block;flex:none;overflow:visible">
    <defs>
      <filter id="cglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <linearGradient id="cswp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--cyan,#39d5ff)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--cyan,#39d5ff)" stop-opacity=".28"/></linearGradient>
      <radialGradient id="cbg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#0c2038"/><stop offset="1" stop-color="#050d18"/></radialGradient>
    </defs>
    <!-- arcos decorativos exteriores -->
    <path d="${arc(152, 232, 292)}" fill="none" stroke="#2b5379" stroke-width="3"/>
    <path d="${arc(152, 52, 112)}" fill="none" stroke="#2b5379" stroke-width="3"/>
    <path d="${arc(152, 250, 268)}" fill="none" stroke="#49c7e8" stroke-width="3" opacity=".8" filter="url(#cglow)"/>
    <path d="${arc(152, 70, 88)}" fill="none" stroke="#49c7e8" stroke-width="3" opacity=".8" filter="url(#cglow)"/>
    <circle class="nv-only cmp-spin" cx="${C}" cy="${C}" r="157" style="animation-delay:${phase(60000)}"/>
    <circle cx="${C}" cy="${C}" r="142" fill="url(#cbg)" stroke="#1f3a5a"/>
    <g class="nv-only cmp-sweep" style="animation-delay:${phase(7000)}"><path d="M${C} ${C} L${C} ${C - 130} A130 130 0 0 1 ${(C + 130 * Math.sin(Math.PI / 6)).toFixed(1)} ${(C - 130 * Math.cos(Math.PI / 6)).toFixed(1)} Z" fill="url(#cswp)"/><line x1="${C}" y1="${C}" x2="${C}" y2="${C - 130}" style="stroke:var(--nv-hi,#8fe8ff)" stroke-width="1.2"/></g>
    <circle cx="${C}" cy="${C}" r="134" fill="none" stroke="#49c7e8" stroke-width="1.6" opacity=".55" filter="url(#cglow)"/>
    <!-- mira fija -->
    <line x1="${C - 128}" y1="${C}" x2="${C + 128}" y2="${C}" stroke="#1f4a6e" stroke-width="1"/>
    <line x1="${C}" y1="${C - 128}" x2="${C}" y2="${C + 128}" stroke="#1f4a6e" stroke-width="1"/>
    <circle cx="${C}" cy="${C}" r="92" fill="none" stroke="#1f4a6e" stroke-width="1"/>
    <circle cx="${C}" cy="${C}" r="58" fill="none" stroke="#2b5379" stroke-width="1.2"/>
    <!-- anillo que gira con el rumbo -->
    <g transform="rotate(${-hd} ${C} ${C})">
      ${ticks}
      ${label('N', 0, '#ff6b6b')}${label('E', 90, '#cfe3f5')}${label('S', 180, '#cfe3f5')}${label('O', 270, '#cfe3f5')}
      <g transform="rotate(${nav.bearing} ${C} ${C})"><path d="M${C} ${C - 146} l10 14 l-10 14 l-10 -14 z" fill="#f0a443" filter="url(#cglow)"/></g>
    </g>
    <!-- tu rumbo -->
    <path d="M${C} ${C - 160} l11 18 h-22 z" fill="#cfe3f5" filter="url(#cglow)"/>
    ${rel != null ? `<g transform="rotate(${rel} ${C} ${C})" filter="url(#cglow)"><path d="M${C} ${C - 62} l26 36 h-15 v52 h-22 v-52 h-15 z" fill="${col}"/></g>` : ''}
  </svg>`;
}


/** Brújula Scify («Escaneo cuántico»): solo para las skins de la familia Nave/Scify. Los bucles usan phase() para no reiniciarse en cada render. */
function compassSvgScify(nav, size) {
  const C = 160; const hd = nav.heading || 0;
  const rel = nav.relative; const on = rel != null && Math.abs(rel) <= 8;
  const nd = on ? 'var(--cyan)' : '#f0a443';
  const ph = (ms, off) => `animation-delay:-${(((Date.now() % ms) / 1000) + (off || 0)).toFixed(2)}s`;
  const arc = (r, a1, a2) => {
    const p = (a) => [C + r * Math.sin((a * Math.PI) / 180), C - r * Math.cos((a * Math.PI) / 180)];
    const [x1, y1] = p(a1); const [x2, y2] = p(a2);
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };
  const wedge = (r, deg) => `M${C} ${C} L${C} ${C - r} A${r} ${r} 0 0 1 ${(C + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)} ${(C - r * Math.cos((deg * Math.PI) / 180)).toFixed(1)} Z`;
  const wavy = (r, k, amp) => {
    let d = '';
    for (let i = 0; i <= 360; i += 3) { const a = (i * Math.PI) / 180; const rr = r + amp * Math.sin(k * a); d += `${i ? 'L' : 'M'}${(C + rr * Math.sin(a)).toFixed(1)} ${(C - rr * Math.cos(a)).toFixed(1)}`; }
    return d + 'Z';
  };
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const a = i * 5; const major = a % 30 === 0; const mid = a % 10 === 0;
    const len = major ? 16 : mid ? 9 : 4;
    return `<line x1="${C}" y1="${C - 126}" x2="${C}" y2="${C - 126 + len}" stroke="${major ? '#9fc2e0' : mid ? '#3d6488' : '#25405e'}" stroke-width="${major ? 2.2 : 1.2}" transform="rotate(${a} ${C} ${C})"/>`;
  }).join('');
  const label = (txt, a, col) => `<text x="${C}" y="${C - 96}" text-anchor="middle" dominant-baseline="middle" font-family="Rajdhani" font-weight="700" font-size="17" fill="${col}" transform="rotate(${a} ${C} ${C}) rotate(${-a + hd} ${C} ${C - 96})">${txt}</text>`;
  // segmentos exteriores: más cuanto más cerca del destino (a 50 m o menos, todos)
  const dist = nav.distance;
  const nseg = dist == null ? 0 : dist <= 50 ? 12 : Math.max(1, Math.min(12, Math.round(12 * (1 - (Math.log10(dist) - 1.7) / 3.6))));
  const segs = Array.from({ length: 12 }, (_, k) => `<path d="${arc(156, k * 30 + 4, k * 30 + 26)}" fill="none" stroke="var(--cyan)" stroke-width="5" opacity="${k < nseg ? 0.95 : 0.22}"/>`).join('');
  // señal: barras a los lados, más cuanto mejor alineado
  const lit = rel == null ? 0 : Math.round(5 * (1 - Math.abs(rel) / 180) + 0.4);
  const sigCol = lit >= 4 ? 'var(--cyan)' : lit >= 2 ? '#f0a443' : '#ff6b6b';
  const bars = Array.from({ length: 5 }, (_, i) => `<rect x="0" y="${-10 - i * 7}" width="${10 + i * 4}" height="4" fill="${sigCol}" opacity="${i < lit ? 1 : 0.2}"/>`).join('');
  const chev = (k) => `<path class="cq-chev" style="${ph(1600, k * 0.533)}" d="M${C - 9} ${C + 22} l9 -8 l9 8"/>`;
  return `<svg viewBox="0 0 320 320" width="${size}" height="${size}" style="display:block;flex:none;overflow:visible">
    <defs>
      <filter id="qglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <radialGradient id="qbg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#0c2038"/><stop offset="1" stop-color="#050d18"/></radialGradient>
      <linearGradient id="qswp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--cyan)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--cyan)" stop-opacity=".32"/></linearGradient>
    </defs>
    <g class="cq-o cq-sp60" style="${ph(60000)}" opacity=".9">${segs}</g>
    <g class="cq-o cq-sp30r" style="${ph(30000)}"><path d="${arc(148, 20, 110)}" fill="none" style="stroke:var(--cq2)" stroke-width="3" opacity=".8" filter="url(#qglow)"/><path d="${arc(148, 200, 290)}" fill="none" style="stroke:var(--cq2)" stroke-width="3" opacity=".8" filter="url(#qglow)"/></g>
    <circle cx="${C}" cy="${C}" r="140" fill="url(#qbg)" stroke="#1f3a5a"/>
    <g class="cq-o cq-sp14r" style="${ph(14000)}"><circle cx="${C}" cy="${C}" r="128" fill="none" stroke="var(--cyan)" stroke-width="1.4" stroke-dasharray="14 5 2 5" opacity=".8"/></g>
    <g class="cq-o cq-sp9" style="${ph(9000)}"><circle cx="${C}" cy="${C}" r="104" fill="none" style="stroke:var(--cq2)" stroke-width="1.2" stroke-dasharray="30 8" opacity=".8"/></g>
    <g style="mix-blend-mode:screen" filter="url(#qglow)"><g class="cq-o cq-sp20" style="${ph(20000)}"><path d="${wavy(118, 12, 4)}" fill="none" stroke="var(--cyan)" stroke-width="1.6" opacity=".85"/></g><g class="cq-o cq-sp14r" style="${ph(14000)}"><path d="${wavy(118, 9, 4)}" fill="none" style="stroke:var(--cq2)" stroke-width="1.6" opacity=".9"/></g></g>
    <g class="cq-o cq-sweep" style="${ph(4000)}"><path d="${wedge(136, 60)}" fill="url(#qswp)"/></g>
    <circle class="cq-ping" style="${ph(4000)}" cx="${C}" cy="${C}" r="30" fill="none" stroke-width="2" filter="url(#qglow)"/>
    <circle cx="${C}" cy="${C}" r="70" fill="none" stroke="#2b5379" stroke-width="1"/>
    <g transform="rotate(${-hd} ${C} ${C})">
      ${ticks}${label('N', 0, '#ff6b6b')}${label('E', 90, '#cfe3f5')}${label('S', 180, '#cfe3f5')}${label('O', 270, '#cfe3f5')}
      <g transform="rotate(${nav.bearing} ${C} ${C})" filter="url(#qglow)">
        <path d="M${C - 18} ${C - 152} h36 l-7 10 h-22 z" fill="#f0a443"/>
        <path d="M${C - 10} ${C - 140} h20 l-10 17 z" fill="#f0a443" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
        <circle cx="${C}" cy="${C - 129}" r="2.4" fill="#fff"/>
        <path d="M${C - 32} ${C - 146} h-7 v13 M${C + 32} ${C - 146} h7 v13" fill="none" stroke="#f0a443" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path class="cq-pulse" style="${ph(2200)}" d="M${C - 24} ${C - 156} h48" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>
        <line x1="${C}" y1="${C - 120}" x2="${C}" y2="${C - 100}" stroke="#f0a443" stroke-width="1.2" stroke-dasharray="2 3" opacity=".8"/>
      </g>
    </g>
    <path d="M${C} ${C - 132} l-9 -14 h18 z" fill="#cfe3f5" filter="url(#qglow)"/>
    ${rel != null ? `<g class="cq-pulse" style="${ph(2200)}"><g transform="rotate(${rel} ${C} ${C})"><g filter="url(#qglow)" style="color:${nd}">
      <line x1="${C}" y1="${C - 152}" x2="${C}" y2="${C - 76}" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 5" opacity=".7"/>
      <path d="M${C} ${C - 74} L${C + 25} ${C - 20} L${C + 12} ${C - 14} L${C + 14} ${C + 36} L${C} ${C + 24} L${C - 14} ${C + 36} L${C - 12} ${C - 14} L${C - 25} ${C - 20} Z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
      <path d="M${C} ${C - 74} L${C + 25} ${C - 20} L${C + 12} ${C - 14} L${C + 14} ${C + 36} L${C} ${C + 24} Z" fill="currentColor" fill-opacity=".6"/>
      <path d="M${C} ${C - 74} L${C - 25} ${C - 20} L${C - 12} ${C - 14} L${C - 14} ${C + 36} L${C} ${C + 24} Z" fill="currentColor" fill-opacity=".32"/>
      <path d="M${C - 36} ${C - 4} l-9 11 v18 l9 -9 z M${C + 36} ${C - 4} l9 11 v18 l-9 -9 z" fill="currentColor" fill-opacity=".75"/>
      <line x1="${C}" y1="${C - 64}" x2="${C}" y2="${C + 16}" stroke="#fff" stroke-opacity=".85" stroke-width="1.4"/>
      <path d="M${C} ${C - 74} l6 16 h-12 z" fill="#fff" fill-opacity=".92"/>
      <g fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${chev(0)}${chev(1)}${chev(2)}</g>
      <circle cx="${C}" cy="${C}" r="8" fill="#08121f" stroke="currentColor" stroke-width="2"/><circle cx="${C}" cy="${C}" r="3" fill="currentColor"/>
    </g></g></g>` : ''}
    <g transform="translate(-20,${C + 10})">${bars}</g><g transform="translate(${C * 2 + 20},${C + 10}) scale(-1,1)">${bars}</g>
  </svg>`;
}


/* ---------- Fondo de la brújula: el planeta en el que estás (skin Nave) ----------
 * Se dibuja en un canvas propio que sobrevive a cada repintado (se vuelve a meter en .orb-bg).
 * Textura procedural por tipo de planeta (rocoso, hielo, agua, tipo Tierra, gigante gaseoso, caliente),
 * con la semilla del nombre del cuerpo para que cada uno sea siempre igual, y un horizonte curvo que gira despacio.
 */
/* Paletas por clase de planeta [oscuro, medio, claro], sacadas de los renders del juego de la guía visual de
 * exploración (CMDR Fru, actualizada por CMDR Angr): solo los colores, no las imágenes. */
const PLANET_PAL = {"gg_ammonia":[["#422211","#62371e","#9e6e59"],["#432812","#5a361a","#a68f7e"],["#494026","#635634","#837146"],["#4e3a23","#694e2f","#926d3f"],["#2a2313","#35301d","#4d462d"],["#5e4f2f","#7e6c42","#aba79a"],["#7b4c2c","#9f683f","#b1794c"]],"gg_water":[["#41301c","#756851","#b5afa2"],["#382213","#5a3f2a","#a1816c"],["#4a3a33","#695653","#927f81"],["#391f0f","#462614","#542f1a"],["#361d0c","#432612","#573520"],["#745238","#9c7250","#c7a68b"],["#371e13","#4a382f","#90898c"],["#2f221e","#3f312b","#8b7c82"],["#3b281d","#645449","#97877f"]],"gg1":[["#6f4e2f","#906942","#b3895c"],["#724e2c","#91683f","#a67c50"],["#4b2d1b","#6b452c","#8e6241"],["#7e4f3c","#a66f58","#c89073"],["#433131","#896c57","#bf9e7e"],["#4e3a2b","#684f3c","#a59a93"],["#3d1f46","#502a5d","#60336b"],["#563634","#8e5e51","#b08071"],["#1d143e","#241950","#766989"],["#241541","#372257","#4f346e"],["#81674c","#a38665","#baada1"],["#463e39","#5c524c","#887e79"],["#2a2041","#342852","#433663"],["#693b4e","#864e67","#985c75"],["#4a2a43","#6a3e60","#b37a8a"],["#24193d","#2f2258","#6b6083"],["#3d2c31","#644c46","#a6846b"],["#664e3f","#96775a","#bea28b"],["#3e324c","#524466","#9d898b"],["#4f4254","#62536a","#6e5e73"],["#6c5641","#a08363","#b9ab9c"],["#4e4039","#8f7c7a","#c9bbbb"],["#573921","#765130","#b5987d"]],"gg2":[["#665a53","#867770","#a09087"],["#8c7b6e","#b3a193","#cbbaab"],["#666772","#8c8e9a","#a3a4af"],["#867c7e","#a89d9f","#c3b8ba"],["#5d524f","#837570","#b2a5a2"],["#7a6e79","#9b8f9b","#b2a6b2"],["#757784","#9395a3","#a7a9b6"],["#71727d","#9597a3","#aaabb7"]],"gg3":[["#13143b","#1b1d54","#8a809f"],["#281f1d","#3b2c27","#856c63"],["#231f21","#2c282c","#a5918b"],["#17152e","#765654","#b68576"],["#25171e","#2c1c23","#998799"],["#472834","#634657","#877189"],["#202333","#3d3e4c","#9b9ba7"],["#1d1d2d","#25243d","#2b2b4e"],["#141743","#171c52","#202666"],["#111737","#151c47","#4f547f"]],"gg4":[["#443737","#9d9a9e","#b3b2b6"],["#320f15","#391319","#ad92a9"],["#2b1319","#452a30","#9a727c"],["#271718","#291819","#2e1e1f"],["#221820","#2e272e","#92848d"],["#342420","#54423c","#9b8b81"],["#311114","#371619","#9d7f82"]],"gg5":[["#57494b","#736265","#9e888e"],["#5c4d4f","#786669","#ad9cab"],["#4e4143","#6f5e61","#a596a4"],["#4b3e41","#736265","#ad9ead"],["#5a4b4d","#786568","#ac9bab"]],"gg_watergiant":[["#36261b","#453326","#543d31"],["#17102f","#151236","#252251"]],"gg_helium":[["#a2826d","#c1a28b","#d3b59e"],["#391d0e","#442211","#512a17"],["#171936","#1c1f40","#272845"],["#74543a","#916c4e","#b8926c"],["#4b2e1b","#5e3e26","#906e51"],["#4a3420","#674f35","#ada099"],["#5d402b","#785439","#9f7a59"]],"hmc":[["#2a2323","#3f3331","#51423f"],["#444843","#4d4d47","#5a5952"],["#372e2c","#463a39","#574c4b"],["#5e5249","#8b614e","#9c705e"],["#33343e","#46444a","#79767c"],["#463831","#62534e","#9d9090"],["#a88964","#cdb089","#e0d0c1"],["#633b20","#875633","#bb916d"],["#433227","#5c4233","#7c6152"],["#7a4c51","#9b6062","#9f7e96"],["#403c4e","#62596e","#8c839b"],["#674f33","#8b6c42","#9e7f59"],["#9a7850","#c7a671","#debf87"],["#474a43","#555449","#616055"],["#3a3b38","#504a47","#6c6562"],["#5d3215","#74411b","#7f4922"],["#3e4159","#4e4e66","#5e5c74"],["#525a5b","#676c6f","#72777a"],["#745230","#9f7546","#b88e58"],["#62516a","#7f627c","#896c87"],["#574846","#654f4c","#6c5855"],["#424243","#484749","#525051"],["#43424b","#acaeb7","#fbfcfd"],["#241e1a","#2c241f","#332c26"],["#583426","#9d664b","#cf9f82"],["#5c402f","#997053","#c89f7f"],["#6b4a2c","#ab7f52","#d0a87e"],["#4e372d","#966a55","#ca9f87"],["#562e27","#a35e4d","#d89e8f"],["#583028","#a7614f","#d99f91"],["#855e38","#b2885c","#d1ab81"],["#755139","#a77c5f","#cba382"],["#372821","#644837","#857978"],["#774631","#b1795c","#d3a385"],["#3b231a","#684031","#91919c"],["#734d3b","#a77a62","#cea48b"],["#8c4b3b","#bc7765","#dda497"],["#32241e","#574035","#767172"],["#894738","#ba7361","#dca395"],["#392523","#5b3832","#675d5e"]],"water":[["#1d2a42","#2a3a58","#384766"],["#131d2d","#1d2738","#cdced4"],["#414959","#5f677c","#a7a6b2"],["#26314f","#33426b","#4b5984"],["#333e4a","#394554","#434e5e"],["#313840","#404952","#5a626a"],["#2c394d","#42526b","#6e7e97"],["#4f4a51","#5c5961","#858182"],["#303662","#353b6a","#3d4173"],["#212631","#313845","#464855"]],"metalrich":[["#542e24","#9f5e45","#cb957b"],["#4d382c","#957059","#caa389"],["#292c38","#737784","#f1f5fc"],["#3c312a","#63554a","#908177"],["#3b1513","#5d1f1d","#914e4c"],["#79412d","#b16e53","#d0987d"],["#6d4d39","#a98066","#cea78d"],["#312722","#5b3f2e","#82848b"],["#2e201f","#57352a","#8a8990"],["#1c1b25","#1f1f2a","#22222e"]],"earth":[["#2b3f4c","#364957","#6e7986"],["#294253","#395063","#6c7e90"],["#46656d","#52707b","#5e7d89"],["#2b3b40","#3f494b","#6e7173"],["#233c52","#314961","#77889d"]],"ammonia":[["#3f3131","#504043","#74656c"],["#533927","#674c3a","#967d6e"],["#4d3527","#5f483c","#8e786f"]],"icy":[["#988e85","#b3a9a0","#c2b8ae"],["#736057","#887366","#958072"],["#806668","#a68588","#b89596"],["#845263","#a36c83","#b07991"],["#855469","#b6809a","#ca92ad"],["#86576c","#b77f99","#ca92ad"]],"rocky":[["#575d73","#767891","#8889a2"],["#ab9383","#ceb9a8","#dcc9b8"],["#58575b","#818186","#b1afb8"],["#904d17","#c9842f","#e7b566"],["#322829","#774922","#9a989d"]]};
function planetPalette(cls, name) {
  const k = String(cls || '').toLowerCase();
  const key = /water based life/.test(k) ? 'gg_water' : /ammonia based life/.test(k) ? 'gg_ammonia' : /class v\b/.test(k) ? 'gg5' : /class iv/.test(k) ? 'gg4'
    : /class iii/.test(k) ? 'gg3' : /class ii\b/.test(k) ? 'gg2' : /class i\b/.test(k) ? 'gg1' : /water giant/.test(k) ? 'gg_watergiant' : /helium/.test(k) ? 'gg_helium'
      : /gas giant/.test(k) ? 'gg1' : /water world/.test(k) ? 'water' : /earth/.test(k) ? 'earth' : /ammonia/.test(k) ? 'ammonia' : /icy|ice/.test(k) ? 'icy'
        : /high metal/.test(k) ? 'hmc' : /metal.rich/.test(k) ? 'metalrich' : /rocky/.test(k) ? 'rocky' : null;
  const list = key && PLANET_PAL[key];
  if (!list || !list.length) return null;
  return list[planetSeed(name || cls) % list.length];
}
const planetBg = { canvas: null, key: null, tex: null, map: null, w: 0, h: 0, t0: performance.now(), raf: 0, last: 0 };
function planetSeed(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function planetNoise(seed) {
  // ruido de valor 2D en una rejilla que se repite en horizontal (para que la textura cierre al dar la vuelta)
  const N = 64; const g = new Float32Array(N * N); let x = seed || 1;
  for (let i = 0; i < g.length; i += 1) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; g[i] = ((x >>> 0) % 10000) / 10000; }
  const sm = (t) => t * t * (3 - 2 * t);
  const at = (i, j) => g[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
  const v = (u, w, f) => { const X = u * f; const Y = w * f; const i = Math.floor(X); const j = Math.floor(Y); const fx = sm(X - i); const fy = sm(Y - j);
    const p = Math.round(f); const a = at(i % p, j); const b = at((i + 1) % p, j); const c = at(i % p, j + 1); const d = at((i + 1) % p, j + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  return (u, w, oct = 5) => { let s = 0; let amp = 0.5; let f = 4; for (let o = 0; o < oct; o += 1) { s += amp * v(u, w, f); amp *= 0.5; f *= 2; } return s; };
}
/** Color del acento de la skin (variable CSS del <body>) como [r,g,b]; se recalcula solo al cambiar de skin o de tinte. */
const skinToneCache = {};
function skinTone(v, fallback) {
  const key = `${document.body.dataset.skin || ''}/${document.body.dataset.tint || ''}${v}`;
  if (!skinToneCache[key]) { const c = getComputedStyle(document.body).getPropertyValue(v).trim(); skinToneCache[key] = hexRgb(/^#[0-9a-f]{6}$/i.test(c) ? c : fallback); }
  return skinToneCache[key];
}
function hexRgb(h) { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mixRgb(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function planetTexture(P) {
  const W = 512; const H = 256; const tex = new Uint8ClampedArray(W * H * 3);
  const seed = planetSeed(P.key); const n = planetNoise(seed); const n2 = planetNoise(seed ^ 0x9e3779b9);
  const base = hexRgb(P.col);
  const dark = P.pal ? hexRgb(P.pal[0]) : mixRgb(base, [0, 0, 0], 0.55); const light = P.pal ? hexRgb(P.pal[2]) : mixRgb(base, [255, 255, 255], 0.35);
  const kinds = String(P.kind);
  // cráteres para los rocosos y helados
  const craters = [];
  if (/rock|ice/.test(kinds)) { let x = seed; for (let i = 0; i < 90; i += 1) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; const u = (x % 1000) / 1000; x = (Math.imul(x, 1664525) + 1013904223) >>> 0; const w = 0.12 + ((x % 1000) / 1000) * 0.76; x = (Math.imul(x, 1664525) + 1013904223) >>> 0; craters.push([u, w, 0.006 + ((x % 1000) / 1000) ** 3 * 0.05]); } }
  for (let y = 0; y < H; y += 1) {
    const w = y / H;
    for (let xx = 0; xx < W; xx += 1) {
      const u = xx / W; let c;
      if (/gas/.test(kinds)) {
        const band = Math.sin((w * 18 + n(u, w, 3) * 2.2) * Math.PI) * 0.5 + 0.5;
        const swirl = n2(u * 2, w, 4);
        c = mixRgb(mixRgb(dark, light, band), base, 0.35 + swirl * 0.3);
      } else if (/earth/.test(kinds)) {
        const h = n(u, w, 6);
        c = h > 0.52 ? mixRgb([58, 110, 52], [150, 130, 90], Math.min(1, (h - 0.52) * 5)) : mixRgb(mixRgb(dark, [18, 50, 110], 0.4), mixRgb(base, [40, 100, 170], 0.4), h / 0.52);
        if (w < 0.08 || w > 0.92) c = mixRgb(c, [235, 242, 248], 0.85);
        const cl = n2(u * 2, w * 2, 5); if (cl > 0.55) c = mixRgb(c, [245, 248, 252], Math.min(0.85, (cl - 0.55) * 4));
      } else if (/water/.test(kinds)) {
        const h = n(u, w, 5); c = mixRgb(dark, light, h);
        const cl = n2(u * 2 + w, w * 3, 5); if (cl > 0.5) c = mixRgb(c, [240, 245, 250], Math.min(0.8, (cl - 0.5) * 3));
      } else if (/ice/.test(kinds)) {
        const h = n(u, w, 6); const ridge = 1 - Math.abs(n2(u, w, 5) * 2 - 1);
        c = mixRgb(mixRgb(dark, light, h), [255, 255, 255], 0.25); if (ridge > 0.86) c = mixRgb(c, [90, 130, 160], (ridge - 0.86) * 4);
      } else {
        const h = n(u, w, 6); c = mixRgb(dark, light, Math.min(1, h * 1.15));
        const m = n2(u * 3, w * 3, 3); if (m > 0.62) c = mixRgb(c, dark, 0.4);
      }
      for (const [cu, cw, r] of craters) {
        let du = Math.abs(u - cu); if (du > 0.5) du = 1 - du; du *= 2; const dw = w - cw; const d = Math.sqrt(du * du + dw * dw) / r;
        if (d < 1.15) c = d < 0.85 ? mixRgb(c, dark, 0.35) : mixRgb(c, light, 0.45);
      }
      const i = (y * W + xx) * 3; tex[i] = c[0]; tex[i + 1] = c[1]; tex[i + 2] = c[2];
    }
  }
  return { data: tex, W, H };
}
function planetMap(w, h) {
  // horizonte: un planeta grande cuyo borde queda al 42 % de la altura (detrás de la brújula), inclinado para ver su cara
  const R = w * 0.95; const cx = w * 0.5; const cy = h * 0.42 + R; const tilt = -0.75;
  const ct = Math.cos(tilt); const st = Math.sin(tilt);
  const L = [-0.45, -0.55, 0.7]; const ln = Math.hypot(...L); L[0] /= ln; L[1] /= ln; L[2] /= ln;
  const m = { lon: new Float32Array(w * h), lat: new Float32Array(w * h), shade: new Float32Array(w * h), rim: new Float32Array(w * h) };
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const k = y * w + x; const dx = (x - cx) / R; const dy = (y - cy) / R; const d2 = dx * dx + dy * dy;
    if (d2 > 1) { const out = Math.sqrt(d2) - 1; m.shade[k] = -1; m.rim[k] = Math.max(0, 1 - out * 60); continue; }
    const nz = Math.sqrt(1 - d2);
    const ny = dy * ct - nz * st; const nz2 = dy * st + nz * ct; // girar el planeta para ver más superficie
    m.lat[k] = Math.asin(Math.max(-1, Math.min(1, -ny))); m.lon[k] = Math.atan2(dx, nz2);
    m.shade[k] = Math.max(0.06, dx * L[0] + dy * L[1] + nz * L[2]);
    m.rim[k] = Math.pow(1 - nz, 3);
  }
  return m;
}
function planetDraw(now) {
  const B = planetBg; const cv = B.canvas; if (!cv || !cv.isConnected || !B.tex) return;
  const ctx = cv.getContext('2d'); const { w, h, map: M, tex: T, P } = B;
  const img = ctx.createImageData(w, h); const o = img.data;
  const spin = ((now - B.t0) / 1000) * 0.012; // radianes por segundo: una vuelta cada ~9 min
  const atm = skinTone(P.atmo ? '--nv-hi' : '--cyan', P.atmo ? '#8fe8ff' : '#39d5ff');
  for (let k = 0; k < w * h; k += 1) {
    const sh = M.shade[k]; const p = k * 4;
    if (sh < 0) { const r = M.rim[k] * (P.atmo ? 0.9 : 0.5); o[p] = atm[0]; o[p + 1] = atm[1]; o[p + 2] = atm[2]; o[p + 3] = r * 255; continue; }
    let u = (M.lon[k] + spin) / (2 * Math.PI); u -= Math.floor(u);
    const v = 0.5 - M.lat[k] / Math.PI;
    const ti = (Math.min(T.H - 1, Math.floor(v * T.H)) * T.W + Math.floor(u * T.W)) * 3;
    const rim = M.rim[k] * (P.atmo ? 0.75 : 0.35);
    o[p] = T.data[ti] * sh * (1 - rim) + atm[0] * rim; o[p + 1] = T.data[ti + 1] * sh * (1 - rim) + atm[1] * rim; o[p + 2] = T.data[ti + 2] * sh * (1 - rim) + atm[2] * rim; o[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}
function planetLoop(now) {
  const B = planetBg; B.raf = 0;
  if (!B.canvas || !B.canvas.isConnected) return; // fuera de Órbita: se para
  if (now - B.last > 66) { B.last = now; planetDraw(now); } // ~15 imágenes por segundo bastan para un giro tan lento
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) B.raf = requestAnimationFrame(planetLoop);
}
function planetBgAttach() {
  const host = document.querySelector('.orb-bg');
  const P = ui.orbPlanet;
  if (!host || !P || getComputedStyle(host).display === 'none') return;
  const B = planetBg;
  if (!B.canvas) { B.canvas = document.createElement('canvas'); B.canvas.className = 'orb-planet'; }
  if (B.canvas.parentNode !== host) host.appendChild(B.canvas);
  // resolución baja (se escala con suavizado): el horizonte no necesita más y así va ligero
  const r = host.getBoundingClientRect(); const w = Math.max(160, Math.round(r.width / 2)); const h = Math.max(120, Math.round(r.height / 2));
  if (w !== B.w || h !== B.h) { B.w = w; B.h = h; B.canvas.width = w; B.canvas.height = h; B.map = planetMap(w, h); }
  if (B.key !== P.key) { B.key = P.key; B.P = P; B.tex = planetTexture(P); }
  if (!B.raf) { planetDraw(performance.now()); B.raf = requestAnimationFrame(planetLoop); }
}

/** Brújula que se encoge para caber en la altura que haya (en vez de salirse del panel). */
const fitSvg = (svg) => svg.replace(/width="370" height="370" style="display:block;flex:none;overflow:visible"/, 'width="100%" height="100%" style="display:block;flex:1 1 0;min-height:0;min-width:0;overflow:visible"');
function compassBlock(s, nav, size, top, fit) {
  if (!nav.sameBody) return '<div class="in empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">El destino está en otro cuerpo</span><span style="font-size:14px">La brújula aparecerá al acercarte al cuerpo donde lo fijaste.</span></div>';
  const rel = nav.relative;
  const ahead = rel != null && Math.abs(rel) <= 5;
  const turn = rel == null ? 'Sin rumbo' : ahead ? 'De frente' : Math.abs(rel) >= 165 ? 'Detrás · da la vuelta' : `Gira ${nf(Math.abs(rel), 0)}° a la ${rel > 0 ? 'derecha' : 'izquierda'}`;
  const box = (label, value, cls) => `<div class="chamf"><div style="padding:8px 10px;display:flex;flex-direction:column;gap:2px"><span class="eb" style="font-size:10px">${label}</span><span class="num ${cls || ''}" style="font-size:20px">${value}</span></div></div>`;
  return `<div class="orb-wrap" style="display:flex;flex-direction:column;align-items:center;gap:12px;min-height:0;flex:1;justify-content:${top ? 'flex-start' : 'center'};position:relative">
      <div class="orb-bg" aria-hidden="true"></div>
      ${fit ? fitSvg(document.body.dataset.skin === 'nave' ? compassSvgScify(nav, 370) : compassSvg(nav, 370)) : document.body.dataset.skin === 'nave' ? compassSvgScify(nav, size || 370) : compassSvg(nav, size || 370)}
      <div style="display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:8px;width:100%">
        <div class="chamf amber"><div style="padding:12px 14px;display:flex;flex-direction:column;gap:6px;height:100%">
          <span class="eb">Distancia</span>
          <span class="num amber" style="font-size:40px;line-height:1">${fmtDist(nav.distance)}</span>
          <span class="va ${ahead ? 'cyan' : ''}" style="font-size:18px">${turn}</span>
        </div></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          ${box('Rumbo obj.', `${nf(nav.bearing, 0)}°`, 'amber')}${box('Tu rumbo', nav.heading != null ? `${nav.heading}°` : '—')}
          ${box('Altitud', s.status.altitude != null ? fmtDist(s.status.altitude) : '—')}${box('Gravedad', fmtGravity(s))}
        </div>
      </div>
    </div>`;
}

async function coordAction(kind) {
  const say = (ok, text) => { ui.coordMsg = { ok, text, at: Date.now() }; render(); setTimeout(render, 5100); };
  if (kind === 'paste') {
    let text = '';
    try { text = (await window.edbubble.clipboardRead()) || ''; } catch (e) { reportError('pegar', e.message); }
    if (!text.trim()) { say(false, document.documentElement.classList.contains('web') ? 'En el portapapeles del PC no hay unas coordenadas. Copia en el PC algo como 12.345, -67.89 (o Lat: 12.3 Lon: 45.6) y vuelve a pulsar.' : 'El portapapeles está vacío o no tiene texto'); return; }
    ui.coordText = text.trim(); render(); return;
  }
  if (kind === 'pasteset') {
    // cambiar de destino de una vez con lo copiado (p. ej. mientras vas a otro sitio)
    let text = '';
    try { text = (await window.edbubble.clipboardRead()) || ''; } catch (e) { reportError('pegar', e.message); }
    if (!text.trim()) { say(false, document.documentElement.classList.contains('web') ? 'En el portapapeles del PC no hay unas coordenadas. Copia en el PC algo como 12.345, -67.89 (o Lat: 12.3 Lon: 45.6) y vuelve a pulsar.' : 'El portapapeles está vacío o no tiene texto'); return; }
    const r = await window.edbubble.targetSet(text.trim());
    if (r.ok) ui.coordText = '';
    say(r.ok, r.ok ? 'Destino cambiado' : r.error);
    return;
  }
  if (kind === 'clear') { await window.edbubble.targetClear(); ui.coordText = ''; say(true, 'Destino quitado'); return; }
  const r = await window.edbubble.targetSet(ui.coordText);
  say(r.ok, r.ok ? 'Destino fijado' : r.error);
}

/* Filtro de estaciones por tipo con iconos (Navegación y Vuelo). scope: 'sys' | 'here' */
const KIND_ORDER = ['Coriolis', 'Orbis', 'Ocellus', 'Dodec', 'Base en asteroide', 'Puesto orbital', 'Puerto planetario', 'Puesto planetario', 'Asentamiento', 'Estación orbital', 'Estación de superficie', 'Probablemente terminada', 'Construcción orbital', 'Construcción en superficie', 'Construcción', 'Meganave', 'Portanaves bastión', 'Fleet carrier'];
function stationFilter(list, scope, compact) {
  const K = scope === 'here' ? 'hereKinds' : 'sysKinds'; const Lk = scope === 'here' ? 'hereLarge' : 'sysLarge';
  const kinds = [];
  for (const st of list) {
    const k = kinds.find((x) => x.label === st.label);
    if (k) k.n += 1; else kinds.push({ label: st.label, icon: st.icon, obra: /^Construcción/.test(st.label), bastion: !!st.bastion, n: 1 });
  }
  const ord = (l) => { const i = KIND_ORDER.indexOf(l); return i < 0 ? 99 : i; };
  kinds.sort((a, b) => ord(a.label) - ord(b.label));
  ui[K] = ui[K].filter((k) => kinds.some((x) => x.label === k));
  const shown = list.filter((st) => (!ui[K].length || ui[K].includes(st.label)) && (!ui[Lk] || st.pad === 'L'));
  const filtering = ui[K].length > 0 || ui[Lk];
  const tag = (k) => (k.obra ? `<span class="kf-obra">${compact ? 'Constr.' : 'Construcción'}</span>` : k.bastion ? '<span class="kf-obra">Bastión</span>' : '');
  const bar = `
    <div class="kf-bar${compact ? ' sm' : ''}">
      <button type="button" class="kf all${filtering ? '' : ' on'}" data-kind="" data-kscope="${scope}" title="Todas">Todas</button>
      ${kinds.map((k) => `<button type="button" class="kf${ui[K].includes(k.label) ? ' on' : ''}" data-kind="${esc(k.label)}" data-kscope="${scope}" title="${esc(k.label)}">${k.icon ? `<img src="icons/${k.icon}.png" alt=""${/^Construcción/.test(k.label) ? ' class="stimg building"' : ''}>` : '<span class="soft">?</span>'}${tag(k)}<span class="num">${k.n}</span></button>`).join('')}
      <button type="button" class="kf${ui[Lk] ? ' on' : ''}" data-kind="L" data-kscope="${scope}" title="Solo con plataforma grande" style="margin-left:auto"><span class="pad pad-L" style="width:${compact ? 20 : 24}px;height:${compact ? 20 : 24}px;font-size:${compact ? 11 : 13}px">L</span>Solo L</button>
    </div>`;
  return { bar, shown, filtering, kinds };
}

/* ---------- Vuelo: estaciones y portanaves del sistema actual (Spansh) ---------- */
const HERE_PAGE = 10; // las filas se encogen si falta altura (antes eran 6 y sobraba media tarjeta)
function hereCard(s) {
  const h = ui.here;
  const sys = clean(s.location.system);
  const fresh = h && h.system && sys && h.system.toLowerCase() === sys.toLowerCase();
  let body;
  const all = fresh && h.stations ? h.stations : [];
  const { bar, shown: list, filtering } = stationFilter(all, 'here', true);
  const pages = Math.max(1, Math.ceil(list.length / HERE_PAGE));
  ui.herePage = Math.min(ui.herePage, pages - 1);
  if (!sys) body = '<div class="empty">Sin sistema actual.</div>';
  else if (!fresh) body = `<div class="empty">${h && h.error ? `Spansh no responde: ${esc(h.error)}` : busyBox('Buscando estaciones en Spansh…')}</div>`;
  else if (!list.length) body = `<div class="empty">${filtering ? 'Ninguna con este filtro.' : 'Spansh no tiene estaciones en este sistema.'}</div>`;
  else {
    body = list.slice(ui.herePage * HERE_PAGE, (ui.herePage + 1) * HERE_PAGE).map((st) => `
      <div class="in st-row" style="display:grid;grid-template-columns:40px minmax(0,1fr) auto 34px;gap:10px;align-items:center;padding:2px 10px;min-height:0;overflow:hidden;line-height:1.15${st.bastion ? ';border-color:#5a4524' : ''}">
        ${stationImg(st.icon, { label: st.label, type: st.type, name: st.name }, 38) || '<span></span>'}
        <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:16px">${esc(siteName(st.name))}</span><span class="eb nowrap ${st.bastion ? 'amber' : 'dim'}" style="font-size:10px"${stTip(st)}>${esc(st.label)}${stNote(st)}${st.bastion && st.faction ? ` · ${esc(st.faction)}` : ''}</span></span>
        <span class="num soft" style="font-size:14px">${st.distance != null ? `${nf(st.distance, 0)} ls` : '—'}</span>
        <span class="pad pad-${st.pad || 'x'}">${st.pad || '?'}</span>
      </div>`).join('');
  }
  const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:6px"><button type="button" class="pg" data-pager="here" data-d="-1" ${ui.herePage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.herePage + 1}/${pages}</span><button type="button" class="pg" data-pager="here" data-d="1" ${ui.herePage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  return `
    <section class="pn card" style="flex:1;min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><span class="ti nowrap" style="font-size:16px">En este sistema${fresh ? ` <span class="eb dim">· ${filtering ? `${list.length}/` : ''}${all.length}</span>` : ''}</span>${pager}</div>
      ${fresh && all.length > 1 ? bar : ''}
      ${list.length && fresh ? `<div style="display:grid;grid-template-rows:repeat(${HERE_PAGE},minmax(0,58px));gap:4px;flex:1 1 0;min-height:0">${body}</div>` : `<div style="display:flex;flex-direction:column;gap:4px;min-height:0">${body}</div>`}
      ${fresh && list.some((x) => x.carrier && !x.bastion) ? '<span class="soft" style="font-size:12px;margin-top:auto">Según Spansh: los portanaves de jugadores pueden haberse movido.</span>' : ''}
    </section>`;
}
