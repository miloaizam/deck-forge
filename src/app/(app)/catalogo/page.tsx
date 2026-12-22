import type { Metadata } from "next";

import { CatalogView } from "@/components/CatalogView";
import { getCatalogPage } from "@/lib/cards";
import { TITULO_PAGINA } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Catálogo",
  description:
    "Todas las cartas del formato Escuelas Elementales de Mitos y Leyendas, con búsqueda y filtros.",
};

export default async function CatalogoPage() {
  // Corre en tiempo de build: la primera pagina queda prerenderizada en el
  // HTML y el resto lo baja el navegador.
  const { inicial, total, facets } = await getCatalogPage();

  return (
    <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 pt-7 pb-10 sm:px-6">
      <p className="eyebrow mb-2">Catálogo</p>
      <h1 className={TITULO_PAGINA}>Todas las cartas</h1>
      <p className="text-muted mt-2 leading-relaxed">
        {total} cartas del formato. Busca por nombre o texto de habilidad, o afina con los
        filtros.
      </p>

      <div className="mt-6">
        <CatalogView inicial={inicial} total={total} facets={facets} />
      </div>
    </main>
  );
}
