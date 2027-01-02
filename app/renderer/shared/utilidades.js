'use strict';

/* ---------- utilidades ---------- */
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (s) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim());
// "Orbital Construction Site: Sisters' Pride" -> "Sisters' Pride" (también si el prefijo viene en otro idioma)
const SITE_PREFIX = /^[^:]{4,48}?(?:construct|constru[cç]|sitio|obra|chantier|baustelle|cantiere|budow|строит)[^:]{0,30}:\s*/i;
const siteName = (s) => clean(s) && clean(s).replace(SITE_PREFIX, '');
const nf = (n, d = 0) => (n == null || Number.isNaN(Number(n)) ? '—' : Number(n).toLocaleString(numLoc(), { minimumFractionDigits: d, maximumFractionDigits: d }));
const hhmm = (iso) => (iso ? String(iso).slice(11, 16) : '--:--');
const pct = (r, d = 1) => (r == null ? '—' : `${nf(r * 100, d)} %`);
/**
 * Aviso de espera de una búsqueda externa (Spansh): círculo que gira, barra que se desliza y, pasados ~6 s, «tarda más de lo normal».
 * El cambio a «lento» es solo CSS (retardo de animación): el HTML no cambia, así que no hace falta repintar ni un reloj.
 */
const busyBox = (text = 'Buscando en Spansh…') => `<div class="bsq"><div class="rw"><span class="sp"></span><span class="tx"><span class="t1">${esc(text)}</span><span class="t2">Spansh tarda más de lo normal…</span></span></div><div class="bar"><i></i></div><div class="tm tx"><span class="t1">Esto suele tardar 1-2 s</span><span class="t2">Sigue intentándolo; puedes seguir usando la app.</span></div></div>`;
/** Versión en línea (junto a un botón o título): solo el círculo y el texto. */
const busyInline = (text, slow = 'Spansh tarda más de lo normal…') => `<span class="bsqi"><span class="sp"></span><span class="tx"><span class="t1">${esc(text)}</span><span class="t2">${esc(slow)}</span></span></span>`;
const or = (v, alt = '—') => (v == null || v === '' ? alt : v);

const SHIP_NAMES = { mediumsmuggler01: 'Copperhead', panthermkii: 'Panther Mk II', smallcombat01_nx: 'Kestrel Mk II', type9: 'Type-9 Heavy', type10: 'Type-10 Defender', anaconda: 'Anaconda', python: 'Python', python_nx: 'Python Mk II', cutter: 'Imperial Cutter', federation_corvette: 'Federal Corvette', krait_mkii: 'Krait Mk II', mandalay: 'Mandalay', corsair: 'Corsair', asp: 'Asp Explorer', dolphin: 'Dolphin', type8: 'Type-8 Transporter', explorer_nx: 'Caspian Explorer' };
const shipName = (t, loc) => loc || SHIP_NAMES[String(t || '').toLowerCase()] || (t ? String(t).replace(/_/g, ' ') : '—');

