'use strict';

/* ---------- Ingenieros (naves y a pie) ---------- */
// Retratos recortados de la ficha de ingenieros (los que el usuario tiene a la vista); el resto, iniciales.
// Clase del ingeniero de a pie (estratégico, de fuerza o dinámico), con el color de sus fichas.
const ENG_REP = { mejoras: 'mejoras de módulos', exploracion: 'venta de datos de exploración', mercancias: 'venta de mercancías', recompensas: 'cobro de recompensas', bonos: 'cobro de bonos de combate' };
const ENG_TIPOS = { estrategico: ['Estratégico', '#7ed321'], fuerza: ['De fuerza', '#ff6a1a'], dinamico: ['Dinámico', '#e040d8'] };
function engTipo(e, size) {
  const t = e.tipo && ENG_TIPOS[e.tipo];
  return t ? `<span class="eb" style="font-size:${size}px;color:${t[1]};border-color:${t[1]}">${t[0]}</span>` : '';
}
const PORTRAITS = new Set(['baltanos', 'bill-turner', 'broo-tarquin', 'colonel-bris-dekker', 'didi-vatermann', 'domino-green', 'elvira-martuuk', 'felicity-farseer', 'hera-tani', 'hero-ferrari', 'jude-navarro', 'juri-ishmaak', 'kit-fowler', 'lei-cheung', 'liz-ryder', 'lori-jameson', 'marco-qwent', 'petra-olmanova', 'professor-palin', 'ram-tah', 'rosa-dayette', 'selene-jean', 'the-dweller', 'the-sarge', 'tiana-fortune', 'tod-the-blaster-mcquinn', 'uma-laszlo', 'wellington-beck', 'yarden-bond', 'zacariah-nemo', 'terra-velasquez', 'oden-geiger', 'eleanor-bresa', 'yi-shen', 'mel-brandon', 'chloe-sedesi', 'marsha-hicks', 'etienne-dorn']);
const ENG_CATS = [['H', 'Anclajes'], ['U', 'Apoyo'], ['C', 'Internos principales'], ['O', 'Internos opcionales']];
const ENG_PAGE = 15;
function portrait(e, size) {
  if (PORTRAITS.has(e.slug)) return `<img class="eng-pic" src="engineers/${e.slug}.jpg" alt="" style="width:${size}px;height:${size}px">`;
  const ini = e.name.replace(/'.*?'/g, '').split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('');
  return `<span class="eng-pic eng-ini" style="width:${size}px;height:${size}px;font-size:${Math.round(size / 2.6)}px">${esc(ini)}</span>`;
}
function engStatus(e, kind) {
  if (e.status === 'unlocked') return kind === 'ship' ? ['cyan', e.rank ? `Tu grado ${e.rank}` : 'Desbloqueado'] : ['cyan', 'Con acceso'];
  if (e.status === 'invited') return ['amber', 'Invitado'];
  if (e.status === 'known') return ['amber', 'Conocido'];
  return ['dim', 'Sin datos'];
}
function loadRecipes() {
  if (ui.recipes || !window.edbubble || !window.edbubble.recipes || loadBlocked('recipes')) return;
  ui.recipes = 'loading';
  window.edbubble.recipes().then((r) => { ui.recipes = r; delete loadFail.recipes; render(); }).catch(() => { ui.recipes = null; loadFailed('recipes'); });
}
const matHave = (k, n, have, R) => ((R.mats[k] || {}).untracked ? true : ((have && have[k]) || 0) >= n);
const MAT_TYPE_ES = { Raw: 'elemento', Manufactured: 'fabricado', Encoded: 'codificado' };
/** Material de una receta: nombre del juego en español, lo que tienes / lo que pide, y aviso si estás al máximo. */
const matChip = (k, need, have, R) => {
  const m = R.mats[k] || {}; const name = m.es || m.name || k;
  const info = [m.es && m.name ? m.name : '', MAT_TYPE_ES[m.type] ? `${MAT_TYPE_ES[m.type]} G${m.grade || '?'}` : '', m.max ? `caben ${m.max}` : ''].filter(Boolean).join(' · ');
  if (m.untracked) return `<span class="upm" title="${esc(info)}${info ? ' · ' : ''}No sale en el diario de materiales: compruébalo en el juego">${esc(name)} <b>×${need}</b></span>`;
  const h = (have && have[k]) || 0; const full = m.max && h >= m.max;
  return `<span class="upm ${h >= need ? 'ok' : ''}" title="${esc(info)}${full ? ' · Estás al máximo: lo que recojas de más se pierde' : ''}">${esc(name)} <b>${h}/${need}</b>${full ? ' <span class="eb amber" style="font-size:9px;padding:0 4px">máx.</span>' : ''}</span>`;
};
/** Cuántas veces puedes hacer una receta con lo que llevas (null si no se sabe). */
const recipeRolls = (pairs, have, R) => { if (!have) return null; let n = Infinity; for (const [k, need] of pairs) { if ((R.mats[k] || {}).untracked) continue; n = Math.min(n, Math.floor(((have[k]) || 0) / need)); } return n === Infinity ? null : n; };
/** Recetas de un módulo con el tope de grado del ingeniero y lo que tienes. */
/** Tarjeta del ingeniero abierto con «Trazar ruta» y «Copiar sistema» (se ve también en las recetas). */
function engRouteCard(s, e) {
  const hereP = clean(s.location.system || '').toLowerCase() === String(e.system || '').toLowerCase();
  const dis = hereP || (ui.plot && ui.plot.running) || !plotReady();
  const tip = hereP ? 'Ya estás en ese sistema' : !plotReady() ? 'Tienes que asignar en el juego las teclas para trazar ruta: mira Teclas pendientes en Ajustes' : `Trazar ruta a ${e.system}`;
  return `<div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:8px;border-color:var(--amber)"><div style="display:flex;align-items:center;gap:10px">${portrait(e, 44)}<span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:17px">${esc(e.name)}</span><span class="soft nowrap" style="font-size:13px">${esc(e.site)} · ${esc(e.system)}</span></span></div>
    <div style="display:flex;gap:8px"><button type="button" class="plot-btn" style="flex:1" data-trplot="1" data-sys="${esc(e.system)}" data-st="${esc(e.site)}" data-label="Ingeniero" ${dis ? 'disabled' : ''} title="${esc(tip)}">${hereP ? 'En este sistema' : 'Trazar ruta'}</button><button type="button" class="nav-btn" style="flex:1" data-copy="1" data-name="${esc(e.system)}" title="Copia el sistema para pegarlo en el mapa galáctico">Copiar sistema</button></div>${plotLine()}</div>`;
}
function recipePanel(s, e, module) {
  const R = ui.recipes;
  const back = '<button type="button" class="tab small" data-engrecipe="">‹ Volver</button>';
  if (!R || R === 'loading') return `<div style="display:flex;justify-content:flex-end">${back}</div><div class="empty">Cargando recetas…</div>`;
  const mr = R.modules[module];
  const mod = e.mods.find((m) => m.key === module);
  if (!mr || !mod) return `<div style="display:flex;justify-content:flex-end">${back}</div><div class="empty">Sin recetas para este módulo.</div>`;
  const have = s.materials;
  const bpId = mr.bp.includes(ui.engBp) ? ui.engBp : mr.bp[0];
  const tabs = `<div style="display:flex;gap:6px;flex-wrap:wrap">${mr.bp.map((id) => `<button type="button" class="tab small ${!ui.engExp && id === bpId ? 'on' : ''}" data-engbp="${esc(id)}">${esc(R.blueprints[id].name)}</button>`).join('')}${mr.sp.length ? `<button type="button" class="tab small ${ui.engExp ? 'on' : ''}" data-engexp="1">Experimentales</button>` : ''}</div>`;
  let body;
  let expPager = '';
  if (ui.engExp) {
    const EXP_PAGE = fitN('engexp', 4);
    const pages = Math.max(1, Math.ceil(mr.sp.length / EXP_PAGE));
    ui.engExpPage = Math.min(ui.engExpPage || 0, pages - 1);
    expPager = pager2('engexp', ui.engExpPage, pages);
    body = mr.sp.slice(ui.engExpPage * EXP_PAGE, (ui.engExpPage + 1) * EXP_PAGE).map((id) => { const sp = R.specials[id]; const ok = sp.m.every(([k, n]) => matHave(k, n, have, R)); const rolls = recipeRolls(sp.m, have, R);
      return `<div class="in" style="padding:7px 10px;display:flex;flex-direction:column;gap:4px"><span style="display:flex;justify-content:space-between;gap:8px"><span class="va nowrap">${esc(sp.name)}</span>${have ? `<span class="eb ${ok ? 'cyan' : 'dim'}" style="font-size:10px">${ok ? `Listo · ×${rolls}` : 'Te falta material'}</span>` : ''}</span><span style="display:flex;flex-wrap:wrap;gap:4px">${sp.m.map(([k, n]) => matChip(k, n, have, R)).join('')}</span></div>`; }).join('');
  } else {
    const bp = R.blueprints[bpId];
    const rank = e.status === 'unlocked' ? (e.rank || 0) : 0;
    body = Object.keys(bp.g).map(Number).filter((g) => g <= mod.grade).sort((a, b) => a - b).map((g) => { const ok = bp.g[g].every(([k, n]) => matHave(k, n, have, R));
      return `<div class="in" style="padding:7px 10px;display:grid;grid-template-columns:38px minmax(0,1fr);gap:8px;align-items:center;${g > rank ? 'opacity:.6' : ''}"><span style="display:flex;flex-direction:column;align-items:center;line-height:1"><span class="num ${have && ok ? 'cyan' : ''}" style="font-size:18px">G${g}</span>${have ? `<span class="soft" style="font-size:10px;margin-top:2px" title="Tiradas que puedes hacer con lo que llevas">×${recipeRolls(bp.g[g], have, R)}</span>` : ''}</span><span style="display:flex;flex-wrap:wrap;gap:4px">${bp.g[g].map(([k, n]) => matChip(k, n, have, R)).join('')}${g > rank ? `<span class="eb amber" style="font-size:9px;align-self:center">${rank ? `Necesitas grado ${g} con ${esc(e.name)}` : 'Aún no lo tienes desbloqueado'}</span>` : ''}</span></div>`; }).join('');
  }
  return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:17px">${esc(mod.name)}</span><span class="eb dim" style="font-size:10px">${esc(e.name)} lo hace hasta G${mod.grade}</span></span>${back}</div>
    ${tabs}
    ${have ? '' : '<span class="eb amber">Aún no sé tus materiales: el juego los guarda al empezar la partida</span>'}
    ${!ui.engExp && R.blueprints[bpId].merc ? '<span class="eb amber">Solo para módulos Merc · pide Merc Coin</span>' : ''}
    <div style="display:flex;flex-direction:column;gap:4px">${body}</div>
    ${expPager ? `<span style="display:flex;justify-content:flex-end">${expPager}</span>` : ''}
    <span class="soft" style="font-size:12px;line-height:1.35;margin-top:auto">Cada tirada gasta la receta de su grado; «×N» son las que puedes hacer con lo que llevas. «máx.»: ese material está lleno. Los materiales son los mismos con cualquier ingeniero; él solo pone el grado máximo.</span>`;
}
function screenIngenieros(s, v) {
  const E = v.engineers || { ship: [], suit: [], modules: {} };
  const kind = ui.engKind === 'suit' ? 'suit' : 'ship';
  if (kind === 'ship') loadRecipes();
  const tabs = `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
    <button type="button" class="tab ${kind === 'ship' ? 'on' : ''}" data-engkind="ship">Naves · ${E.ship.length}</button>
    <button type="button" class="tab ${kind === 'suit' ? 'on' : ''}" data-engkind="suit">A pie · ${E.suit.length}</button>
    ${kind === 'ship' ? `<span style="width:16px"></span><button type="button" class="tab small ${!ui.engCat ? 'on' : ''}" data-engcat="">Todo</button>${ENG_CATS.map(([k, t]) => `<button type="button" class="tab small ${ui.engCat === k ? 'on' : ''}" data-engcat="${k}">${t}</button>`).join('')}` : ''}
  </div>`;
  const chips = kind === 'ship' && ui.engCat ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${(E.modules[ui.engCat] || []).map((m) => `<button type="button" class="tab small ${ui.engModule === m.key ? 'on' : ''}" data-engmodule="${esc(m.key)}">${esc(m.name)}</button>`).join('')}</div>` : '';
  let list = kind === 'ship' ? E.ship.slice() : E.suit.slice();
  const mod = kind === 'ship' && ui.engModule ? ui.engModule : null;
  if (mod) {
    list = list.filter((e) => e.mods.some((m) => m.key === mod)).map((e) => ({ ...e, grade: e.mods.find((m) => m.key === mod).grade }));
    const order = { unlocked: 0, invited: 1, known: 2, none: 3 };
    list.sort((a, b) => b.grade - a.grade || order[a.status] - order[b.status] || !!a.colonia - !!b.colonia);
  } else {
    const order = { unlocked: 0, invited: 1, known: 2, none: 3 };
    list.sort((a, b) => order[a.status] - order[b.status] || !!a.colonia - !!b.colonia || a.name.localeCompare(b.name));
  }
  const pages = Math.max(1, Math.ceil(list.length / ENG_PAGE));
  ui.engPage = Math.min(ui.engPage, pages - 1);
  const modName = mod ? ((Object.values(E.modules).flat().find((m) => m.key === mod) || {}).name || mod) : null;
  const cards = list.slice(ui.engPage * ENG_PAGE, (ui.engPage + 1) * ENG_PAGE).map((e) => {
    const [cls, txt] = engStatus(e, kind);
    const extra = mod ? `<span class="num ${e.grade >= 5 ? 'cyan' : ''}" style="font-size:22px">G${e.grade}</span>`
      : kind === 'ship' ? `<span class="soft" style="font-size:12px">${e.mods.length} módulos</span>` : `<span class="soft" style="font-size:12px">${e.suitMods.length} de traje · ${e.weaponMods.length} de arma</span>`;
    return `<button type="button" class="in eng-card ${ui.engOpen === e.slug ? 'sel' : ''}" data-engopen="${e.slug}">
      ${portrait(e, 64)}
      <span style="display:flex;flex-direction:column;gap:3px;min-width:0;flex:1">
        <span style="display:flex;justify-content:space-between;gap:6px;align-items:baseline"><span class="va nowrap" style="font-size:16px">${esc(e.name)}</span><span class="eb ${cls}" style="font-size:10px">${txt}</span></span>
        <span class="soft nowrap" style="font-size:12px">${esc(e.site)} · ${esc(e.system)}</span>
        <span style="display:flex;justify-content:space-between;align-items:center;gap:6px"><span style="display:flex;gap:4px">${e.permit ? '<span class="eb red" style="font-size:9px">Permiso</span>' : ''}${e.colonia ? '<span class="eb dim" style="font-size:9px">Colonia</span>' : ''}${engTipo(e, 9)}</span>${extra}</span>
      </span>
    </button>`;
  }).join('') || '<div class="empty">Ningún ingeniero mejora ese módulo.</div>';
  const open = list.find((e) => e.slug === ui.engOpen) || list[0];
  let detail = '<div class="empty">Elige un ingeniero.</div>';
  if (open) {
    const [cls, txt] = engStatus(open, kind);
    const status = kind === 'ship'
      ? (open.status === 'unlocked' ? `Desbloqueado${open.rank ? ` · tu grado con él: G${open.rank}` : ''}` : open.status === 'invited' ? 'Invitado: te falta el contrato inicial' : open.status === 'known' ? 'Lo conoces, pero aún no tienes acceso' : 'Aún no sabes de él')
      : (open.status === 'unlocked' ? 'Tienes acceso' : open.status === 'known' ? 'Lo conoces, pero aún no tienes acceso' : 'Aún no sabes de él');
    const groups = kind === 'ship'
      ? ENG_CATS.map(([k, t]) => { const ms = open.mods.filter((m) => m.cat === k); return ms.length ? `<span class="eb dim" style="margin-top:6px">${t}</span>${ms.map((m) => { const has = ui.recipes && ui.recipes !== 'loading' && ui.recipes.modules[m.key]; return `<${has ? 'button type="button"' : 'span'} class="eng-mod ${has ? 'click' : ''} ${m.key === mod ? 'on' : ''}" ${has ? `data-engrecipe="${esc(m.key)}"` : ''}><span>${esc(m.name)}${has ? ' <span class="soft">›</span>' : ''}</span><span class="num ${m.grade >= 5 ? 'cyan' : ''}">G${m.grade}</span></${has ? 'button' : 'span'}>`; }).join('')}` : ''; }).join('')
      : `<span class="eb dim" style="margin-top:6px">Traje</span>${open.suitMods.map((m) => `<span class="eng-mod"><span>${esc(m)}</span></span>`).join('')}<span class="eb dim" style="margin-top:6px">Armas</span>${open.weaponMods.map((m) => `<span class="eng-mod"><span>${esc(m)}</span></span>`).join('')}`;
    detail = `
      ${engRouteCard(s, open)}
      <span style="display:flex;gap:6px;flex-wrap:wrap"><span class="eb ${cls}">${status}</span>${engTipo(open, 11)}</span>
      ${open.permit ? '<span class="eb red">Su sistema pide permiso</span>' : ''}${open.colonia ? '<span class="eb dim">Está en Colonia, a unos 22.000 al de la Burbuja</span>' : ''}
      ${open.unlock && open.status !== 'unlocked' ? `<div class="in" style="padding:8px 12px;display:flex;flex-direction:column;gap:4px"><span class="eb amber" style="font-size:10px">Cómo desbloquearlo</span><span style="font-size:13px;line-height:1.35">${esc(open.unlock).replace(/\. (?=(Conocer|Acceso|Desbloqueo):)/g, '.<br>')}</span></div>` : ''}
      ${open.presenta && open.presenta.length ? `<span class="soft" style="font-size:12px">Te presenta a: ${open.presenta.map(esc).join(', ')}</span>` : ''}
      ${open.rep && !(open.status === 'unlocked' && open.rank >= 5) ? `<span class="soft" style="font-size:12px">Sube la reputación con: ${open.rep.map((r) => ENG_REP[r] || r).join(' · ')}</span>` : ''}
      <div style="display:flex;flex-direction:column;gap:2px">${groups}</div>
      ${kind === 'ship' ? '<span class="eb dim" style="font-size:10px;margin-top:auto">Toca un módulo para ver sus recetas y lo que te falta</span>' : ''}`;
    if (kind === 'ship' && ui.engRecipe && open.mods.some((m) => m.key === ui.engRecipe)) detail = engRouteCard(s, open) + recipePanel(s, open, ui.engRecipe);
  }
  const feedback = ui.navFeedback && Date.now() - ui.navFeedback.at < 3000 ? `<span class="eb cyan">${esc(ui.navFeedback.text)}</span>` : '';
  return `<div style="display:flex;flex-direction:column;gap:12px;min-height:0;height:100%">
    <section class="pn card" style="gap:10px">${tabs}${chips}</section>
    <div class="eng-main" style="flex:1;display:grid;grid-template-columns:minmax(0,1fr) 420px;gap:12px;min-height:0">
      <section class="pn card" style="min-height:0;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">${mod ? `Quién mejora: ${esc(modName)}` : kind === 'ship' ? 'Ingenieros de naves' : 'Ingenieros de equipo a pie'}</span><span class="eb dim">${list.length} ingenieros</span></div>
        <div class="eng-grid">${cards}</div>
        <span style="display:flex;justify-content:flex-end;margin-top:auto">${pager2('eng', ui.engPage, pages)}</span>
      </section>
      <section class="pn card" style="min-height:0;overflow:hidden">${detail}${feedback}</section>
    </div>
  </div>`;
}
