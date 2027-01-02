'use strict';

/* Inglés de los overlays (ventanas aparte sobre el juego): brújula, muestras de exobiología, radar, planetas raros, plantas del sistema, materiales y aviso. */
var I18N_EN = Object.assign(typeof I18N_EN !== 'undefined' ? I18N_EN : {}, {
  // Ajustes: forma libre de la ventana
  'Ajustar al texto': 'Fit to text', 'Ensancha el overlay solo hasta que se lea todo el texto': 'Widens the overlay by itself until all the text can be read',
  'Ensancha o alarga el overlay por separado, sin mantener la proporción. El extremo izquierdo es automático.': 'Widen or lengthen the overlay independently, without keeping its proportions. The far left is automatic.',
  'Ancho': 'Width', 'Altura': 'Height', 'Auto': 'Auto',
  // aviso de overlays solapados
  'Overlays solapados': 'Overlapping overlays', 'guardar así': 'keep it like this', 'dejar como estaba': 'put it back', 'Se cierra solo en 20 s · Ajustes › Overlay · Disposición': 'Closes by itself in 20 s · Settings › Overlay · Layout',
  // brújula
  'O': 'W', 'MORRO ARRIBA': 'NOSE UP', 'MORRO {#}°': 'NOSE {#}°', 'MORRO —': 'NOSE —', 'RUMBO {#}°': 'HDG {#}°', 'Morro arriba': 'Nose up', 'RUMBO {#}°': 'HDG {#}°', '{#} % explorado': '{#} % explored', '▶ {#} % explorado': '▶ {#} % explored',
  'De frente': 'Straight ahead', 'Detrás · da la vuelta': 'Behind · turn around', 'Sin rumbo': 'No heading', 'Distancia': 'Distance', 'Rumbo obj. · tuyo': 'Target hdg · yours',
  'Gira {n}° a la derecha': 'Turn {n}° right', 'Gira {n}° a la izquierda': 'Turn {n}° left',
  // exobiología
  'Aléjate {d} más': 'Move {d} further away', 'Plantas · {s}': 'Plants · {s}', 'Sin posición': 'No position', 'Ya puedes tomar la siguiente': 'You can take the next one now',
  '▶ Más cercana {d}': '▶ Nearest {d}', '▶ Planta marcada {d}': '▶ Marked plant {d}', 'Géneros en este cuerpo': 'Genera on this body', '+{n} más': '+{n} more', 'más cercana conocida': 'nearest known',
  'Todas muestreadas': 'All sampled', 'Sin escaneos aquí todavía': 'No scans here yet', 'todas analizadas': 'all analysed', '{n} por muestrear': '{n} to sample',
  '{n} señal biológica': '{n} biological signal', '{n} señales biológicas': '{n} biological signals', '{n} analizada': '{n} analysed', '{n} analizadas': '{n} analysed',
  '{n} planta analizada aquí': '{n} plant analysed here', '{n} plantas analizadas aquí': '{n} plants analysed here', 'de frente': 'ahead',
  // radar
  'Radar · Rhino': 'Radar · Rhino', 'Radar · sitios': 'Radar · sites', 'ALCANCE': 'RANGE', '▲ zona desconocida · fíjala como destino': '▲ unknown zone · set it as the destination', '▶ sin centro marcado': '▶ no centre marked',
  // planetas raros
  '★ Planeta raro · {n}': '★ Rare planet · {n}', '1 de {n} conocidos': '1 of {n} known', '≈ {n} M CR al cartografiar': '≈ {n} M CR when mapped', 'aterrizable': 'landable', 'terraformable': 'terraformable',
  'a {n} Ls': '{n} Ls away', 'ya conocido por Spansh': 'already known to Spansh', '+ {n} más en la app': '+ {n} more in the app',
  // plantas del sistema
  'Plantas en el sistema': 'Plants in the system', 'Planeta {s}': 'Planet {s}', 'EN ÓRBITA': 'IN ORBIT', 'SELECCIONADO': 'SELECTED', 'TODO ANALIZADO': 'ALL ANALYSED', 'EN VIVO': 'LIVE',
  '{a} de {b} cuerpos': '{a} of {b} bodies', '{n} cuerpo': '{n} body', '{n} cuerpos': '{n} bodies', '{n} señal': '{n} signal', '{n} señales': '{n} signals',
  'Total en el sistema': 'Total in the system', 'Valor del planeta': 'Planet value', 'Sistema de ejemplo': 'Sample system',
  'Barras: <3 M · <7 M · <12 M · más. Violeta ★: nueva en tu códex. Predicción: puede fallar.': 'Bars: <3 M · <7 M · <12 M · more. Violet ★: new in your codex. Prediction: may be wrong.',
  'Barras: &lt;3 M · &lt;7 M · &lt;12 M · más. Violeta ★: nueva en tu códex. Predicción: puede fallar.': 'Bars: &lt;3 M · &lt;7 M · &lt;12 M · more. Violet ★: new in your codex. Prediction: may be wrong.',
  '▶ {#} km² recorridos': '▶ {#} km² covered', '▶ {#} t faltan': '▶ {#} t missing', '▶ {#} viajes': '▶ {#} trips', '{#} analizada': '{#} analysed', '{#} analizadas': '{#} analysed',
  'SIN SEÑALES': 'NO SIGNALS', 'CONSULTANDO': 'CHECKING', 'SIN CONFIRMAR': 'UNCONFIRMED',
  'No hay señales biológicas conocidas en este sistema.': 'No known biological signals in this system.', 'Si exploras y aparece alguna, se mostrará aquí.': 'If you explore and one turns up, it will show here.',
  'Consultando señales biológicas…': 'Checking biological signals…', 'Buscando datos de este sistema.': 'Looking up data for this system.',
  'No se han podido consultar los datos.': 'The data could not be retrieved.', 'Solo se ve lo que escanees tú: puede haber plantas que aún no aparecen.': 'You only see what you scan yourself: there may be plants that do not show yet.',
  '✓ {a} de {b} analizadas': '✓ {a} of {b} analysed', '{a} de {b} analizadas': '{a} of {b} analysed', 'sin analizar': 'not analysed',
  'MUESTRA {s} DE 3': 'SAMPLE {s} OF 3', 'MÍN. {d}': 'MIN. {d}',
  'Otro planeta con plantas: {r}. Sal de aquí o quita la selección para verlos todos.': 'One other planet with plants: {r}. Leave here or clear the selection to see it.',
  'Otros {n} planetas con plantas: {r}. Sal de aquí o quita la selección para verlos todos.': '{n} other planets with plants: {r}. Leave here or clear the selection to see them all.',
  'Barras: <3 M · <7 M · <12 M · más. Violeta ★: nueva en tu códex. Azul ☆: posible, hasta escanear el planeta con el DSS. Un color nuevo de una especie que ya tienes solo se ve al escanearla.': 'Bars: <3 M · <7 M · <12 M · more. Violet ★: new in your codex. Blue ☆: possible, until you scan the planet with the DSS. A new colour of a species you already have only shows when you scan it.',
  '☆ posible nueva': '☆ possible new', '☆ POSIBLE': '☆ POSSIBLE', ' · ☆ puede haber plantas nuevas': ' · ☆ there may be new plants',
  // materiales de colonización
  'Materiales Colonización': 'Colonisation Materials', 'Mercancía': 'Commodity', 'Faltan': 'Missing', 'A bordo': 'On board', 'Obra sin seguir en Raven': 'Construction not tracked in Raven',
  '▶ Se venden aquí: {a} de {b}': '▶ Sold here: {a} of {b}',
  // planetas valiosos
  '★ Objetivos · +{n}': '★ Targets · +{n}', 'Sin escanear': 'Not scanned', 'Este sistema no está en Spansh o no lo has escaneado.': 'This system is not in Spansh or you have not scanned it.',
  'Haz el escaneo FSS: aquí saldrán solo los planetas que superen el filtro.': 'Do the FSS scan: only the planets above the filter will show up here.', '{a} de {b} hechos': '{a} of {b} done', '+ {n} más': '+ {n} more', 'Por cartografiar': 'To map',
});
