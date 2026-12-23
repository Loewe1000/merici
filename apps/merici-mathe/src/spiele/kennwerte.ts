// Kennwert-Jäger (Klasse 6, Kapitel 7 Daten): Gegeben sind Zielkennwerte (Mittelwert, Median, Spannweite, später Modalwert).
// Das Kind stellt die Säulen eines kleinen Datensatzes so ein, dass alle Lämpchen grün werden.
// Stufe 1: fünf Werte, Mittelwert und Spannweite, Kennwerte live zu sehen. Stufe 2: sieben Werte, dazu der Median, die eigenen
// Kennwerte erscheinen erst nach „Prüfen“ (sonst führt bloßes Wackeln an den Säulen ans Ziel).
// Stufe 3: sieben Werte, dazu der Modalwert, die Lämpchen zeigen nur ✓ oder ✗ nach „Prüfen“ (ohne Zahlen).
import { ganz, type Rnd, type Stufe } from "./hilfen-k6";

export type Art = "mittel" | "median" | "spann" | "modal";
export interface Ziel { art: Art; wert: number }
export interface KennwertRunde {
  anzahl: number;
  max: number;
  ziele: Ziel[];
  /** Startwerte der Säulen */
  start: number[];
  /** ein Datensatz, der alle Ziele trifft (für Tests und die Lösungsbehauptung) */
  beispiel: number[];
  /** live Zahlen zeigen oder nur nach „Prüfen“ ✓/✗ */
  live: boolean;
  /** ohne live: nach „Prüfen“ auch die eigenen Kennwerte zeigen */
  werteNachPruefen: boolean;
}

export const NAMEN: Record<Art, string> = { mittel: "Mittelwert", median: "Median", spann: "Spannweite", modal: "Modalwert (häufigster Wert)" };

export const summe = (w: readonly number[]) => w.reduce((a, b) => a + b, 0);
export const mittelwert = (w: readonly number[]) => summe(w) / w.length;
export function median(w: readonly number[]): number {
  const s = [...w].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export const spannweite = (w: readonly number[]) => Math.max(...w) - Math.min(...w);
/** häufigster Wert, null wenn es mehrere gleich häufige gibt oder kein Wert doppelt vorkommt */
export function modalwert(w: readonly number[]): number | null {
  const z = new Map<number, number>();
  for (const x of w) z.set(x, (z.get(x) ?? 0) + 1);
  const hoch = Math.max(...z.values());
  const spitzen = [...z].filter(([, n]) => n === hoch).map(([x]) => x);
  return hoch >= 2 && spitzen.length === 1 ? spitzen[0] : null;
}
export function kennwert(art: Art, w: readonly number[]): number | null {
  switch (art) {
    case "mittel": return mittelwert(w);
    case "median": return median(w);
    case "spann": return spannweite(w);
    case "modal": return modalwert(w);
  }
}
/** Welche Ziele sind erfüllt? (Mittelwert genau: Summe geteilt durch Anzahl, ohne Rundung) */
export const erfuellt = (ziele: readonly Ziel[], w: readonly number[]): boolean[] =>
  ziele.map((z) => { const k = kennwert(z.art, w); return k !== null && Math.abs(k - z.wert) < 1e-9; });

const ANZAHL: Record<Stufe, number> = { 1: 5, 2: 7, 3: 7 };
const MAX: Record<Stufe, number> = { 1: 10, 2: 12, 3: 15 };
const ARTEN: Record<Stufe, Art[]> = { 1: ["mittel", "spann"], 2: ["mittel", "median", "spann"], 3: ["mittel", "median", "spann", "modal"] };

export function kennwertRunde(stufe: Stufe, rnd: Rnd): KennwertRunde {
  const n = ANZAHL[stufe], max = MAX[stufe];
  for (let v = 0; v < 5000; v++) {
    const w = Array.from({ length: n }, () => ganz(rnd, 0, max));
    if (summe(w) % n !== 0) continue;
    const mw = mittelwert(w), md = median(w), sp = spannweite(w), mo = modalwert(w);
    if (sp < 5 || sp > max - 1) continue;
    if (stufe >= 2 && md === mw) continue;
    if (stufe === 3 && (mo === null || mo === md || mo === mw)) continue;
    // mindestens zwei Ziele sollen nicht schon von einem flachen Datensatz erfüllt sein
    const ziele: Ziel[] = ARTEN[stufe].map((art) => ({ art, wert: kennwert(art, w) as number }));
    const flach = ganz(rnd, 2, max - 2);
    const start = Array.from({ length: n }, () => flach === mw ? flach + 1 : flach);
    return { anzahl: n, max, ziele, start, beispiel: w, live: stufe === 1, werteNachPruefen: stufe === 2 };
  }
  throw new Error("Keine Kennwert-Runde gefunden");
}
export const zielSatz = (z: Ziel) => `${NAMEN[z.art]}: ${String(z.wert).replace(".", ",")}`;

/** Rückmeldung nach „Prüfen“ (Stufe 3): welche Kennwerte stimmen, ohne Richtung und Zahl; beim Modalwert mit Begründung */
export function pruefMeldung(ziele: readonly Ziel[], w: readonly number[]): string {
  const ok = erfuellt(ziele, w);
  const kurz = (z: Ziel) => NAMEN[z.art].replace(" (häufigster Wert)", "");
  const liste = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} und ${xs[xs.length - 1]}` : xs[0]);
  const gut = ziele.filter((_, i) => ok[i]).map(kurz);
  const schlecht = ziele.filter((_, i) => !ok[i]);
  const teile: string[] = [];
  if (gut.length) teile.push(`${liste(gut)} ${gut.length > 1 ? "stimmen" : "stimmt"} schon.`);
  else teile.push("Noch kein Kennwert stimmt.");
  const namen = schlecht.map(kurz);
  teile.push(`${liste(namen)} ${namen.length > 1 ? "stimmen" : "stimmt"} noch nicht.`);
  const modal = schlecht.find((z) => z.art === "modal");
  if (modal && modalwert(w) === null) {
    const z = new Map<number, number>();
    for (const x of w) z.set(x, (z.get(x) ?? 0) + 1);
    teile.push(Math.max(...z.values()) < 2 ? "Kein Wert kommt doppelt vor." : "Zwei Werte kommen gleich oft vor. Der Modalwert muss eindeutig sein.");
  }
  return teile.join(" ");
}