const STATION_TYPES = {
  Coriolis: 'Coriolis', Orbis: 'Orbis', Bernal: 'Ocellus', Ocellus: 'Ocellus', Dodec: 'Dodec', Outpost: 'Puesto orbital', AsteroidBase: 'Base en asteroide', MegaShip: 'Meganave', FleetCarrier: 'Fleet carrier',
  CraterPort: 'Puerto planetario', CraterOutpost: 'Puesto planetario', OnFootSettlement: 'Asentamiento', SurfaceStation: 'Estación de superficie',
  SpaceConstructionDepot: 'Construcción orbital', PlanetaryConstructionDepot: 'Construcción en superficie',
};
const DIAGRAM_TYPES = new Set(['Coriolis', 'Orbis', 'Bernal', 'Ocellus', 'Dodec', 'AsteroidBase']);
const ES = { Independent: 'Independiente', Federation: 'Federación', Empire: 'Imperio', Alliance: 'Alianza', Expansion: 'Expansión', Boom: 'Auge', Bust: 'Recesión', None: 'Ninguno', HighTech: 'Alta tecnología', Agri: 'Agricultura', PrisonColony: 'Colonia penitenciaria', Repair: 'Reparación', Rescue: 'Rescate', Carrier: 'Carrier', Engineer: 'Ingeniero', Damaged: 'Dañado', Election: 'Elecciones', War: 'Guerra', CivilWar: 'Guerra civil', Investment: 'Inversión', Retreat: 'Retirada', Lockdown: 'Confinamiento', Outbreak: 'Brote', Famine: 'Hambruna', CivilUnrest: 'Disturbios', PirateAttack: 'Ataque pirata', Unoccupied: 'Sin ocupar', Exploited: 'Explotado', Fortified: 'Fortificado', Stronghold: 'Bastión', 'Low Security': 'Baja', 'Medium Security': 'Media', 'High Security': 'Alta', Low: 'Baja', Medium: 'Media', High: 'Alta', Anarchy: 'Anarquía', Lawless: 'Sin ley',
  Corporate: 'Corporativo', Communism: 'Comunismo', Democracy: 'Democracia', Dictatorship: 'Dictadura', Feudal: 'Feudal', Patronage: 'Mecenazgo', Theocracy: 'Teocracia', Confederacy: 'Confederación', Cooperative: 'Cooperativa', 'Prison colony': 'Colonia penitenciaria', Prison: 'Prisión',
  'High Tech': 'Alta tecnología', Industrial: 'Industrial', Extraction: 'Extracción', Refinery: 'Refinería', Agriculture: 'Agricultura', Tourism: 'Turismo', Military: 'Militar', Service: 'Servicios', Colony: 'Colonia', Terraforming: 'Terraformación',
  'High metal content world': 'Mundo rico en metales pesados', 'Metal-rich body': 'Cuerpo rico en metales', 'Rocky body': 'Cuerpo rocoso', 'Icy body': 'Cuerpo helado', 'Rocky Ice world': 'Mundo de roca y hielo', 'Rocky ice world': 'Mundo de roca y hielo',
  'Water world': 'Mundo de agua', 'Earth-like world': 'Mundo tipo Tierra', 'Ammonia world': 'Mundo de amoníaco', 'Water giant': 'Gigante de agua', 'Helium-rich gas giant': 'Gigante gaseoso rico en helio', 'Gas giant with water-based life': 'Gigante gaseoso con vida acuática', 'Gas giant with ammonia-based life': 'Gigante gaseoso con vida de amoníaco',
  'Class I gas giant': 'Gigante gaseoso clase I', 'Class II gas giant': 'Gigante gaseoso clase II', 'Class III gas giant': 'Gigante gaseoso clase III', 'Class IV gas giant': 'Gigante gaseoso clase IV', 'Class V gas giant': 'Gigante gaseoso clase V' };
// Valores internos del juego (gobierno, economía, estados…): en español se traducen; con la app en inglés se enseña el valor original (separando «CivilWar» → «Civil War»)
const tr = (v) => (v == null ? '—' : I18N.lang === 'en' ? (ES[v] ? ({ Agri: 'Agriculture' }[v] || String(v).replace(/([a-z])([A-Z])/g, '$1 $2')) : v) : ES[v] || v);

/** Retraso negativo de animación según el reloj: las animaciones CSS no se reinician en cada render. */
function phase(ms) { return `-${((Date.now() % ms) / 1000).toFixed(2)}s`; }

