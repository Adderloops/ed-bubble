'use strict';

/**
 * ED BUBBLE · overlays en OBS: crea `window.edbubble` (lo justo para que una página de overlay funcione) sobre un WebSocket
 * con la app de Windows. Lo carga solo la página /obs/<overlay>?k=<clave> que sirve app/webserver.js (fuente «Navegador» de OBS).
 * Es de solo lectura: el servidor solo le deja pedir el estado del juego y los ajustes de aspecto (core/obs.js).
 * Sin PIN ni pantallas: si algo falla, un texto pequeño lo dice; si no, solo se ve el overlay sobre fondo transparente.
 */
(function edbubbleObs() {
  const params = new URLSearchParams(location.search);
  const KEY = params.get('k') || '';
  const DEMO = params.get('demo') === '1'; // vista previa: datos de ejemplo
  const EN = params.get('l') === 'en'; // idioma de los avisos (la dirección lo lleva si la app está en inglés)
  const ID = (/\/obs\/([a-z]+)/.exec(location.pathname) || [])[1] || '';
  // ajustes propios de cada overlay (para el tamaño); el resto viene de los ajustes del PC
  const GROUP = { colonizacion: 'overlay', brujula: 'brujulaOverlay', rare: 'rareOverlay', sistema: 'sysOverlay', samples: 'exoOverlay', radar: 'radarOverlay', valiosos: 'valOverlay' }[ID] || 'overlay';

  let ws = null; let authed = false; let nextId = 1; let retry = 0; let retryTimer = null; let lastMsg = 0;
  const pending = new Map(); const queue = []; const listeners = new Map();

  function note(text) {
    let el = document.getElementById('obs-msg');
    if (!text) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'obs-msg'; (document.body || document.documentElement).appendChild(el); }
    el.textContent = text;
  }

  function connect() {
    clearTimeout(retryTimer); retryTimer = null;
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
    let sock;
    try { sock = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); } catch (e) { scheduleRetry(); return; }
    ws = sock;
    sock.onopen = () => { lastMsg = Date.now(); sock.send(JSON.stringify({ t: 'auth', obs: KEY })); };
    sock.onmessage = (ev) => { lastMsg = Date.now(); onMessage(ev.data); };
    sock.onclose = () => {
      if (ws !== sock) return;
      ws = null; authed = false;
      for (const [, p] of pending) p.resolve(null);
      pending.clear();
      scheduleRetry();
    };
    sock.onerror = () => { /* llega también onclose */ };
  }
  function scheduleRetry() { if (!retryTimer) retryTimer = setTimeout(connect, Math.min(10000, 1000 * 2 ** Math.min(retry++, 4))); }

  function onMessage(text) {
    let m; try { m = JSON.parse(text); } catch (e) { return; }
    if (m.t === 'hb') return;
    if (m.t === 'auth') {
      if (m.ok) {
        authed = true; retry = 0; note('');
        try { // el PC se actualizó con la página abierta: recarga una vez para coger la versión nueva
          const meta = document.querySelector('meta[name="ed-stamp"]'); const mine = meta && meta.content;
          if (m.stamp && mine && m.stamp !== mine && sessionStorage.getItem('ed-reload') !== m.stamp) { sessionStorage.setItem('ed-reload', m.stamp); location.reload(); return; }
        } catch (e) { /* sin sessionStorage */ }
        while (queue.length) { const q = queue.shift(); sendCall(q.ch, q.args, q.resolve); }
      } else {
        const T = EN ? { key: 'ED BUBBLE · invalid key: copy the address again from Settings › Overlays in OBS', wait: 'ED BUBBLE · too many attempts, wait a moment', off: 'ED BUBBLE · overlays for OBS are turned off (Settings › Overlays in OBS)' }
          : { key: 'ED BUBBLE · clave no válida: copia la dirección otra vez desde Ajustes › Overlays en OBS', wait: 'ED BUBBLE · demasiados intentos, espera un momento', off: 'ED BUBBLE · overlays para OBS desactivados (Ajustes › Overlays en OBS)' };
        note(T[m.bad] || T.off);
      }
      return;
    }
    if (m.t === 'res') { const p = pending.get(m.id); if (!p) return; pending.delete(m.id); p.resolve(m.ok ? m.result : null); return; }
    if (m.t === 'ev') for (const cb of listeners.get(m.ch) || []) { try { cb(m.data); } catch (e) { /* un fallo del overlay no corta la conexión */ } }
  }

  function sendCall(ch, args, resolve) {
    const id = nextId++;
    pending.set(id, { resolve });
    try { ws.send(JSON.stringify({ t: 'call', id, ch, args })); } catch (e) { pending.delete(id); resolve(null); }
  }
  function call(ch, args) {
    return new Promise((resolve) => {
      if (authed && ws && ws.readyState === 1) sendCall(ch, args || [], resolve); else queue.push({ ch, args: args || [], resolve });
    });
  }
  const on = (ch) => (cb) => { if (!listeners.has(ch)) listeners.set(ch, []); listeners.get(ch).push(cb); };

  setInterval(() => { if (ws && ws.readyState === 1 && Date.now() - lastMsg > 40000) { try { ws.close(); } catch (e) { /* nada */ } } }, 5000);

  // Tamaño del overlay (el ajuste «Tamaño» de su página de Ajustes): la página lo aplica como zoom; la posición la pone OBS
  function applyZoom(p) {
    const o = (p && p[GROUP]) || {};
    const z = Math.min(2, Math.max(0.25, (Number(o.scale) || 100) / 100));
    document.documentElement.style.zoom = String(z);
  }
  // «Mostrar siempre» desactivado: solo se ve con Elite delante, como el overlay del juego
  function pollState() {
    call('ed:obs-state').then((s) => { document.documentElement.classList.toggle('obs-off', !!(s && s.show === false)); });
  }
  if (DEMO) document.documentElement.classList.add('demo'); // vista previa en el navegador: fondo oscuro para que se lea
  else setInterval(pollState, 1500);

  window.edbubble = {
    isWeb: true,
    isObs: true,
    snapshot: () => call('ed:snapshot'),
    onUpdate: on('ed:update'),
    settings: () => call('ed:obs-settings').then((p) => { if (p) applyZoom(p); return p; }),
    onOverlayPrefs: (cb) => { setInterval(() => { try { cb(); } catch (e) { /* nada */ } }, 3000); }, // ajustes al día sin recargar
    onOverlayTest: (cb) => { if (DEMO) setTimeout(() => cb(Date.now() + 12 * 3600 * 1000), 0); }, // vista previa: datos de ejemplo
    overlaySize: () => {},
    onOverlayAviso: () => {},
    raven: (force) => call('ed:raven', [!!force]),
    commodityList: () => call('ed:commodity-list'),
    bodies: () => call('ed:bodies'),
    page: () => call('ed:page').then((p) => p || ''),
    log: () => {},
    displays: () => Promise.resolve([]),
    eddnSeen: () => Promise.resolve(null),
  };

  connect();
}());
