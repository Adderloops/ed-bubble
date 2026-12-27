---
name: verify
description: Comprueba ED BUBBLE de principio a fin (sintaxis, pruebas, interfaz, empaquetado, desbordes) sin lanzar Electron. Úsala tras cada cambio o commit.
---

# verify · comprobar ED BUBBLE

Ejecuta, desde la raíz del repo, `bash .claude/skills/verify/verify.sh` (o `VERIFY_RAPIDO=1 bash ...` para saltar la prueba de desbordes).
Sale con código 0 solo si todo pasa. **Nunca lances `npm start` / Electron en el PC del usuario**; esta skill no lo hace.

Pasos (el script los hace en orden):
1. `npm ci --ignore-scripts` en `app/` (jsdom, playwright; no descarga Electron).
2. Sintaxis: `node --check` de todos los `.js` versionados (excepto `android/` y `node_modules`).
3. `npm test`: ~212 pruebas del motor (`app/test/run-tests.js`) + smoke de interfaz en jsdom (`smoke-ui.js`: 6 estados × secciones × skins, sin errores de pintado).
4. Empaquetado: `node app/scripts/stage.js` y comprobación de que todos los `require('./...')` de la carpeta preparada existen (`comprobar-requires.js`), para detectar archivos que el instalador no llevaría.
5. Desbordes en Chromium real (Playwright, datos simulados) con un subconjunto: skins `aura` y `nave-green`, vista `ventana`. En CI corre la matriz completa.
6. `git status` igual que al empezar (las pruebas no deben tocar archivos del repo).

Qué NO se comprueba aquí (hay que probarlo en Windows): arrancar Electron de verdad, enviar teclas al juego, overlays sobre el juego, el instalador y el APK, el actualizador, la conexión real a Spansh/EDDN/Raven.
