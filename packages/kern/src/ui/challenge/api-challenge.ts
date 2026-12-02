// Client für Challenges (Vertrag: packages/kern/src/shared/challenge-types.ts, Ablauf: packages/kern/docs/CHALLENGES.md).
import { apiRequest as request } from "@app/src/api";
import type {
  ChallengeStanding, ClassChallengePrefs, NewChallenge, StudentChallengeView, TeamIcon, TeamsUpdate, UpdateChallenge, KidChallengeState, KidBlockCount } from "../../shared/challenge-types";

const id = (value: string) => encodeURIComponent(value);

export const challengeApi = {
  // Lehrkraft
  prefs: (classId: string) => request<ClassChallengePrefs>("GET", `/api/classes/${id(classId)}/challenge-prefs`),
  setPrefs: (classId: string, prefs: ClassChallengePrefs) => request<ClassChallengePrefs>("PUT", `/api/classes/${id(classId)}/challenge-prefs`, prefs),
  /** classId: nur Challenges dieser Klasse (Karte „Challenge läuft“) */
  list: (classId?: string) => request<ChallengeStanding[]>("GET", `/api/challenges${classId ? "?classId=" + id(classId) : ""}`),
  create: (body: NewChallenge) => request<ChallengeStanding>("POST", "/api/challenges", body),
  get: (challengeId: string) => request<ChallengeStanding>("GET", `/api/challenges/${id(challengeId)}`),
  kidStates: (classId: string, studentId: string) => request<KidChallengeState[]>("GET", `/api/classes/${id(classId)}/students/${id(studentId)}/challenge-status`),
  practicing: (challengeId: string) => request<Record<string, number>>("GET", `/api/challenges/${id(challengeId)}/practicing`),
  update: (challengeId: string, body: UpdateChallenge) => request<ChallengeStanding>("PATCH", `/api/challenges/${id(challengeId)}`, body),
  shuffle: (challengeId: string) => request<ChallengeStanding>("POST", `/api/challenges/${id(challengeId)}/shuffle`),
  setTeams: (challengeId: string, body: TeamsUpdate) => request<ChallengeStanding>("PUT", `/api/challenges/${id(challengeId)}/teams`, body),
  start: (challengeId: string) => request<ChallengeStanding>("POST", `/api/challenges/${id(challengeId)}/start`),
  /** geheime Phase: Lehrkraft deckt auf (gilt sofort für die Kinder) */
  reveal: (challengeId: string) => request<ChallengeStanding>("POST", `/api/challenges/${id(challengeId)}/reveal`),
  end: (challengeId: string) => request<ChallengeStanding>("POST", `/api/challenges/${id(challengeId)}/end`),
  remove: (challengeId: string) => request<{ ok: true }>("DELETE", `/api/challenges/${id(challengeId)}`),
  // Kind
  mine: () => request<StudentChallengeView[]>("GET", "/api/my-challenges"),
  /** Player: zählen diese Übungen gerade? */
  blockCounts: (blockIds: readonly string[]) => request<KidBlockCount[]>("GET", `/api/my-count?blocks=${blockIds.map(id).join(",")}`),
  join: (challengeId: string, teamId: string) => request<StudentChallengeView>("POST", `/api/challenges/${id(challengeId)}/join`, { teamId }),
  reroll: (challengeId: string, teamId: string) => request<StudentChallengeView>("POST", `/api/challenges/${id(challengeId)}/teams/${id(teamId)}/reroll`),
  // beide
  teamName: (grade: number) => request<{ name: string; icon: TeamIcon }>("GET", `/api/team-name?grade=${grade}`),
};
