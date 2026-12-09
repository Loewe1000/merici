// Aktivitäten dieser App (Weiche des Kerns, packages/kern/server/activities.ts): die Lernspiele (Knobeln und Spielen).
import { registerActivity } from "@schule/kern/server/activity-registry.ts";
import { spieleRouten } from "@schule/kern/server/spiele.ts";
import type { Db } from "./db.ts";
import "../src/spiele/index.ts";

registerActivity({ id: "spiele", routes: (deps) => spieleRouten({ db: deps.db as Db }) });
