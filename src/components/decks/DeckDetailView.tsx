"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  Copy,
  Hammer,
  ImageDown,
  Layers,
  Link2,
  Save,
  Swords,
  Trash2,
} from "lucide-react";

import { Vacio } from "../Vacio";
import { DeckSections } from "./DeckSections";
import { CardModal } from "../CardModal";
import { ConfirmDialog } from "../ConfirmDialog";
import { CostCurve } from "../CostCurve";
import { HandTester } from "./HandTester";
import { descargarImagenDeBaraja } from "./deck-image";
import { ConCatalogo } from "../ConCatalogo";
import { DeckDetailSkeleton } from "../Skeleton";
import { toast } from "../toast";
import { copyPublicLink, copyShareLink } from "./actions";
import { DeckIssues } from "./DeckIssues";
import { FondoPortada } from "./FondoPortada";
import { registrarCopia } from "../nube/comunidad-api";
import { PublicaAcciones, usePublica } from "../nube/PublicaAcciones";
import { PublicarControl } from "../nube/PublicarControl";
import { Avatar } from "../nube/Avatar";
import { useNube } from "../nube/nube";
import { RequiereCuenta } from "../nube/RequiereCuenta";
import { useDecks, useHydrated } from "./use-decks";
import { useSharedCode } from "./use-shared-code";
import { agruparImpresiones } from "@/lib/card-order";
import { claveAfinidad, etiquetaAfinidad } from "@/lib/comunidad";
import {
  cartaDePortada,
  deckTitle,
  duplicateDeck,
  newDeckId,
  setCover,
} from "@/lib/deck";
import { decodeDeck } from "@/lib/deck-code";
import {
  indiceDe,
  deckStats,
  isLegal,
  resolveDeck,
  validateDeck,
  DECK_TOTAL,
} from "@/lib/deck-rules";
import { deleteDeck, mensajeNoGuardada, nombreLibre, saveDeck } from "@/lib/deck-storage";
import { NOMBRE_FORMATO } from "@/lib/formatos";
import { SECCIONES_DE_LA_BARAJA, type Card, type Deck, type Formato } from "@/lib/types";
import {
  BOTON_ICONO,
  BOTON_SECUNDARIO,
  ENLACE,
  HOVER_PELIGRO,
  PASTILLA,
  TITULO_PAGINA,
  PANEL,
} from "@/lib/ui";
import { cn } from "@/lib/utils";

interface DeckDetailViewProps {
  /** Las cartas con las erratas de un formato: las de la baraja que se mira. */
  deFormato: (f: Formato) => Card[];
}

/** Las dos tarjetas de analisis del final: mano de prueba y curva. */
const PANEL_ANALISIS = `${PANEL} flex flex-col`;

/**
 * Muestra una baraja, sea tuya (`?m=`), de un enlace compartido (`#d=`, o
 * `?d=` en los enlaces de antes) o publicada en la Comunidad (`?p=`, su
 * `public_id`).
 *
 * Es la unica forma de tener un detalle por baraja con `output: "export"`: una
 * ruta dinamica `/barajas/[id]` no puede existir, porque generateStaticParams no
 * conoce ids que se inventan en el navegador.
 */
export function DeckDetailView() {
  const params = useSearchParams();
  const compartida = useSharedCode();
  // Una baraja propia (`?m=`) pide cuenta; una compartida o publica, no.
  const ajena = compartida !== null || params.get("p") !== null;
  return (
    <RequiereCuenta
      para="ver tus barajas"
      esqueleto={<DeckDetailSkeleton />}
      libre={ajena}
    >
      <ConCatalogo esqueleto={<DeckDetailSkeleton />}>
        {(_, deFormato) => <DeckDetail deFormato={deFormato} />}
      </ConCatalogo>
    </RequiereCuenta>
  );
}

