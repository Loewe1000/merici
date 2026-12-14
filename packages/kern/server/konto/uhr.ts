// Eine Uhr für alle Zeitvergleiche der Konto-Schicht (Plan einheitliche Anmeldung, 8.1 und 9, Übersichten Runde 3, Nr. 22): Gültigkeit der
// Klassenleitung bis 30.9., Verlängerung ab 1.8., Frist der Anmeldung (claims_stand), Fristen und Aufräumen laufen über diese Datei, damit
// ein Testsystem die Wechsel des Schuljahres ohne Warten durchspielen kann.
//
// Haken KONTO_TEST_DATUM (ISO-Datum oder ISO-Zeit, z. B. 2027-08-01): wirkt NUR, wenn TESTSYSTEM_HINWEIS gesetzt ist (Banner „Testsystem“).
// Ohne Testsystem-Hinweis wird der Wert ignoriert, in der Produktion kann ihn niemand setzen, selbst wenn er in der Umgebung steht.
// Wirkung: Die Uhr läuft ab dem Testdatum weiter (Versatz zur echten Zeit, beim ersten Lesen festgelegt), sie steht nicht still.
// Sonst ist die Uhr die echte Zeit. Tests übergeben meist eine eigene Uhr (`jetzt` in den Funktionen).

type Umgebung = Record<string, string | undefined>;

/** Eine Uhr liefert Millisekunden seit 1970 */
export type Uhr = () => number;

const versatzNach = new Map<string, number>();

/** Testdatum aus der Umgebung als Millisekunden, oder null (nicht gesetzt, kein Testsystem, nicht lesbar) */
export function testDatum(env: Umgebung = process.env): number | null {
  if (!(env.TESTSYSTEM_HINWEIS ?? "").trim()) return null;
  const roh = (env.KONTO_TEST_DATUM ?? "").trim();
  if (!roh || !/^\d{4}-\d{2}-\d{2}([T ][\d:.]+Z?)?$/.test(roh)) return null;
  const t = Date.parse(roh.includes("T") || roh.includes(" ") ? roh : `${roh}T00:00:00Z`);
  return Number.isFinite(t) ? t : null;
}

/** Die aktuelle Zeit der Konto-Schicht in Millisekunden (mit Testdatum im Testsystem, sonst die echte Zeit) */
export function kontoJetzt(env: Umgebung = process.env): number {
  const jetzt = Date.now();
  const ziel = testDatum(env);
  if (ziel === null) return jetzt;
  const schluessel = String(ziel);
  let versatz = versatzNach.get(schluessel);
  if (versatz === undefined) {
    versatz = ziel - jetzt;
    versatzNach.set(schluessel, versatz);
  }
  return jetzt + versatz;
}

/** Wie kontoJetzt, als ISO-Zeit */
export const kontoJetztIso = (env: Umgebung = process.env): string => new Date(kontoJetzt(env)).toISOString();

/** Die Uhr der Konto-Schicht als Funktion (für Abhängigkeiten, die eine Uhr nehmen) */
export const kontoUhr = (env: Umgebung = process.env): Uhr => () => kontoJetzt(env);

/** Anfangsjahr des Schuljahres, in dem `ms` liegt (Schuljahr ab 1.8., wie schoolYearStart im Fach; Zeitzone UTC) */
export function schuljahrVon(ms: number): number {
  const d = new Date(ms);
  return d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
}

/** Ende der Gültigkeit einer Zuordnung des Schuljahres `schuljahr`: 30.9. des Folgejahres, 23:59:59 (UTC) */
export const gueltigBisFuer = (schuljahr: number): string => new Date(Date.UTC(schuljahr + 1, 8, 30, 23, 59, 59)).toISOString();

/** Beginn der Verlängerungsfrist eines Schuljahres: 1.8. */
export const verlaengerungAb = (schuljahr: number): string => new Date(Date.UTC(schuljahr, 7, 1)).toISOString();
