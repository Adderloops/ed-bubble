'use strict';

/* Colores de la alarma de planetas raros. «auto» = el que más contrasta con el acento de la skin activa (su opuesto en el círculo de color),
 * así la alerta resalta en cualquier skin; los demás son colores fijos que elige el comandante. Se usa en la app y en el overlay. */
function rareParse(c) {
  const s = String(c || '').trim();
  let m = /^#([0-9a-f]{6})$/i.exec(s); if (m) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4), 16)];
  m = /^#([0-9a-f]{3})$/i.exec(s); if (m) return m[1].split('').map((x) => parseInt(x + x, 16));
  m = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/i.exec(s); if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return null;
}
function rareHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b); const mn = Math.min(r, g, b); const d = mx - mn; const l = (mx + mn) / 2;
  let h = 0;
  if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return [h, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
}
function rareHex(h, s, l) {
  const k = (n) => (n + h / 30) % 12; const a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return `#${[f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}
/** Color de la regla ('auto' o #rrggbb) -> { bg, fg }: fondo vivo y texto legible encima. */
function rareColors(color) {
  let hex = color;
  if (!color || color === 'auto') {
    const css = getComputedStyle(document.body);
    const acc = rareParse(css.getPropertyValue('--cyan')) || rareParse(css.getPropertyValue('--line2')) || rareParse(css.getPropertyValue('--amber'));
    if (acc) {
      const [h, s] = rareHsl(acc);
      // acento casi gris (skin plateada): se usa un magenta; si no, el opuesto del acento, bien saturado y claro
      hex = s < 0.15 ? '#ff4fd8' : rareHex((h + 180) % 360, 0.95, 0.6);
    } else hex = '#ff4fd8';
  }
  const rgb = rareParse(hex) || [255, 79, 216];
  const lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
  return { bg: hex, fg: lum > 0.5 ? '#14040f' : '#ffffff' };
}
/** Atributo style con las variables del color (--rc fondo, --rt texto). */
function rareStyle(color) { const c = rareColors(color); return `--rc:${c.bg};--rt:${c.fg};`; }
/** ¿Sigue parpadeando? (hasta «Visto» o el tiempo elegido en segundos) */
function rareLive(a, now = Date.now()) { return a && (a.blink === 'seen' || !(Number(a.blink) > 0) || now - Date.parse(a.at) < Number(a.blink) * 1000); }
/** Tres pitidos con el audio del navegador (solo la ventana principal). */
function rareBeep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    rareBeep.ctx = rareBeep.ctx || new Ctx(); const ac = rareBeep.ctx; if (ac.state === 'suspended') ac.resume();
    [0, 0.22, 0.44].forEach((t, i) => {
      const o = ac.createOscillator(); const g = ac.createGain(); o.type = 'sine'; o.frequency.value = i === 2 ? 1320 : 880;
      g.gain.setValueAtTime(0.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(0.25, ac.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + 0.18);
      o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.2);
    });
  } catch (e) { /* sin audio */ }
}
