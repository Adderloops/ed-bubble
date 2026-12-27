'use strict';

/* ---------- Ajustes › Aspecto: selector de skins por grupos + controles de Skin Forge ---------- */
const FORGE_GROUPS = [
  { id: 'fav', label: '★ Favoritas' }, { id: 'last', label: 'Última usada' }, { id: 'scify', label: 'Scify clásicas' },
  { id: 'dark', label: 'Forge oscuras' }, { id: 'pastel', label: 'Forge pastel' }, { id: 'five', label: '5 colores' }, { id: 'mine', label: 'Mis skins' },
];
const forgeKey = (id, v) => `${id}|${v}`;
const forgeLabel = (id, v) => `${(FORGE_SKINS[id] || {}).label || id}${v === 'dark5' || v === 'pastel5' ? ' · 5 col.' : ''}${v === 'pastel' || v === 'pastel5' ? ' (pastel)' : ''}`;
const forgeSw = (cfg) => `<span class="skin-sw">${['bg', 'pn1', 'a', 'a2', 'hi'].map((k) => `<i style="background:${cfg.colors[k]}"></i>`).join('')}</span>`;
/** Grupo de skins que se muestra por defecto: el de la skin actual. */
function forgeGroupNow(p) {
  if (ui.fgrp) return ui.fgrp;
  if (p.skin !== 'forge') return 'scify';
  const v = (p.forge && p.forge.v) || 'dark';
  return v === 'dark' ? 'dark' : v === 'pastel' ? 'pastel' : 'five';
}
function forgeItem(id, v, p) {
  const f = p.forge || {}; const on = p.skin === 'forge' && (f.id || 'cyberpunk') === id && (f.v || 'dark') === v;
  const cfg = forgeResolve({ id, v });
  const fav = (p.forgeFav || []).includes(forgeKey(id, v));
  return `<div style="display:flex;gap:6px;align-items:stretch"><button type="button" class="tab${on ? ' on' : ''}" data-fpick="${forgeKey(id, v)}" aria-pressed="${on}" style="flex:1;display:flex;align-items:center;gap:10px;height:38px;text-align:left">${forgeSw(cfg)}<span>${esc(forgeLabel(id, v))}</span></button><button type="button" class="tab small" data-ffav="${forgeKey(id, v)}" aria-label="Favorita" title="Favorita" style="width:38px;padding:0;opacity:${fav ? 1 : 0.35}">★</button></div>`;
}
function forgeList(g, p) {
  const ids = Object.keys(FORGE_SKINS);
  if (g === 'dark') return ids.map((id) => forgeItem(id, 'dark', p)).join('');
  if (g === 'pastel') return ids.map((id) => forgeItem(id, 'pastel', p)).join('');
  if (g === 'five') { const v5 = ui.f5v === 'pastel5' ? 'pastel5' : 'dark5'; return `<div style="display:flex;gap:6px"><button type="button" class="tab small${v5 === 'dark5' ? ' on' : ''}" data-f5v="dark5">Oscuras</button><button type="button" class="tab small${v5 === 'pastel5' ? ' on' : ''}" data-f5v="pastel5">Pastel</button></div>${ids.map((id) => forgeItem(id, v5, p)).join('')}`; }
  if (g === 'fav') { const l = (p.forgeFav || []).filter((k) => FORGE_SKINS[k.split('|')[0]]); return l.length ? l.map((k) => forgeItem(k.split('|')[0], k.split('|')[1], p)).join('') : '<span class="soft" style="font-size:14px">Pulsa ★ en una skin para tenerla aquí.</span>'; }
  if (g === 'last') { const l = p.forgeLast; return l && FORGE_SKINS[l.id] ? forgeItem(l.id, l.v || 'dark', p) : '<span class="soft" style="font-size:14px">Todavía no has cambiado de skin Forge.</span>'; }
  if (g === 'mine') {
    const m = p.forgeMine || [];
    const rows = m.map((x, i) => `<div style="display:flex;gap:6px"><button type="button" class="tab" data-fmine="${i}" style="flex:1;height:38px;text-align:left">${esc(x.name)}</button><button type="button" class="tab small" data-fminedel="${i}" aria-label="Borrar" style="width:38px;padding:0">✕</button></div>`).join('');
    return `${rows || '<span class="soft" style="font-size:14px">Aún no has guardado ninguna. Ajusta una skin Forge y pulsa «Guardar como mi skin».</span>'}`;
  }
  return '';
}
function forgeSeg(label, key, opts, cur) {
  return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span class="soft" style="font-size:14px">${label}</span><span style="display:inline-flex;gap:4px;flex-wrap:wrap">${opts.map(([v, l]) => `<button type="button" class="tab small${String(cur) === String(v) ? ' on' : ''}" data-fset="${key}:${v}" style="height:30px;padding:0 10px">${l}</button>`).join('')}</span></div>`;
}
function forgeRange(label, key, min, max, step, val) {
  return `<label style="display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:14px"><span class="soft">${label}</span><input type="range" data-frange="${key}" min="${min}" max="${max}" step="${step}" value="${val}" style="width:55%;accent-color:var(--cyan)"></label>`;
}
function forgeControls(p) {
  const f = p.forge || {}; const cfg = forgeResolve(f); const c = cfg.colors;
  const near = (a, b) => Math.abs(a - b) < 0.2;
  const sp = f.sp == null ? 1 : f.sp;
  const colors = [['a', 'Principal'], ['a2', 'Secundario'], ['hi', 'Acento'], ['soft', 'Etiquetas'], ['dim', 'Apagado']].map(([k, l]) => `<label style="display:flex;flex-direction:column;align-items:center;gap:2px;font-size:12px" class="soft">${l}<input type="color" data-fcolor="${k}" value="${c[k]}" style="width:44px;height:30px;padding:0;border:0;background:none"></label>`).join('');
  return `<div style="display:flex;flex-direction:column;gap:10px">
    <span class="eb">Vista previa en vivo · ${esc(forgeLabel(cfg.id, cfg.v))}</span>
    <div style="display:flex;gap:10px;align-items:center;padding:10px;background:${c.bg};border:1px solid ${c.a}"><span style="color:${c.hi};font-weight:700;letter-spacing:.1em">TÍTULO</span><span style="color:${c.text}">Texto</span><span style="color:${c.soft}">etiqueta</span><span style="color:${c.dim}">apagado</span><span style="margin-left:auto;padding:4px 12px;border:1px solid ${c.a};color:${c.a}">BOTÓN</span><span style="padding:4px 12px;background:${c.a2};color:${c.bg}">ACTIVO</span></div>
    <div style="display:flex;gap:14px;flex-wrap:wrap">${colors}</div>
    ${forgeSeg('Borde', 'fb', [['tactical', 'Tactical'], ['circuit', 'Circuit'], ['holo', 'Holo'], ['armor', 'Armor'], ['quantum', 'Quantum'], ['organic', 'Organic'], ['angular', 'Angular'], ['orbital', 'Orbital'], ['modular', 'Modular']], cfg.fb)}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span class="soft" style="font-size:14px">Botones generales</span><select id="bgen-select-forge" class="skin-select" aria-label="Botones generales">${SKIN_BTNS_GEN.map((f) => `<option value="${f.id}"${f.id === (p.skinBtnGen || 'actual') ? ' selected' : ''}>${esc(f.label)}</option>`).join('')}</select></div>
    ${forgeRange('Grosor del borde', 'th', 1, 6, 0.5, cfg.th != null ? cfg.th : 1.5)}
    ${forgeSeg('Botones', 'fbtn', Object.entries(FORGE_BUTTONS), cfg.fbtn)}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span class="soft" style="font-size:14px">Botones de acción (Vuelo)</span><select id="btn-select-forge" class="skin-select" aria-label="Forma de los botones de acción">${SKIN_BTNS.map((f) => `<option value="${f.id}"${f.id === (p.skinBtn || 'actual') ? ' selected' : ''}>${esc(f.label)}</option>`).join('')}</select></div>
    ${forgeRange('Brillo (glow)', 'glow', 0, 1, 0.05, f.glow != null ? f.glow : 0.7)}
    ${forgeRange('Transparencia de paneles', 'op', 0.4, 1, 0.05, f.op != null ? f.op : 1)}
    ${forgeRange('Sombra interior', 'shadow', 0, 1, 0.05, f.shadow != null ? f.shadow : 0)}
    ${forgeSeg('Densidad', 'dens', [['compact', 'Compacta'], ['normal', 'Normal'], ['wide', 'Amplia']], f.dens || 'normal')}
    ${forgeSeg('Animaciones', 'anim', [['true', 'Sí'], ['false', 'No']], f.anim === false ? 'false' : 'true')}
    ${forgeSeg('Velocidad', 'sp', [[0.6, 'Lenta'], [1, 'Normal'], [1.5, 'Rápida']], near(sp, 0.6) ? 0.6 : near(sp, 1.5) ? 1.5 : 1)}
    ${forgeSeg('Preajuste', 'preset', [['performance', 'Performance'], ['balanced', 'Balanced'], ['cinematic', 'Cinematic']], f.preset || 'balanced')}
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input id="forge-name" class="search" type="text" maxlength="30" placeholder="Nombre de tu skin" style="height:38px;flex:1;min-width:160px"><button type="button" class="tab" data-fsave="1">Guardar como mi skin</button><button type="button" class="tab" data-freset="1">Restablecer</button></div>
    <span class="soft" style="font-size:13px">Todo se aplica al instante. Con «reducir movimiento» activado en Windows, las animaciones se apagan solas.</span></div>`;
}
/** Tarjeta completa «Aspecto»: grupos, lista de skins y (si hay una Forge activa) sus controles. */
function forgeAspect(p, classicPickers) {
  const g = forgeGroupNow(p);
  const tabs = FORGE_GROUPS.map((x) => `<button type="button" class="tab small${x.id === g ? ' on' : ''}" data-fgrp="${x.id}" aria-pressed="${x.id === g}" style="height:34px;padding:0 12px">${x.label}</button>`).join('');
  const left = g === 'scify' ? `<span class="soft" style="font-size:14px">La fuente de los títulos y la forma de los botones solo cambian las skins Scify.</span>${classicPickers}` : `<div style="display:flex;flex-direction:column;gap:6px">${forgeList(g, p)}</div>`;
  const right = p.skin === 'forge' ? forgeControls(p) : '<span class="soft" style="font-size:14px">Elige una skin Forge para ajustar su borde, botones, brillo y animaciones.</span>';
  return `<section class="pn card">    <div style="display:flex;gap:8px;flex-wrap:wrap">${tabs}</div>
    <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:16px;align-items:start"><div style="display:flex;flex-direction:column;gap:8px;min-width:0">${left}</div><div style="min-width:0">${right}</div></div></section>`;
}

