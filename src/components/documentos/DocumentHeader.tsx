import Link from "next/link";
import type { ReactNode } from "react";

import { DocumentActions } from "./DocumentActions";
import type { Documento } from "@/lib/documentos";
import { TITULO_PAGINA } from "@/lib/ui";

/** La cabecera de la pagina de un documento: titulo, origen y el PDF. */
export function DocumentHeader({
  doc,
  titulo,
  bajada,
  origen,
  peso,
  children,
}: {
  doc: Documento;
  titulo: string;
  bajada: string;
  origen: string;
  peso: string;
  /** Lo que va bajo las acciones (la leyenda de colores, por ejemplo). */
  children?: ReactNode;
}) {
  return (
    <header>
      {/* El eyebrow es la vuelta, como en el detalle de una baraja: un enlace
          «‹ Documentos» encima repetia la misma palabra. */}
      <p className="eyebrow mb-3">
        <Link href="/documentos" className="hover:text-ink">
          Documentos
        </Link>
      </p>
      <h1 className={TITULO_PAGINA}>{titulo}</h1>
      <p className="text-muted mt-3 leading-relaxed">{bajada}</p>
      <p className="text-muted mt-2 text-[13px] leading-relaxed">{origen}</p>
      <DocumentActions doc={doc} nombre={titulo} peso={peso} className="mt-5" />
      {children}
    </header>
  );
}
