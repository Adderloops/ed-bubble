'use strict';

/* ED BUBBLE · textos en español e inglés.
   El español es el texto original: t('Salto automático') devuelve el español, o el inglés si la app está en inglés y hay traducción
   en renderer/i18n/en*.js (I18N_EN = { 'texto en español': 'English text' }). Si falta la traducción se ve el español: nada se rompe a medias.
   Variables: t('Quedan {n} por revisar', { n: 3 }). Para textos con HTML, traducir solo los trozos de texto, no el HTML. */

const I18N = { lang: 'es' };
/** Formato de números y fechas según el idioma de la app (es: 1.234,5 · en: 1,234.5). */
const numLoc = () => (I18N.lang === 'en' ? 'en-GB' : 'es-ES');
function t(es, vars) {
  const en = typeof I18N_EN !== 'undefined' ? I18N_EN : null;
  let s = I18N.lang === 'en' && en && Object.prototype.hasOwnProperty.call(en, es) ? en[es] : es;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return s;
}
/** Igual que t(), para las pantallas donde «t» es una variable local (objetivo de combate, objetivo de FSD…). */
const tg = (es, vars) => t(es, vars);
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
    if (out == null) out = i18nLow(core);
    if (out == null) out = i18nFrag(core);
  }
  if (I18N_CACHE.size > 5000) I18N_CACHE.clear();
  I18N_CACHE.set(core, out);
  return out;
}
/** Coincidencia exacta sin distinguir mayúsculas («siguiente» / «SIGUIENTE» con «Siguiente»); el inglés copia el uso de mayúsculas. */
let I18N_LOW = null;
function i18nLow(core) {
  const en = typeof I18N_EN !== 'undefined' ? I18N_EN : null; if (!en) return null;
  if (!I18N_LOW) { I18N_LOW = {}; for (const k of Object.keys(en)) { const l = k.toLowerCase(); if (!(l in I18N_LOW)) I18N_LOW[l] = en[k]; } }
  const l = I18N_LOW[core.toLowerCase()]; if (l == null) return null;
  if (core === core.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(core)) return l.toUpperCase();
  if (/^[a-záéíóúñ]/.test(core) && /^[A-Z][a-z]/.test(l)) return l.charAt(0).toLowerCase() + l.slice(1);
  return l;
}
/** Textos mezclados con datos («3 saltos · 46,5 al»): sustituye cada trozo conocido (I18N_FRAG) dentro del texto. Devuelve null si no cambia nada. */
let I18N_FRAG_RE = null;
function i18nFrag(core) {
  const fr = typeof I18N_FRAG !== 'undefined' ? I18N_FRAG : null; if (!fr) return null; // (también se completa a sí mismo con las partes de los textos del diccionario)
  if (!I18N_FRAG_RE) {
    // además de los trozos sueltos, los textos del diccionario con datos dentro («Estación · Daedalus», «… sistema actual (Sol)») se parten por « · » y los paréntesis: cada parte con su inglés
    const SEP = /( · |\(|\))/; const en = typeof I18N_EN !== 'undefined' ? I18N_EN : {};
    for (const [es, e] of Object.entries(en)) {
      if (!SEP.test(es) || es.length > 160) continue;
      const a = es.split(SEP); const b = e.split(SEP);
      if (a.length !== b.length || a.some((x, i) => i % 2 && x !== b[i])) continue;
      for (let i = 0; i < a.length; i += 2) { const x = a[i].trim(); const y = b[i].trim(); if (x.length >= 4 && x !== y && !/\d|\{/.test(x) && !Object.prototype.hasOwnProperty.call(fr, x)) fr[x] = y; }
    }
    // «Atracado en Daedalus» / «Docked at Daedalus»: lo que sobra quitando el nombre propio del final es el trozo reutilizable
    for (const [es, e] of Object.entries(en)) {
      if (es.length > 80 || /[\d{·()]/.test(es)) continue;
      const a = es.split(' '); const b = e.split(' ');
      while (a.length > 1 && b.length > 1 && a[a.length - 1] === b[b.length - 1] && /^[A-ZÁÉÍÓÚÑ]/.test(a[a.length - 1])) { a.pop(); b.pop(); }
      const x = a.join(' '); const y = b.join(' ');
      if (a.length < es.split(' ').length && x.length >= 4 && x !== y && !Object.prototype.hasOwnProperty.call(fr, x)) fr[x] = y;
    }
    for (const [es, e] of Object.entries(en)) { // las palabras y frases cortas del diccionario también valen como trozos
      if (es.length <= 28 && es.length >= 4 && es !== e && !/[\d{]/.test(es) && !Object.prototype.hasOwnProperty.call(fr, es)) fr[es] = e;
    }
    const keys = Object.keys(fr).filter((k) => k.trim().length >= 3).sort((a, b) => b.length - a.length);
    const L = '[\\p{L}\\p{N}]';
    I18N_FRAG_RE = new RegExp(keys.map((k) => { const e = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return `${new RegExp(`^${L}`, 'u').test(k) ? `(?<!${L})` : ''}${e}${new RegExp(`${L}$`, 'u').test(k) ? `(?!${L})` : ''}`; }).join('|'), 'giu');
  }
  const low = {}; for (const k of Object.keys(fr)) low[k.toLowerCase()] = fr[k];
  let changed = false;
  let s = core.split(/(\{[^}]*\})/).map((part, i) => (i % 2 ? part : part.replace(I18N_FRAG_RE, (m) => { const en = low[m.toLowerCase()]; if (en == null) return m; changed = true; return m === m.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(m) ? en.toUpperCase() : en; }))).join(''); // lo que va entre {llaves} son claves de comandos: no se toca
  s = s.replace(/(\d)\s+al\b/gi, (m, d) => { changed = true; return `${d} ly`; }); // «46,5 al» = años luz
  // Decimales del diario/núcleo en español («12,34 ly», «1,2 M CR», «3,5 %») → punto. Los miles en inglés llevan 3 cifras, así que 1-2 cifras tras la coma son siempre decimales.
  s = s.replace(/(\d),(\d{1,2})(?!\d)(?=\s?(?:(?:ly|t|M|MM|k|km|m|s)\b|%))/g, (m, a, b) => { changed = true; return `${a}.${b}`; });
  s = s.replace(/\bhace\s+(<?\d[\d.,]*)\s+(min|h|d|días|meses)\b/gi, (m, n, u) => { changed = true; return `${n} ${{ días: 'days', meses: 'months' }[u.toLowerCase()] || u} ago`; }); // «hace 5 min» → «5 min ago»
  s = s.replace(/(^|[^\d.,])1 (jump|signal)s\b/gi, '$11 $2'); // «1 salto» sale del español ya en singular; por si acaso
  return changed ? s : null;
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
