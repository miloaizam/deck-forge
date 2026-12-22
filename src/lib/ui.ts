import { cn } from "./utils";

/**
 * Proporcion real del arte de las cartas MyL: 512 x 732. Vive aqui y no en
 * CardTile.tsx para que importarla no arrastre al componente: `Skeleton.tsx`
 * la usa, y por la ayuda de la navbar terminaba metiendo zod y las erratas en
 * el JavaScript de todas las paginas.
 */
export const CARD_RATIO = "512 / 732";

/**
 * Clases compartidas entre componentes, para lo que tiene que verse igual en
 * toda la app y se escribia suelto en cada archivo.
 *
 * Sin "use client" a proposito: es un string, y una constante exportada desde
 * un modulo de cliente le llega a un Server Component como referencia, no como
 * valor (mismo motivo por el que THEME_KEY vive en theme.ts).
 */

/* ------------------------------------------------------------------ *
 * Tipografia (DESIGN.md §3). Cada papel tiene un solo tamano y un solo
 * espaciado: se escribian a mano y cada vista habia tomado el suyo.
 * ------------------------------------------------------------------ */

/** El `h1` de una pagina. */
export const TITULO_PAGINA = "text-3xl font-bold tracking-[-0.02em]";

/** El titulo de un panel, un modal o una hoja: un escalon bajo el `h1`. */
export const TITULO_PANEL = "text-ink text-xl font-semibold tracking-[-0.01em]";

/**
 * La cabecera de un tramo dentro de un panel: «Aliados 17», «Curva de coste»,
 * «Probar una mano». Se lee de un vistazo porque corta la lista.
 */
export const SECCION = "text-ink text-sm font-bold tracking-[0.1em] uppercase";

/**
 * La etiqueta chica sobre un dato o un control: «Coste» en el detalle de una
 * carta, la de un filtro, «Índice», «Donde dice». Callada, en `muted`; donde
 * va en violeta se le suma `text-accent`.
 */
export const ROTULO = "text-muted text-[11px] tracking-[0.18em] uppercase";

/** El codigo de una sala de la mesa: monoespaciado y abierto, para dictarlo. */
export const CODIGO_SALA = "font-mono tracking-[0.15em]";

/**
 * Campo de texto de una linea: el buscador del catalogo y el nombre de la baraja.
 *
 * Van juntos porque en /constructor se ven uno al lado del otro: el nombre del
 * baraja llevaba `bg-surface` y quedaba hundido contra el panel, mientras el
 * buscador iba en `bg-panel`. Para el icono del buscador basta sobrescribir el
 * padding con cn(), que resuelve el conflicto con twMerge.
 */
export const TEXT_FIELD =
  "border-line bg-panel text-ink placeholder:text-muted focus-visible:outline-brand-500 rounded-chip h-11 w-full border px-3 text-sm";

/**
 * El nombre de la baraja en /constructor: la misma caja del buscador, mas cuadrada y
 * mas alta, que es lo primero del panel y conviene que pese.
 *
 * El fondo lo pone quien lo usa: en el panel de escritorio va `bg-surface`
 * sobre el panel, y en la hoja del movil se queda con el `bg-panel` de aqui
 * sobre la hoja. En los dos casos el campo contrasta con lo que tiene detras.
 *
 * `shrink-0` no es decorativo: en el panel es un hijo de un flex en columna, y
 * en cuanto la baraja tiene cartas suficientes para desbordar, el navegador
 * aplasta los items que pueden encogerse. El campo pasaba de 48px a 20 en
 * cuanto se empezaba a armar la baraja, que es justo cuando se usa.
 */
export const DECK_NAME_FIELD = cn(TEXT_FIELD, "h-12 shrink-0 rounded-md text-[15px]");

