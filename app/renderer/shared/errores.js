'use strict';

/* ---------- ciclo de pintado ---------- */
/* Si algo falla al pintar, se avisa en la cabecera y se guarda en ed-bubble.log
   (en lugar de dejar la pantalla congelada sin decir nada). */
const reported = new Set();
function reportError(where, e) {
  const msg = `${where}: ${(e && (e.stack || e.message)) || e}`;
  if (!reported.has(msg) && window.edbubble && window.edbubble.log) { reported.add(msg); window.edbubble.log(msg); }
}
window.addEventListener('error', (ev) => reportError('error', ev.error || ev.message));
window.addEventListener('unhandledrejection', (ev) => reportError('promesa', ev.reason));

// Ingenieros de equipo a pie (Odyssey), por si el Journal no trae EngineerID
const ODYSSEY_ENGINEERS = new Set(['Domino Green', 'Hero Ferrari', 'Jude Navarro', 'Kit Fowler', 'Oden Geiger', 'Terra Velasquez', 'Uma Laszlo', 'Wellington Beck', 'Yarden Bond', 'Baltanos', 'Eleanor Bresa', 'Rosa Dayette', 'Yi Shen']);
