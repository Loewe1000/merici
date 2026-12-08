/**
 * Dur-Tonleitern mit richtiger Schreibweise (reines Modul ohne Oberfläche).
 *
 * Eine Dur-Tonleiter hat die Schritte Ganzton, Ganzton, Halbton, Ganzton, Ganzton, Ganzton, Halbton. In der
 * Schreibweise kommt jeder Buchstabe genau einmal vor (G-Dur: g a h c d e fis g, nicht ges). Die Vorzeichen
 * ergeben sich aus den Halbtonabständen zum Grundton.
 */
import { STAEMME, ausDiatonisch, diatonisch, midi, type Stamm, type Ton, type Vorzeichen } from "./tonhoehe.ts";

/** Halbtöne vom Grundton zu den Stufen 1 bis 8 */
export const DUR_ABSTAENDE = [0, 2, 4, 5, 7, 9, 11, 12] as const;
/** Die sieben Schritte der Dur-Tonleiter in Halbtönen: Ganzton = 2, Halbton = 1 */
export const DUR_SCHRITTE = [2, 2, 1, 2, 2, 2, 1] as const;

/** Reihenfolge der Kreuze und der b-Vorzeichen (Stammtöne) */
export const KREUZ_REIHE: readonly Stamm[] = ["f", "c", "g", "d", "a", "e", "h"];
export const B_REIHE: readonly Stamm[] = ["h", "e", "a", "d", "g", "c", "f"];

export interface Tonart {
  /** Anzeigename: „C-Dur“, „B-Dur“, „Es-Dur“ */
  name: string;
  grundton: { stamm: Stamm; vz: Vorzeichen };
  art: "keine" | "kreuz" | "b";
  /** Stammtöne der Vorzeichen in der richtigen Reihenfolge (f c g … bzw. h e a …) */
  vorzeichen: readonly Stamm[];
}

function tonart(name: string, stamm: Stamm, vz: Vorzeichen, art: Tonart["art"], anzahl: number): Tonart {
  const reihe = art === "b" ? B_REIHE : KREUZ_REIHE;
  return { name, grundton: { stamm, vz }, art, vorzeichen: art === "keine" ? [] : reihe.slice(0, anzahl) };
}

/** Dur-Tonarten bis drei Vorzeichen: C, G, D, A, F, B, Es */
export const TONARTEN: readonly Tonart[] = [
  tonart("C-Dur", "c", 0, "keine", 0),
  tonart("G-Dur", "g", 0, "kreuz", 1),
  tonart("D-Dur", "d", 0, "kreuz", 2),
  tonart("A-Dur", "a", 0, "kreuz", 3),
  tonart("F-Dur", "f", 0, "b", 1),
  tonart("B-Dur", "h", -1, "b", 2),
  tonart("Es-Dur", "e", -1, "b", 3),
];

export const tonartVon = (name: string): Tonart => {
  const t = TONARTEN.find((x) => x.name === name);
  if (!t) throw new Error(`Unbekannte Tonart: ${name}`);
  return t;
};

/** Die acht Töne der Dur-Tonleiter ab einem Grundton (Stufe 1 bis 8), jeder Buchstabe einmal, Stufe 8 wie Stufe 1 eine Oktave höher */
export function durTonleiter(grundton: { stamm: Stamm; vz: Vorzeichen }, oktave = 4): Ton[] {
  const start: Ton = { stamm: grundton.stamm, oktave, vz: grundton.vz };
  const basis = midi(start);
  return DUR_ABSTAENDE.map((abstand, i) => {
    const ohne = ausDiatonisch(diatonisch(start) + i, 0);
    const vz = basis + abstand - midi(ohne);
    if (vz < -1 || vz > 1) throw new Error("Tonleiter braucht ein Doppelvorzeichen");
    return { ...ohne, vz: vz as Vorzeichen };
  });
}

export const tonleiterVon = (t: Tonart, oktave = 4): Ton[] => durTonleiter(t.grundton, oktave);

/** Name der Vorzeichen einer Tonart: fis, cis, gis bzw. b, es, as */
export function vorzeichenNamen(t: Tonart): string[] {
  const vz = t.art === "b" ? -1 : 1;
  return t.vorzeichen.map((s) => vorzeichenName(s, vz));
}

/** Name eines Vorzeichens: Stamm mit Kreuz (fis) oder b (b, es, as, des …) */
export function vorzeichenName(stamm: Stamm, vz: 1 | -1): string {
  if (vz === 1) return stamm + "is";
  if (stamm === "h") return "b";
  return stamm === "e" || stamm === "a" ? stamm + "s" : stamm + "es";
}

export { STAEMME };
