// Zugriffszähler der fachübergreifenden Ansichten (Plan 8.4, konto__zugriff): eine Zeile je (Lehrkraft, Art, Gegenstand, Tag) mit einem Zähler,
// keine Inhalte, keine Kinderlisten, keine Namen. Art: „klasse“, „kind“, „schule“, „export“. Gegenstand: „klasse:<gruppen_key>“, „kind:<konto-person>“,
// „schule“. Nur der Koordinator schreibt (ein Teilaufruf eines Fachs nie), Frist 180 Tage (Aufräumlauf, bereinigen.ts). Die Zeilen eines Kindes
// verschwinden mit der Löschkette des Kindes (gegenstand = kind:<person>), die der Lehrkraft mit ihrer Person.
// Ausfall des Zählers: Ansichten laufen weiter (fail-open, `protokolliereZugriffOffen`), ein Export nicht (`protokolliereZugriff` wirft).

import { schreibe, type KontoRoh } from "./db.ts";
import { zielPerson } from "./personen.ts";

export const ZUGRIFF_TAGE = 180;
export type ZugriffArt = "klasse" | "kind" | "schule" | "export";

export const gegenstandKind = (personId: string) => `kind:${personId}`;
export const gegenstandKlasse = (gruppenKey: string) => `klasse:${gruppenKey}`;

const tagVon = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Zählt einen Zugriff (Upsert); wirft bei Fehlern der Datenbank */
export function protokolliereZugriff(roh: KontoRoh, personId: string, art: ZugriffArt, gegenstand: string, jetztMs: number): void {
  schreibe(
    roh,
    `INSERT INTO konto__zugriff (person_id, art, gegenstand, tag, zaehler) VALUES (?, ?, ?, ?, 1)
       ON CONFLICT(person_id, art, gegenstand, tag) DO UPDATE SET zaehler = zaehler + 1`,
    zielPerson(roh, personId), art, gegenstand, tagVon(jetztMs),
  );
}

/** Wie protokolliereZugriff, schluckt aber einen Fehler (die Ansicht läuft weiter) und meldet ihn in der Rückgabe: false = nicht gezählt */
export function protokolliereZugriffOffen(roh: KontoRoh, personId: string, art: ZugriffArt, gegenstand: string, jetztMs: number): boolean {
  try {
    protokolliereZugriff(roh, personId, art, gegenstand, jetztMs);
    return true;
  } catch (fehler) {
    console.error(`[konto] Zugriffszähler nicht geschrieben (die Ansicht läuft weiter): ${(fehler as Error).message}`);
    return false;
  }
}

/** Löscht Zähler, die älter als 180 Tage sind. Liefert die Zahl der gelöschten Zeilen. */
export function bereinigeZugriffe(roh: KontoRoh, jetztMs: number): number {
  return Number(schreibe(roh, "DELETE FROM konto__zugriff WHERE tag < ?", tagVon(jetztMs - ZUGRIFF_TAGE * 86_400_000)).changes);
}
