'use strict';

/**
 * ED BUBBLE · posición de las plataformas de atraque.
 *
 * Referencia del esquema: estación vista DESDE FUERA, al entrar, con la luz
 * verde de la entrada a las 3 y la roja a las 9. La posición es la hora del
 * reloj (0 = las 12).
 *
 * Coriolis, Orbis y Ocellus (puertos estelares de 45 plataformas): 12 líneas a
 * lo largo del hangar, numeradas de delante hacia atrás y luego en sentido
 * horario; la 1 queda bajo la ranura y la 24 encima. Línea n -> hora
 * (n + 5) mod 12, comprobado en el juego con las plataformas 9, 25 y 27 de una
 * Coriolis (y confirmado por Adder para todos menos los Dodec, 2026-12-03).
 * Profundidad (0-4 desde la entrada: dos filas de fuera, anillo medio, anillo
 * interior y junto al núcleo) y tamaño de cada plataforma: mapa «Starport
 * Landing Pad Map» de GrenadianAngel (9 L, 18 M, 18 S, como dan los diarios de
 * una Coriolis). Antes se usaba ed-landing-pads (rdnt, MIT), que solo daba 3 L.
 *
 * Dodec: misma hora que en el mapa de los puertos estelares (comprobado por
 * Adder en Cleopatra Vista el 2026-12-04 con las plataformas 2, 24 y 40), pero
 * sin profundidad ni tamaño, que no están comprobados. Las 17 y 32 de KNOWN
 * (capturas con el holograma, 2026-11-22) quedan a 6 h justas del mapa:
 * mandan ellas hasta volver a comprobarlas en el juego.
 *
 * Bases en asteroide: 18 plataformas (4 S, 8 M, 6 L), mismas horas que la Coriolis.
 *
 * Otros tipos: plataformas comprobadas a mano y, si no, la regla general
 * (n - 1) mod 12.
 */

// plataforma: [línea 1-12, profundidad 0-4, tamaño 1=S 2=M 3=L]; las L de fuera (9, 24, 39) ocupan las dos filas exteriores
const STARPORT = { 1: [1, 0, 2], 2: [1, 1, 3], 3: [1, 3, 1], 4: [1, 4, 2], 5: [2, 0, 1], 6: [2, 1, 2], 7: [2, 2, 1], 8: [2, 3, 1], 9: [3, 0, 3], 10: [3, 3, 3], 11: [4, 0, 1], 12: [4, 1, 2], 13: [4, 2, 2], 14: [4, 3, 2], 15: [4, 4, 1], 16: [5, 0, 2], 17: [5, 1, 3], 18: [5, 3, 1], 19: [5, 4, 2], 20: [6, 0, 1], 21: [6, 1, 2], 22: [6, 2, 1], 23: [6, 3, 1], 24: [7, 0, 3], 25: [7, 3, 3], 26: [8, 0, 1], 27: [8, 1, 2], 28: [8, 2, 2], 29: [8, 3, 2], 30: [8, 4, 1], 31: [9, 0, 2], 32: [9, 1, 3], 33: [9, 3, 1], 34: [9, 4, 2], 35: [10, 0, 1], 36: [10, 1, 2], 37: [10, 2, 1], 38: [10, 3, 1], 39: [11, 0, 3], 40: [11, 3, 3], 41: [12, 0, 1], 42: [12, 1, 2], 43: [12, 2, 2], 44: [12, 3, 2], 45: [12, 4, 1] };
// Bases en asteroide (18 plataformas: 4 S, 8 M, 6 L): mismas líneas/horas que en la Coriolis, plano de Adder (2026-12-31).
// plataforma: [línea 1-12, profundidad (0 anillo exterior, 1 su segunda fila, 2 medio, 3 interior), tamaño 1=S 2=M 3=L]
const ASTEROID = { 2: [1, 0, 3], 5: [2, 0, 2], 7: [2, 2, 2], 10: [3, 3, 3], 12: [4, 2, 1], 15: [4, 3, 2], 17: [5, 0, 3], 20: [6, 0, 2], 22: [6, 2, 2], 24: [7, 0, 3], 26: [8, 0, 2], 27: [8, 1, 1], 29: [8, 3, 1], 32: [9, 0, 3], 37: [10, 2, 2], 40: [11, 3, 3], 42: [12, 0, 1], 45: [12, 3, 2] };
const STARPORT_TYPES = new Set(['Coriolis', 'Orbis', 'Ocellus', 'Bernal']);

// Comprobadas en el juego (vista al entrar), para tipos sin mapa.
const KNOWN = {
  // Cleopatra Vista (Pegasi Sector JN-S b4-7), 2026-11-22: capturas con el holograma
  // 2026-12-04, capturas desde la cabina: 2 a las 6, 24 a las 12 y 40 a las 4, como en el mapa
  Dodec: { 17: 4, 32: 8 },
  // Bogdanov's Folly (Pegasi Sector IH-V c2-19), 2026-12-02: la 2 a las 6, vista al entrar
  AsteroidBase: { 2: 6 },
};

/** Posición de una plataforma: { hour (0-11), depth (0-4 o null), size ('S'|'M'|'L'|null), source }. */
function padInfo(stationType, pad) {
  const n = Number(pad);
  if (!n) return null;
  if (STARPORT_TYPES.has(stationType) && STARPORT[n]) {
    const [line, depth, len] = STARPORT[n];
    return { hour: (line + 5) % 12, depth, size: 'SML'[len - 1], source: 'mapa' };
  }
  if (stationType === 'AsteroidBase' && ASTEROID[n]) {
    const [line, depth, len] = ASTEROID[n];
    return { hour: (line + 5) % 12, depth, size: 'SML'[len - 1], source: 'mapa' };
  }
  const h = KNOWN[stationType] && KNOWN[stationType][n];
  if (h != null) return { hour: h % 12, depth: null, size: null, source: 'comprobada' };
  if (stationType === 'Dodec' && STARPORT[n]) return { hour: (STARPORT[n][0] + 5) % 12, depth: null, size: null, source: 'mapa' };
  // bases en asteroide: sin regla conocida; solo las comprobadas
  if (stationType === 'AsteroidBase') return null;
  return { hour: (n - 1) % 12, depth: null, size: null, source: 'regla' };
}

/** Hora (0-11) de la plataforma. */
function padHour(stationType, pad) {
  const i = padInfo(stationType, pad);
  return i ? i.hour : null;
}

module.exports = { STARPORT, ASTEROID, KNOWN, padInfo, padHour };
