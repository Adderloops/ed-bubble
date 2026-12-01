'use strict';

/**
 * ED BUBBLE en la tablet: crea `window.edbubble` (lo mismo que preload.js en el PC) sobre un
 * WebSocket con la app de Windows. Lo carga solo la página servida por app/webserver.js;
 * la ventana de Electron no lo usa.
 *
 * Además: pantalla de PIN, reconexión automática, ajustes propios de cada tablet (skin,
 * pantalla completa, última sección…), mantener la pantalla encendida y vibración al pulsar.
 */
(function edbubbleWeb() {
  const VERSION = 1;
  const LS = { pin: 'edb.web.pin', prefs: 'edb.web.prefs' };
  // Ajustes que guarda cada tablet (no cambian los del PC)
  const LOCAL_KEYS = ['skin', 'lastSection', 'startSection', 'fullscreen', 'keepAwake', 'haptics'];
  const LOCAL_DEFAULTS = { fullscreen: true, keepAwake: true, haptics: true };
  // Si no hay conexión, estas llamadas no se guardan para luego: una tecla pulsada tarde es peor que ninguna
  const NO_QUEUE = new Set(['ed:run', 'ed:plot', 'ed:neutron-plot', 'ed:rig', 'ed:target-set']);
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
  let nextId = 1;
  let retry = 0;
  let retryTimer = null;
  let lastMsg = 0;
  let remotePrefs = null;
  let pinError = '';
  const pending = new Map(); // id → { resolve, reject }
  const queue = []; // llamadas hechas antes de conectar
  const listeners = new Map(); // canal → [callbacks]

  /* ---------- conexión ---------- */

  function connect() {
    clearTimeout(retryTimer); retryTimer = null;
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
    setState(authed ? 'lost' : 'connecting');
    let sock;
    try { sock = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); } catch (e) { scheduleRetry(); return; }
    ws = sock;
    sock.onopen = () => {
      lastMsg = Date.now(); retry = 0;
      const pin = store.get(LS.pin, '');
      if (pin) sendRaw({ t: 'auth', pin }); else setState('pin');
    };
    sock.onmessage = (ev) => { lastMsg = Date.now(); onMessage(ev.data); };
    sock.onclose = () => {
      if (ws !== sock) return;
      ws = null; authed = false;
      for (const [, p] of pending) p.resolve(null); // lo que estaba en camino se da por perdido
      pending.clear();
      if (state !== 'pin' && state !== 'locked') setState(remotePrefs ? 'lost' : 'connecting');
      scheduleRetry();
    };
    sock.onerror = () => { /* llega también onclose */ };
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
        authed = true; pinError = '';
        setState('ready');
        while (queue.length) { const q = queue.shift(); sendCall(q.ch, q.args, q.resolve, q.reject); }
        // Ajustes del PC al día (por si cambiaron mientras la tablet no estaba)
        call('ed:settings', []).then((p) => { if (p) remotePrefs = p; });
      } else {
        store.set(LS.pin, null);
        pinError = m.locked ? 'Demasiados intentos. Espera unos minutos.' : 'PIN incorrecto';
        setState(m.locked ? 'locked' : 'pin');
      }
      return;
    }
    if (m.t === 'res') {
      const p = pending.get(m.id); if (!p) return;
      pending.delete(m.id);
      if (m.ok) p.resolve(m.result); else if (m.error === 'auth') p.resolve(null); else p.reject(new Error(m.error));
      return;
    }
    if (m.t === 'ev') {
      for (const cb of listeners.get(m.ch) || []) { try { cb(m.data); } catch (e) { report(e); } }
    }
  }

  function sendCall(ch, args, resolve, reject) {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    if (!sendRaw({ t: 'call', id, ch, args })) { pending.delete(id); resolve(null); }
  }

  function call(ch, args) {
    return new Promise((resolve, reject) => {
      if (authed && ws && ws.readyState === 1) { sendCall(ch, args, resolve, reject); return; }
      if (NO_QUEUE.has(ch)) { flash(); resolve(null); return; }
      queue.push({ ch, args, resolve, reject });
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
    const dots = Array.from({ length: 6 }, (_, i) => `<span class="edbw-dot${i < pinBuf.length ? ' on' : ''}"></span>`).join('');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].map((k) => `<button type="button" class="edbw-key${k === 'ok' ? ' ok' : k === 'del' ? ' del' : ''}" data-k="${k}"${k === 'ok' && pinBuf.length < 6 ? ' disabled' : ''}>${k === 'del' ? 'Borrar' : k === 'ok' ? 'Entrar' : k}</button>`).join('');
    layer.innerHTML = `<div class="edbw-box">
      <div class="edbw-brand">ED BUBBLE <span>· Tablet</span></div>
      <div class="edbw-msg">Escribe el PIN que aparece en el PC</div>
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
  function press(k) {
    if (k === 'pc') { if (APP) APP.changeServer(); return; }
    if (state === 'locked') { pinError = 'Demasiados intentos. Espera unos minutos.'; }
    if (k === 'del') pinBuf = pinBuf.slice(0, -1);
    else if (k === 'ok') {
      if (pinBuf.length !== 6) return;
      store.set(LS.pin, pinBuf); pinBuf = ''; pinError = '';
      if (local.fullscreen) fullscreen(true);
      if (ws && ws.readyState === 1) { sendRaw({ t: 'auth', pin: store.get(LS.pin, '') }); setState('connecting'); } else { setState('connecting'); connect(); }
      return;
    } else if (pinBuf.length < 6) { pinBuf += k; pinError = ''; }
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
    shipData: c('ed:shipdata'),
    skull: c('ed:skull'),
    onSkull: on('ed:skull'),
    skullConnect: c('ed:skull-connect'),
    skullDisconnect: c('ed:skull-disconnect'),
    rig: c('ed:rig'),
    skullRefresh: c('ed:skull-refresh'),
    openSkullWeb: c('ed:open-skull-web'),
    here: c('ed:here'),
    onHere: on('ed:here'),
    onBody: on('ed:body'),
    onFuelStops: on('ed:fuelstops'),
    ppTrack: c('ed:pp-track'),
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
    neutronPlot: c('ed:neutron-plot'),
    neutronClear: c('ed:neutron-clear'),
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
    webForget: () => { store.set(LS.pin, null); authed = false; if (ws) ws.close(); setState('pin'); },
  };

  paint();
  connect();
}());
