"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Megaphone, Sparkles, TrendingUp, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { NOVEDADES, type Novedad, type TipoNovedad } from "@/lib/novedades";
import { BOTON_SECUNDARIO, PASTILLA, ROTULO, TITULO_PANEL, TARJETA } from "@/lib/ui";
import { cn } from "@/lib/utils";

/**
 * Cuantas entradas trae cada tanda. La linea de tiempo solo crece: con el
 * sitio vivo la lista pasa de treinta y la pagina se hacia eterna. Se muestra
 * una tanda y "Ver mas" suma la siguiente, no el resto de golpe.
 */
const POR_TANDA = 6;

/** Icono y texto de cada tipo: el color nunca es el unico indicador. */
const ESTILO: Record<TipoNovedad, { Icon: LucideIcon; clase: string }> = {
  Novedad: { Icon: Sparkles, clase: "text-accent bg-accent-soft border-transparent" },
  Mejora: { Icon: TrendingUp, clase: "text-ink border-line" },
  Arreglo: { Icon: Wrench, clase: "text-muted border-line" },
  Aviso: { Icon: Megaphone, clase: "text-ink border-brand-500" },
};

// La fecha se lee como mediodia UTC y se formatea en UTC: asi "2026-09-26" no
// se corre al 25 por la zona horaria de la maquina que construye.
const FECHA = new Intl.DateTimeFormat("es-CL", { dateStyle: "long", timeZone: "UTC" });
const formatear = (fecha: string) => FECHA.format(new Date(`${fecha}T12:00:00Z`));

