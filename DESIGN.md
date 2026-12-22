# DESIGN.md — cómo se ve DeckForge

Convenciones de diseño. Los valores salen de la guía de marca
([`docs/brand.html`](docs/brand.html)) y viven como tokens en
[`src/app/globals.css`](src/app/globals.css) y como clases en
[`src/lib/ui.ts`](src/lib/ui.ts). Lo técnico está en [CLAUDE.md](CLAUDE.md).

**Antes de diseñar algo nuevo, busca cómo se resolvió lo parecido** y hazlo
igual: misma constante, mismo componente, mismo texto. Una vista que se ve
distinta de sus vecinas es un error.

---

## 1. Principios

**Intuitivo.** El usuario viene a encontrar cartas y armar una baraja, y eso
está siempre a la vista.
- El buscador nunca se esconde; los filtros, plegados tras «Filtros», con el
  número de los activos.
- Navegación de un solo nivel. El estado siempre visible: cartas de la
  baraja, filtros activos, resultados.
- Respuesta inmediata. Lo que tarda muestra su esqueleto, nunca un spinner.
- Vacío no es error: «no hay cartas con esos filtros» viene con la salida
  para limpiarlos.

**Moderno.** Dark-first, limpio y con aire: superficies apenas más claras que
el fondo, bordes de 1 px, radios generosos y transiciones de 150 a 250 ms.

**Llamativo.** El violeta es acento, no relleno: un solo punto de color por
vista. `shadow-glow` y el gradiente del wordmark se reservan para lo
destacado.

---

## 2. Tokens

Siempre como utilidades de Tailwind. **Nunca un hex en un componente.**

### Violeta de marca
| Token | Hex | Uso |
|---|---|---|
| `brand-300` | `#A78BFA` | acentos de texto en oscuro (en el claro, usa `accent`) |
| `brand-500` | `#8B5CF6` | anillo de foco y hover, bordes activos |
| **`brand-600`** | **`#7C3AED`** | **primario**: botón principal, estado activo |
| `brand-700` / `800` | `#6D28D9` / `#5B21B6` | pressed, selección, fondos profundos |

### Superficies y texto
| Token | Oscuro | Claro | Uso |
|---|---|---|---|
| `bg` | `#0D0B14` | `#F5F3FB` | fondo de página |
| `surface` | `#15121F` | `#FAF9FD` | lo que flota (modales, hoja, ayuda) y el panel de filtros |
| `panel` | `#1B1730` | `#FFFFFF` | tarjetas, paneles, popovers, campos |
| `line` | `#2A2342` | `#E3DEF2` | bordes y separadores |
| `ink` | `#EDE9F7` | `#1B1730` | texto principal |
| `muted` | `#9A93B5` | `#5F5880` | secundario, metadatos |
| `accent` / `accent-soft` | `#A78BFA` / `#241B45` | `#6D28D9` / `#EDE9FE` | texto y fondo de acento |

- Profundidad en tres niveles, `bg → surface → panel`; no inventes un cuarto.
  Un contenedor con **campos** va un nivel por debajo de ellos (panel de
  filtros `surface`, selectores `panel`).
- **Para texto o fondo de acento, `accent`/`accent-soft`, nunca un `brand-*`**:
  `brand-300` sobre el fondo claro no se lee. Los `brand-*` solo van donde el
  color no cambia con el tema (botón primario, anillo de foco).
- El tema claro solo redefine tokens (`data-theme="light"`): ningún
  componente sabe en qué tema está. Un SVG monocromo lleva una versión por
  tema (`.solo-oscuro` / `.solo-claro`).

### Estados
Dicen **qué pasó**: van en detalles (icono, filete, anillo) o en un tinte del
5 al 15 % detrás de su texto. Nunca de relleno, salvo el botón que confirma
algo destructivo. Siempre con su icono: el color no es el único indicador.

