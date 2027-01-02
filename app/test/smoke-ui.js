'use strict';

/**
 * Prueba de humo de la interfaz (C7): carga app/renderer (index.html y todos sus scripts) en jsdom con un snapshot de ejemplo del
 * motor y pinta TODAS las secciones de SECTIONS en cada skin, sin Electron ni el juego.
 *
 * Falla si:
 *  - render() lanza (la app lo captura con reportError → «Error al pintar …» en la cabecera),
 *  - hay excepciones sin capturar o console.error mientras se pinta,
 *  - una sección no pinta nada.
 *
 * Qué NO comprueba: desbordes y medidas (jsdom no tiene layout; eso sería una fase 2 con un navegador real).
 *
 * Ejecutar: node app/test/smoke-ui.js   (también se ejecuta dentro de `npm test` de la raíz)
 * Necesita jsdom (devDependency de app/: `npm install` en app/). Sin jsdom se salta, salvo en CI (CI=true), donde falla.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

let JSDOM;
try { ({ JSDOM } = require('jsdom')); } catch (e) {
  if (process.env.CI) { console.log('FALLA  smoke-ui: falta jsdom (npm ci en app/)'); process.exit(1); }
  console.log('smoke-ui: se salta (falta jsdom; ejecuta `npm install` en app/ para activarla)');
  process.exit(0);
}

const model = require('../../core/model');
const derive = require('../../core/derive');

const t0 = Date.now();
const RENDERER = process.env.SMOKE_RENDERER || path.join(__dirname, '..', 'renderer'); // SMOKE_RENDERER: solo para comprobar que la prueba detecta errores

const { SNAPSHOTS, PREFS, REAL } = require('./ui-fixtures');

function makeApi(win, log, snap, loops) {
  const resolved = (v) => () => Promise.resolve(v);
  const known = {
    log: (m) => { log.push(String(m)); },
    snapshot: resolved(snap), settings: resolved({ ...PREFS }), setSetting: resolved({ ...PREFS }),
    controls: resolved(REAL.controls),
    displays: resolved([]), info: resolved({ version: '0.7.0', journalFolder: '', log: '' }), eddnStatus: resolved(null), webInfo: resolved(null), obsInfo: resolved(require('./ui-fixtures').OBS_INFO),
    bodies: resolved({}), skull: resolved(null), here: resolved(null), links: resolved([]), commodityList: resolved(REAL.commodityList),
    shipData: resolved(REAL.shipData), builds: resolved([]), recipes: resolved(REAL.recipes), colCosts: resolved(REAL.colCosts),
    clipboardRead: resolved(''), copy: resolved(true), open: resolved(true),
  };
  const calls = {};
  return new Proxy(known, {
    get(t, k) {
      if (k === 'isWeb') return known.__web === true ? true : undefined; // la prueba de Ajustes lo activa para ver la pantalla de la tablet
      if (typeof k !== 'string' || k === 'then' || k === 'webLocal') return undefined;
      if (/^on[A-Z]/.test(k)) return () => {}; // suscripciones: no hacen nada
      const f = k in t ? t[k] : () => Promise.resolve(null);
      // Una petición que se repite sin parar (render → petición → render…) es un bucle: se corta y se avisa.
      return (...a) => {
        calls[k] = (calls[k] || 0) + 1;
        if (calls[k] === 400) loops.push(`la interfaz llama sin parar a edbubble.${k}() (más de 400 veces: bucle de peticiones)`);
        if (calls[k] > 400) return new Promise(() => {});
        return f(...a);
      };
    },
  });
}

/* ---------- carga de la interfaz ---------- */
function load(snap, size) {
  const html = fs.readFileSync(path.join(RENDERER, 'index.html'), 'utf8')
    .replace(/<script[^>]*src=[^>]*><\/script>/g, '').replace(/<link[^>]*>/g, '');
  const errors = []; const log = []; const loops = [];
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' });
  const w = dom.window;
  Object.defineProperty(w, 'innerWidth', { value: size[0], configurable: true });
  Object.defineProperty(w, 'innerHeight', { value: size[1], configurable: true });
  w.edbubble = makeApi(w, log, snap, loops);
  w.console.error = (...a) => { errors.push(`console.error: ${a.map(String).join(' ')}`); };
  w.addEventListener('error', (ev) => errors.push(`excepción: ${(ev.error && ev.error.stack) || ev.message}`));
  w.addEventListener('unhandledrejection', (ev) => errors.push(`promesa: ${(ev.reason && ev.reason.stack) || ev.reason}`));
  if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  const ctx = dom.getInternalVMContext();
  const run = (code, file) => new vm.Script(code, { filename: file }).runInContext(ctx);
  // Los scripts de la interfaz, en el orden de index.html (comparten el ámbito global como en el navegador)
  const scripts = [...fs.readFileSync(path.join(RENDERER, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]).filter((f) => !/^web\//.test(f));
  if (!scripts.length) throw new Error('index.html no carga ningún script');
  for (const f of scripts) run(fs.readFileSync(path.join(RENDERER, f), 'utf8'), f);
  return { dom, w, run, errors, log, loops };
}

/* ---------- ejecución ---------- */
const SKIN_IDS = [null];
const problems = [];
let renders = 0;

async function tick(w) { await new Promise((r) => w.setTimeout(r, 0)); }

(async () => {
  const sizes = { horizontal: [1920, 1080], vertical: [1080, 1920] };
  for (const [stateName, mk] of SNAPSHOTS) {
    for (const [orient, size] of Object.entries(sizes)) {
      const snap = mk();
      const { dom, w, run, errors, log, loops } = load(snap, size);
      await tick(w); // deja pasar los .then() del arranque
      const sections = run('SECTIONS.filter((s) => s.id).map((s) => s.id)');
      const skins = run('SKINS.map((s) => s.id)');
      if (sections.length < 20) problems.push(`${stateName}: solo hay ${sections.length} secciones en SECTIONS`);
      // vertical: solo con la skin por defecto y una Scify (el diseño cambia, no el aspecto)
      const skinList = orient === 'vertical' ? ['aura', 'nave'] : skins;
      for (const skin of skinList) {
        for (const sec of sections) {
          const before = errors.length + log.length;
          let html = '';
          try {
            html = run(`ui.prefs = { ...ui.prefs, skin: ${JSON.stringify(skin)} }; ui.section = ${JSON.stringify(sec)}; ui.screenHtml = null; render(); document.getElementById('screen').innerHTML`);
            await tick(w);
          } catch (e) { problems.push(`[${stateName} · ${orient} · ${skin} · ${sec}] render lanzó: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); continue; }
          renders += 1;
          const alerts = run("(document.getElementById('hdr-alerts') || {}).textContent || ''");
          const newErr = [...errors, ...log].slice(before);
          for (const m of newErr) problems.push(`[${stateName} · ${orient} · ${skin} · ${sec}] ${m.split('\n').slice(0, 3).join(' | ')}`);
          if (/Error al pintar/.test(alerts)) problems.push(`[${stateName} · ${orient} · ${skin} · ${sec}] la cabecera dice «Error al pintar»`);
          if (!html || html.length < 50) problems.push(`[${stateName} · ${orient} · ${skin} · ${sec}] la sección no pintó nada`);
        }
      }
      // «Trazar ruta» a un sistema sin estación (Ruta de ingenieros) y luego atracar: ninguna pantalla puede romperse
      {
        const before = errors.length + log.length;
        run("ui.finalDest = null; document.body.insertAdjacentHTML('beforeend', '<button id=\"tp\" data-trplot=\"1\" data-sys=\"Deciat\"></button>')");
        w.document.getElementById('tp').dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true }));
        w.document.getElementById('tp').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
        run("ui.finalDest = ui.finalDest || { station: null, system: 'Deciat' }; ui.snap.state.location.docked = true; ui.snap.state.location.station = 'Farseer Inc'; ui.section = 'equipo'; ui.screenHtml = null; render()");
        renders += 1;
        for (const m of [...errors, ...log].slice(before)) problems.push(`[${stateName} · ${orient} · destino sin estación] ${m.split('\n').slice(0, 3).join(' | ')}`);
        if (/Error al pintar/.test(run("(document.getElementById('hdr-alerts') || {}).textContent || ''"))) problems.push(`[${stateName} · ${orient} · destino sin estación] la cabecera dice «Error al pintar»`);
        run("ui.finalDest = null; document.getElementById('tp').remove()");
      }
      // Importar una ruta (CSV y JSON de Spansh) con el formulario «Nueva ruta…» abierto y otra ruta ya guardada: debe salir la importada
      if (orient === 'horizontal' && stateName === 'comandante atracado') {
        const tag = `[${stateName} · ${orient} · importar ruta]`; const doc = w.document; const eb0 = errors.length + log.length;
        const { parseRoute } = require('../../core/routeimport');
        const FILES = [
          ['CSV', 'System Name,Distance,Distance Remaining,Neutron Star,Jumps\nSol,0,120,No,0\nAlpha Test,60,60,Yes,1\nDestino CSV,60,0,No,1\n', 'ruta.csv', 'Destino CSV'],
          ['JSON', JSON.stringify({ result: { range: 40, system_jumps: [{ system: 'Sol', jumps: 0, distance_left: 90 }, { system: 'Beta Test', jumps: 2, neutron_star: true, distance_left: 45, distance_jumped: 45 }, { system: 'Destino JSON', jumps: 1, distance_left: 0, distance_jumped: 45 }] } }), 'ruta.json', 'Destino JSON'],
        ];
        for (const [kind, text, fname, dest] of FILES) {
          snap.state.neutron = { from: 'Sol', to: 'Ruta Vieja', range: 40, jumps: [{ system: 'Sol', jumps: 0, left: 10 }, { system: 'Ruta Vieja', jumps: 1, left: 0 }], reached: 0, kind: 'neutron' };
          snap.view = derive.view(snap.state);
          w.edbubble.routeImport = () => { const p = parseRoute(text, fname); snap.state.neutron = { ...p.route, reached: 0 }; snap.view = derive.view(snap.state); return Promise.resolve({ ok: true, format: p.format, count: p.route.jumps.length, to: p.route.to }); };
          run("ui.prefs = { ...ui.prefs, skin: 'aura' }; ui.section = 'navegacion'; ui.navTab = 'spansh'; ui.nr = null; if (ui.sp) ui.sp.editing = false; ui.screenHtml = null; render();");
          const nb = doc.querySelector('[data-sp="new"]'); if (!nb) { problems.push(`${tag} ${kind}: no hay botón «Nueva ruta…»`); continue; }
          nb.dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true })); // abre el formulario con la ruta guardada
          if (!doc.querySelector('[data-sp="back"]')) problems.push(`${tag} ${kind}: no se abrió el formulario «Nueva ruta…»`);
          const btn = doc.querySelector('[data-routeimport]');
          if (!btn) { problems.push(`${tag} ${kind}: no hay botón de importar en el formulario`); continue; }
          btn.dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true }));
          await tick(w); await tick(w);
          const scr = doc.getElementById('screen').innerHTML;
          if (doc.querySelector('[data-sp="back"]') || !scr.includes(`Ruta a ${dest}`)) problems.push(`${tag} ${kind}: tras importar no sale la ruta importada («Ruta a ${dest}»); sigue el formulario o la ruta vieja`);
          if (scr.includes('Ruta Vieja')) problems.push(`${tag} ${kind}: tras importar sigue saliendo la ruta anterior`);
          if (!/FSD Boost/.test(scr) || !/Supercharged/.test(scr)) problems.push(`${tag} ${kind}: falta el aviso de «FSD Boost › Supercharged» antes de trazar`);
          if (!/Trazar el (siguiente punto|punto al que vas)/.test(scr)) problems.push(`${tag} ${kind}: el botón principal no traza el siguiente punto`);
          if (/Trazar ruta hasta el destino final/.test(scr)) problems.push(`${tag} ${kind}: sigue el botón «Trazar ruta hasta el destino final»`);
          if (!/title="Distancia del salto hasta este sistema"/.test(scr) || !/title="Distancia del salto"/.test(scr)) problems.push(`${tag} ${kind}: faltan las distancias (al) en la lista de la ruta de Spansh y en el siguiente punto`);
          const tabs = [...doc.querySelectorAll('[data-navtab]')].map((x) => x.dataset.navtab);
          if (tabs[0] !== 'spansh') problems.push(`${tag} ${kind}: la pestaña de Spansh no es la primera con una ruta activa (${tabs.join(',')})`);
          run("ui.navTab = 'route'; ui.screenHtml = null; render();");
          if (!/ESTA ES LA RUTA DEL JUEGO, NO LA DE SPANSH/.test(doc.getElementById('screen').innerHTML)) problems.push(`${tag} ${kind}: la pestaña «Ruta del juego» no avisa de que no es la de Spansh`);
        }
        snap.state.neutron = null; snap.view = derive.view(snap.state);
        for (const m of [...errors, ...log].slice(eb0)) problems.push(`${tag} ${m.split('\n').slice(0, 3).join(' | ')}`);
      }
      // Ajustes con categorías: cada una pinta, el buscador filtra, y un ajuste de la paleta abre su categoría
      {
        const tag = `[${stateName} · ${orient} · Ajustes]`; const doc = w.document; const eb0 = errors.length + log.length;
        const pane = () => (doc.getElementById('set-pane') || {}).innerHTML || '';
        const render1 = (js) => { run(js); return pane(); };
        for (const web of [false, true]) {
          w.edbubble.__web = web;
          render1("ui.section = 'ajustes'; ui.setCat = 'salto'; ui.setQ = ''; ui.screenHtml = null; render();");
          const ids = [...doc.querySelectorAll('button[data-setcat]')].map((b) => b.dataset.setcat);
          if (ids.length < (web ? 6 : 8)) problems.push(`${tag}${web ? ' (tablet)' : ''} solo hay ${ids.length} categorías`);
          for (const id of ids) {
            run(`ui.setCat = ${JSON.stringify(id)}; ui.setQ = ''; ui.screenHtml = null; render();`);
            const h = pane();
            if (h.length < 200) problems.push(`${tag}${web ? ' (tablet)' : ''} la categoría ${id} no pinta nada`);
            if (!doc.querySelector(`button[data-setcat="${id}"].on`)) problems.push(`${tag} la categoría ${id} no queda marcada`);
          }
          // la búsqueda filtra (sin tildes) y agrupa por categoría
          run("ui.setQ = 'ORBITA'; ui.screenHtml = null; render();");
          const hq = pane();
          if (!/Órbita planetaria/.test(hq) || /Combate<\/span><span class="soft"/.test(hq)) problems.push(`${tag} la búsqueda «ORBITA» no filtra bien`);
          run("ui.setQ = 'zzzqq'; ui.screenHtml = null; render();");
          if (!/Ningún ajuste coincide/.test(pane())) problems.push(`${tag} la búsqueda sin resultados no avisa`);
          run("ui.setQ = 'skin'; ui.screenHtml = null; render();");
          if (!doc.getElementById('skin-select')) problems.push(`${tag} buscar «skin» no muestra el selector de aspecto`);
          run("ui.setQ = ''; ui.setCat = 'aspecto'; ui.screenHtml = null; render();");
          for (const id of ['skin-select', 'font-select', 'btn-select', 'frame-select']) if (!doc.getElementById(id)) problems.push(`${tag} falta #${id} en Aspecto`);
          if (!web) { run("ui.setCat = 'pantalla'; ui.screenHtml = null; render();"); if (!doc.getElementById('layout-select') || !doc.querySelector('[data-set="fullscreen"]')) problems.push(`${tag} Pantalla sin layout-select o pantalla completa`); }
          // desde la paleta: «ajuste» → categoría correcta
          run("ui.section = 'puente'; ui.setCat = 'salto'; ui.setQ = 'algo'; render();");
          run("gotoOpen()"); const inp = doc.getElementById('goto-input'); inp.value = web ? 'vibrar' : 'solo indicadores'; inp.dispatchEvent(new w.Event('input', { bubbles: true }));
          inp.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
          const want = web ? 'tablet' : 'pantalla';
          if (run('ui.section') !== 'ajustes' || run('ui.setCat') !== want || run('ui.setQ') !== '') problems.push(`${tag}${web ? ' (tablet)' : ''} la paleta no abre la categoría ${want} (${run('ui.section')}/${run('ui.setCat')})`);
          if (!doc.querySelector(web ? '[data-set="haptics"]' : '[data-set="onlyActive"]')) problems.push(`${tag}${web ? ' (tablet)' : ''} la fila del ajuste no está tras abrir desde la paleta`);
          w.edbubble.__web = false;
        }
        run("ui.section = 'puente'; ui.setCat = 'salto'; ui.setQ = ''; ui.screenHtml = null; render();");
        for (const m of [...errors, ...log].slice(eb0)) problems.push(`${tag} ${m.split('\n').slice(0, 3).join(' | ')}`);
      }
      // Idioma: la pregunta de la primera vez, el cambio de idioma de la app al instante y el aviso de que no coinciden
      {
        const tag = `[${stateName} · ${orient} · Idioma]`; const doc = w.document; const eb0 = errors.length + log.length;
        const click = (sel) => { const b = doc.querySelector(sel); if (!b) { problems.push(`${tag} no existe ${sel}`); return; } b.click(); };
        run("ui.section = 'puente'; ui.prefs = { ...ui.prefs, langAsked: false, lang: 'es', gameLang: 'auto' }; ui.snap.state.gameLang = { code: 'en', raw: 'English/UK' }; ui.langDismissed = false; render();");
        if (!run('LANGQ.open') || !doc.querySelector('#lang [role=dialog]')) problems.push(`${tag} la pregunta no sale en el primer arranque`);
        else {
          if (run('LANGQ.game') !== 'en' || run('LANGQ.app') !== 'en') problems.push(`${tag} no viene marcada con el idioma del diario (${run('LANGQ.game')}/${run('LANGQ.app')})`);
          if (run('SETUP.open') || run('NOV.open')) problems.push(`${tag} salen otras ventanas encima de la pregunta`);
          click('#lang [data-lang-game="es"]'); if (run('LANGQ.app') !== 'es') problems.push(`${tag} la app no sigue al idioma del juego`);
          click('#lang [data-lang-app="en"]'); click('#lang [data-lang-game="en"]'); click('#lang [data-lang-game="es"]');
          if (run('LANGQ.app') !== 'en') problems.push(`${tag} elegir el idioma del juego pisa lo que ya se eligió para la app`);
          if (!/deben coincidir/.test(doc.getElementById('lang').textContent)) problems.push(`${tag} falta el aviso de que app y juego deben coincidir`);
          click('#lang [data-lang-ok]');
          if (run('LANGQ.open') || run('ui.prefs.langAsked') !== true || run('ui.prefs.lang') !== 'en' || run('ui.prefs.gameLang') !== 'es') problems.push(`${tag} «Continuar» no guarda las respuestas (${run('JSON.stringify([ui.prefs.langAsked, ui.prefs.lang, ui.prefs.gameLang])')})`);
          if (!doc.getElementById('lang').hidden || doc.getElementById('lang').children.length) problems.push(`${tag} tras contestar queda el velo`);
        }
        // app en inglés: menú y cabecera traducidos; juego en español: aviso en Ajustes con el botón para igualarlos
        run("ui.prefs = { ...ui.prefs, lang: 'en', gameLang: 'es', langAsked: true }; ui.section = 'ajustes'; ui.setCat = 'idioma'; ui.setQ = ''; ui.screenHtml = null; render();");
        const rail = doc.getElementById('rail').textContent; const hs = doc.getElementById('hdr-settings').textContent;
        if (!/Command bridge/.test(rail) || /Puente de mando/.test(rail) || hs.trim() !== 'Settings') problems.push(`${tag} la app en inglés no traduce menú y cabecera (${hs.trim()})`);
        if (!doc.querySelector('[data-lang-now]')) problems.push(`${tag} sin aviso de que no coinciden app en inglés y juego en español`);
        else { click('[data-lang-now]'); if (run('ui.prefs.lang') !== 'es') problems.push(`${tag} el botón del aviso no pone la app en español`); }
        run('render()');
        if (!/Puente de mando/.test(doc.getElementById('rail').textContent) || doc.getElementById('hdr-settings').textContent.trim() !== 'Ajustes') problems.push(`${tag} al volver a español no vuelve el texto original`);
        if (doc.querySelector('[data-lang-now]')) problems.push(`${tag} el aviso sigue con app y juego en español`);
        run("ui.section = 'puente'; ui.setCat = 'salto'; ui.screenHtml = null; render();");
        for (const m of [...errors, ...log].slice(eb0)) problems.push(`${tag} ${m.split('\n').slice(0, 3).join(' | ')}`);
      }
      // Puesta a punto: ventana de primer arranque / novedades, categoría de Ajustes y paleta
      {
        const tag = `[${stateName} · ${orient} · Puesta a punto]`; const doc = w.document; const eb0 = errors.length + log.length;
        const open = () => !!run('SETUP.open'); const dlg = () => doc.querySelector('#setup [role=dialog]');
        const key = (target, init) => target.dispatchEvent(new w.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
        const reset = (seen, ver) => run(`ui.section = 'puente'; ui.prefs = { ...ui.prefs, setupSeenVersion: ${JSON.stringify(seen)} }; ui.info = { ...ui.info, version: ${JSON.stringify(ver)} }; ui.setupDismissed = false; ui.setupT0 = 1; ui.skull = { found: false, web: {} }; if (SETUP.open) setupClose(); ui.screenHtml = null; render();`);
        const allOk = () => run("ui.snap.state.connection.journal = true; ui.skull = { found: true, web: {} }; ui.controls = { ...ui.controls, preset: 'X', check: { ...ui.controls.check, problems: [] } };");
        // ya enseñada (versión actual) y sin versión nueva: no sale
        reset('0.7.0', '0.7.0'); if (open()) problems.push(`${tag} sale aunque ya se enseñó para esta versión`);
        // primer arranque con pendientes: sale como bienvenida
        reset('', '0.7.0');
        if (!open() || !dlg()) problems.push(`${tag} no sale en el primer arranque con comprobaciones pendientes`);
        else {
          const d = dlg().textContent;
          if (!/Bienvenido a ED BUBBLE/.test(d) || !/Ajustes > Puesta a punto/.test(d)) problems.push(`${tag} la bienvenida no tiene título o aviso`);
          if (!dlg().querySelector('[role=progressbar]')) problems.push(`${tag} la bienvenida no tiene barra de progreso`);
          if (!dlg().getAttribute('aria-labelledby') || dlg().getAttribute('aria-modal') !== 'true') problems.push(`${tag} faltan role=dialog / aria-modal / aria-labelledby`);
          if (doc.getElementById('screen').contains(doc.getElementById('setup'))) problems.push(`${tag} la ventana está dentro de #screen`);
          if (!doc.activeElement || !doc.getElementById('setup').contains(doc.activeElement)) problems.push(`${tag} el foco no está dentro de la ventana`);
          key(doc.activeElement, { key: 'Tab' }); if (!doc.getElementById('setup').contains(doc.activeElement)) problems.push(`${tag} Tab saca el foco de la ventana`);
          key(doc.body, { key: 'k', ctrlKey: true }); if (doc.getElementById('goto') && !doc.getElementById('goto').hidden) problems.push(`${tag} Ctrl K abre la paleta con la ventana abierta`);
          key(doc.activeElement, { key: 'Escape' });
          if (open()) problems.push(`${tag} Esc no cierra la ventana`);
          const ov = doc.getElementById('setup'); // cerrada, no puede quedar un velo que tape la app (un display en línea gana al atributo hidden)
          if (!ov.hidden || ov.style.display || ov.children.length) problems.push(`${tag} tras cerrar queda el velo: hidden=${ov.hidden}, display en línea='${ov.style.display}', hijos=${ov.children.length}`);
          if (run('ui.prefs.setupSeenVersion') !== '0.7.0') problems.push(`${tag} «Completar más tarde» no guarda la versión (${run('ui.prefs.setupSeenVersion')})`);
          run('render()'); if (open()) problems.push(`${tag} vuelve a salir tras cerrarla`);
        }
        // todo en orden: no sale aunque sea la primera vez
        reset('', '0.7.0'); allOk(); run('render()'); if (open()) problems.push(`${tag} sale con todo en orden`);
        // versión nueva con una comprobación nueva pendiente: «Novedades» solo con esa
        reset('0.7.0', '0.8.0'); allOk();
        run("SETUP_CHECKS.push({ id: 'prueba', title: 'Función nueva', since: '0.8.0', estado: () => ({ ok: false, dato: 'falta algo' }), accion: { label: 'Ir', sec: 'ajustes', cat: 'tablet' } }); render();");
        if (!open() || !/Novedades de la versión 0\.8\.0/.test((dlg() || { textContent: '' }).textContent)) problems.push(`${tag} no sale «Novedades de la versión 0.8.0» con una comprobación nueva pendiente`);
        else {
          if (doc.querySelectorAll('#setup .in').length !== 1) problems.push(`${tag} «Novedades» debe listar solo la comprobación nueva (${doc.querySelectorAll('#setup .in').length})`);
          if (dlg().querySelector('[role=progressbar]')) problems.push(`${tag} «Novedades» no debe llevar barra de progreso`);
          doc.querySelector('#setup [data-setupgo="prueba"]').click();
          if (open() || run('ui.section') !== 'ajustes' || run('ui.setCat') !== 'tablet') problems.push(`${tag} la acción de una fila no lleva a su categoría de Ajustes`);
        }
        run("SETUP_CHECKS.pop(); ui.setupDismissed = false;");
        // el cliente web de la tablet no la enseña
        w.edbubble.__web = true; reset('', '0.7.0'); if (open()) problems.push(`${tag} sale en el cliente web de la tablet`); w.edbubble.__web = false;
        // categoría de Ajustes: pinta, tiene el botón y «Repetir» reabre la bienvenida
        reset('0.7.0', '0.7.0'); allOk();
        run("ui.section = 'ajustes'; ui.setCat = 'puesta'; ui.setQ = ''; ui.screenHtml = null; render();");
        const pane = (doc.getElementById('set-pane') || {}).innerHTML || '';
        if (!/Repetir el asistente de bienvenida/.test(pane) || !/role="progressbar"/.test(pane)) problems.push(`${tag} la categoría «Puesta a punto» de Ajustes no pinta lista, barra y botón`);
        const rep = doc.querySelector('#set-pane [data-setup="repeat"]'); if (rep) rep.click();
        if (!open() || !/Bienvenido/.test((dlg() || { textContent: '' }).textContent)) problems.push(`${tag} «Repetir el asistente» no reabre la bienvenida`);
        run('render()'); if (!open()) problems.push(`${tag} la ventana abierta a mano se cierra sola al repintar`);
        key(doc.activeElement, { key: 'Escape' });
        // la paleta la encuentra
        run("ui.section = 'puente'; ui.screenHtml = null; render();");
        key(doc.body, { key: 'k', ctrlKey: true });
        const inp = doc.getElementById('goto-input'); inp.value = 'puesta'; inp.dispatchEvent(new w.Event('input', { bubbles: true }));
        const labels = [...doc.querySelectorAll('#goto-list .goto-lab')].map((x) => x.textContent);
        if (!labels.includes('Puesta a punto') || !labels.includes('Abrir puesta a punto')) problems.push(`${tag} la paleta no encuentra «Puesta a punto» y «Abrir puesta a punto» (${labels.join(', ')})`);
        key(inp, { key: 'Enter' });
        if (run('ui.section') !== 'ajustes' || run('ui.setCat') !== 'puesta') problems.push(`${tag} la paleta no abre Ajustes › Puesta a punto`);
        run("ui.section = 'puente'; ui.setCat = 'salto'; ui.setupDismissed = true; ui.screenHtml = null; render();");
        for (const m of [...errors, ...log].slice(eb0)) problems.push(`${tag} ${m.split('\n').slice(0, 3).join(' | ')}`);
      }
      // Motivo visible de los botones apagados (shared/motivos.js)
      {
        const tag = `[${stateName} · ${orient} · Motivo de los botones]`; const doc = w.document; const eb0 = errors.length + log.length;
        run("window.__ctl0 = ui.controls; ui.setupDismissed = true;");
        const pinta = (ctl, sec = 'vuelo') => { w.__ctl = ctl; run(`ui.controls = window.__ctl; ui.section = '${sec}'; ui.screenHtml = null; render();`); const sc = doc.getElementById('screen'); return { txt: sc.textContent, el: sc.querySelector('.motivo'), chips: [...sc.querySelectorAll('[data-act]')].filter((b) => b.disabled).length }; };
        const base = run('window.__ctl0') || { actions: {}, names: {}, check: { items: [], groups: [] } };
        const mk = (mut) => { const c = JSON.parse(JSON.stringify(base)); c.error = null; c.actions = c.actions || {}; c.check = c.check || { items: [], groups: [] }; mut(c); return c; };
        let r = pinta(null);
        if (!r.el || r.el.dataset.motivo !== 'cargando' || !/Cargando controles/.test(r.el.textContent) || r.el.querySelector('[data-motivogo]')) problems.push(`${tag} sin controles cargados debe decir «Cargando controles…» y sin botón`);
        r = pinta(mk((c) => { c.error = 'No encuentro los controles'; c.actions = {}; c.check = null; }));
        if (!r.el || r.el.dataset.motivo !== 'error' || !/No he podido leer tus controles/.test(r.el.textContent) || !/\.binds/.test(r.el.textContent)) problems.push(`${tag} con error de lectura falta el motivo «No he podido leer tus controles»`);
        if (!/sin leer/.test(doc.getElementById('screen').textContent) || /sin tecla/.test(doc.getElementById('screen').textContent)) problems.push(`${tag} con error de lectura los botones deben decir «sin leer», no «sin tecla»`);
        const go = doc.querySelector('#screen [data-motivogo]');
        if (!go) problems.push(`${tag} el error no lleva botón a Ajustes > Teclas`); else { go.click(); if (run('ui.section') !== 'ajustes' || run('ui.setCat') !== 'teclas') problems.push(`${tag} el botón del motivo no abre Ajustes > Teclas (${run('ui.section')}/${run('ui.setCat')})`); }
        r = pinta(mk((c) => { for (const k of Object.keys(c.actions)) { c.actions[k].available = true; c.actions[k].missing = []; } c.actions.heatsink = { ...c.actions.heatsink, label: 'Disipador de calor', available: false, missing: ['DeployHeatSink'] }; c.check.items = [{ action: 'DeployHeatSink', status: 'hotas' }]; }));
        if (!r.el || r.el.dataset.motivo !== 'falta' || !/Falta una tecla de teclado para «Disipador de calor»/.test(r.el.textContent) || !/mando o HOTAS/.test(r.el.textContent)) problems.push(`${tag} falta la tecla de una acción: motivo o detalle HOTAS incorrectos (${r.el ? r.el.textContent.replace(/\s+/g, ' ').slice(0, 120) : 'sin bloque'})`);
        if (r.chips !== 1 && r.el) problems.push(`${tag} solo debe quedar apagado el botón afectado (${r.chips})`);
        r = pinta(mk((c) => { for (const k of Object.keys(c.actions)) { c.actions[k].available = true; c.actions[k].missing = []; } c.actions.heatsink = { ...c.actions.heatsink, label: 'Disipador de calor', available: false, missing: ['DeployHeatSink'] }; c.check.items = [{ action: 'DeployHeatSink', status: 'unbound' }]; }));
        if (!/No tiene tecla de teclado asignada/.test(r.el ? r.el.textContent : '')) problems.push(`${tag} sin asignar debe decir «No tiene tecla de teclado asignada»`);
        r = pinta(mk((c) => { for (const k of Object.keys(c.actions)) { c.actions[k].available = true; c.actions[k].missing = []; } }));
        if (r.el) problems.push(`${tag} con todo en orden no debe mostrar motivo`);
        for (const sec of ['combate', 'camara']) { pinta(null, sec); }
        run("ui.controls = window.__ctl0; ui.section = 'puente'; ui.setCat = 'salto'; ui.screenHtml = null; render();");
        for (const m of [...errors, ...log].slice(eb0)) problems.push(`${tag} ${m.split('\n').slice(0, 3).join(' | ')}`);
      }
      // «Ir a…»: botón en la cabecera, paleta con Ctrl K, búsqueda, Enter navega, Esc cierra
      const errBefore = errors.length + log.length;
      try {
        const tag = `[${stateName} · ${orient} · Ir a…]`;
        const doc = w.document;
        run("ui.prefs = { ...ui.prefs, skin: 'aura' }; ui.section = 'puente'; ui.screenHtml = null; render();");
        const btn = doc.getElementById('hdr-goto');
        if (!btn) problems.push(`${tag} falta el botón #hdr-goto en la cabecera`);
        else if (btn.disabled || !/Ir a/.test(btn.textContent)) problems.push(`${tag} el botón de la cabecera no es «Ir a…» activo`);
        if (/>Audio</.test(doc.getElementById('stage').innerHTML)) problems.push(`${tag} sigue el botón «Audio»`);
        const key = (target, init) => target.dispatchEvent(new w.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
        const type = (text) => { const i = doc.getElementById('goto-input'); i.value = text; i.dispatchEvent(new w.Event('input', { bubbles: true })); };
        const opts = () => [...doc.querySelectorAll('#goto-list [role=option]')].map((o) => o.querySelector('.goto-lab').textContent);
        key(doc.body, { key: 'k', ctrlKey: true });
        const box = doc.getElementById('goto');
        if (!box || box.hidden) problems.push(`${tag} Ctrl K no abre la paleta`);
        else {
          if (box.parentElement.id === 'screen' || doc.getElementById('screen').contains(box)) problems.push(`${tag} la paleta está dentro de #screen`);
          if (!box.querySelector('[role=dialog][aria-label]') || !box.querySelector('[role=listbox]')) problems.push(`${tag} faltan role=dialog / listbox`);
          if (doc.getElementById('goto-input').getAttribute('aria-activedescendant') !== 'goto-o0') problems.push(`${tag} aria-activedescendant no apunta al primer resultado`);
          if (opts().length < 25) problems.push(`${tag} la paleta vacía solo lista ${opts().length} elementos`);
          type('col');
          const r = opts();
          if (r[0] !== 'Colonización') problems.push(`${tag} «col» no pone Colonización primero: ${r.slice(0, 4).join(', ')}`);
          type('orbita'); if (!opts().includes('Órbita planetaria')) problems.push(`${tag} «orbita» (sin tilde) no encuentra Órbita planetaria`);
          type('pdm'); if (opts()[0] !== 'Puente de mando') problems.push(`${tag} las iniciales «pdm» no encuentran Puente de mando`);
          type('ruta tra'); if (!opts().some((x) => /Ruta trazada/.test(x))) problems.push(`${tag} «ruta tra» no encuentra la pestaña Ruta trazada`);
          type('zzzzqq'); if (opts().length) problems.push(`${tag} una búsqueda sin sentido devuelve resultados`);
          type('col');
          key(doc.getElementById('goto-input'), { key: 'ArrowDown' }); key(doc.getElementById('goto-input'), { key: 'ArrowUp' });
          key(doc.getElementById('goto-input'), { key: 'Enter' });
          if (run('ui.section') !== 'colonizacion') problems.push(`${tag} Enter en «col» no lleva a Colonización (sección: ${run('ui.section')})`);
          if (!doc.getElementById('goto').hidden) problems.push(`${tag} la paleta sigue abierta tras Enter`);
          // pestaña: se llega con su estado
          key(doc.body, { key: 'P', ctrlKey: true, shiftKey: true });
          type('vigilados'); key(doc.getElementById('goto-input'), { key: 'Enter' });
          if (run('ui.section') !== 'powerplay' || run('ui.ppTab') !== 'watch') problems.push(`${tag} «vigilados» no abre Powerplay › Vigilados (${run('ui.section')}/${run('ui.ppTab')})`);
          // Esc cierra; con la paleta abierta el salto automático no mueve la sección
          key(doc.body, { key: 'k', ctrlKey: true });
          if (doc.getElementById('goto').hidden) problems.push(`${tag} no se reabre con Ctrl K`);
          key(doc.getElementById('goto-input'), { key: 'Escape' });
          if (!doc.getElementById('goto').hidden) problems.push(`${tag} Esc no cierra la paleta`);
          // ajuste: lleva a Ajustes
          key(doc.body, { key: 'k', ctrlKey: true }); type('pantalla completa'); key(doc.getElementById('goto-input'), { key: 'Enter' });
          if (run('ui.section') !== 'ajustes') problems.push(`${tag} «pantalla completa» no abre Ajustes`);
          // botón de la cabecera
          btn.click();
          if (doc.getElementById('goto').hidden) problems.push(`${tag} el botón «Ir a…» no abre la paleta`);
          key(doc.getElementById('goto-input'), { key: 'Escape' });
        }
      } catch (e) { problems.push(`[${stateName} · ${orient}] la paleta «Ir a…» lanzó: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); }
      for (const m of [...errors, ...log].slice(errBefore)) problems.push(`[${stateName} · ${orient} · Ir a…] ${m.split('\n').slice(0, 3).join(' | ')}`);
      // Repintar con algo escrito sin guardar (Minería › Zona, mineral, Ajustes › flota): el valor se conserva, y si el dato real cambia manda el real
      {
        const tag = `[${stateName} · ${orient} · borradores]`; const doc = w.document; const eb0 = errors.length + log.length;
        const fire = (el, t) => el.dispatchEvent(new w.Event(t, { bubbles: true }));
        run("ui.section = 'mineria'; ui.mineTab = 'surface'; ui.markOpen = false; ui.markZone = null; ui.mark = null; ui.screenHtml = null; render(); markAction('open')");
        const zone = doc.getElementById('mark-zone');
        if (!zone) { if (/^en el /.test(stateName)) problems.push(`${tag} no se pinta el campo Zona`); }
        else {
          zone.focus(); zone.value = '5x'; fire(zone, 'input'); // un number o un cursor mal restaurado rompían aquí el repintado
          if (zone.value !== '5') problems.push(`${tag} Zona acepta letras (${zone.value})`);
          for (let i = 0; i < 3; i++) run('ui.screenHtml = null; render()');
          const z2 = doc.getElementById('mark-zone');
          if (!z2 || z2.value !== '5') problems.push(`${tag} Zona pierde lo escrito al repintar (${z2 && z2.value})`);
          if (/Error al pintar/.test(run("(document.getElementById('hdr-alerts') || {}).textContent || ''"))) problems.push(`${tag} repintar con Zona enfocada rompe la pantalla`);
          // si el dato de fondo cambia (guardar, limpiar, otra zona detectada) lo escrito sin guardar NO se queda pegado: manda el dato nuevo
          doc.getElementById('mark-zone').value = '7'; run("ui.markZone = '9'; ui.screenHtml = null; render()");
          if (doc.getElementById('mark-zone').value !== '9') problems.push(`${tag} un valor sin guardar se queda pegado cuando cambia el dato real (${doc.getElementById('mark-zone').value})`);
          run("ui.markZone = '5'; ui.screenHtml = null; render()");
          // el mineral elegido en el desplegable aguanta un repintado sin pulsar nada
          const mi = doc.getElementById('mark-mineral'); mi.value = mi.options[mi.options.length - 1].value; fire(mi, 'change');
          const want = mi.value; run('ui.screenHtml = null; render()');
          if (doc.getElementById('mark-mineral').value !== want) problems.push(`${tag} el mineral elegido se pierde al repintar`);
          // al cerrar, la zona escrita se olvida y vuelve a seguir al dato real
          run("markAction('close'); markAction('open')");
          if (doc.getElementById('mark-zone').value === '5' && run('ui.markZone') != null) problems.push(`${tag} la zona escrita no se limpia al cerrar`);
          run("markAction('close')");
        }
        // un campo de Ajustes sin estado propio conserva lo escrito mientras la pantalla se repinta, pero no si su dato de fondo cambia
        run("ui.section = 'ajustes'; ui.setCat = 'salto'; ui.setQ = 'skull'; ui.screenHtml = null; render();");
        const sk = doc.getElementById('skull-url');
        if (!sk) problems.push(`${tag} no sale el campo de la flota en Ajustes`);
        else {
          sk.value = 'https://flota.example'; run("ui.eddnSt = { ...(ui.eddnSt || {}), probe: Math.random() }; ui.screenHtml = null; render()");
          if (doc.getElementById('skull-url').value !== 'https://flota.example') problems.push(`${tag} la URL de la flota se borra al repintar`);
        }
        run("ui.setQ = ''; ui.section = 'puente'; ui.screenHtml = null; render()");
        for (const m of [...errors, ...log].slice(eb0)) problems.push(`${tag} ${m.split('\n').slice(0, 3).join(' | ')}`);
      }
      // errores asíncronos del arranque o de los stubs (fuera de un render concreto)
      for (const m of loops) problems.push(`[${stateName} · ${orient}] ${m}`);
      dom.window.close();
    }
  }
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const uniq = [...new Set(problems)];
  if (uniq.length) {
    console.log(`  FALLA  smoke-ui: ${uniq.length} problemas en ${renders} pintados (${secs} s)`);
    for (const p of uniq.slice(0, 60)) console.log(`        ${p}`);
    if (uniq.length > 60) console.log(`        … y ${uniq.length - 60} más`);
    process.exit(1);
  }
  console.log(`  OK  smoke-ui: ${renders} pintados sin errores (${SNAPSHOTS.length} estados × secciones × skins, ${secs} s)`);
})().catch((e) => { console.log(`  FALLA  smoke-ui: ${e && e.stack ? e.stack : e}`); process.exit(1); });
