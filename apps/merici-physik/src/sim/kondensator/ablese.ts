// Ablesen am Kondensator, reine Rechnung ohne Grafik (läuft in Node): Die Ladung Q steht nicht als Zahl da, sondern als Zeigerausschlag eines
// Messverstärkers. Das Gerät wählt seinen Messbereich selbst (kleinster Bereich, in dem der Zeiger nicht am Anschlag steht), das Kind liest den
// Wert an der Skala ab und trägt ihn in nC ein. Die Darstellung steht in panel.tsx (Baustein SkalaView der Aufgabenwelt).
import type { SkalaGeraet } from "../../content";
import { lupenFenster, tolFuer, type LupenFenster } from "../kern/ablese";
import { K, winkelProbe, type KondZustand } from "./physik";

/** Ein Messbereich des Messverstärkers in nC: Endwert, Zahl der kleinen Teile und Teile je beschrifteter Strich */
export interface QBereich { max: number; teile: number; zahlenJe: number }

const sauber = (v: number) => Number(v.toPrecision(12));

/** Messbereiche 1, 2 und 5 mal Zehnerpotenz von 0,05 nC bis 5000 nC: Zahl an jedem 10. Strich, halbe Strecke dazwischen mittellang (wenige Zahlen, damit nichts überlappt) */
export const BEREICHE: readonly QBereich[] = [-2, -1, 0, 1, 2, 3].flatMap((k) => [
  { max: sauber(1 * 10 ** k), teile: 50, zahlenJe: 10 },
  { max: sauber(2 * 10 ** k), teile: 40, zahlenJe: 10 },
  { max: sauber(5 * 10 ** k), teile: 50, zahlenJe: 10 },
]);

/** Der Zeiger steht höchstens bei diesem Anteil des Endwerts (kein Anschlag) */
export const AUSSCHLAG_MAX = 0.96;

/** Kleinster Messbereich, in dem Q (in nC) nicht am Anschlag steht; ist Q größer als der größte Bereich, der größte */
export const bereichFuer = (qNC: number): QBereich => BEREICHE.find((b) => qNC <= AUSSCHLAG_MAX * b.max) ?? BEREICHE[BEREICHE.length - 1]!;

/** Wert eines kleinen Teils in nC */
export const teilNC = (b: QBereich): number => sauber(b.max / b.teile);

/** Toleranz einer Ablesung in C: Einstieg (Stufe 1) zwei Teile, ohne Hilfe (Stufe 2) ein halbes Teil */
export const toleranzQ = (z: KondZustand): number => (z.ablesen === 1 ? 2 * tolFuer(teilNC(bereichFuer(z.Q * 1e9)), "grundlegend") : tolFuer(teilNC(bereichFuer(z.Q * 1e9)), "erhoeht")) / 1e9;

/** Zeigerinstrument für den Baustein SkalaView: Skala in nC, Zeiger bei Q */
export function geraet(z: KondZustand): Extract<SkalaGeraet, { art: "zeiger" }> {
  const q = z.Q * 1e9;
  return { art: "zeiger", einheit: "nC", bereiche: [bereichFuer(q)], bereich: 0, wert: q };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Gradbogen an der Probeladung (ablesen = 3): Das Kind liest den Ausschlagwinkel α des Fadens in Grad ab und rechnet F = m · g · tan(α).

/** Gradbogen: Teilung 1°, Zahlen in der Lupe alle 5°, Skala von 0° bis 90°, die Lupe zeigt 12° */
export const GRADBOGEN = { teil: 1, zahlenJe: 5, von: 0, bis: 90, lupeBreite: 12 } as const;

/** Toleranz einer Winkelablesung in Grad: ein halbes Teil (Ablesen zwischen den Strichen) */
export const TOLERANZ_ALPHA = tolFuer(GRADBOGEN.teil, "erhoeht");

/** Kraft auf die Probeladung aus dem Ausschlagwinkel (in Grad): F = m · g · tan(α) */
export const kraftAusWinkel = (alphaGrad: number): number => K.mProbe * K.g * Math.tan((alphaGrad * Math.PI) / 180);

/** Was die Lupe am Gradbogen zeigt: Der Ausschnitt (12°) folgt dem Faden. Ohne Probeladung gibt es nichts abzulesen. */
export function lupeGradbogen(z: KondZustand): { marke: number | null; fenster: LupenFenster } {
  const a = z.probe ? winkelProbe(z) : null;
  return { marke: a, fenster: lupenFenster(a ?? 0, GRADBOGEN.lupeBreite, GRADBOGEN.von, GRADBOGEN.bis, GRADBOGEN.teil) };
}
