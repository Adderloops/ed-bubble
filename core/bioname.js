'use strict';
/**
 * Nombres de plantas independientes del idioma del juego. El diario trae el nombre traducido («Bacteria», «Tussoc»…) pero
 * también el identificador interno ($Codex_Ent_Tussocks_Genus_Name;). Todo lo que compara especies (valor, códex, analizadas)
 * se hace con el nombre en inglés, que es el de las reglas y las tablas de pagos: la especie es «género + epíteto latino»
 * y el epíteto no se traduce, así que solo hay que sustituir el género por el inglés.
 */

// clave interna del género -> nombre inglés (solo los que el diario escribe igual que las reglas)
const GENUS_EN = {
  Bacterial: 'Bacterium', Fonticulus: 'Fonticulua', Shrubs: 'Frutexa', Tussocks: 'Tussock', Cactoid: 'Cactoida', Clypeus: 'Clypeus', Conchas: 'Concha',
  Electricae: 'Electricae', Fumerolas: 'Fumerola', Fungoids: 'Fungoida', Osseus: 'Osseus', Recepta: 'Recepta', Stratum: 'Stratum', Tubus: 'Tubus', Aleoids: 'Aleoida',
};

// colores de variante en español (el juego los traduce; las reglas y el códex del panel Variantes están en inglés). Lo que no esté aquí se deja como viene.
const T = require('./data/bio-species.json'); // EDMC-BioScan (GPL v2+): identificador interno -> nombre inglés; colores traducidos -> inglés
const COLOR_ES = Object.assign({
  amatista: 'Amethyst', amarillo: 'Yellow', verde: 'Green', turquesa: 'Turquoise', esmeralda: 'Emerald', lima: 'Lime', salvia: 'Sage', malva: 'Mauve',
  gris: 'Grey', indigo: 'Indigo', ocre: 'Ocher', azul: 'Blue', rojo: 'Red', naranja: 'Orange', granate: 'Maroon', cerceta: 'Teal', violeta: 'Violet',
  cobalto: 'Cobalt', rosa: 'Pink', blanco: 'White', negro: 'Black', marron: 'Brown', dorado: 'Gold', plata: 'Silver', cobre: 'Copper', bronce: 'Bronze',
}, T.colors);
const plain = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

/** Género en inglés a partir de cualquier clave interna del diario ($Codex_Ent_Tussocks_02_M_Name; …); null si no se conoce. */
function genus(key) {
  const m = /^\$Codex_Ent_([A-Za-z]+(?:_[A-Za-z]+)*?)(?:_\d+.*|_Genus_Name;|_Name;)$/.exec(String(key || ''));
  return m ? GENUS_EN[m[1]] || null : null;
}

/**
 * Pasa un nombre traducido a inglés. key = clave interna (género, especie o variante); name = «Tussoc Ventusa» o «Tussoc Ventusa - Amarillo»;
 * genusLoc = género traducido si el evento lo trae. Solo cambia el género; la variante (color) se deja como viene.
 */
function english(key, name, genusLoc) {
  // especie por su identificador interno (también para la variante: $Codex_Ent_X_03_M_Name; -> $Codex_Ent_X_03_Name;)
  const k = String(key || '');
  const sid = T.species[k] ? k : k.replace(/^(\$Codex_Ent_.+?_\d+)_[A-Z]+_Name;$/, '$1_Name;');
  const known = T.species[sid] || null;
  const en = genus(key);
  let s = String(name || '');
  if (en && s.includes(' - ')) { const i = s.indexOf(' - '); const c = COLOR_ES[plain(s.slice(i + 3))]; if (c) s = s.slice(0, i + 3) + c; }
  if (known && s) { const i = s.indexOf(' - '); return known + (i >= 0 ? s.slice(i) : ''); }
  if (!en || !s) return s;
  const gl = String(genusLoc || '').trim();
  if (gl && s.toLowerCase().startsWith(gl.toLowerCase())) return en + s.slice(gl.length);
  const first = s.split(' ')[0];
  if (!gl && first.toLowerCase() !== en.toLowerCase()) return en + s.slice(first.length);
  return s;
}

module.exports = { genus, english, GENUS_EN };
