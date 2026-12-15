// Interner Weg der Kennzahlen (Plan einheitliche Anmeldung, 8.2, Paket 10c): Geheimnis `KONTO_INTERN`, signierter Beleg, opake Kürzel.
// Rein, ohne @app und ohne Datenbank (schnelle Kern-Tests).
//
// Das Geheimnis erzeugt der Verteiler bei jedem Start und setzt es als gemeinsame Variable ohne Fach-Präfix in jede Worker-Umgebung
// (apps/merici-alle/faecher.mjs). Die fach-lokalen Kennzahlen-Routen antworten nur auf Aufrufe mit dem Header `x-konto-intern` gleich
// diesem Geheimnis (zeitkonstanter Vergleich), sonst 404. Ist es nicht gesetzt (Einzelstart, Entwicklung), antworten sie immer mit 404:
// Standard geschlossen. Nur das Geheimnis schützt: Eine Prüfung „nur von 127.0.0.1“ wäre Zierde, denn der Verteiler leitet
// Browser-Anfragen selbst von 127.0.0.1 an die Worker weiter (der Verteiler sperrt den Pfad zusätzlich, ziel() in verteiler.mjs).

import crypto from "node:crypto";

type Umgebung = Record<string, string | undefined>;

/** Kopfzeile, mit der ein Fach einem anderen Fach (Koordinator) das Geheimnis zeigt */
export const INTERN_KOPF = "x-konto-intern";
/** Kopfzeile mit dem Beleg des Koordinators für eine Abfrage per GET (bei POST steht er im Körper) */
export const BELEG_KOPF = "x-konto-beleg";
/** Kopfzeile mit dem Fach des Koordinators (Teil des Belegs) für eine Abfrage per GET (bei POST steht es im Körper) */
export const KOORDINATOR_KOPF = "x-konto-koordinator";
/** Kopfzeile mit dem Fach, das in der Anker-Runde „ja“ gesagt hat (Teil des Belegs der Kind-Ansicht über den Klassenweg) */
export const ANKER_KOPF = "x-konto-anker";
/** Der Beleg gilt 60 Sekunden (Plan 8.2, Protokoll der drei Runden) */
export const BELEG_FRIST_MS = 60_000;
/** kürzestes Geheimnis, das als gesetzt gilt (der Verteiler erzeugt 64 Zeichen) */
export const MIN_GEHEIMNIS = 16;

/** Das Geheimnis dieses Prozesses oder null (nicht gesetzt oder zu kurz: dann bleibt alles geschlossen) */
export function internesGeheimnis(env: Umgebung = process.env): string | null {
  const wert = (env.KONTO_INTERN ?? "").trim();
  return wert.length >= MIN_GEHEIMNIS ? wert : null;
}

const hash = (text: string) => crypto.createHash("sha256").update(text).digest();

/** Zeitkonstanter Vergleich zweier Texte beliebiger Länge (über die Hashes, damit die Länge nichts verrät) */
export function gleichZeitkonstant(a: string, b: string): boolean {
  return crypto.timingSafeEqual(hash(a), hash(b));
}

/** Zeigt der Header das Geheimnis dieses Prozesses? Ohne gesetztes Geheimnis nie. */
export function istInternerAufruf(kopf: string | null | undefined, env: Umgebung = process.env): boolean {
  const geheimnis = internesGeheimnis(env);
  if (!geheimnis || typeof kopf !== "string" || !kopf) return false;
  return gleichZeitkonstant(kopf, geheimnis);
}

// ---------------------------------------------------------------------------
// Beleg (Plan 8.2): Das Fach der Liste kann die Zugehörigkeit eines Kindes in einer Kurs- oder Wahlgruppe nicht selbst prüfen. Es
// vertraut dem Koordinator, aber nur mit einem Beleg: HMAC über Personenliste, Gruppen, Koordinator-Fach, Art und Ablaufzeit, gesiegelt
// mit dem Geheimnis. Der Beleg verhindert Fehler und Missbrauch durch einen Browser-Weg (den es nicht gibt), NICHT einen
// kompromittierten Koordinator, denn der hält das Geheimnis ohnehin.

export interface BelegInhalt {
  /** `liste`: Klassenansicht (Runde 3), `anker`: Kind-Ansicht über den Klassenweg (ein Fach hat in der Anker-Runde „ja“ gesagt) */
  art: "liste" | "anker";
  /** Fach des Koordinators, der den Beleg ausstellt */
  koordinator: string;
  /** Gruppenschlüssel G (bei `anker` die Klassen, für die die Lehrkraft das Kind sehen darf) */
  gruppen: readonly string[];
  /** Konto-Person-IDs und Kürzel der Liste (Reihenfolge und Doppelte egal) */
  personen: readonly string[];
  /** bei `anker`: das Fach, das „ja“ gesagt hat */
  anker?: string;
}

