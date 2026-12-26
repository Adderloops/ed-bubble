'use strict';

/* ---------- Planetas raros: alarma configurable (Navegación › Planetas raros) ----------
 * El comandante crea reglas con cualquier dato del escaneo (clase, atmósfera, vulcanismo, terraformable, gravedad…) y la app avisa al
 * entrar en un sistema con un cuerpo que las cumple: alerta parpadeante en la cabecera y overlay sobre el juego. El motor está en
 * core/rareplanets.js; aquí solo la pantalla. Las reglas viven en el ajuste «rareRules». */

const RR_RANGES = [['gravity', 'Gravedad', 'g'], ['temp', 'Temperatura', 'K'], ['pressure', 'Presión', 'atm'], ['mass', 'Masa', 'M⊕'], ['radius', 'Radio', 'km'], ['dist', 'Distancia a la llegada', 'Ls']];
const RR_TRI = [['terra', 'Terraformable'], ['landable', 'Aterrizable'], ['rings', 'Con anillos'], ['bio', 'Señales biológicas'], ['geo', 'Señales geológicas'], ['first', '1.er descubrimiento'], ['tidal', 'Bloqueado por marea']];
const RR_MATS = ['antimony', 'arsenic', 'cadmium', 'carbon', 'chromium', 'germanium', 'iron', 'manganese', 'mercury', 'molybdenum', 'nickel', 'niobium', 'phosphorus', 'polonium', 'ruthenium', 'selenium', 'sulphur', 'technetium', 'tin', 'tungsten', 'vanadium', 'yttrium', 'zinc', 'zirconium'];
const RR_MAX = [[null, 'Sin límite'], [10, '10'], [100, '100'], [1000, '1 000'], [10000, '10 000'], [100000, '100 000'], [1000000, '1 000 000']];
const RR_SWATCHES = ['auto', '#ff4fd8', '#ff7a3d', '#4be08a', '#39d5ff', '#f2c200', '#ffffff'];
const rrS = () => (ui.rare = ui.rare || { sel: null, cat: null, presetOpen: false, allAtmo: false, allVolc: false, mats: false, near: null, delAsk: false });
const rrRules = () => (ui.prefs && Array.isArray(ui.prefs.rareRules) ? ui.prefs.rareRules : []);
const rrSave = (list) => setPref('rareRules', list);
const rrId = () => `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const rrBlank = (name, extra) => ({ id: rrId(), name, on: true, color: 'auto', cls: [], atmo: [], volc: [], maxKnown: null, terra: null, landable: null, rings: null, bio: null, geo: null, first: null, tidal: null,
  range: {}, materials: [], fss: true, known: true, app: true, overlay: true, sound: true, blink: 'seen', ...(extra || {}) });
function rrEdit(id, fn) { rrSave(rrRules().map((r) => (r.id === id ? fn({ ...r, range: { ...r.range } }) : r))); }
function rrCriteria(r) {
  const b = [];
  if (r.cls.length) b.push(r.cls.length > 2 ? `${r.cls.length} clases` : r.cls.join(' / '));
  if (r.atmo.length) b.push(r.atmo.length > 2 ? `${r.atmo.length} atmósferas` : r.atmo.join(' / '));
  if (r.volc.length) b.push(r.volc.length > 1 ? `${r.volc.length} vulcanismos` : r.volc[0]);
  if (r.maxKnown) b.push(`menos de ${nf(r.maxKnown)} conocidos`);
  for (const [k, t] of RR_TRI) if (r[k] != null) b.push(`${t.toLowerCase()}${r[k] ? '' : ': no'}`);
  if (Object.keys(r.range || {}).length) b.push('rangos');
  if (r.materials && r.materials.length) b.push('materiales');
  return b.join(' · ') || 'Sin criterios: no avisará';
}

function rrLoadCat() {
  const S = rrS();
  if (S.cat || S.catLoading || !window.edbubble || !window.edbubble.rare) return;
  S.catLoading = true;
  window.edbubble.rare('catalog').then((c) => { S.cat = c || { atmo: [], cls: [], volc: [], presets: [] }; S.catLoading = false; render(); }).catch(() => { S.cat = { atmo: [], cls: [], volc: [], presets: [] }; S.catLoading = false; });
}

function rrChips(r, kind, list, limit, moreKey) {
  const S = rrS();
  const sel = new Set(r[kind]);
  const key = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
  const show = S[moreKey] || !limit ? list : list.filter((x, i) => i < limit || sel.has(x.name));
  const chip = (x) => `<button type="button" class="chip rr-ch${sel.has(x.name) ? ' on' : ''}" data-rr-list="${kind}" data-val="${esc(x.name)}" title="${nf(x.known)} cuerpos conocidos en Spansh">${esc(x.name)}<i>${nf(x.known)}</i></button>`;
  const more = limit && list.length > limit ? `<button type="button" class="chip rr-ch" data-rr-more="${moreKey}">${S[moreKey] ? 'Menos' : `＋ ${list.length - show.length} más`}</button>` : '';
  void key;
  return `<div style="display:flex;flex-wrap:wrap;gap:6px">${show.map(chip).join('')}${more}</div>`;
}

function rarosTab(s, v) {
  rrLoadCat();
  const S = rrS();
  const cat = S.cat || { atmo: [], cls: [], volc: [], presets: [] };
  const rules = rrRules();
  if (!S.sel || !rules.some((r) => r.id === S.sel)) S.sel = rules[0] ? rules[0].id : null;
  const r = rules.find((x) => x.id === S.sel) || null;
  const R = v.rare || { active: [], log: [] };
  const active = R.active.filter((a) => rareLive(a));
  const sw = (c) => rareColors(c).bg;

  const banner = active.map((a) => `<div class="rr-new" style="${rareStyle(a.color)}"><b>★ ${esc(a.ruleName)}</b><span style="flex:1;min-width:0"><span class="va nowrap">${esc(a.body || a.system)}</span> · ${esc([a.atmo && !/^no atmosphere$/i.test(a.atmo) ? a.atmo : null, a.cls, a.volc].filter(Boolean).join(' · '))}${a.known ? ` · <span class="amber">1 de ${nf(a.known)} conocidos</span>` : ''}${a.value ? ` · <span class="cyan" title="Estimación con la fórmula de la comunidad (sondas justas${a.first ? ', primer descubrimiento' : ''}); el valor real varía con el tamaño, la atmósfera y la eficiencia">≈ ${nf(a.value / 1e6, 1)} M CR al cartografiar</span>` : ''} <span class="soft" style="font-size:13px">${a.src === 'spansh' ? '(ya lo conocía Spansh)' : '(escaneo FSS)'}</span></span><button type="button" class="tab small" data-rr-copy="${esc(a.system || '')}">Copiar sistema</button><button type="button" class="tab small on" data-rr-seen="${esc(a.id)}">Visto</button></div>`).join('');

  const cards = rules.map((x) => `<div class="in rr-card${x.id === S.sel ? ' sel' : ''}" data-rr-sel="${esc(x.id)}" style="${x.on ? '' : 'opacity:.55'}">
      <button type="button" class="tab small${x.on ? ' on' : ''}" data-rr-toggle="${esc(x.id)}" title="${x.on ? 'Activa: pulsa para apagarla' : 'Apagada: pulsa para activarla'}" style="padding:0 8px;min-width:54px">${x.on ? 'ON' : 'OFF'}</button>
      <span class="rr-dot" style="background:${sw(x.color)}"></span>
      <span style="min-width:0"><span class="va nowrap" style="display:block;font-size:16px;overflow:hidden;text-overflow:ellipsis">${esc(x.name)}</span><span class="soft nowrap" style="display:block;font-size:11px;overflow:hidden;text-overflow:ellipsis">${esc(rrCriteria(x))}</span></span></div>`).join('');

  const presets = S.presetOpen ? `<div class="in" style="padding:8px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">${(cat.presets || []).map((p, i) => `<button type="button" class="tab small" data-rr-preset="${i}" title="${esc(p.text)}" style="height:auto;padding:6px 10px;text-align:left;text-transform:none"><b>${esc(p.name)}</b><br><span class="soft" style="font-size:11px">${esc(p.text)}</span></button>`).join('')}</div>` : '';

  const empty = `<div class="in" style="padding:18px;display:flex;flex-direction:column;gap:8px"><span class="va" style="font-size:17px">Aún no tienes alarmas.</span><span class="soft">Crea una desde un ajuste preparado («Muy raras» es un buen comienzo) o desde cero. Sonará y parpadeará cuando entres en un sistema con un planeta que cumpla las condiciones.</span></div>`;

  let editor = '';
  if (r) {
    const maxSel = `<select class="skin-select" data-rr-max style="height:32px;flex:none;width:120px">${RR_MAX.map(([n, t]) => `<option value="${n == null ? '' : n}"${(r.maxKnown || null) === n ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
    const tri = RR_TRI.map(([k, t]) => `<button type="button" class="chip rr-ch${r[k] != null ? ' on' : ''}" data-rr-tri="${k}">${t}${r[k] === true ? ': sí' : r[k] === false ? ': no' : ''}</button>`).join('');
    const rng = RR_RANGES.map(([k, t, u]) => { const a = r.range[k] || [null, null]; const inp = (i) => `<input class="in" type="number" step="any" data-rr-range="${k}:${i}" value="${a[i] == null ? '' : a[i]}" placeholder="${i ? 'máx' : 'mín'}" style="height:30px;width:84px;padding:0 8px;color:var(--text);font:inherit;font-size:13px;flex:none">`; return `<div style="display:flex;align-items:center;gap:6px"><span class="eb" style="flex:1;min-width:0">${t} <span class="dim">${u}</span></span>${inp(0)}<span class="dim">–</span>${inp(1)}</div>`; }).join('');
    const mats = S.mats ? `<div style="display:flex;flex-wrap:wrap;gap:6px">${RR_MATS.map((m) => `<button type="button" class="chip rr-ch${r.materials.includes(m) ? ' on' : ''}" data-rr-list="materials" data-val="${m}">${m}</button>`).join('')}</div>` : '';
    const flag = (k, t) => `<button type="button" class="chip rr-ch${r[k] ? ' on' : ''}" data-rr-flag="${k}">${t}</button>`;
    editor = `<div style="display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:22px;min-height:0">
      <div style="display:flex;flex-direction:column;gap:8px;min-width:0">
        <span class="ti" style="font-size:15px">Editar · ${esc(r.name)}</span>
        <label style="display:grid;grid-template-columns:80px minmax(0,1fr);gap:8px;align-items:center"><span class="eb">Nombre</span><input class="in" data-rr-name value="${esc(r.name)}" maxlength="40" style="height:32px;padding:0 10px;color:var(--text);font:inherit"></label>
        <span class="eb">Clase de cuerpo</span>${rrChips(r, 'cls', cat.cls, 8, 'allCls')}
        <span class="eb">Atmósfera <span class="dim">(cuerpos conocidos)</span></span>${rrChips(r, 'atmo', cat.atmo, 10, 'allAtmo')}
        <span class="eb">Vulcanismo</span>${rrChips(r, 'volc', cat.volc, 5, 'allVolc')}
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;min-width:0">
        <span class="ti" style="font-size:15px">Cómo avisar</span>
        <div style="display:flex;align-items:center;gap:8px"><span class="eb" style="width:70px">Color</span>${RR_SWATCHES.map((c) => `<button type="button" class="rr-sw${r.color === c ? ' on' : ''}" data-rr-color="${c}" title="${c === 'auto' ? 'Automático: el que más contrasta con la skin' : c}" style="background:${sw(c)};color:${rareColors(c).fg}">${c === 'auto' ? 'A' : ''}</button>`).join('')}</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">${flag('app', 'Alerta de la app (parpadea)')}${flag('overlay', 'Overlay del juego')}${flag('sound', 'Sonido')}</div>
        <label style="display:grid;grid-template-columns:80px minmax(0,1fr);gap:8px;align-items:center"><span class="eb">Parpadeo</span><select class="skin-select" data-rr-blink style="height:32px"><option value="seen"${r.blink === 'seen' ? ' selected' : ''}>Hasta pulsar «Visto»</option><option value="30"${r.blink === '30' ? ' selected' : ''}>30 segundos</option><option value="120"${r.blink === '120' ? ' selected' : ''}>2 minutos</option></select></label>
        <span class="eb">Cuándo mirar</span><div style="display:flex;flex-wrap:wrap;gap:6px">${flag('fss', 'Al escanear con el FSS')}${flag('known', 'Al entrar, si Spansh ya lo conoce')}</div>
        <div style="display:flex;gap:8px;margin-top:6px"><button type="button" class="tab on" data-rr-test="${esc(r.id)}" title="Lanza un aviso de ejemplo con el color y el parpadeo de esta alarma">Probar aviso</button><button type="button" class="tab${S.delAsk ? ' on' : ''}" data-rr-del="${esc(r.id)}">${S.delAsk ? 'Pulsa otra vez para borrar' : 'Borrar alarma'}</button></div>
        <div style="display:flex;align-items:center;gap:10px"><span class="eb" style="flex:1">Avisar si el tipo tiene menos de</span>${maxSel}<span class="dim" style="font-size:12px">conocidos</span></div>
        <span class="eb">Otros datos del escaneo <span class="dim">(pulsa: sí → no → indiferente)</span></span><div style="display:flex;flex-wrap:wrap;gap:6px">${tri}</div>
        <span class="eb">Rangos <span class="dim">(opcionales)</span></span><div style="display:grid;grid-template-columns:minmax(0,1fr);gap:5px">${rng}</div>
        <div style="display:flex;align-items:center;gap:10px"><span class="eb">Materiales</span><button type="button" class="chip rr-ch${r.materials.length ? ' on' : ''}" data-rr-more="mats">${r.materials.length ? `${r.materials.length} elegidos` : 'Cualquiera'} ${S.mats ? '▴' : '▾'}</button></div>${mats}
      </div></div>`;
  }

  const logBox = `<div style="display:flex;flex-direction:column;gap:4px;min-width:0">
        <span class="ti" style="font-size:15px;margin-top:10px">Últimos avisos</span>
        ${R.log.length ? R.log.slice(0, 6).map((a) => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:13px;border-bottom:1px solid var(--inline);padding:3px 0"><span class="nowrap" style="overflow:hidden;text-overflow:ellipsis"><span class="dim">${esc(fmtWhen(a.at))}</span> · ${esc(a.body || a.system)}</span><span class="amber nowrap" style="font-size:11px;letter-spacing:.08em;text-transform:uppercase">${esc(a.ruleName)}</span></div>`).join('') : '<span class="soft" style="font-size:13px">Aún no ha saltado ninguna. Quedan guardados aunque cierres la app.</span>'}
</div>`;
  const N = S.near && S.near.id === S.sel ? S.near : null;
  const near = `<div style="display:flex;flex-direction:column;gap:6px;min-height:0">
    <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px"><span class="ti" style="font-size:15px">Cerca de ti</span><span class="eb dim">opcional · Spansh · cuerpos que otros ya han escaneado</span>
      <button type="button" class="tab small" data-rr-near ${r ? '' : 'disabled'} style="margin-left:auto;flex:none;white-space:nowrap">${N && N.loading ? 'Buscando…' : 'Buscar para «' + esc(r ? r.name : '—') + '»'}</button></div>
    ${N && N.error ? `<span class="red" style="font-size:13px">${esc(N.error)}</span>` : ''}
    ${N && N.list ? (N.list.length ? `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 22px">${N.list.map((x) => `<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;border-bottom:1px solid var(--inline);padding:3px 0;font-size:13px"><span class="nowrap" style="overflow:hidden;text-overflow:ellipsis" title="${esc(x.body)}"><span class="va">${esc(x.body)}</span> <span class="dim">${esc([x.atmo, x.cls, x.volc].filter(Boolean).join(' · '))}</span></span><span style="display:flex;gap:8px;align-items:center;flex:none"><span class="amber num">${nf(x.distance, 0)} al</span><button type="button" class="tab small" data-copy="1" data-name="${esc(x.system)}" title="Copiar el sistema">Copiar</button></span></div>`).join('')}</div>` : '<span class="soft" style="font-size:13px">Spansh no conoce ningún cuerpo así.</span>') : ''}
  </div>`;

  return `<div style="flex:1;min-height:0;overflow:auto;padding-right:4px"><div style="display:flex;flex-direction:column;gap:12px">
    ${banner}
    <div style="display:flex;align-items:center;gap:10px"><span class="ti" style="font-size:16px">Mis alarmas</span><span style="margin-left:auto;display:flex;gap:8px"><button type="button" class="tab small on" data-rr-new>＋ Nueva</button><button type="button" class="tab small${S.presetOpen ? ' on' : ''}" data-rr-presetmenu>Ajuste preparado ▾</button></span></div>
    ${presets}
    ${rules.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px">${cards}</div>` : empty}
    ${editor}
    <div style="display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:22px">${near}${logBox}</div>
    <span class="note">Las cifras de rareza son los cuerpos que conoce Spansh (${esc(cat.date || '')}); aviso al escanear con el FSS o al entrar en un sistema que otros ya escanearon. En un sistema nuevo sin escanear la app no puede saberlo antes.</span>
  </div></div>`;
}

/** Pestaña «Planetas raros» de Navegación: marcada con el color de la alarma mientras haya un aviso sin ver. */
function rarosTabButton(v) {
  const act = ((v.rare && v.rare.active) || []).filter((a) => rareLive(a));
  const first = act[0];
  return `<button type="button" class="tab ${ui.navTab === 'raros' ? 'on' : ''}${first ? ' rare-new' : ''}" data-navtab="raros" ${first ? `style="${rareStyle(first.color)}"` : ''}>★ Planetas raros${act.length ? ` · ${act.length}` : ''}</button>`;
}

/* ---- eventos (la pantalla se repinta entera con render(); los campos de texto guardan con «change») ---- */
document.addEventListener('click', (ev) => {
  const t = ev.target; const q = (sel) => t.closest && t.closest(sel);
  if (!q('[data-rr-sel],[data-rr-toggle],[data-rr-new],[data-rr-presetmenu],[data-rr-preset],[data-rr-del],[data-rr-list],[data-rr-tri],[data-rr-color],[data-rr-flag],[data-rr-more],[data-rr-test],[data-rr-seen],[data-rr-near],[data-rr-copy]')) return;
  const S = rrS(); let el;
  if ((el = q('[data-rr-toggle]'))) { ev.preventDefault(); ev.stopPropagation(); const id = el.dataset.rrToggle; rrEdit(id, (r) => ({ ...r, on: !r.on })); return; }
  if ((el = q('[data-rr-sel]'))) { S.sel = el.dataset.rrSel; S.delAsk = false; S.near = null; render(); return; }
  if (q('[data-rr-new]')) { const r = rrBlank('Nueva alarma'); S.sel = r.id; S.presetOpen = false; rrSave([...rrRules(), r]); return; }
  if (q('[data-rr-presetmenu]')) { S.presetOpen = !S.presetOpen; render(); return; }
  if ((el = q('[data-rr-preset]'))) { const p = ((S.cat && S.cat.presets) || [])[Number(el.dataset.rrPreset)]; if (!p) return; const r = rrBlank(p.name, p.rule); S.sel = r.id; S.presetOpen = false; rrSave([...rrRules(), r]); return; }
  if ((el = q('[data-rr-del]'))) { if (!S.delAsk) { S.delAsk = true; render(); return; } S.delAsk = false; const id = el.dataset.rrDel; S.sel = null; rrSave(rrRules().filter((r) => r.id !== id)); return; }
  if ((el = q('[data-rr-list]'))) { const k = el.dataset.rrList; const val = el.dataset.val; rrEdit(S.sel, (r) => { const a = new Set(r[k]); if (a.has(val)) a.delete(val); else a.add(val); return { ...r, [k]: [...a] }; }); return; }
  if ((el = q('[data-rr-tri]'))) { const k = el.dataset.rrTri; rrEdit(S.sel, (r) => ({ ...r, [k]: r[k] == null ? true : r[k] === true ? false : null })); return; }
  if ((el = q('[data-rr-color]'))) { const c = el.dataset.rrColor; rrEdit(S.sel, (r) => ({ ...r, color: c })); return; }
  if ((el = q('[data-rr-flag]'))) { const k = el.dataset.rrFlag; rrEdit(S.sel, (r) => ({ ...r, [k]: !r[k] })); return; }
  if ((el = q('[data-rr-more]'))) { const k = el.dataset.rrMore; S[k] = !S[k]; render(); return; }
  if ((el = q('[data-rr-test]'))) { window.edbubble.rare('test', el.dataset.rrTest); return; }
  if ((el = q('[data-rr-seen]'))) { window.edbubble.rare('seen', el.dataset.rrSeen === 'all' ? null : el.dataset.rrSeen); return; }
  if ((el = q('[data-rr-copy]'))) { try { navigator.clipboard.writeText(el.dataset.rrCopy); } catch (e) { /* sin portapapeles */ } return; }
  if (q('[data-rr-near]')) {
    const r = rrRules().find((x) => x.id === S.sel); if (!r || (S.near && S.near.loading)) return;
    S.near = { id: r.id, loading: true }; render();
    window.edbubble.rare('nearby', r).then((res) => { S.near = { id: r.id, loading: false, error: res && !res.ok ? res.error : null, list: res && res.ok ? res.list : null }; render(); }).catch((e) => { S.near = { id: r.id, loading: false, error: String(e && e.message || e) }; render(); });
  }
});
document.addEventListener('change', (ev) => {
  const t = ev.target; if (!t.closest) return;
  const S = rrS(); let el;
  if ((el = t.closest('[data-rr-name]'))) { rrEdit(S.sel, (r) => ({ ...r, name: el.value.trim().slice(0, 40) || 'Alarma' })); return; }
  if ((el = t.closest('[data-rr-max]'))) { rrEdit(S.sel, (r) => ({ ...r, maxKnown: el.value ? Number(el.value) : null })); return; }
  if ((el = t.closest('[data-rr-blink]'))) { rrEdit(S.sel, (r) => ({ ...r, blink: el.value })); return; }
  if ((el = t.closest('[data-rr-range]'))) {
    const [k, i] = el.dataset.rrRange.split(':'); const n = el.value === '' ? null : Number(el.value);
    rrEdit(S.sel, (r) => { const a = [...(r.range[k] || [null, null])]; a[Number(i)] = Number.isFinite(n) ? n : null; if (a[0] == null && a[1] == null) delete r.range[k]; else r.range[k] = a; return r; });
  }
});
