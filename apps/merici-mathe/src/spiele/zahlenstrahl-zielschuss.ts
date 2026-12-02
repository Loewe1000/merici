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

export function zahlenstrahlRunden(stufe: 1 | 2 | 3, rnd: Zufall = Math.random): ZielRunde[] {
  return ziele(stufe, rnd).map((ziel): ZielRunde => {
    const basis = { art: "strahl" as const, ziel, zielText: zahlText(ziel), von: 0, bis: MILLION, stellen: 0, einheit: "" };
    if (stufe === 1) {
      return {
        ...basis,
        aufgabe: `Wo liegt ${zahlText(ziel)}?`,
        marken: reihe(0, MILLION, 250_000, (w) => zahlText(w)),
        striche: werteReihe(0, MILLION, 50_000),
        schritt: [5_000, 25_000],
        toleranz: [30_000, 60_000, 120_000],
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
        tipp: `${tippFuer(ziel, 50_000)} Die Mitte des Strahls ist ${zahlText(500_000)}.`,
      };
    }
    return {
      ...basis,
      aufgabe: `Wo liegt ${zahlText(ziel)}? Zoome zuerst in den richtigen Ausschnitt.`,
      marken: reihe(0, MILLION, 200_000, (w) => zahlText(w)),
      striche: werteReihe(0, MILLION, 100_000),
      schritt: [10_000, 50_000],
      toleranz: [2_000, 5_000, 10_000],
      zoom: { breite: 100_000, markenAbstand: 20_000, strichAbstand: 10_000, text: (w) => zahlText(w), schritt: [1_000, 10_000] },
      tipp: `${tippFuer(ziel, 10_000)} Der Ausschnitt reicht von ${zahlText(Math.floor(ziel / 100_000) * 100_000)} bis ${zahlText(Math.floor(ziel / 100_000) * 100_000 + 100_000)}.`,
    };
  });
}
