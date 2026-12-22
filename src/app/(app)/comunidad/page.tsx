import type { Metadata } from "next";

import { ComunidadView } from "@/components/nube/ComunidadView";
import { TITULO_PAGINA } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Comunidad",
  description: "Barajas públicas de otros jugadores del formato Escuelas Elementales.",
};

export default function ComunidadPage() {
  return (
    <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 pt-7 pb-10 sm:px-6">
      <p className="eyebrow mb-2">Comunidad</p>
      <h1 className={TITULO_PAGINA}>Barajas públicas</h1>
      <p className="text-muted mt-2 leading-relaxed">
        Las barajas publicadas por otros jugadores. Si tienes cuenta puedes copiarlas y
        darles like para que suban en la clasificación.
      </p>
      <ComunidadView />
    </main>
  );
}
