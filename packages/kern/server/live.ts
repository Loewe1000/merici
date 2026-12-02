// „Gerade aktiv“ für Lehrkräfte: wer übt gerade (laufende Runde) bzw. war eben noch online (Runde gerade abgeschlossen).
//
// Ohne Dauerverbindung und ohne neue Spalten – abgeleitet aus vorhandenen Zeitstempeln:
// - paused_rounds.updated_at: jede angefangene Runde wird ab der ersten Prüfung nach JEDER geprüften Aufgabe gesichert
//   (PUT /api/paused), Eingaben zwischendurch und beim Verlassen ebenso (PUT /api/paused/draft). finished_at IS NULL =
//   noch nicht abgeschlossen. Letzte Sicherung ≤ LIVE_MINUTES → „übt gerade“; ältere offene Runden gelten als
//   unterbrochen und erscheinen nicht.
// - results.created_at: abgeschlossene Runde ≤ LIVE_MINUTES (und keine laufende) → „online“.
// Keine IPs, keine Geräte, keine Sitzungsdaten. Sichtbar nur im Rahmen der Klassen, die die Lehrkraft sehen darf
// (Scope aus server/dashboard.ts bzw. requireClassAccess „view“ für eine Klasse).

import type { LiveActivity, LiveStudent } from "@app/src/shared/api-types.ts";
import type { Level } from "@app/src/content/types.ts";
import { all, get, type Db } from "@app/server/db.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { classScope, type Scope } from "./dashboard.ts";
import { DELETED_WORKSHEET_TITLE } from "@schule/kern/server/domain.ts";
import { sourceWithdrawn } from "@app/server/paused.ts";
import { activityLive } from "@schule/kern/server/activities.ts";

export const LIVE_MINUTES = 5;
const WINDOW_MS = LIVE_MINUTES * 60_000;

/** Stufe der aktuellen Aufgabe aus dem gesicherten Zustand (Übung: session.current.task.level), sonst undefined */
export function levelOfState(stateJson: string): Level | undefined {
  try {
    const state = JSON.parse(stateJson) as { session?: { current?: { task?: { level?: unknown } } | null; lastLevel?: unknown } };
    const level = state.session?.current?.task?.level ?? state.session?.lastLevel;
    return level === 1 || level === 2 || level === 3 ? level : undefined;
  } catch {
    return undefined;
  }
}

export interface LiveOptions {
  /** Demo-Modus: ausgedachte Demo-Kinder „üben gerade“ (nur users.origin = 'demo') */
  demo?: boolean;
}

