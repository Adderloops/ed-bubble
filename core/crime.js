'use strict';

/**
 * Crimen (parche 4.5 «Law & Disorder»): deuda por jurisdicción, línea de sucesos,
 * carga robada, ventas ilegales y estaciones con Record Cleaner que has visto.
 *
 * Cómo se reconstruye la deuda (verificado con las pantallas del juego, ver
 * analisis/CRIMEN-4.5-RESUMEN-FINAL.md):
 *  - CommitCrime suma a cada jurisdicción (Faction / Power): confirmado si Confirmed, si no pendiente.
 *  - CrimeConfirm pasa lo pendiente a confirmado.
 *  - Lo pendiente caduca si te vas del sistema sin que te escaneen (se borra en FSDJump).
 *  - CrimeBountyPayoff borra las jurisdicciones pagadas (MaxTierPaidOff 5 = Record Cleaner: todo).
 *  - Resurrect borra las deudas de facción; las de Poder se conservan.
 */

const SINCE = Date.parse('2026-12-09T00:00:00Z'); // antes de 4.5 el sistema de crimen era otro
const MAX_EVENTS = 40;

const CRIME_ES = {
  dockingminortresspass: 'Entrada ilegal en el hangar', dockingmajortresspass: 'Entrada ilegal grave en el hangar', dockingmajorblockingairlock: 'Bloqueo de esclusa',
  dockingminorblockingairlock: 'Bloqueo de esclusa', dockingmajorblockinglandingpad: 'Bloqueo de plataforma', dockingminorblockinglandingpad: 'Bloqueo de plataforma',
  assault: 'Asalto', murder: 'Asesinato', piracy: 'Piratería', dumpingdangerous: 'Vertido peligroso', dumpingnearstation: 'Vertido cerca de la estación',
  firearea: 'Disparar en zona prohibida', fireinnofirezone: 'Disparar en zona prohibida', interdiction: 'Interdicción ilegal', illegalcargo: 'Carga ilegal',
  recklessweaponsdischarge: 'Disparo imprudente', passengerwanted: 'Pasajero buscado', shuttledestroyed: 'Lanzadera destruida', collidedatspeedinnofirezone: 'Colisión a velocidad',
  onfoot_trespass: 'Allanamiento', onfoot_murder: 'Asesinato a pie', onfoot_assault: 'Asalto a pie', onfoot_theft: 'Robo', onfoot_datatransfer: 'Robo de datos',
  onfoot_damagetoproperty: 'Daños a la propiedad', onfoot_identitytheft: 'Robo de identidad', onfoot_recklessendangerment: 'Imprudencia temeraria',
};
const crimeEs = (t) => CRIME_ES[String(t || '').toLowerCase()] || String(t || 'Delito').replace(/([a-z])([A-Z])/g, '$1 $2');
const TYPE_ES = { Faction: 'Facción', Power: 'Poder', PilotsFederation: 'Pilots\' Federation' };

function create() {
  return {
    juris: {},       // 'Faction|Nombre' -> { type, name, bounty, fine, pBounty, pFine, tier, at }
    events: [],      // { at, kind, text }
    cleaners: {},    // 'estación|sistema' -> { station, system, type, at } (estaciones con UnderworldContact que has visitado)
    illegal: {},     // mercancías marcadas «ilegal en otros sitios» en algún mercado (Market.json)
    lastIllegalSale: null,
    lastScan: null,
    debtElsewhere: false, // Status.json Flags2 bit 21
  };
}

const ok = (e) => { const t = Date.parse(e && e.timestamp || ''); return !t || t >= SINCE; };
const keyOf = (type, name) => `${type || 'Faction'}|${name || '?'}`;
function jur(c, type, name, at) {
  const k = keyOf(type, name);
  return c.juris[k] || (c.juris[k] = { type: type || 'Faction', name: name || '?', bounty: 0, fine: 0, pBounty: 0, pFine: 0, tier: null, at: at || null });
}
function line(c, e, kind, text) {
  c.events.unshift({ at: e.timestamp || null, kind, text });
  if (c.events.length > MAX_EVENTS) c.events.length = MAX_EVENTS;
}
const nf = (n) => Number(n || 0).toLocaleString('es-ES');
const cleanup = (c) => { for (const [k, j] of Object.entries(c.juris)) if (!(j.bounty || j.fine || j.pBounty || j.pFine)) delete c.juris[k]; };

