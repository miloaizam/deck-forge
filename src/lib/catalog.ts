import MiniSearch from "minisearch";

import { compareEditions, esOrden } from "./card-order";
import { esFormato } from "./formatos";
import { EDITIONS } from "./editions";
import { efectosDe, NOMBRES_DE_EFECTOS, tieneEfecto } from "./efectos";
import { coincideTipo, esClaseDeOro, OPCIONES_DE_TIPO } from "./oros";
import { ESCUELAS, FRECUENCIAS, KEYWORDS_IMPRESAS, RAZAS, type Card } from "./types";

/**
 * Cuantas cartas por pagina.
 *
 * El catalogo llena siete columnas y el constructor seis, que ademas cede
 * ancho al panel de la baraja: cada uno cierra sus filas con un numero distinto.
 */
export const PAGE_SIZE = 35;
export const PAGE_SIZE_BUILDER = 30;

/** Un filtro sin valor es `""`: significa "todos". */
export interface CatalogFilters {
  query: string;
  edicion: string;
  habilidad: string;
  /** Lo que la carta hace ("Desterrar", "Robar"...): `efectos.ts`. */
  efecto: string;
  tipo: string;
  raza: string;
  escuela: string;
  frecuencia: string;
  coste: string;
  fuerza: string;
  /** El orden de la grilla: `""` es el del catalogo (`ORDENES`, card-order.ts). */
  orden: string;
  /**
   * El formato con que se mira el catalogo: `""` es Estandar. No filtra en
   * `applyFilters`: decide que lista de cartas recibe la vista (las del
   * formato, con sus erratas y sus etiquetas).
   */
  formato: string;
}

export const EMPTY_FILTERS: CatalogFilters = {
  query: "",
  edicion: "",
  habilidad: "",
  efecto: "",
  tipo: "",
  raza: "",
  escuela: "",
  frecuencia: "",
  coste: "",
  fuerza: "",
  orden: "",
  formato: "",
};

export function hasActiveFilters(f: CatalogFilters): boolean {
  return Object.values(f).some((v) => v !== "");
}

/**
 * Cuantos filtros hay puestos, sin contar la busqueda ni el orden: es el
 * numero que lleva el boton de filtros, y la busqueda y el orden viven en su
 * propio campo a la vista.
 */
export function countActiveFilters(f: CatalogFilters): number {
  const claves = Object.keys(f) as (keyof CatalogFilters)[];
  return claves.filter((k) => k !== "query" && k !== "orden" && f[k] !== "").length;
}

/**
 * Opciones de cada filtro.
 *
 * Tipo, raza, escuela y frecuencia usan las listas canonicas del formato: la
 * oferta es la misma en toda edicion, asi el filtro no cambia de forma segun
 * lo que este cargado. Tipo, raza, escuela y habilidad van en orden
 * alfabetico; frecuencia, en el orden de `FRECUENCIAS`; edicion, de la mas nueva a la mas vieja. Coste y fuerza si se derivan de las cartas, porque son
 * rangos abiertos.
 *
 * El atributo NO tiene faceta propia: Luz y Oscuridad son keywords impresas
 * como cualquier otra y se filtran desde `habilidades`, que sale del campo
 * `keywords`. Una novena faceta que dijera lo mismo solo parte la busqueda en
 * dos sitios.
 *
 * `ediciones` queda vacia cuando todas las cartas son de la misma edicion: en
 * /catalogo/<edicion> el filtro no tendria nada que elegir, y un Select sin
 * opciones no se dibuja.
 */
export interface Facets {
  ediciones: string[];
  habilidades: string[];
  /** Lo que las cartas hacen, en el orden de `EFECTOS` (efectos.ts). */
  efectos: string[];
  tipos: string[];
  razas: string[];
  escuelas: string[];
  frecuencias: string[];
  costes: string[];
  fuerzas: string[];
}

/**
 * En castellano y sin que las tildes manden al final: "Bárbaro" va con la B y
 * "Única" con la U. Un sort() a secas compara codigos y las pondria detras de
 * la Z.
 */
const COLLATOR = new Intl.Collator("es");
const alfabetico = (lista: readonly string[]) => [...lista].sort(COLLATOR.compare);

