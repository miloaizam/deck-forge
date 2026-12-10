"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronDown, CircleHelp, Search, SearchX, Sparkles, X } from "lucide-react";

import { Skeleton } from "./Skeleton";
import { Vacio } from "./Vacio";
import type { FaqSection, Segmento } from "@/lib/faq";
import {
  BOTON_ICONO_LIBRE,
  TITULO_PANEL,
  ROTULO,
  MODAL,
  CHEVRON,
  TEXT_FIELD,
} from "@/lib/ui";
import { cn } from "@/lib/utils";

/**
 * Ayuda del sitio: un signo de pregunta en la navbar que abre un panel lateral
 * con las preguntas frecuentes.
 *
 * El panel es un <dialog> nativo, como CardModal y ConfirmDialog: trae foco
 * atrapado, cierre con Esc y devolucion del foco al boton que lo abrio, sin
 * librerias. Cada pregunta es un <details>, que se despliega con teclado y
 * lector de pantalla sin codigo propio. Todas comparten `name`, y eso las
 * vuelve un acordeon exclusivo: al abrir una, el navegador cierra la que
 * estuviera abierta. Tampoco hace falta codigo para eso.
 *
 * Solo esta en la navbar: la portada no la lleva, a proposito.
 *
 * Las preguntas (`faq.ts`) se bajan al abrir la ayuda, o antes, al pasar el
 * cursor o el foco por el boton. Iban en el JavaScript y en el HTML de todas
 * las paginas —unas treinta y cinco respuestas dentro de un dialogo cerrado— para
 * que casi nadie las abriera. Mientras llegan, el panel muestra su silueta.
 */

interface Ayuda {
  FAQ: FaqSection[];
  segmentos: (texto: string) => Segmento[];
  buscarEnAyuda: (consulta: string, faq: FaqSection[]) => FaqSection[];
}

/** Uno solo para toda la sesion: abrir la ayuda dos veces no la vuelve a pedir. */
let pedido: Promise<Ayuda> | null = null;
const cargarAyuda = () => (pedido ??= import("@/lib/faq"));

/**
 * Un texto de la ayuda con sus palabras clave (`**asi**` en faq.ts) en negrita
 * violeta. Se arma con nodos de texto y <strong>: nada de HTML crudo. El
 * violeta es `text-accent`, el mismo de las keywords de las cartas, que en el
 * tema claro se oscurece para seguir siendo legible.
 */
function Marcado({ texto, segmentos }: { texto: string; segmentos: Ayuda["segmentos"] }) {
  return segmentos(texto).map((s, i) =>
    s.destacado ? (
      <strong key={i} className="text-accent font-semibold">
        {s.texto}
      </strong>
    ) : (
      s.texto
    ),
  );
}

