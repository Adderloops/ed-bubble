'use strict';

/* ---------- Exobiología: muestreo en curso con minimapa, este cuerpo, este sistema y lo que llevas ---------- */
const BIO_GENUS = { Bacterial: 'Bacterium', Fonticulus: 'Fonticulua', Shrubs: 'Frutexa', Tussocks: 'Tussock', Cactoid: 'Cactoida', Clypeus: 'Clypeus', Conchas: 'Concha', Electricae: 'Electricae', Fumerolas: 'Fumerola', Fungoids: 'Fungoida', Osseus: 'Osseus', Recepta: 'Recepta', Stratum: 'Stratum', Tubus: 'Tubus', Aleoids: 'Aleoida', Vents: 'Amphora Plant', Sphere: 'Luteolum Anemone', Cone: 'Bark Mounds', Brancae: 'Brain Trees', Ground_Struct_Ice: 'Crystalline Shards', Tubers: 'Roseum Sinuous Tubers' };
const BIO_RANGE = { Bacterial: 500, Fonticulus: 500, Shrubs: 150, Tussocks: 200, Cactoid: 300, Clypeus: 150, Conchas: 150, Electricae: 1000, Fumerolas: 100, Fungoids: 300, Osseus: 800, Recepta: 150, Stratum: 500, Tubus: 800, Aleoids: 150, Vents: 100, Sphere: 100, Cone: 100, Brancae: 100, Ground_Struct_Ice: 100, Tubers: 100 };
const variantColour = (v) => (v && / - /.test(v) ? String(v).split(' - ').slice(1).join(' - ') : v || '');
const genusKeyId = (k) => String(k || '').replace(/^\$Codex_Ent_|_Genus_Name;$/g, '');
const genusName = (g) => BIO_GENUS[genusKeyId(g.key)] || g.name || genusKeyId(g.key);
/** Valor base de una especie si se sabe (ventas tuyas o Spansh). */
const bioValue = (s, name) => { const V = (s.exploration && s.exploration.bioValues) || {}; return name ? V[`n:${String(name).trim().toLowerCase()}`] ?? null : null; };
const fmtCrShortM = (n) => (n == null ? t('¿?') : n >= 1e6 ? `${nf(n / 1e6, 1)} M` : `${nf(n / 1e3, 0)} k`);
const fmtM = (m) => (m == null ? '—' : m >= 1000 ? `${nf(m / 1000, 2)} km` : `${nf(m, 0)} m`);
function haversine(a, b, R) {
  const r = (d) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Valor posible de un cuerpo con sus especies posibles: por género, la más barata y la más cara; suma de los géneros. */
function bioEstimate(s, pred, n) {
  if (!pred || !pred.length) return null;
  const by = {};
  for (const p of pred) { const v = bioValue(s, p.species); const g = by[p.genus] || (by[p.genus] = { min: null, max: null, unknown: false }); if (v == null) { g.unknown = true; continue; } g.min = g.min == null ? v : Math.min(g.min, v); g.max = g.max == null ? v : Math.max(g.max, v); }
  const gs = Object.values(by);
  const known = gs.filter((g) => g.max != null);
  if (!known.length) return null;
  // con n señales solo hay n géneros: los n más caros (máximo) y los n más baratos (mínimo)
  const k = Math.min(n || known.length, known.length);
  const max = known.map((g) => g.max).sort((a, b) => b - a).slice(0, k).reduce((x, y) => x + y, 0);
  const min = known.map((g) => g.min).sort((a, b) => a - b).slice(0, k).reduce((x, y) => x + y, 0);
  return { min, max, unknown: gs.some((g) => g.unknown), genera: gs.length };
}
/* ---------- iconos de las plantas (uno por género) y leyenda ---------- */
// Dibujados en una rejilla de 24×24, solo con trazo: toman el color que se les da. Clave = género del diario ($Codex_Ent_<clave>_…).
const BIO_GLYPH = {
  Bacterial: '<circle cx="9" cy="10" r="4"/><circle cx="16.5" cy="14.5" r="4.5"/><circle cx="8" cy="18.5" r="2.2"/><circle cx="17" cy="6" r="1.6"/>',
  Fonticulus: '<path d="M12 21v-9"/><path d="M5 12a7 6 0 0 1 14 0z"/><path d="M8 5l1 2.5M12 3v4M16 5l-1 2.5"/>',
  Shrubs: '<path d="M12 21v-10M12 16l-5-4M12 14l5-5M12 11l-3-5M12 11l3-4"/><circle cx="6.5" cy="11" r="2"/><circle cx="17.5" cy="8" r="2"/><circle cx="8.5" cy="5" r="2"/><circle cx="15.5" cy="5" r="1.8"/>',
  Tussocks: '<path d="M12 21C12 14 11 9 8 4M12 21c0-8 1-13 5-17M12 21c-2-5-5-8-9-9M12 21c2-5 5-8 9-9"/>',
  Cactoid: '<path d="M10 21V6a2 2 0 0 1 4 0v15M10 15H7a2 2 0 0 1-2-2V9M14 12h3a2 2 0 0 0 2-2V7M6 21h12"/>',
  Clypeus: '<path d="M3 17a9 9 0 0 1 18 0z"/><path d="M12 8v9M7.5 17c0-4 1.8-7 4.5-9M16.5 17c0-4-1.8-7-4.5-9M3 20.5h18"/>',
  Conchas: '<path d="M12 20L4 10a9 9 0 0 1 16 0z"/><path d="M12 20V6M12 20L8 7M12 20l4-13"/>',
  Electricae: '<path d="M13.5 3L6 13.5h5L10 21l8-11h-5z"/>',
  Fumerolas: '<path d="M8 21l1.2-9h5.6L16 21z"/><path d="M12 10c-2.5-2 2-3.5 0-7M16 9c-1.5-2 2-2.5 1-5.5"/>',
  Fungoids: '<path d="M3.5 12a8.5 7 0 0 1 17 0z"/><path d="M9.5 12v8h5v-8"/><circle cx="8" cy="9" r=".8"/><circle cx="14" cy="7.5" r=".8"/>',
  Osseus: '<path d="M7 17L17 7"/><circle cx="5.5" cy="18.5" r="2"/><circle cx="8" cy="20.5" r="1.8"/><circle cx="18.5" cy="5.5" r="2"/><circle cx="16" cy="3.5" r="1.8"/>',
  Recepta: '<path d="M5 9h14l-2.2 8a4.8 4.8 0 0 1-9.6 0z"/><path d="M12 3.5V9M8 5l1.6 4M16 5l-1.6 4"/>',
  Stratum: '<path d="M3 7.5c3-2 5 2 9 0s6-2 9 0M3 12.5c3-2 5 2 9 0s6-2 9 0M3 17.5c3-2 5 2 9 0s6-2 9 0"/>',
  Tubus: '<path d="M9 21V7M15 21V7"/><ellipse cx="12" cy="7" rx="3" ry="1.7"/><path d="M9 14h6M9 18h6"/>',
  Aleoids: '<circle cx="12" cy="13" r="6"/><path d="M12 7V3M7.8 8.8L5 6M16.2 8.8L19 6M6 13H3M18 13h3"/>',
  Vents: '<path d="M9 3h6M10 3v3C6 7 5 11 5 14a7 7 0 0 0 14 0c0-3-1-7-5-8V3"/>',
  Sphere: '<circle cx="12" cy="12" r="3.5"/><path d="M12 8.5V3M12 15.5V21M8.5 12H3M15.5 12H21M9.5 9.5L6 6M14.5 14.5L18 18M14.5 9.5L18 6M9.5 14.5L6 18"/>',
  Cone: '<path d="M12 3L4 20.5h16z"/><path d="M7.8 14.5h8.4M10 9h4"/>',
  Brancae: '<path d="M12 21v-8"/><path d="M6 13.5a4 4 0 0 1 1-7.5 4.5 4.5 0 0 1 10 0 4 4 0 0 1 1 7.5z"/><path d="M12 6v7.5M9 9.5c1 1.2 2 1.2 3 0"/>',
  Ground_Struct_Ice: '<path d="M12 3l3.5 8-3.5 10-3.5-10z"/><path d="M4.5 21l3-8M19.5 21l-3-8"/>',
  Tubers: '<path d="M4.5 15c0-5 4-8 9-7 4 1 6 5 4 9-2 3-8 4-11 1-1-1-2-2-2-3z"/><path d="M12 8c0-2 1-4 3-5M9 9.5C8 7.5 6 6.5 4 6.5"/>',
};
const BIO_GLYPH_DEFAULT = '<path d="M12 3c5 3 7 8 4 13-1 2-3 3-4 5-1-2-3-3-4-5-3-5-1-10 4-13z"/><path d="M12 8v9"/>';
/** Género de una planta a partir de su nombre ("Cactoida Pullulanta") o de la clave del diario. */
function bioGenusOf(x) {
  const k = String(x || '');
  const m = /^\$Codex_Ent_(.+?)_(?:\d+_|Genus_)/.exec(k) || /^\$Codex_Ent_([A-Za-z]+)_/.exec(k);
  if (m) { const g = m[1]; return BIO_GLYPH[g] ? g : /^Ground/.test(g) ? 'Ground_Struct_Ice' : g; }
  const first = k.split(' ')[0].toLowerCase();
  const hit = Object.entries(BIO_GENUS).find(([, n]) => n.split(' ')[0].toLowerCase() === first || n.toLowerCase().includes(k.toLowerCase().split(' ').slice(0, 2).join(' ')));
  return hit ? hit[0] : null;
}
/** Icono de planta como SVG anidado (para meterlo dentro de otro SVG) o suelto. */
function bioGlyph(genus, size, color, extra) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"${extra || ''}>${BIO_GLYPH[genus] || BIO_GLYPH_DEFAULT}</svg>`;
}
/** Icono con halo oscuro, colocado en (x, y) dentro de un SVG. */
function bioGlyphAt(genus, x, y, size, color) {
  x = Number(x); y = Number(y);
  const h = size / 2; const R = h + 4;
  const hex = Array.from({ length: 6 }, (_, k) => `${(x + R * Math.cos(((60 * k - 90) * Math.PI) / 180)).toFixed(1)},${(y + R * Math.sin(((60 * k - 90) * Math.PI) / 180)).toFixed(1)}`).join(' ');
  return `<g><polygon points="${hex}" fill="#04101c" fill-opacity=".85" stroke="${color}" stroke-width="1.4"/><svg x="${(x - h).toFixed(1)}" y="${(y - h).toFixed(1)}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${BIO_GLYPH[genus] || BIO_GLYPH_DEFAULT}</svg></g>`;
}
const BIO_COL = { new: '#f0a443', cur: '#4be08a', curIn: '#ff5a5a', other: '#8fb4de', mark: '#ff5ac8', nuevo: '#b57bff' }; // nuevo: planta que no tienes en el códex
/* ---------- Resumen de plantas de un cuerpo (overlay de muestras y overlay de sistema; datos de core/sysplantas.js) ---------- */
const bioM = (v) => `${(v / 1e6).toLocaleString(numLoc(), { maximumFractionDigits: 2 })} M`;
const bioRange = (lo, hi) => (lo == null ? t('¿?') : lo === hi ? bioM(lo) : `${bioM(lo)} – ${bioM(hi)}`);
/** Barras de valor: 1 por debajo de 3 M, 2 por debajo de 7 M, 3 por debajo de 12 M y 4 por encima. */
const bioBars = (n) => `<span class="sy-b">${'■'.repeat(n)}<i>${'■'.repeat(4 - n)}</i></span>`;
function bioGenusLine(g) {
  const maybe = g.fresh && !g.confirmed && !g.done; // género aún sin confirmar con el DSS: solo es una posibilidad
  const col = g.done ? BIO_COL.other : maybe ? '#5cc8ff' : g.fresh ? BIO_COL.nuevo : '#cfd8e6';
  const what = g.done ? `<i>${esc(g.variant || '')}${g.variant ? ' · ' : ''}✓ analizada</i>` : maybe ? `<i>${t('☆ posible nueva')}</i>` : g.fresh ? '<i>★ nueva en tu códex</i>' : '';
  return `<div class="sy-g${maybe ? ' maybe' : g.fresh ? ' fresh' : ''}${g.done ? ' done' : ''}">${bioGlyph(g.key, 18, col)}<span class="sy-n"><b>${esc(g.species || g.name)}</b>${what}</span>${bioBars(g.bars)}<span class="sy-v">${bioRange(g.lo, g.hi)}</span></div>`;
}
/** Tarjeta de un cuerpo con plantas: título, un bloque por género (valor y barras) y estado. title = null -> «N · X señales» (overlay de sistema). */
function bioBodyCard(b, title) {
  const status = b.allDone ? t('✓ {a} de {b} analizadas', { a: b.doneN, b: b.signals }) : b.doneN ? t('{a} de {b} analizadas', { a: b.doneN, b: b.signals }) : b.genera.some((g) => !g.confirmed) ? t('géneros por confirmar con el DSS') : t('sin analizar');
  const sure = b.genera.some((g) => g.fresh && g.confirmed && !g.done); const maybeB = !sure && b.genera.some((g) => g.fresh && !g.done);
  const fresh = b.allDone ? '' : sure ? ' · ★ hay plantas nuevas para tu códex' : maybeB ? t(' · ☆ puede haber plantas nuevas') : '';
  const head = title || `${esc(b.short)}<small>${b.signals} señal${b.signals === 1 ? '' : 'es'}</small>`;
  const showRange = title ? b.hi != null : b.genera.length > 1 && b.hi != null;
  return `<div class="sy-c${b.allDone ? '' : sure ? ' fresh' : maybeB ? ' maybe' : ''}${b.allDone && !title ? ' done' : ''}"><div class="sy-h"><b>${head}</b>${showRange ? `<span>${bioRange(b.lo, b.hi)}</span>` : ''}</div>${b.genera.map(bioGenusLine).join('')}<i class="sy-s">${status}${fresh}</i></div>`;
}

