'use strict';

/* ---------- cabecera y menú ---------- */
/** Los avisos que no caben en la cabecera se esconden y se resumen en un chip «+N» (el texto completo, en su globo). */
function fitAlerts(box) {
  const items = [...box.querySelectorAll('.alert')];
  if (items.length < 2) return;
  const scale = box.getBoundingClientRect().width / (box.offsetWidth || 1) || 1;
  const right = (el) => (el.getBoundingClientRect().right - box.getBoundingClientRect().left) / scale;
  const limit = box.clientWidth - 16;
  if (right(items[items.length - 1]) <= limit) return;
  const room = limit - 70; // sitio para el chip
  let keep = 0;
  while (keep < items.length - 1 && right(items[keep]) <= room) keep += 1;
  keep = Math.max(1, keep, items.filter((x) => x.classList.contains('danger') || x.classList.contains('rare')).length); // los avisos de peligro y de planeta raro nunca se esconden
  const hidden = items.slice(keep);
  const title = hidden.map((x) => x.textContent).join(' · ');
  ui.alertsHidden = hidden.map((x) => x.outerHTML); // se enseñan en el desplegable del chip «+N»
  for (const x of hidden) x.style.display = 'none';
  box.insertAdjacentHTML('beforeend', `<span class="alert warn alert-more" data-alertmore="1" title="${esc(title)}" style="cursor:pointer">+${hidden.length} ▾</span>`);
}
/** Desplegable con las alertas que no caben en la cabecera (se abre con el chip «+N», se cierra a los 8 s o al pulsar fuera). */
function renderAlertPop() {
  const old = document.getElementById('alert-pop'); if (old) old.remove();
  const box = $('hdr-alerts'); const hdr = box && box.parentElement;
  if (!ui.alertPop || !hdr || !ui.alertsHidden || !ui.alertsHidden.length || !box.querySelector('.alert-more')) { ui.alertPop = false; return; }
  hdr.insertAdjacentHTML('beforeend', `<div id="alert-pop" class="pn alert-pop">${ui.alertsHidden.join('')}</div>`);
  const pop = document.getElementById('alert-pop');
  pop.style.left = `${box.offsetLeft}px`; pop.style.top = `${box.offsetTop + box.offsetHeight + 6}px`; pop.style.width = `${Math.min(460, box.offsetWidth)}px`;
  for (const x of pop.querySelectorAll('.alert')) x.style.display = '';
  clearTimeout(ui.alertPopT); ui.alertPopT = setTimeout(() => { ui.alertPop = false; renderAlertPop(); }, 8000);
}
function renderHeader(s, v) {
  $('hdr-section').textContent = `ED BUBBLE · ${secLabel(SECTIONS.find((x) => x.id === ui.section))}`;
  $('hdr-settings').classList.toggle('on', ui.section === 'ajustes');
  $('hdr-system').textContent = or(clean(s.location.system), t('Esperando al juego…'));
  { const hs = $('hdr-system'); hs.style.fontSize = ''; if (hs.clientWidth && hs.scrollWidth > hs.clientWidth) { const fs = parseFloat(getComputedStyle(hs).fontSize); hs.style.fontSize = `${Math.max(12, Math.floor(fs * hs.clientWidth / hs.scrollWidth) - 1)}px`; } } // nombres de sistema largos: se reduce la letra para que quepan enteros
  const a = v.alerts.filter((x) => (!x.kind || ui.prefs.alerts[x.kind] !== false) && (x.level !== 'rare' || rareLive(x)));
  $('hdr-alerts').innerHTML = a.length
    ? `<span class="eb">${t('Alertas')}</span>${a.map((x) => {
      const go = x.goto || (x.level === 'info' ? 'vuelo' : null);
      const title = x.title || (x.level === 'info' && !x.goto ? 'Ver el esquema de atraque en Vuelo' : '');
      const st = `${x.level === 'rare' ? rareStyle(x.color) : ''}${go && x.level !== 'info' ? 'cursor:pointer' : ''}`;
      return `<span class="alert ${x.level}"${go ? ` data-goto="${go}"` : ''}${x.tab ? ` data-gotab="${esc(x.tab)}"` : ''}${title ? ` title="${esc(title)}"` : ''}${st ? ` style="${st}"` : ''}>${esc(x.text)}</span>`;
    }).join('')}`
    : `<span class="eb dim">${t('Alertas')}</span><span class="va soft" style="font-size:17px">${t('Sin alertas activas')}</span>`;
  ui.alertsHidden = null;
  fitAlerts($('hdr-alerts'));
  renderAlertPop();
  const recent = s.connection.lastEventAt && (Date.now() - Date.parse(s.connection.lastEventAt) < 15 * 60 * 1000);
  const lamp = (on, label, title) => `<span class="eb lamp ${on ? 'cyan' : ''}" title="${esc(title)}"><span class="dot ${on ? 'on' : ''}"></span>${label}</span>`;
  $('hdr-lamps').innerHTML = lamp(s.connection.journal, 'Journal', s.connection.journalFile || t('Sin Journal'))
    + lamp(s.connection.status && recent, t('Juego en vivo'), recent ? t('Eventos en los últimos 15 min') : t('Sin eventos recientes'))
    + lamp(ui.extOk === true, t('Datos externos'), ui.extOk === true ? t('Spansh responde') : ui.extOk === false ? t('Spansh no responde') : t('Sin consultas a Spansh todavía'))
    + (v.live && v.live.enabled ? lamp(!!(v.live.status && v.live.status.connected), 'EDDN', liveStatusText(v.live)) : '');
}

