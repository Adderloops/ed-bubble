'use strict';

/* Overlay del radar de minería (ventana aparte de app/overlay.js, ajustes «radarOverlay»). Dibuja el mismo radar que la pantalla de
 * Minería (siteRadar y exploreLayer de screens/mineria.js): en el Rhino con el terreno explorado, el centro y el borde; en la nave,
 * el radar de sitios de la flota. Se ve solo con el juego delante (lo decide app/overlay.js) y mientras haya algo que mostrar. */

function render() { drawOverlay(); }

function drawOverlay() {
  i18nSync();
  const el = document.getElementById('ovl');
  const o = (ui.prefs && ui.prefs.radarOverlay) || {};
  applySkin();
  el.classList.toggle('nofr', o.frame === false); // «Marco» desactivado: sin borde ni brillo
  el.classList.toggle('nobg', o.bg === false); // «Fondo» desactivado: sin el panel oscuro
  ovShape.apply(el, o);
  document.body.style.opacity = String(Math.min(100, Math.max(30, Number(o.opacity) || 85)) / 100);
  const st = ui.snap && ui.snap.state;
  const mv = (ui.snap && ui.snap.view && ui.snap.view.mine) || {};
  const flags = (st && st.status && st.status.flags) || {};
  const inSrv = !!flags.isInSRV && /rhino/i.test((st && st.srv && st.srv.type) || ''); // en la Nomad y el Scarab no hay radar del Rhino
  const testing = Date.now() < (ui.ovlTestUntil || 0);
  // un overlay por vehículo: el de minería es del Rhino (y de la nave con sitios de la flota); en la Nomad y el SRV no sale
  const vt = String((st && st.srv && st.srv.type) || '');
  if (!testing && flags.isInSRV && vt && !/rhino/i.test(vt)) {
    if (ui.ovlWhy !== 'vehiculo') { ui.ovlWhy = 'vehiculo'; if (window.edbubble.log) window.edbubble.log('[overlay-radar] solo con el Rhino'); }
    el.hidden = true; el.innerHTML = ''; reportSize(0, 0); return;
  }
  let sites = (mv.sites || []).filter((x) => x.dist != null);
  let ex = inSrv ? mv.explore : null;
  let heading = st && st.status ? st.status.heading : 0;
  let pos = mv.pos;
  if (testing && !pos) { // datos de ejemplo para «Probar overlay»
    pos = { lat: 0, lon: 0, body: 'Ejemplo' }; heading = 20;
    sites = [{ lat: 0, lon: 0, mineral: 'Platino', rigs: 3, zone: 2, dist: 1500, rel: 30, usable: true }, { lat: 0, lon: 0, mineral: 'Osmio', rigs: 2, zone: 2, dist: 3200, rel: -80, usable: true }];
    const pts = []; for (let a = 0; a < 300; a += 5) pts.push([Math.round(-900 + 3750 * Math.cos((a * Math.PI) / 180)), Math.round(700 + 3750 * Math.sin((a * Math.PI) / 180))]);
    ex = { pts, scanM: 2000, km2: 61.2, pct: 58, borderM: 6300, rings: [3750, 5500], center: { x: -900, y: 700, src: 'manual' }, autoRange: 9000 };
  }
  const why = !pos ? 'no estás en la superficie de un planeta' : !(inSrv || sites.length || testing) ? 'en la nave solo se muestra con sitios (de la flota o marcados por ti)' : 'visible';
  if (why !== ui.ovlWhy) { ui.ovlWhy = why; if (window.edbubble.log) window.edbubble.log(`[overlay-radar] ${why}`); }
  if (why !== 'visible') { el.hidden = true; el.innerHTML = ''; reportSize(0, 0); return; }
  const exr = ex ? { ...ex, range: radarRangeM() || ex.autoRange || null } : null;
  const rg = radarRangeM();
  if (ui.lastRange !== undefined && ui.lastRange !== rg) ui.rangeUntil = Date.now() + 4000; // al cambiar el alcance se enseña 4 s
  ui.lastRange = rg;
  const rangeTag = Date.now() < (ui.rangeUntil || 0) ? `<span class="o-rg">${t('ALCANCE')} ${rg ? `${rg / 1000} km` : 'AUTO'}</span>` : '';
  const near = sites.find((x) => x.usable !== false) || sites[0];
  const byMin = {};
  sites.forEach((x) => { const k = mnName(x.mineral || x.type || '?'); (byMin[k] = byMin[k] || { n: 0, x }).n += 1; });
  const legend = Object.keys(byMin).length ? `<div class="o-lg">${Object.entries(byMin).map(([k, v]) => `<span><i style="background:${mineColor(v.x)}"></i>${esc(mnName(k))} ${v.n}</span>`).join('')}</div>` : ''; // minerales del radar, como el panel de la app
  const bits = [];
  if (ex) bits.push(ex.pct != null ? `▶ ${ex.pct} % explorado` : `▶ ${nf(ex.km2, 1)} km² recorridos`);
  if (ex && !ex.center) bits.push('▶ sin centro marcado');
  if (inSrv && mv.zoneUnknown) bits.push('▲ zona desconocida · fíjala como destino');
  if (near) bits.push(`▶ ${esc(mnName(near.mineral || near.type || '?'))} ${fmtDist(near.dist)} ${turnArrow(near.rel)}`);
  el.innerHTML = `<div class="o-h ti" style="display:flex;justify-content:space-between;align-items:baseline"><span>${inSrv ? t('Radar · Rhino') : t('Radar · sitios')}</span>${rangeTag}</div>${siteRadar(sites, null, pos, true, 560, exr, heading)}${legend}${bits.length ? `<div class="o-f">${bits.map((b) => `<span>${b}</span>`).join('')}</div>` : ''}`;
  el.hidden = false;
  i18nDom(el); (ovShape.fit(el), reportSize(el.offsetWidth, el.offsetHeight));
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
  // Esta ventana no recibe los cambios por 'ed:update': los pide ella cada segundo (el radar tiene que moverse con el Rhino)
  setInterval(async () => { try { const s = await window.edbubble.snapshot(); if (s) { ui.snap = s; drawOverlay(); } } catch (e) { /* lo intenta de nuevo */ } }, 1000);
  drawOverlay();
})();
