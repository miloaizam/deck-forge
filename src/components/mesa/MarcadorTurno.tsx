"use client";

import { RotateCw } from "lucide-react";

import type { Turno } from "@/lib/mesa/table";
import { BOTON_PRIMARIO_COMPACTO, BOTON_SECUNDARIO_COMPACTO } from "@/lib/ui";
import { cn } from "@/lib/utils";

interface MarcadorTurnoProps {
  turno: Turno;
  onPasar: () => void;
  /** Con rival: de quien es el turno, con su color. */
  de?: { nombre: string; mio: boolean; color: string };
}

/**
 * El turno en curso y «Pasar turno», al comienzo de la fila de acciones.
 * Las fases se conversan entre los jugadores y no se marcan (decision del
 * proyecto, 27-11-2026): `turno.fase` sigue en el modelo para leer partidas
 * guardadas, pero ya no se ofrece.
 */
export function MarcadorTurno({ turno, onPasar, de }: MarcadorTurnoProps) {
  return (
    <nav aria-label="Turno" className="flex items-center gap-2">
      <p className="text-ink text-[14px] font-bold tabular-nums">
        Turno {turno.numero}
        {de && <span className={cn("ml-1.5", de.color)}>{de.nombre}</span>}
      </p>
      {/* El unico primario del tablero: es lo que se pulsa cada turno. En el
          del rival se puede igual (se conversa), pero no llama. */}
      <button
        type="button"
        onClick={onPasar}
        aria-keyshortcuts="T"
        title="Atajo: T"
        className={de && !de.mio ? BOTON_SECUNDARIO_COMPACTO : BOTON_PRIMARIO_COMPACTO}
      >
        <RotateCw size={14} aria-hidden="true" />
        Pasar turno
      </button>
    </nav>
  );
}
