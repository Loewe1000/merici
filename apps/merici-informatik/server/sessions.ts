// Sitzungen dieser App. Sitzung, Cookie, Admin-Prüfung (`createSession`, `loadSession`, `destroySession`, `isAdmin` …) sind in allen
// vier Apps gleich und liegen im Kern (packages/kern/server/sessions.ts); hier bleibt, was je App verschieden ist: `toApiUser`.

import { freiRegelFuerUser } from "@schule/kern/server/class-free-practice.ts";
import { all, get, type Db, type UserRow } from "./db.ts";
import type { TeacherRight, TextFont, TourState, User } from "../src/shared/api-types.ts";
import { nameGuardForClasses } from "@schule/kern/server/name-guard.ts";
import { isAdmin, type AdminOptions } from "@schule/kern/server/sessions.ts";
import { kontoPrefs, vereinigt } from "@schule/kern/server/konto/person-einstellung.ts";

export {
  ADMIN_ROLE_SQL, SESSION_COOKIE, cleanupExpired, createSession, destroySession, isAdmin, loadSession,
  type AdminOptions, type SessionOptions,
} from "@schule/kern/server/sessions.ts";

export function toApiUser(db: Db, user: UserRow, admin?: AdminOptions): User {
  const classIds = all<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ? ORDER BY created_at", user.id).map((r) => r.class_id);
  const grades = all<{ grade: number }>(db, "SELECT DISTINCT COALESCE(c.grade_override, c.grade) AS grade FROM memberships m JOIN classes c ON c.id = m.class_id WHERE m.user_id = ? AND COALESCE(c.grade_override, c.grade) IS NOT NULL ORDER BY 1", user.id).map((r) => Number(r.grade));
  const mcp = user.role === "teacher" && Boolean(get(db, "SELECT 1 FROM user_roles WHERE user_id = ? AND role = 'mcp'", user.id));
  const rights = user.role === "teacher" ? all<{ right_key: TeacherRight }>(db, "SELECT right_key FROM teacher_rights WHERE user_id = ? AND right_key = 'review' ORDER BY right_key", user.id).map((r) => r.right_key) : [];
  // Namenssperre für Aufgaben: nur die gesperrten fiktiven Namen, keine echten (server/name-guard.ts)
  const nameGuard = user.role === "student" ? nameGuardForClasses(db, classIds) : [];
  // Einstieg (Tour): Schüler:innen und Lehrkräfte; ohne Zeile = noch nie angeboten
  const tour = get<{ state: TourState }>(db, "SELECT state FROM onboarding_tour WHERE user_id = ?", user.id)?.state ?? null;
  // Einstellungen für alle Fächer (Paket 17.5): mit Konto-Zuordnung zuerst die Konto-Ebene, sonst user_prefs
  const konto = kontoPrefs(db, user.id);
  // Schrift: nur wenn gewählt (sonst Standard im Client)
  const textFont = (konto?.werte.textFont as TextFont | undefined) ?? get<{ text_font: TextFont | null }>(db, "SELECT text_font FROM user_prefs WHERE user_id = ?", user.id)?.text_font ?? null;
  const seenRaw = get<{ tours_seen: string | null }>(db, "SELECT tours_seen FROM user_prefs WHERE user_id = ?", user.id)?.tours_seen;
  let toursSeen: string[] = [];
  try { const v = seenRaw ? JSON.parse(seenRaw) : []; if (Array.isArray(v)) toursSeen = v.filter((x): x is string => typeof x === "string"); } catch { /* leer */ }
  if (user.role === "teacher") toursSeen = vereinigt(toursSeen, konto?.toursSeen);
  // Ton aus dem Konto immer mitschicken (null = gilt nicht oder nicht mehr): sonst bliebe ein früherer Wert auf dem Gerät stehen (globalePrefs.ts)
  // „Frei üben“ je Klasse: nur Kinder, nur wenn die Klasse etwas einschränkt
  const freiUeben = freiRegelFuerUser(db, user);
  return { id: user.id, name: user.name, role: user.role, classIds, grades, ...(freiUeben ? { freiUeben } : {}), ...(textFont && textFont !== "standard" ? { textFont } : {}), ...(toursSeen.length ? { toursSeen } : {}), ...(konto?.prefsGlobal.length ? { prefsGlobal: konto.prefsGlobal, prefsKennung: konto.kennung } : {}), ton: (konto?.werte.ton as "an" | "aus" | undefined) ?? null, tour, ...(admin && isAdmin(user, admin) ? { isAdmin: true } : {}), ...(rights.length ? { rights } : {}), ...(mcp ? { mcp: true } : {}), ...(nameGuard.length ? { nameGuard } : {}) };
}
