'use strict';

/**
 * ED BUBBLE · que los overlays no se pisen. Dados los overlays que están a la vista (tamaño y sitio elegidos), si dos se tapan aparta al que
 * acaba de aparecer a un hueco libre lo más cerca posible de donde lo tienes (y, si no cabe ninguno, lo encoge). Sin dependencias de Electron.
 */

const overlayPrefs = require('./overlayprefs');

const STEPS = [0, 25, 50, 75, 100]; // posiciones probadas (% de la pantalla); además, la elegida
const SHRINK = [1, 0.85, 0.7, 0.55, 0.4];

const overlaps = (a, b, gap = 6) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
const pairKey = (a, b) => [a, b].sort().join('+');

/**
 * items: [{ key, prefs: { x, y, scale }, size: { w, h }, since }] solo los que se ven. wa: área de trabajo { x, y, width, height }.
 * ignore: Set de pares «a+b» que el usuario dejó pisarse. Devuelve { over: { key: { x, y, scale } }, moved: [{ key, from, to, blockers: [keys] }] }.
 */
function resolve({ items, wa, margin = 20, ignore = new Set() }) {
  const over = {}; const moved = [];
  const placed = []; // { key, rect }
  for (const it of [...items].sort((a, b) => (a.since - b.since) || String(a.key).localeCompare(String(b.key)))) {
    const want = overlayPrefs.place(it.prefs, it.size, wa, margin);
    const clash = (r) => placed.filter((p) => !ignore.has(pairKey(p.key, it.key)) && overlaps(r, p.rect));
    let rect = want;
    const blockers = clash(want);
    if (blockers.length) {
      let best = null;
      const cx = want.x + want.w / 2; const cy = want.y + want.h / 2;
      for (const f of SHRINK) {
        const scale = Math.max(25, Math.round((Number(it.prefs.scale) || 100) * f));
        const xs = [...new Set([...STEPS, Number(it.prefs.x) || 0])]; const ys = [...new Set([...STEPS, Number(it.prefs.y) || 0])];
        for (const x of xs) for (const y of ys) {
          const r = overlayPrefs.place({ ...it.prefs, x, y, scale }, it.size, wa, margin);
          if (clash(r).length) continue;
          const d = Math.hypot(r.x + r.w / 2 - cx, r.y + r.h / 2 - cy) + (1 - f) * 400; // encoger solo si no hay otra salida cercana
          if (!best || d < best.d) best = { d, r, x, y, scale };
        }
        if (best) break; // con este tamaño ya cabe: no se encoge más
      }
      if (best) {
        rect = best.r;
        over[it.key] = { x: best.x, y: best.y, scale: best.scale };
        moved.push({ key: it.key, from: { x: want.x, y: want.y }, to: { x: rect.x, y: rect.y }, blockers: blockers.map((p) => p.key) });
      }
    }
    placed.push({ key: it.key, rect });
  }
  return { over, moved };
}

/** Texto de hacia dónde se ha movido: «a la derecha», «abajo»... (por el desplazamiento mayor). */
function direction(m) {
  const dx = m.to.x - m.from.x; const dy = m.to.y - m.from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'a la derecha' : 'a la izquierda';
  return dy > 0 ? 'abajo' : 'arriba';
}

module.exports = { resolve, direction, pairKey, overlaps };
