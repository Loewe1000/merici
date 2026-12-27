// Brettart „flugbahn“: Triebwerk einer Rakete Sekunde für Sekunde schalten. Je Sekunde ändert sich das Tempo um −10, 0 oder +10 m/s, die Höhe um das Mittel
// aus altem und neuem Tempo. Am Ende soll die Rakete auf der Plattform stehen, unterwegs sammelt sie Sterne ein.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface FlugbahnBrett {
  art: "flugbahn";
  sekunden: number;
  /** m/s nach oben, m */
  tempo: number; hoehe: number; plattform: number;
  /** [nach so vielen Sekunden, Höhe in m] */
  sterne: [number, number][];
  /** 2 = aus und an, 3 = aus, halb und voll */
  stufen: 2 | 3;
  /** Tempo nach jeder Sekunde läuft beim Schalten mit */
  tacho?: true;
}
export interface FlugbahnStand { art: "flugbahn"; /** je Sekunde 0 = aus, höchste Stufe = voll */ schub: number[] }
declare module "./typen" {
  interface BrettArten { flugbahn: FlugbahnBrett }
  interface StandArten { flugbahn: FlugbahnStand }
}

/** Änderung des Tempos in m/s */
export const aenderung = (b: Pick<FlugbahnBrett, "stufen">, s: number): number => (b.stufen === 3 ? (s - 1) * 10 : s * 20 - 10);
export const schubWort = (b: Pick<FlugbahnBrett, "stufen">, s: number): string => (s === 0 ? "aus" : b.stufen === 2 ? "an" : s === 1 ? "halb" : "voll");
/** Tempo und Höhe am Anfang und nach jeder Sekunde; aufschlag = in dieser Sekunde (ab 1) am Boden, 0 = nie */
export function flug(b: FlugbahnBrett, schub: readonly number[]): { tempo: number[]; hoehe: number[]; aufschlag: number } {
  const tempo = [b.tempo], hoehe = [b.hoehe];
  let aufschlag = 0;
  for (const [i, s] of schub.entries()) {
    const v = tempo[i] + aenderung(b, s), h = hoehe[i] + (tempo[i] + v) / 2;
    tempo.push(v); hoehe.push(h);
    if (!aufschlag && h < 0) aufschlag = i + 1;
  }
  return { tempo, hoehe, aufschlag };
}
const minus = (n: number) => String(n).replace("-", "−");

knobelArt("flugbahn", {
  leer: (b) => ({ art: "flugbahn", schub: Array.from({ length: b.sekunden }, () => 0) }),
  istStand: (w) => Array.isArray(w.schub) && w.schub.length <= 10 && w.schub.every((s) => s === 0 || s === 1 || s === 2),
  passt: (b, s) => s.schub.length === b.sekunden && s.schub.every((x) => x < b.stufen),
  fehlt: (_, s) => (s.schub.some(Boolean) ? null : "Das Triebwerk ist noch die ganze Zeit aus."),
  brettText: (b) => `Rakete auf ${b.hoehe} m Höhe, Tempo ${minus(b.tempo)} m/s nach oben. ${b.sekunden} Sekunden, je Sekunde ${b.stufen === 2 ? "aus (−10 m/s) oder an (+10 m/s)" : "aus (−10 m/s), halb (0) oder voll (+10 m/s)"}.${b.sterne.map(([t, h]) => ` Stern nach ${t} Sekunden auf ${h} m.`).join("")} Plattform auf ${b.plattform} m.`,
  standText: (b, s) => s.schub.map((x) => schubWort(b, x)).join(", "),
  nachbarn: (b, l) => l.schub.flatMap((x, i) => Array.from({ length: b.stufen }, (_, y) => y).filter((y) => y !== x).map((y) => ({ ...l, schub: l.schub.map((z, j) => (j === i ? y : z)) }))),
  teile: (s) => s.schub.map((x, i) => `${i}:${x}`),
});

/** Kein Aufschlag, alle Sterne, am Ende Tempo 0 auf Höhe der Plattform (in dieser Reihenfolge gemeldet); stellen = [Sekunde] */
knobelRegel("flugbahn.landung", (v: Versuch) => {
  const b = v.brett as Brett as FlugbahnBrett, { tempo, hoehe, aufschlag } = flug(b, (v.stand as FlugbahnStand).schub), ende = b.sekunden;
  if (aufschlag) return { text: `In Sekunde ${aufschlag} schlägt die Rakete am Boden auf.`, stellen: [[aufschlag]] };
  const stern = b.sterne.find(([t, h]) => hoehe[t] !== h);
  if (stern) return { text: `Nach Sekunde ${stern[0]} ist die Rakete ${hoehe[stern[0]]} m hoch, der Stern hängt bei ${stern[1]} m.`, stellen: [[stern[0]]] };
  if (tempo[ende]) return { text: `Am Ende ist die Rakete ${Math.abs(tempo[ende])} m/s schnell. Sie soll dort stehen.`, stellen: [[ende]] };
  return hoehe[ende] === b.plattform ? null : { text: `Die Rakete steht am Ende ${hoehe[ende]} m hoch, die Plattform ${b.plattform} m.`, stellen: [[ende]] };
});
