'use strict';

/* ---------- Minería ---------- */
const SKULL_PAGE = 5;
// Mismos minerales y valores que core/mining.js (la web de la flota los espera con estos ids)
const MINERALS = [["monazite","Monacita"],["alexandrite","Alejandrita"],["grandidierite","Grandidierita"],["iridium","Iridio"],["periclasedunite","Dunita de periclasa"],["thortveitite","Thortveitita"],["serendibite","Serendibita"],["rhodplumsite","Rhodplumsita"],["diamond","Diamante"],["lowtemperaturediamond","Diamantes de baja temp."],["sapphire","Zafiro"],["ruby","Rubí"],["helium","Helio"],["helium3","Helio-3"],["bastnasite","Bastnasita"],["platinum","Platino"],["osmium","Osmio"],["tritium","Tritio"],["palladium","Paladio"],["gold","Oro"],["quartzpyroxenite","Piroxenita de cuarzo"],["jadeite","Jadeíta"],["deuterium","Deuterio"],["magnesite","Magnesita"],["silver","Plata"],["olivine","Olivino"],["samarium","Samario"],["tantalum","Tantalio"],["thorium","Torio"],["uranium","Uranio"],["titanium","Titanio"],["uraninite","Uraninita"],["methanolmonohydratecrystals","Cristales de metanol"],["hematite","Hematita"],["lithium","Litio"],["copper","Cobre"],["water","Agua"]];
/* Nombre del mineral en español: la flota y el plugin lo mandan en inglés («Platinum»). */
const MINERAL_EXTRA = [['painite', 'Painita'], ['bromellite', 'Bromelita'], ['benitoite', 'Benitoíta'], ['musgravite', 'Musgravita'], ['voidopals', 'Ópalos del vacío'], ['voidopal', 'Ópalo del vacío'], ['bauxite', 'Bauxita'], ['indite', 'Indita'], ['cobalt', 'Cobalto'], ['gallite', 'Gallita'], ['lepidolite', 'Lepidolita'], ['rutile', 'Rutilo'], ['bertrandite', 'Bertrandita'], ['coltan', 'Coltán'], ['goslarite', 'Goslarita'], ['praseodymium', 'Praseodimio'], ['neodymium', 'Neodimio'], ['lowtemperaturediamonds', 'Diamantes de baja temp.'], ['liquidoxygen', 'Oxígeno líquido'], ['hydrogenperoxide', 'Peróxido de hidrógeno'], ['cryolite', 'Criolita'], ['moissanite', 'Moissanita'], ['taaffeite', 'Taaffeíta'], ['jadeite', 'Jadeíta'], ['alexandrite', 'Alejandrita']];
const MINERAL_ES = (() => { const m = new Map(); MINERALS.concat(MINERAL_EXTRA).forEach(([id, n]) => m.set(id, n)); return m; })();
// Con la app en inglés: el nombre del mineral como lo escribe el juego en inglés (id → nombre)
const MINERAL_EN = { periclasedunite: 'Periclase dunite', lowtemperaturediamond: 'Low temp. diamonds', lowtemperaturediamonds: 'Low temp. diamonds', helium3: 'Helium-3', quartzpyroxenite: 'Quartz pyroxenite', methanolmonohydratecrystals: 'Methanol crystals', hematite: 'Haematite', voidopals: 'Void opals', voidopal: 'Void opal', liquidoxygen: 'Liquid oxygen', hydrogenperoxide: 'Hydrogen peroxide' };
const mnName = (v) => {
  const raw = String(v == null ? '' : v); const k = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (typeof I18N !== 'undefined' && I18N.lang === 'en') return MINERAL_EN[k] || (MINERAL_ES.has(k) || MINERAL_ES.has(k.replace(/s$/, '')) ? k.charAt(0).toUpperCase() + k.slice(1) : raw);
  return MINERAL_ES.get(k) || MINERAL_ES.get(k.replace(/s$/, '')) || raw;
};
const AMOUNTS = ["Alta","Media","Baja","Agotado"];
const DENSITIES = ["Alta","Media","Baja"];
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
function rigMap(g, gh, maxW, ctl) {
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
      <rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="#fff" stroke="#000"/><text x="${x}" y="${y - 10}" text-anchor="middle" fill="var(--text, #fff)" font-size="14" font-family="inherit">${r.index}</text>
      <g data-rigdel="${r.index - 1}" style="cursor:pointer"><title>Quitar el taladro ${r.index}</title><circle cx="${x + 14}" cy="${y + 14}" r="11" fill="rgba(0,0,0,.55)" stroke="${col}" stroke-width="1.5"/><path d="M${x + 10} ${y + 10}l8 8m0-8l-8 8" stroke="#fff" stroke-width="2"/></g>`;
  }).join('');
  // «A instalar»: círculo discontinuo + rombo con mira (distinto del taladro ya colocado: círculo continuo + cuadrado); el siguiente va relleno
  const ghostMark = (x, y, fill) => `<polygon points="${x},${y - 8} ${x + 8},${y} ${x},${y + 8} ${x - 8},${y}" fill="${fill ? 'var(--text, #e6f0f5)' : 'none'}" stroke="var(--text, #e6f0f5)" stroke-width="1.6"/><path d="M${x - 13} ${y}H${x - 8}M${x + 8} ${y}H${x + 13}M${x} ${y - 13}V${y - 8}M${x} ${y + 8}V${y + 13}" stroke="var(--text, #e6f0f5)" stroke-width="1.6"/>`;
  const ghosts = gh.map((r, i) => {
    const a = (r.rel * Math.PI) / 180, x = c + Math.sin(a) * r.dist * k, y = c - Math.cos(a) * r.dist * k;
    if (r.dist > range) return '';
    return `<circle cx="${x}" cy="${y}" r="${minM * k}" fill="var(--text, #e6f0f5)" fill-opacity=".05" stroke="var(--text, #e6f0f5)" stroke-width="${i === 0 ? 2.4 : 1.6}" stroke-dasharray="${i === 0 ? '9 5' : '3 6'}"/>${ghostMark(x, y, i === 0)}`;
  }).join('');
  const toNext = gh[0] && gh[0].dist <= range ? `<line x1="${c}" y1="${c}" x2="${c + Math.sin((gh[0].rel * Math.PI) / 180) * gh[0].dist * k}" y2="${c - Math.cos((gh[0].rel * Math.PI) / 180) * gh[0].dist * k}" stroke="var(--text, #e6f0f5)" stroke-dasharray="4 4"/>` : '';
  return `<div style="display:flex;gap:18px;align-items:center;justify-content:center;min-width:0">${ctl || ''}<div class="chamf" style="flex:0 1 ${maxW || 340}px;min-width:0"><div style="padding:0;line-height:0"><svg viewBox="0 0 ${S} ${S}" style="display:block;width:100%;aspect-ratio:1">
    ${grid}${ghosts}${items}${toNext}
    <polygon points="${c},${c - 12} ${c - 9},${c + 9} ${c},${c + 4} ${c + 9},${c + 9}" fill="var(--text, #e6f0f5)" stroke="#000"/>
    <text x="8" y="16" fill="var(--soft, #8aa)" font-size="12" font-family="inherit">${g.northUp ? 'Norte arriba' : 'Arriba = hacia donde miras'}</text>
    <text x="${S - 8}" y="${S - 8}" text-anchor="end" fill="var(--soft, #8aa)" font-size="12" font-family="inherit">círculo = ${minM} m</text></svg></div></div>
<div style="display:flex;flex-direction:column;gap:10px;justify-content:center;line-height:1.2;font-size:15px;color:var(--soft, #8aa)">
      <span style="display:inline-flex;align-items:center;gap:10px"><svg width="30" height="22" viewBox="0 0 18 14"><circle cx="9" cy="7" r="6" fill="none" stroke="var(--cyan)" stroke-width="2"/><rect x="6" y="4" width="6" height="6" fill="#fff" stroke="#000"/></svg>Colocado</span>
      <span style="display:inline-flex;align-items:center;gap:10px"><svg width="30" height="22" viewBox="0 0 18 14"><circle cx="9" cy="7" r="6" fill="none" stroke="var(--text, #e6f0f5)" stroke-width="1.6" stroke-dasharray="3 3"/><polygon points="9,3 13,7 9,11 5,7" fill="none" stroke="var(--text, #e6f0f5)" stroke-width="1.4"/></svg>A instalar</span>
      <span style="display:inline-flex;align-items:center;gap:10px"><svg width="30" height="22" viewBox="0 0 18 14"><circle cx="9" cy="7" r="6" fill="none" stroke="var(--text, #e6f0f5)" stroke-width="2.2" stroke-dasharray="5 3"/><polygon points="9,3 13,7 9,11 5,7" fill="var(--text, #e6f0f5)"/></svg>Siguiente</span>
      <span style="display:inline-flex;align-items:center;gap:10px"><svg width="30" height="22" viewBox="0 0 18 14"><circle cx="9" cy="7" r="6" fill="rgba(255,93,93,.2)" stroke="var(--red, #ff5d5d)" stroke-width="2.2"/></svg>Muy cerca</span>
    </div></div>`;
}

/** Paleta de minerales del radar (la misma del overlay de Skull Mining). */
const MINE_COLORS = ['#4fd1ff', '#b28dff', '#45d483', '#ff9de2', '#7cf0e0', '#9fb8ff', '#c7f08a', '#f0a3ff'];
const mineColor = (x) => (x.depleted ? '#8c8c8c' : x.notWorth ? '#ff5d5d' : MINE_COLORS[[...String(x.mineral || x.type || '')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 8]);
const ACCENT = '#ff4d6d';

/**
 * Radar de sitios de la flota (como el minimapa de Skull Mining): tú en el centro, arriba = hacia donde miras.
 * big = versión grande con anillos, marcas de rumbo, etiquetas y barrido animado; si no, la pequeña del modo Rhino.
 */
/** Alcance fijado por el jugador para el radar (ajuste radarOverlay.range, el mismo en la app y en el overlay): 0 = automático. */
const radarOpt = (k) => !(ui.prefs && ui.prefs.radarOverlay && ui.prefs.radarOverlay[k] === false); // barrido animado y «norte arriba»: sí salvo que el jugador los quite
const radarRangeM = () => Number(ui.prefs && ui.prefs.radarOverlay && ui.prefs.radarOverlay.range) || 0;
const MINE_NO_SITES = '<div class="empty">Aún no has marcado sitios en este cuerpo. En la superficie, pulsa «Marcar este sitio».</div>';
const RANGE_STEPS = [[0, 'Auto'], [2000, '2 km'], [5000, '5 km'], [10000, '10 km']]; // 10 km = el radio de zona de Skull Mining
const rangeChipsHtml = () => { // «−  5 km  +»: encoge o amplía el alcance un paso (Auto · 2 · 5 · 10 km); lo mismo que Av Pág / Re Pág con el overlay a la vista
  const i = Math.max(0, RANGE_STEPS.findIndex(([v]) => v === radarRangeM()));
  return `<span style="display:flex;gap:6px;align-items:center;flex:none"><span class="eb dim">Alcance</span><button type="button" class="tab small" data-rangestep="-1"${i === 0 ? ' disabled' : ''} title="Encoger el alcance del radar (Av Pág con el overlay a la vista)" style="min-width:34px;font-size:18px">−</button><span class="num" style="min-width:54px;text-align:center">${RANGE_STEPS[i][1]}</span><button type="button" class="tab small" data-rangestep="1"${i === RANGE_STEPS.length - 1 ? ' disabled' : ''} title="Ampliar el alcance del radar (Re Pág con el overlay a la vista)" style="min-width:34px;font-size:18px">+</button></span>`;
};

function siteRadar(list, sel, pos, big, maxW, ex, heading) {
  const fixed = big ? radarRangeM() : 0;
  const S = 500, c = 250, R = 208;
  const withD = list.filter((x) => x.dist != null);
  const near = big ? withD.filter((x) => x.dist <= (fixed || 5000)).slice(0, 30) : withD.slice(0, 6);
  let range = Math.max(big ? 400 : 120, Math.min(5000, Math.ceil(Math.max(0, ...near.map((x) => x.dist), sel && sel.dist || 0) * 1.1 / 50) * 50));
  if (fixed) range = fixed; // alcance fijado por el jugador (2 / 5 / 10 km)
  if (ex && ex.range) range = ex.range;
  const nUp = radarOpt('north'), sweepOn = radarOpt('sweep'), hd = heading || 0; // norte arriba: el mapa no gira y la flecha marca tu rumbo; si no, el rumbo va arriba
  const ang = (x) => ((((nUp && x.bearing != null) ? x.bearing : (x.rel != null ? x.rel : x.bearing)) * Math.PI) / 180);
  const pt = (x) => { const a = ang(x), k = Math.min(x.dist / range, 1) * (R - 12); return [c + Math.sin(a) * k, c - Math.cos(a) * k, x.dist > range]; };
  let g = '';
  for (let i = 1; i <= 4; i++) g += `<circle cx="${c}" cy="${c}" r="${(R * i) / 4}" fill="none" stroke="var(--cyan)" stroke-opacity="${i === 4 ? 0 : 0.35}" stroke-dasharray="3 6"/>${big || i === 2 ? `<text x="${c + 4}" y="${c - (R * i) / 4 - 4}" fill="var(--nv-hi, var(--soft))" font-size="${big ? 11 : 18}" font-family="inherit">${fmtDist((range * i) / 4)}</text>` : ''}`;
  for (let a = 0; a < 360; a += 10) {
    const l = a % 30 ? 6 : 12, sx = Math.sin((a * Math.PI) / 180), cy = Math.cos((a * Math.PI) / 180);
    g += `<line x1="${c + sx * R}" y1="${c - cy * R}" x2="${c + sx * (R - l)}" y2="${c - cy * (R - l)}" stroke="var(--cyan)" stroke-opacity=".7"/>`;
  }
  g += `<line x1="${c}" y1="${c - R}" x2="${c}" y2="${c + R}" stroke="var(--cyan)" stroke-opacity=".25"/><line x1="${c - R}" y1="${c}" x2="${c + R}" y2="${c}" stroke="var(--cyan)" stroke-opacity=".25"/>`;
  if (big && sweepOn) g += `<g class="rd-sweep"><path d="M${c} ${c} L${c + Math.sin(-1.05) * R} ${c - Math.cos(-1.05) * R} A${R} ${R} 0 0 1 ${c + Math.sin(-0.35) * R} ${c - Math.cos(-0.35) * R} Z" fill="url(#rdsw)"/><line x1="${c}" y1="${c}" x2="${c + Math.sin(-0.35) * R}" y2="${c - Math.cos(-0.35) * R}" stroke="var(--nv-hi, var(--cyan))" stroke-width="2"/></g>`;
  const exl = ex ? exploreLayer(ex, nUp ? 0 : heading, range, R, c) : '';
  let dots = '', labels = '', n = 0;
  [...withD].reverse().forEach((x) => {
    const [px, py, out] = pt(x), cl = mineColor(x), isSel = sel && x.lat === sel.lat && x.lon === sel.lon;
    if (isSel) dots += `<line x1="${c}" y1="${c}" x2="${px}" y2="${py}" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="5 4"/>`;
    if (out) { dots += `<circle cx="${px}" cy="${py}" r="4" fill="none" stroke="${cl}" stroke-width="2"/>`; return; }
    dots += big ? `${sweepOn ? `<circle class="rd-ping" cx="${px}" cy="${py}" r="10" fill="none" stroke="${cl}" style="animation-delay:${(n % 7) / 4}s"/>` : ''}<circle cx="${px}" cy="${py}" r="${isSel ? 20 : 15}" fill="${cl}" fill-opacity=".18"/><circle cx="${px}" cy="${py}" r="${isSel ? 9 : 7}" fill="none" stroke="${isSel ? ACCENT : cl}" stroke-width="2"/><circle cx="${px}" cy="${py}" r="3.5" fill="#fff"/>`
      : `<circle cx="${px}" cy="${py}" r="6" fill="${cl}" stroke="${cl}" stroke-width="2"/>${isSel ? `<circle cx="${px}" cy="${py}" r="11" fill="none" stroke="${ACCENT}" stroke-width="2"/>` : ''}`;
    n += 1;
    if (!big) { labels += `<text x="${px + 13}" y="${py + 4}" fill="${cl}" font-size="21" font-family="inherit">${esc(mnName(x.mineral || x.type || '?'))}${x.zone != null ? ` z${x.zone}` : ''}</text>`; return; }
    if (isSel || n <= 6) {
      const lx = Math.min(Math.max(px + 14, 6), S - 128), ly = Math.max(py - 36, 4), deg = Math.round(((((x.rel != null ? x.rel : x.bearing) % 360) + 360) % 360));
      labels += `<g transform="translate(${lx},${ly})"><polygon points="9,0 118,0 118,25 109,34 0,34 0,9" fill="var(--bg, #031322)" fill-opacity=".88" stroke="${isSel ? ACCENT : cl}" stroke-width="1.4" stroke-linejoin="round"/><text x="8" y="14" fill="var(--text, #fff)" font-size="12" font-weight="700" font-family="inherit">${esc(mnName(x.mineral || x.type || '?'))}${x.rigs ? ` ×${x.rigs}` : ''}</text><text x="8" y="28" fill="${isSel ? ACCENT : cl}" font-size="11" font-family="inherit">${fmtDist(x.dist)} · ${deg}°</text></g>`;
    }
  });
  const roseAt = (t, a) => { const th = ((a - (nUp ? 0 : hd)) * Math.PI) / 180; return `<text x="${(c + Math.sin(th) * 226).toFixed(1)}" y="${(c - Math.cos(th) * 226 + 5).toFixed(1)}">${t}</text>`; };
  const rose = big ? `<g fill="var(--text, #fff)" font-size="13" text-anchor="middle" font-family="inherit">${roseAt('0° N', 0)}${roseAt('90° E', 90)}${roseAt('180° S', 180)}${roseAt(`270° ${t('O')}`, 270)}</g>` : '';
  const defs = big ? `<defs><filter id="rdgl" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><radialGradient id="rdsw" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(${c} ${c}) scale(${R})"><stop offset="0" stop-color="var(--cyan)" stop-opacity=".55"/><stop offset="1" stop-color="var(--cyan)" stop-opacity="0"/></radialGradient><radialGradient id="rdbg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="var(--pn1, #0a3a55)"/><stop offset="1" stop-color="var(--bg, #020c18)"/></radialGradient></defs>` : '';
  return `<svg viewBox="0 0 ${S} ${S}"${big ? ' data-bigradar="1"' : ''} style="width:100%;max-width:${maxW || (big ? 500 : 330)}px;aspect-ratio:1;align-self:center;justify-self:center;margin:0 auto;display:block">${defs}<circle cx="${c}" cy="${c}" r="${R + 4}" fill="${big ? 'url(#rdbg)' : 'rgba(6,20,34,.72)'}" stroke="var(--nv-hi, var(--amber, #ffc857))" stroke-width="3"${big ? ' filter="url(#rdgl)"' : ''}/>${exl}${g}${dots}${labels}${rose}<polygon${nUp && hd ? ` transform="rotate(${hd.toFixed(0)} ${c} ${c})"` : ''} points="${c},${c - 14} ${c - 10},${c + 11} ${c},${c + 5} ${c + 10},${c + 11}" fill="#fff" stroke="#000"/></svg>`;
}

/**
 * Capa de exploración del radar: el terreno ya recorrido (discos de 2 km unidos), el centro del sitio, su borde y los
 * círculos a recorrer. ex.pts = metros al este/norte de ti (norte arriba); se gira según tu rumbo igual que el radar.
 */
function exploreLayer(ex, heading, range, R, c) {
  const k = (R - 12) / range, h = ((heading || 0) * Math.PI) / 180;
  const P = (x, y) => [c + (x * Math.cos(h) - y * Math.sin(h)) * k, c - (x * Math.sin(h) + y * Math.cos(h)) * k];
  const rr = (m) => m * k;
  let g = `<defs><clipPath id="exclip"><circle cx="${c}" cy="${c}" r="${R}"/></clipPath></defs><g clip-path="url(#exclip)">`;
  g += `<g opacity=".30" fill="var(--cyan)" stroke="var(--cyan)" stroke-width="1">${(ex.pts || []).map(([x, y]) => { const [px, py] = P(x, y); return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${rr(ex.scanM).toFixed(1)}"/>`; }).join('')}</g>`;
  if (ex.center) {
    const [cx, cy] = P(ex.center.x, ex.center.y);
    (ex.rings || []).forEach((m) => { g += `<circle cx="${cx}" cy="${cy}" r="${rr(m)}" fill="none" stroke="var(--text, #fff)" stroke-opacity=".45" stroke-dasharray="2 7"/>`; });
    if (ex.borderM) g += `<circle cx="${cx}" cy="${cy}" r="${rr(ex.borderM)}" fill="none" stroke="var(--nv-hi, var(--amber, #ffc857))" stroke-width="2.5" stroke-dasharray="10 6"/>`;
    g += `<path d="M${cx - 13} ${cy}H${cx + 13}M${cx} ${cy - 13}V${cy + 13}" stroke="var(--nv-hi, var(--amber, #ffc857))" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="6" fill="none" stroke="var(--nv-hi, var(--amber, #ffc857))" stroke-width="2.5"/>`;
  }
  return `${g}</g>`;
}

/** Cuadro con esquinas cortadas (el de la brújula): hereda el color de cada skin; accent = borde coral (seleccionado). */
const chamfBox = (inner, accent, pad) => `<div class="chamf"${accent ? ` style="background:${ACCENT};filter:drop-shadow(0 0 6px rgba(255,77,109,.55))"` : ''}><div style="padding:${pad || '8px 12px'}">${inner}</div></div>`;

/** Opciones del radar (app y overlay): barrido animado y orientación. */
const radarOptsBox = () => chamfBox(`<span class="eb">Radar</span><div style="display:flex;flex-direction:column;gap:5px;margin-top:5px"><button type="button" class="tab small${radarOpt('sweep') ? ' on' : ''}" data-set="radarOverlay.sweep" title="Quita la animación del barrido y de los destellos">Animación: ${radarOpt('sweep') ? 'sí' : 'no'}</button><button type="button" class="tab small${radarOpt('north') ? ' on' : ''}" data-set="radarOverlay.north" title="Norte arriba: el mapa no gira y la flecha marca tu rumbo. Rumbo arriba: el mapa gira contigo.">${radarOpt('north') ? 'Norte arriba' : 'Rumbo arriba'}</button></div>`);

/** Paneles laterales del radar grande: sitio seleccionado, minerales y leyenda. */
function radarSide(list, sel) {
  const byMin = {};
  list.forEach((x) => { const k = mnName(x.mineral || x.type || '?'); (byMin[k] = byMin[k] || { n: 0, x }).n += 1; });
  const stat = (l, v, c) => `<div style="display:flex;justify-content:space-between;align-items:baseline"><span class="soft" style="font-size:12px">${l}</span><span class="num ${c || ''}" style="font-size:15px">${v}</span></div>`;
  const selBox = sel ? chamfBox(`<span class="eb" style="color:${ACCENT}">Sitio seleccionado</span><br><span class="va" style="font-size:17px">${esc(mnName(sel.mineral || sel.type || '?'))}${sel.rigs ? ` ×${sel.rigs}` : ''}</span><br><span class="soft" style="font-size:12px">${sel.zone != null ? `Zona ${sel.zone}` : ''}</span><div style="margin-top:4px">${stat('Distancia', sel.dist != null ? fmtDist(sel.dist) : '—')}${stat('Rumbo', sel.rel != null ? `${Math.round(Math.abs(sel.rel))}° ${turnArrow(sel.rel)}` : '—')}${sel.perCollection ? stat('Producción', `${nf(sel.perCollection, 1)} t`, 'cyan') : ''}</div>`, true)
    : chamfBox('<span class="eb">Sitio seleccionado</span><br><span class="soft" style="font-size:13px">Elige uno de la lista.</span>');
  const mins = chamfBox(`<span class="eb">Minerales</span>${Object.entries(byMin).slice(0, 5).map(([k, v]) => `<div style="display:flex;justify-content:space-between;gap:8px;min-width:0"><span class="nowrap" style="color:${mineColor(v.x)};min-width:0;overflow:hidden;text-overflow:ellipsis" title="${esc(mnName(k))}">◆ ${esc(mnName(k))}</span><span class="num">${v.n}</span></div>`).join('')}`);
  const leg = chamfBox(`<span class="eb">Leyenda</span><br><span style="font-size:12px;color:${ACCENT}">◉ objetivo elegido</span><br><span style="font-size:12px;color:#8c8c8c">◉ agotado</span><br><span style="font-size:12px;color:#ff5d5d">◉ no rentable</span>`);
  return `<div style="display:flex;flex-direction:column;gap:8px">${selBox}${mins}${leg}${radarOptsBox()}</div>`;
}

const bigRadarOn = (h) => /data-bigradar/.test(h || '');

const inRhinoNow = (s) => !!(s.status.flags && s.status.flags.isInSRV);

function mineSurface(s, v) {
  const k = ui.skull || {};
  const mv = v.mine || {};
  const pos = mv.pos;
  const live = k.live;
  const web = k.web || {};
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
    if (ui.mineZoneBody !== T.body) { ui.mineZoneBody = T.body; ui.mineZone = null; } // el filtro de zona era de otro cuerpo: no esconde los sitios de este
    const tiles = Array.from({ length: n }, (_, i) => i + 1).map((z) => {
      const list = zoneSites[z] || [];
      const minerals = [...new Set(list.filter((x) => x.usable).map((x) => mnName(x.mineral || x.type)).filter(Boolean))];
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
  const rigCtl = `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;flex:none;width:92px"><span class="eb dim" style="text-align:center;white-space:normal;line-height:1.3">Distancia<br>mínima</span><button type="button" class="pg" data-rigmin="5">+</button><span class="num" style="font-size:22px;text-align:center">${ui.prefs.rigMin || 75} m</span><button type="button" class="pg" data-rigmin="-5">−</button></div>`;
  let guide;
  if (!pos) guide = '<div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin posición</span><span style="font-size:14px">La guía funciona en la superficie de un planeta.</span></div>';
  else {
    const near = gh[0];
    const info = near ? `<span class="eb cyan">Siguiente: sitio de la vez anterior</span><span class="soft" style="font-size:14px">a ${fmtDist(near.dist)}, ${turnText(near.rel)} ${turnArrow(near.rel)}${g && g.nearest ? (g.ok ? ' · aquí se puede colocar ✔' : ` · aquí aún no: aléjate ${fmtDist(g.missing)} del taladro ${g.nearest.index}`) : ''}</span>`
      : g && g.nearest ? `<span class="eb ${g.ok ? 'cyan' : 'amber'}">${g.ok ? 'Puedes colocar aquí ✔' : 'Demasiado cerca ✖'}</span><span class="soft" style="font-size:14px">${g.ok ? `taladro ${g.nearest.index} a ${fmtDist(g.nearest.dist)} (mínimo ${g.minM} m)` : `aléjate ${fmtDist(g.missing)} del taladro ${g.nearest.index} (está a ${fmtDist(g.nearest.dist)})`}</span>`
      : '<span class="eb cyan">Sin taladros marcados</span><span class="soft" style="font-size:14px">Coloca el primero y pulsa «Taladro colocado aquí».</span>';
    guide = `<div style="display:flex;flex-direction:column;gap:8px;min-height:0">${rigMap(g || { rigs: [], minM: ui.prefs.rigMin || 75, northUp: false }, gh, inRhinoNow(s) ? (mv.analysis && mv.analysis.tips.length ? 250 : 290) : 420, rigCtl)}
      ${chamfBox(`<div style="display:flex;flex-direction:column">${info}</div>`, !!(!near && g && g.nearest && !g.ok))}</div>`;
  }
  const savedBox = pos && sv ? chamfBox(`<div style="display:flex;flex-direction:column;gap:6px"><span class="eb">Última vez en este cuerpo</span>
      <span class="soft" style="font-size:13px">${sv.count} taladro${sv.count === 1 ? '' : 's'} guardados hace ${sv.days} día${sv.days === 1 ? '' : 's'} · el yacimiento se recupera entre 21 y 28 días ${sv.ready ? '<b style="color:var(--cyan)">(ya puede estar listo)</b>' : `<b style="color:var(--amber)">(aún faltan ~${21 - sv.days} días)</b>`}</span>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="tab ${gh.length ? '' : 'on'}" data-rig="load">Cargar sitios anteriores</button><button type="button" class="tab" data-rig="forget">Olvidar</button></div></div>`) : '';
  // --- Destino elegido: el que sigue la brújula; si no hay, el que tocaste en la lista
  const tg = s.surfaceTarget;
  const chosen = (list) => (tg ? list.find((x) => x.lat === tg.lat && x.lon === tg.lon) : null) || list.find((x) => `${x.lat},${x.lon}` === ui.mineSite) || null;
  const mouseBtn = ui.prefs.rigButton || 'middle';
  const mouseRow = `<div class="in mine-mouse" style="padding:8px 12px;display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span class="eb">Marcar taladro con el ratón</span>${[['middle', 'Central'], ['back', 'Lateral atrás'], ['forward', 'Lateral adelante'], ['off', 'No']].map(([id, n]) => `<button type="button" class="tab small${mouseBtn === id ? ' on' : ''}" data-set="rigButton" data-val="${id}">${n}</button>`).join('')}<span class="soft" style="font-size:12px">mantener 1 s = marcar · doble clic = deshacer (en el juego)</span></div>`;
  const cardOf = chosen(mv.sites || []);
  const cd = cardOf && cardOf.card;
  const cell = (l, v2) => `<div class="stat" style="padding:6px 10px"><span class="eb">${l}</span><span class="num" style="font-size:18px">${v2}</span></div>`;
  const siteCard = cd ? `<div class="in mine-card" style="padding:10px 14px;display:flex;flex-direction:column;gap:8px"><span class="eb cyan">Ficha del sitio elegido</span><span class="va" style="font-size:17px">${esc(mnName(cd.mineral))}${cd.zone != null ? ` · Zona ${cd.zone}` : ''}</span>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${cell('Precio', cd.price ? `${nf(cd.price)} Cr/t` : '—')}${cell('Máx. taladros', cd.maxRigs ? nf(cd.maxRigs) : '—')}${cell('Valor por vuelta', cd.lapValue ? (cd.lapValue >= 1e6 ? `${nf(cd.lapValue / 1e6, 1)} M Cr` : `${nf(cd.lapValue)} Cr`) : '—')}${cell('Terreno', cd.terrain ? esc(cd.terrain) : '—')}</div>
      <span class="soft" style="font-size:12px">${web.configured ? 'Con lo que da la flota para este sitio; lo que la web no da, con lo que tú has minado.' : 'Calculada con lo que tú has minado y vendido.'}${cd.price ? (cd.priceSrc === 'venta' ? ' Precio: tu última venta.' : '') : ' El precio aparece cuando vendas este mineral.'}</span></div>` : '';
  const guideCard = `<section class="pn card mine-col" style="min-height:0;overflow-x:hidden;overflow-y:auto;scrollbar-gutter:stable">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Guía de taladros</span><span class="eb dim">${mv.marked || 0} colocados${gh.length ? ` · ${gh.length} por colocar` : ''}${mv.known ? ` · ${mv.known} recogidos` : ''}</span></div>
      ${guide}
      <button type="button" class="plot-btn skin" data-rig="add" style="width:100%" ${pos ? '' : 'disabled'}>Taladro colocado aquí</button>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="tab" data-rig="undo" ${mv.marked || mv.known ? '' : 'disabled'}>Quitar último</button><button type="button" class="tab" data-rig="clear" ${mv.marked || mv.known || gh.length ? '' : 'disabled'}>Borrar todos los círculos</button></div>
      ${savedBox}
      ${inRhinoNow(s) ? `${mouseRow}${siteCard}` : ''}
    </section>`;

  // --- Sitios de la flota: radar + lista para elegir
  let sitesBody;
  let radar = '';
  let pickedInfo = '';
  if (!pos && !T) {
    sitesBody = '<div class="empty">Aparecen al acercarte a un planeta o al fijarlo como destino.</div>';
  } else if (web.configured && web.status && !mv.sites) {
    sitesBody = `<div class="empty" style="flex-direction:column;gap:8px"><span class="red">${esc(web.status)}</span><button type="button" class="tab small" data-skull="refresh">Reintentar</button></div>`;
  } else if (!mv.sites) {
    sitesBody = web.configured ? '<div class="empty">Buscando los sitios de la flota…</div>' : MINE_NO_SITES;
  } else {
    const gz = T && T.selected != null ? T.selected : null; // la zona que tienes fijada en el juego va primero
    const list0 = ui.mineZone != null ? mv.sites.filter((x) => x.zone === ui.mineZone) : mv.sites;
    const list = gz == null ? list0 : [...list0.filter((x) => x.zone === gz), ...list0.filter((x) => x.zone !== gz)];
    const key = (x) => `${x.lat},${x.lon}`;
    const sel = list.find((x) => key(x) === ui.mineSite) || null;
    const bigRadar = true;
    if (list.some((x) => x.dist != null)) radar = bigRadar ? `<div style="display:grid;grid-template-columns:minmax(0,1fr) 190px;gap:10px;align-items:start;min-width:0">${siteRadar(list, sel, pos, true, (s.status.flags && s.status.flags.isInSRV) ? 360 : 500, null, s.status.heading)}${radarSide(list, sel)}</div>` : siteRadar(list, sel, pos, false);
    if (sel && sel.dist != null) pickedInfo = `<div class="in" style="padding:8px 12px;border-color:#ffd23f"><span class="eb" style="color:#ffd23f">→ ${esc(mnName(sel.mineral || sel.type || '?'))}${sel.zone != null ? ` · zona ${sel.zone}` : ''}</span><br><span class="va">${fmtDist(sel.dist)}</span> <span class="soft" style="font-size:14px">· ${turnText(sel.rel)} ${turnArrow(sel.rel)}</span></div>`;
    const _pg_sites = fitN('sites', SKULL_PAGE); const pages = Math.max(1, Math.ceil(list.length / _pg_sites));
    ui.sitesPage = Math.min(ui.sitesPage, pages - 1);
    sitesBody = list.length ? list.slice(ui.sitesPage * _pg_sites, (ui.sitesPage + 1) * _pg_sites).map((x) => `
      <div class="chamf" style="${sel && key(x) === key(sel) ? `background:${ACCENT};filter:drop-shadow(0 0 6px rgba(255,77,109,.55))` : ''}"><div style="display:grid;grid-template-columns:minmax(0,1fr) auto auto${x.own ? ' auto' : ''};gap:10px;align-items:center;padding:6px 14px">
        <span style="display:flex;flex-direction:column;min-width:0${x.usable ? '' : ';opacity:.55'}"><span class="va nowrap" style="font-size:16px">${sel && key(x) === key(sel) ? '★ ' : ''}${esc(mnName(x.mineral || x.type || '?'))}${x.rigs ? ` ×${x.rigs}` : ''}</span><span class="eb dim nowrap" style="font-size:10px">${[x.zone != null ? `Zona ${x.zone}` : '', x.depleted ? 'Agotado' : x.notWorth ? 'No rentable' : ''].filter(Boolean).join(' · ')}${gz != null && x.zone === gz ? ' · ★ FIJADA EN EL JUEGO' : ''}${x.own ? ' · PROPIO' : ''}${x.dist != null ? ` · ${turnText(x.rel)}` : ''}</span></span>
        <span class="num" style="font-size:16px${x.usable ? '' : ';opacity:.55'}">${x.dist != null ? `${fmtDist(x.dist)} ${turnArrow(x.rel)}` : '—'}</span>
        <button type="button" class="tab small ${sel && key(x) === key(sel) ? 'on' : ''}" data-minesite="${x.lat},${x.lon}" title="Elegir este sitio: el radar lo marca y la brújula de la nave apunta a él">${sel && key(x) === key(sel) ? 'Objetivo' : 'Elegir'}</button>${x.own ? `<button type="button" class="tab small" data-sitedel="${esc(x.id)}" title="Borrar este sitio (es tuyo)" aria-label="Borrar este sitio">✕</button>` : ''}
      </div></div>`).join('') + `<span style="display:flex;justify-content:flex-end">${pager2('sites', ui.sitesPage, pages)}</span>` : (web.configured ? '<div class="empty">La flota no tiene sitios en este cuerpo todavía.</div>' : MINE_NO_SITES);
  }
  // --- Marcar el sitio donde estás y mandarlo a la web de la flota
  const mk = ui.mark = ui.mark || { rigs: 3, amount: 'Alta', density: 'Alta', one: false, mineral: '' };
  const sg = mv.suggest; // lo minado aquí rellena mineral y taladros, hasta que los cambies tú
  if (sg) { if (!mk.ownMineral && MINERALS.some(([id]) => id === sg.mineral)) mk.mineral = sg.mineral; if (!mk.ownRigs && sg.rigs) mk.rigs = sg.rigs; }
  const chips = (key, vals) => `<span style="display:flex;gap:6px;flex-wrap:wrap">${vals.map((x) => `<button type="button" class="tab small${String(mk[key]) === String(x) ? ' on' : ''}" data-mark="${key}:${x}">${x}</button>`).join('')}</span>`;
  const zoneNow = mv.zone ?? (live && live.siteSignal) ?? '';
  const markForm = `<div style="display:flex;flex-direction:column;gap:8px;min-height:0">
      <span class="soft" style="font-size:14px">Guarda el sitio donde estás ahora${web.configured ? ' (en la app y en la web de la flota)' : ' (en la app: sale en la lista, el radar y el overlay)'}${pos ? '' : '; hace falta estar en la superficie'}.</span>
      <div class="in" style="display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 12px;align-items:center;padding:10px 14px">
        <span class="eb">Mineral</span><select id="mark-mineral" class="search" style="height:36px">${['<option value="">Elige…</option>'].concat(MINERALS.map(([id, n]) => `<option value="${id}"${mk.mineral === id ? ' selected' : ''}>${esc(n)}</option>`)).join('')}</select>
        <span class="eb">Zona</span><input id="mark-zone" class="search" type="text" inputmode="numeric" maxlength="2" value="${ui.markZone != null ? ui.markZone : zoneNow}" placeholder="—" style="height:36px;width:90px">
        <span class="eb">Taladros</span><span style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${chips('rigs', [1, 2, 3, 4, 5, 6])}<button type="button" class="tab small${mk.one ? ' on' : ''}" data-mark="one:${!mk.one}" title="Solo cabe un taladro: se marca sin desplegarlo">Solo cabe 1</button></span>
        <span class="eb">Cantidad</span>${chips('amount', AMOUNTS)}
        <span class="eb">Densidad</span>${chips('density', DENSITIES)}
      </div>
      ${ui.markMsg ? `<span class="${ui.markMsg.ok ? 'cyan' : 'red'}" style="font-size:13px">${esc(ui.markMsg.text)}</span>` : ''}
      <div style="display:flex;gap:8px"><button type="button" class="tab" data-mark="send"${pos ? '' : ' disabled'}>${web.configured ? 'Guardar y enviar a la flota' : 'Guardar sitio'}</button><button type="button" class="tab" data-mark="close">Cancelar</button></div>
    </div>`;
  // --- Estás en un sitio agotado: si ves que se ha regenerado, se vuelve a marcar (a la flota, si la hay)
  const dep = (mv.sites || []).filter((x) => x.depleted && x.dist != null && x.dist <= 150 && !(ui.regenNo || []).includes(`${x.lat},${x.lon}`)).sort((a, b) => a.dist - b.dist)[0] || null;
  const amt = ui.regenAmount || 'Alta';
  const den = ui.regenDensity || (dep && DENSITIES.includes(dep.density) ? dep.density : 'Alta');
  const regenChips = (label, op, cur) => `<span class="eb">${label}</span>${DENSITIES.map((v2) => `<button type="button" class="tab small${cur === v2 ? ' on' : ''}" data-regen="${op}:${v2}">${v2}</button>`).join('')}`;
  const regenMsg = ui.regenMsg ? `<span class="${ui.regenMsg.ok ? 'cyan' : 'red'}" style="font-size:13px">${esc(ui.regenMsg.text)}</span>` : '';
  const regenCard = dep ? `<div class="in mine-regen" style="padding:8px 12px;display:flex;flex-direction:column;gap:6px;border-color:var(--cyan);flex:none">
      <span class="eb cyan">Estás en un sitio agotado · a ${fmtDist(dep.dist)}</span>
      <span class="va" style="font-size:17px">${esc(mnName(dep.mineral || dep.type || '?'))}${dep.rigs ? ` ×${dep.rigs}` : ''}${dep.zone != null ? ` · Zona ${dep.zone}` : ''}</span>
      <span class="soft" style="font-size:12px">Si ves que se ha regenerado, márcalo con la cantidad que hay${web.configured ? ' (se avisa a la flota)' : ''}. Si sigue agotado, no se envía nada.</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${regenChips('Cantidad', 'amount', amt)}<span style="width:8px"></span>${regenChips('Densidad', 'density', den)}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><button type="button" class="tab small" data-regen="send:${dep.lat},${dep.lon}">Está regenerado: ${web.configured ? 'marcar y enviar' : 'marcar'}</button><button type="button" class="tab small" data-regen="no:${dep.lat},${dep.lon}">Sigue agotado</button></div>
      ${regenMsg}</div>` : regenMsg;
  const zoneChips = ui.mineZone != null ? '<button type="button" class="tab small" data-minezone="0">Todas las zonas</button>' : '';
  const sitesCard = `<section class="pn card mine-col" style="min-height:0;overflow:hidden">
      <div class="mine-head"><span class="ti" style="font-size:16px">${web.configured ? 'Sitios de la flota' : 'Mis sitios'}${ui.mineZone != null ? ` · zona ${ui.mineZone}` : ''}</span>${zoneChips}<span class="mine-ctl">${rangeChipsHtml()}${ovChip('radarOverlay', 'radar')}${web.configured ? '<span style="display:flex;gap:6px;flex:none"><button type="button" class="tab small" data-skull="web">Web Skullmining</button></span>' : ''}</span></div>
      ${`${radar}${bigRadarOn(radar) ? '' : pickedInfo}
      ${dep ? regenCard : `${regenCard}<div data-fitlist="sites" style="display:flex;flex-direction:column;gap:4px;min-height:0">${sitesBody}</div>`}`}
    </section>`;

  // --- Rhino: radar con la exploración (siempre); la flota solo añade sitios, lista y botones
  const ex = mv.explore || null;
  let radarCardRhino = '';
  if (inRhinoNow(s)) {
    const flist = mv.sites ? (ui.mineZone != null ? mv.sites.filter((x) => x.zone === ui.mineZone) : mv.sites) : [];
    const fkey = (x) => `${x.lat},${x.lon}`;
    const fsel = chosen(flist);
    const exr = ex ? { ...ex, range: radarRangeM() || ex.autoRange || null } : null;
    const ctr = (l, v2, c) => `<div style="display:flex;justify-content:space-between;align-items:baseline"><span class="soft" style="font-size:12px">${l}</span><span class="num ${c || ''}" style="font-size:15px">${v2}</span></div>`;
    const exBox = chamfBox(`<span class="eb">Exploración</span>${ex ? `<div style="margin-top:4px">${ctr('Recorrido', `${nf(ex.km2, 1)} km²`, 'cyan')}${ex.pct != null ? ctr('Del sitio', `${ex.pct} %`, ex.pct >= 90 ? 'cyan' : '') : ''}${ex.borderM ? ctr('Radio', fmtDist(ex.borderM)) : ''}${ex.center ? ctr('Centro', ex.center.src === 'plugin' ? 'del plugin' : 'marcado') : ctr('Centro', 'sin marcar', 'amber')}</div>` : '<br><span class="soft" style="font-size:12px">Conduce y se irá pintando.</span>'}`);
    const side = `<div style="display:flex;flex-direction:column;gap:8px">${exBox}${fsel ? chamfBox(`<span class="eb" style="color:${ACCENT}">Sitio seleccionado</span><br><span class="va" style="font-size:16px">${esc(mnName(fsel.mineral || fsel.type || '?'))}${fsel.rigs ? ` ×${fsel.rigs}` : ''}</span><div style="margin-top:4px">${ctr('Distancia', fsel.dist != null ? fmtDist(fsel.dist) : '—')}${ctr('Rumbo', fsel.rel != null ? `${Math.round(Math.abs(fsel.rel))}° ${turnArrow(fsel.rel)}` : '—')}</div>`, true) : ''}${chamfBox(`<span class="eb">Leyenda</span><br><span style="font-size:12px;color:var(--cyan)">▮ terreno recorrido</span><br><span style="font-size:12px;color:var(--nv-hi, var(--amber))">✛ centro · ◌ borde</span><br><span style="font-size:12px;color:var(--text)">┈ círculos a recorrer</span>`)}${radarOptsBox()}</div>`;
    const rangeChips = rangeChipsHtml();
    const fleetBtns = web.configured ? '<button type="button" class="tab small" data-skull="web">Web Skullmining</button>' : '';
    const acts = `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px"><button type="button" class="tab" data-explore="center" ${pos ? '' : 'disabled'}>Marcar centro aquí</button><button type="button" class="tab" data-explore="border" ${pos && ex && ex.center ? '' : 'disabled'} title="${ex && ex.center ? 'Ponte en el borde exterior del sitio' : 'Marca primero el centro'}">Marcar borde aquí</button><button type="button" class="tab" data-explore="clear" ${ex && ex.pts && ex.pts.length ? '' : 'disabled'}>${ui.exClear ? '¿Seguro? Pulsa otra vez' : 'Borrar exploración'}</button><button type="button" class="tab${ui.markOpen ? ' on' : ''}" data-mark="${ui.markOpen ? 'close' : 'open'}" title="Guarda el sitio donde estás: sale en la lista, el radar y el overlay">Marcar este sitio</button></div>`;
    const flistHtml = mv.sites ? flist.map((x) => `<div class="chamf" style="${fsel && fkey(x) === fkey(fsel) ? `background:${ACCENT}` : ''}"><div style="display:grid;grid-template-columns:minmax(0,1fr) auto auto${x.own ? ' auto' : ''};gap:10px;align-items:center;padding:6px 14px"><span class="va nowrap" style="font-size:16px">${esc(mnName(x.mineral || x.type || '?'))}${x.rigs ? ` ×${x.rigs}` : ''} <span class="eb dim" style="font-size:10px">${x.zone != null ? `Zona ${x.zone}` : ''}</span></span><span class="num" style="font-size:16px">${x.dist != null ? `${fmtDist(x.dist)} ${turnArrow(x.rel)}` : '—'}</span><button type="button" class="tab small" data-minesite="${x.lat},${x.lon}">${fsel && fkey(x) === fkey(fsel) ? 'Objetivo' : 'Elegir'}</button>${x.own ? `<button type="button" class="tab small" data-sitedel="${esc(x.id)}" title="Borrar este sitio (es tuyo)" aria-label="Borrar este sitio">✕</button>` : ''}</div></div>`).join('') : '';
    radarCardRhino = `<section class="pn card mine-col" style="min-height:0;overflow:hidden"><div class="mine-head"><span class="ti" style="font-size:16px">${web.configured ? 'Radar' : 'Radar · mis sitios'}</span><span class="mine-ctl">${ovChip('radarOverlay', 'radar')}${rangeChips}</span></div>
      ${ui.markOpen ? '' : `<div class="mine-guide" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span class="eb">Guiar a</span><button type="button" class="tab small${ui.prefs.mineGuide === 'manual' ? '' : ' on'}" data-mineguide="auto">Rentable más cercano</button><button type="button" class="tab small${ui.prefs.mineGuide === 'manual' ? ' on' : ''}" data-mineguide="manual">El que yo elija</button><span class="soft" style="font-size:13px">la brújula y los overlays siguen este destino</span></div>`}
      ${ui.markOpen ? markForm : `<div class="rd-fit" style="display:grid;grid-template-columns:minmax(0,1fr) 190px;gap:10px;align-items:start;min-width:0">${siteRadar(flist, fsel, pos, true, 560, exr, s.status.heading)}${side}</div>${acts}${dep ? regenCard : `${regenCard}<div data-fitlist="rhino" style="display:flex;flex-direction:column;gap:4px;flex:0 1 auto;min-height:88px;max-height:200px;overflow-y:auto;scrollbar-gutter:stable;padding-right:2px">${flistHtml}</div>`}${fleetBtns ? `<div style="display:flex;gap:8px;justify-content:flex-end">${fleetBtns}</div>` : ''}`}</section>`;
  }

  // --- Modo Rhino: franja de sesión + guía de taladros + sitios. Modo nave: brújula + sitios.
  const inRhino = !!(s.status.flags && s.status.flags.isInSRV);
  if (inRhino) {
    const zone = live ? (mv.zone ?? live.siteSignal ?? (k.zoneTarget && k.zoneTarget.body === live.body ? k.zoneTarget.index : null)) : null;
    const an = mv.analysis;
    const st = (l, v2, c) => `<div class="stat" style="padding:6px 12px"><span class="eb">${l}</span><span class="num ${c || ''}" style="font-size:22px">${v2}</span></div>`;
    const src = k.liveSrc === 'app' ? 'Grabada por ED BUBBLE · sin plugin' : 'Grabada por el plugin de EDMC';
    const strip = !live
      ? `<section class="pn card" style="min-height:0;padding:10px 14px;display:flex;flex-direction:row;align-items:center;gap:14px"><span class="ti" style="font-size:16px">Sesión con el Rhino</span><span class="soft" style="font-size:14px">Sin sesión en curso: empieza a minar y aparece aquí.</span></section>`
      : `<section class="pn card" style="min-height:0;padding:10px 14px;gap:8px">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px"><span style="min-width:0"><span class="ti" style="font-size:16px">Sesión con el Rhino</span> <span class="va nowrap" style="font-size:16px;margin-left:12px">${esc(live.body || '—')}</span> <span class="eb cyan" style="margin-left:12px">${src}</span></span><span class="eb ${zone == null ? 'amber' : 'dim'}">${zone == null ? 'Zona desconocida · fíjala como destino en el juego' : `Zona ${zone}`}${live.terrain ? ` · terreno ${esc(live.terrain)}` : ''}${live.perCollection ? ` · ${nf(live.perCollection, 1)} t por recogida` : ''}</span></div>
        <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr)) minmax(0,1.5fr);gap:8px">${st('Taladros', nf(live.rigs ?? 0))}${st('Recogidas', nf(live.collections ?? 0))}${st('Toneladas', nf(live.tonnes), 'cyan')}${st('t / hora', live.perHour != null ? nf(live.perHour, 0) : '—')}${st('Últimos 10 min', an ? `+${nf(an.last10)} t` : '—', 'cyan')}${st('Ciclo', an && an.cycleS ? `${nf(an.cycleS / 60, 1)} min` : '—')}${st('Traspasos', an ? nf(an.transfers) : '—')}<div class="stat" style="padding:6px 12px"><span class="eb">Mineral</span><span class="va nowrap" style="font-size:17px">${live.byType.slice(0, 3).map((x) => `${esc(x.name)} ${nf(x.tonnes)} t`).join(' · ') || 'Aún nada refinado'}</span></div></div>
        ${an && an.tips.length ? `<div style="display:grid;grid-template-columns:repeat(${an.tips.length},minmax(0,1fr));gap:8px">${an.tips.map((t) => `<div class="chamf" style="display:flex${t.warn ? `;background:${ACCENT}` : ''}"><div style="flex:1;padding:6px 12px;display:flex;gap:10px;align-items:center"><span style="color:${t.warn ? ACCENT : 'var(--cyan)'};font-size:16px">${t.kind === 'route' ? '◆' : t.kind === 'pause' ? '●' : '▲'}</span><span style="font-size:14px">${esc(t.text)}</span></div></div>`).join('')}</div>` : ''}
      </section>`;
    return `<div class="mine-grid" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);gap:12px;flex:1;min-height:0"><div style="grid-column:1/-1;display:flex;flex-direction:column">${strip}</div>${guideCard}${radarCardRhino}</div>`;
  }
  const nav = v.surfaceNav;
  const compassCard = `<section class="pn card" style="min-height:0;overflow:hidden"><div style="display:flex;align-items:center;min-height:34px"><span class="ti" style="font-size:16px;flex:1">Brújula${nav && nav.sameBody && web.configured ? ' · al sitio elegido' : ''}</span><span class="mine-ctl">${nav ? '<button type="button" class="tab small" data-coord="clear" title="Quita el destino: la brújula y su overlay se apagan">Quitar destino</button>' : ''}${ovChip('brujulaOverlay', 'brújula')}</span></div>
      ${nav ? compassBlock(s, nav, 500, true) : '<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin destino</span><span style="font-size:14px">' + (v.navTarget && v.navTarget.name ? `Destino: ${esc(v.navTarget.name)}. La brújula arranca al entrar en órbita del planeta.` : web.configured ? 'Elige un sitio de la flota y la brújula te lleva hasta él al entrar en órbita.' : 'Fija un destino en el juego y la brújula te lleva hasta él al entrar en órbita.') + '</span></div>'}</section>`;
  return `<div class="mine-grid" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;flex:1;min-height:0">${compassCard}${sitesCard}</div>`;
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
        <div style="grid-column:1/-1">${stat('Bodega', cap ? `${nf(used)} / ${nf(cap)} t` : nf(used), cap && used >= cap ? 'amber' : '')}</div>${stat('Prospectores lanzados', nf(m.drones ? m.drones.prospector : 0))}${stat('Recolectores lanzados', nf(m.drones ? m.drones.collection : 0))}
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
      <span class="num soft" style="font-size:13px">${x.at ? new Date(x.at).toLocaleTimeString(numLoc(), { hour: '2-digit', minute: '2-digit' }) : ''}</span></div>`;
  }).join('') : '<div class="empty">Sin prospecciones desde el despegue.</div>';
  return `<div class="mine-grid" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;flex:1;min-height:0">
    <section class="pn card" style="min-height:0"><span class="ti" style="font-size:16px">Última prospección</span>${pros}</section>
    <section class="pn card" style="min-height:0"><span class="ti" style="font-size:16px">Esta sesión</span>${sess}</section>
    <section class="pn card" style="min-height:0"><div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Prospecciones</span>${pager2('prosp', ui.prospPage, pages)}</div><div style="display:flex;flex-direction:column;gap:4px">${hist}</div></section>
  </div>`;
}

async function markAction(a) {
  const mk = ui.mark;
  const m = document.getElementById('mark-mineral'); if (m && m.value !== mk.mineral) { mk.mineral = m.value; mk.ownMineral = true; }
  const z = document.getElementById('mark-zone'); if (z) ui.markZone = z.value;
  if (a === 'open') { ui.markOpen = true; ui.markMsg = null; ui.markZone = null; }
  else if (a === 'close') { ui.markOpen = false; ui.markZone = null; mk.ownMineral = false; mk.ownRigs = false; }
  else if (a === 'send') {
    ui.markMsg = { ok: true, text: 'Enviando…' }; render();
    const r = await window.edbubble.skullMark({ mineral: mk.mineral, zone: ui.markZone, rigs: mk.rigs, amount: mk.amount, density: mk.density, one_rig: mk.one });
    if (r.ok) ui.markZone = null;
    ui.markMsg = r.ok ? { ok: true, text: r.local ? 'Sitio guardado' : 'Sitio guardado y enviado a la flota' } : { ok: false, text: r.error };
  } else { const [k, v] = a.split(':'); mk[k] = k === 'one' ? v === 'true' : k === 'rigs' ? Number(v) : v; if (k === 'rigs') mk.ownRigs = true; }
  render();
}
async function regenAction(a) {
  const i = a.indexOf(':'); const op = a.slice(0, i); const v = a.slice(i + 1);
  if (op === 'amount') { ui.regenAmount = v; ui.regenMsg = null; }
  else if (op === 'density') { ui.regenDensity = v; ui.regenMsg = null; }
  else if (op === 'no') { ui.regenNo = [...(ui.regenNo || []), v]; ui.regenMsg = null; }
  else {
    ui.regenMsg = { ok: true, text: 'Enviando…' }; render();
    const r = await window.edbubble.skullMark({ regen: v, amount: ui.regenAmount || 'Alta', density: ui.regenDensity || null });
    if (r && r.ok) { ui.regenAmount = null; ui.regenDensity = null; }
    ui.regenMsg = r && r.ok ? { ok: true, text: r.local ? 'Sitio marcado como regenerado' : 'Marcado como regenerado y enviado a la flota' } : { ok: false, text: (r && r.error) || 'No se pudo marcar' };
    setTimeout(() => { ui.regenMsg = null; render(); }, 8000);
  }
  render();
}
async function skullAction(a) {
  const api = window.edbubble; ui.skullMsg = null;
  if (a === 'connect') { const r = await api.skullConnect(); if (!r.ok) ui.skullMsg = r.error; ui.skull = await api.skull(); }
  else if (a === 'save') { const r = await api.skullSet(document.getElementById('skull-url').value, document.getElementById('skull-token').value); if (!r.ok) ui.skullMsg = r.error; ui.skull = await api.skull(); }
  else if (a === 'disconnect') { await api.skullDisconnect(); ui.skull = await api.skull(); }
  else if (a === 'refresh') await api.skullRefresh();
  else if (a === 'web') await api.openSkullWeb();
  render();
}
