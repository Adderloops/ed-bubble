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
