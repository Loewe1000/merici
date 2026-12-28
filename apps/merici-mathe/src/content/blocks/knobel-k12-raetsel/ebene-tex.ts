import type { Ebene3 } from "@schule/luecken/src/content/knobel/raum";

/** „x_1 + 2x_2 - x_3 = 4“, die erste Vorzahl ist positiv */
export function ebeneTex({ n, d }: Ebene3): string {
  const v = n.find((x) => x !== 0)! < 0 ? -1 : 1;
  return `${n.map((x, i) => [x * v, i + 1]).filter(([x]) => x).map(([x, i], k) => `${k ? (x < 0 ? " - " : " + ") : ""}${Math.abs(x) === 1 ? "" : Math.abs(x)}x_${i}`).join("")} = ${d * v || 0}`;
}
