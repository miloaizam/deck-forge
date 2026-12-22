import { useLayoutEffect, useRef, type RefObject } from "react";

import { ubicar, type Mesa } from "@/lib/mesa/table";

/** Donde esta una carta, en coordenadas logicas de su lienzo (sin transform). */
interface Puesto {
  lienzo: HTMLElement;
  x: number;
  y: number;
}

/** Donde se solto la ultima carta arrastrada, en pixeles de la ventana. */
interface Soltada {
  uid: string;
  left: number;
  top: number;
  cuando: number;
}

/** Los mismos 200-250 ms y la misma curva que el resto (DESIGN.md §5). */
const TIEMPO: KeyframeAnimationOptions = {
  duration: 230,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};

/** El lienzo escalado (el tablero o la mano) y el lugar de `el` adentro. */
function puestoDe(el: HTMLElement): Puesto | null {
  let x = 0;
  let y = 0;
  let nodo: HTMLElement | null = el;
  while (nodo && !nodo.hasAttribute("data-lienzo")) {
    x += nodo.offsetLeft;
    y += nodo.offsetTop;
    nodo = nodo.offsetParent instanceof HTMLElement ? nodo.offsetParent : null;
  }
  return nodo && { lienzo: nodo, x, y };
}

/**
 * Las cartas se deslizan de donde estaban a donde quedan, las mueva quien las
 * mueva: se compara el lugar de cada una antes y despues de cada accion y se
 * anima la diferencia con la API del navegador. Una carta que no se veia (la
 * que se roba, la que juega el rival de su mano) sale de su zona anterior, y
 * la que se arrastro, de donde se solto: eso lo dice la funcion que devuelve.
 * Con movimiento reducido no hace nada.
 */
export function useMovimiento(
  mesa: Mesa,
  raiz: RefObject<HTMLElement | null>,
): (uid: string, left: number, top: number) => void {
  const soltada = useRef<Soltada | null>(null);
  const antes = useRef<{ mesa: Mesa; puestos: Map<string, Puesto> } | null>(null);

  useLayoutEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const previo = antes.current;
    const puestos = new Map<string, Puesto>();
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animar: (() => void)[] = [];
    const pixeles = (p: Puesto) => {
      const r = p.lienzo.getBoundingClientRect();
      const escala = r.width / p.lienzo.offsetWidth || 1;
      return { left: r.left + p.x * escala, top: r.top + p.y * escala, escala };
    };
    const zona = (id: string, z: string) =>
      el.querySelector<HTMLElement>(
        `[data-zona="${z}"][data-jugador="${CSS.escape(id)}"]`,
      );

    for (const carta of el.querySelectorAll<HTMLElement>("[data-uid]")) {
      const uid = carta.dataset.uid ?? "";
      const puesto = puestoDe(carta);
      if (!uid || !puesto) continue;
      puestos.set(uid, puesto);
      // Lo anexado va dentro de su anfitriona y se mueve con ella.
      if (!previo || quieto || !(carta instanceof HTMLButtonElement)) continue;

      const ahora = pixeles(puesto);
      let origen: { left: number; top: number } | null = null;
      const suelta = soltada.current;
      const vieja = previo.puestos.get(uid);
      if (suelta?.uid === uid && performance.now() - suelta.cuando < 1000) {
        origen = suelta;
      } else if (vieja?.lienzo.isConnected) {
        origen = pixeles(vieja);
      } else {
        const de = ubicar(previo.mesa, uid);
        const a = ubicar(mesa, uid);
        // La que queda arriba de un monton al sacar otra no viene de ninguna parte.
        if (!de || !a || (de.zona === a.zona && de.jugador.id === a.jugador.id)) continue;
        const r = zona(de.jugador.id, de.zona)?.getBoundingClientRect();
        if (!r) continue;
        origen = {
          left: r.left + (r.width - carta.offsetWidth * ahora.escala) / 2,
          top: r.top + (r.height - carta.offsetHeight * ahora.escala) / 2,
        };
      }
      const dx = (origen.left - ahora.left) / ahora.escala;
      const dy = (origen.top - ahora.top) / ahora.escala;
      if (Math.hypot(dx, dy) < 2) continue;
      // En una fila se mueve la caja, que lleva tambien sus marcas y anexadas.
      const movil = carta.dataset.fila ? (carta.parentElement ?? carta) : carta;
      animar.push(() =>
        movil.animate(
          [
            { transform: `translate(${dx}px, ${dy}px)`, zIndex: 30 },
            { transform: "none", zIndex: 30 },
          ],
          TIEMPO,
        ),
      );
    }

    // Barajar no mueve nada a la vista: el Castillo se agita. Y la moneda gira.
    const ultima = mesa.registro.at(-1);
    const nueva = (ultima?.n ?? 0) > (previo?.mesa.registro.at(-1)?.n ?? Infinity);
    if (ultima && nueva && !quieto) {
      if (ultima.tipo === "barajar" || ultima.tipo === "mulligan") {
        zona(ultima.objetivo ?? ultima.por, "castillo")
          ?.querySelector("button")
          ?.animate(
            [0, -4, 4, -3, 0].map((g) => ({ transform: `rotate(${g}deg)` })),
            { duration: 250 },
          );
      } else if (ultima.tipo === "sortear") {
        document
          .querySelector("[data-moneda]")
          ?.animate([{ transform: "rotateY(0)" }, { transform: "rotateY(720deg)" }], {
            ...TIEMPO,
            duration: 600,
          });
      }
    }

    // Primero se mide todo y despues se anima, para no medir a medio camino.
    for (const f of animar) f();
    soltada.current = null;
    antes.current = { mesa, puestos };
  }, [mesa, raiz]);

  return (uid, left, top) => {
    soltada.current = { uid, left, top, cuando: performance.now() };
  };
}
