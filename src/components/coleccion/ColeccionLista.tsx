import { useState } from "react";
import { Check, Heart, Minus, Plus } from "lucide-react";

import { marcarCargada } from "../CardTile";
import { toast } from "../toast";
import { MAX_COPIAS_COLECCION, porTipo, type Coleccion } from "@/lib/coleccion";
import { editionTitle, origenTitle } from "@/lib/editions";
import type { Card } from "@/lib/types";
import {
  CARD_RATIO,
  BLOQUEADO,
  BOTON_ICONO_LIBRE_COMPACTO,
  BOTON_SECUNDARIO,
  BOTON_SECUNDARIO_COMPACTO,
  SECCION,
  CONTADOR,
  COPIAS,
} from "@/lib/ui";
import { cn } from "@/lib/utils";

interface ColeccionListaProps {
  cards: Card[];
  coleccion: Coleccion;
  vista: VistaColeccion;
  onSelect: (card: Card) => void;
  /** Sin esto la lista es de solo lectura: una coleccion compartida. */
  acciones?: {
    /** Copias que tiene. */
    onCopias: (card: Card, n: number) => void;
    /** Copias que le faltan (0 la saca de la lista). */
    onFaltantes: (card: Card, n: number) => void;
    /** «Conseguí una»: una copia pasa de las que faltan a las que tiene. */
    onConsegui: (card: Card) => void;
  };
}

/** Las tres pestanas: lo que tiene, lo que le falta y el catalogo para sumar. */
export type VistaColeccion = "tengo" | "faltan" | "agregar";

/** Filas por tipo antes de pedir mas. */
const TANDA = 150;

// Los botones de una fila van compactos (se ven de 36, se pulsan de 44); el
// de pedir mas filas es uno de pagina.
const MAS = BOTON_SECUNDARIO;
const PASO = BOTON_ICONO_LIBRE_COMPACTO;
const BOTON = BOTON_SECUNDARIO_COMPACTO;

/**
 * La coleccion como lista: por tipo, en el orden del catalogo (o el que se
 * elija en el buscador), una fila por impresion. Es una lista y no la grilla
 * del catalogo porque aqui se recorren muchas cartas marcando: importa leer el
 * nombre, no ver el arte en grande (para eso la fila abre la carta).
 *
 * En «Agregar cartas» son hasta 2650 filas: cada tipo pinta las primeras
 * `TANDA` y el resto se pide con un boton al pie del grupo (pintarlas todas de
 * una tardaba casi un segundo al cambiar de pestana). Cada fila lleva ademas
 * `content-visibility: auto` (`.fila-coleccion`), asi el navegador solo pinta
 * las que estan a la vista, y la miniatura carga diferida. Quien la usa le
 * pone una `key` por pestana y filtros, para que las tandas vuelvan a cero.
 */
