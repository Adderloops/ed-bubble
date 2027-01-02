'use strict';

/* Overlay «Plantas del sistema» (ventana aparte de app/overlay.js, ajustes «sysOverlay»): los cuerpos del sistema con señales biológicas, cada uno con
 * sus géneros y el valor de cada uno (mínimo – máximo mientras no se sepa la especie). Los datos salen de core/sysplantas.js (view.sysplantas) y se
 * actualizan solos con el FSS, el DSS y los escaneos. Sale mientras haya plantas en el sistema; se quita desde Ajustes. */

const SYS_MAX = 7; // cuerpos que caben sin tapar media pantalla; el resto, «+ N más»
function sysExample() {
  const g = (key, name, lo, hi, bars, extra) => ({ key, name, lo, hi, bars, done: false, species: null, variant: null, confirmed: false, fresh: false, ...extra });
  return { system: 'Sistema de ejemplo', signals: 9, lo: 38900000, hi: 58500000, totalBodies: 9, allDone: false, bodies: [
    { id: 1, short: 'C 5', signals: 5, lo: 4500000, hi: 16900000, doneN: 0, allDone: false, fresh: false, genera: [g('Tussocks', 'Tussock', 1200000, 5800000, 1), g('Bacterial', 'Bacterium', 1700000, 7800000, 2), g('Fungoids', 'Fungoida', 1600000, 3300000, 1)] },
    { id: 2, short: '5', signals: 2, lo: 20700000, hi: 20700000, doneN: 2, allDone: true, fresh: false, genera: [g('Bacterial', 'Bacterium', 1690000, 1690000, 1, { done: true, confirmed: true, species: 'Bacterium Cerbrus', variant: 'Lime' }), g('Stratum', 'Stratum', 19010000, 19010000, 4, { done: true, confirmed: true, species: 'Stratum Tectonicas', variant: 'Emerald' })] },
    { id: 3, short: 'AB 4', signals: 1, lo: 10500000, hi: 19000000, doneN: 0, allDone: false, fresh: true, genera: [g('Stratum', 'Stratum', 10500000, 19000000, 4, { confirmed: true, fresh: true })] },
    { id: 4, short: 'C 3 a', signals: 1, lo: 3400000, hi: 3400000, doneN: 0, allDone: false, fresh: false, genera: [g('Brancae', 'Brain Trees', 3400000, 3400000, 2, { confirmed: true, species: 'Roseum Brain Tree' })] }] };
}

const sysBody = (b) => bioBodyCard(b, null);

