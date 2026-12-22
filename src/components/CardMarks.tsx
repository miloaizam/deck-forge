import { Ban, FilePen } from "lucide-react";

import { estaBaneada, tieneErrata } from "@/lib/erratas";
import type { Card, Formato } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Las etiquetas bajo el coste de una carta: "Baneada" si la Banlist del
 * formato la prohibe y "Errata" si la Fe de Erratas o esa Banlist la corrigen.
 * Con las dos cosas van las dos, una bajo la otra. Es decorado: el texto de la
 * carta ya trae la errata, asi que el lector de pantalla no lo repite. La
 * imagen de una baneada va ademas en gris (`.carta-baneada`), y eso lo pone
 * quien pinta la imagen: en el detalle conserva el color, para leerla.
 *
 * Va dentro de un contenedor `relative` del tamano de la imagen.
 */
export function CardMarks({
  card,
  formato = "estandar",
  grande = false,
  chico = false,
}: {
  /** Basta el nombre: las listas de la Fe de Erratas y la Banlist van por nombre. */
  card: Pick<Card, "nombre">;
  formato?: Formato;
  grande?: boolean;
  /** Para las cartas angostas de la mesa del detalle de una baraja: sin icono. */
  chico?: boolean;
}) {
  const marcas = [
    estaBaneada(card, formato) && {
      texto: "Baneada",
      clase: "marca-baneada",
      Icono: Ban,
    },
    tieneErrata(card, formato) && {
      texto: "Errata",
      clase: "marca-errata",
      Icono: FilePen,
    },
  ].filter((m) => m !== false);
  if (marcas.length === 0) return null;
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-[19%] right-[4%] flex flex-col items-end gap-1"
    >
      {marcas.map(({ texto, clase, Icono }) => (
        <span
          key={texto}
          className={cn(
            "marca",
            clase,
            grande && "gap-1.5 px-2.5 py-1 text-[13px]",
            chico && "px-1",
          )}
        >
          {!chico && <Icono size={grande ? 14 : 12} />}
          {texto}
        </span>
      ))}
    </span>
  );
}
