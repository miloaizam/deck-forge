# CLAUDE.md — cómo se trabaja en DeckForge

Las reglas para escribir código aquí, sea persona o agente. Lo visual está en
[DESIGN.md](DESIGN.md). Este archivo dice **cómo se hace**, no qué se hizo:
el qué está en el código, en los tests y en `git log`. Si una regla de aquí
choca con el código, avisa en vez de elegir en silencio.

---

## 1. Qué es

Deckbuilder web para el formato **Escuelas Elementales** de Mitos y Leyendas,
con tres modalidades: **Estándar**, **VCR** e **Infantería** (§6).

- **100 % estático**: `output: "export"`, sin servidor propio. Todo corre en el
  navegador.
- **El catálogo** es data fija: archivos generados en el build.
- **Lo del usuario** (barajas, colección) vive en `localStorage`. Con cuenta
  (Google, vía **Supabase**) se sincroniza, y hay una **Comunidad** de barajas
  públicas. La seguridad la ponen las reglas por fila (RLS) de
  `supabase/esquema.sql`, porque no hay servidor nuestro. Detalle completo en
  [`docs/cuentas.md`](docs/cuentas.md).
- **La mesa de juego 1v1** (`/mesa`) usa Supabase Realtime. Detalle en
  [`GAME.md`](GAME.md).

**Archivos temporales**, que se borrarán cuando se vacíen:
[`TODO.md`](TODO.md), la única lista de lo pendiente y lo roto, y
[`GAME.md`](GAME.md), el plan por sesiones de la mesa. Antes de un cambio, mira
si ya está anotado. **Al hacerlo, se borra su entrada en el mismo commit**; si
queda a medias, se reescribe con lo que falta. Lo que descubras roto y no
arregles en el momento se anota en `TODO.md`, en su grupo.

---

## 2. Stack

