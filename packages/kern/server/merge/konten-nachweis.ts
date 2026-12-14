// Nachweise der Migration (Plan einheitliche Anmeldung, 4.6, Paket 5a): Zahlen und ein SHA-256 über die sortierten Tripel
// (fach, user_id, person_id) der Zuordnungen, die ein Lauf von konten-verknuepfen angelegt hat. Dieselbe Rechnung dient dem zweiten
// Durchgang direkt nach dem Schreiben (konten-verknuepfen) und der Wiederholung durch konten-pruefen: Sie liest nur konto__zuordnung
// und konto__verknuepfung_vorschlag, nie die Fach-Tabellen.
//
// Welche Zeilen zu einem Lauf gehören: created_by = 'migration' und created_at = Zeit des Laufs (alle Zeilen eines Laufs tragen genau
// diese Zeit). Zuordnungen, die der Login oder das Werkzeug später anlegen, gehören nicht dazu, auch nicht beim Zählen von „verknüpft“
// (eine Person zählt als verknüpft, wenn der Lauf ihr mindestens zwei Zuordnungen gegeben hat). Der Nachweis bleibt also über den
// normalen Betrieb hinweg nachrechenbar, auch wenn der Login eine Fach-Person später an eine migrierte Person hängt oder die
// Verwaltung einen Zweifelsfall ablehnt. Nur Zusammenführen, Trennen und Löschen ändern ihn (dann weicht er ab, und konten-pruefen sagt es).
// Der Hash gilt nur innerhalb eines Laufs und seiner Wiederholung (person_id ist zufällig).
//
// Ausgaben nur Zahlen und der Hash, nie Namen, Kennungen oder Schlüssel.

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

/** Marke in konto__zuordnung.created_by für Zeilen, die die Migration angelegt hat */
export const MIGRATION_VON = "migration";

export interface FachNachweis {
  /** Zuordnungen dieses Fachs aus dem Lauf */
  zuordnungen: number;
  /** davon an eine Person, der der Lauf mindestens zwei Zuordnungen gegeben hat (spätere Zuordnungen des Logins zählen nicht) */
  verknuepft: number;
  /** Vorschläge aus dem Lauf, an denen das Fach beteiligt ist (alle Stati: Ablehnen oder Bestätigen in der Verwaltung ändert die Zahl nicht) */
  vorschlaege: number;
  tripelHash: string;
}

export interface GesamtNachweis {
  /** verschiedene Personen, die der Lauf angelegt oder mit Zuordnungen versehen hat */
  personen: number;
  /** Personen unter ihnen, denen der Lauf mindestens zwei Zuordnungen gegeben hat */
  verknuepftePersonen: number;
  zuordnungen: number;
  vorschlaege: number;
  tripelHash: string;
}

/** SHA-256 über die sortierten Tripel (fach, user_id, person_id) */
export const hashVon = (tripel: { fach: string; user_id: string; person_id: string }[]): string => {
  const h = crypto.createHash("sha256");
  for (const t of tripel.map((x) => `${x.fach}\u001f${x.user_id}\u001f${x.person_id}`).sort()) h.update(t + "\u001e");
  return h.digest("hex");
};

const zeilen = (db: DatabaseSync, zeit: string, fach?: string) =>
  db
    .prepare(
      // n zählt nur Zuordnungen desselben Laufs: Der Login hängt später Fach-Personen an migrierte Personen, das ändert den Nachweis nicht
      `SELECT z.fach, z.user_id, z.person_id,
              (SELECT count(*) FROM konto__zuordnung y WHERE y.person_id = z.person_id AND y.created_by = ? AND y.created_at = ?) AS n
         FROM konto__zuordnung z WHERE z.created_by = ? AND z.created_at = ? ${fach ? "AND z.fach = ?" : ""} ORDER BY z.fach, z.user_id`,
    )
    .all(MIGRATION_VON, zeit, MIGRATION_VON, zeit, ...(fach ? [fach] : [])) as { fach: string; user_id: string; person_id: string; n: number }[];

const vorschlaegeVon = (db: DatabaseSync, zeit: string, fach?: string): number =>
  Number(
    (db
      .prepare(`SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE created_at = ? AND grund <> 'manuell' ${fach ? "AND (fach_a = ? OR fach_b = ?)" : ""}`)
      .get(...(fach ? [zeit, fach, fach] : [zeit])) as { n: number }).n,
  );

export function nachweisFach(db: DatabaseSync, fach: string, zeit: string): FachNachweis {
  const z = zeilen(db, zeit, fach);
  return { zuordnungen: z.length, verknuepft: z.filter((x) => x.n >= 2).length, vorschlaege: vorschlaegeVon(db, zeit, fach), tripelHash: hashVon(z) };
}

export function nachweisGesamt(db: DatabaseSync, zeit: string): GesamtNachweis {
  const z = zeilen(db, zeit);
  const personen = new Map<string, number>();
  for (const x of z) personen.set(x.person_id, x.n);
  return {
    personen: personen.size,
    verknuepftePersonen: [...personen.values()].filter((n) => n >= 2).length,
    zuordnungen: z.length,
    vorschlaege: vorschlaegeVon(db, zeit),
    tripelHash: hashVon(z),
  };
}
