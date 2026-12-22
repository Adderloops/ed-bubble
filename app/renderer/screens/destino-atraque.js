'use strict';

/* ---------- destino final (estación) ---------- */
/** Anota si Spansh respondió y lo comparte con el PC y las tablets (lámpara «Datos externos»). */
function setExtOk(ok) {
  ui.extOk = ok;
  if (window.edbubble.extOk) window.edbubble.extOk(ok === true || ok === false ? ok : null).catch(() => {});
}
/** Fija o borra el destino final y lo comparte con el PC y las tablets (se guarda en el proceso principal). */
function setFinalDest(f) {
  ui.finalDest = f || null;
  if (window.edbubble.finalDest) window.edbubble.finalDest(ui.finalDest).catch(() => {});
}

function finalStrip(s) {
  const f = ui.finalDest;
  if (!f) return '';
  return `<div class="in" style="padding:10px 12px;display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:10px;align-items:center;border-color:#5a4524">
      ${f.icon ? `<img src="icons/${f.icon}.png" alt="" style="width:40px;height:40px;object-fit:contain">` : '<span></span>'}
      <span style="display:flex;flex-direction:column;min-width:0"><span class="eb amber" style="font-size:10px">Destino final</span><span class="va nowrap" style="font-size:16px">${esc(siteName(f.station))} <span class="soft">· ${esc(f.system)}</span></span>${f.commodity ? `<span class="eb" style="font-size:10px">${f.action || 'Comprar'} ${esc(f.commodity)}</span>` : ''}</span>
      <button type="button" class="pg" data-finalclear="1" title="Olvidar destino" style="width:auto;padding:0 8px">✕</button>
    </div>`;
}

function arrivedCard(s) {
  const f = ui.finalDest;
  if (!f || !s.location.system || f.system.toLowerCase() !== s.location.system.toLowerCase()) return '';
  return `
    <section class="pn card" style="border-left:3px solid var(--amber);gap:12px">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:16px">Has llegado · ve a la estación</span><button type="button" class="pg" data-finalclear="1" title="Olvidar destino" style="width:auto;padding:0 8px">✕</button></div>
      <div style="display:flex;align-items:center;gap:14px">
        ${f.icon ? `<img src="icons/${f.icon}.png" alt="" style="width:64px;height:64px;object-fit:contain">` : ''}
        <span style="display:flex;flex-direction:column;min-width:0"><span class="ti nowrap" style="font-size:28px">${esc(siteName(f.station))}</span><span class="eb">${esc(f.label || '')} · ${esc(f.system)}</span></span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
        ${stat('Distancia', f.ls != null ? `${nf(f.ls, 0)} ls` : '—', 'cyan')}${stat('Plataforma', f.pad || '?', f.pad === 'L' ? 'amber' : '')}${stat(f.action || 'Comprar', f.commodity || '—')}
      </div>
      ${f.supply != null ? `<span class="eb soft">Stock ${nf(f.supply)} t · ${nf(f.price)} cr/t</span>` : ''}
      <span class="eb dim">Selecciónala en el panel izquierdo › Navegación</span>
    </section>`;
}

/* ---------- esquema de atraque (SVG) ---------- */
/**
 * Puesto orbital y resto de plataformas sin esquema propio (puertos y puestos planetarios, estación de superficie, asentamiento, meganave, fleet carrier…): la plataforma en perspectiva, con el holograma naranja
 * y las líneas amarillas que suben por sus paredes, como las pinta el juego al acercarte.
 * El desfase de la animación sigue el reloj para que no se reinicie cada vez que se repinta la pantalla.
 */
