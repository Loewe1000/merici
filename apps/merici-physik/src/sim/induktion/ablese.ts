// Ablesen bei der Induktion, reine Rechnung ohne Grafik (läuft in Node): Die Spannung der Leiterschleife steht nicht als Zahl da, sondern als Höhe
// des flachen Stücks im Oszilloskopbild (Raster 10 × 8 Kästchen, „x mV je Kästchen“). Das Kind liest die Höhe in Kästchen ab, rechnet mit der
// Angabe in mV um und trägt den Betrag ein. Das Gerät wählt „Spannung je Kästchen“ und „Zeit je Kästchen“ selbst (1, 2, 5 mal Zehnerpotenz).
// Die Darstellung steht in raster.tsx.
import { tolFuer } from "../kern/ablese";
import { K, dauer, plateauSpannung, spannungInd, type InduktionZustand } from "./physik";

/** Raster: 10 × 8 Kästchen, jedes Kästchen in 5 kleine Teile geteilt (Striche an den Mittelachsen). Das flache Stück liegt höchstens `plateauMax` Kästchen von der Mitte entfernt. */
export const RASTER = { kaestenX: 10, kaestenY: 8, teile: 5, plateauMax: 3.6 } as const;

const sauber = (v: number) => Number(v.toPrecision(12));

/** Kleinste Zahl 1, 2 oder 5 mal Zehnerpotenz, die mindestens `minimum` ist */
export function folgeAb(minimum: number): number {
  if (!(minimum > 0)) return 1;
  const e = Math.floor(Math.log10(minimum));
  for (const f of [1, 2, 5, 10]) { const v = sauber(f * 10 ** e); if (v >= minimum * (1 - 1e-12)) return v; }
  return sauber(10 ** (e + 1));
}

/** Spannung je Kästchen in V: kleinster Wert aus 1, 2, 5 mal Zehnerpotenz, bei dem das flache Stück höchstens `plateauMax` Kästchen hoch ist */
export const spannungJeKaestchen = (z: InduktionZustand): number => folgeAb(plateauSpannung(z) / RASTER.plateauMax);

/** Zeit je Kästchen in s: Der ganze Durchlauf der Schleife passt auf die 10 Kästchen */
export const zeitJeKaestchen = (z: InduktionZustand): number => folgeAb(dauer(z) / RASTER.kaestenX);

/** Wert eines kleinen Teils (ein Fünftel Kästchen) in V */
export const teilSpannung = (z: InduktionZustand): number => spannungJeKaestchen(z) / RASTER.teile;

/** Toleranz einer Ablesung in V: mit Hilfslinie (Stufe 1, Einstieg) zwei kleine Teile, ohne (Stufe 2) ein halber */
export const toleranzU = (z: InduktionZustand): number => (z.ablesen === 1 ? 2 : 1) * tolFuer(teilSpannung(z), z.ablesen === 1 ? "grundlegend" : "erhoeht");

/** Höhe des flachen Stücks beim Eintauchen in Kästchen unter der Mittellinie (die Spannung ist beim Eintauchen negativ) */
export const plateauKaestchen = (z: InduktionZustand): number => plateauSpannung(z) / spannungJeKaestchen(z);

/** Spur des Oszilloskops: (Zeit in s, Spannung in Kästchen) über den ganzen Durchlauf, mit scharfen Kanten an den Wechseln, danach null */
export function spur(z: InduktionZustand): [number, number][] {
  const D = dauer(z);
  const U = spannungJeKaestchen(z);
  const ts = new Set<number>();
  for (let k = 0; k <= 300; k++) ts.add((D * k) / 300);
  // Kanten: Vorderkante am Feldrand (x = 0), Hinterkante am Feldrand (x = a), Vorderkante am Feldende (x = Feldlänge), Hinterkante am Feldende
  for (const x of [0, K.a, K.feldLaenge, K.feldLaenge + K.a]) { const t = (x + K.rand) / z.v; ts.add(Math.max(0, t - 1e-6)); ts.add(Math.min(D, t + 1e-6)); }
  return [...ts].sort((a, b) => a - b).map((t) => [t, spannungInd(z, t) / U] as [number, number]);
}

/** Text „x mV“ (bei kleinen Werten „x µV“) für die Angabe über dem Bild, mit Komma, als Formel-Text */
export function spannungTex(volt: number): string {
  const klein = volt < 1e-4;
  const zahl = String(Number(((klein ? volt * 1e6 : volt * 1e3)).toPrecision(6))).replace(".", "{,}");
  return `${zahl}\\,\\mathsf{${klein ? "\\mu V" : "mV"}}`;
}
export function zeitTex(s: number): string {
  const zahl = String(Number(s.toPrecision(6))).replace(".", "{,}");
  return `${zahl}\\,\\mathsf{s}`;
}
