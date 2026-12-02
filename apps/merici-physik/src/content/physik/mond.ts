// Mondphasen-Lagebild (Format „mond“, Klasse 5): Geometrie, Prüfung der Lücke (gap: "mond"), Leer- und Lösungseingabe, Text.
// Draufsicht: Sonne an der Seite, Erde in der Mitte, der Mond auf einer Bahn mit acht Stellungen. Der Mond ist immer auf der Seite zur Sonne hell.
// Wir sehen von der Erde aus (Nordhalbkugel) die Phase, die zur Stellung gehört: Stellung 0 = Neumond, dann gegen den Uhrzeigersinn
// (von oben auf die Erde gesehen) zunehmend bis Stellung 4 = Vollmond, danach abnehmend. Gerechnet wird nur mit ganzen Stellungen, nie mit Pixeln.
import type { GapInput, GapVerdict, MondGap } from "../types";

type MondInput = Extract<GapInput, { kind: "mond" }>;

/** Namen der acht Phasen, Index = Stellung */
export const MOND_PHASEN = [
  "Neumond", "zunehmende Sichel", "zunehmender Halbmond", "zunehmender Dreiviertelmond",
  "Vollmond", "abnehmender Dreiviertelmond", "abnehmender Halbmond", "abnehmende Sichel",
] as const;
export const MOND_STELLUNGEN = 8;

/** Aussehen der Phase in Worten ohne ihren Namen (für Vorlesehilfe der Bildkarten) */
export const MOND_ANBLICK = [
  "dunkle Scheibe, nichts leuchtet", "dünne Sichel, rechts hell", "rechte Hälfte hell", "mehr als die Hälfte hell, rechts am hellsten",
  "ganze Scheibe hell", "mehr als die Hälfte hell, links am hellsten", "linke Hälfte hell", "dünne Sichel, links hell",
] as const;

export const mondName = (pos: number) => MOND_PHASEN[((pos % 8) + 8) % 8]!;
/** Wörter mit großem Anfang am Satzanfang */
export const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Winkel der Stellung in Grad (mathematisch, gegen den Uhrzeigersinn, 0° = rechts): Neumond liegt auf der Seite der Sonne */
export const mondWinkel = (pos: number, sonne: "links" | "rechts" = "links") => (sonne === "links" ? 180 : 0) + 45 * pos;

/** Stellung, die zu einer Richtung vom Mittelpunkt der Erde passt (dx nach rechts, dy nach unten wie auf dem Bildschirm) */
export function stellungVon(dx: number, dy: number, sonne: "links" | "rechts" = "links"): number {
  const grad = (Math.atan2(-dy, dx) * 180) / Math.PI;
  const rel = (((grad - (sonne === "links" ? 180 : 0)) % 360) + 360) % 360;
  return Math.round(rel / 45) % 8;
}

/** Anteil der beleuchteten Mondscheibe, die wir sehen (0 bis 1) */
export const heller = (pos: number) => (1 - Math.cos((pos * Math.PI) / 4)) / 2;
export const zunehmend = (pos: number) => pos > 0 && pos < 4;
export const abnehmend = (pos: number) => pos > 4;

/** Stellung, die das Ziel der Lücke verlangt */
export function zielStellung(gap: MondGap): number {
  return gap.ziel === "sonnenfinsternis" ? 0 : gap.ziel === "mondfinsternis" ? 4 : (((gap.phase ?? 0) % 8) + 8) % 8;
}

/** Was verlangt die Aufgabe? („Vollmond“, „eine Sonnenfinsternis“) */
export function zielWort(gap: MondGap): string {
  return gap.ziel === "sonnenfinsternis" ? "eine Sonnenfinsternis" : gap.ziel === "mondfinsternis" ? "eine Mondfinsternis" : mondName(zielStellung(gap));
}

/** Pfad der hellen Fläche der Mondscheibe um (0|0) mit Radius r, so wie wir sie von der Erde aus sehen; null bei Neumond */
export function phasenPfad(pos: number, r: number): string | null {
  const p = ((pos % 8) + 8) % 8;
  if (p === 0) return null;
  if (p === 4) return `M0 ${-r} A${r} ${r} 0 1 1 0 ${r} A${r} ${r} 0 1 1 0 ${-r}Z`;
  const w = p < 4 ? p : 8 - p; // 1 bis 3: Abstand zum Neumond
  const rx = Math.abs(Math.cos((w * Math.PI) / 4)) * r;
  // zunehmend leuchtet die rechte Seite; Sichel: Rand der Dunkelheit wölbt sich nach rechts, Dreiviertelmond: nach links
  const rand = w < 2 ? 0 : w > 2 ? 1 : 0;
  const rechts = `M0 ${-r} A${r} ${r} 0 0 1 0 ${r} A${rx} ${r} 0 0 ${rand} 0 ${-r}Z`;
  if (p < 4) return rechts;
  // abnehmend: Spiegelbild (linke Seite hell)
  return `M0 ${-r} A${r} ${r} 0 0 0 0 ${r} A${rx} ${r} 0 0 ${1 - rand} 0 ${-r}Z`;
}

