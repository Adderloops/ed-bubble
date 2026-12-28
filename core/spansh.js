'use strict';

/**
 * ED BUBBLE · consultas a Spansh (https://spansh.co.uk).
 *  - suggest(q): nombres de sistemas mientras se escribe.
 *  - system(name, reference): ficha completa de un sistema (estaciones,
 *    facciones, Powerplay, cuerpos) y su distancia al sistema de referencia.
 * Los resultados se guardan en memoria unos minutos para no repetir consultas.
 */

const UA = 'ED-BUBBLE (https://github.com/Adderloops/ed-bubble)';
const TIMEOUT = 15000;
const TTL = 10 * 60 * 1000;
const MAX_CACHE = 300;
const cache = new Map();
const knownId = new Map(); // nombre de sistema (minúsculas) → id64 visto en las sugerencias: permite pedir el volcado a la vez que la ficha
const KNOWN_MAX = 500;
let fetchImpl = (...a) => fetch(...a);
/** En Electron se usa net.fetch (red de Chromium, respeta el proxy del sistema). */
function setFetch(fn) { fetchImpl = fn; }

/**
 * opts.timeout: ms de espera (por defecto 15 s). opts.retry: reintentos si la red falla, se agota el tiempo o Spansh responde 5xx
 * (solo para consultas que se pueden repetir sin efecto: una conexión colgada se corta pronto y se prueba otra vez en vez de esperar 15 s).
 */
async function getJson(url, opts = {}) {
  const { timeout = TIMEOUT, retry = 0, ...rest } = opts;
  for (let left = retry; ; left--) {
    try {
      const res = await fetchImpl(url, { ...rest, headers: { 'User-Agent': UA, Accept: 'application/json', ...(rest.headers || {}) }, signal: AbortSignal.timeout(timeout) });
      if (!res.ok) { const e = new Error(`Spansh respondió ${res.status}`); e.status = res.status; throw e; }
      return await res.json();
    } catch (e) {
      if (left <= 0 || (e.status && e.status < 500)) throw e;
    }
  }
}

/** Espera entre consultas del resultado de un trabajo: rápido al principio (las rutas cortas salen en menos de 1 s) y más espaciado después. */
const POLL_MS = [400, 600, 900, 1200, 1500];
const pollWait = (i) => new Promise((r) => setTimeout(r, POLL_MS[Math.min(i, POLL_MS.length - 1)]));

