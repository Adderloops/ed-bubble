'use strict';

/**
 * ED BUBBLE · números del FSD de la nave para el Galaxy Plotter de Spansh.
 * Se calculan del evento Loadout del diario (FSD, ingeniería, tanque, masa y potenciador guardián),
 * con la tabla de módulos que ya trae la app (core/data/shipdata.json). Son los mismos datos que Spansh
 * calcula en el navegador a partir de la build.
 */

const data = require('./data/shipdata.json');

/** FSD con supercarga distinta de la normal (x4): el SCO Mk II hace x6. */
function superchargeFor(item) { return /overchargebooster_mkii/i.test(item) ? 6 : 4; }

/** @returns {{ok:true, params:object, fsd:string}|{ok:false, error:string}} */
function fsdParams(loadout) {
  if (!loadout || !Array.isArray(loadout.Modules)) return { ok: false, error: 'Aún no sé el equipo de tu nave (sale al cargar la partida o al atracar).' };
  const slot = loadout.Modules.find((m) => String(m.Slot || '').toLowerCase() === 'frameshiftdrive');
  if (!slot) return { ok: false, error: 'No encuentro el FSD en el equipo de tu nave.' };
  const key = String(slot.Item || '').toLowerCase();
  const mod = data.modules[key];
  const st = mod && mod.s;
  if (!st || st.optmass == null) return { ok: false, error: `No conozco ese FSD (${slot.Item}).` };
  let optmass = st.optmass; let maxfuel = st.maxfuel;
  for (const m of (slot.Engineering && slot.Engineering.Modifiers) || []) {
    const l = String(m.Label || '').toLowerCase();
    if (l === 'fsdoptimalmass' && Number.isFinite(+m.Value)) optmass = +m.Value;
    else if (l === 'maxfuelperjump' && Number.isFinite(+m.Value)) maxfuel = +m.Value;
  }
  const fc = loadout.FuelCapacity || {};
  const reserve = Number(fc.Reserve) || 0; const main = Number(fc.Main);
  if (!Number.isFinite(main) || !Number.isFinite(+loadout.UnladenMass)) return { ok: false, error: 'Al Loadout de tu nave le faltan masa o tanque.' };
  const boost = loadout.Modules.find((m) => /^int_guardianfsdbooster/i.test(m.Item || ''));
  const bm = boost && data.modules[String(boost.Item).toLowerCase()];
  return {
    ok: true,
    fsd: `${mod.cl}${mod.r}${/overcharge/.test(key) ? ' SCO' : ''}`,
    params: {
      fuel_power: st.fuelpower, fuel_multiplier: st.fuelmul, optimal_mass: optmass, base_mass: +loadout.UnladenMass + reserve,
      tank_size: main, internal_tank_size: reserve, max_fuel_per_jump: maxfuel, range_boost: (bm && bm.s && bm.s.jumpboost) || 0,
      supercharge_multiplier: superchargeFor(key), injection_multiplier: 2,
    },
  };
}

module.exports = { fsdParams };
