// Schnittstelle für KI-Anbieter, die ein unbekanntes Gerät einordnen (Eingang, Ziel, Umgebung). Nur Server.
import type { EnergyForm } from "../../src/content/types.ts";

/** Fehlerart bei status "fehler"; 429, 5xx, Zeit und Netz zählen für den Schutzschalter */
export type KiFehlerGrund = "429" | "5xx" | "zeit" | "netz" | "http" | "antwort" | "schalter" | "kontingent";

/** Limit oder Guthaben des Schlüssels erschöpft? HTTP 402 immer; 403 und 429 nur mit passendem Text (sonst ist 429 ein kurzes Ratenlimit) */
export function istKontingent(http: number, text: string): boolean {
  if (http === 402) return true;
  if (http !== 403 && http !== 429) return false;
  return /credit|quota|balance|insufficient|key limit|spending limit|guthaben|kontingent/i.test(text);
}
/** so lange ruht ein Schlüssel ohne Kontingent, dann probiert genau ein Aufruf, ob es wieder geht */
export const KONTINGENT_PAUSE_MS = 30 * 60 * 1000;

/** Einblick in den Aufruf für das Protokoll der Verwaltung (nie Schlüssel oder Header) */
export interface KiDiagnose {
  /** verständliche Ursache bei „offen“ oder „fehler“ ("kein JSON gefunden", "Feld ziel fehlt" …) */
  ursache?: string;
  /** Rohantwort: Inhalt der Nachricht bzw. Fehlertext des Anbieters, gekürzt */
  roh?: string;
  httpStatus?: number;
  /** angefragte Modelle */
  angefragt?: string[];
}

export interface KiEinordnung {
  /** ok: auswertbare Antwort; offen: Antwort da, aber unbrauchbar oder nicht erlaubt; fehler: Anbieter nicht erreichbar */
  status: "ok" | "offen" | "fehler";
  istGeraet?: boolean;
  /** aufgenommene Energieart */
  eingang?: EnergyForm;
  /** erwünschte Energiearten */
  ziel?: EnergyForm[];
  /** Energiearten, die zusätzlich an die Umgebung strömen */
  umgebung?: EnergyForm[];
  /** gespeicherte Energieart, wenn das Ding vor allem ein Speicher ist (Batterie, Feder, Stausee) */
  speicher?: EnergyForm;
  /** der Name ist in keiner Sprache ein Wort (Buchstabensalat): das Kind bekommt nur den Hinweis, keine fachliche Erklärung */
  keinWort?: boolean;
  /** Urteil bleibt offen (Lehrkraft): Name mehrdeutig oder Energie nur in einem bestimmten Zustand (hochgehobene Murmel) */
  offenGrund?: "mehrdeutig" | "zustand";
  /** Antwort ohne Rückfrage verlässlich: OpenRouter bei vollständiger Antwort, Schul-KI ab Sicherheit 0,9. Unsichere Antworten werden
   *  trotzdem gewertet (das Kind bekommt immer sofort eine Rückmeldung), stehen aber für die Lehrkraft zum Nachprüfen bereit. */
  sicher: boolean;
  /** kleinste Sicherheit der Antwort (0 bis 1), falls bekannt */
  sicherheit?: number;
  modell: string;
  /** Anbieter, der geantwortet hat ("schul-ki", "openrouter"); setzt die Weiche über den Anbietern */
  anbieter?: string;
  ms: number;
  /** nur bei status "fehler" oder "offen": Ursache */
  grund?: KiFehlerGrund;
  /** Einblick für das Protokoll (kein Teil der Antwort an Kinder) */
  diagnose?: KiDiagnose;
}

export interface KiAnbieter {
  /** Bezeichnung für Protokolle ("schul-ki", "openrouter") */
  readonly name: string;
  /** ordnet einen Gerätenamen ein; wirft nicht, Probleme stehen in `status` */
  einordnen(name: string): Promise<KiEinordnung>;
  /** optional: ist der Anbieter bereit? ("loading" zählt wie ein Fehler) */
  gesundheit?(): Promise<"ok" | "loading" | "fehler">;
}

/** Fehlerarten, die den Schutzschalter auslösen */
export const ZAEHLT_ALS_AUSFALL: ReadonlySet<KiFehlerGrund> = new Set(["429", "5xx", "zeit", "netz"]);
