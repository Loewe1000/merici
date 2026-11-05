// Datenhaltung der Sätze (A und B): Tabelle ki_saetze mit den Sätzen der Kinder für die Lehrkraft. Die Tabelle wird beim ersten Zugriff angelegt
// (rein additiv, kein Eingriff in die Migrationen). Die Lehrkraft sieht den Satz, die Aufgabe, das Urteil und was die KI gelesen hat, nie einen Namen.
// Sätze, die der Vorfilter zurückhält (persönliche Angaben), werden nie gespeichert. Aufbewahrung wie die Zähler der KI: 400 Tage.
import { aufgabeSchluessel, musterVon, type SatzAufgabe, type SatzMerkmale } from "../../src/content/physik/satz-wissen.ts";
import { all, get, newId, nowIso, run, transaction, type Db } from "../db.ts";
import { merkmaleText } from "./satz.ts";
import { gleicheErgebnisAn, type LernstandFolge } from "./satz-ergebnis.ts";

const bereit = new WeakSet<Db>();

export function sorgeFuerSatzTabelle(db: Db) {
  if (bereit.has(db)) return;
  db.exec(`
    CREATE TABLE IF NOT EXISTS ki_saetze (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      art         TEXT NOT NULL,
      aufgabe_key TEXT NOT NULL,
      aufgabe     TEXT NOT NULL,
      text        TEXT NOT NULL,
      v           TEXT NOT NULL,
      merkmale    TEXT,
      rueckmeldung TEXT,
      created_at  TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS ki_saetze_user ON ki_saetze(user_id, created_at);
    CREATE INDEX IF NOT EXISTS ki_saetze_zeit ON ki_saetze(created_at);
  `);
  db.exec("CREATE TABLE IF NOT EXISTS ki_ergebnis_vorher (result_id INTEGER PRIMARY KEY, json TEXT NOT NULL)");
  // Korrektur durch die Lehrkraft (rein additiv, nachträglich): stand null = nicht entschieden, sonst bestaetigt/korrigiert; v_ki = Urteil der KI vor der Korrektur
  const spalten = new Set(all<{ name: string }>(db, "PRAGMA table_info(ki_saetze)").map((c) => c.name));
  for (const [name, typ] of [["stand", "TEXT"], ["v_ki", "TEXT"], ["lehrkraft_text", "TEXT"], ["decided_by", "TEXT"], ["decided_at", "TEXT"],
    // Zuordnung zum Ergebnis der Runde (server/ki/satz-ergebnis.ts); Zustand der Runde vor einer Korrektur (für „zurück“) steht in ki_ergebnis_vorher
    ["result_id", "INTEGER"], ["task_no", "INTEGER"], ["step_no", "INTEGER"], ["check_no", "INTEGER"], ["input_no", "INTEGER"]] as const) {
    if (!spalten.has(name)) db.exec(`ALTER TABLE ki_saetze ADD COLUMN ${name} ${typ}`);
  }
  run(db, "DELETE FROM ki_saetze WHERE created_at < ?", new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString());
  bereit.add(db);
}

/** Name der Aufgabe für die Lehrkraft („Föhn“, „Flummi“) */
export function aufgabeName(a: SatzAufgabe): string {
  const m = musterVon(a);
  return m.art === "wandler" ? `${m.name}${a.art === "wandler" && a.mitUmgebung ? " (mit Umgebung)" : ""}` : m.wer.replace(/^(der|die|das) /, "").replace(/^./, (c) => c.toUpperCase());
}

