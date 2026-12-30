'use strict';

/* ED BUBBLE · idioma de la app y del juego: la pregunta de la primera vez (tras instalar o actualizar) y la categoría Idioma de Ajustes.
   Reglas (core/idioma.js lo repite para el proceso principal y los tests): el idioma del juego sale del diario (Fileheader.language) salvo que se fuerce a mano;
   el de la app es español o inglés; si no coinciden se avisa, pero no se bloquea nada. */

const LANGQ = { open: false, back: null, game: null, app: null, appTouched: false, html: '', prevFocus: null };
const LANG_NAMES = { es: 'Español', en: 'English', other: null };

const gameLangDetected = () => (ui.snap && ui.snap.state && ui.snap.state.gameLang && ui.snap.state.gameLang.code) || null;
/** Idioma del juego que cuenta: el forzado a mano o, en automático, el del diario (null si aún no se sabe). */
function gameLangEff() { const g = (ui.prefs && ui.prefs.gameLang) || 'auto'; return g === 'auto' ? gameLangDetected() : g; }
const appLangFor = (game) => (game === 'es' ? 'es' : 'en');
const langName = (code) => (code === 'es' ? 'Español' : code === 'en' ? 'English' : code === 'other' ? t('Otro idioma') : (code || '?'));
/** ¿Aviso de que app y juego no coinciden? (solo con un idioma del juego que la app traduce) */
function langMismatch() { const g = gameLangEff(); return !!(g && (g === 'es' || g === 'en') && (ui.prefs.lang || 'es') !== g) ? g : null; }

/** ¿Hay que preguntar? Solo en el PC (la tablet usa lo del PC), con la app cargada y si aún no se contestó. */
function langDue() {
  if (window.edbubble && window.edbubble.isWeb) return false;
  return !!(ui.prefsLoaded && ui.snap && ui.prefs && !ui.prefs.langAsked && !ui.langDismissed);
}

function langCard(attr, val, on, title, sub) {
  return `<button type="button" ${attr}="${val}" aria-pressed="${on}" style="flex:1;min-width:0;text-align:left;display:flex;flex-direction:column;gap:2px;padding:9px 14px;border:2px solid ${on ? 'var(--amber)' : 'var(--line2)'};background:${on ? 'rgba(240,160,48,.10)' : 'transparent'};color:inherit;cursor:pointer">
    <span class="va" style="font-size:20px">${esc(title)}</span>${sub ? `<span class="soft" style="font-size:14px">${esc(sub)}</span>` : ''}</button>`;
}
/** Aviso ámbar de «app y juego no coinciden» (en la pregunta y en Ajustes). */
function langWarnHtml(app, game, withButton) {
  const g = game === 'es' || game === 'en' ? game : null; if (!g || app === g) return '';
  const msg = withButton ? t('La app está en {app} pero tu juego está en {juego}. Deben coincidir para leer bien el diario.', { app: langName(app), juego: langName(g) })
    : t('El idioma de la app y el del juego deben coincidir para que la app lea bien tu diario.');
  return `<div style="border:2px solid var(--amber);background:rgba(240,160,48,.08);padding:10px 14px;font-size:15px;display:flex;align-items:center;gap:12px;flex-wrap:wrap"><span style="flex:1;min-width:200px">⚠ ${esc(msg)}</span>${withButton ? `<button type="button" class="tab small" data-lang-app="${g}" data-lang-now="1">${esc(t('Poner la app en {idioma}', { idioma: langName(g) }))}</button>` : ''}</div>`;
}

