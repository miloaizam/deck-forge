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

Son **24 diferencias** entre páginas, componentes, avisos y ventanas. Están
medidas y con propuesta, y **no hay ninguna corregida**: el dueño las deja
para trabajarlas en sus vacaciones.

**Dónde verlas.** Con recortes lado a lado, en el
[tablero](https://claude.ai/artifact/5Yg1S91PZjRZYB4NwQLivR) (privado, solo lo
abre su cuenta). La lista es `capturas/tablero/diferencias.py`; el tablero sale
de ahí.

**Por decidir antes de partir** (la recomendación va en la propuesta):

1. ¿Se aplican las propuestas tal como están en el tablero?
2. Fondo difuminado de la cabecera de `/baraja`: se recomienda quitarlo
   (sesión 5).
3. Aviso flotante en el teléfono: se recomienda abajo, sobre la barra de la
   baraja, y de a uno (sesión 2).
4. Comillas de los nombres: se recomienda «X» en todas partes (sesión 1).
   DESIGN.md §9 trae hoy un ejemplo con "X" y habría que cambiarlo.

**Cómo se hace cada sesión:**

1. `pnpm run build && pnpm run capturas`, y guardar `capturas/salida/` aparte
   como el «antes». Va contra `out/` en el puerto 4173, que tiene que estar
   libre.
2. Corregir. Lo que cambie una medida o un texto fijo va también en DESIGN.md
   y, si el jugador lo nota, en `novedades.ts` y `faq.ts`.
3. Volver a sacar las capturas y compararlas con las de antes: solo tiene que
   cambiar lo de la sesión.
4. `pnpm run check`, `pnpm run audit`, `pnpm run e2e` y `pnpm run a11y`. Si
   toca Cuenta o la Comunidad, `pnpm run e2e:nube` (deja en `out/` un build
   simulado: hay que rehacer el normal). `sala.spec.ts:215` ya fallaba.
5. Borrar lo corregido de aquí y de `diferencias.py`, correr
   `pnpm run tablero` y actualizar el tablero con lo que deja en
   `capturas/salida/tablero/`.

**No se tocan, son distintas a propósito:** portada y 404 con títulos y botones
más grandes; mesa en partida compacta; `TARJETA` de 14 px y `PANEL` de 18; las
dos tarjetas anchas de Documentos; «Descargar PDF» principal solo dentro del
documento; el código de sala; y el marco dorado o rojo, que no va en filas
chicas ni en el tablero de la mesa.

#### Diferencias 1 · Lo que dicen los avisos

- **Falla: el constructor no avisa si el catálogo no carga.**
  `BuilderView.tsx:190` no mira `catalogo.error` y el panel queda cargando
  para siempre. Usar el aviso y el «Reintentar» de `ConCatalogo.tsx`.
- **Error en línea con cuatro formas.** La variante ámbar de `AVISO_EN_LINEA`
  está a mano en `LobbyMesa.tsx:139`, `SalaDetalle.tsx:445`,
  `TableroMesa.tsx:1370` y `MesaEnLinea.tsx:572`; `AVISO_ERROR` va sin borde
  en `AliasForm.tsx:94` y `RequiereCuenta.tsx:100`; y `CuentaView.tsx:161` es
  solo texto. Dejar una pieza en `ui.ts`, con borde e icono. Los `Vacio` con
  `role="alert"` se quedan: ocupan el lugar de la lista entera.
- **La misma acción con otras palabras.** Guardar (`BuilderView.tsx:408`,
  `DeckDetailView.tsx:200`), duplicar (`DeckDetailView.tsx:395`,
  `DeckListView.tsx:127`), copiar enlace (`actions.ts:18` y `:36`,
  `ColeccionAcciones.tsx:57`, `SalaDetalle.tsx:384` y `:386`) y reportar
  (`ReportarDialog.tsx:63`). Fórmula: qué cosa y qué pasó, sin
  «correctamente», «al portapapeles» ni «Gracias».
- **Tono que no corresponde** (la regla está en `toast.ts`).
  `SalaDetalle.tsx:372` pinta en verde cerrar la sala (rojo) y salir de ella
  (violeta); `MesaEnLinea.tsx:424` pinta en violeta el resultado declarado
  (verde); `ColeccionAcciones.tsx:79` dice en violeta que algo no se pudo
  (ámbar). De paso: el `despues` de `hacer()` en `EntreJuegos.tsx:155` no lo
  usa nadie.
- **Confirmaciones.** `SalaDetalle.tsx:548` dice «Cerrar» o «Salir»: va la
  acción completa. Lo definitivo termina en «No se puede deshacer.»
  (`DeckListView.tsx:206`, `DeckDetailView.tsx:488`, `BuilderView.tsx:750`), y
  en presente («Se borran», `CuentaView.tsx:224`).
- **Comillas**, si se aprueba: `grep -rn '"\${' src/components`.
- **Terminado cuando:** hay una sola pieza de error, la fórmula de avisos y
  confirmaciones está en DESIGN.md §9, y una prueba de `e2e/sitio.spec.ts`
  corta `cards.json` y ve «Reintentar» en el constructor.

#### Diferencias 2 · Dónde salen los avisos y cómo se cierran las ventanas

