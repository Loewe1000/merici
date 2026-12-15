// Rechteprüfung der fachübergreifenden Ansichten (Plan einheitliche Anmeldung, 8.1, Schritte 1 bis 4 und 6 bis 8). Die einzige Stelle, die
// die Rechte-Tabellen für Ansichten liest (konto__klassenlehrkraft, _kind, konto__recht, Konto-Sitzung, Umgebungsliste). Sie prüft nur die
// KONTO-Ebene; ob eine Klasse oder ein Kind im eigenen Fach vorkommt, entscheidet jedes Fach selbst (klassen-mitglieder.ts, Schritt 5).
//
// Läuft bei JEDER Anfrage, auch wenn die berechneten Daten aus einem Zwischenspeicher kommen: Ein Widerruf, eine Sperre und eine
// Abmeldung wirken damit bei der nächsten Anfrage (Ausnahmen: die Umgebungsliste, die erst nach einem Neustart des Containers gilt, und der
// Wegfall von Gruppen- oder Lehrkraft-Mitgliedschaft, der erst mit dem nächsten IServ-Login ankommt, klassen-mitglieder.ts).
//
// Schritte:
//   1. Gültige Konto-Sitzung (Cookie __Host-mer_session), Person nicht gesperrt, keine Abmelde-Marke nach der Anmeldung. Ein Fach-Cookie
//      genügt nie. Sonst 403 mit Code konto-anmeldung, nicht 401: Der Client meldet bei jedem nicht stillen 401 die Sitzung als abgelaufen
//      und würfe die Lehrkraft aus dem Fach. Unabhängig von KONTO_SITZUNG des Fachs, nur lesend, es entsteht nie eine Fach-Sitzung.
//   2. Lehrkraft: mindestens eine Zuordnung mit rolle teacher, claims_stand jünger als 7 Tage; sonst 403 konto-frisch („Bitte erneut anmelden“).
//      Für `schulzahlen` und `ansicht-admin`: Person gesetzt, nicht gesperrt, in KEINER Zuordnung Schüler:in. Die Rolle ist nur die Eintritts-
//      bedingung neben dem Gegenstandsrecht, allein öffnet sie nichts.
//   3. Plattform-Admin: die uuid der Konto-Sitzung steht in KONTO_ADMIN_UUIDS oder konto__recht hat für die Person ein nicht widerrufenes
//      ansicht-admin: alles erlaubt, nur lesen.
//   4. Sonst Gegenstand: Klasse G: aktive, gültige Zeile der Person (Suche folgt merged_into). Kind K: Einzelkind-Recht (Lehrkraft und Kind
//      über merged_into auf die Zielperson aufgelöst) oder die Person ist aktive Klassenlehrkraft mindestens einer Klasse; ob K zu einer dieser
//      Klassen gehört, entscheidet die Anker-Runde der Fächer (ankerKlassen). Schulübersicht: nur Plattform-Admin und `schulzahlen`.
//   6. Fremde oder nicht erlaubte Gegenstände: 404 mit dem Text „Dazu gibt es nichts zu sehen.“ (gleich für „kein Recht“ und „nicht vorhanden“,
//      kein Orakel).
//   8. Fehler der Prüfung selbst (Datenbank belegt, Tabelle fehlt) sind 503 und lassen nie ungeprüft durch (kontoPruefung).
// Alle Antworten tragen JSON { error, code }.

import type { Context } from "hono";
import type { DatabaseSync } from "node:sqlite";
import { HttpError } from "../errors.ts";
import { alle, eine } from "./db.ts";
import { aktiveEinzelkinder, aktiveKlassen, hatOffenenAntrag } from "./klassenlehrkraft.ts";
import { istPlattformAdminUuid } from "./plattform-admin.ts";
import { zielPerson } from "./personen.ts";
import { aktiveRechte } from "./recht.ts";
import { kontoUebersichtAn, kontoVerwaltungAn } from "./schalter.ts";
import { kontoKontext, kontoPruefung, kontoSitzungDesBrowsers } from "./sitzung.ts";
import { kontoJetzt } from "./uhr.ts";

type Umgebung = Record<string, string | undefined>;

