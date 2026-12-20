'use strict';

/**
 * ED BUBBLE · overlay de la lista de compra (ventana aparte, sin marco, transparente, siempre encima y sin capturar el ratón).
 * Se ve con Elite en «ventana sin bordes» o en ventana; en pantalla completa exclusiva el juego tapa cualquier overlay.
 * El contenido lo pinta renderer/overlay.html con la misma skin que la app; este módulo solo crea la ventana, la coloca
 * (esquina elegida, del tamaño que pide el contenido) y la muestra u oculta (ajuste, atajo Ctrl+Alt+O).
 */

const path = require('path');
const { createWatcher } = require('./foreground');

const ZOOM = { s: 0.85, m: 1, l: 1.25 };
const MARGIN = 20;
const HOTKEY = 'CommandOrControl+Alt+O';

function create({ BrowserWindow, screen, ipcMain, globalShortcut, prefs, logLine: writeLog }) {
  const logLine = (m) => { writeLog(m); console.warn(m); }; // también en la consola de PowerShell, donde se mira el registro
  let win = null;
  let size = { w: 0, h: 0 }; // tamaño del contenido en px CSS (lo manda el propio overlay; 0 = nada que enseñar)
  let hiddenByUser = false;
  let testing = false; // «Probar overlay»: se enseña 15 s con datos de ejemplo aunque esté desactivado

  const cfg = () => (prefs().overlay || {});
  // solo encima del juego: si otra ventana (navegador, la propia app...) pasa a primer plano, el overlay se esconde
  let lastFront = null;
  const fg = createWatcher({ logLine, onChange: () => { const f = fg.gameInFront(); if (f !== lastFront) { lastFront = f; logLine(`[overlay] juego en primer plano: ${f ? 'sí' : `no (${fg.current() || 'escritorio'})`}`); } show(); } });
  const live = () => win && !win.isDestroyed();

  function place() {
    if (!live()) return;
    const o = cfg(); const z = ZOOM[o.size] || 1;
    const w = Math.max(1, Math.round(size.w * z)); const h = Math.max(1, Math.round(size.h * z));
    const wa = screen.getPrimaryDisplay().workArea;
    const pos = o.pos || 'tr';
    const x = pos.endsWith('l') ? wa.x + MARGIN : wa.x + wa.width - w - MARGIN;
    const y = pos.startsWith('t') ? wa.y + MARGIN : wa.y + wa.height - h - MARGIN;
    win.webContents.setZoomFactor(z);
    win.setBounds({ x, y, width: w, height: h });
  }

  function show() {
    if (!live()) return;
    if (size.w > 0 && size.h > 0 && (cfg().enabled || testing) && (!hiddenByUser || testing) && (testing || fg.gameInFront())) { place(); if (!win.isVisible()) win.showInactive(); win.setAlwaysOnTop(true, 'screen-saver'); } else if (win.isVisible()) win.hide();
  }

  function build() {
    win = new BrowserWindow({
      width: 420, height: 200, show: false, transparent: true, frame: false, resizable: false, movable: false, focusable: false,
      skipTaskbar: true, hasShadow: false, alwaysOnTop: true, backgroundColor: '#00000000', title: 'ED BUBBLE · overlay',
      webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
    });
    logLine('[overlay] ventana creada');
    win.removeMenu();
    win.setIgnoreMouseEvents(true); // el overlay nunca se queda con un clic: pasa al juego
    win.setAlwaysOnTop(true, 'screen-saver');
    win.webContents.on('did-fail-load', (_e, code, desc) => logLine(`[overlay] no se pudo cargar overlay.html: ${desc} (${code})`));
    win.webContents.on('render-process-gone', (_e, d) => logLine(`[overlay] el proceso de la ventana se cerró: ${d && d.reason}`));
    win.webContents.on('console-message', (_e, level, msg) => { if (level >= 2) logLine(`[overlay] ${msg}`); });
    win.loadFile(path.join(__dirname, 'renderer', 'overlay.html'));
    win.on('closed', () => { win = null; size = { w: 0, h: 0 }; });
  }

  /** Aplica los ajustes: crea o cierra la ventana según «Activado» y la recoloca. */
  function apply() {
    const on = !!cfg().enabled || testing;
    if (cfg().enabled) fg.start(); else fg.stop();
    if (on && !live()) build();
    else if (!on && live()) { win.close(); win = null; }
    else if (live()) { win.webContents.send('ed:overlay-prefs'); show(); }
  }

  ipcMain.on('ed:overlay-size', (e, w, h) => {
    if (!live() || e.sender !== win.webContents) return; // solo lo da por bueno si viene de la ventana del overlay
    const W = Number(w); const H = Number(h);
    logLine(`[overlay] tamaño del contenido: ${W}x${H}`);
    size = Number.isFinite(W) && Number.isFinite(H) && W > 0 && H > 0 ? { w: Math.min(W, 1200), h: Math.min(H, 2400) } : { w: 0, h: 0 };
    show();
  });

  /** Enseña el overlay 15 s con una lista de ejemplo (para comprobar posición, tamaño y skin sin atracar). */
  function test() {
    testing = true; hiddenByUser = false; apply();
    const until = Date.now() + 15000;
    if (live()) {
      const send = () => { if (live()) win.webContents.send('ed:overlay-test', until); };
      if (win.webContents.isLoading()) win.webContents.once('did-finish-load', () => { send(); setTimeout(send, 1500); }); else { send(); setTimeout(send, 1500); }
    }
    setTimeout(() => { testing = false; apply(); }, 15500);
    return true;
  }

  function registerHotkey() {
    try {
      if (!globalShortcut.register(HOTKEY, () => { hiddenByUser = !hiddenByUser; show(); })) logLine(`[overlay] no se pudo registrar el atajo ${HOTKEY} (lo usa otra aplicación)`);
    } catch (err) { logLine(`[overlay] atajo: ${err.message}`); }
  }
  function dispose() { fg.stop(); try { globalShortcut.unregister(HOTKEY); } catch (e) { /* nada */ } if (live()) win.close(); }

  /** Reenvía a la ventana del overlay (si está abierta y cargada) un mensaje del proceso principal. */
  function send(ch, data) { if (live() && !win.webContents.isLoading()) win.webContents.send(ch, data); }

  return { apply, test, registerHotkey, dispose, send };
}

module.exports = { create, ZOOM };
