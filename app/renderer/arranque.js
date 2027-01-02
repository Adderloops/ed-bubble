'use strict';

/* Cuadro de información al pasar el ratón por un botón desactivado (usa su title) */
(function disabledTip() {
  const tip = document.createElement('div'); tip.id = 'tip'; tip.className = 'tipbox'; document.body.appendChild(tip);
  let cur = null;
  const hide = () => { if (cur && cur.dataset.tipTitle != null && !cur.title) cur.title = cur.dataset.tipTitle; cur = null; tip.style.display = 'none'; };
  document.addEventListener('mousemove', (ev) => {
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    const b = el && el.closest('button:disabled[title], button:disabled[data-tip-title]');
    if (!b) { if (cur) hide(); return; }
    if (b !== cur) {
      hide(); cur = b;
      if (b.title) { b.dataset.tipTitle = b.title; b.removeAttribute('title'); } // sin el globo del sistema
      tip.textContent = b.dataset.tipTitle; tip.style.display = 'block';
    }
    const k = document.getElementById('stage') ? document.getElementById('stage').getBoundingClientRect().width / (ui.stageW || 1920) : 1;
    const w = tip.offsetWidth * k; const h = tip.offsetHeight * k;
    tip.style.transform = `scale(${k})`; tip.style.transformOrigin = '0 0';
    tip.style.left = `${Math.min(window.innerWidth - w - 8, ev.clientX + 14)}px`;
    tip.style.top = `${ev.clientY + 18 + h > window.innerHeight ? ev.clientY - h - 10 : ev.clientY + 18}px`;
  });
  document.addEventListener('mouseleave', hide);
})();

/* Pulsación larga (2 s) en un botón de página: la fija hasta que pinchas en otra o vuelves a mantenerla pulsada */
const PIN_HOLD_MS = 2000;
function holdEnd() { if (ui.hold) { clearTimeout(ui.hold.timer); ui.hold = null; } $('rail').querySelectorAll('.nv.holding').forEach((b) => b.classList.remove('holding')); }
$('rail').addEventListener('pointerdown', (ev) => {
  const b = ev.target.closest('button[data-sec]');
  if (!b || b.disabled || ev.button > 0) return;
  holdEnd(); ui.holdFired = null;
  const sec = b.dataset.sec;
  ui.hold = { sec, timer: setTimeout(() => {
    holdEnd(); ui.holdFired = sec;
    if (ui.pinned === sec) ui.pinned = null;
    else { ui.pinned = sec; goSection(sec); }
    ui.railOpen = null;
    render();
  }, PIN_HOLD_MS) };
  b.classList.add('holding');
});
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('rail').addEventListener(t, () => { if (ui.hold) holdEnd(); });
$('rail').addEventListener('contextmenu', (ev) => ev.preventDefault());
$('rail').addEventListener('click', (ev) => {
  const gb = ev.target.closest('button[data-grp]'); // menú vertical: abre o cierra un grupo
  if (gb) { ui.railOpen = ui.railOpen === gb.dataset.grp ? null : gb.dataset.grp; render(); return; }
  const b = ev.target.closest('button[data-sec]');
  if (!b || b.disabled) return;
  if (ui.holdFired) { ui.holdFired = null; return; } // el clic que cierra la pulsación larga
  if (ui.pinned && ui.pinned !== b.dataset.sec) ui.pinned = null; // pinchar en otra página la suelta
  ui.railOpen = null;
  goSection(b.dataset.sec); render();
});
document.addEventListener('click', (ev) => {
  if (ui.railOpen && ev.target.isConnected && !ev.target.closest('#rail')) { ui.railOpen = null; render(); } // menú vertical: tocar fuera cierra el desplegable
  if (ev.target.closest('#autojump')) { if (ui.pinned) { ui.pinned = null; render(); } else setPref('autoJump', !ui.autoJump); }
  if (ev.target.closest('#hdr-settings')) { goSection(ui.section === 'ajustes' ? (ui.prevSection || 'puente') : 'ajustes'); render(); }
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target && ev.target.id === 'val-min') { ev.preventDefault(); ev.target.blur(); return; } if (ev.key === 'Escape' && (ui.eqMenu || ui.eqBuy)) { ui.eqMenu = null; ui.eqBuy = null; render(); } });
// Buscador: sugerencias de Spansh mientras se escribe (con pausa de 300 ms)
let searchTimer = null;
document.addEventListener('change', (ev) => {
  if (forgeInput(ev, true)) return;
  if (ev.target && ev.target.id === 'skin-select') { const v = ev.target.value; ev.target.blur(); setPref('skin', v); }
  if (ev.target && ev.target.id === 'font-select') { const v = ev.target.value; ev.target.blur(); setPref('skinFont', v); }
  if (ev.target && (ev.target.id === 'btn-select' || ev.target.id === 'btn-select-forge')) { const v = ev.target.value; ev.target.blur(); setPref('skinBtn', v); }
  if (ev.target && (ev.target.id === 'bgen-select' || ev.target.id === 'bgen-select-forge')) { const v = ev.target.value; ev.target.blur(); setPref('skinBtnGen', v); }
  if (ev.target && ev.target.id === 'frame-select') { const v = ev.target.value; ev.target.blur(); setPref('skinFrame', v); }
  if (ev.target && ev.target.id === 'mark-mineral' && ui.mark) { ui.mark.mineral = ev.target.value; ui.mark.ownMineral = true; return; }
  if (ev.target && ev.target.id === 'val-min') { const n = Math.max(0, Math.round(Number(String(ev.target.value).replace(/[^\d]/g, '')) || 0)); setPref('valMin', n); ui.xBodyPage = 0; return; }
  if (ev.target && ev.target.id === 'ctw-template') setPref('carrierTwitch.template', ev.target.value);
  if (ev.target && ev.target.id === 'layout-select') { const v = ev.target.value; ev.target.blur(); setPref('layoutMode', v); }
});
document.addEventListener('input', (ev) => {
  if (forgeInput(ev, false)) return;
  if (ev.target.id === 'mark-zone') { ev.target.value = ev.target.value.replace(/\D/g, ''); ui.markZone = ev.target.value; return; }
  if (ev.target.id === 'coord-input') { ui.coordText = ev.target.value; return; }
  if (ev.target.id === 'link-name' && ui.linkEdit) { ui.linkEdit.name = ev.target.value; return; }
  if (ev.target.id === 'link-target' && ui.linkEdit) { ui.linkEdit.target = ev.target.value; return; }
  if (ev.target.id === 'calc-a' || ev.target.id === 'calc-b') { ui.calc = ui.calc || {}; ui.calc[ev.target.id.slice(-1)] = ev.target.value; return; }
  if (ev.target.id === 'tr-buy') { ui.trBuy.q = ev.target.value; render(); return; }
  if (ev.target.id === 'set-search') { ui.setQ = ev.target.value; render(); return; } // Ajustes: buscador
  if (ev.target.id === 'fc-follow') { ui.fcFollowText = ev.target.value.toUpperCase(); render(); return; }
  if (/^sp-/.test(ev.target.id || '')) { spanshInput(ev.target.id, ev.target.value); return; }
  if (ev.target.id === 'nr-dest') {
    ui.nrDest = ev.target.value; clearTimeout(searchTimer);
    const q = ui.nrDest.trim();
    if (q.length < 3) { ui.nrSug = []; render(); return; }
    searchTimer = setTimeout(async () => { const r = await window.edbubble.suggest(q); if (ui.nrDest.trim() !== q) return; ui.nrSug = r.ok ? r.results : []; render(); }, 200);
    return;
  }
  if (ev.target.id !== 'nav-search') return;
  ui.search.q = ev.target.value;
  clearTimeout(searchTimer);
  const q = ui.search.q.trim();
  if (q.length < 3) { ui.search.seq += 1; ui.search.results = []; ui.search.loading = false; ui.search.error = null; render(); return; }
  ui.search.loading = true;
  searchTimer = setTimeout(async () => {
    const seq = ++ui.search.seq;
    const r = await window.edbubble.suggest(q);
    if (seq !== ui.search.seq) return; // llegó otra búsqueda después
    ui.search.loading = false;
    setExtOk(r.ok);
    ui.search.error = r.ok ? null : `Spansh no responde (${r.error})`;
    ui.search.results = r.ok ? r.results : [];
    render();
  }, 200);
});
document.addEventListener('keydown', (ev) => {
  if (ev.target.id === 'coord-input' && ev.key === 'Enter') { coordAction('set'); return; }
  if ((ev.target.id === 'calc-a' || ev.target.id === 'calc-b') && ev.key === 'Enter' && ui.snap) { calcDistance(ui.snap.state); return; }
  if (ev.target.id === 'tr-buy' && ev.key === 'Enter') { const c = commodityMatches(ui.trBuy.q, 8).find((x) => !ui.trBuy.sels.some((y) => y.key === x.key)); if (c) { buyAdd(c); render(); } return; }
  if (ev.target.id === 'nr-dest' && ev.key === 'Enter') { neutronPlot((ui.nrDest || '').trim()); return; }
  if (ev.target.id === 'nav-search' && ev.key === 'Enter') {
    const q = ui.search.q.trim();
    const exact = ui.search.results.find((r) => r.name.toLowerCase() === q.toLowerCase());
    if (exact || ui.search.results[0]) selectSystem((exact || ui.search.results[0]).name);
    else if (q.length >= 3) selectSystem(q);
  }
});

