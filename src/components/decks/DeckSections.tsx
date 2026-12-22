import Image from "next/image";
import { Coins, Star } from "lucide-react";

import { marcasDe, marcoDe } from "../CardMarks";
import { marcarCargada } from "../CardTile";
import type { ResolvedDeck, ResolvedEntry } from "@/lib/deck-rules";
import { SECCIONES_DE_LA_BARAJA, type Formato, type Tipo } from "@/lib/types";
import { CARD_RATIO, CONTORNO_CARTA_GRUPO, SECCION, CONTADOR, COPIAS } from "@/lib/ui";
import { estaBaneada } from "@/lib/erratas";
import { cn } from "@/lib/utils";

/** Las pilas se reparten en el mismo orden en que se lee la lista. */
const ORDEN_EN_MESA: Tipo[] = SECCIONES_DE_LA_BARAJA.map((s) => s.tipo);

/** Alto de la carta en proporcion a su ancho (arte de 512 x 732). */
const ALTO = 732 / 512;

/**
 * Cuanto asoma cada copia por encima de la siguiente, en proporcion al alto de
 * la carta. 0.13 deja ver la franja del nombre y el coste, que es lo que
 * permite reconocerla sin verla entera.
 */
const ASOMO = 0.13;

/**
 * Copias que se dibujan como mucho por pila. Hasta cuatro el monton dice
 * cuantas son; mas alla no se cuentan a ojo y solo alargan la mesa: 35 Oros
 * sin habilidad hacian una columna de tres pantallas. Con mas, la pila se
 * queda en cuatro y lleva el total escrito.
 */
const MAX_A_LA_VISTA = 4;

interface PilaItem {
  key: string;
  fila: ResolvedEntry;
  esOroInicial: boolean;
}

/**
 * Reparte las cartas sobre la mesa: por tipo, y dentro de cada tipo en el orden
 * del catalogo (por edicion y frecuencia, que es el `orden` de la carta).
 *
 * No por altura de pila: si ordenaran las copias, quitar una carta reordenaria
 * la mesa entera y habria que volver a buscar donde quedo todo.
 *
 * El oro inicial sale de su pila y va aparte al final. Cuenta dentro de las 50
 * y es una copia mas de un Oro cualquiera, pero en la mesa no se mezcla con las
 * demas: es la carta con la que se empieza y se mira sola.
 */
function ordenarPilas(filas: ResolvedEntry[], oroInicial: string | null): PilaItem[] {
  const mesa: PilaItem[] = [];
  let inicial: PilaItem | null = null;

  for (const f of filas) {
    if (f.card.id === oroInicial) {
      inicial = {
        key: `${f.card.id}#inicial`,
        fila: { card: f.card, n: 1 },
        esOroInicial: true,
      };
      // Si solo habia esa copia, no queda pila que dibujar.
      if (f.n > 1) {
        mesa.push({
          key: f.card.id,
          fila: { card: f.card, n: f.n - 1 },
          esOroInicial: false,
        });
      }
      continue;
    }
    mesa.push({ key: f.card.id, fila: f, esOroInicial: false });
  }

  mesa.sort(
    (a, b) =>
      ORDEN_EN_MESA.indexOf(a.fila.card.tipo) - ORDEN_EN_MESA.indexOf(b.fila.card.tipo) ||
      a.fila.card.orden - b.fila.card.orden,
  );

  return inicial ? [...mesa, inicial] : mesa;
}

/**
 * Elige esta carta como portada de la baraja, o la quita si ya lo es.
 *
 * Solo aparece en una baraja propia: una compartida por enlace no se guarda en
 * este navegador y no habria donde escribir la eleccion. Fuera de la carta que
 * ya es portada, se muestra al apuntar o al enfocar con el teclado: cincuenta
 * estrellas encendidas a la vez serian ruido.
 */
