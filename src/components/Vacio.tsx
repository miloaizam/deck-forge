import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { VACIO } from "@/lib/ui";
import { cn } from "@/lib/utils";

interface VacioProps {
  /** Lo que se ve encima del titulo; cada vista elige el suyo. */
  icono: LucideIcon;
  titulo: ReactNode;
  /** El texto que explica, debajo del titulo. */
  texto?: ReactNode;
  /** La salida: un enlace o boton con `ENLACE`. */
  salida?: ReactNode;
  /** Cuando el vacio es lo unico de la pagina, su titulo es el `h1`. */
  encabezado?: "h1" | "h2";
  /** `alert` si el vacio cuenta un error que acaba de pasar. */
  role?: "alert";
  className?: string;
}

/**
 * Lo que se ve cuando una lista no tiene nada o algo no se pudo cargar: caja
 * punteada, icono, titulo, texto y salida, en ese orden y con los mismos
 * tamanos en todas las vistas. Antes cada vista armaba el suyo, unos con
 * icono y otros sin, el titulo en tres tamanos y la salida a distinta altura.
 *
 * Sin "use client": lo usan tambien las paginas del servidor (la mesa
 * apagada).
 */
export function Vacio({
  icono: Icono,
  titulo,
  texto,
  salida,
  encabezado,
  role,
  className,
}: VacioProps) {
  const Titulo = encabezado ?? "p";
  return (
    <div role={role} className={cn(VACIO, className)}>
      <Icono
        size={28}
        aria-hidden="true"
        className="text-muted mx-auto mb-4 opacity-60"
      />
      <Titulo className="text-ink text-lg">{titulo}</Titulo>
      {texto && (
        <div className="text-muted mx-auto mt-3 max-w-[46ch] leading-relaxed">
          {texto}
        </div>
      )}
      {salida && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[15px]">
          {salida}
        </div>
      )}
    </div>
  );
}
