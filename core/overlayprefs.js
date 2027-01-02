'use strict';

/**
 * ED BUBBLE · ajustes y colocación de los overlays (ventanas sobre el juego).
 * x / y = posición en la pantalla (0-100 %, 0 = izquierda / arriba), scale = tamaño (25-200 %), w / h = ancho y alto propios en px (0 = automático, sin mantener proporción), fit = ajustar el ancho al texto, frame = con marco (borde y brillo), bg = con fondo (panel oscuro).
 * Sin dependencias de Electron para poder probarlo en app/test/run-tests.js.
 */

/** Ajustes de un overlay a partir de los guardados; los antiguos (esquina «pos» y tamaño «size» s/m/l) se convierten mientras no se haya tocado lo nuevo. */
function normalize(def, saved) {
  const o = { ...def, ...(saved || {}) };
  if (saved && saved.x === undefined && saved.pos) { o.x = saved.pos.endsWith('l') ? 0 : 100; o.y = saved.pos.startsWith('t') ? 0 : 100; }
  if (saved && saved.scale === undefined && saved.size) o.scale = { s: 85, m: 100, l: 125 }[saved.size] || 100;
  delete o.pos; delete o.size;
  return o;
}

/** Valida un cambio de ajuste (clave «overlay.x», «radarOverlay.scale»...); undefined si no vale. */
function clean(key, value) {
  const m = /^(overlay|radarOverlay|brujulaOverlay|exoOverlay|rareOverlay|sysOverlay|valOverlay)\.(\w+)$/.exec(key);
  if (!m) return undefined;
  const sub = m[2];
  if (sub === 'enabled' || sub === 'fit' || sub === 'frame' || sub === 'bg' || (/^(sweep|north)$/.test(sub) && m[1] === 'radarOverlay') || (sub === 'onlyMarket' && m[1] === 'overlay')) return typeof value === 'boolean' ? value : undefined;
  const n = Number(value);
  if (!Number.isFinite(n)) return undefined;
  if (sub === 'x' || sub === 'y') return n >= 0 && n <= 100 ? Math.round(n) : undefined;
  if (sub === 'range') return m[1] === 'radarOverlay' && [0, 2000, 5000, 10000].includes(n) ? n : undefined; // alcance del radar de minería (0 = auto)
  if (sub === 'w') return n === 0 || (n >= 150 && n <= 1200) ? Math.round(n) : undefined; // ancho propio en px (0 = el de siempre)
  if (sub === 'h') return n === 0 || (n >= 60 && n <= 1200) ? Math.round(n) : undefined; // alto mínimo propio en px (0 = el que pida el contenido)
  if (sub === 'scale') return n >= 25 && n <= 200 ? Math.round(n) : undefined;
  if (sub === 'opacity') return n >= 30 && n <= 100 ? Math.round(n) : undefined;
  return undefined;
}

/**
 * Dónde va la ventana: { x, y, w, h, zoom } en píxeles de pantalla. `size` es el contenido en px CSS, `wa` el área de trabajo.
 * La escala pedida nunca pasa de la pantalla: si el contenido no cabe a ese tamaño, se reduce hasta que quepa.
 */
function place(o, size, wa, margin) {
  const z = Math.min(2, Math.max(0.25, (Number(o.scale) || 100) / 100));
  const fit = Math.min(1, (wa.width - 2 * margin) / Math.max(1, size.w * z), (wa.height - 2 * margin) / Math.max(1, size.h * z));
  const zoom = z * fit;
  const w = Math.max(1, Math.round(size.w * zoom)); const h = Math.max(1, Math.round(size.h * zoom));
  const num = (v, d) => (Number.isFinite(Number(v)) ? Math.min(100, Math.max(0, Number(v))) : d);
  const fx = num(o.x, 100) / 100; const fy = num(o.y, 0) / 100;
  return { x: Math.round(wa.x + margin + fx * Math.max(0, wa.width - w - 2 * margin)), y: Math.round(wa.y + margin + fy * Math.max(0, wa.height - h - 2 * margin)), w, h, zoom };
}

module.exports = { normalize, clean, place };
