// Ein Kind verlässt eine Klasse (Aufruf VOR dem Löschen der Mitgliedschaft): Challenges und „Wer übt mehr“ der Klasse schreiben ihre
// abgeschlossenen Tage fest, damit sie so bleiben, wie sie waren; das Kind fällt danach sofort aus Teams und Wertung
// (packages/kern/docs/CHALLENGES.md, „Austritt und Beitritt“). Darf das Verlassen nie verhindern.
import { run, type Db } from "@app/server/db.ts";
import { catalogOf } from "./catalog-registry.ts";
import { freezeChallenges } from "./challenges.ts";
import { freezeDuels } from "./duels.ts";

export function beforeLeavingClass(db: Db, classId: string, studentId: string, now: Date = new Date()): void {
  try {
    const catalog = catalogOf(db);
    if (catalog) { freezeChallenges(db, catalog, classId, now); freezeDuels(db, catalog, classId, now); }
    run(db, "DELETE FROM challenge_members WHERE student_id = ? AND challenge_id IN (SELECT id FROM challenges WHERE class_id = ? AND state != 'ended')", studentId, classId);
  } catch (error) {
    console.error("Challenges beim Verlassen einer Klasse nicht festgeschrieben:", error);
  }
}
