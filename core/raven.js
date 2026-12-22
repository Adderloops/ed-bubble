'use strict';

/**
 * ED BUBBLE · lectura de Raven Colonial (https://ravencolonial.com), solo lectura.
 *  - projects(cmdr): proyectos activos del comandante (GET /api/cmdr/{cmdr}/active).
 *  - project(buildId): un proyecto concreto (GET /api/project/{buildId}).
 * La API es pública y no usa clave. Nunca se envía nada a Raven.
 * Los formatos se comprobaron con datos reales (2026-12-19): «commodities» es {clave: toneladas que FALTAN},
 * «maxNeed» es el total pedido y «sumNeed» lo que falta.
 */

const API = 'https://ravencolonial100-awcbdvabgze4c5cq.canadacentral-01.azurewebsites.net';
const UA = 'ED-BUBBLE (https://github.com/Adderloops/ed-bubble)';
const TIMEOUT = 15000;
const TTL = 2 * 60 * 1000;
const cache = new Map();
let fetchImpl = (...a) => fetch(...a);
/** En Electron se usa net.fetch (red de Chromium, respeta el proxy del sistema). */
function setFetch(fn) { fetchImpl = fn; }

async function getJson(path) {
  const res = await fetchImpl(`${API}${path}`, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Raven respondió ${res.status}`);
  return res.json();
}

/** Un proyecto de Raven -> la forma que usa la interfaz. */
function normalize(p) {
  if (!p || !p.buildId) return null;
  const total = Number(p.maxNeed) || 0;
  const remaining = Math.max(0, Number(p.sumNeed) || 0);
  const resources = Object.entries(p.commodities || {})
    .map(([key, remainingT]) => ({ key, remaining: Math.max(0, Number(remainingT) || 0) }))
    .filter((r) => r.remaining > 0);
  return {
    buildId: String(p.buildId),
    name: p.buildName || 'Proyecto',
    type: p.buildType || null,
    system: p.systemName || null,
    systemAddress: p.systemAddress != null ? p.systemAddress : null,
    marketId: p.marketId != null ? String(p.marketId) : null,
    body: p.bodyName || null,
    architect: p.architectName || null,
    // Raven solo pone «complete» cuando alguien pulsa Completar: también cuenta como terminado lo que ya no pide nada o tiene fecha de fin
    complete: !!p.complete || !!p.timeCompleted || (total > 0 && remaining === 0),
    total,
    remaining,
    progress: total > 0 ? Math.min(1, Math.max(0, 1 - remaining / total)) : (p.complete ? 1 : 0),
    resources,
    commanders: Object.keys(p.commanders || {}),
    updatedAt: p.timestamp || null,
  };
}

function cached(key, fn) {
  const c = cache.get(key);
  if (c && Date.now() - c.at < TTL) return c.p;
  const p = fn().catch((e) => { cache.delete(key); throw e; });
  cache.set(key, { at: Date.now(), p });
  return p;
}

/** Proyectos activos de un comandante. Un comandante desconocido para Raven da lista vacía. */
function projects(cmdr, { force = false } = {}) {
  const name = String(cmdr || '').trim();
  if (!name) return Promise.resolve({ ok: true, list: [], known: false });
  const key = `cmdr:${name.toLowerCase()}`;
  if (force) cache.delete(key);
  return cached(key, async () => {
    // Como SrvSurvey (ColonyData.fetchLatest): proyectos activos + proyecto principal + proyectos ocultos del comandante en Raven.
    // La selección que haces en la web de Raven es esa: principal (si hay) o, si no, todos menos los ocultos.
    const [d, prim, hid] = await Promise.all([
      getJson(`/api/cmdr/${encodeURIComponent(name)}/active`),
      getJson(`/api/cmdr/${encodeURIComponent(name)}/primary`).catch(() => undefined),
      getJson(`/api/cmdr/${encodeURIComponent(name)}/hiddenIDs`).catch(() => undefined),
    ]);
    if (d === null) return { ok: true, list: [], known: false };
    const primary = typeof prim === 'string' ? prim : prim === null ? '' : undefined;
    const hidden = Array.isArray(hid) ? hid.map(String) : hid === null ? [] : undefined;
    return { ok: true, known: true, list: (Array.isArray(d) ? d : []).map(normalize).filter(Boolean), at: Date.now(),
      primary: primary || '', hidden: hidden || [], selOk: primary !== undefined && hidden !== undefined };
  });
}

async function project(buildId) {
  const id = String(buildId || '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Identificador de proyecto no válido');
  return normalize(await getJson(`/api/project/${id}`));
}

/** Sitios de un sistema (también los ya terminados): { name, status: 'plan' | 'build' | 'complete', buildId }. */
function sites(systemAddress) {
  const a = Number(systemAddress);
  if (!Number.isFinite(a) || a <= 0) return Promise.resolve([]);
  return cached(`sites:${a}`, async () => {
    const d = await getJson(`/api/v2/system/${a}/sites`);
    return (Array.isArray(d) ? d : []).map((x) => ({ name: String(x.name || ''), status: String(x.status || ''), buildId: x.buildId || null })).filter((x) => x.name);
  });
}

module.exports = { setFetch, normalize, projects, project, sites, API };
