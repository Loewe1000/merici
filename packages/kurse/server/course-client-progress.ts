// Kurse, deren Level im Browser geprüft werden (Physik: Simulations-Kurse): Kind-Routen für den Fortschritt auf dem Server.
// Der Server prüft das Level nicht selbst; er speichert, was der Browser meldet, begrenzt die Werte und lässt nur freigegebene
// Level zu (course-access.ts). Antwort von GET gleicht dem Kurs-Stand von Merici Informatik (CourseStanding), damit die Lehrkraft-Seite
// und die Stand-Auswertung dieselben Tabellen lesen. Pro „Prüfen“ entsteht eine leichte Zeile in course_attempts
// (language 'sim'), damit „zuletzt aktiv“ und „hängt“ funktionieren.
//
//   GET /progress               → { progress: ClientCourseProgress[], access: CourseAccess, entwuerfe?: ClientCourseDraft[] }
//   PUT /progress/:levelId      ← { geschafft, versuche, tipps, verstanden?, antwort? }  (antwort: Index der gewählten Option, 0 bis 9)  → { progress: ClientCourseProgress }
//   PUT /progress/:levelId/entwurf ← { stand: Objekt | null }  → { ok: true }
// Entwürfe (begonnene, noch nicht geprüfte Level, course_drafts mit language 'sim') gibt es nur mit Konto-Sitzung: Dort meldet Merici nach Inaktivität ab,
// und die Eingaben sollen nach der nächsten Anmeldung wieder da sein. Ohne den Schalter fehlt `entwuerfe`, und die Route antwortet mit 404.
// Den Inhalt prüft der Browser beim Öffnen; er geht nur an die Person selbst zurück.
import { Hono } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { Config } from "@app/server/config.ts";
import { all, get, newId, nowIso, run, transaction, type Db } from "@app/server/db.ts";
import { HttpError, readJson } from "@schule/kern/server/errors.ts";
import { kontoKontext } from "@schule/kern/server/konto/sitzung.ts";
import { courseAccess, type CourseAccess } from "./course-access.ts";
import { TASK_BY_ID, requireUser } from "./course-teacher-catalog.ts";

export const MAX_ATTEMPTS = 10_000;
export const MAX_HINTS = 3;
/** höchstens so viele neue Zeilen in course_attempts je Meldung (der Zähler attempts bleibt genau) */
export const MAX_ATTEMPT_ROWS_PER_PUT = 5;
/** Länge eines Entwurfs als JSON (volle Messtabelle: etwa 20 000 Zeichen) */
export const MAX_DRAFT_CHARS = 40_000;

/** Stand eines Levels, Form wie `CourseProgressEntry` bei Merici Informatik (bestSteps gibt es hier nicht) */
export interface ClientCourseProgress {
  taskId: string;
  version: number;
  completed: boolean;
  completedAt: string | null;
  attempts: number;
  bestSteps: number | null;
  hintLevelMax: number;
  conceptOk: boolean | null;
  /** Index der gewählten Antwort der Verständnisfrage (wie in der Kursdefinition); null = nicht gemeldet */
  conceptAnswer: number | null;
}
export interface ClientCourseDraft { taskId: string; stand: unknown }
export interface ClientCourseStanding { progress: ClientCourseProgress[]; access: CourseAccess; /** nur mit Konto-Sitzung */ entwuerfe?: ClientCourseDraft[] }

interface Row { task_id: string; version: number; completed_at: string | null; attempts: number; best_steps: number | null; hint_level_max: number; concept_ok: number | null; concept_answer?: number | null }
const toView = (row: Row): ClientCourseProgress => ({
  taskId: row.task_id, version: row.version, completed: row.completed_at !== null, completedAt: row.completed_at,
  attempts: row.attempts, bestSteps: row.best_steps, hintLevelMax: row.hint_level_max, conceptOk: row.concept_ok === null ? null : row.concept_ok === 1, conceptAnswer: row.concept_answer ?? null,
});

function count(value: unknown, max: number, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new HttpError(400, `${name} muss eine Zahl sein.`);
  return Math.max(0, Math.min(max, Math.floor(value)));
}

