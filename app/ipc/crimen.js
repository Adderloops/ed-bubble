'use strict';

/* ED BUBBLE · canales IPC: Crimen (Record Cleaner cerca). Reaplicado sobre la estructura de C2: lo compartido llega por ctx. */

const spansh = require('../../core/spansh');

function register(ctx) {
  const { handle, spanshOffline } = ctx;
  // Crimen: estaciones con Record Cleaner cerca (Spansh + las que has visitado con UnderworldContact)
  handle('ed:cleaner-search', async () => {
    const st = ctx.engine.snapshot().state;
    const ref = st.location && st.location.system;
    if (!ref) return { ok: false, error: 'Aún no sé en qué sistema estás.' };
    if (spanshOffline()) return { ok: false, error: 'Sin conexión con Spansh.' };
    try {
      const results = await spansh.recordCleaners({ reference: ref });
      const mine = (st.crime && st.crime.cleaners) || {};
      for (const r of results) if (mine[`${r.station}|${r.system}`.toLowerCase()]) { r.seen = true; r.confirmed = true; }
      return { ok: true, ref, results };
    } catch (e) { return { ok: false, error: e.message }; }
  });
}

module.exports = { register };
