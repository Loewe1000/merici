// Kurse – Lehrkraft-Seite: Routen. Freigaben (course-teacher-release.ts), Hausaufgaben aus Leveln (course-teacher-homework.ts) und
// Lernstand „Kurse“ (course-teacher-stand.ts). Alle Klassen-Endpunkte prüfen requireClassAccess (Einsicht „view“; Freigeben und
// Hausaufgaben „edit“ bzw. Übernahme wie beim Verteilen).

import { Hono } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { Config } from "@app/server/config.ts";
import type { Db } from "@app/server/db.ts";
import { readJson } from "@schule/kern/server/errors.ts";
import { requireClassAccess } from "@app/server/access.ts";
import { requireTeacher } from "./course-teacher-catalog.ts";
import { applyRelease, classReleases, setLab } from "./course-teacher-release.ts";
import { setCourseSetting } from "./course-settings.ts";
import { courseHomeworkRoutes } from "./course-teacher-homework.ts";
import { courseStandRoutes } from "./course-teacher-stand.ts";

export * from "./course-teacher-catalog.ts";
export * from "./course-teacher-release.ts";

// ---------------------------------------------------------------------------
// Routen

export function courseTeacherRoutes({ db, config }: { db: Db; config: Config }) {
  const app = new Hono<AppEnv>();

  // Freigaben der Klasse lesen (Einsicht reicht)
  app.get("/classes/:id/course/releases", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    return c.json(classReleases(db, config, classId));
  });
  app.post("/classes/:id/course/releases", async (c) => {
    const user = requireTeacher(c);
    return c.json(applyRelease(db, user, c.req.param("id"), await readJson(c), "release"), 201);
  });
  app.post("/classes/:id/course/releases/revoke", async (c) => {
    const user = requireTeacher(c);
    return c.json(applyRelease(db, user, c.req.param("id"), await readJson(c), "revoke"));
  });

  // Freies Experimentieren (Labor) eines Kurses für die Klasse an/aus (nur Kurse, die der Katalog als Labor-Kurs meldet)
  app.post("/classes/:id/course/labs", async (c) => {
    const user = requireTeacher(c);
    return c.json(setLab(db, user, c.req.param("id"), await readJson(c), true), 201);
  });
  app.post("/classes/:id/course/labs/revoke", async (c) => {
    const user = requireTeacher(c);
    return c.json(setLab(db, user, c.req.param("id"), await readJson(c), false));
  });

  // Einstellung eines Kurses für die Klasse festlegen (nur, was der Katalog anmeldet; value null = das Kind wählt)
  app.put("/classes/:id/course/settings", async (c) => {
    const user = requireTeacher(c);
    return c.json(setCourseSetting(db, user, c.req.param("id"), await readJson(c)));
  });

  courseHomeworkRoutes(app, { db, config });
  courseStandRoutes(app, { db, config });
  return app;
}

