// Ablesen am Fadenstrahlrohr, reine Rechnung ohne Grafik (läuft in Node): Wo der Strahl die Skala berührt und welchen Ausschnitt die Lupe zeigt.
// Die Skala steht hinter dem Strahl, ihre Null liegt am Ausgang der Kanone. Der Strahl berührt sie am oberen Ende des Kreises: dort liest das Kind
// den Durchmesser d des Kreises ab (in cm), rechnet r = d : 2 und trägt r ein. Die Darstellung steht in panel.tsx (Lupe) und szene.ts (Lineal).
import { lupenFenster, type LupenFenster } from "../kern/ablese";
import { K, bahn, radiusExakt, type FadenZustand } from "./physik";

/** Teilung der Skala in cm (1 mm) und Zahl der Teilstriche je beschrifteter Strich (1 cm) */
export const SKALA = { teil: 0.1, zahlenJe: 10, von: 0, bis: K.skala.lupeBis, lupeBreite: 2 } as const;

export interface LupenAnsicht {
  /** Stelle auf der Skala in cm, an der der Strahl die Skala berührt (= Durchmesser d); null: kein Kreis zum Ablesen */
  marke: number | null;
  fenster: LupenFenster;
}

/** Was die Lupe zeigt: Der Ausschnitt (2 cm) folgt dem Scheitel der Bahn. Ohne Kreis zeigt sie den Anfang der Skala. */
export function lupeFuer(z: FadenZustand): LupenAnsicht {
  const r = radiusExakt(z, bahn(z));
  const marke = r === null ? null : 2 * r * 100;
  return { marke, fenster: lupenFenster(marke ?? 3, SKALA.lupeBreite, SKALA.von, SKALA.bis, SKALA.teil) };
}