/** Cuerpo en una sola línea (overlay de sistema, cuando estás en otro planeta): nombre, iconos de género, señales y rango de valor. */
function bioBodyRow(b) {
  const sure = b.genera.some((g) => g.fresh && g.confirmed && !g.done); const maybeB = !sure && b.genera.some((g) => g.fresh && !g.done);
  const icons = b.genera.map((g) => bioGlyph(g.key, 16, g.done ? BIO_COL.other : g.fresh && !g.confirmed ? '#5cc8ff' : g.fresh ? BIO_COL.nuevo : '#cfd8e6')).join('');
  return `<div class="sy-c sy-r${b.allDone ? '' : sure ? ' fresh' : maybeB ? ' maybe' : ''}${b.allDone ? ' done' : ''}"><b>${esc(b.short)}</b><span class="sy-i">${icons}</span><em>${b.allDone ? `${b.signals} señ.` : sure ? '<u>★ NUEVA</u>' : maybeB ? `<u class="mb">${t('☆ POSIBLE')}</u>` : `${b.signals} señ.`}</em><span class="sy-v">${b.hi ? bioRange(b.lo, b.hi) : t('¿?')}</span></div>`;
}
/** Bote de muestras con tres huecos: los llenos son las muestras tomadas (n de 3). Mide lo que una línea de texto. */
function bioVial(n) {
  const cells = [0, 1, 2].map((i) => `<rect x="5" y="${(20.5 - 6.8 * i).toFixed(1)}" width="12" height="5.4" rx="1.2" fill="${i < n ? '#3fe0a0' : 'rgba(207,216,230,.16)'}"${i < n ? ' style="filter:drop-shadow(0 0 3px #3fe0a0)"' : ''}/>`).join('');
  return `<svg class="sm-v" viewBox="0 0 22 32" width="23" height="32"><rect x="4" y="0.5" width="14" height="4" rx="1.4" fill="#cfd8e6"/><path d="M4.5 4.5h13v20.5a3.5 3.5 0 0 1-3.5 3.5h-6a3.5 3.5 0 0 1-3.5-3.5z" fill="rgba(4,10,18,.78)" stroke="#cfd8e6" stroke-width="1.5"/>${cells}</svg>`;
}
/** «2/3» resaltado + bote. */
const bioCount = (n) => `<span class="sm-c"><b>${n}/3</b>${bioVial(n)}</span>`;
/** Muestreo en curso (de la 1.ª a la 3.ª muestra): planta, tres puntos, mínimo, valor y si ya puedes tomar la siguiente. body = cuerpo de sysplantas o null. */
function bioSampling(C, body) {
  if (!C) return '';
  const g = body && body.genera.find((x) => String(x.name || '').toLowerCase() === String(C.genus || '').toLowerCase());
  const col = C.ok ? '#4be08a' : C.nearest == null ? 'var(--amber)' : '#ff5a5a';
  const status = C.nearest == null ? t('Sin posición') : C.ok ? t('Ya puedes tomar la siguiente') : t('Aléjate {d} más', { d: fmtM(C.need) });
  const sub = [t('MUESTRA {s} DE 3', { s: C.step }), C.range != null ? t('MÍN. {d}', { d: fmtM(C.range) }) : '', g ? bioRange(g.lo, g.hi) : ''].filter(Boolean).join(' · ');
  const nuevo = C.isNew ? '<div class="sy-mn">★ NUEVA EN TU CÓDEX</div>' : '';
  return `<div class="sy-m${C.isNew ? ' nuevo' : ''}"><div class="sy-mh"><b>${esc(C.species || C.genus)}</b>${bioCount(C.step)}</div><div class="sy-ms">${sub}</div>${nuevo}<div class="sy-mst" style="color:${col}">${status}</div></div>`;
}

/**
 * Leyenda del radar: la planta marcada primero (con su dirección respecto al morro), luego las más cercanas con su icono y
 * un estado (sin muestrear / muestra n de 3 / analizada), y la clave de colores. `max` = filas.
 */
