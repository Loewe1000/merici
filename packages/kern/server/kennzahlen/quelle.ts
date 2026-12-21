// Quelle der Kennzahlen je Fach (Paket 10b). Zwei Teile:
// 1. Die Fassade: jede App liefert in `apps/<app>/server/kennzahlen-quelle.ts` in gleicher Form `kindRoh` (Rohwerte je Kind aus ihrer
//    lernstand.ts, mit den Regeln der App; der Kern rechnet Schwellen nie neu, er bildet nur auf den Vertrag ab).
// 2. Die Registry der fachlichen Zusätze (Kurse in Physik und Informatik, Spiele in Mathe und Musik): jede App trägt sie in
//    `kennzahlen.app.ts` ein, wie die Aktivitäten-Registry (activity-registry.ts). Der Kern kennt keine Tabellennamen davon.
import type {
  KennzahlenHausaufgaben, KennzahlenKapitel, KennzahlenKurse, KennzahlenSpiele,
} from "../../src/shared/kennzahlen.ts";

/** Zeitraum für die Fassade (wie LsRange der Apps, ohne den Voreinstellungsnamen) */
export interface QuelleZeitraum { from: string; to: string }

/** Rohwerte eines Kindes in einem Fach, wie sie die Fassade der App aus ihrer lernstand.ts liefert */
export interface KindRoh {
  runden: number;
  aufgabenZugewiesen: number;
  aufgabenFrei: number;
  ohneHilfe: number;
  richtig: number;
  /** Übungstage (Kalendertag mit mindestens einer Runde), aufsteigend */
  tage: string[];
  /** Hausaufgaben-Einheiten im Zeitraum */
  zugewieseneEinheiten: number;
  themen: { geuebt: number; sicher: number; hilfe: number; offen: number };
  kapitel: KennzahlenKapitel[];
  staerken: string[];
  luecken: string[];
  hausaufgaben: KennzahlenHausaufgaben;
  /** Hausaufgaben mit Termin in den letzten 4 Wochen (28 Tage): erledigt oder versäumt, ohne laufende; davon versäumt */
  hausaufgaben4Wochen: { faellig: number; versaeumt: number };
  /** Aufgaben je Woche (Montag → Zahl) */
  wocheAufgaben: Record<string, number>;
  wochenziel: { ziel: number; erreicht: number; serie: number };
  anmeldung: { nieAngemeldet: boolean; letzteAnmeldung: string | null };
  lob: { gesendet: number };
}

/** Form der Fassade `apps/<app>/server/kennzahlen-quelle.ts` (in allen vier Apps gleich; `tsc` in allen vier Apps prüft sie) */
export interface KennzahlenFassade {
  /** Rohwerte eines Kindes; `ctx` ist ein Kontext der App (classCtx, kidCtx oder listCtx), `kidId` ein Kind darin */
  kindRoh(ctx: unknown, kidId: string, range: QuelleZeitraum): KindRoh;
}

// ---------------------------------------------------------------------------
// Registry der fachlichen Zusätze

/** Zusätze eines Kindes, die nur manche Fächer kennen */
export interface KennzahlenZusatz {
  kurse?: KennzahlenKurse;
  spiele?: KennzahlenSpiele;
  /** gelöste Kurs-Level im Zeitraum (gehen nie in die Aufgabensumme) */
  kursLevel?: number;
}

export interface KennzahlenQuelle {
  id: string;
  /** Zusätze für die Kinder (users.id) im Zeitraum; Kinder ohne Zusatz fehlen im Ergebnis. Nur lesend */
  zusatz(db: unknown, kidIds: readonly string[], range: QuelleZeitraum, now: Date): Map<string, KennzahlenZusatz>;
}

const registry: KennzahlenQuelle[] = [];

export function registerKennzahlenQuelle(quelle: KennzahlenQuelle): void {
  const at = registry.findIndex((q) => q.id === quelle.id);
  if (at >= 0) registry[at] = quelle; else registry.push(quelle);
}

export const kennzahlenQuellen = (): readonly KennzahlenQuelle[] => registry;

/** Zusätze aller angemeldeten Quellen, je Kind zusammengeführt */
export function kennzahlenZusaetze(db: unknown, kidIds: readonly string[], range: QuelleZeitraum, now: Date): Map<string, KennzahlenZusatz> {
  const out = new Map<string, KennzahlenZusatz>();
  for (const quelle of registry) {
    for (const [id, zusatz] of quelle.zusatz(db, kidIds, range, now)) out.set(id, { ...out.get(id), ...zusatz });
  }
  return out;
}
