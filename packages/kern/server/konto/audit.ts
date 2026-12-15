// Prüfspur des Kontos: nur Ereignisse (Zusammenführen, Trennen, Sperren, geänderte Kennung), nie ein Eintrag je Anmeldung.
// Nur person_id (wird beim Löschen der Person NULL), der Fachname und eine Zahl: keine Fach-user_id, keine Namen, keine Schlüsselwerte.
// Frist 180 Tage (Aufräumlauf, Plan 5.1, kommt mit dem Aufräumen der Konto-Sitzungen).

import { schreibe, type KontoRoh } from "./db.ts";

export const AUDIT_ARTEN = [
  "kennung-geaendert",
  "zuordnung-ersetzt",
  "zusammengefuehrt",
  "getrennt",
  "gesperrt",
  "entsperrt",
  /** Zusammenführen über Rollen hinweg mit zweiter Bestätigung (2.5, 2.6): ein eigener Eintrag zusätzlich zu „zusammengefuehrt“ */
  "zusammengefuehrt-rollenausnahme",
  /** Manuelle Verknüpfung durch Plattform-Admins (Paket 13): Zahl der Konto-Personen, die dabei erst entstanden sind (Fach-Personen ohne Konto-Person, etwa Code-Kinder), zusätzlich zu „zusammengefuehrt“ */
  "manuell-verknuepft",
  /** Aufräumlauf oder konten-bereinigen: Zahl der entfernten Zuordnungen */
  "bereinigt",
  /** Zusammenführen: Zahl der Einzelkind-Rechte, die auf die Zielperson übergingen (2.9, Bestätigung der Plattform-Admins) */
  "einzelkind-rechte-umgehaengt",
  /** Löschen einer Fach-Person (Löschkette in deleteStudent): nur Fach und Zahl, die Person selbst fällt meist mit weg */
  "fach-person-geloescht",
  /** Einzelbetrieb (weniger als zwei Plattform-Admins in KONTO_ADMIN_UUIDS): die Zweitbestätigung entfiel, die Operation lief mit einer Person (2.5) */
  "zweitbestaetigung-entfallen",
  /** Zweifelsfall abgelehnt: Paar kommt auf die Sperrliste (nur Fachname) */
  "vorschlag-abgelehnt",
  /** Auskunft und Löschen über alle Fächer (Betreiberwerkzeug): Person und alle ihre Fach-Personen gelöscht, Zahl der Fach-Personen */
  "person-geloescht",
  /** konten-import hat Entscheidungen zurückgespielt (Zahl der wiedergefundenen Personen): ersetzt Zeilen des letzten Migrationslaufs, sein Nachweis darf danach abweichen */
  "konten-import",
  /** Klassenleitung (Plan 8.1): Person ist die Lehrkraft, bzw. bei Einzelkind-Rechten die Lehrkraft des Rechts; keine Namen, keine Klasse */
  "klassenlehrkraft-bestaetigt",
  /** bestätigt durch eine bereits bestätigte Klassenlehrkraft derselben Klasse (KLASSENLEHRKRAFT_BESTAETIGUNG=zweite-lehrkraft, nur Kette) */
  "klassenlehrkraft-kette",
  "klassenlehrkraft-eingetragen",
  "klassenlehrkraft-abgelehnt",
  "klassenlehrkraft-beendet",
  "klassenlehrkraft-widerrufen",
  "einzelkind-recht-bestaetigt",
  "einzelkind-recht-abgelehnt",
  "einzelkind-recht-beendet",
  /** Recht ansicht-admin oder schulzahlen (konto__recht): vergeben und widerrufen, die Person ist die Berechtigte */
  "recht-vergeben",
  "recht-widerrufen",
  /** Anmeldecode der Konto-Person ausgestellt (Paket 15): Person ist das Kind, Fach das ausstellende Fach, keine Lehrkraft */
  "code-ausgestellt",
  /** alle Codes einer Person zurückgezogen (Plattform-Admins): Zahl der Codes */
  "codes-zurueckgezogen",
  /** Rolle in einem Fach vergeben oder entzogen (Paket 17.2, Verwaltung an der Wurzel): Person ist die Berechtigte, Fach und Rolle, keine Namen */
  "rolle-vergeben",
  "rolle-entzogen",
  /** Schuleinstellung für alle Fächer oder eine Abweichung je Fach geändert (Paket 17.3): Person hat geändert, Fach (leer: alle Fächer), der Schlüssel
   *  steht in der Spalte rolle (schulname, ferien, mitteilungen-standard, email-standard), nie der Wert */
  "schuleinstellung-geaendert",
] as const;
export type AuditArt = (typeof AUDIT_ARTEN)[number];

export function kontoAudit(roh: KontoRoh, art: AuditArt, person: string | null, opt: { fach?: string; zahl?: number; zeit?: string; rolle?: string } = {}) {
  if (opt.rolle !== undefined) {
    // Spalte rolle (nachgetragen, schema.ts): nur die Einträge zu Rollen je Fach (Rolle) und zu Schuleinstellungen (Schlüssel) tragen sie
    schreibe(roh, "INSERT INTO konto__audit (zeit, art, person_id, fach, zahl, rolle) VALUES (?, ?, ?, ?, ?, ?)", opt.zeit ?? new Date().toISOString(), art, person, opt.fach ?? null, opt.zahl ?? null, opt.rolle);
    return;
  }
  schreibe(roh, "INSERT INTO konto__audit (zeit, art, person_id, fach, zahl) VALUES (?, ?, ?, ?, ?)", opt.zeit ?? new Date().toISOString(), art, person, opt.fach ?? null, opt.zahl ?? null);
}
