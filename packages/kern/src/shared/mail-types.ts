// Vertrag für die Benachrichtigungen (GET/PUT /api/mail; Server: packages/kern/server/mail/prefs.ts, Mitteilungen: server/push).
// Je Art zwei Wege: E-Mail (enabled) und Mitteilung auf angemeldeten Geräten (push).

export type MailKind = "meldungen" | "duelle" | "duellverlauf" | "antworten" | "hausaufgaben" | "uebung";

/** Rhythmus: jeden Tag, nur an Schultagen (Mo bis Fr ohne Ferien und Feiertage, Niedersachsen), nur freitags oder (Erinnerung zum Üben)
    bis das Wochenziel der Woche geschafft ist */
export type MailRhythm = "taeglich" | "schultage" | "freitags" | "wochenziel";

export interface MailSettings {
  /** gespeicherte Adresse (nur für die Person selbst) oder null: dann geht nichts raus */
  address: string | null;
  /** Arten, die es für die Rolle gibt, mit Erklärung und Stand */
  kinds: {
    kind: MailKind; label: string; text: string; enabled: boolean;
    /** Mitteilung (Web-Push) für diese Art eingeschaltet */
    push: boolean;
    /** Hinweis, wann Mitteilungen kommen, wenn er von der E-Mail abweicht (z. B. „sofort“ statt Übersicht) */
    pushText?: string;
    /** nur tägliche Arten: gewählte Uhrzeit (volle Stunde, deutsche Zeit) und die Auswahl */
    hour?: number;
    hours?: { hour: number; label: string }[];
    /** frei wählbare Uhrzeit („17:30“, deutsche Zeit) mit dem erlaubten Bereich */
    time?: string;
    timeMin?: string;
    timeMax?: string;
    /** nur Übersichten: gewählter Rhythmus und die Auswahl */
    rhythm?: MailRhythm;
    rhythms?: { value: MailRhythm; label: string }[];
  }[];
  /** false = Probelauf: der Server verschickt noch keine Mails (SMTP nicht eingerichtet) */
  live: boolean;
  /** Mitteilungen: null = für die Schule ausgeschaltet (Verwaltung) oder Schlüssel nicht lesbar */
  push: { publicKey: string; devices: number } | null;
}

/** POST /api/mail/geraet: dieses Gerät für Mitteilungen anmelden (Daten aus PushSubscription.toJSON()) */
export interface PushDeviceBody { endpoint: string; keys: { p256dh: string; auth: string }; device?: string }

/** PUT /api/mail: einschalten/ausschalten und/oder Uhrzeit wählen */
export interface MailSettingChange {
  kind: MailKind;
  enabled?: boolean;
  push?: boolean;
  hour?: number;
  /** frei wählbare Uhrzeit „HH:MM“ */
  time?: string;
  rhythm?: MailRhythm;
}