| Capa | Herramienta |
|---|---|
| Framework | Next.js 16 · App Router · `output: "export"`. **Next 16 no es el que conoces**: antes de usar una API de Next, lee su guía en `node_modules/next/dist/docs/` (el bloque en inglés al final de este archivo lo exige `next dev`: no se borra) |
| UI | React 19 + TypeScript `strict` |
| Estilos | Tailwind CSS v4, configurado en `globals.css` (no hay `tailwind.config.js`) |
| Tipografía | Space Grotesk local (`src/fonts/`, `next/font/local`): el build no baja nada |
| Iconos | `lucide-react` |
| Búsqueda | `minisearch` (`src/lib/catalog.ts`) |
| Validación | `zod/mini`, siempre con `import * as z from "zod/mini"` (§5) |
| Compartir baraja | binario propio (`deck-code.ts`); `lz-string` solo lee enlaces viejos |
| Cuentas | Supabase: solo `@supabase/auth-js` + `fetch` a la API REST; `@supabase/realtime-js` solo en `/mesa` |
| Pruebas | corredor de Node (unitarias), Playwright + axe-core (navegador, solo desarrollo) |
| Datos e imágenes | Python 3 + Pydantic + Pillow (`scripts/`), fuente `api.myl.cl` |
| Hosting | Cloudflare Pages: cada push a `main` publica `out/` |
| Paquetes | **pnpm** (`packageManager`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`) |

---

## 3. Comandos y entorno

Requisitos: **Node 24** (los tests usan el TypeScript nativo del corredor de
Node; hay `.nvmrc`), pnpm (`corepack enable pnpm`) y Python 3.10+ solo para
`scripts/`.

```bash
pnpm install         # instala, y deja puesto el hook de pre-commit
pnpm run dev         # http://localhost:3000
pnpm run build       # next build + csp-hashes -> out/
pnpm run preview     # sirve out/ en http://localhost:4173 (NO aplica _headers)
pnpm run check       # typecheck + lint + formato + tests (lo corre el pre-commit)
pnpm run test        # tests unitarios
pnpm run audit       # auditoría de seguridad de out/ (tras build)
pnpm run e2e         # Playwright en escritorio, teléfono y tableta (tras build)
pnpm run a11y        # axe-core, todas las páginas y los dos temas (tras build)
pnpm run e2e:nube    # build con Supabase simulado + e2e/nube.spec.ts
pnpm run e2e:mesa-apagada  # build con la mesa apagada + sus pruebas
pnpm run capturas    # todas las vistas, dos temas y dos tamaños, en capturas/salida (tras build)
pnpm run tablero     # con esas capturas, el tablero de diferencias en capturas/salida/tablero
pnpm run data:fetch <edicion>     # api.myl.cl -> data-src/ + images-src/
pnpm run data:card <edicion> <n>  # una carta suelta -> data-src/extras.json
pnpm run data:images              # images-src/ -> public/cards/*.webp
pnpm run data:cards               # data-src/ -> public/data/cards.json
```

- **Trampas de pnpm**: `pnpm audit` (sin `run`) es otra cosa, la auditoría de
  vulnerabilidades de pnpm. Y los argumentos van **sin** el `--` de npm.
- `typecheck` es `next typegen && tsc --noEmit`: los tipos de rutas los genera
  Next.
- **pre-commit** (`.pre-commit-config.yaml`) revisa **lo que está en el
  stage**: higiene, prettier, ESLint, tipos y tests. **El CI**
  (`.github/workflows/ci.yml`) repite eso, el build y `pnpm run audit` en cada
  push y PR. `--no-verify` se salta el hook, pero no el CI.
- Python corre en `.venv/` (git-ignorado):
  `python3 -m venv --without-pip .venv && curl -sSL https://bootstrap.pypa.io/get-pip.py | .venv/bin/python - && .venv/bin/pip install -r requirements.txt`.
- e2e y a11y **no** están en el CI (necesitan Chromium): se corren a mano
  antes de publicar un cambio de interfaz. Playwright va fijado exacto y no
  baja navegadores al instalar (`pnpm exec playwright install chromium` una
  vez).

---

## 4. Estructura

```
src/app/            rutas; las internas en (app)/, cuyo layout pone navbar, toasts y volver arriba
src/components/     componentes; subcarpetas por vista (builder, decks, coleccion, nube, mesa, documentos)
src/lib/            lógica pura con sus *.test.ts (tipos, esquemas, reglas, orden, erratas)
src/lib/mesa/       lógica de la mesa
data-src/           FUENTE editable del catálogo (un JSON por edición + extras + arte-alternativo)
public/data/        cards.json      GENERADO, no se edita
public/cards/       WebP + thumb/   GENERADO, no se edita
public/reglas/      PDF de los documentos (los genera documentos/fuente/generar.mjs)
public/_headers     plantilla de cabeceras; el build le pone los hashes de la CSP
documentos/fuente/  JSON del DAR, la Fe de Erratas y las Banlists + generador de PDF
supabase/           esquema.sql, mesa.sql (se pegan en Supabase), proyecto.json (URL y clave pública)
scripts/            Python de datos e imágenes, csp-hashes.mjs, audit_build.py
e2e/                Playwright: sitio, accesibilidad, nube (simulada), mesa
capturas/           fotos y medidas de cada vista, para comparar piezas (no son pruebas)
                    tablero/: diferencias por resolver y el generador que las compara
docs/               cuentas.md, brand.html (guía de marca), og-image.html
images-src/         originales pesados (git-ignorado)
```

| Quiero… | Está en |
|---|---|
| Cambiar cómo se ve algo | los tokens de `globals.css` y las constantes de `src/lib/ui.ts` |
| Reglas de construcción | `src/lib/deck-rules.ts` (+ `deck-rules.test.ts`) |
| Guardar o compartir barajas | `deck-storage.ts`, `deck-code.ts`, `deck-draft.ts`, `sync.ts` |
| Orden de las cartas | `card-order.ts`, el único orden de todas las vistas |
| Filtros y búsqueda | `catalog.ts` (facetas, URL, búsqueda) y `Filters.tsx` |
| Texto y keywords de una carta | `ability.ts`, `efectos.ts`, `AbilityText.tsx` |
| Erratas, Banlist y formatos | `erratas.ts`, `erratas-aplicadas.ts`, `en-formato.ts`, `formatos.ts` |
| Corregir una carta | `data-src/<edicion>.json` y luego `pnpm run data:cards` |
| Preguntas de la ayuda / Novedades | `src/lib/faq.ts` / `src/lib/novedades.ts` |

---

## 5. Cómo se programa aquí

### Lo básico
- **Server Components por defecto.** `"use client"` solo con estado, efectos o
  eventos, y lo más abajo posible: una isla chica, no la página entera.
- Un componente por archivo, en `PascalCase` y con el mismo nombre que el
  archivo. Las props se tipan con una `interface`, exportada solo si otro
  archivo la usa.
- **El código va en inglés; la interfaz y los campos del dominio, en español**
  (`tipo`, `raza`, `escuela`, `habilidad`). Los comentarios van sin tildes ni
  `ñ`; la UI y los datos, con acentuación correcta.
- `strict`, sin `any` ni `@ts-ignore`. Un `as` lleva un comentario que dice por
  qué es seguro. Los imports usan `@/`.
- Estilos con Tailwind y los tokens de marca, **nunca un hex suelto**. Clases
  condicionales con `cn()` (`@/lib/utils`). CSS suelto solo en `globals.css`.
- **Comenta el porqué**, en una línea. Si una decisión no se ve en el código,
  va en el comentario, no en este archivo.

### Reutilizar antes que escribir
Cada pieza que se repite tiene **una** versión. Antes de escribir clases o un
componente, busca la que ya existe:

- **Clases**: `src/lib/ui.ts`: `BOTON_*` (y sus `_COMPACTO`), `ENLACE`,
  `TEXT_FIELD`, `PASTILLA`, `CONTADOR`, `VACIO`, `AVISO_EN_LINEA`, `ANILLO`,
  `HOVER_PELIGRO` / `HOVER_AVISO`, `CONTORNO_CARTA`, `BLOQUEADO`,
  `BOTON_CONFIRMAR`, `COLUMNAS_GRILLA`, `CARD_RATIO`. Son strings enteros, no
  funciones, porque Tailwind no ve una clase armada en tiempo de ejecución. Si
  ninguna sirve, se agrega una ahí y en DESIGN.md §6.
- **Componentes**: `Select` (filtros, y con `requerido` un selector de valor
  fijo), `Filters` (la fila del buscador de todas las vistas), `toast()` +
  `Toaster` (todo aviso), `ConfirmDialog` con `tono`, `Vacio`, `Skeleton` y un
  `loading.tsx` por ruta, `AutoHeight` (cambios de alto), `RequiereCuenta`,
  `ConCatalogo` / `useCatalogo`, `CardModal`, `CardTile`, `DeckIssues` (el
  estado de una baraja, en todas partes), `ErrorScreen`.
- **Lógica**: `card-order.ts` (orden y agrupar impresiones), `catalog.ts`
  (facetas y filtros en la URL), `deck-rules.ts` (`canAdd` y `validateDeck`
  comparten contadores y mensajes, para que el «+» nunca permita algo que el
  validador rechace), `erratas.ts` (todo lo que depende del formato).

Si dos vistas hacen lo mismo de forma distinta, es un error: se unifican.

### Estado y datos del navegador
- **`localStorage` se lee con un store de módulo y `useSyncExternalStore`**,
  nunca con un efecto que haga `setState` (el compilador de React lo
  bloquea). Así se sincronizan las pestañas sin escribir nada más.
- **Todo lo que entra de fuera del bundle pasa por Zod**: `cards.json`,
  `localStorage`, la URL (query y fragmento) y las respuestas de Supabase. Se
  parsea a la defensiva, se acotan los textos **y los números** y se descarta
  lo desconocido sin reventar.
- **Nada desplaza datos del usuario.** Si una baraja no cabe bajo el tope de
  50, no entra; ninguna operación saca otra para hacerle sitio.
- `useSearchParams` exige un `<Suspense>`, y sin él solo falla el build de
  producción. Envuelve una hoja que no pinte nada, no la isla entera.
- Los filtros y el orden van en la URL (`filtersToSearch` /
  `filtersFromSearch`) y se escriben con `replaceState`. No se escribe nada
  antes de haberla leído.
- Una baraja compartida viaja en el **fragmento** (`#d=`, `#c=`): no llega al
  servidor.
- Un módulo `"use client"` entrega referencias, no valores: las constantes que
  necesita un Server Component van en `src/lib/`.

### Formatos ya publicados: solo se agrega
Lo que ya está en el navegador del usuario o en un enlace compartido no se
renombra, no se reordena y no se reutiliza:
- la clave `mazos` del sobre de `localStorage`;
- `PREFIJOS` de `deck-code.ts`, donde la posición es el código;
- `ids-anteriores.ts`: cada id viejo apunta directo al de hoy, sin cadenas;
- las URL de imagen: una imagen nueva lleva una URL nueva, porque `/cards/*`
  tiene 7 días de caché;
- los esquemas: un campo nuevo lleva `_default` y no sube `DECK_VERSION`.

### Rendimiento
- **El catálogo no va en el HTML.** Lo baja `useCatalogo()` una vez por sesión;
  el HTML trae solo la primera página y las facetas.
- **`zod/mini` con `import * as z`.** Un `import { z } from "zod"` mete ~280 KB
  en cada página con catálogo.
- El trabajo largo se parte en tandas que ceden el hilo (validar, indexar,
  ordenar). Un comparador se crea una vez, nunca un `localeCompare` con
  opciones dentro de un `sort`.
- Las imágenes van diferidas. Darles prioridad empeoró el LCP. No importes una
  constante desde un componente: arrastra el componente entero.
- Antes de dar por bueno un cambio de rendimiento, mídelo (Lighthouse en
  móvil, perfil de CPU a 4x).

### Interfaz
- **Mientras algo carga se ve su forma** (`Skeleton`), nunca un spinner. El
  esqueleto usa el mismo `<main>` y los mismos anchos que la página.
- Lo que se anima al cerrar **sigue montado mientras sale**: `hidden` en vez de
  `{open && …}`. Las animaciones son de CSS, sin librerías.
- Los componentes que viven en sitios de distinto ancho usan **container
  queries** (`@container` en el padre). Un elemento no puede consultarse a sí
  mismo.
- La interfaz dice **baraja**, nunca «mazo», salvo `Mazo Castillo`, que es
  texto impreso en la carta. `Side deck` queda en inglés.
- Avisos con `toast(texto, tono)`: `success`, `delete`, `info` o `warning`. El
  texto es impersonal (DESIGN.md §9). El mismo texto repetido no se apila.
- Lo que borra o descarta se confirma con `ConfirmDialog` y lleva
  `HOVER_PELIGRO` o `HOVER_AVISO`.

### En el mismo commit que el cambio
- La entrada de `TODO.md` se borra (o se reescribe con lo que falta).
- `src/lib/faq.ts`: la ayuda describe lo que la interfaz hace **hoy**, con los
  nombres que muestra.
- `src/lib/novedades.ts`, si al jugador le cambia algo. Lleva la fecha del
  commit y una `version` (mayor para lo grande, menor para Novedad o Mejora,
  parche para Arreglo o Aviso); el test exige el orden.
- `/privacidad`, si cambia lo que se guarda.
- `src/lib/types.ts` ↔ `scripts/schema.py`, que describen el mismo modelo.
- La regla de CLAUDE.md o DESIGN.md que cambie.
- Un test que falle sin el arreglo, si es un bug de datos o de reglas.

### Decisiones del proyecto
Cuando hay más de una forma razonable de hacer algo visible para el jugador,
**se pregunta**, no se supone. Las que ya están tomadas no se deshacen sin
preguntar, aunque una revisión las marque como error:
- el Side deck admite de 0 a 10 cartas, aunque el DAR pida 0 o 10;
- Kotengu, Tomoe, Punzón de Hueso, Adapa y Nammu llevan un texto elegido entre
  sus impresiones;
- el `codigo` es `XX-<edid>` aunque no coincida con el número impreso;
- las erratas impresas se corrigen en `data-src`, y la carta real queda para
  la página de erratas;
- la cinta de la portada no tiene pausa (va contra WCAG 2.2.2, a sabiendas);
- no hay librerías de animación ni archivo de respaldo; el atributo no tiene
  faceta propia;
- la navbar lleva seis enlaces como mucho.

---

## 6. El dominio del juego

**Reglas de baraja** (`deck-rules.ts`): 50 cartas; un oro inicial, que es un
Oro sin habilidad con **una sola copia** en el principal; al menos 15 Aliados
**o** 15 Tótems, de un solo tipo, nunca la suma; hasta 3 copias (1 si es
Única; sin tope los Oros sin habilidad y los Mercenarios); una afinidad; side
de 0 a 10 que comparte copias, Únicas y afinidad con el principal.

- **Las copias se cuentan por `identidad`, no por `id`**, sumando principal y
  side: las impresiones de una carta y sus artes alternativos son la misma
  carta. Dos homónimos distintos llevan `identidad` escrita a mano
  (`shuri-dominio`).
- **La afinidad es una lista de vías abiertas** (raza, escuela o atributo).
  Cada vía es una condición sobre **todos** los Aliados, y por eso `admite()`
  se resuelve en una línea. El atributo restringe solo a los Aliados, y un
  Aliado sin atributo cierra esa vía.
- **Los Oros son de tres clases** (`oros.ts`): con habilidad (carta normal),
  sin habilidad e inicial. Las reglas solo miran `oroSinHabilidad`, que cubre
  las dos últimas.
- **El orden de una baraja sale de la carta, no de las copias**, para que las
  filas no salten al cambiar una cantidad.

**Formatos.** Estándar (todas las frecuencias), VCR (Vasallo, Cortesano, Real)
e Infantería (Vasallo, Cortesano). Comparten el DAR y la Fe de Erratas; cada
uno tiene su Banlist.
- La frecuencia se mira por **identidad** y solo en las diez ediciones. Los
  Oros entran en los tres formatos.
- Todo `erratas.ts` recibe el formato, y un índice de reglas es de un solo
  formato.
- Una carta fuera de formato es un error grave y `canAdd` la frena. Una
  baneada se puede agregar, con aviso, pero la baraja «no cumple».
- En el enlace compartido el formato va en 2 bits, solo si no es Estándar.

**Erratas y Banlist se aplican al leer.** `data-src` guarda el texto impreso,
verificado contra el arte. `conErratas()` le aplica la errata del formato, y
lo que cambió se pinta en dorado (`resaltes`, `RESALTES_IMPRESOS`). Una
errata nueva requiere tres cosas: su reemplazo en `TEXTOS_ERRATADOS` (que
encuentre su texto en **todas** las impresiones), su resalte y la regla en
`efectoEnReglas` o `EFECTOS_A_MANO` si afecta a la construcción. Una Única no
es además Errante.

**Texto de las cartas.**
- **Cuando dos impresiones difieren, manda el ARTE de la más nueva**, nunca lo
  que diga la API. El texto vigente se propaga a las impresiones viejas; el
  estilo de declarar cada keyword, no.
- **`keywords` se deriva de lo que la carta declara** (`keywordsPropias()` en
  TS y `keywords_propias()` en Python, que son espejo), nunca de los flags de
  la API, que marcan la **mención**. Las keywords condicionales («mientras
  porte un Arma es Imbloqueable») van a mano y se listan en
  `keywords.test.ts`.
- `ability.ts` separa las declaraciones (puntos o guion: `Traición - coste`,
  `Inmunidad (Cartas Luz)`) del efecto. El recordatorio entre paréntesis se
  quita; el coste y la salvedad, no.
- «Efecto» (`efectos.ts`) filtra por lo que la carta **hace**, con patrones
  sobre el texto erratado sin recordatorios.
- Nada de HTML crudo: el texto se pinta con nodos y `<strong>`/`<ins>`.

**Ediciones del catálogo**: las diez del formato, más **Adicionales**
(`ad-`, cartas que se juegan y no están en las diez) y **Arte Alternativo**
(`aa-`, otras impresiones con la misma `identidad`). Un arte alternativo toma
**todo** de su carta salvo la imagen, el ilustrador, el origen y la
frecuencia, y su texto tiene que ser igual o casi igual (si cambia, es otra
carta: se pregunta). El orden del catálogo va por edición (de la más nueva a
la más vieja), luego por frecuencia (`FRECUENCIAS`) y luego por número; las
`parcial` van al final.

---

## 7. Datos del catálogo

- **La fuente de verdad es `data-src/`**, corregida a mano. `fetch_edition.py`
  no la pisa sin `--force`. `public/data/cards.json` y `public/cards/` son
  generados y el frontend solo los lee.
- **La API oficial miente, y en todas las ediciones.** Lo que manda es el
  **arte** de la carta (`public/cards/`). El fandom sirve para **detectar**
  diferencias (por `api.php?action=parse`), no para resolverlas.
- Sin Monumentos. El `codigo` es `XX-<edid>`. Nuestro slug lleva guion
  (`escuelas-elementales`); el de la API, a veces guion bajo (`API_SLUGS`).
- Para revisar muchas cartas, recorta con Pillow y monta planchas (esquinas
  para coste y Fuerza, cuadro de texto a 1,6×). Los números en relieve
  metálico necesitan `autocontrast`.

**Lista de chequeo para una edición nueva** (cada punto ya falló alguna vez):
1. ¿El listado arranca en 001, no tiene huecos y termina donde terminan las
   imágenes? Tantea `/static/cards/<ed>/<n>.png` unos números más allá.
2. ¿Hay dos cartas con el mismo PNG (el script avisa)? ¿Alguna imagen solo
   existe en `.jpg` o sin el cero a la izquierda?
3. ¿Coste y Fuerza coinciden con el arte en **todos** los Aliados? Pueden
   venir intercambiados. Fuerza a la izquierda, coste a la derecha.
4. ¿La frecuencia coincide con el escudo de color? Negro Ultra Real, plata
   Mega Real, púrpura Milenaria, dorado Real, rojo Cortesano, azul Vasallo,
   verde o morado Promocional. MyL numera por frecuencia: los tramos son
   contiguos.
5. ¿El atributo sale de la declaración del texto («Luz.»), no de los flags?
6. ¿Algún Aliado sin raza o sin Fuerza? Es un dato malo: léelo del arte.
7. ¿El ilustrador viene de relleno (`Mitos y Leyendas`) o con CRLF? Léelo del
   pie, o del lado del nombre. Unifica las grafías con las del catálogo.
8. ¿Hay nombres en minúscula (falló el `profile`), con espacios al final o con
   el nombre de la edición pegado?
9. ¿Textos de relleno (`xxxx`, `TEXTLESS`)? Un TEXTLESS real copia el texto de
   su impresión original.
10. ¿Saltos de línea raros (`↵`, `/n` literal, puntos pegados a la mayúscula,
    `" \n "`)? `clean_text()` cubre los vistos.
11. ¿El oro inicial queda como `frecuencia: "Oro"` y se llama
    `Oro Inicial <edición>`? ¿Hay Oros con texto de ambientación en
    `ability`?
12. ¿Las Legendarias usan otra plantilla, declaran las keywords a secas o
    desfasan el `edid`?
13. ¿Cada texto coincide con el arte, carta por carta? Busca habilidades de
    otra carta, frases comidas, «objetivo» de más o de menos y el caso
    funcional de «un Oro» contra «dos Oros».
14. ¿Las keywords condicionales están a mano, con su línea en
    `keywords.test.ts`?
15. `pnpm run data:cards`, `pnpm run test`, y anota en el commit contra qué se
    verificó cada corrección.

---

## 8. Seguridad

La superficie es mínima por diseño, y eso se vigila:

1. **Cabeceras** en `public/_headers`: CSP, `nosniff`, `X-Frame-Options:
   DENY`, `Referrer-Policy`, `Permissions-Policy` y HSTS.
2. **La CSP va por hashes**: `script-src` sin `'unsafe-inline'`. El build
   (`scripts/csp-hashes.mjs`) hashea cada script inline de cada página,
   incluido el que `next/script beforeInteractive` deja en `self.__next_s`, y
   escribe una regla por página que empieza con `! Content-Security-Policy`
   (sin el `!`, Cloudflare une las dos CSP). `connect-src` e `img-src` suman
   solo el host de Supabase, y `wss://` va solo en las páginas de `/mesa`.
   **Al subir de versión de Next, prueba en un navegador** que no aparezcan
   bloqueos: la auditoría no ve los scripts que se crean en tiempo de
   ejecución.
3. **Nada de HTML crudo**: sin `dangerouslySetInnerHTML` (ESLint lo
   bloquea), `eval` ni `new Function`.
4. **Validación con Zod** de todo lo externo (§5). Nombres y notas pierden
   los caracteres de control y de dirección de texto.
5. **Cero terceros**, salvo Supabase para quien usa la cuenta. Un visitante
   sin cuenta solo le habla a Supabase en la Comunidad y en una petición de la
   portada. `auth-js` se carga diferido.
6. **Cadena de suministro**: lockfile, dependencias mínimas, `allowBuilds` en
   `false` por defecto, `minimumReleaseAge`, Python con `==` y Actions y hooks
   fijados por SHA.
7. **Privacidad**: sin cookies. `/privacidad` dice lo que se guarda.
   «Cerrar sesión» y «Borrar mi cuenta» limpian el navegador.
8. **Sin secretos en el repo**: la publishable key es pública; la secret key
   y la contraseña de la base nunca entran (la auditoría lo vigila).
9. Los enlaces externos llevan `rel="noopener noreferrer"`.
10. Las rutas de imagen y los slugs se validan por regex.
11. Los PDF van en `public/reglas/` y se enlazan con `download`; no se
    incrustan, porque `object-src 'none'` lo impide.
12. **`pnpm run audit`** antes de publicar: source maps, rutas absolutas,
    recursos externos, imágenes rotas, cabeceras, hashes, hosts, claves.

---

## 9. Qué NO hacer

- Romper el export estático: nada de API routes, middleware, `cookies()`,
  `headers()`, `revalidate` ni Server Actions. Lo que necesite servidor es una
  función de la base en `supabase/esquema.sql`.
- Usar `@supabase/supabase-js` entero.
- Agregar dependencias sin una razón concreta.
- Editar a mano `public/data/cards.json` o `public/cards/`.
- Subir `images-src/`, `.venv/`, `out/` o `.env`.
- Usar `next/image` con optimización (`unoptimized: true` es intencional; las
  cartas usan `<img srcSet>`).
- Cambiar el aspecto o el comportamiento de algo que ya funciona sin que se
  haya pedido.

---

## 10. Pruebas

- **Las unitarias van contra el catálogo real**, no contra fixtures: los
  bordes que duelen salen de los datos. `scripts/ts-imports.mjs` resuelve los
  imports sin extensión.
- **e2e** (`e2e/`) prueba `out/`, en escritorio, teléfono (412 px) y tableta.
  Las páginas personales entran con `entrarSimulado`; lo que se ve sin cuenta
  y la nube se prueban con `e2e/supabase-simulado.ts`. Filtra los selectores
  por lo visible (`filter({ visible: true })`), porque muchos textos se
  repiten.
- **a11y**: las pruebas llevan `@a11y` en el título y fallan con cualquier
  violación seria o crítica de WCAG 2.2 AA. axe no ve el foco ni el orden del
  teclado: eso se prueba a mano.
- `pnpm run preview` no aplica `_headers`. Para algo que dependa de la CSP,
  usa `conCspDeVerdad` (`e2e/csp.ts`).
- La mesa: `e2e/mesa.spec.ts` y `e2e/sala.spec.ts`. Lo que la mesa suma al
  resto del sitio (navbar, ayuda, privacidad, Novedad) sale solo con
  `src/lib/mesa/activa.json` en `true`. Las cuentas se apagan con
  `supabase/proyecto.json` en `null`.

---

## 11. Commits y derechos

- Mensajes en español y sin tildes, en presente, con el porqué en el cuerpo
  («El side deck es libre entre 0 y 10», no «fix side»). Un commit hace una
  sola cosa.
- Si tocas datos de cartas, di contra qué los verificaste (arte, pie,
  fandom).
- El arte es propiedad de su editor. El proyecto es sin fines de lucro y
  acredita a los ilustradores (campo `ilustrador`).

---

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