/* ---------- acciones (las llama arranque.js) ---------- */
const forgeCur = () => ({ ...((ui.prefs && ui.prefs.forge) || { id: 'cyberpunk', v: 'dark' }) });
function forgeSetCfg(f) { if (ui.prefs.skin !== 'forge') setPref('skin', 'forge'); setPref('forge', f); }
/** Clic en el panel de Skin Forge. Devuelve true si lo ha gestionado. */
function forgeClick(ev) {
  const t = ev.target.closest('[data-fgrp],[data-f5v],[data-fpick],[data-ffav],[data-fset],[data-fsave],[data-freset],[data-fmine],[data-fminedel]');
  if (!t) return false;
  ev.preventDefault();
  const d = t.dataset; const p = ui.prefs;
  if (d.fgrp) { ui.fgrp = d.fgrp; render(); return true; }
  if (d.f5v) { ui.f5v = d.f5v; render(); return true; }
  if (d.fpick) {
    const [id, v] = d.fpick.split('|');
    if (p.skin === 'forge' && p.forge) setPref('forgeLast', p.forge);
    forgeSetCfg({ id, v }); return true;
  }
  if (d.ffav) { const l = p.forgeFav || []; setPref('forgeFav', l.includes(d.ffav) ? l.filter((x) => x !== d.ffav) : [...l, d.ffav]); return true; }
  if (d.fset) {
    const i = d.fset.indexOf(':'); const k = d.fset.slice(0, i); let v = d.fset.slice(i + 1); const f = forgeCur();
    if (k === 'anim') { if (v === 'false') f.anim = false; else delete f.anim; }
    else if (k === 'sp') { if (Number(v) === 1) delete f.sp; else f.sp = Number(v); }
    else if (k === 'dens') { if (v === 'normal') delete f.dens; else f.dens = v; }
    else if (k === 'preset') { if (v === 'balanced') delete f.preset; else f.preset = v; }
    else f[k] = v;
    forgeSetCfg(f); return true;
  }
  if (d.freset) { const f = forgeCur(); forgeSetCfg({ id: f.id, v: f.v }); return true; }
  if (d.fsave) {
    const el = document.getElementById('forge-name'); const name = el ? el.value.trim() : '';
    if (!name) { if (el) el.focus(); return true; }
    setPref('forgeMine', [...(p.forgeMine || []).filter((x) => x.name !== name), { name, cfg: forgeCur() }].slice(-20)); ui.fgrp = 'mine'; render(); return true;
  }
  if (d.fmine != null) { const m = (p.forgeMine || [])[Number(d.fmine)]; if (m) forgeSetCfg(m.cfg); return true; }
  if (d.fminedel != null) { setPref('forgeMine', (p.forgeMine || []).filter((_, i) => i !== Number(d.fminedel))); return true; }
  return false;
}
/** Deslizadores y selectores de color: se ven en vivo mientras arrastras y se guardan al soltar. */
function forgeInput(ev, commit) {
  const t = ev.target; const f = forgeCur();
  const r = t.dataset && t.dataset.frange; const c = t.dataset && t.dataset.fcolor;
  if (!r && !c) return false;
  if (r) f[r] = Number(t.value); else f.colors = { ...(f.colors || {}), [c]: t.value };
  if (commit) forgeSetCfg(f); else if (ui.prefs.skin === 'forge') forgeApply(forgeResolve(f));
  return true;
}
