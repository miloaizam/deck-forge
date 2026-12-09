/**
 * Clave del tema en localStorage.
 *
 * Vive en su propio modulo y no en ThemeToggle.tsx a proposito: ese archivo
 * es `"use client"`, y al importar una constante suya desde un Server
 * Component, Next entrega una referencia de cliente en vez del valor. El
 * script inline del layout terminaba leyendo `localStorage.getItem(undefined)`.
 */
export const THEME_KEY = "deckforge-theme";

/**
 * El color de la barra del navegador en cada tema: el `bg` de globals.css.
 * El layout pone el oscuro en el <meta>; el script del tema y ThemeToggle lo
 * cambian al claro, porque el tema lo elige el usuario y no el sistema (un
 * `media` en el <meta> seguiria al sistema, no al boton).
 */
export const THEME_COLOR = { oscuro: "#0D0B14", claro: "#F5F3FB" } as const;
