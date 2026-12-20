'use strict';

/* ED BUBBLE · canales IPC: BGS (Discord, ticks, informe). Código movido tal cual desde main.js (C2: trocear main.js); lo compartido llega por ctx. */

const path = require('path');
const fs = require('fs');
const { writeAtomic } = require('../../core/atomic');
const { app, clipboard, net } = require('electron');
const { createBackoff } = require('../../core/backoff');
const bgsLib = require('../../core/bgs');

function register(ctx) {
  const { handle, logLine, readJson } = ctx;
  // ---------- BGS (core/bgs.js): tick de CMDR Zoy, tu facción, lo excluido, escenarios a mano e informe para Discord ----------
  const BGS_TICKS_FILE = path.join(app.getPath('userData'), 'bgs-ticks.json');
  const BGS_MANUAL_FILE = path.join(app.getPath('userData'), 'bgs-manual.json');
  const bgsNet = { fetchedAt: null, error: null, busy: false, postedAt: 0, posting: false, autoPending: null, autoTries: 0, autoError: null };
  const bgsBackoff = createBackoff({ log: (m) => logLine(m.replace('[spansh]', '[bgs]')) });
  ctx.bgsStatus = () => ({ fetchedAt: bgsNet.fetchedAt, error: bgsNet.error, webhook: bgsLib.isWebhook(ctx.settings.bgsWebhook), auto: !!ctx.settings.bgsAuto, autoLast: ctx.settings.bgsAutoLast || null, autoError: bgsNet.autoError || null });
  ctx.engine.setBgsTicks(readJson(BGS_TICKS_FILE) || []);
  let bgsManual = readJson(BGS_MANUAL_FILE) || [];
  ctx.engine.setBgsManual(bgsManual);
  if (ctx.settings.bgsMy) ctx.engine.setBgsMy(ctx.settings.bgsMy);
  if (Array.isArray(ctx.settings.bgsExclude)) ctx.engine.setBgsExclude(ctx.settings.bgsExclude);
  // Tick de la galaxia: detector de CMDR Zoy (el mismo que usa BGS-Tally); cada 10 min, con espera creciente si falla
  const bgsTick = async () => {
    if (process.env.ED_BUBBLE_OFFLINE === '1' || bgsNet.busy || bgsBackoff.wait('bgs-tick')) return;
    bgsNet.busy = true;
    try {
      const r = await net.fetch('http://tick.infomancer.uk/galtick.json', { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const t = bgsLib.parseGalTick(await r.json());
      if (!t) throw new Error('respuesta sin tick');
      bgsBackoff.ok('bgs-tick');
      bgsNet.fetchedAt = new Date().toISOString(); bgsNet.error = null;
      if (ctx.engine.addBgsTick(t)) {
        try { writeAtomic(BGS_TICKS_FILE, JSON.stringify(ctx.engine.state.bgs.ticks)); } catch (e) { ctx.warnSave(BGS_TICKS_FILE, e); }
        logLine(`[bgs] tick nuevo: ${t}`);
        if (ctx.settings.bgsAuto) bgsNet.autoPending = t; // informe del tick que acaba de terminar
      } else ctx.engine.changed();
      if (bgsNet.autoPending) ctx.bgsAutoPost();
    } catch (e) {
      bgsNet.error = e.message; bgsBackoff.fail('bgs-tick', 'tick de BGS', e); ctx.engine.changed();
    } finally { bgsNet.busy = false; }
  };
  setTimeout(bgsTick, 5000);
  setInterval(bgsTick, 10 * 60000);
  handle('ed:bgs-tick-refresh', () => { bgsBackoff.ok('bgs-tick'); bgsTick(); return true; });
  handle('ed:bgs-my', (_e, name) => {
    ctx.settings.bgsMy = name ? String(name).slice(0, 120) : null;
    if (!ctx.settings.bgsMy) delete ctx.settings.bgsMy;
    ctx.engine.setBgsMy(ctx.settings.bgsMy || null); ctx.persistSettings();
    return true;
  });
  // Excluir del informe un sistema («dirección») o una facción de un sistema («dirección|facción»)
  handle('ed:bgs-exclude', (_e, k) => {
    const id = String(k || '').slice(0, 160); if (!id) return false;
    const list = Array.isArray(ctx.settings.bgsExclude) ? ctx.settings.bgsExclude.slice() : [];
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.push(id);
    ctx.settings.bgsExclude = list.slice(-200); ctx.engine.setBgsExclude(ctx.settings.bgsExclude); ctx.persistSettings();
    return true;
  });
  // Escenarios de instalación espacial (el juego no los registra): +1 / −1 a mano
  handle('ed:bgs-manual', (_e, q) => {
    const addr = q && q.addr != null ? String(q.addr).slice(0, 30) : null; const f = q && q.faction ? String(q.faction).slice(0, 120) : null;
    const d = Number(q && q.d) < 0 ? -1 : 1;
    if (!addr || !f) return false;
    const since = Date.now() - 30 * 86400000;
    bgsManual = bgsManual.filter((a) => Date.parse(a.at) >= since).slice(-500);
    // −1 solo deshace lo anotado en este tick (nunca deja el total en negativo)
    const T = ctx.engine.state.bgs.ticks; const from = T.length ? Date.parse(T[T.length - 1]) : Date.now() - 86400000;
    if (d < 0 && bgsManual.filter((a) => a.addr === addr && a.f === f && Date.parse(a.at) >= from).reduce((s, a) => s + a.v, 0) <= 0) return false;
    bgsManual.push({ at: new Date().toISOString(), addr, name: q.name ? String(q.name).slice(0, 120) : null, f, k: 'scenario', v: d });
    try { writeAtomic(BGS_MANUAL_FILE, JSON.stringify(bgsManual)); } catch (e) { logLine(`[bgs] no se guardó lo anotado: ${e.message}`); }
    ctx.engine.setBgsManual(bgsManual);
    return true;
  });
  const bgsReport = (which, only = null) => {
    const st = ctx.engine.snapshot().state;
    const w = which === 'prev' || which === 'cur' ? which : Math.max(0, Math.min(bgsLib.MAX_WINS - 1, Math.floor(Number(which)) || 0)); // 'cur', 'prev' o el número del tick del historial
    return bgsLib.report(ctx.engine.bgsView(), w, { cmdr: st.cmdr && st.cmdr.name, only });
  };
  // Copia el informe al portapapeles del PC (también desde la tablet: se pega luego en el PC)
  handle('ed:bgs-copy', async (_e, which) => {
    const text = bgsReport(which);
    if (!text) return { ok: false, error: 'No hay actividad que contar en este tick.' };
    await clipboard.writeText(text);
    return { ok: true };
  });
  // Webhook de Discord: solo se guarda desde el PC (pegando la URL), nunca viaja a la ventana ni a la tablet
  handle('ed:bgs-webhook-paste', async () => {
    const url = String((await clipboard.readText()) || '').trim();
    if (!bgsLib.isWebhook(url)) return { ok: false, error: 'En el portapapeles no hay una URL de webhook de Discord (https://discord.com/api/webhooks/…). En Discord: Ajustes del canal › Integraciones › Webhooks › Copiar URL.' };
    ctx.settings.bgsWebhook = url; ctx.persistSettings(); ctx.engine.changed();
    return { ok: true };
  });
  handle('ed:bgs-webhook-clear', () => { delete ctx.settings.bgsWebhook; ctx.persistSettings(); ctx.engine.changed(); return true; });
  // Envía un texto al webhook (troceado); lo usan el botón y el envío automático
  // from: primera parte que falta por enviar (un reintento no repite las que ya salieron). Si falla, devuelve `sent` (partes ya enviadas)
  const bgsSend = async (text, label, from = 0) => {
    const url = ctx.settings.bgsWebhook;
    if (!bgsLib.isWebhook(url)) return { ok: false, error: 'Configura el webhook de Discord (pantalla BGS, en el PC).' };
    if (bgsNet.posting) return { ok: false, error: 'Ya se está enviando.' };
    const parts = bgsLib.splitDiscord(text);
    bgsNet.posting = true;
    let sent = Math.min(from, parts.length);
    try {
      for (let i = sent; i < parts.length; i += 1) {
        if (i > sent) await new Promise((r) => setTimeout(r, 1200)); // límite de Discord: pocos mensajes seguidos por webhook
        const r = await net.fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'ED BUBBLE · BGS', content: parts[i], allowed_mentions: { parse: [] } }), signal: AbortSignal.timeout(15000) });
        if (!r.ok) throw new Error(r.status === 404 ? 'el webhook ya no existe (404)' : r.status === 429 ? 'Discord pide esperar (429)' : `HTTP ${r.status}`);
        sent = i + 1;
      }
      bgsNet.postedAt = Date.now();
      logLine(`[bgs] ${label} enviado a Discord (${parts.length} mensaje${parts.length === 1 ? '' : 's'})`);
      return { ok: true, parts: parts.length };
    } catch (e) {
      logLine(`[bgs] Discord (${label}): ${e.message}`);
      return { ok: false, error: `No se pudo enviar: ${e.message}`, sent };
    } finally { bgsNet.posting = false; }
  };
  // opts.mine: solo tu facción (la marcada como «Mi facción»)
  handle('ed:bgs-post', async (_e, which, opts) => {
    if (!bgsLib.isWebhook(ctx.settings.bgsWebhook)) return { ok: false, error: 'Configura el webhook de Discord (pantalla BGS, en el PC).' };
    if (Date.now() - bgsNet.postedAt < 15000) return { ok: false, error: 'Espera unos segundos antes de volver a enviar.' };
    const only = opts && opts.mine ? ctx.engine.state.bgs.my : null;
    if (opts && opts.mine && !only) return { ok: false, error: 'Primero marca tu facción («Marcar como mi facción»).' };
    const text = bgsReport(which, only);
    if (!text) return { ok: false, error: only ? `${only} no tiene actividad tuya en este tick.` : 'No hay actividad que contar en este tick.' };
    return bgsSend(text, only ? 'informe de tu facción' : 'informe');
  });
  // Envío automático: al llegar un tick nuevo, el informe del tick que acaba de terminar (una sola vez por tick;
  // si Discord falla, se reintenta en las siguientes consultas del tick, hasta 6 veces)
  ctx.bgsAutoPost = async () => {
    const t = bgsNet.autoPending;
    if (!t || bgsNet.posting) return;
    if (!ctx.settings.bgsAuto || !bgsLib.isWebhook(ctx.settings.bgsWebhook) || (ctx.settings.bgsAutoLast && ctx.settings.bgsAutoLast.tick === t)) { bgsNet.autoPending = null; return; }
    const v = ctx.engine.bgsView();
    const i = (v.wins || []).findIndex((w) => w.to != null && Math.abs(w.to - Date.parse(t)) < 60000);
    // en un reintento se reutiliza el mismo texto y se sigue por la parte que faltó (si no, se repetirían mensajes ya enviados)
    if (bgsNet.autoFor !== t) { bgsNet.autoFor = t; bgsNet.autoText = null; bgsNet.autoSent = 0; }
    const text = bgsNet.autoText || (i > 0 ? bgsLib.report(v, i, { cmdr: (ctx.engine.state.cmdr || {}).name }) : '');
    bgsNet.autoText = text || null;
    const done = (r) => { bgsNet.autoPending = null; bgsNet.autoTries = 0; bgsNet.autoText = null; bgsNet.autoSent = 0; ctx.settings.bgsAutoLast = { tick: t, at: new Date().toISOString(), sent: r }; ctx.persistSettings(); ctx.engine.changed(); };
    if (!text) { done(false); return; } // sin actividad en ese tick: no se envía nada
    const r = await bgsSend(text, 'informe automático', bgsNet.autoSent || 0);
    if (!r.ok && r.sent) bgsNet.autoSent = r.sent;
    if (r.ok) { bgsNet.autoError = null; done(true); return; }
    bgsNet.autoError = r.error; bgsNet.autoTries = (bgsNet.autoTries || 0) + 1;
    if (bgsNet.autoTries >= 6) { logLine('[bgs] envío automático abandonado tras 6 intentos'); bgsNet.autoPending = null; bgsNet.autoTries = 0; bgsNet.autoText = null; bgsNet.autoSent = 0; }
    ctx.engine.changed();
  };
}

module.exports = { register };
