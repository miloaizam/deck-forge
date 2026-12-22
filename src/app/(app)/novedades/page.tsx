import type { Metadata } from "next";

import { NovedadesTimeline } from "@/components/NovedadesTimeline";
import { TITULO_PAGINA } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Novedades",
  description: "Lo que ha cambiado en DeckForge, de lo más nuevo a lo más antiguo.",
};

export default function NovedadesPage() {
  return (
    <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 pt-7 pb-10 sm:px-6">
      <p className="eyebrow mb-2">Novedades</p>
      <h1 className={TITULO_PAGINA}>Lo nuevo en DeckForge</h1>
      <p className="text-muted mt-2 leading-relaxed">
        Los cambios importantes de DeckForge para que estés siempre al día.
      </p>

      <NovedadesTimeline />
    </main>
  );
}
