import Image from "next/image";

import { AbilityText } from "../AbilityText";
import { marcarCargada } from "../CardTile";
import { resaltesDe } from "@/lib/erratas";
import type { Card } from "@/lib/types";
import { CARD_RATIO } from "@/lib/ui";

/** El ancho de la vista previa: el de la columna del registro. */
export const ANCHO_PREVIA = 272;

interface VistaPreviaProps {
  card: Card;
  /** Donde va, en pixeles de la ventana. */
  left: number;
  top: number;
}

/**
 * La carta que se apunta o se enfoca, en grande y con su texto vigente. No
 * recibe el puntero ni se anuncia: el nombre ya esta en la carta, y «Ver
 * carta» abre lo mismo para el lector de pantalla.
 */
export function VistaPrevia({ card, left, top }: VistaPreviaProps) {
  return (
    <div
      aria-hidden="true"
      data-previa={card.id}
      className="despliegue bg-panel border-line rounded-card shadow-panel pointer-events-none fixed z-40 flex flex-col overflow-hidden border"
      style={{
        left,
        top,
        width: ANCHO_PREVIA,
        maxHeight: `calc(100dvh - ${top + 12}px)`,
      }}
    >
      {/* Si no cabe todo, cede la imagen y no el texto. */}
      <Image
        key={card.id}
        src={card.imagen}
        alt=""
        width={420}
        height={600}
        onLoad={marcarCargada}
        className="imagen-carga min-h-40 w-full shrink object-contain"
        style={{ aspectRatio: CARD_RATIO }}
      />
      {card.habilidad && (
        <div className="border-line shrink-0 border-t p-3">
          <AbilityText text={card.habilidad} resaltes={resaltesDe(card)} />
        </div>
      )}
    </div>
  );
}