/* azul: plataformas de construcción y meganaves; amarilla: el resto de plataformas sin esquema propio */
const PAD_BLUE_TYPES = new Set(['SpaceConstructionDepot', 'PlanetaryConstructionDepot', 'MegaShip']);
function padFlowSvgBase(padNum, width) {
  const W = 560, H = 480;
  const n = String(Number(padNum) || 0).padStart(2, '0');
  const bl = [50, 372], br = [510, 372], tl = [170, 178], tr = [390, 178];
  const HN = 250, HF = 118; // alto de pared cerca / lejos
  const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const fp = (u, v) => L(L(bl, br, u), L(tl, tr, u), v); // suelo: u izq-der, v cerca-lejos
  const pts = (...p) => p.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
  const CU = .08, CV = .13; // esquinas cortadas (en u y v del suelo)
  const hAt = (v) => HN + (HF - HN) * v;
  const O = [[0, 0], [1, 0], [1, 1 - CV], [1 - CU, 1], [CU, 1], [0, 1 - CV]]; // contorno del suelo
  const OP = O.map(([u, v]) => fp(u, v));
  const floor = pts(...OP);
  const ins = .035; const inset = pts(...O.map(([u, v]) => fp(.5 + (u - .5) * (1 - ins * 2), .5 + (v - .5) * (1 - ins * 2.4))));
  // tramos de pared: todos salvo el borde cercano (abierto)
  const SEG = []; for (let i = 1; i < O.length; i++) { const A = O[i], B = O[(i + 1) % O.length]; SEG.push({ a: fp(A[0], A[1]), b: fp(B[0], B[1]), ha: hAt(A[1]), hb: hAt(B[1]) }); }
  const segPoly = (g) => pts(g.a, g.b, [g.b[0], g.b[1] - g.hb], [g.a[0], g.a[1] - g.ha]);
  const wallsAll = SEG.map((g) => `<polygon points="${segPoly(g)}"/>`).join('');
  const ck = Date.now() % 4000 / 1000;
  const d = (k) => `animation-delay:${(-(ck + k)).toFixed(2)}s`;
  // columnas de datos en las paredes (líneas verticales que parpadean desfasadas)
  const cols = (a, b, ha, hb, count) => { let s = ''; for (let i = 1; i < count; i++) { const t = i / count; const p = L(a, b, t); const h = ha + (hb - ha) * t; s += `<line class="pf-col" style="${d(i * 0.37)}" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${p[0].toFixed(1)}" y2="${(p[1] - h * (0.45 + (i % 4) * 0.14)).toFixed(1)}"/>`; } return s; };
  const bands = (p, q, step, rows) => { let s = ''; for (let k = -rows; k <= 1; k++) s += `M${p[0]},${p[1] + k * step} L${q[0]},${q[1] + k * step} `; return s; };
  // líneas de suelo
  let grid = '';
  for (let i = 1; i < 10; i++) { const a = fp(i / 10, 0), b = fp(i / 10, 1); grid += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`; }
  for (let j = 1; j < 8; j++) { const a = fp(0, (j / 8) ** 1.0), b = fp(1, j / 8); grid += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`; }
  // placas de suelo iluminadas al azar
  let plates = '';
  for (let i = 0; i < 18; i++) { const u = ((i * 7) % 10) / 10, v = ((i * 5) % 8) / 8; const a = fp(u, v), b = fp(u + .1, v), c = fp(u + .1, v + .125), e = fp(u, v + .125); plates += `<polygon class="pf-pl" style="${d(i * 0.53)}" points="${pts(a, b, c, e)}"/>`; }
  // luces de pista a ambos lados
  let lights = '';
  for (let i = 1; i <= 7; i++) { const v = .02 + i / 8 * .96; const a = fp(.02, v), b = fp(.98, v); const r = 4.2 - 2.2 * v; lights += `<circle class="pf-sq" style="${d(i * .17)}" cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="${r.toFixed(1)}"/><circle class="pf-sq" style="${d(i * .17)}" cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}" r="${r.toFixed(1)}"/>`; }
  // franjas de peligro en el borde cercano
  let hz = '';
  for (let i = 0; i < 12; i++) { const u0 = CU + .01 + i * .0545, u1 = u0 + .027; hz += `<polygon points="${pts(fp(u0, .0), fp(u1, .0), fp(u1 + .012, .045), fp(u0 + .012, .045))}"/>`; }
  // elipses del suelo (anillos)
  const C = fp(.5, .46); const el = (rx, extra) => `<ellipse cx="${C[0].toFixed(1)}" cy="${C[1].toFixed(1)}" rx="${rx}" ry="${(rx * .27).toFixed(1)}" ${extra}/>`;
  // chevrons guía (hacia el fondo)
  let chev = '';
  for (let i = 0; i < 4; i++) { const v = .08 + i * .095; const c = fp(.5, v); const s = 1 - i * .14; const w = 34 * s, hh = 9 * s; chev += `<path class="pf-ch" style="${d(i * .28)}" d="M${(c[0] - w).toFixed(1)},${(c[1] + hh).toFixed(1)} L${c[0].toFixed(1)},${(c[1] - hh * 1.2).toFixed(1)} L${(c[0] + w).toFixed(1)},${(c[1] + hh).toFixed(1)} L${(c[0] + w).toFixed(1)},${(c[1] + hh * 2.2).toFixed(1)} L${c[0].toFixed(1)},${(c[1] - hh * 0.0).toFixed(1)} L${(c[0] - w).toFixed(1)},${(c[1] + hh * 2.2).toFixed(1)}Z"/>`; }
  // marcas de graduación del aro exterior
  let ticks = ''; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; const r1 = 150, r2 = i % 4 === 0 ? 138 : 143; ticks += `<line x1="${(C[0] + Math.cos(a) * r1).toFixed(1)}" y1="${(C[1] + Math.sin(a) * r1 * .27).toFixed(1)}" x2="${(C[0] + Math.cos(a) * r2).toFixed(1)}" y2="${(C[1] + Math.sin(a) * r2 * .27).toFixed(1)}"/>`; }
  // partículas
  let parts = ''; for (let i = 0; i < 46; i++) { const x = 60 + (i * 83) % 440, y = 120 + (i * 47) % 250, r = .8 + (i % 3) * .55; parts += `<circle class="pf-pt" style="animation-delay:${(-(i * 0.29 % 5)).toFixed(2)}s" cx="${x}" cy="${y}" r="${r}"/>`; }
  // pilares laterales
  const pylon = (x, flip) => { const s = flip ? -1 : 1; return `<g transform="translate(${x},360)"><polygon points="0,0 ${24 * s},-14 ${24 * s},-62 0,-52" fill="#0b1b3d" stroke="#3b7cff" stroke-width="1.2"/><polygon points="0,0 ${-16 * s},10 ${-16 * s},-40 0,-52" fill="#08142e" stroke="#2c5bd0" stroke-width="1"/><rect class="pf-bl" style="${d(flip ? .5 : 0)}" x="${flip ? -1 : -1}" y="-44" width="3" height="30" fill="#ffa63a"/><circle class="pf-bl" style="${d(flip ? 1 : .4)}" cx="${12 * s}" cy="-56" r="3" fill="#ff7a1a"/><line x1="${4 * s}" y1="-24" x2="${20 * s}" y2="-30" stroke="#5fd0ff" stroke-opacity=".7"/><line x1="${4 * s}" y1="-34" x2="${20 * s}" y2="-40" stroke="#5fd0ff" stroke-opacity=".5"/></g>`; };
  const hx = (cx, cy, rr) => { let p = ''; for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; p += `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)} `; } return p; };
  return `<svg class="pad-flow-svg" viewBox="0 -50 ${W} ${H}" width="${width}" height="${Math.round(width * H / W)}" role="img" aria-label="Plataforma ${n}">
  <defs>
    <radialGradient id="pf-bg" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#103a8c" stop-opacity=".55"/><stop offset="1" stop-color="#020617" stop-opacity="0"/></radialGradient>
    <linearGradient id="pf-w" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#2e8bff" stop-opacity=".5"/><stop offset=".7" stop-color="#2e6bff" stop-opacity=".12"/><stop offset="1" stop-color="#2e6bff" stop-opacity="0"/></linearGradient>
    <linearGradient id="pf-f" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#1a3566"/><stop offset="1" stop-color="#0a1736"/></linearGradient>
    <linearGradient id="pf-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7af0ff" stop-opacity="0"/><stop offset=".5" stop-color="#7af0ff" stop-opacity=".45"/><stop offset="1" stop-color="#7af0ff" stop-opacity="0"/></linearGradient>
    <linearGradient id="pf-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7af0ff" stop-opacity=".35"/><stop offset="1" stop-color="#7af0ff" stop-opacity="0"/></linearGradient>
    <linearGradient id="pf-fade" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".75" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="pf-mk" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect x="0" y="40" width="${W}" height="340" fill="url(#pf-fade)"/></mask>
    ${SEG.map((g, i) => `<clipPath id="pf-s${i}"><polygon points="${segPoly(g)}"/></clipPath>`).join('')}<clipPath id="pf-sall">${wallsAll}</clipPath><clipPath id="pf-cf"><polygon points="${floor}"/></clipPath>
    <filter id="pf-g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="pf-g2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <rect y="-50" width="${W}" height="${H}" fill="url(#pf-bg)"/>
  <!-- paredes (con las esquinas cortadas) -->
  ${SEG.map((g, i) => `<polygon points="${segPoly(g)}" fill="url(#pf-w)"/>`).join('')}
  <g mask="url(#pf-mk)" fill="none" stroke-linecap="round">
    ${SEG.map((g, i) => { const n = Math.max(3, Math.round(Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) / 28)); return `<g clip-path="url(#pf-s${i})"><g>${cols(g.a, g.b, g.ha, g.hb, n)}</g><path class="pf-flow" d="${bands(g.a, g.b, 24, 12)}"/></g>`; }).join('')}
  </g>
  <g clip-path="url(#pf-sall)"><rect class="pf-sweep" x="0" y="0" width="${W}" height="14" fill="#7af0ff"/></g>
  <g fill="none" stroke="#4aa8ff" stroke-width="1.6" filter="url(#pf-g)">
    <polyline points="${pts(...SEG.map((g) => [g.a[0], g.a[1] - g.ha]), [SEG[SEG.length - 1].b[0], SEG[SEG.length - 1].b[1] - SEG[SEG.length - 1].hb])}" stroke-opacity=".85"/>
    ${[...SEG.map((g) => [g.a, g.ha]), [SEG[SEG.length - 1].b, SEG[SEG.length - 1].hb]].map(([p, h]) => `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${p[0].toFixed(1)}" y2="${(p[1] - h).toFixed(1)}"/>`).join('')}
  </g>
  <polyline class="pf-top" points="${pts(...SEG.map((g) => [g.a[0], g.a[1] - g.ha]), [SEG[SEG.length - 1].b[0], SEG[SEG.length - 1].b[1] - SEG[SEG.length - 1].hb])}" fill="none" stroke="#bfefff" stroke-width="3" stroke-dasharray="26 8" filter="url(#pf-g)"/>
  <!-- suelo -->
  <polygon points="${floor}" fill="url(#pf-f)" stroke="#4aa8ff" stroke-width="2.4" filter="url(#pf-g)"/>
  <g clip-path="url(#pf-cf)">${plates}<g stroke="#5f9fff" stroke-opacity=".28" stroke-width="1">${grid}</g>
    <polygon points="${inset}" fill="none" stroke="#7fc4ff" stroke-opacity=".5" stroke-width="1.4"/>
    <polygon class="pf-sweepf" points="${pts(fp(0, 0), fp(1, 0), fp(1, .12), fp(0, .12))}" fill="#7af0ff"/>
  </g>
  <g fill="#ffcf3a" fill-opacity=".85" clip-path="url(#pf-cf)">${hz}</g>
  <!-- marcas centrales -->
  ${el(150, 'fill="none" stroke="#5fd0ff" stroke-opacity=".35" stroke-width="1"')}
  <g stroke="#9fe3ff" stroke-opacity=".7" stroke-width="1.2">${ticks}</g>
  ${el(120, 'fill="none" stroke="#5fd0ff" stroke-width="1.8" filter="url(#pf-g)"')}
  ${el(96, 'fill="none" stroke="#c0392b" stroke-width="5" stroke-dasharray="70 40" class="pf-spin" filter="url(#pf-g)"')}
  ${el(70, 'fill="none" stroke="#ffb347" stroke-width="1.6" stroke-dasharray="3 7" class="pf-spin2"')}
  ${el(46, 'fill="rgba(255,150,30,.10)" stroke="#ff9a1a" stroke-width="1.6" class="pf-pulse" filter="url(#pf-g)"')}
  ${el(46, 'fill="none" stroke="#ffb347" stroke-width="2" class="pf-ping"')}
  <g stroke="#cfeeff" stroke-width="1.6" stroke-linecap="round"><line x1="${C[0] - 14}" y1="${C[1]}" x2="${C[0] + 14}" y2="${C[1]}"/><line x1="${C[0]}" y1="${C[1] - 9}" x2="${C[0]}" y2="${C[1] + 9}"/></g>
  <g fill="#ffa63a" filter="url(#pf-g)">${chev}</g>
  <g fill="#ffb347" filter="url(#pf-g)">${lights}</g>
  <!-- pilares -->
  ${pylon(44, false)}${pylon(516, true)}
  <!-- partículas -->
  <g fill="#9fe3ff">${parts}</g>
  <!-- número por encima de las paredes, separado y sin marco -->
  <polygon points="${pts([236, 24], [324, 24], [tr[0] - 10, tl[1] - HF - 4], [tl[0] + 10, tl[1] - HF - 4])}" fill="url(#pf-cone)" class="pf-pulse"/>
  <g filter="url(#pf-g)">
    <text x="280" y="-58" text-anchor="middle" font-size="11" letter-spacing="9" fill="#8fdcff" font-weight="600">PLATAFORMA</text>
    <g stroke="#4de6ff" stroke-width="1.6" fill="none">
      <path d="M150,-14 H214 L226,-26 H238"/><path d="M410,-14 H346 L334,-26 H322"/>
      <path d="M170,-6 H196" stroke-opacity=".55"/><path d="M390,-6 H364" stroke-opacity=".55"/>
      <path d="M236,22 H324"/><path d="M252,28 H308" stroke-opacity=".5"/>
    </g>
    <g fill="#4de6ff"><rect class="pf-bl" x="140" y="-18" width="6" height="8"/><rect class="pf-bl" style="${d(.4)}" x="130" y="-18" width="6" height="8"/><rect class="pf-bl" x="414" y="-18" width="6" height="8"/><rect class="pf-bl" style="${d(.4)}" x="424" y="-18" width="6" height="8"/><path class="pf-sq" d="M244,-8 l8,-8 v16z"/><path class="pf-sq" style="${d(.5)}" d="M316,-8 l-8,-8 v16z"/></g>
  </g>
  <text class="pf-num" x="280" y="16" text-anchor="middle" font-size="68" font-weight="700" fill="#79f1ff" stroke="#e8ffff" stroke-opacity=".6" stroke-width="1.2" paint-order="stroke" filter="url(#pf-g)" font-family="var(--fnum, 'Share Tech Mono', monospace)" letter-spacing="4">${n}</text>
