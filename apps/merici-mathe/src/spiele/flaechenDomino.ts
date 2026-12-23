// Flächen-Domino (Klasse 5, Kapitel 4 „Flächeninhalt und Umfang“): Beschreibung einer Figur und Fläche oder Umfang gehören
// zusammen. Fläche (cm²) und Umfang (cm) werden verwechselt, das ist der Kern des Spiels. Baustein: domino.ts.
// Der Schlüssel einer Hälfte ist „F:<Wert>“ (Fläche) oder „U:<Wert>“ (Umfang). Gleiche Zahl heißt nicht gleicher Schlüssel.
//   Stufe 1: offene Kette, nur Flächen von Rechtecken und Quadraten.
//   Stufe 2: Kreis, Fläche und Umfang gemischt, Ablenker mit vertauschten Größen (Umfang als Fläche usw.).
//   Stufe 3: Kreis aus 10 Steinen, L-Figuren (Ecke ausgeschnitten), Quadrat aus dem Umfang, Rechteck aus Fläche und Seite.
import { NBSP, ganz, waehle, type DominoSpiel, type Haelfte, type Paar } from "./domino";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

const cm = (n: number) => `${n}${NBSP}cm`;
const cm2 = (n: number) => `${n}${NBSP}cm²`;
const F = (n: number, grund?: string): Haelfte => ({ text: cm2(n), wert: `F:${n}`, grund });
const U = (n: number, grund?: string): Haelfte => ({ text: cm(n), wert: `U:${n}`, grund });
const G_UMFANG_ALS_FLAECHE = "Diese Zahl kommt beim Umfang heraus. Die Fläche rechnest du anders.";
const G_ADDIERT = "Diese Zahl kommt heraus, wenn man die Seiten addiert. Für die Fläche musst du malnehmen.";
const G_FLAECHE_ALS_UMFANG = "Diese Zahl kommt heraus, wenn man die Fläche ausrechnet. Der Umfang ist der Weg einmal rundherum.";
const G_HALB = "Das ist erst ein Teil vom Weg. Der Umfang geht einmal rundherum.";
const flaeche = (text: string, n: number): Haelfte => ({ text, wert: `F:${n}` });
const umfang = (text: string, n: number): Haelfte => ({ text, wert: `U:${n}` });