function cached(key, fn) {
  const c = cache.get(key);
  if (c && Date.now() - c.at < TTL) return c.p;
  const p = fn().catch((e) => { cache.delete(key); throw e; });
  // el Map no crece sin límite: primero se purgan las caducadas y, si aún sobra, se borra la más antigua (orden de inserción)
  if (cache.size >= MAX_CACHE) {
    const now = Date.now();
    for (const [k, v] of cache) if (now - v.at >= TTL) cache.delete(k);
    while (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
  }
  cache.delete(key); // si había una caducada, la nueva pasa al final
  cache.set(key, { at: Date.now(), p });
  return p;
}

/** Sugerencias de nombres (máx. 8) con coordenadas. */
function suggest(q) {
  const query = String(q || '').trim();
  if (query.length < 3) return Promise.resolve([]);
  return cached(`s:${query.toLowerCase()}`, async () => {
    const d = await getJson(`https://spansh.co.uk/api/systems/field_values/system_names?q=${encodeURIComponent(query)}`, { timeout: 8000, retry: 1 });
    const list = d.min_max || (d.values || []).map((name) => ({ name }));
    const out = list.slice(0, 8).map((x) => ({ name: x.name, id64: x.id64 ?? null, pos: x.x != null ? [x.x, x.y, x.z] : null }));
    for (const x of out) if (x.id64 != null) { if (knownId.size >= KNOWN_MAX) knownId.delete(knownId.keys().next().value); knownId.set(x.name.toLowerCase(), x.id64); }
    return out;
  });
}

// Tipo de estación de Spansh -> icono, nombre y si es de superficie.
const STATION_KIND = [
  [/^stronghold carrier$/i, 'carrier', 'Portanaves bastión', false], // Powerplay (Spansh los marca como Planetary Outpost)
  [/coriolis/i, 'coriolis', 'Coriolis', false],
  [/orbis/i, 'orbis', 'Orbis', false],
  [/ocellus|bernal/i, 'ocellus', 'Ocellus', false],
  [/dodec/i, 'dodec', 'Dodec', false],
  [/asteroid/i, 'asteroid', 'Base en asteroide', false],
  [/space construction/i, 'outpost', 'Construcción orbital', false],
  [/planetary construction/i, 'surface_outpost', 'Construcción en superficie', true],
  [/^construction depot$/i, 'outpost', 'Construcción', false], // sin tipo en Spansh pero con «Construction Services»
  [/mega ?ship/i, 'megaship', 'Meganave', false],
  [/carrier/i, 'carrier', 'Fleet carrier', false],
  [/planetary port/i, 'surface_port', 'Puerto planetario', true],
  [/planetary outpost/i, 'surface_outpost', 'Puesto planetario', true],
  [/settlement/i, 'settlement', 'Asentamiento', true],
  [/outpost/i, 'outpost', 'Puesto orbital', false],
];

/**
 * Spansh tarda en cambiar el tipo de una construcción terminada: sigue como «… Construction Depot» aunque ya
 * tenga su nombre final. Una construcción en curso se llama «Orbital/Planetary Construction Site: …» y ofrece
 * «Construction Services»; si no tiene ninguna de las dos cosas, ya está terminada.
 */
function finishedDepot(type, name, services) {
  if (!/construction depot/i.test(String(type || '')) || !Array.isArray(services)) return false;
  if (/construction site|sitio de construcci|chantier|baustelle|cantiere/i.test(String(name || ''))) return false;
  // en la ficha del sistema son textos; en las búsquedas de estaciones, { name }
  return !services.some((x) => /construction services/i.test(String(x && typeof x === 'object' ? x.name : x)));
}

const SITE_PREFIX = /^[^:]{4,48}?(?:construct|constru[cç]|sitio|obra|chantier|baustelle|cantiere)[^:]{0,30}:\s*/i;
const COLONY_SHIP = /colon[iy][sz]ation ship|colonisationship/i;
const svcName = (x) => String(x && typeof x === 'object' ? x.name : x);
const hasCS = (services) => Array.isArray(services) && services.some((x) => /construction services/i.test(svcName(x)));
const STALE_MS = 45 * 86400000; // una obra en curso se actualiza a menudo (los que llevan carga atracan y envían el mercado)
/** Sigue en obras: el juego llama «… Construction Site: X» a toda construcción hasta que se termina (y la nave de colonización). */
const inProgress = (name) => SITE_PREFIX.test(String(name || '')) || COLONY_SHIP.test(String(name || ''));
const finalName = (n) => String(n || '').replace(SITE_PREFIX, '').replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * Limpia la lista de estaciones de Spansh, que nunca borra las construcciones terminadas ni les cambia el tipo:
 *  - obra «… Construction Site: X» cuando en el sistema ya está la estación X: se quita (es un fantasma);
 *  - lo que lleva el prefijo sigue en obras aunque lleve meses sin datos (obra parada o abandonada): se marca `_quiet`;
 *  - sin prefijo pero con tipo «… Construction Depot» o «Construction Services»: ya tiene su nombre final, está
 *    terminada (`_done`); Spansh solo conserva los datos de cuando era obra;
 *  - en un cuerpo del volcado con latitud y longitud: es de superficie (`_surface`, `_body`).
 * `meta`: { nombre: { t, body, lat } } del volcado del sistema (o { nombre: ms }, el formato antiguo), si se tiene.
 */
function cleanStations(raw, meta) {
  const M = {};
  for (const [k, v] of Object.entries(meta || {})) M[k] = typeof v === 'number' ? { t: v } : (v || {});
  const built = new Set(raw.filter((st) => !inProgress(st.name)).map((st) => finalName(st.name)));
  const ref = Math.max(0, ...Object.values(M).map((m) => m.t).filter(Number.isFinite));
  const out = [];
  for (const st0 of raw) {
    const st = { ...st0 };
    const m = M[st.name] || {};
    const site = inProgress(st.name);
    if (site && SITE_PREFIX.test(String(st.name || '')) && built.has(finalName(st.name))) continue; // ya terminada: Spansh tiene las dos
    if (m.body) st._body = m.body;
    if (m.lat != null) st._surface = true;
    if (Number.isFinite(m.t)) st._t = m.t;
    if (site) {
      if (!st.type && hasCS(st.services)) st.type = st._surface || /^planetary/i.test(String(st.name)) ? 'Planetary Construction Depot' : 'Construction Depot';
      if (st._t && ref && ref - st._t > STALE_MS) st._quiet = st._t;
    } else if (/construction depot/i.test(String(st.type || '')) || hasCS(st.services)) st._done = true;
    out.push(st);
  }
  return out;
}

/**
 * opt: { done, surface } de cleanStations. Lo terminado sin tipo conocido se da por asentamiento si está en
 * superficie (es lo que más se construye) o por estación orbital; `guess` dice que el tipo está sin confirmar.
 */
function stationKind(type, name, services, opt) {
  const o = opt && typeof opt === 'object' ? opt : {};
  if (/^stronghold carrier$/i.test(String(name || ''))) type = 'Stronghold Carrier';
  if (o.done || finishedDepot(type, name, services)) {
    return o.surface || /planetary/i.test(String(type))
      ? { icon: 'settlement', label: 'Asentamiento', surface: true, finished: true, guess: true }
      : { icon: 'outpost', label: 'Estación orbital', surface: false, finished: true, guess: true };
  }
  if (!type && o.surface) return { icon: 'settlement', label: 'Asentamiento', surface: true, guess: true };
  const k = STATION_KIND.find(([re]) => re.test(String(type || '')));
  return k ? { icon: k[1], label: k[2], surface: k[3] } : { icon: null, label: type || 'Desconocido', surface: false };
}

/** Tamaño de plataforma más grande. Una obra sin datos de plataformas tiene L; de lo terminado sin confirmar no se sabe. */
function padSize(st) {
  if (st._done) return null; // las plataformas que guarda Spansh son las de la obra, no las de lo construido
  if (st.has_large_pad || st.large_pads > 0) return 'L';
  if (st.medium_pads > 0) return 'M';
  if (st.small_pads > 0) return 'S';
  if (/construction/i.test(st.type || '') && !st._done && !finishedDepot(st.type, st.name, st.services)) return 'L';
  return null;
}

/** Tipo de estación del Journal (Docked, Location) -> el texto de Spansh que entiende STATION_KIND. */
const JOURNAL_TYPE = {
  coriolis: 'Coriolis Starport', orbis: 'Orbis Starport', ocellus: 'Ocellus Starport', bernal: 'Ocellus Starport', dodec: 'Dodec Starport',
  asteroidbase: 'Asteroid base', outpost: 'Outpost', craterport: 'Planetary Port', surfacestation: 'Planetary Port', crateroutpost: 'Planetary Outpost',
  onfootsettlement: 'Settlement', megaship: 'Mega ship', fleetcarrier: 'Drake-Class Carrier',
  spaceconstructiondepot: 'Space Construction Depot', planetaryconstructiondepot: 'Planetary Construction Depot',
};
const journalType = (t) => (t ? JOURNAL_TYPE[String(t).toLowerCase().replace(/[^a-z]/g, '')] || null : null);

/**
 * Corrige las estaciones de Spansh con lo visto en el juego (tu diario o EDDN), que manda si es más reciente:
 * facts: [{ name (sin prefijo), site (con prefijo de obra), type (del Journal), surface, body, pads {S,M,L}, dist, t }].
 * Lo que el juego ha visto y Spansh no tiene se añade. Devuelve una lista nueva; no toca la de entrada.
 */
function applyFacts(stations, facts) {
  const list = (stations || []).map((st) => ({ ...st }));
  for (const f of facts || []) {
    if (!f || !f.name) continue;
    const key = finalName(f.name);
    let st = list.find((x) => finalName(x.name) === key);
    if (st && st.updated && f.t && st.updated > f.t) continue; // Spansh es más nuevo
    if (!st) {
      if (!f.type && !f.surface && f.site == null) continue;
      st = { name: f.name, type: null, distance: f.dist ?? null, faction: null, services: { market: false, shipyard: false, outfitting: false, refuel: false, repair: false }, carrier: false, bastion: false, pad: null, added: true };
      list.push(st);
    }
    const spType = journalType(f.type);
    const site = f.site != null ? f.site : spType ? /construction depot/i.test(spType) : inProgress(st.name);
    const surface = !!(f.surface || st.surface || (spType && /planetary|settlement/i.test(spType)));
    let k;
    if (site) k = stationKind(spType || (surface ? 'Planetary Construction Depot' : 'Space Construction Depot'), f.name);
    else if (spType && !/construction depot/i.test(spType)) k = stationKind(spType, f.name);
    else k = stationKind(null, f.name, null, { done: true, surface });
    const name = site ? (inProgress(st.name) ? st.name : `${surface ? 'Planetary' : 'Orbital'} Construction Site: ${f.name}`) : f.name;
    Object.assign(st, { ...k, name, type: k.finished ? null : spType || (site ? st.type : null), staleSince: site ? st.staleSince || null : null, guess: !!k.guess, live: f.t || true });
    st.carrier = k.icon === 'carrier';
    if (f.body) st.body = f.body;
    if (f.pads) st.pad = f.pads.L > 0 ? 'L' : f.pads.M > 0 ? 'M' : f.pads.S > 0 ? 'S' : st.pad;
    else if (!site && st.pad === 'L' && !spType && st.guess) st.pad = null;
    if (st.distance == null && f.dist != null) st.distance = f.dist;
  }
  return list.sort((a, b) => (a.distance ?? 1e12) - (b.distance ?? 1e12));
}

function normalise(r, times) {
  const main = (r.bodies || []).find((b) => b.is_main_star) || null;
  const starClass = main && main.subtype ? String(main.subtype).split(' ')[0] : null;
  const services = (st) => {
    const sv = Array.isArray(st.services) ? st.services : [];
    return { market: !!st.has_market, shipyard: !!st.has_shipyard, outfitting: !!st.has_outfitting, refuel: sv.includes('Refuel'), repair: sv.includes('Repair') };
  };
  const stations = cleanStations(r.stations || [], times)
    .filter((st) => st.type || st.has_market || st._surface) // sin tipo ni mercado ni cuerpo: datos incompletos
    .map((st) => { const k = stationKind(st.type, st.name, st.services, { done: st._done, surface: st._surface }); return { name: st.name, type: k.finished ? null : st.type || null, staleSince: st._quiet ? new Date(st._quiet).toISOString().slice(0, 10) : null, body: st._body || null, updated: st._t || null, ...k, carrier: k.icon === 'carrier', bastion: /bastión/.test(k.label), pad: k.label === 'Portanaves bastión' ? 'L' : padSize(st), distance: st.distance_to_arrival ?? null, faction: st.controlling_minor_faction || null, services: services(st) }; })
    .sort((a, b) => (a.distance ?? 1e12) - (b.distance ?? 1e12));
  const factions = (r.minor_faction_presences || [])
    .map((f) => ({ name: f.name, influence: f.influence ?? null, state: f.state || null, government: f.government || null, allegiance: f.allegiance || null, controlling: f.name === r.controlling_minor_faction }))
    .sort((a, b) => (b.influence || 0) - (a.influence || 0));
  const bodies = (r.bodies || []).map((b) => ({ name: b.name, type: b.type, subtype: b.subtype || null, distance: b.distance_to_arrival ?? null, mainStar: !!b.is_main_star }))
    .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
  const conflict = Array.isArray(r.power_conflict_progress) ? r.power_conflict_progress.map((p) => ({ power: p.power, progress: p.progress })) : [];
  return {
    name: r.name, id64: r.id64 ?? null, pos: r.x != null ? [r.x, r.y, r.z] : null,
    distance: r.distance ?? null,
    starClass, starSubtype: main ? main.subtype : null,
    population: r.population ?? null, security: r.security || null, allegiance: r.allegiance || null, government: r.government || null,
    economy: r.primary_economy || null, secondEconomy: r.secondary_economy || null,
    controllingFaction: r.controlling_minor_faction || null, factionState: r.controlling_minor_faction_state || null,
    powers: Array.isArray(r.power) ? r.power : (r.power ? [r.power] : []), powerState: r.power_state || null, conflict,
    bodyCount: r.body_count ?? (r.bodies || []).length,
    stations, factions, bodies,
    needsPermit: !!r.needs_permit,
    updatedAt: r.updated_at || null,
  };
}

/** Ficha de un sistema por su nombre exacto. Devuelve null si Spansh no lo conoce. */
function system(name, reference) {
  const n = String(name || '').trim();
  if (!n) return Promise.resolve(null);
  return cached(`y:${n.toLowerCase()}|${reference || ''}`, async () => {
    const body = { filters: { name: { value: n } }, size: 1, page: 0 };
    if (reference) body.reference_system = reference;
    // si ya se conoce su id64 (salió en las sugerencias), el volcado se pide a la vez que la ficha en vez de después: es la espera más larga de un sistema con obras
    const early = knownId.get(n.toLowerCase());
    const earlyDump = early != null ? dump(early).catch(() => null) : null;
    const d = await getJson('https://spansh.co.uk/api/systems/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), timeout: 10000, retry: 1 });
    const hit = (d.results || [])[0];
    if (!hit || String(hit.name).toLowerCase() !== n.toLowerCase()) return null;
    // con obras o fichas sin tipo: el volcado trae la fecha de cada estación y en qué cuerpo está (la búsqueda no)
    let times = null;
    const obras = (hit.stations || []).some((st) => !st.type || /construction depot/i.test(String(st.type || '')) || inProgress(st.name) || hasCS(st.services));
    if (obras && hit.id64 != null) {
      try {
        const d = await Promise.race([hit.id64 === early && earlyDump ? earlyDump : dump(hit.id64), new Promise((r) => setTimeout(() => r(null), 8000))]);
        if (d) {
          times = {};
          const put = (st, b) => {
            if (!st || !st.name) return;
            const t = Date.parse(st.updateTime || (st.market && st.market.updateTime) || '');
            const m = times[st.name] || (times[st.name] = {});
            if (Number.isFinite(t)) m.t = Math.max(m.t || 0, t);
            if (b) { m.body = b.name; if (st.latitude != null) { m.lat = st.latitude; m.lon = st.longitude; } }
          };
          for (const st of d.stations || []) put(st, null);
          for (const b of d.bodies || []) for (const st of b.stations || []) put(st, b);
        }
      } catch (e) { times = null; }
    }
    return normalise(hit, times);
  });
}

/**
 * Estaciones que venden un material (o todos los de una lista, como en Inara), de la más cercana a la más lejana.
 * commodity: un nombre en inglés; commodities: varios (hasta 5; la estación tiene que vender todos).
 * minSupply: stock mínimo de cada uno; largePad: solo con plataforma L.
 * Cada estación trae items: [{ name, supply, price }] en el orden pedido (y supply/price del primero).
 */
function markets({ commodity, commodities, reference, minSupply = 1, largePad = false, want }) {
  const names = [...new Set((Array.isArray(commodities) && commodities.length ? commodities : [commodity]).map((x) => String(x || '').trim()).filter(Boolean))].slice(0, 5);
  if (!names.length || !reference) return Promise.resolve([]);
  const min = Math.max(1, Math.round(minSupply));
  const low = names.map((n) => n.toLowerCase());
  const wantLow = new Set((Array.isArray(want) ? want : []).map((x) => String(x || '').trim().toLowerCase()).filter(Boolean));
  return cached(`m:${low.join('+')}|${reference}|${min}|${largePad}`, async () => {
    const filters = { market: names.map((n) => ({ name: n, supply: { value: [String(min), '1000000000'], comparison: '<=>' } })) };
    if (largePad) filters.has_large_pad = { value: true };
    const d = await getJson('https://spansh.co.uk/api/stations/search', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filters, sort: [{ distance: { direction: 'asc' } }], reference_system: reference, size: names.length > 1 ? 100 : 40, page: 0 }),
    });
    return (d.results || []).map((r) => {
      const items = names.map((n, i) => {
        const m = (r.market || []).find((x) => String(x.commodity).toLowerCase() === low[i]) || {};
        return { name: n, supply: m.supply ?? null, price: m.buy_price ?? null };
      });
      const kind = stationKind(r.type, r.name, r.services);
      return {
        station: r.name, system: r.system_name, type: r.type || null, ...kind,
        carrier: /carrier/i.test(r.type || ''), planetary: !!r.is_planetary || kind.surface,
        distance: r.distance ?? null, ls: r.distance_to_arrival ?? null, pad: padSize(r),
        supply: items[0].supply, price: items[0].price, items, updatedAt: r.market_updated_at || r.updated_at || null,
        _market: (r.market || []).filter((x) => x.supply > 0).map((x) => ({ n: String(x.commodity).toLowerCase(), s: x.supply, p: x.buy_price ?? null })),
      };
    // con varias mercancías, solo las estaciones que tienen todas con el stock pedido (por si Spansh devolviera alguna que no)
    }).filter((x) => names.length < 2 || x.items.every((i) => i.supply != null && i.supply >= min));
  }).then((list) => list.map(({ _market, ...st }) => ({ ...st,
    // otros materiales que esa estación también vende (solo los pedidos en `want`), con stock y precio
    others: wantLow.size ? (_market || []).filter((x) => wantLow.has(x.n) && !low.includes(x.n)).map((x) => ({ name: x.n, supply: x.s, price: x.p })) : [] })));
}

