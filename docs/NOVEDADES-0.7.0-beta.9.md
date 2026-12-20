# ED BUBBLE 0.7.0-beta.9: novedades desde la beta.8

## Nuevo
- **Colonización con Raven Colonial** (solo lectura): pestaña Raven con tus proyectos activos (casilla para pausar, × para ocultar; los completados se pliegan solos). Los datos del juego se mezclan con los de Raven, así las entregas se ven al momento. «Lista de compra» pasa a llamarse **Materiales Colonización**.
- **Overlay de Materiales Colonización**: ventana aparte, transparente y siempre encima, solo con el juego en primer plano. Sale con el mercado abierto (y al atracar en una obra), con la lista Mercancía · Faltan · A bordo; resalta lo que vende la estación y, si ya llevas lo necesario, colorea las cifras. En una obra enseña lo que pide esa obra según el juego, esté o no en Raven. Ordena los materiales como el mercado del juego (por categoría y nombre). Atajo Ctrl+Alt+O y botón «Probar overlay».
- **Radar de exploración de Minería con el Rhino**: terreno recorrido, centro y borde del sitio. Con **overlay del radar**.
- **Overlays con Marco y Fondo por separado**, posición y tamaño libres, y botón del overlay en todas las pestañas de Colonización.
- **Minería**: guía de taladros con mapa (colocar/quitar/borrar, sitios guardados que vuelven solos al regresar al cuerpo), radar de sitios, modos Rhino/nave, flota configurable en Ajustes, análisis de la sesión con consejos.
- **Exploración** pasa a Navegación: importar rutas de Spansh, SrvSurvey y OD Explorer (CSV/JSON) y trazarlas hasta el final o hasta un punto; **exobiología del sistema** (Spansh) con Copiar y A Órbita.
- **Skin Forge**: 8 skins por capas con 4 variantes de color, selector por grupos y panel de ajustes.
- **Avisos por importancia** en Ajustes (peligro fijo / riesgo / información). El atraque se quita al aterrizar, sin avisos de combustible repetidos, y el peligro nunca queda tras «+N».
- **Indicadores de Estado** compactos con esquinas cortadas y color alternativo por skin.
- Vuelo: al concederse la plataforma tras «Solicitar atraque», pulsar volver atrás cierra el panel.

## Quitado
- Avisos de «oportunidades» de la cabecera (colonización en vivo, deseos, portanaves, bartender).

## Cambios internos
- **Guardado atómico** de los datos y copia de seguridad de los ajustes.
- Vigilante de la ventana activa más robusto.
- `npm start` también desde la carpeta principal.

## Notas
- Pagos de exobiología: tomados de la hoja del Codex; Spansh y las ventas reales mandan.
- Instalador sin firmar: Windows puede avisar al ejecutarlo.
