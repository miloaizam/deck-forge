/**
 * La mesa tiene un tamano LOGICO fijo y se escala a la ventana con CSS
 * (GAME.md §5): asi las cartas guardan sus proporciones en cualquier pantalla
 * de escritorio y las coordenadas del arrastre se calculan una sola vez.
 *
 * Viven aqui y no en TableroMesa para que el esqueleto de la mesa
 * (`TableroSkeleton`) tome la misma proporcion sin arrastrar el tablero.
 */
export const ANCHO = 1600;
export const ALTO = 790;
/**
 * Con rival, su mitad va arriba: su mano en una franja de dorsos y sus tres
 * filas en espejo, con su Linea de Ataque frente a la propia (GAME.md §5).
 */
export const MANO_RIVAL = 80;
export const ALTO_RIVAL = 16 + MANO_RIVAL + 10 + 554;
export const SEPARACION = 6;
export const ALTO_DUO = ALTO_RIVAL + SEPARACION + ALTO;
