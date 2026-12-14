// Vertrag der Konto-Schnittstelle (Plan einheitliche Anmeldung, 3.5). Gemeinsam für Server (server/konto/routen.ts) und Client
// (src/api-basis.ts, ui/Konto.tsx) und für die Startseite des Verteilers (apps/merici-alle/start/anmeldezustand.js).

/** Ein Fach, in dem die Person ein Konto hat */
export interface KontoFach {
  /** Fachschlüssel (mathe, physik, informatik, musik) */
  fach: string;
  rolle: "teacher" | "student";
  /** das Fach, das antwortet */
  hier: boolean;
  /** Pfad der Startseite des Fachs auf der gemeinsamen Domain, z. B. „/mathe/“ */
  pfad: string;
}

/** GET /api/konto/me: ohne Fachdaten, auch ohne Namen. Ohne laufende Konto-Schicht: schicht=false, alles andere leer. */
export interface KontoMe {
  /** läuft die Konto-Schicht in diesem Fach? */
  schicht: boolean;
  /** nimmt dieses Fach die Konto-Sitzung an (KONTO_SITZUNG=an)? */
  sitzungAn: boolean;
  /** gibt es eine gültige Anmeldung dieses Browsers (Fach-Sitzung oder Konto-Sitzung)? */
  angemeldet: boolean;
  /** Fächer der Person, in denen sie ein Konto hat (nur wenn angemeldet) */
  faecher: KontoFach[];
}

/** Antwort 401 von /api/me mit code „no-assignment“: Konto-Sitzung da, im Fach aber (noch) keine frische Zuordnung */
export interface KeineZuordnung {
  error: string;
  code: "no-assignment";
  faecher: KontoFach[];
}

/** Feste Anzeigenamen der Fächer (die Schlüssel stehen in FAECHER) */
export const FACH_NAMEN: Readonly<Record<string, string>> = { mathe: "Mathe", physik: "Physik", informatik: "Informatik", musik: "Musik" };
export const fachName = (fach: string) => FACH_NAMEN[fach] ?? fach;
