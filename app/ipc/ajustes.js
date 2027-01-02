'use strict';

/* ED BUBBLE · canales IPC: ajustes, pantallas y controles del juego. Código movido tal cual desde main.js (C2: trocear main.js); lo compartido llega por ctx. */

const binds = require('../../core/binds');
const fs = require('fs');
const { app, dialog, screen, shell } = require('electron');

function register(ctx) {
  const { bodyInfo, cleanPref, eddnApply, handle, live, loadControls, prefs, saveBounds, saveSettings, webApply } = ctx;
  handle('ed:pp-track', (_e, name) => {
    ctx.settings.ppTracked = name ? String(name).slice(0, 120) : null;
    ctx.engine.setTrackedSystem(ctx.settings.ppTracked);
    live.setPowerplaySystems([ctx.settings.ppTracked]);
    saveSettings();
    return true;
  });
  handle('ed:overlay-test', () => (ctx.overlay ? ctx.overlay.test() : false));
  handle('ed:overlay-test-radar', () => (ctx.radarOverlay ? ctx.radarOverlay.test() : false));
  handle('ed:overlay-test-brujula', () => (ctx.brujulaOverlay ? ctx.brujulaOverlay.test() : false));
  handle('ed:overlay-test-exo', () => (ctx.exoOverlay ? ctx.exoOverlay.test() : false));
  handle('ed:overlay-test-val', () => (ctx.valOverlay ? ctx.valOverlay.test() : false));
  handle('ed:overlay-test-sys', () => (ctx.sysOverlay ? ctx.sysOverlay.test() : false));
  handle('ed:overlay-test-rare', () => (ctx.rareOverlay ? ctx.rareOverlay.test() : false));
  handle('ed:settings', () => prefs());
  handle('ed:settings-set', (_e, key, value) => {
    const v = cleanPref(key, value);
    if (v === undefined) return prefs();
    const [group, sub] = String(key).split('.');
    if (sub) ctx.settings[group] = { ...(ctx.settings[group] || {}), [sub]: v }; else ctx.settings[key] = v;
    saveSettings();
    if (key === 'fullscreen' && ctx.win && !ctx.win.isDestroyed()) ctx.win.setFullScreen(v);
    if (group === 'eddn') eddnApply();
    if (group === 'web' || group === 'obs') webApply();
    if (group === 'carrierTwitch' && ctx.carrierTwitch) ctx.carrierTwitch.write();
    if (group === 'overlay' && ctx.overlay) ctx.overlay.apply();
    if (group === 'radarOverlay' && ctx.radarOverlay) ctx.radarOverlay.apply();
    if (group === 'brujulaOverlay' && ctx.brujulaOverlay) ctx.brujulaOverlay.apply();
    if (group === 'exoOverlay' && ctx.exoOverlay) ctx.exoOverlay.apply();
    if (group === 'rareOverlay' && ctx.rareOverlay) ctx.rareOverlay.apply();
    if (group === 'sysOverlay' && ctx.sysOverlay) ctx.sysOverlay.apply();
    if (group === 'valOverlay' && ctx.valOverlay) ctx.valOverlay.apply();
    if (key === 'lang') for (const k of ['overlay', 'radarOverlay', 'brujulaOverlay', 'exoOverlay', 'rareOverlay', 'sysOverlay', 'valOverlay']) if (ctx[k]) ctx[k].apply(); // las ventanas de overlay cambian de idioma al momento
    if (group === 'overlayAvoid' && ctx.overlayLayout) ctx.overlayLayout.changed();
    if (key === 'rareRules' && ctx.engine) ctx.engine.setRareRules(prefs().rareRules);
    if (key === 'bgsAuto' && ctx.engine) ctx.engine.changed();
    return prefs();
  });
  // Pantallas conectadas: para mover la ventana a otra
  const displayList = () => {
    const prim = screen.getPrimaryDisplay().id;
    const cur = ctx.win && !ctx.win.isDestroyed() ? screen.getDisplayMatching(ctx.win.getBounds()).id : null;
    return screen.getAllDisplays().sort((a, b) => a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y)
      .map((d, i) => ({ id: d.id, n: i + 1, label: d.label || '', width: d.size.width, height: d.size.height, scale: d.scaleFactor, primary: d.id === prim, current: d.id === cur }));
  };
  handle('ed:displays', () => displayList());
  handle('ed:display-move', (_e, id) => {
    const d = screen.getAllDisplays().find((x) => x.id === Number(id));
    if (!d || !ctx.win || ctx.win.isDestroyed()) return displayList();
    const full = ctx.win.isFullScreen();
    if (full) ctx.win.setFullScreen(false);
    if (ctx.win.isMaximized()) ctx.win.unmaximize();
    ctx.win.setBounds(d.workArea);
    ctx.win.maximize();
    if (full) setTimeout(() => ctx.win.setFullScreen(true), 300);
    saveBounds(ctx.win);
    return displayList();
  });
  // Controles: importar un .binds, volver al preset activo del juego, releer, abrir carpeta
  handle('ed:binds-import', async () => {
    const def = ctx.controls.folder || binds.defaultBindingsFolder();
    const r = await dialog.showOpenDialog(ctx.win, { title: 'Elige tu archivo de controles de Elite Dangerous', defaultPath: fs.existsSync(def) ? def : app.getPath('home'), filters: [{ name: 'Controles de Elite Dangerous', extensions: ['binds'] }], properties: ['openFile'] });
    if (r.canceled || !r.filePaths[0]) return { ok: false, canceled: true };
    const test = binds.loadFile(r.filePaths[0]);
    if (test.error) return { ok: false, error: test.error };
    ctx.settings.bindsFile = r.filePaths[0]; saveSettings(); loadControls();
    return { ok: true };
  });
  handle('ed:binds-auto', () => { delete ctx.settings.bindsFile; saveSettings(); loadControls(); return true; });
  handle('ed:binds-reload', () => { loadControls(); return true; });
  handle('ed:binds-folder', () => {
    const f = ctx.controls.folder || binds.defaultBindingsFolder();
    return fs.existsSync(f) ? shell.openPath(f) : 'No existe la carpeta';
  });
  // Carrier para Twitch: el archivo de texto que lee el bot del chat (app/carrier-twitch.js)
  handle('ed:carrier-twitch', () => ctx.carrierTwitch.info());
  handle('ed:carrier-twitch-now', () => { ctx.carrierTwitch.write(true); return ctx.carrierTwitch.info(); });
  handle('ed:carrier-twitch-file', async () => {
    const r = await dialog.showSaveDialog(ctx.win, { title: 'Dónde guardar el archivo del carrier', defaultPath: ctx.carrierTwitch.info().file, filters: [{ name: 'Texto', extensions: ['txt'] }] });
    if (r.canceled || !r.filePath) return ctx.carrierTwitch.info();
    ctx.settings.carrierTwitch = { ...(ctx.settings.carrierTwitch || {}), file: r.filePath };
    saveSettings(); ctx.carrierTwitch.write(true);
    return ctx.carrierTwitch.info();
  });
  handle('ed:bodies', () => bodyInfo);
}

module.exports = { register };
