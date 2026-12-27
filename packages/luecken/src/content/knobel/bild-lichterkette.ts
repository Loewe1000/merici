// Lichterkette: Lampen von −7 bis 7. Eine Lampe leuchtet, wenn ihre Zahl für x beide Ungleichungen erfüllt. Die Zahlen darin sind Karten:
// „☐ · x < ☐“ (zwei Plätze je Zeile) oder „☐ · x + ☐ < ☐“ (drei). Unter der Kette steht je Ungleichung ein Streifen mit den Zahlen, die passen.
import { knobelKartenBild } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Karte, KartenBrett, Teil } from "./typen";

declare module "./typen" {
  interface KartenBilder {
    lichterkette: { /** diese Lampen sollen leuchten */ ziel: number[]; jeZeile: 2 | 3 };
    /** Zeichen zwischen den Plätzen einer Zeile; eine negative Zahl hinter dem Plus bekommt Klammern */
    ungleichung: { zeile: 0 | 1; jeZeile: 2 | 3 };
  }
}
export const LAMPEN: readonly number[] = Array.from({ length: 15 }, (_, i) => i - 7);
/** Erfüllt x die Ungleichung aus diesen Zahlen? */
export const erfuellt = (z: readonly number[], x: number): boolean => (z.length === 2 ? z[0] * x < z[1] : z[0] * x + z[1] < z[2]);
/** Zahlen einer Zeile; null = ein Platz ist leer */
export function zeileVon(v: Versuch, zeile: number, je: number): number[] | null { const z = Array.from({ length: je }, (_, i) => v.wert(zeile * je + i)); return z.some((w) => w === null) ? null : (z as number[]); }
const reihe = (l: readonly number[]) => { const t = l.map((x) => String(x).replace("-", "−")); return t.length < 2 ? t.join("") : `${t.slice(0, -1).join(", ")} und ${t[t.length - 1]}`; };

knobelKartenBild("lichterkette", (b) => `Lampen mit den Zahlen −7 bis 7. Leuchten ${b.ziel.length > 1 ? "sollen" : "soll"}: ${reihe(b.ziel)}.`);
knobelKartenBild("ungleichung", (b) => `Zeile ${b.zeile + 1}: ${b.jeZeile === 2 ? "Platz · x < Platz" : "Platz · x + Platz < Platz"}.`);
/** Genau diese Lampen leuchten. Daten: ziel, je (Plätze je Zeile) */
knobelRegel("lampen.genau", (v, d) => {
  const ziel = d.ziel as number[], je = Number(d.je), a = zeileVon(v, 0, je), b = zeileVon(v, 1, je), an = a && b ? LAMPEN.filter((x) => erfuellt(a, x) && erfuellt(b, x)) : [];
  if (String(an) === String(ziel)) return null;
  const ist = an.length === 0 ? "Es leuchtet keine Lampe." : an.length === 1 ? `Es leuchtet nur die ${reihe(an)}.` : an.length > 5 ? `Es leuchten ${an.length} Lampen.` : `Es leuchten ${reihe(an)}.`;
  return `${ist} Leuchten ${ziel.length > 1 ? `sollen nur ${reihe(ziel)}` : `soll nur die ${reihe(ziel)}`}.`;
});

export function lichterBrett(karten: readonly Karte[], ziel: number[], je: 2 | 3): KartenBrett {
  const breite = je === 2 ? 6.85 : 7.75, oben = 2.75, zeilenB = je === 2 ? 3.85 : 6.0, x0 = (breite - zeilenB - 0.55) / 2 + 0.55;
  const orte = je === 2 ? [0, 2.85] : [0, 2.75, 5.0];
  return {
    art: "karten", breite, hoehe: oben + 2.3, karten: [...karten],
    teile: [
      { k: "bild", x: 0, y: 0, b: breite, h: oben, bild: { art: "lichterkette", ziel, jeZeile: je } },
      ...([0, 1] as const).flatMap((zeile): Teil[] => [
        { k: "bild", x: x0 - 0.55, y: oben + zeile * 1.15, b: zeilenB + 0.55, h: 1, bild: { art: "ungleichung", zeile, jeZeile: je } },
        ...orte.map((x, i): Teil => ({ k: "platz", x: x0 + x, y: oben + zeile * 1.15, name: `${i + 1} in Zeile ${zeile + 1}` })),
      ]),
    ],
  };
}
