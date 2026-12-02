// API-Aufrufe der Simulations-Kurse für Kinder (Server: packages/kurse/server/course-client-progress.ts, /api/simkurs/progress).
// Eigene kleine Anfrage nach dem Muster von src/api.ts (Cookie, X-MM-User), aber ohne den 401-Handler: ein Gast oder eine
// abgelaufene Sitzung ist hier kein Fehler, die Kurse laufen dann mit dem lokalen Speicher weiter.
import { currentSessionEpoch, userHeaders } from "../../api";

/** Stand eines Levels auf dem Server (Form wie ClientCourseProgress) */
export interface ServerLevelStand {
  taskId: string;
  version: number;
  completed: boolean;
  completedAt: string | null;
  attempts: number;
  bestSteps: number | null;
  hintLevelMax: number;
  conceptOk: boolean | null;
  /** Index der gewählten Antwort der Verständnisfrage (Kursdefinition); älterer Server: fehlt */
  conceptAnswer?: number | null;
}

/** Freigaben des Kindes (Form wie CourseAccess) */
export interface KursZugang {
  /** all: alles offen; released: nur Freigaben der Lehrkraft */
  mode: "all" | "released";
  openBy?: "teacher" | "demo" | "default";
  releasedTaskIds: string[];
  unlockedTaskIds: string[];
  visibleChapterIds: string[];
  visibleCourseIds: string[];
  /** Kurse mit offenem freien Experimentieren (Labor); fehlt bei altem Server */
  openLabCourseIds?: string[];
  locked: Record<string, "not_released" | "sequence">;
}

export interface KursStandAntwort { progress: ServerLevelStand[]; access: KursZugang }

export interface StandMeldung { geschafft: boolean; versuche: number; tipps: number; verstanden?: boolean; antwort?: number }

export type SendeErgebnis = "ok" | "gesperrt" | "fehler";

const istZugang = (v: unknown): v is KursZugang => !!v && typeof v === "object" && Array.isArray((v as KursZugang).releasedTaskIds) && Array.isArray((v as KursZugang).visibleCourseIds);

/** Stand und Freigaben laden; null = nicht angemeldet, Server nicht erreichbar oder unerwartete Antwort (dann lokal weiter) */
export async function ladeKursStand(): Promise<KursStandAntwort | null> {
  try {
    const response = await fetch("/api/simkurs/progress", { credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json", ...userHeaders() } });
    if (!response.ok || !(response.headers.get("content-type") ?? "").includes("application/json")) return null;
    const data = (await response.json()) as Partial<KursStandAntwort>;
    if (!Array.isArray(data.progress) || !istZugang(data.access)) return null;
    return { progress: data.progress, access: data.access };
  } catch { return null; }
}

/** Stand eines Levels melden. `gesperrt` (403): nicht wiederholen. `fehler`: später erneut versuchen */
export async function sendeLevelStand(levelId: string, stand: StandMeldung, epoche: number = currentSessionEpoch()): Promise<SendeErgebnis> {
  if (epoche !== currentSessionEpoch()) return "gesperrt"; // anderes Kind am Gerät: nichts mehr senden
  try {
    const response = await fetch(`/api/simkurs/progress/${encodeURIComponent(levelId)}`, {
      method: "PUT", credentials: "same-origin", keepalive: true,
      headers: { Accept: "application/json", "Content-Type": "application/json", ...userHeaders() },
      body: JSON.stringify(stand),
    });
    if (response.ok) return "ok";
    if (response.status === 403 || response.status === 404 || response.status === 400) return "gesperrt";
    return "fehler";
  } catch { return "fehler"; }
}
