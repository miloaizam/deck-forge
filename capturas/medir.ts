import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import type { Page } from "@playwright/test";

import * as UI from "../src/lib/ui";

export const SALIDA = path.join(__dirname, "salida");

/** Las clases compartidas de `ui.ts`, para saber que pieza usa cada elemento. */
const PIEZAS = Object.entries(UI).flatMap(([nombre, v]) =>
  typeof v === "string" && v.includes(" ") && nombre !== "CARD_RATIO"
    ? [{ nombre, clases: v.split(/\s+/) }]
    : [],
);

/** Lo mas alto que se guarda de una pagina: el resto se mide, pero no se ve. */
const ALTO_MAXIMO = 2000;

/** Guarda la imagen de lo que se ve y la medida de sus piezas. */
export async function foto(
  page: Page,
  {
    vista,
    tema,
    ancho,
    quieta = false,
  }: {
    vista: string;
    tema: string;
    ancho: string;
    /** Solo la ventana, sin recorrer: la mesa se mide sola y un menu se cierra. */
    quieta?: boolean;
  },
) {
  await page.evaluate(async (quieta) => {
    // Recorre la pagina para que bajen las imagenes diferidas.
    const tope = Math.min(document.documentElement.scrollHeight, 2400);
    for (let y = 0; !quieta && y < tope; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
    if (!quieta) window.scrollTo(0, 0);
    await Promise.race([
      Promise.all(
        [...document.images]
          .filter((i) => i.getBoundingClientRect().top < 2400 && !i.complete)
          .map((i) => new Promise((r) => i.addEventListener("load", r, { once: true }))),
      ),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  }, quieta);
  await page.waitForTimeout(250);

  const modal = (await page.locator("dialog[open]").count()) > 0;
  const nombre = `${vista}--${tema}--${ancho}`;
  mkdirSync(SALIDA, { recursive: true });

  const medida = await page.evaluate(
    ({ piezas, modal }) => {
      const raiz = modal
        ? [...document.querySelectorAll("dialog[open]")].at(-1)!
        : document.body;
      const color = (c: string) => (/, 0\)$|\/ 0\)$/.test(c) ? "nada" : c);
      const visto = (e: Element) =>
        e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
        !e.closest("[inert], .sr-only");
      const salida = [];
      for (const e of raiz.querySelectorAll<HTMLElement>("*")) {
        if (e instanceof SVGElement || !visto(e)) continue;
        const r = e.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
        const s = getComputedStyle(e);
        const tag = e.tagName.toLowerCase();
        const borde = parseFloat(s.borderTopWidth);
        const cerrada =
          borde > 0 &&
          parseFloat(s.borderLeftWidth) > 0 &&
          parseFloat(s.borderBottomWidth) > 0;
        const radio = parseFloat(s.borderTopLeftRadius);
        const letra = `${s.fontSize} ${s.fontWeight}`;
        const fondo = color(s.backgroundColor);
        const orilla = cerrada ? `${borde}px ${color(s.borderTopColor)}` : "sin borde";
        let familia = "";
        let firma: string[] = [];
        if (/^h[1-6]$/.test(tag)) {
          familia = "titulo";
          firma = [tag, letra, s.letterSpacing, s.textTransform, s.color];
        } else if (tag === "input" || tag === "textarea" || e.role === "combobox") {
          familia = "campo";
          firma = [
            `alto ${Math.round(r.height)}`,
            `radio ${radio}`,
            letra,
            orilla,
            fondo,
          ];
        } else if (
          tag === "button" ||
          e.role === "button" ||
          (tag === "a" && /flex/.test(s.display) && (cerrada || fondo !== "nada"))
        ) {
          // Un boton que envuelve una carta o una fila no es un boton de accion.
          familia = r.height > 60 || e.querySelector("img") ? "area" : "boton";
          firma = [
            `alto ${Math.round(r.height)}`,
            `radio ${Math.min(radio, 999)}`,
            letra,
            orilla,
            fondo,
            s.color,
          ];
        } else if (tag === "img" || tag === "canvas") {
          if (r.width > 24 && /cards\//.test((e as HTMLImageElement).src)) {
            familia = "carta";
            const caja = e.closest<HTMLElement>('[class*="border"]');
            const c = caja ? getComputedStyle(caja) : s;
            firma = [
              `radio ${parseFloat(c.borderTopLeftRadius)}`,
              `${c.borderTopWidth} ${color(c.borderTopColor)}`,
            ];
          }
        } else if (
          radio > 0 &&
          r.height <= 34 &&
          r.width < 260 &&
          e.textContent?.trim() &&
          (fondo !== "nada" || cerrada)
        ) {
          familia = "pastilla";
          firma = [
            `alto ${Math.round(r.height)}`,
            `radio ${Math.min(radio, 999)}`,
            letra,
            orilla,
            fondo,
            s.color,
          ];
        } else if (
          radio > 0 &&
          r.width > 110 &&
          r.height > 44 &&
          (cerrada || fondo !== "nada")
        ) {
          familia = "caja";
          firma = [
            `radio ${radio}`,
            `relleno ${s.paddingTop} ${s.paddingLeft}`,
            orilla,
            fondo,
            s.boxShadow === "none" ? "sin sombra" : "con sombra",
          ];
        } else if (tag === "p" && e.textContent?.trim()) {
          familia = "texto";
          firma = [letra, s.lineHeight, s.color];
        }
        if (!familia) continue;
        const clases = new Set(e.classList);
        const pieza = piezas
          .map((p) => ({ ...p, n: p.clases.filter((c) => clases.has(c)).length }))
          .filter((p) => p.n / p.clases.length > 0.8)
          .sort((a, b) => b.n - a.n)[0]?.nombre;
        salida.push({
          familia,
          firma: firma.join(" · "),
          pieza: pieza ?? null,
          texto: (e.getAttribute("aria-label") ?? e.textContent ?? "")
            .trim()
            .slice(0, 60),
          clase: e.className,
          x: r.x + scrollX,
          y: r.y + scrollY,
          w: r.width,
          h: r.height,
        });
      }
      return {
        url: location.pathname + location.search.slice(0, 60),
        alto: document.documentElement.scrollHeight,
        desborde:
          document.documentElement.scrollWidth - document.documentElement.clientWidth,
        elementos: salida,
      };
    },
    { piezas: PIEZAS, modal },
  );
  const { width, height } = page.viewportSize()!;
  await page.screenshot({
    path: path.join(SALIDA, `${nombre}.png`),
    animations: "disabled",
    ...(modal || quieta
      ? {}
      : {
          fullPage: true,
          clip: {
            x: 0,
            y: 0,
            width,
            height: Math.max(height, Math.min(medida.alto, ALTO_MAXIMO)),
          },
        }),
  });
  writeFileSync(
    path.join(SALIDA, `${nombre}.json`),
    JSON.stringify({ vista, tema, ancho, modal, ...medida }),
  );
}
