// „Auf leicht geschafft“ und das Ziel „sicher ab mittel“: Texte und die Zählung als reine Funktionen, für alle Apps gleich.
// „auf leicht geschafft“ ist KEIN fünfter Stand, sondern eine genauere Angabe INNERHALB von „auf dem Weg“ (leicht sicher, mittel
// noch nicht). Die Lernstand-Regeln (sure.ts, server/lernstand-rules.ts) ändert das nicht: gezählt und angezeigt wird nur.
// Die Apps reichen diese Namen aus src/shared/lernstand.ts weiter (export * from "@schule/kern/src/shared/leicht"), die
// Importe der Oberfläche bleiben so wie sie sind.

import { profil } from "./profil";

/** Wörter für „Aufgabe klappte / klappte nicht“ aus dem Profil (Standard: „ohne Lösungsweg“ / „mit Lösungsweg“); nie ein Vergleich mit dem App-Namen */
export const geklapptWorte = (): { ok: string; miss: string; gut: string } => ({ ok: "ohne Lösungsweg", miss: "mit Lösungsweg", gut: "richtige", ...profil.geklappt });

/** Ein Satz für „sicher“ (Legenden, (i), Tabelle, Gesprächsbogen) mit dem Wort der App für „geklappt“; die Apps reichen ihn als SURE_TEXT weiter */
export const sureText = (): string =>
  `Sicher heißt: auf mittel (oder schwer) 8 der letzten 10 Aufgaben ${geklapptWorte().ok}, oder die letzte Runde dort mit mindestens 5 Aufgaben zu mindestens 80 %.`;

/** Satz für „noch schwierig“ mit demselben Wort (die Apps reichen ihn in STATUS_TEXT.hilfe weiter) */
export const hilfeText = (): string =>
  `Noch schwierig: von den letzten 10 Aufgaben (leicht/mittel) weniger als die Hälfte ${geklapptWorte().ok}, ab 5 Aufgaben.`;

/** Wort für den Stand „auf dem Weg“ (muss STATUS_LABEL.weg der Apps entsprechen; ein Test prüft das) */
export const WEG_LABEL = "auf dem Weg";

/** „auf leicht geschafft“ (leicht sicher, mittel noch nicht): genauere Angabe INNERHALB von „auf dem Weg“, kein fünfter Stand */
export const LEICHT_LABEL = "auf leicht geschafft";
/** Erklärung in einem Satz (Tooltip, Glossar, Tour); das Wort „sicher“ gilt erst ab mittel und kommt hier nicht vor */
export const LEICHT_EXPLAIN = "Leicht ist geschafft, mittel (das Ziel) noch nicht. Genauere Angabe zu „auf dem Weg“, kein eigener Stand: Die Übung zählt weiter als „auf dem Weg“.";
export const LEICHT_TEXT = `Davon auf leicht geschafft: ${LEICHT_EXPLAIN}`;
/** Fassung für Kinder (Mein Fortschritt: Tooltip und „Was bedeutet das?“) */
export const LEICHT_KID_TEXT = "Leicht klappt, mittel noch nicht. Das ist noch kein eigener Stand, die Übung zählt als „auf dem Weg“. Üb als Nächstes auf mittel.";

/** Ziel in einem Satz für Kinder, Eltern und Lehrkräfte (Legende, Gesprächsbogen, Stufenwahl); die genaue Regel steht in SURE_TEXT der App */
export const GOAL_TEXT = "Ziel ist mittel: Sicher zählt ab mittel, leicht ist der Einstieg.";
/** Kurzform für enge Stellen (Stufenwahl, Mein Fortschritt) */
export const GOAL_SHORT = "Ziel: mittel";

/**
 * Zählung als Text, immer als „davon“ (eine Quelle für Tabelle, Seite des Kindes, Mein Fortschritt):
 * „davon 2 auf leicht geschafft“; short = „davon 2 leicht geschafft“ (eng); kid = „davon 2 schon auf leicht geschafft“.
 * Leer, wenn nichts zu zeigen ist.
 */
export function leichtDavon(n: number | undefined, opts: { short?: boolean; kid?: boolean } = {}): string {
  if (!n || n <= 0) return "";
  return `davon ${n} ${opts.short ? "leicht geschafft" : opts.kid ? "schon " + LEICHT_LABEL : LEICHT_LABEL}`;
}

/**
 * „3 auf dem Weg, davon 2 auf leicht geschafft“ (ohne Zusatz, wenn leicht fehlt oder 0);
 * inList = mitten in einer Aufzählung: „3 auf dem Weg (davon 2 auf leicht geschafft), 1 noch schwierig“ (die Klammer bindet das „davon“ an „auf dem Weg“)
 */
export function wegWords(c: { weg: number; leicht?: number }, opts: { short?: boolean; kid?: boolean; inList?: boolean } = {}): string {
  const davon = leichtDavon(c.leicht, opts);
  return `${c.weg} ${WEG_LABEL}${davon ? (opts.inList ? ` (${davon})` : ", " + davon) : ""}`;
}

/** Was die Zustandsfunktionen von einer Übung brauchen: Stand und je Stufe, ob sie dort sicher ist (Trio der Apps) */
export interface ZustandBlock {
  status: string;
  trio: Partial<Record<1 | 2 | 3, { sure: boolean } | undefined>>;
}

/**
 * Zustand einer Übung für Anzeige und Druck: der Stand (sicher, auf dem Weg, noch schwierig, nicht geübt), bei „auf dem Weg“ genauer:
 * „leicht“ = auf leicht geschafft (leicht sicher, mittel noch nicht), sonst „geuebt“. Nur Anzeige, die Lernstand-Regeln bleiben.
 * Eine Quelle für Gesprächsbogen, Zählung je Kapitel/Kind (leichtCount), CSV und MCP. „noch schwierig“ geht vor „leicht“;
 * bei Übungen ohne mittel (leicht, schwer) heißt „leicht“ ebenfalls: Ziel (schwer) noch nicht erreicht.
 */
export type BlockZustand = "sicher" | "leicht" | "geuebt" | "schwierig" | "offen";
export function blockZustand(b: ZustandBlock): BlockZustand {
  if (b.status === "sicher") return "sicher";
  if (b.status === "offen") return "offen";
  if (b.status === "hilfe") return "schwierig";
  return b.trio[1]?.sure ? "leicht" : "geuebt";
}

/** Zahl „davon auf leicht geschafft“ in einer Menge von Übungen (Teilmenge von „auf dem Weg“) */
export const leichtCount = (blocks: readonly ZustandBlock[]): number => blocks.filter((b) => blockZustand(b) === "leicht").length;
