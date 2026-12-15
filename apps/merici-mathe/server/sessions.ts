// Sitzungen dieser App. Sitzung, Cookie, Admin-Prüfung (`createSession`, `loadSession`, `destroySession`, `isAdmin` …) sind in allen
// vier Apps gleich und liegen im Kern (packages/kern/server/sessions.ts); hier bleibt, was je App verschieden ist: `toApiUser`.

import { all, get, type Db, type UserRow } from "./db.ts";
import type { FormulaNotation, MathFont, PadLayout, TeacherRight, TextFont, TourState, User } from "../src/shared/api-types.ts";
import { cleanMethodPrefs, type CalcMethodPrefs } from "@schule/luecken/src/content/methods.ts";
import { nameGuardForClasses } from "@schule/kern/server/name-guard.ts";
import { personNiveau } from "./access.ts";
import { freiRegelFuerUser, knobelFreiFuerUser } from "@schule/kern/server/class-free-practice.ts";
import { isAdmin, type AdminOptions } from "@schule/kern/server/sessions.ts";
import { kontoPrefs, vereinigt } from "@schule/kern/server/konto/person-einstellung.ts";

export {
  ADMIN_ROLE_SQL, SESSION_COOKIE, cleanupExpired, createSession, destroySession, isAdmin, loadSession,
  type AdminOptions, type SessionOptions,
} from "@schule/kern/server/sessions.ts";

/** user_prefs.calc_methods (JSON) → gültige Wahl; kaputte/fremde Werte fallen weg */
export function parseCalcMethods(raw: string | null | undefined): CalcMethodPrefs {
  if (!raw) return {};
  try { return cleanMethodPrefs(JSON.parse(raw)); } catch { return {}; }
}

export function toApiUser(db: Db, user: UserRow, admin?: AdminOptions): User {
  const classIds = all<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ? ORDER BY created_at", user.id).map((r) => r.class_id);
  const grades = all<{ grade: number }>(db, "SELECT DISTINCT COALESCE(c.grade_override, c.grade) AS grade FROM memberships m JOIN classes c ON c.id = m.class_id WHERE m.user_id = ? AND COALESCE(c.grade_override, c.grade) IS NOT NULL ORDER BY 1", user.id).map((r) => Number(r.grade));
  const mcp = user.role === "teacher" && Boolean(get(db, "SELECT 1 FROM user_roles WHERE user_id = ? AND role = 'mcp'", user.id));
  // Namenssperre für Aufgaben: nur die gesperrten fiktiven Namen, keine echten (server/name-guard.ts)
  const nameGuard = user.role === "student" ? nameGuardForClasses(db, classIds) : [];
  // Einstieg (Tour): Schüler:innen und Lehrkräfte; ohne Zeile = noch nie angeboten
  const tour = get<{ state: TourState }>(db, "SELECT state FROM onboarding_tour WHERE user_id = ?", user.id)?.state ?? null;
  // Einstellungen für alle Fächer (Paket 17.5): mit Konto-Zuordnung zuerst die Konto-Ebene, sonst user_prefs
  const konto = kontoPrefs(db, user.id);
  // Tastenfeld-Anordnung: nur wenn gewählt (sonst gilt der Standard im Client)
  const padLayout = (konto?.werte.padLayout as PadLayout | undefined) ?? get<{ pad_layout: PadLayout | null }>(db, "SELECT pad_layout FROM user_prefs WHERE user_id = ?", user.id)?.pad_layout ?? null;
  // Formelschrift: nur wenn gewählt (sonst Standard im Client)
  const textFont = (konto?.werte.textFont as TextFont | undefined) ?? get<{ text_font: TextFont | null }>(db, "SELECT text_font FROM user_prefs WHERE user_id = ?", user.id)?.text_font ?? null;
  const mathFont = (konto?.werte.mathFont as MathFont | undefined) ?? get<{ math_font: MathFont | null }>(db, "SELECT math_font FROM user_prefs WHERE user_id = ?", user.id)?.math_font ?? null;
  const formulaNotation = user.role === "teacher" ? (konto?.werte.formulaNotation as FormulaNotation | undefined) ?? get<{ formula_notation: FormulaNotation | null }>(db, "SELECT formula_notation FROM user_prefs WHERE user_id = ?", user.id)?.formula_notation ?? null : null;
  const seenRaw = get<{ tours_seen: string | null }>(db, "SELECT tours_seen FROM user_prefs WHERE user_id = ?", user.id)?.tours_seen;
  let toursSeen: string[] = [];
  try { const v = seenRaw ? JSON.parse(seenRaw) : []; if (Array.isArray(v)) toursSeen = v.filter((x): x is string => typeof x === "string"); } catch { /* leer */ }
  if (user.role === "teacher") toursSeen = vereinigt(toursSeen, konto?.toursSeen);
  const rights = user.role === "teacher" ? all<{ right_key: TeacherRight }>(db, "SELECT right_key FROM teacher_rights WHERE user_id = ? ORDER BY right_key", user.id).map((r) => r.right_key) : [];
  const niveau = user.role === "student" ? personNiveau(db, user.id) : null;
  // „Frei üben“ je Klasse: nur wenn eingeschränkt (sonst alles frei)
  const freiUeben = freiRegelFuerUser(db, user);
  const knobelFrei = knobelFreiFuerUser(db, user);
  // Rechenverfahren: nur Schüler:innen, nur gewählte Rechenarten (fehlend = noch nicht gefragt → Standard im Client)
  const calcMethods = user.role === "student" ? parseCalcMethods(get<{ calc_methods: string | null }>(db, "SELECT calc_methods FROM user_prefs WHERE user_id = ?", user.id)?.calc_methods) : {};
  return { id: user.id, name: user.name, role: user.role, classIds, grades, ...(niveau ? { niveau } : {}), ...(freiUeben ? { freiUeben } : {}), ...(knobelFrei ? { knobelFrei } : {}), ...(padLayout ? { padLayout } : {}), ...(mathFont ? { mathFont } : {}), ...(textFont && textFont !== "standard" ? { textFont } : {}), ...(formulaNotation ? { formulaNotation } : {}), ...(toursSeen.length ? { toursSeen } : {}), ...(konto?.prefsGlobal.length ? { prefsGlobal: konto.prefsGlobal, prefsKennung: konto.kennung } : {}), tour, ...(admin && isAdmin(user, admin) ? { isAdmin: true } : {}), ...(rights.length ? { rights } : {}), ...(mcp ? { mcp: true } : {}), ...(nameGuard.length ? { nameGuard } : {}), ...(Object.keys(calcMethods).length ? { calcMethods } : {}) };
}
