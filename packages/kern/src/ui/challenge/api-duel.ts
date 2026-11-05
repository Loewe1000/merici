// Client für „Klasse gegen Klasse“ (Vertrag: packages/kern/src/shared/duel-types.ts, Ablauf: packages/kern/docs/CHALLENGES.md).
import { apiRequest as request } from "@app/src/api";
import type { DuelClassOption, DuelStanding, NewDuel, StudentDuelView } from "../../shared/duel-types";

const id = (value: string) => encodeURIComponent(value);

export const duelApi = {
  classes: () => request<DuelClassOption[]>("GET", "/api/duels/classes"),
  list: () => request<DuelStanding[]>("GET", "/api/duels"),
  create: (body: NewDuel) => request<DuelStanding>("POST", "/api/duels", body),
  get: (duelId: string) => request<DuelStanding>("GET", `/api/duels/${id(duelId)}`),
  accept: (duelId: string, classId: string) => request<DuelStanding>("POST", `/api/duels/${id(duelId)}/accept`, { classId }),
  decline: (duelId: string, classId: string) => request<DuelStanding>("POST", `/api/duels/${id(duelId)}/decline`, { classId }),
  end: (duelId: string) => request<DuelStanding>("POST", `/api/duels/${id(duelId)}/end`),
  remove: (duelId: string) => request<{ ok: true }>("DELETE", `/api/duels/${id(duelId)}`),
  mine: () => request<StudentDuelView[]>("GET", "/api/my-duels"),
};
