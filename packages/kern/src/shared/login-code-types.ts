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
  /** nur mit Codes für alle Fächer (Paket 15): Das Kind ist zugeordnet, Nachdruck und Neu-Ausstellen ersetzen diesen Code durch einen für alle Fächer */
  wirdKontoCode?: boolean;
}

export interface LoginCodeClass {
  /** Kinder der Klasse, nach Namen sortiert */
  students: { id: string; name: string }[];
  /** offene Codes (ohne den Code selbst; anzeigen über POST …/show) */
  open: LoginCodeOpen[];
  /** nur im gemeinsamen Container mit Konto-Sitzung: Codes für alle Fächer (Paket 15) */
  konto?: KontoCodesKlasse;
}

/** Codes für alle Fächer (Code der Konto-Person) aus Sicht der Lehrkraft */
export interface KontoCodesKlasse {
  /** Ablauf eines heute ausgestellten Codes (Ende des Schuljahres) */
  ablauf: string;
  /** je Kind (users.id in diesem Fach) */
  kinder: Record<string, KontoCodeKindSicht>;
}

export interface KontoCodeKindSicht {
  /** ein Code für alle Fächer ist möglich (das Kind hat sich schon einmal über den Anbieter angemeldet) */
  moeglich: boolean;
  /** der eigene gültige Code */
  eigener: { id: string; ausgestelltAm: string; laeuftAb: string; zuletztGenutzt: string | null; anzeigbar: boolean } | null;
  /** gültige Codes anderer Lehrkräfte: nur Zahl und Fächer */
  weitere: { anzahl: number; faecher: string[] };
}

export interface LoginCodeCreated {
  expiresAt: string;
  reusable: boolean;
  codes: { studentId: string; name: string; code: string }[];
  /** Codes für alle Fächer (Karte „Merici“, Anmeldung auf der Startseite) */
  alleFaecher?: boolean;
  /** Kinder, für die kein Code für alle Fächer möglich war (noch nie über den Anbieter angemeldet) */
  ohneKonto?: { studentId: string; name: string }[];
}

/** offene Codes erneut angezeigt (POST /login-codes/classes/:id/show) */
export interface LoginCodeShown {
  codes: { id: string; studentId: string; name: string; code: string; expiresAt: string; reusable: boolean; alleFaecher?: boolean }[];
  /** offene Codes, von denen nur der Hash da ist (vor der Verschlüsselung erzeugt) */
  missing: number;
  /** so viele Codes nur für dieses Fach wurden dabei durch Codes für alle Fächer ersetzt (Paket 15); die alten gelten nicht mehr */
  ersetzt?: number;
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
