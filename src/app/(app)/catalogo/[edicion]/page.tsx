import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { CatalogView } from "@/components/CatalogView";
import { getCatalogPage } from "@/lib/cards";
import { findEdition, LOADED_EDITIONS } from "@/lib/editions";
import { TITULO_PAGINA } from "@/lib/ui";

/** Una pagina estatica por edicion ya cargada. */
export function generateStaticParams() {
  return LOADED_EDITIONS.map((e) => ({ edicion: e.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/catalogo/[edicion]">): Promise<Metadata> {
  const { edicion } = await params;
  const ed = findEdition(edicion);
  return {
    title: ed?.titulo ?? "Catálogo",
    description: `Cartas de la edición ${ed?.titulo ?? edicion} de Mitos y Leyendas.`,
  };
}

export default async function EdicionPage({ params }: PageProps<"/catalogo/[edicion]">) {
  const { edicion } = await params;
  const ed = findEdition(edicion);
  if (!ed?.cargada) notFound();

  const { inicial, total, facets } = await getCatalogPage(edicion);

  return (
    <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 pt-7 pb-10 sm:px-6">
      <p className="eyebrow mb-2">Catálogo</p>
      <h1 className={TITULO_PAGINA}>{ed.titulo}</h1>
      <p className="text-muted mt-2 leading-relaxed">
        {ed.titulo} tiene {total} cartas. Busca por nombre o texto de habilidad, o utiliza
        los filtros para una mejor búsqueda.
      </p>

      <div className="mt-6">
        <CatalogView inicial={inicial} total={total} facets={facets} edicion={edicion} />
      </div>
    </main>
  );
}