function BotonPortada({
  activa,
  nombre,
  onClick,
  className,
}: {
  activa: boolean;
  nombre: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activa}
      aria-label={
        activa ? `Quitar a ${nombre} de la portada` : `Usar ${nombre} de portada`
      }
      title={activa ? "Quitar de la portada" : "Usar de portada"}
      className={cn(
        // Se ve de 28 sobre la carta, pero se pulsa de 44: el `after` se
        // estira 8 px hacia cada lado (AREA_TACTIL, mas holgado). Sin ANILLO,
        // como el pie `− n +` de una carta: el anillo ya lo lleva la carta.
        "focus-visible:outline-brand-500 rounded-chip relative inline-flex size-7 shrink-0 items-center justify-center transition-[opacity,color] after:absolute after:-inset-2 after:content-['']",
        activa
          ? "text-accent"
          : // Oculta hasta pasar el cursor, salvo en pantallas tactiles: sin cursor
            // nadie sabria que existe.
            "text-muted hover:text-ink opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
        className,
      )}
    >
      <Star size={14} aria-hidden="true" fill={activa ? "currentColor" : "none"} />
    </button>
  );
}

function Encabezado({ titulo, total }: { titulo: string; total: number }) {
  return (
    <h3
      className={cn(
        SECCION,
        "border-line mb-3 flex items-center justify-between gap-2 border-b pb-1.5",
      )}
    >
      {titulo}
      <span className={cn(CONTADOR, "tracking-normal")}>{total}</span>
    </h3>
  );
}

/**
 * Una carta con todas sus copias apiladas, como quedarian sobre la mesa.
 *
 * Se dibujan las copias de verdad, cada una corrida hacia abajo: la de
 * adelante tapa a las de atras y de ellas solo asoma la franja de arriba. Asi
 * el monton mismo dice cuantas son, sin tener que leer un rotulo. Pasadas
 * MAX_A_LA_VISTA, se dibujan esas y el total va escrito sobre la carta.
 *
 * No lleva pie: el arte ya trae el nombre y el monton ya dice las copias. Lo
 * que el pie decia se conserva donde importa —en el `aria-label` del boton,
 * para quien no ve la imagen— y el oro inicial va marcado sobre la carta.
 */
function Pila({
  fila,
  formato,
  oroInicial,
  esPortada,
  onPortada,
  onVer,
}: {
  fila: ResolvedEntry;
  formato: Formato;
  oroInicial: boolean;
  esPortada: boolean;
  onPortada?: (cardId: string | null) => void;
  onVer: (cardId: string) => void;
}) {
  const copias = fila.n === 1 ? "1 copia" : `${fila.n} copias`;
  const dibujadas = Math.min(fila.n, MAX_A_LA_VISTA);
  // La pila no lleva pie: lo que dice el marco va en su nombre y al apuntarla.
  const marcas = marcasDe(fila.card, formato)
    .map((m) => ` · ${m}`)
    .join("");

  return (
    <li className="aparece group relative">
      <button
        type="button"
        onClick={() => onVer(fila.card.id)}
        aria-label={`Ver ${fila.card.nombre} · ${copias}${oroInicial ? " · oro inicial" : ""}${marcas}`}
        title={`${fila.card.nombre}${marcas}`}
        className="focus-visible:outline-brand-500 block w-full"
      >
        {/* El alto sale del ancho de la celda: la carta mide ALTO veces su ancho
            y cada copia extra suma su franja. En padding los % van contra el
            ancho, y en translate contra el alto propio: de ahi los dos factores. */}
        <div
          // Al apuntar, el contorno de color rodea la pila entera.
          className={cn("rounded-card relative w-full", CONTORNO_CARTA_GRUPO)}
          style={{ paddingBottom: `${ALTO * (1 + (dibujadas - 1) * ASOMO) * 100}%` }}
        >
          {Array.from({ length: dibujadas }, (_, i) => (
            // La primera es la del fondo y la ultima la de adelante: el orden del
            // DOM ya las apila bien, sin z-index. Van con alt vacio a proposito,
            // que el nombre lo pone el boton una sola vez.
            <span
              key={i}
              // El marco va aqui y no en la imagen: el gris de una baneada
              // tambien lo apagaria.
              className={cn(
                "border-line rounded-card shadow-panel absolute inset-x-0 top-0 block overflow-hidden border",
                marcoDe(fila.card, formato),
              )}
              style={{
                aspectRatio: CARD_RATIO,
                transform: `translateY(${i * ASOMO * 100}%)`,
              }}
            >
              <Image
                src={fila.card.thumb}
                alt=""
                width={200}
                height={286}
                loading="lazy"
                onLoad={marcarCargada}
                className={cn(
                  "imagen-carga size-full",
                  estaBaneada(fila.card, formato) && "carta-baneada",
                )}
              />
            </span>
          ))}
          {fila.n > dibujadas && (
            // Sobre la carta de adelante, abajo: arriba van el oro inicial y la
            // portada. El numero ya lo dice el `aria-label` del boton.
            <span
              aria-hidden="true"
              className={cn(
                COPIAS,
                "bg-surface/85 absolute right-1.5 bottom-1.5 backdrop-blur",
              )}
            >
              ×{fila.n}
            </span>
          )}
        </div>
      </button>

      {oroInicial && (
        <span
          aria-hidden="true"
          title="Oro inicial"
          className="bg-surface/85 text-accent rounded-chip absolute top-1 right-1 flex size-7 items-center justify-center backdrop-blur"
        >
          <Coins size={14} />
        </span>
      )}

      {onPortada && (
        <BotonPortada
          activa={esPortada}
          nombre={fila.card.nombre}
          onClick={() => onPortada(esPortada ? null : fila.card.id)}
          className="bg-surface/85 absolute top-1 left-1 backdrop-blur"
        />
      )}
    </li>
  );
}

