import assert from "node:assert/strict";
import { test } from "node:test";

import { filaCentrada } from "./fila";

test("una fila que cabe va al centro, con lo anexado asomando", () => {
  assert.deepEqual(filaCentrada([], 1000, 100, 8), []);
  assert.deepEqual(filaCentrada([0], 1000, 100, 8), [450]);
  // 100 + 36 + 8 + 100 = 244: sobran 378 a cada lado.
  assert.deepEqual(filaCentrada([36, 0], 1000, 100, 8), [378, 522]);
});

test("una fila que no cabe se aprieta sin salirse", () => {
  const fila = filaCentrada(Array<number>(12).fill(18), 500, 100, 8);
  assert.equal(fila[0], 0);
  assert.ok(Math.abs(fila[11] + 118 - 500) < 1e-9);
  assert.ok(fila.every((x, i) => i === 0 || x > fila[i - 1]));
});
