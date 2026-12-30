'use strict';

/* ---------- Puesta a punto: ventana de bienvenida y de novedades ----------
   Sale al abrir la app por primera vez y, tras una actualización, solo si esa versión trae alguna comprobación nueva
   que aún está pendiente. Es la misma lista que se ve en Ajustes › Puesta a punto (que además la reabre cuando quieras).
   Solo en el PC: el cliente web de la tablet no la enseña.
   Para añadir una comprobación nueva: una entrada más en SETUP_CHECKS con la versión en la que aparece (`since`). */

/** Comprobaciones. `estado(snap, prefs)` devuelve { ok: true|false|null, dato } (null = solo informa, ni ✔ ni ○);
 *  `accion` lleva a donde se arregla (sec = sección; cat = categoría de Ajustes). */
const SETUP_CHECKS = [
  {
    id: 'journal', title: 'Carpeta del Journal encontrada', since: '0.7.0',
    estado: (snap) => {
      const c = snap.state.connection;
      return c.journal ? { ok: true, dato: c.journalFile ? String(c.journalFile).split(/[\\/]/).pop() : 'Leyendo tu diario del juego' }
        : { ok: false, dato: 'No encuentro Journal.*.log: abre el juego una vez o revisa la carpeta' };
    },
    accion: { label: 'Revisar', sec: 'ajustes', cat: 'datos' },
  },
  {
    id: 'juego', title: 'Juego detectado', since: '0.7.0',
    // El Journal no dice de forma fiable si es Odyssey, y un juego cerrado no es algo que se arregle aquí: solo informa.
    estado: (snap) => {
      const c = snap.state.connection;
      return c.status || c.lastEventAt ? { ok: null, dato: 'Elite Dangerous en marcha' } : { ok: null, dato: 'Se comprueba al abrir Elite Dangerous' };
    },
  },
  {
    id: 'teclas', title: 'Teclas leídas del archivo .binds', since: '0.7.0',
    estado: () => {
      const c = ui.controls || {};
      if (!c.check) return { ok: null, dato: c.error ? String(c.error) : 'Leyendo tus controles…' };
      const n = (c.check.problems || []).length;
      return n ? { ok: false, dato: `${n} ${n === 1 ? 'acción sin tecla o por revisar' : 'acciones sin tecla o por revisar'}` }
        : { ok: true, dato: c.preset ? `Preset ${c.preset}` : 'Todas las acciones tienen tecla' };
    },
    accion: { label: 'Ver teclas', sec: 'ajustes', cat: 'teclas' },
  },
  {
    id: 'skull', title: 'Skull Mining (EDMC)', since: '0.7.0',
    estado: () => {
      const k = ui.skull;
      if (!k) return { ok: null, dato: 'Buscando el plugin…' };
      return k.found ? { ok: true, dato: k.web && k.web.configured ? 'Plugin encontrado y sitios de la flota conectados' : 'Plugin encontrado' }
        : { ok: false, dato: 'No encuentro el plugin Skull Mining de EDMC (solo hace falta si minas con él)' };
    },
    accion: { label: 'Configurar', sec: 'mineria' },
  },
  {
    id: 'tablet', title: 'Tablet', since: '0.7.0',
    // Desactivada es una elección válida, no un pendiente.
    estado: (snap, prefs) => {
      const on = !!(prefs.web && prefs.web.enabled);
      if (!on) return { ok: null, dato: 'Desactivada (opcional): úsala para manejar la app con el dedo' };
      const n = ui.web && ui.web.clients ? ui.web.clients.length : 0;
      return n ? { ok: true, dato: `${n} ${n === 1 ? 'tablet conectada' : 'tablets conectadas'}` } : { ok: false, dato: 'Activada, pero ninguna tablet conectada' };
    },
    accion: { label: 'Emparejar', sec: 'ajustes', cat: 'tablet' },
  },
];

const SETUP = { open: false, mode: null, manual: false, html: '', prevFocus: null, back: null };