export function merkeSatz(db: Db, userId: string, aufgabe: SatzAufgabe, text: string, v: "richtig" | "falsch" | "unklar", merkmale: SatzMerkmale | undefined, rueckmeldung: string | undefined, now = nowIso()) {
  sorgeFuerSatzTabelle(db);
  run(db, "INSERT INTO ki_saetze (id, user_id, art, aufgabe_key, aufgabe, text, v, merkmale, rueckmeldung, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    newId(), userId, aufgabe.art, aufgabeSchluessel(aufgabe), aufgabeName(aufgabe), text.slice(0, 200), v, merkmale ? merkmaleText(merkmale) : null, rueckmeldung ?? null, now);
}

export interface SatzZeile { id: string; user_id: string; stand: "bestaetigt" | "korrigiert" | null; v_ki: string | null; lehrkraft_text: string | null; decided_by: string | null; decided_at: string | null; art: "wandler" | "erhaltung"; aufgabe: string; text: string; v: "richtig" | "falsch" | "unklar"; merkmale: string | null; rueckmeldung: string | null; created_at: string }

/** neueste Sätze; `scope` ist die Sichtbarkeit der Lehrkraft (Klassen, in denen das Kind Mitglied ist) mit dem Alias a für ki_saetze */
export function leseSaetze(db: Db, scope: { sql: string; params: string[] }, limit = 300): SatzZeile[] {
  sorgeFuerSatzTabelle(db);
  return all<SatzZeile>(db, `SELECT a.id, a.user_id, a.stand, a.v_ki, a.lehrkraft_text, a.decided_by, a.decided_at, a.art, a.aufgabe, a.text, a.v, a.merkmale, a.rueckmeldung, a.created_at FROM ki_saetze a WHERE ${scope.sql} ORDER BY a.created_at DESC LIMIT ?`, ...scope.params, limit);
}

/** Mitteilung an das Kind über die Korrektur seines Satzes (wie bei „Nenne ein Gerät“ in kid_notices) */
export function satzMitteilung(aufgabe: string, text: string, v: "richtig" | "falsch", begruendung: string | null): string {
  const satz = text.length > 60 ? `${text.slice(0, 60)} …` : text;
  const kopf = `Dein Satz ‚${satz}‘ bei ‚${aufgabe}‘ wurde nachgeprüft:`;
  if (v === "richtig") return `${kopf} richtig.`;
  const grund = begruendung?.trim().replace(/[.!\s]+$/, "");
  return grund ? `${kopf} Er passt nicht, weil ${grund}.` : `${kopf} Er passt nicht.`;
}

/** Die Lehrkraft bestätigt oder korrigiert das Urteil über einen Satz. Das Kind bekommt eine Mitteilung, wenn sich das Urteil für es ändert
 *  (KI sagte etwas anderes oder „unklar“) oder wenn die Lehrkraft eine Begründung schreibt. Sichtbarkeit prüft der Aufrufer. */
export function entscheideSatz(db: Db, id: string, v: "richtig" | "falsch", lehrkraftId: string, begruendung: string | null): { stand: "bestaetigt" | "korrigiert"; benachrichtigt: boolean; vorher: string; lernstand: LernstandFolge } {
  sorgeFuerSatzTabelle(db);
  const row = get<{ user_id: string; aufgabe: string; text: string; v: string; v_ki: string | null; stand: string | null; lehrkraft_text: string | null }>(db, "SELECT user_id, aufgabe, text, v, v_ki, stand, lehrkraft_text FROM ki_saetze WHERE id = ?", id);
  if (!row) throw new Error("Satz fehlt");
  const kiV = row.v_ki ?? row.v;
  const stand = kiV === v ? "bestaetigt" : "korrigiert";
  const grund = v === "falsch" ? begruendung : null;
  const aendert = row.stand === null ? (row.v !== v || !!grund) : (row.v !== v || (grund ?? null) !== (row.lehrkraft_text ?? null));
  const now = nowIso();
  const lernstand = transaction(db, () => {
    run(db, "UPDATE ki_saetze SET v = ?, v_ki = ?, stand = ?, lehrkraft_text = ?, decided_by = ?, decided_at = ? WHERE id = ?", v, kiV, stand, grund, lehrkraftId, now, id);
    if (aendert) run(db, "INSERT INTO kid_notices (id, user_id, kind, ref, text, created_at) VALUES (?, ?, 'ki', ?, ?, ?)", newId(), row.user_id, id, satzMitteilung(row.aufgabe, row.text, v, grund), now);
    // Lernstand des Kindes: Protokoll, Ergebnis der Aufgabe, Punkte und Stand der Übung folgen dem neuen Urteil (nur mit Zuordnung)
    return gleicheErgebnisAn(db, id, now);
  });
  return { stand, benachrichtigt: aendert, vorher: row.v, lernstand };
}

/** Sätze, die falsch oder nicht lesbar waren und noch keine Lehrkraft geprüft hat (für das Zählzeichen in der Oberfläche) */
export function zaehleUngeprueft(db: Db, scope: { sql: string; params: string[] }): number {
  sorgeFuerSatzTabelle(db);
  return get<{ n: number }>(db, `SELECT COUNT(*) AS n FROM ki_saetze a WHERE a.stand IS NULL AND a.v <> 'richtig' AND ${scope.sql}`, ...scope.params)?.n ?? 0;
}

/** Eine Entscheidung zurücknehmen: das Urteil, die Begründung und der Stand kehren zurück. Ungelesene Mitteilungen, die die Entscheidung auslöste, verschwinden wieder. */
export function nimmSatzZurueck(db: Db, id: string, vorher: { v: "richtig" | "falsch" | "unklar"; vKi: "richtig" | "falsch" | "unklar" | null; stand: "bestaetigt" | "korrigiert" | null; lehrkraftText: string | null }): { geloescht: number; lernstand: LernstandFolge } {
  sorgeFuerSatzTabelle(db);
  const row = get<{ decided_at: string | null }>(db, "SELECT decided_at FROM ki_saetze WHERE id = ?", id);
  if (!row) throw new Error("Satz fehlt");
  return transaction(db, () => {
    const geloescht = row.decided_at ? Number(run(db, "DELETE FROM kid_notices WHERE kind = 'ki' AND ref = ? AND seen_at IS NULL AND created_at >= ?", id, row.decided_at).changes) : 0;
    if (vorher.stand === null) run(db, "UPDATE ki_saetze SET v = ?, v_ki = NULL, stand = NULL, lehrkraft_text = NULL, decided_by = NULL, decided_at = NULL WHERE id = ?", vorher.v, id);
    else run(db, "UPDATE ki_saetze SET v = ?, v_ki = ?, stand = ?, lehrkraft_text = ? WHERE id = ?", vorher.v, vorher.vKi, vorher.stand, vorher.lehrkraftText, id);
    // das Ergebnis der Runde folgt dem wiederhergestellten Urteil (stimmt es mit dem der KI überein: Original exakt zurück)
    return { geloescht, lernstand: gleicheErgebnisAn(db, id) };
  });
}
