'use strict';

/* Overlay de la alarma de planetas raros (ventana aparte de app/overlay.js, ajustes «rareOverlay»). Una tarjeta por aviso sin ver, con el
 * color de la alarma y parpadeo; sale sola al saltar una alarma (las que tengan «Overlay del juego») y se quita con «Visto» en la app. */

function render() { drawOverlay(); }

function drawOverlay() {
  i18nSync();
  const el = document.getElementById('ovl');
  const o = (ui.prefs && ui.prefs.rareOverlay) || {};
  applySkin();
  el.classList.toggle('nofr', o.frame === false);
  el.classList.toggle('nobg', o.bg === false);
  ovShape.apply(el, o);
  document.body.style.opacity = String(Math.min(100, Math.max(30, Number(o.opacity) || 95)) / 100);
  let list = (((ui.snap && ui.snap.view && ui.snap.view.rare) || {}).active || []).filter((a) => a.overlay !== false && rareLive(a));
  if (!list.length && Date.now() < (ui.ovlTestUntil || 0)) { // datos de ejemplo para «Probar overlay»
    list = [{ id: 'ej', color: 'auto', ruleName: 'Muy raras', body: 'Chroalks AA-A h9 5 f', cls: 'Rocky body', atmo: 'Thin Ammonia-rich', landable: true, known: 13, gravity: 0.41, temp: 214, dist: 3420, src: 'fss' }];
  }
  if (!list.length) { el.hidden = true; el.innerHTML = ''; reportSize(0, 0); return; }
  const shown = list.slice(0, 3);
  el.innerHTML = shown.map((a) => {
    const what = [a.atmo && !/^no atmosphere$/i.test(a.atmo) ? a.atmo : null, a.cls, a.volc].filter(Boolean).join(' · ');
    const bits = [a.known ? t('1 de {n} conocidos', { n: nf(a.known) }) : null, a.value ? t('≈ {n} M CR al cartografiar', { n: nf(a.value / 1e6, 1) }) : null, a.landable ? t('aterrizable') : null, a.terra ? t('terraformable') : null, a.gravity != null ? `${nf(a.gravity, 2)} g` : null, a.temp != null ? `${nf(a.temp, 0)} K` : null, a.dist != null ? t('a {n} Ls', { n: nf(a.dist, 0) }) : null].filter(Boolean).join(' · ');
    return `<div class="rc" style="${rareStyle(a.color)}"><div class="rk"><i></i>${esc(t('★ Planeta raro · {n}', { n: a.ruleName }))}</div><div class="rn">${esc(a.body || a.system)}</div><div class="rl">${esc(what)}</div><div class="rs">${esc(bits)}${a.src === 'spansh' ? ` · ${t('ya conocido por Spansh')}` : ''}</div></div>`;
  }).join('') + (list.length > shown.length ? `<div class="o-s" style="text-align:right">${esc(t('+ {n} más en la app', { n: list.length - shown.length }))}</div>` : '');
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
  // esta ventana no recibe 'ed:update': pide el estado ella (y así los avisos de 30 s / 2 min caducan solos)
  setInterval(async () => { try { const s = await window.edbubble.snapshot(); if (s) ui.snap = s; } catch (e) { /* lo intenta de nuevo */ } drawOverlay(); }, 700);
  drawOverlay();
})();
