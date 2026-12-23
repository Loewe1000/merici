// Vertrag der Konto-Schnittstelle (Plan einheitliche Anmeldung, 3.5). Gemeinsam für Server (server/konto/routen.ts) und Client
// (src/api-basis.ts, ui/Konto.tsx) und für die Startseite des Verteilers (apps/merici-alle/start/anmeldezustand.js).

/** Ein Fach, in dem die Person ein Konto hat */
export interface KontoFach {
  /** Fachschlüssel (Schlüssel von FACH_NAMEN) */
  fach: string;
  rolle: "teacher" | "student";
  /** das Fach, das antwortet */
  hier: boolean;
  /** Pfad der Startseite des Fachs auf der gemeinsamen Domain, z. B. „/mathe/“ */
  pfad: string;
}

/** GET /api/konto/me: ohne Fachdaten, als Name nur der Vorname der eigenen Person. Ohne laufende Konto-Schicht: schicht=false, alles andere leer. */
export interface KontoMe {
  /** läuft die Konto-Schicht in diesem Fach? */
  schicht: boolean;
  /** nimmt dieses Fach die Konto-Sitzung an (KONTO_SITZUNG=an)? */
  sitzungAn: boolean;
  /** gibt es eine gültige Anmeldung dieses Browsers (Fach-Sitzung oder Konto-Sitzung)? */
  angemeldet: boolean;
  /** Fächer der Person, in denen sie ein Konto hat (nur wenn angemeldet) */
  faecher: KontoFach[];
  /** Fächer, die in diesem Container laufen (FAECHER), für „Noch kein Konto in: …“; nur mit laufender Konto-Schicht */
  laufend?: string[];
  /** Vorname der angemeldeten Person aus der Fach-Zeile des antwortenden Fachs (nur das erste Wort), für „Angemeldet als …“ auf der Startseite */
  vorname?: string;
  /** Konto-Schicht läuft, die Neuanmeldung beim Anbieter nach dem Abmelden ist aus (OIDC_NACH_ABMELDEN) und die Anmeldung kam über IServ: Hinweis, dass die IServ-Sitzung bleibt */
  iservBleibt?: true;
  /** fachunabhängige Verwaltung an (KONTO_VERWALTUNG) und die Person ist Lehrkraft mit Konto-Sitzung dieses Browsers: Link „Verwaltung“ der Startseite */
  verwaltung?: true;
  /** Abmelden nach Inaktivität an (KONTO_LEERLAUF_MINUTEN, Paket 19): Frist in Minuten; dann gibt es auch den Haken „Auf diesem Gerät angemeldet bleiben“ */
  leerlaufMinuten?: number;
  /** niemand angemeldet, weil die Anmeldung durch Inaktivität endete: Hinweis zeigen, kein Fach von selbst öffnen, keine stille Anmeldung */
  abgelaufen?: true;
}

/**
 * GET und POST /api/konto/aktivitaet (Paket 19). `an: false`: keine Frist auf diesem Server. `restSekunden` null: keine Frist für diese Anmeldung (Haken oder
 * installierte App) oder niemand angemeldet. `meldeAbstandSekunden`: so oft höchstens eine Eingabe melden. `abgelaufen`: durch Inaktivität beendet.
 */
export type AktivitaetStand =
  | { an: false }
  | { an: true; angemeldet: boolean; abgelaufen?: true; restSekunden: number | null; minuten: number; geraet: "bleiben" | "app" | null; meldeAbstandSekunden: number };

/** Körper von POST /api/konto/aktivitaet: echte Eingabe und/oder die Seite läuft als installierte App (standalone) */
export interface AktivitaetMeldung { eingabe?: boolean; app?: boolean }

/** Antwort 401 von /api/me mit code „no-assignment“: Konto-Sitzung da, im Fach aber (noch) keine frische Zuordnung */
export interface KeineZuordnung {
  error: string;
  code: "no-assignment";
  faecher: KontoFach[];
}

/** Feste Anzeigenamen der Fächer (die Schlüssel stehen in FAECHER) */
export const FACH_NAMEN: Readonly<Record<string, string>> = {
  mathe: "Mathe", physik: "Physik", informatik: "Informatik", musik: "Musik",
  deutsch: "Deutsch", englisch: "Englisch", franzoesisch: "Französisch", spanisch: "Spanisch", latein: "Latein",
};
export const fachName = (fach: string) => FACH_NAMEN[fach] ?? fach;

/**
 * GET /api/konto/push (Paket 16): Mitteilungen der Merici-App als Ganzes (Startseite, Service Worker an der Wurzel). `verfuegbar` nur mit
 * Konto-Sitzung in diesem Fach, angemeldeter Konto-Person und Schlüssel; `faecher` = Fächer der Person.
 */
export interface KontoPushStand {
  verfuegbar: boolean;
  publicKey: string | null;
  faecher: { fach: string; name: string }[];
}

/**
 * POST /api/konto/push/stand: das Abo dieses Geräts (Endpunkt) mit den gewählten Fächern, oder null. `entfernt` nur bei DELETE /abo: true,
 * wenn das Fach Konto-Sitzungen annimmt und die Person kennt (dann darf der Browser das Abo kündigen).
 */
export interface KontoPushAboStand { abo: { faecher: string[] } | null; entfernt?: boolean }
