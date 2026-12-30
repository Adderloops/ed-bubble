'use strict';

/**
 * ED BUBBLE · variantes de plantas que ya has descubierto, por región de la galaxia (lista tipo «checklist»).
 * Se saca del diario: ScanOrganic (solo la lectura completa, ScanType «Analyse») y CodexEntry de biología (trae su propia región).
 * Una variante cuenta por región, igual que el códex del juego: Cactoida Lapis - Amethyst en la Inner Orion Spur es otra entrada que en la Odin's Hold.
 * Las especies y variantes que existen en cada región salen de las reglas de biopredict (catalog).
 * El historial se lee entero una vez y se guarda; después solo se leen los diarios nuevos.
 */

const fs = require('fs');
const path = require('path');
const biopredict = require('./biopredict');
const bioname = require('./bioname');

const key = (region, species, variant) => `${region}|${String(species).trim().toLowerCase()}|${String(variant).trim().toLowerCase()}`;

/** «Fumerola Aquatis - Cobalt» -> { species: 'Fumerola Aquatis', variant: 'Cobalt' } (null si no trae variante). */
function splitName(localised) {
  const parts = String(localised || '').split(' - ');
  if (parts.length < 2 || !parts[0].trim() || !parts.slice(1).join(' - ').trim()) return null;
  return { species: parts[0].trim(), variant: parts.slice(1).join(' - ').trim() };
}

const regionOfCodex = (s) => { const m = /RegionName_(\d+)/.exec(String(s || '')); return m ? Number(m[1]) : null; };

/** Apunta una variante en acc ({ clave: 1 }). pos = StarPos del sistema donde estás (para ScanOrganic, que no trae región). */
function note(acc, e, pos) {
  if (!e || !acc) return false;
  if (e.event === 'ScanOrganic' && e.ScanType === 'Analyse') {
    const sv = splitName(bioname.english(e.Species || e.Variant, e.Variant_Localised, e.Genus_Localised));
    const region = biopredict.regionAt(pos);
    if (sv && region) { acc[key(region, sv.species, sv.variant)] = 1; return true; }
  } else if (e.event === 'CodexEntry' && /Biology/.test(String(e.Category || '')) && /Organic/i.test(String(e.SubCategory || ''))) {
    const sv = splitName(bioname.english(e.Name, e.Name_Localised));
    const region = regionOfCodex(e.Region);
    if (sv && region) { acc[key(region, sv.species, sv.variant)] = 1; return true; }
  }
  return false;
}

/** Lee el texto de un diario entero y apunta lo que encuentra. Solo parsea las líneas que interesan. */
function scanText(text, acc) {
  let pos = null; let n = 0;
  for (const line of text.split(/\r?\n/)) {
    if (!line) continue;
    const jump = line.includes('"FSDJump"') || line.includes('"Location"') || line.includes('"CarrierJump"');
    if (!jump && !line.includes('"ScanOrganic"') && !line.includes('"CodexEntry"')) continue;
    let e; try { e = JSON.parse(line); } catch (x) { continue; }
    if (jump) { if (Array.isArray(e.StarPos)) pos = e.StarPos; continue; }
    if (note(acc, e, pos)) n += 1;
  }
  return n;
}

/**
 * Recorre los diarios de la carpeta que aún no se han leído. cache = { files: { nombre: tamaño }, have: { clave: 1 } } (se modifica).
 * Devuelve true si algo cambió. El último diario (el de la sesión en curso) se vuelve a leer siempre.
 */
function indexFolder(folder, cache) {
  let files;
  try { files = fs.readdirSync(folder).filter((f) => /^Journal\..*\.log$/.test(f)).sort(); } catch (e) { return false; }
  cache.files = cache.files || {}; cache.have = cache.have || {};
  let changed = false;
  files.forEach((f, i) => {
    let size; try { size = fs.statSync(path.join(folder, f)).size; } catch (e) { return; }
    const last = i === files.length - 1;
    if (!last && cache.files[f] === size) return;
    let text; try { text = fs.readFileSync(path.join(folder, f), 'utf8'); } catch (e) { return; }
    if (scanText(text, cache.have)) changed = true;
    if (cache.files[f] !== size) { cache.files[f] = size; changed = true; }
  });
  return changed;
}

