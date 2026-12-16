// Zugriffszähler der fachübergreifenden Ansichten (Plan 8.4, konto__zugriff): eine Zeile je (Lehrkraft, Art, Gegenstand, Tag) mit einem Zähler,
// keine Inhalte, keine Kinderlisten, keine Namen. Art: „klasse“, „kind“, „schule“, „export“, „druck“ (PDF zum Drucken erstellt, nicht Strg+P),
// „bogen“ (Gesprächsbogen, je Kind eine Zeile), „elternabend“ (Blatt der Klasse für den Elternabend). Gegenstand: „klasse:<gruppen_key>“, „kind:<konto-person>“,
// „kind-fach:<fach>:<users.id>“ (Kind ohne Konto), „schule“. Nur der Koordinator schreibt (ein Teilaufruf eines Fachs nie), Frist 180 Tage
// (Aufräumlauf, bereinigen.ts). Die Zeilen eines Kindes verschwinden mit der Löschkette des Kindes (gegenstand = kind:<person> oder
// kind-fach:<fach>:<users.id>), die der Lehrkraft mit ihrer Person.
// Ausfall des Zählers: Ansichten laufen weiter (fail-open, `protokolliereZugriffOffen`), ein Export, ein Druck und ein Gesprächsbogen nicht (`protokolliereZugriff` wirft).

import { alle, eine, schreibe, type KontoRoh } from "./db.ts";
import { zielPerson } from "./personen.ts";

export const ZUGRIFF_TAGE = 180;
export const ZUGRIFF_ARTEN = ["klasse", "kind", "schule", "export", "druck", "bogen", "elternabend"] as const;
export type ZugriffArt = (typeof ZUGRIFF_ARTEN)[number];

export const gegenstandKind = (personId: string) => `kind:${personId}`;
/** Kind ohne Konto-Zuordnung: nur in einem Fach bekannt */
export const gegenstandKindFach = (fach: string, userId: string) => `kind-fach:${fach}:${userId}`;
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

/** Gibt es heute schon eine Zeile dieser Art zu diesem Gegenstand? */
export const hatZugriff = (roh: KontoRoh, personId: string, art: ZugriffArt, gegenstand: string, jetztMs: number): boolean =>
  !!eine(roh, "SELECT 1 AS x FROM konto__zugriff WHERE person_id = ? AND art = ? AND gegenstand = ? AND tag = ?", zielPerson(roh, personId), art, gegenstand, tagVon(jetztMs));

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

export interface ZugriffZeile { personId: string; art: ZugriffArt; gegenstand: string; tag: string; zaehler: number }

/**
 * Das Zugriffsprotokoll zum Lesen (nur für Plattform-Admins im Reiter „Konten“, die Route prüft das): neueste Tage zuerst, dann nach Person, Art und
 * Gegenstand. `tage` begrenzt auf die letzten Tage (höchstens die Aufbewahrungsfrist), `gegenstand`, `art` und `personId` filtern genau. Namen löst die Route
 * zum Zeitpunkt der Anfrage auf, hier stehen nur Schlüssel.
 */
export function leseZugriffe(roh: KontoRoh, o: { jetztMs: number; tage?: number; personId?: string; gegenstand?: string; art?: ZugriffArt; limit: number; offset: number }): { zeilen: ZugriffZeile[]; gesamt: number } {
  const tage = Math.max(1, Math.min(ZUGRIFF_TAGE, Math.round(o.tage ?? ZUGRIFF_TAGE)));
  const wo: string[] = ["tag >= ?"];
  const wert: (string | number)[] = [tagVon(o.jetztMs - (tage - 1) * 86_400_000)];
  if (o.personId) { wo.push("person_id = ?"); wert.push(zielPerson(roh, o.personId)); }
  if (o.gegenstand) { wo.push("gegenstand = ?"); wert.push(o.gegenstand); }
  if (o.art) { wo.push("art = ?"); wert.push(o.art); }
  const bedingung = wo.join(" AND ");
  const gesamt = Number(alle<{ n: number }>(roh, `SELECT COUNT(*) AS n FROM konto__zugriff WHERE ${bedingung}`, ...wert)[0]?.n ?? 0);
  const zeilen = alle<{ person_id: string; art: ZugriffArt; gegenstand: string; tag: string; zaehler: number }>(
    roh, `SELECT person_id, art, gegenstand, tag, zaehler FROM konto__zugriff WHERE ${bedingung} ORDER BY tag DESC, person_id, art, gegenstand LIMIT ? OFFSET ?`, ...wert, o.limit, o.offset,
  ).map((z) => ({ personId: z.person_id, art: z.art, gegenstand: z.gegenstand, tag: z.tag, zaehler: z.zaehler }));
  return { zeilen, gesamt };
}
