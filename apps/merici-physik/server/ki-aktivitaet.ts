// Meldet die Routen des KI-Freitexts in der Aktivitäten-Registry an (packages/kern/server/activity-registry.ts).
import { registerActivity } from "@schule/kern/server/activity-registry.ts";
import type { Config } from "./config.ts";
import type { Db } from "./db.ts";
import { kiRouten } from "./ki-routen.ts";

registerActivity({
  id: "ki-freitext",
  routes: (deps) => kiRouten({ db: deps.db as Db, config: deps.config as Config, secret: deps.secret as string }),
});
