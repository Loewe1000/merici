// Vertrag für die Benachrichtigungen (GET/PUT /api/mail; Server: packages/kern/server/mail/prefs.ts, Mitteilungen: server/push).
// Je Art zwei Wege: E-Mail (enabled) und Mitteilung auf angemeldeten Geräten (push).

export type MailKind = "meldungen" | "duelle" | "duellverlauf" | "antworten" | "hausaufgaben" | "uebung";

/**
 * Arten nur für Kinder. Bei ihnen schaltet allein das Kind die E-Mail ein (Datenschutz: ohne eigene Zustimmung wird weder die IServ-Adresse
 * gespeichert noch etwas verschickt). Die Schuleinstellung „email-standard“ (Paket 17.3) darf sie deshalb nie auf „an“ stellen, und in
 * „mitteilungen-standard“ kommen sie gar nicht vor (Paket 19). Muss zu den
 * Vorgaben in packages/kern/server/mail/prefs.ts passen (MAIL_KIND_INFO, defaults.student; Test in tests/mit-app/schul-einstellung.test.ts).
 */
export const KINDER_MAIL_ARTEN: readonly MailKind[] = ["antworten", "hausaufgaben", "uebung"];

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
  /**
   * Nur mit gemeinsamem Konto (Konto-Schicht und Konto-Sitzung an, Person zugeordnet): Mitteilungen werden für alle Fächer zusammen in
   * „Mein Konto“ eingestellt, hier nur die Abweichung für dieses Fach (je Art „wie alle“, „an“ oder „aus“). `push` je Art ist dann der
   * wirksame Stand. Fehlt das Feld, gilt der Schalter je Art wie bisher.
   */
  konto?: { fach: string; kinds: Partial<Record<MailKind, PushFachWahl>>; alle: Partial<Record<MailKind, boolean>> };
  /** nur mit gemeinsamem Konto: Kind ohne IServ-Anmeldung (nur mit Anmeldecode) und ohne Adresse. E-Mails kommen dann nie an. */
  ohneIserv?: boolean;
}

/** Abweichung eines Fachs von der Einstellung für alle Fächer (Paket 16, Ergänzung) */
export type PushFachWahl = "wie-alle" | "an" | "aus";
export const PUSH_FACH_WAHLEN: readonly PushFachWahl[] = ["wie-alle", "an", "aus"];

/** GET /api/mail/konto: Benachrichtigungen für alle Fächer der Person („Mein Konto“) */
export interface KontoBenachrichtigungen {
  /** Fächer der Person in fester Reihenfolge, `hier` = das antwortende Fach */
  faecher: { fach: string; name: string; hier: boolean }[];
  /** weitere Fächer der Person ohne Konto-Sitzung: Dort wirkt diese Liste nicht, es gilt die Einstellung im Fach (Namen, feste Reihenfolge) */
  ohneKonto: { fach: string; name: string }[];
  /** Kind ohne IServ-Anmeldung und ohne Adresse: E-Mails gibt es nicht, nur Mitteilungen */
  ohneIserv?: boolean;
  arten: {
    art: MailKind;
    label: string;
    /** Eintrag für alle Fächer: true/false, null = nicht festgelegt (dann gilt die Einstellung in jedem Fach) */
    alle: boolean | null;
    /** Anzeige des Schalters für alle Fächer, solange `alle` null ist: die Einstellung im antwortenden Fach (sonst aus) */
    standard: boolean;
    /** je Fach der Person: Abweichung, oder null, wenn es die Art in diesem Fach nicht gibt (Rolle) */
    faecher: Record<string, PushFachWahl | null>;
  }[];
}

/** PUT /api/mail/konto: `fach` null = alle Fächer („wie-alle“ heißt dort: nicht festgelegt) */
export interface KontoBenachrichtigungAenderung { art: MailKind; fach: string | null; wert: PushFachWahl }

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
  /** nur mit gemeinsamem Konto: Abweichung dieses Fachs von der Einstellung für alle Fächer */
  pushFach?: PushFachWahl;
}
