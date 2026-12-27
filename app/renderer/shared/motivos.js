'use strict';

/* ---------- Por qué un botón de acción está apagado ----------
   Una sola función para Vuelo, SRV, Cámara y los botones de «Trazar ruta»: dice el motivo con texto visible
   (el tooltip no se ve en la tablet) y a dónde ir para arreglarlo. No toca el envío de teclas. */

/** Motivo de que alguna de estas acciones no se pueda usar, o null si todas funcionan.
 *  Devuelve { estado: 'cargando' | 'error' | 'falta', motivo, detalle, accion: { label, cat } | null, afectadas: [ids] }. */
function motivoControles(ids) {
  const c = ui.controls;
  if (!c) return { estado: 'cargando', motivo: 'Cargando controles…', detalle: '', accion: null, afectadas: ids.slice() };
  if (c.error) {
    return { estado: 'error', motivo: 'No he podido leer tus controles del juego',
      detalle: `No encuentro el archivo de teclas (.binds). Elige la carpeta o importa el archivo.${typeof c.error === 'string' ? ` (${c.error})` : ''}`,
      accion: { label: 'Ir a Ajustes > Teclas', cat: 'teclas' }, afectadas: ids.slice() };
  }
  if (!c.actions) return { estado: 'cargando', motivo: 'Cargando controles…', detalle: '', accion: null, afectadas: ids.slice() };
  const falta = ids.filter((id) => c.actions[id] && !c.actions[id].available);
  if (!falta.length) return null;
  const items = (c.check && c.check.items) || [];
  const solo = (id) => { // ¿solo está en mando o HOTAS?
    const miss = c.actions[id].missing || [];
    return miss.length > 0 && miss.every((m) => { const it = items.find((x) => x.action === m); return it && it.status === 'hotas'; });
  };
  const todasMando = falta.every(solo);
  const nombre = (id) => c.actions[id].label || id;
  return {
    estado: 'falta',
    motivo: falta.length === 1 ? `Falta una tecla de teclado para «${nombre(falta[0])}»` : `Faltan teclas de teclado para ${falta.length} acciones: ${falta.slice(0, 3).map(nombre).join(', ')}${falta.length > 3 ? '…' : ''}`,
    detalle: todasMando ? 'Está solo en mando o HOTAS. Asígnale una tecla en el juego (Opciones > Controles).' : 'No tiene tecla de teclado asignada. Asígnala en el juego (Opciones > Controles).',
    accion: { label: 'Ver en Ajustes > Teclas', cat: 'teclas' }, afectadas: falta,
  };
}

/** El mismo motivo como bloque visible. Nada si todo funciona. */
function motivoHtml(ids, compacto) {
  const m = motivoControles(ids);
  if (!m) return '';
  const color = m.estado === 'error' ? 'var(--red, #ff6b6b)' : m.estado === 'falta' ? 'var(--amber)' : 'var(--cyan)';
  const icono = m.estado === 'error' ? '⚠ ' : '';
  return `<div class="in motivo" data-motivo="${m.estado}" style="display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;border-left:3px solid ${color};padding:${compacto ? '5px 10px' : '8px 12px'}">
    <span style="display:flex;flex-direction:column;gap:2px;min-width:0;flex:1"><span class="va" style="font-size:15px;color:${color}">${icono}${esc(m.motivo)}</span>${m.detalle && compacto !== true ? `<span class="soft" style="font-size:${compacto ? 12 : 13}px;line-height:1.25">${esc(m.detalle)}</span>` : ''}</span>
    ${m.accion ? `<button type="button" class="tab small" data-motivogo="${m.accion.cat}">${esc(m.accion.label)}</button>` : ''}</div>`;
}

/** Texto corto para botones de «Trazar ruta» apagados por faltar teclas del grupo. */
function plotFalta() { return ui.controls && ui.controls.check && !plotReady() ? ' · faltan teclas' : ''; }

document.addEventListener('click', (ev) => {
  const t = ev.target.closest && ev.target.closest('[data-motivogo]');
  if (!t) return;
  ev.preventDefault();
  ui.setCat = t.dataset.motivogo; ui.setQ = '';
  goSection('ajustes'); render();
});