/**
 * Datos de un cuerpo por su id64 (gravedad en g, radio en km, si se puede aterrizar).
 * El id64 de un cuerpo es SystemAddress + (BodyID << 55).
 */
function bodyId64(systemAddress, bodyId) {
  if (systemAddress == null || bodyId == null) return null;
  return (BigInt(systemAddress) + (BigInt(bodyId) << 55n)).toString();
}
/** Volcado completo de un sistema (todos sus cuerpos con sus datos físicos), para predecir exobiología. */
function dump(systemAddress) {
  if (systemAddress == null) return Promise.resolve(null);
  return cached(`d:${systemAddress}`, async () => {
    const d = await getJson(`https://spansh.co.uk/api/dump/${encodeURIComponent(String(systemAddress))}`);
    return (d && d.system) || null;
  });
}
function body(id64) {
  if (!id64) return Promise.resolve(null);
  return cached(`b:${id64}`, async () => {
    const d = await getJson(`https://spansh.co.uk/api/body/${encodeURIComponent(id64)}`);
    const r = d.record || d;
    if (!r || !r.name) return null;
    // especies conocidas con su primera posición (para fijarla como destino)
    const species = [];
    for (const l of r.landmarks || []) {
      if (!l.subtype) continue;
      const x = species.find((y) => y.species === l.subtype);
      const pt = l.latitude != null && l.longitude != null ? { lat: l.latitude, lon: l.longitude } : null;
      if (x) { x.count += 1; if (pt && x.points.length < 40) x.points.push(pt); } else species.push({ species: l.subtype, genus: l.type || null, value: l.value ?? null, count: 1, lat: l.latitude ?? null, lon: l.longitude ?? null, points: pt ? [pt] : [] });
    }
    return {
      name: r.name, gravity: r.gravity ?? null, radius: r.radius ?? null, landable: r.is_landable ?? null,
      subtype: r.subtype || null, atmosphere: r.atmosphere || null, temperature: r.surface_temperature ?? null, volcanism: r.volcanism_type || null,
      signals: (r.signals || []).map((x) => ({ name: x.name, count: x.count || 0 })),
      rings: (r.rings || []).map((g) => ({ name: g.name, type: g.type || null, signals: (g.signals || []).map((x) => ({ name: x.name, count: x.count || 0 })) })),
      species: species.sort((a, b) => (b.value || 0) - (a.value || 0)),
    };
  });
}


