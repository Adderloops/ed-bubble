'use strict';

/* Inglés de la interfaz: { 'texto en español': 'English text' }. Se reparte por partes (en.js = cabecera, menú y avisos; el resto, un archivo por grupo de páginas). */
var I18N_EN = Object.assign(typeof I18N_EN !== 'undefined' ? I18N_EN : {}, {
  // menú y cabecera
  'Puente de mando': 'Command bridge', 'Nave': 'Ship', 'Vuelo': 'Flight', 'Órbita planetaria': 'Planetary orbit', 'Combate': 'Combat', 'Equipo': 'Loadout', 'SRV': 'SRV',
  'Viaje': 'Travel', 'Navegación': 'Navigation', 'Estación': 'Station', 'A pie': 'On foot',
  'Actividades': 'Activities', 'Powerplay': 'Powerplay', 'BGS': 'BGS', 'Misiones': 'Missions', 'Comercio': 'Trade', 'Minería': 'Mining', 'Exobiología': 'Exobiology', 'Colonización': 'Colonisation',
  'Comandante': 'Commander', 'CMDR': 'CMDR', 'Crimen': 'Crime', 'Ingenieros': 'Engineers', 'Carrier': 'Carrier', 'Cámara': 'Camera', 'Utilidades': 'Utilities', 'Controles': 'Controls', 'Ajustes': 'Settings',
  'Esperando al juego…': 'Waiting for the game…', 'Alertas': 'Alerts', 'Sin alertas activas': 'No active alerts',
  'Buscar secciones, pestañas, ajustes y acciones (Ctrl K)': 'Search sections, tabs, settings and actions (Ctrl K)', 'Ir a…': 'Go to…', 'Ajustes de ED BUBBLE': 'ED BUBBLE settings', 'Secciones': 'Sections',
  // aviso de actualización
  'Nueva versión {v} disponible': 'New version {v} available', 'Tienes la {v}': 'You have {v}', 'Tienes la {v}. Modo desarrollo: instálala desde GitHub': 'You have {v}. Development mode: install it from GitHub',
  'Actualizar ahora': 'Update now', 'Ver en GitHub': 'View on GitHub', 'Más tarde': 'Later', 'Cerrar': 'Close', 'Descargando {v}… {p} %': 'Downloading {v}… {p} %', 'Cancelar': 'Cancel',
  'Versión {v} lista': 'Version {v} ready', 'Se cerrará la app, se instalará y se volverá a abrir sola': 'The app will close, install and reopen by itself', 'Instalar y reiniciar': 'Install and restart',
  'No se pudo descargar la actualización': 'The update could not be downloaded', 'Reintentar': 'Retry',
  // Ajustes: categorías
  'Actualizaciones': 'Updates', 'Al abrir y avisos': 'On start and alerts', 'Aspecto': 'Appearance', 'Carrier para Twitch': 'Carrier for Twitch', 'Datos en vivo (EDDN)': 'Live data (EDDN)', 'Datos y registro': 'Data and log',
  'Esta tablet': 'This tablet', 'Overlay · Brújula': 'Overlay · Compass', 'Overlay · Colonización': 'Overlay · Colonisation', 'Overlay · Disposición': 'Overlay · Layout', 'Overlay · Muestras de exobiología': 'Overlay · Exobiology samples',
  'Overlay · Planetas raros': 'Overlay · Rare planets', 'Overlay · Plantas del sistema': 'Overlay · System plants', 'Overlay · Radar de minería': 'Overlay · Mining radar', 'Pantalla y orientación': 'Screen and orientation',
  'Puesta a punto': 'Setup', 'Salto automático': 'Auto-jump', 'Skull Mining (flota)': 'Skull Mining (fleet)', 'Tablet': 'Tablet', 'Teclas del juego': 'Game keys', 'Idioma / Language': 'Language / Idioma',
  'activado': 'on', 'conectado': 'connected', 'no coincide': 'mismatch', 'Buscar ajuste': 'Search settings', 'Buscar ajuste…': 'Search settings…', 'Inicio': 'Home',
  'Página fijada': 'Pinned page', 'el salto automático espera': 'auto-jump is waiting', 'Salto automático a la sección': 'Auto-jump to section', 'desactivado': 'off',
  'Sin Journal': 'No journal', 'Juego en vivo': 'Game live', 'Eventos en los últimos 15 min': 'Events in the last 15 min', 'Sin eventos recientes': 'No recent events', 'Datos externos': 'External data',
  'Spansh responde': 'Spansh is responding', 'Spansh no responde': 'Spansh is not responding', 'Sin consultas a Spansh todavía': 'No Spansh requests yet',
  '{n} sin asignar': '{n} unassigned', '{n} pendientes': '{n} pending', '{n} por revisar': '{n} to review',
  'Consejo {i} de {n}': 'Tip {i} of {n}',
  // idioma
  'Idioma': 'Language', 'Idioma de la app': 'App language', 'Idioma del juego': 'Game language', 'Idioma / Language': 'Language / Idioma',
  '¿En qué idioma tienes Elite Dangerous?': 'Which language is Elite Dangerous in?',
  'Lo necesita la app para reconocer plantas, materiales, mercancías y misiones.': 'ED BUBBLE needs it to recognise plants, materials, commodities and missions.',
  'Hemos mirado tu diario y parece que está en {idioma}.': 'We checked your journal and the game seems to be in {idioma}.',
'Otro idioma': 'Other language', 'Otro / Other': 'Other', 'Detectado en tu diario ✓': 'Detected in your journal ✓',
  'Francés, alemán, ruso… (la app sigue en español o inglés)': 'French, German, Russian… (the app stays in Spanish or English)',
  'El idioma de la app y el del juego deben coincidir para que la app lea bien tu diario.': 'The app and game languages should match so the app reads your journal correctly.',
  'Continuar': 'Continue', 'Se puede cambiar luego en Ajustes › Idioma.': 'You can change it later in Settings › Language.',
  'Cambia al instante, sin reiniciar. Los overlays también.': 'Changes instantly, no restart needed. Overlays too.',
  'Para reconocer nombres de plantas, materiales, mercancías y misiones.': 'To recognise names of plants, materials, commodities and missions.',
  'Automático (recomendado)': 'Automatic (recommended)', 'Detectado en el diario: {idioma}': 'Detected in the journal: {idioma}', 'Sin detectar todavía (abre el juego)': 'Not detected yet (start the game)', 'Forzar': 'Force',
  'Si cambias el idioma dentro del juego, la app lo nota sola y te avisa.': 'If you change the language inside the game, the app notices and warns you.',
  'La app está en {app} pero tu juego está en {juego}. Deben coincidir para leer bien el diario.': 'The app is in {app} but your game is in {juego}. They should match so the journal is read correctly.',
  'Poner la app en {idioma}': 'Switch the app to {idioma}',
  'Idioma, language, español, inglés, english, spanish, juego, diario': 'language, idioma, spanish, english, game, journal',
});
