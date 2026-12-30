'use strict';

/* ---------- Tutorial: consejos emergentes la primera vez que abres cada página ----------
   Los textos están en tutorial-textos.js. Lo visto se guarda en el ajuste `tutorial` = { on, seen: { sección: versión } }
   (settings.json, así la tablet comparte lo que ya has visto). Sin ese ajuste sale primero la introducción de tres opciones.
   Todo va dentro de #stage, en las medidas de 1920×1080, y sigue la skin con sus variables CSS.
   Cada consejo señala un control con un selector; si el control no está en pantalla se salta solo. */

const TUT = { active: null, intro: null, lastSec: null, secSince: 0, readySince: 0, miss: 0, root: null, introEl: null, chip: null };

const tutPref = () => (ui.prefs && ui.prefs.tutorial) || null;
const tutVer = (sec) => TUT_PAGE_VERSION[sec] || TUT_VERSION;
const tutSeen = (sec) => { const t = tutPref(); return !!(t && t.seen && t.seen[sec] >= tutVer(sec)); };
const tutLabel = (sec) => { const x = (typeof SECTIONS !== 'undefined' ? SECTIONS : []).find((s) => s.id === sec); return x ? x.label : sec; };

/** Guarda un cambio del ajuste (mezcla `seen` con lo que ya había). */
function tutSave(patch) {
  const cur = tutPref() || { on: true, seen: {} };
  const next = { on: patch.on === undefined ? cur.on !== false : !!patch.on, seen: { ...(cur.seen || {}), ...(patch.seen || {}) } };
  if (patch.resetSeen) next.seen = {};
  setPref('tutorial', next);
}

function tutVisible(el) {
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return false;
  const cs = getComputedStyle(el);
  return cs.visibility !== 'hidden' && cs.display !== 'none';
}
/** Primer elemento visible que cumple el selector. `sel` puede ser una lista en orden de preferencia: se prueba cada uno hasta dar con uno visible. */
function tutFind(sel) {
  if (!sel) return null;
  for (const one of Array.isArray(sel) ? sel : [sel]) {
    let list = [];
    try { list = [...document.querySelectorAll(one)]; } catch (e) { continue; }
    const el = list.find(tutVisible);
    if (el) return el;
  }
  return null;
}
/** Selector (el primero de la lista que tenga algo visible) para agrupar varios controles. */
function tutMatchSel(sel) { const l = Array.isArray(sel) ? sel : [sel]; return l.find((one) => { try { return [...document.querySelectorAll(one)].some(tutVisible); } catch (e) { return false; } }) || l[0]; }
const tutResolve = (sec) => (TUT_TIPS[sec] || []).filter((t) => !t.sel || tutFind(t.sel));

/* ---------- consejos ---------- */
function tutRoot() {
  if (TUT.root) return TUT.root;
  const el = document.createElement('div');
  el.id = 'tut'; el.hidden = true;
  el.innerHTML = '<div class="tut-spot"></div><section class="pn tut-card" role="dialog" aria-live="polite"></section>';
  $('stage').appendChild(el);
  TUT.root = el;
  return el;
}

function tutStart(sec, steps, auto) {
  if (!steps.length) return;
  TUT.active = { sec, steps, i: 0, auto };
  TUT.miss = 0;
  tutDraw();
}

function tutClose(markSeen) {
  const a = TUT.active;
  TUT.active = null;
  if (TUT.root) TUT.root.hidden = true;
  if (a && markSeen) tutSave({ seen: { [a.sec]: tutVer(a.sec) } });
}

function tutDraw() {
  const a = TUT.active; if (!a) return;
  const root = tutRoot();
  while (a.i < a.steps.length && a.steps[a.i].sel && !tutFind(a.steps[a.i].sel)) a.i += 1; // el control ya no está: se salta
  if (a.i >= a.steps.length) { tutClose(true); return; }
  const tip = a.steps[a.i];
  const n = a.steps.length;
  const dots = a.steps.map((_, k) => `<i class="${k === a.i ? 'on' : k < a.i ? 'done' : ''}"></i>`).join('');
  root.querySelector('.tut-card').innerHTML = `<span class="eb">${esc(t('Consejo {i} de {n}', { i: a.i + 1, n }))} · ${esc(t(tutLabel(a.sec)))}</span>
    <span class="ti tut-title">${esc(t(tip.title))}</span>
    <div class="tut-body">${t(tip.html)}</div>
    <div class="tut-foot"><span class="tut-dots" aria-hidden="true">${dots}</span>
      <button type="button" class="tab small" data-tut="off" title="No sale ningún consejo más. Lo puedes volver a activar en Ajustes › Puesta a punto">No volver a mostrar</button>
      <button type="button" class="tab small" data-tut="skip">Saltar</button>
      ${a.i > 0 ? '<button type="button" class="tab small" data-tut="prev" aria-label="Consejo anterior">‹</button>' : ''}
      <button type="button" class="tab small on" data-tut="next">${a.i === n - 1 ? 'Entendido' : 'Siguiente ›'}</button></div>`;
  root.hidden = false;
  tutPlace();
  const nx = root.querySelector('[data-tut="next"]'); if (nx) nx.focus({ preventScroll: true });
}

