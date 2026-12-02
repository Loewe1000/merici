// Einladungen (kern/server/invitations.ts, nur mit EINLADUNGEN=true): Antworten für die Verwaltung und die Anmeldeseite.

export type InvitationRole = "teacher" | "student";

/** offen = noch nicht eingelöst; eingeloest = an ein Konto gebunden und gültig */
export type InvitationStatus = "offen" | "eingeloest" | "abgelaufen" | "zurueckgezogen";

export interface InvitationEntry {
  id: string;
  role: InvitationRole;
  label: string;
  /** nur Kind: Klasse (null, wenn es sie nicht mehr gibt) */
  classId: string | null;
  className: string | null;
  /** Name aus der Einladung (nur Kind, freiwillig) */
  presetName: string | null;
  /** Name des Kontos, an das der Code gebunden ist */
  userName: string | null;
  status: InvitationStatus;
  /** schon einmal eingelöst (auch wenn danach abgelaufen oder zurückgezogen) */
  redeemed: boolean;
  createdAt: string;
  expiresAt: string;
  redeemedAt: string | null;
  lastUsedAt: string | null;
}

export interface InvitationList {
  invitations: InvitationEntry[];
  /** Klassen für Kinder-Einladungen, nach Namen sortiert */
  classes: { id: string; name: string }[];
  /** Ablauf höchstens so viele Tage ab heute */
  maxDays: number;
}

export interface InvitationCreated {
  role: InvitationRole;
  label: string;
  className: string | null;
  expiresAt: string;
  /** Codes im Klartext: nur in dieser Antwort */
  codes: { id: string; code: string; name: string | null }[];
}

/** Antwort auf POST /api/invitation */
export type InvitationRedeemed =
  | { ok: true; created: boolean }
  /** gültiger Code, erstes Einlösen: Name fehlt noch */
  | { needName: true; role: InvitationRole };
