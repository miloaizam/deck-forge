import { expect, test, type Page } from "@playwright/test";

import { entrarSimulado } from "./supabase-simulado";

/**
 * Recorridos basicos del sitio construido. Cada prueba arranca con el
 * localStorage vacio (Playwright abre un contexto nuevo por prueba).
 */

// El constructor, Mis barajas y la coleccion piden cuenta: cada prueba entra
// con una de mentira contra un Supabase simulado (no hace nada si las cuentas
// estan apagadas). Lo que se ve sin cuenta lo prueba `nube.spec.ts`.
test.beforeEach(async ({ page }) => {
  await entrarSimulado(page);
});

/**
 * Agrega al constructor la primera carta que se pueda agregar, y espera a que
 * entre: un «+» pulsado antes de que llegue el catalogo queda en espera y se
 * aplica al llegar, y recargar antes lo perderia.
 */
async function agregarPrimera(page: Page) {
  const mas = page.getByRole("button", { name: /^Agregar .+ a la baraja$/ }).first();
  const nombre = (await mas.getAttribute("aria-label"))!
    .replace(/^Agregar /, "")
    .replace(/ a la baraja$/, "");
  await mas.click();
  await expect(
    page.getByRole("button", { name: `Quitar una copia de ${nombre}` }).first(),
  ).toBeEnabled();
}

test("el catalogo abre el detalle de una carta y Esc lo cierra", async ({ page }) => {
  await page.goto("/catalogo/");
  await page
    .getByRole("button", { name: /^Ver detalle de / })
    .first()
    .click();
  const modal = page.getByRole("dialog");
  await expect(modal).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
});

/**
 * El panel de la baraja: al costado desde `lg` (1024) y, por debajo, en una
 * hoja que se abre desde la barra fija del pie.
 */
async function abrirPanel(page: Page) {
  if (page.viewportSize()!.width >= 1024) return page.locator("aside");
  await page.getByRole("button", { name: /^Abrir el panel de la baraja/ }).click();
  return page.getByRole("dialog");
}

test("la pagina actual no se pulsa y una que no existe avisa", async ({ page }) => {
  await page.goto("/catalogo/");
  const paginas = page.getByRole("navigation", { name: "Paginación" });
  await expect(paginas.locator('[aria-current="page"]')).toHaveText("Página 1");
  await expect(paginas.getByRole("button", { name: "Página 1" })).toHaveCount(0);
  await paginas.getByRole("button", { name: "Página 2" }).click();
  await expect(paginas.locator('[aria-current="page"]')).toHaveText("Página 2");

  const campo = page.getByRole("textbox", { name: /^Ir a una página/ });
  await campo.fill("9999");
  await campo.press("Enter");
  await expect(
    page.getByText(/^La página 9999 no existe: hay \d+\.$/).last(),
  ).toBeVisible();
  await expect(campo).toHaveValue("2");
});

test("la ayuda busca entre sus preguntas", async ({ page }) => {
  await page.goto("/catalogo/");
  await page.getByRole("button", { name: "Ayuda y preguntas frecuentes" }).click();
  const ayuda = page.getByRole("dialog", { name: "Ayuda" });
  const campo = ayuda.getByRole("searchbox", { name: "Buscar en la ayuda" });
  await campo.fill("side");
  await expect(ayuda.getByText("¿Cómo armo el side deck?")).toBeVisible();
  await expect(ayuda.getByText("¿Qué es DeckForge?")).toHaveCount(0);
  await campo.fill("zzzz");
  await expect(ayuda.getByText("Ninguna pregunta habla de «zzzz»")).toBeVisible();
});

test("el indice de Novedades salta a un mes que aun no se cargaba", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, "el indice va solo en escritorio");
  await page.goto("/novedades/");
  const mes = page.getByRole("navigation", { name: "Por mes" }).getByRole("link").last();
  const destino = (await mes.getAttribute("href")) ?? "";
  await expect(page.locator(destino)).toHaveCount(0);
  await mes.click();
  await expect(page).toHaveURL(new RegExp(`${destino}$`));
  await expect(page.locator(destino)).toBeInViewport();
});

