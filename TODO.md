# TODO

Todo lo pendiente del proyecto, en **una sola lista**: lo que falta hacer y lo
que existe pero está mal. Va agrupado por tema, para trabajar de a un grupo.

**Cómo se usa.** Al hacer o arreglar algo de esta lista, en el **mismo commit**
se borra su entrada. No se tacha ni se marca como hecho: lo hecho ya queda en
el historial de git y en [CLAUDE.md](CLAUDE.md), y aquí solo vive lo que falta.
Si queda a medias, se reescribe la entrada con lo que queda. Y lo que se
descubra roto y no se arregle en el momento se anota aquí, en su grupo, en vez
de perderse.

Cada entrada lleva qué es, por dónde empezar y cuándo se da por terminada.

La **mesa de juego 1v1** tiene su propio plan, por sesiones: [GAME.md](GAME.md).

---

## Constructor y barajas

### Probabilidades de la mano inicial

En el detalle de una baraja, «Probar una mano» (`HandTester.tsx`) solo roba
al azar. Falta decir cuánto se puede esperar: la chance de tener al menos un
Aliado, Tótem, Talismán, Arma u Oro con 8 cartas y con 7 tras un mulligan
(y, para el Oro, de tener 2 o 3), más un `Select` para elegir una carta y ver
la suya.

- **Por dónde empezar:** `alMenos(N, K, n, k)` (hipergeométrica) en
  `src/lib/hand-test.ts`, sobre `mazoParaRobar` (sin el oro inicial, como la
  mano de prueba); una tarjeta `ProbabilidadesMano.tsx` en la grilla de
  análisis de `DeckDetailView.tsx`, a todo el ancho bajo la mano y la curva.
- **Terminado cuando:** la tarjeta sale en el detalle, con test de la
  fórmula y e2e.

### Deshacer en el constructor

Un «−» de más, una carta agregada por error, un cambio de formato o «Vaciar
la baraja» no tienen vuelta atrás.

- **Por dónde empezar:** una pila de barajas anteriores (tope de 50) en
  `BuilderView.tsx`, alimentada por una función `editar()` por la que pasen
  agregar, quitar, copias, oro inicial, arte, formato y vaciar. El nombre y
  la nota no: ya tienen el deshacer nativo del campo. Ctrl+Z / ⌘Z, salvo con
  el foco en un campo de texto; un botón con icono junto a «Guardar», también
  en el pie de la hoja del teléfono. La pila se vacía al cargar otra baraja,
  al recuperar o descartar el borrador y al guardar.
- **Terminado cuando:** botón y atajo funcionan, con test de la pila y e2e
  (y Ctrl+Z dentro del nombre no deshace la baraja).

### Copiar la baraja como texto e importarla desde texto

El detalle ofrece imagen y enlace, pero no una lista en texto para WhatsApp o
para inscribirse en un torneo. La colección ya lo hace («Lista»,
`coleccionComoTexto()` en `coleccion.ts`).

- **Por dónde empezar:** `src/lib/deck-text.ts` con su test: exportar
  «3x Akiko Yamamoto…» por tipo, con el oro inicial marcado; importar
  pegando la lista en el constructor. Los nombres no son únicos (Shuri,
  Jacques de Molay): elegir una impresión y avisar las líneas que no se
  reconozcan.
- **Terminado cuando:** lo exportado se vuelve a importar y da la misma
  baraja.

### Instalar como app

El sitio no tiene manifest, así que no se puede añadir a la pantalla de
inicio del teléfono como una app.

- **Por dónde empezar:** un `manifest.webmanifest` con íconos (los SVG de
  `public/brand/`). El modo sin conexión (service worker que guarde catálogo
  e imágenes) va aparte: toca la caché, la CSP y la auditoría.
- **Terminado cuando:** Chrome del teléfono ofrece instalarlo y la auditoría
  pasa.

## Coherencia visual

