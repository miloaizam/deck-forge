import assert from "node:assert/strict";
import { test } from "node:test";

import { textoDeEntrada } from "./registro";

test("el turno y la moneda le hablan de tu a quien lee", () => {
  const quien = (id: string) => (id === "a" ? "Tú" : "Ana");
  const lee = (tipo: string, objetivo: string) =>
    textoDeEntrada(
      { n: 1, por: "b", tipo, cartas: [], cuantas: 3, detalle: "cara", objetivo },
      () => "",
      quien,
      "a",
    );
  assert.match(lee("pasarTurno", "a"), /Turno 3: te toca\.$/);
  assert.match(lee("pasarTurno", "b"), /Turno 3 de Ana\.$/);
  assert.match(lee("sortear", "a"), /Moneda: cara\. Comienzas tú\.$/);
});
