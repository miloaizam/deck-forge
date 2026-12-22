"use client";

import { CardTile } from "./CardTile";
import { COLUMNAS_GRILLA } from "@/lib/ui";
import { cn } from "@/lib/utils";
import type { Card, Formato } from "@/lib/types";

interface CardGridProps {
  cards: Card[];
  onSelect: (card: Card) => void;
  /** Copias en la baraja por id de carta. Solo lo pasa el constructor. */
  copies?: Map<string, number>;
  onAdd?: (card: Card) => void;
  onRemove?: (card: Card) => void;
  /** Por que no se puede agregar cada carta, si es que no se puede. */
  addBlocked?: (card: Card) => string | undefined;
  /** Explica el bloqueo al pulsar un "+" bloqueado. */
  onBlocked?: (mensaje: string) => void;
  /**
   * Cuantas columnas caben. El catalogo tiene la pagina entera; el constructor
   * cede casi medio metro de pantalla al panel de la baraja y cierra en seis.
   */
  variante?: "catalogo" | "constructor";
  /** De que Banlist salen las etiquetas de cada carta. */
  formato?: Formato;
}

/**
 * Flex y no grid, para poder centrar las filas.
 *
 * Con `grid-cols-N` la ultima fila queda pegada a la izquierda y el hueco se
 * acumula a la derecha: 30 cartas en 4 columnas dejan media fila vacia, y la
 * ultima pagina del catalogo (26 cartas) deja cuatro huecos. CSS Grid no tiene
 * forma de centrar una fila incompleta.
 *
 * El `basis` reproduce el ancho que tenian las columnas —para N columnas hay
 * N-1 huecos de `gap-4`, o sea (N-1)rem— pero topado a los 200px que mide la
 * miniatura (`THUMB_W` en scripts/convert_images.py). Sin ese tope la tarjeta
 * se estira con el contenedor y el navegador amplia la WebP: a partir de unos
 * 1100px de ancho las cartas salian borrosas. Encogerla si es gratis, asi que
 * en pantallas angostas el `basis` manda y siguen entrando dos por fila.
 *
 * A partir de `xl` el catalogo son siete columnas y no cinco: la pagina mide
 * 1480 y a cinco la tarjeta topaba en sus 200px dejando aire a los lados. El
 * constructor cierra en seis, que es lo que le queda al lado del panel.
 *
 * El medio pixel que se resta es un seguro: con un ajuste exacto, el redondeo
 * sub-pixel de algunos navegadores puede tirar la ultima tarjeta a la linea
 * siguiente y dejar una columna de menos. Medio pixel no se ve; una columna
 * perdida si.
 */
export function CardGrid({
  cards,
  onSelect,
  copies,
  onAdd,
  onRemove,
  addBlocked,
  onBlocked,
  variante = "catalogo",
  formato,
}: CardGridProps) {
  return (
    <ul className="flex flex-wrap justify-center gap-4">
      {cards.map((card) => (
        // `aparece`: las cartas que llegan (al entrar, al cambiar de pagina o de
        // filtro) entran con un fundido. Las que ya estaban conservan su clave
        // y no se vuelven a animar.
        <li key={card.id} className={cn("aparece", COLUMNAS_GRILLA[variante])}>
          <CardTile
            card={card}
            onSelect={onSelect}
            copies={copies?.get(card.id) ?? 0}
            onAdd={onAdd}
            onRemove={onRemove}
            addBlocked={addBlocked?.(card)}
            onBlocked={onBlocked}
            formato={formato}
          />
        </li>
      ))}
    </ul>
  );
}
