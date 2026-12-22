import { expect, test, type Browser, type Page } from "@playwright/test";

import { createDeck, setQuantity } from "../src/lib/deck";
import type { Deck } from "../src/lib/types";
import {
  barajaLegal,
  baseNueva,
  empezarPartida,
  enPartida,
  jugador,
  jugarADefensa,
  terminarJuego,
  zona,
} from "../e2e/sala-simulada";
import {
  entrarSimulado,
  publicarDe,
  simularSupabase,
  USUARIO_A,
  USUARIO_B,
} from "../e2e/supabase-simulado";
import { foto } from "./medir";

/** Todo con barajas y personas inventadas, contra un Supabase simulado. */
const TEMAS = ["dark", "light"] as const;
const ANCHOS = {
  escritorio: { width: 1440, height: 900 },
  telefono: { width: 412, height: 860 },
} as const;
type Ancho = keyof typeof ANCHOS;

const LEGAL = barajaLegal("Dragones del norte");
/** Con una carta con errata, una baneada y sin oro inicial. */
const CON_AVISOS: Deck = [
  ["ee-013", 2],
  ["bu-081", 2],
  ["ee-009", 3],
].reduce(
  (d, [id, n]) => setQuantity(d, String(id), "principal", Number(n)),
  createDeck("Baraja a medio armar"),
);

async function abrir(
  browser: Browser,
  tema: string,
  ancho: Ancho,
  { sesion = true, barajas = [] as Deck[], coleccion = null as unknown } = {},
) {
  const ctx = await browser.newContext({
    viewport: ANCHOS[ancho],
    isMobile: ancho === "telefono",
    hasTouch: ancho === "telefono",
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await ctx.newPage();
  const s = sesion ? await entrarSimulado(page) : await simularSupabase(page);
  const publicas = [
    publicarDe(s, USUARIO_B, "Jugadora_Dos", barajaLegal("Faeries de hielo")),
    publicarDe(s, USUARIO_B, "Jugadora_Dos", barajaLegal("Sombras rápidas")),
  ];
  await page.addInitScript(
    ([tema, mazos, coleccion]) => {
      localStorage.setItem("deckforge-theme", tema as string);
      if (sessionStorage.getItem("capturas")) return;
      sessionStorage.setItem("capturas", "1");
      if (mazos) localStorage.setItem("deckforge-decks", mazos as string);
      if (coleccion) localStorage.setItem("deckforge-coleccion", coleccion as string);
    },
    [
      tema,
      barajas.length ? JSON.stringify({ v: 1, mazos: barajas }) : null,
      coleccion ? JSON.stringify(coleccion) : null,
    ],
  );
  const tomar = async (vista: string, quieta = false) => {
    // El cursor fuera, para que ninguna pieza salga apuntada.
    if (!quieta) await page.mouse.move(0, 0);
    await foto(page, { vista, tema, ancho, quieta });
  };
  const ir = async (ruta: string, vista: string) => {
    await page.goto(ruta);
    await page.waitForLoadState("networkidle");
    await tomar(vista);
  };
  return { page, s, publicas, tomar, ir };
}

const boton = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name }).filter({ visible: true }).first();

const COLECCION = {
  v: 1,
  cartas: Object.fromEntries(LEGAL.principal.slice(0, 8).map((e) => [e.id, 2])),
  quiero: Object.fromEntries(LEGAL.principal.slice(8, 13).map((e) => [e.id, 1])),
};

