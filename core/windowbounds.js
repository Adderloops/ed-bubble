'use strict';
/**
 * Posición guardada de la ventana: solo se usa si aún queda a la vista en alguna pantalla
 * (si se desconectó el segundo monitor, la ventana no debe aparecer fuera de todas).
 */

/** ¿Se solapa el rectángulo con alguna pantalla al menos `min` píxeles en cada eje? */
function boundsVisible(b, displays, min = 120) {
  if (!b || ![b.x, b.y, b.width, b.height].every(Number.isFinite) || b.width <= 0 || b.height <= 0) return false;
  return (displays || []).some((d) => {
    const w = d && (d.workArea || d.bounds);
    if (!w) return false;
    const ox = Math.min(b.x + b.width, w.x + w.width) - Math.max(b.x, w.x);
    const oy = Math.min(b.y + b.height, w.y + w.height) - Math.max(b.y, w.y);
    // y la barra de título (borde superior) debe estar dentro de la pantalla para poder arrastrar la ventana
    return ox >= Math.min(min, b.width) && oy >= Math.min(min, b.height) && b.y >= w.y - 10 && b.y < w.y + w.height - 40;
  });
}

module.exports = { boundsVisible };
