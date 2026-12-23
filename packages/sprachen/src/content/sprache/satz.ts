/**
 * Kärtchen einer Reihenfolge (R) zu einem Satz zusammensetzen (Lösungs- und Antworttexte; auch für Erklärungen der Kapitel):
 * kein Leerzeichen nach einem Apostroph wie n’, l’, d’ („l’école“) und keines vor Satzzeichen; im Französischen steht vor ? und !
 * ein geschütztes schmales Leerzeichen.
 */
import type { Sprache } from "./aufgaben";

/** Kärtchenende, das mit dem nächsten Wort zusammengeschrieben wird (nicht: „dogs’“, „Hans’“) */
const ELISION = /(?<![\p{L}\p{M}])(?:l|d|j|n|m|t|s|c|qu|lorsqu|puisqu|jusqu)['’]$/iu;
const SATZZEICHEN = /^[.,;:!?…]/u;

export function satzText(teile: readonly string[], sprache?: Sprache): string {
  return teile.reduce((satz, teil, i) => {
    if (i === 0) return teil;
    const davor = satz.replace(/\*\*/g, "");
    const jetzt = teil.replace(/\*\*/g, "");
    if (ELISION.test(davor) || /[¿¡]$/.test(davor)) return satz + teil;
    if (SATZZEICHEN.test(jetzt)) return satz + (sprache === "fr" && /^[?!]/.test(jetzt) ? "\u202F" : "") + teil;
    return `${satz} ${teil}`;
  }, "");
}