function railBtn(x, live) {
  const on = x.id === ui.section ? ' on' : '';
  const pin = x.id === ui.pinned ? ' pinned' : '';
  const dis = x.built ? '' : ' disabled title="Próximamente"';
  const dot = live === x.id ? '<span class="dot on"></span>' : '';
  const ico = pin ? PIN_ICON : '';
  const tip = x.built ? ` title="${pin ? 'Fijada: mantén pulsado 2 s para soltarla' : 'Mantén pulsado 2 s para fijar esta página'}"` : '';
  const nic = NAV_ICONS[x.id] ? `<span class="nv-ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${NAV_ICONS[x.id]}"></path></svg></span>` : '';
  return `<button type="button" class="nv${on}${pin}${x.home ? ' home' : ''}" data-sec="${x.id}"${dis}${tip}>${nic}<span class="nv-lb">${esc(secLabel(x))}${x.id === 'srv' && srvTabOf(ui.snap && ui.snap.view && ui.snap.view.srv) ? '<small class="nv-sub">desplegado</small>' : ''}</span>${ico || dot}</button>`;
}
function autojumpNote() {
  return `<span class="note foot" id="autojump">${ui.pinned ? `${t('Página fijada')}: <b class="cyan">${esc(t((SECTIONS.find((x) => x.id === ui.pinned) || {}).label || ''))}</b> · ${t('el salto automático espera')}` : `${t('Salto automático a la sección')}: <b class="${ui.autoJump ? 'cyan' : 'dim'}">${ui.autoJump ? t('activado') : t('desactivado')}</b>`}</span>`;
}
/** Menú vertical: Puente + un botón por grupo (Nave, Viaje…); el grupo de la sección actual enseña su nombre y se despliega al pulsarlo. */
function railPortraitHtml(live) {
  const groups = []; let g = null; let home = null;
  for (const x of SECTIONS) {
    if (x.group) { g = { name: x.group, items: [] }; groups.push(g); continue; }
    if (x.hidden) continue;
    if (x.home) home = x; else if (g) g.items.push(x);
  }
  const cur = SECTIONS.find((x) => x.id === ui.section) || {};
  const bar = (home ? railBtn(home, live).replace('class="nv', 'class="nv rb') : '') + groups.map((gr) => {
    const isCur = gr.items.some((x) => x.id === ui.section);
    const pinned = gr.items.some((x) => x.id === ui.pinned);
    const open = ui.railOpen === gr.name;
    const lb = isCur ? `<small>${esc(t(gr.name))} ▾</small><b>${esc(secLabel(cur))}</b>` : `${esc(t(gr.name))} ▾`;
    return `<button type="button" class="nv rb rg${isCur ? ' cur' : ''}${open ? ' open' : ''}" data-grp="${esc(gr.name)}"><span class="nv-lb">${lb}</span>${pinned ? PIN_ICON : ''}</button>`;
  }).join('');
  const og = groups.find((x) => x.name === ui.railOpen);
  const drop = og ? `<div class="rdrop">${og.items.map((x) => railBtn(x, live)).join('')}${autojumpNote()}</div>` : '';
  return `<div class="rbar">${bar}</div>${drop}`;
}
function renderRail(v) {
  const live = v ? v.mode.section : null;
  const html = ui.portrait
    ? railPortraitHtml(live)
    : SECTIONS.map((x) => (x.group ? `<span class="gp">${esc(t(x.group))}</span>` : x.hidden ? '' : railBtn(x, live))).join('') + autojumpNote();
  // solo se repinta si cambia: así la barra de la pulsación larga no se reinicia cada segundo
  if (html !== ui.railHtml) {
    ui.railHtml = html; $('rail').innerHTML = html;
    if (ui.hold) { const b = $('rail').querySelector(`button[data-sec="${ui.hold.sec}"]`); if (b) b.classList.add('holding'); }
  }
}
const PIN_ICON = '<svg class="pin" viewBox="0 0 16 16" width="15" height="15" aria-label="Fijada"><path d="M10.5 1.5l4 4-2 1-2.5 2.5.5 3.5-1.5 1.5L6 11l-4 4-1-1 4-4-3-3 1.5-1.5 3.5.5L9.5 3.5z" fill="currentColor"/></svg>';
