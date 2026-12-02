// Vertrag für die E-Mail-Einstellungen (GET/PUT /api/mail; Server: packages/kern/server/mail/prefs.ts).

export type MailKind = "meldungen" | "duelle" | "duellverlauf" | "antworten" | "hausaufgaben";

/** Rhythmus einer Übersicht: jeden Tag, nur an Schultagen (Mo bis Fr ohne Ferien und Feiertage, Niedersachsen) oder nur freitags */
export type MailRhythm = "taeglich" | "schultage" | "freitags";

export interface MailSettings {
  /** gespeicherte Adresse (nur für die Person selbst) oder null: dann geht nichts raus */
  address: string | null;
  /** Arten, die es für die Rolle gibt, mit Erklärung und Stand */
  kinds: {
    kind: MailKind; label: string; text: string; enabled: boolean;
    /** nur tägliche Arten: gewählte Uhrzeit (volle Stunde, deutsche Zeit) und die Auswahl */
    hour?: number;
    hours?: { hour: number; label: string }[];
    /** nur Übersichten: gewählter Rhythmus und die Auswahl */
    rhythm?: MailRhythm;
    rhythms?: { value: MailRhythm; label: string }[];
  }[];
  /** false = Probelauf: der Server verschickt noch keine Mails (SMTP nicht eingerichtet) */
  live: boolean;
}

/** PUT /api/mail: einschalten/ausschalten und/oder Uhrzeit wählen */
export interface MailSettingChange {
  kind: MailKind;
  enabled?: boolean;
  hour?: number;
  rhythm?: MailRhythm;
}
