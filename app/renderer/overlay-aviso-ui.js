'use strict';

/* Aviso dentro del juego (ventana aparte de app/overlay-layout.js): dos overlays se pisaban, uno se ha apartado. Ctrl+Alt+G guarda, Ctrl+Alt+Z lo deja como estaba. */

function render() { /* sin pantalla propia: lo pinta el aviso que llega por IPC */ }

function drawAviso(html) {
  const el = document.getElementById('ovl');
  i18nSync();
  applySkin();
  el.innerHTML = `<div class="o-h" style="font-size:18px">Overlays solapados</div>
    <div style="font-size:15px;line-height:1.3">${html}</div>
    <div style="display:flex;gap:14px;font-size:14px;letter-spacing:.06em;flex-wrap:wrap"><span><b style="color:var(--amber)">Ctrl+Alt+G</b> guardar así</span><span><b style="color:var(--amber)">Ctrl+Alt+Z</b> dejar como estaba</span></div>
    <div class="eb" style="font-size:10px;opacity:.8">Se cierra solo en 20 s · Ajustes › Overlay · Disposición</div>`;
  i18nDom(el);
  el.hidden = false;
}

(async () => {
  try { ui.snap = await window.edbubble.snapshot(); } catch (e) { /* sin datos */ }
  try { const p = await window.edbubble.settings(); if (p) ui.prefs = p; } catch (e) { /* skin por defecto */ }
  window.edbubble.onOverlayAviso((d) => { if (d && typeof d.html === 'string') drawAviso(d.html); });
})();
