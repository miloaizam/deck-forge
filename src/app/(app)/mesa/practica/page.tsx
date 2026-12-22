import type { Metadata } from "next";

import { Swords } from "lucide-react";

import { Vacio } from "@/components/Vacio";
import { MesaPracticaView } from "@/components/mesa/MesaPracticaView";
import { MESA_ACTIVA } from "@/lib/mesa/activa";

export const metadata: Metadata = {
  title: "Mesa de práctica",
  description: "Prueba una de tus barajas moviendo sus cartas sobre una mesa.",
  robots: { index: false, follow: true },
};

/**
 * La mesa de practica en solitario (GAME.md, sesion 2): una baraja guardada
 * sobre la mesa, sin red y sin reglas. Apagada (`MESA_ACTIVA`), solo dice
 * que todavia no esta disponible y no trae el JavaScript de la mesa.
 */
export default function MesaPracticaPage() {
  return (
    <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 pt-7 pb-10 sm:px-6">
      {MESA_ACTIVA ? (
        <MesaPracticaView />
      ) : (
        <Vacio
          encabezado="h1"
          icono={Swords}
          titulo="Práctica en solitario"
          texto="Todavía no está disponible."
        />
      )}
    </main>
  );
}
