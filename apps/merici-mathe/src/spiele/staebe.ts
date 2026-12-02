// „Stäbe-Baukasten“ (Kl. 7, Kap. 4 Kongruente Figuren): Aus einem Kasten mit Stäben sollen alle verschiedenen Dreiecke
// gebaut werden. Drei Stäbe schließen sich nur, wenn die beiden kürzeren zusammen länger sind als der längste
// (Dreiecksungleichung). Gleiche Längen ergeben kongruente Dreiecke (sss), sie zählen nur einmal.
// Rein rechnerisch, Oberfläche: ui/Staebe.tsx. Test: staebe.test.ts.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export type Urteil = "ja" | "flach" | "nein";

/** Seiten der Größe nach: p ≤ q ≤ r */
export const sortiert = (a: number, b: number, c: number): [number, number, number] => {
  const s = [a, b, c].sort((x, y) => x - y);
  return [s[0], s[1], s[2]];
};

export const schluessel = (a: number, b: number, c: number) => sortiert(a, b, c).join("-");

/** ja = schließt zu einem Dreieck, flach = die beiden kurzen Stäbe liegen genau auf dem langen, nein = Lücke */
export function urteil(a: number, b: number, c: number): Urteil {
  const [p, q, r] = sortiert(a, b, c);
  if (p + q > r) return "ja";
  return p + q === r ? "flach" : "nein";
}

export interface StaebeRunde {
  /** Längen in cm, Index = Stab */
  staebe: number[];
  /** alle verschiedenen Dreiecke (sortierte Seiten), die sich bauen lassen */
  album: [number, number, number][];
}

export interface StaebeSpez { staebe: number; von: number; bis: number; gleiche: number; dreiecke: [number, number]; fehler: number; flach: boolean }

export const STAEBE_SPEZ: Record<GegnerStufe, StaebeSpez> = {
  1: { staebe: 5, von: 2, bis: 9, gleiche: 0, dreiecke: [4, 6], fehler: 2, flach: false },
  2: { staebe: 6, von: 2, bis: 12, gleiche: 1, dreiecke: [6, 9], fehler: 3, flach: true },
  3: { staebe: 7, von: 3, bis: 15, gleiche: 2, dreiecke: [8, 10], fehler: 3, flach: true },
};

/** Alle Dreiergruppen von Stäben (Indizes), nach Längen zusammengefasst */
export function gruppen(staebe: number[]): Map<string, { seiten: [number, number, number]; urteil: Urteil }> {
  const m = new Map<string, { seiten: [number, number, number]; urteil: Urteil }>();
  for (let i = 0; i < staebe.length; i++) for (let j = i + 1; j < staebe.length; j++) for (let k = j + 1; k < staebe.length; k++) {
    const seiten = sortiert(staebe[i], staebe[j], staebe[k]);
    m.set(seiten.join("-"), { seiten, urteil: urteil(...seiten) });
  }
  return m;
}

export function erzeugeRunde(stufe: GegnerStufe, rnd: () => number): StaebeRunde {
  const spez = STAEBE_SPEZ[stufe];
  for (let versuch = 0; versuch < 5000; versuch++) {
    const laengen: number[] = [];
    const frei = Array.from({ length: spez.bis - spez.von + 1 }, (_, i) => spez.von + i);
    const einzeln = spez.staebe - spez.gleiche;
    while (laengen.length < einzeln) {
      const l = frei.splice(Math.floor(rnd() * frei.length), 1)[0];
      laengen.push(l);
    }
    const dopp = new Set<number>();
    while (dopp.size < Math.min(spez.gleiche, einzeln)) dopp.add(Math.floor(rnd() * einzeln));
    for (const i of dopp) laengen.push(laengen[i]);
    const staebe = laengen.map((x) => x).sort(() => rnd() - 0.5);
    const gr = [...gruppen(staebe).values()];
    const gut = gr.filter((x) => x.urteil === "ja");
    const nein = gr.filter((x) => x.urteil !== "ja");
    const hatFlach = nein.some((x) => x.urteil === "flach");
    if (gut.length < spez.dreiecke[0] || gut.length > spez.dreiecke[1]) continue;
    if (nein.length < spez.fehler + 1) continue;
    if (spez.flach && !hatFlach) continue;
    return { staebe, album: gut.map((x) => x.seiten).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) };
  }
  throw new Error("Keine passende Stäbe-Runde gefunden");
}

/** Stab-Zeichnung: Eckpunkte eines Dreiecks mit der langen Seite r unten (Einheiten wie die Längen) */
export function dreieckEcken(a: number, b: number, c: number): { A: [number, number]; B: [number, number]; C: [number, number] } | null {
  const [p, q, r] = sortiert(a, b, c);
  if (p + q <= r) return null;
  const x = (q * q + r * r - p * p) / (2 * r);
  const h = Math.sqrt(Math.max(0, q * q - x * x));
  return { A: [0, 0], B: [r, 0], C: [x, h] };
}
