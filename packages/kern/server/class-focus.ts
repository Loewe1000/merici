// „Kapitel im Blick“ fest wählen (UI-Plan P2): Klassenfeld classes.focus_chapter, NULL = automatisch (Regel in
// packages/kern/src/shared/chapter-focus.ts). Gilt für alle Lehrkräfte der Klasse, Rechte wie bei den Unterrichtstagen
// (owner/shared-edit, Admin). Die Auswertungen lesen das Feld beim Aufbau des Klassenkontexts (apps/*/server/lernstand.ts
// classCtx); jede schreibende Anfrage macht den Zwischenspeicher ungültig (cache.ts cacheInvalidation).
import { requireClassAccess } from "@app/server/access.ts";
import type { Db, UserRow } from "@app/server/db.ts";
import { get, run } from "@app/server/db.ts";
import { HttpError } from "./errors.ts";
import { isFocusChapterKey } from "../src/shared/chapter-focus.ts";

export { ensureClassFocusColumn } from "./class-focus-schema.ts";

/** fest gewähltes Kapitel der Klasse (null = automatisch) */
export function focusChapterOf(db: Db, classId: string): string | null {
  return get<{ focus_chapter: string | null }>(db, "SELECT focus_chapter FROM classes WHERE id = ?", classId)?.focus_chapter ?? null;
}

/**
 * REST PUT /classes/:id/focus-chapter { chapter: string | null }. Nur mit Bearbeitungsrecht. `allowed` liefert die
 * Kapitelschlüssel, die zur Klasse passen (App: focusChoices); ein anderes Kapitel gibt 400. Wird erst nach der
 * Rechteprüfung aufgerufen.
 */
export function setFocusChapter(db: Db, user: UserRow, classId: string, raw: unknown, allowed?: () => readonly string[]): string | null {
  requireClassAccess(db, classId, user, "edit");
  if (!isFocusChapterKey(raw)) throw new HttpError(400, "Kapitel: ein Kapitelschlüssel oder null (automatisch).");
  if (raw !== null && allowed && !allowed().includes(raw)) throw new HttpError(400, "Dieses Kapitel steht für die Klasse nicht zur Wahl.");
  run(db, "UPDATE classes SET focus_chapter = ? WHERE id = ?", raw, classId);
  return raw;
}