/** Lo mismo que indexFolder, pero sin bloquear la app: lee un diario cada vez y deja respirar entre uno y otro. */
async function indexFolderAsync(folder, cache) {
  let files;
  try { files = (await fs.promises.readdir(folder)).filter((f) => /^Journal\..*\.log$/.test(f)).sort(); } catch (e) { return false; }
  cache.files = cache.files || {}; cache.have = cache.have || {};
  let changed = false;
  for (let i = 0; i < files.length; i += 1) {
    const f = files[i];
    let size; try { size = (await fs.promises.stat(path.join(folder, f))).size; } catch (e) { continue; }
    if (i < files.length - 1 && cache.files[f] === size) continue;
    let text; try { text = await fs.promises.readFile(path.join(folder, f), 'utf8'); } catch (e) { continue; }
    if (scanText(text, cache.have)) changed = true;
    if (cache.files[f] !== size) { cache.files[f] = size; changed = true; }
    await new Promise((r) => setImmediate(r));
  }
  return changed;
}

/** state.bioVariants = { clave: 1 } (base del historial + lo de la sesión en vivo). No es enumerable: pesa mucho y no viaja en cada snapshot. */
function ensure(state) {
  if (!state.bioVariants) Object.defineProperty(state, 'bioVariants', { value: {}, enumerable: false, writable: true, configurable: true });
  return state.bioVariants;
}
function live(state, e) { return note(ensure(state), e, state.location && state.location.starPos); }
/** Suma lo leído de los diarios antiguos. */
function addBase(state, have) { Object.assign(ensure(state), have || {}); }

let MEMO = null;
/** Vista para la pantalla: región actual y galaxia, con lo que tienes y lo que te falta. */
function view(state) {
  const have = state.bioVariants || {};
  const pos = state.location && state.location.starPos;
  const regionId = biopredict.regionAt(pos);
  const sig = `${regionId}|${Object.keys(have).length}`;
  if (MEMO && MEMO.sig === sig) return MEMO.v;
  const haveAny = new Set(Object.keys(have).map((k) => k.split('|').slice(1).join('|')));
  const build = (rid) => {
    const species = biopredict.catalog(rid).map((x) => ({
      genus: x.genus, species: x.species,
      variants: x.variants.map((v) => ({ name: v, have: rid == null ? haveAny.has(`${x.species.toLowerCase()}|${v.toLowerCase()}`) : !!have[key(rid, x.species, v)] })),
    }));
    const total = species.reduce((n, x) => n + x.variants.length, 0);
    const got = species.reduce((n, x) => n + x.variants.filter((q) => q.have).length, 0);
    return { species, total, have: got };
  };
  const v = { region: regionId ? { id: regionId, name: biopredict.regionName(regionId) } : null, here: regionId ? build(regionId) : null, galaxy: build(null) };
  MEMO = { sig, v };
  return v;
}

/** ¿Esta especie es nueva en tu códex (ninguna variante suya descubierta) en la región donde estás? null = aún no se sabe (el historial no ha llegado). */
function isNewSpecies(state, species) {
  const keys = Object.keys(state.bioVariants || {});
  const sp = String(species || '').trim().toLowerCase();
  if (!keys.length || !sp) return null;
  const rid = biopredict.regionAt(state.location && state.location.starPos);
  const pre = rid ? `${rid}|${sp}|` : null;
  return !keys.some((k) => (pre ? k.startsWith(pre) : k.split('|')[1] === sp));
}

module.exports = { isNewSpecies, indexFolderAsync, addBase, ensure, note, scanText, indexFolder, live, view, splitName, key };
