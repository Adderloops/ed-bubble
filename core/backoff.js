'use strict';
/**
 * Reintentos con espera creciente (60 s, 2 min, 4 min… máx. 30 min) por consulta: si Spansh falla o no hay red,
 * no se repite la petición ni el aviso en el registro con cada actualización del juego.
 */
function createBackoff({ now = Date.now, log = () => {}, base = 60e3, max = 30 * 60e3 } = {}) {
  const map = new Map(); // clave → { at, fails, msg }
  return {
    /** ¿Hay que esperar todavía antes de volver a preguntar? */
    wait(key) { const r = map.get(key); return !!r && now() < r.at; },
    /** Anota un fallo: alarga la espera y registra el mensaje solo si es distinto del anterior. */
    fail(key, label, e) {
      const r = map.get(key) || { fails: 0, msg: null };
      r.fails += 1; r.at = now() + Math.min(max, base * 2 ** (r.fails - 1));
      if (r.msg !== e.message) { r.msg = e.message; log(`[spansh] ${label}: ${e.message}`); }
      map.set(key, r);
    },
    ok(key) { map.delete(key); },
  };
}

module.exports = { createBackoff };
