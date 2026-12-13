'use strict';

/* ---------- Órbita planetaria ---------- */
const SIGNAL_LABEL = { biological: 'Biológicas', geological: 'Geológicas', human: 'Humanas', thargoid: 'Thargoid', guardian: 'Guardianes', other: 'Otras', planetanomaly: 'Anomalías', 'planetary mining location': 'Zonas de minería' };
const sigKey = (x) => (x.key || String(x.name || '').toLowerCase());
const fmtCr = (n) => (n == null ? '—' : n >= 1e6 ? `${nf(n / 1e6, 1)} M CR` : `${nf(n)} CR`);

function orbitBody(s) {
  const name = clean(s.status.bodyName) || (s.location.approach && s.location.approach.body) || null;
  if (!name) return null;
  const jb = (s.bodies && s.bodies[name]) || {};
  const sp = ui.bodyInfo[name] || null;
  // señales: las del Journal (escaneo) y, si falta alguna, las de Spansh
  // si el cuerpo tiene señales registradas (tu FSS o Spansh) y falta un tipo, de ese tipo no hay ninguna
  const anySig = (jb.signals && jb.signals.length) || (sp && sp.signals && sp.signals.length);
  const count = (k) => {
    const x = (jb.signals || []).find((y) => sigKey(y) === k) || ((sp && sp.signals) || []).find((y) => sigKey(y) === k);
    return x ? x.count : k === 'biological' && sp && sp.noBio ? 0 : anySig && k !== 'planetary mining location' ? 0 : null;
  };
  const signals = jb.signals || (sp && sp.signals) || [];
  // anillos: puntos calientes del Journal (DSS) o de Spansh
  const ringNames = jb.rings && jb.rings.length ? jb.rings : sp && sp.rings ? sp.rings.map((r) => r.name) : [];
  const rings = ringNames.map((rn) => {
    const jr = s.bodies && s.bodies[rn];
    const spr = sp && sp.rings && sp.rings.find((r) => r.name === rn);
    const hot = jr && jr.signals && jr.signals.length ? jr.signals : spr ? spr.signals : [];
    return { name: rn, short: rn.startsWith(name) ? rn.slice(name.length).trim() : rn, type: spr && spr.type, hotspots: hot };
  });
  const scans = jb.id != null && s.bio ? s.bio[jb.id] || {} : {};
  return { name, jb, sp, signals, bio: count('biological'), geo: count('geological'), zones: count('planetary mining location'), rings, scans };
}

