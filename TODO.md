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
revisable. Las decisiones del dueño van anotadas en cada sesión
(CLAUDE.md §5).

### Diferencias entre vistas (revisión del 22-12-2026)

Salieron de `pnpm run capturas`; los recortes comparados están en el tablero
de la auditoría. Se corrigen por grupos cuando se aprueben:

- **Falla:** si el catálogo no carga, `BuilderView` ignora `catalogo.error` y
  el panel queda cargando para siempre, sin «Reintentar».
- **Medidas:** altura del `h1` (Banlist, baraja, sala y práctica), títulos de
  tarjeta (16, 17 y 20 px), campos (36, 44 y 48 px), pastillas (22, 24 y
  28 px), cartas 2 px más adentro que el buscador.
- **Piezas dobles:** sumar y quitar copias (`QuantityStepper` y
  `ColeccionLista`), la tarjeta de baraja de `ComunidadView` y unas 30 cajas
  con borde escritas a mano.
- **Disposición:** contador de sección, botones de Cuenta, X o Cancelar en
  las ventanas, botones de Colección en el teléfono, título de la práctica en
  el teléfono, esqueleto de la Colección, fondo difuminado de `/baraja`.
- **Terminado cuando:** una segunda pasada de capturas no muestra ninguna, y
  una prueba avisa si aparece otra caja a mano.

### Sesión 1 · Probar con cuenta lo que ya se arregló

Los arreglos de la sesión 1 están hechos y probados sin cuenta (navbar a
320 px, color de la barra del navegador, «Volver arriba»). Falta verlos con
sesión iniciada, que el preview sin Supabase no muestra:

- el esqueleto del panel del constructor (`bg-line`) mientras baja el
  catálogo;
- los dos `ConfirmDialog` del constructor con ids distintos;
- el icono quieto de «Guardando…» en Cuenta;
- la fecha entera en una tarjeta de Mis barajas con la pastilla «Pública»;
- recargar una sala estando listo: debe volver a mostrar la baraja.
- **Terminado cuando:** los cinco se ven bien en el sitio publicado, o con
  `pnpm run e2e:nube` y `e2e/sala.spec.ts`.

## Técnico

### La prueba del rival que no vuelve falla siempre

`e2e/sala.spec.ts:215` («si el rival no vuelve en dos minutos…») no ve el
aviso «Invitado se desconectó. Si no vuelve en m:ss, la serie es tuya.». Falla igual con y sin los cambios de coherencia visual.

- **Por dónde empezar:** ver si el aviso cambió de texto o si la
  desconexión simulada ya no dispara la presencia; correrla sola con
  `pnpm exec playwright test e2e/sala.spec.ts:215 --project=escritorio`.
- **Terminado cuando:** pasa en `pnpm run e2e`.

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