test.describe("constructor", () => {
  test("pregunta si recuperar la baraja sin guardar", async ({ page }) => {
    await page.goto("/constructor/");
    await agregarPrimera(page);
    await page.reload();
    // El aviso va dos veces en la pagina (sobre el panel y, bajo lg, sobre los
    // filtros) y la pregunta sale tambien en la ayuda: se mira el visible.
    const aviso = page
      .getByRole("status")
      .filter({ hasText: "¿Recuperar baraja sin guardar?", visible: true });
    await expect(aviso).toBeVisible();
    await aviso.getByRole("button", { name: "Recuperar", exact: true }).click();
    await expect(aviso).toBeHidden();
    await expect(page.getByText("Baraja sin guardar recuperada.").last()).toBeVisible();
  });

  test("toda la tarjeta de Mis barajas abre la baraja", async ({ page }) => {
    await page.goto("/constructor/");
    await agregarPrimera(page);
    const panel = await abrirPanel(page);
    await panel.getByRole("textbox", { name: "Nombre de la baraja" }).fill("Prueba");
    await panel.getByRole("button", { name: "Guardar baraja" }).click();
    // Incompleta: pide confirmar.
    await page.getByRole("button", { name: "Guardar igual" }).click();
    await expect(page).toHaveURL(/\/baraja\/\?m=/);

    await page.goto("/barajas/");
    // Un clic en la tarjeta, lejos del titulo y de los botones.
    await page
      .getByRole("listitem")
      .filter({ hasText: "Prueba" })
      .click({ position: { x: 200, y: 50 } });
    await expect(page).toHaveURL(/\/baraja\/\?m=/);
  });
});

/** Cambia de lista en la coleccion, con el selector «Qué cartas mostrar». */
async function verLista(page: Page, lista: "Tengo" | "Faltan" | "Agregar") {
  await page.getByRole("button", { name: /^Qué cartas mostrar/ }).click();
  await page.getByRole("option", { name: new RegExp(`^${lista}`) }).click();
}

test("en «Faltan» se anotan mas de tres copias", async ({ page }) => {
  await page.goto("/coleccion/?ver=agregar");
  const corazon = page.getByRole("button", { name: / me falta$/ }).first();
  const nombre = (await corazon.getAttribute("aria-label"))!.replace(/ me falta$/, "");
  await corazon.click();
  await verLista(page, "Faltan");
  const sumar = page.getByRole("button", {
    name: `Sumar una copia que falta de ${nombre}`,
  });
  for (let i = 0; i < 4; i++) await sumar.click();
  await expect(page.getByLabel("5 copias")).toBeVisible();
  await expect(sumar).toBeEnabled();
});

test("una carta puede estar en «Tengo» y en «Faltan» a la vez", async ({ page }) => {
  await page.goto("/coleccion/?ver=agregar");
  // La primera fila del catalogo; los botones se buscan dentro de ella, porque
  // un nombre puede estar contenido en otro («Caín», «Marca de Caín»).
  const primera = page.getByRole("listitem").filter({ hasText: /./ }).first();
  const corazon = primera.getByRole("button", { name: / me falta$/ });
  const nombre = (await corazon.getAttribute("aria-label"))!.replace(/ me falta$/, "");
  await primera.getByRole("button", { name: `Tengo ${nombre}` }).click();
  // Con la carta ya en «Tengo», el corazon sigue disponible.
  await corazon.click();
  await expect(corazon).toHaveAttribute("aria-pressed", "true");

  // En las dos listas solo esta esa carta: su fila es la unica.
  await verLista(page, "Faltan");
  const fila = page.locator(".fila-coleccion");
  await expect(fila).toHaveCount(1);
  await fila.getByRole("button", { name: /^Sumar una copia que falta/ }).click();
  await expect(fila).toContainText("tienes 1");
  await expect(fila.getByLabel("2 copias")).toBeVisible();

  // «Conseguí una» pasa una sola copia.
  await fila.getByRole("button", { name: /^Conseguí una copia/ }).click();
  await expect(fila).toContainText("tienes 2");
  await expect(fila.getByLabel("1 copia", { exact: true })).toBeVisible();

  await verLista(page, "Tengo");
  await expect(fila).toHaveCount(1);
  await expect(fila).toContainText(nombre);
  await expect(fila).toContainText("te falta 1");
  await expect(fila.getByLabel("2 copias")).toBeVisible();
});

