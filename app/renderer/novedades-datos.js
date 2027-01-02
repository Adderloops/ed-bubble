'use strict';
/**
 * Novedades que enseña la ventana «Novedades de ED BUBBLE» (shared/novedades.js) al abrir la app tras actualizar.
 * La más nueva va PRIMERA. Al sacar una versión: añadir su entrada aquí (títulos cortos; detalle en una frase).
 * nuevo / arreglado: listas de [título, detalle].
 */
const NOVEDADES = [
  { v: '0.7.0-beta.14',
    nuevo: [
      ['Overlay Plantas del sistema', 'Planetas con señales biológicas, géneros, valores y barras; se actualiza solo con el FSS/DSS (Ctrl+Alt+S).'],
      ['Plantas recogidas y nuevas', 'Las ya analizadas salen tachadas y las que no tienes en el códex, en violeta.'],
      ['Overlays que no se pisan', 'El que llega después se aparta solo al hueco libre; Ctrl+Alt+G guarda la nueva posición y Ctrl+Alt+Z lo deja como estaba.'],
      ['Muestreo más claro', '«n/3» con bote de tres huecos y, arriba, el aviso de cuánto te falta alejarte para la siguiente muestra.'],
    ],
    arreglado: [
      ['Plantas del sistema', 'Se refresca solo y los escaneos de una especie ya analizada no cuentan como por muestrear.'],
      ['Texto cortado', 'Ya no se pierde la primera letra en los overlays.'],
      ['Radar de muestreo', 'Los anillos ya no se amontonan con alcances de 250 km o más.'],
      ['Ajustes', 'La lista de categorías cabe con la categoría nueva.'],
    ] },
  { v: '0.7.0-beta.13',
    nuevo: [
      ['Puente: Sesión de hoy', 'Créditos, saltos, distancia, ventas de exploración y exobiología, recompensas, minerales, méritos y entregas de la sesión.'],
      ['Equipo: Builds', 'Todos los módulos de la build en el orden del juego, seleccionables, con dónde comprarlos y su ingeniería; la Lista de deseos va dentro.'],
      ['Equipo: Ruta de ingenieros', 'Qué ingenieros visitar y en qué orden, con módulo, grado y experimental en cada parada.'],
      ['Importar builds de EDMH', 'Enlaces link.edomh.nl o edomh: pegados desde «copy ship to clipboard».'],
      ['Aviso «Buscando…»', 'Círculo y barra en todas las búsquedas de Spansh, con aviso si tarda más de 6 s.'],
      ['Radar de plantas', 'Alcance automático y distancia a la planta marcada en el overlay de muestras.'],
      ['Spansh y arranque más ágiles', 'Reintento rápido, rutas que se consultan antes y overlays que se crean tras la ventana principal.'],
    ],
    arreglado: [
      ['Equipo: lo comprado', 'Se marca bien lo ya comprado, también antes de cerrar Outfitting.'],
      ['Atracar tras trazar ruta a un ingeniero', 'Ya no sale «Error al pintar Equipo».'],
      ['Ruta de ingenieros', 'Ya no te manda a Colonia desde la burbuja.'],
      ['Minería: Zona', 'El formulario «Marcar este sitio» ya no rompe la pantalla.'],
      ['Pantallas al refrescar', 'No se pierde lo escrito sin guardar (flota, skin, mineral).'],
      ['Importar ruta de Spansh', 'El formulario se cierra al importar.'],
    ] },
  { v: '0.7.0-beta.12',
    nuevo: [
      ['Rutas de Spansh desde la app', 'Neutron y Galaxy Plotter con formulario, sin salir de Navegación.'],
      ['★ Planetas raros', 'Reglas propias, aviso al entrar en el sistema y overlay (Ctrl+Alt+P), con valor aproximado al cartografiar.'],
      ['Exobiología: variantes y Canonn', 'Pestaña Variantes por región y plantas conocidas de Canonn junto a las de Spansh.'],
      ['Overlay de muestras', 'Sale al pisar un cuerpo con plantas y el radar gira con el morro de la nave.'],
      ['Página SRV / RHINO / NOMAD', 'Tres pestañas según el vehículo y un overlay por vehículo.'],
      ['Minería: radar con alcance', 'Auto, 2, 5 o 10 km (Re Pág / Av Pág), overlay más pequeño y sin marco.'],
      ['Minería: sitios propios', 'Marca tus sitios sin Skull Mining; salen en lista, radar y overlay.'],
      ['Minería: Skull Mining dentro', 'Guiar al sitio rentable, taladros con el ratón, sesión del Rhino, ficha del sitio y aviso de sitios regenerados.'],
      ['Botones grandes de acción', 'Placa, pestaña, hexágono y cápsula con animaciones; botones generales elegibles en Ajustes y Skin Forge.'],
      ['Marcos de panel', 'Angular, orbital y modular en Ajustes › Aspecto.'],
      ['Carrier para Twitch', 'Archivo de texto con la ubicación del carrier para el comando !carrier.'],
      ['Colonización', 'Otros materiales necesarios de la estación elegida.'],
      ['Ventana de Novedades', 'Sale sola tras actualizar; también en Ajustes › Puesta a punto o Ctrl K.'],
      ['Tutorial y Powerplay', 'Consejos en más páginas y méritos aproximados junto a los PC que faltan.'],
    ],
    arreglado: [
      ['Overlay de exobiología', 'No salía en la beta.11; ahora solo con la página Exobiología abierta.'],
      ['Botones y textos cortados', 'Revisión en todas las páginas, skins y tamaños.'],
      ['Vista previa de Ajustes', 'Enseñaba el overlay de Raven en lugar del suyo.'],
      ['Minería', 'Sin «undefined» y con los minerales en español.'],
      ['Actualizador', 'Comprueba la huella SHA-256 del instalador antes de ejecutarlo.'],
    ] },
  { v: '0.7.0-beta.11',
    nuevo: [
      ['Exobiología: marcar plantas', 'La brújula te lleva a la última planta que marques.'],
      ['Tus escaneos', 'Lista de las plantas que has escaneado, con filtros y orden.'],
      ['Overlay Brújula (Ctrl+Alt+B)', 'La brújula sobre el juego, hacia tu destino de superficie.'],
      ['Overlay Muestras (Ctrl+Alt+E)', 'Radar de muestreo con el morro de la nave marcado.'],
    ],
    arreglado: [
      ['Plantas sin muestrear', 'Ahora salen en el radar y en la lista.'],
      ['Fuentes de los overlays', 'El instalador no las copiaba.'],
    ] },
  { v: '0.7.0-beta.10',
    nuevo: [
      ['Tutorial interactivo', 'Introducción al abrir la app y consejos en cada página.'],
      ['Colonización: búsqueda doble', 'Estaciones que venden dos materiales a la vez.'],
      ['Colonización con Raven', 'Misma selección de proyectos que en Raven y SrvSurvey.'],
    ],
    arreglado: [
      ['Tablet y PC en Vuelo', 'El destino final se comparte entre los dos.'],
      ['Raven', 'Si falla la lectura, reintenta solo.'],
    ] },
  { v: '0.7.0-beta.9',
    nuevo: [
      ['Colonización con Raven Colonial', 'Tus proyectos activos, en solo lectura.'],
      ['Overlay de Materiales Colonización', 'Lista de lo que falta, sobre el juego.'],
      ['Minería', 'Guía de taladros, radar de sitios y análisis de la sesión.'],
      ['Skin Forge', '8 skins por capas con 4 variantes de color.'],
    ],
    arreglado: [] },
];

