import { Download, ExternalLink } from "lucide-react";

import type { Documento } from "@/lib/documentos";
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, BOTON_SECUNDARIO_COMPACTO } from "@/lib/ui";
import { cn } from "@/lib/utils";

/**
 * Lo que se puede hacer con un documento: leerlo en el sitio, abrir el PDF
 * con el visor del navegador o bajarlo.
 *
 * El PDF no se incrusta: la CSP lleva `object-src 'none'` y
 * `frame-ancestors 'none'`, asi que ni `<embed>` ni `<iframe>` (seguridad #11
 * de CLAUDE.md). La lectura en el sitio es la pagina HTML, dibujada con los
 * mismos datos; "Abrir" lo deja en manos del visor del navegador, en otra
 * pestana.
 *
 * En las tarjetas de /documentos (`enTarjeta`) la tarjeta entera lleva a
 * leerlo en el sitio, asi que quedan los dos del PDF, compactos y sin
 * primario: de a tres por fila, cinco primarios competian entre si.
 */
export function DocumentActions({
  doc,
  nombre,
  peso,
  enTarjeta = false,
  className,
}: {
  doc: Documento;
  /** El nombre del documento, para las etiquetas accesibles. */
  nombre: string;
  peso: string;
  enTarjeta?: boolean;
  className?: string;
}) {
  const BOTON = enTarjeta ? BOTON_SECUNDARIO_COMPACTO : BOTON_SECUNDARIO;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center",
        enTarjeta ? "gap-1.5" : "gap-2",
        className,
      )}
    >
      <a href={doc.pdf} target="_blank" rel="noopener noreferrer" className={BOTON}>
        {/* Sin aria-label: el nombre accesible tiene que contener el texto que
            se ve (WCAG 2.5.3). Lo que falta para un lector va en sr-only. */}
        <ExternalLink size={14} aria-hidden="true" />
        Abrir PDF
        <span className="sr-only"> de {nombre} en una pestaña nueva</span>
      </a>
      <a href={doc.pdf} download className={enTarjeta ? BOTON : BOTON_PRIMARIO}>
        <Download size={14} aria-hidden="true" />
        Descargar
        <span className="sr-only"> el PDF de {nombre}</span>
        <span
          className={cn(
            "tabular-nums",
            enTarjeta ? "text-muted text-[12px]" : "text-white/90",
          )}
        >
          · {peso}
        </span>
      </a>
    </div>
  );
}