export function ColeccionLista({
  cards,
  coleccion,
  vista,
  onSelect,
  acciones,
}: ColeccionListaProps) {
  const [mostradas, setMostradas] = useState<Record<string, number>>({});
  return (
    <div className="flex flex-col gap-8">
      {porTipo(cards).map((g) => (
        <section key={g.tipo} aria-labelledby={`coleccion-${g.tipo}`}>
          <h3
            id={`coleccion-${g.tipo}`}
            className={cn(
              SECCION,
              "border-line mb-3 flex items-center gap-2 border-b pb-2",
            )}
          >
            {g.titulo}
            <span className={cn(CONTADOR, "tracking-normal")}>{g.cards.length}</span>
          </h3>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {g.cards.slice(0, mostradas[g.tipo] ?? TANDA).map((c) => (
              <li
                key={c.id}
                className="fila-coleccion bg-panel border-line rounded-card hover:outline-brand-500 @container flex items-center gap-2 border p-1.5 pr-2 transition-colors hover:outline-2 hover:outline-offset-2"
              >
                <button
                  type="button"
                  onClick={() => onSelect(c)}
                  // El nombre accesible es el texto visible, con la accion
                  // delante (WCAG 2.5.3).
                  className="focus-visible:outline-brand-500 flex min-w-0 flex-1 items-center gap-3 rounded text-left"
                >
                  <span className="sr-only">Ver detalle de </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.thumb}
                    alt=""
                    width={36}
                    height={51}
                    loading="lazy"
                    decoding="async"
                    onLoad={marcarCargada}
                    ref={(el) => {
                      if (el?.complete && el.naturalWidth) el.dataset.cargada = "";
                    }}
                    className={cn(
                      "imagen-carga border-line rounded-mini w-9 shrink-0 border",
                      vista === "faltan" && "opacity-60 grayscale",
                    )}
                    style={{ aspectRatio: CARD_RATIO }}
                  />
                  {/* Edicion y frecuencia, sin el codigo: el jugador busca la
                      carta por su nombre y su edicion, no por su numero. */}
                  <span className="min-w-0">
                    <span className="text-ink block truncate text-[14px] font-medium">
                      {c.nombre}
                    </span>
                    <span className="text-muted block truncate text-[12px]">
                      {c.origen
                        ? `Arte de ${origenTitle(c.origen)}`
                        : editionTitle(c.edicion)}{" "}
                      · {c.frecuencia}
                      <Cruce card={c} coleccion={coleccion} vista={vista} />
                    </span>
                  </span>
                </button>

                {acciones ? (
                  <Controles card={c} coleccion={coleccion} vista={vista} {...acciones} />
                ) : (
                  <span className={cn(COPIAS, "bg-surface")}>
                    ×
                    {(vista === "faltan" ? coleccion.quiero : coleccion.tengo)[c.id] ?? 0}
                  </span>
                )}
              </li>
            ))}
          </ul>
          {g.cards.length > (mostradas[g.tipo] ?? TANDA) && (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setMostradas({
                    ...mostradas,
                    [g.tipo]: (mostradas[g.tipo] ?? TANDA) + TANDA,
                  })
                }
                className={MAS}
              >
                Ver {Math.min(TANDA, g.cards.length - (mostradas[g.tipo] ?? TANDA))} más
              </button>
              <button
                type="button"
                onClick={() => setMostradas({ ...mostradas, [g.tipo]: g.cards.length })}
                className={MAS}
              >
                Ver {g.titulo.toLowerCase()}: las {g.cards.length}
              </button>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

/**
 * Lo que la otra lista dice de la carta, para que se vea que esta en las dos:
 * en «Tengo», las que faltan; en «Faltan», las que tiene.
 */
function Cruce({
  card,
  coleccion,
  vista,
}: {
  card: Card;
  coleccion: Coleccion;
  vista: VistaColeccion;
}) {
  if (vista === "faltan") {
    const n = coleccion.tengo[card.id] ?? 0;
    return n > 0 ? <> · tienes {n}</> : null;
  }
  if (vista === "tengo") {
    const n = coleccion.quiero[card.id] ?? 0;
    return n > 0 ? (
      <>
        {" "}
        · te {n === 1 ? "falta" : "faltan"} {n}
      </>
    ) : null;
  }
  return null;
}

/** − n +, con su tope. */
function Contador({
  card,
  n,
  max,
  que,
  onCambiar,
}: {
  card: Card;
  n: number;
  max: number;
  /** "copia" o "copia que falta", para los nombres accesibles. */
  que: string;
  onCambiar: (n: number) => void;
}) {
  const lleno = n >= max;
  return (
    <div className="flex shrink-0 items-center">
      <button
        type="button"
        onClick={() => onCambiar(n - 1)}
        aria-label={`Quitar una ${que} de ${card.nombre}`}
        className={PASO}
      >
        <Minus size={14} aria-hidden="true" />
      </button>
      <span
        className="text-ink w-6 text-center text-[14px] font-semibold tabular-nums"
        aria-label={`${n} ${n === 1 ? "copia" : "copias"}`}
      >
        {n}
      </span>
      <button
        type="button"
        // aria-disabled y no disabled, como el «+» del constructor: al
        // pulsarlo dice por que no suma.
        onClick={() =>
          lleno
            ? toast(`Hasta ${max} copias de ${card.nombre}.`, "warning")
            : onCambiar(n + 1)
        }
        aria-disabled={lleno || undefined}
        title={lleno ? `Hasta ${max} copias` : undefined}
        aria-label={`Sumar una ${que} de ${card.nombre}`}
        className={cn(PASO, lleno && BLOQUEADO)}
      >
        <Plus size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

/**
 * Lo que se puede hacer con una fila:
 * - en «Tengo», cambiar las copias (sumar descuenta de las que faltan);
 * - en «Faltan», cambiar las copias que faltan o pasar una a «Tengo» con
 *   «Conseguí una»;
 * - en «Agregar cartas», «Tengo» (o el contador si ya se tiene) y el corazon
 *   de las que faltan, que vale tambien para una que ya se tiene.
 */
function Controles({
  card: c,
  coleccion,
  vista,
  onCopias,
  onFaltantes,
  onConsegui,
}: {
  card: Card;
  coleccion: Coleccion;
  vista: VistaColeccion;
  onCopias: (card: Card, n: number) => void;
  onFaltantes: (card: Card, n: number) => void;
  onConsegui: (card: Card) => void;
}) {
  const tengo = coleccion.tengo[c.id] ?? 0;
  const faltan = coleccion.quiero[c.id] ?? 0;

  if (vista === "faltan") {
    return (
      <div className="flex shrink-0 items-center gap-1">
        <Contador
          card={c}
          n={faltan}
          max={MAX_COPIAS_COLECCION}
          que="copia que falta"
          onCambiar={(n) => onFaltantes(c, n)}
        />
        <button
          type="button"
          onClick={() => onConsegui(c)}
          aria-label={`Conseguí una copia de ${c.nombre}`}
          title="Conseguí una"
          className={BOTON}
        >
          <Check size={14} aria-hidden="true" />
          {/* Segun el ancho de la fila y no de la pantalla: en la tableta van
              dos filas por linea y el texto le quitaba el sitio al nombre. */}
          <span className="hidden @md:inline">Conseguí una</span>
        </button>
      </div>
    );
  }
  const contador = (
    <Contador
      card={c}
      n={tengo}
      max={MAX_COPIAS_COLECCION}
      que="copia"
      onCambiar={(n) => onCopias(c, n)}
    />
  );
  if (vista === "tengo") return contador;
  return (
    <div className="flex shrink-0 items-center gap-1">
      {tengo > 0 ? (
        contador
      ) : (
        <button
          type="button"
          onClick={() => onCopias(c, 1)}
          aria-label={`Tengo ${c.nombre}`}
          className={BOTON}
        >
          <Plus size={14} aria-hidden="true" />
          Tengo
        </button>
      )}
      <button
        type="button"
        onClick={() => onFaltantes(c, faltan > 0 ? 0 : 1)}
        aria-pressed={faltan > 0}
        aria-label={`${c.nombre} me falta`}
        title={faltan > 0 ? "Quitar de las que faltan" : "Me falta"}
        // Violeta y no rojo: el rojo es para lo que se borra.
        className={cn(PASO, faltan > 0 && "text-accent hover:text-accent")}
      >
        <Heart size={14} aria-hidden="true" fill={faltan > 0 ? "currentColor" : "none"} />
      </button>
    </div>
  );
}
