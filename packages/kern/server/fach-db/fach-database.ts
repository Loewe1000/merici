// Verbindung zur Datenbank eines Fachs. Zwei Betriebsarten:
// - alt (Standard): eine Datei je Fach, Tabellen ohne Präfix. openFachConnection liefert dann genau `new DatabaseSync(file)` wie bisher.
// - Namensraum (eine Datei für alle Fächer, Marke MERICI_ANWENDUNG in PRAGMA application_id): Tabellen heißen `<fach>__<name>`,
//   FachDatabase schreibt jedes SQL des Fachcodes um (praefix.ts). Der Fachcode bleibt unverändert.
// Welche Betriebsart gilt, entscheidet die DATEI (Marke), nicht eine Umgebungsvariable; nur eine neue Datei folgt MERICI_LAYOUT=2.
// In Tests schaltet MERICI_TEST_PRAEFIX=1 den Namensraum auch für Speicher-Datenbanken ein (Zweimodus-Lauf aller Suiten).

import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { MASTER_SICHT, umschreiber, type Umschreiber } from "./praefix.ts";
import { TABELLEN_REGISTER } from "./register.ts";

/** PRAGMA application_id einer Merici-Gesamtdatei ("MER1") */
export const MERICI_ANWENDUNG = 0x4d455231;
/** PRAGMA user_version der Gesamtdatei: Fassung des Dateiaufbaus (nicht des Fachschemas, das steht je Fach in <fach>__meta) */
export const MERICI_LAYOUT_VERSION = 2;

/** Fachschlüssel aus dem alten App-Schlüssel (profil.key) */
const KURZ: Record<string, string> = {
  mericimathe: "mathe", angelektron: "physik", nutrotto: "informatik", mericimusik: "musik",
  mericideutsch: "deutsch", mericienglisch: "englisch", mericifranzoesisch: "franzoesisch", mericispanisch: "spanisch", mericilatein: "latein",
};
export const fachAusAppKey = (key: string): string => KURZ[key] ?? key;
/** Fach dieses Prozesses bzw. Fach-Workers: MERICI_FACH (vom Host gesetzt), sonst aus dem App-Schlüssel */
export const fachSchluessel = (appKey: string): string => process.env.MERICI_FACH || fachAusAppKey(appKey);

/** So lange wartet eine Verbindung beim Öffnen auf eine gesperrte Datei (wie die Fächer danach in server/db.ts) */
const WARTEN_MS = 5000;
/** Vor dem ersten Lesen setzen: Fächer starten gleichzeitig, sonst bricht das Öffnen sofort mit „database is locked“ ab. */
const WARTEN = `PRAGMA busy_timeout = ${WARTEN_MS}`;

export class FachDatabase extends DatabaseSync {
  readonly umschreiber: Umschreiber;
  /** Kurzer Fachschlüssel (mathe, physik …) dieser Verbindung; das gemeinsame Konto (server/konto) trägt ihn in seine Zeilen ein */
  readonly fach: string;
  constructor(file: string, fach: string, options: { readOnly?: boolean } = {}) {
    super(file, options.readOnly ? { readOnly: true } : {});
    this.fach = fach;
    super.exec(WARTEN);
    const praefix = `${fach}__`;
    const vorhanden = (super.prepare("SELECT name FROM main.sqlite_master WHERE substr(tbl_name, 1, ?) = ?").all(praefix.length, praefix) as { name: string }[])
      .map((r) => r.name.slice(praefix.length))
      .filter((n) => !n.startsWith("sqlite_autoindex_"));
    this.umschreiber = umschreiber(fach, [...TABELLEN_REGISTER, ...vorhanden]);
    const u = this.umschreiber;
    this.function("merici_unsql", { deterministic: true }, (sql) => u.unsql(sql == null ? null : String(sql)));
    this.function("merici_unname", { deterministic: true }, (name) => u.unname(name == null ? null : String(name)));
    // sqlite_master des Fachs: nur seine Objekte, Namen und SQL ohne Präfix (Migrationen lesen CREATE-Anweisungen und spielen sie wieder ein)
    super.exec(`PRAGMA temp_store = MEMORY;
      CREATE TEMP VIEW IF NOT EXISTS ${MASTER_SICHT} AS
        SELECT type, merici_unname(name) AS name, merici_unname(tbl_name) AS tbl_name, rootpage, merici_unsql(sql) AS sql
        FROM main.sqlite_master WHERE substr(tbl_name, 1, ${praefix.length}) = '${praefix}'`);
  }
  override prepare(sql: string) {
    return super.prepare(this.umschreiber.rewrite(sql));
  }
  override exec(sql: string) {
    return super.exec(this.umschreiber.rewrite(sql));
  }
  /** SQL ohne Umschreiben (Werkzeuge: Migration, Siegel). Nie im Fachcode benutzen. */
  roh(): { prepare: (sql: string) => ReturnType<DatabaseSync["prepare"]>; exec: (sql: string) => void } {
    return { prepare: (sql) => super.prepare(sql), exec: (sql) => super.exec(sql) };
  }
}