function bioLegend(s, E, max, noDone) {
  const scans = (E.scans || []).filter((x) => x.here && !(noDone && x.sampled && x.done)); // noDone: las analizadas ya salen en el resumen del planeta
  const t = s.surfaceTarget && s.surfaceTarget.name ? s.surfaceTarget : null;
  const near = (a, b) => Math.abs(a - b) < 1e-4;
  const isMark = (x) => !!(t && near(x.lat, t.lat) && near(x.lon, t.lon));
  const nav = (ui.snap && ui.snap.view && ui.snap.view.surfaceNav) || null;
  const rows = [];
  if (t) {
    const g = bioGenusOf(t.name);
    const rel = nav && nav.sameBody ? nav.relative : null;
    const arrow = rel == null ? '' : `<span style="display:inline-block;transform:rotate(${Math.round(rel)}deg)">▲</span> ${Math.abs(rel) <= 5 ? 'de frente' : `${nf(Math.abs(rel), 0)}° ${rel > 0 ? 'der.' : 'izq.'}`}`;
    rows.push(`<div class="lg-r mark">${bioGlyph(g, 22, BIO_COL.mark)}<span class="lg-n"><b>★ ${esc(t.name)}</b><i>marcada · destino de la brújula</i></span><span class="lg-d">${nav && nav.distance != null ? fmtDist(nav.distance) : ''}<i>${arrow}</i></span></div>`);
  }
  for (const x of scans.filter((y) => !isMark(y)).slice(0, Math.max(0, max - rows.length))) {
    const st = (x.sampled ? (x.done ? 'analizada' : `muestra ${x.step} de 3`) : 'sin muestrear') + (x.isNew ? ' · ★ nueva en tu códex' : '');
    const col = x.sampled ? (x.done ? BIO_COL.other : BIO_COL.cur) : x.isNew ? BIO_COL.nuevo : BIO_COL.new;
    rows.push(`<div class="lg-r">${bioGlyph(x.genus, 20, col)}<span class="lg-n"><b>${esc(x.name || (BIO_GENUS[x.genus] || ''))}</b><i>${st}</i></span><span class="lg-d">${x.dist != null ? fmtDist(x.dist) : ''}</span></div>`);
  }
  const key = (c, t2) => `<span class="lg-k"><i style="background:${c}"></i>${t2}</span>`;
  return `<div class="lg">${rows.join('')}<div class="lg-keys">${key(BIO_COL.new, 'sin muestrear')}${key(BIO_COL.nuevo, 'nueva en tu códex')}${key(BIO_COL.cur, 'en curso')}${key(BIO_COL.curIn, 'demasiado cerca')}${key(BIO_COL.mark, 'marcada')}</div></div>`;
}

/**
 * Radar de muestreo (panel de nave): tú en el centro (norte arriba), aro de rumbo con el morro marcado, barrido, anillos de distancia,
 * cada muestra con su círculo de distancia mínima (rojo dentro, verde fuera), las plantas escaneadas aún sin muestrear (ámbar) y el
 * destino marcado. Los colores salen de la skin (--cyan / --nv-hi / --amber) salvo los de aviso (rojo y verde).
 */
