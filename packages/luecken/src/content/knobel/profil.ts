// Gemeinsames für Bretter mit genau einer Höhe je Spalte (Achterbahn, Kippbrett, Gegenbeispiel, Laserstrahl): feste Stellen, Stand prüfen, Texte.

/** [Nummer der Spalte ab 0, Höhe] */
export type Fest = readonly [number, number];

export const zahl = (n: number): string => String(n).replace("-", "−").replace(".", ",");
/** „1, 2 und 4“ */
export const liste = (teile: readonly (string | number)[], wort = "und"): string => { const t = teile.map((x) => (typeof x === "number" ? zahl(x) : x)); return t.length < 2 ? t.join("") : `${t.slice(0, -1).join(", ")} ${wort} ${t.at(-1)}`; };

/** sieht wie eine Höhenliste aus; leer = Spalten dürfen noch ohne Punkt sein */
export const istHoehen = (w: unknown, leer = false): boolean => Array.isArray(w) && w.length >= 3 && w.length <= 12 && w.every((h) => (leer && h === null) || (Number.isInteger(h) && Math.abs(h as number) <= 12));
export const passenHoehen = (hoehen: readonly (number | null)[], n: number, von: number, bis: number, fest: readonly Fest[]): boolean =>
  hoehen.length === n && hoehen.every((h) => h === null || (h >= von && h <= bis)) && fest.every(([i, h]) => hoehen[i] === h);
/** je freie Spalte eine Höhe daneben */
export const hoehenDaneben = (hoehen: readonly number[], von: number, bis: number, fest: readonly Fest[]): number[][] =>
  hoehen.flatMap((h, i) => (fest.some((f) => f[0] === i) ? [] : [h - 1, h + 1].filter((x) => x >= von && x <= bis).map((x) => hoehen.map((y, j) => (j === i ? x : y)))));
export const teileHoehen = (hoehen: readonly (number | null)[]): string[] => hoehen.map((h, i) => `${i}: ${h}`);
