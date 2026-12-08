// Verlustfreies Kopieren der Tabellen eines Fachs zwischen einer Einzeldatei (Tabellen ohne Präfix) und der Gesamtdatei
// (Tabellen <fach>__<name>), in beide Richtungen. Alle Zeilen mit unveränderten Schlüsseln und rowid, Struktur aus sqlite_master
// der Quelle (über den Umschreiber praefix.ts), Indexe nach den Daten, sqlite_sequence wie in der Quelle. Fremdschlüssel sind
// beim Kopieren aus (Altlasten und Reihenfolge der Tabellen), danach wird foreign_key_check Zeile für Zeile verglichen.
// Nachweis: je Tabelle Zeilenzahl und SHA-256 über alle Zeilen und Spalten samt rowid (tabellenHash).

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { umschreiber } from "../fach-db/praefix.ts";

export type Richtung = "hinein" | "heraus";

export interface Objekt { type: string; name: string; tbl_name: string; sql: string | null }

const q = (name: string) => `"${name.replace(/"/g, '""')}"`;

/** Objekte einer Datenbank (ohne SQLite-interne), optional nur die eines Präfixes; Namen dann ohne Präfix */
export function objekte(db: DatabaseSync, schema: string, praefix = ""): Objekt[] {
  const rows = db
    .prepare(`SELECT type, name, tbl_name, sql FROM ${schema}.sqlite_master WHERE name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'index' THEN 1 ELSE 2 END, rowid`)
    .all() as unknown as Objekt[];
  if (!praefix) return rows;
  return rows
    .filter((o) => o.tbl_name.startsWith(praefix))
    .map((o) => ({ ...o, name: o.name.slice(praefix.length), tbl_name: o.tbl_name.slice(praefix.length) }));
}

/** Spalten einer Tabelle, die man einfügen kann (ohne generierte), und ob sie eine eigene rowid hat */
export function tabellenForm(db: DatabaseSync, schema: string, tabelle: string): { spalten: string[]; rowid: boolean; ordnung: string } {
  const info = db.prepare(`PRAGMA ${schema}.table_xinfo(${q(tabelle)})`).all() as { name: string; type: string; pk: number; hidden: number }[];
  const spalten = info.filter((c) => c.hidden === 0 || c.hidden === 1).map((c) => c.name);
  // Eine Spalte, die wie die rowid heißt, verdeckt die echte: Kopie und Nachweis sähen dann die Spalte statt der rowid.
  // In den Schemas der Apps gibt es das nicht; lieber abbrechen als still andere rowids übernehmen.
  const verdeckt = info.find((c) => ["rowid", "oid", "_rowid_"].includes(c.name.toLowerCase()));
  if (verdeckt) throw new Error(`Tabelle ${tabelle}: Spalte „${verdeckt.name}“ verdeckt die rowid, Übernahme so nicht sicher.`);
  let hatRowid = true;
  try {
    db.prepare(`SELECT rowid FROM ${schema}.${q(tabelle)} LIMIT 0`).all();
  } catch {
    hatRowid = false;
  }
  const pk = info.filter((c) => c.pk > 0).sort((a, b) => a.pk - b.pk);
  // INTEGER PRIMARY KEY ist die rowid selbst: dann nicht zusätzlich einfügen
  const alias = hatRowid && pk.length === 1 && pk[0].type.toUpperCase() === "INTEGER";
  const ordnung = hatRowid ? "rowid" : pk.map((c) => q(c.name)).join(", ") || spalten.map(q).join(", ");
  return { spalten, rowid: hatRowid && !alias, ordnung };
}

/** Zeilenzahl und SHA-256 über alle Zeilen (Spalten mit typeof und quote, rowid eingeschlossen), geordnet nach rowid bzw. Primärschlüssel */
export function tabellenHash(db: DatabaseSync, schema: string, tabelle: string): { zeilen: number; sha256: string } {
  const form = tabellenForm(db, schema, tabelle);
  const teile = [...(form.ordnung === "rowid" ? ["rowid"] : []), ...form.spalten.map(q)].map((s) => `typeof(${s}) || ':' || quote(${s})`);
  const hash = crypto.createHash("sha256");
  let zeilen = 0;
  const stmt = db.prepare(`SELECT ${teile.join(" || char(31) || ")} AS z FROM ${schema}.${q(tabelle)} ORDER BY ${form.ordnung}`);
  for (const row of stmt.iterate() as Iterable<{ z: string }>) {
    hash.update(row.z);
    hash.update("\u001e");
    zeilen++;
  }
  return { zeilen, sha256: hash.digest("hex") };
}

export interface TabellenNachweis { tabelle: string; zeilen: number; sha256: string }

export interface KopierBericht {
  fach: string;
  richtung: Richtung;
  tabellen: TabellenNachweis[];
  indexe: string[];
  sequenz: Record<string, number>;
  fremdschluessel: string[];
}

