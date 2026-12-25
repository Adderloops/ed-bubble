'use strict';

/* ED BUBBLE · canal IPC de la alarma de planetas raros (ver core/rareplanets.js): «Visto», prueba, catálogo y «Cerca de ti». */

const rare = require('../../core/rareplanets');
const spansh = require('../../core/spansh');

function register(ctx) {
  const { handle, logLine, prefs } = ctx;
  handle('ed:rare', async (_e, op, arg) => {
    switch (op) {
      case 'catalog': return { ...rare.catalog(), presets: rare.PRESETS, colors: rare.COLORS };
      case 'seen': ctx.engine.rareSeen(arg ? String(arg).slice(0, 40) : null); return true;
      case 'test': {
        const r = (prefs().rareRules || []).find((x) => x.id === String(arg || ''));
        return ctx.engine.rareTest(r ? { ...r, on: true } : null);
      }
      case 'nearby': {
        const here = ctx.last && ctx.last.state.location.system;
        if (!here) return { ok: false, error: 'Sin sistema actual (abre el juego)' };
        const rule = rare.cleanRule({ ...(arg || {}), id: 'cerca' });
        if (!rule || !(rule.cls.length || rule.atmo.length || rule.volc.length || rule.maxKnown)) return { ok: false, error: 'La alarma necesita una clase, atmósfera, vulcanismo o rareza para buscar cuerpos cerca' };
        try { return { ok: true, from: here, list: await spansh.rareBodies({ reference: here, rule }) }; } catch (e) { logLine(`[raros] ${e.message}`); return { ok: false, error: e.message }; }
      }
      default: return null;
    }
  });
}

module.exports = { register };
