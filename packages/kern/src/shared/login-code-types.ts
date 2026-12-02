// Anmeldecodes (kern/server/login-codes.ts): Antworten für die Lehrkraft-Ansicht.

export interface LoginCodeOpen {
  id: string;
  studentId: string;
  createdAt: string;
  expiresAt: string;
  /** Dauercode: mehrfach gültig bis zum Ablauf */
  reusable: boolean;
  /** letzte Anmeldung mit dem Dauercode */
  lastUsedAt: string | null;
}

export interface LoginCodeClass {
  /** Kinder der Klasse, nach Namen sortiert */
  students: { id: string; name: string }[];
  /** offene Codes (nur Zeitpunkte, der Code selbst steht nirgends mehr) */
  open: LoginCodeOpen[];
}

export interface LoginCodeCreated {
  expiresAt: string;
  reusable: boolean;
  codes: { studentId: string; name: string; code: string }[];
}
