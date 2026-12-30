'use strict';

function render() {
  try { fit(); renderNow(); planetBgAttach(); } catch (e) {
    reportError(`render(${ui.section})`, e);
    const scr = $('screen'); ui.screenHtml = null;
    if (scr) scr.innerHTML = '<div class="empty" style="flex:1"><span style="font-size:16px">No se ha podido pintar esta pantalla (ver ed-bubble.log). Se reintenta con la próxima actualización.</span></div>';
    const a = $('hdr-alerts');
    if (a) a.innerHTML = `<span class="eb">Alertas</span><span class="alert danger" title="${esc(String(e && e.message))}">Error al pintar ${esc(ui.section)} · ver ed-bubble.log</span>`;
  }
}

function renderNow() {
  langSync(); // idioma de la app antes de pintar nada (shared/idioma-ui.js)
  applySkin();
  const snap = ui.snap; if (!snap) return;
  const { state: s, view: v } = snap;
  // datos en vivo: lo nuevo se da por visto al salir de su pestaña
  const vw = ui.section === 'powerplay' && ui.ppTab === 'watch';
  const vl = ui.section === 'colonizacion' && ui.colAside === 'live' && ui.colMode !== 'plan';
  if (window.edbubble && window.edbubble.eddnSeen) {
    if (ui.wasWatch && !vw) window.edbubble.eddnSeen('bgs');
    if (ui.wasLive && !vl) window.edbubble.eddnSeen('col');
  }
  ui.wasWatch = vw; ui.wasLive = vl;
  const vwi = ui.section === 'equipo' && (ui.eqTab === 'builds' || ui.eqTab === 'wish');
  const vfc = ui.section === 'carrier' && (ui.fcTab === 'others' || !(v.carrier && v.carrier.has));
  if (window.edbubble && window.edbubble.eddnSeen) {
    if (ui.wasWish && !vwi) window.edbubble.eddnSeen('mods');
    if (ui.wasFc && !vfc) { window.edbubble.eddnSeen('carrier'); window.edbubble.eddnSeen('bar'); }
  }
  ui.wasWish = vwi; ui.wasFc = vfc;
  const typing = !!(document.activeElement && document.activeElement.tagName === 'INPUT' && fieldKey(document.activeElement));
  if (ui.autoJump && v.mode.key !== ui.lastModeKey && !typing) {
    if (!ui.pinned && ui.lastModeKey !== null && BUILT.has(v.mode.section) && v.mode.section !== ui.section && ui.section !== 'ajustes' && jumpAllowed(v.mode.key)) goSection(v.mode.section, true);
    ui.lastModeKey = v.mode.key;
  }
  // diagnóstico: qué veía la app al conceder un atraque
  if (s.docking.active && !ui.dockLogged) { ui.dockLogged = true; reportError('atraque', `plataforma ${s.docking.pad} · ${s.docking.stationType} · sección ${ui.section} · salto auto ${ui.autoJump ? 'sí' : 'no'} · modo ${v.mode.key}`); }
  if (!s.docking.active) ui.dockLogged = false;
  if (ui.finalDest && ui.finalDest.station && s.location.docked && s.location.station && siteName(s.location.station).toLowerCase() === siteName(ui.finalDest.station).toLowerCase()) ui.finalDest = null;
  renderHeader(s, v);
  renderRail(v);
  const typingId = typing ? fieldKey(document.activeElement) : null;
  const sel = typing ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
  if (document.activeElement && (document.activeElement.id === 'skin-select' || document.activeElement.id === 'font-select' || document.activeElement.id === 'btn-select' || document.activeElement.id === 'layout-select')) return; // no cerrar el desplegable de skins mientras está abierto
  ui.fitUsed = {};
  const html = screenHtml(s, v);
  // Si ni el HTML ni el tamaño/aspecto de la ventana han cambiado desde el último pintado, se deja el DOM como está:
  // evita repintar, medir las listas otra vez y que se reinicien animaciones y scroll en cada actualización del juego.
  const layoutKey = [document.body.className, JSON.stringify(document.body.dataset), ui.stageW, ui.portrait, $('stage').style.height, document.fonts ? document.fonts.status : ''].join('|');
  if (html !== ui.screenHtml || layoutKey !== ui.screenLayoutKey) {
    const drafts = collectDrafts();
    $('screen').innerHTML = html;
    restoreDrafts(drafts);
    i18nDom($('screen')); // con la app en inglés, traduce lo pintado antes de medir (shared/i18n.js)
    ui.screenHtml = html; ui.screenLayoutKey = layoutKey;
    fitScreen(s, v);
  }
  if (sel) { const el = fieldByKey(typingId); if (el) { el.focus(); try { if (sel[0] != null) el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* hay campos (number, email…) que no admiten cursor */ } } }
  langTick(); // idioma de la app y pregunta del idioma (shared/idioma-ui.js)
  novedadesTick(); // ventana de Novedades tras actualizar
  setupTick(); // ventana de Puesta a punto (primer arranque o novedades de una versión)
  i18nDom($('stage')); // y el resto (menú, ventanas, paleta)
}

