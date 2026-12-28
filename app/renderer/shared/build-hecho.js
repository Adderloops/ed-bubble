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
   * La lista de deseos al día. Cada cambio sale con done; si ya tienes el módulo pero le falta la
   * ingeniería pasa a ser de tipo 'eng'. Vale aunque lo hayas montado en otra ranura del mismo tamaño o mayor.
   */
  function alDia(build, current) {
    const wish = (build.wish || []).filter((it) => !(it.kind === 'remove' && low(it.slot) === 'planetaryapproachsuite'));
    if (!current) return wish.map((it) => ({ ...it, done: false }));
    const at = new Map(current.filter((m) => m && m.slot).map((m) => [low(m.slot), m]));
    const used = new Set(); // ranuras de tu nave que ya cuentan para algún módulo de la build
    for (const w of build.modules || []) { const h = at.get(low(w.slot)); if (h && norm(h.item) === norm(w.item)) used.add(low(w.slot)); }
    const found = wish.map((it) => {
      if (it.kind === 'remove') return null;
      const h = at.get(low(it.slot));
      return h && norm(h.item) === norm(it.item) ? h : null;
    });
    found.forEach((h) => { if (h) used.add(low(h.slot)); });
    wish.forEach((it, i) => {
      if (it.kind === 'remove' || found[i]) return;
      const free = current.filter((m) => m && m.slot && !used.has(low(m.slot)) && norm(m.item) === norm(it.item));
      const h = free.find((m) => engOk(it.eng, m)) || free[0];
      if (h) { found[i] = h; used.add(low(h.slot)); }
    });
    return wish.map((it, i) => {
      if (it.kind === 'remove') { const h = at.get(low(it.slot)); return { ...it, done: !h || !h.item || used.has(low(it.slot)) }; }
      const h = found[i];
      if (!h) return { ...it, done: false };
      if (engOk(it.eng, h)) return { ...it, slot: h.slot, done: true };
      return { ...it, slot: h.slot, kind: 'eng', from: h.item, fromEng: h.eng ? { bp: h.eng.bp, level: h.eng.level, exp: h.eng.exp || null } : null, done: false };
    });
  }

  const api = { naveActual, alDia };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.buildHecho = api;
}(typeof window !== 'undefined' ? window : this));