function drawOverlay() {
  i18nSync();
  const el = document.getElementById('ovl');
  const o = (ui.prefs && ui.prefs.sysOverlay) || {};
  applySkin();
  el.classList.toggle('nofr', o.frame === false);
  el.classList.toggle('nobg', o.bg === false);
  ovShape.apply(el, o);
  document.body.style.opacity = String(Math.min(100, Math.max(30, Number(o.opacity) || 90)) / 100);
  let S = ui.snap && ui.snap.view && ui.snap.view.sysplantas;
  if ((!S || !S.bodies.length) && Date.now() < (ui.ovlTestUntil || 0)) S = sysExample(); // datos de ejemplo para «Probar overlay»
  const lk = S && S.lookup; // consulta de señales: 'pending' (aún no), 'partial' (Spansh no respondió: solo el diario) o 'ok'
  const none = !!S && !S.bodies.length && S.address != null && (lk === 'ok' || lk === 'partial' || lk === 'pending'); // siempre dice algo al llegar a un sistema
  const why = !S ? 'sin datos' : none ? `sin plantas que enseñar (${lk})` : !S.bodies.length ? 'sin sistema' : 'visible';
  if (why !== ui.ovlWhy) { ui.ovlWhy = why; if (window.edbubble.log) window.edbubble.log(`[overlay-sistema] ${why}`); }
  if (none) {
    const M = { ok: ['SIN SEÑALES', 'No hay señales biológicas conocidas en este sistema.', 'Si exploras y aparece alguna, se mostrará aquí.', ''],
      pending: ['CONSULTANDO', 'Consultando señales biológicas…', 'Buscando datos de este sistema.', ' wait'],
      partial: ['SIN CONFIRMAR', 'No se han podido consultar los datos.', 'Solo se ve lo que escanees tú: puede haber plantas que aún no aparecen.', ' warn'] }[lk];
    el.innerHTML = `<div class="sy-t"><span class="o-h" style="font-size:19px;white-space:nowrap">Plantas en el sistema</span><span class="eb" style="font-size:10px;color:var(--cyan)">${M[0]}</span></div>
      <div class="o-s">${esc(S.system || '')}</div>
      <div class="sy-e${M[3]}"><b>${M[1]}</b><i>${M[2]}</i></div>`;
    el.hidden = false; i18nDom(el); (ovShape.fit(el), reportSize(el.offsetWidth, el.offsetHeight)); return;
  }
  if (why !== 'visible') { el.hidden = true; el.innerHTML = ''; reportSize(0, 0); return; }
  const E = ui.snap && ui.snap.view && ui.snap.view.exobio;
  const st = ui.snap && ui.snap.state;
  const fl = (ui.snap && ui.snap.state && ui.snap.state.status && ui.snap.state.status.flags) || {};
  // Status.json trae latitud/longitud también en órbita: en superficie solo cuenta a pie, en SRV o aterrizado
  const onSurface = !!(E && E.bodyName && E.pos && (fl.isOnFoot || fl.isInSRV || fl.isLanded));
  const cur = (onSurface && S.bodies.find((b) => b.name === E.bodyName)) || null; // el planeta donde estás: desplegado; los demás, en una línea
  // En órbita (o con un planeta seleccionado al salir de ella) el overlay habla solo de ese planeta; en el espacio, de todos
  const orbitName = st && st.status && st.status.bodyName;
  const d = (st && st.destination) || {};
  const selected = !orbitName && d.name && d.body != null && d.system != null && st.location && d.system === st.location.systemAddress ? S.bodies.find((b) => b.id === d.body) : null;
  const left = st && st.leftBody; // el planeta que acabas de dejar no manda aunque siga fijado como destino
  const focus0 = !cur && ((orbitName && S.bodies.find((b) => b.name === orbitName)) || selected) || null;
  const focus = focus0 && left && ((left.id != null && focus0.id === left.id) || (left.name && focus0.name === left.name)) ? null : focus0;
  const focusWhy = focus ? (orbitName ? 'EN ÓRBITA' : 'SELECCIONADO') : '';
  const others = focus ? S.bodies.filter((b) => b !== focus) : [];
  const shown = S.bodies.slice(0, SYS_MAX);
  const more = S.bodies.length - shown.length;
  const found = S.totalBodies != null ? t('{a} de {b} cuerpos', { a: S.bodies.length, b: S.totalBodies }) : tn(S.bodies.length, '{n} cuerpo', '{n} cuerpos');
  if (focus) {
    el.innerHTML = `<div class="sy-t"><span class="o-h" style="font-size:19px;white-space:nowrap">${esc(t('Planeta {s}', { s: focus.short }))}</span><span class="eb" style="font-size:10px;color:var(--cyan)">${focusWhy}</span></div>
      <div class="o-s">${esc(S.system || '')} · ${tn(focus.signals, '{n} señal biológica', '{n} señales biológicas')}</div>
      ${bioSampling(E && E.current, focus)}
      ${bioBodyCard(focus, null)}
      <div class="o-f sy-f"><span>Valor del planeta</span><b>${bioRange(focus.lo, focus.hi)}</b></div>
      ${others.length ? `<div class="sy-k">${esc(tn(others.length, 'Otro planeta con plantas: {r}. Sal de aquí o quita la selección para verlos todos.', 'Otros {n} planetas con plantas: {r}. Sal de aquí o quita la selección para verlos todos.').replace('{r}', bioRange(S.lo - focus.lo, S.hi - focus.hi)))}</div>` : ''}`;
  } else {
    el.innerHTML = `<div class="sy-t"><span class="o-h" style="font-size:19px;white-space:nowrap">Plantas en el sistema</span><span class="eb" style="font-size:10px;color:var(--cyan)">${S.allDone ? 'TODO ANALIZADO' : 'EN VIVO'}</span></div>
    <div class="o-s">${esc(S.system || '')} · ${found} · ${tn(S.signals, '{n} señal', '{n} señales')}</div>
    ${bioSampling(E && E.current, cur)}
    ${shown.map((b) => (cur && b !== cur ? bioBodyRow(b) : sysBody(b))).join('')}${more > 0 ? `<div class="o-s" style="text-align:right">+ ${more} más en la app</div>` : ''}
    <div class="o-f sy-f"><span>Total en el sistema</span><b>${bioRange(S.lo, S.hi)}</b></div>
    <div class="sy-k">${esc(t('Barras: <3 M · <7 M · <12 M · más. Violeta ★: nueva en tu códex. Azul ☆: posible, hasta escanear el planeta con el DSS. Un color nuevo de una especie que ya tienes solo se ve al escanearla.'))}</div>`;
  }
  el.hidden = false;
  i18nDom(el); (ovShape.fit(el), reportSize(el.offsetWidth, el.offsetHeight));
}
function render() { drawOverlay(); }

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
  // Esta ventana no recibe los cambios por 'ed:update' (solo la de Materiales): los pide ella, cada segundo, para que el muestreo y lo analizado salgan al momento
  setInterval(async () => { try { const s = await window.edbubble.snapshot(); if (s) { ui.snap = s; drawOverlay(); } } catch (e) { /* lo intenta de nuevo */ } }, 1000);
  if (window.edbubble.onOverlayPrefs) window.edbubble.onOverlayPrefs(loadPrefs);
  drawOverlay();
})();