/**
 * La descripcion de la baraja: la misma caja del nombre, de dos lineas y con
 * la MISMA letra. Iba a 13px, de pie de foto, y justo debajo del nombre a 14
 * se leia como un descuido: dos placeholders de tamano distinto uno sobre
 * otro. Sale de DECK_NAME_FIELD para que no vuelvan a separarse.
 *
 * `resize-none` porque el alto lo fija `rows`: un textarea estirable dentro de
 * un panel que ya scrollea confunde mas que ayuda.
 */
export const DECK_NOTE_FIELD = cn(
  DECK_NAME_FIELD,
  "h-auto shrink-0 resize-none rounded-md py-2.5 leading-snug",
);

/**
 * Boton principal de una pantalla suelta (portada, errores): alto, violeta y
 * con brillo, porque es la unica salida que se le ofrece al usuario.
 */
export const PRIMARY_BUTTON =
  "bg-brand-600 hover:bg-brand-500 shadow-glow focus-visible:outline-brand-500 rounded-card ease-out-soft inline-flex h-14 items-center gap-2.5 px-8 text-[17px] font-medium text-white transition-[background-color,translate] duration-200 hover:-translate-y-0.5";

/**
 * Su acompanante: mismo tamano y sin color, para que al lado del principal
 * quede claro cual es la salida recomendada.
 */
export const SECONDARY_BUTTON =
  "border-line text-ink hover:outline-2 hover:outline-offset-2 hover:outline-brand-500 focus-visible:outline-brand-500 rounded-card ease-out-soft inline-flex h-14 items-center gap-2.5 border px-8 text-[17px] font-medium transition-[outline-color] duration-200";

/**
 * Las clases van escritas enteras y no armadas con plantillas: Tailwind lee el
 * codigo tal cual y una clase construida en tiempo de ejecucion no se genera.
 *
 * Las usan la grilla (CardGrid) y su esqueleto de carga (Skeleton). Viven aqui y
 * no en CardGrid porque ese modulo es de cliente: importado desde un Server
 * Component entregaria una referencia, no el valor (CLAUDE.md §5).
 */
export const COLUMNAS_GRILLA: Record<"catalogo" | "constructor", string> = {
  catalogo:
    "max-w-[200px] min-w-0 basis-[calc((100%-1rem)/2-0.5px)] sm:basis-[calc((100%-2rem)/3-0.5px)] md:basis-[calc((100%-3rem)/4-0.5px)] lg:basis-[calc((100%-4rem)/5-0.5px)] xl:basis-[calc((100%-6rem)/7-0.5px)]",
  constructor:
    "max-w-[200px] min-w-0 basis-[calc((100%-1rem)/2-0.5px)] sm:basis-[calc((100%-2rem)/3-0.5px)] md:basis-[calc((100%-3rem)/4-0.5px)] lg:basis-[calc((100%-3rem)/4-0.5px)] xl:basis-[calc((100%-5rem)/6-0.5px)]",
};

/**
 * El color de lo que se pierde. Lo que borra o vacia y no tiene vuelta atras
 * (borrar una baraja, vaciarla, vaciar la coleccion) se pone rojo al pasar el
 * cursor; lo que descarta algo menos grave (un borrador, una carta de la
 * lista de faltantes) se pone ambar. Se suman al final de la clase del boton:
 * `cn()` resuelve el choque con el hover violeta de siempre.
 */
export const HOVER_PELIGRO =
  "hover:outline-2 hover:outline-offset-2 hover:outline-danger hover:bg-danger/10 hover:text-danger";
export const HOVER_AVISO =
  "hover:outline-2 hover:outline-offset-2 hover:outline-warning hover:bg-warning/10 hover:text-warning";

/**
 * El contorno de una carta al apuntarla: un anillo violeta separado del borde
 * y la carta que sube un poco. Es el mismo en todo el sitio (catalogo,
 * constructor, la mesa de /baraja, la mano de prueba) para que el usuario lo
 * reconozca: dice sobre que carta va a caer el clic. Es `outline` y no el
 * borde para que no cambie de grosor la carta ni choque con su marco.
 *
 * `CONTORNO_CARTA` reacciona al propio elemento; `CONTORNO_CARTA_GRUPO`, al
 * `group` que lo envuelve, para cuando la carta comparte celda con botones
 * que no son ella (la estrella de portada en /baraja).
 */
