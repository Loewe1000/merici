/**
 * BI4, zweite Gruppe (P2): Rückmeldungen für bi4-zahlenbereich (B), bi4-liste-fehler (F) und bi4-plus-eins (E).
 * bi4-passt-nicht (S) braucht keine Hilfe, jede falsche Option trägt ihren Hinweis selbst. Ob eine Antwort richtig ist,
 * entscheidet allein pruefen.ts; hier werden nur Fehlercode und Hinweis einer falschen Antwort genauer.
 */
import type { AufgabeB, AufgabeE, AufgabeF, Pruefung } from "./aufgaben";

const falsch = (fehlercode: string, hinweis: string): Pruefung => ({ richtig: false, fehlercode, hinweis });

/** bi4-zahlenbereich: Lücken 1 bis 4 sind „0“, größte Zahl, Anzahl der Zahlen, „eins kleiner“ */
export function bereichBHinweis(a: AufgabeB, antworten: readonly string[], basis: Pruefung): Pruefung {
  if (a.id !== "bi4-zahlenbereich" || basis.richtig || basis.fehlercode === "unvollstaendig") return basis;
  const [, groesste, anzahl] = a.loesung;
  if (antworten[0] === "1")
    return falsch("bei-eins-angefangen", "Lücke 1: Wenn alle Schalter aus sind, zeigt die Kette trotzdem eine Zahl.");
  if (antworten[1] === anzahl)
    return falsch("groesste-gleich-anzahl", "Lücke 2: Die Zählung beginnt bei 0. Die größte Zahl ist darum nicht die Anzahl.");
  if (antworten[2] === groesste)
    return falsch("anzahl-gleich-groesste", "Lücke 3: Die 0 zählt mit. Das ist eine Zahl mehr, als die größte Zahl angibt.");
  if (antworten[3] && antworten[3] !== a.loesung[3])
    return falsch("abstand-falsch", "Lücke 4: Vergleiche die größte Zahl mit der Anzahl der Zahlen. Welche von beiden ist größer, und um wie viel?");
  return basis;
}

/** bi4-liste-fehler: Wer eine richtige Stelle antippt, erfährt, dass sie passt (ohne die Fehlstelle zu verraten) */
export function listeFHinweis(a: AufgabeF, gewaehlt: number | undefined, basis: Pruefung): Pruefung {
  if (a.id !== "bi4-liste-fehler" || basis.richtig || gewaehlt === undefined || !a.tokens || !a.richtig || !a.oben) return basis;
  const muster = a.tokens[gewaehlt];
  if (muster === undefined || muster !== a.richtig[gewaehlt]) return basis;
  return { ...basis, hinweis: `Das Muster ${muster} zeigt ${parseInt(muster, 2)} und darüber steht ${a.oben[gewaehlt]}. Das passt. Suche weiter.` };
}

/** bi4-plus-eins: Übertrag vergessen, zu früh abgebrochen, zu weit gelaufen, alles an, nichts geändert */
export function plusEinsEHinweis(a: AufgabeE, bits: readonly number[], basis: Pruefung): Pruefung {
  if (a.id !== "bi4-plus-eins" || basis.richtig || !a.start || bits.length !== a.start.length) return basis;
  const n = a.start.length;
  const start = a.start;
  const geaendert = bits.map((b, i) => (b !== start[i] ? i : -1)).filter((i) => i >= 0);
  if (geaendert.length === 0)
    return falsch("nicht-weitergezaehlt", "Die Schalter zeigen noch die alte Zahl. Zähle eins dazu.");
  if (bits.every((b) => b === 1)) return falsch("alles-an", "Nicht alle Lampen brauchen die 1. Nur dort, wo der Übertrag hinläuft, ändert sich etwas.");
  // Geändert ist ein zusammenhängendes Stück ganz rechts? Dann kennt das Kind den Übertrag, nur die Länge stimmt nicht.
  const k = geaendert.length;
  const amEnde = geaendert.every((i, j) => i === n - k + j);
  if (!amEnde) return basis;
  let einsen = 0;
  while (einsen < n && start[n - 1 - einsen] === 1) einsen++;
  const soll = Math.min(einsen + 1, n);
  if (k === 1 && soll > 1)
    return falsch("uebertrag-vergessen", "Rechts steht schon eine 1. 1 plus 1 ist in Binär 10: Schreibe 0 und gib die 1 nach links weiter.");
  if (k < soll)
    return falsch("uebertrag-bricht-ab", "Der Übertrag wandert weiter, solange links eine 1 steht. Erst bei einer 0 hört er auf.");
  if (k > soll)
    return falsch("uebertrag-zu-weit", "Der Übertrag hört bei der ersten 0 auf. Alles weiter links bleibt, wie es ist.");
  return basis;
}
