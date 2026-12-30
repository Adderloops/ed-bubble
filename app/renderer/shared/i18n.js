'use strict';

/* ED BUBBLE · textos en español e inglés.
   El español es el texto original: t('Salto automático') devuelve el español, o el inglés si la app está en inglés y hay traducción
   en renderer/i18n/en*.js (I18N_EN = { 'texto en español': 'English text' }). Si falta la traducción se ve el español: nada se rompe a medias.
   Variables: t('Quedan {n} por revisar', { n: 3 }). Para textos con HTML, traducir solo los trozos de texto, no el HTML. */

const I18N = { lang: 'es' };
function t(es, vars) {
  const en = typeof I18N_EN !== 'undefined' ? I18N_EN : null;
  let s = I18N.lang === 'en' && en && Object.prototype.hasOwnProperty.call(en, es) ? en[es] : es;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return s;
}
/** Plural: tn(3, '{n} señal', '{n} señales') → con n como variable. */
function tn(n, one, other) { return t(n === 1 ? one : other, { n }); }
/** Cambia el idioma de la app (sin recargar: el siguiente render ya sale traducido). */
function setAppLang(code) {
  I18N.lang = code === 'en' ? 'en' : 'es';
  if (document.documentElement) document.documentElement.lang = I18N.lang;
  i18nStatic();
}
/** Textos fijos de index.html: se guardan los originales en español para poder volver a ellos. */
function i18nStatic() {
  for (const el of document.querySelectorAll('[title],[aria-label],[data-i18n]')) {
    for (const a of ['title', 'aria-label']) {
      if (!el.hasAttribute(a)) continue;
      const k = `data-es-${a}`; if (!el.hasAttribute(k)) el.setAttribute(k, el.getAttribute(a));
      el.setAttribute(a, t(el.getAttribute(k)));
    }
    if (el.hasAttribute('data-i18n')) {
      if (!el.hasAttribute('data-es-text')) el.setAttribute('data-es-text', el.textContent);
      el.textContent = t(el.getAttribute('data-es-text'));
    }
  }
}

/** Números sueltos de un texto → «{#}»: «Quedan 3 de 12 por revisar» → plantilla «Quedan {#} de {#} por revisar» + [3, 12]. */
const I18N_NUM = /\d[\d.,]*\d|\d/g;
function i18nTpl(s) { const nums = []; const tpl = s.replace(I18N_NUM, (m) => { nums.push(m); return '{#}'; }); return [tpl, nums]; }
const I18N_CACHE = new Map();
/** Traduce un trozo de texto de la pantalla (exacto, o con los números como variables). Devuelve null si no hay traducción. */
function i18nLookup(core) {
  if (I18N_CACHE.has(core)) return I18N_CACHE.get(core);
  const en = typeof I18N_EN !== 'undefined' ? I18N_EN : null; let out = null;
  if (en) {
    if (Object.prototype.hasOwnProperty.call(en, core)) out = en[core];
    else { const [tpl, nums] = i18nTpl(core); if (nums.length && Object.prototype.hasOwnProperty.call(en, tpl)) { let i = 0; out = en[tpl].replace(/\{#\}/g, () => nums[i++] ?? ''); } }
  }
  if (I18N_CACHE.size > 5000) I18N_CACHE.clear();
  I18N_CACHE.set(core, out);
  return out;
}
const I18N_ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
/** Traduce los textos ya pintados de una zona (la interfaz se escribe en español y, con la app en inglés, se traduce aquí). */
function i18nDom(root) {
  if (I18N.lang !== 'en' || !root) return;
  const w = document.createTreeWalker(root, 4 /* SHOW_TEXT */, { acceptNode: (n) => (n.parentNode && /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName) ? 2 : 1) });
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const v = n.nodeValue; const core = v.trim(); if (!core || (core.length < 2 && core !== 'O')) continue; // «O» = Oeste en la brújula
    const en = i18nLookup(core); if (en != null && en !== core) n.nodeValue = v.replace(core, () => en);
  }
  for (const el of root.querySelectorAll('[title],[placeholder],[aria-label],[alt]')) {
    for (const a of I18N_ATTRS) { const v = el.getAttribute(a); if (!v) continue; const en = i18nLookup(v.trim()); if (en != null && en !== v) el.setAttribute(a, en); }
  }
}
/** Todos los textos visibles de una zona, como plantillas (para sacar la lista de lo que falta por traducir). */
function i18nHarvest(root) {
  const out = new Set(); const add = (v) => { const c = (v || '').trim(); if (c.length >= 2 && /[A-Za-zÁÉÍÓÚáéíóúñÑ]{2}/.test(c)) out.add(i18nTpl(c)[0]); };
  const w = document.createTreeWalker(root, 4, { acceptNode: (n) => (n.parentNode && /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName) ? 2 : 1) });
  for (let n = w.nextNode(); n; n = w.nextNode()) add(n.nodeValue);
  for (const el of root.querySelectorAll('[title],[placeholder],[aria-label],[alt]')) for (const a of I18N_ATTRS) add(el.getAttribute(a));
  return [...out];
}

/** Ventanas de overlay: ponen el idioma de la app según los ajustes que han leído (ui.prefs.lang). */
function i18nSync() { const want = typeof ui !== 'undefined' && ui.prefs && ui.prefs.lang === 'en' ? 'en' : 'es'; if (I18N.lang !== want) setAppLang(want); }
