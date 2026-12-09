// Noten in den Spielen: reine Hilfen über dem Notensystem aus @schule/noten (das Paket bleibt unverändert).
// - Das Notensystem steht immer auf einer hellen „Notenpapier“-Karte vor der Szene (CSS: .musik-notenpapier), die Tinte ist dunkel.
// - NotenArt kennt normal, geist, richtig, falsch, loesung. „Gelb mit Ring“ und ähnliche Marken entstehen über `children` des
//   Notensystems (Geometrie g.yVon) und die CSS-Variablen --noten-tinte, --noten-falsch, --noten-richtig.
// - Köpfe sind ganze Noten ohne Hals: Die Spiele üben Tonhöhe, nicht Dauer (Rhythmus-Spiele zeichnen eigene Waggons).
import { geometrie, type Geometrie, type NotenKopf } from "@schule/noten/src/Notensystem";
import { positionVon, type Schluessel, type Ton } from "@schule/noten/src/tonhoehe";
import { vzSpalten } from "@schule/noten/src/vorzeichnung";

export { lageText } from "@schule/noten/src/tonhoehe";

/** Linienabstand der Spielfläche in Pixeln (Notenköpfe bleiben auch am Tablet gut zu treffen und zu lesen) */
export const SPIEL_ABSTAND = 14;
/** Breite des Notensystems in Linienabständen: Karten-Spiele (Standard) und Notenfang (Flug von rechts nach links) */
export const BREITE_KARTE = 14;
export const BREITE_NOTENFANG = 22;
/** Darstellbarer Bereich der Spiele in Positionen (−4: zweite Hilfslinie unten, 12: zweite Hilfslinie oben) */
export const SPIEL_MIN_POS = -4;
export const SPIEL_MAX_POS = 12;
/** Breite eines Notenkopfes in Linienabständen (Bravura, ganze Note) */
export const KOPF_BREITE = 1.688;

/**
 * Geometrie für ein Spiel. Beide Schlüssel bekommen denselben Positionsbereich, so ist die Gesamthöhe gleich: Wechselt ein Spiel
 * vom Violin- in den Bassschlüssel, springt nichts auf der Seite.
 */
export function spielGeometrie(schluessel: Schluessel, breiteInAbstaenden: number = BREITE_KARTE, abstand: number = SPIEL_ABSTAND): Geometrie {
  return geometrie({ abstand, schluessel, minPos: SPIEL_MIN_POS, maxPos: SPIEL_MAX_POS, breiteInAbstaenden });
}

/**
 * Seitlicher Versatz (in Linienabständen) zweier Köpfe, die gleichzeitig erklingen: Bei einer Prime oder Sekunde stehen die
 * Köpfe nebeneinander, der obere (bei Prime der zweite) rechts. Alle anderen Abstände: kein Versatz.
 */
export function kopfVersatz(pos1: number, pos2: number): [number, number] {
  const abstand = Math.abs(pos1 - pos2);
  if (abstand > 1) return [0, 0];
  if (abstand === 0) return [0, KOPF_BREITE];
  return pos1 > pos2 ? [KOPF_BREITE, 0] : [0, KOPF_BREITE];
}

// --- Akkorde mit mehreren Vorzeichen -----------------------------------------------------------------------------------------
// Das Notensystem setzt jedes Vorzeichen in eine Spalte links der Köpfe (NotenKopf.vzSpalte). Die Spalten vergibt vzSpalten aus
// @schule/noten (Vorzeichen, die weniger als eine Septime auseinanderliegen, bekommen eigene Spalten). Hier stehen die Maße, damit
// ein Test nachrechnen kann, dass sich bei keinem Akkord zwei Vorzeichen überdecken.
/** Abstand der ersten Vorzeichenspalte von der Kopfmitte und Spaltenabstand (wie Kopf() im Notensystem), Breite eines Vorzeichens */
export const VZ_ERSTE_SPALTE = KOPF_BREITE / 2 + 1.3;
export const VZ_SPALTENABSTAND = 1.1;
export const VZ_BREITE = 1.0;
/** Rechte Kante des Schlüssels im Notensystem (Linienabstände vom linken Rand) */
export const SCHLUESSEL_ENDE = 3.4;

export interface VzBox {
  /** Spalte, 0 = nächste am Kopf */
  spalte: number;
  /** Linke und rechte Kante in Linienabständen relativ zur Kopfmitte */
  x0: number;
  x1: number;
  /** Untere und obere Kante in Notenpositionen (eine Position = ein halber Linienabstand) */
  y0: number;
  y1: number;
}

/** Köpfe eines Akkords (Töne von unten nach oben) mit gestaffelten Vorzeichen, bereit für das Notensystem */
export function kartenNoten(toene: readonly Ton[], schluessel: Schluessel, art: NotenKopf["art"] = "normal"): NotenKopf[] {
  const spalten = vzSpalten(toene, schluessel);
  return toene.map((ton, i) => ({ ton, art, vzSpalte: spalten[i] }));
}

/**
 * Umriss jedes Vorzeichens eines Akkords. Höhe nach den Maßen von Bravura: Kreuz etwa 2,8 Linienabstände hoch (um die Notenposition
 * zentriert), b etwa 2,5 (0,7 darunter, 1,8 darüber).
 */
export function vzBoxen(toene: readonly Ton[], schluessel: Schluessel): VzBox[] {
  const spalten = vzSpalten(toene, schluessel);
  return toene.flatMap((ton, i) => {
    if (ton.vz === 0) return [];
    const pos = positionVon(ton, schluessel);
    const [unten, oben] = ton.vz === 1 ? [-1.4, 1.4] : [-0.72, 1.76];
    const x0 = -(VZ_ERSTE_SPALTE + spalten[i] * VZ_SPALTENABSTAND);
    return [{ spalte: spalten[i], x0, x1: x0 + VZ_BREITE, y0: pos + unten * 2, y1: pos + oben * 2 }];
  });
}

/** Überlappen sich zwei Umrisse (Berührung zählt nicht)? */
export const boxenUeberlappen = (a: VzBox, b: VzBox): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
