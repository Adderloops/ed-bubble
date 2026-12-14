'use strict';

/* ---------- Exobiología: muestreo en curso con minimapa, este cuerpo, este sistema y lo que llevas ---------- */
const BIO_GENUS = { Bacterial: 'Bacterium', Fonticulus: 'Fonticulua', Shrubs: 'Frutexa', Tussocks: 'Tussock', Cactoid: 'Cactoida', Clypeus: 'Clypeus', Conchas: 'Concha', Electricae: 'Electricae', Fumerolas: 'Fumerola', Fungoids: 'Fungoida', Osseus: 'Osseus', Recepta: 'Recepta', Stratum: 'Stratum', Tubus: 'Tubus', Aleoids: 'Aleoida', Vents: 'Amphora Plant', Sphere: 'Luteolum Anemone', Cone: 'Bark Mounds', Brancae: 'Brain Trees', Ground_Struct_Ice: 'Crystalline Shards', Tubers: 'Roseum Sinuous Tubers' };
const BIO_RANGE = { Bacterial: 500, Fonticulus: 500, Shrubs: 150, Tussocks: 200, Cactoid: 300, Clypeus: 150, Conchas: 150, Electricae: 1000, Fumerolas: 100, Fungoids: 300, Osseus: 800, Recepta: 150, Stratum: 500, Tubus: 800, Aleoids: 150, Vents: 100, Sphere: 100, Cone: 100, Brancae: 100, Ground_Struct_Ice: 100, Tubers: 100 };
const variantColour = (v) => (v && / - /.test(v) ? String(v).split(' - ').slice(1).join(' - ') : v || '');
const genusKeyId = (k) => String(k || '').replace(/^\$Codex_Ent_|_Genus_Name;$/g, '');
const genusName = (g) => BIO_GENUS[genusKeyId(g.key)] || g.name || genusKeyId(g.key);
/** Valor base de una especie si se sabe (ventas tuyas o Spansh). */
const bioValue = (s, name) => { const V = (s.exploration && s.exploration.bioValues) || {}; return name ? V[`n:${String(name).trim().toLowerCase()}`] ?? null : null; };
const fmtCrShortM = (n) => (n == null ? '¿?' : n >= 1e6 ? `${nf(n / 1e6, 1)} M` : `${nf(n / 1e3, 0)} k`);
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
/** Minimapa: tú en el centro (norte arriba), las muestras con su distancia mínima y la dirección del destino fijado. */
function bioMinimap(s, E, W, H) {
  const pos = E.pos;
  const R = E.radius;
  const all = E.species.flatMap((x) => x.points.map((p) => ({ ...p, x, cur: E.current && x.genusKey === E.current.genusKey })));
  const center = pos || all[all.length - 1] || null;
  if (!center || !R) return `<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin posición</span><span style="font-size:14px">El minimapa aparece en la superficie de un planeta (a pie o en el SRV).</span></div>`;
  const r = (d) => (d * Math.PI) / 180;
  const proj = (p) => ({ x: (p.lon - center.lon) * Math.cos(r(center.lat)) * r(1) * R, y: -(p.lat - center.lat) * r(1) * R });
  const curRange = E.current ? E.current.range || 0 : 0;
  const far = Math.max(150, curRange * 1.6, ...all.filter((p) => p.cur || !p.x.done).map((p) => Math.hypot(proj(p).x, proj(p).y) * 1.2));
  const sc = (Math.min(W, H) / 2 - 14) / far;
  const cx = W / 2; const cy = H / 2;
  const P = (p) => { const q = proj(p); return { x: cx + q.x * sc, y: cy + q.y * sc }; };
  const step = [50, 100, 200, 250, 500, 1000, 2000, 5000].find((v) => v * sc >= 40) || 5000;
  const rings = [1, 2, 3, 4].map((i) => i * step).filter((v) => v * sc < Math.max(W, H)).map((v) => `<circle cx="${cx}" cy="${cy}" r="${v * sc}" fill="none" stroke="rgba(120,170,220,.12)"/><text x="${cx + 4}" y="${cy - v * sc + 12}" fill="rgba(160,190,220,.45)" font-size="10">${fmtM(v)}</text>`).join('');
  const marks = all.map((p) => {
    const q = P(p);
    const range = p.x.range || 0;
    const inside = pos && p.dist != null && p.dist < range;
    // especie en curso: rojo mientras estás dentro de la distancia mínima, verde fuera; otras especies en gris azulado
    const col = p.cur ? (inside ? '#ff5a5a' : '#4be08a') : p.x.done ? 'rgba(120,160,210,.75)' : 'rgba(200,210,230,.6)';
    return `${p.cur ? `<circle cx="${q.x}" cy="${q.y}" r="${range * sc}" fill="${inside ? 'rgba(255,90,90,.14)' : 'rgba(75,224,138,.08)'}" stroke="${col}" stroke-width="2" stroke-dasharray="7 4"/>` : ''}<circle cx="${q.x}" cy="${q.y}" r="${p.cur ? 6 : 4}" fill="${col}"/>`;
  }).join('');
  let target = '';
  if (s.surfaceTarget && (!s.surfaceTarget.body || s.surfaceTarget.body === s.status.bodyName)) {
    const t = P(s.surfaceTarget); const dx = t.x - cx; const dy = t.y - cy; const d = Math.hypot(dx, dy); const lim = Math.min(W, H) / 2 - 12;
    const k = d > lim ? lim / d : 1;
    target = `<g transform="translate(${cx + dx * k},${cy + dy * k})"><path d="M0,-9 L8,6 L-8,6 Z" fill="#ff5ac8" transform="rotate(${(Math.atan2(dx, -dy) * 180) / Math.PI})"/></g>`;
  }
  const me = pos ? `<g transform="translate(${cx},${cy}) rotate(${pos.heading || 0})"><path d="M0,-11 L7,8 L0,4 L-7,8 Z" fill="#fff" stroke="#000" stroke-width="1"/></g>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style="display:block;overflow:hidden;background:#050c16;border:1px solid var(--line2)"><text x="${cx}" y="14" text-anchor="middle" fill="rgba(160,190,220,.6)" font-size="11">N</text>${rings}${marks}${target}${me}</svg>`;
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
    <div style="flex:1;min-height:0;display:flex">${bioMinimap(s, E, 560, 640)}</div>
    <span class="soft" style="font-size:12px;line-height:1.35">Círculo: distancia mínima a cada muestra de la especie en curso; rojo mientras estás dentro, verde cuando ya puedes tomar la siguiente. Puntos grises: especies ya analizadas. Flecha rosa: destino fijado.</span>
  </section>`;

  // ---- este cuerpo
  let mid;
  if (!b) mid = `<section class="pn card"><span class="ti" style="font-size:16px">Este cuerpo</span><div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">No estás cerca de un cuerpo</span><span style="font-size:14px">Al acercarte a un planeta con señales biológicas verás aquí sus géneros, especies posibles y su valor.</span></div></section>`;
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
    const krows = known.slice(ui.exoKnownPage * kPer, ui.exoKnownPage * kPer + kPer).map((x) => `<div class="in" style="padding:6px 12px;display:flex;flex-direction:column;gap:4px"><span style="display:flex;justify-content:space-between;gap:8px"><span class="va nowrap" style="font-size:14px">${esc(x.species)}</span><span class="eb dim nowrap" style="font-size:10px">${fmtCr(x.value)} · ${x.count} conocida${x.count === 1 ? '' : 's'}</span></span>${x.pts.slice(0, 3).map((p) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;gap:6px;align-items:center"><span class="num amber" style="font-size:13px">${nf(p.lat, 4)} · ${nf(p.lon, 4)}</span><span class="eb dim" style="font-size:10px">${p.d != null ? fmtM(p.d) : ''}</span><button type="button" class="tab small" data-spotcopy="${p.lat},${p.lon}">Copiar</button><button type="button" class="tab small" data-spot="${p.lat},${p.lon}" title="Fija estas coordenadas como destino de la brújula en Órbita planetaria">A Órbita</button></div>`).join('')}${x.pts.length > 3 ? `<span class="soft" style="font-size:11px">+${nf(x.pts.length - 3)} ubicaciones más en Spansh</span>` : ''}</div>`).join('');
    const sysN = clean(X.system.name || s.location.system) || '';
    const others = X.bodies.filter((y) => y.bio > 0 && y.name !== b.name).map((y) => shortBodyName(y.name, sysN));
    const nav = v.surfaceNav && v.surfaceNav.sameBody ? v.surfaceNav : null;
    const rel = nav && nav.relative;
    const navLine = s.surfaceTarget ? `<div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border-color:#ff5ac8"><span style="display:flex;flex-direction:column"><span class="eb" style="color:#ff5ac8">Destino fijado</span><span class="num" style="font-size:18px">${nav ? `${fmtM(nav.distance)} · ${rel == null ? '' : Math.abs(rel) <= 5 ? 'de frente' : `gira ${nf(Math.abs(rel))}° a la ${rel > 0 ? 'derecha' : 'izquierda'}`}` : 'en otro cuerpo'}</span></span><button type="button" class="tab small" data-coord="clear">Quitar</button></div>` : '';
    mid = `<section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti nowrap" style="font-size:16px">Este cuerpo</span>${pager2('exobody', ui.exoBodyPage, pages)}</div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${stat('Señales biológicas', b.bio != null ? nf(b.bio) : '—', b.bio ? 'cyan' : '')}${stat('Analizadas', `${scans.filter((x) => x.step >= 3).length}${b.bio ? ` / ${b.bio}` : ''}`)}${stat('Primera pisada', xb && xb.wasFootfalled != null ? (xb.wasFootfalled ? 'No' : 'Sí · ×5') : '—', firstFoot ? 'cyan' : '')}</div>
      <div style="display:flex;flex-direction:column;gap:4px">${rows.slice(ui.exoBodyPage * _pg_exobody, (ui.exoBodyPage + 1) * _pg_exobody).map((r) => r.html).join('') || `<span class="soft" style="font-size:14px">${b.bio ? 'Escanea el cuerpo con el DSS (sondas) para ver los géneros.' : b.bio === 0 ? `Este cuerpo no tiene señales biológicas.${others.length ? ` En este sistema las hay en ${others.map(esc).join(', ')}.` : ''}` : 'Sin señales biológicas conocidas.'}</span>`}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px"><span class="eb">Ubicaciones de otros comandantes · Spansh</span>${pager2('exoknown', ui.exoKnownPage, kpages)}</div>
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
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Muestras sin vender', nf(U.list.length), U.list.length ? 'cyan' : '')}${stat('Valor base', U.list.length ? fmtCr(U.value) + (U.unknown ? ' +¿?' : '') : '—', U.value ? 'cyan' : '')}</div>
    <div style="display:flex;flex-direction:column;gap:4px">${U.list.slice(0, 3).map((x) => `<div class="in" style="display:flex;justify-content:space-between;gap:8px;padding:5px 10px"><span class="va nowrap" style="font-size:13px">${esc(x.name)}</span><span class="num" style="font-size:13px">${fmtCrShortM(x.value)}</span></div>`).join('')}</div>
    ${U.list.length > 3 ? '<button type="button" class="tab small" data-goto="exploracion" style="align-self:flex-start">Ver todas en Navegación › Exploración</button>' : ''}
    <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Se venden en Vista Genomics. Si mueres, se pierden.</span>
  </section>`;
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
        const on = plan && plan.body === b.name && plan.lat === pt.lat && plan.lon === pt.lon;
        return `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px;align-items:center"><span class="num amber" style="font-size:13px">${nf(pt.lat, 4)} · ${nf(pt.lon, 4)}</span><button type="button" class="tab small" data-exocopy="${bi}:${xi}:${pi}">Copiar</button><button type="button" class="tab small ${on ? 'on' : ''}" data-exoplan="${bi}:${xi}:${pi}" title="Fija estas coordenadas en Órbita planetaria (si aún no estás en ese planeta, al entrar en su órbita)">${on ? '★ En Órbita' : 'A Órbita'}</button></div>`;
      }).join('');
      return `<div class="in" style="padding:6px 10px;display:flex;flex-direction:column;gap:4px"><span style="display:flex;justify-content:space-between;gap:8px"><span class="nowrap">${esc(x.species)}</span><span class="num ${x.value ? '' : 'soft'}" style="font-size:13px">${x.value ? fmtCr(x.value) : '¿?'}</span></span>${locs || '<span class="soft" style="font-size:12px">Sin ubicación conocida</span>'}${x.points.length > 3 ? `<span class="soft" style="font-size:11px">+${nf(x.points.length - 3)} ubicaciones más en Spansh</span>` : ''}</div>`;
    }).join('') || '<span class="soft" style="font-size:12px">Spansh aún no conoce especies aquí.</span>';
    return `<div class="in" style="padding:8px 10px;display:flex;flex-direction:column;gap:5px"><span style="display:flex;justify-content:space-between"><span class="va nowrap">${esc(short)}</span><span class="eb cyan nowrap">${nf(b.bio)} señal${b.bio === 1 ? '' : 'es'} bio</span></span>${sp}</div>`;
  }).join('') || (E.data ? '<div class="empty">Spansh no tiene cuerpos con vida ni ubicaciones en este sistema.</div>' : '');
  const planBox = plan ? `<div class="in" style="padding:8px 12px;border-color:#ff5ac8;display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;flex-direction:column;min-width:0"><span class="eb" style="color:#ff5ac8">Enviado a Órbita planetaria</span><span class="nowrap">${esc(plan.species)} · ${esc(plan.body)}</span></span><button type="button" class="nav-btn" style="width:90px" data-exoplanclear="1">Quitar</button></div>` : '';
  return `${head}${msg}${fb}<div style="display:flex;justify-content:space-between;align-items:center"><span class="soft" style="font-size:12px">${bodies.length ? `${nf(bodies.length)} cuerpo${bodies.length === 1 ? '' : 's'} con vida` : ''}</span>${bodies.length > per ? pager2('xexo', ui.xExoPage, pages) : ''}</div><div style="display:flex;flex-direction:column;gap:6px">${rows}</div>${planBox}<span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">«Copiar» deja «lat, lon» para pegarlo con «Pegar» en Órbita planetaria; «A Órbita» lo fija directo como destino de la brújula.</span>`;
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
