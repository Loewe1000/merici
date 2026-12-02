/**
 * Das Lampen-Labor (RG1): drei Scheinwerfer Rot, Grün, Blau, jeder an oder aus. Die Mischung bekommt ihren Namen als Text,
 * damit die Farbe nie allein steht. Reine Funktionen ohne Oberfläche; Prüfung in `pruefen.ts`, Rückmeldung in `farbHinweise.ts`.
 */
import type { AufgabeE } from "./aufgaben";

export const LAMPEN_KANAELE = ["Rot", "Grün", "Blau"] as const;

/** Name der Mischung aus den drei Lampen (0 = aus, sonst an) */
export function lampenName(lampen: readonly number[]): string {
  const [r, g, b] = [0, 1, 2].map((i) => (lampen[i] ? 1 : 0));
  const tabelle: Record<string, string> = {
    "000": "Schwarz",
    "100": "Rot",
    "010": "Grün",
    "001": "Blau",
    "110": "Gelb",
    "011": "Cyan",
    "101": "Magenta",
    "111": "Weiß",
  };
  return tabelle[`${r}${g}${b}`];
}

/** Die Farbe der Mischung als RGB (nur 0 oder 255 je Kanal) */
export const lampenRgb = (lampen: readonly number[]): [number, number, number] =>
  [0, 1, 2].map((i) => (lampen[i] ? 255 : 0)) as [number, number, number];

/** Die richtige Schalterstellung einer Aufgabe: 1 = an, 0 = aus */
export const lampenSoll = (a: AufgabeE): number[] => (a.zielRgb ?? [0, 0, 0]).map((w) => (w > 0 ? 1 : 0));

/** „Rot an, Grün an, Blau aus“ */
export const lampenText = (lampen: readonly number[]): string =>
  LAMPEN_KANAELE.map((k, i) => `${k} ${lampen[i] ? "an" : "aus"}`).join(", ");
