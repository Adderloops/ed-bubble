'use strict';

/* Forma libre de los overlays (ancho y alto propios, sin mantener la proporción) y «Ajustar al texto».
 * Cada overlay llama a ovShape.apply(el, ajustes) al empezar a pintar y a ovShape.fit(el) justo antes de medir su tamaño.
 * w / h = ancho y alto mínimo en px CSS (0 = el de siempre); fit = ensancha el overlay solo hasta que se lea todo el texto. */
window.ovShape = (() => {
  const MAX_W = 1200;
  function apply(el, o) {
    el._shape = o || {};
    const w = Number(o && o.w) || 0; const h = Number(o && o.h) || 0;
    el.style.width = w > 0 ? `${w}px` : '';
    el.style.minHeight = h > 0 ? `${h}px` : '';
  }
  /** Cuánto le falta de ancho al elemento (o a algo dentro que se corta con «…» o se sale) para enseñar todo su texto. */
  function missing(el) {
    let need = Math.max(0, el.scrollWidth - el.clientWidth);
    for (const d of el.querySelectorAll('*')) {
      if (d.closest('svg') && d.tagName !== 'svg') continue;
      const m = d.scrollWidth - d.clientWidth;
      if (m > need && d.clientWidth > 0) need = m;
    }
    return need;
  }
  function fit(el) {
    const o = el._shape || {};
    if (o.fit !== true || el.hidden) return;
    for (let i = 0; i < 4; i++) {
      const need = missing(el);
      if (need < 1) break;
      const cur = el.getBoundingClientRect().width;
      const next = Math.min(MAX_W, Math.ceil(cur + need + 2));
      if (next <= cur) break;
      el.style.width = `${next}px`;
    }
  }
  return { apply, fit, missing };
})();
