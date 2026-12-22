import { expect, test, type Page } from "@playwright/test";

import type { Deck } from "../src/lib/types";
import { sinViolaciones } from "./axe";
import { cspPara } from "./csp";
import { mesaActiva } from "./mesa-activa";
import {
  baseNueva,
  elegirBarajaYListo,
  empezarPartida,
  enPartida,
  jugador,
  jugarADefensa,
  terminarJuego,
  tiempoReal,
  zona,
} from "./sala-simulada";
import { USUARIO_A, USUARIO_B } from "./supabase-simulado";

/**
 * Las salas del 1v1 (GAME.md), sobre el juego de dos navegadores imitado de
 * `sala-simulada.ts`.
 */
const MESA = mesaActiva();
const USUARIO_C = "00000000-0000-4000-8000-00000000000c";

test("apagada, la sala dice que todavia no esta disponible", async ({ page }) => {
  test.skip(MESA, "este build la tiene encendida");
  await page.goto("/mesa/");
  await expect(page.getByText("Todavía no está disponible.")).toBeVisible();
});

test("dos cuentas se encuentran en una sala, eligen baraja y una tercera no entra", async ({
  browser,
}, info) => {
  test.skip(!MESA, "solo con la mesa encendida");
  test.skip(info.project.name !== "escritorio", "una vez basta");
  test.setTimeout(60_000);
  const { a, b, base, rt, codigo } = await empezarPartida(browser);
  await expect(zona(a, "Mano de Invitado")).toHaveAttribute(
    "aria-label",
    "Mano de Invitado, 8 cartas",
  );
  await expect(a.getByText("Invitado está conectado")).toBeVisible();
  // La mano del rival son dorsos: ningun boton con su nombre.
  await expect(zona(b, "Mano de Anfitrión").getByRole("button")).toHaveCount(0);

  // A juega una carta y B la ve llegar, con su nombre.
  const jugada = zona(a, "Mano").getByRole("button").first();
  const nombreJugada = await jugada.getAttribute("aria-label");
  await jugada.click();
  await a.getByRole("menuitem", { name: "Mandar a…" }).click();
  await a.getByRole("menuitem", { name: "Línea de Defensa" }).click();
  const defensaDeA = zona(b, "Línea de Defensa de Anfitrión");
  await expect(defensaDeA).toHaveAttribute(
    "aria-label",
    "Línea de Defensa de Anfitrión, 1 carta",
  );
  await expect(defensaDeA.getByRole("button").first()).toHaveAttribute(
    "aria-label",
    nombreJugada ?? "",
  );

  // B bota dos del Castillo de A: lo hace el navegador de A, y lo ven los dos.
  await b.getByRole("button", { name: /^Castillo de Anfitrión, 41 cartas/ }).click();
  await b.getByRole("menuitem", { name: "Botar…" }).click();
  await b.getByRole("button", { name: "Una más" }).click();
  await b.getByRole("button", { name: "Botar 2" }).click();
  await expect(zona(a, "Cementerio")).toHaveAttribute(
    "aria-label",
    "Cementerio, 2 cartas",
  );
  await expect(zona(b, "Cementerio de Anfitrión")).toHaveAttribute(
    "aria-label",
    "Cementerio de Anfitrión, 2 cartas",
  );
  const registroA = a
    .getByRole("complementary", { name: "Registro" })
    .getByRole("listitem");
  await expect(registroA.first()).toContainText(/Invitado: Botó .+ de tu Castillo\.$/);

  // B mira las 2 de arriba del Castillo de A: solo B las ve, y A sabe que mira.
  await b.getByRole("button", { name: /^Castillo de Anfitrión, 39 cartas/ }).click();
  await b.getByRole("menuitem", { name: "Mirar…" }).click();
  await b.getByRole("button", { name: "Una más" }).click();
  await b.getByRole("button", { name: "Mirar 2" }).click();
  const mirando = b.getByRole("dialog", { name: "Mirar las 2 de arriba" });
  await expect(mirando).toBeVisible();
  await expect(mirando.getByText(/^1\. /)).not.toHaveText("1. Carta");
  await expect(
    a.getByText("Invitado está mirando las 2 de arriba de tu Castillo."),
  ).toBeVisible();
  await mirando.getByRole("button", { name: "Dejar como estaban" }).click();
  await expect(a.getByText(/está mirando/)).toBeHidden();

  // A busca en su Castillo sin mostrar: B solo sabe que busco.
  await a.getByRole("button", { name: /^Castillo, 39 cartas/ }).click();
  await a.getByRole("menuitem", { name: "Buscar", exact: true }).click();
  const buscando = a.getByRole("dialog", { name: "Buscar en el Castillo" });
  await buscando.getByRole("listitem").first().getByRole("button").click();
  await buscando.getByRole("button", { name: "Tomar", exact: true }).click();
  await expect(zona(b, "Mano de Anfitrión")).toHaveAttribute(
    "aria-label",
    "Mano de Anfitrión, 8 cartas",
  );
  const registroB = b
    .getByRole("complementary", { name: "Registro" })
    .getByRole("listitem");
  await expect(registroB.first()).toContainText(
    /Anfitrión: Buscó una carta en .*Castillo\. Barajó el Castillo\.$/,
  );

  // Ningun estado que viajo lleva una carta que no ven los dos.
  for (const msg of rt.broadcasts as {
    t: string;
    mesa?: {
      fichas: Record<string, { cartaId: string | null; bocaAbajo: boolean }>;
      jugadores: { zonas: Record<string, string[]> }[];
      revelado: { para: string; uids: string[] } | null;
      registro: { tipo: string; detalle?: string; cartas: (string | null)[] }[];
    };
  }[]) {
    if ((msg.t !== "estado" && msg.t !== "mitad") || !msg.mesa) continue;
    const { fichas, jugadores, revelado, registro } = msg.mesa;
    // La busqueda sin mostrar tampoco nombra la carta en el registro.
    for (const e of registro.filter(
      (x) => x.tipo === "buscar" && x.detalle !== "mostrar",
    )) {
      expect(
        e.cartas.every((c) => !c),
        "una busqueda oculta nombro su carta",
      ).toBe(true);
    }
    const mostradas = revelado?.para === "todos" ? revelado.uids : [];
    for (const j of jugadores) {
      for (const z of ["mano", "castillo", "soporte"]) {
        for (const u of j.zonas[z]) {
          if (!mostradas.includes(u))
            expect(fichas[u].cartaId, `${msg.t} ${u}`).toBeNull();
        }
      }
    }
  }

  // Ninguna union al canal salio sin el token de la sesion.
  expect(rt.sinToken).toBe(0);

  // C no puede entrar: la sala esta completa.
  const c = await jugador(browser, USUARIO_C, base, rt);
  await c.goto(`/mesa/?c=${codigo}`);
  await c.getByRole("button", { name: "Unirse" }).click();
  await expect(
    c
      .getByRole("alert")
      .filter({ hasText: "Esa sala no existe, ya está completa o ya empezó." }),
  ).toBeVisible();
  await c.goto(a.url());
  await expect(c.getByText("Esta sala no existe o no eres parte de ella.")).toBeVisible();
});