/**
 * Kopiert alle Tabellen eines Fachs von Schema `quelle` nach Schema `ziel` derselben Verbindung (Quelle per ATTACH eingebunden).
 * hinein: Quelle ohne Präfix → Ziel <fach>__…; heraus: Quelle <fach>__… → Ziel ohne Präfix. Das Ziel darf die Tabellen noch nicht haben.
 * Läuft in EINER Transaktion; bei jedem Fehler bleibt das Ziel unverändert. Prüft danach jede Tabelle per Hash gegen die Quelle.
 */
export function kopiereFach(db: DatabaseSync, opts: { fach: string; richtung: Richtung; quelle: string; ziel: string }): KopierBericht {
  const { fach, richtung, quelle, ziel } = opts;
  const praefix = `${fach}__`;
  const quellObjekte = objekte(db, quelle, richtung === "heraus" ? praefix : "");
  if (richtung === "hinein") {
    // eine Einzeldatei darf keine Namen der Gesamtdatei enthalten (sonst wäre sie schon migriert oder fremd): nichts still auslassen
    const komisch = quellObjekte.filter((o) => o.name === "merici_meta" || o.name.includes("__"));
    if (komisch.length) throw new Error(`${fach}: Die Quelle enthält Namen der Gesamtdatei (${komisch.slice(0, 3).map((o) => o.name).join(", ")}). Abbruch, nichts verändert.`);
  }
  const fremd = quellObjekte.filter((o) => o.type !== "table" && o.type !== "index");
  if (fremd.length) throw new Error(`${fach}: Trigger oder Sichten werden nicht unterstützt (${fremd.map((o) => o.name).join(", ")}). Abbruch, nichts verändert.`);
  const vorhanden = objekte(db, ziel, richtung === "hinein" ? praefix : "");
  if (vorhanden.length) throw new Error(`${fach}: Das Ziel hat schon Tabellen dieses Fachs (${vorhanden.slice(0, 3).map((o) => o.name).join(", ")}). Abbruch, nichts verändert.`);

  const namen = quellObjekte.map((o) => o.name);
  const w = umschreiber(fach, namen);
  const zielName = (n: string) => (richtung === "hinein" ? praefix + n : n);
  const quellName = (n: string) => (richtung === "hinein" ? n : praefix + n);
  const ddl = (sql: string) => {
    // CREATE-Anweisung auf das Zielschema setzen: Namen umschreiben (hinein) bzw. Präfix entfernen (heraus)
    const umgeschrieben = richtung === "hinein" ? w.rewrite(sql) : w.unsql(sql)!;
    return umgeschrieben.replace(/^\s*CREATE\s+(UNIQUE\s+)?(TABLE|INDEX)\s+(IF\s+NOT\s+EXISTS\s+)?/i, (m) => `${m}${ziel}.`);
  };

  const tabellen = quellObjekte.filter((o) => o.type === "table");
  const indexe = quellObjekte.filter((o) => o.type === "index" && o.sql);
  const fkVorher = fremdschluesselZeilen(db, quelle, tabellen.map((t) => quellName(t.name)), richtung === "heraus" ? praefix : "");

  const sequenz: Record<string, number> = {};
  const seqQuelle = hatSequenz(db, quelle) ? (db.prepare(`SELECT name, seq FROM ${quelle}.sqlite_sequence`).all() as { name: string; seq: number }[]) : [];

  db.exec("PRAGMA foreign_keys = OFF");
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const t of tabellen) db.exec(ddl(t.sql!));
    for (const t of tabellen) {
      const form = tabellenForm(db, quelle, quellName(t.name));
      const spalten = form.spalten.map(q).join(", ");
      const mitRowid = form.rowid ? "rowid, " : "";
      db.exec(`INSERT INTO ${ziel}.${q(zielName(t.name))} (${mitRowid}${spalten}) SELECT ${mitRowid}${spalten} FROM ${quelle}.${q(quellName(t.name))}`);
    }
    for (const i of indexe) db.exec(ddl(i.sql!));
    for (const s of seqQuelle) {
      const name = richtung === "hinein" ? (s.name.includes("__") ? null : praefix + s.name) : (s.name.startsWith(praefix) ? s.name.slice(praefix.length) : null);
      if (!name) continue;
      sequenz[name] = s.seq;
      const da = db.prepare(`SELECT seq FROM ${ziel}.sqlite_sequence WHERE name = ?`).get(name) as { seq: number } | undefined;
      if (da) db.prepare(`UPDATE ${ziel}.sqlite_sequence SET seq = ? WHERE name = ?`).run(s.seq, name);
      else db.prepare(`INSERT INTO ${ziel}.sqlite_sequence (name, seq) VALUES (?, ?)`).run(name, s.seq);
    }
    // SQLite legt beim Kopieren für AUTOINCREMENT-Tabellen ohne Eintrag in der Quelle einen Zähler 0 an: genau wie in der Quelle halten
    if (hatSequenz(db, ziel))
      for (const t of tabellen) if (!(zielName(t.name) in sequenz)) db.prepare(`DELETE FROM ${ziel}.sqlite_sequence WHERE name = ?`).run(zielName(t.name));
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }

  // Nachweise: jede Tabelle Hash-gleich, Struktur nach Rückübersetzung gleich, foreign_key_check Zeile für Zeile gleich
  const nachweise: TabellenNachweis[] = [];
  for (const t of tabellen) {
    const a = tabellenHash(db, quelle, quellName(t.name));
    const b = tabellenHash(db, ziel, zielName(t.name));
    if (a.zeilen !== b.zeilen || a.sha256 !== b.sha256) throw new Error(`${fach}: Tabelle ${t.name} weicht nach dem Kopieren ab (Zeilen ${a.zeilen} → ${b.zeilen}).`);
    nachweise.push({ tabelle: t.name, ...a });
  }
  const zielObjekte = objekte(db, ziel, richtung === "hinein" ? praefix : "");
  const normal = (o: Objekt[]) => o.filter((x) => x.sql).map((x) => `${x.type}|${x.name}|${(richtung === "hinein" ? w.unsql(x.sql) : x.sql)!.replace(/^(\s*CREATE\s+(UNIQUE\s+)?(TABLE|INDEX)\s+(IF\s+NOT\s+EXISTS\s+)?)[a-z_]+\./i, "$1")}`).sort();
  const vorherDdl = quellObjekte.filter((x) => x.sql).map((x) => `${x.type}|${x.name}|${richtung === "hinein" ? x.sql : w.unsql(x.sql)}`).sort();
  const nachherDdl = normal(zielObjekte);
  if (JSON.stringify(vorherDdl) !== JSON.stringify(nachherDdl)) {
    const diff = nachherDdl.find((x, i) => x !== vorherDdl[i]);
    throw new Error(`${fach}: Struktur weicht nach dem Kopieren ab (${diff?.slice(0, 160)}).`);
  }
  const seqNachher: Record<string, number> = {};
  if (hatSequenz(db, ziel))
    for (const t of tabellen) {
      const r = db.prepare(`SELECT seq FROM ${ziel}.sqlite_sequence WHERE name = ?`).get(zielName(t.name)) as { seq: number } | undefined;
      if (r) seqNachher[zielName(t.name)] = r.seq;
    }
  const sortiert = (o: Record<string, number>) => JSON.stringify(Object.entries(o).sort());
  const erwartet = Object.fromEntries(Object.entries(sequenz).filter(([k]) => tabellen.some((t) => zielName(t.name) === k)));
  if (sortiert(seqNachher) !== sortiert(erwartet)) throw new Error(`${fach}: sqlite_sequence weicht nach dem Kopieren ab.`);
  const fkNachher = fremdschluesselZeilen(db, ziel, tabellen.map((t) => zielName(t.name)), richtung === "hinein" ? praefix : "");
  if (JSON.stringify(fkVorher) !== JSON.stringify(fkNachher)) throw new Error(`${fach}: foreign_key_check weicht ab (${fkVorher.length} → ${fkNachher.length} Zeilen).`);
  return { fach, richtung, tabellen: nachweise, indexe: indexe.map((i) => i.name), sequenz, fremdschluessel: fkVorher };
}

