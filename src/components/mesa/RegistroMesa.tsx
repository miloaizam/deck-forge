"use client";

import type { CSSProperties } from "react";
import { ChevronDown, ScrollText } from "lucide-react";

import type { EntradaRegistro } from "@/lib/mesa/table";
import { cn } from "@/lib/utils";
import { CHEVRON, COLOR_JUGADOR, ROTULO } from "@/lib/ui";

interface RegistroMesaProps {
  registro: EntradaRegistro[];
  texto: (e: EntradaRegistro) => string;
  /** El nombre de una carta, para reconocerla dentro del texto. */
  nombreDe: (cartaId: string) => string | undefined;
  /** Abrir una carta que nombra el registro. */
  onCarta: (cartaId: string) => void;
  /** El turno en curso, para numerar los del registro. */
  turno: number;
  /** Los jugadores en el orden en que se sentaron: el 1 y el 2. */
  jugadores: { id: string; nombre: string }[];
  className?: string;
  style?: CSSProperties;
}

interface GrupoTurno {
  turno: number;
  lineas: EntradaRegistro[];
}

/** Lo mas nuevo arriba, por turno: pasar el turno abre el que sigue. */
function porTurnos(registro: EntradaRegistro[], actual: number): GrupoTurno[] {
  const grupos: GrupoTurno[] = [{ turno: actual, lineas: [] }];
  for (const e of [...registro].reverse()) {
    grupos[grupos.length - 1].lineas.push(e);
    if (e.tipo === "pasarTurno") {
      grupos.push({ turno: grupos[grupos.length - 1].turno - 1, lineas: [] });
    }
  }
  return grupos.filter((g) => g.lineas.length > 0);
}

/**
 * El registro de acciones, a un costado (GAME.md §2): para que ninguno se
 * pierda. Lo mas nuevo arriba, con alto fijo y scroll por dentro (lo da el
 * `className` de quien lo pone). La ultima linea se anuncia aparte, sola: la
 * lista entera en `aria-live` leeria todo de nuevo con cada accion.
 */
export function RegistroMesa({
  registro,
  texto,
  nombreDe,
  onCarta,
  turno,
  jugadores,
  className,
  style,
}: RegistroMesaProps) {
  const ultima = registro.at(-1);
  const indice = new Map(jugadores.map((j, i) => [j.id, i]));
  const color = (por: string) => COLOR_JUGADOR[Math.min(indice.get(por) ?? 0, 1)];
  /** El texto de una linea, con cada carta que nombra como boton. */
  const conCartas = (e: EntradaRegistro) => {
    const ids = new Map<string, string>();
    for (const id of e.cartas) {
      const nombre = id && nombreDe(id);
      if (id && nombre) ids.set(nombre, id);
    }
    if (ids.size === 0) return texto(e);
    const nombres = [...ids.keys()]
      // La mas larga primero: «Marte» no puede cortar «Marte Vengador».
      .sort((a, b) => b.length - a.length)
      .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    return texto(e)
      .split(new RegExp(`(${nombres.join("|")})`))
      .map((parte, i) => {
        const id = i % 2 === 1 ? ids.get(parte) : undefined;
        return id ? (
          <button
            key={i}
            type="button"
            onClick={() => onCarta(id)}
            className="hover:text-accent focus-visible:outline-brand-500 rounded-[3px] text-left font-medium underline decoration-current/40 underline-offset-2 focus-visible:outline-2"
          >
            {parte}
          </button>
        ) : (
          parte
        );
      });
  };
  return (
    <aside
      aria-labelledby="mesa-registro"
      style={style}
      className={cn(
        "border-line bg-panel rounded-card flex min-h-0 flex-col border",
        className,
      )}
    >
      <div className="border-line flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b px-3 py-2">
        <h2 id="mesa-registro" className={cn(ROTULO, "flex items-center gap-2")}>
          <ScrollText size={14} aria-hidden="true" className="text-accent" />
          Registro
        </h2>
        {/* Que color es de quien, sin adivinar. */}
        <p className="flex flex-wrap gap-x-3 gap-y-1">
          {/* Sin lista a proposito: los items del registro son sus lineas. */}
          {jugadores.slice(0, 2).map((j, i) => (
            <span
              key={j.id}
              className="text-muted flex min-w-0 items-center gap-1.5 text-[12px]"
            >
              <span
                aria-hidden="true"
                className={cn("size-2 shrink-0 rounded-full", COLOR_JUGADOR[i].punto)}
              />
              <span className="truncate">{j.nombre}</span>
            </span>
          ))}
        </p>
      </div>
      <p className="sr-only" role="status">
        {ultima ? texto(ultima) : ""}
      </p>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {porTurnos(registro, turno).map((g) => (
          <details key={g.turno} open className="group">
            <summary className="bg-panel text-muted hover:text-ink focus-visible:outline-brand-500 sticky top-0 z-10 flex cursor-pointer list-none items-center gap-1.5 rounded-[6px] px-1 py-1.5 text-[12px] font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden">
              <ChevronDown
                size={14}
                aria-hidden="true"
                className={cn(CHEVRON, "group-open:rotate-180")}
              />
              Turno {g.turno}
            </summary>
            <ol>
              {g.lineas.map((e) => (
                <li
                  key={e.n}
                  className={cn(
                    "text-ink mb-1 rounded-r-[6px] border-l-[3px] px-2 py-1.5 text-[13px] leading-snug",
                    color(e.por).linea,
                  )}
                >
                  <span
                    className={cn(
                      "mr-1.5 font-semibold tabular-nums",
                      color(e.por).texto,
                    )}
                  >
                    {e.n}.
                  </span>
                  {conCartas(e)}
                </li>
              ))}
            </ol>
          </details>
        ))}
      </div>
    </aside>
  );
}