test("al recargar en medio de un juego, la mesa vuelve igual y se sigue jugando", async ({
  browser,
}, info) => {
  test.skip(!MESA, "solo con la mesa encendida");
  test.skip(info.project.name !== "escritorio", "una vez basta");
  test.setTimeout(60_000);
  const { a, b, base } = await empezarPartida(browser);
  const sala = base.salas[0];

  const jugada = await jugarADefensa(a, b, 1);
  // La foto se guarda al quedar quieta la mesa: la version 1 es el reparto.
  await expect
    .poll(() => base.publico.get(sala.id)?.version ?? 0, { timeout: 10_000 })
    .toBeGreaterThanOrEqual(2);

  await a.reload();
  await expect(zona(a, "Mano")).toHaveAttribute("aria-label", "Mano, 7 cartas", {
    timeout: 15_000,
  });
  const defensa = zona(a, "Línea de Defensa");
  await expect(defensa).toHaveAttribute("aria-label", "Línea de Defensa, 1 carta");
  await expect(defensa.getByRole("button").first()).toHaveAttribute("aria-label", jugada);
  await expect(zona(a, "Mano de Invitado")).toHaveAttribute(
    "aria-label",
    "Mano de Invitado, 8 cartas",
  );
  await expect(a.getByText("Invitado está conectado")).toBeVisible();

  // Y la partida sigue: A juega otra y B la ve.
  await jugarADefensa(a, b, 2);
  await expect(zona(a, "Línea de Defensa")).toHaveAttribute(
    "aria-label",
    "Línea de Defensa, 2 cartas",
  );

  // La moneda se avisa a los dos, con quien comienza.
  await a.getByRole("button", { name: "Lanzar moneda" }).click();
  await expect(
    b
      .locator("body > [role=status]")
      .getByText(/^Moneda: (cara|sello)\. Comienza(s tú| Anfitrión)\.$/),
  ).toBeAttached();

  // B le deja el turno a A: si la moneda ya se lo dio, primero lo toma. A
  // recibe el aviso, y B, que lo paso, no.
  const turno = b.getByRole("navigation", { name: "Turno" });
  const pasar = turno.getByRole("button", { name: "Pasar turno" });
  const deA = (await turno.textContent())?.includes("Anfitrión");
  await pasar.click();
  if (deA) await pasar.click();
  await expect(a.locator("[data-turno]").getByText("Tu turno")).toBeAttached();
  await expect(b.locator("[data-turno]").getByText("Tu turno")).toHaveCount(0);
});

