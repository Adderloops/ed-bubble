'use strict';

/* ---------- Listas paginadas que llenan su panel ----------
 * Cada lista paginada pide su tamaño de página con fitN(clave, por defecto). Después de pintar se mide
 * cuánto sitio libre queda debajo de la lista en su panel y, si caben más filas, se repinta con más
 * (y con menos si el panel se desborda). Así la primera página enseña todo lo que cabe. */
ui.fit = {}; ui.fitUsed = {}; ui.fitSel = {};
function fitN(key, def, sel) {
  const n = ui.fit[key] || def;
  ui.fitUsed[key] = n;
  ui.fitSel[key] = sel || `[data-mpager="${key}"],[data-pager="${key}"]`;
  return n;
}
function fitScreen(s, v) {
  if (ui.fitBusy) return;
  ui.fitBusy = true;
  try {
    for (let i = 0; i < 5; i++) {
      if (!fitPass()) break;
      ui.fitUsed = {};
      ui.screenHtml = screenHtml(s, v);
      $('screen').innerHTML = ui.screenHtml;
    }
    eqFontFit();
    titleCut();
    logFit();
  } catch (e) { /* medir nunca debe romper la pantalla */ } finally { ui.fitBusy = false; }
}
/** Registro del Puente: si no caben todas las líneas enteras, se reparten en páginas (‹ 1/2 ›); ninguna se pierde ni se corta. */
function logFit() {
  for (const box of document.querySelectorAll('#screen [data-logfit]')) {
    const kids = [...box.children];
    for (const c of kids) c.style.display = 'grid'; // cada línea es una rejilla hora · texto
    const lim = box.getBoundingClientRect().bottom + 0.5;
    const per = Math.max(1, kids.filter((c) => c.getBoundingClientRect().bottom <= lim).length);
    const pages = Math.max(1, Math.ceil(kids.length / per));
    ui.logPage = Math.min(ui.logPage || 0, pages - 1);
    kids.forEach((c, i) => { if (Math.floor(i / per) !== ui.logPage) c.style.display = 'none'; });
    const pager = box.parentElement.querySelector('[data-logpager]');
    if (!pager) continue;
    pager.style.visibility = pages > 1 ? '' : 'hidden';
    const [prev, num, next] = pager.children;
    num.textContent = `${ui.logPage + 1}/${pages}`;
    prev.disabled = ui.logPage === 0; next.disabled = ui.logPage === pages - 1;
  }
}
/** Un nombre largo que no cabe y acaba en «…» enseña el texto completo al pasar el ratón (y la prueba de desbordes sabe que es a propósito). */
function titleCut() {
  for (const el of document.querySelectorAll('#screen :is(.nowrap,.va,.soft)')) {
    if (el.title) continue;
    if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).textOverflow === 'ellipsis') { const t = (el.textContent || '').replace(/\s+/g, ' ').trim(); if (t) el.title = t; }
  }
}
/** Equipo: letra lo más grande posible dentro de cada cuadro (zoom de la lista, sin cambiar las filas por página). */
function eqFontFit() {
  const lists = document.querySelectorAll('#screen .eq-fit .eq-list');
  for (const L of lists) {
    L.style.setProperty('--eqs', '1');
    const card = L.closest('.eq-fit'); if (!card) continue;
    const cs = getComputedStyle(card);
    const free = () => card.getBoundingClientRect().bottom - parseFloat(cs.paddingBottom || 0) - parseFloat(cs.borderBottomWidth || 0) - L.getBoundingClientRect().bottom;
    const fits = () => free() >= -0.5 && ![...L.querySelectorAll('.nowrap')].some((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width > e.getBoundingClientRect().width + 1; });
    if (!fits()) { // ni a tamaño normal cabe (página con pocas filas pero cuadro bajo): se encoge hasta que quepa, hasta el 60 %
      let sl = 0.6; let sh = 1;
      L.style.setProperty('--eqs', String(sl));
      if (!fits()) continue; // ni así: queda al 60 % y la lista pagina con menos filas
      for (let i = 0; i < 6; i++) { const mid = (sl + sh) / 2; L.style.setProperty('--eqs', String(mid)); if (fits()) sl = mid; else sh = mid; }
      L.style.setProperty('--eqs', String(Math.floor(sl * 100) / 100));
      continue;
    }
    let lo = 1; let hi = 1.9;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      L.style.setProperty('--eqs', String(mid));
      if (fits()) lo = mid; else hi = mid;
    }
    L.style.setProperty('--eqs', String(Math.floor(lo * 100) / 100));
  }
}
function fitPass() {
  const stage = $('stage');
  const k = stage ? stage.getBoundingClientRect().width / (ui.stageW || 1920) || 1 : 1;
  const R = (el) => { const r = el.getBoundingClientRect(); return { top: r.top / k, bottom: r.bottom / k, h: r.height / k }; };
  let changed = false;
  for (const [key, used] of Object.entries(ui.fitUsed)) {
    const P = document.querySelector(`#screen :is(${ui.fitSel[key]})`);
    if (!P) { // una sola página: normalmente cabe todo, pero si el cuadro se desborda (el tamaño de página venía de cuando había sitio) se encoge
      const Lc = document.querySelector(`#screen [data-fitlist="${key}"]`);
      const cardL = Lc && (Lc.closest('.card') || Lc.closest('section'));
      if (!cardL) continue;
      const rowsL = [...Lc.children].filter((c) => R(c).h > 4);
      if (rowsL.length < 2) continue;
      const csL = getComputedStyle(cardL);
      const innerL = R(cardL).bottom - parseFloat(csL.paddingBottom || 0) - parseFloat(csL.borderBottomWidth || 0);
      const lbL = R(rowsL[rowsL.length - 1]).bottom;
      if (lbL > innerL + 1) {
        const rowH = Math.max(...rowsL.map((r) => R(r).h)) + (parseFloat(getComputedStyle(Lc).rowGap) || 0);
        const n = Math.max(1, rowsL.length - Math.ceil((lbL - innerL + 36) / rowH)); // +36: el paginador que aparece al partir la lista
        (ui.fitCap = ui.fitCap || {})[key] = { n, sig: `${ui.stageW}x${$('stage').style.height}` }; // tope: así no vuelve a crecer y a desbordarse en el pase siguiente
        if (n !== ui.fit[key]) { ui.fit[key] = n; changed = true; }
      }
      continue;
    }
    const card = P.closest('.card') || P.closest('section');
    if (!card) continue;
    const L = fitFindList(card, P, used, R);
    if (!L) continue; // página incompleta o lista no reconocible: se deja como está
    const gap = parseFloat(getComputedStyle(L.el).rowGap) || 0;
    const rowH = Math.max(...L.rows.map((r) => R(r).h));
    if (!(rowH > 4)) continue;
    // sitio libre debajo de la lista dentro del panel
    const cs = getComputedStyle(card);
    const inner = R(card).bottom - parseFloat(cs.paddingBottom || 0) - parseFloat(cs.borderBottomWidth || 0);
    const lb = R(L.el).bottom;
    let below = 0;
    for (let el = L.el; el && el !== card; el = el.parentElement) {
      const pg = parseFloat(getComputedStyle(el.parentElement).rowGap) || 0;
      for (let sib = el.nextElementSibling; sib; sib = sib.nextElementSibling) {
        const r = R(sib);
        if (r.h > 0 && r.top >= lb - 1) below += r.h + pg;
      }
    }
    const free = inner - lb - below;
    let n = used;
    // más filas si sobra sitio; menos solo si la propia lista se sale del panel (no por otro contenido)
    const over = card.hasAttribute("data-scroll-ok") ? 0 : card.scrollHeight - card.clientHeight;
    if (over > 2) n = Math.max(1, used - Math.ceil(over / (rowH + gap))); // algo debajo de la lista (paginador, nota) se sale del panel
    else if (free >= rowH + gap) n = used + Math.floor((free + 1) / (rowH + gap));
    else if (lb > inner + 1) n = Math.max(1, used - Math.ceil((lb - inner) / (rowH + gap)));
    const cap = ui.fitCap && ui.fitCap[key];
    if (cap && cap.sig === `${ui.stageW}x${$('stage').style.height}` && n > cap.n) n = cap.n;
    if (n !== used) { ui.fit[key] = n; changed = true; }
  }
  return changed;
}
/** La lista de una clave: el bloque más cercano a su paginador con exactamente `used` filas parecidas, una debajo de otra. */
function fitFindList(card, P, used, R) {
  const pr = R(P);
  let best = null; let bestD = Infinity;
  for (const el of card.querySelectorAll('*')) {
    if (el.children.length < Math.max(2, used) || el.children.length > used + 1 || el.contains(P) || P.contains(el)) continue;
    const kids = [...el.children];
    const sig = (c) => `${c.tagName}.${(c.classList[0] || '')}`;
    const count = {}; for (const c of kids) count[sig(c)] = (count[sig(c)] || 0) + 1;
    const [top, num] = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
    if (num !== used) continue;
    const rows = kids.filter((c) => sig(c) === top);
    let ok = true;
    for (let i = 1; i < rows.length && ok; i++) ok = R(rows[i]).top >= R(rows[i - 1]).bottom - 1;
    if (!ok) continue;
    const r = R(el);
    const d = pr.top >= r.bottom ? pr.top - r.bottom : r.top >= pr.bottom ? r.top - pr.bottom : 0;
    if (d < bestD) { bestD = d; best = { el, rows }; }
  }
  return best;
}

