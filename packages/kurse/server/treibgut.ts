// Treibgut (freies Spiel, docs/TREIBGUT.md): ein Spielstand je Konto und eine Übersicht für die Lehrkraft.
//
// - Der Stand (Werft, Ausbauten, Programmbibliothek) ist ein JSON-Text. Der Server prüft den Aufbau (pruefeStand), rechnet das Spiel
//   aber nicht nach: Es zählt nirgends im Vergleich mit anderen, nur für das eigene Weiterkommen.
// - Zwei Fenster erkennt die Revision: Wer auf einem alten Stand speichert, bekommt 409 und den neuen Stand.
// - Der erste Stapellauf (Ausbau „jolle“) löst das eine Level des Kurses in course_progress; damit stimmen Fortschritt, Punkte und
//   Hausaufgabe wie bei allen Kursen.
// - Die Lehrkraft sieht je Kind Ausbauten, Schiffe und die Zahl der Programme, alphabetisch, ohne Rangliste.
import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { Config } from "@app/server/config.ts";
import { requireClassAccess } from "@app/server/access.ts";
import { all, get, nowIso, run, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError, readJson } from "@schule/kern/server/errors.ts";
import { COURSE_TASKS, courseAccess } from "./course-access.ts";
import { TREIBGUT_TASK } from "../src/course/universes/treibgutTasks.ts";
import { MAX_BYTES } from "../src/treibgut/programme.ts";
import { geschafft, pruefeStand, schiffe, type Spielstand } from "../src/treibgut/stand.ts";
import type { TreibgutKind } from "../src/shared/treibgut-types.ts";

interface Zeile { state_json: string; revision: number; updated_at: string }
function lies(db: Db, userId: string): { stand: Spielstand | null; revision: number; updatedAt: string } | null {
  const row = get<Zeile>(db, "SELECT state_json, revision, updated_at FROM treibgut_staende WHERE user_id = ?", userId);
  if (!row) return null;
  let stand: Spielstand | null = null;
  try { stand = pruefeStand(JSON.parse(row.state_json)); } catch { /* unlesbar: wie ein leerer Stand, die Revision zählt weiter */ }
  return { stand, revision: row.revision, updatedAt: row.updated_at };
}

export function treibgutRoutes({ db, config }: { db: Db; config: Config }) {
  const app = new Hono<AppEnv>();
  const level = COURSE_TASKS.find((task) => task.id === TREIBGUT_TASK)!;
  /** Angemeldet und Kurs offen (Entwurf, Freigabe) */
  const spieler = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (!courseAccess(db, config, user).unlockedTaskIds.includes(level.id)) throw new HttpError(403, "Treibgut hat deine Lehrkraft noch nicht freigegeben.", { code: "locked" });
    return user;
  };

  app.get("/", (c) => {
    const da = lies(db, spieler(c).id);
    return c.json({ stand: da?.stand ?? null, revision: da?.revision ?? 0 });
  });

  app.put("/", async (c) => {
    const user = spieler(c);
    const body = await readJson(c);
    const stand = pruefeStand(body.stand);
    if (!stand) throw new HttpError(400, "Der Spielstand ist nicht lesbar.");
    if (typeof body.revision !== "number" || !Number.isInteger(body.revision)) throw new HttpError(400, "Die Revision fehlt.");
    const text = JSON.stringify(stand);
    // etwas Luft für die Werft selbst; die Bibliothek kürzt der Browser vorher (passtHinein)
    if (text.length > MAX_BYTES + 60_000) throw new HttpError(413, "Deine Bibliothek ist zu groß. Leere den Papierkorb.");
    const revision = body.revision;
    const ergebnis = transaction(db, () => {
      const alt = lies(db, user.id);
      if ((alt?.revision ?? 0) !== revision) return { konflikt: alt };
      const stamp = nowIso();
      run(db,
        `INSERT INTO treibgut_staende (user_id, state_json, revision, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, revision = excluded.revision, updated_at = excluded.updated_at`,
        user.id, text, revision + 1, stamp);
      if (geschafft(stand)) {
        // ON CONFLICT: Ein schon gelöstes Level behält sein Datum.
        run(db,
          `INSERT INTO course_progress (user_id, task_id, version, completed_at, attempts, hint_level_max) VALUES (?, ?, ?, ?, 1, 0)
           ON CONFLICT(user_id, task_id) DO UPDATE SET completed_at = COALESCE(course_progress.completed_at, excluded.completed_at), version = excluded.version`,
          user.id, level.id, level.version ?? 1, stamp);
      }
      return { konflikt: undefined };
    });
    if (ergebnis.konflikt !== undefined)
      return c.json({ error: "Dein Spiel wurde in einem anderen Fenster weitergespielt.", stand: ergebnis.konflikt?.stand ?? null, revision: ergebnis.konflikt?.revision ?? 0 }, 409);
    return c.json({ revision: revision + 1 });
  });

  app.get("/klasse/:id", (c) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (user.role !== "teacher") throw new HttpError(403, "Diese Übersicht ist nur für Lehrkräfte.");
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    const kinder = all<{ id: string; name: string }>(db, "SELECT u.id, u.name FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.class_id = ? AND m.role = 'student'", classId)
      .sort((a, b) => a.name.localeCompare(b.name, "de") || a.id.localeCompare(b.id));
    return c.json({
      kinder: kinder.map(({ id, name }): TreibgutKind => {
        const da = lies(db, id);
        if (!da?.stand) return { id, name, ausbauten: [], auftraege: 0, schiffe: 0, programme: 0, zuletzt: null };
        const ab = da.stand.werft.ab;
        return { id, name, ausbauten: Object.keys(ab).sort((a, b) => ab[a] - ab[b]), auftraege: da.stand.geschafft.length, schiffe: schiffe(da.stand), programme: da.stand.programme.filter((p) => !p.weg).length, zuletzt: da.updatedAt.slice(0, 10) };
      }),
    });
  });
  return app;
}