test("si el rival no vuelve en dos minutos, la serie es de quien siguio conectado", async ({
  browser,
}, info) => {
  test.skip(!MESA, "solo con la mesa encendida");
  test.skip(info.project.name !== "escritorio", "una vez basta");
  test.setTimeout(60_000);
  const { a, b, base } = await empezarPartida(browser);
  const sala = base.salas[0];
  await jugarADefensa(a, b, 1);

  // B cierra su navegador: A ve la cuenta regresiva.
  await b.context().close();
  await expect(
    a.getByText(/^Invitado se desconectó\. Si no vuelve en \d:\d\d, la serie es tuya\.$/),
  ).toBeVisible({ timeout: 10_000 });
  expect(sala.estado).toBe("jugando");

  // Sin rival que le conteste, A recarga y la mesa sale de la foto guardada.
  await expect
    .poll(() => base.publico.get(sala.id)?.version ?? 0, { timeout: 10_000 })
    .toBeGreaterThanOrEqual(2);
  await a.reload();
  await expect(zona(a, "Mano")).toHaveAttribute("aria-label", "Mano, 7 cartas", {
    timeout: 15_000,
  });
  await expect(zona(a, "Línea de Defensa")).toHaveAttribute(
    "aria-label",
    "Línea de Defensa, 1 carta",
  );
  await expect(a.getByText(/^Invitado se desconectó\./)).toBeVisible();

  // Para no esperar dos minutos de verdad, la base da por vieja la senal de B.
  sala.senal[USUARIO_B] = Date.now() - 125_000;
  await expect(
    a.getByRole("heading", { name: "Ganaste la serie: Invitado abandonó" }),
  ).toBeVisible({ timeout: 15_000 });
  expect(sala.estado).toBe("terminada");
  expect(sala.ganador).toBe(USUARIO_A);
  expect(sala.motivo).toBe("abandono");
  // Sin historial: la partida se borro.
  expect(base.publico.get(sala.id)?.estado).toEqual({});
  expect(base.privado.filter((p) => p.mesa === sala.id)).toEqual([]);

  // Si B vuelve, ve que perdio.
  const b2 = await jugador(browser, USUARIO_B, base);
  await b2.goto(a.url());
  await expect(
    b2.getByRole("heading", { name: "Perdiste la serie por abandono" }),
  ).toBeVisible();
});