const CONTORNO_BASE =
  "ease-out-soft rounded-card outline-2 outline-offset-2 outline-transparent transition-[translate,outline-color] duration-200";
export const CONTORNO_CARTA = `${CONTORNO_BASE} hover:outline-brand-500 hover:-translate-y-1 has-focus-visible:outline-brand-500 has-focus-visible:-translate-y-1`;
export const CONTORNO_CARTA_GRUPO = `${CONTORNO_BASE} group-hover:outline-brand-500 group-hover:-translate-y-1 group-has-focus-visible:outline-brand-500 group-has-focus-visible:-translate-y-1`;

/* ------------------------------------------------------------------ *
 * Botones. Un solo juego para todo el sitio (DESIGN.md, "Componentes").
 *
 * Reglas comunes:
 * - Al apuntar sale el ANILLO violeta (el mismo del foco del teclado); el
 *   borde no cambia. Lo que borra o vacia suma HOVER_PELIGRO, lo que descarta
 *   algo menos grave HOVER_AVISO: cambian el color del anillo.
 * - Texto de 13 px; iconos de 14 en botones con texto y 16 en los de icono.
 * - Deshabilitado (`disabled`): opacidad 40 y sin eventos. Bloqueado con
 *   `aria-disabled` (se pulsa y un aviso dice por que no): `BLOQUEADO`.
 * - Alto de 44 px. Donde no cabe (filas, tarjetas) va COMPACTO: la caja se
 *   ve de 36 y AREA_TACTIL estira lo que se pulsa hasta 44.
 *
 * Van como strings enteros y no armados en tiempo de ejecucion: Tailwind lee
 * el codigo tal cual y una clase construida no se genera.
 * ------------------------------------------------------------------ */

/** El anillo de hover y de foco de todo lo que se pulsa. */
export const ANILLO =
  "hover:outline-2 hover:outline-offset-2 hover:outline-brand-500 focus-visible:outline-brand-500";

/**
 * Agranda lo que se pulsa sin agrandar lo que se ve: un pseudo-elemento 4 px
 * mas grande hacia cada lado (36 + 8 = 44). Necesita `relative` en el boton.
 */
export const AREA_TACTIL = "relative after:absolute after:-inset-1 after:content-['']";

const CAJA =
  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-chip text-[13px] transition-colors disabled:pointer-events-none disabled:opacity-40";

/** La accion principal de una vista: violeta lleno. */
export const BOTON_PRIMARIO = `${CAJA} h-11 px-4 font-medium bg-brand-600 text-white hover:bg-brand-500 ${ANILLO}`;

/** El resto de las acciones: contorno gris, texto apagado que se aclara. */
export const BOTON_SECUNDARIO = `${CAJA} h-11 px-4 border border-line text-muted hover:text-ink ${ANILLO}`;

/**
 * Una accion destacada pero no principal, dentro de un panel violeta suave
 * («Usar este arte en la baraja»): se llena al apuntarla.
 */
export const BOTON_SUAVE = `${CAJA} min-h-11 px-3 py-2 font-medium border border-brand-500 bg-accent-soft text-accent hover:bg-brand-600 hover:text-white ${ANILLO}`;

/** Boton de solo icono, con borde: acciones de una baraja, menu, volver arriba. */
export const BOTON_ICONO = `${CAJA} size-11 border border-line text-muted hover:text-ink ${ANILLO}`;

/** Boton de solo icono sin borde: cerrar, ordenar, tema, ayuda. */
export const BOTON_ICONO_LIBRE = `${CAJA} size-11 text-muted hover:text-ink ${ANILLO}`;

