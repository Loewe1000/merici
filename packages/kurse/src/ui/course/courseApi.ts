// Aufrufe der Kurs-API (server/course.ts). Antworten nennen die gewählte Figur (X-Figur) schon im Text.
import { apiRequest } from "@app/src/api";
import { getFigur } from "../../course/figur";
import type { Evaluation, Task, WorldState } from "../../course/engine";
import type { CourseAccessView, CourseCatalog, CourseProgressEntry, CourseStanding } from "../../shared/course-types";
import type { ServerDraft } from "./draftStore";

const headers = () => ({ "X-Figur": getFigur() });

export interface WorldRound { task: Task; worldToken: string; seed: number }
export interface Diagnostic { code: string; message: string; category: string; caseId?: string; nodeId?: string; line?: number }
export interface ConceptResult {
  id: string;
  answer?: string;
  correct: boolean | null;
  explanation: string;
  prompt?: string;
  options?: { id: string; label: string }[];
}
export interface SubmitResponse {
  repeated?: boolean;
  evaluation: Evaluation;
  result?: WorldState;
  attempt: { id: string; status: "success" | "fail" | "error"; diagnostics: Diagnostic[]; hintLevel: number };
  concept: ConceptResult | null;
  progress: CourseProgressEntry | null;
  access: CourseAccessView;
}

export const courseApi = {
  catalog: () => apiRequest<CourseCatalog>("GET", "/api/course?summary=1", undefined, { headers: headers() }),
  standing: () => apiRequest<CourseStanding>("GET", "/api/course/progress", undefined, { headers: headers() }),
  world: (taskId: string, version: number) => apiRequest<WorldRound>("POST", "/api/course/world", { taskId, version }, { headers: headers() }),
  draft: (taskId: string) => apiRequest<{ draft: ServerDraft | null }>("GET", `/api/course/draft/${encodeURIComponent(taskId)}`, undefined, { headers: headers() }),
  saveDraft: (taskId: string, body: Record<string, unknown>) => apiRequest<{ saved: true; updatedAt: string }>("PUT", `/api/course/draft/${encodeURIComponent(taskId)}`, body, { headers: headers() }),
  submit: (body: Record<string, unknown>) => apiRequest<SubmitResponse>("POST", "/api/course/submit", body, { headers: headers() }),
};

/** Kann ein erneuter Versuch helfen (kein Netz, Serverfehler, zu viele Anfragen)? */
export function isRetryable(error: unknown): boolean {
  const status = (error as { status?: number } | null)?.status;
  return status === 0 || status === 429 || (typeof status === "number" && status >= 500);
}
