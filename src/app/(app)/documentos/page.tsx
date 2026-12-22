import { Ban, BookOpenText, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { DocumentActions } from "@/components/documentos/DocumentActions";
import { DOCUMENTOS, type Documento } from "@/lib/documentos";
import { cartasDelDar, conceptosDelDar, reglasDelDar } from "@/lib/dar";
import { BANLISTS, DAR, FE_DE_ERRATAS, pesoDelPdf } from "@/lib/documentos-data";
import { PANEL, TARJETA_ENLACE, TITULO_PAGINA, TITULO_PANEL } from "@/lib/ui";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Documentos",
  description:
    "El Documento Actualizado de Reglas, la Fe de Erratas y las Banlists Estándar, VCR e Infantería del formato Escuelas Elementales de Mitos y Leyendas, para leer en el sitio y descargar.",
};

export default function DocumentosPage() {
  const cambiosDeHabilidad = FE_DE_ERRATAS.entradas.filter(
    (e) => e.cambio === "habilidad",
  ).length;

  return (
    <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 pt-7 pb-10 sm:px-6">
      <p className="eyebrow mb-2">Documentos</p>
      <h1 className={TITULO_PAGINA}>Reglas del formato</h1>
      <p className="text-muted mt-2 leading-relaxed">
        Léelos aquí o descárgalos en PDF. El DAR y la Fe de Erratas valen para los tres
        formatos; cada uno tiene su Banlist.
      </p>

      {/* Una sobre otra hasta xl. Desde ahi, arriba la Banlist de cada formato
          y debajo, a media pagina, el DAR y la Fe de Erratas, que valen para
          los tres: a tercios dejaban un hueco. */}
      <div className="mt-6 grid gap-5 xl:grid-cols-3">
        <Tarjeta
          doc={DOCUMENTOS.banlist}
          icono={<Ban size={20} aria-hidden="true" />}
          titulo="Banlist Estándar"
          descripcion="Todas las frecuencias: prohibidas, Únicas y erratas del formato."
          cifras={[
            [BANLISTS.estandar.prohibidas.length, "prohibidas"],
            [BANLISTS.estandar.unicas.length, "Únicas"],
            [BANLISTS.estandar.erratas.length, "erratas y ajustes"],
          ]}
        />
        <Tarjeta
          doc={DOCUMENTOS.banlistVcr}
          icono={<Ban size={20} aria-hidden="true" />}
          titulo="Banlist VCR"
          descripcion="Solo Vasallos, Cortesanos y Reales: prohibidas, Únicas y Errantes."
          cifras={[
            [BANLISTS.vcr.prohibidas.length, "prohibidas"],
            [BANLISTS.vcr.unicas.length, "Únicas"],
            [BANLISTS.vcr.errantes?.length ?? 0, "Errantes"],
          ]}
        />
        <Tarjeta
          doc={DOCUMENTOS.banlistInfanteria}
          icono={<Ban size={20} aria-hidden="true" />}
          titulo="Banlist Infantería"
          descripcion="Solo Vasallos y Cortesanos: prohibidas, Únicas y Errantes."
          cifras={[
            [BANLISTS.infanteria.prohibidas.length, "prohibidas"],
            [BANLISTS.infanteria.unicas.length, "Únicas"],
            [BANLISTS.infanteria.errantes?.length ?? 0, "Errantes"],
          ]}
        />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Tarjeta
          doc={DOCUMENTOS.dar}
          icono={<BookOpenText size={20} aria-hidden="true" />}
          titulo="Documento Actualizado de Reglas"
          descripcion="Cómo se juega, regla por regla: cartas, zonas, fases y conceptos."
          cifras={[
            [reglasDelDar(DAR), "reglas con letra"],
            [conceptosDelDar(DAR), "conceptos de juego"],
            [cartasDelDar(DAR).length, "cartas de ejemplo"],
          ]}
        />
        <Tarjeta
          doc={DOCUMENTOS.feDeErratas}
          icono={<FileText size={20} aria-hidden="true" />}
          titulo="Fe de Erratas"
          descripcion="El texto vigente de cada carta corregida, con el cambio resaltado."
          cifras={[
            [FE_DE_ERRATAS.entradas.length, "cartas corregidas"],
            [cambiosDeHabilidad, "de habilidad"],
            [
              FE_DE_ERRATAS.entradas.length - cambiosDeHabilidad,
              "de nombre, raza o frecuencia",
            ],
          ]}
        />
      </div>
    </main>
  );
}

function Tarjeta({
  doc,
  icono,
  titulo,
  descripcion,
  cifras,
}: {
  doc: Documento;
  icono: ReactNode;
  titulo: string;
  descripcion: string;
  cifras: [number, string][];
}) {
  const peso = pesoDelPdf(doc);
  const id = `doc-${doc.ruta.split("/").at(-1)}`;
  return (
    // Entera lleva a leerlo en el sitio, como la tarjeta de una baraja; los
    // botones del PDF van por encima del enlace estirado.
    <section
      aria-labelledby={id}
      className={cn(PANEL, TARJETA_ENLACE, "aparece flex flex-col")}
    >
      <div className="flex items-center gap-3">
        <span className="bg-accent-soft text-accent rounded-chip inline-flex size-10 items-center justify-center">
          {icono}
        </span>
        <h2 id={id} className={TITULO_PANEL}>
          <Link
            href={doc.ruta}
            // Sin ENLACE_TARJETA: su `truncate` cortaba «Documento Actualizado
            // de Reglas» en una tarjeta de un tercio.
            className="group-hover:text-accent focus-visible:outline-brand-500 rounded-chip transition-colors after:absolute after:inset-0 after:content-['']"
          >
            {titulo}
          </Link>
        </h2>
      </div>
      {/* El texto se escribe para medir lo mismo en toda la fila: asi las
          cifras quedan a la misma altura. */}
      <p className="text-muted mt-3 leading-relaxed">{descripcion}</p>

      <dl className="mt-5 grid grid-cols-3 gap-2">
        {cifras.map(([n, texto]) => (
          // El numero se ve arriba, pero en el HTML va despues de su nombre,
          // que es el orden que pide <dl> (dt y luego dd).
          <div
            key={texto}
            className="border-line bg-surface rounded-card flex flex-col-reverse justify-end border px-3 py-2.5"
          >
            <dt className="text-muted text-[12px] leading-snug">{texto}</dt>
            <dd className="text-ink text-2xl font-bold tabular-nums">{n}</dd>
          </div>
        ))}
      </dl>

      <DocumentActions
        doc={doc}
        nombre={titulo}
        peso={peso}
        enTarjeta
        className="relative z-10 mt-5 pt-1 xl:mt-auto xl:pt-5"
      />
    </section>
  );
}
