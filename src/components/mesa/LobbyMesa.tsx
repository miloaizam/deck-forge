"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DoorOpen, LogIn, Plus, User } from "lucide-react";

import { AutoHeight } from "../AutoHeight";
import { Select } from "../Select";
import { crearSala, mensajeDeSala, misSalas, unirseASala } from "./sala-api";
import { NOMBRE_FORMATO } from "@/lib/formatos";
import {
  esFormato,
  MEJOR_DE,
  NOMBRE_ESTADO_SALA,
  normalizarCodigo,
  type MejorDe,
  type Sala,
} from "@/lib/mesa/sala";
import { FORMATOS, type Formato } from "@/lib/types";
import {
  AVISO_EN_LINEA,
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
  TEXT_FIELD,
  TITULO_PAGINA,
  PANEL,
  TITULO_PANEL,
  CODIGO_SALA,
  ROTULO,
} from "@/lib/ui";
import { cn } from "@/lib/utils";

const CAJA = `${PANEL} flex flex-col gap-4`;

/**
 * La entrada de la mesa: crear una sala (formato y mejor de 3 o 5), unirse
 * con un codigo, practicar en solitario y volver a las salas abiertas.
 */
export function LobbyMesa({ codigoInicial }: { codigoInicial: string | null }) {
  const router = useRouter();
  const [formato, setFormato] = useState<Formato>("estandar");
  const [mejorDe, setMejorDe] = useState<MejorDe>(3);
  const [codigo, setCodigo] = useState(codigoInicial ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [salas, setSalas] = useState<Sala[] | null>(null);

  useEffect(() => {
    let vivo = true;
    misSalas()
      .then((l) => vivo && setSalas(l))
      .catch(() => vivo && setSalas([]));
    return () => {
      vivo = false;
    };
  }, []);

  async function crear() {
    setOcupado(true);
    setError(null);
    try {
      const { id } = await crearSala(formato, mejorDe);
      router.push(`/mesa/?s=${id}`);
    } catch (e) {
      setError(mensajeDeSala(e));
      setOcupado(false);
    }
  }

  async function unirse() {
    const limpio = normalizarCodigo(codigo);
    if (!limpio) {
      setError("El código tiene seis letras y números.");
      return;
    }
    setOcupado(true);
    setError(null);
    try {
      const id = await unirseASala(limpio);
      router.push(`/mesa/?s=${id}`);
    } catch (e) {
      setError(mensajeDeSala(e));
      setOcupado(false);
    }
  }

  return (
    <section aria-labelledby="mesa-titulo" className="flex flex-col">
      {/* La cabecera de las demas paginas (Mis barajas, la Comunidad…). */}
      <div className="mb-10">
        <p className="eyebrow mb-3">Mesa</p>
        <h1 id="mesa-titulo" className={TITULO_PAGINA}>
          Salas de juego
        </h1>
        <p className="text-muted mt-3 leading-relaxed">
          Crea una sala y comparte su código, o únete a la de otra persona.
        </p>
      </div>

      {/* Volver a una partida es lo mas urgente: va primero, y solo si hay. El
          alto se anima, para que al llegar no empuje de golpe lo de abajo. */}
      <AutoHeight className={cn(salas?.length && "pb-10")}>
        {salas && salas.length > 0 && (
          <section aria-labelledby="mesa-abiertas" className="aparece">
            <h2 id="mesa-abiertas" className={TITULO_PANEL}>
              Tus salas abiertas
            </h2>
            <ul className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {salas.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/mesa/?s=${s.id}`}
                    className={cn(
                      BOTON_SECUNDARIO,
                      "bg-panel h-auto w-full flex-wrap justify-between gap-y-1 py-3.5",
                    )}
                  >
                    <span className={cn(CODIGO_SALA, "text-ink flex items-center gap-2")}>
                      <DoorOpen size={16} aria-hidden="true" className="text-accent" />
                      {s.codigo}
                    </span>
                    <span className="text-muted text-[13px]">
                      {NOMBRE_FORMATO[s.formato]} · al mejor de {s.mejor_de} ·{" "}
                      {NOMBRE_ESTADO_SALA[s.estado]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </AutoHeight>

      <div className="flex flex-col gap-4">
        {error && (
          <p
            role="alert"
            className={cn(AVISO_EN_LINEA, "border-warning/60 bg-warning-soft text-ink")}
          >
            {error}
          </p>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className={CAJA}>
            <h2 className={TITULO_PANEL}>Crear una sala</h2>
            <Select
              label="Formato"
              requerido
              value={formato}
              options={[...FORMATOS]}
              onChange={(v) => esFormato(v) && setFormato(v)}
              format={(v) => (esFormato(v) ? NOMBRE_FORMATO[v] : v)}
            />
            <Select
              label="Serie"
              requerido
              value={String(mejorDe)}
              options={MEJOR_DE.map(String)}
              onChange={(v) => setMejorDe(v === "5" ? 5 : 3)}
              format={(v) => `Al mejor de ${v}`}
            />
            {/* Lo principal del lobby: un solo primario (DESIGN.md §6). */}
            <button
              type="button"
              onClick={crear}
              disabled={ocupado}
              className={cn(BOTON_PRIMARIO, "mt-auto")}
            >
              <Plus size={16} aria-hidden="true" />
              Crear sala
            </button>
          </div>

          <form
            className={CAJA}
            onSubmit={(e) => {
              e.preventDefault();
              void unirse();
            }}
          >
            <h2 className={TITULO_PANEL}>Unirse con un código</h2>
            <label className="flex flex-col gap-1.5">
              <span className={ROTULO}>Código de la sala</span>
              <input
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                maxLength={12}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="ABC234"
                className={cn(TEXT_FIELD, CODIGO_SALA, "text-lg uppercase")}
              />
            </label>
            <button
              type="submit"
              disabled={ocupado}
              className={cn(BOTON_SECUNDARIO, "mt-auto")}
            >
              <LogIn size={16} aria-hidden="true" />
              Unirse
            </button>
          </form>

          {/* Tercera columna desde lg; en md, a todo el ancho bajo las dos. */}
          <div className={cn(CAJA, "md:col-span-2 lg:col-span-1")}>
            <h2 className={TITULO_PANEL}>Solitario</h2>
            <p className="text-muted text-[14px] leading-relaxed">
              Juega una de tus barajas sin rival, con la misma mesa, para probar manos y
              ensayar tus primeros turnos.
            </p>
            <Link href="/mesa/practica/" className={cn(BOTON_SECUNDARIO, "mt-auto")}>
              <User size={16} aria-hidden="true" />
              Practicar
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
