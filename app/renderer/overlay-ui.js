'use strict';

/* Overlay de la lista de compra (ventana aparte de app/overlay.js). Pinta la suma de lo que falta en los proyectos de Raven que estás
 * haciendo (los marcados en Colonización › Raven), con la skin elegida en la app. Los datos y las funciones vienen de los mismos
 * módulos que la pantalla de Colonización (shared/estado.js, shared/utilidades.js y screens/raven.js). */

function render() { drawOverlay(); } // raven.js llama a render() cuando llegan datos nuevos

function drawOverlay() {
  i18nSync();
  const el = document.getElementById('ovl');
  const o = (ui.prefs && ui.prefs.overlay) || {};
  applySkin();
  el.classList.toggle('nofr', o.frame === false); // «Marco» desactivado: sin borde ni brillo
  el.classList.toggle('nobg', o.bg === false); // «Fondo» desactivado: sin el panel oscuro
  ovShape.apply(el, o);
  document.body.style.opacity = String(Math.min(100, Math.max(30, Number(o.opacity) || 85)) / 100);
  const c = ui.snap && ui.snap.view && ui.snap.view.col;
  // Solo con el mercado abierto: atracado, mercado abierto desde que atracaste (el mismo criterio con que la app salta a Comercio)
  // y con el menú de servicios de la estación en pantalla; se oculta al volver a la cabina o al despegar.
  const mode = ui.snap && ui.snap.view && ui.snap.view.mode;
  const gui = ui.snap && ui.snap.state && ui.snap.state.status && ui.snap.state.status.guiFocus;
  // Igual que SrvSurvey: el mercado está abierto desde el evento «Market» del diario hasta que Status.json da cualquier otro foco
  // (el proceso principal lo apaga al instante en state.marketOpen, aunque ese otro foco dure un momento al volver al menú)
  const inMarket = !!(ui.snap && ui.snap.state && ui.snap.state.marketOpen && gui === 'StationServices');
  // también atracado en una obra en construcción (en cabina o en su menú), como SrvSurvey
  const atDepot = !!(mode && mode.key === 'docked-depot' && (!gui || gui === 'NoFocus' || gui === 'StationServices'));
  const inMarketOrDepot = inMarket || atDepot;
  const testing = Date.now() < (ui.ovlTestUntil || 0);
  let act = c ? ravenActive() : [];
  let shop = c && act.length ? ravenShop(act, c) : null;
  // Atracado en una obra (como SrvSurvey): lo que pide ESA obra según el juego (ColonisationConstructionDepot), esté o no en Raven
  const here0 = ui.snap && ui.snap.state && ui.snap.state.station;
  const site = atDepot && c ? (c.depots || []).find((d) => here0 && here0.marketId && String(d.marketId) === String(here0.marketId)) || (c.depots || []).find((d) => String(d.marketId) === String(c.current)) : null;
  let siteNote = '';
  if (site) {
    const resources = (site.resources || []).filter((r) => r.remaining > 0).map((r) => ({ key: r.key, name: r.name, remaining: r.remaining, aboard: r.aboard || 0 }));
    const tracked = ravenList().find((p) => p.marketId && String(p.marketId) === String(site.marketId));
    act = [{ buildId: 'site', name: siteName(site.name) || site.name, marketId: site.marketId }];
    shop = { resources, remaining: resources.reduce((a, r) => a + r.remaining, 0), trips: site.trips };
    siteNote = tracked ? '' : 'Obra sin seguir en Raven';
  }
  if (testing && (!shop || !shop.resources.length)) { // lista de ejemplo para «Probar overlay»
    act = [{ buildId: 'ej1', name: 'Proyecto A', marketId: null }, { buildId: 'ej2', name: 'Proyecto B', marketId: null }];
    const mk = (k, n, a, b) => ({ key: k, name: n, remaining: a + b, by: { ej1: a, ej2: b }, aboard: k === 'copper' ? 662 : k === 'steel' ? 96 : 0 });
    const resources = [mk('steel', 'Acero', 3645, 2100), mk('titanium', 'Titanio', 2309, 1650), mk('aluminium', 'Aluminio', 1774, 3200), mk('copper', 'Cobre', 122, 540), mk('water', 'Agua', 31, 420)];
    shop = { resources, remaining: resources.reduce((a, r) => a + r.remaining, 0), trips: 44 };
  }
  const why = !c ? 'sin datos del juego todavía' : atDepot && !site ? 'atracado en una obra, esperando sus datos del juego' : c && ui.raven && ui.raven.ok === false ? `Raven sin datos (${ui.raven.error || 'sin respuesta'}), reintentando` : !act.length ? 'ningún proyecto marcado en las pestañas de Colonización (casilla)' : !shop || !shop.resources.length ? (site ? 'esta obra no pide nada' : 'los proyectos marcados no piden nada') : (o.onlyMarket !== false && !inMarketOrDepot && !testing) ? 'no estás con el mercado abierto ni atracado en una obra' : 'visible';
  if (why !== ui.ovlWhy) { ui.ovlWhy = why; if (window.edbubble.log) window.edbubble.log(`[overlay] ${why}`); }
  if (!shop || !shop.resources.length || (o.onlyMarket !== false && !inMarketOrDepot && !testing)) { el.hidden = true; el.innerHTML = ''; reportSize(0, 0); return; }
  // con el mercado abierto: lo que vende esta estación (Market.json de este atraque) se resalta y el resto se apaga
  const st = ui.snap && ui.snap.state;
  const mk = st && st.market; const here = st && st.station;
  const sold = inMarket && mk && here && mk.marketId && String(mk.marketId) === String(here.marketId) ? new Set((mk.items || []).filter((i) => i.stock > 0 && i.buy > 0).map((i) => i.key)) : null;
  // en el orden en que salen en el mercado del juego (categoría y nombre), para ir comprando de arriba abajo
  shop = { ...shop, resources: ravenMarketOrder(shop.resources, mk) };
  // Material · Faltan (suma de los proyectos marcados) · A bordo; si llevas lo que falta (o más), las dos cifras van del mismo color
  const rows = shop.resources.map((r) => {
    const ok = r.aboard > 0 && r.aboard >= r.remaining;
    const cls = `${ok ? ' ok' : ''}${sold ? (sold.has(r.key) ? ' buy' : ' off') : ''}`;
    return `<div class="o-r${cls}"><span>${sold && sold.has(r.key) ? '<b class="o-m">▶</b>' : ''}${esc(r.name)}</span><span class="t">${nf(r.remaining)}</span><span class="a">${r.aboard ? nf(r.aboard) : '—'}</span></div>`;
  }).join('');
  el.innerHTML = `<div class="o-h ti">Materiales Colonización</div><div class="o-s">${act.map((p) => esc(ravenDisplayName(p))).join(' · ')}</div>${siteNote ? `<div class="o-b">${esc(siteNote)}</div>` : ''}${sold ? `<div class="o-b">${esc(t('▶ Se venden aquí: {a} de {b}', { a: shop.resources.filter((r) => sold.has(r.key)).length, b: shop.resources.length }))}</div>` : ''}
    <div class="o-r h"><span>Mercancía</span><span class="t">Faltan</span><span class="a">A bordo</span></div>${rows}
    <div class="o-f"><span>▶ ${nf(shop.remaining)} t faltan</span>${shop.trips != null ? `<span>▶ ${nf(shop.trips)} viajes</span>` : ''}</div>`;
  el.hidden = false;
  i18nDom(el); (ovShape.fit(el), reportSize(el.offsetWidth, el.offsetHeight));
}

