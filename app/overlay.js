'use strict';

/**
 * ED BUBBLE · overlay de la lista de compra (ventana aparte, sin marco, transparente, siempre encima y sin capturar el ratón).
 * Se ve con Elite en «ventana sin bordes» o en ventana; en pantalla completa exclusiva el juego tapa cualquier overlay.
 * El contenido lo pinta renderer/overlay.html con la misma skin que la app; este módulo solo crea la ventana, la coloca
 * (esquina elegida, del tamaño que pide el contenido) y la muestra u oculta (ajuste, atajo Ctrl+Alt+O).
 */

const path = require('path');
const { createWatcher } = require('./foreground');
const overlayPrefs = require('../core/overlayprefs');

const MARGIN = 20;

/**
 * Un overlay = una ventana. Hay dos: la lista de Materiales Colonización (ajustes «overlay», overlay.html, Ctrl+Alt+O) y el radar de
 * minería (ajustes «radarOverlay», overlay-radar.html, Ctrl+Alt+R). opts.key / page / hotkey / name los distinguen.
 */
function create({ BrowserWindow, screen, ipcMain, globalShortcut, prefs, logLine: writeLog, key = 'overlay', page = 'overlay.html', hotkey = 'CommandOrControl+Alt+O', name = 'overlay', rangeKeys = null, layout = null }) {
  const HOTKEY = hotkey;
  const logLine = (m) => { writeLog(`[${name}] ${m.replace(/^\[overlay\] /, '')}`); console.warn(`[${name}] ${m.replace(/^\[overlay\] /, '')}`); }; // también en la consola de PowerShell, donde se mira el registro
  let win = null;
  let size = { w: 0, h: 0 }; // tamaño del contenido en px CSS (lo manda el propio overlay; 0 = nada que enseñar)
  let hiddenByUser = false;
  let shownSince = 0; // desde cuándo se ve (el que llegó después es el que se aparta si dos se pisan)
  let testing = false; // «Probar overlay»: se enseña 15 s con datos de ejemplo aunque esté desactivado

  const cfg = () => (prefs()[key] || {});
  // solo encima del juego: si otra ventana (navegador, la propia app...) pasa a primer plano, el overlay se esconde
  let lastFront = null;
  const fg = createWatcher({ logLine, onChange: () => { const f = fg.gameInFront(); if (f !== lastFront) { lastFront = f; logLine(`[overlay] juego en primer plano: ${f ? 'sí' : `no (${fg.current() || 'escritorio'})`}`); } show(); } });
  const live = () => win && !win.isDestroyed();

  function place() {
    if (!live()) return;
    const b = overlayPrefs.place(layout ? layout.effective(key, cfg()) : cfg(), size, screen.getPrimaryDisplay().workArea, MARGIN); // layout: si otro overlay lo pisa, el sitio que le da (core/overlaylayout.js)
    win.webContents.setZoomFactor(b.zoom);
    win.setBounds({ x: b.x, y: b.y, width: b.w, height: b.h });
  }

  // Teclas del alcance (solo mientras el overlay está a la vista, para no quitarle Re Pág / Av Pág al juego el resto del tiempo)
  let keysOn = false;
  function setRangeKeys(on) {
    if (!rangeKeys || on === keysOn) return;
    try {
      if (on) { globalShortcut.register('PageUp', () => rangeKeys(1)); globalShortcut.register('PageDown', () => rangeKeys(-1)); } else { globalShortcut.unregister('PageUp'); globalShortcut.unregister('PageDown'); }
      keysOn = on;
    } catch (err) { logLine(`[overlay] teclas del alcance: ${err.message}`); }
  }

  function show() {
    if (!live()) return setRangeKeys(false);
    if (size.w > 0 && size.h > 0 && (cfg().enabled || testing) && (!hiddenByUser || testing) && (testing || fg.gameInFront())) { if (!win.isVisible()) shownSince = Date.now(); place(); if (!win.isVisible()) win.showInactive(); win.setAlwaysOnTop(true, 'screen-saver'); setRangeKeys(!testing); } else { setRangeKeys(false); if (win.isVisible()) win.hide(); }
    if (layout) layout.changed();
  }

  function build() {
    win = new BrowserWindow({
      width: 420, height: 200, show: false, transparent: true, frame: false, resizable: false, movable: false, focusable: false,
      skipTaskbar: true, hasShadow: false, alwaysOnTop: true, backgroundColor: '#00000000', title: `ED BUBBLE · ${name}`,
      webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
    });
    logLine('[overlay] ventana creada');
    win.removeMenu();
    win.setIgnoreMouseEvents(true); // el overlay nunca se queda con un clic: pasa al juego
    win.setAlwaysOnTop(true, 'screen-saver');
    win.webContents.on('did-fail-load', (_e, code, desc) => logLine(`[overlay] no se pudo cargar ${page}: ${desc} (${code})`));
    win.webContents.on('render-process-gone', (_e, d) => logLine(`[overlay] el proceso de la ventana se cerró: ${d && d.reason}`));
    win.webContents.on('console-message', (_e, level, msg) => { if (level >= 2) logLine(`[overlay] ${msg}`); });
    win.loadFile(path.join(__dirname, 'renderer', page));
    win.on('closed', () => { win = null; size = { w: 0, h: 0 }; });
  }

  /** Aplica los ajustes: crea o cierra la ventana según «Activado» y la recoloca. */
  function apply() {
    const on = !!cfg().enabled || testing;
    if (cfg().enabled) fg.start(); else fg.stop();
    if (on && !live()) build();
    else if (!on && live()) { win.close(); win = null; if (layout) layout.changed(); }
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
  function dispose() { setRangeKeys(false); fg.stop(); try { globalShortcut.unregister(HOTKEY); } catch (e) { /* nada */ } if (live()) win.close(); }

  /** Reenvía a la ventana del overlay (si está abierta y cargada) un mensaje del proceso principal. */
  function send(ch, data) { if (live() && !win.webContents.isLoading()) win.webContents.send(ch, data); }

  /** Para core/overlaylayout.js: ¿se ve?, con qué tamaño (px CSS), desde cuándo y con qué ajustes. */
  const state = () => ({ key, visible: live() && win.isVisible(), size, since: shownSince, prefs: cfg() });
  if (layout) layout.register(key, { state, place });

  return { apply, test, registerHotkey, dispose, send, state };
}

module.exports = { create };