async function selectSystem(name) {
  ui.sel = { name, loading: true };
  ui.navTab = 'system'; ui.sysTab = 'stations'; ui.sysPage = 0; ui.sysKinds = []; ui.sysLarge = false;
  render();
  const r = await window.edbubble.system(name);
  if (!ui.sel || ui.sel.name !== name) return;
  setExtOk(r.ok);
  ui.sel = r.ok ? { name: (r.system && r.system.name) || name, system: r.system } : { name, error: `Spansh no responde (${r.error})` };
  render();
}

// Las acciones responden al pulsar (pointerdown), no al soltar: la pantalla se
// repinta varias veces por segundo en vuelo y un clic normal podría perderse.
/* Materiales de Colonización: toque = ese material; pulsación larga (ratón o dedo) = añadirlo como segundo y buscar las estaciones que venden los dos */
const MAT_HOLD_MS = 400;
function matSelect(key, second) {
  if (second && ui.colSel && ui.colSel !== key) ui.colSel2 = ui.colSel2 === key ? null : key; // largo sobre el 2.º otra vez lo quita
  else if (!second || !ui.colSel) { ui.colSel = key; ui.colSel2 = null; }
  ui.colAside = 'buy'; ui.mk.page = 0; ui.mk.pick = null; render();
}
function matHoldEnd(fire) {
  const h = ui.matHold; if (!h) return;
  clearTimeout(h.timer); ui.matHold = null;
  if (fire && !h.done) matSelect(h.key, false);
}
function matHoldStart(key) {
  matHoldEnd(false);
  ui.matHold = { key, done: false, t0: Date.now(), timer: setTimeout(() => { if (ui.matHold) { ui.matHold.done = true; matSelect(key, true); } }, MAT_HOLD_MS) };
}
document.addEventListener('pointerup', () => { if (ui.matHold) { const h = ui.matHold; clearTimeout(h.timer); ui.matHold = null; if (!h.done) matSelect(h.key, false); } });
// Tablet: Chrome en Android cancela el puntero (pointercancel) y abre el menú contextual al mantener pulsado, y tras un pointercancel ya no llega pointerup.
// Por eso un pointercancel con el dedo ya un rato puesto NO anula el temporizador (salta solo y fija el 2.º); solo se anula si fue un roce de menos de 80 ms.
function matHoldCancel() {
  const h = ui.matHold; if (!h) return;
  if (Date.now() - h.t0 < 80) { clearTimeout(h.timer); ui.matHold = null; }
}
function matHoldContext() {
  const h = ui.matHold; if (!h || h.done) return;
  clearTimeout(h.timer); h.done = true; matSelect(h.key, true);
}
document.addEventListener('pointercancel', matHoldCancel);
document.addEventListener('contextmenu', (ev) => { if (ev.target.closest && ev.target.closest('[data-mat]')) { ev.preventDefault(); matHoldContext(); } });

