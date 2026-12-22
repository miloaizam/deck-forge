"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { ArrowLeftRight, ListRestart } from "lucide-react";

import { TableroMesa } from "./TableroMesa";
import { deckTitle } from "@/lib/deck";
import { apply, type Accion } from "@/lib/mesa/apply";
import { newTable } from "@/lib/mesa/setup";
import type { Mesa } from "@/lib/mesa/table";
import type { Card, Deck } from "@/lib/types";
import { BOTON_SECUNDARIO_COMPACTO, TITULO_PANEL } from "@/lib/ui";
import { cn } from "@/lib/utils";

/** El unico jugador de la practica. */
const YO = "yo";

interface MesaPracticaProps {
  deck: Deck;
  cartas: Map<string, Card>;
  onCambiarBaraja: () => void;
}

/**
 * La mesa de practica (GAME.md, sesion 2): el tablero con una sola baraja y
 * la mesa guardada aqui mismo. Cada gesto pasa por `apply`, sin red.
 */
export function MesaPractica({ deck, cartas, onCambiarBaraja }: MesaPracticaProps) {
  const [mesa, setMesa] = useState<Mesa>(() => newTable([{ id: YO, deck }]));
  const hacer = useCallback((accion: Accion) => setMesa((m) => apply(m, accion)), []);

  return (
    <TableroMesa
      mesa={mesa}
      yo={YO}
      hacer={hacer}
      cartas={cartas}
      formato={deck.formato}
      cabecera={
        <div className="flex flex-wrap items-center gap-2">
          <p className="eyebrow mr-1">
            <Link href="/mesa/" className="hover:text-ink">
              Mesa
            </Link>
          </p>
          <h1 className={cn(TITULO_PANEL, "mr-auto truncate")}>
            Práctica: {deckTitle(deck)}
          </h1>
          <button
            type="button"
            onClick={() => setMesa(newTable([{ id: YO, deck }]))}
            className={BOTON_SECUNDARIO_COMPACTO}
          >
            {/* RotateCcw es el Mulligan del tablero, a la vista al lado. */}
            <ListRestart size={14} aria-hidden="true" />
            Empezar de nuevo
          </button>
          <button
            type="button"
            onClick={onCambiarBaraja}
            className={BOTON_SECUNDARIO_COMPACTO}
          >
            <ArrowLeftRight size={14} aria-hidden="true" />
            Cambiar de baraja
          </button>
        </div>
      }
    />
  );
}