/** Clave estable de un campo para reencontrarlo tras repintar: su id o su atributo data-rr-*. */
function fieldKey(el) {
  if (!el) return '';
  if (el.id) return '#' + el.id;
  for (const a of el.attributes || []) if (/^data-rr-/.test(a.name)) return `[${a.name}="${a.value}"]`;
  return '';
}
function fieldByKey(k) { if (!k) return null; try { return document.querySelector(k.charAt(0) === '#' ? '#' + CSS.escape(k.slice(1)) : k); } catch (e) { return null; } }
/** Lo que el usuario ha escrito/elegido en la pantalla y aún no se ha guardado (valor distinto del pintado). */
function collectDrafts() {
  const out = [];
  document.querySelectorAll('#screen input, #screen select').forEach((el) => {
    const key = fieldKey(el); if (!key || el.type === 'button' || el.type === 'range' || el.type === 'color') return;
    const base = el.tagName === 'SELECT' ? (el.querySelector('option[selected]') || el.options[0] || {}).value : el.defaultValue;
    if (el.value !== base) out.push({ key, value: el.value, base });
  });
  return out;
}
/** Devuelve lo escrito, salvo que el dato de fondo haya cambiado (entonces manda el dato nuevo). */
function restoreDrafts(list) {
  for (const d of list) {
    const el = fieldByKey(d.key); if (!el) continue;
    const base = el.tagName === 'SELECT' ? (el.querySelector('option[selected]') || el.options[0] || {}).value : el.defaultValue;
    if (base === d.base) el.value = d.value;
  }
}

function screenHtml(s, v) {
  return ui.section === 'vuelo' ? screenVuelo(s, v) : ui.section === 'orbita' ? screenOrbita(s, v) : ui.section === 'mineria' ? screenMineria(s, v) : ui.section === 'apie' ? screenApie(s, v) : ui.section === 'navegacion' ? screenNavegacion(s, v) : ui.section === 'colonizacion' ? screenColonizacion(s, v) : ui.section === 'estacion' ? screenEstacion(s, v) : ui.section === 'powerplay' ? screenPowerplay(s, v) : ui.section === 'bgs' ? screenBgs(s, v) : ui.section === 'misiones' ? screenMisiones(s, v) : ui.section === 'ajustes' ? screenAjustes(s, v) : ui.section === 'controles' ? screenControles(s, v) : ui.section === 'equipo' ? screenEquipo(s, v) : ui.section === 'ingenieros' ? screenIngenieros(s, v) : ui.section === 'combate' ? screenCombate(s, v) : ui.section === 'exobiologia' ? screenExobiologia(s, v) : ui.section === 'comercio' ? screenComercio(s, v) : ui.section === 'srv' ? screenSrv(s, v) : ui.section === 'crimen' ? screenCrimen(s, v): ui.section === 'cmdr' ? screenCmdr(s, v) : ui.section === 'carrier' ? screenCarrier(s, v) : ui.section === 'camara' ? screenCamara(s, v) : ui.section === 'utilidades' ? screenUtilidades(s, v) : screenPuente(s, v);
}
