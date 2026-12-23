// Kurse als Aktivität für Merici Informatik (Programmierkurse): Kern in course-activity-core.ts, dazu die Routen der Programmier-Engine
// (course.ts) und das Lob „Kapitel geschafft“.
import type { Db } from "@app/server/db.ts";
import type { Config } from "@app/server/config.ts";
import { registerCourseActivity } from "./course-activity-core.ts";
import { courseRoutes } from "./course.ts";
import { chapterPraise } from "./course-praise.ts";
import { treibgutRoutes } from "./treibgut.ts";
import { burgRoutes } from "./burg.ts";

registerCourseActivity({
  kidRoutes: ({ db, config, secret }) => [
    { path: "/api/course", app: courseRoutes({ db, config, secret } as { db: Db; config: Config; secret: string }) },
    { path: "/api/treibgut", app: treibgutRoutes({ db, config } as { db: Db; config: Config }) },
    { path: "/api/burg", app: burgRoutes({ db, config } as { db: Db; config: Config }) },
  ],
  praise: chapterPraise,
});
