import { defineConfig } from "@playwright/test";

/**
 * Las capturas de todo el sitio, para comparar sus piezas (`pnpm run capturas`,
 * tras `pnpm run build`). Aparte de `e2e/` porque no prueban nada: dejan una
 * imagen y la medida de cada boton, titulo, caja, campo y pastilla en
 * `capturas/salida/`, que no se sube.
 */
export default defineConfig({
  testDir: ".",
  outputDir: "../test-results",
  fullyParallel: true,
  reporter: "list",
  timeout: 120_000,
  use: {
    baseURL: process.env.CAPTURAS_URL ?? "http://localhost:4173",
    // Si un paso no encuentra su boton, falla pronto y dice cual.
    actionTimeout: 10_000,
    deviceScaleFactor: 1.5,
    reducedMotion: "reduce",
  },
  webServer: process.env.CAPTURAS_URL
    ? undefined
    : {
        command: "pnpm run preview",
        url: "http://localhost:4173",
        reuseExistingServer: true,
        stderr: "ignore",
      },
} as Parameters<typeof defineConfig>[0]);