test("«Lista» copia la colección como texto para un chat", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    localStorage.setItem(
      "deckforge-coleccion",
      JSON.stringify({ v: 1, cartas: { "ee-050": 3 }, quiero: {} }),
    );
  });
  await page.goto("/coleccion/");
  await page.getByRole("button", { name: "Copiar la lista como texto" }).click();
  await expect(page.getByText(/^Lista copiada/).first()).toBeAttached();
  const texto = await page.evaluate(() => navigator.clipboard.readText());
  expect(texto).toBe(
    "*Tengo* (3 cartas)\n\n*Aliados* (3)\n3x Akiko Yamamoto (Escuelas Elementales, Mega Real)",
  );
});

test.describe("el catalogo llega aparte del HTML", () => {
  test("los filtros de la URL se aplican al llegar el catalogo", async ({ page }) => {
    await page.goto("/catalogo/?q=akiko");
    await expect(
      page.getByRole("button", { name: /Akiko Yamamoto/ }).first(),
    ).toBeVisible();
  });

  test("el filtro de efecto va en la URL y filtra por lo que la carta hace", async ({
    page,
  }) => {
    // Kaidan hace Indestructibles a tus Oros; Espartacus solo lo es.
    await page.goto("/catalogo/?q=Kaidan&efecto=Dar%20Indestructible");
    await expect(
      page.getByRole("button", { name: /^Ver detalle de Kaidan/ }).first(),
    ).toBeVisible();
    await page.goto("/catalogo/?q=Espartacus&efecto=Dar%20Indestructible");
    await expect(
      page.getByText("Ninguna carta coincide con esa búsqueda."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^Ver detalle de Espartacus/ }),
    ).toHaveCount(0);

    await page.goto("/catalogo/");
    await page.getByRole("button", { name: /Filtros/ }).click();
    await page.getByRole("button", { name: /^Efecto/ }).click();
    await page.getByRole("option", { name: "Desterrar" }).click();
    await expect(page).toHaveURL(/efecto=Desterrar/);
  });

  test("si el catalogo no baja, se puede reintentar", async ({ page }) => {
    let fallar = true;
    await page.route("**/data/cards.json", (route) =>
      fallar ? route.abort() : route.continue(),
    );
    // La coleccion no tiene nada que mostrar sin el catalogo.
    await page.goto("/coleccion/");
    await expect(page.getByText("No se pudo cargar el catálogo.")).toBeVisible();
    fallar = false;
    await page.getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByRole("button", { name: /^Qué cartas mostrar/ })).toBeVisible();
    await expect(page.getByText("No se pudo cargar el catálogo.")).toHaveCount(0);
  });

  test("un «+» pulsado antes del catalogo se aplica al llegar", async ({ page }) => {
    let soltar: () => void = () => {};
    const espera = new Promise<void>((r) => (soltar = r));
    await page.route("**/data/cards.json", async (route) => {
      await espera;
      await route.continue();
    });
    await page.goto("/constructor/");
    // La primera pagina ya esta en el HTML: se ve y se pulsa antes que llegue
    // el catalogo.
    const mas = page.getByRole("button", { name: /^Agregar .+ a la baraja$/ }).first();
    const nombre = (await mas.getAttribute("aria-label"))!
      .replace(/^Agregar /, "")
      .replace(/ a la baraja$/, "");
    await mas.click();
    const quitar = page.getByRole("button", { name: `Quitar una copia de ${nombre}` });
    await expect(quitar.first()).toBeDisabled();
    soltar();
    await expect(quitar.first()).toBeEnabled();
  });
});