| Token | Oscuro | Claro | Uso |
|---|---|---|---|
| `success` | `#34D399` | `#047857` | se creó, guardó o duplicó |
| `danger` | `#F87171` | `#B91C1C` | se borró o vació; baneada |
| `warning` / `warning-soft` | `#FBBF24` / 10 % | `#7A4F00` / `#FDF4D6` | no se pudo, con el motivo; incompleta |
| `accent` | | | informativo: enlace copiado |
| `errata` / `errata-soft` | `#FCD34D` / 14 % | `#8A5300` / `#FDF3D0` | **lo que cambió una errata**: texto, nombre, raza o frecuencia, y las notas de la Banlist |
| `jugador-1` / `-soft` | `#FACC15` | `#854D0E` / `#FEF9C3` | la mesa, jugador 1: filetes, nombre y registro |
| `jugador-2` / `-soft` | `#38BDF8` | `#0369A1` / `#E0F2FE` | la mesa, jugador 2: filetes, nombre y registro |

El dorado de errata no reutiliza `warning`: son de la misma familia, pero
`warning` significa «no se pudo». **Sobre el arte no se escribe** ni «Errata» ni
«Baneada»: la carta lleva un marco de 2 px alrededor del arte (`MarcoCarta`), dorado `#D9A520` o rojo
`#DC2626`, igual en los dos temas, y la palabra va en su pie o entre las
pastillas del detalle (`CardMarks`). Con las dos cosas manda el rojo. La baneada
va además en gris (`.carta-baneada`), salvo en su detalle.

### Forma
- **Radios**: `rounded-mini` 6 · `chip` 11 · `card` 14 · `panel` 18 · `tile` 22 ·
  `app` 28. A mayor superficie, mayor radio. `mini` es solo para cartas chicas
  (mesa, miniaturas, filas, portada de una baraja, mano de prueba).
- **Sombras**: `shadow-glow` (violeta hacia abajo, solo para lo destacado),
  `shadow-halo` (brillo corto, para destacar dentro de una lista),
  `shadow-panel` (modales y menús) y `shadow-carta` (una carta suelta sobre
  la página: la cinta de la portada, los ejemplos del DAR). Nada de sombras negras duras: la
  profundidad sale del contraste entre superficies.
- **Gradientes**: `bg-forge` (fondo de forja: tiles, portadas, isotipo),
  `text-wordmark` (solo el nombre de marca y los títulos de portada) y
  `bg-dorso` (el dorso de una carta en la mesa).

### Al pasar el cursor
Todo lo que se pulsa y tiene contorno responde igual: **el `ANILLO`
`brand-500` de 2 px, separado 2 px**, que es el mismo del foco del teclado.
El borde no cambia y nada se rellena de gris. `HOVER_PELIGRO` lo pone en
`danger` (borra o vacía) y `HOVER_AVISO` en `warning` (descarta algo menos
grave). Las cartas además suben 4 px (`CONTORNO_CARTA`). Lo que no tiene
contorno (un enlace de la navbar) solo aclara su color. Un contenedor con
`overflow` recorta el anillo: dale `p-1`.

---

## 3. Tipografía

**Space Grotesk**, 400/500/600/700, local. Una sola familia en todo el sitio.

| Rol | Tamaño | Peso | Detalle |
|---|---|---|---|
| Display (portada) | `clamp(2.75rem, 8vw, 4.5rem)` | 700 | `tracking-[-0.02em]`, `leading-none` |
| Título de página `h1` | `text-3xl` | 700 | `TITULO_PAGINA` |
| Título de panel, modal u hoja | `text-xl` | 600 | `TITULO_PANEL` |
| Rótulo de sección | 14 px | 700 | `SECCION`: cabecera de un tramo («Aliados», «Curva de coste»), con el total en `CONTADOR` |
| Eyebrow | 13 px | 400 | utilidad `eyebrow` (mayúsculas, `accent`) |
| Label | 11 px | 400 | `ROTULO`: sobre un dato o un control; `+ text-accent` donde va en violeta |
| Botón | 13 px | 400 / 500 | 500 en el principal |
| Cuerpo | 15–17 px | 400 | `leading-relaxed`, máximo 54 caracteres por línea |
| Metadato | 13 px | 400 | `muted` |
| Código de sala | el del texto | 400 | `CODIGO_SALA` (monoespaciado y abierto, para dictarlo) |

