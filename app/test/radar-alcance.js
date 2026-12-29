'use strict';
/* Alcance automático del radar de muestreo (bioMinimap): carga el screens/exobiologia.js real y mide la escala con datos simulados. */
const fs = require('fs'); const vm = require('vm'); const assert = require('assert'); const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'screens', 'exobiologia.js'), 'utf8').replace('ALCANCE ${fmtM(far)}', 'ALCANCE ${far}');
const ctx = {};
const g = new Proxy(ctx, { has: () => true, get: (t, k) => (k in t ? t[k] : k in globalThis ? globalThis[k] : k === Symbol.unscopables ? undefined : k === 'fmtM' ? (m) => `${Math.round(m)}m` : k === 'phase' ? () => '0s' : () => '<g/>'), set: (t, k, v) => { t[k] = v; return true; } });
const bioMinimap = vm.runInContext(`(function(){${src}\n;return bioMinimap})()`, vm.createContext(g));
const R = 1000000; const m = (d) => (d / R) * 180 / Math.PI;
const mk = (tg) => ({ status: { bodyName: 'B 3' }, surfaceTarget: tg });
const E = (dists, range = 500) => ({ radius: R, pos: { lat: 0, lon: 0, heading: 0 }, scans: [], current: { genusKey: 'a', range, genus: 'Stratum', species: 'x' }, species: [{ genusKey: 'a', range, done: false, points: dists.map((d) => ({ lat: m(d), lon: 0, dist: d })) }] });
const alc = (s, e) => { const h = bioMinimap(s, e, 340, 340, true); return { far: Number(/ALCANCE (\d+)/.exec(h)[1]), html: h }; };
const mark = (d) => ({ name: 'Stratum Tectonicas', lat: m(d), lon: 0, body: 'B 3' });
let fails = 0; const t = (n, f) => { try { f(); console.log(`  OK  ${n}`); } catch (e) { fails++; console.log(`  FALLA  ${n}\n        ${e.message}`); } };

t('radar: caso de la captura (marcada a 2,89 km y dos muestras a 224 km) -> alcance 5 km', () => {
  const r = alc(mk(mark(2890)), E([224000, 225000]));
  assert.strictEqual(r.far, 5000);
  assert.ok(r.html.includes('M0,-6 L5,4'), 'las muestras lejanas salen como punta en el borde');
});
t('radar: al acercarte a la planta marcada el alcance baja y nunca sube', () => {
  let prev = Infinity; const seen = [];
  for (const d of [224000, 30000, 8000, 2890, 1200, 600, 300, 100, 30]) {
    const { far } = alc(mk(mark(d)), E([224000, 225000])); seen.push(far);
    assert.ok(far <= prev, `en ${d} m sube de ${prev} a ${far}`); prev = far;
  }
  assert.strictEqual(seen[3], 5000); assert.strictEqual(seen[seen.length - 1], 250);
  for (const [i, d] of [224000, 30000, 8000, 2890, 1200, 600, 300, 100, 30].entries()) assert.ok(seen[i] <= Math.max(250, d * 1.25 * 2.5), `en ${d} m el alcance ${seen[i]} sobra`);
});
t('radar: sin marca se ajusta a la muestra más cercana', () => assert.strictEqual(alc(mk(null), E([3000, 224000])).far, 5000));
t('radar: con el círculo de distancia mínima cerca, se ve entero', () => assert.ok(alc(mk(null), E([200], 500)).far >= 800));
t('radar: con alcance de 250 km los anillos salen repartidos (50 y 100 km), no amontonados en el centro', () => {
  const h = bioMinimap(mk(mark(100000)), E([100000]), 340, 340, true);
  const rings = (h.match(/stroke-dasharray="2 5"/g) || []).length;
  assert.ok(rings >= 2 && rings <= 5, `anillos: ${rings}`);
});
console.log(fails ? `${fails} fallan` : 'radar-alcance OK'); process.exit(fails ? 1 : 0);