let lastSize = '';
function reportSize(w, h) {
  const k = `${w}x${h}`;
  if (k === lastSize) return;
  lastSize = k;
  if (window.edbubble && window.edbubble.overlaySize) window.edbubble.overlaySize(w, h);
}

async function loadPrefs() { try { const p = await window.edbubble.settings(); if (p) { ui.prefs = p; drawOverlay(); } } catch (e) { /* sigue con los de antes */ } }

if (window.edbubble.onOverlayTest) window.edbubble.onOverlayTest((until) => { ui.ovlTestUntil = until; drawOverlay(); setTimeout(drawOverlay, 15600); });
(async () => {
  try { ui.snap = await window.edbubble.snapshot(); } catch (e) { /* sin datos todavía */ }
  await loadPrefs();
  window.edbubble.onUpdate((snap) => { ui.snap = snap; drawOverlay(); });
  if (window.edbubble.onOverlayPrefs) window.edbubble.onOverlayPrefs(loadPrefs);
  ravenEnsure();
  setInterval(() => { ravenEnsure(); drawOverlay(); }, 30 * 1000);
  // La ventana principal recibe los cambios del juego por 'ed:update', pero esta ventana no: se los pide ella misma cada segundo y medio
  setInterval(async () => { try { const s = await window.edbubble.snapshot(); if (s) { ui.snap = s; drawOverlay(); } } catch (e) { /* lo intenta de nuevo */ } }, 1500);
  drawOverlay();
})();
