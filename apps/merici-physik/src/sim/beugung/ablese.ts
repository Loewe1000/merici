// Ablesen am Messschieber der Elektronenbeugungsröhre, reine Rechnung ohne Grafik (läuft in Node): Welchen Ausschnitt die Lupe zeigt, welche Striche
// die Hauptskala hat, wo die Striche des Nonius liegen und welcher Nonius-Strich mit einem Hauptstrich fluchtet. Die Darstellung steht in NoniusLupe.tsx.
// Der Nonius hat 10 Teile auf 9 mm (Ablesung 0,1 mm). Das Kind liest zuerst die ganzen Millimeter links vom Nonius-Nullstrich an der Hauptskala,
// dann die Zehntel an dem Nonius-Strich, der mit einem Hauptstrich in einer Linie liegt, und trägt die Öffnung in mm ein.
import { lupeStriche, type LupenFenster, type Strich } from "../kern/ablese";
import { noniusLesen } from "../../content/physik/skalaGeo";
import { K } from "./physik";

/** Maße der Lupe in mm der Hauptskala: Fenster `breite` mm breit, links mindestens `vor` mm und immer bis zur Zentimeterzahl links vom Nullstrich; Nonius-Teilung 0,9 mm */
export const NONIUS = { teile: 10, teil: 0.9, vor: 2, breite: 19, skalaBis: K.schieberMax * 1000 + 20 } as const;

export interface NoniusAnsicht {
  /** Öffnung in mm (Vielfaches von 0,1) */
  mm: number;
  /** ganze Millimeter und Nonius-Strich (0 bis 9), die das Kind ablesen soll; aus `mm` gerechnet, nur für Prüfung und Hilfslinie */
  ganz: number;
  strich: number;
  fenster: LupenFenster;
  /** Striche der Hauptskala im Fenster (groß = Zentimeter mit Zahl, mittel = 5 mm, klein = 1 mm) */
  haupt: Strich[];
  /** Lage der Nonius-Striche 0 bis 10 in mm der Hauptskala (Strich i liegt bei mm + 0,9 · i) */
  nonius: { i: number; x: number }[];
}

const clean = (v: number) => Number(v.toPrecision(12));

/** Öffnung in m auf 0,1 mm gerundet in mm */
export const inMm = (offen: number): number => clean(Math.round(offen * 1e4) / 10);

/** Was die Lupe für die Öffnung `offen` (m) zeigt: Das Fenster beginnt `vor` ganze Millimeter vor der Öffnung (auf ganzen Millimetern, nicht am Rand der Skala abgeschnitten) */
export function noniusAnsicht(offen: number): NoniusAnsicht {
  const mm = inMm(offen);
  const { ganz, strich } = noniusLesen(mm);
  const von = Math.max(0, Math.min(ganz - NONIUS.vor, Math.floor(ganz / 10) * 10));
  const fenster = { von, bis: von + NONIUS.breite };
  return {
    mm, ganz, strich, fenster,
    haupt: lupeStriche(fenster, 1, 10, 0),
    nonius: Array.from({ length: NONIUS.teile + 1 }, (_, i) => ({ i, x: clean(mm + NONIUS.teil * i) })),
  };
}

/** Der Nonius-Strich, der mit einem Hauptstrich fluchtet (Abstand zum nächsten ganzen Millimeter höchstens 0,05 mm) */
export function fluchtenderStrich(a: NoniusAnsicht): number {
  let best = 0, abst = Infinity;
  for (const n of a.nonius) {
    const d = Math.abs(n.x - Math.round(n.x));
    if (d < abst - 1e-9) { abst = d; best = n.i; }
  }
  return best;
}

/** Wert, den ein Kind aus ganzen Millimetern und fluchtendem Strich liest (mm) */
export const liesNonius = (ganz: number, strich: number): number => clean(ganz + strich / 10);