/**
 * Estaciones que venden un módulo (por su símbolo del juego), de la más cercana a la más lejana.
 * info: { name, cls, rating, base } de core/builds.moduleInfo. Devuelve el precio de cada
 * estación y el descuento sobre el precio normal (Powerplay, estado de la facción…).
 */
function outfitting({ item, info, reference }) {
  const sym = String(item || '').toLowerCase();
  if (!sym || !info || !reference) return Promise.resolve([]);
  return cached(`o:${sym}|${reference}`, async () => {
    const f = { name: [info.name] };
    if (info.cls != null) f.class = [String(info.cls)];
    if (info.rating) f.rating = [String(info.rating)];
    const d = await getJson('https://spansh.co.uk/api/stations/search', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filters: { modules: [f] }, sort: [{ distance: { direction: 'asc' } }], reference_system: reference, size: 100, page: 0 }),
    });
    const out = [];
    const found = (d.results || []).map((r) => [r, (r.modules || []).find((x) => String(x.ed_symbol || '').toLowerCase() === sym)]).filter(([, m]) => m);
    // precio normal: el de los datos; si no lo hay (blindajes, módulos nuevos), el más repetido
    let base = info.base || null;
    if (!base) {
      const n = {}; for (const [, m] of found) if (m.price) n[m.price] = (n[m.price] || 0) + 1;
      const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
      base = top ? Number(top[0]) : null;
    }
    for (const [r, m] of found) {
      const kind = stationKind(r.type, r.name, r.services);
      const price = m.price ?? null;
      const disc = price && base ? Math.round((1 - price / base) * 100) : null;
      out.push({
        station: r.name, system: r.system_name, type: r.type || null, ...kind,
        carrier: /carrier/i.test(r.type || ''), planetary: !!r.is_planetary || kind.surface,
        distance: r.distance ?? null, ls: r.distance_to_arrival ?? null, pad: padSize(r),
        price, discount: disc != null && disc >= 1 ? disc : 0,
        power: r.system_controlling_power || null, powerState: r.system_power_state || null,
        state: r.state || null, faction: r.controlling_minor_faction || null,
        base, updatedAt: r.outfitting_updated_at || r.updated_at || null,
      });
    }
    return out;
  });
}

