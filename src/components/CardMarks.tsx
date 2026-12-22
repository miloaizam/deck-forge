import { estaBaneada, tieneErrata } from "@/lib/erratas";
import type { Card, Formato } from "@/lib/types";
import { PASTILLA } from "@/lib/ui";
import { cn } from "@/lib/utils";

/** Basta el nombre: las listas de la Fe de Erratas y la Banlist van por nombre. */
type ConNombre = Pick<Card, "nombre">;

/**
 * El marco de una carta: rojo si la Banlist del formato la prohibe, dorado si
 * la Fe de Erratas o esa Banlist la corrigen. Con las dos cosas manda el rojo.
 * Sobre el arte no se escribe nada (decision del proyecto, 22-12-2026).
 *
 * Rodea solo el arte, en todas las vistas: va dentro de una caja `relative` con
 * su redondeo, encima de la imagen. Asi no mueve nada de sitio y el gris de una
 * baneada no lo apaga.
 */
export function MarcoCarta({
  card,
  formato = "estandar",
}: {
  card: ConNombre;
  formato?: Formato;
}) {
  const baneada = estaBaneada(card, formato);
  if (!baneada && !tieneErrata(card, formato)) return null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit] border-2",
        baneada ? "border-marco-baneada" : "border-marco-errata",
      )}
    />
  );
}

/** Lo que dice el marco, en palabras: el color no puede ir solo. */
export function marcasDe(card: ConNombre, formato: Formato = "estandar"): string[] {
  return [
    ...(estaBaneada(card, formato) ? ["Baneada"] : []),
    ...(tieneErrata(card, formato) ? ["Errata"] : []),
  ];
}

/**
 * Las marcas escritas junto a los datos de la carta: al pie en la grilla y,
 * con `pastilla`, entre las del detalle.
 */
export function CardMarks({
  card,
  formato,
  pastilla = false,
}: {
  card: ConNombre;
  formato?: Formato;
  pastilla?: boolean;
}) {
  return marcasDe(card, formato).map((texto) => {
    const color = texto === "Baneada" ? "text-danger" : "text-errata";
    const fondo = texto === "Baneada" ? "bg-danger/10" : "bg-errata-soft";
    return pastilla ? (
      <span key={texto} className={cn(PASTILLA, color, fondo)}>
        {texto}
      </span>
    ) : (
      <span key={texto} className="shrink-0">
        <span aria-hidden="true">&nbsp;· </span>
        <span className={cn("font-semibold", color)}>{texto}</span>
      </span>
    );
  });
}
