/**
 * Dur-Tonleitern mit richtiger Schreibweise (reines Modul ohne Oberfläche).
 *
 * Eine Dur-Tonleiter hat die Schritte Ganzton, Ganzton, Halbton, Ganzton, Ganzton, Ganzton, Halbton. In der
 * Schreibweise kommt jeder Buchstabe genau einmal vor (G-Dur: g a h c d e fis g, nicht ges). Die Vorzeichen
 * ergeben sich aus den Halbtonabständen zum Grundton.
 */
import { STAEMME, ausDiatonisch, diatonisch, grundname, midi, type Stamm, type Ton, type Vorzeichen } from "./tonhoehe.ts";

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


/* ------------------------------------------------------------------------------------------------------------------
 * Moll und Tonarten bis fünf Vorzeichen. Alles oberhalb ergänzt nur; die Exporte darüber bleiben unverändert.
 * ---------------------------------------------------------------------------------------------------------------- */

/** Halbtöne vom Grundton zu den Stufen 1 bis 8 der natürlichen Moll-Tonleiter */
export const MOLL_ABSTAENDE = [0, 2, 3, 5, 7, 8, 10, 12] as const;
/** Die sieben Schritte der natürlichen Moll-Tonleiter in Halbtönen */
export const MOLL_SCHRITTE = [2, 1, 2, 2, 1, 2, 2] as const;

/** Tonleiter aus freien Halbtonabständen (acht Werte, Stufe 8 = Oktave): jeder Buchstabe einmal, Vorzeichen aus dem Abstand */
export function tonleiterAus(grundton: { stamm: Stamm; vz: Vorzeichen }, abstaende: readonly number[], oktave = 4): Ton[] {
  const start: Ton = { stamm: grundton.stamm, oktave, vz: grundton.vz };
  const basis = midi(start);
  return abstaende.map((abstand, i) => {
    const ohne = ausDiatonisch(diatonisch(start) + i, 0);
    const vz = basis + abstand - midi(ohne);
    if (vz < -1 || vz > 1) throw new Error("Tonleiter braucht ein Doppelvorzeichen");
    return { ...ohne, vz: vz as Vorzeichen };
  });
}

/** Natürliche Moll-Tonleiter (Stufe 8 = Stufe 1 eine Oktave höher) */
export const mollTonleiter = (grundton: { stamm: Stamm; vz: Vorzeichen }, oktave = 4): Ton[] => tonleiterAus(grundton, MOLL_ABSTAENDE, oktave);

export type Geschlecht = "dur" | "moll";

/** Tonart mit Geschlecht: Namen „C-Dur“, „a-Moll“ (Dur groß, Moll klein) */
export type TonartDM = Tonart & { geschlecht: Geschlecht; anzahl: number };

function tonartDMBau(name: string, stamm: Stamm, vz: Vorzeichen, geschlecht: Geschlecht, art: Tonart["art"], anzahl: number): TonartDM {
  return { ...tonart(name, stamm, vz, art, anzahl), geschlecht, anzahl };
}

/** Dur bis fünf Vorzeichen: C; G D A E H; F B Es As Des */
export const DUR_BIS_5: readonly TonartDM[] = [
  tonartDMBau("C-Dur", "c", 0, "dur", "keine", 0),
  tonartDMBau("G-Dur", "g", 0, "dur", "kreuz", 1),
  tonartDMBau("D-Dur", "d", 0, "dur", "kreuz", 2),
  tonartDMBau("A-Dur", "a", 0, "dur", "kreuz", 3),
  tonartDMBau("E-Dur", "e", 0, "dur", "kreuz", 4),
  tonartDMBau("H-Dur", "h", 0, "dur", "kreuz", 5),
  tonartDMBau("F-Dur", "f", 0, "dur", "b", 1),
  tonartDMBau("B-Dur", "h", -1, "dur", "b", 2),
  tonartDMBau("Es-Dur", "e", -1, "dur", "b", 3),
  tonartDMBau("As-Dur", "a", -1, "dur", "b", 4),
  tonartDMBau("Des-Dur", "d", -1, "dur", "b", 5),
];

/** Moll bis fünf Vorzeichen: a; e h fis cis gis; d g c f b (Vorzeichen wie die Paralleltonart) */
export const MOLL_BIS_5: readonly TonartDM[] = [
  tonartDMBau("a-Moll", "a", 0, "moll", "keine", 0),
  tonartDMBau("e-Moll", "e", 0, "moll", "kreuz", 1),
  tonartDMBau("h-Moll", "h", 0, "moll", "kreuz", 2),
  tonartDMBau("fis-Moll", "f", 1, "moll", "kreuz", 3),
  tonartDMBau("cis-Moll", "c", 1, "moll", "kreuz", 4),
  tonartDMBau("gis-Moll", "g", 1, "moll", "kreuz", 5),
  tonartDMBau("d-Moll", "d", 0, "moll", "b", 1),
  tonartDMBau("g-Moll", "g", 0, "moll", "b", 2),
  tonartDMBau("c-Moll", "c", 0, "moll", "b", 3),
  tonartDMBau("f-Moll", "f", 0, "moll", "b", 4),
  tonartDMBau("b-Moll", "h", -1, "moll", "b", 5),
];

export const ALLE_TONARTEN_BIS_5: readonly TonartDM[] = [...DUR_BIS_5, ...MOLL_BIS_5];

