// Abfragen der Aktivitäten-Registry für Kern-Dateien (dashboard, live, admin-school, praise, app). Siehe activity-registry.ts.
// Der Import der App-Weiche meldet die Aktivitäten der App an (Merici Informatik: Kurse); in Merici Mathe und Merici Physik ist sie leer.
import "@app/server/activities.app.ts";
import { activities, type ActivityGenutzt, type ActivityLiveRow, type ActivityRecentRow, type ActivityScope } from "./activity-registry.ts";

export type { Activity, ActivityLiveRow, ActivityRecentRow, ActivityScope } from "./activity-registry.ts";

export const activityRoutes = (deps: { db: unknown; config: unknown; secret: unknown }) => activities().flatMap((a) => a.routes?.(deps) ?? []);

export const activityRecent = (db: unknown, scope: ActivityScope, since: string, limit: number): ActivityRecentRow[] =>
  activities().flatMap((a) => a.recent?.(db, scope, since, limit) ?? []);

/** SQL-Teile "SELECT user_id FROM … >= ?" der Aktivitäten (je ein Platzhalter für den Zeitpunkt) */
export const activityActiveSql = (): string[] => activities().flatMap((a) => (a.activeUsersSql ? [a.activeUsersSql] : []));

export const activityDays = (db: unknown, scope: ActivityScope, since: string) => {
  const parts = activities().flatMap((a) => (a.days ? [a.days(db, scope, since)] : []));
  return { touches: parts.flatMap((p) => p.touches), solved: parts.flatMap((p) => p.solved), any: parts.length > 0 };
};

export const activityDashboardExtra = (db: unknown, scope: ActivityScope, now: Date, level: "teacher" | "class"): Record<string, unknown> =>
  Object.assign({}, ...activities().map((a) => a.dashboardExtra?.(db, scope, now, level) ?? {}));

export const activityLive = (db: unknown, scope: ActivityScope, since: string, kind: "working" | "online"): ActivityLiveRow[] =>
  activities().flatMap((a) => a.live?.[kind]?.(db, scope, since) ?? []);

/** null = keine Aktivität zählt gelöste Einheiten (dann gibt der Schulüberblick keine Felder dazu aus) */
export const activitySolvedSince = (db: unknown, since: string): string[] | null => {
  const parts = activities().flatMap((a) => (a.solvedSince ? [a.solvedSince(db, since)] : []));
  return parts.length ? parts.flat() : null;
};

export const activityPraise = (db: unknown, studentId: string, now: Date, done?: ReadonlySet<string>): unknown[] =>
  activities().flatMap((a) => { const r = a.praise?.(db, studentId, now, done); return r ? [r] : []; });

/** Kennzahlen (Paket 10b): SQL-Teile `SELECT user_id, tag … >= ?` (je ein Platzhalter für den Beginn) der Aktivitäten */
export const activityAktivTageSql = (): string[] => activities().flatMap((a) => (a.aktivTageSql ? [a.aktivTageSql] : []));

/** Kennzahlen (Paket 10b): Zuweisungen und aktive Kinder aller zusätzlichen Aktivitäten (Kurse, Spiele) in einer Klasse seit `since` */
export const activityGenutzt = (db: unknown, classId: string, since: string): ActivityGenutzt =>
  activities().reduce<ActivityGenutzt>((sum, a) => {
    // fehlt die Tabelle einer Aktivität (noch nie benutzt, z. B. game_results vor dem ersten Spiel), zählt sie nichts
    let r: ActivityGenutzt | undefined;
    try { r = a.genutzt?.(db, classId, since); } catch { r = undefined; }
    return r ? { zuweisungen: sum.zuweisungen + r.zuweisungen, kinder: sum.kinder + r.kinder } : sum;
  }, { zuweisungen: 0, kinder: 0 });