/** «0.7.0-beta.7» → [0, 7, 0] (los sufijos de prueba no cuentan). */
function setupVer(v) { const m = /^(\d+)\.(\d+)\.(\d+)/.exec(String(v || '')); return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0]; }
function setupNewer(a, b) { const x = setupVer(a); const y = setupVer(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; }

/** Estado de todas las comprobaciones con los datos de ahora. */
function setupRows() {
  if (!ui.snap) return [];
  return SETUP_CHECKS.map((c) => ({ c, st: c.estado(ui.snap, ui.prefs || {}) }));
}
const setupPending = (rows) => rows.filter((r) => r.st.ok === false);

/** ¿Hay que enseñar la ventana ahora? Devuelve { mode, rows } o null. */
function setupDue() {
  if (window.edbubble && window.edbubble.isWeb) return null;
  if (!ui.prefsLoaded || !ui.info || !ui.snap || ui.setupDismissed) return null;
  if (typeof langDue === 'function' && langDue()) return null; // primero la pregunta del idioma
  if (typeof novedadesBusy === 'function' && novedadesBusy()) return null; // primero las Novedades, luego esta ventana
  if (!ui.setupT0 || Date.now() - ui.setupT0 < 2500) return null; // los datos del arranque (controles, plugin, tablets) tardan un poco en llegar
  const seen = (ui.prefs && ui.prefs.setupSeenVersion) || '';
  const rows = setupRows().filter((r) => r.st.ok !== null && (!seen || setupNewer(r.c.since, seen)));
  if (!setupPending(rows).length) return null;
  return { mode: seen ? 'update' : 'welcome', rows };
}

function setupProgress(rows) {
  const real = rows.filter((r) => r.st.ok !== null);
  const done = real.filter((r) => r.st.ok).length;
  return { done, total: real.length, pct: real.length ? Math.round((done * 100) / real.length) : 100 };
}

/** Las filas de la lista (las mismas en la ventana y en Ajustes). */
function setupRowsHtml(rows) {
  return rows.map(({ c, st }) => {
    const glyph = st.ok === true ? '<span style="color:var(--green)" aria-label="Hecho">✔</span>' : st.ok === false ? '<span style="color:var(--amber)" aria-label="Pendiente">○</span>' : '<span style="color:var(--dim)" aria-label="Informativo">•</span>';
    const btn = c.accion && st.ok !== true ? `<button type="button" class="tab small" data-setupgo="${c.id}">${esc(c.id === 'tablet' && st.ok === null ? 'Activar' : c.accion.label)}</button>` : '';
    return `<div class="in" style="display:flex;align-items:center;gap:12px;padding:8px 12px;min-height:46px"><span style="width:22px;text-align:center;font-size:18px;flex:none">${glyph}</span>
      <span style="display:flex;flex-direction:column;gap:1px;min-width:0;flex:1"><span class="va" style="font-size:18px">${esc(c.title)}</span><span class="soft" style="font-size:13px">${esc(st.dato)}</span></span>${btn}</div>`;
  }).join('');
}
function setupBarHtml(rows) {
  const p = setupProgress(rows);
  return `<div style="display:flex;align-items:center;gap:10px"><div role="progressbar" aria-valuemin="0" aria-valuemax="${p.total}" aria-valuenow="${p.done}" aria-label="Progreso de la puesta a punto" style="flex:1;height:6px;border:1px solid var(--line2);border-radius:3px;overflow:hidden"><div style="width:${p.pct}%;height:100%;background:var(--cyan)"></div></div><span class="eb">${p.done} de ${p.total}</span></div>`;
}

function setupDialogHtml(mode, rows) {
  const ver = (ui.info && ui.info.version) || '';
  const welcome = mode === 'welcome';
  return `<section class="pn card" role="dialog" aria-modal="true" aria-labelledby="setup-title" aria-describedby="setup-help" style="width:720px;max-width:calc(100% - 60px);max-height:calc(100% - 60px);overflow-y:auto;gap:12px;box-shadow:0 18px 50px rgba(0,0,0,.7)">
    <span class="eb">Puesta a punto</span>
    <span class="ti" id="setup-title" style="font-size:22px">${welcome ? 'Bienvenido a ED BUBBLE' : `Novedades de la versión ${esc(ver)}`}</span>
    <span class="soft" id="setup-help" style="font-size:15px">${welcome ? 'Unas comprobaciones rápidas para dejar ED BUBBLE listo con tu juego.' : 'Esta versión añade funciones que necesitan un ajuste por tu parte.'}</span>
    ${setupRowsHtml(rows)}
    ${welcome ? setupBarHtml(rows) : ''}
    <span class="soft" style="font-size:14px;border-left:3px solid var(--amber);padding-left:10px">Si no lo completas ahora, siempre lo encontrarás en Ajustes &gt; Puesta a punto.</span>
    <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap">
      <button type="button" class="tab" data-setup="later">${welcome ? 'Completar más tarde' : 'Ahora no'}</button>
      <button type="button" class="tab on" data-setup="start">${welcome ? 'Empezar' : 'Revisar ajustes nuevos'}</button>
    </div></section>`;
}

/** Lista y botón para la categoría «Puesta a punto» de Ajustes. */
function setupCardHtml() {
  const rows = setupRows();
  const n = setupPending(rows).length;
  return `<section class="pn card" id="setup-card"><span class="ti" style="font-size:16px">Puesta a punto</span>
    <span class="soft" style="font-size:14px">Comprobaciones para dejar ED BUBBLE listo con tu juego. ${n ? `Quedan ${n} por revisar.` : 'Todo en orden.'}</span>
    ${setupRowsHtml(rows)}${setupBarHtml(rows)}
    <button type="button" class="tab" data-setup="repeat" style="align-self:flex-start">Repetir el asistente de bienvenida</button>${typeof tutSettingsHtml === 'function' ? tutSettingsHtml() : ''}</section>`;
}
const setupPendingCount = () => setupPending(setupRows()).length;

function setupBuild() {
  if (SETUP.back) return;
  const back = document.createElement('div');
  back.id = 'setup'; back.hidden = true;
  // el aspecto va en paleta.css (#setup): un display en línea anularía el atributo hidden y dejaría el fondo tapando la app
  $('stage').appendChild(back);
  SETUP.back = back;
}
function setupOpen(mode, rows, manual = false) {
  setupBuild();
  SETUP.open = true; SETUP.mode = mode; SETUP.manual = manual; SETUP.prevFocus = document.activeElement;
  SETUP.html = setupDialogHtml(mode, rows);
  SETUP.back.innerHTML = SETUP.html; SETUP.back.hidden = false;
  const first = SETUP.back.querySelector('[data-setup="start"]'); if (first) first.focus();
}
function setupClose() {
  if (!SETUP.open) return;
  SETUP.open = false; SETUP.back.hidden = true; SETUP.back.innerHTML = ''; SETUP.html = '';
  const p = SETUP.prevFocus; SETUP.prevFocus = null;
  if (p && p.isConnected && p !== document.body && p.focus) p.focus();
}
/** «Completar más tarde» / «Ahora no»: se da esta versión por enseñada y no vuelve a salir sola. */
function setupLater() { setupClose(); ui.setupDismissed = true; if (ui.info && ui.info.version) setPref('setupSeenVersion', ui.info.version); else render(); }
function setupGoto(sec, cat) {
  ui.setupDismissed = true; setupClose();
  if (cat) { ui.setCat = cat; ui.setQ = ''; }
  goSection(sec); render();
}

/** Desde renderNow(): abre la ventana si toca y mantiene al día sus datos mientras está abierta. */
function setupTick() {
  if (!ui.setupT0 && ui.snap) { ui.setupT0 = Date.now(); setTimeout(render, 2600); }
  const due = SETUP.open && SETUP.manual ? { rows: setupRows().filter((r) => r.st.ok !== null) } : setupDue(); // abierta a mano desde Ajustes: se queda aunque todo esté bien
  if (!SETUP.open) { if (due) setupOpen(due.mode, due.rows); return; }
  if (!due) { setupClose(); return; } // ya está todo en orden: se cierra sola
  const html = setupDialogHtml(SETUP.mode, due.rows);
  if (html === SETUP.html) return;
  const f = document.activeElement && document.activeElement.closest && document.activeElement.closest('#setup') ? document.activeElement.getAttribute('data-setup') || document.activeElement.getAttribute('data-setupgo') : null;
  SETUP.html = html; SETUP.back.innerHTML = html;
  if (f) { const el = SETUP.back.querySelector(`[data-setup="${f}"], [data-setupgo="${f}"]`); if (el) el.focus(); }
}

document.addEventListener('keydown', (ev) => {
  if (!SETUP.open || ev.isComposing) return;
  if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); setupLater(); return; }
  if (ev.key === 'Tab') { // el foco no sale de la ventana
    const els = [...SETUP.back.querySelectorAll('button')];
    if (!els.length) return;
    const i = els.indexOf(document.activeElement);
    ev.preventDefault(); ev.stopPropagation();
    els[(i + (ev.shiftKey ? els.length - 1 : 1)) % els.length].focus();
    return;
  }
  ev.stopPropagation(); // atajos como Ctrl K no actúan por debajo de la ventana
}, true);

