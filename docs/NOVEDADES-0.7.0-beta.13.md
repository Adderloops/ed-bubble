# ED BUBBLE 0.7.0-beta.13: novedades desde la beta.12

Beta de arreglos con algunas mejoras: la página Equipo renovada, el panel «Sesión de hoy» en el Puente, el aviso «Buscando…» y varios fallos corregidos.

## Nuevo

### Puente
- **Sesión de hoy**: panel bajo la ruta con créditos ganados, saltos y distancia, exploración y exobiología vendidas, recompensas, minerales refinados, méritos y entregas. Solo salen las cifras con actividad; se pone a cero al cargar partida y, si el último diario es de hace más de 18 h, se titula «Última sesión».

### Equipo
- **Builds**: todos los módulos de la build en tres columnas, en el orden del juego y seleccionables; a la derecha, dónde comprar el elegido. Cada módulo sale como Puesto, Comprar, Quitar o Ingeniería, con «Toda la build» o «Solo lo que falta». La Lista de deseos está ahora dentro de Builds.
- **Ruta de ingenieros**: qué ingenieros visitar y en qué orden (menor recorrido, empezando donde estás), con módulo, grado y experimental en cada parada. Solo usa ingenieros de tu zona; si el grado pedido solo lo da uno de la otra zona, se hace aquí el más alto posible y la pantalla lo dice.
- **Importar builds de EDMH** (enlace link.edomh.nl o edomh:), con módulos en el orden del juego y su ingeniería en la lista de deseos.
- Lo comprado, vendido, guardado o movido en Outfitting se marca al momento.

### Spansh y arranque
- **Aviso «Buscando…»** igual en todas las búsquedas de Spansh: círculo que gira, barra y, pasados 6 s, «Spansh tarda más de lo normal…».
- **Spansh más ágil**: reintento rápido en consultas colgadas, volcado del sistema en paralelo, rutas que se consultan antes y pausa al escribir de 200 ms.
- **Arranque más rápido**: los 5 overlays se crean cuando la ventana principal ya ha cargado, y el registro anota los tiempos.

### Exobiología
- **Radar de plantas con alcance automático** (250 m, 500 m, 1, 2,5, 5, 10 km…) según la planta marcada o la más cercana.
- El overlay de muestras dice la **distancia a la planta marcada**.

## Arreglado
- «Error al pintar Equipo» (y Estación en la tablet) al atracar tras trazar ruta a un ingeniero.
- Equipo no marcaba lo ya comprado.
- La ruta de ingenieros mandaba a Colonia estando en la burbuja.
- Minería: el campo Zona de «Marcar este sitio» rompía la pantalla.
- Al refrescar una pantalla se perdía lo escrito sin guardar (URL y clave de la flota, nombre de skin, mineral).
- Importar una ruta de Spansh dejaba el formulario abierto y no se veía la ruta.
