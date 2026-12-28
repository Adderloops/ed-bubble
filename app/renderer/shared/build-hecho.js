'use strict';
/* Qué queda por hacer de una build importada, comparando con la nave tal como está ahora.
 * Lo usan la pantalla Equipo (en el navegador) y el proceso principal (ruta de ingenieros). */
(function (root) {
  const norm = (item) => String(item || '').toLowerCase().replace(/_free$/, '');
  const low = (slot) => String(slot || '').toLowerCase();

  /** Módulos de la nave de ese tipo: la que llevas puesta; si es otra, la última que vio el diario. */
  function naveActual(state, type) {
    const t = low(type); const ship = (state && state.ship) || {};
    if (low(ship.type) === t && ship.modules && ship.modules.length) return ship.modules;
    let best = null;
    for (const [k, v] of Object.entries((state && state.fleet) || {})) {
      if (k !== t && !k.startsWith(`${t}|`)) continue;
      if (!best || String(v.at || '') > String(best.at || '')) best = v;
    }
    return best ? best.modules || [] : null;
  }

  const engOk = (want, h) => !want || !want.bp || !!(h && h.eng && h.eng.bp === want.bp && (h.eng.level || 0) >= (want.level || 0) && (!want.exp || h.eng.exp === want.exp));

  /**
   * La build al día con tu nave: una entrada por módulo de la build (más lo que hay que quitar).
   * done = puesto y con su ingeniería; 'eng' = lo tienes pero le falta la ingeniería. Vale aunque
   * lo hayas montado en otra ranura (slot dice dónde está y orig la ranura de la build).
   */
  function alDia(build, current) {
    const removes = (build.wish || []).filter((it) => it.kind === 'remove' && low(it.slot) !== 'planetaryapproachsuite');
    const wants = build.modules && build.modules.length ? build.modules : (build.wish || []).filter((it) => it.kind !== 'remove');
    const at = new Map((current || []).filter((m) => m && m.slot).map((m) => [low(m.slot), m]));
    const used = new Set(); // ranuras de tu nave que ya cuentan para algún módulo de la build
    const found = wants.map((w) => {
      const h = at.get(low(w.slot));
      if (!h || norm(h.item) !== norm(w.item)) return null;
      used.add(low(h.slot)); return h;
    });
    wants.forEach((w, i) => {
      if (found[i]) return;
      const free = (current || []).filter((m) => m && m.slot && !used.has(low(m.slot)) && norm(m.item) === norm(w.item));
      const h = free.find((m) => engOk(w.eng, m)) || free[0];
      if (h) { found[i] = h; used.add(low(h.slot)); }
    });
    const eng = (h) => (h && h.eng ? { bp: h.eng.bp, level: h.eng.level, exp: h.eng.exp || null } : null);
    const out = wants.map((w, i) => {
      const h = found[i]; const base = { slot: h ? h.slot : w.slot, orig: w.slot, item: w.item, eng: w.eng || null };
      if (h) {
        const done = engOk(w.eng, h);
        return { ...base, kind: done ? 'buy' : 'eng', from: h.item, fromEng: eng(h), done };
      }
      const now = at.get(low(w.slot));
      return { ...base, kind: now && now.item ? 'buy' : 'add', from: now ? now.item || null : null, done: false };
    });
    for (const it of removes) {
      const h = at.get(low(it.slot));
      out.push({ ...it, orig: it.slot, from: h ? h.item || null : it.from, done: !!current && (!h || !h.item || used.has(low(it.slot))) });
    }
    return out;
  }

  const api = { naveActual, alDia };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.buildHecho = api;
}(typeof window !== 'undefined' ? window : this));