function DeckDetail({ deFormato }: DeckDetailViewProps) {
  const params = useSearchParams();
  const m = params.get("m");
  const p = params.get("p");
  const d = useSharedCode();
  const publica = usePublica(d ? null : p);

  /** Que carta se esta mirando en el modal. */
  const [vista, setVista] = useState<Card | null>(null);
  /** Borrar no tiene vuelta: se confirma en un modal aparte. */
  const [porBorrar, setPorBorrar] = useState(false);

  const router = useRouter();
  const decks = useDecks();
  const nube = useNube();
  const cargado = useHydrated();

  // Aparte y solo con `d`, para no volver a decodificar cada vez que cambia
  // el store (guardar la compartida lo cambia).
  const compartida = useMemo(() => (d ? decodeDeck(d) : null), [d]);

  /**
   * Con que id se guardo ya ESTE enlace desde esta pagina. `decodeDeck` inventa
   * un id en cada llamada, asi que no sirve para saber si ya se guardo: antes,
   * pulsar "Guardar" tres veces dejaba tres barajas iguales.
   */
  const guardadaComo = useRef<{ codigo: string; id: string } | null>(null);

  // La baraja se DERIVA de la URL y del store, sin estado propio ni efectos: asi
  // cambiar de ?m=a a ?m=b no deja pegado el anterior y no hay renders en
  // cascada. El codigo compartido manda si vienen los dos parametros.
  const { deck, error } = useMemo((): { deck: Deck | null; error: string } => {
    if (publica?.fase === "ok") return { deck: publica.baraja.datos, error: "" };
    if (publica?.fase === "error") return { deck: null, error: publica.mensaje };
    if (compartida) {
      return compartida.ok
        ? { deck: compartida.deck, error: "" }
        : { deck: null, error: compartida.mensaje };
    }
    if (m) {
      const guardado = decks.find((x) => x.id === m);
      return guardado
        ? { deck: guardado, error: "" }
        : { deck: null, error: "No se encontró esa baraja en este navegador." };
    }
    return { deck: null, error: "Este enlace no contiene ninguna baraja." };
  }, [m, compartida, decks, publica]);

  // La baraja se mira con la Banlist de su formato: sus marcos, sus Unicas y
  // lo que no cumple son los de ese formato.
  const formato: Formato = deck?.formato ?? "estandar";
  const cards = useMemo(() => deFormato(formato), [deFormato, formato]);
  const index = useMemo(() => indiceDe(cards, formato), [cards, formato]);
  const impresiones = useMemo(() => agruparImpresiones(cards), [cards]);

  /**
   * La portada se guarda al vuelo: la baraja sale del store, asi que escribirlo
   * basta para que la lista y esta vista se enteren. En una baraja compartida no
   * se ofrece —no hay nada guardado que actualizar—, y de eso se encarga el
   * `onPortada` que se le pasa (o no) a DeckSections.
   */
  const elegirPortada = (cardId: string | null) => {
    if (!deck) return;
    const r = saveDeck(setCover(deck, cardId));
    if (r !== "ok") toast(mensajeNoGuardada(r), "warning");
  };

  /** Lo que identifica a la baraja ajena que se mira: su enlace o su id publico. */
  const codigo = d ?? (publica?.fase === "ok" ? publica.baraja.public_id : null);

  const guardar = () => {
    if (!deck || !codigo) return;
    // Ya guardada desde aqui y todavia en la lista: no se vuelve a escribir.
    // Ni una copia nueva ni encima de la guardada, que pudo editarse despues
    // en otra pestana.
    const previa =
      guardadaComo.current?.codigo === codigo
        ? decks.find((x) => x.id === guardadaComo.current?.id)
        : undefined;
    if (previa) {
      toast(`Esta baraja ya está en Mis barajas como "${deckTitle(previa)}".`, "info");
      return;
    }
    // Una compartida puede llamarse como una tuya: entra como "X (copia)".
    const ahora = Date.now();
    const aGuardar = {
      ...deck,
      id: newDeckId(),
      nombre: nombreLibre(deck.nombre, decks),
      creado: ahora,
      actualizado: ahora,
    };
    const r = saveDeck(aGuardar);
    if (r === "ok") {
      guardadaComo.current = { codigo, id: aGuardar.id };
      toast(`Baraja "${deckTitle(aGuardar)}" guardada en Mis barajas.`, "success");
      // De la Comunidad: cuenta como copiada (una vez por persona con sesion).
      if (!d) void registrarCopia(codigo).catch(() => undefined);
    } else toast(mensajeNoGuardada(r), "warning");
  };

  if (!cargado || publica?.fase === "cargando") {
    // Esqueleto, no spinner: la baraja sale de la URL o de localStorage al montar.
    return <DeckDetailSkeleton />;
  }

  if (error || !deck) {
    return (
      <Vacio
        icono={Layers}
        titulo={error || "No hay ninguna baraja aquí."}
        salida={
          <Link href="/barajas" className={ENLACE}>
            Ver mis barajas
          </Link>
        }
      />
    );
  }

  const res = resolveDeck(deck, index);
  const stats = deckStats(res);
  const portada = cartaDePortada(deck, index.porId);
  const issues = validateDeck(deck, index);
  const legal = isLegal(issues);
  const compartido = Boolean(d) || publica !== null;
  const deLaComunidad = publica?.fase === "ok" ? publica.baraja : null;
  const verCarta = (cardId: string) =>
    setVista(cards.find((c) => c.id === cardId) ?? null);

  return (
    <div className="flex flex-col gap-5">
      {/* El nombre de la baraja ES el titulo de la pagina; a su lado, las
          mismas acciones que trae su tarjeta en /barajas. */}
      <PublicarControl
        deck={deck}
        legal={legal}
        afinidad={claveAfinidad(stats.afinidad)}
        activo={!compartido}
      >
        {({ control, detalle }) => (
          // Una grilla desde `sm`: los botones a la altura del titulo y lo
          // de la Comunidad (enlace, likes, copias) a la del subtitulo. El
          // orden del DOM es el del telefono, donde va todo en una columna.
          <header
            data-cabecera-acciones
            className="relative z-10 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-x-6"
          >
            {/* El `z-10` de la cabecera deja el menu de visibilidad sobre las
                cartas; sin el, el fondo la aislaba por debajo. */}
            {portada && (
              <FondoPortada
                src={portada.thumb}
                className="-inset-x-4 -top-7 -bottom-6 mask-x-from-90% mask-b-from-40% sm:-inset-x-6"
              />
            )}
            <p className="eyebrow mb-2 sm:col-start-1 sm:row-start-1">
              {deLaComunidad ? (
                <Link href="/comunidad" className="hover:text-ink">
                  Comunidad
                </Link>
              ) : compartido ? (
                // Un enlace compartido no es ninguna pagina de la navbar.
                "Baraja"
              ) : (
                <Link href="/barajas" className="hover:text-ink">
                  Mis barajas
                </Link>
              )}
            </p>

            {/* El formato va junto al titulo, en una pastilla: decide la Banlist
                con que se mira toda la pagina. */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:col-start-1 sm:row-start-2">
              <h1 className={TITULO_PAGINA}>{deckTitle(deck)}</h1>
              <span
                className={cn(
                  PASTILLA,
                  "bg-accent-soft text-accent px-2.5 py-1 text-[13px] font-semibold",
                )}
              >
                <Swords size={14} aria-hidden="true" />
                <span className="sr-only">Formato</span>
                {NOMBRE_FORMATO[deck.formato]}
              </span>
            </div>

            <div className="min-w-0 sm:col-start-1 sm:row-start-3">
              {deLaComunidad && (
                <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[14px]">
                  <Avatar ruta={deLaComunidad.avatar} lado={22} />
                  por{" "}
                  <span className="text-accent font-medium">{deLaComunidad.alias}</span>
                  <span className="text-muted">
                    {" · "}
                    {etiquetaAfinidad(claveAfinidad(stats.afinidad))}
                  </span>
                </p>
              )}

              {/* El conteo va bajo el titulo, que es lo que describe: el total y
                  cuantas de cada tipo, en el orden de la mesa. Solo la baraja,
                  como los contadores del constructor: el side va aparte. */}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] tabular-nums">
                <p className="text-ink font-semibold">
                  {stats.totalPrincipal}/{DECK_TOTAL} cartas
                  {stats.totalSide > 0 && (
                    <span className="text-muted font-normal">
                      {` · side ${stats.totalSide}`}
                    </span>
                  )}
                </p>
                {stats.totalPrincipal > 0 && (
                  <span aria-hidden="true" className="text-muted">
                    ·
                  </span>
                )}
                {stats.totalPrincipal > 0 && (
                  <ul className="flex flex-wrap gap-x-3 gap-y-1">
                    {SECCIONES_DE_LA_BARAJA.filter(
                      ({ tipo }) => stats.porTipo[tipo] > 0,
                    ).map(({ tipo, titulo }) => (
                      <li key={tipo} className="text-muted">
                        <span className="text-ink font-semibold">
                          {stats.porTipo[tipo]}
                        </span>{" "}
                        {stats.porTipo[tipo] === 1 ? tipo : titulo}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            {/* La descripcion es opcional: si esta vacia no deja hueco. */}
            {deck.descripcion.trim() !== "" && (
              <p className="text-muted mt-2 max-w-[60ch] text-[13px] leading-relaxed sm:col-start-1 sm:row-start-4">
                {deck.descripcion}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2 sm:col-start-2 sm:row-start-2 sm:mt-0 sm:justify-end">
              {compartido ? (
                <button type="button" onClick={guardar} className={BOTON_SECUNDARIO}>
                  <Save size={14} aria-hidden="true" />
                  Guardar en mis barajas
                </button>
              ) : (
                <Link href={`/constructor/?m=${deck.id}`} className={BOTON_SECUNDARIO}>
                  <Hammer size={14} aria-hidden="true" />
                  Editar
                </Link>
              )}
              {/* Las acciones sobre la baraja van en iconos, con su nombre
                    en el title y en aria-label; al final, Privada / Publica. */}
              <button
                type="button"
                onClick={() => descargarImagenDeBaraja(deck, res)}
                aria-label="Descargar como imagen"
                title="Descargar como imagen"
                className={BOTON_ICONO}
              >
                <ImageDown size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  void (deLaComunidad
                    ? copyPublicLink(deck, deLaComunidad.public_id)
                    : copyShareLink(deck))
                }
                aria-label="Copiar enlace"
                title="Copiar enlace"
                className={BOTON_ICONO}
              >
                <Link2 size={16} aria-hidden="true" />
              </button>
              {/* Like y reportar van junto al enlace en una baraja ajena. */}
              {deLaComunidad && !deLaComunidad.mia && (
                <PublicaAcciones baraja={deLaComunidad} />
              )}

              {/* Duplicar y borrar solo tienen sentido sobre una baraja tuya. */}
              {!compartido && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const copia = duplicateDeck(deck, nombreLibre(deck.nombre, decks));
                      const r = saveDeck(copia);
                      if (r === "ok") {
                        toast(
                          `Baraja duplicada como "${deckTitle(copia)}". La copia está en Mis barajas.`,
                          "success",
                        );
                      } else toast(mensajeNoGuardada(r, "duplicar"), "warning");
                    }}
                    aria-label="Duplicar la baraja"
                    title="Duplicar"
                    className={BOTON_ICONO}
                  >
                    <Copy size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPorBorrar(true)}
                    aria-label="Borrar la baraja"
                    title="Borrar"
                    className={cn(BOTON_ICONO, HOVER_PELIGRO)}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </>
              )}
              {control}
            </div>

            {(deLaComunidad?.mia || detalle) && (
              <div className="mt-3 flex flex-col items-start gap-2 sm:col-start-2 sm:row-start-3 sm:mt-1.5 sm:items-end">
                {deLaComunidad?.mia && <PublicaAcciones baraja={deLaComunidad} />}
                {detalle}
              </div>
            )}
          </header>
        )}
      </PublicarControl>

      {/* El estado solo aparece cuando hay algo que corregir: decirle "todo
          bien" a quien ya ve la baraja completa es ruido. Es el mismo
          componente del constructor, para que los dos digan lo mismo. */}
      {!legal && (
        <DeckIssues
          issues={issues}
          total={stats.totalPrincipal}
          vacia={res.principal.length === 0 && res.side.length === 0}
          formato={deck.formato}
        />
      )}

      <DeckSections
        res={res}
        formato={deck.formato}
        oroInicial={deck.oroInicial}
        portada={deck.portada}
        onPortada={compartido ? undefined : elegirPortada}
        onVer={verCarta}
      />

      {/* Al final, la vista partida en dos: probar una mano y la curva. Van
          aqui y no arriba porque son analisis de la baraja, no la baraja; y en
          dos tarjetas iguales, que la curva sola en una tarjeta angosta
          quedaba descolgada de todo lo demas. */}
      {res.principal.length > 0 && (
        <div className="grid gap-5 lg:grid-cols-2">
          <HandTester
            res={res}
            oroInicial={deck.oroInicial}
            formato={deck.formato}
            onVer={verCarta}
            className={PANEL_ANALISIS}
          />
          <CostCurve
            curva={stats.curva}
            oros={stats.porTipo.Oro}
            variante="tarjeta"
            barras="min-h-44 flex-1"
            className={PANEL_ANALISIS}
          />
        </div>
      )}

      {/* El mismo modal del catalogo, sin el boton de agregar: aqui la baraja ya
          esta armado y se viene a mirar la carta, no a cambiarla. */}
      <CardModal
        card={vista}
        onClose={() => setVista(null)}
        impresiones={vista ? impresiones.get(vista.identidad) : undefined}
        onChangeCard={setVista}
        formato={deck.formato}
      />

      <ConfirmDialog
        open={porBorrar}
        titulo="¿Borrar la baraja?"
        mensaje={
          nube.fase === "con-sesion"
            ? `"${deckTitle(deck)}" se borra de este navegador y de tu cuenta${nube.publicas[deck.id]?.publica ? ", y sale de la Comunidad" : ""}. No hay de dónde recuperarla.`
            : `"${deckTitle(deck)}" se borra de este navegador y no hay de dónde recuperarla.`
        }
        confirmar="Borrar la baraja"
        onConfirm={() => {
          deleteDeck(deck.id);
          // El aviso vive en el layout y sobrevive al cambio de pagina: se lee
          // al llegar a Mis barajas.
          toast(`Baraja "${deckTitle(deck)}" borrada.`, "delete");
          router.push("/barajas");
        }}
        onCancel={() => setPorBorrar(false)}
      />
    </div>
  );
}