/**
 * Dónde vender una mercancía cerca: estaciones con demanda y precio de venta mínimo, de la más cercana a
 * la más lejana (sin portanaves). Con power, solo sistemas de refuerzo de esa potencia (méritos de Powerplay).
 */
function sellSearch({ commodity, reference, minPrice = 1, power = null, largePad = false }) {
  const c = String(commodity || '').trim();
  if (!c || !reference) return Promise.resolve([]);
  const min = Math.max(1, Math.round(minPrice));
  return cached(`s:${c.toLowerCase()}|${reference}|${min}|${power}|${largePad}`, async () => {
    const filters = { market: [{ name: c, sell_price: { value: [String(min), '999999999'], comparison: '<=>' }, demand: { value: ['1', '999999999'], comparison: '<=>' } }] };
    if (largePad) filters.has_large_pad = { value: true };
    if (power) { filters.system_controlling_power = { value: [power] }; filters.system_power_state = { value: ['Exploited', 'Fortified', 'Stronghold'] }; }
    const d = await getJson('https://spansh.co.uk/api/stations/search', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filters, sort: [{ distance: { direction: 'asc' } }], reference_system: reference, size: 40, page: 0 }),
    });
    return (d.results || []).filter((r) => !/carrier/i.test(r.type || '')).map((r) => {
      const m = (r.market || []).find((x) => String(x.commodity).toLowerCase() === c.toLowerCase()) || {};
      const kind = stationKind(r.type, r.name, r.services);
      return { station: r.name, system: r.system_name, ...kind, distance: r.distance ?? null, ls: r.distance_to_arrival ?? null, pad: padSize(r),
        sell: m.sell_price ?? null, demand: m.demand ?? null, power: r.system_controlling_power || null, powerState: r.system_power_state || null,
        updatedAt: r.market_updated_at || r.updated_at || null };
    });
  });
}