/** Las versiones compactas, para filas y tarjetas: se ven de 36, se pulsan de 44. */
export const BOTON_PRIMARIO_COMPACTO = `${CAJA} ${AREA_TACTIL} h-9 px-3 font-medium bg-brand-600 text-white hover:bg-brand-500 ${ANILLO}`;
export const BOTON_SECUNDARIO_COMPACTO = `${CAJA} ${AREA_TACTIL} h-9 px-3 border border-line text-muted hover:text-ink ${ANILLO}`;
export const BOTON_ICONO_COMPACTO = `${CAJA} ${AREA_TACTIL} size-9 border border-line text-muted hover:text-ink ${ANILLO}`;
export const BOTON_ICONO_LIBRE_COMPACTO = `${CAJA} ${AREA_TACTIL} size-9 text-muted hover:text-ink ${ANILLO}`;

/**
 * La flecha de lo que se despliega (un Select, una pregunta de la ayuda, el
 * indice de documentos): gira media vuelta al abrir con el movimiento de la
 * casa. El giro lo pone quien la usa (`rotate-180` o `group-open:rotate-180`).
 */
export const CHEVRON =
  "text-muted shrink-0 transition-[rotate] duration-200 ease-out-soft";

/** Un control bloqueado con `aria-disabled`: atenuado y con el cursor que lo dice. */
export const BLOQUEADO = "text-muted/40 cursor-not-allowed hover:text-muted/40";

/** Un enlace de texto que hace de accion: «Limpiar los filtros», «Ver mis barajas». */
export const ENLACE =
  "text-accent focus-visible:outline-brand-500 rounded underline underline-offset-4 transition-opacity hover:opacity-75";

/* ------------------------------------------------------------------ *
 * Contenedores y pastillas
 * ------------------------------------------------------------------ */

/**
 * Un aviso en linea con acciones, que se queda hasta que se decide: el del
 * borrador y el de la coleccion compartida.
 */
export const AVISO_EN_LINEA =
  "aparece border-brand-500/50 bg-accent-soft rounded-card flex flex-wrap items-start gap-3 border p-3.5 text-[13px]";

/**
 * Un error en linea (`role="alert"`): tinte ambar e icono `CircleAlert` de 14
 * delante, para que no se lea como un texto mas del formulario.
 */
export const AVISO_ERROR =
  "aparece bg-warning-soft text-warning rounded-card flex items-start gap-2 px-3 py-2.5 text-[13px]";

/** El estado vacio de una lista: caja punteada con un titulo y una salida. */
export const VACIO =
  "border-line rounded-panel border border-dashed px-6 py-16 text-center";

/**
 * Un bloque grande de una vista: el analisis de una baraja, cada documento,
 * las cajas de Cuenta. `rounded-panel` y aire de 20 a 24 px.
 */
export const PANEL = "border-line bg-panel rounded-panel border p-5 sm:p-6";

/**
 * Un bloque de una lista, un escalon bajo el panel: cada novedad, cada
 * errata, un caso del DAR. `rounded-card` y aire de 16 a 20 px.
 */
export const TARJETA = "border-line bg-panel rounded-card border p-4 sm:p-5";

/**
 * Una tarjeta que entera es un enlace (`ENLACE_TARJETA`, cuyo ::after la
 * cubre): se levanta al apuntarla, con el anillo de marca. Lo que se pulsa
 * aparte dentro de ella va con `relative z-10`.
 */
export const TARJETA_ENLACE =
  "ease-out-soft hover:outline-brand-500 group relative cursor-pointer transition-[translate,outline-color,opacity] duration-200 focus-within:-translate-y-0.5 hover:-translate-y-0.5 hover:outline-2 hover:outline-offset-2";

/**
 * La tarjeta de una baraja (Mis barajas, la Comunidad, elegir baraja en la
 * mesa), con la portada a la izquierda (`PORTADA_BARAJA`). `@container`: lo
 * de adentro se acomoda al ancho de la tarjeta.
 */
