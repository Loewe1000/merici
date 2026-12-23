// Die EINE Regel, wem ein Fach aus FAECHER_NUR_ADMIN genannt wird: nur Plattform-Admins. Die Sperre selbst sitzt im Verteiler
// (apps/merici-alle/nur-admin.mjs). Hier geht es um die Übersichten über mehrere Fächer: Die Fächer fragen einander direkt, am Verteiler vorbei.
// Die Variable setzt der Verteiler aufgelöst in jede Worker-Umgebung; ohne ihn (Einzelstart, Entwicklung) ist nichts gesperrt.
// faecherListe (schalter.ts) bleibt vollständig: Konto-Schema, Löschkette und interne Aufrufe brauchen alle Fächer. Gefiltert wird nur, was
// jemand zu sehen bekommt. Ohne Laufzeit-Import von @app.

import type { DatabaseSync } from "node:sqlite";
import { alle, eine, kontoRoh, type KontoRoh } from "./db.ts";
import { zielPerson } from "./personen.ts";
import { faecherListe, plattformAdminUuids } from "./schalter.ts";

type Umgebung = Record<string, string | undefined>;
export type FachFilter = (fach: string) => boolean;

/** Die gesperrten Fächer (leer: keine) */
export function nurAdminListe(env: Umgebung = process.env): string[] {
  return (env.FAECHER_NUR_ADMIN ?? "").split(",").map((f) => f.trim().toLowerCase()).filter(Boolean);
}

/** `true` für jedes Fach, das genannt werden darf. `plattformAdmin`: Hat der Aufrufer das schon geprüft? */
export function fachFilter(plattformAdmin: boolean, env: Umgebung = process.env): FachFilter {
  const gesperrt = new Set(plattformAdmin ? [] : nurAdminListe(env));
  return (fach) => !gesperrt.has(fach);
}

/** uuid in der Betreiberliste, Lehrkraft und nicht gesperrt. Nur zum Nennen von Fächern: Den Zugang prüft allein der Verteiler. */
function istPlattformAdmin(roh: KontoRoh, personId: string, env: Umgebung): boolean {
  const liste = new Set(plattformAdminUuids(env));
  if (!liste.size) return false;
  const person = zielPerson(roh, personId);
  if (eine<{ state: string }>(roh, "SELECT state FROM konto__person WHERE id = ?", person)?.state === "gesperrt") return false;
  if (!eine(roh, "SELECT 1 AS x FROM konto__zuordnung WHERE person_id = ? AND rolle = 'teacher'", person)) return false;
  return alle<{ iserv_uuid: string | null }>(roh, "SELECT iserv_uuid FROM konto__identitaet WHERE person_id = ?", person)
    .some((i) => liste.has((i.iserv_uuid ?? "").trim().toLowerCase()));
}

/** Filter für eine Konto-Person (null: niemand bekannt, also kein Admin). Ohne gesperrte Fächer ohne Abfrage. */
export function fachFilterDerPerson(roh: KontoRoh, personId: string | null | undefined, env: Umgebung = process.env): FachFilter {
  if (!nurAdminListe(env).length) return () => true;
  return fachFilter(!!personId && istPlattformAdmin(roh, personId, env), env);
}

/** Dasselbe für Aufrufer außerhalb von konto/, die nur die Fach-Verbindung haben */
export function fachFilterAusFachDb(db: DatabaseSync, personId: string, env: Umgebung = process.env): FachFilter {
  const roh = kontoRoh(db);
  return roh ? fachFilterDerPerson(roh, personId, env) : fachFilter(false, env);
}

/**
 * Das Fach, das für alle zählt (Drosselung, Referenzkalender): das erste aus FAECHER, das nicht gesperrt ist. Koordinator und Zähler-Route
 * müssen dasselbe wählen.
 */
export function zaehlerFach(env: Umgebung = process.env): string | undefined {
  const liste = faecherListe(env);
  return liste.find(fachFilter(false, env)) ?? liste[0];
}