Sale de la auditoría visual del 09-12-2026 (código en `779ce8d` y recorrido
del sitio publicado). Va por sesiones, en orden: cada una deja el sitio
revisable. Las sesiones 3 a 6 esperan decisiones del dueño, que van anotadas
en cada una; no se toman solas (CLAUDE.md §5).

### Sesión 1 · Bugs que se ven hoy

- **Esqueleto del panel invisible**: los `Skeleton` del panel del constructor
  son `bg-panel` dentro del `<aside>` `bg-panel` (`BuilderView.tsx`).
- **«Volver arriba» aparece de golpe**: `ScrollTopButton.tsx` transiciona
  `transform`, pero `translate-y-*` escribe `translate`.
- **Id repetido**: `ConfirmDialog.tsx` usa el id fijo `confirm-titulo` y
  `BuilderView` monta dos diálogos. `useId()`.
- **Spinner en Cuenta**: `animate-spin` al sincronizar (`CuentaView.tsx`).
- **Barra del navegador oscura en el tema claro**: `themeColor` y
  `colorScheme` fijos en `layout.tsx`.
- **La navbar se desborda a 320 px**: el grupo ayuda · tema · cuenta · menú
  mide 17 px de más (WCAG 1.4.10).
- **La fecha se parte**: «06-12-» / «2026» en `TarjetaBaraja.tsx` cuando hay
  pastilla «Pública».
- **Recargar la sala pierde la baraja de quien está listo**:
  `SalaDetalle.tsx` la busca con el estado local `elegida`.
- **Terminado cuando:** cada uno se ve bien en el navegador, a 320 px y en los
  dos temas, y `pnpm run check` pasa.

### Sesión 2 · Las constantes que faltan

Varias piezas se repiten escritas a mano porque `ui.ts` no tiene su versión.

- **Por dónde empezar:** `MODAL`, `TITULO_MODAL`, `TITULO_PANEL`, `ROTULO`
  (11 px, 0,18em), `SECCION` (14 px, 0,1em), `PANEL`, `TARJETA` y
  `AVISO_ERROR` en `ui.ts`; `shadow-carta` en `globals.css` sobre
  `--color-sombra-carta`. Aplicarlas fuera de la mesa: ConfirmDialog,
  ReportarDialog, CardModal (rótulos), HelpButton, CuentaView, privacidad,
  Novedades, documentos, fe de erratas, DeckSections, ColeccionLista y los
  errores en `text-warning` a secas (CuentaView, AliasForm, RequiereCuenta).
- **Terminado cuando:** no queda un `tracking-[…]` ni un título de modal o
  panel fuera de las constantes, y DESIGN §3 y §6 las nombran.

### Sesión 3 · Carga y vacío

- **Por dónde empezar:** un componente `Vacio` (icono, título, texto y
  salida) para todos los vacíos; esqueletos que copien la grilla real
  (`Skeleton.tsx`: buscador, carta del constructor con su pie, lista y
  detalle de barajas); un `TableroSkeleton` para la mesa; fuera los
  «Cargando…» (LobbyMesa, EntreJuegos, MesaEnLinea) y el icono que late de
  `ColeccionAcciones`.
- **Decisión pendiente:** ¿`Skeleton` adopta el brillo de `imagen-carga` en
  vez de latir?
- **Terminado cuando:** ninguna página salta al terminar de cargar y todo
  vacío ofrece una salida.

### Sesión 4 · La mesa con las piezas de la casa

- **Por dónde empezar:** `VentanaMesa` sobre `MODAL`; `CONTORNO_CARTA` en
  las cartas y pilas de `TableroMesa` y `DialogoRevelado`; `MenuMesa` con las
  clases del popover de `Select` y `despliegue`; radios sueltos a tokens; un
  solo `PANEL`; `CONTADOR`/`PASTILLA` en los contadores; una cabecera de
  partida con el eyebrow «Mesa»; las etiquetas del lobby con `ROTULO`; el
  dorso con `bg-forge`.
