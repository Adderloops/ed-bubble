'use strict';

/* ---------- «Ir a…»: paleta de comandos (Ctrl K, Ctrl Mayús P o el botón de la cabecera) ----------
   Busca secciones, pestañas, ajustes y acciones. Vive dentro de #stage pero fuera de #screen, así que
   renderNow() no la destruye; mientras está abierta el campo de texto tiene id, y por eso el salto
   automático de sección la respeta igual que a cualquier otro campo (ver `typing` en renderNow). */
const GOTO = { open: false, q: '', sel: 0, items: [], shown: [], back: null };

/** Minúsculas y sin tildes: «Órbita» y «orbita» se buscan igual. */
function gotoNorm(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

/** Pestañas que se pueden enlazar sin más: cada una fija el mismo estado de `ui` que su botón (ver arranque.js). */
const GOTO_TABS = [
  { sec: 'navegacion', tabs: [['route', 'Ruta trazada'], ['raros', 'Planetas raros']], set: (k) => { ui.navTab = k; } },
  { sec: 'colonizacion', tabs: [['raven', 'Raven'], ['buy', 'Comprar'], ['live', 'En vivo'], ['cargo', 'A bordo'], ['log', 'Entregas']], set: (k) => { ui.colAside = k; ui.colMode = 'obras'; } },
  { sec: 'powerplay', tabs: [['act', 'Qué da méritos'], ['mine', 'Tus méritos'], ['watch', 'Vigilados']], set: (k) => { ui.ppTab = k; } },
  { sec: 'equipo', tabs: [['mine', 'Tu nave'], ['builds', 'Builds'], ['wish', 'Lista de deseos']], set: (k) => { ui.eqTab = k; ui.eqMsg = null; ui.eqMenu = null; ui.eqBuy = null; } },
  { sec: 'carrier', tabs: [['mine', 'Tu carrier'], ['others', 'Otros carriers']], set: (k) => { ui.fcTab = k; } },
  { sec: 'comercio', tabs: [['cargo', 'Tu bodega'], ['cheap', 'Barato para comprar'], ['demand', 'Mucha demanda']], set: (k) => { ui.trTab = k; ui.trPage = 0; } },
  { sec: 'navegacion', tabs: [['all', 'Exploración · todos los cuerpos'], ['interest', 'Exploración · cuerpos de interés'], ['todo', 'Exploración · sin escanear']], set: (k) => { ui.navTab = 'explo'; ui.xTab = k; ui.xBodyPage = 0; } },
  { sec: 'mineria', tabs: [['surface', 'Superficie · Rhino'], ['ship', 'Nave · asteroides']], set: (k) => { ui.mineTab = k; } },
];

/** Ajustes que se pueden alcanzar: `key` es su data-set (o `sel` el id de su selector) en la pantalla de Ajustes. */
const GOTO_SETTINGS = [
  { key: 'autoJump', cat: 'salto', label: 'Salto automático', kw: 'saltar seccion cambiar solo' },
  { key: 'overlay.enabled', cat: 'overlay', label: 'Overlay Materiales Colonización', kw: 'overlay lista compra colonizacion raven superposicion' },
  { key: 'radarOverlay.enabled', cat: 'overlayradar', label: 'Overlay Radar de minería', kw: 'overlay radar mineria rhino exploracion superposicion' },
  { key: 'web.enabled', cat: 'tablet', label: 'Cliente web para tablet', kw: 'tablet navegador movil' },
  { key: 'fullscreen', cat: 'pantalla', label: 'Pantalla completa', kw: 'ventana' },
  { key: 'keepAwake', cat: 'tablet', label: 'Mantener la pantalla encendida', kw: 'suspender apagar' },
  { key: 'haptics', cat: 'tablet', label: 'Vibrar al pulsar', kw: 'vibracion tactil' },
  { key: 'onlyActive', cat: 'pantalla', label: 'Mostrar solo indicadores activos', kw: 'indicadores' },
  { key: 'autoUpdate', cat: 'actualizaciones', label: 'Buscar actualizaciones al iniciar', kw: 'version actualizar' },
  { key: 'eddn.enabled', cat: 'eddn', label: 'Datos en vivo (EDDN)', kw: 'eddn comunidad' },
  { key: 'alerts.dock', cat: 'avisos', label: 'Aviso de atraque concedido', kw: 'alertas plataforma' },
  { key: 'alerts.fuelRoute', cat: 'avisos', label: 'Aviso de combustible en ruta', kw: 'alertas' },
  { key: 'alerts.prohibited', cat: 'avisos', label: 'Aviso de carga prohibida', kw: 'alertas contrabando' },
  { sel: 'skin-select', cat: 'aspecto', label: 'Aspecto (skin)', kw: 'tema color skin' },
  { sel: 'font-select', cat: 'aspecto', label: 'Fuente de los títulos', kw: 'tipografia letra' },
  { sel: 'bgen-select', cat: 'aspecto', label: 'Botones generales', kw: 'pestañas placa capsula' },
  { sel: 'btn-select', cat: 'aspecto', label: 'Forma de los botones', kw: 'pildora escalon' },
  { sel: 'layout-select', cat: 'pantalla', label: 'Orientación de la ventana', kw: 'vertical horizontal' },
];

function gotoGo(id, setState) {
  if (setState) setState();
  goSection(id); render();
}

/** Todo lo que se puede buscar. Se rehace al abrir (los nombres de las secciones y el estado de «fijada» cambian). */
function gotoItems() {
  const out = [];
  let group = '';
  for (const x of SECTIONS) {
    if (x.group) { group = x.group; continue; }
    if (!x.id || !BUILT.has(x.id)) continue;
    out.push({ type: 'sección', label: x.label, detail: x.home ? 'Inicio' : group, kw: x.id, run: () => gotoGo(x.id) });
  }
  const secLabel = (id) => (SECTIONS.find((y) => y.id === id) || {}).label || id;
  for (const g of GOTO_TABS) {
    if (!BUILT.has(g.sec)) continue;
    for (const [k, t] of g.tabs) out.push({ type: 'pestaña', label: `${secLabel(g.sec)} · ${t}`, detail: '', kw: g.sec, run: () => gotoGo(g.sec, () => g.set(k)) });
  }
  for (const a of GOTO_SETTINGS) {
    out.push({ type: 'ajuste', label: a.label, detail: 'Ajustes', kw: a.kw, run: () => { gotoGo('ajustes', () => { ui.setCat = a.key === 'fullscreen' && window.edbubble && window.edbubble.isWeb ? 'tablet' : a.cat; ui.setQ = ''; }); gotoReveal(a); } });
  }
  out.push({ type: 'acción', label: ui.pinned === ui.section ? 'Soltar la página fijada' : 'Fijar página actual', detail: 'No salta sola a otra sección', kw: 'pin pinned fijar anclar bloquear', run: () => { ui.pinned = ui.pinned === ui.section ? null : ui.section; render(); } });
  out.push({ type: 'acción', label: ui.autoJump ? 'Desactivar salto automático' : 'Activar salto automático', detail: '', kw: 'saltar automatico seccion', run: () => { if (ui.pinned) { ui.pinned = null; render(); } else setPref('autoJump', !ui.autoJump); } });
  if (!(window.edbubble && window.edbubble.isWeb)) {
    out.push({ type: 'acción', label: 'Ver las novedades', detail: 'Qué ha cambiado en esta versión', kw: 'novedades cambios versión actualización nuevo', run: () => novShow() });
    out.push({ type: 'ajuste', label: 'Puesta a punto', detail: 'Ajustes', kw: 'bienvenida asistente primer arranque novedades comprobaciones', run: () => gotoGo('ajustes', () => { ui.setCat = 'puesta'; ui.setQ = ''; }) });
    out.push({ type: 'acción', label: 'Abrir puesta a punto', detail: '', kw: 'bienvenida asistente configurar', run: () => gotoGo('ajustes', () => { ui.setCat = 'puesta'; ui.setQ = ''; }) });
  }
  out.push({ type: 'acción', label: 'Abrir Ajustes', detail: '', kw: 'configuracion opciones', run: () => gotoGo('ajustes') });
  return out;
}

/** Lleva la vista hasta la fila del ajuste y la resalta un momento (si no la encuentra, se queda en Ajustes). */
function gotoReveal(a) {
  const el = a.sel ? $(a.sel) : document.querySelector(`[data-set="${a.key}"]`);
  if (!el) return;
  if (el.scrollIntoView) el.scrollIntoView({ block: 'center' });
  el.style.outline = '2px solid var(--cyan)';
  setTimeout(() => { el.style.outline = ''; }, 1600);
}

/** Puntuación de un elemento para la búsqueda: subcadena, inicio de palabra o iniciales; todas las palabras de la búsqueda deben encajar. */
function gotoScore(it, q) {
  const label = gotoNorm(it.label); const hay = `${label} ${gotoNorm(it.detail)} ${gotoNorm(it.kw)}`;
  const words = label.split(/[^a-z0-9ñ]+/).filter(Boolean);
  const initials = words.map((w) => w[0]).join('');
  let total = 0;
  for (const tok of q.split(/\s+/).filter(Boolean)) {
    let s = 0;
    if (label.startsWith(tok)) s = 100;
    else if (words.some((w) => w.startsWith(tok))) s = 80;
    else if (label.includes(tok)) s = 60 - Math.min(20, label.indexOf(tok) / 4);
    else if (tok.length > 1 && initials.startsWith(tok)) s = 50;
    else if (hay.split(/[^a-z0-9ñ]+/).some((w) => w.startsWith(tok))) s = 30;
    else if (hay.includes(tok)) s = 20;
    if (!s) return 0;
    total += s;
  }
  return total;
}

function gotoSearch(items, qRaw) {
  const q = gotoNorm(qRaw).trim();
  if (!q) return items;
  const order = { 'sección': 0, 'pestaña': 1, 'ajuste': 2, 'acción': 3 };
  return items.map((it, i) => ({ it, i, s: gotoScore(it, q) })).filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || order[a.it.type] - order[b.it.type] || a.i - b.i).map((x) => x.it);
}

