// Dreifinger-Regel (Format „dreifinger-regel“): Prüfung der Lücke (gap: "dreifinger"), Lösung und Rechnung.
// Raumrichtungen: x nach rechts, y nach oben, z aus der Zeichenebene heraus zum Betrachter (⊙); hinein ist −z (⊗).
// Für eine positive Ladung (oder die technische Stromrichtung) gilt F = q · (v × B) mit q = +1, für ein Elektron q = −1.
// Die drei Richtungen stehen paarweise senkrecht: Daumen = Ursache (Bewegung bzw. Strom), Zeigefinger = Vermittlung (Feld), Mittelfinger = Wirkung (Kraft).
import { cross } from "@schule/luecken/src/content/vec";
import { RAUM_RICHTUNGEN, type DreifingerGap, type DreifingerGroesse, type GapInput, type GapVerdict } from "../types";

type DreifingerInput = Extract<GapInput, { kind: "dreifinger" }>;

export const RAUM_VEKTOR: readonly (readonly [number, number, number])[] = [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [1, 0, 0], [0, 0, -1], [0, 0, 1]];
export const RAUM_NAME: Record<(typeof RAUM_RICHTUNGEN)[number], string> = { oben: "nach oben", unten: "nach unten", links: "nach links", rechts: "nach rechts", hinein: "in die Zeichenebene hinein", heraus: "aus der Zeichenebene heraus" };
export const RAUM_ZEICHEN = ["↑", "↓", "←", "→", "⊗", "⊙"] as const;
export const GROESSE_NAME: Record<DreifingerGroesse, string> = { strom: "Bewegung bzw. Strom", feld: "Magnetfeld", kraft: "Kraft" };
const MIT_ARTIKEL: Record<DreifingerGroesse, string> = { strom: "die Bewegung", feld: "das Magnetfeld", kraft: "die Kraft" };
export const GROESSE_ZEICHEN: Record<DreifingerGroesse, string> = { strom: "v", feld: "B", kraft: "F" };

const vorzeichen = (g: DreifingerGap) => (g.ladung === "positiv" ? 1 : -1);
const mal = (v: readonly number[], f: number): [number, number, number] => [v[0]! * f || 0, v[1]! * f || 0, v[2]! * f || 0];
const index = (v: readonly number[]): number => RAUM_VEKTOR.findIndex((r) => r[0] === v[0] && r[1] === v[1] && r[2] === v[2]);

/** Alle drei Richtungen der Aufgabe (Indizes in RAUM_RICHTUNGEN), aus den gegebenen berechnet. F = q v×B, B = q F×v, v = q B×F */
export function dreifingerLoesung(g: DreifingerGap): Record<DreifingerGroesse, number> {
  const q = vorzeichen(g);
  const v = g.gegeben.strom !== undefined ? RAUM_VEKTOR[g.gegeben.strom]! : null;
  const b = g.gegeben.feld !== undefined ? RAUM_VEKTOR[g.gegeben.feld]! : null;
  const f = g.gegeben.kraft !== undefined ? RAUM_VEKTOR[g.gegeben.kraft]! : null;
  if (v && b) return { strom: g.gegeben.strom!, feld: g.gegeben.feld!, kraft: index(mal(cross(v, b), q)) };
  if (f && v) return { strom: g.gegeben.strom!, kraft: g.gegeben.kraft!, feld: index(mal(cross(f, v), q)) };
  if (b && f) return { feld: g.gegeben.feld!, kraft: g.gegeben.kraft!, strom: index(mal(cross(b, f), q)) };
  throw new Error("Dreifinger-Regel: mindestens zwei Richtungen müssen gegeben sein");
}

export const dreifingerLeer = (g: DreifingerGap): DreifingerInput => ({ kind: "dreifinger", wahl: g.gesucht.map(() => null) });
export function dreifingerSolution(g: DreifingerGap): DreifingerInput {
  const l = dreifingerLoesung(g);
  return { kind: "dreifinger", wahl: g.gesucht.map((s) => l[s]) };
}

const skalar = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;

export function checkDreifingerGap(g: DreifingerGap, input: DreifingerInput): GapVerdict {
  if (input.wahl.every((w) => w === null)) return { status: "empty" };
  if (input.wahl.some((w) => w === null)) return { status: "remark", message: "Wähle noch für jede gesuchte Größe eine Richtung.", code: "dreifinger.unfertig", tag: "Wahl fehlt" };
  const loesung = dreifingerLoesung(g);
  const falsch = g.gesucht.filter((s, i) => input.wahl[i] !== loesung[s]);
  if (!falsch.length) return { status: "ok" };
  // erste falsche Größe erklären
  const s = falsch[0]!;
  const gewaehlt = RAUM_VEKTOR[input.wahl[g.gesucht.indexOf(s)]!]!;
  const richtig = RAUM_VEKTOR[loesung[s]]!;
  const name = MIT_ARTIKEL[s];
  // parallel oder entgegengesetzt zu einer gegebenen Richtung: die drei Richtungen stehen paarweise senkrecht
  for (const t of ["strom", "feld", "kraft"] as const) {
    if (t === s || g.gegeben[t] === undefined) continue;
    const other = RAUM_VEKTOR[g.gegeben[t]!]!;
    if (Math.abs(skalar(gewaehlt, other)) === 1) {
      return { status: "error", message: `Bewegung, Magnetfeld und Kraft stehen paarweise senkrecht aufeinander. Deine Richtung für ${name} liegt auf derselben Linie wie ${MIT_ARTIKEL[t]}.`, code: "dreifinger.nicht-senkrecht", tag: "nicht senkrecht" };
    }
  }
  if (gewaehlt[0] === -richtig[0] && gewaehlt[1] === -richtig[1] && gewaehlt[2] === -richtig[2]) {
    return g.ladung === "negativ"
      ? { status: "error", message: "Genau entgegengesetzt. Bei einer negativen Ladung (Elektron) ist es umgekehrt wie bei einer positiven: Wende die Regel mit der rechten Hand an und kehre das Ergebnis um (oder nimm die linke Hand).", code: "dreifinger.negativ", tag: "negative Ladung" }
      : { status: "error", message: "Genau entgegengesetzt. Prüfe, welcher Finger was zeigt: Daumen für die Bewegung bzw. den Strom, Zeigefinger für das Magnetfeld, Mittelfinger für die Kraft (rechte Hand).", code: "dreifinger.umgekehrt", tag: "Richtung umgekehrt" };
  }
  return { status: "error", message: `Die Richtung von ${name} stimmt nicht. Halte Daumen, Zeigefinger und Mittelfinger der rechten Hand senkrecht zueinander: Daumen für die Bewegung bzw. den Strom, Zeigefinger für das Magnetfeld, Mittelfinger für die Kraft.${g.ladung === "negativ" ? " Bei einem Elektron kehrst du die Kraft um." : ""}`, code: "dreifinger.falsch", tag: "Richtung" };
}
