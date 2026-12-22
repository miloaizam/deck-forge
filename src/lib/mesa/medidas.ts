/**
 * La mesa tiene un tamano LOGICO fijo y se escala a la ventana con CSS
 * (GAME.md §5): asi las cartas guardan sus proporciones en cualquier pantalla
 * de escritorio y las coordenadas del arrastre se calculan una sola vez.
 *
 * Viven aqui y no en TableroMesa para que el esqueleto de la mesa
 * (`TableroSkeleton`) tome la misma proporcion sin arrastrar el tablero.
 */
export const ANCHO = 1600;
/**
 * El rotulo de una zona. Alcanza para 11 px reales con la mesa a 0,55: el
 * tamano de la letra se corrige con la escala (TableroMesa).
 */
export const ROTULO_ZONA = 24;
/**
 * El alto de cada zona: 1 de borde, 8 de aire, el rotulo, 8 de aire, la
 * carta de 143, 8 de aire y 1 de borde. El mismo aire de 8 que a los lados.
 */
export const ALTO_ZONA = 1 + 8 + ROTULO_ZONA + 8 + 143 + 8 + 1;
/**
 * Tres filas de zonas, con 10 entre ellas y 16 de margen. La mano propia va
 * aparte, fija al pie de la ventana, y mide otra ALTO_ZONA.
 */
export const ALTO = 16 + 3 * ALTO_ZONA + 2 * 10 + 16;
/**
 * Con rival, su mitad va arriba: su mano en una franja de dorsos y sus tres
 * filas en espejo, con su Linea de Ataque frente a la propia (GAME.md §5).
 * La franja lleva el rotulo y dorsos de 51 con el mismo aire.
 */
export const MANO_RIVAL = 1 + 8 + ROTULO_ZONA + 8 + 51 + 8 + 1;
export const ALTO_RIVAL = 16 + MANO_RIVAL + 10 + 3 * ALTO_ZONA + 2 * 10;
/** Entre las dos Lineas de Ataque: lleva el filete que parte la mesa. */
export const SEPARACION = 28;
export const ALTO_DUO = ALTO_RIVAL + SEPARACION + ALTO;
