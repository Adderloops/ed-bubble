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