document.addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0) return;
  const b = ev.target.closest('button[data-act]');
  if (b && !b.disabled) { ev.preventDefault(); runAction(b.dataset.act); return; }
  const pk = ev.target.closest('button[data-pick]');
  if (pk) { ev.preventDefault(); const r = ui.search.results[Number(pk.dataset.pick)]; if (r) selectSystem(r.name); return; }
  const nt = ev.target.closest('button[data-navtab]');
  if (nt) { ev.preventDefault(); ui.navTab = nt.dataset.navtab; render(); return; }
  const st = ev.target.closest('button[data-systab]');
  if (st) { ev.preventDefault(); ui.sysTab = st.dataset.systab; ui.sysPage = 0; render(); return; }
  const kf = ev.target.closest('button[data-kind]');
  if (kf) {
    ev.preventDefault();
    const k = kf.dataset.kind;
    const here = kf.dataset.kscope === 'here';
    const K = here ? 'hereKinds' : 'sysKinds'; const Lk = here ? 'hereLarge' : 'sysLarge';
    if (k === '') { ui[K] = []; ui[Lk] = false; } else if (k === 'L') ui[Lk] = !ui[Lk];
    else ui[K] = ui[K].includes(k) ? ui[K].filter((x) => x !== k) : [...ui[K], k];
    ui[here ? 'herePage' : 'sysPage'] = 0; render(); return;
  }
  const sp = ev.target.closest('button[data-pager="sys"]');
  if (sp && !sp.disabled) { ev.preventDefault(); ui.sysPage = Math.max(0, ui.sysPage + Number(sp.dataset.d)); render(); return; }
  const pc = ev.target.closest('button[data-plotcancel]');
  if (pc) { ev.preventDefault(); window.edbubble.plotCancel(); return; }
  const pl = ev.target.closest('button[data-plot]');
  if (pl && !pl.disabled && ui.sel) {
    ev.preventDefault();
    const y = ui.sel.system; const here = ui.snap && ui.snap.state.location.starPos;
    const d = y ? (y.distance != null ? y.distance : distTo(here, y.pos)) : 0;
    window.edbubble.plot(ui.sel.name, d || 0);
    return;
  }
  const cmS = ev.target.closest('button[data-cmdrstat], button[data-cmdrstatgo]');
  if (cmS) { const n = (v0) => ((ui.snap && ui.snap.view.cmdr.stats.length) || 1); if (cmS.dataset.cmdrstatgo != null) ui.cmdrStat = Number(cmS.dataset.cmdrstatgo); else ui.cmdrStat = ((ui.cmdrStat || 0) + Number(cmS.dataset.cmdrstat) + n()) % n(); render(); return; }
  const ut = ev.target.closest('button[data-linkid], button[data-linkact], button[data-linkkind], button[data-linkmove], button[data-calctab], button[data-calcgo], button[data-calccargo], button[data-calctrip], button[data-stlink]');
  if (ut && !ut.disabled) { utilClick(ut); return; }
  const srvTab = ev.target.closest('[data-srvtab]');
  if (srvTab) { ui.srvTab = srvTab.dataset.srvtab; render(); return; }
  const srvT = ev.target.closest('button[data-srvto]');
  if (srvT) { ui.srvTo = srvT.dataset.srvto; render(); return; }
  const bgB = ev.target.closest('button[data-bgs]');
  if (bgB && !bgB.disabled) { ev.preventDefault(); bgsClick(bgB); return; }
  const ppT = ev.target.closest('button[data-pptab], button[data-ppact]');
  if (ppT) { if (ppT.dataset.pptab) ui.ppTab = ppT.dataset.pptab; else ui.ppActKind = ppT.dataset.ppact; render(); return; }
  const pt = ev.target.closest('button[data-pptrack]');
  if (pt) { ev.preventDefault(); window.edbubble.ppTrack(pt.dataset.pptrack || null); return; }
  const hp = ev.target.closest('button[data-pager="here"], button[data-pager="bio"]');
  if (hp && !hp.disabled) { ev.preventDefault(); const k = hp.dataset.pager === 'here' ? 'herePage' : 'bioPage'; ui[k] = Math.max(0, ui[k] + Number(hp.dataset.d)); render(); return; }
  if (ui.eqMenu && !ev.target.closest('.eqmenu')) ui.eqMenu = null; // tocar fuera cierra el menú del módulo
  const eqCl = ev.target.closest('[data-eqclose]');
  if (eqCl && (eqCl.dataset.eqclose === 'x' || ev.target === eqCl)) { ev.preventDefault(); ui.eqBuy = null; render(); return; }
  const clS = ev.target.closest('button[data-cleansearch]');
  if (clS && !clS.disabled) { ev.preventDefault(); cleanerSearch(); return; }
  const clO = ev.target.closest('button[data-cleancat]');
  if (clO) { ev.preventDefault(); ui.cleanerCat = clO.dataset.cleancat; ui.bd_clean = 0; render(); return; }
  const clP = ev.target.closest('[data-cleanpick]');
  if (clP) { ev.preventDefault(); ui.cleanerPick = clP.dataset.cleanpick; render(); return; }
  const buyPk = ev.target.closest('[data-buypick]');
  if (buyPk) { ev.preventDefault(); ui.buyPick = buyPk.dataset.buypick; render(); return; }
  const eqAct = ev.target.closest('[data-eqact]');
  if (eqAct) {
    ev.preventDefault(); const M = ui.eqMenu; ui.eqMenu = null;
    if (M && eqAct.dataset.eqact === 'buy') { ui.eqBuy = { slot: M.slot, item: M.item }; ui.buyPick = null; ui.bd_buy = 0; render(); return; }
    if (M && M.key) {
      const key = M.key; const who = String(M.name || '').toLowerCase();
      const E = (ui.snap && ui.snap.view && ui.snap.view.engineers) || { ship: [], modules: {} };
      const cat = Object.keys(E.modules || {}).find((c) => E.modules[c].some((x) => x.key === key)) || null;
      const eng = who ? (E.ship || []).find((e) => e.name.toLowerCase() === who && e.mods.some((m) => m.key === key)) : null;
      ui.engKind = 'ship'; ui.engCat = cat; ui.engModule = key; ui.engPage = 0; ui.engBp = null; ui.engExp = false;
      ui.engOpen = eng ? eng.slug : null; ui.engRecipe = key;
      goSection('ingenieros');
    }
    render(); return;
  }
  const eqRow = ev.target.closest('[data-eqitem]');
  if (eqRow) {
    ev.preventDefault();
    const st = $('stage').getBoundingClientRect(); const k = st.width / (ui.stageW || 1920) || 1; const r = eqRow.getBoundingClientRect();
    const W = st.width / k; const H = st.height / k;
    ui.eqMenu = { slot: eqRow.dataset.eqslot, item: eqRow.dataset.eqitem, key: eqRow.dataset.engmod || '', name: eqRow.dataset.engname || '', x: Math.max(8, Math.min(W - 284, (ev.clientX - st.left) / k - 40)), y: Math.max(8, Math.min(H - 150, (r.bottom - st.top) / k + 4)) };
    render(); return;
  }
  const recBtn = ev.target.closest('[data-engrecipe], [data-engbp], [data-engexp]');
  if (recBtn) {
    ev.preventDefault(); const d = recBtn.dataset;
    if (d.engrecipe != null) { ui.engRecipe = d.engrecipe || null; ui.engBp = null; ui.engExp = false; }
    else if (d.engbp != null) { ui.engBp = d.engbp; ui.engExp = false; }
    else { ui.engExp = true; ui.engExpPage = 0; }
    render(); return;
  }
  const engBtn = ev.target.closest('[data-engkind], [data-engcat], [data-engmodule], [data-engopen]');
  if (engBtn) {
    ev.preventDefault(); const d = engBtn.dataset;
    if (d.engkind != null) { ui.engKind = d.engkind; ui.engPage = 0; ui.engOpen = null; ui.engModule = null; ui.engRecipe = null; }
    else if (d.engcat != null) { ui.engCat = d.engcat || null; ui.engModule = null; ui.engPage = 0; }
    else if (d.engmodule != null) { ui.engModule = ui.engModule === d.engmodule ? null : d.engmodule; ui.engPage = 0; ui.engOpen = null; ui.engRecipe = ui.engModule; ui.engBp = null; ui.engExp = false; }
    else { ui.engOpen = d.engopen; ui.engRecipe = ui.engModule || null; ui.engBp = null; ui.engExp = false; }
    render(); return;
  }
  const modOpenBtn = ev.target.closest('[data-modopen]');
  if (modOpenBtn) { ev.preventDefault(); ui.modOpen = modOpenBtn.dataset.modopen || null; render(); return; }
  const modTgt = ev.target.closest('[data-modtarget]');
  if (modTgt) { ev.preventDefault(); ui.modTarget = modTgt.dataset.modtarget; ui.lockSrc = 'mods'; ui.modPage = 0; ui.modOpen = null; render(); return; }
  const lockTabBtn = ev.target.closest('button[data-locktab], button[data-locksrc]');
  if (lockTabBtn) { ev.preventDefault(); if (lockTabBtn.dataset.locktab) ui.lockTab = lockTabBtn.dataset.locktab; else ui.lockSrc = lockTabBtn.dataset.locksrc; ui.lockPage = 0; render(); return; }
  const miB = ev.target.closest('button[data-mi], button[data-mipg], button[data-mipick]');
  if (miB && !miB.disabled) {
    ev.preventDefault();
    if (miB.dataset.mi) { const [k, val] = miB.dataset.mi.split(':'); ui[k === 'type' ? 'miType' : k === 'rew' ? 'miRew' : 'miSort'] = val; ui.miPage = 0; }
    else if (miB.dataset.mipg) ui.miPage = Math.max(0, (ui.miPage || 0) + Number(miB.dataset.mipg));
    else ui.miPick = ui.miPick === miB.dataset.mipick ? null : miB.dataset.mipick;
    render(); return;
  }
  const cbBtn = ev.target.closest('button[data-cbtab], button[data-cbpg]');
  if (cbBtn && !cbBtn.disabled) {
    ev.preventDefault();
    if (cbBtn.dataset.cbtab) ui.cbTab = cbBtn.dataset.cbtab;
    else { const k = `cb_${cbBtn.dataset.cbpg}`; ui[k] = Math.max(0, (ui[k] || 0) + Number(cbBtn.dataset.d)); }
    render(); return;
  }
  const minTabBtn = ev.target.closest('button[data-minetab]');
  if (minTabBtn) { ev.preventDefault(); ui.mineTab = minTabBtn.dataset.minetab; render(); return; }
  const trB = ev.target.closest('[data-trtab], [data-trwhere], [data-trwhereclose], [data-trmerits], [data-trroute], [data-trrouteclear], [data-trside], [data-trbuypick], [data-trbuydel], [data-trbuyclear], [data-trbuyf]');
  if (trB && !trB.disabled) {
    ev.preventDefault(); const d = trB.dataset;
    if (d.trtab) { ui.trTab = d.trtab; ui.trPage = 0; render(); return; }
    if (d.trwhere) { tradeWhere(d.trwhere, d.trname, Number(d.trmin) || 1, false); return; }
    if (d.trwhereclose) { ui.trWhere = null; render(); return; }
    if (d.trmerits && ui.trWhere) { const W = ui.trWhere; const c = ((ui.snap && ui.snap.view.trade.cargo) || []).find((x) => x.key === W.key); const min = d.trmerits === '1' ? Math.round((c && c.paid ? c.paid : W.min) * 1.4) : (c && c.sell) || W.min; tradeWhere(W.key, W.name, min, d.trmerits === '1'); return; }
    if (d.trside) { ui.trSide = d.trside; ui.trWhere = null; render(); return; }
    if (d.trbuypick) { buyAdd((ui.comList || []).find((x) => x.key === d.trbuypick)); render(); return; }
    if (d.trbuydel) { ui.trBuy.sels = ui.trBuy.sels.filter((x) => x.key !== d.trbuydel); ui.trBuy.res = null; ui.trBuyPage = 0; render(); return; }
    if (d.trbuyclear) { ui.trBuy.sels = []; ui.trBuy.q = ''; ui.trBuy.res = null; ui.trBuyPage = 0; render(); return; }
    if (d.trbuyf) { const B = ui.trBuy; if (d.trbuyf === 'large') { const s0 = ui.snap && ui.snap.state; B.large = !(B.large != null ? B.large : LARGE_SHIPS.has(String((s0 && s0.ship.type) || '').toLowerCase())); } else B[d.trbuyf] = !B[d.trbuyf]; ui.trBuyPage = 0; render(); return; }
    if (d.trroute) { tradeRoutePlot(); return; }
    if (d.trrouteclear) { window.edbubble.tradeRouteClear(); ui.trRoute = null; return; }
  }
  const xBtn = ev.target.closest('[data-sp], [data-xtab], [data-nrplot], [data-nrpick], [data-nrreplot], [data-nrclear], [data-exocopy], [data-exoretry], [data-exoplan], [data-exoplanclear], [data-exomark], [data-exoscanf], [data-routeimport], [data-impplot]');
  if (xBtn && !xBtn.disabled) {
    ev.preventDefault(); const d = xBtn.dataset;
    if (d.xtab) { ui.xTab = d.xtab; ui.xBodyPage = 0; render(); return; }
    if (d.sp) { spanshClick(d.sp); return; }
    if (d.nrpick) { ui.nrDest = d.nrpick; ui.nrSug = []; render(); return; }
    if (d.nrplot) { neutronPlot((ui.nrDest || '').trim()); return; }
    if (d.nrreplot) { const N = ui.snap && ui.snap.view.neutron; if (N) neutronPlot(N.to); return; }
    if (d.nrclear) { window.edbubble.neutronClear(); ui.nr = null; if (ui.sp) ui.sp.editing = false; return; }
    if (d.impplot) { window.edbubble.plot(d.impplot, 0); return; }
    if (d.exoretry) { ui.exoSys = null; render(); return; }
    if (d.exocopy) { exoCopy(...d.exocopy.split(':').map(Number)); return; }
    if (d.exoplan) { exoPlanSet(...d.exoplan.split(':').map(Number)); return; }
    if (d.exoplanclear) { exoUnmark(); return; }
    if (d.exomark) { exoMark(...d.exomark.split('|')); return; }
    if (d.exoscanf) { exoScanFilter(d.exoscanf, d.v); return; }
    if (d.routeimport) { window.edbubble.routeImport().then((r) => { if (r && r.canceled) return; ui.nr = r && r.ok ? null : { error: (r && r.error) || 'No se pudo importar' }; if (r && r.ok) { ui.navTab = 'spansh'; if (ui.sp) ui.sp.editing = false; } render(); }); return; }
  }
  const minPgBtn = ev.target.closest('button[data-mpager]');
  if (minPgBtn && !minPgBtn.disabled) { ev.preventDefault(); const k = { sites: 'sitesPage', prosp: 'prospPage', lock: 'lockPage', mod: 'modPage', eng: 'engPage', plan: 'planPage', eqship: 'eqShipPage', eqgrp: 'eqGrpPage', engexp: 'engExpPage', xbody: 'xBodyPage', xcarto: 'xCartoPage', xbio: 'xBioPage', xnr: 'xNrPage', xexo: 'xExoPage', exobody: 'exoBodyPage', exoknown: 'exoKnownPage', exovar: 'exoVarPage', exosys: 'exoSysPage', trade: 'trPage', trwhere: 'trWherePage', trroute: 'trRoutePage', trbuy: 'trBuyPage', ppmine: 'ppMinePage', cmdrfleet: 'cmdrFleetPage', fclog: 'fcLogPage', links: 'linkPage', keys: 'keysPage', watch: 'watchPage', watchlog: 'watchLogPage', bgssys: 'bgsPage', bgsfac: 'bgsFacPage', live: 'livePage', fcfol: 'fcFolPage', fcbar: 'fcBarPage', exonear: 'exoNearPage', exoscan: 'exoScanPage' }[minPgBtn.dataset.mpager];
    if (!k && /^eq(core|hard|opt)$/.test(minPgBtn.dataset.mpager)) { const kk = minPgBtn.dataset.mpager.slice(2); ui.eqPages[kk] = Math.max(0, (ui.eqPages[kk] || 0) + Number(minPgBtn.dataset.d)); render(); return; } ui[k] = Math.max(0, ui[k] + Number(minPgBtn.dataset.d)); render(); return; }
  const rigBtn = ev.target.closest('button[data-rig]');
  if (rigBtn && !rigBtn.disabled) {
    ev.preventDefault();
    window.edbubble.rig(rigBtn.dataset.rig); return;
  }
  const rigDel = ev.target.closest('[data-rigdel]');
  if (rigDel) { ev.preventDefault(); window.edbubble.rig('del:' + rigDel.dataset.rigdel); return; }
  const rgStep = ev.target.closest('button[data-rangestep]');
  if (rgStep && !rgStep.disabled) { ev.preventDefault(); const steps = [0, 2000, 5000, 10000]; const cur = Math.max(0, steps.indexOf(Number(ui.prefs.radarOverlay && ui.prefs.radarOverlay.range) || 0)); setPref('radarOverlay.range', steps[Math.min(3, Math.max(0, cur + Number(rgStep.dataset.rangestep)))]); return; }
  const exRangeBtn = ev.target.closest('button[data-exrange]');
  if (exRangeBtn) { ev.preventDefault(); ui.exRange = Number(exRangeBtn.dataset.exrange) || 0; render(); return; }
  const exploreBtn = ev.target.closest('button[data-explore]');
  if (exploreBtn) { ev.preventDefault(); const op = exploreBtn.dataset.explore;
    if (op === 'clear' && !ui.exClear) { ui.exClear = true; render(); setTimeout(() => { ui.exClear = false; render(); }, 4000); return; } // borrar pide pulsar dos veces
    ui.exClear = false; window.edbubble.explore(op);
    if (op === 'border' && ui.prefs.radarOverlay && Number(ui.prefs.radarOverlay.range)) setPref('radarOverlay.range', 0); // al marcar el borde, el radar vuelve a Auto y se ajusta a la zona
    return; }
  const siteBtn = ev.target.closest('button[data-minesite]');
  if (siteBtn) { ev.preventDefault(); if (inRhinoNow(ui.snap.state) && ui.prefs.mineGuide !== 'manual') setPref('mineGuide', 'manual'); // elegir uno a mano manda sobre «el más cercano»
    ui.mineSite = siteBtn.dataset.minesite; ui.coordText = siteBtn.dataset.minesite.replace(',', ', ');
    // el cuerpo del sitio es el de minería (aunque aún vueles lejos): así la brújula no se queda sin planeta ni lo toma de otro
    const mb = ui.snap && ui.snap.view && ui.snap.view.mine && ui.snap.view.mine.target ? ui.snap.view.mine.target.body : null;
    window.edbubble.targetSet(ui.coordText, mb).then((r) => { ui.coordMsg = { ok: !!(r && r.ok), text: r && r.ok ? 'Destino fijado' : (r && r.error) || 'No se pudo fijar', at: Date.now() }; render(); });
    render(); return; }
  const guideBtn = ev.target.closest('button[data-mineguide]');
  if (guideBtn) { ev.preventDefault(); const mode = guideBtn.dataset.mineguide; setPref('mineGuide', mode);
    if (mode === 'auto') { ui.mineSite = null; window.edbubble.targetClear(); } // suelta el que tenías para que pueda seguir al más cercano
    return; }
  const rigMinBtn = ev.target.closest('button[data-rigmin]');
  if (rigMinBtn) { ev.preventDefault(); setPref('rigMin', Math.max(30, Math.min(200, (ui.prefs.rigMin || 75) + Number(rigMinBtn.dataset.rigmin)))); return; }
  const mz = ev.target.closest('[data-minezone]');
  if (mz) { ev.preventDefault(); const z = Number(mz.dataset.minezone); ui.mineZone = !z || ui.mineZone === z ? null : z; ui.sitesPage = 0; render(); return; }
  const siteDel = ev.target.closest('button[data-sitedel]');
  if (siteDel) { ev.preventDefault(); window.edbubble.siteDel(siteDel.dataset.sitedel); return; }
  const regenBtn = ev.target.closest('button[data-regen]');
  if (regenBtn) { ev.preventDefault(); regenAction(regenBtn.dataset.regen); return; }
  const markBtn = ev.target.closest('button[data-mark]');
  if (markBtn) { ev.preventDefault(); markAction(markBtn.dataset.mark); return; }
  const ctwBtn = ev.target.closest('button[data-ctw]');
  if (ctwBtn && !ctwBtn.disabled) {
    ev.preventDefault(); const a = ctwBtn.dataset.ctw; const E = window.edbubble;
    if (a === 'file') E.carrierTwitchFile().then((i) => { ui.ctw = i; render(); });
    else if (a === 'now') E.carrierTwitchNow().then((i) => { ui.ctw = i; render(); });
    else { E.copy(a === 'copyfile' ? (ui.ctw && ui.ctw.file) || '' : '%line%'); ui.ctwMsg = a === 'copyfile' ? 'Ruta copiada. Pégala en «File to read from».' : 'Copiado: %line%'; render(); setTimeout(() => { ui.ctwMsg = null; render(); }, 4000); }
    return;
  }
  const ctwChip = ev.target.closest('button[data-ctwchip]');
  if (ctwChip) { ev.preventDefault(); const inp = document.getElementById('ctw-template'); setPref('carrierTwitch.template', `${inp ? inp.value.trimEnd() : ''} ${ctwChip.dataset.ctwchip}`.trim()); return; }
  const skullBtn = ev.target.closest('button[data-skull]');
  if (skullBtn) { ev.preventDefault(); skullAction(skullBtn.dataset.skull); return; }
  const spotc = ev.target.closest('button[data-spotcopy]');
  if (spotc) { ev.preventDefault(); const t = spotc.dataset.spotcopy.replace(',', ', '); window.edbubble.copy(t); ui.exoMsg = { text: `Copiado: ${t}`, at: Date.now() }; render(); return; }
  const spot = ev.target.closest('button[data-spot]');
  if (spot) { ev.preventDefault(); ui.coordText = spot.dataset.spot.replace(',', ', '); coordAction('set'); return; }
  const npk = ev.target.closest('[data-navpick]');
  if (npk) { ev.preventDefault(); ui.navPick = npk.dataset.navpick; render(); return; }
  const co = ev.target.closest('button[data-coord]');
  if (co) { ev.preventDefault(); coordAction(co.dataset.coord); return; }
  const am = ev.target.closest('[data-alertmore]');
  if (am) { ev.preventDefault(); ui.alertPop = !ui.alertPop; renderAlertPop(); return; }
  if (ui.alertPop && !ev.target.closest('#alert-pop')) { ui.alertPop = false; renderAlertPop(); }
  const go = ev.target.closest('[data-goto]');
  if (go) {
    ev.preventDefault();
    if (go.dataset.gotab && go.dataset.goto === 'powerplay') ui.ppTab = go.dataset.gotab;
    if (go.dataset.gotab && go.dataset.goto === 'colonizacion') { ui.colAside = go.dataset.gotab; ui.colMode = 'obras'; }
    if (go.dataset.gotab && go.dataset.goto === 'equipo') ui.eqTab = go.dataset.gotab;
    if (go.dataset.gotab && go.dataset.goto === 'carrier') ui.fcTab = go.dataset.gotab;
    if (go.dataset.gotab && go.dataset.goto === 'navegacion') ui.navTab = go.dataset.gotab;
    goSection(go.dataset.goto); render(); return;
  }
  const mt = ev.target.closest('[data-mat]');
  if (mt) { ev.preventDefault(); try { mt.releasePointerCapture(ev.pointerId); } catch (e) { /* sin captura */ } matHoldStart(mt.dataset.mat); return; }
  const md = ev.target.closest('button[data-mkdrop]');
  if (md) {
    ev.preventDefault();
    // quitar un material de la búsqueda doble: el que queda pasa a ser el único
    if (md.dataset.mkdrop === '1') ui.colSel = ui.colSel2;
    ui.colSel2 = null; ui.mk.page = 0; ui.mk.pick = null; render(); return;
  }
  const bdB = ev.target.closest('button[data-bdpg], button[data-buildsel], button[data-buildstep], button[data-bmod], button[data-buildonly], button[data-routesel], button[data-bdelask], button[data-bdelno], button[data-bdel], button[data-buydist], button[data-buysort], button[data-buylarge], button[data-bimport], button[data-shipexp]');
  if (bdB && !bdB.disabled) {
    ev.preventDefault(); const d = bdB.dataset;
    if (d.bdpg) { const k = `bd_${d.bdpg}`; ui[k] = Math.max(0, (ui[k] || 0) + Number(d.d)); }
    else if (d.buildsel) { ui.buildSel = d.buildsel; ui.buildDel = null; ui.buildMod = null; ui.routeSel = 0; ui.bd_route = 0; }
    else if (d.buildstep) { const L = ui.builds || []; const i = Math.max(0, Math.min(L.length - 1, L.indexOf(buildSel()) + Number(d.buildstep))); ui.buildSel = L[i] ? L[i].id : null; ui.buildMod = null; ui.routeSel = 0; ui.bd_route = 0; }
    else if (d.bmod) { ui.buildMod = d.bmod; ui.bd_buy = 0; ui.buyPick = null; }
    else if (d.buildonly) { ui.buildOnly = d.buildonly === '1'; ui.bd_bx_arm = 0; ui.bd_bx_core = 0; ui.bd_bx_opt = 0; }
    else if (d.routesel) ui.routeSel = Number(d.routesel);
    else if (d.bdelask) ui.buildDel = d.bdelask;
    else if (d.bdelno) ui.buildDel = null;
    else if (d.bdel) { const id = d.bdel; ui.builds = (ui.builds || []).filter((b) => b.id !== id); ui.buildDel = null; ui.buildSel = null; if (window.edbubble.buildDelete) window.edbubble.buildDelete(id); }
    else if (d.buydist) { ui.buyDist = Number(d.buydist); ui.bd_buy = 0; }
    else if (d.buysort) { ui.buySort = d.buysort; ui.bd_buy = 0; }
    else if (d.buylarge) { ui.buyLarge = !ui.buyLarge; ui.bd_buy = 0; }
    else if (d.bimport) {
      ui.eqMsg = { ok: true, text: 'Leyendo el portapapeles…' };
      window.edbubble.buildImport().then((r) => {
        if (r && r.ok) { ui.builds = [r.build, ...(ui.builds || [])]; ui.buildSel = r.build.id; ui.buildMod = null; ui.eqTab = 'builds'; ui.eqMsg = { ok: true, text: `Build importada: ${r.build.shipName}${r.build.name ? ` «${r.build.name}»` : ''} · ${(r.build.wish || []).length} cambios respecto a tu nave` }; }
        else ui.eqMsg = { ok: false, text: (r && r.error) || 'No se pudo importar.' };
        render();
      });
    } else if (d.shipexp) {
      window.edbubble.shipExport(d.shipexp).then((r) => { ui.eqMsg = r && r.ok ? { ok: true, text: r.copied ? 'SLEF copiado: pégalo en Inara, EDSY o Coriolis.' : `Abierto en ${d.shipexp === 'edsy' ? 'EDSY' : 'Coriolis'}, en tu navegador.` } : { ok: false, text: (r && r.error) || 'No se pudo exportar.' }; render(); });
    }
    render(); return;
  }
  const eqBtn = ev.target.closest('[data-eqtab], [data-eqship], [data-eqcat], [data-eqgrp]');
  if (eqBtn) {
    ev.preventDefault(); const d = eqBtn.dataset;
    if (d.eqtab) { ui.eqTab = d.eqtab; ui.eqMsg = null; ui.eqMenu = null; ui.eqBuy = null; }
    else if (d.eqship) ui.eqShip = d.eqship;
    else if (d.eqcat) { ui.eqCat = d.eqcat; ui.eqGrpPage = 0; ui.eqGrp = null; }
    else ui.eqGrp = d.eqgrp;
    render(); return;
  }
  const planBtn = ev.target.closest('[data-colmode], [data-planloc], [data-plansel]');
  if (planBtn) {
    ev.preventDefault(); const d = planBtn.dataset;
    if (d.colmode) ui.colMode = d.colmode;
    else if (d.planloc) { ui.planLoc = d.planloc; ui.planPage = 0; }
    else ui.planSel = d.plansel;
    render(); return;
  }
  const fct = ev.target.closest('button[data-fctab]');
  if (fct) { ev.preventDefault(); ui.fcTab = fct.dataset.fctab; render(); return; }
  const fcf = ev.target.closest('button[data-fcfollow], button[data-fcfollowadd]');
  if (fcf && !fcf.disabled) {
    ev.preventDefault();
    if (fcf.dataset.fcfollowadd) { window.edbubble.eddnFollow(ui.fcFollowText, true); ui.fcFollowText = ''; } else window.edbubble.eddnFollow(fcf.dataset.fcfollow, fcf.dataset.on === '1');
    return;
  }
  const exm = ev.target.closest('button[data-exomid]');
  if (exm) { ev.preventDefault(); ui.exoMid = exm.dataset.exomid; ui.exoVarPage = 0; render(); return; }
  const exv = ev.target.closest('button[data-exovar]');
  if (exv) { ev.preventDefault(); const k = exv.dataset.exovar; if (k === 'miss') ui.exoVarMiss = !ui.exoVarMiss; else ui.exoVarScope = k; ui.exoVarPage = 0; render(); return; }
  const exr = ev.target.closest('button[data-exoright]');
  if (exr) { ev.preventDefault(); ui.exoRight = exr.dataset.exoright; ui.exoNearPage = 0; render(); return; }
  const ca = ev.target.closest('button[data-colaside]');
  if (ca) { ev.preventDefault(); ui.colAside = ca.dataset.colaside; render(); return; }
  const wa = ev.target.closest('button[data-watchadd], button[data-watchdel]');
  if (wa) { ev.preventDefault(); const add = wa.dataset.watchadd != null; const n = add ? wa.dataset.watchadd : wa.dataset.watchdel; if (add) ui.watchSel = n; window.edbubble.eddnWatch(n, add); return; }
  const ws = ev.target.closest('button[data-watchsel]');
  if (ws) { ev.preventDefault(); ui.watchSel = ws.dataset.watchsel; ui.watchLogPage = 0; render(); return; }
  const lo = ev.target.closest('button[data-liveonly]');
  if (lo) { ev.preventDefault(); ui.liveOnly = lo.dataset.liveonly === '1'; ui.livePage = 0; ui.livePick = null; render(); return; }
  const lp = ev.target.closest('button[data-livepick]');
  if (lp) { ev.preventDefault(); ui.livePick = Number(lp.dataset.livepick); render(); return; }
  const lpl = ev.target.closest('button[data-liveplot]');
  if (lpl && !lpl.disabled) {
    ev.preventDefault();
    const o = ui.liveList[Number(lpl.dataset.liveplot)];
    if (o) { setFinalDest({ station: o.station, system: o.system, commodity: o.name, supply: o.stock, price: o.buy, label: 'Colonización', icon: o.carrier ? 'carrier' : null }); window.edbubble.plot(o.system, o.dist || 0); }
    return;
  }
  const mf = ev.target.closest('button[data-mkf]');
  if (mf) {
    ev.preventDefault();
    const k = mf.dataset.mkf;
    if (k === 'large') ui.mkFilter.large = !(ui.mkFilter.large != null ? ui.mkFilter.large : LARGE_SHIPS.has(String(ui.snap.state.ship.type || '').toLowerCase()));
    else ui.mkFilter[k] = !ui.mkFilter[k];
    ui.mk.page = 0; ui.mk.pick = null; render(); return;
  }
  const mp = ev.target.closest('button[data-mkpick]');
  if (mp) { ev.preventDefault(); ui.mk.pick = Number(mp.dataset.mkpick); render(); return; }
  const mpg = ev.target.closest('button[data-pager="mk"]');
  if (mpg && !mpg.disabled) { ev.preventDefault(); ui.mk.page = Math.max(0, ui.mk.page + Number(mpg.dataset.d)); ui.mk.pick = null; render(); return; }
  const dpl = ev.target.closest('button[data-depotplot]');
  if (dpl && !dpl.disabled) {
    ev.preventDefault();
    const d = ui.snap && ui.snap.view.col.depots.find((x) => x.marketId === ui.colDepot);
    if (d && d.system) {
      setFinalDest({ station: d.name, system: clean(d.system), label: 'Construcción' });
      window.edbubble.plot(clean(d.system), 0);
    }
    return;
  }
  const tpl = ev.target.closest('button[data-trplot]');
  if (tpl && !tpl.disabled) {
    ev.preventDefault();
    const d = tpl.dataset; const num = (x) => (x != null && x !== '' ? Number(x) : null);
    // solo a un sistema (Ruta de ingenieros): no hay estación a la que ir, así que no queda «destino final»
    setFinalDest(!d.st ? null : { station: d.st, system: d.sys, ls: num(d.ls), pad: d.pad || null, commodity: d.comm || null, action: d.action || (d.comm ? 'Comprar' : null), price: num(d.price), supply: num(d.supply), label: d.label || 'Comercio' });
    window.edbubble.plot(d.sys, num(d.dist) || 0);
    return;
  }
  const mpl = ev.target.closest('button[data-mkplot]');
  if (mpl && !mpl.disabled) {
    ev.preventDefault();
    const f = ui.mkFilter;
    const list = ui.mkShown || ui.mk.list.filter((m) => (f.surface || !m.planetary) && (f.carriers || !m.carrier));
    const pick = list[ui.mk.pick];
    if (pick) {
      const res = ui.snap.view.col.depots.flatMap((d) => d.resources).find((r) => r.key === ui.colSel);
      setFinalDest({ station: pick.station, system: pick.system, ls: pick.ls, pad: pick.pad, icon: pick.icon, label: pick.label, commodity: res ? (ui.colSel2 && pick.items && pick.items.length > 1 ? pick.items.map((i) => i.name).join(' + ') : res.name) : null, supply: pick.supply, price: pick.price });
      window.edbubble.plot(pick.system, pick.distance || 0);
    }
    return;
  }
  const fc = ev.target.closest('button[data-finalclear]');
  if (fc) { ev.preventDefault(); setFinalDest(null); render(); return; }
  const dp = ev.target.closest('button[data-depot]');
  if (dp) { ev.preventDefault(); ui.colDepot = dp.dataset.depot; ui.colPage = 0; render(); return; }
  const cpg = ev.target.closest('button[data-pager="col"]');
  if (cpg && !cpg.disabled) { ev.preventDefault(); ui.colPage = Math.max(0, ui.colPage + Number(cpg.dataset.d)); render(); return; }
  const np = ev.target.closest('button[data-pager="nav"]');
  if (np && !np.disabled) { ev.preventDefault(); ui.navPage = Math.max(0, (ui.navPage || 0) + Number(np.dataset.d)); render(); return; }
  const cp = ev.target.closest('button[data-copy]');
  const ln = ev.target.closest('button[data-link]');
  if ((cp || ln) && !(cp || ln).disabled && window.edbubble && ui.snap) {
    ev.preventDefault();
    const L = ui.snap.state.location;
    const own = (cp || ln).dataset.name;
    const name = own || clean(L.system);
    const address = own ? (ln && ln.dataset.address) : L.systemAddress;
    const done = (text) => { ui.navFeedback = { text, at: Date.now() }; render(); setTimeout(render, 3100); };
    if (cp) window.edbubble.copy(name).then(() => done(`Copiado: ${name}`));
    else window.edbubble.open(ln.dataset.link, name, address).then((ok) => done(ok ? `Abriendo ${ln.textContent} en el navegador` : 'No se pudo abrir'));
    return;
  }
  const rp = ev.target.closest('button[data-pager="route"]');
  if (rp && !rp.disabled) { ev.preventDefault(); ui.routePage = Math.max(0, (ui.routePage || 0) + Number(rp.dataset.d)); render(); return; }
  const bd = ev.target.closest('button[data-binds]');
  if (bd) { ev.preventDefault(); bindsAction(bd.dataset.binds); return; }
  const bp = ev.target.closest('button[data-pager="binds"]');
  if (bp && !bp.disabled) { ev.preventDefault(); ui.bindsPage = Math.max(0, (ui.bindsPage || 0) + Number(bp.dataset.d)); render(); return; }
  if (forgeClick(ev)) return;
  const sc = ev.target.closest('button[data-setcat]'); // Ajustes: cambiar de categoría (vacía la búsqueda)
  if (sc) { ev.preventDefault(); ui.setCat = sc.dataset.setcat; ui.setQ = ''; render(); const pane = $('set-pane'); if (pane) pane.scrollTop = 0; return; }
  const ovPre = ev.target.closest('button[data-ovpreset]'); // esquinas: fijan x e y de golpe
  if (ovPre) { ev.preventDefault(); const [g, x, y] = ovPre.dataset.ovpreset.split(':'); setPref(`${g}.x`, Number(x)); setPref(`${g}.y`, Number(y)); ovlPreview(g); return; }
  const ovPos = ev.target.closest('[data-ovlpos]'); // pulsar en la pantalla en miniatura: el overlay va ahí
  if (ovPos) { ev.preventDefault(); const r = ovPos.getBoundingClientRect(); const rw = Number(ovPos.dataset.rw); const rh = Number(ovPos.dataset.rh); const cl = (v) => Math.round(Math.min(100, Math.max(0, v)) * 1);
    const px = (ev.clientX - r.left) / r.width; const py = (ev.clientY - r.top) / r.height; const g = ovPos.dataset.ovlpos;
    setPref(`${g}.x`, cl(((px - rw / 2) / (1 - rw)) * 100)); setPref(`${g}.y`, cl(((py - rh / 2) / (1 - rh)) * 100)); ovlPreview(g); return; }
  const goSet = ev.target.closest('button[data-gosettings]'); // atajo desde una página a los ajustes de su overlay
  if (goSet) { ev.preventDefault(); ui.setCat = goSet.dataset.gosettings === 'radarOverlay' ? 'overlayradar' : 'overlay'; ui.setQ = ''; goSection('ajustes'); render(); return; }
  if (ev.target.closest('button[data-ovltest-brujula]')) { ev.preventDefault(); window.edbubble.overlayTestBrujula(); return; }
  if (ev.target.closest('button[data-ovltest-val]')) { ev.preventDefault(); window.edbubble.overlayTestVal(); return; }
  if (ev.target.closest('button[data-ovltest-sys]')) { ev.preventDefault(); window.edbubble.overlayTestSys(); return; }
  if (ev.target.closest('button[data-ovltest-rare]')) { ev.preventDefault(); window.edbubble.overlayTestRare(); return; }
  if (ev.target.closest('button[data-ovltest-exo]')) { ev.preventDefault(); window.edbubble.overlayTestExo(); return; }
  if (ev.target.closest('button[data-ovltest-radar]')) { ev.preventDefault(); window.edbubble.overlayTestRadar(); return; }
  if (ev.target.closest('button[data-ovltest]')) { ev.preventDefault(); window.edbubble.overlayTest(); return; }
  const sw = ev.target.closest('button[data-set]');
  if (sw && !sw.disabled) {
    ev.preventDefault();
    const key = sw.dataset.set;
    if (sw.dataset.val !== undefined) setPref(key, /^(overlay|radarOverlay|brujulaOverlay|exoOverlay|rareOverlay|sysOverlay|valOverlay)\.(scale|opacity|range)$/.test(key) ? Number(sw.dataset.val) : sw.dataset.val);
    else { const [g, k] = key.split('.'); setPref(key, key === 'onlyActive' ? ui.prefs.onlyActive === false : !(k ? ui.prefs[g][k] : ui.prefs[key])); }
    if (/^(overlay|radarOverlay|brujulaOverlay|exoOverlay|rareOverlay|sysOverlay|valOverlay)\.(frame|bg|scale|opacity|fit|w|h)$/.test(key)) ovlPreview(key.split('.')[0]);
    return;
  }
  const dm = ev.target.closest('button[data-display]');
  if (dm && !dm.disabled) { ev.preventDefault(); window.edbubble.moveToDisplay(Number(dm.dataset.display)).then((d) => { ui.displays = d; render(); }); return; }
  if (ev.target.closest('button[data-opendata]')) { ev.preventDefault(); window.edbubble.openData(); return; }
  const wu = ev.target.closest('button[data-webqrurl]');
  if (wu) { ev.preventDefault(); window.edbubble.webQrUrl(wu.dataset.webqrurl).then((w) => { ui.web = w; ui.webQr = true; render(); }); return; }
  const wq = ev.target.closest('[data-webqr]');
  if (wq) { ev.preventDefault(); ui.webQr = wq.dataset.webqr === '1'; render(); return; }
  if (ev.target.closest('button[data-webpin]')) { ev.preventDefault(); window.edbubble.webNewPin().then((w) => { ui.web = w; render(); }); return; }
  const oc = ev.target.closest('button[data-obscopy]');
  if (oc) { ev.preventDefault(); const o = ui.obs && ui.obs.overlays.find((x) => x.id === oc.dataset.obscopy); if (o) window.edbubble.copy(o.url).then(() => { ui.obsCopied = o.id; render(); setTimeout(() => { if (ui.obsCopied === o.id) { ui.obsCopied = null; render(); } }, 2500); }); return; }
  const oo = ev.target.closest('button[data-obsopen]');
  if (oo) { ev.preventDefault(); window.edbubble.obsOpen(oo.dataset.obsopen); return; }
  const ok = ev.target.closest('button[data-obsnewkey]');
  if (ok) {
    ev.preventDefault();
    if (ok.dataset.obsnewkey === 'yes') { ui.obsKeyAsk = false; window.edbubble.obsNewKey().then((o) => { ui.obs = o; render(); }); return; }
    ui.obsKeyAsk = ok.dataset.obsnewkey === 'ask'; render(); return;
  }
  if (ev.target.closest('button[data-webpc]')) { ev.preventDefault(); window.edbubble.webChangePc(); return; }
  if (ev.target.closest('button[data-webforget]')) { ev.preventDefault(); window.edbubble.webForget(); return; }
  const logPg = ev.target.closest('button[data-logpg]');
  if (logPg && !logPg.disabled) { ev.preventDefault(); ui.logPage = Math.max(0, (ui.logPage || 0) + Number(logPg.dataset.logpg)); render(); return; }
  const pg = ev.target.closest('button[data-ctlpage]');
  if (pg && !pg.disabled) { ev.preventDefault(); ui.ctlPage = Math.max(0, (ui.ctlPage || 0) + Number(pg.dataset.ctlpage)); render(); }
});
window.addEventListener('resize', () => { fit(); ui.fit = {}; render(); });
setInterval(() => { if (window.edbubble.pageSet) window.edbubble.pageSet(ui.section); }, 1000); // los overlays de plantas miran en qué página estás
setInterval(() => { $('hdr-clock').textContent = `${new Date().toISOString().slice(11, 16)} UTC`; }, 1000);