/** Jurisdicciones de un evento (4.5: Jurisdictions[]; antes: Faction suelta). */
function jurisdictions(e) {
  if (Array.isArray(e.Jurisdictions)) return e.Jurisdictions;
  if (e.Faction) return [{ Type: 'Faction', Name: e.Faction, Bounty: e.Bounty, Fine: e.Fine, Confirmed: true }];
  return [];
}

const H = {
  CommitCrime(c, e) {
    const js = jurisdictions(e);
    let tot = 0; let pend = false;
    for (const x of js) {
      const j = jur(c, x.Type, x.Name, e.timestamp);
      const b = Number(x.Bounty) || 0; const f = Number(x.Fine) || 0;
      tot += b + f;
      if (x.Confirmed === false) { j.pBounty += b; j.pFine += f; pend = true; } else { j.bounty += b; j.fine += f; }
      j.at = e.timestamp || j.at;
    }
    const victim = e.Victim_Localised || e.Victim;
    line(c, e, 'crimen', `${crimeEs(e.CrimeType)}${victim ? ` · víctima: ${victim}` : ''}${tot ? ` · ${nf(tot)} cr` : ''}${pend ? ' (sin confirmar)' : ''}`);
  },
  CrimeConfirm(c, e) {
    const parts = [];
    for (const x of jurisdictions(e)) {
      const j = jur(c, x.Type, x.Name, e.timestamp);
      const b = Number(x.ConfirmedBounty) || 0; const f = Number(x.ConfirmedFine) || 0;
      j.bounty += b; j.fine += f;
      j.pBounty = Math.max(0, j.pBounty - b); j.pFine = Math.max(0, j.pFine - f);
      j.at = e.timestamp || j.at;
      if (b + f) parts.push(`${x.Name} ${nf(b + f)} cr`);
    }
    line(c, e, 'confirmado', `Confirmado${parts.length ? ` · ${parts.join(' · ')}` : ''}`);
  },
  CrimeBountyPayoff(c, e) {
    const js = jurisdictions(e);
    let tot = 0; let tier = 0;
    for (const x of js) { tot += (Number(x.Bounty) || 0) + (Number(x.Fine) || 0); tier = Math.max(tier, Number(x.CrimeTier) || 0); delete c.juris[keyOf(x.Type, x.Name)]; }
    const cleaner = Number(e.MaxTierPaidOff) >= 5;
    if (cleaner) c.juris = {};
    line(c, e, 'pago', `${cleaner ? 'Record Cleaner' : 'Pagado'}${tier ? ` · Tier ${tier}` : ''}${tot ? ` · ${nf(tot)} cr` : ''}${e.WasGlobalPayoff ? ' · pago global' : ''}`);
  },
  Resurrect(c, e) {
    for (const [k, j] of Object.entries(c.juris)) if (j.type === 'Faction') delete c.juris[k];
    line(c, e, 'prision', 'Reapareces · deudas de facción borradas (las de Poder siguen)');
  },
  Died(c, e) {
    const k = e.KillerName_Localised || e.KillerName || (Array.isArray(e.Killers) && e.Killers[0] && e.Killers[0].Name) || '';
    line(c, e, 'muerte', `Nave destruida${k ? ` por ${k}` : ''}`);
  },
  FSDJump(c) { for (const j of Object.values(c.juris)) { j.pBounty = 0; j.pFine = 0; } cleanup(c); },
  Location(c, e) { if (/prison/i.test(String(e.StationGovernment || ''))) line(c, e, 'prision', `En prisión: ${e.StationName || 'megabarco'}`); },
  Docked(c, e) {
    const sv = Array.isArray(e.StationServices) ? e.StationServices.map((x) => String(x).toLowerCase()) : [];
    const k = `${e.StationName}|${e.StarSystem}`.toLowerCase();
    if (sv.includes('underworldcontact')) c.cleaners[k] = { station: e.StationName, system: e.StarSystem, type: e.StationType || null, at: e.timestamp || null };
    else delete c.cleaners[k];
    if (/prison/i.test(String(e.StationGovernment || ''))) line(c, e, 'prision', `En prisión: ${e.StationName || 'megabarco'}`);
  },
  Scanned(c, e) {
    if (e.ScanType !== 'Cargo' && e.ScanType !== 'Crime') return;
    c.lastScan = e.timestamp || null;
    line(c, e, 'escaneo', e.ScanType === 'Cargo' ? 'Te escanean la carga' : 'Te escanean el registro criminal');
  },
  ReceiveText(c, e) {
    const m = String(e.Message || '');
    if (!/^\$(Police_|DockingTresspass)/i.test(m)) return;
    line(c, e, 'policia', e.Message_Localised || m.replace(/^\$|;$/g, ''));
  },
  MarketSell(c, e) {
    if (!e.IllegalGoods && !e.BlackMarket && !e.StolenGoods) return;
    const name = e.Type_Localised || e.Type;
    c.lastIllegalSale = { at: e.timestamp || null, name, count: e.Count || 0, black: !!e.BlackMarket, total: e.TotalSale || 0 };
    line(c, e, 'venta', `${e.BlackMarket ? 'Mercado negro' : 'Venta ilegal'} · ${nf(e.Count)} t ${name}${e.TotalSale ? ` · ${nf(e.TotalSale)} cr` : ''}`);
  },
  CollectCargo(c, e) { if (e.Stolen) line(c, e, 'robada', `Recoges carga robada: ${e.Type_Localised || e.Type}`); },
};