test("una serie al mejor de 3 de principio a fin: declarar, anular, side y rendirse", async ({
  browser,
}, info) => {
  test.skip(!MESA, "solo con la mesa encendida");
  test.skip(info.project.name !== "escritorio", "una vez basta");
  test.setTimeout(90_000);
  const { a, b, base } = await empezarPartida(browser);
  const sala = base.salas[0];
  await expect(a.getByLabel("Marcador")).toHaveText("Juego 1 · Tú 0 – 0 Invitado");

  // Juego 1: A declara que gano y B lo confirma.
  await jugarADefensa(a, b, 1);
  await terminarJuego(a, "Gané");
  await expect(
    a.getByText("Declaraste que ganaste. Esperando a que Invitado lo confirme."),
  ).toBeVisible();
  const pregunta = b
    .getByRole("alert")
    .filter({ hasText: "Anfitrión declara que ganó este juego. ¿Estás de acuerdo?" });
  await expect(pregunta).toBeVisible({ timeout: 10_000 });
  await pregunta.getByRole("button", { name: "Sí, de acuerdo" }).click();

  // Entre juegos: el marcador y como termino, dicho a cada uno.
  await expect(a.getByRole("heading", { name: "Tú 1 – 0 Invitado" })).toBeVisible({
    timeout: 10_000,
  });
  await expect(a.getByText("Ganaste el juego.")).toBeVisible();
  await expect(b.getByRole("heading", { name: "Tú 0 – 1 Anfitrión" })).toBeVisible();
  await expect(b.getByText("Anfitrión ganó el juego.")).toBeVisible();

  // B cambia una carta con su side: una por otra.
  await b.getByRole("button", { name: /^Sale del Castillo/ }).click();
  const elegible = (p: Page) =>
    p
      .locator('[role="option"]:not([aria-disabled="true"])')
      .filter({ visible: true, hasNotText: "Elige una carta" });
  await elegible(b).first().click();
  // La lista se va con una animacion: hasta que no se fue, sus opciones siguen ahi.
  await expect(elegible(b)).toHaveCount(0);
  await b.getByRole("button", { name: /^Entra del Soporte/ }).click();
  const entra = elegible(b).first();
  const entraNombre = ((await entra.textContent()) ?? "").replace(/×\d+$/, "").trim();
  await entra.click();
  await b.getByRole("button", { name: "Cambiar", exact: true }).click();
  await expect(b.getByText(`Entran: 1× ${entraNombre}`)).toBeVisible();
  await b.getByRole("button", { name: "Listo para el juego 2" }).click();
  // Como va el rival lo dice la banda de los jugadores (Enfrentamiento).
  await expect(
    a.getByRole("region", { name: "Jugadores" }).getByText("Listo para el juego 2"),
  ).toBeVisible({ timeout: 10_000 });
  await a.getByRole("button", { name: "Listo para el juego 2" }).click();

  // Juego 2: otra mesa, la baraja de B con su cambio, y su Soporte se cuenta.
  await expect(a.getByLabel("Marcador")).toHaveText("Juego 2 · Tú 1 – 0 Invitado", {
    timeout: 15_000,
  });
  await expect(zona(a, "Mano")).toHaveAttribute("aria-label", "Mano, 8 cartas", {
    timeout: 15_000,
  });
  await expect(zona(b, "Mano")).toHaveAttribute("aria-label", "Mano, 8 cartas");
  await expect(zona(a, "Mazo de Soporte de Invitado")).toHaveAttribute(
    "aria-label",
    "Mazo de Soporte de Invitado, 2 cartas",
  );
  await expect(zona(a, "Línea de Defensa")).toHaveAttribute(
    "aria-label",
    "Línea de Defensa, 0 cartas",
  );
  const deB = base.privado.find((p) => p.jugador === USUARIO_B)?.estado as {
    baraja: Deck;
    actual: Deck;
  }; // lo escribio el sitio
  expect(JSON.stringify(deB.actual.principal)).not.toEqual(
    JSON.stringify(deB.baraja.principal),
  );

  // A declara que gano; B no esta de acuerdo: el juego se anula y se repite.
  await terminarJuego(a, "Gané");
  const otra = b.getByRole("alert").filter({ hasText: "¿Estás de acuerdo?" });
  await otra.getByRole("button", { name: "No estoy de acuerdo" }).click();
  await b.getByRole("button", { name: "Anular el juego" }).click();
  await expect(
    a.getByText(
      "No hubo acuerdo sobre el resultado: el juego se anula y se juega de nuevo.",
    ),
  ).toBeVisible({ timeout: 10_000 });
  await expect(a.getByRole("heading", { name: "Tú 1 – 0 Invitado" })).toBeVisible();
  // El cambio del side sigue para el juego repetido.
  await expect(b.getByText(`Entran: 1× ${entraNombre}`)).toBeVisible();
  await a.getByRole("button", { name: "Listo para el juego 2" }).click();
  await b.getByRole("button", { name: "Listo para el juego 2" }).click();

  // El juego 2 de nuevo: B se rinde. Es el que decide: la serie es de A.
  await expect(zona(b, "Mano")).toHaveAttribute("aria-label", "Mano, 8 cartas", {
    timeout: 15_000,
  });
  await terminarJuego(b, "Rendirme");
  await expect(a.getByRole("heading", { name: "Ganaste la serie 2 – 0" })).toBeVisible({
    timeout: 10_000,
  });
  await expect(a.getByText("Invitado se rindió en el último juego.")).toBeVisible();
  await expect(b.getByRole("heading", { name: "Perdiste la serie 0 – 2" })).toBeVisible();
  await expect(b.getByText("Te rendiste en el último juego.")).toBeVisible();
  expect(sala.estado).toBe("terminada");
  expect(sala.motivo).toBe("rendicion");
  expect(sala.ronda).toBe(3);
  // Sin historial: la partida se borro.
  expect(base.privado.filter((p) => p.mesa === sala.id)).toEqual([]);

  // «Jugar otra» abre una sala nueva con lo mismo.
  const vieja = a.url();
  await a.getByRole("button", { name: "Jugar otra" }).click();
  await expect(a.getByText("Esperando rival…")).toBeVisible();
  expect(a.url()).not.toBe(vieja);
});

