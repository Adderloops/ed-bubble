'use strict';

/**
 * Forma libre de los overlays: ancho y alto propios (w / h) y «Ajustar al texto» (fit). Carga overlay-sistema.html en Chromium real con
 * un nombre de planeta larguísimo y comprueba que (1) sin fit el texto se corta, (2) con w / h la caja mide justo eso, (3) con fit no queda nada cortado.
 * Ejecutar: node app/test/overlay-forma.js   (sin playwright se salta, salvo CI)
 */
const path = require('path');
const { pathToFileURL } = require('url');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  if (process.env.CI) { console.log('FALLA  overlay-forma: falta playwright'); process.exit(1); }
  console.log('overlay-forma: se salta (falta playwright)'); process.exit(0);
}
const g = (key, name, lo, hi) => ({ key, name, lo, hi, bars: 1, done: false, species: null, variant: null, confirmed: false, fresh: false });
const SYS = { system: 'Swoiphs VF-O D13-4 con un nombre larguísimo de sistema', signals: 3, lo: 153250000, hi: 158680000, totalBodies: 33, allDone: false, bodies: [
  { id: 1, name: 'Swoiphs 6 A', short: '6 A con nombre largo', signals: 2, lo: 22110000, hi: 23200000, doneN: 0, allDone: false, fresh: false, genera: [g('Fungoids', 'Fungoida', 1600000, 3300000), g('Stratum', 'Stratum', 1360000, 2450000)] }] };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
  await page.addInitScript(() => { window.edbubble = new Proxy({ onUpdate() {}, onOverlayPrefs() {} }, { get: (t, k) => (k in t ? t[k] : () => Promise.resolve(null)) }); });
  const problems = [];
  const run = async (shape) => {
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'renderer', 'overlay-sistema.html')).href);
    return page.evaluate(([SYS, shape]) => {
      ui.prefs = { sysOverlay: { frame: false, bg: false, ...shape } };
      ui.snap = { state: { status: { bodyName: null, flags: {} }, destination: {}, location: { systemAddress: 1 } }, view: { sysplantas: SYS, exobio: { bodyName: null, pos: null } } };
      drawOverlay();
      const el = document.getElementById('ovl'); const R = el.getBoundingClientRect();
      const cut = [...el.querySelectorAll('*'), el].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0).length;
      return { w: Math.round(R.width), h: Math.round(R.height), cut };
    }, [SYS, shape]);
  };
  const base = await run({});
  const wide = await run({ w: 700 }); const tall = await run({ h: 600 }); const fit = await run({ fit: true });
  if (base.cut < 1) problems.push('el caso de prueba debería tener texto cortado sin fit');
  if (wide.w !== 700) problems.push(`w=700 → ancho ${wide.w}`);
  if (tall.h < 600 || tall.w !== base.w) problems.push(`h=600 → ${tall.w}x${tall.h}`);
  if (fit.cut !== 0 || fit.w <= base.w) problems.push(`fit: cortes ${fit.cut}, ancho ${fit.w} (antes ${base.w})`);
  await browser.close();
  if (problems.length) { console.log('FALLA  overlay-forma:\n  ' + problems.join('\n  ')); process.exit(1); }
  console.log(`OK  overlay-forma: ancho/alto propios y «Ajustar al texto» (${base.w} → ${fit.w} px, sin cortes)`);
})();
