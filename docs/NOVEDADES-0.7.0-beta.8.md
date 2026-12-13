# ED BUBBLE 0.7.0-beta.8: novedades desde la beta.7

## Nuevo
- **Ir a…** (Ctrl K o el botón de la cabecera): paleta para saltar a cualquier sección o ajuste escribiendo.
- **Ajustes con categorías y buscador**: dos columnas, nueve categorías (en la tablet, las que aplican).
- **Puesta a punto**: ventana de bienvenida en el primer arranque y de novedades tras una actualización con ajustes nuevos; siempre disponible en Ajustes › Puesta a punto.
- **Botones apagados con motivo visible**: Vuelo, SRV y Cámara explican si los controles están cargando, no se pudo leer el .binds o falta una tecla de teclado, con botón a Ajustes › Teclas; Trazar ruta, Exploración y Minería dicen qué falta.
- **Crimen**: página nueva.

## Cambios internos
- Se retira Touch Portal.
- `main.js` y `app.js` troceados en módulos (sin cambios visibles).
- Prueba de humo de la interfaz (jsdom) en `npm test`: 1350 pintados sobre estados, skins y orientaciones.
- Avisos en el registro cuando falla guardar o leer un archivo de datos (antes se perdían en silencio).

## Corregido
- Al cerrar la ventana de Puesta a punto quedaba un velo oscuro que tapaba la app (corregido antes de publicar esta beta).

Instalador sin firmar: Windows puede avisar al ejecutarlo.
