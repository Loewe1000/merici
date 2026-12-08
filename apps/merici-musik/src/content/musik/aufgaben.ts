/**
 * Datenform der Musik-Aufgaben. Eine Aufgabe ist reines JSON: Sie entsteht aus Seed und Stufe (katalog.ts) und steht
 * unverändert in `task.data`. Server, Selbsttest und Oberfläche lesen dieselbe Form.
 *
 * Formate:
 * - S Auswählen: Notenbild, Klaviatur, Rhythmus oder Text zeigen, eine von mehreren Antworten wählen.
 * - N Note setzen: eine genannte Note ins Notensystem setzen (Finger, Stift, Maus, Tastatur).
 * - K Taste wählen: zu einer Note die Taste auf der Klaviatur tippen.
 */
import type { Schluessel, Ton } from "@schule/noten/src/tonhoehe";
import type { RhythmusElement, Taktart } from "@schule/noten/src/rhythmus";

export type Format = "S" | "N" | "K";

/** Ein Element einer Rhythmuszeile: Note, Pause oder Lücke (Kasten, in den die Antwort gehört) */
export type ZeilenElement = RhythmusElement | { luecke: true; dauer: number };

export type Anzeige =
  | { art: "text"; text: string }
  /** Noten im System; `beschriftung` steht unter den Noten (z. B. „1“, „2“), nie der Notenname einer gesuchten Note */
  | { art: "noten"; schluessel: Schluessel; toene: Ton[]; beschriftung?: string[] }
  /** Rhythmus auf einer Linie, wahlweise mit Taktart vorn; Taktstriche nach jedem vollen Takt */
  | { art: "rhythmus"; elemente: ZeilenElement[]; takt?: Taktart; taktartZeigen?: boolean; ohneLinie?: boolean }
  /** nur die Taktangabe (zwei Ziffern übereinander) */
  | { art: "taktart"; takt: Taktart }
  /** Klaviatur mit markierten Tasten (MIDI-Nummern) */
  | { art: "klaviatur"; von: number; bis: number; markiert: number[] };

export interface Option {
  id: string;
  /** Bild der Option; ohne Bild zeigt der Knopf `text` */
  anzeige?: Anzeige;
  /** Text der Option (auch für Bildschirmleser und die Zusammenfassung) */
  text: string;
  /** Rückmeldung, wenn diese falsche Option gewählt wurde */
  hinweis?: string;
  fehlercode?: string;
}

export interface Info {
  titel: string;
  absaetze: readonly string[];
  anzeige?: Anzeige;
}

export interface Basis {
  id: string;
  seed: number;
  format: Format;
  /** Kapiteltitel (Kopfzeile) */
  station: string;
  /** id des Unterkapitels (gliederung.ts) */
  kompetenz: string;
  titel: string;
  auftrag: string;
  /**
   * Kasten über der Aufgabe. Nicht für gelernten Stoff: Übungen setzen das Vorwissen voraus, Erklärungen stehen in
   * `tipps` und `erklaerung`. Nur für Gegebenes, das zur Aufgabe gehört.
   */
  info?: Info;
  /** Regel in eigenem Kasten (nummerierte Schritte), nur wenn sie Teil der Aufgabe ist, nicht für gelernten Stoff */
  regel?: { titel: string; schritte: readonly string[] };
  tipps: readonly [string, string, string];
  /** „So geht es“ nach dem Lösen oder Scheitern */
  erklaerung: string;
}

export interface AufgabeS extends Basis {
  format: "S";
  reiz?: Anzeige;
  optionen: readonly Option[];
  richtig: string;
  /** Rückmeldung für falsche Optionen ohne eigenen Hinweis */
  hinweis?: string;
}

export interface AufgabeN extends Basis {
  format: "N";
  schluessel: Schluessel;
  ziel: Ton;
  /** Wenn true, zählt nur der Buchstabe (jede Oktave richtig); sonst muss die Note genau stimmen */
  nurName?: boolean;
  /** Knöpfe für Kreuz und b anbieten (Aufgaben mit Vorzeichen) */
  vorzeichen?: boolean;
  hinweis?: string;
}

export interface AufgabeK extends Basis {
  format: "K";
  reiz: Anzeige;
  /** Tastenbereich der Klaviatur (MIDI) */
  von: number;
  bis: number;
  /** gesuchte Taste (MIDI) */
  ziel: number;
  /** Schreibweise der gesuchten Taste (z. B. es statt dis); fehlt sie, gilt der Name aus tonAusMidi (Kreuz) */
  zielTon?: Ton;
  /** schon markierte Tasten auf der Klaviatur (z. B. die übrigen Töne einer Tonleiter); sie sind nie die Lösung */
  vorgabe?: readonly number[];
  hinweis?: string;
}

export type Aufgabe = AufgabeS | AufgabeN | AufgabeK;

/** Alles, was ein Kind eingeben kann; je Format ist nur das passende Feld gefüllt (JSON-tauglich) */
export interface Eingaben {
  wahl?: string;
  ton?: Ton;
  taste?: number;
}

export interface Pruefung {
  richtig: boolean;
  fehlercode?: string;
  hinweis?: string;
}

/** Protokoll einer Aufgabe (Ansicht → onResult(…, log)) */
export interface MusikLog {
  v: 1;
  ergebnis: "first" | "second" | "failed";
  /** gemachte Prüfungen (1 oder 2) */
  versuche: number;
  /** höchste aufgedeckte Tippstufe (0 bis 3) */
  tipps: number;
  /** die letzte Eingabe */
  antwort: Eingaben;
  /** Fehlercodes der falschen Versuche */
  fehler?: string[];
}
