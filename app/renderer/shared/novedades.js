'use strict';
// Ventana «Novedades de ED BUBBLE»: sale sola al abrir la app tras actualizar (datos en novedades-datos.js).
// Ajuste novedadesSeen = última versión cuyas novedades se enseñaron (instalación nueva: ya nace al día, ver main.js).

const NOV = { open: false, all: false, manual: false, html: '', prevFocus: null, back: null };

/** Entradas que se enseñan: la de la versión instalada (y, con «Ver versiones anteriores», todas). */
function novEntries() {
  const cur = ui.info && ui.info.version;
  const i = NOVEDADES.findIndex((e) => e.v === cur);
  if (i < 0) return [];
  return NOV.all ? NOVEDADES.slice(i) : [NOVEDADES[i]];
}
const novCurrent = () => !!(ui.info && NOVEDADES.some((e) => e.v === ui.info.version));

/** ¿Toca enseñarla sola? Solo en el PC (no en la tablet), con la app ya cargada y si esta versión no se vio. */
function novedadesDue() {
  if (window.edbubble && window.edbubble.isWeb) return false;
  if (!ui.prefsLoaded || !ui.info || !ui.snap || ui.novedadesDismissed || !novCurrent()) return false;
  if (typeof langDue === 'function' && langDue()) return false; // primero la pregunta del idioma
  return (ui.prefs && ui.prefs.novedadesSeen) !== ui.info.version;
}
const novedadesBusy = () => NOV.open || novedadesDue();

function novSection(titulo, items) {
  if (!items || !items.length) return '';
  return `<div class="in nov-sec"><span class="eb nov-h">${esc(titulo)}</span>${items.map(([t, d]) => `<span class="nov-it"><b class="va">${esc(t)}</b> <span class="soft">${esc(d)}</span></span>`).join('')}</div>`;
}
/** Notas de una versión en el idioma de la app (inglés si existe; si no, español). */
function novNotes(e) {
  const en = typeof I18N !== 'undefined' && I18N.lang === 'en' && typeof NOVEDADES_EN !== 'undefined' && NOVEDADES_EN[e.v];
  return en || e;
}
function novBlockHtml(e0, showVer) {
  const e = novNotes(e0);
  return `${showVer ? `<span class="eb nov-ver">Versión ${esc(e0.v)}</span>` : ''}<div class="nov-cols">${novSection('★ Nuevo', e.nuevo)}${novSection('✔ Arreglado', e.arreglado)}</div>`;
}
function novDialogHtml() {
  const list = novEntries();
  if (!list.length) return '';
  const cur = ui.info.version; const seen = (ui.prefs && ui.prefs.novedadesSeen) || '';
  const from = !NOV.manual && seen && seen !== cur ? `<span class="soft nov-from">de la ${esc(seen)} a la</span>` : '';
  const hasOld = NOVEDADES.findIndex((e) => e.v === cur) < NOVEDADES.length - 1;
  return `<section class="pn card nov-card" role="dialog" aria-modal="true" aria-labelledby="nov-title">
    <div class="nov-top"><span class="eb">${NOV.manual ? 'Novedades' : 'Acabas de actualizar'}</span><span class="nov-sp"></span>${from}<span class="num nov-cur">${esc(cur)}</span></div>
    <span class="ti nov-title" id="nov-title">Novedades de ED BUBBLE</span>
    <div class="nov-body">${list.map((e) => novBlockHtml(e, list.length > 1)).join('')}</div>
    <div class="nov-foot"><span class="soft nov-hint">Siempre podrás releer esto en Ajustes › Puesta a punto, o con Ctrl K.</span>
      ${hasOld && !NOV.all ? '<button type="button" class="tab" data-nov="all">Ver versiones anteriores</button>' : ''}
      <button type="button" class="tab on" data-nov="ok">Entendido</button></div></section>`;
}

function novBuild() {
  if (NOV.back) return;
  const back = document.createElement('div');
  back.id = 'novedades'; back.hidden = true; // el aspecto va en novedades.css (no poner display en línea: anularía hidden)
  $('stage').appendChild(back);
  NOV.back = back;
}
function novOpen(manual) {
  novBuild();
  NOV.open = true; NOV.manual = !!manual; NOV.all = false; NOV.prevFocus = document.activeElement;
  NOV.html = novDialogHtml(); NOV.back.innerHTML = NOV.html; NOV.back.hidden = false;
  const b = NOV.back.querySelector('[data-nov="ok"]'); if (b) b.focus();
}
function novClose() {
  if (!NOV.open) return;
  NOV.open = false; NOV.back.hidden = true; NOV.back.innerHTML = ''; NOV.html = '';
  const p = NOV.prevFocus; NOV.prevFocus = null;
  if (p && p.isConnected && p !== document.body && p.focus) p.focus();
}
/** «Entendido» / Esc: se da esta versión por vista. */
function novDone() {
  const was = NOV.manual; novClose(); ui.novedadesDismissed = true;
  if (!was && ui.info && ui.info.version) setPref('novedadesSeen', ui.info.version); else render();
}
/** Desde Ajustes o Ctrl K: abre la ventana a mano. */
function novShow() { if (!novCurrent()) return; ui.novedadesDismissed = true; novClose(); novOpen(true); }

/** Desde renderNow(): abre la ventana si toca. */
function novedadesTick() {
  if (!NOV.open) { if (novedadesDue()) novOpen(false); return; }
  const html = novDialogHtml();
  if (html && html !== NOV.html) { NOV.html = html; NOV.back.innerHTML = html; const b = NOV.back.querySelector('[data-nov="ok"]'); if (b) b.focus(); }
}

document.addEventListener('keydown', (ev) => {
  if (!NOV.open || ev.isComposing) return;
  if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); novDone(); return; }
  if (ev.key === 'Tab') {
    const els = [...NOV.back.querySelectorAll('button')];
    if (!els.length) return;
    const i = els.indexOf(document.activeElement);
    ev.preventDefault(); ev.stopPropagation();
    els[(i + (ev.shiftKey ? els.length - 1 : 1)) % els.length].focus();
    return;
  }
  ev.stopPropagation(); // atajos como Ctrl K no actúan por debajo de la ventana
}, true);

document.addEventListener('click', (ev) => {
  const t = ev.target.closest && ev.target.closest('[data-nov]');
  if (!t) return;
  ev.preventDefault();
  if (t.dataset.nov === 'ok') novDone();
  else if (t.dataset.nov === 'all') { NOV.all = true; NOV.html = novDialogHtml(); NOV.back.innerHTML = NOV.html; const b = NOV.back.querySelector('[data-nov="ok"]'); if (b) b.focus(); }
  else if (t.dataset.nov === 'show') novShow();
});

/** Tarjeta de Ajustes › Puesta a punto. */
function novCardHtml() {
  return `<section class="pn card"><span class="ti" style="font-size:16px">Novedades</span>
    <span class="soft" style="font-size:14px">Lo que ha cambiado en esta versión${ui.info ? ` (${esc(ui.info.version)})` : ''}. Sale sola la primera vez que abres la app tras actualizar.</span>
    <button type="button" class="tab" data-nov="show" style="align-self:flex-start">Ver las novedades</button></section>`;
}
