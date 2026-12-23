/**
 * Datenform der Sprach-Aufgaben (Deutsch, Englisch, Französisch, Spanisch, Latein). Eine Aufgabe ist reines JSON: Sie entsteht aus
 * Seed und Stufe (katalog.ts) und steht unverändert in `task.data`. Server, Selbsttest und Oberfläche lesen dieselbe Form.
 *
 * Formate:
 * - S Auswählen: Satz oder Wort zeigen, eine von mehreren Antworten wählen.
 * - Z Zuordnen: linke Karten rechten Karten zuordnen (3 bis 5 Paare). Mit `koerbe` sind die rechten Karten Körbe (2 bis 4), in die
 *   mehrere linke Karten gehören können (Wortarten, Kasus, Genus sortieren).
 * - R Reihenfolge: Wörter oder Satzteile in die richtige Reihenfolge bringen (Satzbau, Fragesatz, Verneinung).
 * - W Wort eingeben: ein Wort oder eine kurze Form tippen (Verbform, Pluralform, Übersetzung eines Wortes). Geprüft wird
 *   deterministisch: Leerzeichen, Apostroph-Formen und (je nach Angabe) Groß- und Kleinschreibung zählen nicht; ein fehlender oder
 *   falscher Akzent und ein Tippfehler bekommen eine eigene Rückmeldung.
 * - C Kette: mehrere Schritte nacheinander (S, W oder R). Der nächste Schritt erscheint erst, wenn der vorige stimmt.
 */

export type Format = "S" | "Z" | "R" | "W" | "C";

/** Sprache eines Textes (für Darstellung, Zeichenleiste und später Vorlesen) */
export type Sprache = "de" | "en" | "fr" | "es" | "la";

/**
 * Anzeige: ein Text, Zeilenumbrüche („\n“) bleiben erhalten. `**fett**` hebt ein Wort hervor (z. B. das zu bestimmende Wort im
 * Satz), `___` steht für die Lücke im Satz. `sprache` sagt, in welcher Sprache der Text steht (nur Darstellung).
 */
export interface Anzeige {
  art: "text";
  text: string;
  sprache?: Sprache;
}

export interface Option {
  id: string;
  /** Text der Option */
  text: string;
  /** Rückmeldung, wenn diese falsche Option gewählt wurde (nennt nie die Lösung) */
  hinweis?: string;
  fehlercode?: string;
}

export interface Info {
  titel: string;
  absaetze: readonly string[];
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
   * `tipps` und `erklaerung`. Nur für Gegebenes, das zur Aufgabe gehört (z. B. ein kurzer Text, auf den sich die Fragen beziehen).
   */
  info?: Info;
  /** Regel in eigenem Kasten (nummerierte Schritte), nur wenn sie Teil der Aufgabe ist, nicht für gelernten Stoff */
  regel?: { titel: string; schritte: readonly string[] };
  /** drei Tipps, vom allgemeinen zum genauen; keiner verrät die Lösung */
  tipps: readonly [string, string, string];
  /** „So geht es“ nach dem Lösen oder Scheitern */
  erklaerung: string;
}

export interface AufgabeS extends Basis {
  format: "S";
  /** Satz oder Wort zur Frage */
  reiz?: Anzeige;
  optionen: readonly Option[];
  richtig: string;
  /** Rückmeldung für falsche Optionen ohne eigenen Hinweis */
  hinweis?: string;
}

/** Eine Karte beim Zuordnen */
export interface Karte {
  id: string;
  text: string;
  sprache?: Sprache;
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
  /** Satz zur Aufgabe über den Karten bzw. Körben. Wenn gesetzt, Teil des Fingerabdrucks. */
  reiz?: Anzeige;
  /** linke Karten in der gezeigten Reihenfolge (3 bis 6; bei Körben bis 8) */
  links: readonly Karte[];
  /** rechte Karten bzw. Körbe in der gezeigten Reihenfolge */
  rechts: readonly Karte[];
  /** richtige Paare: linke id → rechte id (bei Körben dürfen mehrere linke Karten in denselben Korb) */
  loesung: Readonly<Record<string, string>>;
  /** rechte Karten sind Körbe (Sortieren): mehrere linke Karten je Korb möglich, ein Korb darf leer bleiben */
  koerbe?: boolean;
  /** Überschriften der Spalten (nur Darstellung, nicht bei Körben) */
  koepfe?: readonly [string, string];
  /** Gezielte Rückmeldung für typische Fehlpaarungen; nennt nur die beiden Karten des Paares. Nicht im Fingerabdruck. */
  falsch?: readonly FalschPaar[];
  /** Hinweis je rechter Karte, wenn sie falsch gewählt wurde und kein `falsch`-Eintrag passt (spricht nur über diese Karte) */
  hinweiseRechts?: Readonly<Record<string, string>>;
  /** Hinweis je linker Karte, wenn ihr Paar falsch ist und weder `falsch` noch `hinweiseRechts` passt (nennt die Lösung nie) */
  hinweise?: Readonly<Record<string, string>>;
  hinweis?: string;
}

/** Typische falsche Reihenfolge (vollständig, als Indizes in `teile`) mit eigener Rückmeldung */
export interface FalschReihe {
  reihe: readonly number[];
  fehlercode: string;
  hinweis: string;
}

