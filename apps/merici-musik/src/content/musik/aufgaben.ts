/**
 * Datenform der Musik-Aufgaben. Eine Aufgabe ist reines JSON: Sie entsteht aus Seed und Stufe (katalog.ts) und steht
 * unverändert in `task.data`. Server, Selbsttest und Oberfläche lesen dieselbe Form.
 *
 * Formate:
 * - S Auswählen: Notenbild, Klaviatur, Rhythmus oder Text zeigen, eine von mehreren Antworten wählen.
 * - N Note setzen: eine genannte Note ins Notensystem setzen (Finger, Stift, Maus, Tastatur).
 * - K Taste wählen: zu einer Note die Taste auf der Klaviatur tippen. Mit `ziele` eine Folge von Tasten der Reihe nach tippen.
 * - Z Zuordnen: linke Karten (Text oder Anzeige) rechten Karten zuordnen, 3 bis 4 Paare.
 */
import type { Schluessel, Ton } from "@schule/noten/src/tonhoehe";
import type { RhythmusElement, Taktart } from "@schule/noten/src/rhythmus";
import type { Vorzeichnung } from "@schule/noten/src/vorzeichnung";

export type { Vorzeichnung };

export type Format = "S" | "N" | "K" | "Z";

/** Ein Element einer Rhythmuszeile: Note, Pause oder Lücke (Kasten, in den die Antwort gehört) */
export type ZeilenElement = RhythmusElement | { luecke: true; dauer: number };


export type Anzeige =
  /**
   * Text; Zeilenumbrüche („\n“) bleiben erhalten. `stil: "dynamik"` setzt Dynamikzeichen (pp, p, mf, f …) fett kursiv in
   * Serifenschrift (nur Darstellung, geht nicht in den Fingerabdruck ein).
   */
  | { art: "text"; text: string; stil?: "dynamik" }
  /**
   * Noten im System; `beschriftung` steht unter den Noten (z. B. „1“, „2“), nie der Notenname einer gesuchten Note.
   * Mit `vorzeichnung` steht sie hinter dem Schlüssel; `toene` darf dann auch leer sein.
   */
  | { art: "noten"; schluessel: Schluessel; toene: Ton[]; beschriftung?: string[]; vorzeichnung?: Vorzeichnung }
  /**
   * Akkord: Töne von unten nach oben übereinander in einer Spalte (Ganze Noten), Vorzeichen versetzt links davon.
   * `name` steht als Kurztext über dem Akkord („A-Dur“, „ein Dur-Dreiklang“) und gehört zum Inhalt (Fingerabdruck).
   */
  | { art: "akkord"; schluessel: Schluessel; toene: Ton[]; name?: string }
  /** nur die Vorzeichnung im System (Schlüssel, Kreuze oder b an den richtigen Linien), ohne Noten; auch als Antwortbild */
  | { art: "vorzeichnung"; schluessel: Schluessel; vorzeichnung: Vorzeichnung }
  /**
   * Rhythmus auf einer Linie, wahlweise mit Taktart vorn; Taktstriche nach jedem vollen Takt.
   * `auftakt`: Dauer des Auftakts in Sechzehnteln (Summe der Elemente vor dem ersten Taktstrich); der Schlussstrich steht dann am Ende.
   * Elemente können `zeichen` tragen (staccato, akzent, fermate).
   */
  | { art: "rhythmus"; elemente: ZeilenElement[]; takt?: Taktart; taktartZeigen?: boolean; ohneLinie?: boolean; auftakt?: number }
  /** nur die Taktangabe (zwei Ziffern übereinander) */
  | { art: "taktart"; takt: Taktart }
  /** Gabelzeichen allein (nicht unter Noten): „auf“ ist <, „zu“ ist >; nur das Zeichen aus zwei Linien */
  | { art: "gabel"; richtung: "auf" | "zu" }
  /** Klaviatur mit markierten Tasten (MIDI-Nummern) */
  /** namen: weiße Tasten, deren Name zur Orientierung daraufsteht (nie die gesuchte) */
  | { art: "klaviatur"; von: number; bis: number; markiert: number[]; namen?: number[] };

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
  /**
   * Feste Noten im System (z. B. zwei Töne eines Dreiklangs), immer sichtbar und nicht änderbar; die gesetzte Note steht in
   * derselben Spalte. Gehören zum Inhalt (Fingerabdruck).
   */
  gegeben?: readonly Ton[];
  /**
   * Gezielte Rückmeldung für typische falsche Noten; wird vor den allgemeinen Regeln geprüft. Bei `nurName` zählen Buchstabe
   * und Vorzeichen, sonst die genaue Note (auch Oktave). Der Hinweis nennt nie die Lösung. Nicht im Fingerabdruck.
   */
  falsch?: readonly FalschTon[];
  hinweis?: string;
}

/** Typische falsche Note mit eigenem Fehlercode (kebab-case, ohne Zahlen) und Hinweis */
export interface FalschTon {
  ton: Ton;
  fehlercode: string;
  hinweis: string;
}