/** Liest die Marke einer vorhandenen Datei (ohne sie zu verändern). */
export function istGesamtdatei(file: string): boolean {
  if (file === ":memory:" || !fs.existsSync(file) || fs.statSync(file).size === 0) return false;
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    db.exec(WARTEN);
    return (db.prepare("PRAGMA application_id").get() as { application_id: number }).application_id === MERICI_ANWENDUNG;
  } finally {
    db.close();
  }
}

/** Setzt die Marke einer (neuen) Gesamtdatei und legt merici_meta an. */
export function markiereGesamtdatei(db: DatabaseSync) {
  const roh = db instanceof FachDatabase ? db.roh() : db;
  roh.exec(`PRAGMA application_id = ${MERICI_ANWENDUNG}; PRAGMA user_version = ${MERICI_LAYOUT_VERSION};
    CREATE TABLE IF NOT EXISTS merici_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
}

/**
 * Öffnet die Datenbank eines Fachs. `fach`: kurzer Schlüssel (mathe …). Namensraum, wenn die Datei die Marke trägt,
 * wenn MERICI_TEST_PRAEFIX=1 gesetzt ist oder wenn die Datei neu ist und MERICI_LAYOUT=2 gilt. Sonst wie bisher.
 */
export function openFachConnection(file: string, fach: string, options: { readOnly?: boolean } = {}): DatabaseSync {
  const neu = file === ":memory:" || !fs.existsSync(file) || fs.statSync(file).size === 0;
  const test = process.env.MERICI_TEST_PRAEFIX === "1";
  const gesamt = test || istGesamtdatei(file) || (neu && process.env.MERICI_LAYOUT === "2");
  if (!gesamt) return new DatabaseSync(file, options.readOnly ? { readOnly: true } : {});
  if (neu && !options.readOnly && file !== ":memory:") {
    const markierung = new DatabaseSync(file);
    markierung.exec(WARTEN);
    markiereGesamtdatei(markierung);
    markierung.close();
  }
  if (!neu && !test) pruefeKeineAltTabellen(file);
  return new FachDatabase(file, fach, options);
}

/** Eine Gesamtdatei darf außer merici_meta keine Tabellen ohne Fach-Präfix enthalten (sonst ist sie halb migriert). */
function pruefeKeineAltTabellen(file: string) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    db.exec(WARTEN);
    const fremd = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name <> 'merici_meta' AND instr(name, '__') = 0").all() as { name: string }[]).map((r) => r.name);
    if (fremd.length) throw new Error(`Gesamtdatei ${file} enthält Tabellen ohne Fach-Präfix (${fremd.slice(0, 5).join(", ")}). Start abgebrochen, nichts verändert.`);
  } finally {
    db.close();
  }
}