function screenOrbita(s, v) {
  const fl = s.status.flags || {};
  const b = orbitBody(s);
  const near = fl.hasLatLong;
  const approachStats = near
    ? `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
         ${stat('Altitud', s.status.altitude != null ? fmtDist(s.status.altitude) : '—')}${stat('Rumbo', s.status.heading != null ? `${s.status.heading}°` : '—')}
         ${stat('Latitud', nf(s.status.latitude, 4))}${stat('Longitud', nf(s.status.longitude, 4))}
       </div>`
    : '';
  const left = `
    <section class="pn card" style="min-height:0;overflow:hidden">
      ${(() => {
        // destino del juego y tus coordenadas a la vez: se ven los dos y eliges a cuál apunta la brújula
        const G = v.navGame; const M = v.navManual;
        const key = `${G ? G.name : ''}|${s.surfaceTarget ? `${s.surfaceTarget.lat},${s.surfaceTarget.lon}` : ''}`;
        if (ui.navPickKey !== key) { ui.navPickKey = key; ui.navPick = null; }
        const pick = G && M ? (ui.navPick || (v.navTarget && v.navTarget.kind) || 'game') : G ? 'game' : 'manual';
        ui.navNow = pick === 'game' ? (G && G.nav) : (M ? M.nav : v.surfaceNav);
        const gameBox = G ? `<button type="button" class="in" data-navpick="game" style="all:unset;box-sizing:border-box;cursor:pointer;padding:8px 12px;display:flex;flex-direction:column;gap:2px;border:1px solid ${pick === 'game' ? 'var(--cyan)' : 'var(--line, #1f3a5a)'};background:rgba(6,20,34,.6)"><span class="va nowrap cyan" style="font-size:17px">${esc(siteName(G.name) || G.name)}</span><span class="eb dim nowrap" style="font-size:10px">${esc(clean(G.body) || '')} · fijado en el juego${M ? (pick === 'game' ? ' · la brújula apunta aquí' : ' · pulsa para apuntar aquí') : ''}</span></button>` : '';
        const pend = !G && v.gamePending ? `<div class="in" style="padding:8px 12px;display:flex;flex-direction:column;gap:2px;border-color:#5a4524"><span class="va nowrap amber" style="font-size:17px">${esc(siteName(v.gamePending.name) || v.gamePending.name)}</span><span class="eb dim" style="font-size:10px;line-height:1.4">Fijado en el juego, pero aún sin coordenadas: Spansh no lo tiene. Aparecen al acercarte (el juego las da al aproximarte) o en cuanto otro comandante lo envíe por EDDN.${M ? '' : ' Si las tienes, pégalas abajo.'}</span></div>` : '';
        const manualPick = G && M ? `<span class="eb ${pick === 'manual' ? 'amber' : 'dim'} nowrap" style="font-size:10px;cursor:pointer" data-navpick="manual">${pick === 'manual' ? 'La brújula apunta a tus coordenadas' : 'Pulsa aquí para apuntar a tus coordenadas'}</span>` : '';
        return `<div style="display:flex;justify-content:space-between;gap:10px"><span class="ti nowrap" style="font-size:16px">Destino en superficie</span><span class="eb dim">${G && M ? 'Juego y coordenadas' : G || v.gamePending ? 'Destino del juego' : s.surfaceTarget ? 'Destino fijado' : 'Pega o escribe unas coordenadas'}</span></div>
      ${gameBox}${pend}${coordControls(s)}${manualPick}`;
      })()}
      ${approachStats}
      ${ui.navNow ? compassBlock(s, ui.navNow) : near ? '<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Sin destino fijado</span><span style="font-size:14px">Fija unas coordenadas o una especie de la lista de exobiología y aparecerá la brújula.</span></div>' : '<div class="in empty" style="flex:1;flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">Lejos de un planeta</span><span style="font-size:14px">La brújula funciona al entrar en la órbita del cuerpo (vuelo orbital, planeo o en superficie).</span></div>'}
    </section>`;

  if (!b) {
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 640px;gap:12px;min-height:0">${left}
      <section class="pn card"><span class="ti" style="font-size:16px">Cuerpo</span><div class="empty" style="flex-direction:column;gap:6px"><span class="va" style="font-size:18px;color:var(--soft)">No estás cerca de un cuerpo</span><span style="font-size:14px">Al acercarte a un planeta verás su gravedad, exobiología y minería.</span></div></section></div>`;
  }
  const jb = b.jb; const sp = b.sp || {};
  const cls = jb.planetClass || sp.subtype || '—';
  const temp = jb.temperature != null ? jb.temperature : sp.temperature;
  const atmo = jb.atmosphere != null ? jb.atmosphere : sp.atmosphere;
  const landable = jb.landable != null ? jb.landable : sp.landable;
  const planetLook = (c) => { const k = String(c || '').toLowerCase();
    if (/sudarsky class v/.test(k)) return ['#7a2a1c', 'gas hot'];
    if (/sudarsky class iv/.test(k)) return ['#d9783a', 'gas'];
    if (/sudarsky class iii/.test(k)) return ['#3f78c8', 'gas'];
    if (/sudarsky class ii/.test(k)) return ['#e8dcc8', 'gas'];
    if (/sudarsky class i/.test(k)) return ['#c9a878', 'gas'];
    if (/water giant/.test(k)) return ['#2f9aa8', 'gas'];
    if (/helium/.test(k)) return ['#d9d2a8', 'gas'];
    if (/gas giant/.test(k)) return ['#c9a878', 'gas'];
    if (/water world/.test(k)) return ['#2a6fb8', 'water'];
    if (/earth/.test(k)) return ['#2a6fb8', 'earth'];
    if (/ammonia/.test(k)) return ['#a89a58', 'water'];
    if (/rocky ice|rocky ice/.test(k)) return ['#a9b8c4', 'ice'];
    if (/icy|ice/.test(k)) return ['#cfe8f2', 'ice'];
    if (/high metal/.test(k)) return ['#8a6048', 'rock'];
    if (/metal.rich/.test(k)) return ['#6a5a52', 'rock'];
    if (/rocky/.test(k)) return ['#8c8478', 'rock'];
    return ['#6f8ea3', 'rock']; };
  const [pcol0, pkind] = planetLook(jb.planetClass || sp.subtype);
  // colores reales de cada clase (guía visual de exploración de CMDR Fru / CMDR Angr), elegidos por el nombre del cuerpo
  const ppal = planetPalette(jb.planetClass || sp.subtype, b && b.name);
  const pcol = ppal ? ppal[1] : pcol0;
  // fondo de la brújula (skin Nave): este planeta, con su color, su tipo y si tiene atmósfera
  ui.orbPlanet = { key: `${b && b.name}|${pcol}|${pkind}`, col: pcol, pal: ppal, kind: pkind, atmo: !!(atmo && !/^no atmo|^none|^$/i.test(String(atmo))) };
  const bodyCard = `
    <section class="pn card has-orb">
      <span class="planet-orb ${pkind}" style="--pc:${pcol}" aria-hidden="true"></span>
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><span class="ti nowrap" style="font-size:16px">Cuerpo</span><span class="eb ${landable ? 'cyan' : 'dim'}">${landable == null ? '' : landable ? 'Se puede aterrizar' : 'No se puede aterrizar'}</span></div>
      <span class="va nowrap" style="font-size:22px">${esc(b.name)}</span>
      <span class="eb dim nowrap">${esc(cls)}${atmo ? ` · ${esc(atmo)}` : ''}</span>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
        ${stat('Gravedad', fmtGravity(s))}${stat('Temperatura', temp != null ? `${nf(temp, 0)} K` : '—')}${stat('Radio', (jb.radius || sp.radius || s.status.planetRadius) ? `${nf(jb.radius ? jb.radius / 1000 : sp.radius || s.status.planetRadius / 1000, 0)} km` : '—')}
      </div>
      ${jb.gravity == null && jb.temperature == null && sp.gravity == null && sp.temperature == null ? `<div class="in" style="display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-color:var(--amber);border-left:3px solid var(--amber)">
        <span class="eb amber">Este cuerpo no está escaneado en Spansh</span>
        <span style="font-size:14px">Nadie ha subido aún sus datos, y en tu diario tampoco hay escaneo. <b>Escanéalo con el FSS</b> (o con sondas, el DSS) y la gravedad, la temperatura y el resto aparecerán aquí. Si usas EDMC, tu escaneo llegará también a Spansh para los demás.</span>
      </div>` : ''}
    </section>`;

  // Exobiología: señales, géneros (DSS), muestras tomadas y especies conocidas (Spansh)
  const genuses = jb.genuses || [];
  const scanned = Object.entries(b.scans);
  const species = sp.species || [];
  // predicción de especies (core/biopredict.js con las reglas de SrvSurvey), agrupada por especie
  const preds = sp.predictions || [];
  const predGroups = [];
  for (const p of preds) {
    let g = predGroups.find((x) => x.species === p.species);
    if (!g) predGroups.push(g = { species: p.species, genus: p.genus, variants: [], unsure: true });
    if (p.variant) g.variants.push(p.variant);
    if (!p.unsure) g.unsure = false;
  }
  const GENUS_OF = { Bacterial: 'Bacterium', Fonticulus: 'Fonticulua', Shrubs: 'Frutexa', Tussocks: 'Tussock', Cactoid: 'Cactoida', Clypeus: 'Clypeus', Conchas: 'Concha', Electricae: 'Electricae', Fumerolas: 'Fumerola', Fungoids: 'Fungoida', Osseus: 'Osseus', Recepta: 'Recepta', Stratum: 'Stratum', Tubus: 'Tubus', Aleoids: 'Aleoida', Vents: 'Amphora Plant', Sphere: 'Luteolum Anemone', Cone: 'Bark Mounds', Brancae: 'Brain Trees', Ground_Struct_Ice: 'Crystalline Shards', Tubers: 'Roseum Sinuous Tubers' };
  const predForGenus = (g) => { const k = GENUS_OF[String(g.key || '').replace(/^\$Codex_Ent_|_Genus_Name;$/g, '')]; return k ? predGroups.filter((x) => x.genus === k) : []; };
  const dots = (n) => `<span style="display:inline-flex;gap:4px">${[1, 2, 3].map((i) => `<span class="dot ${i <= n ? 'on' : ''}"></span>`).join('')}</span>`;
  const bioRows = [
    ...scanned.map(([, x]) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(x.species || x.genus)}</span><span class="eb dim" style="font-size:10px">${x.step >= 3 ? 'Análisis completo' : `Muestra ${x.step} de 3`}</span></span>${dots(x.step)}</div>`),
    ...genuses.filter((g) => !b.scans[g.key]).map((g) => { const pg = predForGenus(g); return `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(g.name)}</span>${pg.length ? `<span class="eb cyan nowrap" style="font-size:10px" title="${esc(pg.map((x) => `${x.species}: ${x.variants.join(', ')}`).join(' · '))}">Posible: ${esc(shortSpList(pg))}</span>` : ''}</span><span class="eb dim" style="font-size:10px">Sin muestras</span></div>`; }),
    ...(genuses.length || scanned.length || species.length || b.bio === 0 ? [] : predGroups.map((x) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:6px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(x.species)}</span><span class="eb dim nowrap" style="font-size:10px">${esc(x.variants.join(', '))}</span></span><span class="eb ${x.unsure ? 'amber' : 'cyan'}" style="font-size:10px" title="${x.unsure ? 'Faltan datos del cuerpo (por ejemplo, la composición de la atmósfera): escanéalo para afinar' : ''}">${x.unsure ? 'Posible ?' : 'Posible'}</span></div>`)),
    ...(genuses.length || scanned.length ? [] : species.map((x) => `<div class="in" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:6px 12px"><span style="display:flex;flex-direction:column;min-width:0"><span class="va nowrap" style="font-size:15px">${esc(x.species)}</span><span class="eb dim" style="font-size:10px">${fmtCr(x.value)} · ${x.count} conocida${x.count === 1 ? '' : 's'}</span></span>${x.lat != null ? `<button type="button" class="tab small" data-spot="${x.lat},${x.lon}" title="Fijar como destino la primera posición conocida">Fijar</button>` : '<span></span>'}</div>`)),
  ];
  const BIO_PAGE = fitN('bio', 4);
  const bioPages = Math.max(1, Math.ceil(bioRows.length / BIO_PAGE));
  ui.bioPage = Math.min(ui.bioPage, bioPages - 1);
  const bioPager = bioPages > 1 ? `<span style="display:flex;align-items:center;gap:6px"><button type="button" class="pg" data-pager="bio" data-d="-1" ${ui.bioPage === 0 ? 'disabled' : ''}>‹</button><span class="num soft" style="font-size:13px">${ui.bioPage + 1}/${bioPages}</span><button type="button" class="pg" data-pager="bio" data-d="1" ${ui.bioPage >= bioPages - 1 ? 'disabled' : ''}>›</button></span>` : '';
  const bioSource = scanned.length || genuses.length ? `Tus escaneos${predGroups.length ? ' · posibles especies: reglas de SrvSurvey' : ''}` : species.length ? 'Especies conocidas · Spansh' : predGroups.length && b.bio !== 0 ? `Predicción con las reglas de SrvSurvey · datos ${sp.predictionSource === 'journal' ? 'de tu escaneo' : 'de Spansh'}${sp.region ? ` · ${sp.region}` : ''}` : '';
  const bioCard = `
    <section class="pn card" style="min-height:0">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ti" style="font-size:16px">Exobiología</span><span style="display:flex;gap:8px;align-items:center">${bioPager}<button type="button" class="tab small" data-goto="exobiologia">Abrir</button></span></div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Señales biológicas', b.bio != null ? nf(b.bio) : '—', b.bio ? 'cyan' : '')}${stat('Muestras completas', `${scanned.filter(([, x]) => x.step >= 3).length}${b.bio ? ` / ${b.bio}` : ''}`)}</div>
      ${bioSource ? `<span class="eb dim" style="font-size:10px">${bioSource}</span>` : ''}
      <div style="display:flex;flex-direction:column;gap:4px">${bioRows.slice(ui.bioPage * BIO_PAGE, (ui.bioPage + 1) * BIO_PAGE).join('') || `<span class="soft" style="font-size:14px">${b.bio ? 'Escanea el cuerpo con el DSS para ver los géneros.' : 'Sin señales biológicas conocidas.'}</span>`}</div>
    </section>`;

  const ringRows = b.rings.map((r) => `<div class="in" style="display:flex;flex-direction:column;gap:4px;padding:8px 12px">
      <span style="display:flex;justify-content:space-between;gap:10px"><span class="va nowrap" style="font-size:15px">${esc(r.short || r.name)}</span><span class="eb dim" style="font-size:10px">${esc(r.type || '')}</span></span>
      <span style="display:flex;flex-wrap:wrap;gap:6px">${r.hotspots.length ? r.hotspots.map((h) => `<span class="chip on" style="font-size:12px">${esc(h.name)} × ${h.count}</span>`).join('') : '<span class="soft" style="font-size:13px">Sin puntos calientes conocidos (escanea el anillo con el DSS)</span>'}</span>
    </div>`).slice(0, 2).join('');
  const mineCard = `
    <section class="pn card" style="min-height:0">
      <span class="ti" style="font-size:16px">Minería</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${stat('Señales geológicas', b.geo != null ? nf(b.geo) : '—', b.geo ? 'cyan' : '')}${stat('Zonas de minería', b.zones != null ? nf(b.zones) : '—', b.zones ? 'cyan' : '')}</div>
      ${ringRows || '<span class="soft" style="font-size:14px">Este cuerpo no tiene anillos.</span>'}
    </section>`;

  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 640px;gap:12px;min-height:0">
    ${left}
    <div style="display:flex;flex-direction:column;gap:12px;min-height:0">${bodyCard}${bioCard}${mineCard}</div>
  </div>`;
}