- **El aviso flotante tapa cosas.** En el teléfono, la X de `DeckSheet`, el
  título y el botón principal; en la mesa, la alerta de mano llena. La
  posición sale de `Toaster.tsx` (`--aviso-top`), `globals.css:728` y
  `TableroMesa.tsx:501`. Abajo hay que esquivar la barra de la baraja, los
  botones de la hoja abierta y «Volver arriba».
- **Duración fija por tono** (`TONOS` en `Toaster.tsx`): sumar unos 60 ms por
  letra, con lo de hoy como mínimo. La barra usa el mismo valor.
- **X, Cancelar y fondo.** Si la ventana pide decidir: botones, sin X y sin
  cerrar al tocar el fondo. Si solo muestra: X, y también el fondo.
  «Terminar el juego» (`DialogoResultado.tsx`) lleva las dos cosas. El
  comentario de `onCerrar` en `VentanaMesa.tsx` dice que el fondo cierra y no
  es así. Ojo: en `DialogoRevelado` cerrar a mitad de una búsqueda es una
  decisión.
- **Diez botones de icono sin `title`:** `CardModal.tsx:175`,
  `HelpButton.tsx:122`, `Navbar.tsx:217`, `Select.tsx:283`, `Toaster.tsx:98`,
  `DeckSheet.tsx:99`, `DialogoMarcas.tsx:49` y `:59`, `DialogoNumero.tsx:33` y
  `:48`.
- **Terminado cuando:** en el teléfono ningún aviso tapa un botón con la hoja
  abierta ni cerrada, y Esc, X y fondo hacen lo mismo en ventanas del mismo
  tipo.

#### Diferencias 3 · Medidas

- **Altura del `h1`:** `BanlistDocumento.tsx:46` usa `py-10`, y el resto
  `pt-7 pb-10`. La baraja, la sala y la práctica quedan 4 px más abajo: medir
  qué los empuja.
- **Contador de sección:** pegado al título, como `ColeccionLista.tsx:82`.
  Faltan `DeckSections.tsx:138` y `DeckPanel.tsx:208`.
- **Título de tarjeta:** 20 px (`TITULO_PANEL`) en paneles y 16 en tarjetas de
  lista. `fe-de-erratas/page.tsx:103` usa 17 y «Borrar la cuenta» usa 16.
- **Campos:** 44 px y letra de 14 (`TEXT_FIELD`). `DECK_NAME_FIELD`
  (`ui.ts:71`) mide 48 y `AliasForm.tsx:83`, 36. Fondo `surface` dentro de un
  panel y `panel` sobre la página.
- **Pastillas:** 24 px. La del formato mide 28 (`DeckDetailView.tsx:282`,
  `CabeceraSala.tsx:52`) y la de estado, 22.
- **Botones de Cuenta:** los dos abajo a la izquierda (`CuentaView.tsx:121` y
  `:180`).
- **Esqueleto de la Colección:** filas con fondo (`Skeleton.tsx:101`).
- **Cartas 2 px más adentro** que el buscador en el Catálogo y el constructor:
  `CardGrid.tsx:64` centra las filas y deja el resto a los lados.
- **Terminado cuando:** en «Por componente» queda una altura por tipo de campo
  y de pastilla.

#### Diferencias 4 · Piezas repetidas

- **Sumar y quitar copias:** `QuantityStepper` (44 px) y `ColeccionLista`
  (36 px), más el «+» de la carta en violeta. Una sola pieza.
- **Tarjeta de baraja:** `ComunidadView` escribe la suya. Pasa a
  `TarjetaBaraja`, con el autor y los likes como añadidos.
- **Unas 30 cajas a mano:** `border-line` con `bg-panel` o `bg-surface` fuera
  de `PANEL` y `TARJETA`. La de los menús está en `Select.tsx:314`,
  `MenuMesa.tsx:101` y `VistaPrevia.tsx:31`. Las que de verdad son otra cosa
  se quedan, con su porqué.
- **Terminado cuando:** no queda ninguna marcada «a mano» sin motivo, y una
  prueba falla si aparece otra.

#### Diferencias 5 · Teléfono, cabecera y repaso

- **Práctica sin título en el teléfono:** `MesaPracticaView.tsx:52` devuelve
  solo el `Vacio`. Ponerle encima la misma cabecera que en escritorio, y
  quitarle `encabezado="h1"`.
- **Botones de Colección en tres filas:** dejar dos, el buscador arriba y los
  botones con el selector abajo.
- **Fondo de `/baraja`**, si se aprueba: borrar `FondoPortada.tsx` y su uso en
  `DeckDetailView.tsx:256`.
- **Repaso:** mirar todas las capturas en los dos temas. Sin foto todavía:
  imagen de la colección en partes, salir de la sala como invitado, rival
  desconectado, cartel «Tu turno», elegir cantidad, publicar sin alias, error
  de la Comunidad, y `error.tsx` y `global-error.tsx`.
- **Terminado cuando:** una pasada completa de capturas no muestra diferencias
  y la lista del tablero queda vacía.

### Probar con cuenta lo que ya se arregló

Estos arreglos están hechos y probados sin cuenta (navbar a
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