function gotoBuild() {
  if (GOTO.back) return;
  const back = document.createElement('div');
  back.id = 'goto'; back.className = 'goto-back'; back.hidden = true;
  back.innerHTML = `<div class="pn goto-box" role="dialog" aria-modal="true" aria-label="Ir a…">
    <input id="goto-input" class="goto-in" type="text" role="combobox" aria-expanded="true" aria-controls="goto-list" aria-autocomplete="list" aria-label="Buscar sección, pestaña, ajuste o acción" placeholder="Busca una sección, pestaña, ajuste o acción…" autocomplete="off" autocapitalize="off" spellcheck="false">
    <ul id="goto-list" class="goto-list" role="listbox" aria-label="Resultados"></ul>
    <div class="goto-foot"><span>↑ ↓ moverse</span><span>Enter ir</span><span>Esc cerrar</span></div></div>`;
  $('stage').appendChild(back);
  GOTO.back = back;
  const input = $('goto-input');
  input.addEventListener('input', () => { GOTO.q = input.value; GOTO.sel = 0; gotoPaint(); });
  const list = $('goto-list');
  list.addEventListener('mousedown', (ev) => ev.preventDefault()); // el campo no pierde el foco al pulsar un resultado
  list.addEventListener('click', (ev) => { const li = ev.target.closest('[data-gi]'); if (li) gotoRun(Number(li.dataset.gi)); });
  list.addEventListener('mousemove', (ev) => { const li = ev.target.closest('[data-gi]'); if (li && Number(li.dataset.gi) !== GOTO.sel) { GOTO.sel = Number(li.dataset.gi); gotoMark(false); } });
  back.addEventListener('mousedown', (ev) => { if (ev.target === back) gotoClose(); });
}

