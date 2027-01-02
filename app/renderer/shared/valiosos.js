'use strict';

/* Planetas valiosos: qué cuerpos del sistema actual superan el valor mínimo que escribe el comandante (ajuste «valMin», en CR al cartografiar).
 * Lo usan la página Navegación › Exploración y el overlay de planetas valiosos. Sale de view.exploration, que ya mezcla lo que dice Spansh
 * con lo que escaneas tú, así que la lista crece sola con el FSS. Un cuerpo «hecho» es uno que ya has cartografiado. */

const VAL_DEFAULT = 500000;

/** Valor mínimo del filtro (número de CR; 0 = todos los planetas). */
function valMin(prefs) {
  const n = Number(prefs && prefs.valMin);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : VAL_DEFAULT;
}

/** { min, list: [{ id, name, cls, distLs, value, terra, landable, mapped, scanned }], done, left, leftValue, waiting } */
function valTargets(X, min) {
  const bodies = (X && X.bodies) || [];
  const list = bodies.filter((b) => b.kind === 'planet' && (b.valueMapped || 0) >= min && min >= 0)
    .map((b) => ({ id: b.id, name: b.name, cls: b.cls || null, distLs: b.distLs ?? null, value: b.valueMapped || 0, terra: !!b.terra, landable: !!b.landable, mapped: !!b.mapped, scanned: !!b.scanned }));
  const left = list.filter((b) => !b.mapped);
  const sys = (X && X.system) || {};
  return {
    min, list, done: list.length - left.length, left: left.length, leftValue: left.reduce((n, b) => n + b.value, 0),
    // sin datos de Spansh y sin haber terminado de escanear: avisa de que hay que hacer el FSS
    waiting: !!X && X.spansh !== 'ok' && !sys.allFound,
    honked: !!sys.honked, system: sys.name || null,
  };
}

/** 1,4 M · 901 k (sin «CR»: cabe en una columna estrecha). */
function valShort(n) {
  const v = Number(n) || 0;
  if (v >= 1e6) return `${(v / 1e6).toLocaleString((typeof numLoc === 'function' ? numLoc() : 'es-ES'), { maximumFractionDigits: 1 })} M`;
  return `${Math.round(v / 1e3).toLocaleString((typeof numLoc === 'function' ? numLoc() : 'es-ES'))} k`;
}

if (typeof module !== 'undefined') module.exports = { valMin, valTargets, valShort, VAL_DEFAULT };