function fit() {
  const st = $('stage');
  const iw = window.innerWidth; const ih = window.innerHeight;
  // Orientación: automática (ventana más alta que ancha → vertical), o la que se elija en Ajustes
  const mode = (ui.prefs && ui.prefs.layoutMode) || 'auto';
  const portrait = mode === 'vertical' || (mode === 'auto' && ih > iw * 1.05);
  const W = portrait ? 1080 : 1920;
  if (ui.portrait !== portrait || ui.stageW !== W) {
    ui.portrait = portrait; ui.stageW = W; ui.railHtml = null; ui.fit = {}; ui.railOpen = null;
    document.documentElement.classList.toggle('portrait', portrait);
    st.style.width = `${W}px`;
  }
  // En la tablet el escenario crece en alto hasta su proporción (16:10, 4:3…) para no dejar bandas negras; en vertical siempre
  const H = portrait ? Math.round(Math.min(2400, Math.max(1500, (W * ih) / Math.max(1, iw))))
    : window.edbubble && window.edbubble.isWeb ? Math.round(Math.min(1440, Math.max(1080, (1920 * ih) / Math.max(1, iw)))) : 1080;
  st.style.height = `${H}px`;
  const k = Math.min(iw / W, ih / H);
  st.style.transform = `scale(${k})`;
  st.style.left = `${Math.round((iw - W * k) / 2)}px`;
  st.style.top = `${Math.round((ih - H * k) / 2)}px`;
}