export interface AufgabeR extends Basis {
  format: "R";
  /** Satz oder Hinweis zur Aufgabe (z. B. die deutsche Bedeutung) */
  reiz?: Anzeige;
  /** Kärtchen in der gezeigten (gemischten) Reihenfolge; nie schon in der Lösungsreihenfolge */
  teile: readonly string[];
  /** richtige Reihenfolge als Indizes in `teile` */
  loesung: readonly number[];
  /** weitere richtige Reihenfolgen (Indizes in `teile`); gezeigt wird immer `loesung`. Wenn gesetzt, Teil des Fingerabdrucks. */
  auchRichtig?: readonly (readonly number[])[];
  sprache?: Sprache;
  /** Beschriftung der Richtung, z. B. „Satzanfang → Satzende“ */
  richtung: string;
  /** typische falsche Reihenfolgen (z. B. deutsche Wortstellung im Englischen) */
  falsch?: readonly FalschReihe[];
  hinweis?: string;
}

/** Typische falsche Eingabe mit eigener Rückmeldung; verglichen wird nach derselben Normalisierung wie die Lösung */
export interface FalschWort {
  eingabe: string;
  fehlercode: string;
  hinweis: string;
}

export interface AufgabeW extends Basis {
  format: "W";
  /** Satz mit `___` an der Stelle der Lücke, oder das Wort, zu dem etwas gesucht ist */
  reiz?: Anzeige;
  /** alle richtigen Schreibweisen; die erste ist die Musterlösung */
  loesungen: readonly string[];
  /** Sprache der Eingabe: bestimmt Zeichenleiste und Akzentprüfung */
  sprache: Sprache;
  /**
   * Groß- und Kleinschreibung zählt (Standard: nur im Deutschen). Ohne diese Angabe ist „Kind“ statt „kind“ im Englischen richtig.
   * Eine richtige Antwort mit falscher Großschreibung gibt dann einen eigenen Fehler.
   */
  gross?: boolean;
  /** Akzente und Längenzeichen zählen nicht (Standard: Latein ja, sonst nein). */
  ohneAkzente?: boolean;
  /** Kurztext vor dem Feld, z. B. „il“ (Pronomen vor der Verbform) */
  vor?: string;
  /** Kurztext hinter dem Feld */
  nach?: string;
  /** typische falsche Eingaben; werden vor den allgemeinen Regeln geprüft. Nicht im Fingerabdruck. */
  falsch?: readonly FalschWort[];
  hinweis?: string;
}

/** Ein Schritt einer Kette: eine Teilaufgabe ohne eigene Kennung, ohne Seed, Kapitel, Info und Regel (die gehören der Kette) */
type Teil<T> = Omit<T, "id" | "seed" | "station" | "kompetenz" | "info" | "regel">;
export type Schritt = Teil<AufgabeS> | Teil<AufgabeW> | Teil<AufgabeR>;

/**
 * Kette: Schritte nacheinander. `titel` des Schritts ist seine Überschrift („Kasus bestimmen“), `auftrag` seine Frage, `tipps`
 * und `erklaerung` gehören dem Schritt. Die Kette zeigt `reiz` (z. B. den Satz) über allen Schritten.
 */
export interface AufgabeC extends Basis {
  format: "C";
  reiz?: Anzeige;
  schritte: readonly Schritt[];
  /** Was diese Kette inhaltlich ist (z. B. das Wort), für die Wiederholungssperre; nicht im Fingerabdruck */
  inhalt?: string;
}

export type Aufgabe = AufgabeS | AufgabeZ | AufgabeR | AufgabeW | AufgabeC;
/** Alles, was geprüft werden kann */
export type AufgabeAlle = Aufgabe;
/** Teilaufgabe, die selbst ein Feld hat (alles außer der Kette) */
export type Einzelaufgabe = Exclude<Aufgabe, AufgabeC>;

/** Alles, was ein Kind eingeben kann; je Format ist nur das passende Feld gefüllt (JSON-tauglich) */
export interface Eingaben {
  /** S: gewählte Option */
  wahl?: string;
  /** Z: gewählte Paare, linke id → rechte id */
  paare?: Record<string, string>;
  /** R: gelegte Reihenfolge (Indizes in `teile`) */
  reihe?: number[];
  /** W: getippter Text */
  text?: string;
  /** C: die Eingaben je Schritt, in der Reihenfolge der Schritte */
  schritte?: Eingaben[];
}

/** Stand eines Paares nach dem Prüfen (Z) */
export interface PaarStand {
  links: string;
  richtig: boolean;
  fehlercode?: string;
  hinweis?: string;
}

export interface Pruefung {
  richtig: boolean;
  fehlercode?: string;
  hinweis?: string;
  /** richtig, aber mit Anmerkung (kostet keinen Versuch), z. B. Großschreibung, die nicht zählt */
  anmerkung?: string;
  /** Z: Stand je Paar */
  paare?: PaarStand[];
  /** Z: Fehlercodes aller falschen Paare (der erste steht auch in `fehlercode`) */
  fehlercodes?: string[];
  /** R: erster falscher Platz (0 = erster) */
  stelle?: number;
  /** C: der Schritt (0 = erster), an dem die Kette hängt; Fehlercode und Hinweis sind die des Schritts */
  schritt?: number;
}

/** Protokoll einer Aufgabe in Kurzform (Textfassung) */
export interface SpracheLog {
  v: 1;
  ergebnis: "first" | "second" | "failed";
  versuche: number;
  tipps: number;
  antwort: Eingaben;
  fehler?: string[];
  versucheJeSchritt?: number[];
}