/**
 * Una mesa de pilas: una sola grilla, sin cortes por tipo.
 *
 * items-start hace que todas cuelguen de la misma linea y cada una crezca
 * hacia abajo segun sus copias.
 *
 * Diez por fila en escritorio, que es el ancho en que una baraja de 50 se lee de
 * una. Abajo bajan por tramos: a 10 columnas un telefono daria cartas de 30px.
 */
function Mesa({
  items,
  formato,
  portada,
  onPortada,
  onVer,
}: {
  items: PilaItem[];
  formato: Formato;
  portada: string | null;
  onPortada?: (cardId: string | null) => void;
  onVer: (cardId: string) => void;
}) {
  return (
    <ul className="grid grid-cols-4 items-start gap-x-3 gap-y-6 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
      {items.map((it) => (
        <Pila
          key={it.key}
          fila={it.fila}
          formato={formato}
          oroInicial={it.esOroInicial}
          esPortada={it.fila.card.id === portada}
          onPortada={onPortada}
          onVer={onVer}
        />
      ))}
    </ul>
  );
}

/**
 * El contenido de una baraja, con el side al final.
 *
 * Se reparte como sobre una mesa: una sola grilla ordenada por tipo, con las
 * copias de cada carta superpuestas.
 */
export function DeckSections({
  res,
  formato,
  oroInicial,
  portada,
  onPortada,
  onVer,
}: {
  res: ResolvedDeck;
  /** El de la baraja: el marco sale de su Banlist. */
  formato: Formato;
  oroInicial: string | null;
  /** Que carta hace de portada en /barajas. */
  portada: string | null;
  /** Si falta, la baraja no es de este navegador y la portada no se puede tocar. */
  onPortada?: (cardId: string | null) => void;
  /** Abre el detalle de una carta. */
  onVer: (cardId: string) => void;
}) {
  return (
    <div className="flex flex-col gap-9">
      <Mesa
        items={ordenarPilas(res.principal, oroInicial)}
        formato={formato}
        portada={portada}
        onPortada={onPortada}
        onVer={onVer}
      />

      {/* El side si se separa: no son 10 cartas de la baraja, son las 10 que no
          estan en el. Mezclarlas en la misma mesa mentiria sobre la baraja. */}
      {res.side.length > 0 && (
        <section>
          <Encabezado titulo="Side deck" total={res.side.reduce((s, f) => s + f.n, 0)} />
          <Mesa
            items={ordenarPilas(res.side, null)}
            formato={formato}
            portada={portada}
            onPortada={onPortada}
            onVer={onVer}
          />
        </section>
      )}
    </div>
  );
}
