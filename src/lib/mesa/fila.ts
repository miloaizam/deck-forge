/**
 * Donde va cada carta de una fila de la mesa, con la fila al centro. Cada una
 * ocupa `carta` mas lo que asoma de lo que lleva anexado (`asoma[i]`), con
 * `aire` entre ellas; si no caben, se montan una sobre otra por igual.
 * Devuelve la izquierda de cada hueco, contada desde el borde de la fila.
 */
export function filaCentrada(
  asoma: readonly number[],
  ancho: number,
  carta: number,
  aire: number,
): number[] {
  const posiciones: number[] = [];
  let fin = 0;
  for (const extra of asoma) {
    posiciones.push(fin);
    fin += carta + extra + aire;
  }
  const ultima = posiciones.at(-1) ?? 0;
  const huecoUltima = carta + (asoma.at(-1) ?? 0);
  const total = ultima + huecoUltima;
  if (total <= ancho) return posiciones.map((x) => x + (ancho - total) / 2);
  const aprieta = ultima > 0 ? (ancho - huecoUltima) / ultima : 1;
  return posiciones.map((x) => x * aprieta);
}
