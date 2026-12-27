// Brettart „hafen“: Schiffe der Reihe nach beladen. Jede Karte verschiebt alle späteren Abfahrten; bei der Abfahrt muss das Wasser tief genug sein (Tiefgang)
// oder niedrig genug (Mast unter der Brücke). Wasserstand h(t) = mitte + 2 · cos(30° · (t − hochwasser)).
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import { faecherPassen, istFaecher } from "./verteilen";

export interface Schiff { name: string; stunden: number; /** tief: mehr Wasser als meter, mast: weniger; fehlt = Pause */ art?: "tief" | "mast"; meter?: number }
export interface HafenBrett {
  art: "hafen";
  karten: Schiff[];
  /** Uhrzeit eines Hochwassers */
  hochwasser: number;
  mitte: number;
  /** die Kurve ist nur bis hierhin gezeichnet (Uhr); fehlt = ganz */
  kurveBis?: number;
}
/** faecher = [Reihenfolge der Karten] */
export interface HafenStand { art: "hafen"; faecher: number[][] }
declare module "./typen" {
  interface BrettArten { hafen: HafenBrett }
  interface StandArten { hafen: HafenStand }
}

export const wasser = (b: HafenBrett, t: number): number => b.mitte + 2 * Math.cos((Math.PI / 6) * (t - b.hochwasser));
export const ladezeit = (b: HafenBrett): number => b.karten.reduce((s, k) => s + k.stunden, 0);
/** Uhrzeit, zu der jede gelegte Karte fertig ist */
export const abfahrten = (b: HafenBrett, folge: readonly number[]): number[] => { let t = 0; return folge.map((k) => (t += b.karten[k].stunden)); };
export const faehrt = (b: HafenBrett, k: Schiff, t: number): boolean => !k.art || (k.art === "tief" ? wasser(b, t) > k.meter! : wasser(b, t) < k.meter!);
/** Platz des ersten Schiffs, das nicht wegkommt; −1 = alle fahren */
export const haengt = (b: HafenBrett, folge: readonly number[]): number => { const ab = abfahrten(b, folge); return folge.findIndex((k, i) => !faehrt(b, b.karten[k], ab[i])); };
export const uhrzeit = (t: number): string => `${t % 24} Uhr`;
export const komma = (x: number): string => String(Math.round(x * 10) / 10).replace(".", ",");
export const schiffText = (k: Schiff): string => (k.art ? `${k.stunden} h, ${k.art === "tief" ? "ab" : "bis"} ${komma(k.meter!)} m` : `${k.stunden} h`);

knobelArt("hafen", {
  leer: () => ({ art: "hafen", faecher: [[]] }),
  istStand: (w) => istFaecher(w.faecher),
  passt: (b, s) => faecherPassen(s, 1, b.karten.length),
  fehlt: (b, s) => { const n = b.karten.length - s.faecher[0].length; return n === 0 ? null : n === b.karten.length ? "Lege zuerst die Karten in eine Reihenfolge." : `${n === 1 ? "Eine Karte fehlt" : `${["", "", "Zwei", "Drei", "Vier", "Fünf", "Sechs"][n]} Karten fehlen`} noch.`; },
  brettText: (b) => `Hafen ab 0 Uhr, Hochwasser um ${b.hochwasser} Uhr mit ${b.mitte + 2} m, Niedrigwasser 6 Stunden später mit ${b.mitte - 2} m, das wiederholt sich alle 12 Stunden. Karten: ${b.karten.map((k) => `${k.name} (${schiffText(k)})`).join(", ")}.`,
  standText: (b, s) => { const ab = abfahrten(b, s.faecher[0]); return s.faecher[0].map((k, i) => `${b.karten[k].name} ${uhrzeit(ab[i])}`).join(", ") || "leer"; },
  nachbarn: (_, l) => l.faecher[0].slice(1).map((_, i) => ({ art: "hafen", faecher: [l.faecher[0].map((k, j, f) => (j === i ? f[i + 1] : j === i + 1 ? f[i] : k))] })),
  teile: (s) => s.faecher[0].map((k, i) => `${i}:${k}`),
});

knobelRegel("hafen.alle", (v: Versuch) => {
  if (v.brett.art !== "hafen" || v.stand.art !== "hafen") return "Der Hafen fehlt.";
  const b = v.brett, folge = v.stand.faecher[0], i = haengt(b, folge);
  if (i < 0) return null;
  const k = b.karten[folge[i]], t = abfahrten(b, folge)[i];
  return `${k.name} ist um ${uhrzeit(t)} voll. Das Wasser ist ${komma(wasser(b, t))} m tief, nötig sind ${k.art === "tief" ? "mehr" : "weniger"} als ${komma(k.meter!)} m.`;
});
