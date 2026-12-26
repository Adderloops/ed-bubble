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
  puente: [
    { sel: '#rail', title: 'Tus secciones', html: 'Aquí están todas las páginas. Además <b>la app salta sola</b> a la que toca según lo que haces en el juego (vuelo, atraque, minería…). Se puede apagar en Ajustes.' },
    { sel: '#hdr-goto', title: 'Ir a…', html: 'Busca cualquier sección, pestaña, ajuste o acción escribiendo, o con <b>Ctrl+K</b>. Es la forma más rápida de llegar a donde quieras.' },
    { sel: '#hdr-alerts', title: 'Avisos', html: 'Aquí salen los avisos de la cabecera: el peligro va siempre primero y lo que no cabe se resume en un chip <b>+N</b> que puedes pulsar.' },
    { sel: '#hdr-settings', title: 'Ajustes', html: 'Skins, avisos, overlays, la tablet y la <b>Puesta a punto</b> (aquí puedes repetir este tutorial).' },
  ],
  controles: [
    { sel: '[data-binds="auto"]', title: 'Tus teclas, leídas solas', html: 'La app lee el esquema activo de Elite (el archivo .binds) y sabe qué tecla pulsar para cada botón. <b>No tienes que configurar nada a mano.</b>' },
    { sel: '[data-binds="reload"]', title: 'Volver a leer', html: 'Si cambias una tecla en el juego, pulsa <b>Volver a leer</b> para que la app lo sepa. Las acciones sin tecla salen marcadas.' },
    { sel: '[data-binds="import"]', title: 'Importar un .binds', html: 'Si usas otro archivo de controles, impórtalo desde aquí. «Usar el esquema activo» vuelve al del juego.' },
  ],
  equipo: [
    { sel: '[data-bimport]', title: 'Importar una nave', html: 'Pega o importa un build (por ejemplo de EDSY o Coriolis) para tenerlo guardado y compararlo con tu nave actual.' },
    { sel: '[data-eqact="eng"]', title: 'Ver ingeniero', html: 'En cada módulo, <b>Ver ingeniero</b> te dice quién lo mejora y dónde está.' },
    { sel: '[data-eqact="buy"]', title: 'Dónde comprarlo', html: 'Busca estaciones que lo vendan, ordenadas <b>más cerca</b> o <b>más barato</b>, y con opción de plataforma L.' },
  ],
  ingenieros: [
    { sel: '[data-engkind]', title: 'Nave o traje', html: 'Cambia entre las mejoras de nave y las de traje y armas a pie.' },
    { sel: '[data-engrecipe]', title: 'Recetas y materiales', html: 'Elige una mejora y verás qué materiales necesita, cuáles tienes y cuántas tiradas puedes hacer con lo que llevas.' },
  ],
  powerplay: [
    { sel: '[data-pptrack]', title: 'Seguir un sistema', html: 'Pulsa <b>Seguir</b> para vigilar el sistema donde estás: la app anota sus cambios de Powerplay y BGS.' },
    { sel: '[data-goto="comercio"]', title: 'Abrir en Comercio', html: 'Salta a Comercio con la mercancía o el sistema ya elegidos.' },
  ],
  crimen: [
    { sel: '[data-cleansearch]', title: 'Buscar Record Cleaner', html: 'Busca con Spansh las estaciones con <b>Underworld Contact</b> más cercanas, para limpiar tu historial. Puedes filtrar por tipo de estación.' },
    { sel: '[data-trplot]', title: 'Trazar ruta', html: 'Traza la ruta hasta la estación elegida (necesita las teclas asignadas en el juego).' },
  ],
  exobiologia: [
    { sel: '[data-exoright="sys"]', title: 'Este sistema', html: 'Qué especies puede haber en cada cuerpo y su <b>valor posible</b>. El rango se afina al escanear.' },
    { sel: '[data-exoright="spansh"]', title: 'Datos de Spansh', html: 'Lo que Spansh ya conoce del sistema. <b>Copiar</b> deja los datos listos y <b>A Órbita</b> fija el destino en la brújula.' },
    { sel: '[data-exoright="near"]', title: 'Cerca de ti', html: 'Lo que otros comandantes han registrado en el Códice cerca (datos EDDN).' },
  ],
  orbita: [
    { sel: '[data-navpick]', title: 'Destino de la brújula', html: 'Elige el destino que da el juego o escríbelo tú a mano. Con un destino fijado, la brújula apunta hacia él.' },
    { sel: '[data-coord]', title: 'Pegar coordenadas', html: '<b>Pegar</b> toma las coordenadas que tengas copiadas (por ejemplo de Spansh) y las fija como destino.' },
  ],
  apie: [
    { sel: '[data-locksrc]', title: 'Mochila, taquilla y mejoras', html: 'Cambia entre tu <b>mochila</b>, la <b>taquilla</b> y las <b>mejoras</b> de traje y armas.' },
    { sel: '[data-modtarget]', title: 'Mejoras de ingeniero', html: 'Las ranuras de mejora son una por grado a partir de G2. Los materiales salen como «tienes X, hacen falta Y».' },
  ],
  combate: [
    { sel: '[data-cbtab="cobrar"]', title: 'Por cobrar', html: 'Lo que has ganado en combate y aún no has cobrado, para que no se te olvide pasar por la oficina.' },
    { sel: '[data-cbtab="masacre"]', title: 'Masacres', html: 'El avance de tus misiones de masacre: cuántas bajas llevas de las que hacen falta.' },
    { sel: '[data-cbtab="conflictos"]', title: 'Conflictos', html: 'Las zonas de conflicto del sistema donde estás.' },
    { sel: '[data-cbtab="cerca"]', title: 'Cerca de ti', html: 'Zonas de combate, RES y balizas comprometidas que otros comandantes han detectado cerca (datos EDDN).' },
  ],
  vuelo: [
    { sel: '.ind-grid', title: 'Estado de la nave', html: 'Cuadros con lo que el juego dice ahora. Con «solo activos» (Ajustes › Pantalla) solo se ven los encendidos.' },
    { sel: '.tg-grid [data-act]', title: 'Interruptores', html: 'Pulsa uno y ED BUBBLE <b>pulsa su tecla en el juego</b> (tren de aterrizaje, luces, hardpoints…). Se enciende cuando el juego lo confirma. Si salen apagados, faltan teclas: mira <b>Controles</b>.' },
    { sel: '[data-act="dock"]', title: 'Solicitar atraque', html: 'Pide permiso de atraque. Cuando te lo conceden aparece la plataforma; pulsar volver atrás cierra el panel.' },
    { sel: ['[data-act="eject"]', '[data-act="heatsink"]'], title: 'Acciones', html: 'Disipador, modo silencioso, expulsar carga, siguiente sistema… Cada botón muestra su tecla. Algunas acciones piden confirmar: púlsalas otra vez.' },
  ],
  srv: [
    { sel: '.ind-grid', title: 'Estado del SRV', html: 'Freno de mano, asistencia, torreta… tal como los marca el juego.' },
    { sel: '.ctl[data-act]', title: 'Controles del SRV', html: 'Luces, cosechador y demás: pulsa y ED BUBBLE pulsa la tecla en el juego.' },
    { sel: '[data-srvto]', title: 'Brújula', html: '<b>A la nave</b> apunta a tu nave aparcada y <b>Al destino</b>, al que hayas fijado. Es la misma brújula de Órbita.' },
    { sel: ['[data-goto="mineria"]', '[data-goto="exobiologia"]'], title: 'Saltos rápidos', html: 'Desde aquí abres <b>Minería</b> o <b>Exobiología</b> según lo que vayas a hacer con el SRV.' },
  ],
  estacion: [
    { sel: '#screen .pn', title: 'Dónde estás atracado', html: 'Servicios, plataformas, economías, gobierno y facción de la estación, su mercado y, si lo hay, el objetivo comunitario.' },
  ],
  misiones: [
    { sel: '[data-mi^="type:"]', title: 'Filtros', html: 'Filtra por <b>tipo</b> y por <b>recompensa</b> (dinero, reputación, influencia, materiales) y ordena por las que <b>caducan antes</b> o las de <b>mayor pago</b>.' },
    { sel: '[data-mipick]', title: 'Tus misiones', html: 'En rojo, las que caducan en menos de 1 h. «Entrégala» marca las ya cumplidas. <b>Pulsa una</b> y abajo puedes trazar la ruta a su destino.' },
    { sel: ['[data-trplot]', '[data-mipick]'], title: 'Trazar ruta y copiar', html: '<b>Trazar ruta</b> abre el mapa del juego y la traza (necesita las teclas asignadas). <b>Copiar sistema</b> lo deja listo para pegar en el mapa galáctico.' },
  ],
  cmdr: [
    { sel: '#screen .pn', title: 'Tu ficha de comandante', html: 'Rangos y progreso, reputación con las superpotencias, finanzas, estadísticas y registro de tu diario.' },
    { sel: '[data-cmdrstat]', title: 'Estadísticas', html: 'Pasa las páginas con <b>‹ ›</b> para ver todas las estadísticas del juego.' },
  ],
  camara: [
    { sel: ['[data-act="cam_ship"]', '[data-act="cam_foot"]', '[data-act="cam_srv"]'], title: 'Abrir la cámara', html: 'Abre la cámara de lo que llevas (nave, a pie o SRV). <b>Anterior</b> y <b>Siguiente</b> cambian de posición y <b>Salir</b> la cierra.' },
    { sel: '[data-act="cam_1"]', title: 'Cámaras fijas', html: 'Las diez posiciones de la cámara de la nave. Desde cualquiera puedes pasar a la cámara libre.' },
    { sel: '[data-act="cam_free"]', title: 'Cámara libre', html: 'Muévela por donde quieras con la nave parada. <b>Fijar a la nave</b> la hace viajar con ella; <b>Fijar al mundo</b>, quedarse en su sitio.' },
    { sel: '#screen aside', title: 'Ayuda y teclas', html: 'Los pasos para empezar y las teclas de tu preset. Captura de pantalla: <b>F10</b> (Alt+F10 en alta resolución).' },
  ],
  carrier: [
    { sel: '[data-fctab]', title: 'Tu carrier y los de otros', html: 'Tu carrier y los que sigues. Un portanaves seguido te avisa cuando <b>cambia de sistema</b>.' },
    { sel: '[data-fcfollowadd]', title: 'Seguir uno', html: 'Escribe su indicativo (el de tu flota o un amigo) y pulsa <b>Seguir</b>.' },
  ],
  utilidades: [
    { sel: '[data-calctab]', title: 'Tres cálculos', html: '<b>Distancia</b> entre sistemas, <b>alcance de salto</b> con tu nave y <b>tiempo de viaje</b>. Cambia de pestaña aquí.' },
    { sel: '[data-calcgo]', title: 'Calculadora', html: 'Calcula <b>distancia</b>, <b>alcance de salto</b> y <b>tiempo de viaje</b>, y puede usar lo que llevas en la bodega.' },
    { sel: '[data-linkact="new"]', title: 'Tus enlaces', html: 'Añade tus propios enlaces a webs o programas, con su icono. <b>Editar</b> los reordena y borra.' },
  ],
};
