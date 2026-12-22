"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  ArrowDown,
  Coins,
  Eraser,
  Eye,
  FlipVertical2,
  Hand,
  Layers,
  MoveRight,
  RotateCcw,
  Search,
  Shuffle,
  Tags,
  TriangleAlert,
  Unlink,
  Users,
} from "lucide-react";

import { CardModal } from "../CardModal";
import { Avatar } from "../nube/Avatar";
import { toast } from "../toast";
import { CaraOdorso } from "./CaraOdorso";
import { ICONO_CONTADOR, ICONO_ZONA } from "./iconos";
import { DialogoMarcas } from "./DialogoMarcas";
import { DialogoNumero } from "./DialogoNumero";
import { DialogoRevelado } from "./DialogoRevelado";
import { MarcadorTurno } from "./MarcadorTurno";
import { MenuMesa, type ItemMenu } from "./MenuMesa";
import { RegistroMesa } from "./RegistroMesa";
import { useMovimiento } from "./useMovimiento";
import { VentanaMesa } from "./VentanaMesa";
import { ANCHO_PREVIA, VistaPrevia } from "./VistaPrevia";
import type { Accion, ZonaBuscable } from "@/lib/mesa/apply";
import { avisos, MANO_MAXIMA } from "@/lib/mesa/avisos";
import { filaCentrada } from "@/lib/mesa/fila";
import { textoDeEntrada } from "@/lib/mesa/registro";
import {
  anfitriona,
  dependientes,
  enJuego,
  jugador as jugadorDe,
  ubicar,
  CONTADORES,
  NOMBRE_CONTADOR,
  NOMBRE_ZONA,
  ZONA_CON_ARTICULO,
  ZONAS,
  type Jugador,
  type Mesa,
  type Zona,
} from "@/lib/mesa/table";
import { vista as vistaDe } from "@/lib/mesa/vista";
import type { Card, Formato } from "@/lib/types";
import {
  AVISO_EN_LINEA,
  BOTON_PRIMARIO_COMPACTO,
  BOTON_SECUNDARIO_COMPACTO,
  COLOR_JUGADOR,
  CONTORNO_CARTA,
  ROTULO,
  CONTADOR,
  PASTILLA,
} from "@/lib/ui";
import { cn } from "@/lib/utils";
import {
  ALTO,
  ALTO_DUO,
  ALTO_RIVAL,
  ALTO_ZONA,
  ANCHO,
  MANO_RIVAL,
  ROTULO_ZONA,
  SEPARACION,
} from "@/lib/mesa/medidas";

const CARTA_W = 100;
const CARTA_H = 143;
/** El aire entre el borde de una zona y lo que tiene adentro, por los cuatro lados. */
const AIRE = 8;
/** Donde empiezan las cartas, bajo el rotulo. */
const ALTO_ROTULO = AIRE + ROTULO_ZONA + AIRE;
/** Lo que ocupan la foto y el nombre de un jugador al borde de su mano. */
const ANCHO_PLACA = 190;
/** El `top` de la fila `n` de zonas. */
const fila = (n: number) => 16 + n * (ALTO_ZONA + 10);
/** Donde terminan las tres filas. */
const FIN_FILAS = fila(3) - 10;

interface Caja {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Una pila muestra solo la de arriba; una fila, todas en linea. */
  forma: "fila" | "pila";
}

/**
 * Donde va cada zona, en coordenadas logicas, en el orden que pidio el
 * proyecto: tres columnas por tres filas. La mano no va en el tablero: tiene
 * su propia franja al pie de la ventana, y sus coordenadas son las de ahi.
 * Izquierda: Soporte, Cementerio y Destierro. Al medio: Oro Pagado, Castillo
 * y Reserva. A la derecha, ancha: las Lineas de Ataque, Defensa y Apoyo. La
 * de Ataque va arriba porque en el 1v1 queda frente a la del rival.
 */
const CAJAS: Record<Zona, Caja> = {
  soporte: { x: 16, y: fila(0), w: 230, h: ALTO_ZONA, forma: "pila" },
  cementerio: { x: 16, y: fila(1), w: 230, h: ALTO_ZONA, forma: "pila" },
  destierro: { x: 16, y: fila(2), w: 230, h: ALTO_ZONA, forma: "pila" },
  oroPagado: { x: 256, y: fila(0), w: 230, h: ALTO_ZONA, forma: "fila" },
  castillo: { x: 256, y: fila(1), w: 230, h: ALTO_ZONA, forma: "pila" },
  reserva: { x: 256, y: fila(2), w: 230, h: ALTO_ZONA, forma: "fila" },
  ataque: { x: 496, y: fila(0), w: 1088, h: ALTO_ZONA, forma: "fila" },
  defensa: { x: 496, y: fila(1), w: 1088, h: ALTO_ZONA, forma: "fila" },
  apoyo: { x: 496, y: fila(2), w: 1088, h: ALTO_ZONA, forma: "fila" },
  mano: { x: 0, y: 0, w: ANCHO, h: ALTO_ZONA, forma: "fila" },
};

/** Donde va una zona del rival: la propia en espejo, para que se miren. */
function cajaRival(zona: Zona): Caja {
  if (zona === "mano") return { x: 16, y: 16, w: 1568, h: MANO_RIVAL, forma: "fila" };
  const c = CAJAS[zona];
  return {
    ...c,
    x: ANCHO - c.x - c.w,
    y: 16 + MANO_RIVAL + 10 + (FIN_FILAS - c.y - c.h),
  };
}

/**
 * Cuanto pesa cada zona: las Lineas son el campo, el Castillo destaca entre
 * los montones y lo demas va callado, sin caja.
 */
function pesoDe(zona: Zona): string {
  if (zona === "ataque" || zona === "defensa" || zona === "apoyo") {
    return "bg-panel/80 border-line";
  }
  if (zona === "castillo") return "bg-panel border-line";
  return zona === "mano" ? "bg-surface border-line" : "border-transparent";
}

/** El orden en que se ofrecen los destinos en «Mandar a». */
const DESTINOS: Zona[] = [
  "mano",
  "ataque",
  "defensa",
  "apoyo",
  "reserva",
  "oroPagado",
  "cementerio",
  "destierro",
  "castillo",
  "soporte",
];

/** Las zonas que se abren en una ventana para ver todas sus cartas. */
type ZonaRevisable = "cementerio" | "destierro" | "soporte";

interface Revisando {
  zona: ZonaRevisable;
  jugador: string;
}

/** Lo que asoma cada anexada al costado: la franja con su nombre impreso. */
const ASOMA = 18;

/**
 * Las tres zonas a las que mas se manda una carta segun donde esta: van en su
 * menu, y las demas en «Mandar a…».
 */
const RAPIDOS: Record<Zona, readonly Exclude<Zona, "castillo">[]> = {
  mano: ["defensa", "apoyo", "reserva"],
  reserva: ["oroPagado", "cementerio", "mano"],
  oroPagado: ["reserva", "cementerio", "destierro"],
  defensa: ["ataque", "cementerio", "mano"],
  ataque: ["defensa", "cementerio", "mano"],
  apoyo: ["cementerio", "destierro", "mano"],
  cementerio: ["mano", "destierro", "defensa"],
  destierro: ["mano", "cementerio", "defensa"],
  castillo: ["mano", "defensa", "cementerio"],
  soporte: ["mano", "defensa", "cementerio"],
};

interface MenuAbierto {
  x: number;
  y: number;
  titulo: string;
  items: ItemMenu[];
}

/** Lo que pide cuantas cartas antes de hacerse, y sobre que Castillo. */
type TipoPedido = "botar" | "mirar" | "mostrar";
interface Pedido {
  tipo: TipoPedido;
  jugador: string;
}

