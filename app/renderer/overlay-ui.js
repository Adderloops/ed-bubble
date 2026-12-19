'use strict';

/* Overlay de la lista de compra (ventana aparte de app/overlay.js). Pinta la suma de lo que falta en los proyectos de Raven que estás
 * haciendo (los marcados en Colonización › Raven), con la skin elegida en la app. Los datos y las funciones vienen de los mismos
 * módulos que la pantalla de Colonización (shared/estado.js, shared/utilidades.js y screens/raven.js). */

function render() { drawOverlay(); } // raven.js llama a render() cuando llegan datos nuevos

function drawOverlay() {
  const el = document.getElementById('ovl');
  const o = (ui.prefs && ui.prefs.overlay) || {};
  applySkin();
  document.body.style.opacity = String(Math.min(100, Math.max(30, Number(o.opacity) || 85)) / 100);
  const c = ui.snap && ui.snap.view && ui.snap.view.col;
  // Solo con el mercado abierto: el mismo momento en que la app salta a Comercio (atracado y mercado abierto, hasta que despegas)
  const mode = ui.snap && ui.snap.view && ui.snap.view.mode;
  const inMarket = !!(mode && mode.key === 'docked-market');
  const act = c ? ravenActive() : [];
  const shop = c && act.length ? ravenShop(act, c) : null;
  if (!shop || !shop.resources.length || (o.onlyMarket !== false && !inMarket)) { el.hidden = true; el.innerHTML = ''; reportSize(0, 0); return; }
  const cols = act.slice(0, 3);
  const grid = `minmax(0,1fr) ${cols.map(() => '58px').join(' ')} 66px`;
  const rows = shop.resources.map((r) => `<div class="o-r${r.aboard > 0 ? ' have' : ''}" style="grid-template-columns:${grid}"><span>${esc(r.name)}</span>${cols.map((p) => `<span class="n">${r.by[p.buildId] ? nf(r.by[p.buildId]) : '—'}</span>`).join('')}<span class="t">${nf(r.remaining)}</span></div>`).join('');
  el.innerHTML = `<div class="o-h ti">Lista de compra</div><div class="o-s">${act.map((p) => esc(ravenDisplayName(p))).join(' · ')}</div>
    <div class="o-r h" style="grid-template-columns:${grid}"><span>Mercancía</span>${cols.map((p) => `<span class="n">${esc(ravenDisplayName(p).slice(0, 7))}</span>`).join('')}<span class="t">Faltan</span></div>${rows}
    <div class="o-f"><span>▶ ${nf(shop.remaining)} t faltan</span>${shop.trips != null ? `<span>▶ ${nf(shop.trips)} viajes</span>` : ''}</div>`;
  el.hidden = false;
  reportSize(el.offsetWidth, el.offsetHeight);
}

let lastSize = '';
function reportSize(w, h) {
  const k = `${w}x${h}`;
  if (k === lastSize) return;
  lastSize = k;
  if (window.edbubble && window.edbubble.overlaySize) window.edbubble.overlaySize(w, h);
}

async function loadPrefs() { try { const p = await window.edbubble.settings(); if (p) { ui.prefs = p; drawOverlay(); } } catch (e) { /* sigue con los de antes */ } }

(async () => {
  try { ui.snap = await window.edbubble.snapshot(); } catch (e) { /* sin datos todavía */ }
  await loadPrefs();
  window.edbubble.onUpdate((snap) => { ui.snap = snap; drawOverlay(); });
  if (window.edbubble.onOverlayPrefs) window.edbubble.onOverlayPrefs(loadPrefs);
  ravenEnsure();
  setInterval(() => { ravenEnsure(); drawOverlay(); }, 30 * 1000);
  drawOverlay();
})();