/** Aplica un evento del Journal al crimen. */
function apply(state, e) {
  const h = H[e.event];
  if (!h || !ok(e)) return false;
  if (!state.crime) state.crime = create();
  h(state.crime, e);
  return true;
}

/** Tras el historial: lo pendiente de otras sesiones ya caducó. */
function afterHistory(state) {
  const c = state.crime || (state.crime = create());
  for (const j of Object.values(c.juris)) { j.pBounty = 0; j.pFine = 0; }
  cleanup(c);
}

/** Market.json: recuerda qué mercancías son ilegales en otros sitios. */
function applyMarket(state, raw) {
  if (!raw || !Array.isArray(raw.Items)) return;
  const c = state.crime || (state.crime = create());
  for (const i of raw.Items) if (i.IllegalElsewhere || i.Illegal) c.illegal[String(i.Name || '').toLowerCase().replace(/^\$/, '').replace(/_name;?$/, '').replace(/[^a-z0-9]/g, '')] = true;
}

/** Status.json: Flags2 bit 21 = deuda en una jurisdicción donde no estás. */
function applyStatus(state, raw) {
  const c = state.crime || (state.crime = create());
  c.debtElsewhere = !!(Number(raw && raw.Flags2) & 2097152);
}

/** Tier estimado de una jurisdicción por su deuda confirmada (aprox.: el diario solo da el Tier al pagar). */
function tierOf(j) {
  const t = j.bounty + j.fine;
  if (!t) return 0;
  if (t >= 500000) return 3;
  return j.bounty > 0 ? 2 : 1;
}

/** Datos para la pantalla. */
function view(state) {
  const c = state.crime || create();
  const juris = Object.values(c.juris).map((j) => ({ ...j, typeEs: TYPE_ES[j.type] || j.type, tier: tierOf(j), pending: j.pBounty + j.pFine, total: j.bounty + j.fine }))
    .sort((a, b) => b.total - a.total || b.pending - a.pending);
  const inv = (state.cargo && state.cargo.inventory) || [];
  const cargo = inv.filter((i) => i.stolen || c.illegal[i.key]).map((i) => ({ name: i.name, count: i.count, stolen: i.stolen || 0, illegal: !!c.illegal[i.key] }));
  const sv = (state.station && state.location.docked && state.station.services) || null;
  return {
    juris,
    total: juris.reduce((a, j) => a + j.total, 0),
    pending: juris.reduce((a, j) => a + j.pending, 0),
    events: c.events,
    cargo,
    cargoTons: cargo.reduce((a, i) => a + i.count, 0),
    lastIllegalSale: c.lastIllegalSale,
    lastScan: c.lastScan,
    debtElsewhere: c.debtElsewhere,
    cleaners: Object.values(c.cleaners),
    here: sv ? { station: state.station.name, admin: sv.includes('contacts'), cleaner: sv.includes('underworldcontact'), black: sv.includes('blackmarket') } : null,
  };
}

module.exports = { create, apply, afterHistory, applyMarket, applyStatus, view, tierOf, crimeEs, EVENTS: Object.keys(H) };