for (const tema of TEMAS)
  for (const ancho of Object.keys(ANCHOS) as Ancho[]) {
    const en = `${tema} ${ancho}`;

    test(`publicas ${en}`, async ({ browser }) => {
      const { page, publicas, ir, tomar } = await abrir(browser, tema, ancho, {
        sesion: false,
      });
      await ir("/", "portada");
      await ir("/catalogo/", "catalogo");
      await boton(page, /Filtros/).click();
      await tomar("catalogo-filtros");
      await page.goto("/catalogo/?q=wyrm+de+la+plaga");
      await page
        .getByRole("button", { name: /^Ver detalle de / })
        .first()
        .click();
      await tomar("carta-detalle");
      await ir("/catalogo/?q=zzzzzz", "catalogo-sin-resultados");
      await ir("/catalogo/escuelas-elementales/", "catalogo-edicion");
      await ir("/comunidad/", "comunidad");
      await ir(`/baraja/?p=${publicas[0]}`, "baraja-comunidad");
      await ir("/barajas/", "sin-cuenta-barajas");
      await ir("/cuenta/", "sin-cuenta-cuenta");
      await ir("/404.html", "no-encontrada");
    });

    test(`documentos ${en}`, async ({ browser }) => {
      const { page, ir, tomar } = await abrir(browser, tema, ancho, { sesion: false });
      await ir("/documentos/", "documentos");
      await ir("/documentos/dar/", "documentos-dar");
      await ir("/documentos/fe-de-erratas/", "documentos-erratas");
      await ir("/documentos/banlist/", "documentos-banlist");
      await ir("/documentos/banlist/vcr/", "documentos-banlist-vcr");
      await ir("/documentos/banlist/infanteria/", "documentos-banlist-infanteria");
      await ir("/novedades/", "novedades");
      await ir("/privacidad/", "privacidad");
      await boton(page, "Ayuda y preguntas frecuentes").click();
      await page.waitForTimeout(500);
      await tomar("ayuda");
    });

    test(`vacias ${en}`, async ({ browser }) => {
      const { page, ir, tomar } = await abrir(browser, tema, ancho);
      await ir("/barajas/", "barajas-vacia");
      await ir("/coleccion/", "coleccion-vacia");
      await ir("/constructor/", "constructor-vacio");
      await ir("/cuenta/", "cuenta");
      await ir("/mesa/", "mesa-entrada");
      if (ancho === "telefono") {
        await page.goto("/catalogo/");
        await boton(page, "Abrir el menú").click();
        await page.waitForTimeout(300);
        await tomar("menu-telefono");
      }
      // Con el catalogo sin llegar se ve el esqueleto; con un error, su aviso.
      await page.route("**/data/cards.json", () => {});
      for (const [ruta, vista] of [
        ["/constructor/", "constructor-cargando"],
        ["/coleccion/", "coleccion-cargando"],
        ["/comunidad/", "comunidad-cargando"],
      ]) {
        await page.goto(ruta);
        await page.waitForTimeout(600);
        await tomar(vista);
      }
      await page.unroute("**/data/cards.json");
      await page.route("**/data/cards.json", (r) => r.fulfill({ status: 500 }));
      await ir("/constructor/", "constructor-error");
      await ir("/coleccion/", "coleccion-error");
    });

    test(`barajas ${en}`, async ({ browser }) => {
      const { page, publicas, ir, tomar } = await abrir(browser, tema, ancho, {
        barajas: [LEGAL, CON_AVISOS],
        coleccion: COLECCION,
      });
      await ir("/barajas/", "barajas");
      await boton(page, /^Borrar /).click();
      await tomar("confirmar-borrar");
      await ir(`/baraja/?m=${LEGAL.id}`, "baraja-propia");
      await boton(page, "Copiar enlace").click();
      await page.waitForTimeout(200);
      await tomar("aviso", true);
      await ir(`/baraja/?m=${CON_AVISOS.id}`, "baraja-con-avisos");
      await boton(page, "Robar mano").click();
      await tomar("baraja-mano");
      await page.goto(`/baraja/?p=${publicas[0]}`);
      await boton(page, "Reportar la baraja").click();
      await tomar("reportar");
      await ir("/coleccion/", "coleccion-tengo");
      await ir("/coleccion/?ver=faltan", "coleccion-faltan");
      await ir("/coleccion/?ver=agregar", "coleccion-agregar");
      await ir(`/constructor/?m=${LEGAL.id}`, "constructor-con-baraja");
      if (ancho === "telefono") {
        await boton(page, /Abrir el panel de la baraja/).click();
        await tomar("constructor-hoja");
      }
      await ir("/mesa/practica/", "mesa-practica");
    });
  }

/** Lo que salta o interrumpe: avisos de cada tono, confirmaciones y mensajes en linea. */
for (const tema of TEMAS)
  for (const ancho of Object.keys(ANCHOS) as Ancho[])
    test(`mensajes ${tema} ${ancho}`, async ({ browser }) => {
      const { page, ir, tomar } = await abrir(browser, tema, ancho, {
        barajas: [LEGAL, CON_AVISOS],
        coleccion: COLECCION,
      });
      await page.goto("/barajas/");
      await boton(page, /^Duplicar /).click();
      await boton(page, /^Copiar enlace de /).click();
      await boton(page, "Borrar Baraja a medio armar").click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: /^Borrar/ })
        .click();
      await page.waitForTimeout(400);
      await tomar("avisos-verde-violeta-rojo", true);

      await page.goto(`/constructor/?m=${LEGAL.id}`);
      await page.waitForLoadState("networkidle");
      if (ancho === "telefono") await boton(page, /Abrir el panel de la baraja/).click();
      // Bloqueado con aria-disabled: responde igual, pero `click` lo esperaria.
      await boton(page, /^La baraja ya lleva 3 copias/).dispatchEvent("click");
      await page.waitForTimeout(300);
      await tomar("aviso-ambar", true);
      await boton(page, "Vaciar la baraja").click();
      await tomar("confirmar-vaciar");
      await page
        .getByRole("dialog", { name: "¿Vaciar la baraja?" })
        .getByRole("button", { name: "Cancelar" })
        .click();

      // Una copia menos: la baraja queda incompleta y hay algo que guardar.
      await page
        .getByRole("button", { name: /^Quitar una copia de / })
        .and(page.locator(":enabled"))
        .filter({ visible: true })
        .last()
        .click();
      await boton(page, "Guardar baraja").click();
      await tomar("confirmar-guardar");
      await page.getByRole("button", { name: "Seguir editando" }).click();
      await page.goto("/constructor/");
      await page.waitForLoadState("networkidle");
      await tomar("mensaje-borrador");

      await page.goto("/coleccion/");
      await boton(page, "Vaciar la colección").click();
      await tomar("confirmar-vaciar-coleccion");
      await page.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
      await boton(page, "Copiar enlace de la colección").click();
      const enlace = await page.evaluate(() => navigator.clipboard.readText());
      await page.goto("about:blank");
      await ir(enlace.replace(/^https?:\/\/[^/]+/, ""), "mensaje-coleccion-compartida");

      await page.goto("/cuenta/");
      await page.getByRole("textbox").first().fill("a!");
      await boton(page, "Guardar").click();
      await tomar("mensaje-error-alias");
      await boton(page, "Borrar mi cuenta").click();
      await tomar("confirmar-borrar-cuenta");
    });