/** Coloca el foco sobre el control y la tarjeta en un hueco libre; en medidas del escenario (1920×1080 o 1080×1920). */
function tutPlace() {
  const a = TUT.active; if (!a || !TUT.root || TUT.root.hidden) return;
  const tip = a.steps[a.i];
  const stage = $('stage');
  const st = stage.getBoundingClientRect();
  const sc = st.width / stage.offsetWidth || 1;
  const W = stage.offsetWidth; const H = stage.offsetHeight;
  const card = TUT.root.querySelector('.tut-card'); const spot = TUT.root.querySelector('.tut-spot');
  const el = tip.sel ? tutFind(tip.sel) : null;
  if (tip.sel && !el) { TUT.miss += 1; if (TUT.miss > 3) { a.i += 1; TUT.miss = 0; tutDraw(); } return; }
  TUT.miss = 0;
  const cw = card.offsetWidth; const ch = card.offsetHeight; const M = 14;
  if (!el) { spot.style.display = 'none'; card.style.left = `${Math.round((W - cw) / 2)}px`; card.style.top = `${Math.round((H - ch) / 2)}px`; return; }
  let r = el.getBoundingClientRect();
  if (tip.n > 1) { // el foco abarca los primeros `n` controles parecidos (p. ej. dos filas)
    const more = [...document.querySelectorAll(tutMatchSel(tip.sel))].filter(tutVisible).slice(0, tip.n);
    if (more.length > 1) { const rs = more.map((x) => x.getBoundingClientRect()); r = { left: Math.min(...rs.map((q) => q.left)), top: Math.min(...rs.map((q) => q.top)), right: Math.max(...rs.map((q) => q.right)), bottom: Math.max(...rs.map((q) => q.bottom)) }; r.width = r.right - r.left; r.height = r.bottom - r.top; }
  }
  const R = { l: (r.left - st.left) / sc, t: (r.top - st.top) / sc, w: r.width / sc, h: r.height / sc };
  const P = 5;
  spot.style.display = 'block';
  spot.style.left = `${Math.round(R.l - P)}px`; spot.style.top = `${Math.round(R.t - P)}px`; spot.style.width = `${Math.round(R.w + 2 * P)}px`; spot.style.height = `${Math.round(R.h + 2 * P)}px`;
  const clampX = (x) => Math.max(M, Math.min(W - cw - M, x)); const clampY = (y) => Math.max(M, Math.min(H - ch - M, y));
  const below = R.t + R.h + P + M; const above = R.t - P - M - ch; const right = R.l + R.w + P + M; const left = R.l - P - M - cw;
  let x; let y;
  if (below + ch <= H - M) { x = clampX(R.l); y = below; }
  else if (above >= M) { x = clampX(R.l); y = above; }
  else if (right + cw <= W - M) { x = right; y = clampY(R.t); }
  else if (left >= M) { x = left; y = clampY(R.t); }
  else { x = clampX(R.l + R.w / 2 - cw / 2); y = clampY(H - ch - M); }
  card.style.left = `${Math.round(x)}px`; card.style.top = `${Math.round(y)}px`;
}

