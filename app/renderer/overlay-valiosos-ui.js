'use strict';

/* Overlay «Planetas valiosos» (ventana aparte de app/overlay.js, ajustes «valOverlay»): al llegar a un sistema enseña los planetas que superan el
 * valor mínimo que escribes en Navegación › Exploración (ajuste «valMin»), con su distancia y lo que valen cartografiados; los que ya has
 * cartografiado salen tachados. Los datos salen de view.exploration (Spansh + tus escaneos), así que la lista crece sola con el FSS.
 * Si el sistema no está en Spansh, avisa de que hay que escanearlo. Se oculta cuando no queda nada por cartografiar. */

const VAL_MAX = 8; // filas que caben sin tapar media pantalla; el resto, «+ N más»

function valExample() {
  const b = (id, name, cls, distLs, value, mapped) => ({ id, name, cls, distLs, value, terra: false, landable: false, mapped: !!mapped, scanned: true });
  const list = [b(1, 'AB 5 a', 'Water world', 677, 1400000), b(2, 'AB 3', 'High metal content world', 455, 901281), b(3, 'AB 4', 'High metal content world', 455, 899903, true)];
  return { min: 500000, list, done: 1, left: 2, leftValue: 2301281, waiting: false, honked: true, system: 'Sistema de ejemplo' };
}

function drawOverlay() {
  i18nSync();
  const el = document.getElementById('ovl');
  const o = (ui.prefs && ui.prefs.valOverlay) || {};
  applySkin();
  ovShape.apply(el, o);
  el.classList.toggle('nofr', o.frame === false);
  el.classList.toggle('nobg', o.bg === false);
  document.body.style.opacity = String(Math.min(100, Math.max(30, Number(o.opacity) || 90)) / 100);
  const X = ui.snap && ui.snap.view && ui.snap.view.exploration;
  const min = valMin(ui.prefs);
  let T = X ? valTargets(X, min) : null;
  if (Date.now() < (ui.ovlTestUntil || 0)) T = valExample(); // datos de ejemplo para «Probar overlay»
  const title = `<span class="o-h" style="font-size:20px;white-space:nowrap">${esc(t('★ Objetivos · +{n}', { n: valShort(min) }))}</span>`;
  if (!T || (!T.list.length && !T.waiting) || (T.list.length && !T.left && Date.now() >= (ui.ovlTestUntil || 0))) { el.hidden = true; el.innerHTML = ''; reportSize(0, 0); return; }
  if (!T.list.length) {
    el.innerHTML = `<div class="xh">${title}<span class="o-s" style="color:var(--amber)">${esc(t('Sin escanear'))}</span></div><div class="o-s">${esc(T.system || '')}</div>
      <div class="xs">${esc(t('Este sistema no está en Spansh o no lo has escaneado.'))}<br>${esc(t('Haz el escaneo FSS: aquí saldrán solo los planetas que superen el filtro.'))}</div>`;
  } else {
    const shown = T.list.slice().sort((a, b) => (a.mapped - b.mapped) || ((a.distLs ?? 1e12) - (b.distLs ?? 1e12))).slice(0, VAL_MAX);
    const best = Math.max(...T.list.filter((b) => !b.mapped).map((b) => b.value));
    el.innerHTML = `<div class="xh">${title}<span class="o-s">${esc(t('{a} de {b} hechos', { a: T.done, b: T.list.length }))}</span></div><div class="o-s">${esc(T.system || '')}</div>`
      + shown.map((b) => `<div class="xr${b.mapped ? ' done' : b.value === best ? ' best' : ''}"><span class="xn"><b>★</b> ${esc(shortBody(b.name, T.system))}${b.cls ? `<i>${esc(tr(b.cls))}</i>` : ''}</span><span class="a">${b.distLs != null ? `${nf(b.distLs, 0)} ls` : ''}</span><span class="t">${valShort(b.value)}</span></div>`).join('')
      + (T.list.length > shown.length ? `<div class="o-s" style="text-align:right">${esc(t('+ {n} más', { n: T.list.length - shown.length }))}</div>` : '')
      + `<div class="o-f"><span>${esc(t('Por cartografiar'))}</span><span style="color:var(--amber)">${esc(valShort(T.leftValue))} CR</span></div>`;
  }
  el.hidden = false;
  i18nDom(el); (ovShape.fit(el), reportSize(el.offsetWidth, el.offsetHeight));
}

const shortBody = (name, system) => { const n = String(name || ''); const s = String(system || ''); return s && n.toLowerCase().startsWith(s.toLowerCase() + ' ') ? n.slice(s.length + 1) : n; };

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
  // esta ventana no recibe 'ed:update': pide el estado ella
  setInterval(async () => { try { const s = await window.edbubble.snapshot(); if (s) ui.snap = s; } catch (e) { /* lo intenta de nuevo */ } drawOverlay(); }, 700);
  drawOverlay();
})();
