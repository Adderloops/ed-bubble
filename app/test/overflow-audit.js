'use strict';

/**
 * Medidor de desbordes que se ejecuta DENTRO de la página (Chromium real). Se pasa como texto a page.evaluate.
 * Devuelve la lista de fallos de la pantalla que está pintada:
 *  - «fuera de la ventana»: algo (botón, texto, panel) se sale del escenario;
 *  - «cortado por X»: un elemento asoma por fuera de un ancestro que recorta (overflow hidden/clip), o sea, se ve a medias;
 *  - «sale de su panel»: un elemento sobresale de su panel (.pn/.card/.in/.chamf) aunque nada lo recorte;
 *  - «texto cortado»: un texto no cabe en su caja (se recorta, lleva «…» o se sale por los lados).
 * Lo que está dentro de un contenedor con scroll no cuenta (se alcanza desplazándose).
 */
module.exports = function audit(opts) {
  const TOL = 1.5; // px de pantalla (el escenario va escalado; se compara en coordenadas de cliente)
  const stage = document.getElementById('stage');
  const S = stage.getBoundingClientRect();
  const k = S.width / (stage.offsetWidth || S.width) || 1;
  const tol = TOL * k;
  const out = [];
  const seen = new Set();
  const PANEL = '.pn,.card,.in,.chamf,.stat,.bt,.tab,.pg,button,select,input,.chip,.tag';
  const q = (e) => {
    if (!e || e === document.body) return 'body';
    let s = e.tagName.toLowerCase();
    if (e.id) return `${s}#${e.id}`;
    const c = [...e.classList].slice(0, 2).join('.');
    if (c) s += `.${c}`;
    for (const a of e.attributes) if (/^data-/.test(a.name)) { s += `[${a.name}="${String(a.value).slice(0, 24)}"]`; break; }
    return s;
  };
  const label = (e) => (e.innerText || e.textContent || e.title || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const visible = (e) => {
    const r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let x = e; x && x !== document.body; x = x.parentElement) {
      const cs = getComputedStyle(x);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0 || x.hidden) return false;
    }
    return true;
  };
  const add = (kind, e, detail, rect) => {
    const key = `${kind}|${q(e)}|${label(e)}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ kind, el: q(e), html: e.outerHTML.slice(0, 200), text: label(e), detail, x: Math.round(rect.left / k), y: Math.round(rect.top / k), w: Math.round(rect.width / k), h: Math.round(rect.height / k) });
  };
  const over = (r, a) => ({ l: a.left - r.left, rr: r.right - a.right, t: a.top - r.top, b: r.bottom - a.bottom });
  const beyond = (o) => (o.l > tol || o.rr > tol || o.t > tol || o.b > tol);
  const fmt = (o) => [o.l > tol ? `${Math.round(o.l / k)}px por la izquierda` : '', o.rr > tol ? `${Math.round(o.rr / k)}px por la derecha` : '', o.t > tol ? `${Math.round(o.t / k)}px por arriba` : '', o.b > tol ? `${Math.round(o.b / k)}px por abajo` : ''].filter(Boolean).join(', ');

  const root = stage;
  const nodes = [...root.querySelectorAll('*')].filter((e) => !(e.closest('svg') && e.tagName.toLowerCase() !== 'svg') && !e.closest('[data-ovx-skip]'));
  for (const e of nodes) {
    if (!visible(e)) continue;
    const tag = e.tagName.toLowerCase();
    if (['script', 'style', 'option', 'br', 'path', 'title'].includes(tag)) continue;
    const r = e.getBoundingClientRect();
    // 1. fuera del escenario
    const so = over(r, S);
    // 2. ancestros que recortan o panel contenedor; un ancestro con scroll en un eje deja de contar para ese eje (se llega desplazando)
    let clipped = null; let panel = null; let stopX = false; let stopY = false;
    let sOut = { ...so };
    for (let a = e.parentElement; a && a !== root.parentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      const ar = a.getBoundingClientRect();
      const hx = /(hidden|clip)/.test(cs.overflowX); const hy = /(hidden|clip)/.test(cs.overflowY);
      const sx = /(auto|scroll)/.test(cs.overflowX); const sy = /(auto|scroll)/.test(cs.overflowY);
      if (sx) stopX = true; if (sy) stopY = true; // el propio ancestro con scroll ya cuenta como desplazable
      const o = over(r, ar);
      const bad = { l: stopX ? 0 : o.l, rr: stopX ? 0 : o.rr, t: stopY ? 0 : o.t, b: stopY ? 0 : o.b };
      if (!clipped) {
        const o2 = { l: hx ? bad.l : 0, rr: hx ? bad.rr : 0, t: hy ? bad.t : 0, b: hy ? bad.b : 0 };
        if (beyond(o2)) clipped = { a, o: o2 };
      }
      if (!panel && a !== root && a.matches && a.matches('.pn,.card,.chamf,.in')) panel = { a, o: bad };
      if (sx) { sOut.l = 0; sOut.rr = 0; }
      if (sy) { sOut.t = 0; sOut.b = 0; }
    }
    const scrolled = false;
    const isCtl = e.matches('button,select,input,textarea,.tab,.bt,.pg,.chip,.tag,a,[role=button]');
    const hasText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    // elementos «de fondo» que ocupan todo (animaciones, capas): solo importan controles, texto y paneles
    const matter = isCtl || hasText || e.matches('.pn,.card,.in,.chamf,.stat,img,svg,canvas');
    if (matter && !scrolled) {
      if (beyond(sOut) && (isCtl || hasText || e.matches('.pn,.card'))) add('fuera de la ventana', e, fmt(sOut), r);
      else if (clipped && beyond(clipped.o)) add('cortado', e, `recortado por ${q(clipped.a)}: ${fmt(clipped.o)}`, r);
      else if (panel && beyond(panel.o) && (isCtl || hasText)) add('sale de su panel', e, `de ${q(panel.a)}: ${fmt(panel.o)}`, r);
    }
    // texto de un botón partido en 3 líneas o más (se ve desordenado aunque no se recorte)
    if (isCtl && hasText && !scrolled) {
      const rg2 = document.createRange(); rg2.selectNodeContents(e);
      const tops = new Set([...rg2.getClientRects()].filter((x) => x.width > 1).map((x) => Math.round(x.top / (6 * k))));
      if (tops.size >= 3) add('texto partido en varias líneas', e, `${tops.size} líneas en un botón de ${Math.round(r.width / k)}px`, r);
    }
    // 3. texto que no cabe en su propia caja
    if (hasText && !scrolled) {
      const cs = getComputedStyle(e);
      const clipsX = /(hidden|clip)/.test(cs.overflowX); const clipsY = /(hidden|clip)/.test(cs.overflowY);
      const ellipsisOk = cs.textOverflow === 'ellipsis' && e.title && e.title.replace(/\s+/g, ' ').toLowerCase().includes(label(e).replace(/^[^A-Za-zÀ-ÿ0-9]+/, '').slice(0, 15).toLowerCase()) && e.matches('.nowrap,.va,.soft') && !e.matches('.num,.ti,.eb') && !e.closest('.tab,.ctl,.act,.pg,.nv,.bt,.hdr-title');
      if (clipsX && e.scrollWidth > e.clientWidth + 1.5 && !ellipsisOk) add('texto cortado', e, `ocupa ${e.scrollWidth}px y caben ${e.clientWidth}px${cs.textOverflow === 'ellipsis' ? ' (acaba en …)' : ''}`, r);
      else if (clipsY && e.scrollHeight > e.clientHeight + 1.5 && !/(auto|scroll)/.test(cs.overflowY)) add('texto cortado', e, `alto ${e.scrollHeight}px y caben ${e.clientHeight}px`, r);
      else {
        // texto que se sale de su caja aunque no se recorte (botón con texto largo en una sola línea, etc.)
        const rg = document.createRange(); rg.selectNodeContents(e);
        const tr = rg.getBoundingClientRect();
        if (tr.width > 0 && !clipsX) { // cualquier texto (si recorta, ya se trató arriba: «…» con título es a propósito) (no solo botones): si es más ancho que su caja, se sale o lo recorta un panel
          const ob = over(tr, r);
          if (ob.rr > tol + 1 || ob.l > tol + 1) add('texto cortado', e, `el texto se sale de su caja${isCtl ? ' (botón)' : ''}: ${fmt({ ...ob, t: 0, b: 0 })}`, r);
        }
      }
    }
  }
  // 3b. paneles (.card) que hacen scroll porque no les cabe el contenido: se ve a medias aunque se llegue desplazando
  for (const e of root.querySelectorAll('.card')) {
    if (!visible(e) || e.matches('[data-scroll-ok]') || e.closest('[data-scroll-ok]')) continue;
    const cs = getComputedStyle(e);
    if (/(auto|scroll)/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 2) add('panel con scroll horizontal (contenido cortado a los lados)', e, `contenido ${e.scrollWidth}px y caben ${e.clientWidth}px`, e.getBoundingClientRect());
    if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 12) add('panel con scroll (contenido fuera de vista)', e, `contenido ${e.scrollHeight}px y caben ${e.clientHeight}px`, e.getBoundingClientRect());
  }
  // 3c. adornos que pisan el texto: en los botones hexagonales grandes el texto debe quedar en la zona libre del marco (sin las puntas ni la barra inferior)
  if (document.body.dataset.sbtn === 'hexagono') {
    for (const b of root.querySelectorAll('.act.bt-big')) {
      if (!visible(b) || b.closest('.act-grid.sm,.act-grid.xs')) continue;
      { const art = b.querySelector('.bt-art'); if (!art || getComputedStyle(art).display === 'none') continue; }
      const r = b.getBoundingClientRect();
      for (const t of b.querySelectorAll('.bt-lb,.lb')) {
        const rg = document.createRange(); rg.selectNodeContents(t);
        const tr = rg.getBoundingClientRect();
        if (tr.width < 1) continue;
        const zone = { left: r.left + r.width * 0.16, right: r.right - r.width * 0.16, top: r.top + r.height * 0.1, bottom: r.bottom - r.height * 0.12 };
        if (tr.left < zone.left - tol || tr.right > zone.right + tol || tr.top < zone.top - tol || tr.bottom > zone.bottom + tol) add('texto pisado por el marco', b, 'el texto invade las puntas o la barra del hexágono', r);
      }
    }
  }
  // 3d. controles con adornos propios (cápsula) o texto junto al borde redondeado: el texto no puede tocar el borde derecho/izquierdo del botón
  if (document.body.dataset.sgen && document.body.dataset.sgen !== 'actual') {
    for (const b of root.querySelectorAll('.bt,.tab,.nav-btn')) {
      if (!visible(b) || getComputedStyle(b).clipPath === 'none' && document.body.dataset.sgen !== 'capsula') continue;
      const r = b.getBoundingClientRect();
      const rg = document.createRange(); rg.selectNodeContents(b);
      const tr = rg.getBoundingClientRect();
      if (tr.width < 1) continue;
      const m = 3 * k;
      if (tr.left < r.left + m - 0.5 || tr.right > r.right - m + 0.5) add('texto pegado al borde del botón', b, `a ${Math.round(Math.min(tr.left - r.left, r.right - tr.right) / k)}px del borde`, r);
    }
  }
  // 3e. botones generales sin fondo ni marco (la variable de color queda invalidada, p. ej. por un ciclo en :hover): se verían como texto suelto
  if (document.body.dataset.sgen && document.body.dataset.sgen !== 'actual') {
    for (const b of root.querySelectorAll('.bt,.tab,.pg,.nav-btn')) {
      if (!visible(b)) continue;
      const cs = getComputedStyle(b);
      const a = (cs.backgroundColor.match(/[\d.]+/g) || []).map(Number);
      if (cs.getPropertyValue('--fr-c').trim() === '' || (a.length === 4 && a[3] === 0)) add('botón sin fondo ni marco', b, 'el estilo de botón no se aplica (variable de color vacía)', b.getBoundingClientRect());
    }
  }
  // 4. la propia página: nada puede hacer scroll fuera de los contenedores previstos
  const de = document.documentElement;
  if (de.scrollWidth > de.clientWidth + 2 || de.scrollHeight > de.clientHeight + 2) out.push({ kind: 'página con scroll', el: 'html', text: '', detail: `${de.scrollWidth}x${de.scrollHeight} en ${de.clientWidth}x${de.clientHeight}`, x: 0, y: 0, w: 0, h: 0 });
  return out;
};
