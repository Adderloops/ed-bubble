# ED BUBBLE 0.7.0-beta.12: novedades desde la beta.11

La beta.11 (23 de diciembre) tenía el overlay de muestras de exobiología roto. Esta beta lo arregla y reúne todo lo hecho desde entonces: rutas de Spansh, página SRV/RHINO/NOMAD, planetas raros, mucha Minería, nuevos botones y marcos, ventana de Novedades y un buen repaso de la interfaz.

## Nuevo

### Navegación y exploración
- **Rutas de Spansh desde la app.** Navegación › Rutas de Spansh calcula la ruta sin salir de ED BUBBLE: formulario para el **Neutron Plotter** (origen, vías, destino, alcance, Normal/Overcharge) y para el **Galaxy Plotter** (carga, reserva de combustible, tiempo, 6 casillas, algoritmo). Los datos del FSD salen solos del Loadout de tu nave. La ruta se carga en la misma vista y se puede trazar hasta el final o hasta un punto. En la ficha de «Buscar sistema» hay una pestaña **«Ruta de Spansh hasta aquí»** con el destino ya puesto, y «Nueva ruta…» desde el resultado. Esto además arregla el Neutron anterior (Spansh cambió el formato de origen y destino).
- **★ Planetas raros** (pestaña nueva en Navegación). Creas reglas con cualquier dato del escaneo y la app te avisa al entrar en un sistema con un cuerpo que las cumple: clase, atmósfera, vulcanismo, rareza (cuerpos conocidos en Spansh), terraformable, aterrizable, anillos, señales bio/geo, primer descubrimiento, bloqueado por marea, rangos (gravedad, temperatura, presión, masa, radio, distancia) y materiales. El aviso parpadea en su propio color (nunca se esconde tras «+N»), suena en la ventana principal y sale en un **overlay propio** (Ctrl+Alt+P, ajustes en Ajustes › Overlay · Planetas raros). Salta al escanear con el FSS y al entrar en sistemas que Spansh ya conoce; no repite avisos. Opción «Cerca de ti» con los cuerpos más cercanos de la regla. Ajuste preparado **«Valiosas para cartografiar»** (Tierra, agua, amoníaco) y «Metálico terraformable»; el aviso añade **«≈ X M CR al cartografiar»** (aproximado).

### Exobiología
- **Variantes por región.** Nueva pestaña **Variantes** en Exobiología con las variantes de cada planta según la región de la galaxia.
- **Plantas conocidas de Canonn** junto a las de Spansh, indicando la fuente.
- **Overlay de muestras**: arreglado (no salía en la beta.11), y ahora aparece **al pisar un cuerpo con plantas**, sin esperar a la primera muestra: radar con las plantas escaneadas, la marcada y la leyenda. Solo sale con la página Exobiología abierta (o en la Nomad); con una muestra en curso sale siempre. El radar cuenta las plantas ya analizadas del cuerpo.
- **Radar de muestreo que gira con el morro** de la nave.

### Vehículos
- **Página SRV / RHINO / NOMAD** con tres pestañas que se eligen solas según el vehículo desplegado; el botón del menú cambia de nombre. SRV: armas/torreta y controles. RHINO: sesión de minería, acceso a Minería y materiales. NOMAD: altitud y rumbo, Escáner de descubrimiento Mk II (géneros y muestras) y solo faros, visión nocturna y análisis. Sin vehículo, tarjetas explicativas.
- **Un overlay por vehículo**: Nomad → exobiología, Rhino → radar de minería, SRV → ninguno.
- «SRV desplegado» en el menú lateral cabe ahora en una línea.

