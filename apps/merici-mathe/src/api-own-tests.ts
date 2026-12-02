// Client für die Probearbeit der Kinder (Vertrag: packages/kern/src/shared/own-tests.ts, Plan: docs/PROBEARBEIT-PLAN.md).
import type { NewOwnTest, NewOwnTestRun, OwnTest, OwnTestRun, OwnTestSummary, SaveOwnTestRun, SubmitOwnTestRun } from "@schule/kern/src/shared/own-tests";
import type { Task } from "./content/types";
import type { CheckLog } from "./shared/api-types";
import { apiRequest as request } from "./api";

/** Probearbeit mit den Typen dieser App: Aufgaben als Task, je Schritt ein CheckLog */
export type ProbeTest = OwnTest<Task, CheckLog>;
export type ProbeRunData = OwnTestRun<Task, CheckLog>;

const id = (value: string) => encodeURIComponent(value);

export const ownTestsApi = {
  list: () => request<{ tests: OwnTestSummary[] }>("GET", "/api/my-tests"),
  get: (testId: string) => request<ProbeTest>("GET", `/api/my-tests/${id(testId)}`),
  create: (body: NewOwnTest<Task>) => request<ProbeTest>("POST", "/api/my-tests", body),
  rename: (testId: string, title: string) => request<unknown>("PATCH", `/api/my-tests/${id(testId)}`, { title }),
  remove: (testId: string) => request<unknown>("DELETE", `/api/my-tests/${id(testId)}`),
  startRun: (testId: string, body: NewOwnTestRun<Task>) => request<ProbeTest>("POST", `/api/my-tests/${id(testId)}/runs`, body),
  saveRun: (testId: string, runId: string, body: SaveOwnTestRun<CheckLog>) => request<unknown>("PUT", `/api/my-tests/${id(testId)}/runs/${id(runId)}`, body),
  submitRun: (testId: string, runId: string, body: SubmitOwnTestRun<CheckLog>) => request<ProbeTest>("POST", `/api/my-tests/${id(testId)}/runs/${id(runId)}/submit`, body),
};