test("entre juegos, si el rival no vuelve en dos minutos, la serie es del que se quedo", async ({
  browser,
}, info) => {
  test.skip(!MESA, "solo con la mesa encendida");
  test.skip(info.project.name !== "escritorio", "una vez basta");
  test.setTimeout(60_000);
  const { a, b, base } = await empezarPartida(browser);
  const sala = base.salas[0];

  // Juego 1: B se rinde. Quedan entre juegos.
  await terminarJuego(b, "Rendirme");
  await expect(a.getByRole("heading", { name: "Tú 1 – 0 Invitado" })).toBeVisible({
    timeout: 10_000,
  });

  // B cierra su navegador. Aqui no hay canal: cuenta su ultima senal, que la
  // base imitada envejece para no esperar de verdad.
  await b.context().close();
  sala.senal[USUARIO_B] = Date.now() - 100_000;
  await expect(
    a.getByText(/^Invitado se desconectó\. Si no vuelve en \d:\d\d, la serie es tuya\.$/),
  ).toBeVisible({ timeout: 10_000 });
  expect(sala.estado).toBe("entre_juegos");

  sala.senal[USUARIO_B] = Date.now() - 125_000;
  await expect(
    a.getByRole("heading", { name: "Ganaste la serie: Invitado abandonó" }),
  ).toBeVisible({ timeout: 15_000 });
  expect(sala.motivo).toBe("abandono");
  expect(base.privado.filter((p) => p.mesa === sala.id)).toEqual([]);
});