### Minería (Rhino y nave)
- **Radar de minería** con alcance **Auto / 2 / 5 / 10 km** (botones − y + en la app; **Re Pág / Av Pág** con el overlay a la vista; etiqueta «ALCANCE x km»). Al marcar el borde, el alcance automático abarca la zona entera de minería desde el vehículo que conduces.
- **Overlay del radar** más pequeño por defecto (60 %, hasta 25 % mínimo), sin marco ni fondo, mismo tamaño que el radar de la app y con leyenda de minerales. El barrido ya no se reinicia cada segundo. Opciones de quitar la animación y de «Rumbo arriba» (norte arriba con la flecha girando).
- **Sitios propios sin Skull Mining**: marcas un sitio y se guarda en la app (por sistema y cuerpo), con etiqueta PROPIO y ✕ para borrar; salen en la lista, el radar y el overlay. «Marcar este sitio» solo aparece en el Rhino.
- **Funciones de Skull Mining dentro de la app**: «Guiar a» el sitio rentable más cercano (o el que elijas), con brújula y overlays siguiendo ese destino; botón del ratón en el Rhino (mantener 1 s marca un taladro, doble clic lo deshace; solo Windows y con el juego delante); sin el plugin de EDMC la app graba su propia sesión con el Rhino (no envía nada) y guarda los depósitos minados en Mis sitios; formulario con mineral y taladros rellenados; ficha del sitio elegido (precio, taladros, valor por vuelta, terreno); aviso de zona desconocida en el overlay.
- **Sitios agotados**: tarjeta «Está regenerado: marcar y enviar» (con coordenadas, cantidad y densidad) o «Sigue agotado».
- **Zonas**: cada sitio dice su zona; la zona fijada en el juego sale primero («FIJADA EN EL JUEGO») y la brújula va sola a ella. «Elegir» funciona en cualquier sitio, también agotados, y fija el cuerpo de minería aunque aún estés lejos del planeta. El filtro de zona se quita al cambiar de cuerpo.
- Minerales en español, botón «Taladro colocado aquí» con el color de la skin, y quitar destino de la brújula desde Minería.

### Overlays
- **Posiciones por defecto**: brújula arriba a la derecha y radar de minería justo debajo (configurable en Ajustes).
- Overlay de la brújula solo en la nave (no en SRV), con interruptor propio.
- **Todos los overlays** sin redibujar si no cambia nada y con animaciones continuas.

### Aspecto
- **Botones grandes de acción** en cuatro formas: **placa holográfica, pestaña angular, hexágono y cápsula orbital**, con marco SVG, texturas, hover/armado animados (se desactivan con reducir movimiento). Se eligen en Ajustes › Botones (skins Scify) y en Skin Forge, y se aplican a las acciones de Vuelo, SRV, Cámara, Combate y a las rutas de Comercio y Exploración. Los interruptores hexagonales usan el mismo hexágono.
- **Botones generales** elegibles (placa, pestaña o cápsula) para pestañas, cabeceras, formularios y paginadores, en todas las skins.
- **Marcos de panel**: angular, orbital y modular (Ajustes › Aspecto); también como opciones de Borde en Skin Forge y en la tablet.

### Otros
- **Ventana de Novedades** al abrir la app tras actualizar (también en Ajustes › Puesta a punto o con Ctrl K).
- **Carrier para Twitch**: Ajustes › Carrier para Twitch escribe en un .txt la ubicación del carrier (y el salto programado) para el comando `!carrier` de Streamer.bot; frase editable con etiquetas, vista previa y guía de 3 pasos.
- **Colonización**: el cuadro «Otros materiales necesarios» al elegir una estación, con «+N más» en las filas y «● aquí» en la tabla de materiales.
- **Tutorial**: consejos nuevos en Vuelo, SRV, Estación, Misiones, CMDR y Cámara; Combate explica sus cuatro pestañas.
- **Powerplay**: méritos aproximados junto a los PC que faltan.

## Arreglado
- El overlay de muestras de exobiología no salía (faltaba un archivo en el instalador); la vista previa de Ajustes de Brújula y Muestras enseñaba el overlay de Raven.
- Botones y bordes cortados en muchas pantallas (Minería, menú de las skins Forge, SRV, Vuelo, Equipo, Colonización, Ajustes, Puente, Navegación, CMDR, BGS, Powerplay y modo vertical).
- «undefined» en el consejo de Minería y textos que sobresalían en menú, cabecera y Powerplay.
- Listas paginadas que se salían del panel; el radar del Rhino ya cabe con sus botones y lista.
- Overlay de exobiología saliendo en la página Minería.

## Seguridad y mantenimiento
- El **actualizador comprueba la huella SHA-256** del instalador y que sea un .exe antes de ejecutarlo; si GitHub no da huella, no se instala solo.
- Limpieza de código y archivos sin uso (se ha quitado del todo Touch Portal).
- Pruebas automáticas nuevas: test de desbordes en Chromium real (todas las pantallas, skins y tamaños) y detector de «undefined», «NaN» y textos en inglés.

## Notas
- Lo de Minería, botones y marcos se ha probado con pruebas automáticas y datos simulados, **sin confirmar aún en el juego**: si algo falla, avisad.
- Instalador sin firmar: Windows puede avisar al ejecutarlo.