const kanonisch = (inhalt: BelegInhalt, ablauf: number) =>
  JSON.stringify([
    "beleg1", inhalt.art, inhalt.koordinator,
    [...new Set(inhalt.gruppen)].sort(), [...new Set(inhalt.personen)].sort(), inhalt.anker ?? "", ablauf,
  ]);

const schluessel = (geheimnis: string) => crypto.createHmac("sha256", geheimnis).update("kennzahlen-beleg").digest();
const siegel = (geheimnis: string, text: string) => crypto.createHmac("sha256", schluessel(geheimnis)).update(text).digest("hex");

/** Stellt einen Beleg aus (Koordinator); null, wenn kein Geheimnis gesetzt ist */
export function bildeBeleg(inhalt: BelegInhalt, env: Umgebung = process.env, jetzt: number = Date.now()): string | null {
  const geheimnis = internesGeheimnis(env);
  if (!geheimnis) return null;
  const ablauf = jetzt + BELEG_FRIST_MS;
  return `${ablauf}.${siegel(geheimnis, kanonisch(inhalt, ablauf))}`;
}

export type BelegUrteil = "ok" | "abgelaufen" | "ungueltig";

/** Prüft einen Beleg gegen die Angaben der Anfrage (Fach der Liste). Ohne Geheimnis nie gültig. */
export function pruefeBeleg(beleg: unknown, inhalt: BelegInhalt, env: Umgebung = process.env, jetzt: number = Date.now()): BelegUrteil {
  const geheimnis = internesGeheimnis(env);
  if (!geheimnis || typeof beleg !== "string" || beleg.length > 200) return "ungueltig";
  const m = /^(\d{10,16})\.([0-9a-f]{64})$/.exec(beleg);
  if (!m) return "ungueltig";
  const ablauf = Number(m[1]);
  if (!gleichZeitkonstant(m[2]!, siegel(geheimnis, kanonisch(inhalt, ablauf)))) return "ungueltig";
  if (jetzt > ablauf) return "abgelaufen";
  // ein Beleg, der weit in der Zukunft ablaufen soll, ist nicht von diesem Koordinator (die Frist ist fest)
  if (ablauf - jetzt > BELEG_FRIST_MS + 5_000) return "ungueltig";
  return "ok";
}

/**
 * Opakes Kürzel eines Kindes ohne Konto-Person: gilt nur zwischen Koordinator und Fach, enthält nicht die users.id und lässt sich ohne das
 * Geheimnis nicht berechnen. Nie an den Browser.
 */
export function kuerzelDesKindes(fach: string, userId: string, env: Umgebung = process.env): string | null {
  const geheimnis = internesGeheimnis(env);
  if (!geheimnis) return null;
  return "k" + crypto.createHmac("sha256", schluessel(geheimnis)).update(`kuerzel:${fach}:${userId}`).digest("hex").slice(0, 15);
}

/** Kurzes Kennzeichen für die Protokollzeile (nie der Gruppenschlüssel selbst, nie eine ID) */
export const protokollKuerzel = (text: string): string => crypto.createHash("sha256").update(text).digest("hex").slice(0, 8);

/** So lange wartet ein Fach mit `KONTO_TEST_AUSFALL=<fach>:haengt`, bevor es antwortet: deutlich länger als die Teilfrist der Aufrufer (3 Sekunden) */
const HAENGT_MS = 8_000;

/**
 * Test-Haken (Übersichten Runde 2, Nr. 32; Paket 17): `KONTO_TEST_AUSFALL=<fach>` lässt die Teilaufrufe an dieses Fach mit 503 antworten (Übersichten,
 * Rollen und MCP der Verwaltung), `<fach>:haengt` erst nach Ablauf der Teilfrist. Löst mit true auf, wenn das Fach als ausgefallen gilt. Wirkt nur im
 * Testsystem (TESTSYSTEM_HINWEIS gesetzt), in der Produktion nie, auch wenn die Variable versehentlich dort steht.
 */
export async function testAusfall(fach: string, env: Umgebung = process.env): Promise<boolean> {
  if (!(env.TESTSYSTEM_HINWEIS ?? "").trim() || fach === "") return false;
  const wert = (env.KONTO_TEST_AUSFALL ?? "").trim().toLowerCase();
  if (wert === `${fach.toLowerCase()}:haengt`) {
    await new Promise((r) => setTimeout(r, HAENGT_MS));
    return true;
  }
  return wert === fach.toLowerCase();
}

/** Antwort eines Fachs, das laut Test-Haken ausgefallen ist */
export const TEST_AUSFALL_ANTWORT = { error: "Dieses Fach ist gerade nicht erreichbar.", code: "ausgefallen" } as const;
