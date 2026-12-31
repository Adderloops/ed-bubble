'use strict';

/**
 * Revisor de textos que se ejecuta DENTRO de la página (Chromium real), como overflow-audit.js. Devuelve los fallos de texto visibles:
 *  - «valor roto»: «undefined», «null», «NaN», «[object Object]», «Infinity», «{x}» sin sustituir, «%s»…
 *  - «inglés»: palabras sueltas de interfaz sin traducir (lista corta de palabras que no son nombres propios del juego).
 * Solo mira texto que se ve (no scripts, no estilos, no ocultos) y los atributos title/placeholder/aria-label.
 */
module.exports = function textAudit() {
  const out = [];
  const BROKEN = /\bundefined\b|\bNaN\b|\[object Object\]|\bInfinity\b|(^|[\s(:·])null($|[\s).,:·%])|\{[a-zA-Z_]+\}|%[sd]\b|\bNaN%|\bundefined%/;
  // palabras de interfaz en inglés que no deberían salir (nombres del juego como «Scarab», «Journal», «Carrier» no están)
  const EN = /\b(Loading|Cancel|Save|Settings|Search|Close|Open|Delete|Remove|Apply|Reset|Refresh|Enabled|Disabled|Enable|Disable|Unknown|None|Yes|No data|Failed|Success|Warning|Please|Select|Click|Back|Next|Previous|Edit|Add|Copy|Paste|Download|Upload|Status|Distance|Remaining|Required|Available|Current|Target|Name|Value|Type|Amount|Result|Results|Click here|Not found|not found|Invalid|Retry)\b/;
  // con la app en inglés no debe quedar texto en español (marcas de acento o palabras de enlace típicas)
  const ES = /[áéíóúñ¿¡]|\b(el|la|los|las|del|con|sin|para|por|una|que|desde|hasta|más|aquí|todo|todas|todos|está|hay)\b/i;
  // terminaciones típicas del español en palabras largas («cartografiado», «exploración», «rápidamente») y «En …» al empezar (salvo «En route»)
  const ESX = /(^|[^\p{L}])(?!(?:colorado|tornado|granada|armada|einheriar)\b)\p{L}{4,}(ado|ada|ados|adas|ido|ida|idos|idas|ción|ciones|sión|siones|mente|ando|iendo|izar|iar|dad|dades)(?![\p{L}])|^En (?!route)/iu;
  const seen = new Set();
  const visible = (e) => {
    const r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let x = e; x && x !== document.body; x = x.parentElement) {
      const cs = getComputedStyle(x);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0 || x.hidden) return false;
    }
    return true;
  };
  const check = (kind, el, text) => {
    const t = String(text).replace(/\s+/g, ' ').trim();
    if (!t) return;
    let tag = '';
    // los botones {nombre}, {sistema}… de Ajustes › Carrier son las fichas de la plantilla: a propósito
    if (BROKEN.test(t) && !(el.tagName === 'BUTTON' && /^\{[a-z_]+\}$/.test(t))) tag = 'valor roto'; else if (EN.test(t.replace(/Route Settings/g, '')) && document.documentElement.lang !== 'en') tag = 'inglés'; else if (document.documentElement.lang === 'en' && (ES.test(t) || ESX.test(t) || (window.__ES_WORDS && !/^\{[a-z]+\}$/.test(t) && (window.__ES_RE = window.__ES_RE || new RegExp(`(?<![\\p{L}])(${window.__ES_WORDS.join('|')})(?![\\p{L}])`, 'iu')).test(t)))) tag = 'español sin traducir'; // con la app en inglés es lo normal
    if (!tag) return;
    const k = `${tag}|${t}`;
    if (seen.has(k)) return; seen.add(k);
    out.push({ kind: tag, el: `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.classList[0] ? '.' + el.classList[0] : ''}`, text: t.slice(0, 80), detail: kind });
  };
  const walker = document.createTreeWalker(document.getElementById('stage') || document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const p = n.parentElement;
    if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(p.tagName) || !visible(p)) continue;
    check('texto', p, n.nodeValue);
  }
  for (const e of document.querySelectorAll('[title],[placeholder],[aria-label]')) {
    if (!visible(e)) continue;
    for (const a of ['title', 'placeholder', 'aria-label']) if (e.getAttribute(a)) check(`atributo ${a}`, e, e.getAttribute(a));
  }
  return out;
};