/**
 * Ninguna ruta se sale de la pantalla a lo ancho: en el telefono (412), en la
 * tableta (768) y en el escritorio. El margen de 1 px es el redondeo
 * sub-pixel.
 */
const RUTAS = [
  "/",
  "/catalogo/",
  "/catalogo/escuelas-elementales/",
  "/constructor/",
  "/barajas/",
  "/coleccion/",
  "/coleccion/?ver=agregar",
  "/documentos/",
  "/documentos/dar/",
  "/documentos/fe-de-erratas/",
  "/documentos/banlist/",
  "/documentos/banlist/vcr/",
  "/documentos/banlist/infanteria/",
  "/novedades/",
  "/cuenta/",
  "/comunidad/",
  "/privacidad/",
  "/mesa/practica/",
  "/no-existe/",
];

test("ninguna ruta tiene scroll horizontal", async ({ page }) => {
  for (const ruta of RUTAS) {
    await page.goto(ruta);
    await page.waitForLoadState("networkidle");
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra, ruta).toBeLessThanOrEqual(1);
  }
});

test("a 360 px el menu, los filtros y la hoja caben en la pantalla", async ({
  page,
}, info) => {
  // Fija su propio ancho: basta con correrla una vez.
  test.skip(info.project.name !== "telefono", "una vez basta");
  await page.setViewportSize({ width: 360, height: 740 });
  const sobra = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

  await page.goto("/catalogo/");
  await page.getByRole("button", { name: "Abrir el menú" }).click();
  await expect(page.getByRole("link", { name: "Documentos" }).last()).toBeVisible();
  expect(await sobra()).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: "Cerrar el menú" }).click();

  await page.getByRole("button", { name: /Filtros/ }).click();
  expect(await sobra()).toBeLessThanOrEqual(1);

  await page.goto("/constructor/");
  await agregarPrimera(page);
  const hoja = await abrirPanel(page);
  await expect(hoja.getByRole("button", { name: "Guardar baraja" })).toBeInViewport();
  expect(await sobra()).toBeLessThanOrEqual(1);
});

test.describe("la carta del detalle se inclina", () => {
  const cuerpo = (page: Page) => page.locator("dialog[open] .carta-3d-cuerpo");
  const rotada = (page: Page) =>
    cuerpo(page).evaluate((e) => getComputedStyle(e).transform.startsWith("matrix3d"));

  async function abrir(page: Page) {
    await page.goto("/catalogo/");
    await page
      .getByRole("button", { name: /^Ver detalle de / })
      .first()
      .click();
    await expect(cuerpo(page)).toBeVisible();
  }

  test("con el cursor, y vuelve al salir", async ({ page, isMobile }) => {
    test.skip(isMobile, "sin cursor");
    await abrir(page);
    const caja = (await cuerpo(page).boundingBox())!;
    await page.mouse.move(caja.x + caja.width * 0.2, caja.y + caja.height * 0.2, {
      steps: 4,
    });
    await expect.poll(() => rotada(page)).toBe(true);
    await page.mouse.move(2, 2);
    await expect.poll(() => rotada(page)).toBe(false);
  });

  test("con el dedo, mientras la arrastra", async ({ page }) => {
    await abrir(page);
    const caja = (await cuerpo(page).boundingBox())!;
    const en = (fx: number, fy: number) => ({
      pointerType: "touch",
      pointerId: 7,
      bubbles: true,
      clientX: caja.x + caja.width * fx,
      clientY: caja.y + caja.height * fy,
    });
    await cuerpo(page).dispatchEvent("pointerdown", { ...en(0.5, 0.5), buttons: 1 });
    await cuerpo(page).dispatchEvent("pointermove", { ...en(0.85, 0.3), buttons: 1 });
    await expect.poll(() => rotada(page)).toBe(true);
    await cuerpo(page).dispatchEvent("pointerup", { ...en(0.85, 0.3), buttons: 0 });
    await expect.poll(() => rotada(page)).toBe(false);
  });

  test("con «reducir movimiento» se queda quieta", async ({ page, isMobile }) => {
    test.skip(isMobile, "sin cursor");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await abrir(page);
    const caja = (await cuerpo(page).boundingBox())!;
    await page.mouse.move(caja.x + caja.width * 0.2, caja.y + caja.height * 0.2, {
      steps: 4,
    });
    await page.waitForTimeout(300);
    expect(await rotada(page)).toBe(false);
  });
});

