# ED BUBBLE · Bugfixes

Errores encontrados en las versiones publicadas y versión en la que se corrigen.

- **Versión actual publicada:** 0.7.0-beta.6 (etiqueta `v0.7.0-beta.6` en GitHub; instalador compilado el 03-12-2026): incluye #26 a #74 (ver `beta/NOTAS-0.7.0-beta.6.md`).
- **Versión anterior:** 0.7.0-beta.5 (27-11-2026)
- **En preparación:** 0.7.0-beta.7: incluye #75 a #128 (salvo los que sigan «Abierto»), corregidos el 04-12-2026 por el agente ed-bubble-dev después de compilar la beta.6. Resumen para las notas: `beta/NOVEDADES-desde-0.7.0-beta.6.md`. Todos en estado «Corregido» hasta que se publiquen.

Estados: **Abierto** (anotado, sin corregir) · **Corregido** (hecho en el repo, pendiente de publicar) · **Publicado** (incluido en una versión publicada).

| # | Error | Informado por | Encontrado en | Corregido en | Estado |
|---|-------|---------------|---------------|--------------|--------|
| 1 | Estación › Ingenieros mezcla los de naves y los de a pie, y parece que no están todos en grado 5 | Specter A.G. | 0.7.0-beta.1 | 0.7.0-beta.2 | Publicado |
| 2 | Vuelo › Aproximación a planeta: el botón «Pegar» no pega las coordenadas | Specter A.G. | 0.7.0-beta.1 | 0.7.0-beta.2 | Publicado |
| 3 | Vuelo › Aproximación a planeta: la gravedad sale «—» en la nave | Specter A.G. | 0.7.0-beta.1 | 0.7.0-beta.2 | Publicado |
| 4 | Vuelo › Aproximación a planeta: el destino fijado se queda en «Cuerpo sin indicar» | Adder (captura de Specter A.G.) | 0.7.0-beta.1 | 0.7.0-beta.2 | Publicado |
| 5 | Colonización › Dónde comprar no encuentra ninguna estación (juego en otro idioma) | Specter A.G. | 0.7.0-beta.1 | 0.7.0-beta.2 | Publicado |
| 6 | Nombre de las construcciones: el prefijo «Orbital Construction Site:» solo se quitaba en inglés | Revisión de idiomas | 0.7.0-beta.1 | 0.7.0-beta.2 | Publicado |
| 7 | A pie › Mejoras: el material propio del traje Maverick era Titanium Plating (es Carbon Fibre Plating) | Adder (Odyssey Materials Helper) | 0.7.0-beta.2 | 0.7.0-beta.3 | Publicado |
| 8 | Estación › Ingenieros: los de a pie con estado «Invited» no contaban como desbloqueados (en Odyssey ya dan acceso) | Adder (captura del juego) | 0.7.0-beta.2 | 0.7.0-beta.3 | Publicado |
| 9 | A pie › Taquilla: los botones Bienes, Componentes, Datos y Consumibles se salen del panel | Adder (captura) | 0.7.0-beta.3 | 0.7.0-beta.4 | Publicado |
| 10 | Equipo › Naves: la lista no deja ver todas las naves (el paginador queda fuera del panel) | Adder (captura) | 0.7.0-beta.3 | 0.7.0-beta.4 | Publicado |
| 11 | Equipo › Tu nave: no salían las ranuras vacías, y algunas ranuras y recetas salían con el nombre interno («MEDIUMMININGHARDPOINT1», «LIMPETCONTROLLER01», «CARGORACKS6C1 EXTENDED») | Adder (captura) | 0.7.0-beta.3 | 0.7.0-beta.4 | Publicado |
| 12 | Equipo: 22 módulos normales salían con el nombre de su versión Merc («Extended Cargo Rack», «Long Range Detailed Surface Scanner», «Far-Reaching Abrasion Blaster»…) y algunos sin precio | Revisión al hacer la lista de deseos | 0.7.0-beta.3 | 0.7.0-beta.4 | Publicado |
| 13 | Vuelo › Plataformas: en las estaciones Dodec, el esquema de la plataforma de atraque a veces no es correcto | Adder | 0.7.0-beta.3 | — | Abierto |
| 14 | Con el instalador, los paneles se descuadran (botones cortados, como las pestañas de Colonización) | Specter A.G. (captura vía Adder) | 0.7.0-beta.1 | 0.7.0-beta.4 | Publicado |
| 15 | Combate › Tu nave: el casco marcaba 100 % con la nave al 53 % | Adder (captura del juego) | 0.7.0-beta.3 | 0.7.0-beta.4 | Publicado (limitación del juego) |
| 16 | Minería › Sitios de la flota: «Usar la conexión de Skull Mining (EDMC)» no encuentra la URL ni la clave | Adder (captura) | 0.7.0-beta.3 | 0.7.0-beta.4 | Publicado |
| 17 | Órbita planetaria › Cuerpo: sin gravedad, temperatura ni radio | Specter A.G. (captura vía Adder) | 0.7.0-beta.3 | 0.7.0-beta.4 | Publicado |
| 18 | Vuelo › Próximo salto y Navegación: el nombre del sistema de destino salía cortado («Pegasi Sector…») | Adder (captura) | 0.7.0-beta.4 | 0.7.0-beta.5 | Publicado |
| 19 | Exobiología: predecía especies en un cuerpo cuyas señales (FSS o Spansh) no tienen ninguna biológica; nombres repetidos («Roseum Sinuous Tubers Roseum Sinuous Tubers») | Adder (en HIP 109677 A 2, comparando con SrvSurvey) | desarrollo | 0.7.0-beta.5 | Publicado |
| 20 | Minería › Superficie: frente a un planeta con 9 zonas de minería no mostraba nada hasta aterrizar; Órbita › Zonas de minería salía «—» con el cuerpo escaneado | Adder (captura en Pegasi Sector IH-V c2-28 A 1) | 0.7.0-beta.4 | 0.7.0-beta.5 | Publicado |
| 21 | Exobiología: en la Nomad la app no iba a Exobiología (se quedaba en A pie, sin minimapa) | Adder (captura en Pegasi Sector JN-S b4-7 C 5) | desarrollo | 0.7.0-beta.5 | Publicado |
| 22 | Exobiología: la 3.ª muestra se contaba como la 2.ª y el análisis como otra muestra en el mismo sitio | Adder (prueba con la Nomad, Bacterium Tela) | desarrollo | 0.7.0-beta.5 | Publicado |
| 23 | Colonización: la construcción seguía con su nombre antiguo («Watabe Depot») después de ponerle uno nuevo («Sisters' Pride») | Adder | 0.7.0-beta.4 | 0.7.0-beta.5 | Publicado |
| 24 | Colonización › Comprar: con la Anaconda Mk II (y Clipper, Orca, Caspian Explorer) no filtraba por plataforma L | Revisión al añadir «Dónde comprar» en Comercio | 0.7.0-beta.1 | 0.7.0-beta.5 | Publicado |
| 25 | Órbita planetaria y Exobiología: la página fallaba («Error al pintar») en un cuerpo cuya ficha de Spansh no traía anillos | Prueba de todas las secciones antes de la beta 5 | 0.7.0-beta.4 | 0.7.0-beta.5 | Publicado |
| 26 | «Trazar ruta» desactivado en todas las páginas: la tecla del mapa galáctico se daba por repetida porque la misma tecla sirve en la cámara libre | Adder (Colonización › Comprar) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 27 | Salto automático: a veces cambia a Órbita planetaria sin estar en órbita (al despegar de una estación orbital junto a un planeta) | Adder | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 28 | Carrier: sin tritio, espacio, finanzas ni servicios si la última vez que abriste la gestión del carrier fue hace más de 25 diarios | Adder | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 29 | Colonización › Comprar: «Copiar» copiaba el nombre de la estación en vez del sistema (en el mapa galáctico se busca por sistema) | Adder | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 30 | Estaciones del sistema: puertos de superficie ya terminados salen como «Construcción en superficie» (con el icono ámbar de obra si no son construcciones de tu diario) | Adder (captura) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 31 | Estaciones del sistema: obras terminadas hace meses siguen saliendo como construcción (ámbar), a veces repetidas junto a la estación terminada | Adder (captura) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 32 | Estaciones del sistema: la lista no coincide con la del juego (HIP 109677): 10 en vez de 12, obras paradas como terminadas, asentamientos de superficie con icono de puesto orbital | Adder (comparando con el panel de navegación) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 33 | Al salir del supercrucero junto a una estación, la app saltaba a Combate por haber evadido una interdicción poco antes | Adder | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 34 | Comercio: «Error al pintar Comercio» al salir de la estación | Adder | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 35 | La tablet/web: una ruta mal codificada (`/r/%zz`, `/r/%00`) podía tumbar la app | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 36 | Spansh sin red o con fallos: se reintentaba con cada actualización y llenaba el registro | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 37 | Diario: una línea escrita a medias se perdía | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 38 | Combate › Tu nave: el daño al casco del caza se mostraba como el de tu nave | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 39 | Exobiología: tras morir la app seguía en modo muestreo | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 40 | Comercio: coste y origen de lo minado desfasados tras morir o perder carga | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 41 | Misiones: el contador ignoraba las misiones aceptadas en sesiones anteriores | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 42 | Envío de teclas: un fallo del proceso auxiliar podía tumbar la app o dejar órdenes colgadas | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 43 | Textos con «&» o comilla («Marte & Co», «L'Étoile») salían como «&amp;» / «&#39;» en varios paneles (doble escapado) | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 44 | Alianza, estado de la facción y estado de Powerplay del sistema sin escapar al pintarse | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 45 | Cmdr › Rangos: el rango máximo solo se resaltaba con el juego en español | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 46 | Utilidades, Comercio, Equipo e Ingenieros: si fallaba una carga interna se quedaba «cargando» o se reintentaba en cada refresco | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 47 | Al reabrir la app se volvía a la última sección visitada por un salto automático, o a Ajustes | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 48 | Combustible: una muestra de salto con distancia 0 daba un consumo infinito | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 49 | Exobiología: especies predichas con el género repetido («Brain Trees Roseum Brain Tree») y el filtro por especie muestreada no se aplicaba | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 50 | `npm test` no ejecutaba las pruebas de la app | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 51 | La ventana podía abrirse fuera de pantalla (segundo monitor desconectado) o guardarse con el tamaño maximizado | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 52 | Se podían abrir dos copias de la app a la vez | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 53 | Vigilados y portanaves de EDDN: al llegar a 30 el nuevo se descartaba sin avisar | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 54 | Exobiología y valores de especies: un fallo puntual de Spansh no se reintentaba hasta reiniciar o cambiar de cuerpo | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 55 | Minería › sitios de la flota: sin respuesta de la web se quedaba «ocupado» para siempre | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 56 | Tablet/web: al cortarse la conexión se mostraba «Conectando…» como la primera vez | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 57 | Tablet Android: se guardaba el PC aunque no conectara | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 58 | Seguridad: quien tenga el PIN de la tablet podía lanzar cualquier programa o archivo del PC | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 59 | Seguridad: el bloqueo del PIN de la tablet solo contaba por IP y se podía esquivar cambiando de dirección | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 60 | Seguridad: «Pegar coordenadas» desde la tablet podía leer cualquier texto del portapapeles del PC (contraseñas incluidas) | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 61 | Seguridad: «Importar build» desde la tablet leía el portapapeles del PC sin comprobar que fuera una build | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 62 | Seguridad (mejora): PIN de 6 cifras guardado y reenviado en cada reconexión de la tablet, sin sesiones | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 63 | Vuelo: «A distancia de atraque» se quedaba pegado (aviso de estación orbital sin limpiar al morir, relogar…), parpadeaba entre Órbita y Vuelo en el borde de los 7,5 km, no salía con estaciones en órbita baja y daba por bueno un destino sin cuerpo conocido | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 64 | Código QR de la tablet: las pruebas no decodificaban el QR, y la elección de máscara no seguía el estándar (faltaba la regla de patrones 1:1:3:1:1 y el redondeo del equilibrio) | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 65 | Código QR de la tablet: se pintaba a 380 px fijos (fracciones de píxel por módulo) y se cortaba en ventanas bajas | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 66 | Código QR de la tablet: podía codificar la IP de una VPN o red virtual y no se podía elegir otra dirección | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 67 | Vuelo: «Solicitar atraque» empezaba a moverse (tilt) nada más salir del supercrucero a 9 km de la estación, antes de estar a distancia de atraque | Adder | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 68 | Servidor de la tablet: `webserver.js` tenía un byte NUL literal en el código (un editor o Git podían quitarlo y devolver 400 a todo) | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 69 | Bomba de descompresión: EDDN y los enlaces de build podían agotar la memoria con un zlib/gzip pequeño | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 70 | EDDN: un mensaje con fecha futura bloqueaba los datos «lo más nuevo manda» (y se guardaba en disco) | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 71 | Tablet: 20 PIN erróneos desde cualquier equipo de la LAN dejaban fuera a las tablets ya emparejadas | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 72 | Coordenadas pegadas con el menos tipográfico («−») perdían el signo | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 73 | Una ventana guardada con la barra de título fuera de pantalla se consideraba visible | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 74 | Tablet: sin conexión o con sesión caducada, varias pantallas quedaban «cargando» para siempre y los botones lanzaban error | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.6 | Publicado |
| 75 | La caché de consultas a Spansh crecía sin límite | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 76 | EDDN: un error al procesar un mensaje cortaba la conexión con el servidor | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 77 | Location (a otro sistema) y CarrierJump no limpiaban cuerpos, exobiología, asentamientos ni aproximación del sistema anterior | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 78 | Journal: la excepción de un oyente se perdía sin rastro (se tragaba como si fuera una línea incompleta) | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 79 | Touch Portal › Estación: «Última receta aplicada» salía «undefined» (campo equivocado en EngineerCraft) | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 80 | Touch Portal › Powerplay: «méritos que faltan» saltaba al umbral completo al llegar PowerplayRank (sin méritos en el evento) | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 81 | Touch Portal: al arrancar, el repaso del Journal en curso dispara los pulsos (isJumping, escudos caídos, etc.) como si fueran en vivo | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 82 | Tablet: un error del servidor web después de arrancar se trataba como fallo de arranque | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 83 | Tablet: al reconectar se enviaban llamadas en cola de hace minutos | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 84 | Ajustes: claves heredadas como «jump.toString» pasaban la validación | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 85 | Touch Portal › Navegación: el cuerpo actual se quedaba con el del sistema anterior | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 86 | Touch Portal › Escuadrón: al abandonarlo, ser expulsado o disolverse el nombre y el rango se quedaban | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 87 | Spansh: la respuesta tardía de un sistema anterior podía pisar el estado del sistema actual | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 88 | Ajustes: un corte durante el guardado podía dejar `settings.json` a medias | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 89 | La confirmación de «Expulsar toda la carga» solo se exigía en la ventana; desde la tablet bastaba una llamada | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 90 | Pegar coordenadas: con el portapapeles del PC sin respuesta (tablet sin conexión) lanzaba TypeError | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 91 | Accesos: abrir o guardar uno sin conexión lanzaba TypeError en la tablet | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 92 | BGS: las naves capitales de una zona de conflicto en el espacio contaban aunque la zona ya hubiera caducado | Revisión de código (agente ed-bubble-dev) | desarrollo (BGS nuevo) | 0.7.0-beta.7 | Corregido |
| 93 | BGS: tras un Location en otro sistema, las compras y ventas se atribuían a la facción de la estación anterior | Revisión de código (agente ed-bubble-dev) | desarrollo (BGS nuevo) | 0.7.0-beta.7 | Corregido |
| 94 | BGS: una acción con fecha inválida se contaba como de «ahora» | Revisión de código (agente ed-bubble-dev) | desarrollo (BGS nuevo) | 0.7.0-beta.7 | Corregido |
| 95 | Controles: las cámaras 1 a 10 no se revisaban ni tenían nombre, y había un nombre sin uso y un comentario fuera de sitio | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 96 | Skull Mining: «Usar la conexión de EDMC» desde la tablet sin conexión lanzaba TypeError | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 97 | El vehículo desplegado (SRV, Rhino, Nomad) seguía «fuera» tras cerrar el juego o morir | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 98 | Powerplay: al cambiar de potencia o dejarla, la app seguía mostrando la antigua | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 99 | Buscador de sistemas: una respuesta tardía repintaba resultados con el campo ya casi vacío | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 100 | Discord: el reintento automático del informe BGS repetía los mensajes ya enviados | Revisión de código (agente ed-bubble-dev) | desarrollo (BGS nuevo) | 0.7.0-beta.7 | Corregido |
| 101 | «Bajo ataque» saltaba también cuando atacaban a tu caza o a la nave nodriza | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 102 | Un Nomad (u otro vehículo) lanzado por otro jugador se tomaba como tuyo | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 103 | Trazar ruta: podía darse por buena una ruta que no se había trazado | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 104 | Los avisos de peligro podían quedar ocultos en la cabecera cuando había muchos | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 105 | Desactivar el salto automático a Vuelo desactivaba también el de A pie | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 106 | Plan de colonización: barras de carga mal calculadas si la lista no venía ordenada | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 107 | Si fallaba el pintado de una pantalla, el cuerpo se quedaba con la anterior sin avisar | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 108 | Combate: un objetivo nuevo de la misma nave mostraba el piloto y la facción del anterior; tras saltar con el carrier seguían la zona y los conflictos del sistema viejo | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 109 | Touch Portal: el nombre del objetivo fijado se quedaba con el del objetivo anterior | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 110 | Misiones activas: al reiniciar la sesión se borraba el recuento y el evento Missions solo sumaba | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 111 | Exploración: AutoScan y Detailed del mismo cuerpo contaban como dos escaneos | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 112 | Fechas de EDDN y Spansh comparadas como texto (BGS y Powerplay) | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 113 | Carrier: la distancia al carrier no se actualizaba al saltar y un fallo se guardaba para siempre | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 114 | Exobiología: especies de dos palabras repetidas en «Posible:» y paginación de «Cerca · EDDN» mal calculada | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 115 | CarrierJump de un carrier ajeno se acepta como tuyo si aún no se conoce tu CarrierID | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | — | Abierto |
| 116 | Equipo: slots especiales (PlanetaryApproachSuite…) no salen en el cuadro de módulos | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | — | Abierto |
| 117 | Tablet: arrancar el servidor dos veces seguidas, o pararlo mientras arrancaba, podía dejar un servidor suelto que no se podía cerrar | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 118 | Tablet: una conexión sin PIN ni token se quedaba abierta para siempre y podía enviar mensajes de hasta 1 MB | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 119 | Acciones del juego: ids como «constructor» o «toString» daban un error interno en vez de «acción desconocida» | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 120 | Trazar ruta: al cancelar o fallar a mitad, el mapa galáctico se quedaba abierto | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 121 | Instalador: nada comprobaba que los archivos de src/ y definitions/ que carga el código estuvieran en la lista de stage.js | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 122 | Touch Portal: tras un salto del carrier, el alineamiento, la economía y la población, y el panel de Powerplay seguían siendo los del sistema anterior | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 123 | Touch Portal: una invitación o una solicitud a un escuadrón cambiaba el nombre de tu escuadrón | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 124 | Touch Portal: tras unirse, defectar o abandonar una potencia, los méritos ganados salían en negativo | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 125 | Trazar ruta: si fallaba algo antes de empezar, la app se quedaba «ocupada» hasta reiniciar | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 126 | Flota: dos naves del mismo modelo se pisaban los módulos guardados | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 127 | Ruta de comercio y plataformas de minería: entradas sin límite | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 128 | Destino en superficie: se guardaba un cuerpo que podía no ser el actual | Revisión de código (agente ed-bubble-dev) | 0.7.0-beta.5 | 0.7.0-beta.7 | Corregido |
| 129 | SRV: el botón «Al destino» de la brújula no funciona | Adder | 0.7.0-beta.7 | — | Abierto |

## Detalle

### 1 · Ingenieros: cifras confusas en la tarjeta de Estación

- **Informado por:** Specter A.G. (23-11-2026), atracado en un puesto con taller de ingeniero.
- **Encontrado en:** 0.7.0-beta.1 · **Corregido en:** 0.7.0-beta.2
- **Qué pasaba:** la tarjeta mostraba «Desbloqueados 34 / 38» y «Rango 5: 25». Specter tiene todos los ingenieros de naves en grado 5, incluidos los de Colonia, y parecía que faltaban.
- **Causa:** las cifras eran ciertas, pero contaban juntos dos tipos de ingeniero que el juego lista en el mismo evento `EngineerProgress`:
  - 25 de naves (Horizons, `EngineerID` 300xxx), con grados del 1 al 5: los 25 estaban en grado 5.
  - 13 de equipo a pie (Odyssey, `EngineerID` 400xxx), que no tienen grados: 9 desbloqueados y 4 solo conocidos o invitados.

  Así, 34 / 38 sumaba los dos tipos, y «Rango 5: 25» no decía de cuántos.
- **Corrección:** la tarjeta separa los dos tipos: «Naves · grado 5: 25 / 25» (en cian y con el texto «Todos los de naves en grado 5» cuando están todos) y «A pie · desbloqueados: 9 / 13», con la nota «Los de a pie no tienen grados». El tipo se saca del `EngineerID`, con una lista de nombres de Odyssey por si falta.
- **Archivos:** `core/model.js`, `app/renderer/app.js`.

### 2 · El botón «Pegar» de las coordenadas no hace nada

- **Informado por:** Specter A.G. (23-11-2026). Tenía coordenadas copiadas, el botón no las pegó y tuvo que usar Ctrl+V en el campo.
- **Encontrado en:** 0.7.0-beta.1 · **Corregido en:** 0.7.0-beta.2
- **Causa:** en Electron 45 las funciones del portapapeles son asíncronas: `clipboard.readText()` devuelve una promesa, no el texto. La app hacía `clipboard.readText().slice(…)`, que fallaba («slice is not a function»), y el campo se quedaba vacío sin ningún aviso. Reproducido en una prueba con Electron 45.4.1.
- **Corrección:**
  - Se espera la promesa del portapapeles al leer (botón «Pegar») y al escribir (botón de copiar y «Trazar ruta», que pega el nombre del sistema con Ctrl+V en el mapa galáctico). Trazar ruta funcionaba porque el portapapeles solía escribirse a tiempo, pero no estaba garantizado.
  - Si el portapapeles está vacío o no tiene texto, ahora sale el aviso «El portapapeles está vacío o no tiene texto», y cualquier fallo queda en `ed-bubble.log`.
  - Se quitan los espacios sobrantes del texto pegado.
- **Comprobado:** con coordenadas en el portapapeles, el botón «Pegar» las pone en el campo, tenga o no el foco.
- **Archivos:** `app/main.js`, `core/plot.js`, `app/renderer/app.js`.

### 3 · Gravedad del cuerpo vacía al acercarse a un planeta

- **Informado por:** Specter A.G. (23-11-2026). Iba en la nave, a 137 m del destino, sobre un cuerpo de 0,07 g, y la casilla «Gravedad» mostraba «—».
- **Encontrado en:** 0.7.0-beta.1 · **Corregido en:** 0.7.0-beta.2
- **Causa:** la app solo leía la gravedad de `Status.json`, y el juego únicamente escribe ese dato cuando vas **a pie**. En la nave o en el SRV nunca aparecía.
- **Corrección:** la gravedad se busca en este orden:
  1. `Status.json`, cuando vas a pie.
  2. El evento `Scan` del Journal, si has escaneado el cuerpo (`SurfaceGravity` viene en m/s² y se pasa a g).
  3. Spansh: al llegar el evento `ApproachBody`, la app calcula el id64 del cuerpo (`SystemAddress + BodyID << 55`) y consulta `/api/body/<id64>`. El resultado se guarda para que se vea aunque la ventana se abra después.

  Se muestra con dos decimales por debajo de 1 g (0,07 g) y con uno por encima (2,3 g). Los cuerpos escaneados se olvidan al saltar de sistema.
- **Comprobado:** prueba unitaria (escaneo, aproximación, id64 contra uno real de Spansh y limpieza al saltar) y prueba de la app completa: al acercarse a un cuerpo, la casilla muestra «0,07 g».
- **Archivos:** `core/model.js`, `core/spansh.js`, `app/main.js`, `app/preload.js`, `app/renderer/app.js`, `app/test/run-tests.js`.

### 4 · El destino fijado se queda en «Cuerpo sin indicar»

- **Informado por:** Adder, visto en la captura de Specter A.G. del error 3.
- **Encontrado en:** 0.7.0-beta.1 · **Corregido en:** 0.7.0-beta.2
- **Qué pasaba:** al fijar unas coordenadas antes de entrar en la órbita del planeta, la app aún no sabía en qué cuerpo estabas. El destino se guardaba sin cuerpo y ya no se completaba, así que no se podía avisar de «estás en otro cuerpo».
- **Corrección:** si el destino no tiene cuerpo, se completa solo con el primero al que llegas: el `BodyName` de `Status.json` o el cuerpo de `ApproachBody`. Se guarda en `surface-target.json` y se anota en `ed-bubble.log`. Un destino que ya tiene cuerpo no se cambia.
- **Comprobado:** prueba unitaria y prueba de la app completa: un destino guardado sin cuerpo pasa a tener el cuerpo de la aproximación, también en el archivo.
- **Archivos:** `core/geo.js`, `app/main.js`, `app/test/run-tests.js`.

### 5 · «Dónde comprar» no encuentra estaciones

- **Informado por:** Specter A.G. (23-11-2026). En Colonización, la búsqueda de dónde comprar material no daba ninguna estación; Raven Colonial sí las encontraba.
- **Encontrado en:** 0.7.0-beta.1 · **Corregido en:** 0.7.0-beta.2
- **Causa:** la app buscaba en Spansh con el nombre de la mercancía tal como lo escribe el juego en su idioma (`Name_Localised`), y Spansh solo entiende los nombres en inglés. Con el juego en inglés funcionaba; en español no. Comprobado contra Spansh: «Acero» da 0 estaciones y «Steel» da más de 10.000. No era un problema de Spansh frente a EDSM.
- **Corrección:** la búsqueda usa el símbolo interno de la mercancía (`$steel_name;`), que no depende del idioma, y lo traduce a su nombre en inglés con la tabla de EDCD/FDevIDs (270 mercancías, en `core/commodities.js`). En pantalla se sigue viendo el nombre en el idioma del juego. Si una mercancía no está en la tabla, se usa el nombre de antes.
- **Comprobado:** prueba unitaria (símbolos → «Steel», «CMM Composite», «Liquid oxygen») y nombres comprobados contra Spansh con resultados.
- **Archivos:** `core/commodities.js` (nuevo), `app/main.js`, `app/renderer/app.js`, `app/test/run-tests.js`, `THIRD_PARTY_NOTICES.md`.

### 6 · Prefijo de las construcciones en otros idiomas

- **Origen:** revisión de la app con el juego en otros idiomas (a raíz del error 5).
- **Encontrado en:** 0.7.0-beta.1 · **Corregido en:** 0.7.0-beta.2
- **Qué pasaba:** la app muestra «Sisters' Pride» en vez de «Orbital Construction Site: Sisters' Pride», pero solo reconocía el prefijo en inglés. Si el juego escribe el prefijo en otro idioma, se habría visto entero, y la comparación con el destino final (para saber que ya has llegado) podría fallar.
- **Corrección:** se quita cualquier prefijo de construcción seguido de «:» en inglés, español, francés, alemán, italiano, polaco y ruso. Los nombres normales, incluidos los que llevan «:», no cambian.
- **Archivo:** `app/renderer/app.js`.

### 7 · Mejora del traje Maverick con el material equivocado

- **Informado por:** Adder (24-11-2026), comparando con Odyssey Materials Helper.
- **Encontrado en:** 0.7.0-beta.2 · **Corregido en:** 0.7.0-beta.3
- **Qué pasaba:** para subir de grado el Maverick, la app pedía Titanium Plating.
- **Causa:** la wiki no lo confirmaba y se tomó el material del Dominator. El Maverick pide Carbon Fibre Plating y Graphene (12 de cada material común y 28 de cada propio de G1 a G5). Se comprobaron también los otros dos trajes y las 11 armas: coincidían.

### 8 · Ingenieros de a pie «invitados» contados como bloqueados

- **Informado por:** Adder (24-11-2026), con la ficha de Yarden Bond en el juego («You gained access…»).
- **Encontrado en:** 0.7.0-beta.2 · **Corregido en:** 0.7.0-beta.3
- **Qué pasaba:** la tarjeta de Estación contaba como desbloqueados solo los de estado «Unlocked».
- **Causa:** en los ingenieros de Odyssey, «Invited» en el diario ya significa que tienes acceso; «Unlocked» solo añade que ya los has visitado. Ahora cuentan los dos (en naves, «Invited» sigue pidiendo el contrato inicial).


### 18 · Destino cortado

- **Informado por:** Adder (26-11-2026), con captura en HIP 109677.
- **Encontrado en:** 0.7.0-beta.4 · **Corregido en:** 0.7.0-beta.5
- **Qué pasaba:** en la tarjeta Próximo salto (Vuelo) el destino ocupaba un tercio del ancho y los nombres de sistema largos se cortaban con «…». En Navegación › Ruta trazada pasaba lo mismo.
- **Arreglo:** en Vuelo el destino ocupa ahora toda la fila; en Navegación, el doble de ancho que las otras cifras. En los dos, la letra se reduce si el nombre es muy largo y el nombre completo sale al pasar el ratón.

### 19 · Especies predichas en un cuerpo sin biología

- **Informado por:** Adder (26-11-2026), al aterrizar en HIP 109677 A 2 y ver en SrvSurvey «Bio signals: 5».
- **Encontrado en:** versión de desarrollo (sección Exobiología) · **Corregido en:** 0.7.0-beta.5
- **Qué pasaba:** las 5 señales biológicas de SrvSurvey son de todo el sistema (B 5 y B 6 a), no de A 2. Spansh tiene las señales de A 2 (3 geológicas y 3 humanas, ninguna biológica), pero la app las ignoraba y predecía Sinuous Tubers en A 2. Además, en las especies cuyo nombre ya incluye el género (Sinuous Tubers, Anemone) el nombre salía repetido.
- **Arreglo:** si las señales del cuerpo (tu FSS o Spansh) no incluyen ninguna biológica, no se predice nada y la app dice en qué cuerpos del sistema sí hay. Exobiología › Este sistema muestra el valor posible de cada cuerpo con biología (con HIP 109677 coincide con SrvSurvey: B 6 a hasta 6,9 M, B 5 hasta 1,7 M). Los nombres de especie ya no repiten el género.


### 20 · Zonas de minería antes de bajar

- **Informado por:** Adder (26-11-2026), en supercrucero frente a Pegasi Sector IH-V c2-28 A 1 tras escanearlo con sondas (9 zonas de minería).
- **Encontrado en:** 0.7.0-beta.4 · **Corregido en:** 0.7.0-beta.5
- **Qué pasaba:** Minería › Superficie solo mostraba algo con posición en la superficie, y los sitios de la flota solo se pedían al bajar. Además, la señal `$PlanetaryMiningLocation_Name;` del diario se guardaba con una clave distinta de la de Spansh, así que Órbita › Minería no contaba las zonas de tu propio escaneo.
- **Arreglo:** el cuerpo de minería es ahora el que pisas, al que te acercas o, en supercrucero, el que tienes fijado como destino en el sistema. La tarjeta «Zonas de minería» muestra sus zonas (1 a 9), la que tienes fijada en el juego en ámbar y, debajo de cada una, lo que la flota encontró allí (Skull Mining); al tocar una, Sitios de la flota muestra solo los suyos. Lo que contiene cada zona no sale en el diario: el juego solo lo enseña al bajar a órbita.


### 21 · La Nomad no llevaba a Exobiología

- **Informado por:** Adder (26-11-2026), muestreando Bacterium Tela en Pegasi Sector JN-S b4-7 C 5 con la Nomad.
- **Encontrado en:** versión de desarrollo · **Corregido en:** 0.7.0-beta.5
- **Qué pasaba:** la Nomad es un vehículo nuevo: el diario la anuncia con `LaunchVessel` (tipo `lander01`), no con `LaunchSRV`, la recoge con `DockSRV` (tipo `lander01`) y en Status.json cuenta como SRV. La app solo saltaba a Exobiología a pie con el escáner genético en la mano; en el vehículo iba a la sección SRV (aún sin hacer). Además, si reabrías la app a mitad de una especie, se perdían las posiciones de las muestras (el diario no las guarda).
- **Arreglo:** en la Nomad, en otro SRV sobre un cuerpo con señales biológicas, o a pie con una especie a medias, la app va a Exobiología (minimapa y brújula funcionan igual, con la posición de Status.json). Las posiciones de las muestras se guardan en `biosamples.json` y se recuperan al reabrir en el mismo sistema.


### 22 · La tercera muestra contaba mal

- **Informado por:** Adder (26-11-2026), al completar Bacterium Tela con la Nomad.
- **Encontrado en:** versión de desarrollo · **Corregido en:** 0.7.0-beta.5
- **Qué pasaba:** el juego escribe `Log` en la 1.ª muestra, `Sample` en la 2.ª **y en la 3.ª**, y `Analyse` unos segundos después, sin moverte. La app tomaba `Sample` siempre como la 2.ª y `Analyse` como la 3.ª, así que la 3.ª muestra salía como «2 de 3» y el análisis añadía un punto repetido en el minimapa.
- **Arreglo:** cada `Sample` suma una muestra (hasta 3) con su posición; `Analyse` marca la especie como analizada sin añadir punto.


### 23 · Nombre antiguo de la construcción

- **Informado por:** Adder (26-11-2026), atracado en la construcción de Pegasi Sector IH-V c2-28.
- **Encontrado en:** 0.7.0-beta.4 · **Corregido en:** 0.7.0-beta.5
- **Qué pasaba:** el diario ya la llama «Orbital Construction Site: Sisters' Pride», pero la app guardaba el nombre de la primera vez que la vio («Watabe Depot») y no lo cambiaba nunca.
- **Arreglo:** cada atraque (o evento con nombre y MarketID) actualiza el nombre de la construcción con el más reciente; también se quitan los espacios dobles que trae el diario.

### 24 · Plataforma L sin las naves nuevas

- **Encontrado:** revisión del código (26-11-2026), al añadir «Dónde comprar» en Comercio.
- **Encontrado en:** 0.7.0-beta.1 · **Corregido en:** 0.7.0-beta.5
- **Qué pasaba:** la lista de naves grandes de Colonización › Comprar no tenía la Anaconda Mk II, la Imperial Clipper, la Orca ni la Caspian Explorer, así que con ellas el filtro «Plataforma L» salía apagado y podía mostrar estaciones donde no cabes.
- **Arreglo:** la lista incluye todas las naves de clase 3 de los datos de naves.

### 28 · Carrier sin datos de gestión

- **Encontrado:** Adder (27-11-2026): la página Carrier solo mostraba dónde está el carrier.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** el tritio, el espacio, las finanzas y los servicios salen de `CarrierStats`, que el juego solo escribe al abrir la gestión del carrier. La última vez de Adder fue el 08-11-2026, fuera de los 25 diarios que la app repasa al arrancar.
- **Arreglo:** si no hay datos de gestión, la app busca el último `CarrierStats` de tu carrier en diarios más antiguos (del más nuevo al más viejo, y para al encontrarlo) y lo guarda en `carrier.json`. La página dice de qué fecha son.

### 27 · Salto automático a Órbita sin estar en órbita

- **Encontrado:** Adder (27-11-2026), al despegar de Sisters' Pride (construcción orbital junto al planeta Pegasi Sector IH-V c2-28 A 2).
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** al salir del supercrucero junto a una estación orbital, el juego da como cuerpo el planeta cercano (`SupercruiseExit` con `BodyType: Planet`). La app lo guardaba como si te acercaras a ese planeta y, al despegar, el modo pasaba a «Órbita planetaria» aunque no estabas en su órbita (sin `ApproachBody` ni coordenadas en Status.json).
- **Arreglo:** ese cuerpo se guarda como «cercano»: sirve para buscar su ficha en Spansh, pero no para saltar a Órbita. Solo cuentan `ApproachBody` o las coordenadas de Status.json. Comprobado reproduciendo el diario de Adder: antes daba Órbita, ahora Vuelo normal.

### 26 · «Trazar ruta» desactivado por la cámara libre

- **Encontrado:** Adder (27-11-2026), en Colonización › Comprar con una estación elegida: el botón «Trazar ruta» no respondía.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** la beta 5 añadió las teclas de la cámara a la revisión de controles. En su preset, L abre el mapa galáctico y también sube la velocidad de la cámara libre; la app lo marcó como tecla repetida y desactivó trazar ruta (y algunas de Combate). En el juego no chocan: son contextos distintos.
- **Arreglo:** las teclas solo se comparan dentro del mismo contexto (nave, SRV, cámara, a pie). El botón dice por qué está desactivado al pasar el ratón.

### 25 · Órbita y Exobiología sin anillos de Spansh

- **Encontrado:** prueba de todas las secciones con diarios de prueba (27-11-2026), en Pegasi Sector JN-S b4-7 C 5 yendo en SRV.
- **Encontrado en:** 0.7.0-beta.4 · **Corregido en:** 0.7.0-beta.5
- **Qué pasaba:** si la ficha del cuerpo que llega de Spansh no tenía la lista de anillos, la tarjeta del cuerpo daba un error y la página no se pintaba.
- **Arreglo:** sin anillos en la ficha, la tarjeta sigue sin ellos.

## Revisión: el juego en otros idiomas (24-11-2026)

Revisado todo lo que la app toma del Journal y de los archivos del juego:

| Dato | Depende del idioma | Situación |
|------|--------------------|-----------|
| Mercancías (Colonización, mercado, bodega) | Sí, el nombre visible | Las comparaciones usan el símbolo interno; la búsqueda en Spansh usa el nombre en inglés (error 5) |
| Prefijo de las construcciones | Posible | Corregido (error 6) |
| Economía, gobierno, seguridad, tipo de nave, destino | Sí | Solo se muestran; se ven en el idioma del juego, que es lo correcto |
| Tipo de estación, servicios, estados de facción y de Powerplay, ingenieros | No (códigos) | Sin cambios |
| Sistemas, estaciones, potencias, cuerpos | No (nombres propios) | Sin cambios |
| Teclas de los controles | No | El juego guarda las teclas por su posición en un teclado estadounidense, sea cual sea la distribución (un jugador francés lo confirma en el foro de Frontier: pulsa Z y el archivo guarda W). La app envía la tecla por esa posición, así que vale para AZERTY, QWERTZ o español. Comprobado en español; sin probar en AZERTY ni QWERTZ |

## Sugerencias de los probadores

| # | Sugerencia | Propuesta por | Fecha | Estado |
|---|------------|---------------|-------|--------|
| S1 | Nueva sección **Órbita planetaria** (grupo Nave): coordenadas y brújula (se sacan de Vuelo), más información exobiológica del cuerpo y cuántos puntos de minería tiene. En el hueco que queda en **Vuelo**: estaciones y portanaves del sistema, incluidos los bastión de Powerplay. | Specter A.G. | 24-11-2026 | Hecha en 0.7.0-beta.2 |

### S1 · Órbita planetaria y estaciones del sistema en Vuelo

- **Nueva sección «Órbita planetaria»** (grupo Nave). La app salta a ella al entrar en la órbita de un cuerpo (con coordenadas en `Status.json`) o al aterrizar; se puede desactivar en Ajustes.
  - Destino en superficie: coordenadas, botones Pegar, Fijar y Quitar, y la brújula (antes en Vuelo), más altitud, rumbo, latitud y longitud.
  - Cuerpo: tipo, atmósfera, gravedad, temperatura, radio y si se puede aterrizar. Datos del escaneo del Journal (`Scan`) o, si no, de Spansh.
  - Exobiología: señales biológicas, géneros del DSS (`SAASignalsFound`) y progreso de cada muestra (`ScanOrganic`, 1 a 3). Si aún no has escaneado, las especies conocidas en Spansh con su valor y un botón «Fijar» que pone su posición como destino de la brújula.
  - Minería: señales geológicas, zonas de minería del planeta (Spansh) y puntos calientes de cada anillo (DSS o Spansh).
- **Vuelo**, en el hueco de la aproximación: tarjeta «En este sistema» con las estaciones y portanaves del sistema actual (Spansh), filtrables por tipo con los mismos botones de iconos que Navegación (varios a la vez, «Solo L» y «Todas»). Los portanaves bastión de Powerplay tienen su propio botón y salen en ámbar con su potencia; Spansh los da como «Planetary Outpost» con el nombre «Stronghold Carrier».
- **Archivos:** `core/model.js`, `core/derive.js`, `core/spansh.js`, `app/main.js`, `app/preload.js`, `app/renderer/app.js`, `app/test/run-tests.js`.

### 9 · Botones de la taquilla desencajados

- **Informado por:** Adder (25-11-2026), con captura.
- **Encontrado en:** 0.7.0-beta.3 · **Corregido en:** 0.7.0-beta.4
- **Qué pasaba:** en A pie › Taquilla, los cuatro botones de categoría no cabían en una fila: «Componentes» y «Consumibles» se cortaban y el último se salía del panel.
- **Causa:** con la ventana más estrecha que la pantalla completa, la columna no da para cuatro botones con esos nombres. Ahora van en dos filas de dos, como las categorías de Equipo.

### 10 · Equipo › Naves: no se ven todas las naves

- **Informado por:** Adder (25-11-2026), con captura.
- **Encontrado en:** 0.7.0-beta.3 · **Corregido en:** 0.7.0-beta.4
- **Qué pasaba:** la lista mostraba 17 naves (de la Adder a la Dolphin) y no había forma de ver el resto.
- **Causa:** cada página tenía 20 naves y no cabían en el panel: las últimas filas y los botones ‹ › para pasar de página quedaban cortados por debajo. Ahora son 14 por página (4 páginas) y los botones se ven. Se ha comprobado con un recorrido automático que ninguna otra lista de la app se sale de su panel.

### 11 · Tu nave: faltan las ranuras vacías y hay nombres internos

- **Informado por:** Adder (25-11-2026), con captura de su Type-11 Prospector.
- **Encontrado en:** 0.7.0-beta.3 · **Corregido en:** 0.7.0-beta.4
- **Qué pasaba:** solo salían las ranuras con módulo, y las ranuras mineras, el control de drones, el hangar y algunas recetas salían con el nombre interno del juego.
- **Causa:** el evento `Loadout` solo trae las ranuras ocupadas. Ahora la app genera todas las ranuras de cada nave (con los nombres del juego) y marca las vacías; las ranuras especiales tienen nombre en español («Anclaje minero mediano 1», «Control de drones», «Hangar», «Militar 1») y las recetas sin traducción se muestran legibles («Extended»).

### 12 · Módulos con el nombre de su versión Merc

- **Encontrado por:** revisión (25-11-2026), al preparar la lista de deseos.
- **Encontrado en:** 0.7.0-beta.3 · **Corregido en:** 0.7.0-beta.4
- **Qué pasaba:** en Tu nave, la bodega normal de clase 6 salía como «Extended Cargo Rack», el escáner de superficie como «Long Range Detailed Surface Scanner», etc.
- **Causa:** en la lista de EDCD FDevIDs, los módulos Merc (preingenierizados) comparten símbolo con el módulo normal, y al montar `shipdata.json` la fila Merc pisó a la normal en 22 módulos (con precio 0 en algunos). Se ha restaurado el nombre, la categoría y el precio normal de esos 22.

### 13 · Esquema de atraque erróneo en las Dodec

- **Informado por:** Adder (25-11-2026).
- **Encontrado en:** 0.7.0-beta.3 · **Corregido en:** pendiente.
- **Qué pasa:** en las estaciones Dodec, el gráfico que muestra dónde está la plataforma asignada a veces la sitúa mal.
- **Por hacer:** revisar la distribución de plataformas de las Dodec con capturas del juego (número de plataforma, tamaño y posición) y corregir el esquema. Anotado para el futuro.

### 14 · Paneles descuadrados en la versión instalada

- **Informado por:** Adder (25-11-2026), comparando su pantalla de Colonización con la de Specter A.G.
- **Encontrado en:** 0.7.0-beta.1 (afecta a todas las betas publicadas) · **Corregido en:** 0.7.0-beta.4
- **Qué pasaba:** a Specter, con la app instalada, las pestañas de Colonización (Comprar, A bordo, Entregas, Planificar) no cabían y «Planificar» salía cortado. A Adder, que la arranca desde el repositorio, se veía bien.
- **Causa:** no era la resolución: la app dibuja siempre una pantalla de 1920×1080 y la escala entera a la ventana. El problema eran los tipos de letra (Rajdhani, Exo 2 y Share Tech Mono): el instalador los copiaba a `node_modules`, pero electron-builder borra de ahí lo que no está en las dependencias, así que la versión instalada usaba las letras de Windows, más anchas, y los textos se salían de sus botones. Ahora el instalador los lleva dentro de `renderer/fontsource` (comprobado: 106 archivos de letra en el paquete y cargados al arrancar), y la preparación del instalador falla si los enlaces a las letras cambian.

### 15 · Casco de tu nave desactualizado en combate

- **Informado por:** Adder (25-11-2026), con captura del panel de la nave (casco al 53 %) y la app marcando 100 %.
- **Encontrado en:** 0.7.0-beta.3 · **Corregido en:** 0.7.0-beta.4 (en lo que se puede)
- **Qué pasaba:** la app mostraba el casco como si fuera el actual.
- **Causa:** el juego no informa del casco de tu nave mientras vuelas: ni `Status.json` lo trae ni el diario escribió ningún `HullDamage` en ese combate (solo `UnderAttack` y `ShieldState`). El dato sale de `Loadout` (al cargar la partida, atracar o equipar). Además, la app tomaba como tuyo el `HullDamage` de tu caza si lo pilotabas tú (`Fighter: true`). Por decisión de Adder, en Combate se han quitado el escudo y el casco de tu nave (el juego ya los enseña al momento); en Equipo el casco sale como «último dato». El casco del caza ya no se mezcla, y las reparaciones del casco (`Repair` / `RepairAll`) lo ponen al 100 %.

### 16 · No encuentra la conexión de Skull Mining en EDMC

- **Informado por:** Adder (25-11-2026), con captura.
- **Encontrado en:** 0.7.0-beta.3 · **Corregido en:** 0.7.0-beta.4
- **Qué pasaba:** al pulsar «Usar la conexión de Skull Mining (EDMC)» salía «No encuentro la URL o la clave en los ajustes de Skull Mining en EDMC», aunque el plugin estaba configurado.
- **Causa:** la app buscaba los ajustes en el registro de Windows, donde los guardaba EDMC 5. EDMC 6 los pasó a `%LOCALAPPDATA%\EDMarketConnector\config.toml` (sección `[settings]`, claves `skullmining_url` y `skullmining_token`). Ahora se lee primero ese archivo y, si no existe, el registro.

### 17 · Ficha del cuerpo vacía

- **Informado por:** Adder (25-11-2026), con captura de Specter A.G. en Col 285 Sector TV-I b11-3 AB 1.
- **Encontrado en:** 0.7.0-beta.3 · **Corregido en:** 0.7.0-beta.4
- **Qué pasaba:** la tarjeta Cuerpo mostraba el nombre pero «—» en gravedad, temperatura y radio.
- **Causas:**
  - Ese cuerpo está en Spansh pero sin datos (nadie lo ha escaneado: ni gravedad, ni temperatura, ni radio, ni BodyID), y en el diario de Specter no había escaneo suyo. Eso no se puede rellenar desde fuera: ahora la tarjeta muestra un aviso destacado («Este cuerpo no está escaneado en Spansh») que pide escanearlo con el FSS o con sondas.
  - La ficha solo se buscaba tras el evento `ApproachBody`; si la app se abría ya en el planeta (o se llegaba de otra forma), no se buscaba. Ahora también vale el cuerpo de `Location`, `SupercruiseExit`, `Touchdown` y `Liftoff`, y el de `Status.json` si el diario tiene su BodyID.
  - El radio sale ahora también de `Status.json` (`PlanetRadius`), que el juego da siempre cerca de un planeta.

### 29 · «Copiar» copiaba la estación en vez del sistema

- **Informado por:** Adder (fecha no anotada), en Colonización › Comprar.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** el botón «Copiar» de cada estación copiaba el nombre de la estación; en el mapa galáctico solo se puede buscar por sistema.
- **Arreglo:** `app/renderer/app.js`: «Copiar» copia el sistema (`x.system`) y la ayuda dice «Copiar el sistema». Entrada de detalle añadida al preparar la beta 6; el arreglo ya estaba en el código.
- **Prueba:** ninguna automática (es del renderer); revisado en el código.

### 30 · Puertos terminados que salen como construcción

- **Informado por:** Adder (30-11-2026), con captura de las estaciones de Pegasi Sector IH-V c2-28 (Watson Munitions Hub y Andrews Agricultural Enterprise).
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** en la lista de estaciones del sistema, dos puertos de superficie terminados salían como «Construcción en superficie» con el icono ámbar de obra. Lopez Metallurgic Installation salía con el icono normal (la app sabía por tu diario que estaba terminada) pero con la misma etiqueta.
- **Causa:** Spansh no cambia el tipo de una construcción al terminarla: sigue como «Planetary Construction Depot» aunque ya tenga su nombre final. La app solo corregía el icono si la construcción estaba en tus diarios.
- **Arreglo:** una construcción en curso se llama «Orbital/Planetary Construction Site: …» y ofrece «Construction Services». Si Spansh la da como construcción pero no cumple ninguna de las dos cosas, se trata como terminada: «Estación de superficie» (o «Estación orbital») con el icono normal y sus plataformas reales. El tipo exacto (puesto, asentamiento…) no se sabe hasta que Spansh lo actualice. Vale para la ficha del sistema (Vuelo, Navegación) y para las búsquedas de estaciones (Comprar, Dónde vender, Equipo).

### 31 · Obras terminadas hace meses que siguen saliendo como construcción

- **Informado por:** Adder (01-12-2026), con capturas de Pegasi Sector JN-S b4-7 (Iida Vision, Cleopatra Vista, Barr Vista, Fox City, Massimino Depot).
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** cinco obras orbitales terminadas salían en ámbar como «Construcción orbital».
- **Causa:** Spansh nunca borra la obra al terminarse. Cleopatra Vista y Fox City tenían en Spansh la obra antigua («Orbital Construction Site: …», última actualización en mayo y septiembre) y además la estación terminada (Dodec y Orbis). Iida Vision, Barr Vista y Massimino Depot solo tenían la obra, sin datos desde junio–agosto, mientras el resto del sistema se actualizaba a diario: Spansh aún no tiene sus estaciones nuevas. La búsqueda de sistemas de Spansh no trae fechas por estación, así que la app no podía distinguirlas.
- **Arreglo** (en `core/spansh.js`, para todas las listas de estaciones de un sistema):
  - Si la obra «… Construction Site: X» tiene ya en el sistema su estación X terminada, se quita.
  - Si hay obras, se pide también el volcado del sistema (que sí trae la fecha de cada estación). Una obra sin datos desde hace más de 45 días, cuando otras estaciones del sistema sí se han actualizado después, sale como «Probablemente terminada · sin datos desde mm/aaaa», con icono normal y su nombre final; al pasar el ratón se explica por qué.
  - Una estación sin tipo pero con «Construction Services» (Herzfeld Sanctuary) se trata como obra y pasa por la misma comprobación.
  - Si el volcado falla, se quitan igualmente los fantasmas y el resto queda como estaba.

### 32 · Lista de estaciones distinta de la del juego (HIP 109677)

- **Informado por:** Adder (02-12-2026), comparando el panel de navegación del juego con «En este sistema».
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** la app mostraba 10 estaciones y el juego 12. Leder Landing salía como «Probablemente terminada» y sigue en obras; Brambilla Sanctuary y Tognazzi Gateway, asentamientos de superficie, salían con icono de puesto orbital y una L inventada; faltaban Fiorilla Point y Fermi Gateway; el filtro de asentamientos decía 2 y son 7.
- **Causa:** la regla del #31 (más de 45 días sin datos = terminada) es falsa para una obra parada. Spansh guarda sin tipo, o con el tipo y las plataformas de la obra, los asentamientos que se construyen, y la app descartaba las fichas sin tipo ni mercado.
- **Arreglo:**
  - `core/spansh.js`: sigue en obras solo lo que lleva el prefijo «… Construction Site:» (y la nave de colonización), aunque lleve meses sin datos: sale «sin datos desde mm/aaaa» como aviso. Sin el prefijo ya está terminada. El volcado del sistema se pide también si hay fichas sin tipo y dice en qué cuerpo está cada estación: con latitud y longitud es de superficie y, sin tipo conocido, sale como «Asentamiento · sin confirmar». Las fichas sin tipo pero en un planeta ya no se descartan. Lo terminado sin confirmar no lleva plataforma (las de Spansh eran las de la obra).
  - Datos del juego encima de Spansh (`core/live-extra.js` › `stationFact`, `spansh.applyFacts`): tus atraques, acercamientos a superficie y señales de estación del FSS, y los atraques y acercamientos de otros por EDDN, corrigen tipo, estado de obra, plataformas y cuerpo si son más recientes, y añaden las estaciones que Spansh aún no tiene. Se guardan entre sesiones y la tarjeta se actualiza sola al llegar un dato del sistema actual.
- **Pruebas:** #31 actualizada; #32 con los datos reales de Spansh de HIP 109677 (12 estaciones, 7 asentamientos) y con los hechos del diario y de EDDN.

### 33 · Al salir del supercrucero en una estación saltaba a Combate

- **Informado por:** Adder (02-12-2026), llegando a Macgregor's Progress.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** al soltar el supercrucero junto a la estación, la app pasó de Vuelo a Combate hasta que concedieron el atraque.
- **Causa:** 28 s antes habías evadido una interdicción de un pirata (`EscapeInterdiction`). La app la contaba como acción de combate, y durante 90 s cualquier vuelo normal se mostraba como «En combate».
- **Arreglo** (`core/combat.js`): evadir una interdicción ya no cuenta como combate (sí se sigue contando en la sesión). Ser interdictado y someterse, o perderla, sigue llevando a Combate.
- **Prueba:** #33, con los eventos reales de tu diario.

### 34 · «Error al pintar Comercio» al salir de la estación

- **Informado por:** Adder (02-12-2026), en Pegasi Sector IH-V c2-19.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** la sección Comercio no se dibujaba y salía la alerta roja «Error al pintar Comercio».
- **Causa:** la app recordaba la pestaña «Barato para comprar» (o «Mucha demanda») de la última estación. Sin mercado abierto (al despegar o saltar), intentaba leer la lista de un mercado que ya no existía.
- **Arreglo** (`app/renderer/app.js`): sin mercado, Comercio muestra «Tu bodega»; al volver a abrir un mercado, vuelve a la pestaña que tenías.

### 35 · Una ruta mal codificada tumbaba el servidor de la tablet

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** pedir `/r/%zz` o `/r/%00` al servidor web (tablet) provocaba una excepción sin capturar en el proceso principal.
- **Causa:** `decodeURIComponent` lanza `URIError` con `%zz`, y `fs.stat` lanza con un byte nulo; `onHttp` no tenía `try/catch`.
- **Arreglo:** `app/webserver.js`: `onHttp` envuelve el trabajo (ahora en `handleHttp`) en `try/catch` y responde 400; la decodificación es segura y se rechaza `%00`. `app/main.js`: `uncaughtException` y `unhandledRejection` se anotan en `ed-bubble.log` en vez de tumbar la app.
- **Prueba:** #35.

### 36 · Spansh sin red: reintento en cada actualización e inundación del registro

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** con Spansh caído o sin conexión, la tarjeta de Vuelo, Exploración y las paradas de combustible repetían la consulta y la línea de error en `ed-bubble.log` con cada actualización del juego.
- **Causa:** en el `catch` de `lookHere`, `lookExplore` y `lookFuelStops` se reabría la guarda para reintentar de inmediato.
- **Arreglo:** nuevo `core/backoff.js` (espera de 60 s que se duplica hasta 30 min por consulta, y el mismo error no se registra dos veces). `app/main.js` lo usa en `lookHere`, `lookExplore` y `lookFuelStops`; `lookHere`, `lookExplore` y `lookBioValues` respetan además `ED_BUBBLE_OFFLINE=1`.
- **Prueba:** #36 (la parte de `main.js` no se puede probar sin Electron; sí la lógica de espera).

### 37 · Una línea del diario escrita a medias se perdía

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** si la app leía el diario justo mientras el juego escribía una línea, ese evento no llegaba nunca.
- **Causa:** `JournalTailer` avanzaba la posición hasta el final del fichero aunque la última línea no estuviera completa, y la mitad leída no se podía interpretar.
- **Arreglo:** `src/services/journal-tailer.js`: solo se consume hasta el último salto de línea; el resto se guarda y se completa en la siguiente lectura, decodificando el buffer entero (un carácter UTF-8 de varios bytes no se parte). El resto pendiente se descarta al cambiar de fichero o truncarse.
- **Prueba:** #37 (línea con «ñ» escrita en dos fases, cortada dentro del carácter).

### 38 · El daño al casco del caza contaba como el de tu nave (plugin de Touch Portal)

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** el estado de casco de Combate podía bajar por un `HullDamage` del caza.
- **Causa:** el handler de Touch Portal no filtraba `Fighter`/`PlayerPilot`, algo que `core/model.js` ya hacía desde el #15.
- **Arreglo:** `src/handlers/combat.js`, mismo filtro que `core/model.js`.
- **Prueba:** #38.

### 39 · Tras morir, la app seguía en modo exobiología

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** después de morir a medio muestreo, la app mantenía la sección de Exobiología y el progreso de la especie.
- **Causa:** el evento `Died` no limpiaba `state.bioCurrent` ni el progreso sin analizar de `state.bio`.
- **Arreglo:** `core/model.js` (`Died`): vacía `bioCurrent` y borra las especies sin analizar; lo ya analizado se conserva.
- **Prueba:** #39.

### 40 · Comercio: coste y minado desfasados tras morir o perder carga

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** tras morir (o tirar carga sin un evento claro) Comercio seguía mostrando el coste y el origen minado de mercancías que ya no llevabas.
- **Causa:** `costs` y `mined` (`core/trade.js`) solo se ajustaban con compras, ventas y expulsiones; nunca se contrastaban con `Cargo.json`.
- **Arreglo:** `core/model.js`: `Died` vacía `costs` y `mined`; `applyCargo` recorta la cantidad a la real de `Cargo.json` y borra las claves que ya no están (solo con la bodega de la nave y con inventario en el archivo; la del SRV no se toca).
- **Prueba:** #40.

### 41 · Misiones activas de sesiones anteriores no contaban

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** el contador de misiones activas (Touch Portal) solo incluía las aceptadas con la app abierta.
- **Causa:** `activeMissionIds` solo se llenaba con `MissionAccepted`; el evento `Missions` del arranque no se leía.
- **Arreglo:** `src/handlers/missions.js`: el evento `Missions` añade `Active[].MissionID` y refresca el contador.
- **Prueba:** #41.

### 42 · Fallo del proceso auxiliar de teclas: órdenes colgadas o caída de la app

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** si PowerShell no arrancaba o la tubería se rompía, la app podía caer con un error sin capturar o la orden se quedaba esperando hasta el tiempo límite.
- **Causa:** el proceso hijo y su `stdin` no tenían manejador de `error`.
- **Arreglo:** `core/keysender.js`: manejadores de `error` en el proceso y en `stdin` que avisan, ponen `proc = null`, cancelan los temporizadores y resuelven las órdenes pendientes con `{ ok: false }`; `run` tampoco escribe si no hay proceso. Se añade la opción `spawnFn` (solo para pruebas).
- **Prueba:** #42, con un proceso falso (no se envía ninguna tecla real).

### 43 · Doble escapado de textos en varios paneles

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** un nombre con «&» o comilla simple salía como «&amp;» o «&#39;» (estrella, seguridad, economía, gobierno, contenido del anillo, nivel de la facción, mercancía de «Dónde comprar», potencia en Powerplay).
- **Causa:** `stat()` ya escapa el valor, pero varios llamadores lo escapaban antes con `esc()`; en `ppKnownSystems` la etiqueta se escapaba al crearla y otra vez al pintarla.
- **Arreglo:** `app/renderer/app.js`: se quita el `esc()` de fuera en todos los llamadores de `stat()` (la función sigue escapando, así que no se abre ninguna inyección) y en la etiqueta de `ppKnownSystems`.
- **Prueba:** no se puede probar sin Electron (el código está en el renderer); comprobado con `node --check`.

### 44 · Alianza, estado de facción y de Powerplay sin escapar

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** un valor con caracteres especiales podía romper el HTML del panel «Sistema actual».
- **Causa:** `tr(L.allegiance)`, `tr(L.factionState)` y `tr(L.powerplayState)` se pintaban sin `esc()`.
- **Arreglo:** `app/renderer/app.js`: se envuelven con `esc()`.
- **Prueba:** no se puede probar sin Electron; `node --check`.

### 45 · Rangos: el máximo solo se resaltaba en español

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** el resaltado del rango máximo se decidía con un texto («Élite», «Rey», «Almirante»).
- **Causa:** el renderer usaba la expresión regular `/^Élite|Rey|Almirante/` sobre el nombre del rango, frágil ante cambios de texto o de idioma.
- **Arreglo:** `core/cmdr.js`: `view()` añade `top` (número de rango igual o mayor que el último de la tabla); `app/renderer/app.js` usa `r.top`.
- **Prueba:** #45.

### 46 · Cargas internas sin gestión de errores o reintentadas en cada refresco

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** si fallaba la lectura de accesos rápidos o de la lista de mercancías, el panel se quedaba «cargando» para siempre; si fallaban los datos de naves, las builds o las recetas, se volvía a pedir en cada refresco de pantalla.
- **Causa:** faltaba `.catch` en `loadLinks` y en la lista de mercancías, y el resto restablecía el estado de carga sin espera ni límite.
- **Arreglo:** `app/renderer/app.js`: ayudantes `loadBlocked`/`loadFailed` (espera de 5, 10 y 20 s y abandono tras 3 fallos); `.catch` en todas las cargas, y Equipo muestra «No se pudieron cargar los datos de naves.» al agotar los intentos.
- **Prueba:** no se puede probar sin Electron; `node --check`.

### 47 · La app reabría la sección de un salto automático o Ajustes

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** con «Abrir en la última sección», la app podía arrancar en una sección a la que había saltado sola (por ejemplo Aproximación) o en Ajustes.
- **Causa:** `goSection` guardaba `lastSection` en cualquier cambio de sección.
- **Arreglo:** `app/renderer/app.js`: `goSection(id, auto)` solo guarda si el cambio lo inicia el usuario y la sección no es «ajustes»; el salto automático pasa `auto = true`.
- **Prueba:** no se puede probar sin Electron; `node --check`.

### 48 · Combustible: distancia 0 daba un consumo infinito

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** la estimación de combustible de la ruta podía salir infinita o inválida.
- **Causa:** `fuelModel` calculaba `fuel / dist ** p` y con una muestra de distancia 0 el resultado era `Infinity`. Al guardar, `recordJumpFuel` (`core/model.js`) ya descarta saltos de menos de 3 al, así que solo afectaba a datos antiguos o externos.
- **Arreglo:** `core/fuel.js`: se ignoran las muestras con `dist <= 0` o `fuel <= 0`.
- **Prueba:** #48.

### 49 · Exobiología: especies predichas con el género repetido («Brain Trees Roseum Brain Tree») y el filtro por especie muestreada no se aplicaba

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** en Exobiología salían nombres como «Brain Trees Roseum Brain Tree» (en vez de «Roseum Brain Tree»), y una vez muestreada una especie de un género de varias palabras (Brain Trees, Bark Mounds, Anemone, Sinuous Tubers, Amphora Plant, Crystalline Shards) las demás del mismo género seguían saliendo como posibles.
- **Causa:** dos fallos relacionados. `fullSpecies` añadía el género salvo que el nombre de la especie contuviera la última palabra del género («Tubers» sí, «Brain Trees» no, porque la especie es «Brain Tree»). Y `predictBody` indexaba la especie ya muestreada por la primera palabra de su nombre, mientras que `predict()` la busca por el género completo de las reglas, así que el filtro nunca coincidía. Además, la clave del género de `Ground_Struct_Ice` (`$Codex_Ent_Ground_Struct_Ice_Name;`) no se reconocía por no acabar en `_Genus_Name;`. La prueba anterior pasaba propiedades con nombres que `predict` no lee, por lo que no comprobaba nada.
- **Arreglo:** `core/biopredict.js`: `fullSpecies` añade el género solo si la especie es de una palabra (las de varias palabras de las reglas ya son el nombre completo). `app/main.js` (`predictBody`): `known.species` se indexa por el género real (clave del diario → `GENUS_KEYS`) y la limpieza de la clave acepta también `_Name;`. `app/test/run-tests.js`: la prueba usa las propiedades reales de `bodyProps`.
- **Prueba:** #49 (app/test): comprueba «Roseum Brain Tree», que no haya nombres repetidos, que el filtro por especie conocida solo afecte a su género y que las de una palabra lleven el género delante. La parte de `predictBody` (`app/main.js`) no se puede probar sin Electron; `node --check`.

### 50 · `npm test` no ejecutaba las pruebas de la app

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** las 85 pruebas de `app/test/run-tests.js` no se ejecutaban con `npm test`, así que un fallo ahí pasaba desapercibido.
- **Causa:** el script `test` de `package.json` solo lanzaba `test/run-tests.js`.
- **Arreglo:** `package.json`: `"test": "node test/run-tests.js && node app/test/run-tests.js"`.
- **Prueba:** no aplica (es el propio script de pruebas); `npm test` ejecuta ahora las dos suites.

### 51 · La ventana podía abrirse fuera de pantalla (segundo monitor desconectado) o guardarse con el tamaño maximizado

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** si se desconectaba el segundo monitor donde se había dejado la ventana, la app arrancaba fuera de todas las pantallas; y si se cerraba maximizada, al restaurar la ventana quedaba del tamaño de toda la pantalla.
- **Causa:** `loadBounds` leía la posición guardada sin comprobar que quedara a la vista, y `saveBounds` guardaba `getBounds()` aun estando maximizada o minimizada (en Windows, una ventana minimizada da coordenadas como -32000).
- **Arreglo:** `core/windowbounds.js` (nuevo): `boundsVisible` comprueba que la ventana se solape con alguna pantalla. `app/main.js`: `loadBounds` descarta lo guardado si no se ve (usa `defaultBounds()`); `saveBounds` no guarda minimizada y, maximizada, guarda `getNormalBounds()`.
- **Prueba:** #51 (`boundsVisible`). El uso en `app/main.js` no se puede probar sin Electron; `node --check`.

### 52 · Se podían abrir dos copias de la app a la vez

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** al abrir la app dos veces había dos ventanas leyendo los mismos diarios, pisándose los ajustes y peleando por el puerto de la web de la tablet.
- **Causa:** no había bloqueo de instancia única.
- **Arreglo:** `app/main.js`: `app.requestSingleInstanceLock()`; la segunda instancia se cierra y la primera se restaura y se enfoca (`second-instance`). Con `ED_BUBBLE_SIMULATE` o `ED_BUBBLE_SHOT` no se aplica, para poder lanzar simulaciones y capturas con la app abierta.
- **Prueba:** no se puede probar sin Electron; `node --check`.

### 53 · Vigilados y portanaves de EDDN: al llegar a 30 el nuevo se descartaba sin avisar

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** con 30 sistemas vigilados (o 30 portanaves seguidos) el siguiente no se añadía y no se veía ningún aviso; en los sistemas vigilados, además, se consultaba a EDDN/Spansh por uno que no se guardaba.
- **Causa:** `ed:eddn-watch` y `ed:eddn-follow` recortaban la lista con `slice(0, 30)` en silencio, y `seedWatched` se llamaba igualmente.
- **Arreglo:** `app/main.js`: al llegar al máximo se muestra un cuadro («Ya sigues 30 …, el máximo. Quita alguno de la lista para añadir otro.») y no se guarda ni se consulta nada. Se prefirió avisar a quitar el más antiguo porque el renderer no tiene dónde mostrar un error y borrar en silencio una entrada que el usuario puso a propósito sería peor.
- **Prueba:** no se puede probar sin Electron (cuadro de diálogo); `node --check`.

### 54 · Exobiología y valores de especies: un fallo puntual de Spansh no se reintentaba hasta reiniciar o cambiar de cuerpo

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** si Spansh fallaba justo cuando se miraba un cuerpo o el sistema, la predicción de Exobiología quedaba solo con los datos del diario (o sin ficha del cuerpo) y no se reintentaba; lo mismo con el valor de una especie.
- **Causa:** `bioValTried` y las claves de caché `bodyLooked` / `sysBioLooked` se marcaban antes de la petición, y no se respetaban `ED_BUBBLE_OFFLINE` ni la espera de `core/backoff.js` (#36).
- **Arreglo:** `app/main.js`: `lookBioValues` marca la especie solo si Spansh responde y, si falla, usa `spanshFail`/`spanshWait`. `lookBody` y `lookSystemBio` usan claves de espera (`body:`, `dump:`), no llaman a Spansh con `ED_BUBBLE_OFFLINE=1` o durante la espera, y, si falló, se recalculan cuando acaba la espera (un 404 cuenta como respuesta). El resultado con solo el diario se sigue mostrando mientras tanto.
- **Prueba:** no se puede probar sin Electron; `node --check`. El backoff ya lo cubre #36.

### 55 · Minería › sitios de la flota: sin respuesta de la web se quedaba «ocupado» para siempre

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** si la web de la flota no respondía, Minería › Sitios se quedaba sin actualizar y sin poder reintentar.
- **Causa:** `net.fetch` sin tiempo límite: la petición podía quedar colgada y `skull.sitesBusy` no volvía a `false`.
- **Arreglo:** `app/main.js`: `AbortSignal.timeout(15000)` en la petición; el `catch` existente anota el error y `sitesBusy` vuelve a `false`.
- **Prueba:** no se puede probar sin Electron; `node --check`.

### 56 · Tablet/web: al cortarse la conexión se mostraba «Conectando…» como la primera vez

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** tras haber estado conectada, al cortarse la conexión con el PC la tablet mostraba «Conectando con el PC…» con las instrucciones de la primera conexión en cada reintento.
- **Causa:** `onclose` ponía `authed = false` y el reintento decidía el estado con `authed`/`remotePrefs`, que no indican si ya se había conectado antes.
- **Arreglo:** `app/renderer/web/shim.js`: bandera `everReady` (se activa al autenticarse) que decide entre «Conexión perdida con el PC» y «Conectando…».
- **Prueba:** no se puede probar sin navegador; `node --check`.

### 57 · Tablet Android: se guardaba el PC aunque no conectara

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** si se escribía a mano una dirección equivocada, o el PC estaba apagado al elegirlo, la app la recordaba y al abrirla de nuevo volvía a intentar esa dirección.
- **Causa:** `choose()` guardaba la URL antes de comprobar que cargaba.
- **Arreglo:** `android/app/src/main/java/com/adder/edbubble/MainActivity.java`: `choose()` ya no guarda; la URL se guarda en `onPageFinished` si la carga principal no falló (`loadFailed`). La autoselección de un único PC sigue funcionando (consulta que no haya URL guardada). `android/README.md`: la receta de GitHub Actions está en `android/android-apk.yml`, no en `.github/workflows/` (esa carpeta no existe); se ajusta el texto sin mover archivos.
- **Prueba:** no se ha podido compilar Android ni probarlo; solo revisión del código.

### 58 · Seguridad: quien tenga el PIN de la tablet podía lanzar cualquier programa o archivo del PC

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026. Problema de seguridad, no un fallo visible.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** la tablet (cliente web) podía guardar un acceso directo de tipo «archivo» con cualquier ruta del PC (por ejemplo `C:\Windows\System32\cmd.exe`) y después abrirlo, con lo que el PC ejecutaba ese programa. Para aprovecharlo había que estar en la misma red y conocer el PIN de 6 cifras de la tablet. Solo estaban bloqueados los diálogos de elegir archivo/icono, pero no escribir la ruta a mano.
- **Causa:** `ed:link-save` aceptaba `kind: 'file'` con cualquier `target` venga de donde venga, y `ed:link-open` hacía `shell.openPath(target)`. Los identificadores de acceso (`ed:link-delete`, `ed:link-move`, `ed:link-open`) tampoco se saneaban.
- **Arreglo:** nueva validación pura en `core/links.js` (`planSave`, `cleanUrl`, `cleanId`, `cleanIcon`). `app/main.js`: `ed:link-save` recibe el contexto de la llamada (`webserver.js` ya pasaba `{ web: true, ip }` como primer argumento) y, si viene de la tablet, rechaza crear acceso de tipo archivo y modificar uno que ya lo sea; solo admite webs. Las direcciones deben ser http/https (se rechazan `javascript:`, `file:`, `ms-msdt:`, etc., también desde el PC); los ids se sanean en guardar, borrar, mover y abrir; el icono solo puede ser el nombre de un PNG. Desde la tablet se siguen pudiendo abrir los accesos ya guardados y crear, editar, ordenar y borrar los de tipo web; los programas solo se añaden desde el PC (la tablet muestra «Los programas y archivos solo se pueden añadir o cambiar desde el PC»).
- **Prueba:** 6 pruebas «accesos: …» en `app/test/run-tests.js` (la tablet no crea ni modifica archivos, esquemas peligrosos, ids raros, y el PC sigue funcionando).

### 59 · Seguridad: el bloqueo del PIN de la tablet solo contaba por IP y se podía esquivar cambiando de dirección

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026. Problema de seguridad, no un fallo visible.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** el PIN son 6 cifras (un millón de combinaciones) y el servidor bloqueaba una IP tras 8 fallos en 10 minutos, pero no había ningún límite global. Para aprovecharlo había que estar en la misma red y probar PIN desde muchas direcciones distintas: con IPv6 cada equipo dispone de miles de millones de direcciones de su red y cada una tenía su propio contador de 8 intentos. Además se podían abrir conexiones sin límite desde una misma IP.
- **Causa:** `WebClientServer` guardaba los fallos en un mapa por texto de IP, sin normalizar las IPv6 ni limitar el total, y no limitaba las conexiones simultáneas. (Lo demás estaba bien: el PIN se genera con `crypto.randomInt`, se compara con `crypto.timingSafeEqual`, no viaja en la URL ni se escribe en el log, el contador es por IP y no por conexión —reconectar no lo reinicia—, no se usan cabeceras `X-Forwarded-For` y los intentos se procesan uno a uno, así que no hay carrera entre intentos en paralelo.)
- **Arreglo:** nueva lógica pura en `core/ratelimit.js` (`createLimiter`, `ipKey`): clave de IP normalizada (`::ffff:a.b.c.d` = IPv4; IPv6 por prefijo /64), 8 fallos por IP en 10 minutos, y un límite global: a partir de 20 fallos en 10 minutos entre todas las IPs, cada fallo más duplica la espera (de 2 s hasta 10 min máximo). Durante la espera no se mira ni el PIN correcto, y los intentos hechos en ese tiempo no la alargan. `app/webserver.js` lo usa en lugar del mapa propio, avisa a la tablet de los segundos de espera, anota en el log el bloqueo (nunca el PIN escrito) y admite como mucho 16 conexiones a la vez por IP. `app/renderer/web/shim.js` muestra «Espera N s» cuando la espera es corta.
- **Prueba:** 5 pruebas «PIN tablet: …» en `app/test/run-tests.js` (bloqueo por IP, IPv4 mapeada e IPv6 /64, la espera no se alarga, límite global con espera creciente y servidor real: conexión nueva tras 8 fallos sigue bloqueada y el PIN no aparece en el log).

### 60 · Seguridad: «Pegar coordenadas» desde la tablet podía leer cualquier texto del portapapeles del PC

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026. Problema de seguridad, no un fallo visible.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** `ed:clipboard-read` devolvía a la tablet los primeros 200 caracteres del portapapeles del PC, fuera lo que fuera (una contraseña copiada, por ejemplo). Para aprovecharlo había que conocer el PIN de la tablet (o tener una tablet ya conectada) y llamar al canal mientras el PC tenía algo sensible copiado.
- **Causa:** el canal estaba pensado solo para «Pegar» coordenadas (como mucho ~20 caracteres) pero no filtraba nada ni distinguía la ventana del PC de la tablet.
- **Arreglo:** `core/geo.js`: nueva `coordsOnly()`, que solo acepta texto de hasta 40 caracteres formado por números, signos y «lat/lon» que `parseCoords` entienda, y lo devuelve normalizado como `lat, lon`. `app/main.js`: si la llamada viene de la tablet (`{ web: true }`), `ed:clipboard-read` devuelve solo eso o una cadena vacía; desde la ventana del PC no cambia. `app/renderer/app.js`: si llega vacío desde la tablet, el mensaje explica que en el portapapeles del PC no hay coordenadas y cómo copiarlas.
- **Prueba:** «portapapeles para la tablet: solo coordenadas, normalizadas; el resto no sale» en `app/test/run-tests.js`.

### 61 · Seguridad: «Importar build» desde la tablet leía el portapapeles del PC sin comprobar que fuera una build

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026. Problema de seguridad menor.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** `ed:build-import` leía hasta 2 MB del portapapeles del PC y, aunque no era una build, devolvía a la tablet el motivo del fallo; el texto no se devolvía en bruto, pero tampoco se exigía nada antes de procesarlo. Se guardaba en la lista de builds solo si era válido. Exposición muy limitada: había que tener el PIN y el PC tener algo copiado.
- **Causa:** el mismo canal servía a la ventana del PC y a la tablet sin distinguirlos.
- **Arreglo:** `core/builds.js`: nueva `looksLikeBuild()`. `app/main.js`: desde la tablet (`{ web: true }`), si lo copiado no se lee como build válida se responde con un error neutro que no incluye nada del contenido; desde el PC no cambia. Nunca se devuelve el texto bruto.
- **Prueba:** «importar build desde la tablet: solo si lo copiado es una build; basura o contraseñas no» en `app/test/run-tests.js`.

### 62 · Seguridad (mejora): PIN de 6 cifras guardado y reenviado en cada reconexión de la tablet, sin sesiones

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026. Mejora de seguridad derivada de la revisión del PIN de la tablet, no un fallo puntual que viera nadie.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** el PIN eran 6 cifras (un millón de combinaciones), la tablet lo guardaba en claro en el navegador y lo reenviaba en cada reconexión, y la pantalla de la tablet también podía recibir el PIN del PC. Con el tráfico sin cifrar (HTTP/WebSocket en la wifi), cada reconexión era una nueva oportunidad de verlo, y un PIN visto servía para siempre hasta pulsar «Nuevo PIN».
- **Causa:** el diseño original usaba el PIN como credencial permanente. Además, `ed:web-info` y el aviso `ed:web` devolvían el PIN también a las tablets, aunque solo lo muestra la ventana del PC.
- **Arreglo:**
  - **PIN de 8 cifras** (`crypto.randomInt`) para los PIN nuevos. Compatibilidad: **un PIN de 6 cifras ya guardado en los ajustes no se cambia solo** (así ninguna tablet queda desconectada de golpe) y sigue valiendo hasta que se pulse «Nuevo PIN»; la pantalla de Ajustes del PC avisa de que es antiguo. La comparación se hace sobre el SHA-256 de ambos con `timingSafeEqual`, así que el tiempo no depende de la longitud ni de la cifra en que se falla.
  - **Token de sesión:** tras acertar el PIN, el PC emite un token aleatorio (32 bytes, base64url, `crypto.randomBytes`); la tablet guarda solo el token y lo usa para reconectar. El PC guarda únicamente su SHA-256 y la caducidad (30 días sin usarse, se renueva mientras la tablet está conectada; máximo 50 tablets) en `web-sessions.json` de la carpeta de datos de la app, escrito con permisos 0600 donde el sistema los respeta. «Nuevo PIN» revoca todas las sesiones y expulsa a las tablets (sirve también como «cerrar sesión en todas las tablets»; no se ha añadido interfaz nueva). En la tablet, «Olvidar el PIN» pasa a ser «Cerrar sesión» y anula solo su sesión en el PC.
  - **Tablets ya emparejadas:** una tablet o APK que aún guarda el PIN de 6 cifras lo envía, el PC lo acepta, le da un token y la tablet borra el PIN guardado. No hay que reinstalar la APK de Android.
  - Los tokens inválidos o caducados cuentan en el limitador (`core/ratelimit.js`) igual que un PIN erróneo; si el limitador está bloqueando, la tablet conserva su token y reintenta sola al acabar la espera. Ni el PIN ni el token se escriben en el registro.
  - `ed:web-info` y el aviso `ed:web` ya no envían el PIN a las tablets (solo lo usa la ventana del PC).
  - **Sin cifrar (HTTP/WS): se documenta, no se cambia.** No se ha implantado HTTPS: un certificado autofirmado hace que navegadores y el WebView de Android avisen o no conecten, el mismo puerto no puede servir HTTP y HTTPS a la vez y Node no trae creador de certificados sin dependencias nuevas. El PIN solo viaja en el primer emparejamiento (antes, en cada reconexión); el token sigue viajando sin cifrar. Se avisa en Ajustes del PC («solo en tu wifi de confianza o por VPN») y en los README. Tampoco se limita el servidor a IP privadas, a propósito, para que funcione con VPN (Tailscale, etc.).
  - Archivos: `core/sessions.js` (nuevo), `app/webserver.js`, `app/main.js`, `app/renderer/web/shim.js`, `app/renderer/web/web.css`, `app/renderer/app.js`, `android/.../MainActivity.java` (solo comentarios), `app/README.md`, `android/README.md`.
- **Lo que cambia para el usuario:** (1) el PIN nuevo es de 8 cifras y la tablet pide 8 (acepta 6 si el PIN es el antiguo); (2) las tablets ya emparejadas siguen entrando solas y pasan a guardar un token en lugar del PIN, sin hacer nada; (3) pulsar «Nuevo PIN» cierra la sesión de todas las tablets y las obliga a escribir el PIN nuevo (de 8 cifras); (4) las sesiones caducan a los 30 días sin conectar la tablet, y entonces pide el PIN otra vez; (5) en la tablet, «Cerrar sesión» sustituye a «Olvidar el PIN»; (6) un aviso en Ajustes recuerda usarlo solo en wifi de confianza.
- **Prueba:** 7 pruebas nuevas en `app/test/run-tests.js`: «PIN: los nuevos son de 8 cifras…», «PIN: comparación correcta con 6 y con 8 cifras…», «sesiones: emitir, verificar, renovar, caducar y revocar», «sesiones: el archivo solo guarda hashes…» y tres con servidor real y cliente WebSocket: emparejar con 8 cifras, reconectar con token, cerrar sesión, token revocado rechazado y sin PIN/token en el registro; PIN antiguo de 6 cifras aceptado y cambiado por token; tokens inválidos o caducados cuentan en el limitador.

### 63 · Vuelo: «A distancia de atraque» se quedaba pegado, parpadeaba en el borde y fallaba con estaciones en órbita baja

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026, al revisar la función nueva de salto a Vuelo al alcance de atraque.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** (1) tras salir del supercrucero junto a una estación orbital, el aviso seguía vivo al morir, cargar otra partida, reconectar, saltar en carrier o cerrar el juego. (2) Cerca del límite de 7,5 km (o con la altitud oscilando) el modo cambiaba entre Órbita y Vuelo y el salto automático cambiaba de pestaña una y otra vez. (3) Con una estación orbital en órbita baja de un planeta, el aviso no salía porque había coordenadas de planeta. (4) Si el destino fijado no tenía cuerpo conocido, la brújula y la distancia lo daban por «mismo cuerpo» y comparaban sus coordenadas con las de otro planeta. (5) Un atraque denegado por distancia de otra estación borraba el aviso de la que sí tenías al lado.
- **Causa:** (1) `state.stationRange` solo se limpiaba en unos pocos eventos. (2) umbral único, sin histéresis. (3) la condición `!f.hasLatLong` de la vía orbital. (4) `geo.surfaceNav` ponía `sameBody = true` si el destino no tenía cuerpo. (5) `DockingDenied` con `Reason: Distance` limpiaba sin mirar el nombre de la estación.
- **Arreglo:**
  - `core/model.js`: `stationRange` se limpia también en `Died`, `LoadGame`, `Location`, `CarrierJump`, `Shutdown` y `Touchdown`; `DockingDenied` por distancia solo limpia si es la misma estación (o el aviso no tiene nombre). Nuevo `state.dockNear` (a cuyo puerto de superficie estás a tiro), que `applyStatus` actualiza.
  - `core/derive.js`: **histéresis** en `dockRange`: se entra a 7,5 km (`DOCK_RANGE`) y, ya dentro, no se sale hasta 9 km (`DOCK_RANGE_EXIT`), de forma determinista (depende solo de `state.dockNear`). Como el salto automático solo reacciona al cambio de modo, con esto ya no rebota entre pestañas; no se añadió un temporizador entre saltos para no perder saltos legítimos, y `ui.pinned` sigue mandando.
  - Estación orbital con coordenadas (órbita baja): se quita la condición `!hasLatLong`. **Decisión:** Status.json no trae nada que diga a qué distancia estás de una estación en el espacio (no hay indicador ni distancia), así que no se puede saber que te alejas; se mantiene la caducidad de 10 minutos, y se corrige el comentario para decir exactamente cuándo se quita el aviso. No se ha inventado ningún dato del juego.
  - `core/geo.js`: `surfaceNav` devuelve `null` si el destino no tiene cuerpo (`adoptBody` lo completa en cuanto estás en un planeta). Los destinos de Spansh y del diario siempre traen cuerpo, así que los casos que funcionaban no cambian; solo los de EDDN sin cuerpo dejan de dar brújula hasta tener cuerpo.
  - **No se cambia `DOCK_RANGE = 7500`:** no está verificado con el juego. Queda anotado como pendiente de contrastar con logs reales de `DockingDenied` con `Reason: Distance` (`app/README.md`).
- **Prueba:** 5 pruebas nuevas «#63: …» en `app/test/run-tests.js` (limpieza del aviso en seis eventos, atraque denegado de otra estación, estación en órbita baja, histéresis cruzando el umbral varias veces, `surfaceNav` sin cuerpo). Antes fallaban.

### 64 · Código QR de la tablet: pruebas que no decodificaban y selección de máscara que no seguía el estándar

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026, al revisar la función nueva del QR para conectar la tablet.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** la prueba del QR solo miraba los tres cuadrados de las esquinas y el tamaño: no habría detectado un QR ilegible. Además, la máscara elegida no era siempre la que recomienda el estándar (el QR seguía siendo válido, pero a veces menos fácil de leer).
- **Causa:** la penalización de `core/qr.js` no tenía la regla de patrones 1:1:3:1:1 (los que se confunden con los cuadrados de posición) y redondeaba el equilibrio de claros y oscuros con `floor` en vez de `ceil - 1`, como el algoritmo de referencia.
- **Arreglo:** `core/qr.js`: reglas N3 y N4 como en la referencia. `app/test/run-tests.js`: decodificador de QR mínimo e independiente dentro del test (tablas ISO 18004 propias, sin dependencias).
- **Prueba:** 2 pruebas «#64: …»: decodifica de verdad (formato con BCH en las dos copias, máscara, zigzag, desentrelazado, síndromes de Reed-Solomon = 0, texto) con `http://192.168.1.50:8742/#pin=12345678`, IPv6 entre corchetes, una URL larga y texto con acentos; capacidad (14, 26, 42 y 62 bytes en versiones 1 a 4, 213 es el máximo y 214 lanza error) y todas las longitudes 1 a 213 decodifican. No se había visto ningún QR ilegible: el decodificador confirma que lo generado ya era correcto.

### 65 · Código QR de la tablet: tamaño con fracciones de píxel y se cortaba en ventanas bajas

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** el QR se dibujaba a 380 px fijos con 37 a 41 módulos más margen (fracciones de píxel por módulo, que algunos lectores no toleran) y, con la ventana en su altura mínima (540), la capa se salía por arriba y por abajo.
- **Causa:** tamaño fijo en `app/renderer/app.js` y capa centrada sin desplazamiento.
- **Arreglo:** `app/renderer/app.js`: lado = píxeles enteros por módulo × número de módulos (con margen), limitado por la altura de la ventana; la capa admite desplazamiento vertical. También muestra la dirección usada.
- **Prueba:** ninguna automática (es de pintado): no se ha podido ver la ventana ni escanear con una cámara.

### 66 · Código QR de la tablet: podía codificar la IP de una VPN o red virtual y no se podía elegir otra

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** el QR usaba siempre la primera dirección de la lista; con una VPN (OpenVPN, WireGuard, Radmin…), Bluetooth, la zona wifi de Windows o adaptadores «Conexión de área local*», podía ser una que la tablet no alcanza, y no había forma de cambiarla.
- **Causa:** `lanAddresses()` solo reconocía unas pocas redes virtuales y el QR no dejaba elegir.
- **Arreglo:** `core/lan.js` (nuevo, función pura `rankAddresses`) amplía la detección (OpenVPN, TAP/TUN, WireGuard, NordLynx, Proton, Radmin, Bluetooth, Wi-Fi Direct «Conexión de área local*», hotspot `192.168.137.x`, Tailscale `100.64/10`…) sin descartar nada: solo las pone al final. `app/webserver.js` la usa. `app/main.js` y `app/preload.js`: nuevo `ed:web-qr-url` (solo desde la ventana del PC, no desde la tablet). `app/renderer/app.js`: las otras direcciones son botones; pulsar una regenera el QR con ella.
- **Prueba:** «#66: IP del QR…» en `app/test/run-tests.js` con listas de interfaces simuladas (Windows con muchas redes virtuales, 10.x y 172.x reales, hotspot, Tailscale, «Local Area Connection» con y sin asterisco, solo una red virtual, lista vacía).

### 67 · «Solicitar atraque» se movía (tilt) al salir del supercrucero a 9 km de la estación

- **Informado por:** Adder, 03-12-2026, saliendo del supercrucero a 9 km de una estación.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** al soltarte del supercrucero a unos 9 km, el botón «Solicitar atraque» ya empezaba a inclinarse a un lado y a otro (la animación que avisa de que estás a distancia de atraque, que debería empezar a 7,5 km).
- **Causa:** dos vías distintas. (1) En estaciones orbitales, `SupercruiseExit` activa el aviso `stationRange` sin conocer la distancia (Status.json no la da), y la animación se aplicaba a cualquier modo `dockrange`, también sin distancia. (2) En puertos de superficie, `state.dockNear` (la histéresis) se guardaba también en supercrucero: si ya estabas a menos de 7,5 km en supercrucero, al soltarte a 8,8 km valía el límite de salida de 9 km y daba `dockrange`. No era un repintado que reiniciara la animación: no se ha observado alternancia de claves en la zona 7,5 a 9 km.
- **Arreglo:** `app/renderer/app.js`: el botón solo se pone amarillo y se mueve si `mode.distance` es conocida; con estación orbital (distancia nula) solo salta a Vuelo, y el texto pasa de «a tiro» a «distancia desconocida». `core/model.js` (`applyStatus`): `dockNear` solo se guarda fuera del supercrucero y con coordenadas, como `flightMode`. `app/README.md` actualizado.
- **Prueba:** «#67: salir del supercrucero a 9 km no activa «a distancia de atraque» (ni el tilt) hasta bajar de 7,5 km» en `app/test/run-tests.js` (la parte de `dockNear` falla sin el arreglo; la del tilt comprueba el código del botón, no el pintado real).

### 68 · Servidor de la tablet: `webserver.js` tenía un byte NUL literal en el código (un editor o Git podían quitarlo y devolver 400 a todo)

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** el filtro de rutas con `%00` estaba escrito con un byte 0 real dentro del archivo; Git y muchos editores lo tratan como binario y un guardado o conversión puede borrarlo. Entonces `p.includes('')` sería siempre cierto y toda petición recibiría 400.
- **Causa:** se escribió el byte directamente en vez de la secuencia de escape.
- **Arreglo:** `app/webserver.js`: `p.includes('\u0000')`. No queda ningún byte 0 en el archivo.
- **Prueba:** «#68: webserver.js no contiene bytes NUL literales…» en `app/test/run-tests.js`.

### 69 · Bomba de descompresión: EDDN y los enlaces de build podían agotar la memoria con un zlib/gzip pequeño

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** un mensaje EDDN (puerto 9500, sin cifrar) o un enlace de build pegado con un zlib/gzip diminuto que descomprime a cientos de MB o GB agotaba la memoria del proceso principal.
- **Causa:** `inflateSync` y `gunzipSync` sin límite de salida.
- **Arreglo:** `core/eddn.js` (`decode`) y `core/builds.js` (`decodeLink`): `maxOutputLength` de 4 MB; al pasarlo se lanza error, que ya estaba dentro del `try` (EDDN descarta el mensaje; el enlace de build da error).
- **Prueba:** «#69: una bomba zlib o gzip no agota la memoria…» en `app/test/run-tests.js` (8 MB descomprimidos).

### 70 · EDDN: un mensaje con fecha futura bloqueaba los datos «lo más nuevo manda» (y se guardaba en disco)

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** EDDN es público y sin autenticar: un emisor con el reloj adelantado (o un mensaje falso) con fecha de 2099 quedaba como la foto más reciente de un sistema vigilado, y todos los mensajes reales posteriores se descartaban como viejos; se guardaba en `eddn-live.json`.
- **Causa:** las comparaciones por fecha de `live.js` y `live-extra.js` confiaban en el `timestamp` del mensaje.
- **Arreglo:** `core/eddn.js` (`decode`): se descarta todo mensaje con `timestamp` más de 5 min por delante de ahora. No se limpia lo que ya se hubiera guardado antes del arreglo: si hay un sistema congelado, borrar `eddn-live.json`.
- **Prueba:** «#70: EDDN descarta mensajes con fecha futura y acepta los de ahora» en `app/test/run-tests.js`.

### 71 · Tablet: 20 PIN erróneos desde cualquier equipo de la LAN dejaban fuera a las tablets ya emparejadas

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** el bloqueo global del limitador (pasados 20 fallos entre todas las IPs, esperas de 2 s hasta 10 min) se aplicaba también a las tablets con token válido; repitiéndolo se las mantenía bloqueadas.
- **Causa:** `limiter.check` se consultaba antes de saber si la autenticación era por token o por PIN.
- **Arreglo:** `core/ratelimit.js`: opción `perIpOnly` en `check` y `fail`. `app/webserver.js`: si la autenticación es por token solo cuenta y se aplica el límite por IP (los fallos de token siguen contando por IP, no en el global); con PIN se aplican los dos como antes. El token tiene 256 bits y no se puede adivinar por fuerza bruta.
- **Prueba:** «#71: el límite global del PIN no deja fuera a una tablet con token…» en `app/test/run-tests.js` (limitador; no se ha probado con una tablet real).

### 72 · Coordenadas pegadas con el menos tipográfico («−») perdían el signo

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** «−12.3, 45.6» (U+2212, típico de webs) se leía como 12.3, 45.6: hemisferio equivocado sin aviso (solo por el camino del PC, `ed:target-set`; `coordsOnly` ya lo rechazaba).
- **Causa:** `parseCoords` solo reconocía el `-` ASCII.
- **Arreglo:** `core/geo.js`: se normalizan U+2212, U+2012, U+2013 y U+2014 a `-` antes de analizar.
- **Prueba:** «#72: coordenadas con el menos tipográfico…» en `app/test/run-tests.js`.

### 73 · Una ventana guardada con la barra de título fuera de pantalla se consideraba visible

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** con la ventana en `y:-880` y alto 1000 en una pantalla de 1040 px, se veían 120 px de su parte baja y se aceptaba, dejando la barra de título inalcanzable.
- **Causa:** `boundsVisible` solo exigía un solape mínimo, no que el borde superior estuviera dentro.
- **Arreglo:** `core/windowbounds.js`: además exige `b.y >= w.y - 10` y `b.y < w.y + w.height - 40`.
- **Prueba:** «#73: ventana guardada con la barra de título fuera de pantalla no se acepta» en `app/test/run-tests.js`.

### 74 · Tablet: sin conexión o con sesión caducada, varias pantallas quedaban «cargando» para siempre y los botones lanzaban error

- **Informado por:** Revisión de código (agente ed-bubble-dev), 03-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.6
- **Qué pasaba:** al cortarse la wifi o caducar la sesión, el shim devolvía `null` y el renderer hacía `r.ok` (TypeError dentro de funciones async) sin restaurar los indicadores de «ocupado» (`ui.mk.loading`, `ui.nr.busy`, `ui.trRoute.busy`, `ui.search.loading`, `ui.sel.loading`): tras reconectar seguían cargando hasta recargar la página. Mismo patrón que el #46, pero en la capa de la tablet.
- **Causa:** `shim.js` resolvía con `null` las llamadas en vuelo, las de error `auth` y las acciones sin cola cuando no había conexión.
- **Arreglo:** `app/renderer/web/shim.js`: para los canales que responden `{ ok, ... }` (`ed:run`, `ed:plot`, `ed:neutron-plot`, `ed:target-set`, `ed:markets`, `ed:suggest`, `ed:system`, `ed:trade-sell`, `ed:trade-route`, `ed:buy-search`) devuelve `{ ok:false, error:'Sin conexión con el PC' }`; el resto sigue con `null`. No se han tocado los `r.ok` de `app.js`.
- **Prueba:** «#74: shim de la tablet…» en `app/test/run-tests.js` (solo comprueba el código del shim; no se ha probado con una tablet real cortando la wifi).

### 75 · La caché de consultas a Spansh crecía sin límite

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** en sesiones largas (muchas búsquedas de sistemas, mercados, rutas) la memoria de la app iba creciendo; las entradas caducadas no se borraban nunca.
- **Causa:** `cached()` solo comprobaba la caducidad al volver a pedir la misma clave; no había tope ni purga.
- **Arreglo:** `core/spansh.js`: tope de 300 entradas; al llegar, se purgan las caducadas y, si aún sobra, se borra la más antigua.
- **Prueba:** «#75 spansh: la caché tiene tope y expulsa la más antigua» en `test/run-tests.js`.

### 76 · EDDN: un error al procesar un mensaje cortaba la conexión con el servidor

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** si el código que usa los mensajes de EDDN lanzaba una excepción (p. ej. con un mensaje con campos raros), la app cerraba y reabría la conexión como si fuera un fallo de red, y el error no quedaba registrado.
- **Causa:** en `_onData` el mismo `try/catch` envolvía el análisis de tramas ZMTP y la entrega del mensaje al consumidor; cualquier error acababa en `_fail`.
- **Arreglo:** `core/zmtp.js`: los mensajes completos se recogen dentro del `try` del protocolo y se entregan después, en su propio `try/catch`; un error del consumidor emite `consumer-error` y no llama a `_fail`. `core/eddn.js` lo reenvía y `app/main.js` lo escribe en `ed-bubble.log`.
- **Prueba:** «#76 zmtp: un error del consumidor no cierra la conexión; uno del framing sí» en `test/run-tests.js`.

### 77 · Location (a otro sistema) y CarrierJump no limpiaban cuerpos, exobiología, asentamientos ni aproximación del sistema anterior

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** tras un `Location` en otro sistema (p. ej. al entrar en el juego o tras morir y reaparecer) o un salto de portanaves, seguían apareciendo cuerpos, muestras de exobiología y asentamientos del sistema anterior.
- **Causa:** solo `FSDJump` hacía esa limpieza.
- **Arreglo:** `core/model.js`: nueva función `clearSystemData`, usada por `FSDJump`, `CarrierJump` y `Location` (este último solo si cambia `SystemAddress`, para conservar lo escaneado al reconectar en el mismo sistema).
- **Prueba:** «#77 modelo: Location a otro sistema y CarrierJump limpian…» en `test/run-tests.js`.

### 78 · Journal: la excepción de un oyente se perdía sin rastro

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** si un oyente fallaba al procesar un evento, el fallo desaparecía sin dejar rastro y el evento quedaba a medias.
- **Causa:** en `_readNewBytes` el `emit('event')` estaba dentro del `try` pensado para `JSON.parse`, cuyo `catch` vacío se tragaba cualquier excepción.
- **Arreglo:** `src/services/journal-tailer.js`: el `JSON.parse` y el `emit` van en `try` distintos; un fallo de oyente emite `listener-error` con el nombre del evento (o `console.error` si nadie escucha) y el bucle sigue. `app/main.js` lo escribe en `ed-bubble.log`. Nota: como en todo `EventEmitter`, los oyentes posteriores al que falla no reciben ese evento.
- **Prueba:** «#78 journal: la excepción de un oyente se avisa con el nombre del evento y el bucle sigue» en `test/run-tests.js`.

### 79 · Touch Portal › Estación: «Última receta aplicada» salía «undefined»

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** tras aplicar una receta de ingeniero, el estado mostraba «undefined (Grado N)».
- **Causa:** el handler leía `Blueprint_Localised`/`Blueprint`; el evento `EngineerCraft` trae `BlueprintName` (el modelo de la app ya lo usaba). El doc 02 no describe este evento; se contrastó con `core/model.js`.
- **Arreglo:** `src/handlers/station.js`: usa `BlueprintName_Localised`/`Blueprint_Localised` si existen y, si no, `BlueprintName`.
- **Prueba:** «#79 estación: EngineerCraft usa BlueprintName» en `test/run-tests.js` (con un evento construido a mano, no con uno real del juego).

### 80 · Touch Portal › Powerplay: «méritos que faltan» saltaba al umbral completo

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** al llegar un `PowerplayRank` (sin méritos) el contador de méritos que faltan se calculaba con 0 méritos y mostraba el umbral completo; `PowerplayMerits` (sin rango) no lo actualizaba.
- **Causa:** `applyMerits` calculaba el resto solo con los datos del evento en curso, sin recordar los últimos conocidos.
- **Arreglo:** `src/handlers/powerplay.js`: se guardan el último rango y los méritos totales; el resto se recalcula siempre con ambos (umbrales de `powerplay-ranks.js`), nunca por debajo de 0. Si aún no se conocen los méritos, no se inventa el dato.
- **Prueba:** «#80 powerplay: los méritos que faltan se derivan de rango y méritos totales…» en `test/run-tests.js`.

### 81 · Touch Portal: al arrancar, el repaso del Journal en curso dispara los pulsos como si fueran en vivo

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** al abrir el plugin, el Journal de la sesión se relee entero y los handlers que usan `state.pulse` (p. ej. `isJumping`, `shieldsDown`, `heatWarning`) pueden activar estados temporales por eventos antiguos.
- **Causa:** `JournalTailer` empieza a propósito desde el principio del fichero del journal actual para reconstruir el estado (así lo dice su comentario); los handlers de `src/handlers/` no distinguen eventos antiguos de vivos. El comentario de `readFromStart` dice lo contrario y está desfasado.
- **Arreglo:** el repaso inicial se mantiene (reconstruye el estado y `reloadJournal` sigue funcionando), pero ahora va marcado. `src/services/journal-tailer.js`: el evento `event` lleva un segundo argumento `{ historical }`, true en el primer repaso al arrancar y en `reloadFromStart`, false en lo escrito después y en ficheros nuevos durante la ejecución (sesión en vivo). `plugin.js`: pone `state.replaying` mientras despacha un evento histórico. `src/services/state-store.js`: `pulse` no hace nada si `replaying`. No hay otros disparos de eventos o sonidos fuera de `pulse`. También se corrigió el comentario desfasado de `readFromStart`.
- **Prueba:** «#81 state.pulse ignora los eventos del repaso inicial y funciona en vivo» y «#81 journal: el repaso inicial y reloadFromStart salen marcados como históricos» en `test/run-tests.js` (el estado reconstruido sigue cubierto por las pruebas de handlers; no probado con Touch Portal real).

### 82 · Tablet: un error del servidor web después de arrancar se trataba como fallo de arranque

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Tablet: un error del servidor web después de arrancar se trataba como fallo de arranque.
- **Causa:** `srv.once('error')` seguía registrado tras escuchar con éxito; un error posterior (p. ej. de red) ejecutaba el manejador de arranque: marcaba el servidor como caído (`this.server = null`) con el servidor aún en marcha y resolvía otra vez la promesa.
- **Arreglo:** El manejador de arranque es ahora una función con nombre y se quita (`removeListener`) en cuanto el servidor escucha. (`app/webserver.js`)
- **Prueba:** «#82 webserver…» en `app/test/run-tests.js` (solo comprueba el código; no se ha provocado un error de red real).

### 83 · Tablet: al reconectar se enviaban llamadas en cola de hace minutos

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Tablet: al reconectar se enviaban llamadas en cola de hace minutos.
- **Causa:** la cola de llamadas hechas sin conexión no caducaba nunca; al reconectar se ejecutaban búsquedas y consultas ya obsoletas (`ed:run`, `ed:plot`, etc. ya estaban excluidas de la cola).
- **Arreglo:** Cada llamada en cola guarda su hora; al vaciar la cola, las de más de 20 s se resuelven como «sin conexión», salvo los canales durables `ed:settings-set` y `ed:pp-track`. (`app/renderer/web/shim.js`)
- **Prueba:** «#83 shim de la tablet…» en `app/test/run-tests.js` (comprueba el código; no se ha probado con una tablet real).

### 84 · Ajustes: claves heredadas como «jump.toString» pasaban la validación

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Ajustes: claves heredadas como «jump.toString» pasaban la validación.
- **Causa:** `cleanPref` usaba `sub in DEFAULT_PREFS.jump`, que acepta también propiedades heredadas del prototipo («toString», «constructor»…), de modo que se podían guardar ajustes inexistentes en `settings.json`.
- **Arreglo:** Se comprueba con `Object.prototype.hasOwnProperty` y solo si la clave es texto. (`app/main.js`)
- **Prueba:** Sin prueba automática: `cleanPref` vive en `app/main.js` y no se puede importar sin Electron.

### 85 · Touch Portal › Navegación: el cuerpo actual se quedaba con el del sistema anterior

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Touch Portal › Navegación: el cuerpo actual se quedaba con el del sistema anterior.
- **Causa:** tras saltar a otro sistema, «Cuerpo actual» seguía mostrando la estación o el cuerpo anterior hasta el siguiente atraque o Location.
- **Arreglo:** `FSDJump` vacía `currentBody`; `CarrierJump` actualiza sistema y cuerpo (antes no tenía manejador en Navegación). (`src/handlers/nav.js`)
- **Prueba:** «#85 nav…» en `test/run-tests.js`.

### 86 · Touch Portal › Escuadrón: al abandonarlo, ser expulsado o disolverse el nombre y el rango se quedaban

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Touch Portal › Escuadrón: al abandonarlo, ser expulsado o disolverse el nombre y el rango se quedaban.
- **Causa:** `LeftSquadron`, `KickedFromSquadron` y `DisbandedSquadron` traen el nombre del escuadrón y el manejador general lo volvía a escribir en el estado; nunca se vaciaba. (En la app de escritorio, `core/cmdr.js` ya lo vaciaba bien.)
- **Arreglo:** Para esos tres eventos se vacían nombre y rango y se mantiene el pulso del último evento. (`src/handlers/squadron.js`)
- **Prueba:** «#86 escuadrón…» en `test/run-tests.js`.

### 87 · Spansh: la respuesta tardía de un sistema anterior podía pisar el estado del sistema actual

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Spansh: la respuesta tardía de un sistema anterior podía pisar el estado del sistema actual.
- **Causa:** si Spansh fallaba para un sistema del que ya te habías ido, `lookHere` guardaba el error como datos del sistema actual y reiniciaba su marca, y `lookExplore` reiniciaba la marca del sistema nuevo (consultas repetidas y avisos de error ajenos). El caso de éxito ya se descartaba.
- **Arreglo:** En ambos `catch` se descarta el fallo (solo cuenta para la espera de reintentos) si el sistema ya no es el actual. (`app/main.js`)
- **Prueba:** Sin prueba automática: son funciones de `app/main.js` (Electron).

### 88 · Ajustes: un corte durante el guardado podía dejar `settings.json` a medias

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Ajustes: un corte durante el guardado podía dejar `settings.json` a medias.
- **Causa:** `saveSettings` escribía directamente sobre el fichero; si la app se cerraba o fallaba a mitad, el JSON quedaba truncado y al arrancar se perdían todos los ajustes.
- **Arreglo:** Se escribe en `settings.json.tmp` y luego se renombra (`renameSync`), que es atómico en el mismo volumen. Los demás ficheros guardados con `writeFileSync` no se han tocado. (`app/main.js`)
- **Prueba:** Sin prueba automática: depende de la carpeta de datos de Electron.

### 89 · La confirmación de «Expulsar toda la carga» solo se exigía en la ventana; desde la tablet bastaba una llamada

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** La confirmación de «Expulsar toda la carga» solo se exigía en la ventana; desde la tablet bastaba una llamada.
- **Causa:** `ed:run` ejecutaba cualquier acción; el aviso de «pulsa otra vez» (`confirm: true` en `eject` y `srv_eject`) solo existía en `runAction` del renderer.
- **Arreglo:** `ed:run` recibe ahora un segundo argumento `confirmed` y, si la acción tiene `confirm` y no llega `true`, responde `needs-confirm` sin pulsar teclas. `preload.js` lo reenvía y `runAction` lo manda tras armar la acción (flujo de dos pulsaciones intacto). Nota: no es autenticación, solo evita una llamada suelta sin confirmar; la tablet ya está autenticada por PIN o sesión. (`app/main.js`, `app/preload.js`, `app/renderer/app.js`)
- **Prueba:** «#89 ed:run exige confirmación…» en `app/test/run-tests.js` (comprueba el código; no se ha probado pulsando el botón).

### 90 · Pegar coordenadas: con el portapapeles del PC sin respuesta (tablet sin conexión) lanzaba TypeError

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Pegar coordenadas: con el portapapeles del PC sin respuesta (tablet sin conexión) lanzaba TypeError.
- **Causa:** `ed:clipboard-read` devuelve `null` en la tablet sin conexión y el código hacía `text.trim()` sobre `null` (en «pegar» y «pegar y fijar»).
- **Arreglo:** `text = (await clipboardRead()) || ''` en los dos sitios. (`app/renderer/app.js`)
- **Prueba:** «#90 y #91…» en `app/test/run-tests.js` (comprueba el código).

### 91 · Accesos: abrir o guardar uno sin conexión lanzaba TypeError en la tablet

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Accesos: abrir o guardar uno sin conexión lanzaba TypeError en la tablet.
- **Causa:** `ed:link-open` y `ed:link-save` responden `{ ok, error }` pero no estaban en `OK_CH`, así que sin conexión el shim devolvía `null` y el renderer hacía `r.ok`. Mismo patrón que el #74.
- **Arreglo:** Se añaden a `OK_CH`: devuelven `{ ok:false, error:'Sin conexión con el PC' }`. Se eligió esto y no `r?.ok` en `app.js` por coherencia con el #74. (`app/renderer/web/shim.js`)
- **Prueba:** «#90 y #91…» en `app/test/run-tests.js` (comprueba el código; no se ha probado con una tablet real).

### 92 · BGS: las naves capitales de una zona de conflicto en el espacio contaban aunque la zona ya hubiera caducado

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** desarrollo (página BGS nueva, aún sin publicar) · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** BGS: las naves capitales de una zona de conflicto en el espacio contaban aunque la zona ya hubiera caducado.
- **Causa:** `CapShipBond` no aplicaba el límite de 5 minutos sin bonos (`CZ_TIMEOUT`) que sí aplica `FactionKillBond`.
- **Arreglo:** `CapShipBond` cierra la zona y no cuenta si pasaron más de 5 min desde la última acción. (`core/bgs.js`)
- **Prueba:** «#92 BGS: CapShipBond…» en `app/test/run-tests.js`.

### 93 · BGS: tras un Location en otro sistema, las compras y ventas se atribuían a la facción de la estación anterior

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** desarrollo (página BGS nueva, aún sin publicar) · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** BGS: tras un Location en otro sistema, las compras y ventas se atribuían a la facción de la estación anterior.
- **Causa:** `Location` solo borraba la facción y el tipo de estación en `FSDJump`; un `Location` en otro sistema (sin atracar, o atracado sin `StationFaction`) heredaba los del sistema anterior.
- **Arreglo:** Se detecta el cambio de sistema (`SystemAddress` distinto del actual) y se borran la facción y el tipo de estación; un `Location` en el mismo sistema los conserva. (`core/bgs.js`)
- **Prueba:** «#93 BGS: un Location en otro sistema…» en `app/test/run-tests.js`.

### 94 · BGS: una acción con fecha inválida se contaba como de «ahora»

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** desarrollo (página BGS nueva, aún sin publicar) · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** BGS: una acción con fecha inválida se contaba como de «ahora».
- **Causa:** `tsMs` devuelve la hora actual si el timestamp no se puede leer, así que la acción caía en el tick actual aunque fuera de otro.
- **Arreglo:** `addAct` descarta las acciones cuya fecha no se puede leer (en la práctica el juego siempre la escribe; es una protección). (`core/bgs.js`)
- **Prueba:** «#94 BGS: una acción con fecha inválida se descarta» en `app/test/run-tests.js`.

### 95 · Controles: las cámaras 1 a 10 no se revisaban ni tenían nombre, y había un nombre sin uso y un comentario fuera de sitio

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Controles: las cámaras 1 a 10 no se revisaban ni tenían nombre, y había un nombre sin uso y un comentario fuera de sitio.
- **Causa:** las acciones `cam_1` a `cam_10` usan `VanityCameraOne`…`Ten`, que no estaban en `CHECK_GROUPS` ni en `BIND_NAMES`: la revisión de controles no avisaba de que faltaban. Nota: quien no tenga esas teclas asignadas verá ahora diez avisos más en el grupo «Cámara».
- **Arreglo:** Se añaden a `CHECK_GROUPS` (Cámara) y a `BIND_NAMES`. Se quita `UI_Back` de `BIND_NAMES` (no se usa en ningún sitio; las demás entradas sí se usan en «Trazar ruta»). El comentario de la macro de atraque pasa a estar sobre `dock`. (`core/actions.js`)
- **Prueba:** «#95 controles: las cámaras 1 a 10…» en `app/test/run-tests.js`.

### 96 · Skull Mining: «Usar la conexión de EDMC» desde la tablet sin conexión lanzaba TypeError

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Skull Mining: «Usar la conexión de EDMC» desde la tablet sin conexión lanzaba TypeError.
- **Causa:** `ed:skull-connect` responde `{ ok, error }` pero no estaba en `OK_CH`; sin conexión el shim devolvía `null` y `skullAction` hacía `r.ok`. Mismo patrón que #74 y #91.
- **Arreglo:** Se añade a `OK_CH`. (`app/renderer/web/shim.js`)
- **Prueba:** Sin prueba automática (comprobado leyendo el código; no se ha probado con una tablet).

### 97 · El vehículo desplegado (SRV, Rhino, Nomad) seguía «fuera» tras cerrar el juego o morir

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** El vehículo desplegado (SRV, Rhino, Nomad) seguía «fuera» tras cerrar el juego o morir.
- **Causa:** `state.srv` solo se vaciaba con `DockSRV`, `SRVDestroyed`, `DockVessel` y `VesselDestroyed`; con la app abierta entre dos sesiones del juego (o tras morir) quedaba el vehículo y el material recogido de antes. El manejador de Touch Portal sí limpiaba en esos casos.
- **Arreglo:** Nueva `clearVehicle`, usada por `LoadGame`, `Died` y el nuevo `Resurrect`. `Died` y `Resurrect` también borran `shipSurface` (la nave aparcada se pierde); `LoadGame` no, porque la nave puede seguir aparcada en la superficie al volver a entrar. (`core/model.js`)
- **Prueba:** «#97 modelo: LoadGame, Died y Resurrect…» en `app/test/run-tests.js`.

### 98 · Powerplay: al cambiar de potencia o dejarla, la app seguía mostrando la antigua

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Powerplay: al cambiar de potencia o dejarla, la app seguía mostrando la antigua.
- **Causa:** el motor de la app solo conocía `Powerplay` y `PowerplayRank`; `PowerplayJoin`, `PowerplayLeave` y `PowerplayDefect` no tenían manejador (el de Touch Portal sí).
- **Arreglo:** `PowerplayJoin` y `PowerplayDefect` fijan la nueva potencia con rango 0 y méritos 0; `PowerplayLeave` deja potencia, rango y méritos en null. (`core/model.js`)
- **Prueba:** «#98 modelo: PowerplayJoin…» en `app/test/run-tests.js`.

### 99 · Buscador de sistemas: una respuesta tardía repintaba resultados con el campo ya casi vacío

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Buscador de sistemas: una respuesta tardía repintaba resultados con el campo ya casi vacío.
- **Causa:** al bajar de 3 caracteres se limpiaban los resultados pero no se invalidaba la petición en vuelo (`ui.search.seq`), que al llegar se pintaba igualmente.
- **Arreglo:** `ui.search.seq += 1` en esa rama. (`app/renderer/app.js`)
- **Prueba:** «#99 buscador…» en `app/test/run-tests.js` (comprueba el código).

### 100 · Discord: el reintento automático del informe BGS repetía los mensajes ya enviados

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** desarrollo (página BGS nueva, aún sin publicar) · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Discord: el reintento automático del informe BGS repetía los mensajes ya enviados.
- **Causa:** si un informe troceado en varios mensajes fallaba a partir del segundo, cada reintento (hasta 6) volvía a mandar desde el primero.
- **Arreglo:** `bgsSend` acepta la parte desde la que seguir y devuelve cuántas se enviaron al fallar; el envío automático guarda el texto y esa cuenta mientras dura el tick pendiente y reanuda desde ahí. El envío a mano no cambia. (`app/main.js`)
- **Prueba:** «#100 BGS Discord…» en `app/test/run-tests.js` (solo comprueba el código; no se ha probado contra Discord).

### 101 · «Bajo ataque» saltaba también cuando atacaban a tu caza o a la nave nodriza

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** «Bajo ataque» saltaba también cuando atacaban a tu caza o a la nave nodriza.
- **Causa:** `UnderAttack` trae `Target` (por ejemplo `You`, `Fighter`, `Mothership`) y la alerta no lo miraba.
- **Arreglo:** Solo cuenta si `Target` es `You` o falta (así no se pierde el aviso si el campo no viniera). Los valores `Fighter` y `Mothership` salen de lo que recuerdo del Journal, no de un Journal real revisado aquí. (`core/derive.js`)
- **Prueba:** «#101 alertas…» en `app/test/run-tests.js`.

### 102 · Un Nomad (u otro vehículo) lanzado por otro jugador se tomaba como tuyo

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Un Nomad (u otro vehículo) lanzado por otro jugador se tomaba como tuyo.
- **Causa:** `LaunchVessel` no comprobaba `PlayerControlled`, a diferencia de `LaunchSRV` y del manejador de Touch Portal (doc 03).
- **Arreglo:** `LaunchVessel` se ignora si `PlayerControlled` es `false`. (`core/model.js`)
- **Prueba:** «#102 modelo: LaunchVessel…» en `app/test/run-tests.js`.

### 103 · Trazar ruta: podía darse por buena una ruta que no se había trazado

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Trazar ruta: podía darse por buena una ruta que no se había trazado.
- **Causa:** la verificación aceptaba que la ruta acabara en el destino o que el destino fijado coincidiera, aunque ya fuera así antes de trazar.
- **Arreglo:** Se guarda lo que había antes: si ya coincidía con el destino, solo se confirma cuando la ruta o el destino fijado han cambiado. Efecto secundario: volver a trazar exactamente la misma ruta puede acabar en «el juego no confirmó la ruta» aunque esté bien, porque no hay nada que cambie para comprobarlo. (`core/plot.js`)
- **Prueba:** «#103 trazar ruta…» en `app/test/run-tests.js`.

### 104 · Los avisos de peligro podían quedar ocultos en la cabecera cuando había muchos

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Los avisos de peligro podían quedar ocultos en la cabecera cuando había muchos.
- **Causa:** la cabecera recorta lo que no cabe y los avisos salían sin ordenar por gravedad: con 5 o más (combate), «Bajo ataque» o «Interdicción» podían quedar fuera sin indicación.
- **Arreglo:** Nueva `derive.sortAlerts` (peligro, aviso y atraque concedido, información; estable dentro de cada grupo), usada al generar los avisos y al unir los de EDDN. En la cabecera, `fitAlerts` esconde los que no caben y añade un chip «+N» con su texto en el globo. Los avisos que se ven siguen con su `data-goto`. El chip no es pulsable. (`core/derive.js`, `app/main.js`, `app/renderer/app.js`)
- **Prueba:** «#104 alertas…» en `app/test/run-tests.js` (el orden; el chip depende de medir la ventana y no se ha probado en pantalla).

### 105 · Desactivar el salto automático a Vuelo desactivaba también el de A pie

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Desactivar el salto automático a Vuelo desactivaba también el de A pie.
- **Causa:** el modo `onfoot` no tenía ajuste propio y `jumpAllowed` lo mandaba al de Vuelo.
- **Arreglo:** Nuevo ajuste `jump.apie` («A pie» en Ajustes) y `jumpAllowed` lo usa. Para no cambiar nada a quien ya tiene ajustes guardados, si aún no existe se toma el valor de Vuelo. `cleanPref` lo acepta porque sale de `DEFAULT_PREFS.jump`. (`app/main.js`, `app/renderer/app.js`)
- **Prueba:** «#105 ajustes…» en `app/test/run-tests.js` (comprueba el código).

### 106 · Plan de colonización: barras de carga mal calculadas si la lista no venía ordenada

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Plan de colonización: barras de carga mal calculadas si la lista no venía ordenada.
- **Causa:** el máximo de las barras se tomaba del primer elemento, suponiendo orden descendente.
- **Arreglo:** `Math.max(1, ...sel.cargo.map((x) => x.t))`. (`app/renderer/app.js`)
- **Prueba:** «#106 y #107…» en `app/test/run-tests.js` (comprueba el código).

### 107 · Si fallaba el pintado de una pantalla, el cuerpo se quedaba con la anterior sin avisar

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Si fallaba el pintado de una pantalla, el cuerpo se quedaba con la anterior sin avisar.
- **Causa:** `render()` solo ponía el error en la cabecera.
- **Arreglo:** Además se escribe un aviso corto en el cuerpo; se reintenta en la siguiente actualización. (`app/renderer/app.js`)
- **Prueba:** «#106 y #107…» en `app/test/run-tests.js` (comprueba el código).

### 108 · Combate: datos del objetivo anterior y zona vieja tras saltar con el carrier

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Al fijar otra nave del mismo tipo que la anterior, el panel enseñaba el piloto, la facción y el estado legal del objetivo anterior hasta escanearla. Tras un salto del carrier seguían la zona de conflicto y los conflictos del sistema de origen.
- **Causa:** `ShipTargeted` heredaba los datos del objetivo anterior siempre que fuese el mismo tipo de nave, sin mirar si era el mismo objetivo; y no había manejo de `CarrierJump` en `core/combat.js`.
- **Arreglo:** Solo se heredan datos si el evento trae `ScanStage` mayor que 0 (el escaneo del mismo objetivo avanzando); `CarrierJump` limpia zona y objetivo y relee los conflictos como `FSDJump`. (`core/combat.js`)
- **Prueba:** «#108 combate…» en `test/run-tests.js`.

### 109 · Touch Portal: nombre del objetivo desfasado

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** El estado del nombre del objetivo mantenía el del objetivo anterior al fijar uno nuevo sin escanear.
- **Causa:** El manejador solo escribía el nombre cuando el evento traía `PilotName`.
- **Arreglo:** Si el evento no trae piloto y el escaneo está en fase 0, el nombre se vacía. (`src/handlers/combat.js`)
- **Prueba:** «#109 combate (Touch Portal)…».

### 110 · Misiones activas desajustadas tras reiniciar la sesión

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Tras «Reiniciar sesión» el número de misiones activas empezaba de cero aunque siguieran activas, y el evento `Missions` no corregía los IDs que sobraban.
- **Causa:** `SessionStats.reset()` creaba un conjunto nuevo de IDs activos (no es un contador de sesión) y `Missions` solo añadía.
- **Arreglo:** `reset()` conserva el conjunto; `Missions` lo sustituye por la lista que trae el evento. (`src/session-stats.js`, `src/handlers/missions.js`)
- **Prueba:** «#110 misiones…».

### 111 · Exploración: escaneos contados dos veces

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** El contador de escaneos de la sesión subía en cada evento `Scan`; si un cuerpo daba AutoScan y luego Detailed contaba dos.
- **Causa:** Se contaba por evento y no por cuerpo.
- **Arreglo:** Se guardan los cuerpos ya contados (sistema, BodyID y nombre) y un cuerpo repetido no suma. El resumen exportado no incluye ese conjunto. (`src/handlers/exploration.js`, `src/actions.js`). No se ha comprobado con diarios reales cuántos eventos genera cada tipo de escaneo; el arreglo no pierde escaneos de cuerpos distintos.
- **Prueba:** «#111 exploración…».

### 112 · Fechas de EDDN y Spansh comparadas como texto

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Un dato de Spansh podía considerarse más viejo o más nuevo que uno de EDDN por el formato de la fecha (`T` y `Z` frente a espacio y `+00`).
- **Causa:** Comparación de cadenas en `LiveData.systemEvent` y en la inserción por fecha de `addRemoteControl`.
- **Arreglo:** Se comparan como fechas (`Date.parse`) y solo si alguna no se entiende se compara como texto. (`core/live.js`, `core/engine.js`)
- **Prueba:** «#112 live…» (comprueba el código y el orden de las fechas).

### 113 · Carrier: distancia desfasada y fallos guardados para siempre

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** La distancia al carrier mostraba la calculada desde el sistema donde estabas antes de saltar; si la consulta fallaba no se volvía a intentar hasta reiniciar.
- **Causa:** La caché usaba solo el nombre del sistema del carrier, aunque la distancia depende del sistema actual, y guardaba el fallo sin caducidad.
- **Arreglo:** La clave incluye el sistema actual y un fallo se reintenta a los 30 s. (`app/renderer/app.js`)
- **Prueba:** «#113 y #114…» en `app/test/run-tests.js` (comprueba el código).

### 114 · Exobiología: especies repetidas en «Posible:» y paginación de «Cerca · EDDN»

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Especies como «Luteolum Anemone» y «Croceum Anemone» salían como «Anemone · Anemone»; el paginador de «Cerca · EDDN» podía no coincidir con la lista y no volvía a la primera página al cambiar de pestaña.
- **Causa:** El nombre corto quitaba la primera palabra sin comprobar repeticiones; el número de páginas usaba 7 fijo en vez de lo que cabe en pantalla.
- **Arreglo:** `shortSpList` usa el nombre completo cuando el corto se repite; el paginador usa `fitN('exonear', 7)`; al cambiar de pestaña se vuelve a la página 1. (`app/renderer/app.js`)
- **Prueba:** «#113 y #114…» en `app/test/run-tests.js`.

### 115 · CarrierJump de un carrier ajeno se acepta si no se conoce tu CarrierID

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** —
- **Qué pasaba:** Si viajas como pasajero en el carrier de otro comandante y aún no se conoce tu propio carrier, la pantalla Carrier puede enseñar ese salto como el de tu carrier.
- **Causa:** `core/carrier.js` descarta el salto solo cuando conoce `own.id` y no coincide con el `MarketID`; sin ID propio acepta cualquiera. No se ha podido comprobar con diarios reales.
- **Arreglo:** Pendiente. Ya se compara con el ID conocido; endurecerlo más podría perder saltos legítimos, así que se deja abierto hasta tener un diario real con ese caso.
- **Prueba:** —

### 116 · Equipo: slots especiales sin mostrar en el cuadro de módulos

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** —
- **Qué pasaba:** Slots como `PlanetaryApproachSuite` no aparecen en las columnas del cuadro de módulos de Touch Portal.
- **Causa:** `HARDPOINT_RE`, `UTILITY_RE` y `OPTIONAL_RE` de `src/services/module-names.js` no los reconocen. Los limpets y hangares de caza van en slots opcionales normales (`SlotNN_SizeN`) y sí salen; la revisión inicial los daba por perdidos y no era así. Es probable que se omitan a propósito.
- **Arreglo:** Pendiente: falta confirmar con un diario real los nombres de slot y si se quieren mostrar.
- **Prueba:** —

### 117 · Tablet: servidor duplicado o suelto al arrancar y parar seguido

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Con Tablet activada, dos arranques seguidos (o apagarla justo mientras arrancaba) podían dejar un servidor escuchando que la app ya no controlaba: Ajustes decía que estaba parado y no se podía cerrar.
- **Causa:** `WebClientServer.start()` solo guardaba el servidor al terminar de escuchar, así que una segunda llamada creaba otro; su fallo (puerto ocupado) ponía `server = null` y perdía el primero. `stop()` durante el arranque no encontraba nada que cerrar.
- **Arreglo:** `start()` guarda la promesa del arranque en curso (`starting`) y la reutiliza; `stop()` durante el arranque lo marca para cerrarlo al terminar. En `webApply` se espera a ese cierre antes de volver a arrancar en el mismo puerto. (`app/webserver.js`, `app/main.js`)
- **Prueba:** «#117 webserver…» en `app/test/run-tests.js` (servidor real: doble arranque, parada durante el arranque y puerto libre después).

### 118 · Tablet: conexiones sin autenticar que no caducaban

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Una conexión que no mandaba PIN ni token se quedaba abierta para siempre (hasta 16 por IP), y podía enviar mensajes grandes que el servidor leía enteros.
- **Causa:** El control de «tablet muerta» se renueva con cualquier dato, también con las respuestas a los ping.
- **Arreglo:** Una conexión sin autenticar se cierra a los 30 s (la comprobación va en el latido, cada 15 s, así que puede tardar hasta 45 s) y, sin autenticar, un mensaje de más de 2 KB la cierra. (`app/webserver.js`)
- **Prueba:** «#118 webserver…».

### 119 · Acciones del juego: ids heredados del objeto

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Pedir una acción llamada «constructor» o «toString» (por ejemplo desde la tablet) devolvía un error interno en vez de «unknown-action». No enviaba teclas.
- **Causa:** `ACTIONS[id]` encuentra claves heredadas de `Object.prototype`.
- **Arreglo:** Nueva `getAction(id)` con `hasOwnProperty`, usada en `build` y en `ed:run`. (`core/actions.js`, `app/main.js`)
- **Prueba:** «#119 acciones…».

### 120 · Trazar ruta: mapa galáctico abierto al cancelar o fallar

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Si se cancelaba (o fallaba un paso) con el mapa ya abierto, el mapa se quedaba abierto en el juego.
- **Causa:** El mapa solo se cerraba en el camino normal, no en el `catch`.
- **Arreglo:** En el `catch` se cierra el mapa si Status.json dice que sigue abierto, salvo si el error es «focus-lost», «focus-failed», «game-not-running» o «no-key» (ahí no se envía nada más). (`core/plot.js`)
- **Prueba:** «#120 trazar ruta…».

### 121 · Instalador: lista de archivos de stage.js sin comprobar

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** No fallaba nada hoy, pero si alguien añadía un `require` de `src/` o `definitions/` nuevo en `core/` o `app/`, el instalador saldría roto sin que ninguna prueba lo avisara.
- **Causa:** `app/scripts/stage.js` copia a mano solo algunos archivos de `src/services/` y `definitions/flags.js`.
- **Arreglo:** Solo prueba, sin cambios de código: recorre los `require` relativos de `core/`, `app/main.js`, `preload.js`, `webserver.js` (y de lo que cargan en `src/` y `definitions/`) y comprueba que cada uno está en la lista de `stage.js`.
- **Prueba:** «#121 instalador…».

### 122 · Touch Portal: CarrierJump no actualizaba los datos del sistema

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Tras saltar con tu carrier, los estados de alineamiento, gobierno, economía, seguridad y población seguían siendo los del sistema anterior, y el panel de control de Powerplay seguía mostrando el sistema de antes. La app de escritorio no se veía afectada.
- **Causa:** Los handlers de `nav` y de `powerplay` del plugin solo tomaban esos datos de `Location` y `FSDJump`; `CarrierJump` solo ponía sistema y cuerpo.
- **Arreglo:** En `nav.js` los datos del sistema los comparten `FSDJump` y `CarrierJump` (este último no toca la distancia ni el combustible del último salto, que son de tu nave). En `powerplay.js`, `CarrierJump` usa el mismo manejo que `FSDJump`. (`src/handlers/nav.js`, `src/handlers/powerplay.js`)
- **Prueba:** «#122 nav y Powerplay…» en `test/run-tests.js` (ejecuta los handlers).

### 123 · Touch Portal: invitaciones y solicitudes cambiaban tu escuadrón

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Al recibir `InvitedToSquadron` o `AppliedToSquadron`, el nombre de tu escuadrón pasaba a ser el del escuadrón invitante o al que habías solicitado entrar.
- **Causa:** El handler ponía el nombre con cualquier evento de escuadrón que lo trajera.
- **Arreglo:** El nombre solo se fija con `SquadronStartup`, `SquadronCreated`, `JoinedSquadron` y `WonATrophyForSquadron`; los demás solo actualizan el último evento. (`src/handlers/squadron.js`)
- **Prueba:** «#123 escuadrón…».

### 124 · Touch Portal: méritos ganados negativos al cambiar de potencia

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Tras unirte, defectar o abandonar una potencia, el total de méritos volvía a 0 pero los «ganados» salían negativos (por ejemplo −5.000).
- **Causa:** Los tres handlers ponían el total a 0 sin reiniciar la base de la sesión (`meritsAtReset`).
- **Arreglo:** Antes de aplicar el 0 se reinicia `meritsAtReset`, de modo que los méritos siguientes se cuentan desde cero. (`src/handlers/powerplay.js`)
- **Prueba:** «#124 Powerplay…».

### 125 · Trazar ruta: se quedaba «ocupado» si algo fallaba

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Si fallaba algo antes del bloque protegido de `plotRoute` (por ejemplo al leer el estado), todos los intentos posteriores de trazar ruta devolvían «ocupado» hasta reiniciar la app. No se ha visto en uso real: se encontró leyendo el código.
- **Causa:** `plotting` solo se limpiaba cuando `plotRoute` volvía con normalidad.
- **Arreglo:** `ed:plot` usa `try/catch/finally`: un fallo devuelve `{ok:false}` y `plotting` siempre se limpia. La cancelación usa el objeto de esta ejecución. (`app/main.js`)
- **Prueba:** «#125 ed:plot…» (comprueba el código; no ejecuta Electron).

### 126 · Flota: dos naves del mismo modelo se pisaban los módulos guardados

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** Si tenías dos naves del mismo tipo (por ejemplo dos Python), solo se recordaban los módulos de la última, y al comparar una build o calcular la lista de deseos se usaban los de esa.
- **Causa:** La flota guardada (`fleet`) usaba solo el tipo de nave como clave.
- **Arreglo:** La clave pasa a `tipo|ShipID`. Los datos ya guardados con la clave antigua (solo el tipo) se siguen leyendo, sin migrar el archivo: para cada tipo se usa la entrada más reciente (`fleetOfType`, `fleetTypes`). (`core/model.js`, `app/main.js`: `wishFor` e importación de builds)
- **Prueba:** «#126 flota…» (ejecuta `applyEvent` con Loadout).

### 127 · Ruta de comercio y plataformas de minería: entradas sin límite

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** No se vio en uso real: se encontró leyendo el código. Cifras enormes o absurdas en la ruta de comercio (saltos, capital, bodega, alcance) iban tal cual a Spansh, y la lista de plataformas de minería podía crecer sin fin.
- **Causa:** `ed:trade-route` y `ed:rig` no acotaban lo recibido de la ventana o de la tablet.
- **Arreglo:** Saltos 1-10, bodega 1-5000, alcance 1-500 y capital 0-1e12 (valores no válidos usan los de la nave); la lista de plataformas guarda como máximo 50. (`app/main.js`)
- **Prueba:** «#127 main.js…» (comprueba el código; no ejecuta Electron).

### 128 · Destino en superficie: cuerpo no fiable

- **Informado por:** Revisión de código (agente ed-bubble-dev), 04-12-2026.
- **Encontrado en:** 0.7.0-beta.5 · **Corregido en:** 0.7.0-beta.7
- **Qué pasaba:** No se vio en uso real: se encontró leyendo el código. Al fijar coordenadas de destino sin estar sobre un planeta se guardaba el último cuerpo del Journal, que podía no ser donde estás.
- **Causa:** `ed:target-set` caía a `location.body` cuando `Status.json` no traía `BodyName`.
- **Arreglo:** Solo se fija el cuerpo si `Status.json` trae `bodyName`; si no, queda sin cuerpo. (`app/main.js`)
- **Prueba:** Incluida en «#127 main.js…» (comprueba el código).

### 129 · SRV: el botón «Al destino» de la brújula no funciona

- **Informado por:** Adder, 05-12-2026.
- **Encontrado en:** 0.7.0-beta.7 · **Corregido en:** —
- **Qué pasa:** En la página SRV, en la brújula (la nueva de los skins Scify, que también se pinta en SRV y a pie), el botón «Al destino» no hace nada.
- **Causa probable (sin confirmar, no se ha tocado código):** En `app/renderer/app.js` el botón (`data-srvto="target"`, ~línea 2700) queda desactivado cuando `v.surfaceNav` es nulo, y el clic (~línea 5133) solo hace `ui.srvTo = ...; render()`. Revisar si `surfaceNav` llega vacío en SRV (coordenadas/destino fijado no se calculan) y si `compassBlock` / `compassSvgScify` (~1434-1651) pinta bien el modo destino; también si `ui.srvTo` se pisa al re-renderizar.
- **Arreglo:** Pendiente.
- **Prueba:** Pendiente.
