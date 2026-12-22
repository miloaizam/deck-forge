"use client";

import { useState } from "react";
import { Minus, Plus, Swords, type LucideIcon } from "lucide-react";

import { ICONO_CONTADOR } from "./iconos";
import { VentanaMesa } from "./VentanaMesa";
import type { Accion } from "@/lib/mesa/apply";
import { CONTADORES, MAX_NOTA, type Contador, type Ficha } from "@/lib/mesa/table";
import { BOTON_ICONO_COMPACTO, BOTON_SECUNDARIO, TEXT_FIELD } from "@/lib/ui";

const NOMBRE_CONTADOR: Record<Contador, string> = {
  honor: "Contadores de Honor",
  conquista: "Contadores de Conquista",
  alimento: "Contadores de Alimento",
  generico: "Contadores genéricos",
};

interface DialogoMarcasProps {
  nombre: string;
  ficha: Pick<Ficha, "uid" | "contadores" | "fuerza" | "nota">;
  hacer: (accion: Accion) => void;
  onCerrar: () => void;
}

/**
 * Las marcas de una carta (DAR §10.12): contadores de Honor, Conquista y
 * Alimento y uno generico, el modificador de Fuerza hasta la Fase Final y
 * una nota para lo que cambia la carta (Convertir, Copia, el atributo). Cada
 * − y + es una accion: queda en el registro y se ve en la mesa al instante.
 */
export function DialogoMarcas({ nombre, ficha, hacer, onCerrar }: DialogoMarcasProps) {
  const [nota, setNota] = useState(ficha.nota);
  const fila = (
    clave: string,
    Icono: LucideIcon,
    etiqueta: string,
    valor: string,
    menos: () => void,
    mas: () => void,
    puedeBajar: boolean,
  ) => (
    <li key={clave} className="flex items-center justify-between gap-3">
      <span className="text-ink flex items-center gap-2 text-[14px]">
        <Icono size={16} aria-hidden="true" className="text-muted shrink-0" />
        {etiqueta}
      </span>
      <span className="flex items-center gap-2">
        <button
          type="button"
          onClick={menos}
          disabled={!puedeBajar}
          aria-label={`${etiqueta}: uno menos`}
          className={BOTON_ICONO_COMPACTO}
        >
          <Minus size={14} aria-hidden="true" />
        </button>
        <span className="text-ink w-8 text-center font-bold tabular-nums">{valor}</span>
        <button
          type="button"
          onClick={mas}
          aria-label={`${etiqueta}: uno más`}
          className={BOTON_ICONO_COMPACTO}
        >
          <Plus size={14} aria-hidden="true" />
        </button>
      </span>
    </li>
  );

  const cambio = nota.trim() !== ficha.nota;
  const guardar = () => hacer({ tipo: "nota", uid: ficha.uid, texto: nota });

  return (
    <VentanaMesa
      titulo={`Marcas de ${nombre}`}
      // Lo escrito no se pierde al cerrar: los contadores ya se aplican al
      // pulsarlos, y la nota tiene que portarse igual.
      onCerrar={() => {
        if (cambio) guardar();
        onCerrar();
      }}
      className="w-[min(26rem,92vw)]"
    >
      <ul className="mt-4 flex flex-col gap-2.5">
        {CONTADORES.map((c) => {
          const n = ficha.contadores[c] ?? 0;
          return fila(
            c,
            ICONO_CONTADOR[c],
            NOMBRE_CONTADOR[c],
            String(n),
            () => hacer({ tipo: "contador", uid: ficha.uid, contador: c, delta: -1 }),
            () => hacer({ tipo: "contador", uid: ficha.uid, contador: c, delta: 1 }),
            n > 0,
          );
        })}
        {fila(
          "fuerza",
          Swords,
          "Fuerza hasta la Fase Final",
          ficha.fuerza > 0 ? `+${ficha.fuerza}` : String(ficha.fuerza),
          () => hacer({ tipo: "fuerza", uid: ficha.uid, delta: -1 }),
          () => hacer({ tipo: "fuerza", uid: ficha.uid, delta: 1 }),
          true,
        )}
      </ul>
      <label className="mt-5 flex flex-col gap-1.5">
        <span className="text-muted text-[13px]">
          Nota (Convertir, Copia, el atributo…)
        </span>
        <input
          type="text"
          value={nota}
          maxLength={MAX_NOTA}
          onChange={(e) => setNota(e.target.value)}
          className={TEXT_FIELD}
        />
      </label>
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={guardar}
          disabled={!cambio}
          className={BOTON_SECUNDARIO}
        >
          Guardar nota
        </button>
      </div>
    </VentanaMesa>
  );
}