/** Radar de muestreo. up = true: el morro queda siempre arriba y es el aro (el norte) el que gira, como el radar de una nave. */
function bioMinimap(s, E, W, H, up) {
  const pos = E.pos;
  const R = E.radius;
  const all = E.species.flatMap((x) => x.points.map((p) => ({ ...p, x, cur: E.current && x.genusKey === E.current.genusKey })));
  const center = pos || all[all.length - 1] || null;
  if (!center || !R) return `<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin posición</span><span style="font-size:14px">El radar aparece en la superficie de un planeta.</span></div>`;
  const r = (d) => (d * Math.PI) / 180;
  const proj = (p) => ({ x: (p.lon - center.lon) * Math.cos(r(center.lat)) * r(1) * R, y: -(p.lat - center.lat) * r(1) * R });
  const curRange = E.current ? E.current.range || 0 : 0;
  // alcance automático: se ajusta a lo más cercano que te interesa (planta marcada; si no, la muestra/planta sin muestrear más próxima) y lo lejano queda fuera, solo como dirección en el borde
  const dOf = (p) => Math.hypot(proj(p).x, proj(p).y);
  const tgt = s.surfaceTarget && (!s.surfaceTarget.body || s.surfaceTarget.body === s.status.bodyName) && s.surfaceTarget.lat != null ? s.surfaceTarget : null;
  const cands = [...all.filter((p) => p.cur || !p.x.done).map(dOf), ...(E.scans || []).filter((x) => x.here && !x.sampled && x.lat != null).map(dOf)];
  const nearCur = all.filter((p) => p.cur).map(dOf).sort((a, b) => a - b)[0];
  const focus = tgt ? dOf(tgt) : cands.length ? Math.min(...cands) : 0;
  let need = Math.max(150, focus * 1.25);
  if (nearCur != null && curRange && nearCur < curRange * 3) need = Math.max(need, curRange * 1.6);
  const far = (() => { for (let k = 100; ; k *= 10) for (const mant of [1, 2.5, 5]) if (k * mant >= Math.max(150, need) && k * mant >= 150) return k * mant; })(); // escalones 250, 500, 1 km, 2,5 km, 5 km, 10 km…
  const cx = W / 2; const cy = H / 2;
  const RO = Math.min(W, H) / 2 - 4; // aro exterior (bisel)
  const RI = RO - 26; // zona del radar
  const sc = (RI - 6) / far;
  const hd = pos && pos.heading != null ? pos.heading : null;
  const upMode = !!up && hd != null;
  const rot = upMode ? -hd : 0; // giro de todo el mapa (grados, en sentido de las agujas) para que el morro quede arriba
  const hv = upMode ? 0 : hd; // rumbo con el que se dibujan el haz y la flecha de la nave
  const P = (p) => { const q = proj(p); const c = Math.cos(r(rot)); const sn = Math.sin(r(rot)); return { x: cx + (q.x * c - q.y * sn) * sc, y: cy + (q.x * sn + q.y * c) * sc }; };
  const A = 'var(--cyan,#39d5ff)'; const HI = 'var(--nv-hi,#8fe8ff)'; const AM = 'var(--amber,#f0a443)';
  const pol = (deg, rr) => [cx + rr * Math.sin(r(deg)), cy - rr * Math.cos(r(deg))];
  const f = (n) => n.toFixed(1);
  // bisel: marcas cada 5°, más largas cada 10° y 30°, y los puntos cardinales
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const a = i * 5; const len = a % 30 === 0 ? 11 : a % 10 === 0 ? 7 : 4; const [x1, y1] = pol(a, RO); const [x2, y2] = pol(a, RO - len);
    return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${a % 90 === 0 ? HI : A}" stroke-opacity="${a % 30 === 0 ? 0.9 : 0.45}" stroke-width="${a % 30 === 0 ? 1.8 : 1}"/>`;
  }).join('');
  const card = [['N', 0, '#ff6b6b'], ['E', 90, '#cfe3f5'], ['S', 180, '#cfe3f5'], ['O', 270, '#cfe3f5']].map(([t, a, c]) => { const [x, y] = pol(a, RO - 19); return `<text${upMode ? ` transform="rotate(${f(-rot)} ${f(x)} ${f(y)})"` : ''} x="${f(x)}" y="${f(y)}" text-anchor="middle" dominant-baseline="middle" font-family="Rajdhani" font-weight="700" font-size="${Math.max(11, Math.round(RO / 15))}" fill="${c}">${t}</text>`; }).join('');
  // anillos de distancia (con su valor) y rejilla
  const step = (() => { for (let k = 10; ; k *= 10) for (const mant of [1, 2, 2.5, 5]) if (k * mant * sc >= 44) return k * mant; })(); // 50 m ... 100 km, 250 km...: el primero que deja ≥ 44 px entre anillos
  const rings = [1, 2, 3, 4, 5].map((i) => i * step).filter((v) => v * sc < RI - 4).map((v) => `<circle cx="${cx}" cy="${cy}" r="${f(v * sc)}" fill="none" stroke="${A}" stroke-opacity=".22" stroke-dasharray="2 5"/><text x="${f(upMode ? cx + v * sc * 0.64 + 4 : cx + 5)}" y="${f(upMode ? cy - v * sc * 0.77 : cy - v * sc - 3)}" fill="${HI}" fill-opacity=".6" font-family="Rajdhani" font-weight="600" font-size="11">${v >= 1000 ? `${v / 1000} km` : `${v} m`}</text>`).join('');
  const grid = [0, 45, 90, 135].map((a) => { const [x1, y1] = pol(a, RI); const [x2, y2] = pol(a + 180, RI); return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${A}" stroke-opacity="${a % 90 === 0 ? 0.28 : 0.1}"/>`; }).join('');
  // muestras
  const near = E.current ? all.filter((p) => p.cur && p.dist != null).sort((a, b) => a.dist - b.dist)[0] : null;
  const marks = all.map((p) => {
    const q = P(p); const range = p.x.range || 0;
    const inside = pos && p.dist != null && p.dist < range;
    if (p.cur) {
      const col = inside ? '#ff5a5a' : '#4be08a'; const rr = range * sc;
      return `<circle cx="${f(q.x)}" cy="${f(q.y)}" r="${f(rr)}" fill="url(#bz-${inside ? 'r' : 'g'})" stroke="${col}" stroke-width="1.2" stroke-opacity=".5"/>
        <circle class="rdr-dash" cx="${f(q.x)}" cy="${f(q.y)}" r="${f(rr)}" fill="none" stroke="${col}" stroke-width="2.2" stroke-dasharray="9 6" style="animation-delay:${phase(9000)}" filter="url(#bz-glow)"/>
        ${bioGlyphAt(bioGenusOf(E.current.genusKey || E.current.species), f(q.x), f(q.y), 17, col)}`;
    }
    return bioGlyphAt(bioGenusOf(p.x.genusKey || p.x.species), f(q.x), f(q.y), 13, p.x.done ? BIO_COL.other : '#cfd8e6');
  }).join('');
  // plantas escaneadas sin muestrear: su icono en ámbar (la marcada, en magenta con un anillo)
  const tg = s.surfaceTarget && s.surfaceTarget.name ? s.surfaceTarget : null;
  const isMk = (x) => !!(tg && Math.abs(x.lat - tg.lat) < 1e-4 && Math.abs(x.lon - tg.lon) < 1e-4);
  const scanned = (E.scans || []).filter((x) => x.here && !x.sampled).map((x) => {
    const q = P(x); if (Math.hypot(q.x - cx, q.y - cy) > RI - 8) return '';
    return isMk(x) ? '' : bioGlyphAt(x.genus, f(q.x), f(q.y), x.isNew ? 18 : 16, x.isNew ? BIO_COL.nuevo : BIO_COL.new);
  }).join('');
  // distancia a la muestra más cercana de la especie en curso
  let link = '';
  if (near) { const q = P(near); const mx = (q.x + cx) / 2; const my = (q.y + cy) / 2; link = `<line x1="${cx}" y1="${cy}" x2="${f(q.x)}" y2="${f(q.y)}" stroke="${HI}" stroke-opacity=".55" stroke-dasharray="3 4"/><text x="${f(mx)}" y="${f(my - 5)}" text-anchor="middle" fill="${HI}" font-family="Rajdhani" font-weight="700" font-size="13" stroke="#04101c" stroke-width="3" paint-order="stroke">${fmtM(near.dist)}</text>`; }
  // destino marcado: rombo magenta (o flecha en el borde si queda fuera)
  let target = '';
  if (s.surfaceTarget && (!s.surfaceTarget.body || s.surfaceTarget.body === s.status.bodyName)) {
    const t = P(s.surfaceTarget); const dx = t.x - cx; const dy = t.y - cy; const d = Math.hypot(dx, dy);
    if (d > RI - 10) { const k = (RI - 10) / d; target = `<g transform="translate(${f(cx + dx * k)},${f(cy + dy * k)}) rotate(${f((Math.atan2(dx, -dy) * 180) / Math.PI)})" filter="url(#bz-glow)"><path d="M0,-11 L9,7 L0,3 L-9,7 Z" fill="#ff5ac8" stroke="#04101c"/></g>`; }
    else {
      const tgn = bioGenusOf(s.surfaceTarget.name);
      target = `<line x1="${cx}" y1="${cy}" x2="${f(t.x)}" y2="${f(t.y)}" stroke="#ff5ac8" stroke-opacity=".6" stroke-dasharray="2 4"/><circle class="rdr-dash" cx="${f(t.x)}" cy="${f(t.y)}" r="17" fill="none" stroke="#ff5ac8" stroke-width="1.6" stroke-dasharray="5 4" style="animation-delay:${phase(9000)}"/>${s.surfaceTarget.name ? bioGlyphAt(tgn, f(t.x), f(t.y), 16, BIO_COL.mark) : `<path transform="translate(${f(t.x)},${f(t.y)})" d="M0,-11 L9,0 L0,11 L-9,0 Z" fill="none" stroke="#ff5ac8" stroke-width="2.2"/>`}`;
    }
  }
  // muestras de la especie en curso que quedan fuera del alcance: punta en el borde que indica la dirección (las 4 más cercanas)
  const edge = all.filter((p) => p.cur).map((p) => ({ p, q: P(p) })).filter(({ q }) => Math.hypot(q.x - cx, q.y - cy) > RI - 8)
    .sort((a, b) => dOf(a.p) - dOf(b.p)).slice(0, 4).map(({ p, q }) => {
      const dx = q.x - cx; const dy = q.y - cy; const d = Math.hypot(dx, dy) || 1; const k = (RI - 7) / d;
      return `<g transform="translate(${f(cx + dx * k)},${f(cy + dy * k)}) rotate(${f((Math.atan2(dx, -dy) * 180) / Math.PI)})"><path d="M0,-6 L5,4 L0,1.5 L-5,4 Z" fill="#4be08a" fill-opacity=".8" stroke="#04101c" stroke-width=".8"/><title>${fmtM(dOf(p))}</title></g>`;
    }).join('');
  // morro: haz de luz con degradado y línea de rumbo; marca y valor sobre el bisel
  let beam = ''; let bezelMark = '';
  if (hv != null) {
    const L = RI; const [x1, y1] = pol(hv - 22, L); const [x2, y2] = pol(hv + 22, L); const [ex, ey] = pol(hv, L);
    beam = `<polygon points="${cx},${cy} ${f(x1)},${f(y1)} ${f(x2)},${f(y2)}" fill="url(#bz-beam)"/><line x1="${cx}" y1="${cy}" x2="${f(ex)}" y2="${f(ey)}" stroke="${HI}" stroke-width="1.6" stroke-opacity=".85"/>`;
    const [tx, ty] = pol(hv, RO + 1); const [ax, ay] = pol(hv - 3.2, RO - 12); const [bx, by] = pol(hv + 3.2, RO - 12);
    bezelMark = `<polygon points="${f(tx)},${f(ty)} ${f(ax)},${f(ay)} ${f(bx)},${f(by)}" fill="${HI}" filter="url(#bz-glow)"/>`;
  }
  const hudSz = Math.max(11, Math.round(RO / 16));
  const hud = `<text x="${f(cx - RI * 0.78)}" y="${f(cy - RI * 0.84)}" fill="${HI}" fill-opacity=".85" font-family="Rajdhani" font-weight="700" font-size="${hudSz}" letter-spacing="1">${hd != null ? `${upMode ? 'RUMBO' : 'MORRO'} ${String(Math.round(hd)).padStart(3, '0')}°` : 'MORRO —'}</text>
    <text x="${f(cx + RI * 0.78)}" y="${f(cy - RI * 0.84)}" text-anchor="end" fill="${HI}" fill-opacity=".6" font-family="Rajdhani" font-weight="600" font-size="${hudSz}" letter-spacing="1">ALCANCE ${fmtM(far)}</text>`;
  const me = pos ? `<g transform="translate(${cx},${cy}) rotate(${hv || 0})" filter="url(#bz-glow)"><path d="M0,-12 L8,9 L0,4 L-8,9 Z" fill="#fff" stroke="#04101c" stroke-width="1.2"/></g>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style="display:block;overflow:visible">
    <defs>
      <radialGradient id="bz-bg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#0b2236"/><stop offset=".7" stop-color="#06131f"/><stop offset="1" stop-color="#030a12"/></radialGradient>
      <radialGradient id="bz-r" cx="50%" cy="50%" r="50%"><stop offset=".55" stop-color="#ff5a5a" stop-opacity=".02"/><stop offset="1" stop-color="#ff5a5a" stop-opacity=".3"/></radialGradient>
      <radialGradient id="bz-g" cx="50%" cy="50%" r="50%"><stop offset=".55" stop-color="#4be08a" stop-opacity=".02"/><stop offset="1" stop-color="#4be08a" stop-opacity=".24"/></radialGradient>
      ${hv != null ? `<linearGradient id="bz-beam" gradientUnits="userSpaceOnUse" x1="${cx}" y1="${cy}" x2="${f(pol(hv, RI)[0])}" y2="${f(pol(hv, RI)[1])}"><stop offset="0" stop-color="${HI}" stop-opacity=".4"/><stop offset="1" stop-color="${HI}" stop-opacity="0"/></linearGradient>` : ''}
      <linearGradient id="bz-sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${A}" stop-opacity="0"/><stop offset="1" stop-color="${A}" stop-opacity=".35"/></linearGradient>
      <filter id="bz-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <clipPath id="bz-clip"><circle cx="${cx}" cy="${cy}" r="${RI}"/></clipPath>
    </defs>
    <circle cx="${cx}" cy="${cy}" r="${RO}" fill="url(#bz-bg)" stroke="${A}" stroke-opacity=".7" stroke-width="1.5"/>
    <circle cx="${cx}" cy="${cy}" r="${RO - 26}" fill="none" stroke="${A}" stroke-opacity=".5"/>
    <circle cx="${cx}" cy="${cy}" r="${RO + 3}" fill="none" stroke="${A}" stroke-opacity=".25" stroke-dasharray="1 6"/>
    ${upMode ? `<g transform="rotate(${f(rot)} ${cx} ${cy})">${ticks}${card}</g>` : `${ticks}${card}`}${bezelMark}
    <g clip-path="url(#bz-clip)">
      ${upMode ? `<g transform="rotate(${f(rot)} ${cx} ${cy})">${grid}</g>` : grid}${rings}${beam}
      <g class="rdr-sweep" style="animation-delay:${phase(6000)}"><path d="M${cx} ${cy} L${cx} ${cy - RI} A${RI} ${RI} 0 0 1 ${f(pol(40, RI)[0])} ${f(pol(40, RI)[1])} Z" fill="url(#bz-sw)" opacity=".7"/><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - RI}" stroke="${HI}" stroke-opacity=".7"/></g>
      ${link}${marks}${scanned}${target}${edge}
    </g>
    ${hud}${me}
  </svg>`;
}

const EXO_BODY_PAGE = 7;
function screenExobiologia(s, v) {
  const E = v.exobio;
  const X = v.exploration;
  const b = orbitBody(s);
  const C = E.current;
  // ---- muestreo en curso
  const dots = (n) => `<span style="display:inline-flex;gap:4px">${[1, 2, 3].map((i) => `<span class="dot ${i <= n ? 'on' : ''}"></span>`).join('')}</span>`;
  const xb = b ? X.bodies.find((y) => y.name === b.name) : null;
  const firstFoot = xb && xb.wasFootfalled === false;
  let curHtml;
  if (C) {
    const val = bioValue(s, C.species);
    const okCol = C.ok ? '#4be08a' : C.nearest == null ? 'var(--amber)' : '#ff5a5a';
    curHtml = `<div class="in" style="padding:10px 14px;display:flex;flex-direction:column;gap:6px;border-color:${okCol};border-left:4px solid ${okCol}">
      <span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="va nowrap" style="font-size:22px">${esc(C.species || C.genus)}</span>${dots(C.step)}</span>
      <span style="display:flex;gap:6px;flex-wrap:wrap"><span class="eb dim">${esc(variantColour(C.variant) || C.genus || '')}</span><span class="eb dim">Muestra ${C.step} de 3</span><span class="eb dim">Distancia mínima ${fmtM(C.range)}</span>${val ? `<span class="eb cyan">${fmtCr(val)}${firstFoot ? ' · ×5 si eres el primero' : ''}</span>` : ''}</span>
      <span class="num" style="font-size:26px;color:${okCol}">${C.nearest == null ? 'Sin posición' : C.ok ? 'Ya puedes tomar la siguiente' : `Aléjate ${fmtM(C.need)} más`}</span>
      ${C.nearest != null ? `<span class="soft" style="font-size:13px">Muestra más cercana a ${fmtM(C.nearest)}</span>` : ''}
    </div>`;
  } else {
    curHtml = `<div class="in" style="padding:10px 14px;display:flex;flex-direction:column;gap:4px"><span class="va" style="font-size:18px;color:var(--soft)">Sin muestreo en curso</span><span style="font-size:14px">Saca el escáner genético y toma la primera muestra: aquí verás cuánto alejarte para la siguiente.</span></div>`;
  }
  const left = `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Muestreo</span><span class="eb dim">${esc(b ? b.name : E.bodyName || '')}</span></div>
    ${curHtml}
    <div style="flex:1;min-height:0;display:flex">${bioMinimap(s, E, 560, 560)}</div>
    ${bioLegend(s, E, 5)}
    <span class="soft" style="font-size:12px;line-height:1.35">Círculo: distancia mínima a cada muestra de la especie en curso; rojo mientras estás dentro, verde cuando ya puedes tomar la siguiente. Puntos grises: especies ya analizadas. Flecha rosa: destino fijado.</span>
  </section>`;

  // ---- este cuerpo
  let mid;
  if (!b) mid = `<section class="pn card">${exoMidTabs()}<div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">No estás cerca de un cuerpo</span><span style="font-size:14px">Al acercarte a un planeta con señales biológicas verás aquí sus géneros, especies posibles y su valor.</span></div></section>`;
  else {
    const jb = b.jb; const sp = b.sp || {};
    const genuses = (jb.genuses || []).length ? jb.genuses : (xb && xb.genuses) || [];
    const preds = sp.predictions || [];
    const groups = [];
    for (const p of preds) { let g = groups.find((x) => x.species === p.species); if (!g) groups.push(g = { species: p.species, genus: p.genus, variants: [], unsure: true }); if (p.variant) g.variants.push(p.variant); if (!p.unsure) g.unsure = false; }
    const scans = Object.values(b.scans);
    const rows = [];
    for (const x of scans) { const val = bioValue(s, x.species); rows.push({ v: val || 0, html: `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:7px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(x.species || x.genus)}</span><span class="eb dim nowrap" style="font-size:10px">${esc(variantColour(x.variant))}${x.step >= 3 ? ' · analizada' : ` · muestra ${x.step} de 3`}</span></span><span class="num" style="font-size:14px">${fmtCrShortM(val)}</span>${dots(x.step)}</div>` }); }
    for (const g of genuses) {
      if (b.scans[g.key]) continue;
      const gname = genusName(g);
      const pg = groups.filter((x) => x.genus === gname || String(x.species).startsWith(gname.split(' ')[0]));
      const vals = pg.map((x) => bioValue(s, x.species)).filter((n) => n != null);
      const range = vals.length ? (Math.min(...vals) === Math.max(...vals) ? fmtCrShortM(vals[0]) : `${fmtCrShortM(Math.min(...vals))}–${fmtCrShortM(Math.max(...vals))}`) : '¿?';
      rows.push({ v: vals.length ? Math.max(...vals) : 0, html: `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:7px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(g.name || gname)}</span><span class="eb ${pg.length ? 'cyan' : 'dim'} nowrap" style="font-size:10px" title="${esc(pg.map((x) => `${x.species}: ${x.variants.join(', ')}`).join(' · '))}">${pg.length ? `Posible: ${esc(shortSpList(pg))}` : `Distancia mínima ${fmtM(BIO_RANGE[genusKeyId(g.key)])}`}</span></span><span class="num" style="font-size:14px">${range}</span><span class="eb dim" style="font-size:10px">Pendiente</span></div>` });
    }
    if (!genuses.length && !scans.length) for (const x of groups) { const val = bioValue(s, x.species); rows.push({ v: val || 0, html: `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:7px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(x.species)}</span><span class="eb dim nowrap" style="font-size:10px">${esc(x.variants.join(', '))}</span></span><span class="num" style="font-size:14px">${fmtCrShortM(val)}</span><span class="eb ${x.unsure ? 'amber' : 'cyan'}" style="font-size:10px">${x.unsure ? 'Posible ?' : 'Posible'}</span></div>` }); }
    rows.sort((a, c) => c.v - a.v);
    const _pg_exobody = fitN('exobody', EXO_BODY_PAGE); const pages = Math.max(1, Math.ceil(rows.length / _pg_exobody)); ui.exoBodyPage = Math.min(ui.exoBodyPage || 0, pages - 1);
    // ubicaciones conocidas de otros comandantes (Spansh): la más cercana a ti de cada especie
    const known = (sp.species || []).map((x) => {
      const pts = (x.points && x.points.length ? x.points : x.lat != null ? [{ lat: x.lat, lon: x.lon }] : [])
        .map((p) => ({ ...p, d: E.pos && E.radius ? haversine(E.pos, p, E.radius) : null }))
        .sort((a, c) => (a.d ?? 1e18) - (c.d ?? 1e18));
      return { ...x, pts };
    }).filter((x) => x.pts.length);
    const kPer = fitN('exoknown', 2); const kpages = Math.max(1, Math.ceil(known.length / kPer)); ui.exoKnownPage = Math.min(ui.exoKnownPage || 0, kpages - 1);
    const krows = known.slice(ui.exoKnownPage * kPer, ui.exoKnownPage * kPer + kPer).map((x) => `<div class="in" style="padding:6px 12px;display:flex;flex-direction:column;gap:4px"><span style="display:flex;justify-content:space-between;gap:8px"><span class="va nowrap" style="font-size:14px">${esc(x.species)}</span><span class="eb dim nowrap" style="font-size:10px">${fmtCr(x.value)} · ${x.count} conocida${x.count === 1 ? '' : 's'}</span></span>${x.pts.slice(0, 3).map((p) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto auto auto auto;gap:6px;align-items:center"><span class="num amber" style="font-size:13px">${nf(p.lat, 4)} · ${nf(p.lon, 4)}</span><span class="eb dim" style="font-size:10px" title="De dónde viene esta ubicación">${p.src === 'canonn' ? 'Canonn' : p.src === 'ambos' ? 'Spansh + Canonn' : 'Spansh'}</span><span class="eb dim" style="font-size:10px">${p.d != null ? fmtM(p.d) : ''}</span><button type="button" class="tab small" data-spotcopy="${p.lat},${p.lon}">Copiar</button><button type="button" class="tab small" data-spot="${p.lat},${p.lon}" title="Marca esta planta: la brújula te lleva hasta ella">Marcar</button></div>`).join('')}${x.pts.length > 3 ? `<span class="soft" style="font-size:11px">+${nf(x.pts.length - 3)} ubicaciones más (Spansh y Canonn)</span>` : ''}</div>`).join('');
    const sysN = clean(X.system.name || s.location.system) || '';
    const others = X.bodies.filter((y) => y.bio > 0 && y.name !== b.name).map((y) => shortBodyName(y.name, sysN));
    const nav = v.surfaceNav && v.surfaceNav.sameBody ? v.surfaceNav : null;
    const rel = nav && nav.relative;
    const navLine = s.surfaceTarget ? `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border-color:#ff5ac8"><span style="display:flex;flex-direction:column"><span class="eb" style="color:#ff5ac8">Destino fijado</span><span class="num" style="font-size:18px">${nav ? `${fmtM(nav.distance)} · ${rel == null ? '' : Math.abs(rel) <= 5 ? 'de frente' : `gira ${nf(Math.abs(rel))}° a la ${rel > 0 ? 'derecha' : 'izquierda'}`}` : 'en otro cuerpo'}</span></span><button type="button" class="tab small" data-coord="clear">Quitar</button></div>` : '';
    mid = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center">${exoMidTabs()}${pager2('exobody', ui.exoBodyPage, pages)}</div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Señales biológicas', b.bio != null ? nf(b.bio) : '—', b.bio ? 'cyan' : '')}${stat('Analizadas', `${scans.filter((x) => x.step >= 3).length}${b.bio ? ` / ${b.bio}` : ''}`)}${stat('Primera pisada', xb && xb.wasFootfalled != null ? (xb.wasFootfalled ? 'No' : 'Sí · ×5') : '—', firstFoot ? 'cyan' : '')}</div>
      <div style="display:flex;flex-direction:column;gap:4px">${rows.slice(ui.exoBodyPage * _pg_exobody, (ui.exoBodyPage + 1) * _pg_exobody).map((r) => r.html).join('') || `<span class="soft" style="font-size:14px">${b.bio ? 'Escanea el cuerpo con el DSS (sondas) para ver los géneros.' : b.bio === 0 ? `Este cuerpo no tiene señales biológicas.${others.length ? ` En este sistema las hay en ${others.map(esc).join(', ')}.` : ''}` : 'Sin señales biológicas conocidas.'}</span>`}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px"><span class="eb">Ubicaciones de otros comandantes · Spansh y Canonn</span>${pager2('exoknown', ui.exoKnownPage, kpages)}</div>
      ${ui.exoMsg && Date.now() - ui.exoMsg.at < 4000 ? `<span class="eb cyan">${esc(ui.exoMsg.text)}</span>` : ''}
      <div style="display:flex;flex-direction:column;gap:4px">${krows || '<span class="soft" style="font-size:13px">Nadie ha subido ubicaciones de plantas de este cuerpo.</span>'}</div>
      ${navLine}
      <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Valores base (Spansh o tus ventas); si eres el primero en pisar el cuerpo, el juego paga hasta 5 veces más. Especies posibles: reglas de SrvSurvey.</span>
    </section>`;
  }

  // ---- este sistema y lo que llevas
  const bioBodies = X.bodies.filter((y) => y.bio > 0).sort((a, c) => c.bio - a.bio || (a.distLs ?? 1e12) - (c.distLs ?? 1e12));
  const sPer = fitN('exosys', 6); const spages = Math.max(1, Math.ceil(bioBodies.length / sPer)); ui.exoSysPage = Math.min(ui.exoSysPage || 0, spages - 1);
  const sysName = clean(X.system.name || s.location.system) || '';
  const srows = bioBodies.slice(ui.exoSysPage * sPer, ui.exoSysPage * sPer + sPer).map((y) => {
    const done = Object.values((s.bio || {})[y.id] || {}).filter((x) => x.step >= 3).length;
    const gens = (y.genuses || []).map((g) => genusName(g)).join(' · ');
    const est = bioEstimate(s, y.predSpecies, y.bio);
    const cx = ((v.live && v.live.codexHere) || {})[y.name] || [];
    return `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px;${b && b.name === y.name ? 'border-color:var(--amber)' : ''}"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:14px">${esc(shortBodyName(y.name, sysName))}</span><span class="soft nowrap" style="font-size:11px">${esc(gens || (y.landable ? 'Aterrizable' : ''))}</span>${cx.length ? `<span class="cyan nowrap" style="font-size:11px" title="${esc(`Registrado en el Códice por otros comandantes (EDDN):\n${cx.join('\n')}`)}">Otros: ${esc(cx.join(' · '))}</span>` : ''}</span><span style="display:flex;flex-direction:column;align-items:flex-end"><span class="num cyan nowrap" style="font-size:15px">${done}/${y.bio}</span><span class="soft nowrap" style="font-size:11px" title="${est ? `Valor posible: de ${fmtCr(est.min)} a ${fmtCr(est.max)}${est.unknown ? ' (faltan valores de algunas especies)' : ''}` : ''}">${est ? `hasta ${fmtCrShortM(est.max)}${est.unknown ? '+' : ''} · ` : ''}bio${y.distLs != null ? ` · ${nf(y.distLs)} ls` : ''}</span></span></div>`;
  }).join('') || '<span class="soft" style="font-size:13px">Ningún cuerpo con señales biológicas conocidas en este sistema.</span>';
  const U = X.unsold.bio;
  const right = `<section class="pn card" style="min-height:0;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center"><span style="display:flex;gap:6px"><button type="button" class="tab small ${!ui.exoRight || ui.exoRight === 'spansh' ? 'on' : ''}" data-exoright="spansh">Spansh</button><button type="button" class="tab small ${ui.exoRight === 'sys' ? 'on' : ''}" data-exoright="sys">Este sistema</button><button type="button" class="tab small ${ui.exoRight === 'near' ? 'on' : ''}" data-exoright="near">Cerca · EDDN</button></span>${ui.exoRight === 'spansh' || !ui.exoRight ? '' : ui.exoRight === 'near' ? pager2('exonear', ui.exoNearPage || 0, Math.max(1, Math.ceil(((v.live && v.live.codexNear) || []).length / fitN('exonear', 7)))) : pager2('exosys', ui.exoSysPage, spages)}</div>
    ${ui.exoRight === 'near' ? exoNearList(v) : ui.exoRight === 'sys' ? `<div style="display:flex;flex-direction:column;gap:4px">${srows}</div>` : exoSystemBody(s)}
    <span class="ti" style="font-size:16px;margin-top:8px">Lo que llevas</span>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Muestras sin vender', nf(U.list.length), U.list.length ? 'cyan' : '')}${stat('Valor base', U.list.length ? fmtCr(U.value) + (U.unknown ? ' +' + t('¿?') : '') : '—', U.value ? 'cyan' : '')}</div>
    <div style="display:flex;flex-direction:column;gap:4px">${U.list.slice(0, 3).map((x) => `<div class="in" style="display:flex;justify-content:space-between;gap:8px;padding:5px 10px"><span class="va nowrap" style="font-size:13px">${esc(x.name)}</span><span class="num" style="font-size:13px">${fmtCrShortM(x.value)}</span></div>`).join('')}</div>
    ${U.list.length > 3 ? '<button type="button" class="tab small" data-goto="exploracion" style="align-self:flex-start">Ver todas en Navegación › Exploración</button>' : ''}
    <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Se venden en Vista Genomics. Si mueres, se pierden.</span>
  </section>`;
  if (ui.exoMid === 'variantes') mid = exoVariantsPanel(s, v, b);
  return `<div style="display:grid;grid-template-columns:600px minmax(0,1fr) 400px;gap:12px;min-height:0;height:100%">${left}${mid}${right}</div>`;
}

/** Especies que otros comandantes han registrado cerca (Códice por EDDN), la aparición más cercana de cada una. */
function exoNearList(v) {
  const L = v.live;
  if (!L || !L.enabled) return '<span class="soft" style="font-size:13px">Los datos en vivo están desactivados (Ajustes).</span>';
  const list = L.codexNear || [];
  const per = fitN('exonear', 7); const pages = Math.max(1, Math.ceil(list.length / per)); ui.exoNearPage = Math.min(ui.exoNearPage || 0, pages - 1);
  const rows = list.slice(ui.exoNearPage * per, (ui.exoNearPage + 1) * per).map((x) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:5px 10px">
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:14px">${esc(x.name)}${x.count > 1 ? ` <span class="soft" style="font-size:11px">×${nf(x.count)}</span>` : ''}</span><span class="eb dim nowrap" style="font-size:10px">${esc(x.body || x.system)} · ${nf(x.dist, 1)} al · ${liveAgo(x.t)}</span></span>
      ${trRowBtns({ system: x.system, distance: x.dist }, { label: 'Exobiología' })}</div>`).join('');
  return `<div style="display:flex;flex-direction:column;gap:4px">${rows || '<span class="soft" style="font-size:13px;line-height:1.4">Nada todavía a menos de 100 al. Aparece lo que otros comandantes registran en el Códice (EDDN) mientras la app está abierta.</span>'}</div>
    <span class="eb dim" style="font-size:10px">Nombres: los que ha visto tu diario; si no, género y número del Códice</span>`;
}