Las cifras de contadores y tablas van siempre con `tabular-nums`.

---

## 4. Layout

- **Un solo `<main>` de `max-w-[1480px]`** con `px-4 sm:px-6` en todas las
  páginas y en sus esqueletos. El texto corrido se acota por su cuenta
  (`max-w-[54ch]`). `html` lleva `scrollbar-gutter: stable` para que la navbar
  no salte.
- Espaciado en múltiplos de 4. Entre secciones, saltos grandes (48–64 px).
- Mobile-first: la grilla arranca en 2 columnas (`COLUMNAS_GRILLA`). Bajo `lg`
  el panel de la baraja pasa a una hoja inferior con sus acciones en un pie
  fijo.
- Breakpoints de Tailwind; **container queries** para lo que vive en sitios de
  distinto ancho (la fila del buscador, tarjetas, filas de la colección).
- **La cabecera de cada página**: el eyebrow dice el nombre del enlace de la
  navbar que lleva a esa vista, también en sus subpáginas. El `h1` dice otra
  cosa, sin repetir la palabra («Catálogo» / «Todas las cartas»). El
  subtítulo va en una sola línea en escritorio. Va apretada, para que el
  contenido se vea sin bajar: 28 px sobre el eyebrow y 24 bajo el subtítulo.
- La mesa es solo para escritorio: bajo 1024 px lo dice y no carga. En
  partida, la barra (turno, acciones, marcador y menú «Partida») queda fija
  bajo la navbar y la mano propia, fija al pie; el tablero pasa por detrás.
- En la mesa las zonas tienen tres pesos: las Líneas son cajas anchas, el
  Castillo lleva la suya y los demás montones van sin caja. El color de cada
  jugador (`COLOR_JUGADOR`) va solo en filetes y en su nombre, que se dice una
  vez, junto a su mano. Los rótulos miden 11 px reales a cualquier escala.
- Apuntar o enfocar una carta de la mesa medio segundo la muestra en grande
  (`VistaPrevia`) sobre la columna del registro. Zonas y contadores llevan
  siempre el mismo icono (`src/components/mesa/iconos.ts`).

---

## 5. Movimiento

- **Duraciones**: color 150 ms (`transition-colors`); movimiento 200–250 ms
  con `--ease-out-soft`. La entrada dura algo más que la salida. La única
  más larga es la vuelta de la carta 3D del detalle (400 ms), que sigue al
  puntero.
- **Cada transición nombra lo que anima** (`transition-[translate,outline-color]`),
  nunca `transition` a secas, que también anima lo que no debía.
- **Nada rebota.** Solo giran las flechas que se despliegan (`CHEVRON`) y
  solo escalan las barras de la curva de coste al entrar. Los paneles que se
  deslizan no se desvanecen a la vez.
- **Todo es CSS** (`@starting-style`, `allow-discrete`, clases de
  `globals.css`), **sin librerías de animación**. Un navegador sin soporte
  abre y cierra de golpe.
- Lo que se anima al cerrar sigue montado mientras sale (`hidden`). Los
  cambios de alto, con `AutoHeight`.
- Al cambiar un filtro, opacidad; nada se reordena con animación. La mesa es
  la excepción: sus cartas se deslizan de una zona a otra (`useMovimiento`,
  con `element.animate`), porque ver qué se movió es parte del juego. «Tu
  turno» dura 1,8 s, que es un aviso, y la moneda gira 0,6 s.
- **Se respeta `prefers-reduced-motion`**, ya resuelto en `globals.css`; no lo
  anules.

