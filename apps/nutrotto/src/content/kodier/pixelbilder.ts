/**
 * Bilder für die Pixelwand (Bildkodierung): von Hand gezeichnete Motive und ein Zufallsbild, das nach einer Figur aussieht.
 * Motive: 8 Pixel breit, 6 hoch. „#“ ist schwarz, „.“ ist weiß.
 */
import { maxWert, nichtWeiss, rasterZuBits, spaltenweiseBits, spaltenweiseGemalt, gleich, type Raster } from "./raster";
import type { Zufall } from "./zufall";

export interface Motiv {
  id: string;
  /** Wort mit Artikel für Aufträge („ein Haus“) und das Hauptwort allein („Haus“) */
  mit: string;
  nomen: string;
  zeilen: readonly string[];
}

export const MOTIVE: readonly Motiv[] = [
  { id: "haus", mit: "ein Haus", nomen: "Haus", zeilen: ["...##...", "..####..", ".######.", ".######.", ".##..##.", ".##..##."] },
  { id: "pfeil", mit: "ein Pfeil", nomen: "Pfeil", zeilen: ["...#....", "....#...", "######..", "######..", "....#...", "...#...."] },
  { id: "smiley", mit: "ein Smiley", nomen: "Smiley", zeilen: ["..####..", ".#....#.", "#.#..#.#", "#......#", ".#.##.#.", "..####.."] },
  { id: "herz", mit: "ein Herz", nomen: "Herz", zeilen: [".##..##.", "########", "########", ".######.", "..####..", "...##..."] },
  { id: "t", mit: "ein großes T", nomen: "T", zeilen: ["########", "########", "...##...", "...##...", "...##...", "...##..."] },
  { id: "stern", mit: "ein Stern", nomen: "Stern", zeilen: ["...##...", "########", ".######.", "..####..", ".##..##.", ".#....#."] },
  { id: "baum", mit: "ein Baum", nomen: "Baum", zeilen: ["...##...", "..####..", ".######.", "########", "...##...", "...##..."] },
];

/** Ein Motiv als Bild (Schwarzweiß) */
export function motivRaster(m: Motiv): Raster {
  return {
    breite: m.zeilen[0].length,
    hoehe: m.zeilen.length,
    bitProPixel: 1,
    pixel: m.zeilen.flatMap((zeile) => [...zeile].map((c) => (c === "#" ? 1 : 0))),
  };
}

const ZEILEN = (r: Raster, z: number): number[] => r.pixel.slice(z * r.breite, (z + 1) * r.breite) as number[];

/** Sind alle Regeln erfüllt, die ein Zufallsbild sichtbar und prüfbar machen? */
function gutesBild(r: Raster): boolean {
  const n = r.pixel.length;
  if (r.bitProPixel === 1) {
    const schwarz = nichtWeiss(r.pixel);
    if (schwarz < 0.35 * n || schwarz > 0.65 * n) return false;
    for (let z = 0; z < r.hoehe; z++) {
      const zeile = ZEILEN(r, z);
      if (!zeile.includes(0) || !zeile.includes(1)) return false;
    }
  } else {
    for (let stufe = 0; stufe <= maxWert(2); stufe++) if (!r.pixel.includes(stufe)) return false;
    for (let z = 0; z < r.hoehe; z++) if (new Set(ZEILEN(r, z)).size < 2) return false;
  }
  for (let z = 1; z < r.hoehe; z++) if (gleich(ZEILEN(r, z), ZEILEN(r, z - 1))) return false;
  return true;
}

/**
 * Das Zielbild einer Übung muss man vom Falschlesen unterscheiden können: Spaltenweise Lesen darf nicht dasselbe Bild
 * (oder dieselbe Folge) ergeben, und mindestens drei Pixel sind nicht weiß (das Bild ist nie leer).
 */
export function unterscheidbar(r: Raster): boolean {
  return nichtWeiss(r.pixel) >= 3 && !gleich(spaltenweiseGemalt(r).pixel, r.pixel) && spaltenweiseBits(r) !== rasterZuBits(r);
}

/**
 * Ein Zufallsbild: ab Breite 5 links zufällig und rechts gespiegelt (sieht nach Figur aus). Schwarzweiß: 35 bis 65 Prozent
 * schwarz, jede Zeile mit schwarzem und weißem Pixel. Vier Stufen: jede Stufe kommt vor, jede Zeile hat mindestens zwei
 * Stufen. Nie zwei gleiche Nachbarzeilen. Ohne Treffer nach vielen Versuchen: das letzte, gültigste Bild.
 */
export function zufallsbild(z: Zufall, breite: number, hoehe: number, bitProPixel: 1 | 2 = 1): Raster {
  const symmetrisch = breite >= 5;
  const halb = symmetrisch ? Math.ceil(breite / 2) : breite;
  const wert = (): number => {
    if (bitProPixel === 1) return z.next() < 0.5 ? 1 : 0;
    const x = z.next();
    return x < 0.3 ? 0 : x < 0.5 ? 1 : x < 0.7 ? 2 : 3;
  };
  let letztes: Raster | undefined;
  for (let versuch = 0; versuch < 400; versuch++) {
    const pixel: number[] = [];
    for (let zeile = 0; zeile < hoehe; zeile++) {
      const links = Array.from({ length: halb }, wert);
      const rechts = symmetrisch ? [...links].slice(0, Math.floor(breite / 2)).reverse() : [];
      pixel.push(...links, ...rechts);
    }
    const r: Raster = { breite, hoehe, bitProPixel, pixel };
    letztes = r;
    if (gutesBild(r) && unterscheidbar(r)) return r;
  }
  return letztes!;
}

/** Ein Bild für Übungen: bei 8 mal 6 oft ein Motiv, sonst ein Zufallsbild */
export function uebungsBild(z: Zufall, breite: number, hoehe: number, bitProPixel: 1 | 2, motivAnteil = 0.6): Raster {
  if (bitProPixel === 1 && breite === 8 && hoehe === 6 && z.next() < motivAnteil) {
    const gueltige = MOTIVE.map(motivRaster).filter(unterscheidbar);
    return z.pick(gueltige);
  }
  return zufallsbild(z, breite, hoehe, bitProPixel);
}
