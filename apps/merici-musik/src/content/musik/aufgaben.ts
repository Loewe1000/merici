/**
 * Datenform der Musik-Aufgaben. Eine Aufgabe ist reines JSON: Sie entsteht aus Seed und Stufe (katalog.ts) und steht
 * unverändert in `task.data`. Server, Selbsttest und Oberfläche lesen dieselbe Form.
 *
 * Formate:
 * - S Auswählen: Notenbild, Klaviatur, Rhythmus oder Text zeigen, eine von mehreren Antworten wählen.
 * - N Note setzen: eine genannte Note ins Notensystem setzen (Finger, Stift, Maus, Tastatur).
 * - K Taste wählen: zu einer Note die Taste auf der Klaviatur tippen. Mit `ziele` eine Folge von Tasten der Reihe nach tippen.
 * - Z Zuordnen: linke Karten (Text oder Anzeige) rechten Karten zuordnen, 3 bis 4 Paare.
 * - C Kette: mehrere Schritte nacheinander. Jeder Schritt ist eine kleine Teilaufgabe (S, N, K oder die Antwortarten H und V); der
 *   nächste Schritt erscheint erst, wenn der vorige stimmt. Geprüft, protokolliert und mit Fehlercode gemeldet wird je Schritt.
 * Nur als Schritt einer Kette gibt es zwei weitere Antwortarten:
 * - H Halbtonschritte markieren: in einer Reihe von Noten die Lücken antippen, in denen ein Halbtonschritt liegt.
 * - V Vorzeichen setzen: in einer Reihe von Stammtönen jede Note ohne Zeichen, mit ♯ oder mit ♭ versehen.
 */
import type { Schluessel, Ton, Vorzeichen } from "@schule/noten/src/tonhoehe";
import type { RhythmusElement, Taktart } from "@schule/noten/src/rhythmus";
import type { Vorzeichnung } from "@schule/noten/src/vorzeichnung";

export type { Vorzeichnung };

export type Format = "S" | "N" | "K" | "Z" | "C";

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
  /**
   * namen: weiße Tasten, deren Name zur Orientierung daraufsteht (nie die gesuchte).
   * zaehlweg: Nummern 1 bis n auf den Tasten von der ersten markierten (Start, zählt nicht) bis zur zweiten, in dieser Reihenfolge
   * (nur Darstellung, für den Lösungsweg; zeigt nie die Zahl vorab).
   */
  | { art: "klaviatur"; von: number; bis: number; markiert: number[]; namen?: number[]; zaehlweg?: boolean };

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
  format: Format | "H" | "V";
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
  /** Bild oder Text zur Aufgabe; fehlt nur in einem Schritt einer Kette, wenn das Bild der Kette genügt */
  reiz?: Anzeige;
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

/**
 * Halbtonschritte markieren (nur als Schritt einer Kette): Die Noten stehen in einer Reihe, die Lücken zwischen zwei Nachbarnoten
 * sind antippbar. Lücke k liegt zwischen Ton k + 1 und Ton k + 2 (0 = zwischen dem 1. und 2. Ton).
 */
export interface AufgabeH extends Basis {
  format: "H";
  schluessel: Schluessel;
  toene: readonly Ton[];
  /** Lücken mit einem Halbtonschritt (die Lösung), aufsteigend */
  halbtoene: readonly number[];
  /** Bild zur Orientierung neben der Reihe (z. B. eine Klaviatur) */
  reiz?: Anzeige;
  hinweis?: string;
}

/**
 * Vorzeichen setzen (nur als Schritt einer Kette): Die Stammtöne stehen da; jede Note wird angetippt und schaltet zwischen
 * ohne Zeichen, ♯ und ♭ weiter. Geprüft wird die ganze Reihe auf einmal („Prüfen“).
 */
export interface AufgabeV extends Basis {
  format: "V";
  schluessel: Schluessel;
  /** Stammtöne ohne Vorzeichen, von unten nach oben */
  toene: readonly Ton[];
  /** Vorzeichen je Ton in der Lösung (0 = ohne, 1 = ♯, −1 = ♭) */
  ziel: readonly Vorzeichen[];
  /** Hilfe neben der Reihe (z. B. eine Klaviatur) */
  reiz?: Anzeige;
  hinweis?: string;
}

/** Ein Schritt einer Kette: eine Teilaufgabe ohne eigene Kennung, ohne Seed, Kapitel, Info und Regel (die gehören der Kette) */
type Teil<T> = Omit<T, "id" | "seed" | "station" | "kompetenz" | "info" | "regel">;
export type Schritt = Teil<AufgabeS> | Teil<AufgabeN> | Teil<AufgabeK> | Teil<AufgabeH> | Teil<AufgabeV>;

/**
 * Kette: Schritte nacheinander. `titel` des Schritts ist seine Überschrift („Stammtöne zählen“), `auftrag` seine Frage, `tipps`
 * und `erklaerung` gehören dem Schritt. Die Kette zeigt `reiz` (z. B. das Notenpaar) in jedem Schritt; ein Schritt kann mit seinem
 * eigenen `reiz` ein Bild dazutun (z. B. die Klaviatur ab Schritt 2). `tipps` und `erklaerung` der Kette stehen für das Ganze.
 * `loesungsbild` steht im Lösungsweg unter den Schritten (z. B. die Klaviatur mit Zählweg).
 */
export interface AufgabeC extends Basis {
  format: "C";
  reiz?: Anzeige;
  schritte: readonly Schritt[];
  loesungsbild?: Anzeige | readonly Anzeige[];
  /** Was diese Kette inhaltlich ist (Tonart, Notenpaar), für die Wiederholungssperre: gleich bei gleicher Tonart in anderem Schlüssel; nur Darstellung, nicht im Fingerabdruck */
  inhalt?: string;
}

export type Aufgabe = AufgabeS | AufgabeN | AufgabeK | AufgabeZ | AufgabeC;
/** Alles, was geprüft werden kann: Aufgaben und die Antwortarten H und V, die es nur als Schritt einer Kette gibt */
export type AufgabeAlle = Aufgabe | AufgabeH | AufgabeV;

/** Alles, was ein Kind eingeben kann; je Format ist nur das passende Feld gefüllt (JSON-tauglich) */
export interface Eingaben {
  wahl?: string;
  ton?: Ton;
  taste?: number;
  /** K mit Folge: die getippten Tasten der Reihe nach */
  tasten?: number[];
  /** Z: gewählte Paare, linke id → rechte id */
  paare?: Record<string, string>;
  /** H: markierte Lücken (siehe AufgabeH) */
  luecken?: number[];
  /** V: Vorzeichen je Ton (0 = ohne, 1 = ♯, −1 = ♭), ein Eintrag je Ton */
  zeichen?: number[];
  /** C: die Eingaben je Schritt, in der Reihenfolge der Schritte */
  schritte?: Eingaben[];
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
  /** C: der Schritt (0 = erster), an dem die Kette hängt; Fehlercode und Hinweis sind die des Schritts */
  schritt?: number;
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
  /** Fehlercodes der falschen Versuche (bei einer Kette mit „s1-“, „s2-“ … für den Schritt) */
  fehler?: string[];
  /** Kette: gemachte Prüfungen je Schritt (nur die erreichten Schritte) */
  versucheJeSchritt?: number[];
}