for (const tema of ["dark", "light"] as const) {
  test(`@a11y la sala, la mesa en linea, el resultado, entre juegos y el final, tema ${tema === "dark" ? "oscuro" : "claro"}`, async ({
    browser,
  }, info) => {
    test.skip(!MESA, "solo con la mesa encendida");
    test.skip(info.project.name !== "escritorio", "una vez basta");
    test.setTimeout(120_000);
    const { a, b } = await empezarPartida(browser, tema, (a) =>
      sinViolaciones(a, "la sala abierta"),
    );

    await jugarADefensa(a, b, 1);
    await sinViolaciones(a, "la mesa en linea");

    await a.getByRole("button", { name: "Partida" }).click();
    await expect(a.getByRole("menu", { name: "Partida" })).toBeInViewport({ ratio: 1 });
    await sinViolaciones(a, "el menu de la partida");
    // El mismo boton lo cierra.
    await a.getByRole("button", { name: "Partida" }).click();
    await expect(a.getByRole("menu")).toHaveCount(0);
    await enPartida(a, "Terminar juego");
    await expect(a.getByRole("dialog", { name: "Terminar el juego" })).toBeVisible();
    await sinViolaciones(a, "terminar el juego");
    await a
      .getByRole("dialog", { name: "Terminar el juego" })
      .getByRole("button", { name: "Gané" })
      .click();

    const pregunta = b.getByRole("alert").filter({ hasText: "¿Estás de acuerdo?" });
    await expect(pregunta).toBeVisible({ timeout: 10_000 });
    await sinViolaciones(b, "el resultado declarado");
    await pregunta.getByRole("button", { name: "Sí, de acuerdo" }).click();

    await expect(b.getByRole("heading", { name: "Tú 0 – 1 Anfitrión" })).toBeVisible({
      timeout: 10_000,
    });
    await sinViolaciones(b, "entre juegos");
    await b.getByRole("button", { name: "Abandonar la serie" }).click();
    await expect(b.getByRole("dialog", { name: "¿Abandonar la serie?" })).toBeVisible();
    await sinViolaciones(b, "abandonar la serie");
    await b.getByRole("button", { name: "Cancelar" }).filter({ visible: true }).click();

    // Juego 2: B se rinde y A gana la serie.
    await b.getByRole("button", { name: "Listo para el juego 2" }).click();
    await a.getByRole("button", { name: "Listo para el juego 2" }).click();
    await expect(zona(b, "Mano")).toHaveAttribute("aria-label", "Mano, 8 cartas", {
      timeout: 15_000,
    });
    await terminarJuego(b, "Rendirme");
    await expect(a.getByRole("heading", { name: "Ganaste la serie 2 – 0" })).toBeVisible({
      timeout: 10_000,
    });
    await sinViolaciones(a, "la serie terminada");
  });
}

test("se conecta a la mesa aunque las primeras uniones al canal fallen", async ({
  browser,
}, info) => {
  test.skip(!MESA, "solo con la mesa encendida");
  test.skip(info.project.name !== "escritorio", "una vez basta");
  test.setTimeout(60_000);
  // Las dos primeras uniones al canal fallan (una de cada jugador, o las
  // dos del primero que llega): la mesa lo reintenta sola.
  const { a, b } = await empezarPartida(browser, undefined, undefined, 2);
  await expect(zona(a, "Mano de Invitado")).toHaveAttribute(
    "aria-label",
    "Mano de Invitado, 8 cartas",
  );
  await expect(a.getByText("No se pudo conectar a la mesa.")).toBeHidden();
  await expect(b.getByText("No se pudo conectar a la mesa.")).toBeHidden();
  await jugarADefensa(a, b, 1);
});