| Elemento | Clase |
|---|---|
| Modales: detalle, confirmación, ayuda, hoja | `panel-anim` + `panel-sube` / `panel-crece` / `panel-derecha` / `panel-abajo` |
| Desplegables, panel de filtros, preguntas | `despliegue`, `pliegue`, `desplegable` |
| Flecha de lo que se despliega | `CHEVRON` + `rotate-180` al abrir (200 ms) |
| Avisos flotantes | `aviso` / `aviso-saliendo` (+ barra `aviso-tiempo`) |
| Elementos de una lista que entran | `aparece` (fundido y sube 4 px), `fila-entra` |
| Lo que carga | `imagen-carga` en una imagen, `.esqueleto` en un `Skeleton`: el mismo brillo que cruza |
| Cambio de página desde la navbar | View Transition `pagina` (la navbar queda quieta) |
| Carta del detalle | `CartaInclinable` (se inclina hasta 10° con un reflejo; sin brillo holográfico ni giroscopio) |

---

## 6. Componentes

Cada pieza que se repite tiene **una** versión en `src/lib/ui.ts`. Si ninguna
sirve, se agrega allí (y aquí) antes de escribir clases sueltas.

### Botones
- Texto de 13 px. **Iconos en tres tamaños**: 14 junto a texto y en los
  botones compactos de solo icono, 16 en los de solo icono (y en la lupa de
  un buscador) y 12 en pastillas y en las cifras de una tarjeta (likes,
  copias). Más grandes, solo los botones de portada (19) y lo ilustrativo
  (tarjetas de documentos, estado de la cuenta, vacíos).
- **Alto 44** (`h-11`). Donde no cabe, el **compacto**: se ve de 36 y
  `AREA_TACTIL` lleva lo que se pulsa a 44 (necesita `relative`).
- `disabled`: opacidad 40. **Bloqueado** (`aria-disabled`, que al pulsarlo
  explica el motivo en un aviso): `BLOQUEADO`, también al 40. Lo que se
  atenúa pero se tiene que leer (una opción de `Select` o una tarjeta de
  baraja que no se puede elegir, con su motivo) va al 60.

| Constante | Para qué |
|---|---|
| `BOTON_PRIMARIO` | la acción principal de la vista; **una por vista** |
| `BOTON_SECUNDARIO` | todo lo demás |
| `BOTON_SUAVE` | algo destacado que no es lo principal («Usar este arte») |
| `BOTON_ICONO` | acciones sin texto (imagen, enlace, duplicar, borrar, limpiar filtros) |
| `BOTON_ICONO_LIBRE` | cerrar y conmutadores que no deben pesar (tema, ayuda, ordenar) |
| `*_COMPACTO` | dentro de tarjetas, filas y avisos |
| `+ HOVER_PELIGRO` / `+ HOVER_AVISO` | lo que borra / lo que descarta |
| `BOTON_CONFIRMAR[tono]` | el botón que confirma en `ConfirmDialog` (`peligro`, `aviso`, `normal`) |
| `ENLACE` | una salida dentro de un texto o un vacío |
| `PRIMARY_BUTTON` / `SECONDARY_BUTTON` | pantallas sueltas (portada, errores) |

Un botón de icono lleva **`aria-label` y `title`**. Un botón con texto
**no** lleva `aria-label`: lo que le falte a un lector de pantalla va en un
`<span className="sr-only">`.

### Controles, campos y selectores
- **`−`/`+` del panel**: un botón transparente de 44 con un círculo de 28 que
  se pinta al apuntar (`BOTON_FILA`, `CAJA_FILA`). La moneda del oro inicial
  usa la misma caja. En la colección se usa `BOTON_ICONO_LIBRE_COMPACTO`, y el
  corazón «me falta» va en `accent`, no en rojo.
- **Pie `− n +` de la carta** en el constructor: va sin anillo, porque el
  anillo ya lo lleva la carta.
- **Campos**: `TEXT_FIELD` (44, `bg-panel`, borde `line`); `DECK_NAME_FIELD` y
  `DECK_NOTE_FIELD`.