/* ---------- introducción de tres opciones ---------- */
function tutIntroHtml(step) {
  const upd = !!(ui.prefs && ui.prefs.setupSeenVersion);
  if (step === 1) {
    return `<section class="pn tut-intro" role="dialog" aria-modal="true" aria-labelledby="tut-it">
      <span class="eb">Tutorial</span><span class="ti" id="tut-it" style="font-size:30px">${upd ? 'Novedad: consejos en cada página' : 'Bienvenido a ED BUBBLE'}</span>
      <span class="soft" style="font-size:17px">${upd ? 'La primera vez que abras cada página te señalo sus controles más útiles y para qué sirven. Tú decides.' : 'Tu segunda pantalla para Elite Dangerous. ¿Quieres que te enseñe cómo funciona?'}</span>
      <div class="tut-opts">
        <button type="button" class="in tut-opt main" data-tut="i-learn"><span class="ti" style="font-size:20px">Hacer el tutorial</span><span class="soft">Te cuento lo que necesitas (2 min) y, la primera vez que abras cada página, te señalo sus controles más útiles.</span></button>
        <button type="button" class="in tut-opt" data-tut="i-check"><span class="ti cyan" style="font-size:20px">Solo lo necesario</span><span class="soft">Te cuento lo que necesitas (EDMC, SrvSurvey, teclas, tablet). Sin consejos en las páginas.</span></button>
        <button type="button" class="in tut-opt" data-tut="i-know"><span class="ti cyan" style="font-size:20px">Ya conozco la app</span><span class="soft">Saltar todo: no saldrá ningún consejo. Puedes activarlos luego en Ajustes › Puesta a punto. Ideal si has reinstalado el ordenador.</span></button>
      </div></section>`;
  }
  const k = ui.skull; const c = ui.controls || {};
  const nKeys = c.check ? (c.check.problems || []).length : null;
  const row = (st, t, d, btn) => `<div class="in tut-req"><span class="tut-st ${st[0]}">${st[1]}</span><span style="display:flex;flex-direction:column;gap:1px;min-width:0;flex:1"><span class="va" style="font-size:19px">${t}</span><span class="soft" style="font-size:14px">${d}</span></span>${btn || ''}</div>`;
  return `<section class="pn tut-intro" role="dialog" aria-modal="true" aria-labelledby="tut-it">
    <span class="eb">Antes de empezar</span><span class="ti" id="tut-it" style="font-size:28px">Lo que necesitas</span>
    <span class="soft" style="font-size:16px">ED BUBBLE funciona junto a estas herramientas, abiertas mientras juegas.</span>
    ${row(['n', '●'], 'EDMC', 'Elite Dangerous Market Connector: necesitas tenerlo instalado y en marcha mientras juegas.')}
    ${row(['n', '●'], 'SrvSurvey', 'Necesario también: ten SrvSurvey en marcha mientras juegas.')}
    ${row(k && k.found ? ['ok', '✔'] : ['w', '?'], 'Skull Mining (solo flota Skull)', 'Para usar la minería con la flota tienes que pertenecer a la flota Skull y tener su plugin en EDMC. Si no eres de la flota, ignora el radar y los sitios de la flota.')}
    ${row(nKeys === 0 ? ['ok', '✔'] : ['w', '!'], 'Teclas del juego', nKeys ? `Faltan ${nKeys} teclas (por ejemplo, para trazar ruta). La app lee tu configuración: no tienes que revisarla tú.` : nKeys === 0 ? 'Todas las acciones tienen tecla.' : 'Leyendo tus controles…', nKeys ? '<button type="button" class="tab small" data-tut="i-keys">Ver teclas</button>' : '')}
    ${row(['n', '●'], 'Tablet (opcional)', 'Actívala en Ajustes › Tablet y entra con el código QR, sin escribir dirección ni PIN.')}
    <div class="tut-foot"><span class="soft" style="font-size:14px;flex:1">Esto lo puedes repetir en Ajustes › Puesta a punto.</span>
      <button type="button" class="tab" data-tut="i-back">‹ Atrás</button>
      <button type="button" class="tab on" data-tut="i-go">${TUT.intro && TUT.intro.learn ? 'Empezar' : 'Entendido'}</button></div></section>`;
}
function tutIntro(step) {
  if (!TUT.introEl) {
    const el = document.createElement('div');
    el.id = 'tutintro'; el.hidden = true; $('stage').appendChild(el); TUT.introEl = el;
  }
  TUT.intro = { step, learn: TUT.intro ? TUT.intro.learn : true };
  TUT.introEl.innerHTML = tutIntroHtml(step); TUT.introEl.hidden = false;
  const f = TUT.introEl.querySelector('button'); if (f) f.focus({ preventScroll: true });
}
function tutIntroClose(on) {
  if (TUT.introEl) { TUT.introEl.hidden = true; TUT.introEl.innerHTML = ''; }
  TUT.intro = null;
  tutSave({ on, resetSeen: on });
}

/* ---------- ajustes (Ajustes › Puesta a punto) ---------- */
function tutSettingsHtml() {
  const t = tutPref(); const on = !t || t.on !== false;
  return `<div style="display:flex;flex-direction:column;gap:8px;margin-top:6px;padding-top:12px;border-top:1px solid var(--line)"><span class="ti" style="font-size:16px">Tutorial</span>
    <span class="soft" style="font-size:14px">Consejos que salen la primera vez que abres cada página.</span>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="tab small${on ? ' on' : ''}" data-tut="toggle">Consejos: ${on ? 'ACTIVADOS' : 'desactivados'}</button>
    <button type="button" class="tab small" data-tut="reset" title="Vuelven a salir los consejos de todas las páginas">Ver todos los consejos otra vez</button>
    <button type="button" class="tab small" data-tut="intro">Volver a ver la introducción</button></div></div>`;
}

