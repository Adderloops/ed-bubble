'use strict';
// Aviso de actualización (franja #upd). Solo en la app de escritorio: el cliente web no tiene estas funciones.
(() => {
  const api = window.edbubble;
  const box = document.getElementById('upd');
  if (!api || !api.onUpdater || !box) return;
  let dismissed = null; // versión ocultada con «Más tarde» (hasta el próximo inicio)

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (label, cls, fn) => { const b = el('button', `bt ${cls || ''}`, label); b.type = 'button'; b.addEventListener('click', fn); return b; };

  function render(st) {
    box.textContent = '';
    if (!st || !['available', 'downloading', 'ready', 'error'].includes(st.status) || (st.status === 'available' && dismissed === st.version)) { box.hidden = true; return; }
    const tx = el('div', 'upd-tx');
    let ic = '⬆';
    const acts = [];
    if (st.status === 'available') {
      tx.append(el('b', '', t('Nueva versión {v} disponible', { v: st.version })));
      tx.append(el('span', '', st.canInstall ? t('Tienes la {v}', { v: st.current }) : t('Tienes la {v}. Modo desarrollo: instálala desde GitHub', { v: st.current })));
      if (st.canInstall) acts.push(btn(t('Actualizar ahora'), 'pri', () => api.updaterDownload()));
      else if (st.page) acts.push(btn(t('Ver en GitHub'), 'pri', () => api.updaterOpen()));
      acts.push(btn(st.canInstall ? t('Más tarde') : t('Cerrar'), '', () => { dismissed = st.version; render(st); }));
    } else if (st.status === 'downloading') {
      ic = '⬇';
      tx.append(el('b', '', t('Descargando {v}… {p} %', { v: st.version, p: st.progress || 0 })));
      const bar = el('div', 'upd-bar'); const fill = el('i'); fill.style.width = `${st.progress || 0}%`; bar.append(fill); tx.append(bar);
      acts.push(btn(t('Cancelar'), '', () => api.updaterCancel()));
    } else if (st.status === 'ready') {
      tx.append(el('b', '', t('Versión {v} lista', { v: st.version })));
      tx.append(el('span', '', t('Se cerrará la app, se instalará y se volverá a abrir sola')));
      acts.push(btn(t('Instalar y reiniciar'), 'pri', () => api.updaterInstall()));
      acts.push(btn(t('Más tarde'), '', () => { box.hidden = true; }));
    } else {
      ic = '!';
      tx.append(el('b', '', t('No se pudo descargar la actualización')));
      tx.append(el('span', '', st.error || ''));
      acts.push(btn(t('Reintentar'), 'pri', () => api.updaterDownload()));
      acts.push(btn(t('Cerrar'), '', () => { box.hidden = true; }));
    }
    box.append(el('span', 'upd-ic', ic), tx, el('span', 'upd-sp'), ...acts);
    box.hidden = false;
  }

  api.onUpdater(render);
  api.updaterState().then(render).catch(() => {});
})();
