import { Minus, Plus, Sparkles } from "lucide-react";

import { CardMarks, MarcoCarta } from "./CardMarks";
import { estaBaneada } from "@/lib/erratas";
import { claseDeOro, PASTILLA_ORO, subtituloDeCarta } from "@/lib/oros";
import type { Card, Formato } from "@/lib/types";
import { BLOQUEADO, CARD_RATIO, CONTORNO_CARTA, PASTILLA } from "@/lib/ui";
import { cn } from "@/lib/utils";

/**
 * Apaga el latido de `.imagen-carga` cuando la imagen llego. Es un atributo
 * que React no maneja, asi que tocarlo en el DOM no pelea con el render; y
 * next/image dispara `onLoad` tambien con las que ya estaban en cache.
 */
export function marcarCargada(e: React.SyntheticEvent<HTMLImageElement>): void {
  e.currentTarget.dataset.cargada = "";
}

interface CardTileProps {
  card: Card;
  onSelect: (card: Card) => void;
  /** Copias en la baraja. Solo el constructor las pasa. */
  copies?: number;
  /** Si viene, la carta muestra un boton para sumarla a la baraja. */
  onAdd?: (card: Card) => void;
  /** Si viene, y hay copias, la carta muestra un boton para quitar una. */
  onRemove?: (card: Card) => void;
  /** Por que no se puede agregar. Si viene, pulsar el boton llama a `onBlocked`. */
  addBlocked?: string;
  /** Explica el bloqueo al pulsar un boton bloqueado (un aviso, en el constructor). */
  onBlocked?: (mensaje: string) => void;
  /** De que Banlist salen el marco y sus palabras. */
  formato?: Formato;
}

export function CardTile({
  card,
  onSelect,
  copies = 0,
  onAdd,
  onRemove,
  addBlocked,
  onBlocked,
  formato,
}: CardTileProps) {
  const clase = claseDeOro(card);
  const pastilla = clase ? PASTILLA_ORO[clase] : undefined;
  return (
    // El boton de agregar va superpuesto y aparte: un <button> no puede anidar
    // otro <button>. Mismo apano que en Select.tsx con el boton de limpiar.
    <div
      className={cn(
        "group border-line bg-panel relative flex h-full flex-col overflow-hidden border",
        CONTORNO_CARTA,
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(card)}
        // Sin aria-label: el nombre accesible es el texto que se ve (nombre y
        // tipo), con la accion delante en sr-only (WCAG 2.5.3). Por eso la
        // imagen va con alt vacio: repetiria el nombre.
        className="focus-visible:outline-brand-500 flex w-full flex-1 flex-col text-left"
      >
        <span className="sr-only">Ver detalle de </span>
        <span className="rounded-card relative block overflow-hidden">
          {/* <img> y no next/image: con `unoptimized` (no hay servidor),
              next/image pisa el srcSet. La miniatura de 200 px se ve borrosa
              en una pantalla 2x, que pide ~370 px fisicos: ahi baja la imagen
              de 420. Una pagina de 35 cartas pasa de ~0,5 MB a ~2,2 MB solo
              en esas pantallas, y con carga diferida. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={card.thumb}
            srcSet={`${card.thumb} 1x, ${card.imagen} 2x`}
            alt=""
            width={200}
            height={286}
            loading="lazy"
            decoding="async"
            // Mientras baja la imagen, su hueco late (`.imagen-carga`).
            onLoad={marcarCargada}
            // Si la imagen llego antes de hidratar, onLoad ya no salta.
            ref={(el) => {
              if (el?.complete && el.naturalWidth) el.dataset.cargada = "";
            }}
            className={cn(
              "imagen-carga w-full",
              estaBaneada(card, formato ?? "estandar") && "carta-baneada",
            )}
            style={{ aspectRatio: CARD_RATIO }}
          />
          <MarcoCarta card={card} formato={formato} />
          {/* Los Oros iniciales de edicion y de raza se lucen: son la carta
              que se elige por gusto. La pastilla es adorno; el texto de abajo
              ya dice la clase para el lector de pantalla. */}
          {pastilla && (
            <span
              aria-hidden="true"
              className={cn(
                PASTILLA,
                "bg-surface/85 text-accent absolute bottom-2 left-2 backdrop-blur",
              )}
            >
              <Sparkles size={12} />
              {pastilla}
            </span>
          )}
        </span>
        <span className="block px-2.5 py-2">
          <span className="text-ink group-hover:text-accent line-clamp-2 text-[13px] leading-tight font-medium transition-colors">
            {card.nombre}
          </span>
          <span className="text-muted mt-0.5 flex text-[11px]">
            <span className="truncate">{subtituloDeCarta(card)}</span>
            <CardMarks card={card} formato={formato} />
          </span>
        </span>
      </button>

      {/* Los controles del constructor van al pie, bajo el nombre, y no
          encima del arte: en las esquinas tapaban el coste y la
          Fuerza, que es justo lo que se mira para elegir. */}
      {onAdd && (
        <div
          className={cn(
            "border-line flex items-center justify-between border-t",
            copies > 0 && "bg-accent-soft",
          )}
        >
          <button
            type="button"
            onClick={() => onRemove?.(card)}
            disabled={copies === 0 || !onRemove}
            aria-label={`Quitar una copia de ${card.nombre}`}
            // El pie es parte de la carta: sus botones no llevan anillo (la
            // carta entera ya lo lleva y el `overflow-hidden` lo cortaria). El
            // foco del teclado va hacia adentro para que se vea entero.
            className="text-muted hover:text-ink focus-visible:outline-brand-500 flex size-11 items-center justify-center transition-colors focus-visible:-outline-offset-2 disabled:pointer-events-none disabled:opacity-0"
          >
            <Minus size={16} aria-hidden="true" />
          </button>
          {/* El numero tambien va como texto para el lector de pantalla: el
              color no puede ser el unico indicador. */}
          <span
            aria-live="polite"
            className={cn(
              "text-accent text-[15px] font-bold tabular-nums",
              // Un «0» en cada carta era ruido: solo lo oye el lector.
              copies === 0 && "sr-only",
            )}
          >
            {copies}
            <span className="sr-only"> en la baraja</span>
          </span>
          <button
            type="button"
            // Bloqueado, el clic explica el motivo. Antes se tragaba aqui y el
            // motivo quedaba solo en el `title`, que en un telefono no se ve.
            onClick={() => (addBlocked ? onBlocked?.(addBlocked) : onAdd(card))}
            // aria-disabled y no disabled: el boton sigue enfocable y al pulsarlo
            // puede EXPLICAR por que no se puede. Un disabled no dice nada.
            aria-disabled={addBlocked ? true : undefined}
            title={addBlocked}
            aria-label={addBlocked ?? `Agregar ${card.nombre} a la baraja`}
            className={cn(
              "focus-visible:outline-brand-500 flex size-11 items-center justify-center transition-colors focus-visible:-outline-offset-2",
              addBlocked ? BLOQUEADO : "text-accent hover:bg-brand-600 hover:text-white",
            )}
          >
            <Plus size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