function gotoPaint() {
  GOTO.shown = gotoSearch(GOTO.items, GOTO.q);
  if (GOTO.sel >= GOTO.shown.length) GOTO.sel = Math.max(0, GOTO.shown.length - 1);
  const list = $('goto-list');
  list.innerHTML = GOTO.shown.length
    ? GOTO.shown.map((it, i) => `<li id="goto-o${i}" class="goto-opt" role="option" data-gi="${i}" aria-selected="${i === GOTO.sel}"><span class="goto-main"><span class="goto-lab">${esc(it.label)}</span>${it.detail ? `<span class="goto-det">${esc(it.detail)}</span>` : ''}</span><span class="goto-tag">${esc(it.type)}</span></li>`).join('')
    : '<li class="goto-none" role="presentation">Nada coincide con esa búsqueda</li>';
  gotoMark(true);
}

/** Marca el resultado elegido (y lo trae a la vista) sin repintar la lista. */
function gotoMark(scroll) {
  const list = $('goto-list'); const input = $('goto-input');
  for (const li of list.querySelectorAll('[data-gi]')) li.setAttribute('aria-selected', Number(li.dataset.gi) === GOTO.sel ? 'true' : 'false');
  const cur = $(`goto-o${GOTO.sel}`);
  if (cur) { input.setAttribute('aria-activedescendant', cur.id); if (scroll !== false && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
}

function gotoOpen() {
  gotoBuild();
  GOTO.items = gotoItems(); GOTO.q = ''; GOTO.sel = 0; GOTO.open = true; GOTO.prevFocus = document.activeElement;
  GOTO.back.hidden = false;
  $('goto-input').value = '';
  $('hdr-goto').setAttribute('aria-expanded', 'true');
  gotoPaint();
  $('goto-input').focus();
}

function gotoClose(restore = true) {
  if (!GOTO.open) return;
  GOTO.open = false; GOTO.back.hidden = true;
  $('hdr-goto').setAttribute('aria-expanded', 'false');
  const p = GOTO.prevFocus; GOTO.prevFocus = null;
  if (restore && p && p.isConnected && p !== document.body && p.focus) p.focus(); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function gotoRun(i) {
  const it = GOTO.shown[i];
  if (!it) return;
  gotoClose(false);
  it.run();
}

// Capturan antes que los demás para que Esc, las flechas y Enter de la paleta no se mezclen con los del resto de la interfaz.
document.addEventListener('keydown', (ev) => {
  if (ev.isComposing || (typeof SETUP !== 'undefined' && SETUP.open)) return; // con la ventana de Puesta a punto abierta no se abre la paleta
  const k = ev.key;
  if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && ((k === 'k' || k === 'K') && !ev.shiftKey || (k === 'p' || k === 'P') && ev.shiftKey)) {
    ev.preventDefault(); ev.stopPropagation();
    if (GOTO.open) gotoClose(); else gotoOpen();
    return;
  }
  if (!GOTO.open) return;
  if (k === 'Escape') { ev.preventDefault(); ev.stopPropagation(); gotoClose(); return; }
  if (k === 'ArrowDown' || k === 'ArrowUp') {
    ev.preventDefault(); ev.stopPropagation();
    const n = GOTO.shown.length; if (!n) return;
    GOTO.sel = (GOTO.sel + (k === 'ArrowDown' ? 1 : n - 1)) % n; gotoMark(true); return;
  }
  if (k === 'Enter') { ev.preventDefault(); ev.stopPropagation(); gotoRun(GOTO.sel); return; }
  if (k === 'Tab') { ev.preventDefault(); return; } // el foco se queda en el campo
  ev.stopPropagation(); // el resto de teclas son para escribir en la búsqueda
}, true);

document.addEventListener('click', (ev) => {
  if (ev.target.closest && ev.target.closest('#hdr-goto')) { if (GOTO.open) gotoClose(); else gotoOpen(); }
});