- **`Select`** es la caja de un filtro. Activo, lleva borde `brand-600`, fondo
  `accent-soft` y una X para limpiar. Con ocho opciones o más abre con un
  buscador sin tildes. Con **`requerido`** es un selector de valor fijo
  («Baraja / Side deck», formato, «Privada / Pública», el orden): no se pinta
  violeta ni lleva X, la cuenta va a la derecha en `muted` y una opción
  imposible va atenuada con su motivo. En una fila lleva ancho fijo.
- **La fila del buscador** (`Filters`) es la misma en todas las vistas: el
  campo con el orden dentro, «Filtros» con su `CONTADOR` de insignia y las
  `acciones` de la vista a la derecha. La Comunidad, con otros filtros, usa
  los mismos botones (`BotonesFiltro`).

### Pastillas, contenedores y avisos
| Pieza | Clase o componente | Uso |
|---|---|---|
| Pastilla | `PASTILLA` | estado de la baraja (con el tinte del estado), tipo, raza, «Pública» (`accent-soft`), «Oculta por moderación» (`warning-soft`) |
| Contador | `CONTADOR` | número blanco sobre violeta |
| Copias | `COPIAS` | el «×3» de una fila de la colección y de una pila en `/baraja` |
| Panel | `PANEL` | tarjetas de análisis y de documento, cajas de Cuenta, panel del constructor |
| Tarjeta | `TARJETA` | novedades, erratas, casos del DAR |
| Tarjeta enlace | `TARJETA_ENLACE` + un título con `::after` que la cubre; lo que se pulsa aparte va con `relative z-10` | tarjetas de baraja, tarjetas de `/documentos` |
| Tarjeta de baraja | `TARJETA_BARAJA`, `ENLACE_TARJETA` (toda la tarjeta es un enlace) y `PORTADA_BARAJA` | Mis barajas, Comunidad, elegir baraja en la mesa. Fondo liso, como toda tarjeta: el arte difuminado (`FondoPortada`) queda para la cabecera de `/baraja` |
| Estado de baraja | `DeckIssues` | caja, barra, título y puntos en **un solo tono**, la lista en `ink`; los avisos iguales van en una línea (`agruparIssues`) |
| Aviso en línea | `AVISO_EN_LINEA` | algo que espera una decisión (borrador) |
| Error en línea | `AVISO_ERROR` + `CircleAlert` de 14 | un error con `role="alert"` junto a lo que falló (alias, inicio de sesión) |
| Aviso flotante | `toast()` → `Toaster` | filete e icono del tono, barra de tiempo; se detiene con el cursor |
| Vacío | `Vacio` (sobre `VACIO`) | caja punteada con icono, título, texto y su salida en `ENLACE`; todo vacío lleva una salida o la tiene justo encima |
| Modal | `MODAL` + su forma; `MODAL_CHICO` el centrado | detalle, confirmar, reportar, ayuda, hoja; el título en `TITULO_PANEL` |
| Popover | `bg-panel rounded-card shadow-panel` | lista de un `Select` |

### Cuenta
El botón de la cuenta es un `BOTON_ICONO_LIBRE` redondo: sin sesión, `LogIn`;
con sesión, la foto (`Avatar`, círculo, `alt=""`) o `UserRound` sobre
violeta. «Iniciar sesión con Google» lleva el logotipo de Google en sus
colores, el único color ajeno de la interfaz. El like se rellena y toma
`accent-soft` (`aria-pressed`). Reportar va con `HOVER_AVISO`.

### Cartas
Siempre igual: la proporción `CARD_RATIO`, el borde `line` y `imagen-carga`
mientras baja.

