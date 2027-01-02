'use strict';

/**
 * Desbordes del overlay «Plantas del sistema» (ventana aparte, no pasa por overflow-ui.js): lo carga en Chromium real con datos simulados
 * y comprueba que nada se sale por los lados de su caja, en la vista del espacio (todos), de superficie (uno desplegado + filas compactas)
 * y de órbita/seleccionado (solo un planeta). Caso de Adder (2026-12-30): «22,11 M – 23,2…» cortado en las filas compactas.
 * Ejecutar: node app/test/overflow-overlay-sistema.js   (sin playwright se salta, salvo CI)
 */
const path = require('path');
const { pathToFileURL } = require('url');

let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  if (process.env.CI) { console.log('FALLA  overflow-overlay-sistema: falta playwright'); process.exit(1); }
  console.log('overflow-overlay-sistema: se salta (falta playwright)'); process.exit(0);
}

const g = (key, name, lo, hi, bars, extra) => ({ key, name, lo, hi, bars, done: false, species: null, variant: null, confirmed: false, fresh: false, ...extra });
const body = (id, short, genera, extra) => ({ id, name: `Swoiphs VF-O D13-4 ${short}`, short, signals: genera.length, lo: 22110000, hi: 23200000, doneN: 0, allDone: false, fresh: false, genera, ...extra });
const GEN = () => [g('Fungoids', 'Fungoida', 1600000, 3300000, 1), g('Stratum', 'Stratum', 1360000, 2450000, 2), g('Tussocks', 'Tussock', 1200000, 5800000, 1, { fresh: true }), g('Bacterial', 'Bacterium', 1700000, 7800000, 2), g('Brancae', 'Brain Trees', 3400000, 3400000, 2), g('Conchas', 'Concha', 2350000, 2350000, 1)];
const SYS = { system: 'Swoiphs VF-O D13-4', signals: 31, lo: 153250000, hi: 158680000, totalBodies: 33, allDone: false, bodies: [
  body(1, '6 A', GEN(), { fresh: true }), body(2, '6 B', GEN(), { fresh: true }), body(3, '6 C', GEN()), body(4, '6 D', GEN()), body(5, '6 G', GEN(), { fresh: true }), body(6, '6 E', GEN(), { lo: 18000000, hi: 18000000 }), body(7, '6 F', GEN(), { lo: 15550000, hi: 15550000 })] };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 700, height: 1100 } });
  await page.addInitScript(() => { window.edbubble = new Proxy({ onUpdate() {}, onOverlayPrefs() {} }, { get: (t, k) => (k in t ? t[k] : () => Promise.resolve(null)) }); });
  const problems = [];
  const scene = async (name, E, flags, status, dest, left) => {
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'renderer', 'overlay-sistema.html')).href);
    await page.evaluate(([SYS, E, flags, status, dest, left]) => {
      ui.snap = { state: { status: { ...status, flags }, destination: dest || {}, leftBody: left || null, location: { systemAddress: 1 } }, view: { sysplantas: SYS, exobio: E } };
      drawOverlay();
    }, [SYS, E, flags, status, dest, left]);
    const res = await page.evaluate(() => {
      const el = document.getElementById('ovl'); const out = []; const R = el.getBoundingClientRect();
      for (const e of el.querySelectorAll('*')) {
        const r = e.getBoundingClientRect(); if (!r.width) continue;
        if (r.right > R.right + 1 || r.left < R.left - 1) out.push(`se sale del overlay: ${e.tagName}.${e.className} «${(e.textContent || '').slice(0, 30)}»`);
        const cs = getComputedStyle(e);
        if (/(hidden|clip)/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1 && e.textContent.trim() && !/sy-n/.test(e.className)) out.push(`recortado: ${e.tagName}.${e.className} «${(e.textContent || '').slice(0, 30)}»`);
        if (e.scrollWidth > e.clientWidth + 1 && /sy-r|sy-h|sy-f/.test(e.className)) out.push(`contenido más ancho que su fila: ${e.className}`);
      }
      return { out, rows: el.querySelectorAll('.sy-r').length, cards: el.querySelectorAll('.sy-c:not(.sy-r)').length, head: (el.querySelector('.o-h') || {}).textContent };
    });
    if (process.env.OVERFLOW_ALLSHOTS) await page.screenshot({ path: path.join(process.env.OVERFLOW_ALLSHOTS, `sistema-${name}.png`) }).catch(() => {});
    for (const m of res.out) problems.push(`${name}: ${m}`);
    return res;
  };
  const near = { bodyName: null };
  const sp = { bodyName: 'x', latitude: 10, longitude: 10 };
  // 1. espacio, sin nada seleccionado: todos desplegados
  const a = await scene('espacio', { bodyName: null, pos: null }, {}, { bodyName: null });
  if (a.rows !== 0) problems.push(`espacio: esperaba todos desplegados y hay ${a.rows} filas compactas`);
  // 2. órbita con lat/long (Status las trae): solo el planeta orbitado
  const b = await scene('orbita', { bodyName: 'Swoiphs VF-O D13-4 6 A', pos: { lat: 1, lon: 1 } }, { hasLatLong: true }, { bodyName: 'Swoiphs VF-O D13-4 6 A' });
  if (!/6 A/.test(b.head || '') || b.rows !== 0) problems.push(`órbita: debería mostrar solo 6 A (cabecera «${b.head}», filas ${b.rows})`);
  // 3. superficie a pie: uno desplegado y el resto compactos
  const c = await scene('superficie', { bodyName: 'Swoiphs VF-O D13-4 6 A', pos: { lat: 1, lon: 1 } }, { isOnFoot: true, hasLatLong: true }, { bodyName: 'Swoiphs VF-O D13-4 6 A' });
  if (c.rows < 5) problems.push(`superficie: esperaba filas compactas y hay ${c.rows}`);
  // 3b. Nomad volando (caso real 2027-01-02: InSRV + HasLatLong, altitud 2152 m, BodyName): cuenta como órbita, solo ese planeta
  const nv = await scene('nomad-vuelo', { bodyName: 'Swoiphs VF-O D13-4 6 A', pos: { lat: 40, lon: -86 } }, { isInSRV: true, hasLatLong: true }, { bodyName: 'Swoiphs VF-O D13-4 6 A', altitude: 2152 });
  if (!/6 A/.test(nv.head || '') || nv.rows !== 0) problems.push(`nomad-vuelo: debería mostrar solo 6 A (cabecera «${nv.head}», filas ${nv.rows})`);
  // 3c. SRV/Nomad en el suelo: superficie (uno desplegado y el resto compactos)
  const ns = await scene('srv-suelo', { bodyName: 'Swoiphs VF-O D13-4 6 A', pos: { lat: 40, lon: -86 } }, { isInSRV: true, hasLatLong: true }, { bodyName: 'Swoiphs VF-O D13-4 6 A', altitude: 3 });
  if (ns.rows < 5) problems.push(`srv-suelo: esperaba filas compactas y hay ${ns.rows}`);
  // 4. destino fijado (aunque se desfije en el juego, Status.json puede seguir con él): NO cambia el overlay, salen todos
  const sel = await scene('seleccionado', { bodyName: null, pos: null }, {}, { bodyName: null }, { name: '6 B', body: 2, system: 1 });
  if (sel.cards < 5) problems.push('seleccionado: el destino fijado no debe centrar el overlay, deben salir todos');
  const d = await scene('desmarcado', { bodyName: null, pos: null }, {}, { bodyName: null }, { name: null, body: null, system: null });
  if (d.cards < 5) problems.push('desmarcado: debería volver a mostrar todos los planetas');
  // al salir de la órbita (LeaveBody) vuelven todos aunque BodyName tarde en limpiarse
  const e = await scene('dejado', { bodyName: null, pos: null }, {}, { bodyName: 'Swoiphs VF-O D13-4 6 B' }, {}, { id: 2, name: 'Swoiphs VF-O D13-4 6 B' });
  if (e.cards < 5) problems.push('dejado: al salir del planeta deberían volver todos');
  await browser.close();
  if (problems.length) { console.log('FALLA  overflow-overlay-sistema:\n  ' + [...new Set(problems)].join('\n  ')); process.exit(1); }
  console.log('OK  overflow-overlay-sistema: espacio, órbita, superficie, destino fijado, desmarcado y dejado sin desbordes');
})();