/** Typische falsche Taste mit eigenem Fehlercode (kebab-case, ohne Zahlen) und Hinweis */
export interface FalschTaste {
  taste: number;
  fehlercode: string;
  hinweis: string;
  /** Nur bei einer Folge (`ziele`): gilt nur an dieser Stelle (0 = erste Taste); ohne Angabe überall */
  schritt?: number;
}

export interface AufgabeK extends Basis {
  format: "K";
  reiz: Anzeige;
  /** Tastenbereich der Klaviatur (MIDI) */
  von: number;
  bis: number;
  /** gesuchte Taste (MIDI); bei einer Folge (`ziele`) die erste */
  ziel: number;
  /**
   * Folge tippen: alle gesuchten Tasten in der Reihenfolge, in der sie getippt werden (mindestens 2, `ziel` ist die erste).
   * Geprüft wird bis zum ersten Fehler; jede getippte Taste klingt.
   */
  ziele?: readonly number[];
  /** Schreibweise der gesuchten Taste (z. B. es statt dis); fehlt sie, gilt der Name aus tonAusMidi (Kreuz) */
  zielTon?: Ton;
  /** Folge: Schreibweisen der Tasten, ein Eintrag je Stelle in `ziele` (nur wo sie von tonAusMidi abweicht, sonst undefined) */
  zielToene?: readonly (Ton | undefined)[];
  /**
   * Gezielte Rückmeldung für typische falsche Tasten; wird vor den allgemeinen Regeln geprüft. Der Hinweis nennt nie die
   * Lösung. Nicht im Fingerabdruck.
   */
  falsch?: readonly FalschTaste[];
  /** schon markierte Tasten auf der Klaviatur (z. B. die übrigen Töne einer Tonleiter); sie sind nie die Lösung */
  vorgabe?: readonly number[];
  /** weiße Tasten, deren Name zur Orientierung daraufsteht (nie die gesuchte) */
  namen?: readonly number[];
  hinweis?: string;
}

/** Eine Karte beim Zuordnen: Bild oder Text, `text` liest der Bildschirmleser und steht in der Zusammenfassung */
export interface Karte {
  id: string;
  anzeige: Anzeige;
  text: string;
}

/** Gezielte Rückmeldung für eine typische Fehlpaarung (linke und rechte Karte) */
export interface FalschPaar {
  links: string;
  rechts: string;
  fehlercode: string;
  hinweis: string;
}

export interface AufgabeZ extends Basis {
  format: "Z";
  /** linke Karten in der gezeigten Reihenfolge (3 bis 4) */
  links: readonly Karte[];
  /** rechte Karten in der gezeigten Reihenfolge, gemischt: nie in der Reihenfolge der Lösung */
  rechts: readonly Karte[];
  /** richtige Paare: linke id → rechte id */
  loesung: Readonly<Record<string, string>>;
  /** Überschriften der Spalten (nur Darstellung) */
  koepfe?: readonly [string, string];
  /**
   * Gezielte Rückmeldung für typische Fehlpaarungen; wird vor `hinweiseRechts` und `hinweise` geprüft. Nicht im Fingerabdruck.
   * Nennt nur die beiden Karten des Paares (pruefeZ überspringt einen Hinweis, der eine andere Karte nennt).
   */
  falsch?: readonly FalschPaar[];
  /**
   * Hinweis je rechter Karte (rechte id → Text), wenn sie falsch gewählt wurde und kein `falsch`-Eintrag passt. Spricht nur über
   * die gewählte Karte („Bei dieser Karte: Zähle die Halbtonschritte noch einmal.“), nie über eine andere Karte. Nicht im Fingerabdruck.
   */
  hinweiseRechts?: Readonly<Record<string, string>>;
  /** Hinweis je linker Karte, wenn ihr Paar falsch ist und weder `falsch` noch `hinweiseRechts` passt (nennt die Lösung nie) */
  hinweise?: Readonly<Record<string, string>>;
  hinweis?: string;
}

export type Aufgabe = AufgabeS | AufgabeN | AufgabeK | AufgabeZ;

/** Alles, was ein Kind eingeben kann; je Format ist nur das passende Feld gefüllt (JSON-tauglich) */
export interface Eingaben {
  wahl?: string;
  ton?: Ton;
  taste?: number;
  /** K mit Folge: die getippten Tasten der Reihe nach */
  tasten?: number[];
  /** Z: gewählte Paare, linke id → rechte id */
  paare?: Record<string, string>;
}

/** Stand eines Paares nach dem Prüfen (Z) */
export interface PaarStand {
  links: string;
  richtig: boolean;
  /** Fehlercode und Hinweis nur bei falschen Paaren */
  fehlercode?: string;
  hinweis?: string;
}

export interface Pruefung {
  richtig: boolean;
  fehlercode?: string;
  hinweis?: string;
  /** Z: Stand je Paar (für die Markierung der Karten) */
  paare?: PaarStand[];
  /** Z: Fehlercodes aller falschen Paare (der erste steht auch in `fehlercode`) */
  fehlercodes?: string[];
  /** K mit Folge: Stelle der ersten falschen Taste (0 = erste) */
  stelle?: number;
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
