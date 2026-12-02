// Client für „Klasse gegen Klasse“ (Vertrag: packages/kern/src/shared/duel-types.ts, Ablauf: packages/kern/docs/CHALLENGES.md).
import { apiRequest as request } from "@app/src/api";
import type { DuelClassOption, DuelStanding, NewDuel, StudentDuelView, UpdateDuel } from "../../shared/duel-types";

const id = (value: string) => encodeURIComponent(value);

export const duelApi = {
  classes: () => request<DuelClassOption[]>("GET", "/api/duels/classes"),
  /** classId: nur Duelle dieser Klasse */
  list: (classId?: string) => request<DuelStanding[]>("GET", `/api/duels${classId ? "?classId=" + encodeURIComponent(classId) : ""}`),
  create: (body: NewDuel) => request<DuelStanding>("POST", "/api/duels", body),
  get: (duelId: string) => request<DuelStanding>("GET", `/api/duels/${id(duelId)}`),
  practicing: (duelId: string) => request<Record<string, number>>("GET", `/api/duels/${id(duelId)}/practicing`),
  update: (duelId: string, body: UpdateDuel) => request<DuelStanding>("PATCH", `/api/duels/${id(duelId)}`, body),
  accept: (duelId: string, classId: string) => request<DuelStanding>("POST", `/api/duels/${id(duelId)}/accept`, { classId }),
  decline: (duelId: string, classId: string) => request<DuelStanding>("POST", `/api/duels/${id(duelId)}/decline`, { classId }),
  /** geheime Phase auflösen (nur die einladende Lehrkraft); gilt für die Kinder sofort */
  reveal: (duelId: string) => request<DuelStanding>("POST", `/api/duels/${id(duelId)}/reveal`),
  end: (duelId: string) => request<DuelStanding>("POST", `/api/duels/${id(duelId)}/end`),
  remove: (duelId: string) => request<{ ok: true }>("DELETE", `/api/duels/${id(duelId)}`),
  mine: () => request<StudentDuelView[]>("GET", "/api/my-duels"),
};
