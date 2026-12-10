"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

import { BOTON_ICONO_LIBRE, MODAL, TITULO_PANEL } from "@/lib/ui";
import { cn } from "@/lib/utils";

interface VentanaMesaProps {
  titulo: string;
  /** Escape, la X o el fondo: cada ventana decide que significa cerrarla. */
  onCerrar: () => void;
  children: ReactNode;
  className?: string;
}

/**
 * El `<dialog>` modal de las ventanas de la mesa: mirar, buscar, marcas,
 * cuantas cartas. Se abre al montarse y avisa al cerrarse; quien lo usa lo
 * monta solo mientras hace falta, asi cada vez arranca con su estado limpio.
 *
 * Es la caja de los demas modales (`MODAL`): entra creciendo como confirmar,
 * con el mismo fondo borroso y el titulo en `TITULO_PANEL`.
 */
export function VentanaMesa({ titulo, onCerrar, children, className }: VentanaMesaProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const cerrar = useRef(onCerrar);
  const tituloId = useId();

  useEffect(() => {
    cerrar.current = onCerrar;
  }, [onCerrar]);

  useEffect(() => {
    const d = ref.current;
    const previo =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (d && !d.open) d.showModal();
    return () => {
      if (d?.open) d.close();
      // Al desmontarse, el dialogo ya salio del DOM y el navegador no devuelve
      // el foco: vuelve a quien lo abrio, como en MenuMesa.
      const perdido = !document.activeElement || document.activeElement === document.body;
      if (perdido && previo?.isConnected) previo.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={tituloId}
      onCancel={(e) => {
        e.preventDefault();
        cerrar.current();
      }}
      className={cn(
        MODAL,
        "panel-crece rounded-panel m-auto max-h-[85vh] w-[min(56rem,92vw)] border p-5 sm:p-6",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id={tituloId} className={TITULO_PANEL}>
          {titulo}
        </h2>
        <button
          type="button"
          onClick={() => cerrar.current()}
          aria-label="Cerrar"
          title="Cerrar"
          className={BOTON_ICONO_LIBRE}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