| Vista | Tamaño | Al apuntar | Encima |
|---|---|---|---|
| Grilla (`CardTile`) | hasta 200 px | `CONTORNO_CARTA` | marco, «Oro inicial», pie `− n +` en el constructor |
| Mesa de `/baraja` | 10 por fila, copias apiladas | `CONTORNO_CARTA_GRUPO` (la pila entera) | marco, moneda, estrella de portada |
| Mano de prueba | hasta 88 px | `CONTORNO_CARTA` | marco |
| Mesa (`/mesa`) | 100 px lógicos, `rounded-mini` | `CONTORNO_CARTA` (cartas, montones y ventanas de mirar o buscar) | marcas y Fuerza |
| Detalle (`CardModal`) | 420 px | — | marco y selector de impresiones |
| Filas (colección, panel) | 28–36 px, `rounded-mini` | la fila | — |

El marco (`MarcoCarta`) rodea solo el arte, nunca su pie, y va donde la carta se
elige o se lee. En las filas, no: ahí el estado de la baraja ya avisa. En el
tablero de `/mesa` tampoco, porque el dorado se confunde con el jugador 1: lo
lleva la vista previa.

---

## 7. Logo

`public/brand/`: `logo-white`, `logo-violet`, `icon-white` e `icon-violet`
(SVG). La versión blanca va sobre oscuro y la violeta sobre claro, con un
margen igual a la altura del icono. No se deforma, no se recolorea la llama y
el violeta nunca va sobre negro puro.

---

## 8. Accesibilidad

No es opcional: una baraja que no se puede armar con teclado o con un lector
de pantalla está rota.

- **Contraste AA**: 4,5:1 en texto y 3:1 en texto grande y bordes de
  controles, en **los dos temas**. No apagues `muted`.
- **El color nunca va solo**: lleva texto o icono.
- **Foco visible** en todo: el anillo global de `globals.css`. Nunca
  `outline: none` sin reemplazo.
- **Objetivos táctiles ≥ 44×44.** El área que se pulsa y la caja que se ve
  pueden medir distinto (`BOTON_FILA`, `AREA_TACTIL`); encoger el botón no es
  la solución.
- **Teclado**: todo funciona sin mouse. Los modales atrapan el foco, se
  cierran con `Esc` y devuelven el foco a quien los abrió.
- **Imágenes**: `alt="Carta: {nombre}"`. Van con `alt=""` las decorativas y la
  carta dentro de un botón que ya la nombra.
- **El nombre accesible contiene lo que se ve** (WCAG 2.5.3).
- **HTML semántico**: `<button>` para acciones, `<a>` para navegar,
  encabezados en orden. Nada de `<div onClick>`.
- **Un control propio implementa el patrón ARIA completo** (rol, flechas,
  Inicio/Fin, Enter, Escape, clic fuera, foco). Si no puedes sostenerlo, usa
  el nativo.
- Zoom al 200 % sin romper nada.
- `pnpm run a11y` antes de publicar un cambio de interfaz. axe no ve el foco
  ni el orden del teclado: eso se prueba a mano.

---

## 9. Escribir en la interfaz

- **Español de Chile, tuteo, directo y breve.** «Agregar a la baraja», no
  «Proceder a añadir la carta seleccionada».
- **Los términos del juego, tal cual**: *Aliado*, *Talismán*, *Tótem*,
  *Mega Real*. Las keywords impresas se resaltan en violeta
  (`KEYWORDS_IMPRESAS`).
- **El sitio informa, no conversa**: «Baraja "X" eliminada.», «No se pudo
  copiar el enlace.». Nunca en primera persona.
- **Un error dice qué pasó y qué hacer**: «La baraja ya lleva 3 copias de
  Kirin, el máximo permitido».
- Sin exclamaciones ni emojis.
- **Que no suene a máquina**: una idea por frase, sin explicar de más con dos
  puntos; no tranquilices sin que nadie pregunte («no se pierde nada»); usa la
  fórmula conocida antes que una ingeniosa; no cuentes cómo funciona por
  dentro («la nube», «se sincroniza»); evita los paréntesis aclaratorios.
- **Vocabulario fijo**: «baraja» (nunca «mazo»), «Side deck», «Iniciar sesión»
  / «Cerrar sesión» (no «entrar» ni «ingresar»), «Iniciar sesión con Google»,
  «¿No tienes cuenta? Crea una aquí».
