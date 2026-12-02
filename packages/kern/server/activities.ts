// Abfragen der Aktivitäten-Registry für Kern-Dateien (dashboard, live, admin-school, praise, app). Siehe activity-registry.ts.
// Der Import der App-Weiche meldet die Aktivitäten der App an (Merici Informatik: Kurse); in Merici Mathe und Merici Physik ist sie leer.
import "@app/server/activities.app.ts";
import { activities, type ActivityLiveRow, type ActivityRecentRow, type ActivityScope } from "./activity-registry.ts";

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