export const mondLeer = (): MondInput => ({ kind: "mond", pos: null });
export const mondSolution = (gap: MondGap): MondInput => ({ kind: "mond", pos: zielStellung(gap) });

/**
 * Rückmeldungen: ein Denkanstoß als Frage, nie Ergebnis, Stelle der Lösung, Bahnrichtung oder Regel (die stehen im Lösungsweg). Der Name der gewählten
 * Phase steht nicht im Satz (er erscheint nach „Prüfen“ im Bild), damit kein Fall (Nominativ/Akkusativ) nötig ist.
 */
export function checkMondGap(gap: MondGap, input: MondInput): GapVerdict {
  const pos = input.pos;
  if (pos === null) return { status: "empty" };
  const ziel = zielStellung(gap);
  if (pos === ziel) return { status: "ok" };
  if (gap.ziel === "sonnenfinsternis" || gap.ziel === "mondfinsternis") {
    const sonne = gap.ziel === "sonnenfinsternis";
    if (pos === (ziel + 4) % 8) {
      return sonne
        ? { status: "error", message: "Hier steht die Erde zwischen Sonne und Mond, das ist eine Mondfinsternis. Wer muss bei einer Sonnenfinsternis den Schatten werfen, und worauf fällt er?", code: "mond.finsternis-vertauscht", tag: "Finsternisse vertauscht" }
        : { status: "error", message: "Hier steht der Mond zwischen Sonne und Erde, das ist eine Sonnenfinsternis. Wessen Schatten muss bei einer Mondfinsternis auf den Mond fallen?", code: "mond.finsternis-vertauscht", tag: "Finsternisse vertauscht" };
    }
    return { status: "error", message: "Hier gibt es keine Finsternis. Stehen Sonne, Erde und Mond hier in einer Reihe?", code: "mond.nicht-in-reihe", tag: "nicht in einer Reihe" };
  }
  if (ziel !== 0 && ziel !== 4 && pos === 8 - ziel) {
    return { status: "error", message: "Die Menge an Licht passt, aber nicht die Seite. Von welcher Seite beleuchtet die Sonne den Mond, und wie schaust du von der Erde darauf?", code: "mond.zu-ab", tag: "zunehmend und abnehmend vertauscht" };
  }
  if (pos === (ziel + 4) % 8) {
    if (ziel === 0 || ziel === 4) {
      return ziel === 4
        ? { status: "error", message: "Hier steht der Mond zwischen Sonne und Erde, das ist Neumond. Wohin zeigt dort die helle Seite des Mondes?", code: "mond.voll-neu", tag: "Voll- und Neumond vertauscht" }
        : { status: "error", message: "Hier steht die Erde zwischen Sonne und Mond, das ist Vollmond. Wohin zeigt dort die helle Seite des Mondes?", code: "mond.voll-neu", tag: "Voll- und Neumond vertauscht" };
    }
    return { status: "error", message: "Auch hier leuchtet die Sonne eine Hälfte des Mondes an. Wohin zeigt diese Hälfte, wenn du von der Erde aus schaust?", code: "mond.gegenueber", tag: "andere Seite" };
  }
  return { status: "error", message: "Wie viel von der hellen Seite des Mondes sieht die Erde hier: ganz, halb oder wenig? Passt das zur gesuchten Phase?", code: "mond.andere-phase", tag: "andere Phase" };
}

const stellText = (pos: number) => `Stellung ${pos + 1} von 8 (${mondName(pos)})`;

/** Text der Aufgabe (Lehrkraft, KI, Protokoll); mark umschließt eine Antwort */
export function mondText(c: { draw?: MondGap; stellung?: number; sonne?: "links" | "rechts"; ansicht?: "beides" | "bahn" | "phase" }, mark: (answer: string) => string): string {
  const sonne = c.draw?.sonne ?? c.sonne ?? "links";
  const basis = `Mondphasen-Bild (Draufsicht, Sonne ${sonne}, Mond auf einer Bahn mit 8 Stellungen, Stellung 1 = zwischen Sonne und Erde)`;
  if (c.draw) {
    return `${basis}: Mond ziehen, bis ${zielWort(c.draw)} eintritt${c.draw.zeigen ? " (Ansicht von der Erde folgt live)" : ""}; ${mark(stellText(zielStellung(c.draw)))}`;
  }
  if (c.stellung === undefined) return basis;
  const pos = ((c.stellung % 8) + 8) % 8;
  if (c.ansicht === "phase") return `Ansicht des Mondes von der Erde aus: ${mondName(pos)}`;
  if (c.ansicht === "bahn") return `${basis}: Mond steht auf Stellung ${pos + 1} von 8`;
  return `${basis}: Mond steht auf Stellung ${pos + 1} von 8, von der Erde aus sieht man ${mondName(pos)}`;
}

/** Eingabetext (Lehrkraft-Auswertung) */
export const mondEingabeText = (input: MondInput) => (input.pos === null ? null : `Mond auf ${stellText(input.pos)}`);
