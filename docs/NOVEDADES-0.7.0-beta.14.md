# ED BUBBLE 0.7.0-beta.14: novedades desde la beta.13

Beta centrada en los overlays de exobiología: nuevo overlay «Plantas del sistema», overlays que ya no se pisan entre sí y muestreo más claro.

## Nuevo

### Overlays
- **Plantas del sistema** (ventana aparte, opción en Ajustes, Ctrl+Alt+S): los cuerpos con señales biológicas, con sus géneros, barras de valor y valor mínimo-máximo. Se actualiza solo con el FSS/DSS. El planeta actual sale desplegado (franja con nombre y valor total grandes, plantas debajo) y el resto en una línea; en órbita o con un planeta seleccionado habla solo de ese planeta, y en el espacio, de todos. Si hay un muestreo en curso, sale dentro del mismo overlay.
- **Plantas ya recogidas**: cada género ya analizado sale tachado (nombre y valor).
- **Plantas que no tienes en el códex**: se marcan en violeta (especie sin descubrir en la región o entrada nueva).
- **Overlays que no se pisan**: el que llega después se aparta solo al hueco libre más cercano (o se encoge si no cabe), con aviso de 20 s en el juego. Atajos: Ctrl+Alt+G guarda la nueva posición y Ctrl+Alt+Z los deja como estaban. En Ajustes › Overlay · Disposición hay un interruptor «Evitar que los overlays se solapen» (activado).

### Muestreo
- El overlay de muestras pierde el resumen del planeta (ahora está en Plantas del sistema).
- «n/3» resaltado con un bote de tres huecos; el aviso de cuánto te falta alejarte para la siguiente muestra va arriba, con el nombre de la planta en la línea del bote.

## Arreglado
- Plantas del sistema no se actualizaba hasta cambiar algo: ahora pide el estado cada segundo.
- Escaneos de una especie ya analizada contaban como por muestrear.
- Se cortaba la primera letra del texto en algunos overlays.
- El radar de muestreo amontonaba los anillos de distancia con alcances de 250 km o más.
- Filas repetidas de «analizada» y pie de «más cercana» con planta marcada en el overlay de muestras.
- Ajustes: la lista de categorías ya cabe con la categoría nueva.
- Ningún overlay se queda congelado y al saltar de sistema no queda nada del anterior.