/**
 * Ruta de comercio (planificador de Spansh) desde una estación: tramos con qué comprar, dónde venderlo y la ganancia.
 */
async function tradeRoute({ system, station, capital, cargo, range, hops = 4, largePad = false, planetary = true, maxWaitMs = 90000 }) {
  const form = new URLSearchParams({ max_hops: String(hops), max_hop_distance: String(range), starting_capital: String(Math.round(capital)), max_cargo: String(cargo),
    system, station, requires_large_pad: largePad ? '1' : '0', allow_prohibited: '0', allow_planetary: planetary ? '1' : '0', allow_player_owned: '0',
    unique: '0', permit: '0', max_price_age: String(3 * 24 * 3600), max_system_distance: '5000' });
  const start = await getJson('https://spansh.co.uk/api/trade/route', { method: 'POST', body: form.toString(), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  if (start.error) throw new Error(start.error);
  if (!start.job) throw new Error('Spansh no devolvió el trabajo');
  const t0 = Date.now(); let polls = 0;
  for (;;) {
    await pollWait(polls++);
    const d = await getJson(`https://spansh.co.uk/api/results/${encodeURIComponent(start.job)}`);
    if (d.error) throw new Error(d.error);
    if (d.status === 'ok' && d.result) {
      return (d.result || []).map((h) => ({
        from: { system: h.source.system, station: h.source.station, ls: h.source.distance_to_arrival ?? null },
        to: { system: h.destination.system, station: h.destination.station, ls: h.destination.distance_to_arrival ?? null },
        distance: h.distance ?? null, profit: h.total_profit ?? null, cumulative: h.cumulative_profit ?? null,
        goods: (h.commodities || []).map((c) => ({ name: c.name, amount: c.amount, buy: c.source_commodity && c.source_commodity.buy_price, sell: c.destination_commodity && c.destination_commodity.sell_price, profit: c.total_profit })),
      }));
    }
    if (Date.now() - t0 > maxWaitMs) throw new Error('Spansh tarda demasiado en calcular la ruta');
  }
}

/** Valor base de una especie biológica («Stratum Tectonicas»): lo da cualquier cuerpo de Spansh donde se haya visto. */
function speciesValue(name) {
  const n = String(name || '').trim();
  if (!n) return Promise.resolve(null);
  return cached(`v:${n.toLowerCase()}`, async () => {
    const d = await getJson('https://spansh.co.uk/api/bodies/search', { method: 'POST', body: JSON.stringify({ filters: { landmark_subtype: { value: [n] } }, size: 1, page: 0 }), headers: { 'Content-Type': 'application/json' } });
    for (const r of d.results || []) for (const l of r.landmarks || []) if (String(l.subtype).toLowerCase() === n.toLowerCase() && l.value) return l.value;
    return null;
  });
}

const sysName = (x, fallback) => (x && typeof x === 'object' ? x.name : x) || fallback;
/** Espera el resultado de un trabajo de Spansh (se lanza y se consulta /api/results/ID). */
async function waitJob(job, maxWaitMs) {
  const t0 = Date.now(); let polls = 0;
  for (;;) {
    await pollWait(polls++);
    const d = await getJson(`https://spansh.co.uk/api/results/${encodeURIComponent(job)}`);
    if (d.error) throw new Error(d.error);
    if (d.status === 'ok' && d.result) return d;
    if (Date.now() - t0 > maxWaitMs) throw new Error('Spansh tarda demasiado en calcular la ruta');
  }
}
async function startJob(path, form) {
  const start = await getJson(`https://spansh.co.uk${path}`, { method: 'POST', body: form.toString(), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  if (start.error) throw new Error(start.error);
  if (!start.job) throw new Error('Spansh no devolvió el trabajo');
  return start.job;
}

/**
 * Ruta con estrellas de neutrones (Neutron Plotter de Spansh). Lanza el cálculo y espera el resultado.
 * vias: sistemas intermedios; overcharge: supercarga x6 en vez de x4.
 * Devuelve { from, to, range, efficiency, total, jumps: [{ system, jumps, neutron, left, dist }] }.
 */
async function neutronRoute({ from, to, range, efficiency = 60, vias = [], overcharge = false, maxWaitMs = 90000 }) {
  const form = new URLSearchParams({ range: String(range), from, to, supercharge_multiplier: overcharge ? '6' : '4' });
  if (efficiency) form.set('efficiency', String(efficiency));
  for (const v of vias) if (v) form.append('via', v);
  const d = await waitJob(await startJob('/api/route', form), maxWaitMs);
  const R = d.result;
  return { from: sysName(R.source_system, from), to: sysName(R.destination_system, to), range: Number(R.range) || range, efficiency, total: R.total_jumps ?? null, overcharge: !!overcharge,
    jumps: (R.system_jumps || []).map((j) => ({ system: j.system, jumps: j.jumps || 0, neutron: !!j.neutron_star, left: j.distance_left ?? null, dist: j.distance_jumped ?? null })) };
}

const ALGORITHMS = ['beam', 'fuel', 'fuel_jumps', 'guided', 'optimistic', 'pessimistic'];
/**
 * Galaxy Plotter de Spansh (/api/generic/route): ruta exacta con combustible, supercargas e inyecciones.
 * ship: números del FSD (core/shipfsd.js); o: opciones de la web. Devuelve el JSON del resultado de Spansh
 * ({ parameters, result: { jumps } }) para leerlo con core/routeimport.js.
 */
async function galaxyRoute({ from, to, ship, shipBuild = '', cargo = 0, reserve = 0, alreadySupercharged = false, useSupercharge = true, injections = false, injectionsWhenRequired = false, excludeSecondary = false, refuelEveryScoopable = true, algorithm = 'beam', maxTime = 60, maxWaitMs = 150000 }) {
  const b = (x) => (x ? '1' : '0');
  const form = new URLSearchParams({
    source: from, destination: to, is_supercharged: b(alreadySupercharged), use_supercharge: b(useSupercharge), use_injections: b(injections), use_injections_when_required: b(injectionsWhenRequired),
    exclude_secondary: b(excludeSecondary), refuel_every_scoopable: b(refuelEveryScoopable), fuel_power: String(ship.fuel_power), fuel_multiplier: String(ship.fuel_multiplier), optimal_mass: String(ship.optimal_mass),
    base_mass: String(ship.base_mass), tank_size: String(ship.tank_size), internal_tank_size: String(ship.internal_tank_size), reserve_size: String(Number(reserve) || 0), max_fuel_per_jump: String(ship.max_fuel_per_jump),
    range_boost: String(ship.range_boost || 0), ship_build: String(shipBuild || ''), max_time: String(Math.min(120, Math.max(60, Number(maxTime) || 60))), cargo: String(Number(cargo) || 0),
    algorithm: ALGORITHMS.includes(algorithm) ? algorithm : 'beam', supercharge_multiplier: String(ship.supercharge_multiplier || 4), injection_multiplier: String(ship.injection_multiplier || 2),
  });
  const d = await waitJob(await startJob('/api/generic/route', form), maxWaitMs);
  return d;
}

/**
 * Estaciones con Record Cleaner cerca (4.5). Spansh ya publica el servicio «UnderworldContact» (verificado
 * el 12-12-2026: 773 estaciones, todas en sistemas Medium/High Criminal). Además se miran los sistemas de
 * seguridad Medium/High Criminal cercanos (el Record Cleaner solo existe ahí): sus estaciones con datos
 * anteriores a 4.5 aún no pueden traer el servicio y salen como «probable».
 */
const SINCE_45 = Date.parse('2026-12-09T00:00:00Z');
const ORBITAL = /^(coriolis|orbis|ocellus|dodec|asteroid base)/i;
function recordCleaners({ reference }) {
  if (!reference) return Promise.resolve([]);
  return cached(`rc:${reference}`, async () => {
    const post = (url, body) => getJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const [st, sy] = await Promise.all([
      post('https://spansh.co.uk/api/stations/search', { filters: { services: [{ name: 'UnderworldContact' }] }, sort: [{ distance: { direction: 'asc' } }], reference_system: reference, size: 60, page: 0 }),
      post('https://spansh.co.uk/api/systems/search', { filters: { security: { value: ['High Criminal', 'Medium Criminal'] } }, sort: [{ distance: { direction: 'asc' } }], reference_system: reference, size: 25, page: 0 }).catch(() => ({ results: [] })),
    ]);
    const sec = {};
    for (const y of sy.results || []) sec[String(y.name).toLowerCase()] = y.security || null;
    const out = []; const seen = new Set();
    const add = (r, sys, dist, confirmed) => {
      if (/carrier|construction|mega ?ship/i.test(String(r.type || ''))) return;
      const k = `${r.name}|${sys}`.toLowerCase();
      if (seen.has(k)) return; seen.add(k);
      const kind = stationKind(r.type, r.name, r.services);
      const orbital = ORBITAL.test(String(r.type || ''));
      const ty = String(r.type || '');
      const cat = orbital ? 'orbital' : /^outpost$/i.test(ty) ? 'outpost' : /^planetary/i.test(ty) ? 'planetario' : /settlement/i.test(ty) || r.is_planetary ? 'asentamiento' : 'otro';
      out.push({ station: r.name, system: sys, type: r.type || null, ...kind, orbital, cat, surface: !!r.is_planetary || kind.surface || /planetary|settlement/i.test(String(r.type || '')),
        distance: dist ?? null, ls: r.distance_to_arrival ?? null, pad: padSize(r), faction: r.controlling_minor_faction || null,
        security: sec[String(sys).toLowerCase()] || null, confirmed, updatedAt: r.updated_at || null });
    };
    for (const r of st.results || []) add(r, r.system_name, r.distance, true);
    // estaciones de sistemas criminales que Spansh aún no ha visto desde 4.5 (sin el servicio porque sus datos son viejos)
    for (const y of sy.results || []) {
      for (const r of y.stations || []) {
        const t = Date.parse(r.updated_at || '') || 0;
        const has = (r.services || []).some((x) => svcName(x) === 'UnderworldContact');
        if (has) { add(r, y.name, y.distance, true); continue; }
        if (t && t >= SINCE_45) continue; // visto tras 4.5 sin el servicio: no lo tiene
        add(r, y.name, y.distance, false);
      }
    }
    return out.sort((a, b) => (a.distance ?? 1e12) - (b.distance ?? 1e12) || (b.orbital - a.orbital));
  });
}

/**
 * Planetas raros cerca de un sistema (alarma de planetas raros › «Cerca de ti»). rule: la regla de alarma (core/rareplanets.js);
 * si solo trae «rareza máxima», se buscan los tipos con menos cuerpos conocidos que el límite (uno a uno, porque Spansh une los filtros con «y»).
 */
function rareBodies({ reference, rule, size = 8 }) {
  if (!reference || !rule) return Promise.resolve([]);
  return cached(`rare:${reference}:${JSON.stringify(rule)}`, async () => {
    const rp = require('./rareplanets'); const cat = rp.catalog();
    const base = {};
    if (rule.landable != null) base.is_landable = { value: rule.landable };
    if (rule.terra === true) base.terraforming_state = { value: ['Candidate for terraforming'] };
    const queries = [];
    if (rule.cls.length || rule.atmo.length || rule.volc.length) {
      const f = { ...base };
      if (rule.cls.length) f.subtype = { value: rule.cls };
      if (rule.atmo.length) f.atmosphere = { value: rule.atmo };
      if (rule.volc.length) f.volcanism_type = { value: rule.volc };
      queries.push(f);
    } else if (rule.maxKnown) {
      const under = (list) => list.filter((x) => x.known < rule.maxKnown && !rp.COMMON.has(rp.key(x.name))).map((x) => x.name);
      const a = under(cat.atmo); const c = under(cat.cls); const v = under(cat.volc);
      if (a.length) queries.push({ ...base, atmosphere: { value: a } });
      if (c.length) queries.push({ ...base, subtype: { value: c } });
      if (v.length) queries.push({ ...base, volcanism_type: { value: v } });
    }
    const post = (url, body) => getJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const res = await Promise.all(queries.slice(0, 3).map((filters) => post('https://spansh.co.uk/api/bodies/search', { filters, sort: [{ distance: { direction: 'asc' } }], reference_system: reference, size, page: 0 }).catch(() => ({ results: [] }))));
    const out = []; const seen = new Set();
    for (const r of res.flatMap((x) => x.results || [])) {
      if (seen.has(r.id64)) continue; seen.add(r.id64);
      out.push({ system: r.system_name, body: r.name, cls: r.subtype || null, atmo: r.atmosphere && !/^no atmosphere$/i.test(r.atmosphere) ? r.atmosphere : null, volc: r.volcanism_type && !/^no volcanism$/i.test(r.volcanism_type) ? r.volcanism_type : null,
        landable: !!r.is_landable, terra: /^candidate/i.test(String(r.terraforming_state || '')), distance: r.distance ?? null, ls: r.distance_to_arrival ?? null });
    }
    return out.sort((a, b) => (a.distance ?? 1e12) - (b.distance ?? 1e12)).slice(0, size);
  });
}

module.exports = { rareBodies, recordCleaners, finishedDepot, cleanStations, applyFacts, journalType, inProgress, finalName, body, dump, neutronRoute, galaxyRoute, ALGORITHMS, speciesValue, sellSearch, tradeRoute, bodyId64, markets, outfitting, setFetch, suggest, system, normalise, stationKind, padSize };