fit();
renderRail(null);
if (window.edbubble) {
  window.edbubble.onUpdate((snap) => { ui.snap = snap; render(); });
  if (window.edbubble.onPrefsChanged) window.edbubble.onPrefsChanged(async () => { try { const p = await window.edbubble.settings(); if (p) { ui.prefs = p; render(); } } catch (e) { /* sigue con los de antes */ } }); // el alcance del radar cambiado con las teclas del overlay
  if (window.edbubble.onRare) window.edbubble.onRare((list) => { if ((list || []).some((a) => a.sound && a.app !== false)) rareBeep(); }); // alarma de planetas raros: sonido en la ventana principal
  // Ajustes: mensajes por minuto y MB recibidos de EDDN
  if (window.edbubble.eddnStatus) setInterval(() => { if (ui.section === 'ajustes') window.edbubble.eddnStatus().then((st) => { ui.eddnSt = st; render(); }); }, 5000);
  window.edbubble.onControls((c) => { ui.controls = c; render(); });
  window.edbubble.onFuelStops((x) => { ui.fuelStops = x || {}; render(); });
  if (window.edbubble.onWeb) window.edbubble.onWeb((w) => { ui.web = w; if (ui.section === 'ajustes') { render(); if (ui.setCat === 'obs') loadObsInfo(); } });
  if (window.edbubble.bodies) window.edbubble.bodies().then((b) => { ui.bodyInfo = { ...(b || {}), ...ui.bodyInfo }; render(); });
  if (window.edbubble.skull) window.edbubble.skull().then((k) => { ui.skull = k; render(); });
  if (window.edbubble.onSkull) window.edbubble.onSkull((k) => { ui.skull = k; render(); });
  // destino final compartido con la ventana del PC y las tablets (se guarda en el proceso principal)
  if (window.edbubble.extOk) window.edbubble.extOk().then((v) => { if (v != null) { ui.extOk = v; render(); } });
  if (window.edbubble.onExtOk) window.edbubble.onExtOk((v) => { ui.extOk = v; render(); });
  if (window.edbubble.finalDest) window.edbubble.finalDest().then((f) => { if (f) { ui.finalDest = f; render(); } });
  if (window.edbubble.onFinalDest) window.edbubble.onFinalDest((f) => { ui.finalDest = f || null; render(); });
  if (window.edbubble.here) window.edbubble.here().then((h) => { if (h) { ui.here = h; render(); } });
  if (window.edbubble.onHere) window.edbubble.onHere((h) => { ui.here = h; ui.herePage = 0; ui.hereKinds = []; ui.hereLarge = false; render(); });
  if (window.edbubble.onBody) window.edbubble.onBody((b) => { if (b && b.body) { ui.bodyInfo[b.body] = b; render(); } });
  window.edbubble.onPlotStatus((p) => {
    ui.plot = { ...p, at: Date.now() };
    if (!p.running && p.ok && !(ui.snap && ui.snap.view && ui.snap.view.neutron)) ui.navTab = 'route'; // ver la ruta recién trazada (con una ruta de Spansh activa, te quedas en ella)
    render();
    if (!p.running) setTimeout(render, 8100);
  });
  window.edbubble.controls().then((c) => { ui.controls = c; render(); });
  if (window.edbubble.info) window.edbubble.info().then((i) => { ui.info = i; render(); }); // la versión y la carpeta del diario también las usa la Puesta a punto
  if (window.edbubble.webInfo) window.edbubble.webInfo().then((w) => { if (w) ui.web = w; render(); });
  if (window.edbubble.settings) window.edbubble.settings().then((p) => {
    if (!p) return;
    ui.prefs = p; ui.autoJump = p.autoJump; ui.prefsLoaded = true; applySkin();
    if (p.startSection === 'ultima' && BUILT.has(p.lastSection)) { ui.section = p.lastSection; if (p.lastSection === 'ajustes') loadSettingsInfo(); }
    render();
  });
  window.edbubble.snapshot().then((snap) => { if (snap && !ui.snap) { ui.snap = snap; render(); } });
}

