// Klasse teilen und übergeben (alle Apps): GET/PUT /classes/:id/sharing und POST /classes/:id/transfer.
// Das darf die Lehrkraft, die die Klasse betreut, und jeder Admin (etwa wenn die betreuende Lehrkraft ausfällt oder die Schule verlässt).
// Handelt ein Admin in einer Klasse, die er nicht selbst betreut, steht jeder Vorgang im Protokoll: mit Konto-Schicht in der Verwaltung unter
// Protokolle → Änderungen (konto/klassen-audit.ts), sonst (oder zusätzlich, wenn dort Angaben fehlen) in auth_audit des Fachs. Teilen und Übergeben durch die betreuende Lehrkraft selbst
// gehört zum Unterricht und wird wie bisher nicht protokolliert.
import { Hono, type Context } from "hono";
import { classAccess, classInfoFor, requireClassAccess, type ClassAccessInfo } from "@app/server/access.ts";
import { all, get, run, transaction, type Db, type UserRow } from "@app/server/db.ts";
import type { AppEnv } from "@app/server/api.ts";
import type { ClassSharing } from "@app/src/shared/api-types.ts";
import { HttpError, readJson } from "./errors.ts";
import { klassenAudit, type KlassenVorgang } from "./konto/klassen-audit.ts";
import { audit } from "./local-admin.ts";

function requireTeacher(c: Context<AppEnv>): UserRow {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
  return user;
}

/** Betreuende Lehrkraft oder Admin; alle anderen wie bisher 403 oder 404 */
function requireManage(db: Db, classId: string, user: UserRow): ClassAccessInfo {
  if (user.admin === true) {
    const info = classAccess(db, classId, user);
    if (info.exists) return info;
  }
  return requireClassAccess(db, classId, user, "owner");
}

function sharingFor(db: Db, classId: string, ownerId: string | null, userId: string): ClassSharing {
  const owner = ownerId ? get<{ id: string; name: string }>(db, "SELECT id, name FROM users WHERE id = ?", ownerId) : undefined;
  const shares = all<{ teacher_id: string; name: string; access: "view" | "edit" }>(
    db,
    "SELECT s.teacher_id, u.name, s.access FROM class_shares s JOIN users u ON u.id = s.teacher_id WHERE s.class_id = ? ORDER BY u.name COLLATE NOCASE",
    classId,
  );
  const candidates = all<{ id: string; name: string; in_group: number }>(
    db,
    `SELECT u.id, u.name,
       EXISTS (SELECT 1 FROM memberships m WHERE m.class_id = ? AND m.user_id = u.id AND m.role = 'teacher') AS in_group
     FROM users u WHERE u.role = 'teacher' AND u.id IS NOT ?
     ORDER BY in_group DESC, u.name COLLATE NOCASE`,
    classId, ownerId,
  );
  return {
    owner: owner ? { teacherId: owner.id, name: owner.name } : null,
    shares: shares.map((s) => ({ teacherId: s.teacher_id, name: s.name, access: s.access })),
    candidates: candidates.map((u) => ({ teacherId: u.id, name: u.name, inClassGroup: u.in_group === 1, ...(u.id === userId ? { self: true } : {}) })),
  };
}

function requireTarget(db: Db, teacherId: unknown): UserRow {
  const target = typeof teacherId === "string" ? get<UserRow>(db, "SELECT * FROM users WHERE id = ?", teacherId) : undefined;
  if (!target || target.role !== "teacher") throw new HttpError(400, "Das geht nur für Lehrkräfte.");
  return target;
}

export function classSharingRoutes(db: Db) {
  const app = new Hono<AppEnv>();

  /** Nur Vorgänge eines Admins in einer fremden Klasse. Innerhalb der Transaktion aufrufen: ohne Eintrag kein Vorgang. */
  const protokoll = (user: UserRow, info: ClassAccessInfo, classId: string, vorgang: KlassenVorgang, teacherId: string) => {
    if (info.ownerId === user.id) return;
    const klasse = get<{ name: string }>(db, "SELECT name FROM classes WHERE id = ?", classId)?.name ?? "";
    if (klassenAudit(db, vorgang, { betroffen: teacherId, handelnd: user.id, klasse })) return;
    const lehrkraft = get<{ name: string }>(db, "SELECT name FROM users WHERE id = ?", teacherId)?.name;
    audit(db, user.id, vorgang, [klasse, lehrkraft].filter(Boolean).join(", "));
  };

  app.get("/classes/:id/sharing", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    return c.json(sharingFor(db, classId, requireManage(db, classId, user).ownerId, user.id));
  });

  app.put("/classes/:id/sharing", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireManage(db, classId, user);
    const body = await readJson(c);
    const target = requireTarget(db, body.teacherId);
    const access = body.access;
    if (access !== null && access !== "view" && access !== "edit") throw new HttpError(400, "access muss \"view\", \"edit\" oder null sein.");
    const ownerId = transaction(db, () => {
      const info = requireManage(db, classId, user);
      // Freigaben hängen an der Betreuung (sie enden mit ihr), ohne betreuende Lehrkraft gibt es keine
      if (!info.ownerId) throw new HttpError(409, "Diese Klasse betreut noch niemand. Übergib sie zuerst an eine Lehrkraft.");
      if (target.id === info.ownerId) throw new HttpError(400, target.id === user.id ? "Das geht nicht für dich selbst." : `${target.name} betreut die Klasse schon.`);
      const before = get<{ access: string }>(db, "SELECT access FROM class_shares WHERE class_id = ? AND teacher_id = ?", classId, target.id)?.access ?? null;
      if (before === access) return info.ownerId;
      // Eine Freigabe zählt vor den Admin-Rechten (server/access.ts): Mit „Nur Einsicht“ für sich selbst hätte er weniger Rechte als vorher
      if (target.id === user.id && before === null) throw new HttpError(400, "Als Admin hast du schon Zugriff auf diese Klasse.");
      if (access === null) {
        run(db, "DELETE FROM class_shares WHERE class_id = ? AND teacher_id = ?", classId, target.id);
      } else {
        run(
          db,
          `INSERT INTO class_shares (class_id, teacher_id, access, granted_by, created_at) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(class_id, teacher_id) DO UPDATE SET access = excluded.access, granted_by = excluded.granted_by`,
          classId, target.id, access, user.id, new Date().toISOString(),
        );
      }
      protokoll(user, info, classId, access === null ? "klasse-teilen-beendet" : "klasse-geteilt", target.id);
      return info.ownerId;
    });
    return c.json(sharingFor(db, classId, ownerId, user.id));
  });

  app.post("/classes/:id/transfer", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireManage(db, classId, user);
    const target = requireTarget(db, (await readJson(c)).teacherId);
    transaction(db, () => {
      const info = requireManage(db, classId, user);
      if (target.id === info.ownerId) throw new HttpError(400, target.id === user.id ? "Das geht nicht für dich selbst." : `${target.name} betreut die Klasse schon.`);
      run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", target.id, classId);
      run(db, "DELETE FROM class_shares WHERE class_id = ? AND teacher_id = ?", classId, target.id);
      protokoll(user, info, classId, "klasse-uebergeben", target.id);
      if (info.ownerId) protokoll(user, info, classId, "klasse-abgenommen", info.ownerId);
    });
    return c.json(classInfoFor(db, classId, user));
  });

  return app;
}
