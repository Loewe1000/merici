// Typen der fachunabhängigen Verwaltung (Paket 17), gemeinsam für Server (packages/kern/server/konto/verwaltung-*.ts) und Oberfläche
// (packages/kern/src/ui/verwaltung/).

/** offene Rückmeldungen eines Fachs (Tabelle reports, Status „neu“) und Prüfungen mit offenem Problem (task_reviews, Status „problem“) */
export interface FachZahlen { meldungen: number; vorschlaege: number; feedback: number; pruefungen: number }

export interface RollenDerPerson {
  fach: string;
  /** die Konto-Person hat in diesem Fach eine Fach-Person */
  zugeordnet: boolean;
  lehrkraft: boolean;
  admin: boolean;
  /** nur für Fach-Admins und (Beleg rollen-plattform) Plattform-Admins */
  zahlen?: FachZahlen;
  /** eigene Rollen in diesem Fach (Paket 17.2: „admin“, Fachrechte, „mcp“), nur für Lehrkräfte und nur, wenn das Fach seine Rollen registriert hat */
  rollen?: string[];
  /** Admin aus der Betreibereinstellung (nicht entziehbar) */
  adminBetrieb?: boolean;
}

export type FachRollenStatus = "ok" | "nicht-erreichbar";
export interface FachRollen extends Omit<RollenDerPerson, "fach"> { fach: string; status: FachRollenStatus }

/** Einträge des Menüs der Verwaltung (Adressen in packages/kern/src/ui/verwaltung/adressen.ts) */
export type VerwaltungsMenue = "konten" | "klassenleitung" | "uebersicht" | "fach" | "mein-zugang" | "version";

/** Antwort von GET /api/verwaltung/ich */
export interface VerwaltungIch {
  angemeldet: boolean;
  lehrkraft: boolean;
  plattformAdmin: boolean;
  ansichtAdmin: boolean;
  schulzahlen: boolean;
  klassenleitungen: string[];
  /** Zahl der gültig aktiven Einzelkind-Rechte */
  einzelkinder: number;
  frisch: boolean;
  zweitbestaetigung: boolean;
  menue: VerwaltungsMenue[];
  faecher: FachRollen[];
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Rollen je Fach (Paket 17.2)

/** Namen der Rollen (Sie-Form in Mitteilungen: „In Physik wurde Ihnen das Recht Prüfen erteilt.“); unbekannte Schlüssel zeigen sich selbst */
export const ROLLEN_NAME: Record<string, string> = {
  admin: "Fach-Admin", review: "Prüfen", author: "Schreiben", moderator: "Moderieren", topics: "Themen", mcp: "MCP",
};
export const rollenName = (rolle: string): string => ROLLEN_NAME[rolle] ?? rolle;

/** Kurze Erklärung je Rolle für die Oberfläche */
export const ROLLEN_TEXT: Record<string, string> = {
  admin: "verwaltet das Fach und hat alle Fachrechte außer MCP.",
  review: "sieht den Reiter „Prüfung“ und setzt dort Häkchen.",
  author: "schreibt eigene Übungsentwürfe in der Werkstatt.",
  moderator: "sieht alle Entwürfe und gibt Übungen frei.",
  topics: "legt Abschnitte an und verschiebt Übungen zwischen Themen.",
  mcp: "darf Schlüssel für Claude Code anlegen; beim Entzug werden alle Schlüssel sofort ungültig.",
};

/** Mitteilung an die Person nach Vergabe oder Entzug (Sie-Form, ohne Namen) */
export const rollenMitteilung = (fachText: string, rolle: string, vergeben: boolean): string =>
  `In ${fachText} wurde Ihnen das Recht ${rollenName(rolle)} ${vergeben ? "erteilt" : "entzogen"}.`;

export type RollenAdminQuelle = "datenbank" | "betrieb";

/** Rollen einer Person in einem Fach */
export interface RollenZelle {
  admin: boolean;
  /** null ohne Admin-Recht */
  adminQuelle: RollenAdminQuelle | null;
  rechte: string[];
  mcp: boolean;
}

export type RollenFachStatus = "ok" | "nicht-erreichbar" | "kein-zugriff";

export interface RollenFach {
  fach: string;
  status: RollenFachStatus;
  /** Fachrechte des Fachs (ohne „mcp“ und „admin“) */
  katalog: string[];
  /** darf die anfragende Person hier „admin“ vergeben (nur Plattform-Admins) */
  darfAdmin: boolean;
  /** Admins des Fachs aus Datenbank und Betreibereinstellung zusammen, auch Lehrkräfte ohne Konto-Person */
  adminZahl: number;
  /** Lehrkräfte ohne Konto-Person (lokale Konten, Einladungen): erscheinen nicht in der Tabelle */
  ohnePerson: number;
}

export interface RollenPerson {
  person: string;
  name: string;
  gesperrt: boolean;
  /** je Fach, nur Fächer, in denen die Person Lehrkraft ist */
  zellen: Record<string, RollenZelle>;
}

export interface RollenFreigabe {
  id: string;
  fach: string;
  person: string;
  name: string;
  rolle: string;
  angefragtAm: string;
  verfaelltAm: string;
  /** selbst angefragt (dann nur zurücknehmen) */
  eigene: boolean;
}

/** Antwort von GET /api/verwaltung/rollen */
export interface RollenMatrix {
  ich: string;
  plattformAdmin: boolean;
  frisch: boolean;
  zweitbestaetigung: boolean;
  faecher: RollenFach[];
  personen: RollenPerson[];
  freigaben: RollenFreigabe[];
}

/** Antwort von PUT /api/verwaltung/rollen */
export type RollenSetzenAntwort = { ok: true; geaendert: boolean } | { wartet: true; freigabe: RollenFreigabe };
