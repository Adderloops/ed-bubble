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
      tx.append(el('b', '', `Nueva versión ${st.version} disponible`));
      tx.append(el('span', '', st.canInstall ? `Tienes la ${st.current}` : `Tienes la ${st.current}. Modo desarrollo: instálala desde GitHub`));
      if (st.canInstall) acts.push(btn('Actualizar ahora', 'pri', () => api.updaterDownload()));
      else if (st.page) acts.push(btn('Ver en GitHub', 'pri', () => api.updaterOpen()));
      acts.push(btn(st.canInstall ? 'Más tarde' : 'Cerrar', '', () => { dismissed = st.version; render(st); }));
    } else if (st.status === 'downloading') {
      ic = '⬇';
      tx.append(el('b', '', `Descargando ${st.version}… ${st.progress || 0} %`));
      const bar = el('div', 'upd-bar'); const fill = el('i'); fill.style.width = `${st.progress || 0}%`; bar.append(fill); tx.append(bar);
      acts.push(btn('Cancelar', '', () => api.updaterCancel()));
    } else if (st.status === 'ready') {
      tx.append(el('b', '', `Versión ${st.version} lista`));
      tx.append(el('span', '', 'Se cerrará la app, se instalará y se volverá a abrir sola'));
      acts.push(btn('Instalar y reiniciar', 'pri', () => api.updaterInstall()));
      acts.push(btn('Más tarde', '', () => { box.hidden = true; }));
    } else {
      ic = '!';
      tx.append(el('b', '', 'No se pudo descargar la actualización'));
      tx.append(el('span', '', st.error || ''));
      acts.push(btn('Reintentar', 'pri', () => api.updaterDownload()));
      acts.push(btn('Cerrar', '', () => { box.hidden = true; }));
    }
    box.append(el('span', 'upd-ic', ic), tx, el('span', 'upd-sp'), ...acts);
    box.hidden = false;
  }

  api.onUpdater(render);
  api.updaterState().then(render).catch(() => {});
})();
