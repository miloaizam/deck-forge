"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  FileText,
  Layers,
  Library,
  LibraryBig,
  Menu,
  Sparkles,
  Swords,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { HelpButton } from "./HelpButton";
import { AccountButton } from "./nube/AccountButton";
import { useConCuenta } from "./nube/use-con-cuenta";
import { ThemeToggle } from "./ThemeToggle";
import { MESA_ACTIVA } from "@/lib/mesa/activa";
import { NUBE_ACTIVA } from "@/lib/supabase-config";
import { BOTON_ICONO, BOTON_ICONO_LIBRE } from "@/lib/ui";
import { cn } from "@/lib/utils";

interface NavLink {
  href: string;
  label: string;
  Icon: LucideIcon;
  /** Lo personal: sin cuenta no se muestra (`useConCuenta`). */
  privado?: boolean;
  /** Otras rutas que son parte de la seccion y la marcan activa. */
  tambien?: string[];
}

/**
 * La Comunidad solo existe con las cuentas encendidas (`supabase-config.ts`),
 * y la Mesa, con la mesa encendida (`mesa/activa.ts`); pide cuenta.
 *
 * Seis enlaces como mucho (decision del proyecto, 27-11-2026). El Constructor
 * no va: se entra desde Mis barajas («Armar una baraja», «Editar») y es parte
 * de esa seccion. A Novedades se llega desde la ayuda (HelpButton).
 */
const LINKS: NavLink[] = [
  { href: "/catalogo", label: "Catálogo", Icon: LibraryBig },
  {
    href: "/barajas",
    label: "Mis barajas",
    Icon: Layers,
    privado: true,
    tambien: ["/constructor"],
  },
  { href: "/coleccion", label: "Colección", Icon: Library, privado: true },
  ...(NUBE_ACTIVA ? [{ href: "/comunidad", label: "Comunidad", Icon: Users }] : []),
  ...(MESA_ACTIVA ? [{ href: "/mesa", label: "Mesa", Icon: Swords, privado: true }] : []),
  { href: "/documentos", label: "Documentos", Icon: FileText },
];

/**
 * `/catalogo` tambien queda activo dentro de `/catalogo/bushido`, y Mis
 * barajas dentro del constructor (`tambien`).
 */
function isActive(pathname: string, href: string, tambien: string[] = []): boolean {
  return [href, ...tambien].some((h) => pathname === h || pathname.startsWith(`${h}/`));
}

/**
 * Los seis enlaces caben a 1024 px junto a la ayuda, el tema y la cuenta; con
 * sus iconos sobraban solo 14 px (medido el 27-11-2026), asi que entre `lg` y
 * `xl` van sin icono. Bajo `lg` se pliegan detras del menu. Sin cuentas ni
 * mesa son menos y caben igual.
 */
const DESPLEGADA = "lg:flex";
const PLEGADA = "lg:hidden";
const ICONO_ANGOSTA = "hidden xl:block";
const HOLGURA = "px-2 xl:px-3";

const LINK = `inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-chip ${HOLGURA} text-sm transition-colors focus-visible:outline-brand-500`;

/**
 * El tipo de transicion que pide el fundido entre paginas (layout de (app)).
 * Solo lo llevan los enlaces de la navbar: la carga inicial no lleva tipo y no
 * se anima. Animarla le costaba ~2 s de LCP al catalogo, porque React espera
 * a que carguen las imagenes antes de revelar la pagina con una transicion.
 */
const TRANSICION = ["pagina"];

/**
 * De que seccion es la baraja abierta en `/baraja`: propia (`?m=`) o de la
 * Comunidad (`?p=`). Una compartida por enlace no es de ninguna. Es una hoja
 * que no pinta nada, para que el `<Suspense>` que pide `useSearchParams` no se
 * lleve la navbar del HTML.
 */
function SeccionDeBaraja({ onSeccion }: { onSeccion: (href: string | null) => void }) {
  const params = useSearchParams();
  const seccion = params.has("m") ? "/barajas" : params.has("p") ? "/comunidad" : null;
  useEffect(() => onSeccion(seccion), [seccion, onSeccion]);
  return null;
}

