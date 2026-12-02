// Hilfe für Kurstests: alle Kurs-Entwürfe der App (Katalog `entwurf`) in dieser Datenbank veröffentlichen, damit Tests zu
// Freigabe, Zugang und Katalog mit allen Kursen rechnen können. Die Entwurfs-Sperre selbst prüft apps/merici-informatik/server/tests/entwurf.test.ts.
import type { Db } from "@app/server/db.ts";
import { setPublishedState } from "@schule/kern/server/entwurf.ts";
import { courseDraftFlags } from "../course-access.ts";

export function publishCourseDrafts(db: Db): void {
  const flags = courseDraftFlags();
  for (const id of flags?.courses ?? []) setPublishedState(db, "course", id, true, null);
  for (const id of flags?.chapters ?? []) setPublishedState(db, "courseChapter", id, true, null);
}