- **Decisiones pendientes:** ¿token `--radius-mini: 6px` para cartas chicas?
  ¿«Solitario» pasa a secundario?
- **Terminado cuando:** la mesa no tiene radios, sombras ni títulos fuera del
  sistema.

### Sesión 5 · Piezas sueltas

- **Por dónde empezar:** iconos a 14 (con texto), 16 (solos) y 12 (en
  pastillas); `Pagination` y `BotonPortada` sobre las constantes; un chip
  «×N» compartido; `PASTILLA` en el Oro de `CardTile` y en la fe de erratas;
  `CONTADOR` en `CardModal`; `BLOQUEADO` y `disabled` en un solo valor;
  transiciones con nombre y de 250 ms o menos; el disparador de `Select`
  igual que Filtros; `ComunidadView` sin copias de `Filters` ni de
  `TarjetaBaraja`.
- **Decisiones pendientes:** la curva de costes (700 ms y escala) y los
  chevrons que giran.
- **Terminado cuando:** las mismas acciones se ven iguales en todas las
  vistas.

### Sesión 6 · Tema claro y documentos

- **Por dónde empezar:** `DiffText` sin `bg-brand-600/30`; en Documentos, la
  tarjeta entera como enlace para leer y un solo primario; `DocumentHeader`
  sin «Documentos» dos veces; subtítulos de una línea; privacidad con
  subtítulo y a 54ch; la zona de borrar la cuenta sin borde punteado; el
  texto de Cuenta sin «sincronización» (DESIGN §9).
- **Decisión pendiente:** ¿`surface` claro apenas teñido? Hoy es el mismo
  blanco que `panel` y los campos no se separan de su contenedor.
- **Terminado cuando:** las dos vistas de documentos y Cuenta siguen el
  patrón de cabecera y los tres niveles se ven en el tema claro.

### Sesión 7 · Uso de la mesa

- **Por dónde empezar:** iconos distintos para Mulligan y Barajar (y para
  Robar y Mulligan en `HandTester`); resaltar la zona de destino al arrastrar
  y avisar al soltar fuera; nombre y `title` en los contadores H/C/A/G;
  tabindex móvil con flechas en el tablero; `toast` con la moneda y el turno;
  «Mandar a» en un submenú; «Pasar turno» como único primario; un solo
  «Salir por ahora»; flechas arriba y abajo en «Subir/Bajar»; guardar la
  nota al cerrar las marcas; «Castillo del rival».
- **Terminado cuando:** con e2e de la mesa y prueba a mano con teclado.

### Sesión 8 · Uso en el resto

- **Por dónde empezar:** un verbo por acción («Borrar»/«eliminada»,
  «Vaciar», «Me faltan»); página actual no pulsable en `Pagination` y aviso
  fuera de rango; «+» de la colección bloqueado con su motivo; buscador en la
  ayuda; Novedades con índice a la derecha; portada con salida a Comunidad,
  Reglas y Mesa; un solo panel de «Iniciar sesión»; la flecha del detalle de
  una baraja por «·».
- **Terminado cuando:** `faq.ts` y `novedades.ts` al día y e2e en verde.

## Técnico

### Los enlaces viejos `/mazo/?d=…` dan 404

Desde que `/mazo` pasó a `/baraja`, los enlaces compartidos antes no abren.

- **Por dónde empezar:** un `public/_redirects` de Cloudflare Pages hacia
  `/baraja/` que conserve la query (la página ya lee `?d=`). Revisar que
  `audit_build.py` acepte el archivo.
- **Terminado cuando:** un enlace `/mazo/?d=…` abre la baraja.

### Sin `robots.txt` ni `sitemap.xml`

- **Por dónde empezar:** Route Handlers estáticos, como
  `src/app/data/portada.json/route.ts`. El sitemap lleva las rutas públicas
  y una por edición; `/baraja` y la 404 ya van con `noindex`.
- **Terminado cuando:** los dos salen en `out/` y la auditoría pasa.