export function courseClientRoutes({ db, config }: { db: Db; config: Config }) {
  const app = new Hono<AppEnv>();
  const draftsOn = () => kontoKontext(db, config.cookieSecure)?.sitzungAn === true;
  const unlocked = (access: CourseAccess, levelId: string) => {
    if (access.unlockedTaskIds.includes(levelId)) return;
    throw new HttpError(403, access.locked[levelId] === "sequence" ? "Dieses Level ist noch zu: Löse zuerst die Level davor." : "Dieses Level hat deine Lehrkraft noch nicht freigegeben.",
      { code: "locked", reason: access.locked[levelId] });
  };
  const drafts = (userId: string): ClientCourseDraft[] =>
    all<{ task_id: string; version: number; editor_cache_json: string | null }>(db, "SELECT task_id, version, editor_cache_json FROM course_drafts WHERE user_id = ? AND language = 'sim' ORDER BY task_id", userId)
      .flatMap((row) => {
        const level = TASK_BY_ID.get(row.task_id);
        if (!level || row.version !== (level.version ?? 1) || !row.editor_cache_json) return [];
        try { return [{ taskId: row.task_id, stand: JSON.parse(row.editor_cache_json) as unknown }]; } catch { return []; }
      });

  app.get("/progress", (c) => {
    const user = requireUser(c);
    const rows = all<Row>(db, "SELECT * FROM course_progress WHERE user_id = ? ORDER BY task_id", user.id).filter((row) => TASK_BY_ID.has(row.task_id));
    return c.json({ progress: rows.map(toView), access: courseAccess(db, config, user), ...(draftsOn() ? { entwuerfe: drafts(user.id) } : {}) } satisfies ClientCourseStanding);
  });

  app.put("/progress/:levelId", async (c) => {
    const user = requireUser(c);
    const level = TASK_BY_ID.get(c.req.param("levelId"));
    if (!level) throw new HttpError(404, "Dieses Level gibt es nicht.");
    const body = await readJson(c);
    if (typeof body.geschafft !== "boolean") throw new HttpError(400, "geschafft muss wahr oder falsch sein.");
    if (body.verstanden !== undefined && body.verstanden !== null && typeof body.verstanden !== "boolean") throw new HttpError(400, "verstanden muss wahr oder falsch sein.");
    if (body.antwort !== undefined && body.antwort !== null && !(typeof body.antwort === "number" && Number.isInteger(body.antwort) && body.antwort >= 0 && body.antwort <= 9)) throw new HttpError(400, "antwort muss eine ganze Zahl von 0 bis 9 sein.");
    const answer = typeof body.antwort === "number" ? body.antwort : null;
    const attempts = count(body.versuche, MAX_ATTEMPTS, "versuche");
    const hints = count(body.tipps, MAX_HINTS, "tipps");
    unlocked(courseAccess(db, config, user), level.id);
    const version = level.version ?? 1;
    const stamp = nowIso();
    const stored = transaction(db, () => {
      const old = get<Row>(db, "SELECT * FROM course_progress WHERE user_id = ? AND task_id = ?", user.id, level.id);
      // neue Fassung des Levels: der Stand fängt neu an
      const base = old && old.version === version ? old : null;
      const wasDone = base?.completed_at != null;
      const done = wasDone || body.geschafft === true;
      const nextAttempts = Math.max(base?.attempts ?? 0, attempts);
      const nextHints = Math.max(base?.hint_level_max ?? 0, hints);
      const understood = body.verstanden === true ? 1 : body.verstanden === false ? 0 : (base?.concept_ok ?? null);
      const nextAnswer = answer ?? base?.concept_answer ?? null;
      const completedAt = wasDone ? base!.completed_at : done ? stamp : null;
      run(db,
        `INSERT INTO course_progress (user_id, task_id, version, completed_at, attempts, best_steps, hint_level_max, concept_ok, concept_answer)
         VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?)
         ON CONFLICT(user_id, task_id) DO UPDATE SET version = excluded.version, completed_at = excluded.completed_at, attempts = excluded.attempts,
           best_steps = NULL, hint_level_max = excluded.hint_level_max, concept_ok = excluded.concept_ok,
           concept_answer = excluded.concept_answer`,
        user.id, level.id, version, completedAt, nextAttempts, nextHints, understood, nextAnswer);
      // geschafft: Der Entwurf wird nicht mehr gebraucht
      if (!wasDone && done) run(db, "DELETE FROM course_drafts WHERE user_id = ? AND task_id = ? AND language = 'sim'", user.id, level.id);
      // je neuem „Prüfen“ eine leichte Zeile; wurde das Level mit dieser Meldung geschafft, ist die letzte erfolgreich
      const rows = Math.min(MAX_ATTEMPT_ROWS_PER_PUT, Math.max(nextAttempts - (base?.attempts ?? 0), !wasDone && done ? 1 : 0));
      for (let i = 0; i < rows; i++) {
        const success = !wasDone && done && i === rows - 1;
        run(db,
          `INSERT INTO course_attempts (id, user_id, task_id, version, language, source, status, diagnostics_json, evaluation_json, hint_level, created_at)
           VALUES (?, ?, ?, ?, 'sim', '', ?, '[]', '{}', ?, ?)`,
          newId(), user.id, level.id, version, success ? "success" : "fail", nextHints, stamp);
      }
      return get<Row>(db, "SELECT * FROM course_progress WHERE user_id = ? AND task_id = ?", user.id, level.id)!;
    });
    return c.json({ progress: toView(stored) });
  });

  app.put("/progress/:levelId/entwurf", async (c) => {
    const user = requireUser(c);
    if (!draftsOn()) throw new HttpError(404, "Entwürfe gibt es hier nicht.");
    const level = TASK_BY_ID.get(c.req.param("levelId"));
    if (!level) throw new HttpError(404, "Dieses Level gibt es nicht.");
    const { stand } = await readJson(c);
    if (stand === null) {
      run(db, "DELETE FROM course_drafts WHERE user_id = ? AND task_id = ? AND language = 'sim'", user.id, level.id);
      return c.json({ ok: true });
    }
    if (typeof stand !== "object" || Array.isArray(stand)) throw new HttpError(400, "stand muss ein Objekt oder null sein.");
    const text = JSON.stringify(stand);
    if (text.length > MAX_DRAFT_CHARS) throw new HttpError(413, "Der Entwurf ist zu groß.");
    unlocked(courseAccess(db, config, user), level.id);
    // source bleibt leer: Ansichten der Lehrkraft zeigen „begonnen“, nie die ungeprüften Eingaben
    run(db,
      `INSERT INTO course_drafts (user_id, task_id, version, language, source, editor_cache_json, updated_at) VALUES (?, ?, ?, 'sim', '', ?, ?)
       ON CONFLICT(user_id, task_id) DO UPDATE SET version = excluded.version, language = 'sim', source = '', program_json = NULL, workspace_json = NULL,
         editor_cache_json = excluded.editor_cache_json, world_seed = NULL, updated_at = excluded.updated_at`,
      user.id, level.id, level.version ?? 1, text, nowIso());
    return c.json({ ok: true });
  });

  return app;
}
