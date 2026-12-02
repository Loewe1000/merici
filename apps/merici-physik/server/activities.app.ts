// Aktivitäten dieser App (Weiche des Kerns, packages/kern/server/activities.ts): keine eigene Art zu üben, aber die Routen des
// KI-Freitexts („Nenne ein Gerät“, server/ki-routen.ts) hängen sich hier ein.
import "./ki-aktivitaet.ts";

// Kurse (Simulations-Kurse): Freigaben, Hausaufgaben und Lernstand der Lehrkraft über den Kern des Kurs-Pakets; die Level werden im
// Browser geprüft, der Server speichert den Fortschritt (course-client-progress.ts). Kein Lob „Kapitel geschafft“: Das
// Lob-Modell dieser App (src/shared/praise.ts) kennt die Art nicht.
import { registerCourseActivity } from "@schule/kurse/server/course-activity-core.ts";
import { courseClientRoutes } from "@schule/kurse/server/course-client-progress.ts";
import type { Config } from "./config.ts";
import type { Db } from "./db.ts";

registerCourseActivity({
  kidRoutes: ({ db, config }) => [{ path: "/api/simkurs", app: courseClientRoutes({ db: db as Db, config: config as Config }) }],
  praise: false,
});
