'use strict';

/* ED BUBBLE · canales IPC: enlaces del usuario. Código movido tal cual desde main.js (C2: trocear main.js); lo compartido llega por ctx. */

const path = require('path');
const fs = require('fs');
const { writeAtomic } = require('../../core/atomic');
const { app, dialog, shell, nativeImage } = require('electron');
const linkLib = require('../../core/links');

function register(ctx) {
  const { handle, logLine } = ctx;
  const LINKS_FILE = path.join(app.getPath('userData'), 'links.json');
  const ICON_DIR = path.join(app.getPath('userData'), 'linkicons');
  const readLinks = () => { try { const l = JSON.parse(fs.readFileSync(LINKS_FILE, 'utf8')); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const writeLinks = (l) => { try { writeAtomic(LINKS_FILE, JSON.stringify(l, null, 1)); } catch (e) { logLine(`[accesos] no se guardan: ${e.message}`); } };
  const iconData = (f) => { try { return f ? `data:image/png;base64,${fs.readFileSync(path.join(ICON_DIR, path.basename(f))).toString('base64')}` : null; } catch (e) { return null; } };
  const saveIcon = (id, img) => {
    if (!img || img.isEmpty()) return null;
    fs.mkdirSync(ICON_DIR, { recursive: true });
    const f = `${String(id).replace(/[^a-z0-9]/gi, '')}.png`;
    const sz = img.getSize(); const r = img.resize(sz.width >= sz.height ? { width: Math.min(128, sz.width) } : { height: Math.min(128, sz.height) });
    fs.writeFileSync(path.join(ICON_DIR, f), r.toPNG());
    return f;
  };
  handle('ed:links', () => readLinks().map((l) => ({ ...l, iconData: iconData(l.icon) })));
  // Desde la tablet (e.web) solo se guardan accesos web http/https: nunca programas ni archivos (ver core/links.js)
  handle('ed:link-save', (e, link) => {
    const list = readLinks();
    const r = linkLib.planSave(link, list, { web: !!(e && e.web) });
    if (!r.ok) { if (e && e.web) logLine(`[accesos] tablet ${e.ip || ''}: guardado rechazado (${r.error})`); return r; }
    const l = r.link; const i = list.findIndex((x) => x.id === l.id);
    if (i >= 0) list[i] = l; else list.push(l);
    writeLinks(list);
    return { ok: true, id: l.id };
  });
  handle('ed:link-delete', (_e, id) => {
    id = linkLib.cleanId(id);
    const list = readLinks(); const l = list.find((x) => x.id === id);
    if (l && l.icon) { try { fs.unlinkSync(path.join(ICON_DIR, path.basename(l.icon))); } catch (e) { /* ya no está */ } }
    writeLinks(list.filter((x) => x.id !== id));
    return true;
  });
  handle('ed:link-move', (_e, id, d) => {
    id = linkLib.cleanId(id);
    const list = readLinks(); const i = list.findIndex((x) => x.id === id); const j = i + (d > 0 ? 1 : -1);
    if (i < 0 || j < 0 || j >= list.length) return false;
    [list[i], list[j]] = [list[j], list[i]]; writeLinks(list); return true;
  });
  handle('ed:link-open', async (_e, id) => {
    const l = readLinks().find((x) => x.id === id);
    if (!l) return { ok: false, error: 'Acceso no encontrado' };
    if (l.kind === 'url') { if (!/^https?:\/\//i.test(l.target)) return { ok: false, error: 'Dirección no válida' }; shell.openExternal(l.target); return { ok: true }; }
    if (!fs.existsSync(l.target)) return { ok: false, error: 'El programa o archivo ya no está en esa ruta' };
    const err = await shell.openPath(l.target);
    return err ? { ok: false, error: err } : { ok: true };
  });
  // elegir un programa o archivo: devuelve la ruta y su icono de Windows (si lo tiene)
  handle('ed:link-pick-file', async (_e, id) => {
    const r = await dialog.showOpenDialog(ctx.win, { title: 'Elige el programa o archivo', defaultPath: process.env.ProgramFiles || app.getPath('home'), properties: ['openFile'] });
    if (r.canceled || !r.filePaths[0]) return null;
    const file = r.filePaths[0];
    let icon = null;
    try { icon = saveIcon(id, await app.getFileIcon(file, { size: 'large' })); } catch (e) { /* sin icono */ }
    return { target: file, name: path.basename(file).replace(/\.(exe|lnk|url|bat|cmd)$/i, ''), icon, iconData: iconData(icon) };
  });
  handle('ed:link-pick-icon', async (_e, id) => {
    const r = await dialog.showOpenDialog(ctx.win, { title: 'Elige una imagen para el icono', defaultPath: app.getPath('pictures'), filters: [{ name: 'Imágenes', extensions: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'ico', 'webp'] }], properties: ['openFile'] });
    if (r.canceled || !r.filePaths[0]) return null;
    const icon = saveIcon(id, nativeImage.createFromPath(r.filePaths[0]));
    return icon ? { icon, iconData: iconData(icon) } : { error: 'No he podido leer esa imagen' };
  });
}

module.exports = { register };
