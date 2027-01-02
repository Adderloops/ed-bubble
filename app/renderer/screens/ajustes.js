'use strict';

/* ---------- Ajustes ---------- */
function setRow(key, label, sub, on, disabled) {
  return `<button type="button" class="set-row${on ? ' on' : ''}" data-set="${key}"${disabled ? ' disabled' : ''}>
    <span style="display:flex;flex-direction:column;gap:2px;min-width:0;text-align:left"><span class="va nowrap" style="font-size:18px">${label}</span>${sub ? `<span class="soft" style="font-size:13px;line-height:1.25">${sub}</span>` : ''}</span>
    <span class="sw${on ? ' on' : ''}"></span></button>`;
}

function screenAjustes(s, v) {
  const p = { ...ui.prefs, autoJump: ui.autoJump }; const off = !p.autoJump;
  const jump = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Salto automático</span>
      <span class="soft" style="font-size:14px">La app cambia sola a la sección que corresponde a lo que haces en el juego. Si tocas otra sección, se queda ahí hasta el siguiente cambio.</span>
      ${setRow('autoJump', 'Salto automático', p.autoJump ? 'Activado' : 'Desactivado: la app solo cambia de sección cuando tú la eliges', p.autoJump)}
      <span class="eb" style="margin-top:4px">Saltar a la sección…</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
      ${setRow('jump.vuelo', 'Vuelo', 'Vuelas, saltas o vas en supercrucero', p.jump.vuelo, off)}
      ${setRow('jump.orbita', 'Órbita planetaria', 'Te acercas a un planeta o aterrizas', p.jump.orbita, off)}
      ${setRow('jump.mineria', 'Minería', 'Minas con el Rhino o con la nave', p.jump.mineria, off)}
      ${setRow('jump.combate', 'Combate', 'Armamento desplegado, zona de combate o te atacan', p.jump.combate !== false, off)}
      ${setRow('jump.exobiologia', 'Exobiología', 'Sacas el escáner genético o vas en la Nomad', p.jump.exobiologia !== false, off)}
      ${setRow('jump.apie', 'A pie', 'Bajas de la nave a pie', p.jump.apie !== false, off)}
      ${setRow('jump.srv', 'SRV', 'Bajas en un SRV (sin minería ni exobiología)', p.jump.srv !== false, off)}
      ${setRow('jump.exploracion', 'Exploración (Navegación)', 'Abres el escáner FSS o lanzas sondas DSS', p.jump.exploracion !== false, off)}
      ${setRow('jump.approach', 'Vuelo · atraque', 'Sales del supercrucero junto a una estación, llegas a 7,5 km del puerto o asentamiento fijado, o te conceden el atraque', p.jump.approach, off)}
      ${setRow('jump.docked', 'Estación', 'Atracas en una estación', p.jump.docked, off)}
      ${setRow('jump.comercio', 'Comercio', 'Abres el mercado de mercancías', p.jump.comercio !== false, off)}
      ${setRow('jump.depot', 'Colonización', 'Atracas en una construcción', p.jump.depot, off)}
      </div>
    </section>`;

  const ds = ui.displays;
  const isWeb = !!(window.edbubble && window.edbubble.isWeb);
  const skinPick = (() => { const cur = SKINS.find((k) => k.id === (p.skin || 'aura')) || SKINS[0]; return `<div style="display:flex;align-items:center;gap:10px">
        <span class="skin-sw">${cur.sw.map((c) => `<i style="background:${c}"></i>`).join('')}</span>
        <select id="skin-select" class="skin-select" aria-label="Aspecto de la ventana">${p.skin === 'forge' ? '<option value="forge" selected>Skin Forge (activa)</option>' : ''}${SKINS.map((k) => `<option value="${k.id}"${k.id === cur.id && p.skin !== 'forge' ? ' selected' : ''}>${esc(k.label)} · ${esc(k.sub)}</option>`).join('')}</select>
      </div>`; })();
  const fontPick = `<select id="font-select" class="skin-select" aria-label="Fuente de los títulos">${SKIN_FONTS.map((f) => `<option value="${f.id}"${f.id === (p.skinFont || 'rajdhani') ? ' selected' : ''}>${esc(f.label)}</option>`).join('')}</select>`;
  const btnPick = `<select id="btn-select" class="skin-select" aria-label="Forma de los botones">${SKIN_BTNS.map((f) => `<option value="${f.id}"${f.id === (p.skinBtn || 'actual') ? ' selected' : ''}>${esc(f.label)}</option>`).join('')}</select>`;
  const bgenPick = `<select id="bgen-select" class="skin-select" aria-label="Botones generales">${SKIN_BTNS_GEN.map((f) => `<option value="${f.id}"${f.id === (p.skinBtnGen || 'actual') ? ' selected' : ''}>${esc(f.label)}</option>`).join('')}</select>`;
  const framePick = `<select id="frame-select" class="skin-select" aria-label="Marco de los paneles">${SKIN_FRAMES.map((f) => `<option value="${f.id}"${f.id === (p.skinFrame || 'actual') ? ' selected' : ''}>${esc(f.label)}</option>`).join('')}</select>`;
  const pickers = `<div style="display:flex;gap:10px;align-items:center"><div style="flex:1.5;min-width:0">${skinPick}</div><div style="flex:1;min-width:0;display:flex">${fontPick}</div><div style="flex:1;min-width:0;display:flex">${btnPick}</div><div style="flex:1;min-width:0;display:flex">${framePick}</div><div style="flex:1;min-width:0;display:flex">${bgenPick}</div></div>`;
  const layoutPick = `<label class="soft" style="display:flex;align-items:center;gap:8px;font-size:13px">Orientación<select id="layout-select" class="skin-select" style="flex:none;height:32px;font-size:14px" aria-label="Orientación de la ventana">${[['auto', 'Automática'], ['horizontal', 'Horizontal'], ['vertical', 'Vertical']].map(([id, l]) => `<option value="${id}"${id === (p.layoutMode || 'auto') ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
  // Tablet: el PC enseña la dirección y el PIN; la tablet, sus propios ajustes de pantalla
  const W = ui.web; const webOn = !!(p.web && p.web.enabled);
  const webSub = !webOn ? 'Usa ED BUBBLE con el dedo desde el navegador de una tablet o un móvil (solo en tu wifi de confianza)'
    : !W ? 'Arrancando…' : W.error ? esc(W.error) : !W.running ? 'Arrancando…'
    : W.clients.length ? `${W.clients.length === 1 ? 'Una tablet conectada' : `${W.clients.length} tablets conectadas`} (${esc(W.clients.map((c) => c.ip).join(', '))})` : 'Esperando a la tablet: abre la dirección en su navegador';
  const webBlock = isWeb ? '' : `
      ${setRow('web.enabled', 'Cliente web para tablet', webSub, webOn)}
      ${webOn && W && W.running ? `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:4px 0" class="in" >
        <span style="display:flex;flex-direction:column;gap:2px;min-width:0;padding:6px 0 6px 12px"><span class="eb" style="font-size:10px">Dirección en el navegador de la tablet</span><span class="num cyan nowrap" style="font-size:15px;letter-spacing:-.01em">${esc((W.qrUrl || W.urls[0] || `http://localhost:${W.port}`).replace('http://', ''))}</span>${W.urls.length > 1 ? `<span style="display:flex;flex-wrap:wrap;gap:4px;align-items:center"><span class="soft" style="font-size:12px">Otras direcciones (pulsa una para usarla en el QR):</span>${W.urls.filter((u) => u !== (W.qrUrl || W.urls[0])).slice(0, 4).map((u) => `<button type="button" class="tab small" data-webqrurl="${esc(u)}" title="Genera el QR con esta dirección (por si la primera es de una VPN o una red virtual)">${esc(u.replace('http://', ''))}</button>`).join('')}</span>` : ''}</span>
        <span style="display:flex;flex-direction:column;gap:2px;align-items:center"><span class="eb" style="font-size:10px">PIN</span><span class="num amber" style="font-size:20px;letter-spacing:.06em;white-space:nowrap">${esc(W.pin || '——')}</span></span>
        <span style="display:flex;flex-direction:column;gap:6px;margin-right:8px">${W.qr ? '<button type="button" class="tab small" data-webqr="1" title="Enseña un código QR: la tablet lo lee con la cámara y entra sin escribir la dirección ni el PIN">Código QR</button>' : ''}<button type="button" class="tab small" data-webpin="1" title="Crea un PIN nuevo de 8 cifras y cierra la sesión de todas las tablets (tendrán que escribirlo de nuevo)">Nuevo PIN</button></span>
      </div>
      <span class="soft" style="font-size:12px">Nuevo PIN cierra la sesión en todas las tablets. La conexión no va cifrada (http): úsala solo en tu wifi de confianza o por una VPN.</span>` : ''}`;
  const L0 = isWeb && window.edbubble.webLocal ? window.edbubble.webLocal() : null;
  const tabletScreens = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Pantalla de esta tablet</span>
      <span class="soft" style="font-size:14px">Estos ajustes solo cambian esta tablet. Conectada a ED BUBBLE en <span class="num cyan">${esc(L0 ? L0.host : '')}</span>.</span>
      ${L0 && L0.app ? '' : setRow('fullscreen', 'Pantalla completa', L0 && !L0.fullscreenAvailable ? 'Este navegador no la permite: añade la página a la pantalla de inicio' : 'Sin barras del navegador (se activa al tocar la pantalla)', p.fullscreen)}
      ${setRow('keepAwake', 'Mantener la pantalla encendida', 'Mientras ED BUBBLE está abierto en la tablet', p.keepAwake !== false)}
      ${setRow('haptics', 'Vibrar al pulsar', 'Al tocar un botón que envía una tecla al juego', p.haptics !== false)}
      <span style="display:flex;gap:8px">${L0 && L0.app ? '<button type="button" class="tab small" data-webpc="1" title="Buscar ED BUBBLE en otro PC de la wifi">Cambiar de PC</button>' : ''}<button type="button" class="tab small" data-webforget="1" title="Cierra la sesión de esta tablet: pedirá el PIN otra vez">Cerrar sesión</button></span>
    </section>`;
  const screens = isWeb ? tabletScreens : `
    <section class="pn card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><span class="ti" style="font-size:16px">Pantalla</span>${layoutPick}</div>
      <span class="soft" style="font-size:14px">Pulsa una pantalla para llevar la ventana allí. La ventana nunca se pone por encima del juego.</span>
      <div style="display:grid;grid-template-columns:repeat(${Math.min(Math.max(ds ? ds.length : 1, 1), 3)},minmax(0,1fr));gap:10px">
        ${ds ? ds.slice(0, 3).map((d) => `<button type="button" class="disp${d.current ? ' on' : ''}" data-display="${d.id}">
          <span class="num" style="font-size:30px;color:${d.current ? 'var(--amber)' : 'var(--eb)'}">${d.n}</span>
          <span class="va" style="font-size:16px">${d.width} × ${d.height}</span>
          <span class="eb" style="font-size:11px">${d.current ? '<span class="amber">Aquí</span>' : 'Mover aquí'}${d.primary ? ' · principal' : ''}</span></button>`).join('') : '<span class="soft">Buscando pantallas…</span>'}
      </div>
      ${ds && ds.length > 3 ? `<span class="soft" style="font-size:13px">Hay ${ds.length} pantallas; se muestran las tres primeras.</span>` : ''}
      ${setRow('fullscreen', 'Pantalla completa', 'Sin bordes ni barra de título', p.fullscreen)}
      ${setRow('onlyActive', 'Mostrar solo indicadores activos', 'Estado de Vuelo y SRV: solo los encendidos, más grandes', p.onlyActive !== false)}
    </section>`;

  const start = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Al abrir y avisos</span>
      <span class="eb">Al abrir la app, mostrar</span>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button type="button" class="tab${p.startSection !== 'ultima' ? ' on' : ''}" data-set="startSection" data-val="puente">Puente de mando</button>
        <button type="button" class="tab${p.startSection === 'ultima' ? ' on' : ''}" data-set="startSection" data-val="ultima">Última sección</button>
      </div>
      <span class="eb" style="margin-top:6px">Avisos en la cabecera, por importancia</span>
      <div class="alert-groups" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:start">
        <div style="display:flex;flex-direction:column;gap:6px">
          <span class="alert danger" style="align-self:flex-start">1 · Peligro · siempre activos</span>
          ${['Bajo ataque', 'Interdicción en curso', 'Sobrecalentamiento', 'Casco bajo', 'Sin combustible para el salto'].map((t) => `<div class="set-row on" style="min-height:40px;height:40px;padding:0 10px;opacity:.75;cursor:default"><span class="va nowrap" style="font-size:14px">${t}</span><span class="soft" style="font-size:12px">🔒</span></div>`).join('')}
          <span class="soft" style="font-size:13px">Siempre delante de todo y nunca quedan tras el «+N».</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          <span class="alert warn" style="align-self:flex-start">2 · Riesgo próximo</span>
          ${[['alerts.mission', 'Misión a punto de caducar', 'Menos de 1 hora', p.alerts.mission !== false], ['alerts.prohibited', 'Carga prohibida aquí', 'Una estación de este sistema la prohíbe', p.alerts.prohibited !== false], ['alerts.fuelRoute', 'Combustible en ruta', 'Naves sin recolector', p.alerts.fuelRoute !== false]].map(([k, t, tip, on]) => `<button type="button" class="set-row${on ? ' on' : ''}" data-set="${k}" title="${tip}" style="min-height:40px;height:40px;padding:0 10px"><span class="va nowrap" style="font-size:14px">${t}</span><span class="sw${on ? ' on' : ''}"></span></button>`).join('')}
          <span class="soft" style="font-size:13px">Escudos caídos, en peligro, buscado y carga robada se muestran siempre.</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          <span class="alert info" style="align-self:flex-start">3 · Información</span>
          ${[['alerts.dock', 'Atraque concedido', 'Plataforma; desaparece al aterrizar', p.alerts.dock !== false], ['alerts.trade', 'Ruta de comercio empeorada', 'Una parada ha cambiado', p.alerts.trade !== false], ['alerts.bgs', 'Cambios en sistemas vigilados', 'Powerplay › Vigilados', p.alerts.bgs !== false]].map(([k, t, tip, on]) => `<button type="button" class="set-row${on ? ' on' : ''}" data-set="${k}" title="${tip}" style="min-height:40px;height:40px;padding:0 10px"><span class="va nowrap" style="font-size:14px">${t}</span><span class="sw${on ? ' on' : ''}"></span></button>`).join('')}
        </div>
      </div>
    </section>`;

  const i = ui.info || {}; const c = ui.controls || {};
  const about = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Idioma e información</span>
      <span class="eb">Idioma</span>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button type="button" class="tab on">Español</button>
        <button type="button" class="tab" disabled title="Próximamente" style="opacity:.45;cursor:default">English · pronto</button>
      </div>
      <div class="kv" style="font-size:15px;margin-top:6px">
        <span class="eb" style="font-size:10px">Versión</span><span class="num">${esc(i.version || '—')}</span>
        <span class="eb" style="font-size:10px">Journal</span><span title="${esc(i.journalFolder || '')}">${esc(i.journalFolder || '—')}</span>
        <span class="eb" style="font-size:10px">Controles</span><span>${esc(c.preset || c.error || '—')}</span>
        <span class="eb" style="font-size:10px">Registro</span><span title="${esc(i.log || '')}">${esc(i.log || '—')}</span>
      </div>
      ${isWeb ? '' : '<button type="button" class="tab" data-opendata style="align-self:flex-start">Abrir carpeta de datos</button>'}
    </section>`;

  // Teclas pendientes: acciones de ED BUBBLE que no se pueden pulsar con tu preset
  const PSTAT = { unbound: 'Sin asignar', hotas: 'Solo en el mando: falta tecla de teclado', unsupported: 'La app no puede pulsar esa tecla', shared: 'Tecla repetida' };
  const probs = (c.check && c.check.problems) || [];
  const per = fitN('keys', 7); const kpages = Math.max(1, Math.ceil(probs.length / per)); ui.keysPage = Math.min(ui.keysPage || 0, kpages - 1);
  const keys = `
    <section class="pn card" style="min-height:0;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Teclas pendientes de asignar</span>${pager2('keys', ui.keysPage, kpages)}</div>
      ${!c.check ? `<span class="soft" style="font-size:14px">${c.error ? esc(c.error) : 'Cargando tus controles…'}</span>`
        : probs.length ? `<div style="display:flex;flex-direction:column;gap:4px">${probs.slice(ui.keysPage * per, (ui.keysPage + 1) * per).map((x) => `<div class="in" style="display:flex;flex-direction:column;gap:2px;padding:6px 12px">
            <span style="display:flex;justify-content:space-between;gap:8px"><span class="va nowrap" style="font-size:15px">${esc(x.label)}</span><span class="eb dim nowrap" style="font-size:10px">${esc(x.groups.join(' · '))}</span></span>
            <span class="${x.status === 'unbound' ? 'yellow' : 'soft'}" style="font-size:12px">${esc(PSTAT[x.status] || x.status)}${x.key ? ` · ${esc(x.key)}` : ''}${x.with ? ` con ${esc(x.with.join(', '))}` : ''}</span></div>`).join('')}</div>`
        : '<span class="cyan" style="font-size:15px">Todas las teclas que usa la app están asignadas.</span>'}
      <span class="note" style="margin-top:auto">Asígnalas en el juego (Opciones › Controles, preset ${esc(c.preset || '—')}). La app relee los controles sola al guardarlos.</span>
    </section>`;

  const E = p.eddn || { enabled: true, radius: 40 }; const est = ui.eddnSt; const L = v.live;
  const eddnCard = `
    <section class="pn card">
      <span class="ti" style="font-size:16px">Datos en vivo (EDDN)</span>
      <span class="soft" style="font-size:13px;line-height:1.35">Escucha lo que envían los comandantes con EDMC y otras herramientas: cambios en tus sistemas vigilados (Powerplay › Vigilados), materiales de colonización cerca (Colonización › En vivo) y carga prohibida. Recibe datos sin parar mientras la app está abierta.</span>
      ${setRow('eddn.enabled', 'Datos en vivo', E.enabled ? esc(liveStatusText(L)) : 'Desactivado: solo tu diario y Spansh', E.enabled)}
      ${E.enabled ? `<div class="kv" style="font-size:14px">
        <span class="eb" style="font-size:10px">Mensajes</span><span class="num">${est ? `${nf(est.perMin)} / min` : '—'}</span>
        <span class="eb" style="font-size:10px">Recibido</span><span class="num">${est ? `${nf(est.mb, 1)} MB en esta sesión` : '—'}</span>
        <span class="eb" style="font-size:10px">Vigilados</span><span class="num">${L ? L.watch.length : 0}</span>
      </div>` : ''}
      <span class="eb">Radio para los materiales de colonización</span>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">${[20, 40, 80, 150].map((r) => `<button type="button" class="tab small${Number(E.radius) === r ? ' on' : ''}" data-set="eddn.radius" data-val="${r}">${r} al</button>`).join('')}</div>
    </section>`;
  // QR de la tablet, grande y encima de todo; se cierra con un clic (lleva el PIN: no se queda a la vista)
  // tamaño del QR: un número entero de píxeles por módulo (sin escalar a fracciones, que los lectores no aguantan), y que quepa en la ventana
  const qrN = W && W.qr ? Number((W.qr.match(/viewBox="0 0 ([0-9]+)/) || [])[1]) || 41 : 41;
  const qrPx = Math.max(1, Math.floor(Math.max(180, Math.min(380, window.innerHeight - 260)) / qrN)) * qrN;
  const qrOverlay = !isWeb && ui.webQr && W && W.qr ? `<div class="web-qr-layer" data-webqr="0" style="position:fixed;inset:0;z-index:50;display:flex;overflow-y:auto;background:rgba(2,8,14,.82);cursor:pointer">
      <div class="pn card" style="display:flex;flex-direction:column;align-items:center;gap:14px;padding:26px 30px;max-width:560px;margin:auto">
        <span class="ti" style="font-size:18px">Conecta la tablet</span>
        <img class="web-qr" src="data:image/svg+xml;utf8,${encodeURIComponent(W.qr)}" alt="Código QR para abrir ED BUBBLE en la tablet" width="${qrPx}" height="${qrPx}" style="width:${qrPx}px;height:${qrPx}px;border-radius:6px;image-rendering:pixelated;flex:none">
        <span class="num cyan nowrap" style="font-size:15px">${esc((W.qrUrl || '').replace('http://', ''))}</span>
        <span class="soft" style="font-size:15px;line-height:1.4;text-align:center">Escanéalo con la cámara de la tablet o del móvil: abre ED BUBBLE en su navegador y entra sin escribir el PIN. Lleva el PIN dentro: no lo enseñes en un directo ni en capturas.</span>
        <span class="eb dim" style="font-size:11px">Clic para cerrar</span>
      </div>
    </div>` : '';
  // ---- Categorías: cada una agrupa los bloques de siempre (mismos data-set, ids y manejadores)
  const upd = `<section class="pn card"><span class="ti" style="font-size:16px">Actualizaciones</span>
      <span class="soft" style="font-size:14px">ED BUBBLE puede mirar en GitHub, al abrirse, si hay una versión nueva, y avisarte en la ventana.</span>
      ${setRow('autoUpdate', 'Buscar actualizaciones al iniciar', 'Comprueba en GitHub si hay una versión nueva y te avisa', p.autoUpdate !== false)}
    </section>`;
  // Carrier para Twitch: archivo de texto que lee el bot del chat (!carrier)
  const CT = ui.ctw || {}; const CTP = p.carrierTwitch || {};
  const ctwStep = (n, html) => `<div style="display:flex;gap:12px;align-items:flex-start"><span class="num amber" style="flex:none;width:26px;height:26px;border:1px solid var(--amber);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px">${n}</span><span style="font-size:15px;line-height:1.4;min-width:0">${html}</span></div>`;
  const carrierTwitchCard = `<section class="pn card">
      <span class="ti" style="font-size:16px">Carrier para Twitch</span>
      <span class="soft" style="font-size:15px;line-height:1.4">La app escribe la ubicación de tu carrier en un archivo de texto. Tu bot del chat (Streamer.bot) lo lee cuando alguien escribe <span class="num amber">!carrier</span>. Tú no haces nada más.</span>
      ${setRow('carrierTwitch.enabled', 'Escribir el archivo del carrier', CTP.enabled ? 'Se reescribe solo cuando el carrier cambia' : 'Desactivado', !!CTP.enabled)}
      <span class="eb">Archivo</span>
      <div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 14px"><span class="num nowrap" style="min-width:0;overflow:hidden;text-overflow:ellipsis" title="${esc(CT.file || '')}">${esc(CT.file || '…')}</span><button type="button" class="tab small" data-ctw="file" style="flex:none">Cambiar</button></div>
      <span class="eb">Frase (puedes editarla)</span>
      <input id="ctw-template" class="search" type="text" maxlength="200" spellcheck="false" autocomplete="off" value="${esc(CT.template || '')}" style="height:42px">
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="soft" style="font-size:13px">Insertar:</span>${['nombre', 'indicativo', 'sistema', 'salto', 'combustible'].map((t) => `<button type="button" class="tab small" data-ctwchip="{${t}}">{${t}}</button>`).join('')}</div>
      <span class="eb">Así lo verán en el chat</span>
      <div class="in" style="padding:10px 14px;border-color:var(--cyan)"><span style="font-size:16px;line-height:1.35">${esc(CT.preview || '—')}</span></div>
      <div class="in" style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 14px">
        <span style="min-width:0;font-size:14px">${CT.error ? `<span class="red">${esc(CT.error)}</span>` : CTP.enabled ? (CT.at ? `<span class="cyan">● Archivo actualizado</span> <span class="soft">· ${new Date(CT.at).toLocaleTimeString(numLoc(), { hour: '2-digit', minute: '2-digit' })}</span>` : '<span class="soft">Esperando datos del carrier…</span>') : '<span class="soft">Desactivado</span>'}</span>
        <button type="button" class="tab small" data-ctw="now" style="flex:none"${CTP.enabled ? '' : ' disabled'}>Escribir ahora</button></div>
      <div class="in" style="display:flex;flex-direction:column;gap:10px;padding:14px 16px">
        <span class="eb">Conectarlo con Streamer.bot · solo la primera vez</span>
        ${ctwStep(1, 'Instala <b>Streamer.bot</b> (es gratis) y conecta tu cuenta de Twitch.')}
        ${ctwStep(2, 'En <b>Commands</b> crea un comando <span class="num amber">!carrier</span>. En su acción añade <b>Core › File I/O › Read Specific Line From File</b>: elige este archivo y la línea 1.')}
        ${ctwStep(3, 'Añade <b>Twitch › Chat › Send Message</b> y escribe <span class="num amber">%line%</span>. Listo: el chat responde con la frase de arriba.')}
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="tab small" data-ctw="copyfile">Copiar la ruta del archivo</button><button type="button" class="tab small" data-ctw="copyline">Copiar %line%</button></div>
        ${ui.ctwMsg ? `<span class="cyan" style="font-size:13px">${esc(ui.ctwMsg)}</span>` : ''}
      </div>
    </section>`;
  const SW = (ui.skull && ui.skull.web) || {};
  const skullCard = `<section class="pn card"><span class="ti" style="font-size:16px">Skull Mining · web de la flota</span>
      <span class="soft" style="font-size:14px">Opcional. Con la conexión a la web de tu flota, Minería muestra los sitios de la flota (radar y lista) y deja marcar un sitio nuevo desde la app. Sin ella, puedes marcar tus propios sitios: se guardan en la app y salen en la lista, el radar y el overlay.</span>
      <div class="in" style="display:flex;flex-direction:column;gap:6px;padding:10px 14px"><span class="eb ${SW.configured ? 'cyan' : 'dim'}">${SW.configured ? `Conectado${SW.host ? ' · ' + esc(SW.host) : ''}` : 'Sin configurar'}</span>${SW.status ? `<span class="red" style="font-size:13px">${esc(SW.status)}</span>` : ''}</div>
      ${isWeb ? '<span class="soft" style="font-size:14px">Se configura desde el PC.</span>' : `
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="tab" data-skull="connect">Usar la conexión de Skull Mining (EDMC)</button>${SW.configured ? '<button type="button" class="tab" data-skull="refresh">Probar ahora</button><button type="button" class="tab" data-skull="disconnect">Desconectar</button>' : ''}</div>
      ${ui.skullMsg ? `<span class="red" style="font-size:13px">${esc(ui.skullMsg)}</span>` : ''}
      <span class="eb dim">O escríbela a mano</span>
      <input id="skull-url" class="search" type="text" spellcheck="false" autocomplete="off" placeholder="URL de la flota (https://…)" style="height:38px">
      <input id="skull-token" class="search" type="password" spellcheck="false" autocomplete="off" placeholder="Clave de la flota" style="height:38px">
      <button type="button" class="tab" data-skull="save" style="align-self:flex-start">Guardar conexión</button>`}
    </section>`;
  const OV = p.overlay || {};
  const RV = p.radarOverlay || {};
  const BV = p.brujulaOverlay || {};
  const XV = p.exoOverlay || {};
  const PV = p.rareOverlay || {};
  const SV = p.sysOverlay || {};
  const VLV = p.valOverlay || {};
  const ovBtns = (group, key, cur, list) => `<div style="display:grid;grid-template-columns:repeat(${list.length},minmax(0,1fr));gap:6px">${list.map(([v, t]) => `<button type="button" class="tab small${String(cur) === String(v) ? ' on' : ''}" data-set="${group}.${key}" data-val="${v}">${t}</button>`).join('')}</div>`;
  // Un overlay = una tarjeta: arriba el interruptor grande (lo primero que se ve), luego posición, tamaño, opacidad y prueba
  // Un overlay = una tarjeta: arriba el interruptor grande (lo primero que se ve), luego marco, posición, tamaño, opacidad y prueba.
  // Cualquier cambio de marco / posición / tamaño / opacidad enseña el overlay 15 s con datos de ejemplo para verlo al momento.
  const ovRange = (group, key, label, min, max, val) => `<label style="display:grid;grid-template-columns:110px minmax(0,1fr) 64px;gap:12px;align-items:center"><span class="eb">${label}</span><input type="range" class="ov-range" style="accent-color:var(--nv-hi, var(--amber, #ffb347))" min="${min}" max="${max}" step="1" value="${val}" data-ovrange="${group}.${key}"><span class="num" style="text-align:right" data-ovval="${group}.${key}">${val} %</span></label>`;
  // ancho / alto propios en píxeles; «Automático» (0) = el tamaño de siempre. El deslizador se queda en su mínimo mientras esté en automático.
  const ovSize = (group, key, label, min, max, val) => `<label style="display:grid;grid-template-columns:auto minmax(0,1fr) 58px;gap:10px;align-items:center"><span class="eb">${label}</span><input type="range" class="ov-range" style="accent-color:var(--nv-hi, var(--amber, #ffb347))" min="${min}" max="${max}" step="10" value="${val || min}" data-ovrange="${group}.${key}" data-ovpx="1"><span class="num" style="text-align:right" data-ovval="${group}.${key}">${val ? `${val} px` : 'Auto'}</span></label>`;
  const ovCard = (group, O, title, about, hotkey, extra, testAttr) => {
    const sc = Number(O.scale) || 100; const rw = Math.min(0.9, (Number(O.w) ? Number(O.w) / 1800 : 0.2) * (sc / 100)); const rh = Math.min(0.9, Number(O.h) ? Number(O.h) / 1000 * (sc / 100) : rw * 1.1 * (Number(O.w) ? 1 : 1));
    const ox = Number(O.x) || 0; const oy = Number(O.y) || 0;
    const mini = `<div data-ovlpos="${group}" data-rw="${rw}" data-rh="${rh}" title="Pulsa donde quieras el overlay" style="position:relative;width:100%;max-width:360px;aspect-ratio:16/9;cursor:crosshair;border:1px solid var(--line2, #2f4a68);background:linear-gradient(160deg,rgba(255,255,255,.04),rgba(255,255,255,0));flex:none"><span class="eb dim" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none">PANTALLA DEL JUEGO</span><span style="position:absolute;pointer-events:none;width:${rw * 100}%;height:${rh * 100}%;left:${ox / 100 * (1 - rw) * 100}%;top:${oy / 100 * (1 - rh) * 100}%;border:2px ${O.frame === false ? 'dashed' : 'solid'} var(--nv-hi, var(--amber, #ffb347));background:color-mix(in srgb, var(--nv-hi, var(--amber, #ffb347)) 25%, transparent)"></span></div>`;
    const corner = (x, y, t) => `<button type="button" class="tab small${ox === x && oy === y ? ' on' : ''}" data-ovpreset="${group}:${x}:${y}">${t}</button>`;
    return `<section class="pn card">
      <span class="ti" style="font-size:16px">${title}</span>
      ${isWeb ? '<span class="soft" style="font-size:14px">Se configura desde el PC.</span>' : `
      ${setRow(`${group}.enabled`, 'Mostrar el overlay sobre el juego', O.enabled ? `Activado · atajo ${hotkey} para mostrarlo u ocultarlo` : 'Desactivado', !!O.enabled)}
      <span class="soft" style="font-size:13px;line-height:1.35">${about} Solo se ve con Elite en ventana sin bordes o en ventana; en pantalla completa exclusiva el juego lo tapa. No captura el ratón.</span>
      ${setRow(`${group}.frame`, 'Marco', O.frame === false ? 'Sin marco: sin borde ni brillo' : 'Con borde y brillo', O.frame !== false)}
      ${setRow(`${group}.bg`, 'Fondo', O.bg === false ? 'Sin fondo: el contenido flota sobre el juego' : 'Con el panel oscuro detrás', O.bg !== false)}
      ${group === 'radarOverlay' ? setRow('radarOverlay.sweep', 'Animación del radar', O.sweep === false ? 'Sin barrido ni destellos' : 'Con barrido y destellos', O.sweep !== false) + setRow('radarOverlay.north', 'Orientación', O.north === false ? 'Rumbo arriba: el mapa gira contigo' : 'Norte arriba: el mapa fijo y la flecha marca tu rumbo', O.north !== false) : ''}
      <span class="eb">Posición en pantalla</span>
      <div style="display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap">${mini}<div style="display:flex;flex-direction:column;gap:8px;flex:1 1 320px;min-width:0">
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">${corner(0, 0, 'Arriba izq.')}${corner(100, 0, 'Arriba der.')}${corner(0, 100, 'Abajo izq.')}${corner(100, 100, 'Abajo der.')}</div>
        ${ovRange(group, 'x', 'Horizontal', 0, 100, ox)}${ovRange(group, 'y', 'Vertical', 0, 100, oy)}</div></div>
      <span class="eb">Tamaño</span>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">${(group === 'radarOverlay' ? [[40, 'Pequeño'], [60, 'Mediano'], [85, 'Grande']] : [[85, 'Pequeño'], [100, 'Mediano'], [125, 'Grande']]).map(([v, tx]) => `<button type="button" class="tab small${sc === v ? ' on' : ''}" data-set="${group}.scale" data-val="${v}">${tx}</button>`).join('')}<button type="button" class="tab small${O.fit === true ? ' on' : ''}" data-set="${group}.fit" title="Ensancha el overlay solo hasta que se lea todo el texto">Ajustar al texto</button></div>
      ${ovRange(group, 'scale', 'Ajuste fino', 25, 200, sc)}
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 24px" title="Ensancha o alarga el overlay por separado, sin mantener la proporción. El extremo izquierdo es automático.">${ovSize(group, 'w', 'Ancho', 100, 1200, Number(O.w) || 0)}${ovSize(group, 'h', 'Altura', 100, 1200, Number(O.h) || 0)}</div>
      <span class="eb">Opacidad</span>${ovBtns(group, 'opacity', O.opacity, [[50, '50 %'], [70, '70 %'], [85, '85 %'], [100, '100 %']])}
      <button type="button" class="tab" ${testAttr} style="align-self:flex-start" title="Lo muestra 15 segundos con datos de ejemplo">Probar overlay (15 s)</button>${extra}`}
    </section>`;
  };
  const overlayCard = ovCard('overlay', OV, 'Overlay · Materiales Colonización', 'Una ventana pequeña con lo que falta en los proyectos de Raven que estás haciendo (Colonización › Raven). Usa la skin de la app.', 'Ctrl + Alt + O',
    setRow('overlay.onlyMarket', 'Solo en el mercado o en la obra', 'Aparece al abrir el mercado de una estación o puerto, o al atracar en una obra en construcción; se oculta al cerrar el menú de la estación o al despegar', OV.onlyMarket !== false), 'data-ovltest="1"');
  const radarOvCard = ovCard('radarOverlay', RV, 'Overlay · Radar de minería', 'El radar de Minería sobre el juego: en el Rhino con lo explorado, el centro y el borde del sitio; en la nave, con los sitios de la flota. Usa la skin de la app.', 'Ctrl + Alt + R', '', 'data-ovltest-radar="1"');
  const brujulaOvCard = ovCard('brujulaOverlay', BV, 'Overlay · Brújula', 'La brújula sobre el juego, con la distancia y el giro hacia el destino de superficie: la planta que marcas en Exobiología, un destino del juego o unas coordenadas. Sale en la superficie, en el SRV, a pie y en órbita baja cuando el destino está en ese cuerpo. Por defecto va sin marco ni fondo para que no moleste; actívalos aquí si los quieres.', 'Ctrl + Alt + B', '', 'data-ovltest-brujula="1"');
  const exoOvCard = ovCard('exoOverlay', XV, 'Overlay · Muestras de exobiología', 'El radar de muestreo sobre el juego: sale al tomar la primera muestra de una planta y se oculta al analizarla. Enseña cuánto te falta para poder tomar la siguiente, el círculo de distancia mínima y hacia dónde apunta el morro de la nave.', 'Ctrl + Alt + E', '', 'data-ovltest-exo="1"');
  const rareOvCard = ovCard('rareOverlay', PV, 'Overlay · Planetas raros', 'El aviso de tus alarmas de planetas raros sobre el juego (Navegación › Planetas raros): una tarjeta parpadeante con el color de la alarma que sale sola al entrar en un sistema con un planeta que la cumple, y se quita al pulsar «Visto» en la app. En cada alarma eliges si usa el overlay.', 'Ctrl + Alt + P', '', 'data-ovltest-rare="1"');
  const sysOvCard = ovCard('sysOverlay', SV, 'Overlay · Plantas del sistema', 'Los planetas del sistema que tienen plantas, con cada género y su valor (mínimo – máximo si aún no se sabe la especie), como el de SrvSurvey. Se actualiza solo con el FSS, el DSS y tus escaneos, usa Spansh y las reglas de predicción (puede dar algún falso positivo), y sale mientras haya plantas en el sistema. Para quitarlo, desactívalo aquí.', 'Ctrl + Alt + S', '', 'data-ovltest-sys="1"');
  const valOvCard = ovCard('valOverlay', VLV, 'Overlay · Planetas valiosos', 'Al llegar a un sistema enseña los planetas que valen más del valor que escribes en Navegación › Exploración (los que ya conoce Spansh y los que vas escaneando con el FSS), con su distancia y lo que pagan cartografiados, para ir solo a por esos. Los ya cartografiados salen tachados y se oculta cuando no queda ninguno.', 'Ctrl + Alt + V', '', 'data-ovltest-val="1"');
  const AV = p.overlayAvoid || {};
  const avoidCard = `<section class="pn card"><span class="ti" style="font-size:16px">Overlay · Disposición</span>
      ${isWeb ? '<span class="soft" style="font-size:14px">Se configura desde el PC.</span>' : `${setRow('overlayAvoid.enabled', 'Evitar que los overlays se solapen', AV.enabled === false ? 'Desactivado: los overlays pueden taparse entre sí' : 'Activado: si dos se pisan, el que llegó después se aparta solo', AV.enabled !== false)}
      <span class="soft" style="font-size:13px;line-height:1.35">Cuando dos overlays se tapan, el que acaba de aparecer se coloca en el hueco libre más cercano (sin tocar tus ajustes) y sale un aviso en el juego 20 s: <b>Ctrl + Alt + G</b> guarda esa posición y <b>Ctrl + Alt + Z</b> los deja como estaban; en ese caso no se vuelve a mover ese par hasta que cambies la posición o el tamaño de algún overlay. La posición y el tamaño de cada uno se eligen en su tarjeta.</span>`}
    </section>`;
  const aspect = forgeAspect(p, pickers);
  // Overlays en OBS: cada overlay como fuente «Navegador» de OBS (direcciones con clave; core/obs.js). Solo en el PC.
  const OB = ui.obs; const obsOn = !!(p.obs && p.obs.enabled);
  const obsSub = !obsOn ? 'Desactivado · los overlays solo se ven sobre el juego'
    : !OB ? 'Arrancando…' : OB.error ? esc(OB.error) : !OB.running ? 'Arrancando…'
      : `Activado · funciona en este PC (puerto ${OB.port})${OB.clients ? ` · ${OB.clients === 1 ? 'Una fuente de OBS conectada' : `${OB.clients} fuentes de OBS conectadas`}` : ''}`;
  const obsStep = (n, html) => `<span style="display:flex;gap:12px;align-items:flex-start"><span style="flex:none;width:26px;height:26px;border-radius:50%;background:var(--amber,#ffb347);color:#04080f;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:15px">${n}</span><span style="font-size:14px;line-height:1.3;min-width:0">${html}</span></span>`;
  const obsBox = 'border:1px solid color-mix(in srgb,var(--cyan,#7fd6ff) 28%,transparent);padding:8px 16px;display:flex;flex-direction:column;gap:6px';
  const obsRows = !obsOn ? '' : !OB ? '<span class="soft" style="font-size:14px">Cargando las direcciones…</span>' : `<span style="display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:8px">${OB.overlays.map((o) => `
      <span style="display:flex;gap:8px 12px;align-items:center;border:1px solid color-mix(in srgb,var(--cyan,#7fd6ff) 22%,transparent);padding:4px 12px;min-width:0">
        <span style="display:flex;flex-direction:column;min-width:0;flex:1"><span class="va nowrap" style="font-size:16px">${esc(o.label)}</span><span class="soft nowrap" style="font-size:12px">${esc(t('Tamaño recomendado en OBS:'))} ${o.w} × ${o.h} px</span><span class="num cyan" style="font-size:12px;overflow-wrap:anywhere" title="${esc(t('La clave secreta no se ve aquí: se copia con el botón'))}">${esc(o.url.replace(/^https?:\/\/[^/]+/, '').replace(/k=[0-9a-f]+/, 'k=••••'))}</span></span>
        <button type="button" class="tab small" data-obscopy="${esc(o.id)}" style="flex:none">${ui.obsCopied === o.id ? t('✓ Copiada') : t('Copiar dirección')}</button>
        <button type="button" class="tab small" data-obsopen="${esc(o.id)}" style="flex:none" title="${esc(t('Se abre en tu navegador con datos de ejemplo'))}">${t('Vista previa')}</button>
      </span>`).join('')}</span>`;
  const obsBlock = isWeb ? '' : `<section class="pn card"><span class="ti" style="font-size:16px">Overlays en OBS</span>
      <span class="soft" style="font-size:15px;line-height:1.4">Muestra tus overlays en tu directo <b>sin que aparezcan sobre el juego</b> y sin tener que capturar la ventana del juego. Cada overlay se convierte en una fuente de OBS independiente que colocas y dimensionas como quieras.</span>
      ${setRow('obs.enabled', 'Activar overlays para OBS', obsSub, obsOn)}
      <span style="${obsBox}"><span class="eb" style="color:var(--cyan,#7fd6ff)">Cómo se usa, en 4 pasos</span>
        <span style="display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:8px 28px">
        ${obsStep(1, '<b>Activa el interruptor de arriba</b> y deja ED BUBBLE abierto mientras juegas. Los overlays de OBS funcionan aunque el overlay de dentro del juego esté desactivado.')}
        ${obsStep(2, '<b>En OBS, añade una fuente «Navegador»</b> (botón + en Fuentes). Deja desmarcado «Apagar la fuente cuando no está visible» y marca «Actualizar el navegador cuando la escena se active».')}
        ${obsStep(3, '<b>Pega la dirección del overlay</b> (botón «Copiar dirección» de abajo) en el campo URL y pon el ancho y el alto recomendados. El fondo es transparente: se ve solo el overlay.')}
        ${obsStep(4, '<b>Colócalo donde quieras</b> en la escena: arrastrándolo, cambiándolo de tamaño o moviéndolo a otra escena o pantalla. Se actualiza solo con lo que pasa en el juego y usa tu skin, idioma y ajustes de marco y fondo.')}
        </span>
      </span>
      ${obsOn ? `<span class="eb" style="margin-top:4px">Una dirección por overlay</span>${obsRows}
      <span class="soft" style="font-size:13px;line-height:1.4">«Vista previa» abre la dirección en tu navegador con datos de ejemplo, para comprobar que funciona antes de ir a OBS. Los ajustes de marco, fondo, opacidad y tamaño de cada overlay (en su página de Ajustes) también valen para OBS; la posición no: en OBS lo colocas tú.</span>
      <span class="eb" style="margin-top:4px">Opciones</span>
      ${setRow('obs.always', 'Mostrar siempre, aunque el juego no esté delante', 'En OBS los overlays se ven siempre que tengan datos. Desactívalo para que imiten lo que ves en el juego (solo con Elite delante).', !p.obs || p.obs.always !== false)}
      ${setRow('obs.lan', 'Usar OBS desde otro PC (stream con dos ordenadores)', p.obs && p.obs.lan ? 'Activado: las direcciones salen con la IP de tu red local y valen en otros PC de tu casa.' : 'Desactivado: las direcciones solo funcionan en este PC (127.0.0.1). Al activarlo salen con la IP de tu red local.', !!(p.obs && p.obs.lan))}
      <span style="border-left:3px solid var(--amber,#ffb347);padding:6px 12px;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;background:color-mix(in srgb,var(--amber,#ffb347) 8%,transparent)">
        <span style="flex:1 1 320px;font-size:14px;line-height:1.35">🔒 Las direcciones llevan una clave secreta (?k=…): no las enseñes en el directo. Si se filtran, pulsa «Crear claves nuevas» y se invalidan al momento.</span>
        ${ui.obsKeyAsk ? `<span style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="soft" style="font-size:13px">Las fuentes de OBS dejarán de verse hasta que pegues las direcciones nuevas.</span><button type="button" class="tab small" data-obsnewkey="yes">Sí, crear claves nuevas</button><button type="button" class="tab small" data-obsnewkey="no">Cancelar</button></span>` : '<button type="button" class="tab small" data-obsnewkey="ask">Crear claves nuevas</button>'}
      </span>` : ''}
    </section>`;
  const tabletBlock = `<section class="pn card"><span class="ti" style="font-size:16px">Tablet</span>${webBlock}</section>`;
  const nUnbound = probs.filter((x) => x.status === 'unbound').length;
  const nClients = W && W.clients ? W.clients.length : 0;
  const nSetup = isWeb ? 0 : setupPendingCount();
  const CATS = [
    ...(isWeb ? [] : [{ id: 'puesta', label: t('Puesta a punto'), html: setupCardHtml() + novCardHtml(), tag: nSetup ? t('{n} por revisar', { n: nSetup }) : '', kw: 'bienvenida asistente primer arranque novedades cambios versión actualización comprobaciones configurar' }]),
    { id: 'salto', label: t('Salto automático'), html: jump, kw: 'saltar seccion cambiar solo automatico' },
    { id: 'idioma', label: t('Idioma'), html: langSettingsHtml(), tag: langMismatch() ? t('no coincide') : '', kw: 'idioma language español inglés english spanish juego diario traducir' },
    { id: 'aspecto', label: t('Aspecto'), html: aspect, kw: 'skin tema color fuente tipografia letra botones forma scify estilo' },
    ...(isWeb ? [{ id: 'tablet', label: t('Esta tablet'), html: tabletScreens, kw: 'pantalla completa vibrar encendida sesion pc cerrar' }]
      : [{ id: 'pantalla', label: t('Pantalla y orientación'), html: screens, kw: 'monitor ventana vertical horizontal automatica completa indicadores' },
        { id: 'tablet', label: t('Tablet'), html: tabletBlock, tag: webOn && nClients ? `${nClients} ${nClients === 1 ? 'conectada' : 'conectadas'}` : '', kw: 'movil navegador pin qr wifi cliente web' },
        { id: 'obs', label: t('Overlays en OBS (stream)'), html: obsBlock, tag: obsOn ? t('activado') : '', kw: 'obs stream directo streaming twitch youtube fuente navegador browser source overlays transparente captura emitir' }]),
    { id: 'overlay', label: t('Overlay · Colonización'), html: overlayCard, tag: OV.enabled ? t('activado') : '', kw: 'overlay materiales lista compra colonizacion raven superposicion juego ventana posicion transparencia' },
    { id: 'overlaybrujula', label: t('Overlay · Brújula'), html: brujulaOvCard, tag: BV.enabled ? t('activado') : '', kw: 'overlay brujula destino planta marcada exobiologia superficie coordenadas superposicion juego ventana posicion transparencia' },
    { id: 'overlayrare', label: t('Overlay · Planetas raros'), html: rareOvCard, tag: PV.enabled ? t('activado') : '', kw: 'overlay planetas raros alarma aviso atmosfera exploracion superposicion juego ventana posicion transparencia' },
    { id: 'overlaydisp', label: t('Overlay · Disposición'), html: avoidCard, tag: AV.enabled === false ? '' : t('activado'), kw: 'overlay disposicion solapar solapan pisan colocar posicion huecos aviso' },
    { id: 'overlayvaliosos', label: t('Overlay · Planetas valiosos'), html: valOvCard, tag: VLV.enabled ? t('activado') : '', kw: 'overlay planetas valiosos valor filtro exploracion cartografiar objetivo spansh fss superposicion juego ventana posicion transparencia' },
    { id: 'overlaysistema', label: t('Overlay · Plantas del sistema'), html: sysOvCard, tag: SV.enabled ? t('activado') : '', kw: 'overlay plantas sistema planetas exobiologia valor srvsurvey generos fss superposicion juego ventana posicion transparencia' },
    { id: 'overlayexo', label: t('Overlay · Muestras de exobiología'), html: exoOvCard, tag: XV.enabled ? t('activado') : '', kw: 'overlay muestras exobiologia plantas radar distancia minima morro superposicion juego ventana posicion transparencia' },
    { id: 'overlayradar', label: t('Overlay · Radar de minería'), html: radarOvCard, tag: RV.enabled ? t('activado') : '', kw: 'overlay radar mineria rhino exploracion sitios flota superposicion juego ventana posicion transparencia' },
    ...(isWeb ? [] : [{ id: 'carriertwitch', label: t('Carrier para Twitch'), html: carrierTwitchCard, tag: CTP.enabled ? t('activado') : '', kw: 'carrier twitch chat bot streamer.bot comando directo streaming txt archivo ubicacion' }]),
    { id: 'skull', label: t('Skull Mining (flota)'), html: skullCard, tag: SW.configured ? t('conectado') : '', kw: 'skull mining flota web sitios minería url clave marcar' },
    { id: 'avisos', label: t('Al abrir y avisos'), html: start, kw: 'alertas cabecera inicio abrir arrancar' },
    { id: 'eddn', label: t('Datos en vivo (EDDN)'), html: eddnCard, kw: 'eddn comunidad vigilados radio colonizacion' },
    { id: 'teclas', label: t('Teclas del juego'), html: keys, tag: nUnbound ? t('{n} sin asignar', { n: nUnbound }) : probs.length ? t('{n} pendientes', { n: probs.length }) : '', kw: 'controles binds asignar pendientes preset' },
    { id: 'datos', label: t('Datos y registro'), html: about, kw: 'idioma version journal registro carpeta informacion' },
    ...(isWeb ? [] : [{ id: 'actualizaciones', label: t('Actualizaciones'), html: upd, kw: 'version github actualizar' }]),
  ];
  const cat = CATS.find((x) => x.id === ui.setCat) || CATS[0];
  // el título propio del bloque ya lo dice la categoría: se quita el primero de cada bloque (y las tarjetas anidadas pierden marco)
  const flat = (h) => h.replace(/<span class="ti" style="font-size:16px">[^<]*<\/span>/, '').replace(/<section class="pn card"[^>]*>/g, '<section class="set-blk" style="display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0;flex:1">');
  // buscador: filas de ajustes (los interruptores) y categorías enteras, sin tildes ni mayúsculas
  const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const toks = norm(ui.setQ).split(/\s+/).filter(Boolean);
  let body;
  if (toks.length) {
    const groups = [];
    for (const k of CATS) {
      if (toks.every((t) => norm(`${k.label} ${k.kw}`).includes(t))) { groups.push(`<span class="eb" style="margin-top:4px">${esc(k.label)}</span>${flat(k.html)}`); continue; }
      const rows = (k.html.match(/<button type="button" class="set-row[\s\S]*?<\/button>/g) || []).filter((r) => { const tx = norm(r.replace(/<[^>]+>/g, ' ')); return toks.every((t) => tx.includes(t)); });
      if (rows.length) groups.push(`<span class="eb" style="margin-top:4px">${esc(k.label)}</span>${rows.join('')}`);
    }
    body = groups.length ? groups.join('') : `<div class="empty" style="flex:1">Ningún ajuste coincide con «${esc(ui.setQ.trim())}»</div>`;
  } else body = flat(cat.html);
  const portrait = !!ui.portrait;
  const head = toks.length ? `<span class="ti" style="font-size:18px">Resultados de la búsqueda</span>` : `<span class="ti" style="font-size:18px">${esc(cat.label)}</span>`;
  const catBtns = CATS.map((k) => `<button type="button" class="tab${!toks.length && k.id === cat.id ? ' on' : ''}" data-setcat="${k.id}" aria-pressed="${!toks.length && k.id === cat.id}" style="${portrait ? 'padding:0 12px;white-space:nowrap' : 'width:100%;height:32px;display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left'}"><span>${esc(k.label)}</span>${k.tag ? `<span class="amber" style="font-size:12px;letter-spacing:.06em;white-space:nowrap">${esc(k.tag)}</span>` : ''}</button>`).join('');
  const left = `<section class="pn card" data-scroll-ok="1" style="${portrait ? 'gap:10px;padding:14px 16px' : 'gap:12px;overflow-y:auto'}">
      <span class="ti" style="font-size:18px">${t('Ajustes')}</span>
      <input id="set-search" class="search" type="search" spellcheck="false" autocomplete="off" aria-label="${t('Buscar ajuste')}" placeholder="${t('Buscar ajuste…')}" value="${esc(ui.setQ || '')}" style="${portrait ? 'height:40px' : ''}">
      <nav aria-label="Categorías de ajustes" style="${portrait ? 'display:flex;flex-wrap:wrap;gap:6px' : 'display:flex;flex-direction:column;gap:3px'}">${catBtns}</nav>
    </section>`;
  const right = `<section class="pn card" id="set-pane" style="overflow-y:auto;gap:12px">${head}${body}</section>`;
  return `${qrOverlay}<div style="display:grid;${portrait ? 'grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)' : 'grid-template-columns:420px minmax(0,1fr)'};gap:12px;min-height:0;height:100%">${left}${right}</div>`;
}