export const tonartDM = (name: string): TonartDM => {
  const t = ALLE_TONARTEN_BIS_5.find((x) => x.name === name);
  if (!t) throw new Error(`Unbekannte Tonart: ${name}`);
  return t;
};

/** Vorzeichenzahl mit Richtung: Kreuze positiv, b negativ */
const vorzeichenZahl = (t: TonartDM) => (t.art === "b" ? -t.anzahl : t.anzahl);

const mitZahl = (geschlecht: Geschlecht, zahl: number): TonartDM | undefined =>
  ALLE_TONARTEN_BIS_5.find((x) => x.geschlecht === geschlecht && vorzeichenZahl(x) === zahl);

/** Paralleltonart: gleiche Vorzeichen, anderes Geschlecht (C-Dur und a-Moll) */
export const paralleltonart = (t: TonartDM): TonartDM =>
  mitZahl(t.geschlecht === "dur" ? "moll" : "dur", vorzeichenZahl(t))!;

/** Tonart eine Quinte höher, gleiche Art (ein Kreuz mehr bzw. ein b weniger); undefined bei mehr als fünf Vorzeichen */
export const quinteHoeher = (t: TonartDM): TonartDM | undefined => mitZahl(t.geschlecht, vorzeichenZahl(t) + 1);
/** Tonart eine Quinte tiefer, gleiche Art (ein Kreuz weniger bzw. ein b mehr); undefined bei mehr als fünf Vorzeichen */
export const quinteTiefer = (t: TonartDM): TonartDM | undefined => mitZahl(t.geschlecht, vorzeichenZahl(t) - 1);

/** Acht Töne der Tonart (Dur oder natürliches Moll) */
export const tonleiterDM = (t: TonartDM, oktave = 4): Ton[] => tonleiterAus(t.grundton, t.geschlecht === "dur" ? DUR_ABSTAENDE : MOLL_ABSTAENDE, oktave);

/** Tonart mit gleichem Grundton und anderem Geschlecht (C-Dur und c-Moll); undefined, wenn sie außerhalb der Liste liegt */
export const gleichnamige = (t: TonartDM): TonartDM | undefined =>
  ALLE_TONARTEN_BIS_5.find((x) => x.geschlecht !== t.geschlecht && x.grundton.stamm === t.grundton.stamm && x.grundton.vz === t.grundton.vz);

/** Textname einer Tonart, auch außerhalb der Liste (nur für Ablenker, nie als Aufgabe): „Es-Dur“, „es-Moll“ */
export function tonartText(grundtonName: string, geschlecht: Geschlecht): string {
  if (geschlecht === "dur") return grundtonName[0].toUpperCase() + grundtonName.slice(1) + "-Dur";
  return grundtonName[0].toLowerCase() + grundtonName.slice(1) + "-Moll";
}

/** Grundton ohne Vorzeichen (nur der Stammton) */
export const stammOhneVorzeichen = (grundton: { stamm: Stamm; vz: Vorzeichen }): { stamm: Stamm; vz: 0 } => ({ stamm: grundton.stamm, vz: 0 });

const UNGEBRAEUCHLICH = new Set(["ces", "his", "eis", "fes"]);

/** Gebräuchlicher Tonname? Falsch für ces, his, eis, fes und alle Doppelvorzeichen (cisis, deses, heses …). Akzeptiert Namen oder Töne. */
export function gebraeuchlich(t: string | Pick<Ton, "stamm" | "vz">): boolean {
  const name = typeof t === "string" ? t.toLowerCase() : grundname(t.stamm, t.vz);
  if (UNGEBRAEUCHLICH.has(name)) return false;
  return !/(isis|eses|asas)$/.test(name) && name !== "heses";
}

/** Gleiche Taste, anderer Buchstabe, gebräuchlicher Name (cis zu des); undefined, wenn so kein gebräuchlicher Name entsteht (c, e, f, h …) */
export function enharmonisch(ton: Ton): Ton | undefined {
  const m = midi(ton);
  for (const oktave of [ton.oktave - 1, ton.oktave, ton.oktave + 1]) {
    for (const stamm of STAEMME) {
      if (stamm === ton.stamm) continue;
      for (const vz of [-1, 0, 1] as const) {
        const kandidat: Ton = { stamm, oktave, vz };
        if (midi(kandidat) === m && gebraeuchlich(kandidat)) return kandidat;
      }
    }
  }
  return undefined;
}

/** Gleicher Buchstabe mit dem Vorzeichen der anderen Art (gis zu ges, as zu ais); undefined ohne Vorzeichen oder bei ungebräuchlichem Ergebnis (b zu his) */
export function mitGegenvorzeichen(ton: Ton): Ton | undefined {
  if (ton.vz === 0) return undefined;
  const neu = { ...ton, vz: (-ton.vz) as Vorzeichen };
  return gebraeuchlich(neu) ? neu : undefined;
}

/** Abstand zweier Töne in Halbtönen (Betrag) */
export const abstandHalbtoene = (a: Ton, b: Ton) => Math.abs(midi(b) - midi(a));

/** Ton einer Stufe (1 bis 8) einer Tonleiter */
export const stufeVon = (tonleiter: readonly Ton[], stufe: number): Ton => {
  const t = tonleiter[stufe - 1];
  if (!t) throw new Error(`Stufe ${stufe} gibt es nicht`);
  return t;
};

export { STAEMME };