test("con rival, la barra y la mano quedan a la vista al recorrer la mesa", async ({
  browser,
}, info) => {
  test.skip(!MESA, "solo con la mesa encendida");
  test.skip(info.project.name !== "escritorio", "una vez basta");
  test.setTimeout(60_000);
  const { a, b } = await empezarPartida(browser);
  const mano = zona(a, "Mano");
  const pasar = a.getByRole("button", { name: "Pasar turno" });

  // Los rotulos caben en su zona y se leen: 11 px de verdad, ya escalados.
  const rotulos = await a.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[data-zona] > p")].map((p) => {
      const r = p.getBoundingClientRect();
      const z = p.parentElement!.getBoundingClientRect();
      const escala = r.width / p.offsetWidth;
      return {
        cabe: r.left >= z.left && r.right <= z.right,
        px: Math.round(parseFloat(getComputedStyle(p).fontSize) * escala),
      };
    }),
  );
  expect(rotulos).toHaveLength(20);
  expect(rotulos.every((r) => r.cabe && r.px === 11)).toBe(true);

  // Arriba, al medio y mas abajo: la mano entera y el turno no se mueven.
  for (const y of [0, 200, 400]) {
    await a.evaluate((alto) => window.scrollTo(0, alto), y);
    await expect(mano).toBeInViewport({ ratio: 0.99 });
    await expect(pasar).toBeInViewport({ ratio: 0.99 });
  }

  // Soltar sobre la barra no manda la carta a la zona que tapa.
  const carta = mano.getByRole("button").first();
  const c = (await carta.boundingBox())!;
  const p = (await pasar.boundingBox())!;
  await a.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await a.mouse.down();
  await a.mouse.move(p.x + p.width / 2, p.y + p.height / 2, { steps: 8 });
  await a.mouse.up();
  await expect(mano).toHaveAttribute("aria-label", "Mano, 8 cartas");

  // De la mano fija a una zona del tablero desplazado, y el rival la ve.
  const ataque = zona(a, "Línea de Ataque");
  const z = (await ataque.boundingBox())!;
  const d = (await carta.boundingBox())!;
  await a.mouse.move(d.x + d.width / 2, d.y + d.height / 2);
  await a.mouse.down();
  await a.mouse.move(z.x + z.width / 2, z.y + z.height / 2, { steps: 8 });
  await a.mouse.up();
  await expect(ataque).toHaveAttribute("aria-label", "Línea de Ataque, 1 carta");
  await expect(zona(b, "Línea de Ataque de Anfitrión")).toHaveAttribute(
    "aria-label",
    "Línea de Ataque de Anfitrión, 1 carta",
  );

  // Con las flechas, la carta enfocada no queda tapada.
  await a.evaluate(() => window.scrollTo(0, 0));
  await mano.getByRole("button").first().focus();
  for (let i = 0; i < 6; i++) {
    await a.keyboard.press("ArrowUp");
    const visible = await a.evaluate(() => {
      const el = document.activeElement!;
      const r = el.getBoundingClientRect();
      const enMedio = r.left + r.width / 2;
      return [r.top + 2, r.bottom - 2].every((y) =>
        el.contains(document.elementFromPoint(enMedio, y)),
      );
    });
    expect(visible).toBe(true);
  }
});

