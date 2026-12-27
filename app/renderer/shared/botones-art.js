'use strict';
/* Arte de los botones de acción grandes (Vuelo › Acciones): iconos y marcos en SVG con las 4 formas (placa, pestaña, hexágono, cápsula).
   Todo se pinta con var(--fr-c) / var(--fr-a); la forma activa la elige body[data-sbtn] en botones.css (el resto va con display:none). */
const BT_ICONS = {
  heatsink: '<path d="M12 2.5v19M4 7l16 10M4 17L20 7M9 4l3 2.5L15 4M9 20l3-2.5 3 2.5M2.5 10l3.5 1M21.5 10l-3.5 1M2.5 14l3.5-1M21.5 14l-3.5-1"/>',
  silent: '<path d="M3.5 9.5v5h4l5 4v-13l-5 4h-4zM15.5 9.2c1.2 1.6 1.2 4 0 5.6M17.8 7c2 2.6 2 7.4 0 10M4 3l17 18"/>',
  eject: '<path d="M12 15.5V3.5M7 8.5l5-5 5 5M3.5 15v5h17v-5"/>',
  nextsys: '<circle cx="12" cy="12" r="4.6"/><path d="M2.4 14.5c1.5 3 10.5 1 17-4.5 1.7-1.5 2.4-3 1.6-3.8-1-1-4.2-.2-6.4.7M5 15.5c-2.5-1-3.2-2.7-2-3.6"/>',
  dock: '<circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/>',
};
const BT_ART = [
  /* 1 · placa: marco biselado doble, esquinas exteriores finas, marcas inferiores y bracket ámbar */
  '<svg class="bt-s bt-s-placa" viewBox="0 0 200 150" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="bt-l1 bt-main" d="M12 3H188L197 12V138L188 147H12L3 138V12Z"/><path class="bt-l1 bt-thin" d="M19 10H181L190 19V131L181 140H19L10 131V19Z"/>' +
    '<path class="bt-l1 bt-thin bt-out" d="M0 26V7L7 0H34M200 124V143L193 150H166"/><path class="bt-l1 bt-thin" d="M80 3H120M60 147H140"/>' +
    '<path class="bt-tk" d="M22 133l4-4M31 133l4-4M40 133l4-4M49 133l4-4M58 133l4-4"/><path class="bt-acc bt-aline" d="M2 34V12L12 2H38"/></svg>',
  /* 2 · pestaña: chapa con lengüeta superior derecha, remaches, marcas ámbar y barra de luz inferior */
  '<svg class="bt-s bt-s-pestana" viewBox="0 0 200 150" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="bt-l1 bt-main" d="M12 8H128L135 2H180L187 8H190L198 17V133L188 146H12L4 133V17Z"/><path class="bt-l1 bt-thin" d="M20 16H180L190 26V124L180 138H20L10 124V26Z"/>' +
    '<path class="bt-l1 bt-thin" d="M0 50H4M0 100H4M196 50H200M196 100H200M60 146V150M140 146V150"/><circle class="bt-dot" cx="16" cy="22" r="2.2"/><circle class="bt-dot" cx="184" cy="132" r="2.2"/><circle class="bt-dot" cx="16" cy="132" r="2.2"/>' +
    '<path class="bt-acc bt-mk" d="M148 6l5-4M158 6l5-4M168 6l5-4"/><path class="bt-acc bt-fillacc bt-bar" d="M64 134H136L142 139H58Z"/></svg>',
  /* 3 · hexágono: doble aro, aro HUD de puntos que gira, pestaña inferior ámbar y marca oblicua ámbar */
  '<svg class="bt-s bt-s-hexagono" viewBox="0 0 200 172" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
    '<path class="bt-l1 bt-main" d="M46 4H154L198 86L154 168H46L2 86Z"/><path class="bt-l1 bt-thin" d="M54 14H146L188 86L146 158H54L12 86Z"/>' +
    '<path class="bt-l1 bt-dash" d="M50 9H150L193 86L150 163H50L7 86Z"/><path class="bt-l1 bt-thin bt-out" d="M30 0H170M30 172H170"/>' +
    '<path class="bt-acc bt-fillacc bt-bar" d="M72 160H128L123 167H77Z"/><path class="bt-l1 bt-bright" d="M82 4H118"/><path class="bt-acc bt-mk" d="M14 50L26 28M20 54L32 32"/></svg>',
  /* 4 · cápsula: contorno doble, arcos ámbar y un punto que orbita el borde */
  '<svg class="bt-s bt-s-capsula" viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="bt-l1 bt-main" d="M40 3H160A37 37 0 0 1 160 77H40A37 37 0 0 1 40 3Z"/><path class="bt-l1 bt-dash" d="M42 9H158A31 31 0 0 1 158 71H42A31 31 0 0 1 42 9Z"/>' +
    '<path class="bt-acc bt-aline" d="M118 3H160A37 37 0 0 1 197 40"/><path class="bt-acc bt-aline" d="M3 40A37 37 0 0 0 40 77H78"/>' +
    '<circle class="bt-orbit" r="3.6"><animateMotion dur="5.5s" repeatCount="indefinite" path="M40 3H160A37 37 0 0 1 160 77H40A37 37 0 0 1 40 3Z"/></circle></svg>',
].join('');
function btArt(id) {
  return `<span class="bt-art" aria-hidden="true"><span class="bt-fill"></span>${BT_ART}</span><svg class="bt-ic" viewBox="0 0 24 24" aria-hidden="true">${BT_ICONS[id] || ''}</svg>`;
}
