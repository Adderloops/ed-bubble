'use strict';

/**
 * ED BUBBLE en la tablet: crea `window.edbubble` (lo mismo que preload.js en el PC) sobre un
 * WebSocket con la app de Windows. Lo carga solo la página servida por app/webserver.js;
 * la ventana de Electron no lo usa.
 *
 * Además: pantalla de PIN (8 cifras; la tablet guarda un token de sesión, no el PIN), reconexión automática, ajustes propios de cada tablet (skin,
 * pantalla completa, última sección…), mantener la pantalla encendida y vibración al pulsar.
 */
(function edbubbleWeb() {
  const VERSION = 1;
  // token = sesión que emite el PC tras acertar el PIN; pin = el que guardaban versiones anteriores (se cambia por un token y se borra)
  const LS = { token: 'edb.web.token', pin: 'edb.web.pin', prefs: 'edb.web.prefs' };
  const PIN_LENS = [6, 8]; // 8 cifras; 6 solo para el PIN de versiones anteriores que aún no se ha cambiado
  // Ajustes que guarda cada tablet (no cambian los del PC)
  const LOCAL_KEYS = ['skin', 'forge', 'forgeFav', 'forgeLast', 'forgeMine', 'skinFont', 'skinBtn', 'skinBtnGen', 'skinFrame', 'layoutMode', 'lastSection', 'startSection', 'fullscreen', 'keepAwake', 'haptics'];
  const LOCAL_DEFAULTS = { fullscreen: true, keepAwake: true, haptics: true };
  // Si no hay conexión, estas llamadas no se guardan para luego: una tecla pulsada tarde es peor que ninguna
  // Canales cuya respuesta es { ok, ... }: sin conexión devuelven { ok:false } (si no, la pantalla lanza TypeError y se queda «cargando»)
  const OK_CH = new Set(['ed:run', 'ed:plot', 'ed:neutron-plot', 'ed:spansh-plot', 'ed:spansh-ship', 'ed:target-set', 'ed:markets', 'ed:suggest', 'ed:system', 'ed:trade-sell', 'ed:trade-route', 'ed:buy-search', 'ed:build-route', 'ed:cleaner-search', 'ed:link-open', 'ed:link-save', 'ed:skull-connect', 'ed:skull-mark']);
  const lost = (ch) => (OK_CH.has(ch) ? { ok: false, error: 'Sin conexión con el PC' } : null);
  const NO_QUEUE = new Set(['ed:run', 'ed:plot', 'ed:neutron-plot', 'ed:spansh-plot', 'ed:rig', 'ed:explore', 'ed:target-set']);
  // Las llamadas en cola caducan: al reconectar, una búsqueda de hace minutos ya no interesa (los ajustes sí se conservan)
  const QUEUE_TTL = 20000;
  const DURABLE = new Set(['ed:settings-set', 'ed:pp-track']);
  // Dentro de la app de Android (android/): pantalla completa y encendida las pone la app
  const APP = (() => { try { return window.EDBubbleAndroid && window.EDBubbleAndroid.isApp() ? window.EDBubbleAndroid : null; } catch (e) { return null; } })();
  const buzz = (ms) => { try { if (APP) APP.vibrate(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* sin vibración */ } };

  const store = {
    get(k, def) { try { const v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
    set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } },
  };
  const local = { ...LOCAL_DEFAULTS, ...store.get(LS.prefs, {}) };
  const saveLocal = () => store.set(LS.prefs, local);

  let ws = null;
  let state = 'connecting'; // connecting | pin | locked | ready | lost
  let authed = false;
  let everReady = false; // ya se conectó alguna vez: si se corta, es «Conexión perdida», no la primera conexión
  let nextId = 1;
  let retry = 0;
  let retryTimer = null;
  let lastMsg = 0;
  let remotePrefs = null;
  let pinError = '';
  let pendingPin = ''; // PIN recién escrito: solo en memoria hasta que el PC lo acepte
  let authTimer = null;
  const pending = new Map(); // id → { resolve, reject }
  const queue = []; // llamadas hechas antes de conectar
  const listeners = new Map(); // canal → [callbacks]

  /* ---------- conexión ---------- */

  function connect() {
    clearTimeout(retryTimer); retryTimer = null;
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
    setState(everReady ? 'lost' : 'connecting');
    let sock;
    try { sock = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); } catch (e) { scheduleRetry(); return; }
    ws = sock;
    sock.onopen = () => {
      lastMsg = Date.now(); retry = 0;
      sendAuth();
    };
    sock.onmessage = (ev) => { lastMsg = Date.now(); onMessage(ev.data); };
    sock.onclose = () => {
      if (ws !== sock) return;
      ws = null; authed = false;
      for (const [, p] of pending) p.resolve(lost(p.ch)); // lo que estaba en camino se da por perdido
      pending.clear();
      if (state !== 'pin' && state !== 'locked') setState(everReady ? 'lost' : 'connecting');
      scheduleRetry();
    };
    sock.onerror = () => { /* llega también onclose */ };
  }

  /** Se identifica ante el PC: PIN recién escrito, si no el token guardado y, si no, el PIN antiguo guardado (una vez). */
  function sendAuth() {
    clearTimeout(authTimer); authTimer = null;
    const token = store.get(LS.token, '');
    const oldPin = store.get(LS.pin, '');
    if (pendingPin) { sendRaw({ t: 'auth', pin: pendingPin }); pendingPin = ''; }
    else if (token) sendRaw({ t: 'auth', token });
    else if (oldPin) sendRaw({ t: 'auth', pin: String(oldPin) });
    else setState('pin');
  }

  function scheduleRetry() {
    if (retryTimer) return;
    const wait = Math.min(10000, 1000 * 2 ** Math.min(retry++, 4));
    retryTimer = setTimeout(connect, wait);
  }

  function sendRaw(obj) { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(obj)); return true; } return false; }

  function onMessage(text) {
    let m; try { m = JSON.parse(text); } catch (e) { return; }
    if (m.t === 'hb') return;
    if (m.t === 'auth') {
      if (m.ok) {
        authed = true; everReady = true; pinError = '';
        // El PC se actualizó mientras la página seguía abierta en la tablet: recarga sola para coger la interfaz nueva (una vez por versión, sin bucles)
        try {
          const meta = document.querySelector('meta[name="ed-stamp"]'); const mine = meta && meta.content;
          if (m.stamp && mine && m.stamp !== mine && sessionStorage.getItem('ed-reload') !== m.stamp) { sessionStorage.setItem('ed-reload', m.stamp); location.reload(); return; }
        } catch (e) { /* sin sessionStorage: no se recarga */ }
        if (m.token) store.set(LS.token, m.token); // sesión nueva: a partir de ahora se reconecta con ella
        store.set(LS.pin, null); // el PIN ya no se guarda en la tablet
        setState('ready');
        while (queue.length) {
          const q = queue.shift();
          if (!DURABLE.has(q.ch) && Date.now() - q.at > QUEUE_TTL) q.resolve(lost(q.ch)); else sendCall(q.ch, q.args, q.resolve, q.reject);
        }
        // Ajustes del PC al día (por si cambiaron mientras la tablet no estaba)
        call('ed:settings', []).then((p) => { if (p) remotePrefs = p; });
      } else {
        // «bad» solo viene si el PC llegó a comprobar lo enviado; si estaba bloqueando, el token guardado se conserva
        const kept = !!(m.locked && !m.bad && store.get(LS.token, ''));
        if (m.bad === 'token') store.set(LS.token, null);
        if (!kept) store.set(LS.pin, null);
        pinError = m.locked ? (m.wait > 0 && m.wait < 90 ? `Demasiados intentos. Espera ${m.wait} s.` : 'Demasiados intentos. Espera unos minutos.') : m.bad === 'token' ? 'La sesión ha caducado. Escribe el PIN otra vez' : 'PIN incorrecto';
        setState(m.locked ? 'locked' : 'pin');
        if (kept) authTimer = setTimeout(() => { if (ws && ws.readyState === 1 && !authed) sendAuth(); }, Math.min(Math.max(m.wait || 30, 1), 600) * 1000 + 500);
      }
      return;
    }
    if (m.t === 'res') {
      const p = pending.get(m.id); if (!p) return;
      pending.delete(m.id);
      if (m.ok) p.resolve(m.result); else if (m.error === 'auth') p.resolve(lost(p.ch)); else p.reject(new Error(m.error));
      return;
    }
    if (m.t === 'ev') {
      for (const cb of listeners.get(m.ch) || []) { try { cb(m.data); } catch (e) { report(e); } }
    }
  }

  function sendCall(ch, args, resolve, reject) {
    const id = nextId++;
    pending.set(id, { resolve, reject, ch });
    if (!sendRaw({ t: 'call', id, ch, args })) { pending.delete(id); resolve(lost(ch)); }
  }

  function call(ch, args) {
    return new Promise((resolve, reject) => {
      if (authed && ws && ws.readyState === 1) { sendCall(ch, args, resolve, reject); return; }
      if (NO_QUEUE.has(ch)) { flash(); resolve(lost(ch)); return; }
      queue.push({ ch, args, resolve, reject, at: Date.now() });
    });
  }
  const on = (ch) => (cb) => { if (!listeners.has(ch)) listeners.set(ch, []); listeners.get(ch).push(cb); };
  const report = (e) => { try { sendRaw({ t: 'log', msg: `[shim] ${e && e.stack ? e.stack : e}` }); } catch (x) { /* nada */ } };

  // Vigilancia: si la wifi se corta sin aviso, el socket puede quedarse "abierto" sin recibir nada
  setInterval(() => { if (ws && ws.readyState === 1 && authed && Date.now() - lastMsg > 40000) { try { ws.close(); } catch (e) { /* nada */ } } }, 5000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (!ws) { retry = 0; connect(); }
    if (local.keepAwake) keepAwake(true);
  });
  window.addEventListener('online', () => { if (!ws) { retry = 0; connect(); } });

  /* ---------- ajustes propios de la tablet ---------- */

  function merged(p) {
    const out = { ...(p || remotePrefs || {}) };
    for (const k of LOCAL_KEYS) if (local[k] !== undefined) out[k] = local[k];
    return out;
  }
  function settings() { return call('ed:settings', []).then((p) => { if (p) remotePrefs = p; return merged(p); }); }
  function setSetting(key, value) {
    if (LOCAL_KEYS.includes(key)) {
      local[key] = value; saveLocal();
      if (key === 'fullscreen') fullscreen(!!value);
      if (key === 'keepAwake') keepAwake(!!value);
      return Promise.resolve(merged());
    }
    return call('ed:settings-set', [key, value]).then((p) => { if (p && !p.pcOnly) remotePrefs = p; return merged(); });
  }

  /* ---------- pantalla completa, pantalla encendida, vibración ---------- */

  const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  function fullscreen(want) {
    if (APP) return; // la app ya va a pantalla completa
    try {
      if (want && !fsOn()) {
        const el = document.documentElement;
        const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' });
        if (r && r.catch) r.catch(() => {});
        try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* no se puede */ }
      } else if (!want && fsOn()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } catch (e) { /* el navegador no deja */ }
  }

  let wakeLock = null; let wakeVideo = null;
  function keepAwake(on) {
    if (APP) { try { APP.keepAwake(!!on); } catch (e) { /* nada */ } return; }
    if (!on) {
      if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
      if (wakeVideo) wakeVideo.pause();
      return;
    }
    if (navigator.wakeLock && window.isSecureContext) {
      if (!wakeLock) navigator.wakeLock.request('screen').then((l) => { wakeLock = l; l.addEventListener('release', () => { wakeLock = null; }); }).catch(() => {});
      return;
    }
    // Sin HTTPS no hay Wake Lock: un vídeo diminuto en bucle mantiene la pantalla encendida en Android
    if (!wakeVideo) {
      wakeVideo = document.createElement('video');
      wakeVideo.setAttribute('playsinline', ''); wakeVideo.setAttribute('muted', ''); wakeVideo.muted = true; wakeVideo.loop = true;
      wakeVideo.src = 'web/awake.mp4';
      wakeVideo.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1';
      document.body.appendChild(wakeVideo);
    }
    const r = wakeVideo.play(); if (r && r.catch) r.catch(() => {});
  }

  // La pantalla completa y el vídeo necesitan un toque del usuario: se piden al levantar el dedo
  document.addEventListener('pointerup', () => {
    if (state !== 'ready' || APP) return;
    if (local.fullscreen && !fsOn()) fullscreen(true);
    if (local.keepAwake && !wakeLock && (!wakeVideo || wakeVideo.paused)) keepAwake(true);
  }, true);
  // Vibración corta al pulsar un botón que envía una tecla al juego
  document.addEventListener('pointerdown', (ev) => {
    if (!local.haptics) return;
    const b = ev.target && ev.target.closest && ev.target.closest('button[data-act]:not(:disabled), .plot-btn:not(:disabled)');
    if (b) buzz(12);
  }, true);
  // Sin menú del navegador al mantener pulsado (la app usa pulsaciones largas)
  document.addEventListener('contextmenu', (ev) => { if (!ev.target.closest('input, textarea')) ev.preventDefault(); });

  /* ---------- capa de conexión y PIN ---------- */

  let layer = null; let pinBuf = '';
  function setState(s) { state = s; paint(); }
  function flash() { if (!layer) return; layer.classList.remove('edbw-flash'); void layer.offsetWidth; layer.classList.add('edbw-flash'); }

  function paint() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', paint, { once: true }); return; }
    if (!layer) {
      layer = document.createElement('div'); layer.id = 'edbw';
      document.body.appendChild(layer);
      layer.addEventListener('pointerdown', onLayerPress);
      document.addEventListener('keydown', (ev) => {
        if (state !== 'pin' && state !== 'locked') return;
        if (/^\d$/.test(ev.key)) press(ev.key); else if (ev.key === 'Backspace') press('del'); else if (ev.key === 'Enter') press('ok');
      });
    }
    layer.className = state === 'ready' ? '' : `edbw-on edbw-${state}`;
    if (state === 'ready') { layer.innerHTML = ''; return; }
    if (state === 'connecting' || state === 'lost') {
      layer.innerHTML = `<div class="edbw-box edbw-small">
        <div class="edbw-brand">ED BUBBLE</div>
        <div class="edbw-spin"></div>
        <div class="edbw-msg">${state === 'lost' ? 'Conexión perdida con el PC' : 'Conectando con el PC…'}</div>
        <div class="edbw-sub">${state === 'lost' ? 'Reintentando. Los botones no envían nada hasta que vuelva la conexión.' : `Abre ED BUBBLE en el PC y activa <b>Tablet</b> en Ajustes › Pantalla.`}</div>
        <div class="edbw-host">${location.host}</div>
        ${APP ? '<button type="button" class="edbw-key edbw-pc" data-k="pc">Elegir otro PC</button>' : ''}
      </div>`;
      return;
    }
    const dots = Array.from({ length: 8 }, (_, i) => `<span class="edbw-dot${i < pinBuf.length ? ' on' : ''}"></span>`).join('');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].map((k) => `<button type="button" class="edbw-key${k === 'ok' ? ' ok' : k === 'del' ? ' del' : ''}" data-k="${k}"${k === 'ok' && !PIN_LENS.includes(pinBuf.length) ? ' disabled' : ''}>${k === 'del' ? 'Borrar' : k === 'ok' ? 'Entrar' : k}</button>`).join('');
    layer.innerHTML = `<div class="edbw-box">
      <div class="edbw-brand">ED BUBBLE <span>· Tablet</span></div>
      <div class="edbw-msg">Escribe el PIN de 8 cifras que aparece en el PC</div>
      <div class="edbw-sub">Ajustes › Pantalla › Tablet</div>
      <div class="edbw-dots">${dots}</div>
      <div class="edbw-err">${pinError}</div>
      <div class="edbw-pad">${keys}</div>
      ${APP ? '<button type="button" class="edbw-key edbw-pc" data-k="pc">Elegir otro PC</button>' : ''}
    </div>`;
  }

  function onLayerPress(ev) {
    const b = ev.target.closest('button[data-k]');
    if (!b || b.disabled) return;
    ev.preventDefault();
    if (local.haptics) buzz(10);
    press(b.dataset.k);
  }
  /** Envía el PIN escrito. No se guarda: si el PC lo acepta, devuelve un token y es lo único que se queda. */
  function submitPin() {
    if (!PIN_LENS.includes(pinBuf.length)) return;
    pendingPin = pinBuf; pinBuf = ''; pinError = '';
    if (local.fullscreen) fullscreen(true);
    setState('connecting');
    if (ws && ws.readyState === 1) sendAuth(); else connect();
  }
  function press(k) {
    if (k === 'pc') { if (APP) APP.changeServer(); return; }
    if (state === 'locked') { pinError = 'Demasiados intentos. Espera unos minutos.'; }
    if (k === 'del') pinBuf = pinBuf.slice(0, -1);
    else if (k === 'ok') {
      submitPin();
      return;
    } else if (pinBuf.length < 8) { pinBuf += k; pinError = ''; if (pinBuf.length === 8) { submitPin(); return; } }
    paint();
  }

  /* ---------- API igual que preload.js ---------- */

  const c = (ch) => (...args) => call(ch, args);
  window.edbubble = {
    isWeb: true,
    webVersion: VERSION,
    onUpdate: on('ed:update'),
    snapshot: c('ed:snapshot'),
    info: c('ed:info'),
    controls: c('ed:controls'),
    onControls: on('ed:controls'),
    run: c('ed:run'),
    suggest: c('ed:suggest'),
    system: c('ed:system'),
    markets: c('ed:markets'),
    plot: c('ed:plot'),
    plotCancel: c('ed:plot-cancel'),
    onPlotStatus: on('ed:plot-status'),
    log: (msg) => { if (!sendRaw({ t: 'log', msg: String(msg).slice(0, 4000) })) console.warn(msg); },
    bodies: c('ed:bodies'),
    recipes: c('ed:recipes'),
    colCosts: c('ed:colcosts'),
    raven: c('ed:raven'),
    shipData: c('ed:shipdata'),
    skull: c('ed:skull'),
    onSkull: on('ed:skull'),
    skullConnect: c('ed:skull-connect'),
    skullMark: c('ed:skull-mark'),
    skullDisconnect: c('ed:skull-disconnect'),
    rig: c('ed:rig'),
    explore: c('ed:explore'),
    skullRefresh: c('ed:skull-refresh'),
    openSkullWeb: c('ed:open-skull-web'),
    finalDest: c('ed:final-dest'),
    onFinalDest: on('ed:final-dest'),
    extOk: c('ed:ext-ok'),
    onExtOk: on('ed:ext-ok'),
    here: c('ed:here'),
    onHere: on('ed:here'),
    onBody: on('ed:body'),
    onFuelStops: on('ed:fuelstops'),
    ppTrack: c('ed:pp-track'),
    bgsTickRefresh: c('ed:bgs-tick-refresh'),
    bgsMy: c('ed:bgs-my'),
    bgsExclude: c('ed:bgs-exclude'),
    bgsManual: c('ed:bgs-manual'),
    bgsCopy: c('ed:bgs-copy'),
    bgsPost: c('ed:bgs-post'),
    bgsWebhookPaste: c('ed:bgs-webhook-paste'),
    bgsWebhookClear: c('ed:bgs-webhook-clear'),
    eddnWatch: c('ed:eddn-watch'),
    eddnSeen: c('ed:eddn-seen'),
    eddnStatus: c('ed:eddn-status'),
    eddnFollow: c('ed:eddn-follow'),
    clipboardRead: c('ed:clipboard-read'),
    targetSet: c('ed:target-set'),
    targetClear: c('ed:target-clear'),
    copy: c('ed:copy'),
    settings,
    setSetting,
    displays: () => Promise.resolve([]),
    moveToDisplay: () => Promise.resolve([]),
    bindsImport: c('ed:binds-import'),
    bindsAuto: c('ed:binds-auto'),
    bindsReload: c('ed:binds-reload'),
    bindsFolder: c('ed:binds-folder'),
    openData: c('ed:open-data'),
    open: (site, name, address) => call('ed:open', [{ site, name, address }]),
    builds: c('ed:builds'),
    buildImport: c('ed:build-import'),
    buildDelete: c('ed:build-delete'),
    shipExport: c('ed:ship-export'),
    buySearch: c('ed:buy-search'),
    buildRoute: c('ed:build-route'),
    cleanerSearch: c('ed:cleaner-search'),
    neutronPlot: c('ed:neutron-plot'),
    spanshShip: c('ed:spansh-ship'),
    spanshPlot: c('ed:spansh-plot'),
    neutronClear: c('ed:neutron-clear'),
    exoSystem: c('ed:exo-system'),
    exoPlan: c('ed:exo-plan'),
    pageSet: () => Promise.resolve(true),
    page: () => Promise.resolve(''),
    bioVariants: c('ed:bio-variants'),
    rare: c('ed:rare'),
    onRare: () => {},
    overlayTestRare: async () => false,
    routeImport: async () => ({ ok: false, error: 'Importar rutas solo se puede desde la app del PC' }),
    tradeSell: c('ed:trade-sell'),
    tradeRoute: c('ed:trade-route'),
    tradeRouteClear: c('ed:trade-route-clear'),
    commodityList: c('ed:commodity-list'),
    openStation: c('ed:open-station'),
    links: c('ed:links'),
    linkSave: c('ed:link-save'),
    linkDelete: c('ed:link-delete'),
    linkMove: c('ed:link-move'),
    linkOpen: c('ed:link-open'),
    linkPickFile: c('ed:link-pick-file'),
    linkPickIcon: c('ed:link-pick-icon'),
    webInfo: c('ed:web-info'),
    onWeb: on('ed:web'),
    webNewPin: c('ed:web-newpin'),
    // Solo en la tablet
    webLocal: () => ({ ...local, app: !!APP, fullscreenNow: fsOn(), fullscreenAvailable: !!(document.fullscreenEnabled || document.webkitFullscreenEnabled), host: location.host }),
    webChangePc: () => { if (APP) APP.changeServer(); },
    // Cierra la sesión de esta tablet: el PC borra su token y aquí se olvida todo (hay que escribir el PIN otra vez)
    webForget: () => { sendRaw({ t: 'logout' }); store.set(LS.token, null); store.set(LS.pin, null); pendingPin = ''; authed = false; if (ws) ws.close(); setState('pin'); },
  };

  // Abierta desde el QR del PC: el PIN viene en la dirección (…/#pin=12345678). Se usa una vez y se quita de la barra.
  (() => {
    const m = /(?:^#|&)pin=(\d{6}|\d{8})(?:&|$)/.exec(location.hash || '');
    if (!m) return;
    pendingPin = m[1];
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* sin historial: da igual */ }
  })();

  paint();
  connect();
}());
