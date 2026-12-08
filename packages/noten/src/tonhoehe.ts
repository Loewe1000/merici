/**
 * Tonhöhen mit deutschen Namen.
 *
 * Ein Ton besteht aus Stammton (c d e f g a h), Oktave und Vorzeichen. Die Oktave zählt wie in der
 * wissenschaftlichen Schreibweise: 4 ist die eingestrichene Oktave (c′ = C4 = MIDI 60), 3 die kleine (c),
 * 2 die große (C), 5 die zweigestrichene (c″). Namen folgen der deutschen Schreibweise (Helmholtz):
 * h statt B, b für das erniedrigte h, -is und -es, „es“ und „as“ ohne doppeltes e bzw. a.
 *
 * Die Position im Notensystem zählt in Stufen (Linie, Zwischenraum, Linie …) von der untersten Linie aus:
 * 0 = unterste Linie, 1 = erster Zwischenraum, 8 = oberste Linie, negative Werte und Werte über 8 liegen auf
 * oder zwischen Hilfslinien. Gerade Positionen sind Linien.
 */

export type Stamm = "c" | "d" | "e" | "f" | "g" | "a" | "h";
export type Vorzeichen = -1 | 0 | 1;
export type Schluessel = "violin" | "bass";

export interface Ton {
  stamm: Stamm;
  oktave: number;
  vz: Vorzeichen;
}

export const STAEMME: readonly Stamm[] = ["c", "d", "e", "f", "g", "a", "h"];
/** Halbtonabstand der Stammtöne von c. */
const HALBTOENE: Record<Stamm, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, h: 11 };

/** Diatonischer Index: zählt Stammtöne über alle Oktaven (c′ = 28). */
export const diatonisch = (t: Pick<Ton, "stamm" | "oktave">) => t.oktave * 7 + STAEMME.indexOf(t.stamm);

export const ausDiatonisch = (index: number, vz: Vorzeichen = 0): Ton => ({
  stamm: STAEMME[((index % 7) + 7) % 7],
  oktave: Math.floor(index / 7),
  vz,
});

/** Ton auf der untersten Linie: e′ im Violinschlüssel, G im Bassschlüssel. */
const UNTERSTE_LINIE: Record<Schluessel, number> = {
  violin: diatonisch({ stamm: "e", oktave: 4 }),
  bass: diatonisch({ stamm: "g", oktave: 2 }),
};

export const positionVon = (t: Ton, s: Schluessel) => diatonisch(t) - UNTERSTE_LINIE[s];
export const tonAn = (position: number, s: Schluessel, vz: Vorzeichen = 0) => ausDiatonisch(position + UNTERSTE_LINIE[s], vz);

export const midi = (t: Ton) => 12 * (t.oktave + 1) + HALBTOENE[t.stamm] + t.vz;
export const frequenz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** Name ohne Oktavzeichen, klein geschrieben: c, cis, des, es, as, b, his … */
export function grundname(stamm: Stamm, vz: Vorzeichen): string {
  if (vz === 0) return stamm;
  if (vz === 1) return stamm + "is";
  if (stamm === "h") return "b";
  if (stamm === "e" || stamm === "a") return stamm + "s";
  return stamm + "es";
}

const STRICHE = ["", "′", "″", "‴", "⁗"];

/** Voller Name mit Oktave: C₁ (Kontra), C (groß), c (klein), c′, c″, c‴. */
export function tonName(t: Ton): string {
  const g = grundname(t.stamm, t.vz);
  if (t.oktave >= 3) return g + (STRICHE[t.oktave - 3] ?? "");
  const gross = g[0].toUpperCase() + g.slice(1);
  if (t.oktave === 2) return gross;
  // Kontra C₁, Subkontra C₂
  return gross + "₀₁₂₃₄"[Math.min(4, 2 - t.oktave)];
}

export const gleich = (a: Ton, b: Ton) => a.stamm === b.stamm && a.oktave === b.oktave && a.vz === b.vz;

/** Weiße Tasten (Stammtöne) und schwarze Tasten zwischen zwei MIDI-Nummern. */
export const istSchwarz = (m: number) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);

/** Ein Ton zu einer MIDI-Nummer: schwarze Tasten wahlweise als Kreuz- oder b-Ton. */
export function tonAusMidi(m: number, bevorzugt: Vorzeichen = 1): Ton {
  const oktave = Math.floor(m / 12) - 1;
  const rest = ((m % 12) + 12) % 12;
  const stamm = STAEMME.find((st) => HALBTOENE[st] === rest);
  if (stamm) return { stamm, oktave, vz: 0 };
  if (bevorzugt === -1) {
    const oben = STAEMME.find((st) => HALBTOENE[st] === rest + 1)!;
    return { stamm: oben, oktave, vz: -1 };
  }
  const unten = STAEMME.find((st) => HALBTOENE[st] === rest - 1)!;
  return { stamm: unten, oktave, vz: 1 };
}

/** Lage einer Position in Worten, ohne den Notennamen zu verraten (für VoiceOver). */
export function lageText(pos: number): string {
  if (pos % 2 === 0) {
    if (pos >= 0 && pos <= 8) return `auf der ${pos / 2 + 1}. Linie`;
    return pos < 0 ? `auf der ${-pos / 2}. Hilfslinie unter dem System` : `auf der ${(pos - 8) / 2}. Hilfslinie über dem System`;
  }
  if (pos >= 1 && pos <= 7) return `im ${(pos + 1) / 2}. Zwischenraum`;
  // „im Zwischenraum“ nennt die Art mit, damit keine zweite Formulierung zugleich stimmt (z. B. „über der 5. Linie“ gilt auch für die Hilfslinie)
  if (pos === -1) return "im Zwischenraum unter der 1. Linie";
  if (pos === 9) return "im Zwischenraum über der 5. Linie";
  return pos < 0 ? `im Zwischenraum unter der ${(-pos - 1) / 2}. Hilfslinie` : `im Zwischenraum über der ${(pos - 9) / 2}. Hilfslinie`;
}