export function HelpButton() {
  const ref = useRef<HTMLDialogElement>(null);
  const cerrar = () => ref.current?.close();
  const [ayuda, setAyuda] = useState<Ayuda | null>(null);
  const [consulta, setConsulta] = useState("");
  const secciones = ayuda?.buscarEnAyuda(consulta, ayuda.FAQ);
  const encontradas = secciones?.reduce((n, s) => n + s.items.length, 0) ?? 0;
  const buscando = consulta.trim() !== "";
  const precargar = () => {
    if (!ayuda) void cargarAyuda().then(setAyuda, () => (pedido = null));
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          precargar();
          ref.current?.showModal();
        }}
        onPointerEnter={precargar}
        onFocus={precargar}
        aria-haspopup="dialog"
        aria-label="Ayuda y preguntas frecuentes"
        title="Ayuda"
        // Mismo trato que el boton de tema, que va justo al lado: sin caja en
        // reposo, el aro solo al apuntar o enfocar.
        className={cn(BOTON_ICONO_LIBRE, "rounded-full")}
      >
        <CircleHelp size={16} aria-hidden="true" />
      </button>

      <dialog
        ref={ref}
        aria-labelledby="ayuda-titulo"
        // Un clic en el fondo oscuro cierra: el contenido llena el dialogo
        // entero, asi que el target solo es el dialogo fuera del panel.
        onClick={(e) => {
          if (e.target === ref.current) cerrar();
        }}
        className={cn(
          MODAL,
          "panel-derecha sm:rounded-l-panel m-0 ml-auto h-dvh max-h-dvh w-[min(30rem,100vw)] max-w-none border-l",
        )}
      >
        <div className="flex h-full flex-col">
          {/* Un <div> y no un <header>: el panel vive dentro de la navbar, y un
              <header> ahi seria un segundo landmark "banner" anidado. */}
          <div className="border-line flex items-center justify-between gap-3 border-b px-5 py-3">
            <div>
              <p className="eyebrow text-[11px]">Preguntas frecuentes</p>
              <h2 id="ayuda-titulo" className={TITULO_PANEL}>
                Ayuda
              </h2>
            </div>
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar la ayuda"
              className={BOTON_ICONO_LIBRE}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <div role="search" className="border-line relative border-b px-5 py-3">
            <Search
              size={16}
              aria-hidden="true"
              className="text-muted pointer-events-none absolute top-1/2 left-8.5 -translate-y-1/2"
            />
            <input
              type="search"
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              placeholder="Buscar en la ayuda…"
              aria-label="Buscar en la ayuda"
              className={cn(TEXT_FIELD, "pl-10")}
            />
            <p role="status" className="sr-only">
              {buscando && ayuda
                ? `${encontradas} ${encontradas === 1 ? "pregunta" : "preguntas"}`
                : ""}
            </p>
          </div>

          <div className="scrollbar-slim flex-1 overflow-y-auto px-5 py-4">
            {!ayuda && (
              <div aria-hidden="true" className="flex flex-col gap-4">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-5 w-full" />
                ))}
              </div>
            )}
            {buscando && secciones?.length === 0 && (
              <Vacio
                icono={SearchX}
                titulo={`Ninguna pregunta habla de «${consulta.trim()}»`}
                texto="Prueba con otra palabra, como «side», «colección» o «enlace»."
                className="mb-6"
              />
            )}
            {ayuda &&
              secciones?.map((seccion) => (
                <section key={seccion.titulo} className="mb-6">
                  <h3 className={cn(ROTULO, "mb-1")}>{seccion.titulo}</h3>
                  <div className="divide-line divide-y">
                    {seccion.items.map((item) => (
                      <details
                        key={item.pregunta}
                        name="faq"
                        className="desplegable group"
                      >
                        <summary className="focus-visible:outline-brand-500 hover:text-accent flex cursor-pointer list-none items-center justify-between gap-3 rounded py-3 text-[15px] font-medium transition-colors [&::-webkit-details-marker]:hidden">
                          {item.pregunta}
                          <ChevronDown
                            size={16}
                            aria-hidden="true"
                            className={cn(CHEVRON, "group-open:rotate-180")}
                          />
                        </summary>
                        <div className="text-muted flex flex-col gap-2 pb-4 text-[14px] leading-relaxed">
                          {item.respuesta.map((parrafo) => (
                            <p key={parrafo}>
                              <Marcado texto={parrafo} segmentos={ayuda.segmentos} />
                            </p>
                          ))}
                          {item.lista && (
                            <ul className="flex list-disc flex-col gap-1 pl-5">
                              {item.lista.map((linea) => (
                                <li key={linea}>
                                  <Marcado texto={linea} segmentos={ayuda.segmentos} />
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </details>
                    ))}
                  </div>
                </section>
              ))}

            <Link
              href="/novedades"
              onClick={cerrar}
              className="border-line hover:outline-brand-500 focus-visible:outline-brand-500 rounded-card text-muted hover:text-ink flex items-center gap-2 border px-4 py-3 text-[14px] transition-colors hover:outline-2 hover:outline-offset-2"
            >
              <Sparkles size={14} aria-hidden="true" className="text-accent" />
              ¿Qué cambió últimamente? Mira las novedades
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