document.addEventListener('click', (ev) => {
  const t = ev.target.closest && ev.target.closest('[data-setup], [data-setupgo]');
  if (!t) return;
  ev.preventDefault();
  const a = t.dataset.setup;
  if (a === 'later') { setupLater(); return; }
  if (a === 'start') { // «Empezar» / «Revisar ajustes nuevos»: se enseña la lista en Ajustes y se da por enseñada
    setupClose(); ui.setupDismissed = true; if (ui.info && ui.info.version) setPref('setupSeenVersion', ui.info.version);
    ui.setCat = 'puesta'; ui.setQ = ''; goSection('ajustes'); render(); return;
  }
  if (a === 'repeat') { setupRepeat(); return; }
  const c = SETUP_CHECKS.find((x) => x.id === t.dataset.setupgo);
  if (c && c.accion) setupGoto(c.accion.sec, c.accion.cat);
});

/** «Repetir el asistente de bienvenida»: la ventana vuelve a salir como la primera vez, con todo lo que haya. */
function setupRepeat() {
  const rows = setupRows().filter((r) => r.st.ok !== null);
  if (window.edbubble && window.edbubble.setSetting) window.edbubble.setSetting('setupSeenVersion', '');
  ui.setupDismissed = false;
  setupClose(); setupOpen('welcome', rows, true);
}
