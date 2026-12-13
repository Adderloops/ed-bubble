'use strict';

/* ---------- Controles: guía e importación de .binds ---------- */
const BINDS_PAGE = 10;
const BINDS_HELP = {
  nofolder: 'El juego aún no ha guardado controles en este PC. Abre Elite Dangerous, entra en Opciones › Controles, cambia cualquier cosa y guarda.',
  nopreset: 'No encuentro qué esquema usas. Abre Opciones › Controles en el juego y guarda tu esquema una vez.',
  builtin: 'Los esquemas que vienen con el juego no se guardan en tu carpeta. En Opciones › Controles cambia cualquier tecla y guarda el esquema con un nombre tuyo: la app lo detectará sola.',
  read: 'No puedo leer el archivo elegido. Importa otro o vuelve a usar el esquema activo del juego.',
  format: 'Ese archivo no es de controles de Elite Dangerous. Elige un archivo .binds.',
};

function screenControles(s, v) {
  const c = ui.controls;
  const step = (n, title, text, state) => `<div class="in" style="display:grid;grid-template-columns:44px minmax(0,1fr);gap:12px;padding:12px 14px;${state === 'now' ? 'border-color:var(--amber)' : ''}">
      <span class="num" style="font-size:26px;color:${state === 'done' ? 'var(--cyan)' : state === 'now' ? 'var(--amber)' : 'var(--eb)'}">${state === 'done' ? '✓' : n}</span>
      <span style="display:flex;flex-direction:column;gap:3px;min-width:0"><span class="va" style="font-size:17px">${title}</span><span class="soft" style="font-size:14px;line-height:1.35">${text}</span></span></div>`;
  const found = c && !c.error;
  const k = found ? c.check : null;
  const allOk = k && k.ready === k.total;
  const guide = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Cómo preparar tus controles</span>
      <span class="soft" style="font-size:14px">ED BUBBLE pulsa por ti las teclas que tienes asignadas en el juego. Para eso necesita leer tu archivo de controles (.binds).</span>
      ${step(1, 'Guarda tu esquema en el juego', 'Opciones › Controles. Si usas uno de los que trae el juego (teclado y ratón, mando…), cambia cualquier tecla y guárdalo con un nombre tuyo: así se crea tu archivo .binds.', found ? 'done' : 'now')}
      ${step(2, 'Asigna teclas de teclado', 'La app envía teclas de teclado, no botones de HOTAS ni de mando. A cada acción marcada «Solo en mando» o «Sin asignar» ponle una tecla en la columna secundaria; la principal puede seguir en tu HOTAS.', !found ? '' : allOk ? 'done' : 'now')}
      ${step(3, 'Guarda y vuelve aquí', 'La app relee tus controles en cuanto el juego los guarda. Si no los encuentra, pulsa «Importar archivo .binds» y elige el tuyo en la carpeta de controles.', allOk ? 'done' : '')}
      ${step(4, 'Juega con Elite en primer plano', 'Las teclas van a la ventana del juego. Si Elite no tiene el foco, la acción se cancela para no escribir en otra ventana.', '')}
      <div class="in" style="padding:10px 14px;display:flex;flex-direction:column;gap:2px"><span class="eb" style="font-size:10px">Carpeta de controles de Elite Dangerous</span><span class="num soft" style="font-size:13px;word-break:break-all">${esc((c && c.defaultFolder) || '%LOCALAPPDATA%\\Frontier Developments\\Elite Dangerous\\Options\\Bindings')}</span></div>
    </section>`;

  const msg = ui.bindsMsg ? `<span class="eb ${ui.bindsMsg.ok ? 'cyan' : 'red'}" style="white-space:normal">${esc(ui.bindsMsg.text)}</span>` : '';
  const status = !c ? '<div class="empty">Leyendo tus controles…</div>' : `
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 240px;gap:16px;align-items:center">
        <span style="display:flex;flex-direction:column;gap:4px;min-width:0">
          <span class="eb">${c.source === 'file' ? 'Archivo importado' : 'Automático · esquema activo del juego'}</span>
          <span class="ti nowrap" style="font-size:30px">${esc(c.preset || 'Sin controles')}</span>
          <span class="soft nowrap" style="font-size:13px" title="${esc(c.file || c.folder || '')}">${esc(c.file || c.folder || '—')}</span>
        </span>
        <span style="display:flex;flex-direction:column;align-items:flex-end">
          ${c.error ? '<span class="num red" style="font-size:30px">Sin leer</span>' : `<span class="num ${allOk ? 'cyan' : 'amber'}" style="font-size:40px">${k.ready} / ${k.total}</span><span class="eb ${allOk ? 'cyan' : 'amber'}">${allOk ? 'Todo listo' : `${k.total - k.ready} por revisar`}</span>`}
        </span>
      </div>
      ${c.error ? `<div class="in" style="padding:12px 14px;border-color:#5a2020;display:flex;flex-direction:column;gap:4px"><span class="red" style="font-size:16px">${esc(c.error)}</span><span class="soft" style="font-size:14px">${esc(BINDS_HELP[c.code] || '')}</span></div>` : ''}
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="plot-btn" style="width:auto;padding:0 18px" data-binds="import">Importar archivo .binds</button>
        ${c.source === 'file' ? '<button type="button" class="tab" data-binds="auto">Usar el esquema activo del juego</button>' : ''}
        <button type="button" class="tab" data-binds="reload">Volver a leer</button>
        <button type="button" class="tab" data-binds="folder">Abrir carpeta</button>
      </div>
      ${msg}`;
  const statusCard = `<section class="pn card"><span class="ti" style="font-size:16px">Tus controles</span>${status}</section>`;

  let list = '';
  if (k) {
    const items = k.items.slice().sort((a, b) => CTL_ORDER[a.status] - CTL_ORDER[b.status] || a.label.localeCompare(b.label));
    const _pg_binds = fitN('binds', BINDS_PAGE); const pages = Math.max(1, Math.ceil(items.length / _pg_binds));
    ui.bindsPage = Math.min(ui.bindsPage || 0, pages - 1);
    const rows = items.slice(ui.bindsPage * _pg_binds, (ui.bindsPage + 1) * _pg_binds).map((it) => {
      const [txt, cls] = CTL_STATUS[it.status] || [it.status, 'yellow'];
      return `<div class="in row" style="grid-template-columns:minmax(0,1fr) 170px 170px 160px;height:46px">
        <span style="display:flex;flex-direction:column;min-width:0;padding-left:12px"><span class="nowrap" style="font-size:16px">${esc(it.label)}</span>${it.status === 'shared' ? `<span class="eb dim nowrap" style="font-size:10px;letter-spacing:.06em">También: ${esc(it.with.join(', '))}</span>` : ''}</span>
        <span class="eb dim nowrap" style="font-size:11px">${esc(it.groups.join(' · '))}</span>
        <span class="num nowrap" style="font-size:15px">${it.key ? esc(it.key) : '<span class="dim">—</span>'}</span>
        <span class="eb ${cls}" style="text-align:right;padding-right:12px;font-size:11px">${txt}</span></div>`;
    }).join('');
    const pager = pages > 1 ? `<span style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-pager="binds" data-d="-1" ${ui.bindsPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.bindsPage + 1}/${pages}</span><button type="button" class="pg" data-pager="binds" data-d="1" ${ui.bindsPage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
    list = `<section class="pn card" style="min-height:0">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Acciones que usa ED BUBBLE</span>${pager}</div>
      <div class="row" style="grid-template-columns:minmax(0,1fr) 170px 170px 160px;height:22px"><span class="eb" style="padding-left:12px;font-size:10px">Acción</span><span class="eb" style="font-size:10px">Se usa en</span><span class="eb" style="font-size:10px">Tecla</span><span class="eb" style="font-size:10px;text-align:right;padding-right:12px">Estado</span></div>
      <div style="display:flex;flex-direction:column;gap:4px">${rows}</div>
    </section>`;
  } else {
    list = `<section class="pn card"><span class="ti" style="font-size:16px">Acciones que usa ED BUBBLE</span><div class="empty">Aparecerán cuando la app lea tus controles.</div></section>`;
  }
  return `<div style="display:grid;grid-template-columns:640px minmax(0,1fr);gap:12px;min-height:0;height:100%">
    ${guide}
    <div style="display:grid;grid-template-rows:auto minmax(0,1fr);gap:12px;min-height:0">${statusCard}${list}</div>
  </div>`;
}

async function bindsAction(a) {
  const api = window.edbubble;
  ui.bindsMsg = null;
  if (a === 'import') {
    const r = await api.bindsImport();
    if (r && r.ok) ui.bindsMsg = { ok: true, text: 'Controles importados. La app usará este archivo y lo vigilará por si cambia.' };
    else if (r && r.error) ui.bindsMsg = { ok: false, text: r.error };
  } else if (a === 'auto') { await api.bindsAuto(); ui.bindsMsg = { ok: true, text: 'Vuelvo a usar el esquema activo del juego.' }; }
  else if (a === 'reload') { await api.bindsReload(); ui.bindsMsg = { ok: true, text: 'Controles leídos de nuevo.' }; }
  else if (a === 'folder') { const e = await api.bindsFolder(); if (e && e.pcOnly) ui.bindsMsg = { ok: false, text: e.error }; else if (e) ui.bindsMsg = { ok: false, text: 'La carpeta de controles no existe todavía: guarda tus controles en el juego una vez.' }; }
  render();
}