for (const tema of TEMAS)
  test(`mensajes de la mesa ${tema}`, async ({ browser }) => {
    const a = await jugador(browser, USUARIO_A, baseNueva(), undefined, tema);
    const en = (vista: string) => ({ vista, tema, ancho: "escritorio" });
    await a.goto("/mesa/");
    await a.getByRole("textbox", { name: "Código de la sala" }).fill("ZZZZZZ");
    await a.getByRole("button", { name: "Unirse" }).click();
    await expect(a.getByRole("alert").first()).toBeVisible();
    await foto(a, en("mensaje-error-sala"));
    await a.getByRole("button", { name: "Crear sala" }).click();
    await a.waitForURL(/\/mesa\/\?s=/);
    await a.getByRole("button", { name: "Cerrar la sala" }).click();
    await foto(a, en("confirmar-cerrar-sala"));
  });

for (const tema of TEMAS) {
  test(`mesa en practica ${tema}`, async ({ browser }) => {
    const { page, tomar } = await abrir(browser, tema, "escritorio", {
      barajas: [LEGAL],
    });
    await page.goto("/mesa/practica/");
    await boton(page, new RegExp(LEGAL.nombre)).click();
    await expect(zona(page, "Mano")).toBeVisible();
    await tomar("mesa-solitario", true);
    // Con nueve cartas en la mano sale la alerta del maximo.
    await page.getByRole("button", { name: "Robar una" }).click();
    await page.getByRole("button", { name: "Lanzar moneda" }).click();
    await page.waitForTimeout(900);
    await tomar("mensaje-alerta-mano", true);
    const carta = zona(page, "Mano").getByRole("button").first();
    await carta.hover();
    await page.waitForTimeout(900);
    await tomar("mesa-vista-previa", true);
    await carta.click();
    await tomar("mesa-menu-carta", true);
    await page.getByRole("menuitem", { name: "Mandar a…" }).click();
    await page.getByRole("menuitem", { name: "Línea de Defensa" }).click();
    await zona(page, "Línea de Defensa").getByRole("button").first().click();
    await page.getByRole("menuitem", { name: "Marcas…" }).click();
    await tomar("mesa-marcas");
    await page.getByRole("dialog").getByRole("button", { name: "Cerrar" }).click();
    await page.getByRole("button", { name: /^Castillo, \d+ cartas/ }).click();
    await page.getByRole("menuitem", { name: "Buscar y mostrar" }).click();
    await tomar("mesa-buscar");
  });

  test(`mesa en linea ${tema}`, async ({ browser }) => {
    const en = (vista: string) => ({ vista, tema, ancho: "escritorio", quieta: true });
    const { a, b } = await empezarPartida(browser, tema, (p) =>
      foto(p, en("sala-esperando")),
    );
    await jugarADefensa(a, b, 1);
    await foto(a, en("mesa-partida"));
    await a.getByRole("button", { name: "Partida" }).click();
    await foto(a, en("mesa-menu-partida"));
    await a.getByRole("menuitem", { name: "Abandonar la serie" }).click();
    await foto(a, en("confirmar-abandonar"));
    await a.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
    await a.getByRole("button", { name: "Partida" }).click();
    await a.getByRole("button", { name: "Partida" }).click();
    await enPartida(a, "Terminar juego");
    await foto(a, en("mesa-terminar"));
    await a.getByRole("dialog").getByRole("button", { name: "Gané" }).click();
    const pregunta = b.getByRole("alert").filter({ hasText: "¿Estás de acuerdo?" });
    await expect(pregunta).toBeVisible({ timeout: 10_000 });
    await foto(b, en("mesa-resultado"));
    await pregunta.getByRole("button", { name: "No estoy de acuerdo" }).click();
    await foto(b, en("confirmar-anular"));
    await b.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
    await pregunta.getByRole("button", { name: "Sí, de acuerdo" }).click();
    await expect(b.getByRole("button", { name: "Listo para el juego 2" })).toBeVisible();
    await foto(b, en("entre-juegos"));
    await b.getByRole("button", { name: "Listo para el juego 2" }).click();
    await a.getByRole("button", { name: "Listo para el juego 2" }).click();
    await expect(zona(b, "Mano")).toBeVisible({ timeout: 15_000 });
    await terminarJuego(b, "Rendirme");
    await expect(a.getByRole("heading", { name: /Ganaste la serie/ })).toBeVisible({
      timeout: 10_000,
    });
    await foto(a, en("serie-terminada"));
  });
}