export function liveActivity(db: Db, scope: Scope, catalog: BlockCatalog | undefined, now = new Date(), options: LiveOptions = {}): LiveActivity {
  const since = new Date(now.getTime() - WINDOW_MS).toISOString();
  const blockTitle = (id: string | null) => (id && catalog?.get(id)?.title) || id || "Übung";

  // Kinder im Rahmen samt Klasse (bei mehreren Klassen die alphabetisch erste; Hausaufgaben: die Klasse der Zuweisung)
  const kids = new Map<string, { name: string; origin: string | null; classes: { id: string; name: string }[] }>();
  for (const row of all<{ user_id: string; name: string; origin: string | null; class_id: string; class_name: string }>(
    db,
    `${scope.sql}
     SELECT st.user_id, u.name, u.origin, st.class_id, c.name AS class_name FROM st
     JOIN users u ON u.id = st.user_id JOIN classes c ON c.id = st.class_id
     ORDER BY c.name COLLATE NOCASE, c.id`,
    ...scope.params,
  )) {
    const kid = kids.get(row.user_id) ?? { name: row.name, origin: row.origin, classes: [] };
    kid.classes.push({ id: row.class_id, name: row.class_name });
    kids.set(row.user_id, kid);
  }
  const classOf = (userId: string, preferred: string | null) => {
    const list = kids.get(userId)?.classes ?? [];
    return list.find((c) => c.id === preferred) ?? list[0];
  };

  const out = new Map<string, LiveStudent>();

  // laufende Runden: offen, letzte Sicherung im Fenster (je Kind die neueste)
  const running = all<{ user_id: string; source: string; assignment_id: string | null; title: string; done: number; count: number; created_at: string; updated_at: string; state_json: string; class_id: string | null }>(
    db,
    `${scope.sql}
     SELECT p.user_id, p.source, p.assignment_id, p.title, p.done, p.count, p.created_at, p.updated_at, p.state_json, a.class_id
     FROM paused_rounds p LEFT JOIN assignments a ON a.id = p.assignment_id
     WHERE p.user_id IN (SELECT user_id FROM st) AND p.finished_at IS NULL AND p.updated_at >= ?
     ORDER BY p.updated_at DESC`,
    ...scope.params, since,
  );
  for (const row of running) {
    if (out.has(row.user_id)) continue;
    if (sourceWithdrawn(db, catalog, row.source)) continue;
    const kid = kids.get(row.user_id);
    const klass = classOf(row.user_id, row.class_id);
    if (!kid || !klass) continue;
    const count = Number(row.count);
    // Übungen mit nur einer Stufe haben keine Stufe, die man nennen müsste.
    const levelBlockId = row.source.startsWith("block:") ? row.source.slice(6)
      : row.assignment_id ? get<{ block_id: string | null }>(db, "SELECT block_id FROM assignments WHERE id = ?", row.assignment_id)?.block_id ?? undefined : undefined;
    const levelBlock = levelBlockId ? catalog?.get(levelBlockId) : undefined;
    const level = levelBlock && levelBlock.levels.length <= 1 ? undefined : levelOfState(row.state_json);
    const title = row.title || (row.source.startsWith("block:") ? blockTitle(row.source.slice(6)) : "Übung");
    out.set(row.user_id, {
      studentId: row.user_id, studentName: kid.name, classId: klass.id, className: klass.name, state: "uebt", at: row.updated_at, title,
      task: Math.min(count, Number(row.done) + 1), count, ...(level ? { level } : {}), ...(row.assignment_id ? { homework: true as const } : {}), startedAt: row.created_at,
    });
  }

  // weitere Aktivitäten (Kurse): ein frisch gesicherter Entwurf heißt „übt gerade“
  for (const row of activityLive(db, scope, since, "working")) {
    if (out.has(row.userId)) continue;
    const kid = kids.get(row.userId);
    const klass = classOf(row.userId, null);
    if (!kid || !klass) continue;
    out.set(row.userId, { studentId: row.userId, studentName: kid.name, classId: klass.id, className: klass.name, state: "uebt", at: row.at, title: row.title });
  }

  // gerade abgeschlossene Runden (ohne laufende): „online“
  const finished = all<{ user_id: string; created_at: string; kind: string; block_id: string | null; title: string | null; ws_title: string | null; class_id: string | null }>(
    db,
    `${scope.sql}
     SELECT r.user_id, r.created_at, r.kind, r.block_id, r.title, w.title AS ws_title, a.class_id
     FROM results r LEFT JOIN worksheets w ON w.id = r.worksheet_id LEFT JOIN assignments a ON a.id = r.assignment_id
     WHERE r.user_id IN (SELECT user_id FROM st) AND r.created_at >= ?
     ORDER BY r.created_at DESC, r.id DESC`,
    ...scope.params, since,
  );
  for (const row of finished) {
    if (out.has(row.user_id)) continue;
    const kid = kids.get(row.user_id);
    const klass = classOf(row.user_id, row.class_id);
    if (!kid || !klass) continue;
    const title = row.kind === "worksheet" ? (row.ws_title ?? row.title ?? DELETED_WORKSHEET_TITLE) : blockTitle(row.block_id);
    out.set(row.user_id, { studentId: row.user_id, studentName: kid.name, classId: klass.id, className: klass.name, state: "online", at: row.created_at, title });
  }

  // weitere Aktivitäten (Kurse): eben abgegeben und nichts anderes los → „online“
  for (const row of activityLive(db, scope, since, "online")) {
    const kid = kids.get(row.userId);
    const klass = classOf(row.userId, null);
    if (!kid || !klass) continue;
    const existing = out.get(row.userId);
    if (existing && (existing.state === "uebt" || existing.at >= row.at)) continue;
    out.set(row.userId, { studentId: row.userId, studentName: kid.name, classId: klass.id, className: klass.name, state: "online", at: row.at, title: row.title });
  }

  if (options.demo) addDemoLive(db, out, kids, classOf, blockTitle, now, catalog);

  const students = [...out.values()].sort((a, b) => (a.state === b.state ? b.at.localeCompare(a.at) : a.state === "uebt" ? -1 : 1));
  return { at: now.toISOString(), minutes: LIVE_MINUTES, students };
}

/** Übung der aktuellen Aufgabe einer laufenden Runde: aus dem gesicherten Zustand (auch bei Hausaufgaben, Plänen, Serien), sonst aus der Quelle */
export function blockOfRound(source: string, stateJson: string): string | null {
  try {
    const state = JSON.parse(stateJson) as { player?: { current?: { task?: { blockId?: unknown } } }; session?: { current?: { task?: { blockId?: unknown } } } };
    const id = state.player?.current?.task?.blockId ?? state.session?.current?.task?.blockId;
    if (typeof id === "string" && id) return id;
  } catch { /* unten: aus der Quelle */ }
  return source.startsWith("block:") ? source.slice(6) : null;
}