function langDialogHtml() {
  const det = gameLangDetected();
  const g = LANGQ.game; const a = LANGQ.app;
  const detTxt = det && LANG_NAMES[det] ? t('Hemos mirado tu diario y parece que está en {idioma}.', { idioma: langName(det) }) : '';
  return `<section class="pn card" role="dialog" aria-modal="true" aria-labelledby="lang-title" style="width:1000px;max-width:calc(100% - 60px);max-height:calc(100% - 60px);overflow-y:auto;gap:14px;box-shadow:0 18px 50px rgba(0,0,0,.6)">
    <span class="eb">ED BUBBLE · ${esc(t('Idioma / Language'))}</span>
    <span class="ti" id="lang-title" style="font-size:26px">¿En qué idioma tienes Elite Dangerous? <span class="soft" style="font-weight:500">/ Which language is your game in?</span></span>
    <span class="soft" style="font-size:15px">Lo necesita la app para reconocer plantas, materiales, mercancías y misiones. ${esc(detTxt)}<br>ED BUBBLE needs it to recognise plants, materials, commodities and missions.</span>
    <div style="display:flex;gap:14px">${langCard('data-lang-game', 'es', g === 'es', 'Español', det === 'es' ? 'Detectado en tu diario ✓ / Detected in your journal ✓' : '')}${langCard('data-lang-game', 'en', g === 'en', 'English', det === 'en' ? 'Detectado en tu diario ✓ / Detected in your journal ✓' : '')}${langCard('data-lang-game', 'other', g === 'other', 'Otro idioma / Other', 'Francés, alemán, ruso… (la app sigue en español o inglés) / French, German, Russian… (the app stays in Spanish or English)')}</div>
    <span class="eb" style="margin-top:4px">IDIOMA DE LA APP / APP LANGUAGE</span>
    <div style="display:flex;gap:14px">${langCard('data-lang-app', 'es', a === 'es', 'Español', '')}${langCard('data-lang-app', 'en', a === 'en', 'English', '')}</div>
    ${langWarnHtml(a, g === 'other' ? null : g, false) ? `<div style="border:2px solid var(--amber);background:rgba(240,160,48,.08);padding:10px 14px;font-size:15px">⚠ El idioma de la app y el del juego deben coincidir para que la app lea bien tu diario. / The app and game languages should match so the app reads your journal correctly.</div>` : ''}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><span class="soft" style="font-size:13px">Se puede cambiar luego en Ajustes › Idioma. / You can change it later in Settings › Language.</span>
      <button type="button" class="tab on" data-lang-ok="1" style="font-size:18px;padding:0 30px">CONTINUAR / CONTINUE</button></div></section>`;
}
function langBuild() {
  if (LANGQ.back) return;
  const back = document.createElement('div'); back.id = 'lang'; back.hidden = true; $('stage').appendChild(back); LANGQ.back = back;
}
function langOpen() {
  langBuild();
  const det = gameLangDetected();
  LANGQ.game = det && LANG_NAMES[det] ? det : 'es'; LANGQ.app = appLangFor(LANGQ.game); LANGQ.appTouched = false;
  LANGQ.open = true; LANGQ.prevFocus = document.activeElement;
  langPaint(); LANGQ.back.hidden = false;
  const f = LANGQ.back.querySelector('[data-lang-ok]'); if (f) f.focus();
}
function langPaint() { LANGQ.html = langDialogHtml(); LANGQ.back.innerHTML = LANGQ.html; }
function langClose() {
  if (!LANGQ.open) return;
  LANGQ.open = false; LANGQ.back.hidden = true; LANGQ.back.innerHTML = '';
  const p = LANGQ.prevFocus; LANGQ.prevFocus = null; if (p && p.isConnected && p !== document.body && p.focus) p.focus();
}
/** «Continuar»: guarda las dos respuestas (si el juego coincide con el diario queda en automático) y la app cambia al instante. */
function langAccept() {
  const det = gameLangDetected();
  setPref('gameLang', LANGQ.game === det ? 'auto' : LANGQ.game);
  setPref('lang', LANGQ.app);
  setPref('langAsked', true);
  langClose();
}
/** Desde renderNow(): idioma de la app al día y pregunta si toca. */
function langSync() {
  const want = (ui.prefs && ui.prefs.lang) === 'en' ? 'en' : 'es';
  if (I18N.lang !== want) { setAppLang(want); ui.screenHtml = null; ui.railHtml = null; }
}
function langTick() {
  if (!LANGQ.open) { if (langDue()) langOpen(); return; }
  if (!langDue()) langClose();
}

/** Categoría «Idioma» de Ajustes. */
function langSettingsHtml() {
  const p = ui.prefs || {}; const app = p.lang || 'es'; const gp = p.gameLang || 'auto'; const det = gameLangDetected();
  const mm = langMismatch();
  const row = (attr, val, on, title, sub) => langCard(attr, val, on, title, sub);
  return `${mm ? langWarnHtml(app, mm, true) : ''}
    <section class="set-blk" style="display:flex;flex-direction:column;gap:8px"><span class="eb">${esc(t('Idioma de la app'))} / App language</span>
      <div style="display:flex;gap:12px">${row('data-lang-app', 'es', app === 'es', 'Español', t('Cambia al instante, sin reiniciar. Los overlays también.'))}${row('data-lang-app', 'en', app === 'en', 'English', 'Changes instantly, no restart. Overlays too.')}</div></section>
    <section class="set-blk" style="display:flex;flex-direction:column;gap:8px;margin-top:6px"><span class="eb">${esc(t('Idioma del juego'))} / Game language</span>
      <span class="soft" style="font-size:13px;line-height:1.25">${esc(t('Para reconocer nombres de plantas, materiales, mercancías y misiones.'))} ${esc(t('Si cambias el idioma dentro del juego, la app lo nota sola y te avisa.'))}</span>
      <div style="display:flex;gap:12px">${row('data-lang-gameset', 'auto', gp === 'auto', t('Automático (recomendado)'), det ? t('Detectado en el diario: {idioma}', { idioma: langName(det) }) : t('Sin detectar todavía (abre el juego)'))}${row('data-lang-gameset', 'es', gp === 'es', 'Español', t('Forzar'))}${row('data-lang-gameset', 'en', gp === 'en', 'English', t('Forzar'))}${row('data-lang-gameset', 'other', gp === 'other', t('Otro idioma'), 'Fr, De, Ru…')}</div></section>`;
}

document.addEventListener('keydown', (ev) => {
  if (!LANGQ.open || ev.isComposing) return;
  if (ev.key === 'Tab') {
    const els = [...LANGQ.back.querySelectorAll('button')]; if (!els.length) return;
    const i = els.indexOf(document.activeElement); ev.preventDefault(); ev.stopPropagation();
    els[(i + (ev.shiftKey ? els.length - 1 : 1)) % els.length].focus(); return;
  }
  if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); return; } // hay que contestar (se puede cambiar luego)
  ev.stopPropagation();
}, true);

document.addEventListener('click', (ev) => {
  const el = ev.target.closest && ev.target.closest('[data-lang-game],[data-lang-app],[data-lang-ok],[data-lang-gameset]');
  if (!el) return;
  ev.preventDefault();
  if (el.dataset.langOk) { langAccept(); return; }
  if (el.dataset.langGame) { // en la pregunta: al elegir el juego, la app lo sigue mientras no la hayan tocado
    LANGQ.game = el.dataset.langGame; if (!LANGQ.appTouched) LANGQ.app = appLangFor(LANGQ.game);
    langPaint(); return;
  }
  if (el.dataset.langApp) {
    if (LANGQ.open && LANGQ.back.contains(el)) { LANGQ.app = el.dataset.langApp; LANGQ.appTouched = true; langPaint(); return; }
    setPref('lang', el.dataset.langApp); return; // en Ajustes
  }
  if (el.dataset.langGameset) setPref('gameLang', el.dataset.langGameset);
});
