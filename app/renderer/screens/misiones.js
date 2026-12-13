'use strict';

/* ---------- Misiones activas (iconos de EDAssets, fan-made) ---------- */
const MI_TYPES = [['all', 'Todas'], ['masacre', 'Masacre'], ['entrega', 'Entrega'], ['mineria', 'Minería'], ['otras', 'Otras']];
const MI_REW = [['all', 'Todas'], ['money', 'Dinero'], ['rep', 'Reputación'], ['inf', 'Influencia'], ['mat', 'Materiales']];
const miLeft = (m) => (m.expiry ? Date.parse(m.expiry) - Date.now() : null);
function miTime(ms) {
  if (ms == null) return '—';
  const min = Math.max(1, Math.ceil(ms / 60000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return h < 24 ? `${h}h ${min % 60}m` : `${Math.floor(h / 24)}d ${h % 24}h`;
}
function screenMisiones(s, v) {
  const M = v.missions || { list: [], total: 0 };
  const tp = ui.miType || 'all'; const rw = ui.miRew || 'all'; const so = ui.miSort || 'exp';
  const all = M.list.map((m) => ({ ...m, left: miLeft(m) }));
  let list = all.filter((m) => (tp === 'all' || m.group === tp) && (rw === 'all' || (rw === 'money' ? m.money : rw === 'rep' ? m.rep : rw === 'inf' ? m.inf : m.mat)));
  list = list.slice().sort((a, b) => (so === 'pay' ? b.reward - a.reward : (a.left == null ? 1e15 : a.left) - (b.left == null ? 1e15 : b.left)));
  const soon = all.filter((m) => m.left != null && m.left < 3600000).sort((a, b) => a.left - b.left);
  const per = fitN('mi', 8, '[data-pager="mi"]');
  const pages = Math.max(1, Math.ceil(list.length / per));
  ui.miPage = Math.min(ui.miPage || 0, pages - 1);
  const items = list.slice(ui.miPage * per, ui.miPage * per + per);
  const pager = pages > 1 ? `<span data-pager="mi" style="display:flex;align-items:center;gap:8px"><button type="button" class="pg" data-mipg="-1" ${ui.miPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.miPage + 1}/${pages}</span><button type="button" class="pg" data-mipg="1" ${ui.miPage >= pages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  const tabs = (key, arr, cur) => arr.map(([id, l]) => `<button type="button" class="tab small${cur === id ? ' on' : ''}" data-mi="${key}:${id}">${l}</button>`).join('');
  const tags = (m) => `${m.money ? '<span class="mtag">Dinero</span>' : ''}${m.rep ? '<span class="mtag">Rep.</span>' : ''}${m.inf ? '<span class="mtag">Inf.</span>' : ''}${m.mat ? '<span class="mtag">Mat.</span>' : ''}`;
  const title = (m) => {
    if (m.kind === 'masacre' && m.need != null) return `Contra ${esc(m.target || '—')} · ${nf(Math.min(m.kills || 0, m.need))}/${nf(m.need)} bajas`;
    if (m.commodity) return `${m.count ? `${nf(m.count)} × ` : ''}${esc(m.commodity)}`;
    return esc(m.name || m.label);
  };
  const row = (m) => {
    const urg = m.left != null && m.left < 3600000;
    const pct = m.kind === 'masacre' && m.need ? Math.min(1, (m.kills || 0) / m.need) * 100 : null;
    const dest = m.station ? `${esc(siteName(m.station))} · ${esc(m.system || '')}` : esc(m.system || 'Sin destino');
    return `<button type="button" class="in mrow${ui.miPick === String(m.id) ? ' on' : ''}${urg ? ' urg' : ''}" data-mipick="${esc(String(m.id))}">
      <i class="nic mic mic-${m.icon}"></i>
      <span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:16px">${title(m)}</span><span class="eb dim nowrap" style="font-size:10px">${esc(m.label)} · ${esc(m.faction || '—')}${m.wing ? ' · ala' : ''}${m.done ? ' · <span class="cyan">entrégala</span>' : ''}</span>${pct != null ? `<span class="bar" style="height:5px;margin-top:3px"><span style="width:${pct}%;background:${m.done ? 'var(--cyan)' : 'var(--amber)'}"></span></span>` : ''}</span>
      <span style="display:flex;flex-direction:column;gap:3px;min-width:0"><span class="soft nowrap" style="font-size:14px">${dest}</span><span>${tags(m)}</span></span>
      <span class="num amber nowrap">${fmtCr(m.reward)}</span><span class="num nowrap ${urg ? 'red' : ''}">${miTime(m.left)}</span></button>`;
  };
  const pk = all.find((m) => String(m.id) === ui.miPick) || null;
  let bar = '<span class="eb dim">Pulsa una misión para trazar la ruta a su destino.</span>';
  if (pk) {
    if (!pk.system) bar = `<div class="in" style="padding:10px 12px;border-color:var(--amber)"><span class="soft" style="font-size:14px">Esta misión no tiene un destino al que trazar ruta.</span></div>`;
    else {
      const hereP = clean(s.location.system || '').toLowerCase() === String(pk.system).toLowerCase();
      const dis = hereP || (ui.plot && ui.plot.running) || !plotReady();
      const tip = hereP ? 'Ya estás en ese sistema' : !plotReady() ? 'Tienes que asignar en el juego las teclas para trazar ruta: mira Teclas pendientes en Ajustes' : `Trazar ruta a ${pk.system}`;
      const dd = (k, val) => (val != null && val !== '' ? ` data-${k}="${esc(String(val))}"` : '');
      const fb = ui.navFeedback && Date.now() - ui.navFeedback.at < 3000 ? `<span class="eb cyan">${esc(ui.navFeedback.text)}</span>` : '';
      bar = `<div class="in" style="padding:10px 12px;display:flex;flex-direction:column;gap:6px;border-color:var(--amber)"><div style="display:flex;align-items:center;gap:10px"><span class="nowrap" style="font-size:15px;flex:1;min-width:0">${pk.station ? `${esc(siteName(pk.station))} <span class="soft">· ${esc(pk.system)}</span>` : esc(pk.system)}</span>
        <button type="button" class="plot-btn" style="width:150px" data-trplot="1"${dd('sys', pk.system)}${dd('st', pk.station)}${dd('label', 'Misión')} ${dis ? 'disabled' : ''} title="${esc(tip)}">${hereP ? 'En este sistema' : 'Trazar ruta'}</button>
        <button type="button" class="nav-btn" style="width:150px" data-copy="1" data-name="${esc(pk.system)}" title="Copia el sistema para pegarlo en el mapa galáctico">Copiar sistema</button></div>${plotLine()}${fb}</div>`;
    }
  }
  const kinds = {};
  for (const m of all) { const k = kinds[m.kind] || (kinds[m.kind] = { icon: m.icon, label: m.label, n: 0 }); k.n += 1; }
  const kindRows = Object.values(kinds).sort((a, b) => b.n - a.n).map((k) => `<span class="in" style="display:flex;align-items:center;gap:8px;padding:6px 10px"><i class="nic mic-${k.icon}" style="width:26px;height:26px;color:var(--cyan)"></i><span class="va" style="font-size:15px">${esc(k.label)}</span><span class="num cyan" style="margin-left:auto">${k.n}</span></span>`).join('') || '<span class="soft" style="font-size:14px">Sin misiones.</span>';
  const soonRows = soon.slice(0, 4).map((m) => `<span class="in" style="display:flex;align-items:center;gap:8px;padding:6px 10px;border-color:var(--red)"><i class="nic mic-${m.icon}" style="width:26px;height:26px;color:var(--red)"></i><span class="va nowrap" style="font-size:15px;flex:1;min-width:0">${title(m)}</span><span class="num red">${miTime(m.left)}</span></span>`).join('') || '<span class="soft" style="font-size:14px">Ninguna en la próxima hora.</span>';
  const main = `<section class="pn card" style="gap:8px;min-height:0;overflow:hidden"><div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Misiones activas</span><span style="display:flex;gap:12px;align-items:center"><span class="eb">${nf(all.length)} misiones${soon.length ? ` · ${nf(soon.length)} caduca${soon.length > 1 ? 'n' : ''} pronto` : ''}</span>${pager}</span></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${tabs('type', MI_TYPES, tp)}<span style="width:8px"></span>${tabs('sort', [['exp', 'Caducan antes'], ['pay', 'Mayor pago']], so)}</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="eb dim">Recompensa</span>${tabs('rew', MI_REW, rw)}</div>
    ${bar}
    <div style="display:flex;flex-direction:column;gap:6px">${items.map(row).join('') || '<span class="soft" style="font-size:14px;line-height:1.4">No hay misiones con esos filtros. La app lee las misiones que aceptas con el juego abierto y las que ya tenías en tus diarios recientes.</span>'}</div></section>`;
  const side = `<aside style="display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0"><section class="pn card"><span class="ti" style="font-size:16px">Resumen</span><span class="num amber" style="font-size:34px">${fmtCr(M.total)}</span><span class="eb dim">Pago total si completas todas</span></section>
    <section class="pn card" style="gap:6px"><span class="ti" style="font-size:16px">Por tipo</span>${kindRows}</section>
    <section class="pn card" style="gap:6px"><span class="ti" style="font-size:16px">Caducan en menos de 1 h</span>${soonRows}</section></aside>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:12px;min-height:0;height:100%">${main}${side}</div>`;
}
