// Was der Merici-Prozess beim Start mit dem Datenordner tut. Entscheidet allein aus den Dateien, fail-closed:
// - merici.sqlite mit Marke (PRAGMA application_id „MER1“)                 → starten
// - keine merici.sqlite, aber Einzeldateien der Fächer (alter Stand)         → erst merici-daten zusammenfuehren (der Verteiler tut das
//                                                                              einmal selbst, außer MERICI_MIGRATION=aus), sonst NICHT starten
// - weder noch (neue Installation)                                           → leere Gesamtdatei mit Marke anlegen, starten
// - merici.sqlite ohne Marke, leer oder unlesbar; verwaistes -wal ohne Datei → NICHT starten
// Liegen neben einer Gesamtdatei noch Einzeldateien, ist das der Stand nach der Umstellung (sie werden nicht mehr benutzt): Hinweis.
// Aber nur, wenn jede genau so ist wie bei der Übernahme (SHA-256 in merici_meta „migration:<fach>“). Hat sich eine danach geändert
// (z. B. lief nach einem Zurückrollen die alte Version weiter), stünden neuere Daten in der Einzeldatei: dann startet nichts.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ALLE, einzelDatei, gesamtDatei } from "./faecher.mjs";

/** gleiche Werte wie packages/kern/server/fach-db/fach-database.ts (Test merici-alle.test.ts prüft das) */
export const MERICI_ANWENDUNG = 0x4d455231;
export const MERICI_LAYOUT_VERSION = 2;

const da = (p) => fs.existsSync(p);
/** SHA-256 einer Datei (hex), null wenn sie fehlt (wie packages/kern/server/merge/dateien.ts) */
const sha256 = (p) => (da(p) ? crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex") : null);

/** @returns {{ art: "starten" | "neu" | "migration-noetig" | "kaputt", automatisch?: boolean, grund?: string, hinweise: string[] }} */
export function startentscheidung(datenOrdner, env = {}) {
  const gesamt = gesamtDatei(datenOrdner);
  const einzeln = Object.keys(ALLE).filter((f) => da(einzelDatei(f, datenOrdner, env)));
  const hinweise = [];
  if (!da(gesamt)) {
    if (da(gesamt + "-wal") || da(gesamt + "-shm")) return { art: "kaputt", grund: `${gesamt}-wal/-shm ohne ${gesamt}. Von Hand prüfen.`, hinweise };
    if (einzeln.length) return { art: "migration-noetig", automatisch: true, grund: `Einzeldateien (${einzeln.join(", ")}) ohne ${gesamt}. Erst „merici-daten zusammenfuehren“ ausführen.`, hinweise };
    return { art: "neu", hinweise };
  }
  if (fs.statSync(gesamt).size === 0) return { art: "kaputt", grund: `${gesamt} ist leer.`, hinweise };
  let id;
  const nichtUebernommen = [];
  const geaendert = [];
  try {
    const db = new DatabaseSync(gesamt, { readOnly: true });
    try {
      id = db.prepare("PRAGMA application_id").get().application_id;
      // Einzeldatei ohne Tabellen dieses Fachs in der Gesamtdatei: nie übernommen. Starten hieße, das Fach leer zu zeigen.
      if (id === MERICI_ANWENDUNG) {
        const hatMeta = !!db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'merici_meta'").get();
        const migration = (f) => {
          if (!hatMeta) return null;
          const z = db.prepare("SELECT value FROM merici_meta WHERE key = ?").get(`migration:${f}`);
          try { return z ? JSON.parse(z.value) : null; } catch { return null; }
        };
        for (const f of einzeln) {
          const m = migration(f);
          const datei = einzelDatei(f, datenOrdner, env);
          if (!m) nichtUebernommen.push(f);
          else if (m.quelle && m.quelle !== path.basename(datei)) geaendert.push(f);
          else if (m.sha256 !== sha256(datei) || (m.wal ?? null) !== sha256(datei + "-wal")) geaendert.push(f);
        }
      }
    } finally {
      db.close();
    }
  } catch (e) {
    return { art: "kaputt", grund: `${gesamt} lässt sich nicht lesen (${e.message}).`, hinweise };
  }
  if (id !== MERICI_ANWENDUNG) return { art: "kaputt", grund: `${gesamt} trägt nicht die Merici-Marke.`, hinweise };
  if (geaendert.length)
    return { art: "kaputt", grund: `Einzeldateien von ${geaendert.join(", ")} haben sich nach der Übernahme in ${gesamt} geändert. Von Hand prüfen, welche Daten gelten.`, hinweise };
  if (nichtUebernommen.length)
    return { art: "migration-noetig", grund: `Einzeldateien von ${nichtUebernommen.join(", ")} sind nicht in ${gesamt} übernommen. Mit „merici-daten“ übernehmen oder die Datei beiseitelegen.`, hinweise };
  if (einzeln.length) hinweise.push(`Alte Einzeldateien liegen noch im Datenordner (${einzeln.join(", ")}); sie werden nicht mehr benutzt.`);
  return { art: "starten", hinweise };
}

/** Legt eine neue, leere Gesamtdatei mit Marke an (vor dem Start der Fach-Threads, damit sie nicht gleichzeitig anlegen) */
export function legeGesamtdateiAn(datenOrdner) {
  const gesamt = gesamtDatei(datenOrdner);
  if (da(gesamt)) throw new Error(`${gesamt} existiert schon.`);
  fs.mkdirSync(datenOrdner, { recursive: true });
  const db = new DatabaseSync(gesamt);
  try {
    db.exec(`PRAGMA application_id = ${MERICI_ANWENDUNG}; PRAGMA user_version = ${MERICI_LAYOUT_VERSION};
      CREATE TABLE IF NOT EXISTS merici_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
  } finally {
    db.close();
  }
}

/**
 * Nach dem Stopp aller Fach-Threads: -wal in die Datei zurückschreiben und aufräumen. Nur die letzte schließende Verbindung räumt
 * in SQLite auf; schließen mehrere Threads gleichzeitig, hält jede die anderen noch für offen und der -wal bleibt liegen. Kein
 * Datenverlust (der -wal gehört zur Datenbank), aber eine kalte Kopie nur von merici.sqlite wäre sonst unvollständig.
 * Gibt zurück, ob der -wal danach weg ist; Fehler (z. B. Datei gesperrt) werden gemeldet, nie geworfen.
 */
export function schliesseSauber(datenOrdner) {
  const gesamt = gesamtDatei(datenOrdner);
  if (!da(gesamt)) return true;
  try {
    const db = new DatabaseSync(gesamt);
    try {
      db.exec("PRAGMA busy_timeout = 2000; PRAGMA wal_checkpoint(TRUNCATE)");
    } finally {
      db.close();
    }
  } catch (e) {
    console.error(`[verteiler] Abschluss der Datenbank: ${e.message}`);
  }
  return !fs.existsSync(`${gesamt}-wal`);
}