test("abandonar la serie se la da al rival y cierra la sala para los dos", async ({
  browser,
}, info) => {
  test.skip(!MESA, "solo con la mesa encendida");
  test.skip(info.project.name !== "escritorio", "una vez basta");
  test.setTimeout(60_000);
  const { a, b, base, codigo } = await empezarPartida(browser);
  const sala = base.salas[0];
  await jugarADefensa(a, b, 1);

  await enPartida(a, "Abandonar la serie");
  const confirmar = a.getByRole("dialog", { name: "¿Abandonar la serie?" });
  await expect(confirmar).toContainText(
    "La serie es para Invitado y la sala se cierra para los dos.",
  );
  await confirmar.getByRole("button", { name: "Abandonar la serie" }).click();

  await expect(a.getByRole("heading", { name: "Abandonaste la serie" })).toBeVisible({
    timeout: 10_000,
  });
  await expect(
    b.getByRole("heading", { name: "Ganaste la serie: Anfitrión abandonó" }),
  ).toBeVisible({ timeout: 10_000 });
  expect(sala.estado).toBe("terminada");
  expect(sala.motivo).toBe("retiro");
  expect(sala.ganador).toBe(USUARIO_B);
  expect(base.privado.filter((p) => p.mesa === sala.id)).toEqual([]);

  // Ya no esta entre las salas abiertas.
  await a.goto("/mesa/");
  await expect(a.getByRole("button", { name: "Crear sala" })).toBeVisible();
  await a.waitForLoadState("networkidle");
  await expect(a.getByText(codigo)).toHaveCount(0);
});

test("entrando desde la navbar, con la CSP de Cloudflare, los dos se conectan", async ({
  browser,
}, info) => {
  test.skip(!MESA, "solo con la mesa encendida");
  test.skip(info.project.name !== "escritorio", "una vez basta");
  test.setTimeout(90_000);
  const base = baseNueva();
  const rt = tiempoReal();
  const bloqueos: string[] = [];
  const vigilar = (p: Page) =>
    p.on("console", (m) => {
      if (/Content Security Policy|Refused to connect/.test(m.text()))
        bloqueos.push(m.text());
    });

  // Los dos entran al sitio por el catalogo y llegan a la mesa por la navbar:
  // el router de Next cambia la URL sin cambiar de documento ni de CSP.
  const a = await jugador(browser, USUARIO_A, base, rt, undefined, true);
  vigilar(a);
  await a.goto("/catalogo/");
  await a.getByRole("link", { name: "Mesa", exact: true }).click();
  await a.getByRole("button", { name: "Crear sala" }).click();
  await a.waitForURL(/\/mesa\/\?s=/);
  const titulo = await a.getByRole("heading", { level: 1 }).textContent();
  const codigo = titulo?.match(/Sala\s*([A-Z0-9]{6})/)?.[1] ?? "";

  const b = await jugador(browser, USUARIO_B, base, rt, undefined, true);
  vigilar(b);
  await b.goto("/catalogo/");
  await b.getByRole("link", { name: "Mesa", exact: true }).click();
  await b.getByRole("textbox", { name: "Código de la sala" }).fill(codigo);
  await b.getByRole("button", { name: "Unirse" }).click();
  await b.waitForURL(/\/mesa\/\?s=/);

  await elegirBarajaYListo(a);
  await elegirBarajaYListo(b, true);
  await expect(zona(a, "Mano")).toHaveAttribute("aria-label", "Mano, 8 cartas", {
    timeout: 20_000,
  });
  await expect(zona(b, "Mano")).toHaveAttribute("aria-label", "Mano, 8 cartas");
  await expect(a.getByText("Invitado está conectado")).toBeVisible();
  await expect(b.getByText("Anfitrión está conectado")).toBeVisible();
  await jugarADefensa(a, b, 1);
  expect(bloqueos, bloqueos.join("\n")).toEqual([]);

  // La imitacion de Realtime reemplaza el WebSocket de la pagina y la CSP no
  // lo ve: lo que se comprueba es que, al jugar, el documento ya es uno de
  // /mesa (la sala se recargo) y que su CSP deja pasar el wss://.
  for (const p of [a, b]) {
    const documento = await p.evaluate(
      () =>
        new URL(
          (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming)
            .name,
        ).pathname,
    );
    expect(documento).toBe("/mesa/");
    expect(cspPara(documento)).toMatch(/connect-src[^;]* wss:\/\//);
  }
});
