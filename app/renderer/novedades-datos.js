'use strict';
/**
 * Novedades que enseña la ventana «Novedades de ED BUBBLE» (shared/novedades.js) al abrir la app tras actualizar.
 * La más nueva va PRIMERA. Al sacar una versión: añadir su entrada aquí (títulos cortos; detalle en una frase).
 * nuevo / arreglado: listas de [título, detalle].
 */
const NOVEDADES = [
  { v: '0.7.0-beta.12',
    nuevo: [
      ['Rutas de Spansh desde la app', 'Neutron y Galaxy Plotter con formulario, sin salir de Navegación.'],
      ['Overlay de muestras de exobiología', 'Sale al pisar un cuerpo con plantas, con radar y leyenda.'],
      ['Página SRV/RHINO/NOMAD', 'Con su overlay por vehículo.'],
    ],
    arreglado: [
      ['Overlay de exobiología', 'No salía en la beta.11.'],
      ['Vista previa de Ajustes', 'Enseñaba el overlay de Raven en lugar del suyo.'],
      ['Textos cortados', 'Menú, cabecera y Powerplay.'],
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