function rechteckF(rnd: () => number): Paar {
  const a = ganz(rnd, 2, 12), b = ganz(rnd, 2, 9);
  const s = a === b ? b + 1 : b;
  return {
    a: flaeche(`Fläche vom Rechteck mit ${cm(a)} und ${cm(s)}`, a * s), b: F(a * s),
    ablenker: [F(2 * (a + s), G_UMFANG_ALS_FLAECHE), F(a + s, G_ADDIERT)],
  };
}
function quadratF(rnd: () => number): Paar {
  const s = ganz(rnd, 2, 12);
  return { a: flaeche(`Fläche vom Quadrat mit Seite ${cm(s)}`, s * s), b: F(s * s), ablenker: [F(4 * s, G_UMFANG_ALS_FLAECHE), F(2 * s, "Seite mal 2 ist keine Fläche. Eine Fläche entsteht aus Seite mal Seite.")] };
}
function rechteckU(rnd: () => number): Paar {
  const a = ganz(rnd, 2, 12), b = ganz(rnd, 2, 9);
  const s = a === b ? b + 1 : b;
  return { a: umfang(`Umfang vom Rechteck mit ${cm(a)} und ${cm(s)}`, 2 * (a + s)), b: U(2 * (a + s)), ablenker: [U(a * s, G_FLAECHE_ALS_UMFANG), U(a + s, G_HALB)] };
}
function quadratU(rnd: () => number): Paar {
  const s = ganz(rnd, 2, 12);
  return { a: umfang(`Umfang vom Quadrat mit Seite ${cm(s)}`, 4 * s), b: U(4 * s), ablenker: [U(s * s, G_FLAECHE_ALS_UMFANG), U(2 * s, G_HALB)] };
}
/** L-Figur: Rechteck w mal h, Ecke c mal d ausgeschnitten */
function lFigur(rnd: () => number): { w: number; h: number; c: number; d: number; beschreibung: string } {
  const w = ganz(rnd, 5, 10), h = ganz(rnd, 4, 8), c = ganz(rnd, 1, 3), d = ganz(rnd, 1, 3);
  return { w, h, c, d, beschreibung: `L-Figur, Rechteck ${cm(w)} mal ${cm(h)}, Ecke ${cm(c)} mal ${cm(d)} ab` };
}
function lF(rnd: () => number): Paar {
  const { w, h, c, d, beschreibung } = lFigur(rnd);
  const f = w * h - c * d;
  return { a: flaeche(`Fläche ${beschreibung}`, f), b: F(f), ablenker: [F(w * h, "Bei dieser Zahl ist die Ecke noch nicht abgezogen."), F(2 * (w + h), G_UMFANG_ALS_FLAECHE)] };
}
function lU(rnd: () => number): Paar {
  const { w, h, c, d, beschreibung } = lFigur(rnd);
  const u = 2 * (w + h);
  return { a: umfang(`Umfang ${beschreibung}`, u), b: U(u), ablenker: [U(u - 2 * (c + d), "Prüfe, ob der Weg rundherum durch die Ecke wirklich kürzer wird."), U(w * h - c * d, G_FLAECHE_ALS_UMFANG)] };
}
/** Quadrat aus dem Umfang, gesucht ist die Fläche */
function quadratAusUmfang(rnd: () => number): Paar {
  const s = ganz(rnd, 2, 10), u = 4 * s;
  return { a: flaeche(`Fläche vom Quadrat mit Umfang ${cm(u)}`, s * s), b: F(s * s), ablenker: [F((u / 2) * (u / 2), "Ein Quadrat hat vier gleich lange Seiten. Durch wie viel musst du den Umfang teilen?"), F(u, G_UMFANG_ALS_FLAECHE)] };
}
/** Rechteck aus Fläche und einer Seite, gesucht ist der Umfang */
function rechteckAusFlaeche(rnd: () => number): Paar {
  const a = ganz(rnd, 2, 8), b = ganz(rnd, 3, 12);
  const s = a === b ? b + 1 : b;
  const f = a * s;
  return { a: umfang(`Umfang vom Rechteck mit Fläche ${cm2(f)} und einer Seite ${cm(a)}`, 2 * (a + s)), b: U(2 * (a + s)), ablenker: [U(f, G_FLAECHE_ALS_UMFANG), U(a + s, G_HALB)] };
}

function warum(ende: Haelfte, versuch: Haelfte): string {
  const art = (h: Haelfte) => (h.wert.startsWith("F:") ? "F" : h.wert.startsWith("U:") ? "U" : "");
  const a = art(ende), b = art(versuch);
  if (a && b && a !== b) return "Fläche und Umfang sind verschiedene Größen. Die Fläche hat die Einheit cm², der Umfang die Einheit cm.";
  if (a === "F") return "Die Flächen sind nicht gleich groß. Rechne die Fläche noch einmal nach. Denke an die Einheit cm².";
  if (a === "U") return "Die Umfänge sind nicht gleich lang. Der Umfang ist der Weg einmal rundherum. Rechne noch einmal nach.";
  return "Dieser Stein passt nicht. Prüfe die Rechnung und die Einheit.";
}

export const FLAECHEN_DOMINO: DominoSpiel = {
  id: "domino-flaeche",
  paare: (rnd, stufe: GegnerStufe) => {
    const out: Paar[] = [];
    const gen = stufe === 1 ? [rechteckF, quadratF, rechteckF]
      : stufe === 2 ? [rechteckF, quadratF, rechteckU, quadratU]
        : [lF, lU, lF, lU, quadratAusUmfang, rechteckAusFlaeche, rechteckF, rechteckU];
    for (let i = 0; i < 60; i++) out.push({ ...waehle(rnd, gen)(rnd), grundNurBeiA: true });
    return out;
  },
  spez: {
    1: { steine: 6, kreis: false, ablenker: 1, runden: 2, fehler: 3 },
    2: { steine: 8, kreis: true, ablenker: 2, runden: 2, fehler: 3 },
    3: { steine: 10, kreis: true, ablenker: 3, runden: 1, fehler: 4 },
  },
  warum,
};
