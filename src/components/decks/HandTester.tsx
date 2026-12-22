"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Hand, RotateCcw } from "lucide-react";

import { MarcoCarta, marcasDe } from "../CardMarks";
import { marcarCargada } from "../CardTile";
import type { ResolvedDeck, RuleCard } from "@/lib/deck-rules";
import { mazoParaRobar, robarMano, MANO_INICIAL, MANO_MINIMA } from "@/lib/hand-test";
import { estaBaneada } from "@/lib/erratas";
import type { Formato } from "@/lib/types";
import {
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
  CARD_RATIO,
  CONTORNO_CARTA,
  SECCION,
  VACIO,
} from "@/lib/ui";
import { cn } from "@/lib/utils";

interface HandTesterProps {
  res: ResolvedDeck;
  oroInicial: string | null;
  formato: Formato;
  onVer: (cardId: string) => void;
  className?: string;
}

/**
 * Probar una mano inicial: roba MANO_INICIAL cartas al azar del principal, sin
 * el oro inicial, y deja hacer mulligan (una carta menos cada vez).
 *
 * La logica vive en `src/lib/hand-test.ts`, con su test; aqui solo el estado de
 * la ronda. El azar es `Math.random`: para ver manos posibles sobra, no es un
 * juego con apuestas.
 */
export function HandTester({
  res,
  oroInicial,
  formato,
  onVer,
  className,
}: HandTesterProps) {
  const mazo = useMemo(() => mazoParaRobar(res, oroInicial), [res, oroInicial]);
  const porId = useMemo(() => {
    const m = new Map<string, RuleCard>();
    for (const { card } of res.principal) m.set(card.id, card);
    return m;
  }, [res]);

  const [mano, setMano] = useState<string[] | null>(null);
  const [tamano, setTamano] = useState(MANO_INICIAL);
  /** Sube en cada robo: cambia las claves y la mano nueva vuelve a entrar animada. */
  const [ronda, setRonda] = useState(0);

  const robar = (cuantas: number) => {
    setTamano(cuantas);
    setMano(robarMano(mazo, cuantas));
    setRonda((r) => r + 1);
  };

  const puedeMulligan = mano !== null && tamano > MANO_MINIMA;

  return (
    <section aria-labelledby="probar-mano" className={className}>
      <div className="flex flex-col items-center gap-1 text-center">
        <h2 id="probar-mano" className={cn(SECCION, "flex items-center gap-2")}>
          <Hand size={16} aria-hidden="true" className="text-accent" />
          Probar una mano
        </h2>
        <p className="text-muted text-[13px]">
          {MANO_INICIAL} cartas al azar de la baraja, sin el oro inicial. Cada mulligan
          vuelve a barajar y roba una menos.
        </p>
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => robar(MANO_INICIAL)}
          disabled={mazo.length === 0}
          className={BOTON_PRIMARIO}
        >
          {/* Una mano entera, la primera o una nueva. RotateCcw es el
              Mulligan, aqui al lado y en la mesa; Shuffle queda para barajar. */}
          <Hand size={14} aria-hidden="true" />
          {mano ? "Nueva mano" : "Robar mano"}
        </button>
        <button
          type="button"
          onClick={() => robar(tamano - 1)}
          disabled={!puedeMulligan}
          className={BOTON_SECUNDARIO}
        >
          <RotateCcw size={14} aria-hidden="true" />
          Mulligan{puedeMulligan ? ` (${tamano - 1})` : ""}
        </button>
      </div>

      {/* La mano se anuncia entera al robarla, no carta por carta. */}
      <div aria-live="polite" className="mt-5">
        {mazo.length === 0 ? (
          <p className="text-muted text-center text-[13px]">
            La baraja no tiene cartas para robar.
          </p>
        ) : mano === null ? (
          <p className={cn(VACIO, "rounded-card text-muted px-4 py-10 text-[13px]")}>
            Pulsa «Robar mano» para ver una mano inicial al azar.
          </p>
        ) : (
          <>
            <p className="text-muted mb-3 text-center text-[13px] tabular-nums">
              {tamano === MANO_INICIAL
                ? `Mano de ${mano.length} ${mano.length === 1 ? "carta" : "cartas"}`
                : `Mulligan: mano de ${mano.length} ${mano.length === 1 ? "carta" : "cartas"}`}
              {" · "}
              {mazo.length - mano.length} en el Mazo Castillo
            </p>
            <ul className="flex flex-wrap justify-center gap-2">
              {mano.map((id, i) => {
                const card = porId.get(id);
                if (!card) return null;
                return (
                  <li
                    key={`${ronda}-${i}`}
                    // Cuatro por fila en el telefono; desde `sm` caben las ocho en una.
                    className="aparece w-[calc(25%-0.375rem)] max-w-[88px] sm:w-[calc(12.5%-0.4375rem)]"
                  >
                    <button
                      type="button"
                      onClick={() => onVer(id)}
                      aria-label={["Ver " + card.nombre, ...marcasDe(card, formato)].join(
                        " · ",
                      )}
                      className={cn(
                        // El foco va en la propia carta: CONTORNO_CARTA solo
                        // lo pinta en un descendiente (has-focus-visible).
                        "border-line focus-visible:outline-brand-500 relative block w-full overflow-hidden border",
                        CONTORNO_CARTA,
                        "rounded-mini",
                      )}
                    >
                      <Image
                        src={card.thumb}
                        alt=""
                        width={200}
                        height={286}
                        onLoad={marcarCargada}
                        className={cn(
                          "imagen-carga w-full",
                          estaBaneada(card, formato) && "carta-baneada",
                        )}
                        style={{ aspectRatio: CARD_RATIO }}
                      />
                      <MarcoCarta card={card} formato={formato} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
