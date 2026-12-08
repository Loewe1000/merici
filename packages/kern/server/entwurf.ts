// Entwürfe (Mathe, Physik, Informatik; Kurse im Kurs-Paket): Tabelle der Veröffentlichungen und die Sperre im Katalog. Regel und Verträge: src/shared/entwurf.ts.
//
// Fail-closed: `applyDrafts` setzt bei jeder Entwurfs-Übung `ready = false` und `draft = true`. Alle Stellen, die „übbar“ über
// `readyBlock` oder `catalog.get(id).ready` prüfen (Zuweisen, Runden speichern, Pläne, Serien, Lernstand, Challenges …),
// sperren Entwürfe dadurch ohne Zutun aus. Nur wer Entwürfe testen darf, geht über `viewableBlock`.
//
// Die Tabelle legt `ensureContentPublishedTable` beim ersten Zugriff an (je Datenbank einmal), eine App-Migration ist nicht nötig.
import { all, get, nowIso, run } from "@app/server/db.ts";
import type { Db } from "@app/server/db.ts";
import {
  chapterKey, ENTWURF_KINDS, isDraftBlock, isEntwurfKind, NO_PUBLISHED, publishedListOf, publishedSetOf,
  type DraftBlockLike, type DraftChapterLike, type EntwurfKind, type PublishedList, type PublishedSet,
} from "../src/shared/entwurf.ts";

export const contentPublishedSql = `-- Entwürfe, die ein Admin für alle veröffentlicht hat (Kapitel, Übung, Kurs oder Kurskapitel; die Entwurfsmarke steht im Code)
  CREATE TABLE IF NOT EXISTS content_published (
    kind         TEXT NOT NULL CHECK (kind IN ('chapter', 'block', 'course', 'courseChapter')),
    id           TEXT NOT NULL,
    published_at TEXT NOT NULL,
    published_by TEXT,
    PRIMARY KEY (kind, id)
  );`;

const ready = new WeakSet<object>();
/** Tabelle anlegen, falls es sie noch nicht gibt (lazy, je Datenbank einmal; `IF NOT EXISTS`, also mehrfach ausführbar) */
export function ensureContentPublishedTable(db: Db): void {
  if (ready.has(db)) return;
  // Ältere Tabellen kennen nur 'chapter' und 'block' (CHECK): einmal umbauen, die Zeilen bleiben erhalten
  const old = get<{ sql: string }>(db, "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'content_published'");
  if (old && !old.sql.includes("'courseChapter'")) {
    // IMMEDIATE: Schreibsperre gleich zu Beginn (eine Datei für alle Fächer); bei Fehler zurückrollen, sonst bliebe die Transaktion offen
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(`ALTER TABLE content_published RENAME TO content_published_alt;
        ${contentPublishedSql}
        INSERT INTO content_published (kind, id, published_at, published_by) SELECT kind, id, published_at, published_by FROM content_published_alt;
        DROP TABLE content_published_alt;`);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  } else db.exec(contentPublishedSql);
  ready.add(db);
}

const cache = new WeakMap<object, PublishedSet>();

/** Die Veröffentlichten dieser Datenbank (zwischengespeichert; publish/unpublish machen den Speicher ungültig) */
export function readPublished(db: Db): PublishedSet {
  const hit = cache.get(db);
  if (hit) return hit;
  ensureContentPublishedTable(db);
  const rows = all<{ kind: string; id: string }>(db, "SELECT kind, id FROM content_published");
  const ofKind = (kind: string) => rows.filter((row) => row.kind === kind).map((row) => row.id);
  const set = publishedSetOf({ chapters: ofKind("chapter"), blocks: ofKind("block"), courses: ofKind("course"), courseChapters: ofKind("courseChapter") });
  cache.set(db, set);
  return set;
}

export const readPublishedList = (db: Db): PublishedList => publishedListOf(readPublished(db));

