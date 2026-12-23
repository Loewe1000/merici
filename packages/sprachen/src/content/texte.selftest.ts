// Textregeln des Selbsttests für Rückmeldungen und Kindertexte (selftest.ts nutzt sie; Tests: server/tests/texte-selftest.test.ts).
//   · saetze: Zahl der Sätze eines Hinweises. Hinweise nach Fehlern haben höchstens zwei Sätze.
//   · interneWoerter: Fachwörter aus dem Code („Reiz“, „Wandelwort“, …), die in keinem Kindertext stehen dürfen.

/** Höchstzahl der Sätze in einem Hinweis zu einer falschen Antwort */
export const HINWEIS_SAETZE_MAX = 2;

/** Abkürzungen aus mehreren Teilen („z. B.“) und einzelne Abkürzungen („bzw.“): ihr Punkt beendet keinen Satz */
const ABK_MEHRTEILIG = /\b(?:z\.\s?B|d\.\s?h|u\.\s?a|o\.\s?Ä|u\.\s?U|s\.\s?o|s\.\s?u)\./gu;
const ABK_EINZELN = /(?<![\p{L}\p{N}])(?:bzw|usw|etc|ca|Nr|vgl|evtl|ggf|bspw|inkl|max|min)\./gu;
/** Ordnungszahlen („1. Person“, „2. Kärtchen“): Zahl mit Punkt mitten im Text */
const ORDNUNGSZAHL = /(?<![\p{L}\p{N}])\d+\.(?=\s)/gu;

/**
 * Zahl der Sätze. Satzende ist „.“, „?“ oder „!“ (auch vor schließendem Anführungszeichen oder Klammer), gefolgt von Leerzeichen
 * und einem Großbuchstaben (auch nach öffnendem Anführungszeichen) oder vom Textende. Abkürzungen („z. B.“, „bzw.“) und
 * Ordnungszahlen („1. Linie“) zählen nicht. Ein Text ohne Satzzeichen am Ende zählt als ein Satz.
 */
export function saetze(text: string): number {
  const t = text
    .trim()
    .replace(ABK_MEHRTEILIG, (m) => m.replace(/\./g, "·"))
    .replace(ABK_EINZELN, (m) => m.replace(/\./g, "·"))
    .replace(ORDNUNGSZAHL, (m) => m.replace(/\./g, "·"));
  if (!t) return 0;
  const enden = t.match(/[.?!]+[“”"’)]*(?=\s+[„“"‚(]?\p{Lu}|\s*$)/gu) ?? [];
  // letzter Satz ohne Satzzeichen am Ende zählt mit
  return enden.length + (/[.?!][“”"’)]*\s*$/u.test(t) ? 0 : 1);
}

/** Interne Wörter aus dem Code, die Kinder nicht lesen sollen (Wortanfang, ohne Rücksicht auf Groß- und Kleinschreibung) */
export const INTERNE_WOERTER = ["Reiz", "Wandelwort", "Wandelangabe", "Ablenker", "Seed"] as const;
const INTERN = new RegExp(`(?<![\\p{L}\\p{N}])(${INTERNE_WOERTER.join("|")})`, "giu");

/** Interne Wörter im Text (in der Schreibung des Textes) */
export function interneWoerter(text: string): string[] {
  return [...text.matchAll(INTERN)].map((m) => m[1]);
}
