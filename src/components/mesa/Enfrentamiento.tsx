import Image from "next/image";
import { Check, Hourglass, Trophy, UserPlus } from "lucide-react";

import { Avatar } from "../nube/Avatar";
import { enLaSala, miLado, nombreEnSala, type Sala } from "@/lib/mesa/sala";
import { victoriasParaGanar } from "@/lib/mesa/serie";
import { cn } from "@/lib/utils";
import { PANEL } from "@/lib/ui";

type Modo =
  /** Antes del primer juego: cada uno elige su baraja. */
  | { tipo: "sala" }
  /** Entre juegos: cada uno hace sus cambios para el juego `juego`. */
  | { tipo: "entre"; juego: number }
  /** La serie termino: el marcador en medio y quien gano. */
  | { tipo: "final" };

interface EnfrentamientoProps {
  sala: Sala;
  uid: string;
  /** Cuando llego la ultima respuesta, en el reloj de este navegador. */
  recibida: number;
  modo: Modo;
  /** El arte de portada de la baraja propia. La del rival no se muestra: es secreta. */
  portada?: string;
}

/**
 * Los dos jugadores frente a frente: su foto, su nombre, como van y si tienen
 * la sala abierta, con el medallon del VS en medio. Entre juegos suma el
 * avance de la serie, un punto por victoria que hace falta; al final, el
 * marcador va en el lugar del VS.
 */
export function Enfrentamiento({
  sala,
  uid,
  recibida,
  modo,
  portada,
}: EnfrentamientoProps) {
  const yo = miLado(sala, uid);
  return (
    <section
      aria-label="Jugadores"
      className={cn(
        PANEL,
        "relative isolate grid grid-cols-1 items-center gap-5 overflow-hidden sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-6",
      )}
    >
      {/* La portada de la baraja propia, tenue y del lado propio: se deshace
          hacia el centro para no pelear con el VS. */}
      {portada && (
        <Image
          key={portada}
          src={portada}
          alt=""
          width={200}
          height={286}
          className={cn(
            "absolute inset-y-0 -z-10 h-full w-72 object-cover object-[50%_18%] opacity-30",
            yo === "b"
              ? "right-0 mask-l-from-15% mask-l-to-85%"
              : "left-0 mask-r-from-15% mask-r-to-85%",
          )}
        />
      )}
      <Jugador sala={sala} lado="a" yo={yo} recibida={recibida} modo={modo} />

      <div className="flex flex-col items-center gap-1.5">
        {modo.tipo === "final" ? (
          <p className="text-ink text-5xl font-bold tracking-[-0.02em] whitespace-nowrap tabular-nums">
            {sala.victorias_a} – {sala.victorias_b}
          </p>
        ) : (
          <span
            aria-hidden="true"
            className="bg-accent-soft text-accent border-brand-500/40 grid size-14 place-items-center rounded-full border text-lg font-bold tracking-[0.04em]"
          >
            VS
          </span>
        )}
        <span className="text-muted text-[13px] whitespace-nowrap">
          {modo.tipo === "entre" ? `Juego ${modo.juego}` : `Al mejor de ${sala.mejor_de}`}
        </span>
      </div>

      <Jugador sala={sala} lado="b" yo={yo} recibida={recibida} modo={modo} espejo />
    </section>
  );
}

interface JugadorProps {
  sala: Sala;
  lado: "a" | "b";
  yo: "a" | "b" | null;
  recibida: number;
  modo: Modo;
  /** El de la derecha: todo alineado al otro lado. */
  espejo?: boolean;
}

