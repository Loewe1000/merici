// Zahlenstrahl-Zielschuss (Klasse 5, Kapitel 1): Eine Zahl wird genannt, das Kind setzt einen Punkt auf den Zahlenstrahl
// von 0 bis 1 000 000. Stufe 1 mit Hilfsmarken, Stufe 2 nur mit den Enden, Stufe 3 mit Zoom auf einen Ausschnitt.
import { ganzZwischen, mische, reihe, werteReihe, zahlText, type Zufall, type ZielRunde } from "./zielschuss";

export const MILLION = 1_000_000;


function tippFuer(ziel: number, schritt: number): string {
  const lo = Math.floor(ziel / schritt) * schritt;
  return `${zahlText(ziel)} liegt zwischen ${zahlText(lo)} und ${zahlText(lo + schritt)}.`;
}

/** Ziele: je Fünftel des Strahls eins (Stufe 1 und 2) bzw. in fünf verschiedenen Hunderttausender-Ausschnitten (Stufe 3) */
function ziele(stufe: 1 | 2 | 3, rnd: Zufall): number[] {
  if (stufe === 3) {
    const fenster = mische(rnd, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 5);
    return fenster.map((k) => {
      let t = 0;
      do { t = ganzZwischen(rnd, 11, 89) * 1000; } while (t % 10_000 === 0);
      return k * 100_000 + t;
    });
  }
  const raster = stufe === 1 ? 10_000 : 5_000;
  const fuenftel = mische(rnd, [0, 1, 2, 3, 4]);
  return fuenftel.map((k) => {
    let z = 0;
    do { z = k * 200_000 + ganzZwischen(rnd, 1, 200_000 / raster - 1) * raster; } while (z % 50_000 === 0);
    return z;
  });
}

/** Umgebung des Ziels im Raster `schritt` (wird nach dem Schuss markiert) */
const nachbarn = (ziel: number, schritt: number): [number, number] => {
  const lo = Math.floor(ziel / schritt) * schritt;
  return [lo, lo + schritt];
};

/** „Triff die Mitte zwischen …“: gleicher Zielwert, aber erst rechnen */
function mitte(r: ZielRunde, d: number): ZielRunde {
  const a = r.ziel - d, b = r.ziel + d;
  return { ...r, aufgabe: `Triff die Mitte zwischen ${zahlText(a)} und ${zahlText(b)}.`, nachbarn: [a, b], tipp: `Von ${zahlText(a)} bis zur Mitte sind es ${zahlText(d)}. Die Mitte ist ${zahlText(r.ziel)}.` };
}

/** Stufe 3: erst auf Tausender runden, dann treffen */
function runden(r: ZielRunde, rest: number): ZielRunde {
  const genau = r.ziel + rest;
  return { ...r, aufgabe: `Runde ${zahlText(genau)} auf Tausender. Triff diese Zahl.`, tipp: `${zahlText(genau)} wird zu ${zahlText(r.ziel)}. ${tippFuer(r.ziel, 10_000)}` };
}

export function zahlenstrahlRunden(stufe: 1 | 2 | 3, rnd: Zufall = Math.random): ZielRunde[] {
  const liste = ziele(stufe, rnd).map((ziel): ZielRunde => {
    const basis = { art: "strahl" as const, ziel, zielText: zahlText(ziel), von: 0, bis: MILLION, stellen: 0, einheit: "" };
    if (stufe === 1) {
      return {
        ...basis,
        aufgabe: `Wo liegt ${zahlText(ziel)}?`,
        marken: reihe(0, MILLION, 250_000, (w) => zahlText(w)),
        striche: werteReihe(0, MILLION, 50_000),
        schritt: [5_000, 25_000],
        toleranz: [30_000, 60_000, 120_000],
        nachbarn: nachbarn(ziel, 50_000),
        tipp: tippFuer(ziel, 50_000),
      };
    }
    if (stufe === 2) {
      return {
        ...basis,
        aufgabe: `Wo liegt ${zahlText(ziel)}?`,
        marken: reihe(0, MILLION, MILLION, (w) => zahlText(w)),
        striche: [],
        schritt: [5_000, 25_000],
        toleranz: [25_000, 50_000, 100_000],
        nachbarn: nachbarn(ziel, 50_000),
        tipp: `${tippFuer(ziel, 50_000)} Die Mitte des Strahls ist ${zahlText(500_000)}.`,
      };
    }
    return {
      ...basis,
      aufgabe: `Wo liegt ${zahlText(ziel)}? Nimm zuerst die Lupe.`,
      marken: reihe(0, MILLION, 200_000, (w) => zahlText(w)),
      striche: werteReihe(0, MILLION, 100_000),
      schritt: [10_000, 50_000],
      toleranz: [3_000, 7_000, 15_000],
      zoom: { breite: 100_000, markenAbstand: 50_000, strichAbstand: 50_000, text: (w) => zahlText(w), schritt: [1_000, 10_000] },
      nachbarn: nachbarn(ziel, 10_000),
      tipp: tippFuer(ziel, 10_000),
    };
  });
  // Abwechslung in den späteren Runden: ab Runde 3 muss die Zahl erst errechnet werden
  if (stufe === 2) liste[3] = mitte(liste[3], ganzZwischen(rnd, 1, 4) * 10_000);
  if (stufe === 3) {
    liste[2] = runden(liste[2], (rnd() < 0.5 ? -1 : 1) * ganzZwischen(rnd, 40, 460));
    liste[4] = mitte(liste[4], ganzZwischen(rnd, 2, 9) * 1_000);
  }
  return liste;
}
