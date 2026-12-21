// Arten der Einträge im Protokoll des Kontos (Audit), gemeinsam für Server (server/konto/audit.ts schreibt sie) und Oberfläche (Klartext je Art in
// ui/aenderungen-text.ts, per Typ für jede angezeigte Art erzwungen). Eine neue Art braucht also ihren Text oder gehört in AUDIT_UNTERRICHT.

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
  /** Recht ansicht-admin oder schulzahlen (recht.ts): vergeben und widerrufen, die Person ist die Berechtigte */
  "recht-vergeben",
  "recht-widerrufen",
  /** Anmeldecode der Konto-Person ausgestellt (Paket 15): Person ist das Kind, Fach das ausstellende Fach, keine Lehrkraft (auch nicht als handelnde
   *  Person). Steht nicht in der Anzeige, siehe AUDIT_UNTERRICHT */
  "code-ausgestellt",
  /** alle Codes einer Person zurückgezogen (Plattform-Admins): Zahl der Codes */
  "codes-zurueckgezogen",
  /** Rolle in einem Fach vergeben oder entzogen (Paket 17.2, Verwaltung an der Wurzel): Person ist die Berechtigte, Fach und Rolle, keine Namen */
  "rolle-vergeben",
  "rolle-entzogen",
  /** Schuleinstellung für alle Fächer oder eine Abweichung je Fach geändert (Paket 17.3): Person hat geändert, Fach (leer: alle Fächer), der Schlüssel
   *  steht in der Spalte rolle (schulname, ferien, mitteilungen-standard, email-standard), nie der Wert */
  "schuleinstellung-geaendert",
  /** Admin teilt oder übergibt eine fremde Klasse in einem Fach (server/class-sharing.ts): Person ist die betroffene Lehrkraft (bei „abgenommen“ die
   *  bisher betreuende), der Name der Klasse steht in der Spalte rolle. Was die betreuende Lehrkraft selbst tut, steht nicht hier */
  "klasse-uebergeben",
  "klasse-abgenommen",
  "klasse-geteilt",
  "klasse-teilen-beendet",
] as const;
export type AuditArt = (typeof AUDIT_ARTEN)[number];

/** Vorgänge aus dem Unterricht der Lehrkräfte: gespeichert (ohne handelnde Person), aber nie im Änderungsprotokoll gezeigt, auch nicht im Filter und
 *  nicht in der Zahl der Treffer (Plan 18.6: nur Vorgänge der Verwaltung) */
export const AUDIT_UNTERRICHT = ["code-ausgestellt"] as const satisfies readonly AuditArt[];
/** Arten, die das Änderungsprotokoll zeigt */
export type AenderungsArt = Exclude<AuditArt, (typeof AUDIT_UNTERRICHT)[number]>;
export const AENDERUNGS_ARTEN: readonly AenderungsArt[] = AUDIT_ARTEN.filter((a): a is AenderungsArt => !(AUDIT_UNTERRICHT as readonly string[]).includes(a));