function Jugador({ sala, lado, yo, recibida, modo, espejo = false }: JugadorProps) {
  const fila = cn(
    "flex items-center gap-4",
    espejo && "sm:flex-row-reverse sm:text-right",
  );

  // El asiento vacio: el rival todavia no entra.
  if (lado === "b" && sala.jugador_b === null) {
    return (
      <div className={fila}>
        <span
          aria-hidden="true"
          className="border-line text-muted grid size-16 shrink-0 place-items-center rounded-full border-2 border-dashed"
        >
          <UserPlus size={24} />
        </span>
        <div className="min-w-0">
          <p className="text-ink text-lg font-semibold">Esperando rival…</p>
          <p className="text-muted mt-0.5 text-[14px]">
            Comparte el código <strong className="text-ink">{sala.codigo}</strong> o el
            enlace.
          </p>
        </div>
      </div>
    );
  }

  const final = modo.tipo === "final";
  // Lo propio va sobre la portada: en `muted` un arte claro lo borraria.
  const tenue = lado === yo ? "text-ink" : "text-muted";
  const gano =
    final &&
    sala.ganador !== null &&
    sala.ganador === (lado === "a" ? sala.jugador_a : sala.jugador_b);
  const listo = lado === "a" ? sala.listo_a : sala.listo_b;
  const presente = enLaSala(sala, lado, recibida, recibida);
  const estado =
    modo.tipo === "entre"
      ? listo
        ? `Listo para el juego ${modo.juego}`
        : "Haciendo sus cambios"
      : listo
        ? "Listo"
        : "Eligiendo baraja";
  const necesarias = victoriasParaGanar(sala.mejor_de);
  const ganadas = lado === "a" ? sala.victorias_a : sala.victorias_b;

  return (
    <div className={fila}>
      {/* Con el anillo verde cuando ya esta listo, y violeta si gano la serie. */}
      <span
        className={cn(
          "ring-offset-panel shrink-0 rounded-full ring-2 ring-offset-2",
          gano ? "ring-brand-500" : listo && !final ? "ring-success" : "ring-transparent",
        )}
      >
        <Avatar ruta={lado === "a" ? sala.avatar_a : sala.avatar_b} lado={64} />
      </span>

      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-ink truncate text-lg font-semibold">
          {nombreEnSala(sala, lado)}
          {lado === yo && <span className="ml-1.5 text-[13px] font-normal">(tú)</span>}
        </p>

        {final ? (
          gano && (
            <p
              className={cn(
                "text-accent inline-flex items-center gap-1.5 text-[14px] font-semibold",
                espejo && "sm:justify-end",
              )}
            >
              <Trophy size={16} aria-hidden="true" />
              Ganó la serie
            </p>
          )
        ) : (
          <div
            className={cn(
              "flex flex-wrap items-center gap-x-3 gap-y-1",
              espejo && "sm:justify-end",
            )}
          >
            {/* Sin el relleno de PASTILLA: sin fondo, ese relleno la corria
              respecto del nombre. */}
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[12px] font-medium",
                listo ? "text-success" : tenue,
              )}
            >
              {listo ? (
                <Check size={12} aria-hidden="true" />
              ) : (
                <Hourglass size={12} aria-hidden="true" />
              )}
              {estado}
            </span>
            <span className={cn("inline-flex items-center gap-1.5 text-[12px]", tenue)}>
              <span
                aria-hidden="true"
                className={cn(
                  "size-2 rounded-full",
                  presente ? "bg-success" : "bg-muted/50",
                )}
              />
              {presente ? "En la sala" : "Fuera de la sala"}
            </span>
          </div>
        )}

        {/* El avance de la serie: un punto por cada victoria que hace falta. */}
        {modo.tipo === "entre" && (
          <p className={cn("flex items-center gap-1.5", espejo && "sm:justify-end")}>
            <span className="sr-only">
              {ganadas} de {necesarias} victorias para ganar la serie
            </span>
            {Array.from({ length: necesarias }, (_, i) => (
              <span
                key={i}
                aria-hidden="true"
                className={cn(
                  "size-2.5 rounded-full",
                  i < ganadas ? "bg-accent" : "border-muted border",
                )}
              />
            ))}
          </p>
        )}
      </div>
    </div>
  );
}