</svg>`;
}

/* Variante 'blue' (plataformas de construcción y meganaves) o 'amber' (todo lo demás): los colores se invierten. */
const PAD_AMBER_MAP = {
  '#4aa8ff': '#ffb020', '#2e7bff': '#e69500', '#2e6bff': '#e69500', '#2e8bff': '#ffb020', '#5fd0ff': '#ffd04a', '#5f9fff': '#ffc247', '#7fc4ff': '#ffd98a',
  '#8fdcff': '#ffdf8a', '#7af0ff': '#ffe27a', '#79f1ff': '#ffd54a', '#9fe3ff': '#ffe6a0', '#bfefff': '#fff0c0', '#bfffff': '#fff3c4', '#cfeeff': '#fff3c4',
  '#e8ffff': '#fffbe6', '#4de6ff': '#ffc93a', '#3b7cff': '#d99200', '#2c5bd0': '#a87000', '#103a8c': '#7a5200', '#1a3566': '#2e2208', '#0a1736': '#140e04',
  '#0b1b3d': '#241a06', '#08142e': '#1a1204', '#041a33': '#241a06', '#020617': '#0a0600',
  '#ffa63a': '#4aa8ff', '#ffb347': '#5fd0ff', '#ff9a1a': '#2e8bff', '#ff7a1a': '#2e6bff', '#ffcf3a': '#5fd0ff', '#ffd9a0': '#cfeeff', '#ffcf7a': '#9fe3ff',
  'rgba(255,150,30,.10)': 'rgba(74,168,255,.10)'
};
function padFlowSvg(padNum, width, theme) {
  const svg = padFlowSvgBase(padNum, width);
  if (theme !== 'amber') return svg;
  return svg.replace('class="pad-flow-svg"', 'class="pad-flow-svg pf-amber"').replace(/id="pf-/g, 'id="pa-').replace(/url\(#pf-/g, 'url(#pa-')
    .replace(/#[0-9a-fA-F]{6}\b|rgba\(255,150,30,\.10\)/g, (m) => PAD_AMBER_MAP[m.toLowerCase()] || m);
}

function dockingSvg(padNum, width, hour, depth) {
  const pad = Number(padNum) || 0;
  const hot = hour != null ? hour % 12 : -1; // hora de la plataforma (core/pads.js)
  const C = 150; const RP = 94;
  const pt = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
  const spokes = Array.from({ length: 12 }, (_, i) => {
    const [x1, y1] = pt(62, i * 30 + 15); const [x2, y2] = pt(122, i * 30 + 15);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#3a5576" stroke-width="1.2"/>
      <circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="2" fill="#f08a3a"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="2" fill="#f08a3a"/>`;
  }).join('');
  const pads = Array.from({ length: 12 }, (_, i) => {
    const on = i === hot;
    const [x, y] = pt(on && depth != null ? 112 - depth * 10 : RP, i * 30); const h = on ? 12 : 11;
    return `<g${on ? ' filter="url(#glow)"' : ''}>
      <rect x="${(x - h).toFixed(1)}" y="${(y - h).toFixed(1)}" width="${2 * h}" height="${2 * h}" rx="3" fill="${on ? 'rgba(240,164,67,.28)' : '#081627'}" stroke="${on ? '#f0a443' : '#2f7fb0'}" stroke-width="${on ? 2.2 : 1.4}"/>
      <path d="M${x - 3} ${y}h6M${x} ${y - 3}v6" stroke="${on ? '#ffd08a' : '#2f7fb0'}" stroke-width="1"/></g>`;
  }).join('');
  const br = (x, y, dx, dy) => `<path d="M${x} ${y + dy * 9}V${y}H${x + dx * 9}" fill="none" stroke="#49c7e8" stroke-width="1.4"/>`;
  return `<svg viewBox="0 0 300 330" width="${width}" height="${Math.round(width * 330 / 300)}" style="display:block;overflow:visible;flex:none">
    <defs>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <radialGradient id="hub" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#0f2440"/><stop offset="1" stop-color="#06101c"/></radialGradient>
    </defs>
    <g transform="translate(0,15)">
    <circle cx="${C}" cy="${C}" r="134" fill="#06101c" stroke="#1f3a5a" stroke-width="1"/>
    <circle cx="${C}" cy="${C}" r="126" fill="none" stroke="#2b5379" stroke-width="2"/>
    <circle cx="${C}" cy="${C}" r="118" fill="none" stroke="#1f4a6e" stroke-width="1" stroke-dasharray="2 5"/>
    ${spokes}
    <circle cx="${C}" cy="${C}" r="62" fill="url(#hub)" stroke="#2b5379" stroke-width="1.5"/>
    <circle cx="${C}" cy="${C}" r="54" fill="none" stroke="#1f4a6e" stroke-width="1"/>
    ${pads}
    ${br(118, 138, 1, 1)}${br(182, 138, -1, 1)}${br(118, 180, 1, -1)}${br(182, 180, -1, -1)}
    <text x="${C}" y="127" text-anchor="middle" font-family="Rajdhani" font-weight="600" font-size="9" letter-spacing="2.5" fill="#7f9bb8">PLATAFORMA</text>
    <text x="${C}" y="172" text-anchor="middle" font-family="Share Tech Mono" font-size="38" fill="#f0a443" filter="url(#glow)">${String(pad).padStart(2, '0')}</text>
    <path d="M${C - 6} 6l6 9l6 -9z" fill="#49c7e8"/>
    <path d="M${C - 6} 294l6 -9l6 9z" fill="#49c7e8"/>
    <line x1="4" y1="${C}" x2="22" y2="${C}" stroke="#ff4b4b" stroke-width="2"/>
    <circle cx="16" cy="${C}" r="7" fill="#ff4b4b" filter="url(#glow)"/>
    <line x1="278" y1="${C}" x2="296" y2="${C}" stroke="#3be37a" stroke-width="2"/>
    <circle cx="284" cy="${C}" r="7" fill="#3be37a" filter="url(#glow)"/>
    </g>
    <text x="${C}" y="10" text-anchor="middle" font-family="Rajdhani" font-weight="700" font-size="11" letter-spacing="3" fill="#49c7e8">ARRIBA</text>
    <text x="${C}" y="328" text-anchor="middle" font-family="Rajdhani" font-weight="700" font-size="11" letter-spacing="3" fill="#49c7e8">ABAJO</text>
  </svg>`;
}
