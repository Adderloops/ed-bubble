'use strict';

/**
 * Prepara la carpeta que se empaqueta en el instalador (app/dist/stage).
 *
 * La app usa código de fuera de app/ (core/), así
 * que se copia todo con la misma estructura del repo y un package.json raíz
 * que apunta a app/main.js.
 */

const fs = require('fs');
const path = require('path');

const repo = path.join(__dirname, '..', '..');
const appDir = path.join(repo, 'app');
const stage = path.join(appDir, 'dist', 'stage');

const copy = (rel, filter) => fs.cpSync(path.join(repo, rel), path.join(stage, rel), { recursive: true, filter: filter || (() => true) });

fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });

// app/ sin dependencias de desarrollo, pruebas ni salidas de compilación
for (const f of ['main.js', 'preload.js', 'webserver.js', 'updater.js', 'overlay.js', 'overlay-layout.js', 'carrier-twitch.js', 'foreground.js', 'mousewatch.js', 'ipc', 'package.json', 'renderer']) copy(path.join('app', f));
// Tipos de letra: dentro de renderer/, porque electron-builder quita de node_modules lo que no
// está en las dependencias del package.json del stage (y sin ellos la app usa letras más anchas
// y los paneles se descuadran)
fs.cpSync(path.join(appDir, 'node_modules', '@fontsource'), path.join(stage, 'app', 'renderer', 'fontsource'), { recursive: true });
for (const page of ['index.html', 'overlay.html', 'overlay-radar.html', 'overlay-brujula.html', 'overlay-exo.html', 'overlay-rare.html', 'overlay-sistema.html', 'overlay-valiosos.html', 'overlay-aviso.html']) { // la ventana principal y las de los overlays
  const idx = path.join(stage, 'app', 'renderer', page);
  const html = fs.readFileSync(idx, 'utf8');
  if (!html.includes('../node_modules/@fontsource/')) throw new Error(`[stage] ${page} ya no enlaza los tipos de letra de node_modules`);
  fs.writeFileSync(idx, html.split('../node_modules/@fontsource/').join('fontsource/'));
}
copy('core');
for (const f of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) copy(f);

const pkg = JSON.parse(fs.readFileSync(path.join(appDir, 'package.json'), 'utf8'));
fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify({
  name: pkg.name, productName: 'ED BUBBLE', version: pkg.version, description: pkg.description,
  author: pkg.author, license: pkg.license, main: 'app/main.js',
}, null, 2));
console.log(`[stage] ${stage}`);