const MES = new Intl.DateTimeFormat("es-CL", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const nombreMes = (fecha: string) => {
  const t = MES.format(new Date(`${fecha}T12:00:00Z`));
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** Los meses del indice: cuantas entradas tiene cada uno y donde empieza. */
const MESES = NOVEDADES.reduce<
  { mes: string; nombre: string; cuenta: number; desde: number }[]
>((lista, n, i) => {
  const mes = n.fecha.slice(0, 7);
  const ultimo = lista.at(-1);
  if (ultimo?.mes === mes) ultimo.cuenta++;
  else lista.push({ mes, nombre: nombreMes(n.fecha), cuenta: 1, desde: i });
  return lista;
}, []);

/** Agrupa por fecha conservando el orden: de la mas nueva a la mas antigua. */
function porFecha(lista: Novedad[]): [string, Novedad[]][] {
  const grupos = new Map<string, Novedad[]>();
  for (const n of lista) grupos.set(n.fecha, [...(grupos.get(n.fecha) ?? []), n]);
  return [...grupos];
}

/**
 * La linea de tiempo de /novedades, por tandas.
 *
 * Es una isla de cliente solo por el "Ver mas": la primera tanda sale en el
 * HTML estatico, como antes. Las fechas se agrupan sobre lo que esta a la
 * vista, asi que una fecha partida entre dos tandas se completa sola al
 * cargar la siguiente, sin repetir su titulo.
 */
export function NovedadesTimeline() {
  const [visibles, setVisibles] = useState(POR_TANDA);
  const lista = useRef<HTMLOListElement>(null);
  /** Desde que entrada hay que enfocar tras cargar una tanda; null al inicio. */
  const [enfocar, setEnfocar] = useState<number | null>(null);
  /** El mes al que saltar cuando su tanda ya este pintada. */
  const [ir, setIr] = useState<string | null>(null);

  const indice = useMemo(() => new Map(NOVEDADES.map((n, i) => [n, i])), []);
  const grupos = porFecha(NOVEDADES.slice(0, visibles));
  const quedan = NOVEDADES.length - visibles;

  // El foco va a la primera entrada nueva: con teclado o lector de pantalla,
  // "Ver mas" no deja a nadie al final de la lista sin saber que aparecio.
  useEffect(() => {
    if (enfocar === null) return;
    lista.current
      ?.querySelector<HTMLElement>(`[data-n="${enfocar}"]`)
      ?.focus({ preventScroll: false });
  }, [enfocar]);

  // El ancla nativa salta sola; aqui solo cuando el mes no estaba pintado.
  useEffect(() => {
    if (ir !== null) window.location.hash = `mes-${ir}`;
  }, [ir]);

  return (
    <div className="mt-10 lg:grid lg:grid-cols-[minmax(0,760px)_14rem] lg:items-start lg:gap-12">
      <div>
        {/* La linea es el borde izquierdo de la lista; cada fecha lleva un punto
          encima de ella. El primero, el mas reciente, es el unico con brillo. */}
        <ol ref={lista} className="border-line ml-2 border-l">
          {grupos.map(([fecha, entradas], i) => (
            <li
              key={fecha}
              // La primera fecha de cada mes es el destino de su entrada del indice.
              id={
                fecha.slice(0, 7) !== grupos[i - 1]?.[0].slice(0, 7)
                  ? `mes-${fecha.slice(0, 7)}`
                  : undefined
              }
              className="relative scroll-mt-24 pb-10 pl-7 last:pb-0"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "ring-bg absolute top-1 -left-[7px] size-3.5 rounded-full ring-4",
                  i === 0 ? "bg-brand-600 shadow-glow" : "bg-line",
                )}
              />
              <h2 className={TITULO_PANEL}>
                <time dateTime={fecha}>{formatear(fecha)}</time>
              </h2>

              <ul className="mt-4 flex flex-col gap-3">
                {entradas.map((n) => {
                  const { Icon, clase } = ESTILO[n.tipo];
                  // La mas reciente de todas lleva el borde violeta y su
                  // etiqueta: el color solo no puede ser el unico indicador.
                  const ultima = n === NOVEDADES[0];
                  return (
                    <li
                      key={n.titulo}
                      data-n={indice.get(n)}
                      // Enfocable por codigo: al pulsar "Ver mas" el foco salta
                      // a la primera entrada nueva.
                      tabIndex={-1}
                      className={cn(
                        TARJETA,
                        "aparece",
                        ultima && "border-brand-500 shadow-halo",
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={cn(PASTILLA, "gap-1.5 border", clase)}>
                          <Icon size={12} aria-hidden="true" />
                          {n.tipo}
                        </span>
                        <span className="text-muted text-[12px] font-medium tabular-nums">
                          v{n.version}
                        </span>
                        {ultima && (
                          <span className="text-accent text-[12px] font-medium">
                            Lo más reciente
                          </span>
                        )}
                      </div>
                      <h3 className="text-ink mt-2 text-[16px] font-semibold">
                        {n.titulo}
                      </h3>
                      <div className="text-muted mt-1.5 flex flex-col gap-2 text-[14px] leading-relaxed">
                        {n.texto.map((parrafo) => (
                          <p key={parrafo}>{parrafo}</p>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ol>

        {quedan > 0 && (
          <div className="mt-8 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEnfocar(visibles);
                setVisibles((v) => v + POR_TANDA);
              }}
              className={BOTON_SECUNDARIO}
            >
              <ChevronDown size={14} aria-hidden="true" />
              Ver más
            </button>
            <p className="text-muted text-[12px] tabular-nums">
              Mostrando {visibles} de {NOVEDADES.length}
            </p>
          </div>
        )}
      </div>

      {/* Solo en escritorio: en el telefono no hay costado y la lista va por tandas. */}
      <nav aria-label="Por mes" className="sticky top-24 hidden lg:block">
        <p className={cn(ROTULO, "mb-3 px-2")}>Por mes</p>
        <ol className="flex flex-col gap-0.5 text-[14px]">
          {MESES.map(({ mes, nombre, cuenta, desde }) => (
            <li key={mes}>
              <a
                href={`#mes-${mes}`}
                onClick={(e) => {
                  if (desde < visibles) return;
                  e.preventDefault();
                  setVisibles(Math.ceil((desde + 1) / POR_TANDA) * POR_TANDA);
                  setIr(mes);
                }}
                className="rounded-chip text-muted hover:text-ink hover:outline-brand-500 flex gap-2 px-2 py-1.5 leading-snug transition-colors hover:outline-2 hover:outline-offset-2"
              >
                {nombre}
                <span className="ml-auto pl-2 text-[12px] tabular-nums">{cuenta}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
