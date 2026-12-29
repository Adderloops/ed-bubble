'use strict';

/* Overlay de muestras de exobiología (ventana aparte de app/overlay.js, ajustes «exoOverlay»). Sale al tomar la primera muestra de una
 * planta y enseña lo mismo que la tarjeta «Muestreo» de Exobiología: la especie, las muestras (1/2/3), cuánto te falta para poder tomar
 * la siguiente y el minimapa con el círculo de distancia mínima y hacia dónde apunta el morro. Se oculta al terminar de analizar la planta. */

function render() { drawOverlay(); }

function drawOverlay() {
  const el = document.getElementById('ovl');
  const o = (ui.prefs && ui.prefs.exoOverlay) || {};
  applySkin();
  el.classList.toggle('nofr', o.frame === false);
  el.classList.toggle('nobg', o.bg === false);
  document.body.style.opacity = String(Math.min(100, Math.max(30, Number(o.opacity) || 85)) / 100);
  const st = ui.snap && ui.snap.state;
  const E0 = ui.snap && ui.snap.view && ui.snap.view.exobio;
  let E = E0; let s = st;
  const testing = Date.now() < (ui.ovlTestUntil || 0);
  // un overlay por vehículo: este es el de la Nomad (y el de la nave y a pie); en el SRV y el Rhino no sale
  const vf = (st && st.status && st.status.flags) || {};
  const vt = String((st && st.srv && st.srv.type) || '');
  if (!testing && vf.isInSRV && vt && !/lander/i.test(vt)) {
    if (ui.ovlWhy !== 'vehiculo') { ui.ovlWhy = 'vehiculo'; if (window.edbubble.log) window.edbubble.log('[overlay-exo] en el SRV o el Rhino no se muestra'); }
    el.hidden = true; el.innerHTML = ''; reportSize(0, 0); return;
  }
  if (testing && !(E0 && E0.current)) { // datos de ejemplo para «Probar overlay»
    const R = 2400000; const m = (d) => d / ((R * Math.PI) / 180);
    s = { surfaceTarget: null, status: { bodyName: 'Ejemplo 4' } };
    E = { radius: R, pos: { lat: 0, lon: 0, heading: 70 }, scans: [], current: { species: 'Cactoida Pullulanta', genus: 'Cactoida', range: 300, step: 2, nearest: 180, ok: false, need: 120, genusKey: 'a' }, species: [
      { genusKey: 'a', range: 300, done: false, points: [{ lat: m(-180), lon: m(60), dist: 180 }, { lat: m(120), lon: m(-420), dist: 440 }] },
      { genusKey: 'b', range: 150, done: true, points: [{ lat: m(260), lon: m(300), dist: 400 }] }] };
  }
  const C = E && E.current;
  // Sin muestra en curso también sale si estás en la superficie de un cuerpo con plantas (escaneadas, marcadas o con señal biológica)
  const jb = (st && st.bodies && E && st.bodies[E.bodyName]) || {};
  const bioHere = !!((jb.signals || []).some((x) => x.key === 'biological' && x.count > 0) || (jb.genuses && jb.genuses.length));
  const hereScans = E ? (E.scans || []).filter((x) => x.here) : [];
  const tgHere = !!(st && st.surfaceTarget && st.surfaceTarget.name && ui.snap.view.surfaceNav && ui.snap.view.surfaceNav.sameBody);
  // Sin muestra en curso, el radar de búsqueda solo sale con la página Exobiología abierta (o en la Nomad); si estás minando, no
  const pageOk = testing || vf.isInSRV || ui.page === 'exobiologia';
  const search = !C && pageOk && E && E.pos && E.radius && (bioHere || hereScans.length || tgHere || (E.species || []).length);
  const why = !E ? 'sin datos' : !E.pos ? 'sin posición (no estás en la superficie)' : !C && !pageOk ? 'página Exobiología no abierta' : !C && !search ? 'este cuerpo no tiene plantas conocidas' : 'visible';
  if (why !== ui.ovlWhy) { ui.ovlWhy = why; if (window.edbubble.log) window.edbubble.log(`[overlay-exo] ${why}`); }
  if (why !== 'visible') { el.hidden = true; el.innerHTML = ''; reportSize(0, 0); return; }
  if (!C) { // buscando plantas: radar con las escaneadas, la marcada y las ya muestreadas
    const todo = hereScans.filter((x) => !x.sampled).length;
    const doneN = (E.species || []).filter((x) => x.done).length; // plantas ya analizadas en este cuerpo (aunque no tengan escaneo con posición)
    const near = hereScans.filter((x) => !x.sampled && x.dist != null).sort((a, b) => a.dist - b.dist)[0];
    const SP = ui.snap && ui.snap.view && ui.snap.view.sysplantas; // plantas del cuerpo (core/sysplantas.js): resumen con géneros y valores
    const sumB = SP ? (SP.bodies || []).find((x) => x.name === E.bodyName) || null : null;
    const tgOn = !!(s && s.surfaceTarget && s.surfaceTarget.name && ui.snap.view.surfaceNav && ui.snap.view.surfaceNav.sameBody); // con planta marcada su distancia ya sale en su fila
    const sysN0 = String((st && st.location && st.location.system) || ''); const bn0 = String(E.bodyName || '');
    const short0 = sysN0 && bn0.toLowerCase().startsWith(sysN0.toLowerCase()) ? bn0.slice(sysN0.length).trim() || bn0 : bn0;
    el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="o-h" style="font-size:20px">Plantas · ${esc(short0)}</span><span class="eb" style="font-size:10px;color:var(--cyan)">▲ MORRO ARRIBA</span></div>
      <div class="o-s">${sumB && !todo ? `${sumB.signals} señal${sumB.signals === 1 ? '' : 'es'} biológica${sumB.signals === 1 ? '' : 's'} · ${sumB.allDone ? 'todas analizadas' : `${sumB.doneN} analizada${sumB.doneN === 1 ? '' : 's'}`}` : todo ? `${todo} por muestrear` : hereScans.length ? 'Todas muestreadas' : doneN ? `${doneN} planta${doneN === 1 ? '' : 's'} analizada${doneN === 1 ? '' : 's'} aquí` : 'Sin escaneos aquí todavía'}</div>
      <div style="height:340px">${bioMinimap(s, E, 340, 340, true)}</div>
      ${sumB ? bioBodyCard(sumB, 'Resumen del planeta') : hereScans.length ? '' : genusRows(jb, E) + knownRow(E, s)}${bioLegend(s, E, 4, !!sumB)}
      ${tgOn ? '' : `<div class="o-f" style="margin:0"><span>${near ? `▶ Más cercana ${fmtM(near.dist)}` : ''}</span><span></span></div>`}`;
    el.hidden = false; reportSize(el.offsetWidth, el.offsetHeight); return;
  }
  const okCol = C.ok ? '#4be08a' : C.nearest == null ? 'var(--amber)' : '#ff5a5a';
  const status = C.nearest == null ? 'Sin posición' : C.ok ? 'Ya puedes tomar la siguiente' : `Aléjate ${fmtM(C.need)} más`;
  const analysed = E.species.filter((x) => x.done).length;
  const dots = [1, 2, 3].map((i) => `<i class="${i <= C.step ? 'on' : ''}"></i>`).join('');
  const sysN = String((st && st.location && st.location.system) || ''); const bn = String(E.bodyName || '');
  const bodyShort = sysN && bn.toLowerCase().startsWith(sysN.toLowerCase()) ? bn.slice(sysN.length).trim() || bn : bn;
  const sub = [esc(bodyShort), `Muestra ${C.step} de 3`, C.range != null ? `mín. ${fmtM(C.range)}` : ''].filter(Boolean).join(' · ');
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="o-h" style="font-size:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(C.species || C.genus)}</span><span class="dots">${dots}</span></div>
    <div class="o-s">${sub}</div>
    <div class="st" style="color:${okCol}">${status}</div>
    <div style="height:340px">${bioMinimap(s, E, 340, 340, true)}</div>
    ${bioLegend(s, E, 4)}
    <div class="o-f" style="margin:0"><span>${markedLine(s, E, C)}</span><span>${analysed ? `${analysed} analizada${analysed === 1 ? '' : 's'}` : ''}</span></div>`;
  el.hidden = false;
  reportSize(el.offsetWidth, el.offsetHeight);
}

/** Línea de abajo: con una planta marcada en este cuerpo, la distancia a ella; si no, la muestra más cercana de la especie en curso. */
function markedLine(s, E, C) {
  const tg = s && s.surfaceTarget; const pos = E && E.pos;
  if (tg && tg.lat != null && pos && E.radius && (!tg.body || tg.body === (s.status && s.status.bodyName))) {
    const r = Math.PI / 180;
    const d = Math.hypot((tg.lon - pos.lon) * Math.cos(pos.lat * r) * r * E.radius, (tg.lat - pos.lat) * r * E.radius);
    return `▶ Planta marcada ${fmtM(d)}`;
  }
  return C.nearest != null ? `▶ Más cercana ${fmtM(C.nearest)}` : '';
}

/** Géneros posibles en el cuerpo (con su valor), para cuando aún no hay escaneos: de las predicciones o, si faltan, de las señales del diario. */
function genusRows(jb, E) {
  const info = (ui.bodyInfo && ui.bodyInfo[E.bodyName]) || null;
  const by = new Map();
  for (const p of (info && info.predictions) || []) {
    if (!p.genus) continue;
    const g = by.get(p.genus) || { name: p.genus, lo: null, hi: null };
    if (p.value != null) { g.lo = g.lo == null ? p.value : Math.min(g.lo, p.value); g.hi = g.hi == null ? p.value : Math.max(g.hi, p.value); }
    by.set(p.genus, g);
  }
  if (!by.size) for (const g of jb.genuses || []) by.set(g.name, { name: g.name, lo: null, hi: null });
  if (!by.size) return '';
  const M = (v) => `${(v / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 2 })} M`;
  const doneG = new Set((E.species || []).filter((x) => x.done).map((x) => String(x.genus || '').toLowerCase()));
  const all = [...by.values()].map((g) => ({ ...g, done: doneG.has(g.name.toLowerCase()) }));
  const rows = all.slice(0, 4).map((g) => `<div class="lg-r">${bioGlyph(bioGenusOf(g.name), 22, '#cfd8e6')}<span class="lg-n"><b>${esc(g.name)}</b><i>${g.done ? 'analizada ✓' : 'posible'}</i></span><span class="lg-d">${g.lo == null ? '' : g.lo === g.hi ? M(g.lo) : `${M(g.lo)} – ${M(g.hi)}`}</span></div>`).join('');
  return `<div class="eb" style="font-size:10px">Géneros en este cuerpo${all.length > 4 ? ` · +${all.length - 4} más` : ''}</div>${rows}`;
}

/** La planta conocida más cercana por otros comandantes (Spansh o Canonn), con distancia y hacia dónde queda respecto al morro. */
function knownRow(E, s) {
  const info = (ui.bodyInfo && ui.bodyInfo[E.bodyName]) || null;
  if (!info || !E.pos || !E.radius) return '';
  const tg = s && s.surfaceTarget && s.surfaceTarget.name ? s.surfaceTarget : null;
  let best = null;
  for (const x of info.species || []) {
    const pts = x.points && x.points.length ? x.points : x.lat != null ? [{ lat: x.lat, lon: x.lon }] : [];
    for (const p of pts) {
      if (tg && Math.abs(p.lat - tg.lat) < 1e-4 && Math.abs(p.lon - tg.lon) < 1e-4) continue; // la marcada ya sale en la leyenda
      const d = haversine(E.pos, p, E.radius);
      if (!best || d < best.d) best = { d, p, name: x.species, src: p.src };
    }
  }
  if (!best) return '';
  const r = (v) => (v * Math.PI) / 180;
  const y = Math.sin(r(best.p.lon - E.pos.lon)) * Math.cos(r(best.p.lat));
  const x = Math.cos(r(E.pos.lat)) * Math.sin(r(best.p.lat)) - Math.sin(r(E.pos.lat)) * Math.cos(r(best.p.lat)) * Math.cos(r(best.p.lon - E.pos.lon));
  const brg = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  let rel = E.pos.heading != null ? brg - E.pos.heading : null;
  if (rel != null) { rel = ((rel + 540) % 360) - 180; }
  const where = rel == null ? '' : Math.abs(rel) <= 5 ? 'de frente' : `${Math.round(Math.abs(rel))}° a la ${rel > 0 ? 'derecha' : 'izquierda'}`;
  const src = best.src === 'canonn' ? 'Canonn' : best.src === 'ambos' ? 'Spansh + Canonn' : 'Spansh';
  return `<div class="lg-r">${bioGlyph(bioGenusOf(best.name), 22, '#cfd8e6')}<span class="lg-n"><b>${esc(best.name)}</b><i>más cercana conocida · ${rel == null ? '' : `<span style="display:inline-block;transform:rotate(${Math.round(rel)}deg)">▲</span> `}${where} · ${src}</i></span><span class="lg-d">${fmtDist(best.d)}</span></div>`;
}

let lastSize = '';
function reportSize(w, h) {
  const k = `${w}x${h}`;
  if (k === lastSize) return;
  lastSize = k;
  if (window.edbubble && window.edbubble.overlaySize) window.edbubble.overlaySize(w, h);
}

async function loadPrefs() { try { const p = await window.edbubble.settings(); if (p) { ui.prefs = p; drawOverlay(); } } catch (e) { /* sigue con los de antes */ } }

if (window.edbubble.onOverlayTest) window.edbubble.onOverlayTest((until) => { ui.ovlTestUntil = until; drawOverlay(); setTimeout(drawOverlay, 15600); });
(async () => {
  try { ui.snap = await window.edbubble.snapshot(); } catch (e) { /* sin datos todavía */ }
  await loadPrefs();
  window.edbubble.onUpdate((snap) => { ui.snap = snap; drawOverlay(); });
  if (window.edbubble.onOverlayPrefs) window.edbubble.onOverlayPrefs(loadPrefs);
  // Esta ventana no recibe los cambios por 'ed:update': los pide ella (el minimapa tiene que moverse contigo)
  setInterval(async () => { try { const s = await window.edbubble.snapshot(); if (window.edbubble.page) ui.page = await window.edbubble.page(); if (s) { ui.snap = s; drawOverlay(); } } catch (e) { /* lo intenta de nuevo */ } }, 700);
  // predicciones de especies del cuerpo (las de la página Órbita planetaria): se piden cada pocos segundos
  const loadBodies = async () => { try { const b = await window.edbubble.bodies(); if (b) { ui.bodyInfo = { ...(ui.bodyInfo || {}), ...b }; drawOverlay(); } } catch (e) { /* sin predicciones */ } };
  loadBodies(); setInterval(loadBodies, 6000);
  drawOverlay();
})();
