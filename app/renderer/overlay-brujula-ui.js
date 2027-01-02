'use strict';

/* Overlay de la brújula (ventana aparte de app/overlay.js, ajustes «brujulaOverlay»). Dibuja la misma brújula que Órbita planetaria
 * (compassSvg / compassSvgScify de screens/brujula.js) hacia el destino de superficie que tienes: la planta marcada en Exobiología,
 * un destino del juego o unas coordenadas. Sale solo con el juego delante y cuando el destino está en el cuerpo en el que estás. */

function render() { drawOverlay(); }

function drawOverlay() {
  i18nSync();
  const el = document.getElementById('ovl');
  const o = (ui.prefs && ui.prefs.brujulaOverlay) || {};
  applySkin();
  el.classList.toggle('nofr', o.frame !== true); // por defecto sin marco ni fondo, para que no moleste
  el.classList.toggle('nobg', o.bg !== true);
  ovShape.apply(el, o);
  document.body.style.opacity = String(Math.min(100, Math.max(30, Number(o.opacity) || 100)) / 100);
  const v = ui.snap && ui.snap.view;
  let nav = v && v.surfaceNav;
  let name = v && v.navTarget ? v.navTarget.name : null;
  const testing = Date.now() < (ui.ovlTestUntil || 0);
  if (testing && !(nav && nav.sameBody)) { nav = { heading: 28, bearing: 52, relative: 24, distance: 1840, sameBody: true }; name = 'Cactoida Pullulanta'; } // datos de ejemplo para «Probar overlay»
  const flags = (ui.snap && ui.snap.state && ui.snap.state.status && ui.snap.state.status.flags) || {};
  if (!testing && flags.isInSRV) { // la brújula del overlay es de la nave: en el Rhino, el Scarab, el Scorpion o la Nomad no sale
    if (ui.ovlWhy !== 'vehiculo') { ui.ovlWhy = 'vehiculo'; if (window.edbubble.log) window.edbubble.log('[overlay-brujula] solo en la nave'); }
    el.hidden = true; el.innerHTML = ''; reportSize(0, 0); return;
  }
  const why = !nav ? 'sin destino de superficie' : !nav.sameBody ? 'el destino está en otro cuerpo' : nav.distance == null ? 'sin distancia (no estás en la superficie)' : 'visible';
  if (why !== ui.ovlWhy) { ui.ovlWhy = why; if (window.edbubble.log) window.edbubble.log(`[overlay-brujula] ${why}`); }
  if (why !== 'visible') { el.hidden = true; el.innerHTML = ''; reportSize(0, 0); return; }
  const rel = nav.relative;
  const ahead = rel != null && Math.abs(rel) <= 5;
  const turn = rel == null ? 'Sin rumbo' : ahead ? 'De frente' : Math.abs(rel) >= 165 ? 'Detrás · da la vuelta' : t(rel > 0 ? 'Gira {n}° a la derecha' : 'Gira {n}° a la izquierda', { n: nf(Math.abs(rel), 0) });
  const svg = document.body.dataset.skin === 'nave' ? compassSvgScify(nav, 250) : compassSvg(nav, 250);
  el.innerHTML = `<div class="o-s" style="width:100%;display:flex;align-items:center;gap:8px;font-size:15px">${name ? `${bioGlyph(bioGenusOf(name), 22, 'var(--amber,#ff5ac8)')}<span style="overflow:hidden;text-overflow:ellipsis">★ ${esc(name)}</span>` : 'Brújula'}</div>${svg}
    <div class="row"><div><div class="eb" style="font-size:10px">Distancia</div><div class="big">${fmtDist(nav.distance)}</div></div><div><div class="eb" style="font-size:10px">Rumbo obj. · tuyo</div><div class="num" style="font-size:22px"><span class="amber">${nf(nav.bearing, 0)}°</span> · ${nav.heading != null ? `${nav.heading}°` : '—'}</div></div></div>
    <div class="o-f" style="width:100%;justify-content:center;margin:0"><span class="${ahead ? 'on' : ''}">▶ ${turn}</span></div>`;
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
  // Esta ventana no recibe los cambios por 'ed:update': los pide ella (la brújula tiene que girar con la nave)
  setInterval(async () => { try { const s = await window.edbubble.snapshot(); if (s) { ui.snap = s; drawOverlay(); } } catch (e) { /* lo intenta de nuevo */ } }, 500);
  drawOverlay();
})();
