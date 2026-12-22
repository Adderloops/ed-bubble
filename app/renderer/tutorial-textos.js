'use strict';

/* ---------- Tutorial: textos de los consejos de cada página ----------
   Un consejo = { sel, title, html }. `sel` es el selector CSS del control que se señala (el primero que esté visible); si no está en
   pantalla (por ejemplo, el overlay en la tablet o una lista vacía) el consejo se salta solo. Sin `sel`, el consejo sale centrado. `n: 2` señala los dos primeros controles que cumplan el selector. `sel` puede ser una lista (orden de preferencia; el último, un control que siempre esté).
   Para añadir una página: una entrada más aquí con el id de la sección. Si cambias un texto de forma importante, sube TUT_VERSION
   y lo verán de nuevo quienes ya lo habían visto (solo las páginas que cambian de versión en TUT_PAGE_VERSION). */
const TUT_VERSION = 1;
const TUT_PAGE_VERSION = {}; // id de sección → versión de sus consejos (1 si no aparece)

const TUT_TIPS = {
  colonizacion: [
    { sel: '[data-ravtoggle], [data-depot]', title: 'Tus obras', html: 'Cada pestaña es una construcción tuya. La <b>casilla</b> de al lado decide si cuenta en el overlay y en <b>Materiales Colonización</b>: solo cuenta lo que tú marcas, nunca entra nada solo.' },
    { sel: '[data-mat]', title: 'Qué te falta', html: 'La columna <b>Faltan</b> es lo que aún hay que entregar. En cian, lo que ya llevas <b>a bordo</b>. <b>Pulsa un material</b> y el panel de la derecha busca dónde comprarlo.' },
    { sel: '[data-mat]', n: 2, title: 'Dos materiales a la vez', html: 'Pulsa uno (<b>①</b> ámbar) y <b>mantén pulsado ~0,4 s</b> otro (<b>②</b> cian; vale ratón o dedo). Solo salen las estaciones que venden <b>los dos</b>, con stock y precio de cada uno. Un toque normal vuelve a uno solo.' },
    { sel: ['[data-mkf="smart"]', '[data-colaside="buy"]'], title: '⚡ Optimizado', html: 'Deja solo estaciones <b>orbitales</b> a las que llegas <b>y</b> de las que vuelves de un solo salto con la bodega llena. Las ordena por distancia a la estrella de llegada y, si empatan, por precio.' },
    { sel: ['[data-mkplot]', '[data-depotplot]', '[data-colaside="buy"]'], title: 'Trazar ruta', html: '<b>Trazar ruta</b> abre el mapa del juego y la traza hasta la estación elegida. <b>Trazar ruta de vuelta</b> te devuelve a la obra con la bodega cargada. Necesita las teclas asignadas en el juego (Ajustes › Teclas).' },
    { sel: '[data-set="overlay.enabled"]', title: 'Overlay sobre el juego', html: 'Actívalo aquí (atajo <b>Ctrl+Alt+O</b>) y verás la lista de materiales sobre Elite al abrir el mercado. El <b>⚙</b> cambia posición, tamaño, marco y fondo.' },
    { sel: '[data-colaside="live"]', title: 'Más pestañas', html: '<b>En vivo</b>: mercados que se actualizan ahora y botón para vigilar sistemas. <b>A bordo</b>: tu bodega y qué pide la obra. <b>Entregas</b>: lo entregado en esta sesión.' },
    { sel: '[data-colmode="plan"]', title: 'Planificar', html: 'Antes de empezar una obra, aquí ves las mercancías de referencia de cada tipo de construcción y cuántos viajes necesitas con tu bodega.' },
  ],
  comercio: [
    { sel: '[data-trtab]', title: 'Tus pestañas de comercio', html: 'Tu bodega, rutas y la búsqueda de dónde comprar. Cada una trabaja con lo que llevas y con los datos de la galaxia.' },
    { sel: '[data-trwhere]', title: 'Dónde venderlo', html: 'Pulsa una mercancía para ver las estaciones donde la compran con buen margen (al menos un <b>40 %</b> sobre lo que pagaste).' },
    { sel: '[data-trbuypick]', title: 'Comprar varias mercancías', html: 'Elige hasta <b>5</b>: salen solo las estaciones que venden <b>todas</b>. El precio es la suma de 1 t de cada una y el stock, el más bajo.' },
    { sel: ['[data-trbuyf="smart"]', '[data-trtab]'], title: '⚡ Optimizado', html: 'Solo estaciones orbitales con stock para llenar tu bodega, a las que llegas y de las que vuelves de un salto con la bodega llena.' },
  ],
  navegacion: [
    { sel: '[data-navtab]', title: 'Cuatro herramientas', html: 'Tu <b>ruta</b>, el <b>sistema</b> que buscas, <b>Spansh</b> (rutas, importar archivos) y la <b>exploración</b> con exobiología del sistema.' },
    { sel: '[data-routeimport]', title: 'Importar una ruta', html: 'Carga un CSV o JSON de Spansh, SrvSurvey u OD Explorer y trázala hasta el final o hasta un punto.' },
    { sel: '[data-plot]', title: 'Trazar ruta', html: 'Abre el mapa galáctico y traza la ruta hasta el sistema elegido. Necesita las teclas asignadas en el juego.' },
    { sel: '[data-link="inara"]', title: 'Más datos', html: 'Abre el sistema en Inara o Spansh en tu navegador. <b>Copiar</b> deja el nombre listo para pegarlo en el mapa galáctico.' },
  ],
  bgs: [
    { sel: '[data-bgs="tick"]', title: 'El tick', html: 'El tick es el momento en que la galaxia actualiza la influencia. La app lo consulta cada 10 min y reparte lo que haces por facción y sistema.' },
    { sel: '[data-bgs="my"]', title: 'Tu facción', html: 'Márcala como <b>mi facción</b>: se resalta y te dice a cuántos puntos está de la primera.' },
    { sel: '[data-bgs="scen"]', title: 'Escenarios a mano', html: 'Los escenarios de instalación espacial no los registra el juego: anótalos aquí con <b>+1 / −1</b>.' },
    { sel: '[data-bgs="copy"]', title: 'Informe', html: '<b>Copiar</b> el informe o <b>enviarlo a Discord</b> (el webhook se configura en el PC). Con el envío automático sale solo al terminar cada tick.' },
  ],
  mineria: [
    { sel: '[data-minetab]', title: 'Nave o Rhino', html: 'La página cambia según estés en la nave o en el Rhino. Con el Rhino desplegado ves la guía de taladros y el radar de exploración.' },
    { sel: '[data-rig="add"]', title: 'Guía de taladros', html: '<b>Colocar</b> marca un taladro en el mapa; quitar y borrar lo deshacen. Al volver a un cuerpo, los sitios guardados reaparecen solos como «a instalar».' },
    { sel: '[data-explore="center"]', title: 'Radar de exploración', html: 'Con el Rhino desplegado, marca el <b>centro</b> del sitio y luego el <b>borde</b>: el radar enseña lo recorrido y el % del sitio.' },
    { sel: '[data-set="radarOverlay.enabled"]', title: 'Overlay del radar', html: 'Pon el radar sobre el juego (atajo <b>Ctrl+Alt+R</b>) y ajusta posición y tamaño con el ⚙.' },
    { sel: '[data-skull], [data-mark]', title: 'Flota Skull', html: 'Esto solo aparece si perteneces a la flota Skull y la configuras en Ajustes. Desde aquí marcas sitios para la flota.' },
  ],
};
