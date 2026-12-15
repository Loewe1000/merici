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
