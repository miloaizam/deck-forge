import { cn } from "@/lib/utils";

/**
 * El arte de la portada, difuminado y muy tenue, detras de una baraja: su
 * tarjeta y la cabecera de su detalle. Va dentro de un contenedor
 * `relative isolate` (o con `z-*`, si de el cuelga un menu). A mas de 10 % el texto `muted` baja de 4,5:1 sobre un
 * arte claro.
 */
export function FondoPortada({ src, className }: { src: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]",
        className,
      )}
    >
      {/* La miniatura que la tarjeta ya baja: no pide nada nuevo. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        className="size-full scale-125 object-cover object-[50%_25%] opacity-10 blur-xl saturate-200"
      />
    </span>
  );
}
