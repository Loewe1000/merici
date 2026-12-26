// Aktivitäten dieser App (Weiche des Kerns, packages/kern/server/activities.ts): die Spielregeln (Räume zu zweit, Bestwerte) und die Kurse.
import { registerActivity } from "@schule/kern/server/activity-registry.ts";
import { spieleRouten } from "@schule/kern/server/spiele.ts";
import { registerCourseActivity } from "@schule/kurse/server/course-activity-core.ts";
import { courseClientRoutes } from "@schule/kurse/server/course-client-progress.ts";
import type { Config } from "./config.ts";
import { get, type Db } from "./db.ts";
import { uebernehmeSpielstaende } from "./spielstand-uebernahme.ts";
import "../src/spiele/index.ts";
import "../src/kurse/term-transporter/zu-zweit.ts";

registerActivity({
  id: "spiele",
  routes: (deps) => {
    const routen = spieleRouten({ db: deps.db as Db });
    uebernehmeSpielstaende(deps.db as Db);
    return routen;
  },
  // Kennzahlen (Paket 10b): Spieltage zählen als Aktivität (nie als Aufgaben); Spiele haben keine Zuweisungen
  aktivTageSql: "SELECT user_id, date(created_at, 'localtime') AS tag FROM game_results WHERE created_at >= ?",
  genutzt: (db, classId, since) => ({
    zuweisungen: 0,
    kinder: get<{ n: number }>(
      db as Db,
      `SELECT COUNT(DISTINCT g.user_id) AS n FROM game_results g JOIN memberships m ON m.user_id = g.user_id AND m.role = 'student'
       WHERE m.class_id = ? AND g.created_at >= ?`,
      classId, since,
    )?.n ?? 0,
  }),
});

// Kurse (src/kurse): Freigaben, Hausaufgaben und Lernstand der Lehrkraft macht das Kurs-Paket. Die Level prüft der Browser, der Server
// speichert den Fortschritt. Kein Lob „Kapitel geschafft“: Das Lob-Modell dieser App kennt die Art nicht.
registerCourseActivity({
  kidRoutes: ({ db, config }) => [{ path: "/api/simkurs", app: courseClientRoutes({ db: db as Db, config: config as Config }) }],
  praise: false,
});