/* ---------- botón «?» para repetir los consejos de la página ---------- */
function tutChipUpdate(ready) {
  const has = ready && !TUT.active && !TUT.intro && TUT_TIPS[ui.section] && ui.section !== 'ajustes';
  if (!TUT.chip) {
    if (!has) return;
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'tut-chip'; b.dataset.tut = 'chip'; b.hidden = true;
    b.innerHTML = '<span class="tut-q">?</span><span class="tut-lbl">Consejos de esta página</span>';
    b.setAttribute('aria-label', 'Ver los consejos de esta página');
    $('stage').appendChild(b); TUT.chip = b;
  }
  TUT.chip.hidden = !has;
}

/* ---------- reloj: decide cuándo sale cada cosa y mantiene el foco sobre su control ---------- */
function tutTick() {
  try {
    const setupBusy = (typeof novedadesBusy === 'function' && novedadesBusy()) || (typeof SETUP !== 'undefined' && SETUP.open) || (typeof setupDue === 'function' && setupDue());
    const ready = !!(ui.prefsLoaded && ui.snap && !setupBusy);
    if (ui.section !== TUT.lastSec) { if (TUT.active) tutClose(false); TUT.lastSec = ui.section; TUT.secSince = Date.now(); }
    if (!ready) { TUT.readySince = 0; if (TUT.active) tutClose(false); tutChipUpdate(false); return; }
    if (!TUT.readySince) TUT.readySince = Date.now();
    tutChipUpdate(true);
    const t = tutPref();
    if (!t) { if (!TUT.intro && Date.now() - TUT.readySince > 1500) tutIntro(1); return; }
    if (TUT.active) { tutPlace(); return; }
    if (!t.on || TUT.intro) return;
    const sec = ui.section;
    if (!TUT_TIPS[sec] || tutSeen(sec) || Date.now() - TUT.secSince < 1200) return;
    const steps = tutResolve(sec);
    // con una sola pista a la vista se espera unos segundos por si el resto de controles aún no ha salido
    if (steps.length >= 2 || (steps.length === 1 && Date.now() - TUT.secSince > 6000)) tutStart(sec, steps, true);
  } catch (e) { if (typeof reportError === 'function') reportError('tutorial', e); }
}

document.addEventListener('click', (ev) => {
  const b = ev.target.closest && ev.target.closest('[data-tut]');
  if (!b) return;
  ev.preventDefault();
  const a = b.dataset.tut; const act = TUT.active;
  if (a === 'next') { if (act) { act.i += 1; TUT.miss = 0; tutDraw(); } return; }
  if (a === 'prev') { if (act && act.i > 0) { act.i -= 1; tutDraw(); } return; }
  if (a === 'skip') { tutClose(true); return; }
  if (a === 'off') { const sec = act && act.sec; tutClose(false); tutSave({ on: false, seen: sec ? { [sec]: tutVer(sec) } : {} }); return; }
  if (a === 'chip') { tutStart(ui.section, tutResolve(ui.section), false); return; }
  if (a === 'i-learn') { TUT.intro.learn = true; tutIntro(2); return; }
  if (a === 'i-check') { TUT.intro.learn = false; tutIntro(2); return; }
  if (a === 'i-know') { tutIntroClose(false); return; }
  if (a === 'i-back') { tutIntro(1); return; }
  if (a === 'i-go') { tutIntroClose(!!(TUT.intro && TUT.intro.learn)); return; }
  if (a === 'i-keys') { tutIntroClose(!!(TUT.intro && TUT.intro.learn)); ui.setCat = 'teclas'; ui.setQ = ''; goSection('ajustes'); render(); return; }
  if (a === 'toggle') { const t = tutPref(); tutSave({ on: !(!t || t.on !== false) }); return; }
  if (a === 'reset') { tutSave({ on: true, resetSeen: true }); return; }
  if (a === 'intro') { setPref('tutorial', null); return; }
});

document.addEventListener('keydown', (ev) => {
  if (ev.isComposing || !(TUT.active || TUT.intro)) return;
  if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (TUT.active) tutClose(true); else if (TUT.intro.step === 2) tutIntro(1); else tutIntroClose(false); return; }
  if (TUT.active && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { ev.preventDefault(); ev.stopPropagation(); const a = TUT.active; a.i += ev.key === 'ArrowRight' ? 1 : -1; if (a.i < 0) a.i = 0; TUT.miss = 0; tutDraw(); }
}, true);

setInterval(tutTick, 300);
