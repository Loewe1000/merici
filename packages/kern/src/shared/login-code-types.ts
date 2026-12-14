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
  /** lässt sich erneut anzeigen (verschlüsselt gespeichert; ältere Codes nur als Hash) */
  viewable: boolean;
}

export interface LoginCodeClass {
  /** Kinder der Klasse, nach Namen sortiert */
  students: { id: string; name: string }[];
  /** offene Codes (ohne den Code selbst; anzeigen über POST …/show) */
  open: LoginCodeOpen[];
}

export interface LoginCodeCreated {
  expiresAt: string;
  reusable: boolean;
  codes: { studentId: string; name: string; code: string }[];
}

/** offene Codes erneut angezeigt (POST /login-codes/classes/:id/show) */
export interface LoginCodeShown {
  codes: { id: string; studentId: string; name: string; code: string; expiresAt: string; reusable: boolean }[];
  /** offene Codes, von denen nur der Hash da ist (vor der Verschlüsselung erzeugt) */
  missing: number;
}

/** Verwaltung → Anmeldung: Adressen mit mehr erlaubten Fehlversuchen beim Code-Einlösen (kern/server/code-throttle.ts) */
export interface CodeIpState {
  ips: string[];
  /** Adresse dieser Anfrage, wie der Server sie sieht */
  yourIp: string;
  yourIpTrusted: boolean;
  /** 127.0.0.1, ::1, Docker-Netz: dann ist TRUST_PROXY_HOPS vermutlich falsch */
  yourIpLooksLikeProxy: boolean;
  limits: { perIp: number; perTrustedIp: number; total: number; minutes: number; max: number };
}
