// Löschprotokoll für Operationen des Kontos (Trennen, Zusammenführen, Sperren, Entsperren, Löschen): derselbe Weg im Betreiberwerkzeug
// (merge/konten-betrieb.ts) und in den Verwaltungsrouten (konto/admin-routes.ts). Der Eintrag entsteht in der Transaktion der Operation
// vor dem COMMIT; wirft das Schreiben, gilt nichts (fail-closed): Lieber keine Sperre und kein Löschen als eines, das eine Wiederherstellung
// der Datenbank unbemerkt zurückbringt (Plan 5.1, Runde 6). Ohne Datenordner (Speicher-Datenbank in Tests, Entwicklung) gibt es keine Datei.

import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { hashesDerFachPerson, protokolliere, protokollSalz, type ProtokollArt } from "./loeschprotokoll.ts";
import type { FachPersonSicht } from "./operationen.ts";

/** Datenordner einer Verbindung (Ordner der Datenbankdatei) oder null bei einer Speicher-Datenbank */
export function datenOrdnerVon(db: DatabaseSync): string | null {
  const datei = typeof db.location === "function" ? db.location() : null;
  return datei ? path.dirname(datei) : null;
}

/** Schreibt einen Eintrag für die Fach-Personen (Griff und Schlüssel als gesalzene Hashes). Ordner null: nichts zu schreiben. */
export function protokolliereFachPersonen(ordner: string | null, art: ProtokollArt, personen: FachPersonSicht[]): void {
  if (!ordner || !personen.length) return;
  const salz = protokollSalz(ordner);
  protokolliere(ordner, art, personen.flatMap((p) => hashesDerFachPerson(salz, p.fach, p.userId, p.schluessel)));
}