function hatSequenz(db: DatabaseSync, schema: string): boolean {
  return !!db.prepare(`SELECT 1 FROM ${schema}.sqlite_master WHERE name = 'sqlite_sequence'`).get();
}

/** foreign_key_check der genannten Tabellen als sortierte Zeilen „tabelle|rowid|eltern|fkid“ (Namen ohne Präfix) */
export function fremdschluesselZeilen(db: DatabaseSync, schema: string, tabellen: string[], praefix: string): string[] {
  const out: string[] = [];
  const ohne = (n: string) => (praefix && n.startsWith(praefix) ? n.slice(praefix.length) : n);
  for (const t of tabellen) {
    const rows = db.prepare(`PRAGMA ${schema}.foreign_key_check(${q(t)})`).all() as { table: string; rowid: number | null; parent: string; fkid: number }[];
    for (const r of rows) out.push(`${ohne(r.table)}|${r.rowid}|${ohne(r.parent)}|${r.fkid}`);
  }
  return out.sort();
}

/** Bindet eine Datei als Schema ein (Pfad sicher quotiert) */
export function haengeAn(db: DatabaseSync, datei: string, schema: string) {
  db.prepare(`ATTACH DATABASE ? AS ${schema}`).run(datei);
}
export function loese(db: DatabaseSync, schema: string) {
  db.exec(`DETACH DATABASE ${schema}`);
}