/** Exobiología en vivo (Spansh): al llegar a un sistema se consulta sola; cada ubicación se puede copiar o mandar a Órbita planetaria. */
/** Contenido de la pestaña «Spansh» de la columna derecha: especies y ubicaciones de cada cuerpo del sistema. */
function exoSystemBody(s) {
  const E = ui.exoSys || {};
  const addr = s.location.systemAddress;
  if (addr != null && E.addr !== addr && !E.busy) setTimeout(() => exoLoad(addr), 0);
  const plan = s.exoPlan;
  const sysName = clean((E.data && E.data.system) || s.location.system) || '—';
  const head = `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span class="ti nowrap" style="font-size:16px">Exobiología</span><span class="eb ${E.busy ? 'cyan' : 'dim'} nowrap">${E.busy ? 'Consultando Spansh…' : 'En vivo · Spansh'}</span></div><span class="va nowrap" style="font-size:15px">${esc(sysName)}</span>`;
  const msg = E.error ? `<span class="eb red">${esc(E.error)}</span> <button type="button" class="tab small" data-exoretry="1" style="align-self:flex-start">Reintentar</button>` : addr == null ? '<span class="soft" style="font-size:13px">Aún no sé en qué sistema estás. Aparecerá al cargar la partida.</span>' : '';
  const fb = ui.exoMsg && Date.now() - ui.exoMsg.at < 4000 ? `<span class="eb cyan">${esc(ui.exoMsg.text)}</span>` : '';
  const bodies = (E.data && E.data.bodies) || [];
  const per = fitN('xexo', 2); const pages = Math.max(1, Math.ceil(bodies.length / per)); ui.xExoPage = Math.min(ui.xExoPage || 0, pages - 1);
  const rows = bodies.slice(ui.xExoPage * per, (ui.xExoPage + 1) * per).map((b, k) => {
    const bi = ui.xExoPage * per + k;
    const short = String(b.name).startsWith(sysName) ? String(b.name).slice(sysName.length).trim() || b.name : b.name;
    const sp = b.species.map((x, xi) => {
      const locs = x.points.slice(0, 3).map((pt, pi) => {
        const on = exoIsMarked(s, b.name, pt.lat, pt.lon);
        return `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px;align-items:center"><span class="num amber" style="font-size:13px">${nf(pt.lat, 4)} · ${nf(pt.lon, 4)}</span><button type="button" class="tab small" data-exocopy="${bi}:${xi}:${pi}">Copiar</button><button type="button" class="tab small ${on ? 'on' : ''}" data-exoplan="${bi}:${xi}:${pi}" title="Marca esta planta: la brújula (overlay) te lleva hasta ella. Si marcas otra, cambia a esa.">${on ? '★ Marcada' : 'Marcar'}</button></div>`;
      }).join('');
      return `<div class="in" style="padding:6px 10px;display:flex;flex-direction:column;gap:4px"><span style="display:flex;justify-content:space-between;gap:8px"><span class="nowrap">${esc(x.species)}</span><span class="num ${x.value ? '' : 'soft'}" style="font-size:13px">${x.value ? fmtCr(x.value) : t('¿?')}</span></span>${locs || '<span class="soft" style="font-size:12px">Sin ubicación conocida</span>'}${x.points.length > 3 ? `<span class="soft" style="font-size:11px">+${nf(x.points.length - 3)} ubicaciones más en Spansh</span>` : ''}</div>`;
    }).join('') || '<span class="soft" style="font-size:12px">Spansh aún no conoce especies aquí.</span>';
    return `<div class="in" style="padding:8px 10px;display:flex;flex-direction:column;gap:5px"><span style="display:flex;justify-content:space-between"><span class="va nowrap">${esc(short)}</span><span class="eb cyan nowrap">${nf(b.bio)} señal${b.bio === 1 ? '' : 'es'} bio</span></span>${sp}</div>`;
  }).join('') || (E.data ? '<div class="empty">Spansh no tiene cuerpos con vida ni ubicaciones en este sistema.</div>' : '');
  const mk = exoMarked(s);
  const planBox = mk ? `<div class="in" style="padding:8px 12px;border-color:#ff5ac8;display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;flex-direction:column;min-width:0"><span class="eb" style="color:#ff5ac8">${mk.pending ? 'Marcada: la brújula sale al llegar al cuerpo' : 'Marcada: la brújula te lleva hasta ella'}</span><span class="nowrap">${esc(mk.name || 'Destino marcado')} · ${esc(mk.body || '')}</span></span><button type="button" class="nav-btn" style="width:90px" data-exoplanclear="1">Quitar</button></div>` : '';
  return `${head}${msg}${fb}${exoScansBlock(s)}<div style="display:flex;justify-content:space-between;align-items:center"><span class="soft" style="font-size:12px">${bodies.length ? `${nf(bodies.length)} cuerpo${bodies.length === 1 ? '' : 's'} con vida` : ''}</span>${bodies.length > per ? pager2('xexo', ui.xExoPage, pages) : ''}</div><div style="display:flex;flex-direction:column;gap:6px">${rows}</div>${planBox}<span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">«Marcar» envía esa planta a la brújula (overlay); si marcas otra, la brújula cambia a ella. «Copiar» deja «lat, lon» para pegarlo en Órbita planetaria.</span>`;
}
async function exoLoad(addr) {
  ui.exoSys = { busy: true, addr, data: null }; render();
  const r = await window.edbubble.exoSystem('');
  if (!ui.exoSys || ui.exoSys.addr !== addr) return;
  ui.exoSys = r && r.ok ? { data: r, addr } : { error: (r && r.error) || 'Sin respuesta de Spansh', addr }; ui.xExoPage = 0; render();
}
function exoPoint(bi, xi, pi) {
  const E = ui.exoSys && ui.exoSys.data; const b = E && E.bodies[bi]; const x = b && b.species[xi];
  return x && x.points[pi] ? { E, b, x, pt: x.points[pi] } : null;
}
async function exoPlanSet(bi, xi, pi) {
  const o = exoPoint(bi, xi, pi); if (!o) return;
  await window.edbubble.exoPlan({ system: o.E.system, body: o.b.name, species: o.x.species, lat: o.pt.lat, lon: o.pt.lon });
  ui.exoMsg = { text: `${o.x.species}: enviado a Órbita planetaria`, at: Date.now() }; render();
}
async function exoCopy(bi, xi, pi) {
  const o = exoPoint(bi, xi, pi); if (!o) return;
  await window.edbubble.copy(`${o.pt.lat.toFixed(4)}, ${o.pt.lon.toFixed(4)}`);
  ui.exoMsg = { text: `Copiado: ${o.pt.lat.toFixed(4)}, ${o.pt.lon.toFixed(4)}`, at: Date.now() }; render();
}

