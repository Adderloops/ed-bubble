# Skins (aspecto) de ED BUBBLE

Un skin cambia colores, paneles y tipografía sin tocar la lógica. Todo vive en `app/renderer/`; lo que sigue está
leído del código, no inventado (si cambia algo, actualiza este fichero).

## Piezas

| Qué | Dónde |
| --- | --- |
| Lista de skins que se ofrecen (`SKINS`: `id`, `label`, `sub`, `sw` = 3 colores de la muestra) | `shared/estado.js` |
| Fuentes de título (`SKIN_FONTS`) y forma de botones (`SKIN_BTNS`) | `shared/estado.js` |
| `applySkin()`: pone `data-skin`, `data-tint`, `data-sfont` y `data-sbtn` en `<body>` | `shared/estado.js` |
| Selector en Ajustes (`#skin-select`, `#font-select`, `#btn-select`, `#layout-select`) | `screens/ajustes.js` y `arranque.js` |
| Valores válidos que acepta el guardado de ajustes (`cleanPref`, y valores por defecto) | `app/main.js` |
| Colores base (`:root`) y reglas por skin (`body[data-skin="…"]`) | `styles.css` |
| Capa visual extra de Scify (tipografía, efectos, forma de botones) | `scify-fx.css` |
| `@font-face` de las fuentes de título (ficheros en `renderer/fonts/`) | `scify-fonts.css` |
| Modo vertical (`html.portrait`), vale para todos los skins | `vertical.css` |

El orden de carga en `index.html` importa: `scify-fonts.css`, `styles.css`, `scify-fx.css`, `vertical.css`, `updater.css`.

## Ajustes que se guardan (`settings.json`)

- `skin`: id del skin (por defecto `aura`, que no pone atributo en `<body>`: es el estilo base de `:root`).
- `skinFont`: fuente de títulos de los skins Scify (por defecto `rajdhani`) → `body[data-sfont]`.
- `skinBtn`: forma de los botones de los skins Scify, `actual` | `pildora` | `escalon` → `body[data-sbtn]`.
- `layoutMode`: `auto` | `horizontal` | `vertical` (no es un skin: activa la clase `portrait` en `<html>`).

`app/main.js` valida cada uno: si añades un id, también hay que añadirlo a la lista de ese ajuste (`cleanPref`).

## Variables CSS

Cada skin redefine las variables de `:root` (`styles.css`): `--bg`, `--pn1`, `--pn2` (paneles), `--line`, `--line2`
(bordes), `--inner`, `--inline`, `--text`, `--soft`, `--eb`, `--dim` (textos), `--cyan`, `--cyandim`, `--amber`,
`--green`, `--yellow`, `--red`, `--off`. Los skins Scify añaden `--nv-hi` (color de resalte) y usan `--cyan` como color
de acento: por eso las reglas de `scify-fx.css` solo usan `var(--cyan)` y `var(--nv-hi)` y valen para todas las
variantes sin repetirse.

Solo en los skins Scify (`scify-fx.css`), según la fuente elegida (`body[data-skin="nave"][data-sfont="…"]`):
`--fx-head` (familia de los títulos), `--fx-ls` (separación de letras), `--fx-sc` (factor de tamaño de títulos de
tarjeta, grupos y reloj; se aplica con `zoom`) y `--fx-fit` (factor por ancho del título grande de Modo de vuelo).

## Añadir una variante de color Scify (la más sencilla)

Los ids `nave-<color>` no tienen reglas propias de estructura: `applySkin()` los convierte en `data-skin="nave"` +
`data-tint="<color>"`.

1. `shared/estado.js`: añade a `SKINS` `{ id: 'nave-<color>', label, sub, sw: [fondo, acento, secundario] }`.
2. `app/main.js`: añade el id a la lista de `skin` en `cleanPref` (y comenta el valor por defecto si hace falta).
3. `styles.css`: copia el bloque `body[data-skin="nave"][data-tint="<otro color>"] { … }` (y las reglas siguientes de ese
   tinte: `#stage`, `.pn`, `.in`, `.ti`, `.va`, …) y cambia los colores. El primer bloque define todas las variables
   (`--nv-hi`, `--bg`, `--pn1`, `--pn2`, `--line`, `--line2`, `--inner`, `--inline`, `--text`, `--soft`, `--eb`, `--dim`,
   `--cyan`, `--cyandim`, `--off`).
4. Comprueba que la prueba de humo (`npm test`) sigue pintando todos los skins: recorre `SKINS` entero.

## Añadir un skin con carácter propio

Igual que arriba, pero con un id nuevo que no empiece por `nave-`: `applySkin()` lo pone tal cual en `data-skin` y las
reglas son `body[data-skin="<id>"] { …variables… }` más lo que cambie de paneles en `styles.css` (mira `holo`,
`industrial` o `bridge` como ejemplo). Los efectos de `scify-fx.css` solo se aplican a `data-skin="nave"`.

## Añadir una fuente de títulos (solo Scify)

1. Fichero `.woff2` en `renderer/fonts/` y su `@font-face` en `scify-fonts.css` (Rajdhani va por `@fontsource` desde `index.html`).
2. `SKIN_FONTS` (`shared/estado.js`) y la lista de `skinFont` en `cleanPref` (`app/main.js`).
3. Una línea `body[data-skin="nave"][data-sfont="<id>"] { --fx-head; --fx-ls; --fx-sc; --fx-fit }` en `scify-fx.css`:
   prueba `--fx-sc` y `--fx-fit` a ojo hasta que los títulos no desborden (las fuentes anchas necesitan valores < 1).

## Si añades ficheros

Los `.css` nuevos se enlazan en `index.html`; los scripts, en su sitio del orden de `index.html` (una prueba lo exige). Para
la tablet no hay que hacer nada: el servidor sirve todo `renderer/`.
