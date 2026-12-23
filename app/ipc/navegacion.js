'use strict';

/* ED BUBBLE · canales IPC: búsqueda de sistemas, mercados y trazado de ruta. Código movido tal cual desde main.js (C2: trocear main.js); lo compartido llega por ctx. */

const commodities = require('../../core/commodities');
const spansh = require('../../core/spansh');
const { clipboard } = require('electron');
const { plotRoute } = require('../../core/plot');

function register(ctx) {
  const { broadcast, handle, keys, logLine, withFacts } = ctx;
  // Spansh: sugerencias y ficha (con la distancia desde el sistema actual)
  handle('ed:suggest', async (_e, q) => {
    try { return { ok: true, results: await spansh.suggest(String(q || '').slice(0, 80)) }; } catch (e) { return { ok: false, error: e.message }; }
  });
  handle('ed:system', async (_e, name) => {
    const here = ctx.last && ctx.last.state.location.system;
    try { return { ok: true, system: withFacts(await spansh.system(String(name || '').slice(0, 120), here || undefined)) }; } catch (e) { return { ok: false, error: e.message }; }
  });
  handle('ed:markets', async (_e, q) => {
    const here = ctx.last && ctx.last.state.location.system;
    if (!here) return { ok: false, error: 'Sin sistema actual (abre el juego)' };
    try {
      // Spansh solo entiende los nombres en inglés: se traduce desde el símbolo interno
      const commodity = commodities.englishName(q && q.symbol) || String((q && q.commodity) || '').slice(0, 80);
      // varias a la vez (Comercio › Dónde comprar): estaciones que venden todas
      const many = q && Array.isArray(q.symbols) && q.symbols.length > 1 ? q.symbols.slice(0, 5).map((x, i) => commodities.englishName(x) || String((q.names && q.names[i]) || '').slice(0, 80)).filter(Boolean) : null;
      const list = await spansh.markets({ commodity, commodities: many, reference: here, minSupply: Number(q && q.minSupply) || 1, largePad: !!(q && q.largePad),
        want: q && Array.isArray(q.want) ? q.want.slice(0, 60).map((x) => commodities.englishName(x)).filter(Boolean) : [] });
      // cada «otro material» lleva la clave interna para casarlo con la tabla de materiales
      const keyOf = {};
      for (const x of (q && Array.isArray(q.want) ? q.want.slice(0, 60) : [])) { const en = commodities.englishName(x); if (en) keyOf[en.toLowerCase()] = x; }
      for (const st of list) st.others = (st.others || []).map((o) => ({ ...o, key: keyOf[o.name] || null })).filter((o) => o.key);
      return { ok: true, list, reference: here };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  // Destino final (estación a la que ir al llegar al sistema): se guarda aquí para que la ventana del PC y las tablets vean lo mismo
  handle('ed:final-dest', (_e, v) => {
    if (v === undefined) return ctx.finalDest || null; // solo consultar
    ctx.finalDest = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : null;
    broadcast('ed:final-dest', ctx.finalDest);
    return ctx.finalDest;
  });
  // Estado de la última consulta a Spansh (lámpara «Datos externos»): compartido con la ventana del PC y las tablets
  handle('ed:ext-ok', (_e, v) => {
    if (v === undefined) return ctx.extOk == null ? null : ctx.extOk;
    ctx.extOk = typeof v === 'boolean' ? v : null;
    broadcast('ed:ext-ok', ctx.extOk);
    return ctx.extOk;
  });
  // Trazar ruta en el mapa galáctico
  const plotStatus = (st) => { broadcast('ed:plot-status', st); };
  handle('ed:plot', async (_e, name, distance) => {
    const target = String(name || '').trim().slice(0, 120);
    if (!target) return { ok: false, error: 'no-target' };
    if (ctx.plotting) return { ok: false, error: 'plot-busy' };
    ctx.plotting = { cancelled: false, target };
    plotStatus({ running: true, target, text: 'Preparando' });
    const job = ctx.plotting;
    let res;
    try {
      res = await plotRoute(target, Number(distance) || 0, {
        keys,
        binds: ctx.controls.binds,
        getState: () => (ctx.last || ctx.engine.snapshot()).state,
        clipboard,
        onStep: (text) => plotStatus({ running: true, target, text }),
        isCancelled: () => job.cancelled,
      });
    } catch (e) {
      res = { ok: false, error: e.message || 'plot-failed' }; // si algo falla fuera de plotRoute no se queda «ocupado» para siempre
    } finally {
      ctx.plotting = null;
    }
    plotStatus({ running: false, target, ...res });
    if (!res.ok) { console.warn('[ruta]', target, res); logLine(`[ruta] ${target} ${JSON.stringify(res)}`); }
    return res;
  });
}

module.exports = { register };