/* ---------- marcar plantas y «Tus escaneos» ---------- */
const exoNear = (a, b) => Math.abs(a - b) < 1e-4;
/** La planta marcada: la que espera a que llegues a su cuerpo (exoPlan) o la que ya es destino de la brújula con nombre de planta. */
function exoMarked(s) {
  const p = s.exoPlan; const t = s.surfaceTarget;
  if (p && p.lat != null) return { name: p.species, body: p.body, lat: p.lat, lon: p.lon, pending: true };
  if (t && t.name && t.lat != null) return { name: t.name, body: t.body, lat: t.lat, lon: t.lon, pending: false };
  return null;
}
function exoIsMarked(s, body, lat, lon) {
  const m = exoMarked(s);
  return !!(m && m.body === body && exoNear(m.lat, lat) && exoNear(m.lon, lon));
}
async function exoMark(body, lat, lon, species) {
  const s = ui.snap && ui.snap.state;
  await window.edbubble.exoPlan({ system: (s && s.location.system) || '', body, species, lat: Number(lat), lon: Number(lon) });
  ui.exoMsg = { text: `${species || 'Planta'}: marcada, la brújula te lleva hasta ella`, at: Date.now() }; render();
}
async function exoUnmark() {
  await window.edbubble.exoPlan(null);
  await window.edbubble.targetClear();
  ui.exoMsg = { text: 'Marca quitada', at: Date.now() }; render();
}
function exoScanFilter(kind, v) {
  if (kind === 'genus') ui.exoScanGenus = v || ''; else if (kind === 'sort') ui.exoScanSort = v; else if (kind === 'new') ui.exoScanNew = !ui.exoScanNew; else if (kind === 'all') ui.exoScanAll = !ui.exoScanAll;
  ui.exoScanPage = 0; render();
}
const genusLabel = (id) => BIO_GENUS[id] || id;
/** «Tus escaneos»: plantas con coordenadas que has escaneado o muestreado, con filtros y «Ver todas». */
/** Pestañas del panel central: este cuerpo / variantes por región. */
function exoMidTabs() {
  const on = ui.exoMid === 'variantes';
  return `<span style="display:flex;gap:6px"><button type="button" class="tab small ${on ? '' : 'on'}" data-exomid="cuerpo">Este cuerpo</button><button type="button" class="tab small ${on ? 'on' : ''}" data-exomid="variantes">Variantes</button></span>`;
}
const VAR_COL = { Green: '#4fd05a', Yellow: '#f0d93a', Teal: '#2fb5a8', Turquoise: '#2fd0c4', Emerald: '#1fae6a', Lime: '#b8e03a', Sage: '#8fae7a', Mauve: '#b07ac8', Amethyst: '#a45cf0', Grey: '#9aa4b0', Gray: '#9aa4b0', Indigo: '#5a63e0', Ocher: '#c8a03a', Orange: '#f09a2b', Red: '#e5483c', Cobalt: '#3f6cf0', Gold: '#e0b030', Cyan: '#39d5ff', Magenta: '#e03ac8', Blue: '#3f8cf0', Peach: '#f0a888', Mulberry: '#a03a70', Aquamarine: '#5ae0c0', White: '#e8eef5', Violet: '#8a4cf0', Brown: '#9a6a3a', Black: '#556070', Rose: '#f06ab4', Pink: '#f06ab4', Purple: '#9a4cd0', Silver: '#c0c8d0', Copper: '#c87a3a', Bronze: '#b08040', Tungsten: '#8090a0', Zinc: '#a8b8c8', Tin: '#b0b8a8', Iron: '#b06a50', Nickel: '#a0a890', Chromium: '#90a0b0', Titanium: '#98a8b8', Vanadium: '#a07ac0', Ruthenium: '#6a8a9a', Selenium: '#c0a86a', Antimony: '#a0a0b8', Technetium: '#70a0a0', Niobium: '#8070b0', Manganese: '#b08090', Mercury: '#c0c8d8', Molybdenum: '#8aa0b0', Polonium: '#a0b080', Arsenic: '#90a070', Cadmium: '#d0a060', Germanium: '#a0b8a0', Lead: '#808890', Phosphorus: '#e0b0b0', Rhenium: '#a090a0', Ruby: '#e03a5a' };
const varColor = (n) => VAR_COL[n] || (() => { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 60% 58%)`; })();
/** Pide al programa las variantes descubiertas (cada pocos segundos mientras se ve la pestaña). */
function bioVarLoad() {
  if (ui.bioVarBusy || !window.edbubble.bioVariants) return;
  if (ui.bioVar && Date.now() - (ui.bioVarAt || 0) < 6000) return;
  ui.bioVarBusy = true;
  window.edbubble.bioVariants().then((r) => { ui.bioVar = r || ui.bioVar || { error: true }; ui.bioVarAt = Date.now(); }).catch(() => { ui.bioVar = ui.bioVar || { error: true }; ui.bioVarAt = Date.now(); }).finally(() => { ui.bioVarBusy = false; if (ui.exoMid === 'variantes') render(); });
}
/** Panel «Variantes»: especies y variantes que existen en la región (o en toda la galaxia) y cuáles tienes. */
function exoVariantsPanel(s, v, b) {
  if (!ui.bioVar || Date.now() - (ui.bioVarAt || 0) >= 6000) setTimeout(bioVarLoad, 0);
  const D = ui.bioVar;
  const scope = ui.exoVarScope === 'galaxia' || !D || !D.here ? 'galaxia' : 'aqui';
  const miss = !!ui.exoVarMiss;
  const head = `<div style="display:flex;justify-content:space-between;align-items:center">${exoMidTabs()}<span class="eb cyan nowrap">${D && D.region ? esc(D.region.name) : 'región desconocida'}</span></div>`;
  if (!D) return `<section class="pn card" style="min-height:0">${head}<div class="empty">${ui.bioVarBusy ? 'Leyendo tus diarios…' : 'Sin datos todavía.'}</div></section>`;
  if (D.error) return `<section class="pn card" style="min-height:0">${head}<div class="empty">No se pudieron leer las variantes.</div></section>`;
  const X = scope === 'aqui' ? D.here : D.galaxy;
  // lo que puede dar este cuerpo (las predicciones de la página Órbita planetaria) y aún no tienes
  const info = b ? ui.bodyInfo[b.name] : null;
  const haveSet = new Set(); for (const x of X.species) for (const q of x.variants) if (q.have) haveSet.add(`${x.species}|${q.name}`.toLowerCase());
  const bodyNew = info && info.predictions ? info.predictions.filter((p) => p.species && p.variant && !haveSet.has(`${p.species}|${p.variant}`.toLowerCase())).length : null;
  const stat3 = (l, val, cls) => `<div class="in" style="padding:6px 10px"><div class="eb dim" style="font-size:10px">${l}</div><div class="num ${cls || ''}" style="font-size:22px">${val}</div></div>`;
  const byGenus = new Map();
  for (const x of X.species) { const vs = miss ? x.variants.filter((q) => !q.have) : x.variants; if (!vs.length) continue; (byGenus.get(x.genus) || byGenus.set(x.genus, []).get(x.genus)).push({ ...x, variants: vs, all: x.variants }); }
  const groups = [...byGenus.entries()];
  const per = 2; const pages = Math.max(1, Math.ceil(groups.length / per)); ui.exoVarPage = Math.min(ui.exoVarPage || 0, pages - 1);
  const rows = groups.slice(ui.exoVarPage * per, ui.exoVarPage * per + per).map(([g, sp]) => {
    const tot = sp.reduce((n, x) => n + x.all.length, 0); const got = sp.reduce((n, x) => n + x.all.filter((q) => q.have).length, 0);
    return `<div class="in" style="padding:8px 12px;display:flex;flex-direction:column;gap:6px"><span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;align-items:center;gap:8px">${bioGlyph(bioGenusOf(g), 22, '#cfd8e6')}<span class="va" style="font-size:16px">${esc(g)}</span></span><span class="num ${got === tot ? 'amber' : ''}" style="font-size:15px">${got} / ${tot}</span></span>${sp.map((x) => `<div style="display:grid;grid-template-columns:minmax(120px,170px) minmax(0,1fr);gap:8px;align-items:center"><span class="nowrap" style="font-size:14px">${esc(x.species)}</span><span style="display:flex;flex-wrap:wrap;row-gap:4px">${x.variants.map((q) => `<span title="${esc(q.name)}${q.have ? '' : ' · te falta'}" style="display:inline-flex;align-items:center;gap:4px;margin-right:8px"><span style="width:14px;height:14px;border-radius:50%;box-sizing:border-box;background:${q.have ? varColor(q.name) : 'transparent'};border:2px solid ${varColor(q.name)};${q.have ? '' : 'opacity:.7'}"></span><span class="eb ${q.have ? '' : 'dim'}" style="font-size:10px">${esc(q.name)}</span></span>`).join('')}</span></div>`).join('')}</div>`;
  }).join('') || `<div class="empty">${miss ? 'No te falta ninguna variante aquí.' : 'No hay variantes que mostrar.'}</div>`;
  const tb = (act, on, txt) => `<button type="button" class="tab small ${on ? 'on' : ''}" data-exovar="${act}">${txt}</button>`;
  return `<section class="pn card" style="min-height:0;overflow:hidden">${head}
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat3('Variantes que tienes', `${nf(X.have)} / ${nf(X.total)}`)}${stat3(scope === 'aqui' ? 'Te faltan en esta región' : 'Te faltan en la galaxia', nf(X.total - X.have), 'amber')}${stat3('Este cuerpo puede dar', bodyNew == null ? '—' : `${nf(bodyNew)} nueva${bodyNew === 1 ? '' : 's'}`, 'cyan')}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;gap:6px">${D.here ? tb('aqui', scope === 'aqui', 'Región actual') : ''}${tb('galaxia', scope === 'galaxia', 'Toda la galaxia')}${tb('miss', miss, 'Solo las que me faltan')}</span>${pager2('exovar', ui.exoVarPage || 0, pages)}</div>
    <div style="display:flex;flex-direction:column;gap:6px;min-height:0;flex:1;overflow:auto">${rows}</div>
    <span class="soft" style="font-size:12px;line-height:1.35;flex:none">Se rellena sola releyendo tu diario (lectura completa de escaneos orgánicos y entradas del códex), igual que el códex del juego: cada variante cuenta por región. Círculo lleno: ya la tienes; vacío: te falta.</span>
  </section>`;
}
function exoScansBlock(s) {
  const all = ((ui.snap && ui.snap.view && ui.snap.view.exobio && ui.snap.view.exobio.scans) || []);
  if (!all.length) return '';
  const genera = []; for (const x of all) { if (!x.genus) continue; const g = genera.find((y) => y.id === x.genus); if (g) g.n += 1; else genera.push({ id: x.genus, n: 1 }); }
  if (ui.exoScanGenus && !genera.some((g) => g.id === ui.exoScanGenus)) ui.exoScanGenus = '';
  const sort = ui.exoScanSort || 'dist';
  let list = all.filter((x) => (!ui.exoScanGenus || x.genus === ui.exoScanGenus) && (!ui.exoScanNew || !x.sampled));
  const val = (x) => bioValue(s, x.name) || 0;
  list = list.slice().sort((a, b) => (sort === 'value' ? val(b) - val(a) : 0) || (b.here - a.here) || ((a.dist ?? 1e18) - (b.dist ?? 1e18)));
  const showAll = !!ui.exoScanAll;
  const per = showAll ? fitN('exoscan', 12) : 3; const pages = Math.max(1, Math.ceil(list.length / per)); ui.exoScanPage = Math.min(ui.exoScanPage || 0, pages - 1);
  const page = showAll ? list.slice(ui.exoScanPage * per, (ui.exoScanPage + 1) * per) : list.slice(0, 3);
  const chip = (kind, v, label, on) => `<button type="button" class="tab small ${on ? 'on' : ''}" data-exoscanf="${kind}" data-v="${esc(v)}">${label}</button>`;
  const row = (x) => {
    const marked = exoIsMarked(s, x.body, x.lat, x.lon);
    const sub = `${nf(x.lat, 4)} · ${nf(x.lon, 4)} · ${x.sampled ? (x.done ? 'analizada' : `muestra ${x.step} de 3`) : 'sin muestrear'}${x.here ? '' : ` · ${esc(shortBodyName(x.body || '', clean(s.location.system) || ''))}`}`;
    return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;padding:5px 10px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:14px">${esc(x.name || genusLabel(x.genus) || 'Planta')}</span><span class="eb dim nowrap" style="font-size:10px">${sub}</span></span><span class="num soft" style="font-size:13px">${x.dist != null ? fmtDist(x.dist) : ''}</span><button type="button" class="tab small ${marked ? 'on' : ''}" data-exomark="${esc(x.body || '')}|${x.lat}|${x.lon}|${esc(x.name || '')}">${marked ? '★ Marcada' : 'Marcar'}</button></div>`;
  };
  return `<div style="display:flex;flex-direction:column;gap:6px;margin:6px 0">
    <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ti" style="font-size:14px">Tus escaneos · ${nf(all.length)}</span>${showAll ? pager2('exoscan', ui.exoScanPage || 0, pages) : ''}</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">${chip('genus', '', 'Todas', !ui.exoScanGenus)}${genera.map((g) => chip('genus', g.id, `${esc(genusLabel(g.id))} · ${g.n}`, ui.exoScanGenus === g.id)).join('')}</div>
    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span class="eb dim">Orden</span>${chip('sort', 'dist', 'Cercanía', sort === 'dist')}${chip('sort', 'value', 'Valor', sort === 'value')}<span style="margin-left:auto" class="eb dim">Solo sin muestrear</span>${chip('new', '', ui.exoScanNew ? 'Sí' : 'No', !!ui.exoScanNew)}</div>
    <div style="display:flex;flex-direction:column;gap:4px">${page.map(row).join('') || '<span class="soft" style="font-size:13px">Ninguna con este filtro.</span>'}</div>
    ${list.length > 3 || showAll ? `<button type="button" class="tab small" data-exoscanf="all" style="align-self:flex-start">${showAll ? '‹ Ver menos' : `Ver todas (${nf(list.length)}) ›`}</button>` : ''}
  </div>`;
}