/** Veröffentlichen (true) oder wieder zum Entwurf machen (false). Liefert, ob sich etwas geändert hat. */
export function setPublishedState(db: Db, kind: EntwurfKind, id: string, published: boolean, by: string | null): boolean {
  if (!isEntwurfKind(kind)) throw new Error(`kind muss eins von ${ENTWURF_KINDS.join(", ")} sein`);
  ensureContentPublishedTable(db);
  const before = get(db, "SELECT 1 FROM content_published WHERE kind = ? AND id = ?", kind, id) !== undefined;
  if (published === before) return false;
  if (published) run(db, "INSERT INTO content_published (kind, id, published_at, published_by) VALUES (?, ?, ?, ?)", kind, id, nowIso(), by);
  else run(db, "DELETE FROM content_published WHERE kind = ? AND id = ?", kind, id);
  cache.delete(db);
  return true;
}

// ---------------------------------------------------------------------------
// Katalog

/** Was `applyDrafts` am Katalogeintrag ändert (CatalogBlock der Apps; `draft` ist dort optional) */
export interface DraftableBlock { ready: boolean; draft?: boolean }
export interface DraftBookLike {
  chapters: (DraftChapterLike & { sections: { blocks: DraftBlockLike[] }[] })[];
}

/** Ist der Katalogeintrag ein gesperrter Entwurf? (hat einen Generator, ist aber noch nicht veröffentlicht) */
export const isDraftEntry = (block: object | null | undefined): boolean => (block as DraftableBlock | null | undefined)?.draft === true;

/**
 * Entwürfe im frisch gebauten Katalog sperren (in place): `ready = false`, `draft = true`. Nur Übungen mit Generator;
 * ohne Generator ist `ready` ohnehin false. Liefert die Zahl der gesperrten Übungen.
 */
export function applyDrafts(catalog: ReadonlyMap<string, object>, books: DraftBookLike | readonly DraftBookLike[], published: PublishedSet = NO_PUBLISHED): number {
  let count = 0;
  const list: readonly DraftBookLike[] = Array.isArray(books) ? books : [books as DraftBookLike];
  for (const book of list) for (const chapter of book.chapters) for (const section of chapter.sections) for (const block of section.blocks) {
    if (!isDraftBlock(chapter, block, published)) continue;
    const entry = catalog.get(block.id) as DraftableBlock | undefined;
    if (!entry?.ready) continue;
    entry.ready = false;
    entry.draft = true;
    count++;
  }
  return count;
}

/**
 * Entwurfs-Stand im bestehenden Katalog neu setzen (in place), z. B. nach dem Veröffentlichen: erst alle gesperrten Entwürfe
 * wieder öffnen, dann mit der neuen Liste sperren. Für Apps ohne Werkstatt (die Werkstatt baut den Katalog selbst neu).
 */
export function reapplyDrafts(catalog: ReadonlyMap<string, object>, books: DraftBookLike | readonly DraftBookLike[], published: PublishedSet): number {
  for (const entry of catalog.values()) {
    const block = entry as DraftableBlock;
    if (block.draft !== true) continue;
    block.ready = true;
    delete block.draft;
  }
  return applyDrafts(catalog, books, published);
}

/**
 * Übung für Personen, die Entwürfe testen dürfen (`canSee`): übbare Übungen und Entwürfe. Ohne `canSee` wie `readyBlock`.
 * NUR dort benutzen, wo Berechtigte testen (Übung öffnen, Runde als Lehrkraft, Vorschau, Prüfung), nie beim Zuweisen.
 */
export function viewableBlock<T extends DraftableBlock>(catalog: ReadonlyMap<string, T>, blockId: unknown, canSee: boolean): T | undefined {
  if (typeof blockId !== "string") return undefined;
  const block = catalog.get(blockId);
  if (!block) return undefined;
  return block.ready || (canSee && block.draft === true) ? block : undefined;
}

/** Schlüssel eines Kapitels in der Liste der Veröffentlichten */
export { chapterKey };