/** Frist der Anmeldung für die Rechte der Ansichten (Plan 8.1 Schritt 2, geändert in Übersichten Runde 3, Nr. 8): 7 Tage */
export const ANSICHT_FRISCHE_TAGE = 7;

export const TEXT_KEIN_RECHT = "Dazu gibt es nichts zu sehen.";
export const TEXT_ANMELDUNG = "Bitte melde dich über IServ an, damit diese Ansicht geöffnet werden kann.";
export const TEXT_FRISCH = "Bitte erneut anmelden.";
export const TEXT_NICHT_BERECHTIGT = "Dafür fehlt die Berechtigung.";

export type Gegenstand =
  /** die Klassenliste: alle Klassen, die die Person sehen darf */
  | { art: "klassen" }
  /** irgendeine Ansicht (Menü „Alle Fächer“): Klassen, Einzelkinder oder Schulzahlen */
  | { art: "irgendeine" }
  | { art: "klasse"; gruppenKey: string }
  | { art: "kind"; personId: string }
  | { art: "schule" };

export interface Berechtigung {
  /** Konto-Person der Anfrage (Zielperson) */
  personId: string;
  /** Plattform-Admin (Umgebungsliste oder Recht ansicht-admin): alle Klassen und Kinder, nur lesend */
  admin: boolean;
  /** darf die Schulübersicht in der engen Fassung sehen (Recht schulzahlen oder Admin) */
  schulzahlen: boolean;
  /** Gruppenschlüssel G, für die die Person gültig aktiv Klassenlehrkraft ist (leer bei reinem Admin: er sieht alle) */
  klassen: string[];
  /** Konto-Personen, für die ein Einzelkind-Recht gilt */
  einzelkinder: string[];
  /**
   * Für Gegenstand „kind“ über den Klassenweg: Klassen, deren Mitgliedschaft das Kind in einem Fach haben muss (Anker-Runde, 8.1 Schritt 5).
   * Leer bei Admin und Einzelkind-Recht, die keine Anker-Runde brauchen.
   */
  ankerKlassen: string[];
  /** bei „kind“: das Kind ist durch Einzelkind-Recht oder Admin erlaubt, ohne Anker-Runde */
  ohneAnker: boolean;
}

const nichts = (): HttpError => new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });

interface ZeileZ { rolle: string; claims_stand: string | null }

/** Hat die Person mindestens eine Zuordnung mit claims_stand jünger als 7 Tage? (nur Zuordnungen der gewünschten Rolle, wenn angegeben) */
function frischVorhanden(zeilen: ZeileZ[], jetztMs: number, rolle?: "teacher"): boolean {
  return zeilen.some((z) => {
    if (rolle && z.rolle !== rolle) return false;
    const stand = z.claims_stand ? Date.parse(z.claims_stand) : NaN;
    return Number.isFinite(stand) && jetztMs - stand <= ANSICHT_FRISCHE_TAGE * 86_400_000 && stand <= jetztMs + 60_000;
  });
}

/**
 * Hat die Person überhaupt ein Recht auf eine Ansicht (vor der Frische)? Dieselbe Regel für die Prüfung unten (Schritt 2: sonst 403
 * keine-berechtigung) und für das Menü „Alle Fächer“ der Verwaltung an der Wurzel (verwaltung-routen.ts): Plattform-Admin aus der Liste (nur als
 * Lehrkraft), Recht ansicht-admin oder schulzahlen (ohne Schüler-Zuordnung), aktive Klassenleitung oder aktives Einzelkind-Recht.
 */
export function ansichtRechtVorhanden(r: { adminListe: boolean; ansichtAdmin: boolean; schulzahlen: boolean; klassen: number; einzelkinder: number }): boolean {
  return r.adminListe || r.ansichtAdmin || r.schulzahlen || r.klassen > 0 || r.einzelkinder > 0;
}

export interface AnsichtOptionen {
  secure: boolean;
  env?: Umgebung;
  /** Uhr in Millisekunden (Standard: kontoJetzt, im Testsystem mit KONTO_TEST_DATUM) */
  jetzt?: number;
}

