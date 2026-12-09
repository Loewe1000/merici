/**
 * Intervalle (reines Modul ohne Oberfläche): Zahl, Art und Halbtöne, Namen, Tabelle, Umkehrung.
 *
 * Die Zahl zählt Buchstaben einschließlich des Grundtons (Vorzeichen zählen nicht), die Art ergibt sich aus der Zahl der Halbtöne.
 */
import { ausDiatonisch, diatonisch, midi, type Stamm, type Ton, type Vorzeichen } from "./tonhoehe.ts";
import { gebraeuchlich } from "./tonleiter.ts";

export { gebraeuchlich };

/** Zahlnamen, Index = Zahl minus 1 */
export const ZAHL_NAMEN = ["Prime", "Sekunde", "Terz", "Quarte", "Quinte", "Sexte", "Septime", "Oktave"] as const;

export type IntervallArt = "rein" | "gross" | "klein" | "tritonus";

export interface IntervallEintrag {
  /** Zahl (Prime = 1 … Oktave = 8); der Tritonus führt 4 (als verminderte Quinte wäre es 5) */
  zahl: number;
  halbtoene: number;
  name: string;
  art: IntervallArt;
}

const e = (zahl: number, halbtoene: number, name: string, art: IntervallArt): IntervallEintrag => ({ zahl, halbtoene, name, art });

export const INTERVALLE: readonly IntervallEintrag[] = [
  e(1, 0, "reine Prime", "rein"),
  e(2, 1, "kleine Sekunde", "klein"),
  e(2, 2, "große Sekunde", "gross"),
  e(3, 3, "kleine Terz", "klein"),
  e(3, 4, "große Terz", "gross"),
  e(4, 5, "reine Quarte", "rein"),
  e(4, 6, "Tritonus", "tritonus"),
  e(5, 7, "reine Quinte", "rein"),
  e(6, 8, "kleine Sexte", "klein"),
  e(6, 9, "große Sexte", "gross"),
  e(7, 10, "kleine Septime", "klein"),
  e(7, 11, "große Septime", "gross"),
  e(8, 12, "reine Oktave", "rein"),
];

type Pos = Pick<Ton, "stamm" | "oktave" | "vz">;

/** Zahl des Intervalls: Betrag des Buchstabenabstands plus 1 (Prime = 1) */
export const zahlVon = (a: Pos, b: Pos) => Math.abs(diatonisch(b) - diatonisch(a)) + 1;
/** Halbtonabstand (Betrag) */
export const halbtoeneVon = (a: Pos, b: Pos) => Math.abs(midi(b) - midi(a));

/** Eintrag der Tabelle zu zwei Tönen oder null (übermäßige Sekunde, verminderte Quarte, c bis cis …) */
export function intervallVon(a: Pos, b: Pos): IntervallEintrag | null {
  const zahl = zahlVon(a, b);
  const h = halbtoeneVon(a, b);
  return INTERVALLE.find((x) => (x.art === "tritonus" ? h === 6 && (zahl === 4 || zahl === 5) : x.zahl === zahl && x.halbtoene === h)) ?? null;
}

/** Tritonus-Paar in jeder Richtung (f–h, h–f, auch als Quinte geschrieben) */
export const istTritonusPaar = (a: Pos, b: Pos) => {
  const z = zahlVon(a, b);
  return (z === 4 || z === 5) && halbtoeneVon(a, b) === 6;
};

/** Gleicher Name (nicht gleiche Zahl, nicht gleiches Paar) */
export const gleicherName = (e1: IntervallEintrag, e2: IntervallEintrag) => e1.name === e2.name;

/**
 * Nachbareintrag zur Zahl der Lösung plus delta (±1): gleiche Art, wenn es sie gibt; sonst (rein gegen groß/klein) der Eintrag
 * mit der nächsten Halbtonzahl, bei Gleichstand groß oder rein. Der Tritonus ist nie Kandidat und hat keinen Nachbarn (null).
 */
export function nachbarOption(loesung: IntervallEintrag, delta: 1 | -1): IntervallEintrag | null {
  if (loesung.art === "tritonus") return null;
  const zahl = loesung.zahl + delta;
  const kandidaten = INTERVALLE.filter((x) => x.zahl === zahl && x.art !== "tritonus");
  if (kandidaten.length === 0) return null;
  const gleicheArt = kandidaten.find((x) => x.art === loesung.art);
  if (gleicheArt) return gleicheArt;
  const abstand = (x: IntervallEintrag) => Math.abs(x.halbtoene - loesung.halbtoene);
  const kleinster = Math.min(...kandidaten.map(abstand));
  const naechste = kandidaten.filter((x) => abstand(x) === kleinster);
  return naechste.find((x) => x.art === "gross" || x.art === "rein") ?? naechste[0];
}

/**
 * Ton über (richtung 1) oder unter (richtung −1) dem Grundton: Buchstabe aus der Zahl, Vorzeichen aus dem Halbtonabstand.
 * null bei Doppelvorzeichen.
 */
export function tonUeber(grundton: Pos, zahl: number, halbtoene: number, richtung: 1 | -1 = 1): Ton | null {
  const ohne = ausDiatonisch(diatonisch(grundton) + richtung * (zahl - 1), 0);
  const vz = midi(grundton) + richtung * halbtoene - midi(ohne);
  if (vz < -1 || vz > 1) return null;
  return { ...ohne, vz: vz as Vorzeichen };
}

/** Umkehrung eines Intervalls: Zahl 9 minus Zahl, groß wird klein, klein wird groß, rein und Tritonus bleiben */
export function umkehrung(eintrag: IntervallEintrag): IntervallEintrag {
  return INTERVALLE.find((x) => x.halbtoene === 12 - eintrag.halbtoene)!;
}
export { umkehrung as intervallUmkehrung };

/** Halbtonschritt zwischen zwei benachbarten Stammtönen: e–f und h–c gleich 1, sonst 2; null, wenn die Buchstaben nicht benachbart sind */
export function halbtonStelle(a: Pick<Ton, "stamm" | "oktave">, b: Pick<Ton, "stamm" | "oktave">): 1 | 2 | null {
  if (Math.abs(diatonisch(b) - diatonisch(a)) !== 1) return null;
  const m = (x: Pick<Ton, "stamm" | "oktave">) => midi({ stamm: x.stamm as Stamm, oktave: x.oktave, vz: 0 });
  return Math.abs(m(b) - m(a)) === 1 ? 1 : 2;
}