/* ---------- Overlays: controles deslizantes y vista previa ---------- */
let ovlPreviewT = null;
/** Enseña el overlay 15 s con datos de ejemplo después de cambiar su marco / posición / tamaño / opacidad. */
function ovlPreview(group) {
  clearTimeout(ovlPreviewT);
  ovlPreviewT = setTimeout(() => { const api = window.edbubble; if (group === 'radarOverlay') api.overlayTestRadar(); else if (group === 'brujulaOverlay') api.overlayTestBrujula(); else if (group === 'exoOverlay') api.overlayTestExo(); else if (group === 'rareOverlay') api.overlayTestRare(); else if (group === 'sysOverlay') api.overlayTestSys(); else if (group === 'valOverlay') api.overlayTestVal(); else api.overlayTest(); }, 250);
}
document.addEventListener('input', (ev) => { const r = ev.target.closest && ev.target.closest('input[data-ovrange]'); if (!r) return; const v = document.querySelector(`[data-ovval="${r.dataset.ovrange}"]`); if (v) v.textContent = r.dataset.ovpx ? (Number(r.value) < 150 ? 'Auto' : `${r.value} px`) : `${r.value} %`; });
document.addEventListener('change', (ev) => { const r = ev.target.closest && ev.target.closest('input[data-ovrange]'); if (!r) return; setPref(r.dataset.ovrange, r.dataset.ovpx && Number(r.value) < 150 ? 0 : Number(r.value)); ovlPreview(r.dataset.ovrange.split('.')[0]); });