export function buildFacets(cards: Card[]): Facets {
  const numeric = (pick: (c: Card) => number | null) =>
    [
      ...new Set(
        cards
          .map(pick)
          .filter((v): v is number => v !== null)
          .map(String),
      ),
    ].sort((a, b) => Number(a) - Number(b));

  // Ediciones de la mas nueva a la mas vieja, igual que las ordena la grilla
  // (compareEditions): Escuelas Elementales arriba, Bushido al final, y las
  // parciales despues.
  const presentes = new Set(cards.map((c) => c.edicion));
  const ediciones = EDITIONS.filter((e) => presentes.has(e.slug))
    .map((e) => e.slug)
    .sort(compareEditions);

  // Las keywords que trae cada carta incluyen etiquetas internas de busqueda
  // de la API ("Destruir", "que controles"): al filtro solo suben las que el
  // juego imprime de verdad.
  const declaradas = new Set(cards.flatMap((c) => c.keywords));

  return {
    ediciones: ediciones.length > 1 ? ediciones : [],
    habilidades: alfabetico(KEYWORDS_IMPRESAS.filter((k) => declaradas.has(k))),
    efectos: NOMBRES_DE_EFECTOS.filter((e) => cards.some((c) => efectosDe(c).has(e))),
    // Los tipos y, bajo "Oro", sus tres clases (`oros.ts`). Las clases solo si
    // hay cartas: en Escuelas Elementales no hay Oro inicial de edicion.
    tipos: OPCIONES_DE_TIPO.filter(
      (t) => !esClaseDeOro(t) || cards.some((c) => coincideTipo(c, t)),
    ),
    razas: alfabetico(RAZAS),
    escuelas: alfabetico(ESCUELAS),
    frecuencias: [...FRECUENCIAS],
    costes: numeric((c) => c.coste),
    fuerzas: numeric((c) => c.fuerza),
  };
}

/** Minusculas y sin tildes: "samurai" encuentra Samurái y "tugarin", Tugarín. */
function normalizeTerm(term: string): string {
  return term
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

/**
 * Indice de busqueda por nombre y habilidad.
 *
 * Todas las palabras tienen que estar (`AND`): con el `OR` por defecto, cada
 * palabra de "Thor el Poderoso" sumaba sus propias cartas y la busqueda
 * devolvia media coleccion. `prefix` solo va en la ULTIMA palabra, la que se
 * esta escribiendo, para que "kyu" encuentre Kyubi sin que "el" encuentre
 * "elegir".
 *
 * La tolerancia a una letra mal escrita (`fuzzy`, que con nombres japoneses
 * transliterados hace falta seguido) va SOLO cuando la busqueda exacta no
 * encuentra nada, y primero sobre el nombre (`buscarEnCascada`). Aplicada
 * siempre y sobre la habilidad, "karma" encontraba "arma" y "carpa", "carta"
 * y "carga": palabras que estan en cientos de cartas, y la busqueda devolvia
 * 198 y 985 resultados. Y solo desde cuatro letras: en una palabra corta una
 * letra de diferencia ya es otra palabra.
 */
export function buildSearchIndex(cards: Card[]): SearchIndex {
  return indiceDiferido(cards);
}

/** Lo unico que `applyFilters` necesita del indice. */
export interface SearchIndex {
  search(query: string): { id: unknown }[];
}

const nuevoIndice = () =>
  new MiniSearch<Card>({
    idField: "id",
    fields: ["nombre", "habilidad", "raza", "codigo"],
    storeFields: ["id"],
    processTerm: normalizeTerm,
    searchOptions: {
      combineWith: "AND",
      prefix: (_term, i, terms) => i === terms.length - 1,
      boost: { nombre: 3, codigo: 2 },
    },
  });

/**
 * Cartas por tanda al armar el indice de fondo. De a 100 cada tanda pasaba
 * los 50 ms en un telefono lento; de a 25 son unos 15, y con
 * `requestIdleCallback` se encadenan mientras quede tiempo libre.
 */
const TANDA = 25;

/**
 * Indexar las 2650 cartas de una vez cuesta ~130 ms en escritorio y medio
 * segundo en un telefono lento, y Lighthouse lo marcaba como la tarea mas
 * larga del catalogo, aunque nadie hubiera buscado nada. Por eso el indice
 * se arma de fondo, por tandas, cuando el navegador esta libre
 * (`requestIdleCallback`; Safari no lo tiene y va con `setTimeout`). Si se
 * busca antes de que termine, se completa en el acto con lo que falte.
 *
 * Fuera del navegador (tests, build) no hay fondo: se arma en la primera
 * busqueda.
 */
function indiceDiferido(cards: Card[]): SearchIndex {
  const indice = nuevoIndice();
  let hechas = 0;
  const avanzar = (n: number) => {
    const hasta = Math.min(hechas + n, cards.length);
    if (hasta === hechas) return;
    indice.addAll(cards.slice(hechas, hasta));
    hechas = hasta;
  };

  if (typeof window !== "undefined") {
    const idle = typeof window.requestIdleCallback === "function";
    const programar = () => {
      if (idle) window.requestIdleCallback(tanda, { timeout: 2000 });
      else window.setTimeout(tanda, 50);
    };
    // Tandas encadenadas mientras quede tiempo: el que da el navegador o, sin
    // `requestIdleCallback` (Safari), unos 8 ms por turno. De a una tanda por
    // turno, Safari tardaba ~5 s en terminar.
    function tanda(plazo?: IdleDeadline) {
      const inicio = performance.now();
      const queda = () =>
        plazo ? plazo.timeRemaining() - 8 : 8 - (performance.now() - inicio);
      do avanzar(TANDA);
      while (hechas < cards.length && queda() > 0);
      if (hechas < cards.length) programar();
    }
    programar();
  }

  return {
    search(query) {
      avanzar(cards.length);
      return buscarEnCascada(indice, query);
    },
  };
}

const UNA_LETRA = (term: string) => (term.length >= 4 ? 0.2 : false);

/**
 * Exacta primero; si no hay nada, con una letra de margen en el nombre; y
 * solo si tampoco, con ese margen en todo. Asi "kiyu hime" sigue encontrando
 * a Kiyo Hime, pero "karma" da las Karma y no cada carta que diga "arma".
 */
function buscarEnCascada(indice: MiniSearch<Card>, query: string) {
  const exacta = indice.search(query);
  if (exacta.length > 0) return exacta;
  const enNombre = indice.search(query, { fields: ["nombre"], fuzzy: UNA_LETRA });
  if (enNombre.length > 0) return enNombre;
  return indice.search(query, { fuzzy: UNA_LETRA });
}

export function applyFilters(
  cards: Card[],
  filters: CatalogFilters,
  index: SearchIndex,
): Card[] {
  let result = cards;

  const query = filters.query.trim();
  if (query) {
    const ranked = index.search(query);
    const order = new Map(ranked.map((r, i) => [r.id as string, i]));
    result = result
      .filter((c) => order.has(c.id))
      .sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  }

  const matches = (value: string | number | null, wanted: string) =>
    wanted === "" || String(value) === wanted;

  return result.filter(
    (c) =>
      matches(c.edicion, filters.edicion) &&
      (filters.habilidad === "" || c.keywords.includes(filters.habilidad)) &&
      tieneEfecto(c, filters.efecto) &&
      coincideTipo(c, filters.tipo) &&
      matches(c.raza, filters.raza) &&
      matches(c.escuela, filters.escuela) &&
      matches(c.frecuencia, filters.frecuencia) &&
      matches(c.coste, filters.coste) &&
      matches(c.fuerza, filters.fuerza),
  );
}

export function paginate<T>(items: T[], page: number, size = PAGE_SIZE): T[] {
  return items.slice((page - 1) * size, page * size);
}

export function pageCount(total: number, size = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / size));
}

