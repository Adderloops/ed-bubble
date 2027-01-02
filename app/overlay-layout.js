'use strict';

/**
 * ED BUBBLE · que los overlays no se pisen (lado Electron de core/overlaylayout.js).
 * Cada overlay se registra aquí; cuando uno aparece, cambia de tamaño o se quita, se mira si dos se tapan. Al que llegó después se le da otro
 * sitio (solo mientras se pisen, sin tocar tus ajustes) y sale un aviso dentro del juego 20 s: Ctrl+Alt+G guarda la nueva posición,
 * Ctrl+Alt+Z lo deja como estaba (y se acuerda mientras no cambies la posición o el tamaño de ningún overlay). Ajuste: overlayAvoid.enabled.
 */

const path = require('path');
const L = require('../core/overlaylayout');

const LABELS = { overlay: 'Materiales Colonización', radarOverlay: 'Radar de minería', brujulaOverlay: 'Brújula', exoOverlay: 'Muestras de exobiología', rareOverlay: 'Planetas raros', sysOverlay: 'Plantas del sistema', valOverlay: 'Planetas valiosos' };
const LABELS_EN = { overlay: 'Colonisation Materials', radarOverlay: 'Mining radar', brujulaOverlay: 'Compass', exoOverlay: 'Exobiology samples', rareOverlay: 'Rare planets', sysOverlay: 'System plants', valOverlay: 'Valuable planets' };
const DIR_EN = { 'a la derecha': 'to the right', 'a la izquierda': 'to the left', abajo: 'down', arriba: 'up' };
const SHOW_MS = 20000;

function create({ BrowserWindow, screen, globalShortcut, prefs, saveOverlayPrefs, saveAvoid, logLine }) {
  const reg = new Map();
  let over = {}; // key -> { x, y, scale }: sitio temporal de los que se apartan
  let timer = null;
  let askedSig = '';
  let aviso = null; let avisoTimer = null; let pending = null; // pending: lo que se aplicaría con las teclas

  const cfgAvoid = () => ({ enabled: true, ignore: [], sig: '', ...(prefs().overlayAvoid || {}) });
  /** Firma de la posición y el tamaño de todos los overlays: si cambia, lo de «dejar como estaba» ya no vale. */
  const sig = () => JSON.stringify(Object.keys(LABELS).map((k) => { const o = prefs()[k] || {}; return [k, o.x, o.y, o.scale]; }));
  const effective = (key, cfg) => (over[key] ? { ...cfg, ...over[key] } : cfg);

  function changed() { clearTimeout(timer); timer = setTimeout(recompute, 80); }

  function recompute() {
    const A = cfgAvoid();
    const items = A.enabled === false ? [] : [...reg.values()].map((a) => a.state()).filter((s) => s.visible && s.size && s.size.w > 0 && s.size.h > 0);
    const ignore = new Set(A.sig === sig() ? A.ignore : []);
    const wa = screen.getPrimaryDisplay().workArea;
    const r = L.resolve({ items, wa, ignore });
    const was = JSON.stringify(over);
    over = r.over;
    if (JSON.stringify(over) !== was) {
      for (const [k, a] of reg) if (was.includes(`"${k}"`) || over[k]) a.place();
      logLine(`[overlay] disposición: ${r.moved.length ? r.moved.map((m) => `${m.key} se aparta de ${m.blockers.join(', ')}`).join('; ') : 'sin solapes'}`);
    }
    if (!r.moved.length) { askedSig = ''; closeAviso(); return; }
    const mSig = JSON.stringify(r.moved.map((m) => [m.key, m.blockers, over[m.key]]));
    if (mSig !== askedSig) { askedSig = mSig; showAviso(r.moved); }
  }

  function textFor(moved) {
    if ((prefs().lang) === 'en') return moved.map((m) => `I moved <b>${LABELS_EN[m.key] || m.key}</b> ${DIR_EN[L.direction(m)] || L.direction(m)} so it doesn't cover <b>${[...new Set(m.blockers)].map((k) => LABELS_EN[k] || k).join(' or ')}</b>.`).join(' ');
    return moved.map((m) => `He movido <b>${LABELS[m.key] || m.key}</b> ${L.direction(m)} para que no tape a <b>${[...new Set(m.blockers)].map((k) => LABELS[k] || k).join(' ni a ')}</b>.`).join(' ');
  }

  function showAviso(moved) {
    pending = moved;
    const wa = screen.getPrimaryDisplay().workArea;
    const W = 440; const H = 140;
    if (!aviso || aviso.isDestroyed()) {
      aviso = new BrowserWindow({ width: W, height: H, show: false, transparent: true, frame: false, resizable: false, movable: false, focusable: false, skipTaskbar: true, hasShadow: false, alwaysOnTop: true,
        backgroundColor: '#00000000', title: 'ED BUBBLE · aviso de overlays', webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
      aviso.removeMenu(); aviso.setIgnoreMouseEvents(true); aviso.setAlwaysOnTop(true, 'screen-saver');
      aviso.on('closed', () => { aviso = null; });
      aviso.loadFile(path.join(__dirname, 'renderer', 'overlay-aviso.html'));
    }
    aviso.setBounds({ x: Math.round(wa.x + (wa.width - W) / 2), y: Math.round(wa.y + wa.height - H - 40), width: W, height: H });
    const send = () => { if (aviso && !aviso.isDestroyed()) { aviso.webContents.send('ed:overlay-aviso', { html: textFor(moved) }); aviso.showInactive(); } };
    if (aviso.webContents.isLoading()) aviso.webContents.once('did-finish-load', send); else send();
    try { globalShortcut.register('CommandOrControl+Alt+G', keep); globalShortcut.register('CommandOrControl+Alt+Z', undo); } catch (e) { logLine(`[overlay] atajos del aviso: ${e.message}`); }
    clearTimeout(avisoTimer); avisoTimer = setTimeout(closeAviso, SHOW_MS);
  }

  function closeAviso() {
    clearTimeout(avisoTimer); pending = null;
    try { globalShortcut.unregister('CommandOrControl+Alt+G'); globalShortcut.unregister('CommandOrControl+Alt+Z'); } catch (e) { /* nada */ }
    if (aviso && !aviso.isDestroyed()) aviso.hide();
  }

  /** Ctrl+Alt+G: la posición nueva pasa a ser la de tus ajustes. */
  function keep() {
    if (!pending) return;
    const save = {}; for (const m of pending) if (over[m.key]) save[m.key] = over[m.key];
    saveOverlayPrefs(save); over = {}; askedSig = ''; closeAviso();
    for (const a of reg.values()) a.place();
    logLine('[overlay] disposición guardada');
    changed();
  }

  /** Ctrl+Alt+Z: se quedan como estaban y no se vuelve a preguntar por ese par hasta que cambies la posición o el tamaño de algún overlay. */
  function undo() {
    if (!pending) return;
    const A = cfgAvoid();
    const ignore = new Set(A.sig === sig() ? A.ignore : []);
    for (const m of pending) for (const b of m.blockers) ignore.add(L.pairKey(m.key, b));
    saveAvoid({ ignore: [...ignore], sig: sig() });
    askedSig = ''; closeAviso();
    logLine('[overlay] se dejan como estaban');
    changed();
  }

  function register(key, api) { reg.set(key, api); }
  function dispose() { clearTimeout(timer); closeAviso(); if (aviso && !aviso.isDestroyed()) aviso.close(); }
  return { register, effective, changed, dispose };
}

module.exports = { create };