/**
 * Las mismas notas en inglés, por versión (misma forma y MISMO número de elementos que arriba; un test lo comprueba).
 * Al sacar una versión: escribir su entrada en NOVEDADES (español) Y en NOVEDADES_EN (inglés).
 * Con la app en inglés se enseña esta; si faltara una versión, se enseñaría en español.
 */
const NOVEDADES_EN = {
  '0.7.0-beta.14': {
    nuevo: [
      ['System plants overlay', 'Planets with biological signals, genera, values and bars; it updates by itself with FSS/DSS (Ctrl+Alt+S).'],
      ['Collected and new plants', 'Already analysed ones are crossed out, and those missing from your codex are shown in purple.'],
      ['Overlays that do not overlap', 'The one that arrives later moves itself to the free spot; Ctrl+Alt+G saves the new position and Ctrl+Alt+Z puts it back.'],
      ['Clearer sampling', '«n/3» with a three-slot jar and, at the top, how far you still need to move for the next sample.'],
    ],
    arreglado: [
      ['System plants', 'It refreshes by itself and scans of an already analysed species no longer count as pending.'],
      ['Cut-off text', 'The first letter is no longer lost in overlays.'],
      ['Sampling radar', 'Rings no longer pile up with ranges of 250 km or more.'],
      ['Settings', 'The category list fits with the new category.'],
    ] },
  '0.7.0-beta.13': {
    nuevo: [
      ['Bridge: Today\'s session', 'Credits, jumps, distance, exploration and exobiology sales, bounties, minerals, merits and deliveries of the session.'],
      ['Equipment: Builds', 'All the build\'s modules in game order, selectable, with where to buy them and their engineering; the Wish list lives inside.'],
      ['Equipment: Engineer route', 'Which engineers to visit and in what order, with module, grade and experimental at each stop.'],
      ['Import EDMH builds', 'link.edomh.nl or edomh: links pasted from «copy ship to clipboard».'],
      ['«Searching…» notice', 'Circle and bar in every Spansh search, with a warning if it takes longer than 6 s.'],
      ['Plant radar', 'Automatic range and distance to the marked plant in the samples overlay.'],
      ['Faster Spansh and startup', 'Quick retry, routes queried earlier and overlays created after the main window.'],
    ],
    arreglado: [
      ['Equipment: what you bought', 'What you already bought is marked correctly, even before closing Outfitting.'],
      ['Docking after plotting a route to an engineer', '«Error painting Equipment» no longer appears.'],
      ['Engineer route', 'It no longer sends you to Colonia from the bubble.'],
      ['Mining: Zone', 'The «Mark this spot» form no longer breaks the screen.'],
      ['Screens on refresh', 'Unsaved input is no longer lost (fleet, skin, mineral).'],
      ['Import Spansh route', 'The form closes after importing.'],
    ] },
  '0.7.0-beta.12': {
    nuevo: [
      ['Spansh routes from the app', 'Neutron and Galaxy Plotter with a form, without leaving Navigation.'],
      ['★ Rare planets', 'Your own rules, a warning on entering the system and an overlay (Ctrl+Alt+P), with approximate value when mapping.'],
      ['Exobiology: variants and Canonn', 'Variants tab by region and Canonn\'s known plants alongside Spansh\'s.'],
      ['Samples overlay', 'It appears when you land on a body with plants and the radar turns with the ship\'s nose.'],
      ['SRV / RHINO / NOMAD page', 'Three tabs depending on the vehicle and one overlay per vehicle.'],
      ['Mining: radar with range', 'Auto, 2, 5 or 10 km (Page Up / Page Down), smaller overlay with no frame.'],
      ['Mining: your own sites', 'Mark your sites without Skull Mining; they show in the list, radar and overlay.'],
      ['Mining: Skull Mining inside', 'Guide to the profitable site, drills with the mouse, Rhino session, site sheet and a notice for regenerated sites.'],
      ['Big action buttons', 'Plate, tab, hexagon and capsule with animations; general buttons selectable in Settings and Skin Forge.'],
      ['Panel frames', 'Angular, orbital and modular in Settings › Look.'],
      ['Carrier for Twitch', 'Text file with the carrier\'s location for the !carrier command.'],
      ['Colonisation', 'Other materials needed by the chosen station.'],
      ['News window', 'Shows itself after updating; also in Settings › Setup or Ctrl K.'],
      ['Tutorial and Powerplay', 'Tips on more pages and approximate merits next to the missing CP.'],
    ],
    arreglado: [
      ['Exobiology overlay', 'It did not show in beta.11; now only with the Exobiology page open.'],
      ['Cut-off buttons and texts', 'Reviewed on every page, skin and size.'],
      ['Settings preview', 'It showed the Raven overlay instead of its own.'],
      ['Mining', 'No «undefined» and with minerals in Spanish.'],
      ['Updater', 'It checks the installer\'s SHA-256 fingerprint before running it.'],
    ] },
  '0.7.0-beta.11': {
    nuevo: [
      ['Exobiology: mark plants', 'The compass takes you to the last plant you mark.'],
      ['Your scans', 'List of the plants you have scanned, with filters and sorting.'],
      ['Compass overlay (Ctrl+Alt+B)', 'The compass over the game, towards your surface destination.'],
      ['Samples overlay (Ctrl+Alt+E)', 'Sampling radar with the ship\'s nose marked.'],
    ],
    arreglado: [
      ['Unsampled plants', 'They now show in the radar and in the list.'],
      ['Overlay fonts', 'The installer did not copy them.'],
    ] },
  '0.7.0-beta.10': {
    nuevo: [
      ['Interactive tutorial', 'Introduction when opening the app and tips on every page.'],
      ['Colonisation: double search', 'Stations that sell two materials at once.'],
      ['Colonisation with Raven', 'The same project selection as in Raven and SrvSurvey.'],
    ],
    arreglado: [
      ['Tablet and PC in Flight', 'The final destination is shared between both.'],
      ['Raven', 'If reading fails, it retries by itself.'],
    ] },
  '0.7.0-beta.9': {
    nuevo: [
      ['Colonisation with Raven Colonial', 'Your active projects, read-only.'],
      ['Colonisation Materials overlay', 'List of what is missing, over the game.'],
      ['Mining', 'Drill guide, site radar and session analysis.'],
      ['Skin Forge', '8 layered skins with 4 colour variants.'],
    ],
    arreglado: [] },
};