test.describe("el DAR", () => {
  test("el indice lleva a la seccion y la marca", async ({ page, isMobile }) => {
    await page.goto("/documentos/dar/");
    if (isMobile) {
      // Bajo lg el indice va plegado sobre el texto.
      await page.getByText("Índice", { exact: true }).filter({ visible: true }).click();
    }
    const indice = page
      .getByRole("navigation", { name: "Índice" })
      .filter({ visible: true });
    await indice.getByRole("link", { name: /Fases de juego/ }).click();
    await expect(page).toHaveURL(/#9$/);
    await expect(
      page.getByRole("heading", { name: /^9\s*Fases de juego/ }),
    ).toBeInViewport();
    if (!isMobile) {
      await expect(indice.getByRole("link", { name: /Fases de juego/ })).toHaveAttribute(
        "aria-current",
        "location",
      );
    }
  });

  test("una referencia lleva a su regla y una carta, al catalogo", async ({ page }) => {
    await page.goto("/documentos/dar/#2.4");
    const ref = page
      .locator(`[id="2.4"]`)
      .getByRole("link", { name: "8.1 Jugar una carta" })
      .first();
    await ref.click();
    await expect(page).toHaveURL(/#8\.1$/);
    await expect(page.locator(`[id="8.1"] h3`)).toBeInViewport();
    const carta = page
      .locator(`[id="4.3"]`)
      .getByRole("link", { name: "Trance Yoruba" })
      .first();
    await expect(carta).toHaveAttribute("href", /^\/catalogo\/?\?q=Trance%20Yoruba$/);
  });
});

test.describe("formatos", () => {
  test("en VCR el constructor no ofrece una Ultra Real", async ({ page }) => {
    await page.goto("/constructor/");
    const buscador = page.getByRole("searchbox", { name: "Buscar cartas" });
    await buscador.fill("Kirin");
    await expect(
      page.getByRole("button", { name: /^Ver detalle de Kirin/ }).first(),
    ).toBeVisible();

    const panel = await abrirPanel(page);
    await panel.getByRole("button", { name: /^Formato/ }).click();
    await panel.getByRole("option", { name: "VCR", exact: true }).click();
    await expect(panel.getByRole("button", { name: "Formato VCR" })).toBeVisible();
    if (page.viewportSize()!.width < 1024) await page.keyboard.press("Escape");
    // La busqueda es difusa y trae otras: lo que importa es que Kirin no.
    await expect(page.getByRole("button", { name: /^Ver detalle de Kirin/ })).toHaveCount(
      0,
    );
  });

  test("el catalogo se mira con el formato de la URL", async ({ page }) => {
    // Rayo de Luna es Real: entra en VCR y no en Infanteria.
    await page.goto("/catalogo/?formato=vcr&q=Rayo%20de%20Luna");
    await expect(
      page.getByRole("button", { name: /^Ver detalle de Rayo de Luna/ }).first(),
    ).toBeVisible();
    await page.goto("/catalogo/?formato=infanteria&q=Rayo%20de%20Luna");
    await expect(page.getByText(/^Mostrando /)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^Ver detalle de Rayo de Luna/ }),
    ).toHaveCount(0);
  });

  test("las marcas de la grilla son las de la Banlist del formato", async ({ page }) => {
    // Scarbo: Unica en Estandar (marca Errata), baneada en VCR.
    const scarbo = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("button", { name: /^Ver detalle de Scarbo/ }) })
      .first();
    await page.goto("/catalogo/?q=Scarbo");
    await expect(scarbo.getByText("Errata", { exact: true })).toBeVisible();
    await expect(scarbo.getByText("Baneada", { exact: true })).toHaveCount(0);
    await page.goto("/catalogo/?q=Scarbo&formato=vcr");
    await expect(scarbo.getByText("Baneada", { exact: true })).toBeVisible();
    // Y la carta se apaga a gris; en su detalle, no.
    await expect(scarbo.locator("img.carta-baneada")).toBeVisible();
    await scarbo.getByRole("button", { name: /^Ver detalle/ }).click();
    const detalle = page.getByRole("dialog");
    await expect(detalle.getByText("Baneada", { exact: true })).toBeVisible();
    await expect(detalle.locator(".carta-baneada")).toHaveCount(0);
  });

  test("el detalle dice el formato y cuantas cartas hay de cada tipo", async ({
    page,
  }) => {
    // Una baraja VCR compartida: 18 Aliados, 1 Arma, 6 Talismanes y 2 Totems.
    await page.goto("/baraja/#d=AgxEcmFnb25lcyBWQ1IEBf4TwEBAQEBNoCAogaBA");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dragones VCR");
    await expect(page.getByText("FormatoVCR")).toBeVisible();
    for (const t of ["18 Aliados", "1 Arma", "6 Talismanes", "2 Tótems"]) {
      await expect(
        page.getByRole("listitem").filter({ hasText: t }).first(),
      ).toBeVisible();
    }
  });

  test("la mesa del detalle marca las cartas con errata y las baneadas", async ({
    page,
  }) => {
    // Shingas tiene errata y Traer el Horror esta baneada en Estandar.
    await page.goto("/baraja/#d=AgVMYXpvcxDA_k2gB_FFSJ-BKGrIaQH83YKQfwJA");
    const pila = (nombre: string) =>
      page
        .getByRole("listitem")
        .filter({ has: page.getByRole("button", { name: nombre }) });
    // Sin pie, la pila lo dice en su nombre; el marco es solo color.
    await expect(pila("Ver Shingas · 2 copias · Errata")).toBeVisible();
    await expect(pila("Ver Traer el Horror · 2 copias · Baneada")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Ver Lararium · 3 copias", exact: true }),
    ).toBeVisible();
    // Los avisos iguales van en una sola linea que nombra las cartas.
    await expect(
      page.getByText(/^Únicas con más de 1 copia: Shingas \(3\), /),
    ).toBeVisible();
  });

  test("cada Banlist se abre desde Documentos", async ({ page }) => {
    await page.goto("/documentos/");
    await page
      .getByRole("region", { name: "Banlist Infantería" })
      .getByRole("link", { name: "Banlist Infantería", exact: true })
      .click();
    await expect(page).toHaveURL(/\/documentos\/banlist\/infanteria\/?$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Banlist Infantería",
    );
    await expect(page.getByRole("heading", { name: /^Errantes/ })).toBeVisible();
  });
});

test("Novedades se abre desde la navbar, y la fila cabe en cualquier ancho", async ({
  page,
}) => {
  await entrarSimulado(page);
  await page.goto("/catalogo/");
  await page.getByRole("banner").getByRole("link", { name: "Novedades" }).click();
  await expect(page).toHaveURL(/\/novedades\/$/);
  for (const width of [320, 360, 381, 412, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const sobra = await page
      .locator("header nav")
      .first()
      .evaluate((nav) => nav.scrollWidth - nav.clientWidth);
    expect(sobra, `a ${width} px`).toBeLessThanOrEqual(0);
  }
});