/**
 * Prüft das Recht für einen Gegenstand und liefert die Berechtigung, oder wirft: 404 (Schalter aus, Schicht aus, kein Recht am Gegenstand),
 * 403 konto-anmeldung, 403 konto-frisch, 403 keine-berechtigung, 503 bei einem Fehler der Prüfung (fail-closed).
 */
export function pruefeAnsichtRecht(db: DatabaseSync, c: Context, gegenstand: Gegenstand, opt: AnsichtOptionen): Berechtigung {
  const env = opt.env ?? process.env;
  const jetztMs = opt.jetzt ?? kontoJetzt(env);
  return kontoPruefung(() => {
    if (!kontoUebersichtAn(env)) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "uebersicht-aus" });
    const k = kontoKontext(db, opt.secure, env);
    if (!k) throw new HttpError(404, "Das gemeinsame Konto ist nicht eingeschaltet.", { code: "konto-nicht-eingeschaltet" });
    // Schritt 1: nur die Konto-Sitzung (unabhängig von KONTO_SITZUNG des Fachs), nie ein Fach-Cookie
    const sitzung = kontoSitzungDesBrowsers(k, c, jetztMs);
    if (!sitzung) throw new HttpError(403, TEXT_ANMELDUNG, { code: "konto-anmeldung" });
    // Anmeldung per Code (Paket 15): nur Rolle Kind, nie Lehrkraft- oder Admin-Rechte, auch nicht bei einer Person mit gemischten Rollen
    if (sitzung.perCode) throw new HttpError(403, TEXT_ANMELDUNG, { code: "konto-anmeldung" });
    const person = sitzung.personId;
    const zuordnungen = alle<ZeileZ>(k.roh, "SELECT rolle, claims_stand FROM konto__zuordnung WHERE person_id = ?", person);
    const iso = new Date(jetztMs).toISOString();
    const keinSchueler = zuordnungen.length > 0 && !zuordnungen.some((z) => z.rolle === "student");
    const lehrkraft = zuordnungen.some((z) => z.rolle === "teacher");
    const lehrkraftFrisch = frischVorhanden(zuordnungen, jetztMs, "teacher");
    const irgendFrisch = frischVorhanden(zuordnungen, jetztMs);

    // Rechte, bevor irgendetwas über die Frische entschieden wird: Wer keins hat, bekommt 403 keine-berechtigung, wer eins hat, aber zu alt angemeldet ist, konto-frisch
    const rechte = aktiveRechte(k.roh, person);
    const adminListe = istPlattformAdminUuid(sitzung.uuid, env);
    const adminRecht = rechte.includes("ansicht-admin") && keinSchueler;
    const schulzahlenRecht = rechte.includes("schulzahlen") && keinSchueler;
    const klassenRecht = lehrkraft ? aktiveKlassen(k.roh, person, iso) : [];
    const kinderRecht = lehrkraft ? aktiveEinzelkinder(k.roh, person, iso) : [];
    const hatRecht = ansichtRechtVorhanden({ adminListe: adminListe && lehrkraft, ansichtAdmin: adminRecht, schulzahlen: schulzahlenRecht, klassen: klassenRecht.length, einzelkinder: kinderRecht.length });
    if (!hatRecht) throw new HttpError(403, TEXT_NICHT_BERECHTIGT, { code: "keine-berechtigung" });

    // Schritt 2: Frische (Umgebungsliste und Lehrkraft-Rechte brauchen eine frische Lehrkraft-Zuordnung, die beiden Rechte der Tabelle irgendeine frische)
    const adminAusListe = adminListe && lehrkraft;
    const adminOffen = (adminAusListe && lehrkraftFrisch) || (adminRecht && irgendFrisch);
    const schulzahlenOffen = schulzahlenRecht && irgendFrisch;
    const klassenOffen = lehrkraftFrisch;
    if (!adminOffen && !schulzahlenOffen && !klassenOffen) throw new HttpError(403, TEXT_FRISCH, { code: "konto-frisch" });

    const b: Berechtigung = {
      personId: person,
      admin: adminOffen,
      schulzahlen: adminOffen || schulzahlenOffen,
      klassen: klassenOffen ? klassenRecht : [],
      einzelkinder: klassenOffen ? kinderRecht : [],
      ankerKlassen: [],
      ohneAnker: false,
    };

    // Schritt 4 und 6: Gegenstand
    switch (gegenstand.art) {
      case "klassen":
        if (!b.admin && !b.klassen.length) throw nichts();
        return b;
      case "irgendeine":
        if (!b.admin && !b.schulzahlen && !b.klassen.length && !b.einzelkinder.length) throw nichts();
        return b;
      case "klasse":
        if (!b.admin && !b.klassen.includes(gegenstand.gruppenKey)) throw nichts();
        return b;
      case "schule":
        if (!b.schulzahlen) throw nichts();
        return b;
      case "kind": {
        const kind = zielPerson(k.roh, gegenstand.personId);
        if (!eine(k.roh, "SELECT 1 AS x FROM konto__person WHERE id = ?", kind)) throw nichts();
        if (b.admin || b.einzelkinder.includes(kind)) return { ...b, ohneAnker: true };
        if (!b.klassen.length) throw nichts();
        // Klassenweg: Ob das Kind zu einer dieser Klassen gehört, entscheiden die Fächer (Anker-Runde). Sagt keins „ja“, antwortet der Koordinator mit 404.
        return { ...b, ankerKlassen: [...b.klassen] };
      }
    }
  });
}