export const TARJETA_BARAJA = `aparece border-line bg-panel rounded-panel @container flex gap-3 border p-3.5 ${TARJETA_ENLACE}`;

/** El titulo de una tarjeta enlace, estirado sobre toda ella. */
export const ENLACE_TARJETA =
  "text-ink focus-visible:outline-brand-500 rounded-panel group-hover:text-accent block w-full truncate text-left font-medium transition-colors after:absolute after:inset-0 after:content-['']";

/**
 * La portada de una tarjeta de baraja: tamano fijo en la proporcion de la
 * carta y arriba, para que una nota larga no la estire ni la recorte; en una
 * tarjeta angosta se achica y le deja sitio al titulo.
 */
export const PORTADA_BARAJA =
  "border-line rounded-mini h-[92px] w-[64px] shrink-0 self-start border object-cover @sm:h-[131px] @sm:w-[92px]";

/**
 * La caja de todo `<dialog>`: superficie, sombra, entrada con `panel-anim` y
 * el fondo oscurecido y borroso. Cada uno suma su forma (centrado, de lado o
 * desde abajo), su direccion de entrada y el lado del borde.
 */
export const MODAL =
  "panel-anim bg-surface border-line text-ink shadow-panel p-0 backdrop:bg-black/70 backdrop:backdrop-blur-sm";

/** El modal chico y centrado: confirmar, reportar. */
export const MODAL_CHICO = `${MODAL} panel-crece rounded-panel m-auto w-[min(30rem,calc(100vw-2rem))] border`;

/** Una etiqueta chica de texto: estado de una baraja, tipo de novedad, tipo de carta. */
export const PASTILLA =
  "rounded-chip inline-flex shrink-0 items-center gap-1 px-2 py-0.5 text-[12px] font-medium";

/**
 * Cuantas copias: el «×3» de una fila de la coleccion y de una pila en la
 * mesa de /baraja. Una pastilla con el numero en `ink`; el fondo lo pone
 * quien la usa (`bg-surface`, o translucido sobre una carta).
 */
export const COPIAS = cn(PASTILLA, "text-ink font-semibold tabular-nums");

/** Un numero sobre violeta: filtros puestos, cartas de una seccion, erratas. */
export const CONTADOR =
  "bg-brand-600 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold text-white tabular-nums";

/**
 * El color de cada jugador de la mesa, por el orden en que se sentaron: en
 * filetes, en su nombre y en el registro. Nunca en el fondo de su mitad.
 */
export const COLOR_JUGADOR = [
  {
    linea: "border-l-jugador-1 bg-jugador-1-soft",
    texto: "text-jugador-1",
    punto: "bg-jugador-1",
  },
  {
    linea: "border-l-jugador-2 bg-jugador-2-soft",
    texto: "text-jugador-2",
    punto: "bg-jugador-2",
  },
] as const;

/** El tono de una accion que se confirma en un modal. */
export type TonoAccion = "peligro" | "aviso" | "normal";

/**
 * El boton que confirma en un modal: rojo si la accion no tiene vuelta atras,
 * ambar si se puede rehacer, violeta si no pierde nada (bajar o compartir). El texto del hover va en `text-bg`, el fondo de
 * la pagina, que contrasta con el relleno en los dos temas.
 */
export const BOTON_CONFIRMAR: Record<TonoAccion, string> = {
  peligro:
    "border-danger bg-danger/15 text-danger hover:bg-danger hover:text-bg hover:outline-danger focus-visible:outline-danger",
  aviso:
    "border-warning bg-warning-soft text-warning hover:bg-warning hover:text-bg hover:outline-warning focus-visible:outline-warning",
  normal:
    "border-brand-600 bg-brand-600 text-white hover:bg-brand-500 hover:text-white hover:outline-brand-500 focus-visible:outline-brand-500",
};