const PEDIDO: Record<TipoPedido, { titulo: string; accion: string }> = {
  botar: { titulo: "¿Cuántas cartas botar?", accion: "Botar" },
  mirar: { titulo: "¿Cuántas cartas mirar?", accion: "Mirar" },
  mostrar: { titulo: "¿Cuántas cartas mostrar?", accion: "Mostrar" },
};

interface Arrastre {
  uid: string;
  pointerId: number;
  inicioX: number;
  inicioY: number;
  /** Donde va la carta fantasma, en pixeles de la ventana. `null` hasta moverse. */
  x: number | null;
  y: number | null;
  /** La zona bajo el cursor, `jugador:zona`, para resaltarla. */
  sobre: string | null;
}

/** Hacia donde mueve el foco cada flecha en el tablero. */
const FLECHAS: Record<string, { x: number; y: number }> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/**
 * La zona que se VE bajo el puntero. Solo mira lo de mas arriba: el tablero
 * pasa por detras de la barra y de la mano, y soltar sobre ellas no tiene que
 * caer en la zona que tapan.
 */
function zonaBajo(clientX: number, clientY: number): HTMLElement | null {
  const el = document.elementFromPoint(clientX, clientY);
  return el?.closest<HTMLElement>("[data-zona][data-jugador]") ?? null;
}

/** Bajo la navbar (68 px): donde queda fija la barra de la partida. */
const BAJO_NAVBAR = 68;

interface TableroMesaProps {
  /** La mesa como la conoce este navegador: lo que no sabe, con `cartaId: ""`. */
  mesa: Mesa;
  /** El jugador de este navegador. */
  yo: string;
  /** Cada gesto es una accion: quien usa el tablero decide que hacer con ella. */
  hacer: (accion: Accion) => void;
  cartas: Map<string, Card>;
  formato: Formato;
  /** El titulo y los botones de arriba (empezar de nuevo, cambiar de baraja…). */
  cabecera: ReactNode;
  /** Con rival: como se llama cada jugador, para el registro y los rotulos. */
  nombreJugador?: (id: string) => string;
  /** Con rival: la foto de cada jugador (`Avatar`), al borde de su mano. */
  fotoJugador?: (id: string) => string | null;
  /** Algo mas sobre la mesa: el estado de la conexion en el 1v1. */
  aviso?: ReactNode;
}

/**
 * El tablero (GAME.md, sesiones 2, 3 y 5): lo usan la mesa de practica y la
 * del 1v1. No guarda la mesa: la recibe, y cada gesto es una `Accion` que
 * entrega a `hacer`. Se arrastra con eventos de puntero, sin libreria, y
 * todo lo que hace el arrastre tambien esta en el menu de cada carta, que es
 * lo que usa el teclado. Con rival, su mitad va arriba en espejo y sus
 * cartas, giradas.
 */