/** Rueda de combustible (solo se ve en la skin Nave): 40 marcas en 270°, anillo interior girando. */
function fuelWheel(f) {
  const C = 84, R = 66, n = 40;
  const ratio = f.ratio == null ? 0 : Math.max(0, Math.min(1, f.ratio));
  const lit = Math.round(ratio * n);
  const low = ratio < 0.25;
  let ticks = '';
  for (let i = 0; i < n; i++) {
    const a = (135 + (270 * i) / (n - 1)) * Math.PI / 180;
    const big = i % 5 === 0;
    const r1 = R - (big ? 15 : 10);
    const on = i < lit;
    ticks += `<line class="${on ? (low ? 'fw-on fw-low' : 'fw-on') : 'fw-off'}${on && i === lit - 1 ? ' fw-tip' : ''}" x1="${(C + Math.cos(a) * r1).toFixed(1)}" y1="${(C + Math.sin(a) * r1).toFixed(1)}" x2="${(C + Math.cos(a) * R).toFixed(1)}" y2="${(C + Math.sin(a) * R).toFixed(1)}"/>`;
  }
  return `<div class="fuel-wheel"><svg width="168" height="168" viewBox="0 0 168 168">
    <circle class="fw-spin" cx="${C}" cy="${C}" r="${R - 24}" style="animation-delay:${phase(14000)}"/>
    <circle class="fw-ring" cx="${C}" cy="${C}" r="${R + 6}"/>
    ${ticks}
    <text x="${C}" y="${C - 14}" text-anchor="middle" class="fw-lb">COMBUSTIBLE</text>
    <text x="${C}" y="${C + 12}" text-anchor="middle" class="fw-num">${nf(f.main, 2)}</text>
    <text x="${C}" y="${C + 30}" text-anchor="middle" class="fw-cap">/ ${nf(f.cap, 0)} t</text>
  </svg></div>`;
}

/** Retículo de objetivo alrededor del render de la nave (solo skin Nave). */
const RETICLE = `<svg class="reticle" viewBox="0 0 220 150" aria-hidden="true">
  <path d="M4 26V4h22M194 4h22v22M216 124v22h-22M26 146H4v-22"/>
  <path class="rt-tick" d="M110 4v8M110 138v8M4 75h8M208 75h8"/>
  <line class="rt-scan" x1="14" y1="4" x2="206" y2="4"/>
</svg>`;

function seg(ratio, cls = 'on') {
  const n = ratio == null ? 0 : Math.round(Math.max(0, Math.min(1, ratio)) * 10);
  return `<div class="seg">${Array.from({ length: 10 }, (_, i) => `<span class="${i < n ? cls : ''}"></span>`).join('')}</div>`;
}

/** Acceso rápido a un overlay desde la página que lo usa: interruptor (Activado / desactivado) y atajo a su ajuste. key = «overlay» o «radarOverlay». */
function ovChip(key, label) {
  if (window.edbubble && window.edbubble.isWeb) return ''; // los overlays se configuran desde el PC
  const on = !!(ui.prefs && ui.prefs[key] && ui.prefs[key].enabled);
  return `<span style="display:inline-flex;gap:6px;align-items:center;flex:none"><button type="button" class="tab small${on ? ' on' : ''}" data-set="${key}.enabled" title="${on ? 'Quitar' : 'Poner'} el overlay ${label} sobre el juego">Overlay ${label}: ${on ? 'ACTIVADO' : 'desactivado'}</button><button type="button" class="tab small" data-gosettings="${key}" title="Ajustes del overlay ${label}: posición, tamaño, opacidad, atajo">⚙</button></span>`;
}

/* Overlays (ventanas aparte): se redibujan cada poco y cada «innerHTML =» reiniciaba las animaciones (el barrido del radar volvía a
 * empezar cada segundo). Aquí, en el contenedor #ovl: si el contenido es idéntico no se toca, y si cambia, las animaciones infinitas
 * se reenganchan según el reloj para que sigan donde iban. */
(function ovlContinuo() {
  const el = typeof document !== 'undefined' && /overlay[\w-]*\.html$/.test(location.pathname) ? document.getElementById('ovl') : null;
  if (!el) return;
  const nativo = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  let ultimo = null;
  Object.defineProperty(el, 'innerHTML', {
    get() { return nativo.get.call(this); },
    set(html) {
      const h = String(html);
      if (h === ultimo) return;
      ultimo = h; nativo.set.call(this, h);
      if (!h || !this.getAnimations) return;
      const ahora = Date.now();
      this.getAnimations({ subtree: true }).forEach((a) => {
        try {
          const t = a.effect.getTiming();
          if (t.iterations !== Infinity || !(t.duration > 0)) return;
          const periodo = t.duration * (/alternate/.test(t.direction) ? 2 : 1);
          a.currentTime = (ahora % periodo) + (Number(t.delay) || 0);
        } catch (e) { /* una animación rara no impide pintar el overlay */ }
      });
    },
  });
})();