/** Rango 1-indexado que se esta mostrando, para el pie de la paginacion. */
export function pageRange(
  page: number,
  total: number,
  size = PAGE_SIZE,
): { from: number; to: number } {
  if (total === 0) return { from: 0, to: 0 };
  return { from: (page - 1) * size + 1, to: Math.min(page * size, total) };
}

/**
 * Los filtros del catalogo en la URL (`?q=dragon&tipo=Aliado&p=2`), para que
 * sobrevivan a ir y volver, al recargar y al compartir el enlace.
 *
 * La URL es una entrada de afuera (seguridad #4 de CLAUDE.md): cada valor se
 * acepta solo si es una opcion que el filtro ofrece, el texto se acota y la
 * pagina se lee como entero positivo. Lo demas se ignora en silencio.
 */
const CLAVES_URL: Record<
  Exclude<keyof CatalogFilters, "query" | "orden" | "formato">,
  [string, keyof Facets]
> = {
  edicion: ["ed", "ediciones"],
  habilidad: ["hab", "habilidades"],
  efecto: ["efecto", "efectos"],
  tipo: ["tipo", "tipos"],
  raza: ["raza", "razas"],
  escuela: ["esc", "escuelas"],
  frecuencia: ["frec", "frecuencias"],
  coste: ["coste", "costes"],
  fuerza: ["fuerza", "fuerzas"],
};

const MAX_BUSQUEDA_URL = 100;

export function filtersFromSearch(
  search: string,
  facets: Facets,
): { filters: CatalogFilters; page: number } {
  const params = new URLSearchParams(search);
  const filters: CatalogFilters = { ...EMPTY_FILTERS };
  filters.query = (params.get("q") ?? "").slice(0, MAX_BUSQUEDA_URL);
  for (const [clave, [param, faceta]] of Object.entries(CLAVES_URL)) {
    const valor = params.get(param);
    if (valor && facets[faceta].includes(valor)) {
      // `clave` sale de las claves de CLAVES_URL, que son claves de CatalogFilters.
      filters[clave as keyof CatalogFilters] = valor;
    }
  }
  const orden = params.get("orden");
  if (esOrden(orden)) filters.orden = orden;
  const formato = params.get("formato") ?? "";
  if (esFormato(formato) && formato !== "estandar") filters.formato = formato;
  const p = Number.parseInt(params.get("p") ?? "", 10);
  return { filters, page: Number.isFinite(p) && p > 1 && p < 10_000 ? p : 1 };
}

export function filtersToSearch(filters: CatalogFilters, page: number): string {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set("q", filters.query.slice(0, MAX_BUSQUEDA_URL));
  for (const [clave, [param]] of Object.entries(CLAVES_URL)) {
    const valor = filters[clave as keyof CatalogFilters]; // ver arriba
    if (valor) params.set(param, valor);
  }
  if (filters.orden) params.set("orden", filters.orden);
  if (filters.formato) params.set("formato", filters.formato);
  if (page > 1) params.set("p", String(page));
  const s = params.toString();
  return s ? `?${s}` : "";
}
