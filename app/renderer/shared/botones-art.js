'use strict';
/* Arte de los botones de acción grandes (Vuelo › Acciones): iconos y marcos en SVG con las 4 formas (placa, pestaña, hexágono, cápsula).
   Todo se pinta con var(--fr-c) / var(--fr-a); la forma activa la elige body[data-sbtn] en botones.css (el resto va con display:none). */
const BT_ICONS = {
  heatsink: '<path d="M12 2.5v19M3.77 16.75L20.23 7.25M3.77 7.25L20.23 16.75M12.00 6.40L14.60 3.60M12.00 6.40L9.40 3.60M12.00 17.60L9.40 20.40M12.00 17.60L14.60 20.40M16.85 9.20L20.57 10.05M16.85 9.20L17.97 5.55M7.15 14.80L3.43 13.95M7.15 14.80L6.03 18.45M16.85 14.80L17.97 18.45M16.85 14.80L20.57 13.95M7.15 9.20L6.03 5.55M7.15 9.20L3.43 10.05"/>',
  silent: '<path d="M3.5 9.5v5h4l5 4v-13l-5 4h-4zM15.5 9.2c1.2 1.6 1.2 4 0 5.6M17.8 7c2 2.6 2 7.4 0 10M4 3l17 18"/>',
  eject: '<path d="M12 15.5V3.5M7 8.5l5-5 5 5M3.5 15v5h17v-5"/>',
  nextsys: '<circle cx="12" cy="12" r="4.6"/><path d="M2.4 14.5c1.5 3 10.5 1 17-4.5 1.7-1.5 2.4-3 1.6-3.8-1-1-4.2-.2-6.4.7M5 15.5c-2.5-1-3.2-2.7-2-3.6"/>',
  dock: '<circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/>',
};
const BT_LIST = [
  /* 1 · placa: marco biselado doble, esquinas exteriores finas, marcas inferiores y bracket ámbar */
  '<svg class="bt-s bt-s-placa" viewBox="0 0 200 150" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="bt-l1 bt-main" d="M24 3H176L197 24V126L176 147H24L3 126V24Z"/><path class="bt-l1 bt-thin" d="M32 10H120M150 10H170L190 30V60M190 90V120L170 140H70M40 140H30L10 120V30"/>' +
    '<path class="bt-l1 bt-thin bt-out" d="M0 26V7L7 0H34M200 124V143L193 150H166"/><path class="bt-l1 bt-thin" d="M80 3H120M60 147H140"/>' +
    '<path class="bt-tk" d="M22 133l4-4M31 133l4-4M40 133l4-4M49 133l4-4M58 133l4-4"/><path class="bt-acc bt-aline" d="M2 42V24L24 2H54"/><path class="bt-glint" d="M26 3H40M174 3H160M26 147H40M174 147H160"/></svg>',
  /* 2 · pestaña: chapa con lengüeta superior derecha, remaches, marcas ámbar y barra de luz inferior */
  '<svg class="bt-s bt-s-pestana" viewBox="0 0 200 150" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="bt-l1 bt-main" d="M12 8H128L135 2H180L187 8H190L198 17V133L188 146H12L4 133V17Z"/><path class="bt-plate" d="M22 20H150L176 34V106L160 128H40L22 112Z"/><path class="bt-l1 bt-thin bt-step" d="M14 30V118M186 40V100"/><path class="bt-l1 bt-bev" d="M10 12H126L133 6H178L184 12H187L194 19V131L186 142H14L8 131V19Z"/><path class="bt-glint" d="M6 22L14 11M194 24L188 15M10 136L16 142M190 136L184 142"/>' +
    '<path class="bt-l1 bt-thin" d="M0 50H4M0 100H4M196 50H200M196 100H200M60 146V150M140 146V150"/><circle class="bt-dot" cx="16" cy="22" r="2.2"/><circle class="bt-dot" cx="184" cy="132" r="2.2"/><circle class="bt-dot" cx="16" cy="132" r="2.2"/>' +
    '<path class="bt-acc bt-mk" d="M148 6l5-4M158 6l5-4M168 6l5-4"/><path class="bt-acc bt-fillacc bt-bar" d="M64 134H136L142 139H58Z"/></svg>',
  /* 3 · hexágono: doble aro, aro HUD de puntos que gira, pestaña inferior ámbar y marca oblicua ámbar */
  '<svg class="bt-s bt-s-hexagono" viewBox="0 0 200 172" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="bt-l1 bt-main" d="M46 4H154L198 86L154 168H46L2 86Z"/><path class="bt-l1 bt-thin" d="M54 14H146L188 86L146 158H54L12 86Z"/>' +
    '<path class="bt-l1 bt-dash" d="M50 9H150L193 86L150 163H50L7 86Z"/><path class="bt-l1 bt-thin bt-out" d="M30 0H170M30 172H170"/>' +
    '<path class="bt-acc bt-fillacc bt-bar bt-solid" d="M60 158H140L131 169H69Z"/><path class="bt-barin" d="M72 162H128L125 166H75Z"/><path class="bt-l1 bt-bright" d="M82 4H118"/><path class="bt-acc bt-solid bt-fillacc" d="M10 54L24 26L36 33L22 62Z"/><path class="bt-barin" d="M17 52L25 36L29 38L21 54Z"/><path class="bt-l1 bt-thin bt-out" d="M2 70L2 102M198 70L198 102M60 1L40 1L10 56M160 1L180 1L196 30M60 171L40 171L10 116M160 171L180 171L190 150"/><path class="bt-glint" d="M46 4L56 4M154 4L144 4M46 168L56 168M154 168L144 168"/></svg>',
  /* 4 · cápsula: contorno doble, arcos ámbar y un punto que orbita el borde */
  '<svg class="bt-s bt-s-capsula" viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="bt-l1 bt-main" d="M40 3H160A37 37 0 0 1 160 77H40A37 37 0 0 1 40 3Z"/><path class="bt-l1 bt-thin" d="M60 9H150A31 31 0 0 1 185 52M15 28A31 31 0 0 1 42 9M20 60A31 31 0 0 0 42 71H120"/><circle class="bt-endpt" cx="185" cy="52" r="2.3"/><circle class="bt-endpt" cx="120" cy="71" r="2.3"/>' +
    '<path class="bt-acc bt-aline" d="M118 3H160A37 37 0 0 1 197 40"/><path class="bt-acc bt-aline" d="M3 40A37 37 0 0 0 40 77H78"/>' +
    '<path class="bt-glint" d="M52 3H70M130 77H148"/><circle class="bt-orbit" r="3.6"><animateMotion dur="5.5s" repeatCount="indefinite" path="M40 3H160A37 37 0 0 1 160 77H40A37 37 0 0 1 40 3Z"/></circle></svg>',
];
const BT_ART = BT_LIST.join('');
const BT_HEX = BT_LIST[2]; // solo el hexágono: lo usan también los interruptores hexagonales (Vuelo, SRV…)
function btArt(id) {
  return `<span class="bt-art" aria-hidden="true"><span class="bt-fill"></span>${BT_ART}</span><svg class="bt-ic" viewBox="0 0 24 24" aria-hidden="true">${BT_ICONS[id] || ''}</svg>`;
}