export function TableroMesa({
  mesa,
  yo: YO,
  hacer,
  cartas,
  formato,
  cabecera,
  nombreJugador,
  fotoJugador,
  aviso,
}: TableroMesaProps) {
  const [menu, setMenu] = useState<MenuAbierto | null>(null);
  const [vista, setVista] = useState<Card | null>(null);
  const [revisando, setRevisando] = useState<Revisando | null>(null);
  /** Las cartas del Cementerio elegidas para barajar en el Castillo, o `null`. */
  const [barajando, setBarajando] = useState<string[] | null>(null);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [marcasDe, setMarcasDe] = useState<string | null>(null);
  const [arrastre, setArrastre] = useState<Arrastre | null>(null);
  const [escala, setEscala] = useState(1);
  /** Lo que mide la barra fija: el registro se queda debajo de ella. */
  const [altoBarra, setAltoBarra] = useState(0);

  /** La carta que se ve en grande, y donde. */
  const [previa, setPrevia] = useState<{ uid: string; left: number } | null>(null);
  /** La que se va a ver si el puntero se queda en ella. */
  const enEspera = useRef<{ uid: string; reloj: number } | null>(null);

  const barra = useRef<HTMLDivElement>(null);
  const marco = useRef<HTMLDivElement>(null);
  /** El tablero y la mano: todo lo que recorren las flechas. */
  const mesaRef = useRef<HTMLDivElement>(null);
  /** La franja de la mano, fija al pie de la ventana. */
  const franja = useRef<HTMLDivElement>(null);
  /** El click que sigue a soltar un arrastre no tiene que abrir el menu. */
  const recienSoltada = useRef(false);
  /** La carta o pila del tablero que recibe el Tab; las demas, con flechas. */
  const tabulable = useRef<HTMLElement | null>(null);
  /** La ultima linea del registro ya avisada; `null` antes del primer render. */
  const avisadaHasta = useRef<number | null>(null);

  const yo: Jugador = jugadorDe(mesa, YO) ?? mesa.jugadores[0];
  const rival: Jugador | null = mesa.jugadores.find((j) => j.id !== YO) ?? null;
  const rivalPresente = rival !== null;
  const altoTotal = rival ? ALTO_DUO : ALTO;
  /** Donde empieza la mitad propia: abajo si hay rival. */
  const desde = rival ? ALTO_RIVAL + SEPARACION : 0;
  const quien = (id: string) => nombreJugador?.(id) ?? (id === YO ? "Tú" : "Rival");
  /** Lo que este jugador ve: el Castillo y lo que no le toca, sin carta. */
  const visto = vistaDe(mesa, YO);
  const cartaDe = (uid: string): Card | undefined => {
    const id = visto.fichas[uid]?.cartaId;
    return id ? cartas.get(id) : undefined;
  };
  const nombre = (uid: string) => cartaDe(uid)?.nombre ?? "Carta";
  const texto = (e: Mesa["registro"][number]) =>
    textoDeEntrada(
      e,
      (id) => cartas.get(id)?.nombre ?? "una carta",
      rival ? quien : undefined,
      YO,
    );

  const desdeDonde = useMovimiento(mesa, mesaRef);

  // El turno que te pasa el rival se dice al centro de la mesa, un momento. El
  // que ya era tuyo al entrar, no.
  const [alEntrar] = useState(() => mesa.registro.at(-1)?.n ?? 0);
  const pase = mesa.registro.findLast((e) => e.tipo === "pasarTurno");
  const meToca =
    pase && pase.n > alEntrar && pase.objetivo === YO && pase.por !== YO ? pase.n : null;
  const activo = mesa.jugadores.find((j) => j.id === mesa.turno.activo);

  // La moneda se avisa: el registro, a un costado, no se ve si uno mira la
  // mesa. Lo que ya estaba al entrar, no.
  useEffect(() => {
    const ultima = mesa.registro.at(-1)?.n ?? 0;
    const desde = avisadaHasta.current;
    avisadaHasta.current = ultima;
    // Al empezar de nuevo, el registro vuelve a contar desde 1.
    if (desde === null || ultima <= desde) return;
    for (const e of mesa.registro) {
      if (e.n <= desde) continue;
      if (e.tipo === "sortear") {
        const comienza =
          !rival || !e.objetivo
            ? ""
            : e.objetivo === YO
              ? " Comienzas tú."
              : ` Comienza ${nombreJugador?.(e.objetivo) ?? "el rival"}.`;
        toast(`Moneda: ${e.detalle}.${comienza}`, "info");
      }
    }
  }, [mesa.registro, YO, rival, nombreJugador]);

  // Roving tabindex: el tablero es una sola parada del Tab, la ultima carta
  // enfocada (o la primera); sin `tabIndex` en el JSX, React no lo pisa.
  useEffect(() => {
    const el = mesaRef.current;
    if (!el) return;
    const botones = [...el.querySelectorAll<HTMLElement>("button")];
    const antes = tabulable.current;
    // Una carta que cambia de zona se vuelve a montar: el foco la sigue a su
    // nuevo sitio, si se habia perdido y no hay un menu abierto.
    const movida =
      antes && !antes.isConnected && antes.dataset.uid
        ? el.querySelector<HTMLElement>(
            `button[data-uid="${CSS.escape(antes.dataset.uid)}"]`,
          )
        : null;
    if (movida) {
      tabulable.current = movida;
      if (!menu && document.activeElement === document.body) {
        movida.focus({ preventScroll: true });
      }
    }
    const activo =
      tabulable.current && el.contains(tabulable.current)
        ? tabulable.current
        : botones[0];
    for (const b of botones) b.tabIndex = b === activo ? 0 : -1;
  });

  useEffect(() => () => window.clearTimeout(enEspera.current?.reloj), []);

  function ocultarPrevia() {
    window.clearTimeout(enEspera.current?.reloj);
    enEspera.current = null;
    setPrevia(null);
  }

  /**
   * Apuntar o enfocar una carta la muestra en grande al medio segundo; con la
   * vista ya abierta, la siguiente entra al tiro. Lo que este jugador no ve
   * no llega aqui (`cartaDe`), y un monton boca abajo tampoco se destapa.
   */
  function apuntar(el: Element) {
    const carta = el.closest<HTMLElement>("[data-uid]");
    const uid = carta?.dataset.uid;
    const zona = uid ? ubicar(mesa, uid)?.zona : undefined;
    if (!carta || !uid || zona === "castillo" || zona === "soporte" || !cartaDe(uid)) {
      ocultarPrevia();
      return;
    }
    if (enEspera.current?.uid === uid) return;
    window.clearTimeout(enEspera.current?.reloj);
    const mostrar = () => {
      const todo = mesaRef.current?.parentElement?.getBoundingClientRect();
      if (!todo) return;
      // Sobre el registro, que no tapa la mesa; si la carta esta ahi mismo
      // (en pantallas angostas el registro va abajo), al otro lado.
      const derecha = todo.right - ANCHO_PREVIA;
      const tapa = carta.getBoundingClientRect().right > derecha - 8;
      setPrevia({ uid, left: tapa ? todo.left : derecha });
    };
    enEspera.current = { uid, reloj: window.setTimeout(mostrar, previa ? 0 : 500) };
  }

  /**
   * El centro de una carta en la mesa entera. La franja de la mano flota sobre
   * el tablero al desplazarse: para las flechas cuenta como lo que es, la
   * ultima fila.
   */
  function centroDe(el: HTMLElement): { x: number; y: number } {
    const r = el.getBoundingClientRect();
    const f = franja.current;
    const baja =
      f?.contains(el) && marco.current
        ? marco.current.getBoundingClientRect().bottom - f.getBoundingClientRect().top
        : 0;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 + Math.max(0, baja) };
  }

  /** Las flechas llevan a la carta mas cercana en esa direccion. */
  function moverFoco(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") ocultarPrevia();
    const dir = FLECHAS[e.key];
    const desde = e.target;
    if (!dir || !(desde instanceof HTMLButtonElement) || !mesaRef.current) return;
    const a = centroDe(desde);
    let mejor: HTMLElement | null = null;
    let menor = Infinity;
    for (const b of mesaRef.current.querySelectorAll<HTMLElement>("button")) {
      const c = centroDe(b);
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const avance = dx * dir.x + dy * dir.y;
      if (avance <= 1) continue;
      // Lo desalineado pesa el doble: asi la flecha sigue la fila o la columna.
      const distancia = avance + 2 * Math.abs(dir.x ? dy : dx);
      if (distancia < menor) {
        menor = distancia;
        mejor = b;
      }
    }
    if (!mejor) return;
    e.preventDefault();
    mejor.focus();
  }

  function alEnfocar(e: React.FocusEvent<HTMLDivElement>) {
    if (!(e.target instanceof HTMLButtonElement)) return;
    tabulable.current = e.target;
    for (const b of e.currentTarget.querySelectorAll<HTMLElement>("button")) {
      b.tabIndex = b === e.target ? 0 : -1;
    }
    // Con el teclado, la carta enfocada no queda tapada por la barra ni por la
    // mano. Con el raton no: la pagina se correria al empezar a arrastrar.
    if (!e.target.matches(":focus-visible")) return;
    apuntar(e.target);
    if (franja.current?.contains(e.target)) return;
    const r = e.target.getBoundingClientRect();
    const arriba = (barra.current?.getBoundingClientRect().bottom ?? 0) + 8;
    const abajo = (franja.current?.getBoundingClientRect().top ?? innerHeight) - 8;
    if (r.top < arriba) window.scrollBy({ top: r.top - arriba });
    else if (r.bottom > abajo) window.scrollBy({ top: r.bottom - abajo });
  }

  // La escala sale del ancho del marco y del alto que queda en la ventana.
  useEffect(() => {
    const el = marco.current;
    if (!el) return;
    const raiz = document.documentElement.style;
    const medir = () => {
      const altoDeBarra = barra.current?.offsetHeight ?? 0;
      setAltoBarra(altoDeBarra);
      // Los avisos salen bajo la barra y sobre el registro: arriba tapaban el
      // marcador y «Partida».
      raiz.setProperty("--aviso-top", `${BAJO_NAVBAR + altoDeBarra + 12}px`);
      const registro = mesaRef.current?.nextElementSibling?.getBoundingClientRect();
      if (registro && registro.left > el.getBoundingClientRect().right) {
        raiz.setProperty("--aviso-left", `${registro.left}px`);
        raiz.setProperty("--aviso-ancho", `${registro.width}px`);
      } else {
        raiz.removeProperty("--aviso-left");
        raiz.removeProperty("--aviso-ancho");
      }
      const arriba = el.getBoundingClientRect().top + window.scrollY;
      const alto = window.innerHeight - arriba - 24;
      const ancho = Math.min(el.clientWidth / ANCHO, 1.25);
      // Sola, la mesa cabe entera en la ventana, con su mano. Con rival es
      // casi el doble de alta: llena el ancho y se recorre con el scroll, para
      // que las cartas no queden diminutas; la mano y la barra no se mueven.
      const cabe = alto / (altoTotal + ALTO_ZONA);
      setEscala(Math.max(0.3, rivalPresente ? ancho : Math.min(ancho, cabe)));
    };
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    if (barra.current) observador.observe(barra.current);
    window.addEventListener("resize", medir);
    return () => {
      observador.disconnect();
      window.removeEventListener("resize", medir);
      for (const p of ["top", "left", "ancho"]) raiz.removeProperty(`--aviso-${p}`);
    };
  }, [altoTotal, rivalPresente]);

  /**
   * Las acciones de una carta: lo mismo que el arrastre, y algo mas. `x` e
   * `y` son donde se abre: los menus que la reemplazan se abren ahi mismo
   * (leer `menu` aqui daba el estado anterior a abrirlo).
   */
  function itemsDeCarta(uid: string, x: number, y: number): ItemMenu[] {
    const f = mesa.fichas[uid];
    const items: ItemMenu[] = [
      {
        etiqueta: "Ver carta",
        icono: Eye,
        accion: () => setVista(cartaDe(uid) ?? null),
        deshabilitado: !cartaDe(uid),
      },
      {
        etiqueta: f.bocaAbajo ? "Poner boca arriba" : "Poner boca abajo",
        icono: FlipVertical2,
        accion: () => hacer({ tipo: "voltear", uid }),
      },
      {
        etiqueta: "Marcas…",
        icono: Tags,
        accion: () => setMarcasDe(uid),
      },
    ];
    if (f.portadaPor || f.debajoDe) {
      const raiz = ubicar(mesa, anfitriona(mesa, uid));
      if (raiz) {
        items.push({
          etiqueta: "Soltar",
          icono: Unlink,
          accion: () =>
            hacer({ tipo: "mover", uid, jugador: raiz.jugador.id, zona: raiz.zona }),
        });
      }
    }
    // Las tres zonas de siempre, a la vista. Todas van en un menu aparte, que
    // reemplaza a este en su sitio: juntas eran ~15 filas y no cabian.
    items.push({ separador: "Mover" });
    const zona = ubicar(mesa, anfitriona(mesa, uid))?.zona ?? "mano";
    for (const destino of RAPIDOS[zona]) items.push(irA(uid, destino));
    items.push({
      etiqueta: "Mandar a…",
      icono: MoveRight,
      accion: () =>
        setMenu({
          x,
          y,
          titulo: `Mandar ${nombre(uid)} a`,
          items: [
            {
              etiqueta: "‹ Volver",
              accion: () => abrirMenuCarta(uid, x, y),
              mantiene: true,
            },
            ...destinosDe(uid),
          ],
        }),
      mantiene: true,
    });
    const colgadas = dependientes(mesa, uid);
    if (colgadas.length > 0) {
      items.push({ separador: "Anexadas y debajo" });
      for (const d of colgadas) {
        items.push({
          etiqueta: `${nombre(d.uid)}…`,
          icono: Layers,
          accion: () => abrirMenuCarta(d.uid, x, y),
          mantiene: true,
        });
      }
    }
    return items;
  }

  /** Mandar una carta a una zona de su lado; fuera del juego va con su dueno. */
  function irA(uid: string, zona: Zona): ItemMenu {
    return {
      etiqueta: NOMBRE_ZONA[zona],
      icono: ICONO_ZONA[zona],
      accion: () =>
        hacer({ tipo: "mover", uid, jugador: mesa.fichas[uid].controlador, zona }),
    };
  }

  /** Las zonas a las que se puede mandar una carta, menos la suya. */
  function destinosDe(uid: string): ItemMenu[] {
    const donde = ubicar(mesa, uid);
    const lado = mesa.fichas[uid].controlador;
    const items: ItemMenu[] = [];
    for (const zona of DESTINOS) {
      if (zona === donde?.zona) continue;
      if (zona === "castillo") {
        items.push(
          {
            etiqueta: "Arriba del Castillo",
            icono: ICONO_ZONA.castillo,
            accion: () => hacer({ tipo: "mover", uid, jugador: lado, zona, posicion: 0 }),
          },
          {
            etiqueta: "Debajo del Castillo",
            icono: ICONO_ZONA.castillo,
            accion: () =>
              hacer({ tipo: "mover", uid, jugador: lado, zona, posicion: Infinity }),
          },
        );
      } else {
        items.push(irA(uid, zona));
      }
    }
    return items;
  }

  function abrirMenuCarta(uid: string, x: number, y: number) {
    ocultarPrevia();
    setMenu({ x, y, titulo: nombre(uid), items: itemsDeCarta(uid, x, y) });
  }

  function abrirMenuCastillo(x: number, y: number) {
    const vacio = yo.zonas.castillo.length === 0;
    setMenu({
      x,
      y,
      titulo: `Castillo (${yo.zonas.castillo.length})`,
      items: [
        {
          etiqueta: "Robar una",
          icono: Hand,
          accion: () => hacer({ tipo: "robar", jugador: YO }),
          deshabilitado: vacio,
        },
        {
          etiqueta: "Botar…",
          icono: ArrowDown,
          accion: () => setPedido({ tipo: "botar", jugador: YO }),
          deshabilitado: vacio,
        },
        {
          etiqueta: "Mirar…",
          icono: Eye,
          accion: () => setPedido({ tipo: "mirar", jugador: YO }),
          deshabilitado: vacio,
        },
        {
          etiqueta: "Mostrar…",
          icono: Users,
          accion: () => setPedido({ tipo: "mostrar", jugador: YO }),
          deshabilitado: vacio,
        },
        {
          etiqueta: "Buscar",
          icono: Search,
          accion: () => buscarEn("castillo", false),
        },
        {
          etiqueta: "Buscar y mostrar",
          icono: Search,
          accion: () => buscarEn("castillo", true),
        },
        {
          etiqueta: "Barajar",
          icono: Shuffle,
          accion: () => hacer({ tipo: "barajar", jugador: YO }),
          deshabilitado: vacio,
        },
      ],
    });
  }

  /**
   * El Castillo del rival: lo que un efecto te deja hacerle. Lo hace su
   * navegador, al instante (GAME.md §2).
   */
  function abrirMenuCastilloRival(j: Jugador, x: number, y: number) {
    const vacio = j.zonas.castillo.length === 0;
    setMenu({
      x,
      y,
      titulo: `Castillo de ${quien(j.id)} (${j.zonas.castillo.length})`,
      items: [
        {
          etiqueta: "Botar…",
          icono: ArrowDown,
          accion: () => setPedido({ tipo: "botar", jugador: j.id }),
          deshabilitado: vacio,
        },
        {
          etiqueta: "Mirar…",
          icono: Eye,
          accion: () => setPedido({ tipo: "mirar", jugador: j.id }),
          deshabilitado: vacio,
        },
        {
          etiqueta: "Mostrar…",
          icono: Users,
          accion: () => setPedido({ tipo: "mostrar", jugador: j.id }),
          deshabilitado: vacio,
        },
      ],
    });
  }

  function buscarEn(zona: ZonaBuscable, mostrar: boolean) {
    setRevisando(null);
    setBarajando(null);
    hacer({ tipo: "abrirBusqueda", zona, mostrar });
  }

  function empezarArrastre(e: ReactPointerEvent<HTMLElement>, uid: string) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setArrastre({
      uid,
      pointerId: e.pointerId,
      inicioX: e.clientX,
      inicioY: e.clientY,
      x: null,
      y: null,
      sobre: null,
    });
  }

  function moverArrastre(e: ReactPointerEvent<HTMLElement>) {
    if (!arrastre || e.pointerId !== arrastre.pointerId) return;
    const lejos =
      arrastre.x !== null ||
      Math.hypot(e.clientX - arrastre.inicioX, e.clientY - arrastre.inicioY) > 5;
    if (!lejos) return;
    const bajo = zonaBajo(e.clientX, e.clientY);
    setArrastre({
      ...arrastre,
      x: e.clientX,
      y: e.clientY,
      sobre: bajo && `${bajo.dataset.jugador}:${bajo.dataset.zona}`,
    });
  }

  function terminarArrastre(e: ReactPointerEvent<HTMLElement>) {
    if (!arrastre || e.pointerId !== arrastre.pointerId) return;
    const { uid, x } = arrastre;
    setArrastre(null);
    if (x === null) return;
    // El click que sigue al pointerup llega en la misma tarea, si llega: la
    // carta suele cambiar de zona y desmontarse, y entonces no hay click.
    recienSoltada.current = true;
    setTimeout(() => (recienSoltada.current = false), 0);
    desdeDonde(
      uid,
      e.clientX - (CARTA_W * escala) / 2,
      e.clientY - (CARTA_H * escala) / 2,
    );
    soltar(uid, e.clientX, e.clientY);
  }

  /** Donde cae una carta: sobre otra en juego, o en una zona. */
  function soltar(uid: string, clientX: number, clientY: number) {
    const destino = zonaBajo(clientX, clientY);
    if (!destino) return;
    // Solo las cartas de la zona que se ve: bajo la mano puede haber otras.
    const sobreCarta = document
      .elementsFromPoint(clientX, clientY)
      .flatMap((el) =>
        el instanceof HTMLElement && destino.contains(el) ? [el.dataset.uid] : [],
      )
      .find((otro) => otro && otro !== uid);
    if (sobreCarta) {
      const raiz = anfitriona(mesa, sobreCarta);
      const donde = ubicar(mesa, raiz);
      if (donde && enJuego(donde.zona) && anfitriona(mesa, raiz) !== uid) {
        const posicion = indiceEnFila(donde.jugador, donde.zona, clientX, uid);
        setMenu({
          x: clientX,
          y: clientY,
          titulo: `Sobre ${nombre(sobreCarta)}`,
          items: [
            {
              etiqueta: "Portar (anexar)",
              accion: () => hacer({ tipo: "portar", uid, portador: sobreCarta }),
            },
            {
              etiqueta: "Poner debajo",
              accion: () => hacer({ tipo: "ponerDebajo", uid, encima: sobreCarta }),
            },
            {
              etiqueta: "Dejar al lado",
              accion: () =>
                hacer({
                  tipo: "mover",
                  uid,
                  jugador: donde.jugador.id,
                  zona: donde.zona,
                  posicion,
                }),
            },
          ],
        });
        return;
      }
    }

    const zona = ZONAS.find((z) => z === destino.dataset.zona);
    const j = jugadorDe(mesa, destino.dataset.jugador ?? "");
    if (!zona || !j) return;
    hacer({
      tipo: "mover",
      uid,
      jugador: j.id,
      zona,
      posicion:
        CAJAS[zona].forma === "fila" ? indiceEnFila(j, zona, clientX, uid) : undefined,
    });
  }

  /** En que lugar de una fila cae la carta: cuantas quedan a su izquierda. */
  function indiceEnFila(j: Jugador, zona: Zona, clientX: number, sin: string): number {
    const lista = j.zonas[zona].filter((u) => u !== sin);
    let i = 0;
    for (const u of lista) {
      const el = mesaRef.current?.querySelector<HTMLElement>(`[data-fila="${u}"]`);
      const r = el?.getBoundingClientRect();
      if (r && r.left + r.width / 2 < clientX) i++;
    }
    return i;
  }

  /**
   * R, T y M: robar, pasar el turno y la moneda. Solo con el foco dentro de la
   * mesa (WCAG 2.1.4) y nunca al escribir, en un menu o en una ventana.
   */
  function atajos(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!(e.target instanceof Element)) return;
    if (e.target.closest("dialog, [role=menu], input, textarea, select")) return;
    const tecla = e.key.toLowerCase();
    if (tecla === "r" && yo.zonas.castillo.length > 0) {
      hacer({ tipo: "robar", jugador: YO });
    } else if (tecla === "t" && (!rival || mesa.turno.activo === YO)) {
      hacer({ tipo: "pasarTurno" });
    } else if (tecla === "m") {
      hacer({ tipo: "sortear" });
    } else return;
    e.preventDefault();
  }

  function alPulsarCarta(e: React.MouseEvent<HTMLElement>, uid: string) {
    if (recienSoltada.current) {
      recienSoltada.current = false;
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    abrirMenuCarta(uid, e.clientX || r.left + r.width / 2, e.clientY || r.top + 20);
  }

  function alMenuContextual(e: React.MouseEvent<HTMLElement>, uid: string) {
    e.preventDefault();
    abrirMenuCarta(uid, e.clientX, e.clientY);
  }

  // Lo que sigue son funciones de render y no componentes: un componente
  // declarado aqui dentro seria otro en cada render, y React desmontaria la
  // carta en pleno arrastre (y con ella la captura del puntero).

  /** Una carta en la mesa: su cara o su dorso, con lo que lleva colgado. */
  function fichaEnMesa(uid: string, izquierda: number, arriba: number, girada: boolean) {
    const f = mesa.fichas[uid];
    const card = cartaDe(uid);
    const colgadas = dependientes(mesa, uid).slice(0, 3);
    const arrastrada = arrastre?.uid === uid && arrastre.x !== null;
    const impresa = card?.fuerza ?? null;
    const cambio = f.fuerza > 0 ? `+${f.fuerza}` : String(f.fuerza);
    // Las pastillas van con icono: el nombre entero va en el nombre de la
    // carta y en su title, porque ellas no reciben el puntero.
    const leyenda = [
      ...CONTADORES.flatMap((c) => {
        const n = f.contadores[c];
        return n ? [`${NOMBRE_CONTADOR[c]} ${n}`] : [];
      }),
      ...(f.fuerza !== 0
        ? [
            impresa === null
              ? `Fuerza ${cambio}`
              : `Fuerza ${impresa + f.fuerza} (${cambio})`,
          ]
        : []),
    ].join(" · ");
    return (
      <div
        key={uid}
        // `isolate`: lo anexado va detras de la carta pero delante de la zona.
        className={cn("absolute isolate", arrastrada && "opacity-30")}
        style={{ left: izquierda, top: arriba, width: CARTA_W, height: CARTA_H }}
      >
        {colgadas.map((d, i) => (
          <div
            key={d.uid}
            data-uid={d.uid}
            aria-hidden="true"
            className="border-line rounded-mini absolute overflow-hidden border"
            style={{
              // Asoma la franja con su nombre: a la izquierda, o a la derecha
              // si la carta va girada.
              left: ASOMA * (i + 1) * (girada ? 1 : -1),
              top: 0,
              width: CARTA_W,
              height: CARTA_H,
              zIndex: -1 - i,
            }}
          >
            <span className={cn("block size-full", girada && "rotate-180")}>
              <CaraOdorso card={cartaDe(d.uid)} bocaAbajo={d.bocaAbajo} />
            </span>
          </div>
        ))}
        <button
          type="button"
          data-uid={uid}
          data-fila={uid}
          aria-label={`${f.bocaAbajo ? "Carta boca abajo" : (card?.nombre ?? "Carta")}${
            colgadas.length
              ? `, con ${colgadas.length} anexada${colgadas.length > 1 ? "s" : ""}`
              : ""
          }${leyenda ? `. ${leyenda}` : ""}`}
          title={leyenda || undefined}
          aria-haspopup="menu"
          onPointerDown={(e) => empezarArrastre(e, uid)}
          onPointerMove={moverArrastre}
          onPointerUp={terminarArrastre}
          onPointerCancel={() => setArrastre(null)}
          onClick={(e) => alPulsarCarta(e, uid)}
          onContextMenu={(e) => alMenuContextual(e, uid)}
          // El contorno de la casa: anillo y alza de 4 px, como en el catalogo.
          className={cn(
            "border-line focus-visible:outline-brand-500 relative block size-full cursor-grab touch-none overflow-hidden border active:cursor-grabbing",
            CONTORNO_CARTA,
            "rounded-mini",
          )}
        >
          <span className={cn("block size-full", girada && "rotate-180")}>
            <CaraOdorso card={card} bocaAbajo={f.bocaAbajo} />
          </span>
        </button>
        {leyenda && (
          <div
            // El tamano deshace la escala de la mesa, como el de los rotulos.
            className="pointer-events-none absolute right-1 bottom-1 left-1 flex flex-wrap justify-end gap-1"
            style={{ fontSize: Math.min(20, 11 / escala) }}
          >
            {f.fuerza !== 0 && (
              <span className={cn(CONTADOR, "h-auto gap-1 text-[1em] leading-[1.6]")}>
                {impresa !== null && <span>{impresa + f.fuerza}</span>}
                <span className={cn(impresa !== null && "font-normal")}>{cambio}</span>
              </span>
            )}
            {CONTADORES.map((c) => {
              const n = f.contadores[c];
              const Icono = ICONO_CONTADOR[c];
              return n ? (
                <span
                  key={c}
                  className={cn(
                    PASTILLA,
                    "bg-panel text-ink border-line gap-0.5 border px-1.5 py-0 text-[1em] leading-[1.6] tabular-nums",
                  )}
                >
                  <Icono size="1em" aria-hidden="true" />
                  {n}
                </span>
              ) : null;
            })}
          </div>
        )}
      </div>
    );
  }

  function zonaEnMesa(zona: Zona, j: Jugador, girada: boolean) {
    const base = girada ? cajaRival(zona) : CAJAS[zona];
    const caja = girada || zona === "mano" ? base : { ...base, y: base.y + desde };
    const lista = j.zonas[zona];
    const propia = j.id === YO;
    const rotulo = propia ? NOMBRE_ZONA[zona] : `${NOMBRE_ZONA[zona]} de ${quien(j.id)}`;
    const centro = (caja.w - 2 - CARTA_W) / 2;
    const color = COLOR_JUGADOR[Math.min(mesa.jugadores.indexOf(j), 1)];
    const esLinea = zona === "ataque" || zona === "defensa" || zona === "apoyo";
    // Con rival, cada mano lleva al borde de quien es, y las cartas le dejan sitio.
    const placa = rival !== null && zona === "mano";
    const margen = placa ? ANCHO_PLACA : AIRE;
    const Icono = ICONO_ZONA[zona];
    const manoRival = girada && zona === "mano";
    // Se mide por dentro del borde de 1, como el `left` de lo que va adentro.
    const asoma = lista.map((u) =>
      manoRival ? 0 : ASOMA * Math.min(3, dependientes(mesa, u).length),
    );
    const izquierdas = filaCentrada(
      asoma,
      caja.w - 2 - 2 * margen,
      manoRival ? 36 : CARTA_W,
      manoRival ? 4 : 8,
    ).map((x, i) => margen + x + (girada ? 0 : asoma[i]));
    return (
      <section
        key={`${j.id}-${zona}`}
        aria-label={`${rotulo}, ${lista.length} ${lista.length === 1 ? "carta" : "cartas"}`}
        data-zona={zona}
        data-jugador={j.id}
        className={cn(
          "border-line rounded-card absolute border",
          pesoDe(zona),
          arrastre?.x != null && "border-line border-dashed",
          // Donde caeria la carta: el anillo de la marca, el mismo del foco.
          arrastre?.sobre === `${j.id}:${zona}` &&
            "outline-brand-500 outline-2 outline-offset-2",
        )}
        style={{ left: caja.x, top: caja.y, width: caja.w, height: caja.h }}
      >
        {/* El filete del jugador, al borde de fuera de sus Lineas. */}
        {rival && esLinea && (
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-y-3 w-1 rounded-full",
              girada ? "left-0" : "right-0",
              color.punto,
              // La mitad de quien juega se enciende; la otra queda atras.
              "transition-opacity duration-200",
              activo !== j && "opacity-30",
            )}
          />
        )}
        {placa && (
          <div
            className="pointer-events-none absolute inset-y-0 left-4 flex items-center gap-4"
            style={{ width: ANCHO_PLACA - 24 }}
          >
            <span
              className={cn(
                "shrink-0 rounded-full outline-offset-3 outline-transparent transition-[outline-color] duration-200",
                color.texto,
                activo === j && "outline-3 outline-current",
              )}
            >
              <Avatar ruta={fotoJugador?.(j.id) ?? null} lado={48} />
            </span>
            <span
              className="flex min-w-0 flex-col leading-tight"
              style={{ fontSize: Math.min(22, 13 / escala) }}
            >
              <span className={cn("truncate font-semibold", color.texto)}>
                {quien(j.id)}
              </span>
              {activo === j && <span className="text-muted text-[0.85em]">En turno</span>}
            </span>
          </div>
        )}
        <p
          // El tamano deshace la escala de la mesa: 11 px de verdad en la
          // pantalla. De quien es lo dicen el color y la placa, no el rotulo.
          className={cn(
            ROTULO,
            "pointer-events-none absolute top-2 left-1/2 z-10 -translate-x-1/2 rounded px-1.5 font-semibold tracking-[0.06em] whitespace-nowrap",
          )}
          style={{ fontSize: Math.min(20, 11 / escala), lineHeight: `${ROTULO_ZONA}px` }}
        >
          {NOMBRE_ZONA[zona]}
          <span className={cn("ml-2 tabular-nums", lista.length > 0 && "text-ink")}>
            {lista.length}
          </span>
        </p>

        {lista.length === 0 && (
          <Icono
            aria-hidden="true"
            size={manoRival ? 32 : 44}
            strokeWidth={1.5}
            className="text-muted absolute left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-30"
            style={{ top: (ALTO_ROTULO + caja.h - AIRE) / 2 }}
          />
        )}

        {/* La mano del rival: solo los dorsos, y cuantas son. */}
        {manoRival
          ? lista.map((uid, i) => (
              <div
                key={uid}
                aria-hidden="true"
                className="border-line rounded-mini absolute overflow-hidden border"
                style={{
                  left: izquierdas[i],
                  top: ALTO_ROTULO,
                  width: 36,
                  height: 51,
                }}
              >
                <CaraOdorso card={undefined} bocaAbajo />
              </div>
            ))
          : caja.forma === "fila" &&
            lista.map((uid, i) => fichaEnMesa(uid, izquierdas[i], ALTO_ROTULO, girada))}

        {caja.forma === "pila" && pila(zona, centro, j, girada)}
      </section>
    );
  }

  function pila(zona: Zona, izquierda: number, j: Jugador, girada: boolean) {
    const lista = j.zonas[zona];
    const propia = j.id === YO;
    const arriba = ALTO_ROTULO;
    const hueco = { left: izquierda, top: arriba, width: CARTA_W, height: CARTA_H };
    if (lista.length === 0) {
      return (
        <div
          aria-hidden="true"
          className="border-line rounded-mini absolute border border-dashed"
          style={hueco}
        />
      );
    }
    const tope = mesa.fichas[zona === "castillo" ? lista[0] : lista[lista.length - 1]];
    const oculta = zona === "castillo" || zona === "soporte";
    const cara = (
      <span className={cn("block size-full", girada && "rotate-180")}>
        <CaraOdorso card={cartaDe(tope.uid)} bocaAbajo={oculta || tope.bocaAbajo} />
      </span>
    );
    const grosor = lista.length > 1 ? "3px 3px 0 var(--color-line)" : undefined;
    // El Soporte del rival es suyo: se ve el monton y nada mas.
    if (!propia && zona === "soporte") {
      return (
        <div
          aria-hidden="true"
          className="border-line rounded-mini absolute overflow-hidden border"
          style={{ ...hueco, boxShadow: grosor }}
        >
          {cara}
        </div>
      );
    }
    const n = `${lista.length} ${lista.length === 1 ? "carta" : "cartas"}`;
    const etiqueta =
      zona === "castillo"
        ? propia
          ? `Castillo, ${n}: robar, botar, mirar, buscar o barajar`
          : `Castillo de ${quien(j.id)}, ${n}: botar, mirar o mostrar`
        : `Ver ${propia ? NOMBRE_ZONA[zona] : `${NOMBRE_ZONA[zona]} de ${quien(j.id)}`}, ${n}`;
    return (
      <button
        type="button"
        data-uid={zona === "castillo" ? undefined : tope.uid}
        aria-label={etiqueta}
        aria-haspopup={zona === "castillo" ? "menu" : "dialog"}
        onPointerDown={(e) => empezarArrastre(e, tope.uid)}
        onPointerMove={moverArrastre}
        onPointerUp={terminarArrastre}
        onPointerCancel={() => setArrastre(null)}
        onClick={(e) => {
          if (recienSoltada.current) {
            recienSoltada.current = false;
            return;
          }
          const r = e.currentTarget.getBoundingClientRect();
          const x = e.clientX || r.left + r.width / 2;
          const y = e.clientY || r.top + 20;
          if (zona === "castillo") {
            if (propia) abrirMenuCastillo(x, y);
            else abrirMenuCastilloRival(j, x, y);
          } else if (
            zona === "cementerio" ||
            zona === "destierro" ||
            zona === "soporte"
          ) {
            setRevisando({ zona, jugador: j.id });
          }
        }}
        className={cn(
          "border-line focus-visible:outline-brand-500 absolute cursor-grab touch-none overflow-hidden border",
          CONTORNO_CARTA,
          "rounded-mini",
          arrastre?.uid === tope.uid && arrastre.x !== null && "opacity-30",
        )}
        // El grosor del monton se insinua con sombras apiladas.
        style={{ ...hueco, boxShadow: grosor }}
      >
        {cara}
      </button>
    );
  }

  const cartaPrevia = previa && !menu && !arrastre ? cartaDe(previa.uid) : undefined;
  const fantasma =
    arrastre && arrastre.x !== null && arrastre.y !== null ? arrastre : null;
  const revisada = revisando ? jugadorDe(mesa, revisando.jugador) : undefined;
  const listaRevisada = revisando && revisada ? revisada.zonas[revisando.zona] : [];
  const revisoLoMio = revisando?.jugador === YO;
  // Lo que esta mirando o buscando este jugador: solo quien lo abrio lo maneja.
  const revelado = mesa.revelado?.por === YO ? mesa.revelado : null;
  const fichaMarcas = marcasDe ? mesa.fichas[marcasDe] : null;
  const alertas = avisos(mesa, YO);
  // Lo que el rival esta haciendo con cartas que no se mueven: mostrarlas a
  // los dos, mirar tu Castillo o buscar en el suyo.
  const delRival = mesa.revelado && mesa.revelado.por !== YO ? mesa.revelado : null;
  const objetivoPedido = pedido ? jugadorDe(mesa, pedido.jugador) : undefined;

  return (
    // Con `tabIndex` -1, un clic en cualquier parte de la mesa deja el foco
    // adentro, que es donde valen los atajos.
    <div
      tabIndex={-1}
      onKeyDown={atajos}
      className="-mt-6 flex flex-col gap-3 outline-none"
    >
      {/* La barra de la partida queda fija bajo la navbar: con rival la mesa se
          recorre con el scroll, y el turno, las acciones y lo que hace el rival
          tienen que seguir a la vista. */}
      <div
        ref={barra}
        className="bg-bg border-line sticky top-17 z-20 -mx-4 flex flex-col gap-2 border-b px-4 py-2.5 sm:-mx-6 sm:px-6"
      >
        {cabecera}
        {/* Una sola fila: el turno y «Pasar turno» primero, y despues las demas
          acciones. Las fases se conversan, no se marcan. */}
        <div className="flex flex-wrap items-center gap-2">
          <MarcadorTurno
            turno={mesa.turno}
            onPasar={() => hacer({ tipo: "pasarTurno" })}
            de={
              rival && activo
                ? {
                    nombre: quien(activo.id),
                    mio: activo.id === YO,
                    color:
                      COLOR_JUGADOR[Math.min(mesa.jugadores.indexOf(activo), 1)].texto,
                  }
                : undefined
            }
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => hacer({ tipo: "robar", jugador: YO })}
              disabled={yo.zonas.castillo.length === 0}
              aria-keyshortcuts="R"
              title="Atajo: R"
              className={BOTON_SECUNDARIO_COMPACTO}
            >
              <Hand size={14} aria-hidden="true" />
              Robar una
            </button>
            <button
              type="button"
              onClick={() => hacer({ tipo: "barajar", jugador: YO })}
              disabled={yo.zonas.castillo.length === 0}
              className={BOTON_SECUNDARIO_COMPACTO}
            >
              <Shuffle size={14} aria-hidden="true" />
              Barajar
            </button>
            <button
              type="button"
              onClick={() => hacer({ tipo: "mulligan", jugador: YO })}
              disabled={yo.zonas.mano.length === 0}
              className={BOTON_SECUNDARIO_COMPACTO}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Mulligan
            </button>
            <button
              type="button"
              onClick={() => hacer({ tipo: "agrupar", jugador: YO })}
              className={BOTON_SECUNDARIO_COMPACTO}
            >
              <Layers size={14} aria-hidden="true" />
              Agrupar
            </button>
            <button
              type="button"
              onClick={() => hacer({ tipo: "limpiarTemporales" })}
              className={BOTON_SECUNDARIO_COMPACTO}
            >
              <Eraser size={14} aria-hidden="true" />
              Limpiar Fuerza
            </button>
            <button
              type="button"
              onClick={() => hacer({ tipo: "sortear" })}
              aria-keyshortcuts="M"
              title="Atajo: M"
              className={BOTON_SECUNDARIO_COMPACTO}
            >
              <Coins data-moneda size={14} aria-hidden="true" />
              Lanzar moneda
            </button>
          </div>
        </div>

        {delRival && (
          <div role="status" className={cn(AVISO_EN_LINEA, "items-center")}>
            <Eye size={16} aria-hidden="true" className="text-accent" />
            {delRival.para === "todos" ? (
              <>
                <span>
                  {quien(delRival.por)} muestra{" "}
                  {delRival.uids.length === 1
                    ? "una carta"
                    : `${delRival.uids.length} cartas`}
                  :
                </span>
                <ul className="flex flex-wrap gap-1.5">
                  {delRival.uids.map((uid) => (
                    <li
                      key={uid}
                      className="border-line rounded-mini w-14 overflow-hidden border"
                    >
                      <span className="sr-only">{nombre(uid)}</span>
                      <CaraOdorso card={cartaDe(uid)} bocaAbajo={false} />
                    </li>
                  ))}
                </ul>
              </>
            ) : delRival.modo === "buscar" ? (
              <span>
                {quien(delRival.por)} está buscando en su {NOMBRE_ZONA[delRival.zona]}.
              </span>
            ) : (
              <span>
                {quien(delRival.por)} está mirando{" "}
                {delRival.uids.length === 1
                  ? "la de arriba"
                  : `las ${delRival.uids.length} de arriba`}{" "}
                de tu Castillo.
              </span>
            )}
          </div>
        )}
        {aviso}
      </div>

      {alertas.length > 0 && (
        <div
          role="alert"
          className={cn(AVISO_EN_LINEA, "border-warning/60 bg-warning-soft text-ink")}
        >
          <TriangleAlert size={16} aria-hidden="true" className="text-warning mt-0.5" />
          <ul className="flex flex-col gap-1">
            {alertas.map((a) => (
              <li key={a.tipo}>
                {a.tipo === "castillo-vacio"
                  ? "Castillo vacío: quien se queda sin cartas en el Castillo pierde el juego."
                  : `Mano de ${a.cartas} cartas: el máximo es ${MANO_MAXIMA}. Descarta las que sobren al Cementerio.`}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_17rem] xl:items-start">
        <div
          ref={mesaRef}
          role="group"
          aria-label="Mesa: las flechas pasan de una carta a otra"
          onKeyDown={moverFoco}
          onFocus={alEnfocar}
          onBlur={ocultarPrevia}
          onPointerDownCapture={ocultarPrevia}
          onPointerOver={(e) => {
            if (e.pointerType === "mouse" && !arrastre && e.target instanceof Element) {
              apuntar(e.target);
            }
          }}
          onPointerLeave={ocultarPrevia}
          className="min-w-0"
        >
          <div ref={marco} style={{ height: altoTotal * escala }}>
            <div
              data-lienzo
              className="bg-forge border-line rounded-panel relative origin-top-left border"
              style={{ width: ANCHO, height: altoTotal, transform: `scale(${escala})` }}
            >
              {rival && ZONAS.map((z) => zonaEnMesa(z, rival, true))}
              {/* El centro de la mesa, entre las dos Lineas de Ataque. */}
              {rival && (
                <span
                  aria-hidden="true"
                  className="bg-brand-500 absolute inset-x-4 h-0.5 rounded-full"
                  style={{ top: ALTO_RIVAL + (SEPARACION + 16) / 2 - 1 }}
                />
              )}
              {ZONAS.map((z) => z !== "mano" && zonaEnMesa(z, yo, false))}
            </div>
          </div>
          {/* La mano propia, siempre a la vista al pie de la ventana. */}
          <div ref={franja} className="bg-bg sticky bottom-0 z-10 py-2">
            <div style={{ height: ALTO_ZONA * escala }}>
              <div
                data-lienzo
                className="relative origin-top-left"
                style={{
                  width: ANCHO,
                  height: ALTO_ZONA,
                  transform: `scale(${escala})`,
                }}
              >
                {zonaEnMesa("mano", yo, false)}
              </div>
            </div>
          </div>
        </div>
        {/* Alto fijo: el registro scrollea por dentro y no crece con la
            partida. Al costado, acompana el scroll bajo la barra. */}
        <RegistroMesa
          registro={mesa.registro}
          texto={texto}
          nombreDe={(id) => cartas.get(id)?.nombre}
          onCarta={(id) => setVista(cartas.get(id) ?? null)}
          turno={mesa.turno.numero}
          jugadores={mesa.jugadores.map((j) => ({ id: j.id, nombre: quien(j.id) }))}
          style={{ top: BAJO_NAVBAR + altoBarra + 12 }}
          className="h-80 xl:sticky xl:h-[30rem] xl:max-h-[calc(100dvh-16rem)]"
        />
      </div>

      {/* La region existe siempre: solo asi se anuncia lo que entra en ella. */}
      <div
        role="status"
        data-turno
        className="pointer-events-none fixed inset-x-0 top-[42%] z-30 flex justify-center"
      >
        {meToca !== null && (
          <p
            key={meToca}
            className="tu-turno bg-panel border-brand-500 text-ink shadow-panel rounded-card border-2 px-8 py-4 text-2xl font-bold"
          >
            Tu turno
          </p>
        )}
      </div>

      {previa && cartaPrevia && (
        <VistaPrevia
          card={cartaPrevia}
          formato={formato}
          left={previa.left}
          top={BAJO_NAVBAR + altoBarra + 12}
        />
      )}

      {/* Fuera del tablero, que esta escalado: va en pixeles de la ventana, por
          encima de la barra y de la mano. */}
      {fantasma && (
        <div
          aria-hidden="true"
          className="border-brand-500 rounded-mini shadow-carta pointer-events-none fixed z-50 overflow-hidden border-2"
          style={{
            left: (fantasma.x ?? 0) - (CARTA_W * escala) / 2,
            top: (fantasma.y ?? 0) - (CARTA_H * escala) / 2,
            width: CARTA_W * escala,
            height: CARTA_H * escala,
          }}
        >
          <CaraOdorso
            card={cartaDe(fantasma.uid)}
            bocaAbajo={
              mesa.fichas[fantasma.uid].bocaAbajo ||
              ubicar(mesa, fantasma.uid)?.zona === "castillo"
            }
          />
        </div>
      )}

      {revisando && (
        <VentanaMesa
          titulo={`${revisoLoMio ? NOMBRE_ZONA[revisando.zona] : `${NOMBRE_ZONA[revisando.zona]} de ${quien(revisando.jugador)}`} (${listaRevisada.length})`}
          onCerrar={() => {
            setRevisando(null);
            setBarajando(null);
            setMenu(null);
          }}
        >
          {revisoLoMio && revisando.zona !== "destierro" && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  revisando.zona !== "destierro" && buscarEn(revisando.zona, false)
                }
                className={BOTON_SECUNDARIO_COMPACTO}
              >
                Buscar
              </button>
              <button
                type="button"
                onClick={() =>
                  revisando.zona !== "destierro" && buscarEn(revisando.zona, true)
                }
                className={BOTON_SECUNDARIO_COMPACTO}
              >
                Buscar y mostrar
              </button>
              {revisando.zona === "cementerio" &&
                (barajando === null ? (
                  <button
                    type="button"
                    onClick={() => setBarajando([])}
                    disabled={listaRevisada.length === 0}
                    className={BOTON_SECUNDARIO_COMPACTO}
                  >
                    <Shuffle size={14} aria-hidden="true" />
                    Elegir para barajar en el Castillo
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        hacer({
                          tipo: "barajarDesdeCementerio",
                          jugador: YO,
                          uids: barajando,
                        });
                        setBarajando(null);
                      }}
                      disabled={barajando.length === 0}
                      className={BOTON_PRIMARIO_COMPACTO}
                    >
                      <Shuffle size={14} aria-hidden="true" />
                      Barajar {barajando.length} en el Castillo
                    </button>
                    <button
                      type="button"
                      onClick={() => setBarajando(null)}
                      className={BOTON_SECUNDARIO_COMPACTO}
                    >
                      Cancelar
                    </button>
                  </>
                ))}
            </div>
          )}
          {listaRevisada.length === 0 ? (
            <p className="text-muted mt-4 text-[14px]">No hay cartas.</p>
          ) : (
            <ul className="mt-4 grid max-h-[60vh] grid-cols-6 gap-2 overflow-y-auto p-1">
              {listaRevisada.map((uid) => {
                const card = cartaDe(uid);
                const elegida = barajando?.includes(uid) ?? false;
                return (
                  <li key={uid}>
                    <button
                      type="button"
                      aria-haspopup={barajando === null ? "menu" : undefined}
                      aria-pressed={barajando === null ? undefined : elegida}
                      onClick={(e) =>
                        barajando === null
                          ? abrirMenuCarta(uid, e.clientX, e.clientY)
                          : setBarajando(
                              elegida
                                ? barajando.filter((u) => u !== uid)
                                : [...barajando, uid],
                            )
                      }
                      className={cn(
                        "border-line focus-visible:outline-brand-500 block w-full overflow-hidden border",
                        CONTORNO_CARTA,
                        "rounded-mini",
                        elegida && "outline-brand-500 outline-4",
                      )}
                    >
                      <span className="sr-only">{card?.nombre ?? "Carta"}</span>
                      <CaraOdorso card={card} bocaAbajo={false} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {menu && <MenuMesa {...menu} onCerrar={() => setMenu(null)} />}
        </VentanaMesa>
      )}

      {revelado && (
        <DialogoRevelado
          key={`${revelado.modo}-${revelado.zona}-${revelado.uids.join(",")}`}
          modo={revelado.modo}
          mostrar={revelado.mostrar}
          donde={ZONA_CON_ARTICULO[revelado.zona]}
          cartas={revelado.uids.map((uid) => ({ uid, card: cartaDe(uid) }))}
          onOrdenar={(uids) => hacer({ tipo: "ordenarTope", uids })}
          onDejar={() => hacer({ tipo: "cerrarRevelado" })}
          onTomar={(uid) => hacer({ tipo: "buscar", uid })}
        />
      )}

      {pedido && objetivoPedido && (
        <DialogoNumero
          titulo={
            pedido.jugador === YO
              ? PEDIDO[pedido.tipo].titulo
              : `${PEDIDO[pedido.tipo].titulo.replace("?", "")} del Castillo de ${quien(pedido.jugador)}?`
          }
          accion={PEDIDO[pedido.tipo].accion}
          maximo={objetivoPedido.zonas.castillo.length}
          // Sobre el del rival, el aviso decia «en el Castillo» como si fuera
          // el propio.
          castillo={
            pedido.jugador === YO
              ? "tu Castillo"
              : `el Castillo de ${quien(pedido.jugador)}`
          }
          onAceptar={(n) =>
            hacer(
              pedido.tipo === "botar"
                ? { tipo: "botar", jugador: pedido.jugador, n }
                : { tipo: pedido.tipo, jugador: pedido.jugador, n },
            )
          }
          onCerrar={() => setPedido(null)}
        />
      )}

      {fichaMarcas && marcasDe && (
        <DialogoMarcas
          nombre={nombre(marcasDe)}
          ficha={fichaMarcas}
          hacer={hacer}
          onCerrar={() => setMarcasDe(null)}
        />
      )}

      {menu && !revisando && <MenuMesa {...menu} onCerrar={() => setMenu(null)} />}

      <CardModal card={vista} onClose={() => setVista(null)} formato={formato} />
    </div>
  );
}