export function Navbar() {
  const ruta = usePathname();
  const [seccion, setSeccion] = useState<string | null>(null);
  const enBaraja = isActive(ruta, "/baraja");
  const pathname = (enBaraja && seccion) || ruta;
  const [open, setOpen] = useState(false);
  // Sin cuenta, el constructor, Mis barajas y la coleccion no se ofrecen: los
  // piden (`RequiereCuenta`). Se entra desde el icono de la cuenta.
  const conCuenta = useConCuenta();
  const links = conCuenta ? LINKS : LINKS.filter((l) => !l.privado);

  // Cerrar con Escape. Al navegar lo cierra el onClick de cada enlace: hacerlo
  // en un efecto sobre pathname dispararia un render en cascada.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    // Con nombre propio en las View Transitions: queda quieta y por encima del
    // contenido que se funde al cambiar de pagina (globals.css).
    <header className="border-line bg-bg/85 sticky top-0 z-30 border-b backdrop-blur [view-transition-name:navbar]">
      {enBaraja && (
        <Suspense fallback={null}>
          <SeccionDeBaraja onSeccion={setSeccion} />
        </Suspense>
      )}
      <nav
        aria-label="Principal"
        className="mx-auto flex max-w-[1480px] items-center gap-2 px-4 py-3 sm:px-6"
      >
        {/* Bajo 380 px el logotipo entero empuja el menu fuera de la pantalla
            (a 320 px sobraban 17): ahi el enlace se recorta al isotipo, que
            ocupa los primeros 30 px del SVG (`max-w-none` en las imagenes, o el
            max-width: 100% de la base las encoge en vez de recortarlas). */}
        <Link
          href="/"
          className="focus-visible:outline-brand-500 mr-1 shrink-0 rounded max-[380px]:w-[30px] max-[380px]:overflow-hidden sm:mr-2"
        >
          {/* El logotipo blanco es invisible sobre el fondo claro: cada tema
              usa su version y el CSS elige cual se muestra. */}
          <Image
            src="/brand/logo-white.svg"
            alt="DeckForge"
            width={140}
            height={28}
            priority
            className="solo-oscuro h-auto w-28 max-w-none sm:w-[140px]"
          />
          <Image
            src="/brand/logo-violet.svg"
            alt="DeckForge"
            width={140}
            height={28}
            priority
            className="solo-claro h-auto w-28 max-w-none sm:w-[140px]"
          />
        </Link>

        {/* Los cinco enlaces no caben junto al logotipo en un telefono, asi
            que ahi se pliegan detras del boton de menu. */}
        <div className={cn("hidden items-center gap-1", DESPLEGADA)}>
          {links.map(({ href, label, Icon, tambien }) => (
            <Link
              key={href}
              href={href}
              transitionTypes={TRANSICION}
              aria-current={isActive(pathname, href, tambien) ? "page" : undefined}
              className={cn(
                LINK,
                // La pagina actual va subrayada en violeta, ademas de en
                // `ink`: el color solo no basta para distinguirla.
                isActive(pathname, href, tambien)
                  ? "text-ink decoration-brand-500 underline decoration-2 underline-offset-[6px]"
                  : "text-muted hover:text-ink",
              )}
            >
              <Icon
                size={14}
                aria-hidden="true"
                className={cn("opacity-70", ICONO_ANGOSTA)}
              />
              {label}
            </Link>
          ))}
        </div>

        {/* A 360 px la cuenta, la ayuda, el tema y el menu no caben junto al
            logotipo entero: bajo `sm` el logotipo se achica y van
            pegados (cada uno mide 44 px, asi que el aire ya lo traen). */}
        <div className="ml-auto flex items-center sm:gap-2">
          {/* Novedades, la ayuda, el tema y la cuenta quedan a la vista tambien en el
              telefono: no se pliegan en el menu. */}
          <Link
            href="/novedades"
            aria-label="Novedades"
            title="Novedades"
            aria-current={isActive(pathname, "/novedades") ? "page" : undefined}
            className={cn(
              BOTON_ICONO_LIBRE,
              "aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent rounded-full",
            )}
          >
            <Sparkles size={16} aria-hidden="true" />
          </Link>
          <HelpButton />
          <ThemeToggle />
          <AccountButton />

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="menu-principal"
            aria-label={open ? "Cerrar el menú" : "Abrir el menú"}
            className={cn(BOTON_ICONO, PLEGADA)}
          >
            {open ? (
              <X size={16} aria-hidden="true" />
            ) : (
              <Menu size={16} aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {/* Siempre en la pagina, para poder desplegarlo: la fila de la grilla
          pasa de 0fr a 1fr y el contenido se descubre de arriba hacia abajo.
          Cerrado queda `inert` e invisible, fuera del teclado y del lector. */}
      <div
        id="menu-principal"
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows,visibility] duration-200 ease-(--ease-out-soft)",
          PLEGADA,
          open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <ul className="border-line bg-bg mx-auto flex max-w-[1480px] flex-col border-t px-4 py-2">
            {links.map(({ href, label, Icon, tambien }) => (
              <li key={href}>
                <Link
                  href={href}
                  transitionTypes={TRANSICION}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(pathname, href, tambien) ? "page" : undefined}
                  className={cn(
                    "rounded-chip focus-visible:outline-brand-500 flex h-12 items-center gap-2.5 px-3 text-[15px] transition-colors",
                    isActive(pathname, href, tambien)
                      ? "text-accent bg-accent-soft"
                      : "text-muted hover:text-ink",
                  )}
                >
                  <Icon size={16} aria-hidden="true" className="opacity-70" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}