/**
 * Variante für die fachunabhängige Verwaltung (/api/verwaltung/uebersicht/*, Paket 17.4). Die Prüfung oben braucht schon keine Fach-Person (nur die
 * Konto-Sitzung, die Zuordnungen und die Rechte der Person); diese Variante verlangt zusätzlich den Schalter KONTO_VERWALTUNG (sonst 404 wie ohne
 * Route) und hat dieselbe Antwort für alles andere. Zugriffsprotokoll, Drosselung und Nachfrage-Regel liegen beim Koordinator und bleiben gleich.
 */
export function pruefeVerwaltungsAnsichtRecht(db: DatabaseSync, c: Context, gegenstand: Gegenstand, opt: AnsichtOptionen): Berechtigung {
  if (!kontoVerwaltungAn(opt.env ?? process.env)) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "verwaltung-aus" });
  return pruefeAnsichtRecht(db, c, gegenstand, opt);
}

/** Darf diese Anfrage mindestens eine Ansicht öffnen? Für das Menü „Alle Fächer“. Fehler der Prüfung (503) werden weitergereicht. */
export function darfAnsichtenSehen(db: DatabaseSync, c: Context, opt: AnsichtOptionen): boolean {
  try {
    pruefeAnsichtRecht(db, c, { art: "irgendeine" }, opt);
    return true;
  } catch (fehler) {
    if (fehler instanceof HttpError && (fehler.status === 403 || fehler.status === 404)) return false;
    throw fehler;
  }
}

/**
 * Hat die Lehrkraft dieser Konto-Sitzung einen eigenen offenen Antrag auf Klassenleitung oder Einzelkind-Recht? Für den Leerzustand von „Alle Fächer“
 * („Dein Antrag ist eingegangen“), wenn sonst noch kein Recht besteht. Nur mit Übersicht an, gültiger Konto-Sitzung (nicht per Code) und Lehrkraft-Zuordnung.
 * Ein Fehler der Prüfung ergibt `false` (nur ein Hinweis, er öffnet nichts).
 */
export function offenerAntragDerSitzung(db: DatabaseSync, c: Context, opt: AnsichtOptionen): boolean {
  const env = opt.env ?? process.env;
  const jetztMs = opt.jetzt ?? kontoJetzt(env);
  try {
    if (!kontoUebersichtAn(env)) return false;
    const k = kontoKontext(db, opt.secure, env);
    if (!k) return false;
    const sitzung = kontoSitzungDesBrowsers(k, c, jetztMs);
    if (!sitzung || sitzung.perCode) return false;
    const lehrkraft = !!eine(k.roh, "SELECT 1 AS x FROM konto__zuordnung WHERE person_id = ? AND rolle = 'teacher'", sitzung.personId);
    return lehrkraft && hatOffenenAntrag(k.roh, sitzung.personId, jetztMs);
  } catch {
    return false;
  }
}