/**
 * Wer aus dieser Klasse übt gerade (IDs, nur für Zählungen: Challenge-Seiten und Kinderkarten zeigen nie, wer es ist). Dieselbe Regel
 * wie „Gerade aktiv“; eben fertig („online“) zählt nicht mit. `keep`: nur wer gerade an einer Übung sitzt, die dafür zählt (dieselbe
 * Regel wie die Punkte); Kurs-Entwürfe haben keine Übung und fallen dann weg.
 */
export function practicingNow(db: Db, classId: string, catalog: BlockCatalog | undefined, now = new Date(), options: LiveOptions & { keep?: ((key: string) => boolean) | null } = {}): Set<string> {
  const active = new Set(liveActivity(db, classScope(classId), catalog, now, options).students.filter((s) => s.state === "uebt").map((s) => s.studentId));
  const keep = options.keep;
  if (!keep || !active.size) return active;
  const since = new Date(now.getTime() - WINDOW_MS).toISOString();
  const ids = [...active];
  const newest = new Map<string, { source: string; state_json: string }>();
  for (const row of all<{ user_id: string; source: string; state_json: string }>(
    db,
    `SELECT user_id, source, state_json FROM paused_rounds WHERE finished_at IS NULL AND updated_at >= ? AND user_id IN (${ids.map(() => "?").join(", ")}) ORDER BY updated_at DESC`,
    since, ...ids,
  )) if (!newest.has(row.user_id)) newest.set(row.user_id, row);
  return new Set(ids.filter((id) => {
    const round = newest.get(id);
    // Demo-Kinder „üben“ ohne gesicherte Runde
    if (!round) return !!options.demo;
    const block = blockOfRound(round.source, round.state_json);
    return block !== null && keep(block);
  }));
}

/** Demo-Kinder, die im Demo-Modus „gerade üben“ (fortlaufend: alle 70 s eine Aufgabe weiter) bzw. eben fertig sind */
const DEMO_LIVE: { name: string; state: "uebt" | "online"; count: number; level: Level; offset: number }[] = [
  { name: "Lina K.", state: "uebt", count: 10, level: 2, offset: 0 },
  { name: "Nele W.", state: "uebt", count: 4, level: 1, offset: 1 },
  { name: "Emil S.", state: "uebt", count: 6, level: 1, offset: 3 },
  { name: "Mats B.", state: "online", count: 0, level: 3, offset: 0 },
];
const DEMO_STEP_MS = 70_000;

function addDemoLive(
  db: Db,
  out: Map<string, LiveStudent>,
  kids: Map<string, { name: string; origin: string | null; classes: { id: string; name: string }[] }>,
  classOf: (userId: string, preferred: string | null) => { id: string; name: string } | undefined,
  blockTitle: (id: string | null) => string,
  now: Date,
  catalog?: BlockCatalog,
) {
  const tick = Math.floor(now.getTime() / DEMO_STEP_MS);
  for (const demo of DEMO_LIVE) {
    const entry = [...kids.entries()].find(([, kid]) => kid.origin === "demo" && kid.name === demo.name);
    if (!entry || out.has(entry[0])) continue;
    const [userId, kid] = entry;
    const klass = classOf(userId, null);
    if (!klass) continue;
    // Übung: die zuletzt geübte des Kindes (passt zu „Zuletzt geübt“)
    const last = all<{ block_id: string | null }>(db, "SELECT block_id FROM results WHERE user_id = ? AND kind = 'block' ORDER BY created_at DESC, id DESC LIMIT 1", userId)[0];
    const title = blockTitle(last?.block_id ?? null);
    const demoLevel = (last?.block_id && catalog?.get(last.block_id)?.levels.length) === 1 ? undefined : demo.level;
    if (demo.state === "online") {
      out.set(userId, { studentId: userId, studentName: kid.name, classId: klass.id, className: klass.name, state: "online", at: new Date(now.getTime() - 2 * 60_000).toISOString(), title });
      continue;
    }
    const step = (tick + demo.offset) % demo.count;
    const lastAnswer = new Date(tick * DEMO_STEP_MS).toISOString();
    out.set(userId, {
      studentId: userId, studentName: kid.name, classId: klass.id, className: klass.name, state: "uebt", at: lastAnswer, title,
      task: step + 1, count: demo.count, ...(demoLevel ? { level: demoLevel } : {}), startedAt: new Date((tick - step) * DEMO_STEP_MS).toISOString(),
    });
  }
}
