'use strict';

/**
 * Misiones activas: lee del Journal las misiones aceptadas (MissionAccepted) y las quita al completarlas,
 * fallarlas o abandonarlas. Guarda el tipo, la facción, el destino, el pago y qué da (dinero, reputación,
 * influencia) para la página Misiones y la alerta de caducidad. La masacre sigue contando sus bajas en combat.js.
 */

// [regex sobre el nombre interno, clave, grupo de filtro, icono (EDAssets), etiqueta]
const KINDS = [
  [/massacre/, 'masacre', 'masacre', 'pirate', 'Masacre'],
  [/assassinat/, 'asesinato', 'otras', 'assassin', 'Asesinato'],
  [/smuggl/, 'contrabando', 'entrega', 'delivery-smuggle', 'Contrabando'],
  [/courier|datadelivery|data_delivery|datatransfer/, 'mensajero', 'entrega', 'courier', 'Mensajero'],
  [/delivery/, 'entrega', 'entrega', 'delivery', 'Entrega'],
  [/mining/, 'mineria', 'mineria', 'mining', 'Minería'],
  [/salvage|collect|hauling/, 'carga', 'entrega', 'hauling', 'Recogida'],
  [/rescue|evacuat|disaster/, 'rescate', 'otras', 'rescue-mission', 'Rescate'],
  [/altruism|charity|donat/, 'altruismo', 'otras', 'charity', 'Altruismo'],
  [/assault|raid|sabotage|attack/, 'asalto', 'otras', 'base-assault', 'Asalto'],
  [/skimmer/, 'skimmer', 'otras', 'skimmer-hunt', 'Cazar skimmers'],
];
function kindOf(name) {
  const n = String(name || '').toLowerCase();
  const k = KINDS.find((x) => x[0].test(n));
  return k ? { kind: k[1], group: k[2], icon: k[3], label: k[4] } : { kind: 'otra', group: 'otras', icon: 'unknown-mission', label: 'Otra' };
}

function create() { return { list: [] }; }

const given = (x) => !!x && String(x).toLowerCase() !== 'none';
const drop = (m, id) => { m.list = m.list.filter((x) => x.id !== id); };

const H = {
  MissionAccepted(m, e) {
    if (e.MissionID == null) return;
    drop(m, e.MissionID);
    const k = kindOf(e.Name);
    m.list.push({
      id: e.MissionID, name: e.LocalisedName || e.Name || '', raw: e.Name || '',
      kind: k.kind, group: k.group, icon: k.icon, label: k.label,
      faction: e.Faction || null, reward: Number(e.Reward) || 0, expiry: e.Expiry || null, wing: !!e.Wing,
      system: e.DestinationSystem || null, station: e.DestinationStation || null,
      count: Number(e.Count) || Number(e.PassengerCount) || Number(e.KillCount) || 0,
      commodity: e.Commodity_Localised || null, target: e.TargetFaction || e.Target_Localised || e.Target || null,
      money: Number(e.Reward) > 0, rep: given(e.Reputation), inf: given(e.Influence), mat: false,
      at: e.timestamp || null, done: false,
    });
  },
  MissionRedirected(m, e) {
    const x = m.list.find((y) => y.id === e.MissionID);
    if (!x) return;
    x.done = true;
    if (e.NewDestinationSystem) x.system = e.NewDestinationSystem;
    if (e.NewDestinationStation !== undefined) x.station = e.NewDestinationStation || null;
  },
  MissionCompleted(m, e) { drop(m, e.MissionID); },
  MissionAbandoned(m, e) { drop(m, e.MissionID); },
  MissionFailed(m, e) { drop(m, e.MissionID); },
  Missions(m, e) {
    if (!Array.isArray(e.Active)) return;
    const ids = new Set(e.Active.map((x) => x.MissionID));
    m.list = m.list.filter((x) => ids.has(x.id));
  },
};

function apply(state, e) {
  const h = H[e.event];
  if (!h) return;
  if (!state.missions) state.missions = create();
  h(state.missions, e);
}

/** Misiones vigentes con su progreso (las de masacre cogen las bajas de combat.js). */
function view(state, nowMs) {
  const now = nowMs || Date.now();
  const M = state.missions || create();
  const mass = {};
  for (const x of (state.combat && state.combat.massacre) || []) mass[x.id] = x;
  const list = M.list
    .filter((x) => !x.expiry || Date.parse(x.expiry) > now)
    .map((x) => {
      const c = mass[x.id];
      return { ...x, kills: c ? c.kills : null, need: c ? c.need : null, done: x.done || !!(c && c.done) };
    });
  return { list, total: list.reduce((a, x) => a + x.reward, 0) };
}

/** Alerta de cabecera: misiones a las que les queda menos de una hora. */
const SOON_MS = 60 * 60 * 1000;
function soon(state, nowMs) {
  const now = nowMs || Date.now();
  return ((state.missions || create()).list || [])
    .filter((x) => x.expiry && Date.parse(x.expiry) > now && Date.parse(x.expiry) - now < SOON_MS)
    .map((x) => ({ ...x, leftMs: Date.parse(x.expiry) - now }))
    .sort((a, b) => a.leftMs - b.leftMs);
}

module.exports = { create, apply, view, soon, kindOf, EVENTS: Object.keys(H) };
