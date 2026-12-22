/**
 * Aufgabenformate der Codierwerkstatt (docs/KODIERWELT.md, Abschnitt 4): Datenformen und Prüfregeln.
 * Reine Daten: Generatoren (`generatoren.ts`) erzeugen sie aus einem Seed, `pruefen.ts` bewertet Antworten.
 * Die Ansichten (`src/components/kodier/`) zeigen sie nur an.
 */
import type { Armstellung, BraillePunkte, Winkerpaar } from "./codes";
import type { DivisionsZeile } from "./zahlen";
import type { Raster } from "./raster";
import type { Program } from "@schule/kurse/src/course/engine.ts";

/**
 * Z Zuordnen, E Einstellen, T Eintippen, F Fehler finden, S Auswählen (auch mehrere richtige), R Rechenweg, B Lückentext,
 * P Programmieren, O Reihenfolge (Karten ordnen), K Tabelle ausfüllen (feste Zellen und Eingabezellen).
 */
export type Format = "Z" | "E" | "T" | "F" | "S" | "R" | "B" | "P" | "O" | "K";

/** Tafeln, die als Hilfe neben der Aufgabe stehen können. */
export type TafelArt =
  | "morse"
  | "winker"
  | "braille"
  | "hex"
  /** Morse-Ziffern 0 bis 9 */
  | "morse-ziffern"
  /** Braille-Zahlzeichen und die Zellen für 1 bis 9 und 0 */
  | "brailleZahl"
  /** ASCII-Tabelle: Leerzeichen, Ziffern, Großbuchstaben mit dezimaler Nummer */
  | "ascii"
  /** ASCII-Tabelle mit großen und kleinen Buchstaben (zwei Zeilen: Groß, klein) */
  | "asciiKlein"
  /** ASCII-Tabelle mit Hex-Byte: Leerzeichen, Satzzeichen und Zeilenumbruch, Großbuchstaben, kleine Buchstaben (je Zeichen und Hex-Byte) */
  | "asciiHex"
  /** Tafel des Freimaurer-Codes: vier Gitter mit Buchstaben (Anzeige „freimaurer-tafel“) */
  | "freimaurer"
  /** EAN-8-Kodierungstabelle: Ziffer, L-Code (linke Hälfte), R-Code (rechte Hälfte) */
  | "ean8";

export const FORMAT_NAMEN: Readonly<Record<Format, string>> = {
  Z: "Zuordnen",
  E: "Einstellen",
  T: "Eintippen",
  F: "Fehler finden",
  S: "Auswählen",
  R: "Rechenweg",
  B: "Begründen",
  P: "Programmieren",
  O: "Reihenfolge",
  K: "Tabelle ausfüllen",
};

/** Etwas, das man sich ansieht: ein Code, eine Zahl, eine Farbe. Die Ansicht wählt das passende Darstellungshilfsmittel. */
export type Anzeige =
  | { art: "text"; text: string }
  /** `kopf`: je Gruppe eine Beschriftung darüber (z. B. die Ziffer in der zerrissenen Tafel) */
  | { art: "morse"; code: string; kopf?: readonly string[] }
  | { art: "winker"; folge: readonly (readonly [Armstellung, Armstellung])[] }
  /** `nummern: false` zeigt die Zellen ohne Punktnummern (Standard: mit) */
  | { art: "braille"; folge: readonly BraillePunkte[]; nummern?: boolean }
  | { art: "farbe"; rgb: readonly [number, number, number]; name?: string; zeigeZahlen?: boolean }
  | { art: "bits"; bits: readonly number[] }
  /** Ein Bild aus Pixeln (Bildkodierung). `bits`: Ziffern im Pixel oder darunter; `nummern`: Zeilennummern links; `beschriftung`: Name unter dem Bild */
  | { art: "raster"; raster: Raster; bits?: "keine" | "im-pixel" | "darunter"; nummern?: boolean; beschriftung?: string }
  /** Eine lange Bitfolge in Schreibmaschinenschrift, die umbricht (Bildkodierung) */
  | { art: "bitstrom"; bits: string; bitProPixel?: 1 | 2 }
  /**
   * Strichcode aus Modulen (schwarz 1, weiß 0): 67 Module sind eine ganze EAN-8 (Start, Mitte und Ende länger, die acht Blöcke
   * unten markiert), 7 Module ein einzelner Block mit sichtbaren Modulgrenzen. Ohne Ziffern darunter.
   */
  | { art: "strichcode"; module: string }
  /**
   * Programmtext in Schreibmaschinenschrift mit Zeilennummern. `markiert`: Zeilen (ab 1), die hervorgehoben werden.
   * `zeilennummern: false` blendet die Nummern aus (z. B. eine einzelne Zeile auf einer Karte). `sprache` färbt nur ein.
   */
  | { art: "code"; sprache: CodeSprache; text: string; markiert?: readonly number[]; zeilennummern?: boolean; ersteZeile?: number }
  /** Nassi-Shneiderman-Diagramm aus einem Baum (siehe `StruktoKnoten`) */
  | { art: "struktogramm"; baum: StruktoKnoten; unterschrift?: string }
  /** Tabelle mit Kopfzeile. `hervor`: Zellen als [Zeile, Spalte] (beide ab 0, die Kopfzeile zählt nicht als Zeile) */
  | { art: "tabelle"; kopf?: readonly string[]; zeilen: readonly (readonly string[])[]; hervor?: readonly (readonly [number, number])[]; unterschrift?: string }
  /**
   * Diagramm aus Daten (Datenanalyse): Säulen (Vergleich), Linie (Verlauf) oder Kreis (Anteile). `einheit` steht an den Werten und
   * auf der Achse; `achse` ist die Beschriftung der Werteachse. `min` (Standard 0), `max` und `schritt` bestimmen die Achse
   * (Standard: aus den Daten, mit schönen Schritten). `werteZeigen` schreibt die Werte an Säulen und Punkte (Kreis: immer).
   */
  | {
      art: "diagramm";
      typ: "saeulen" | "linie" | "kreis";
      daten: readonly DiagrammPunkt[];
      einheit?: string;
      achse?: string;
      min?: number;
      max?: number;
      schritt?: number;
      werteZeigen?: boolean;
      unterschrift?: string;
    }
  /** Graph aus Knoten und Kanten (Netzwerkskizze, Automat, Baum); Maße ergeben sich aus den Koordinaten */
  | { art: "graph"; knoten: readonly GraphKnoten[]; kanten: readonly GraphKante[]; unterschrift?: string }
  /**
   * Ein kleines Nutrotto-Programm und/oder die Welt dazu (Algorithmik). `programm` ist ein Programmbaum der Kurs-Engine
   * (Bausteine und Ausführung: programmWelt.ts); `darstellung` wählt Blöcke (Standard) oder Python-Text; `welt` zeigt den
   * Startzustand von oben mit Feldnummern (`koordinaten: false` blendet sie aus). Mindestens eins von `programm` und `welt`.
   * Programm und Welt sind Inhalt, `darstellung`, `koordinaten` und `unterschrift` nicht (siehe KODIER_KEY_OHNE).
   */
  | { art: "programm"; programm?: Program; darstellung?: "bloecke" | "python"; welt?: Weltbeschreibung; koordinaten?: boolean; unterschrift?: string }
  /**
   * Freimaurer-Code als echte Zeichen (Geheimschrift, Kryptologie): jeder Buchstabe von `zeichen` wird als Glyphe gezeichnet
   * (Gitter oder Kreuz, mit oder ohne Punkt; Aufbau und Zuordnung: freimaurer.ts). Erlaubt sind A bis Z und Leerzeichen (Wortlücke).
   * Alles darin ist Inhalt (der Fingerabdruck ändert sich mit den Zeichen), `unterschrift` nicht.
   */
  | { art: "freimaurer"; zeichen: string; unterschrift?: string }
  /** Die Tafel des Freimaurer-Codes: die vier Gitter (A bis I, J bis R, S bis V, W bis Z) mit den Buchstaben darin. Ohne eigenen Inhalt. */
  | { art: "freimaurer-tafel" };

/**
 * Die Welt einer Anzeige „programm“ als Gartenkarte der Kurse: eine Zeile je Reihe, alle gleich lang. Zeichen: `.` Weg,
 * `#` Fels, `~` Wasser, `i` Eis, `k` Karotte, `F` Fahne, `^ > v <` Nutrotto (Start und Blickrichtung nach oben, rechts, unten, links).
 */
export interface Weltbeschreibung {
  karte: readonly string[];
}

/** Ein Wert eines Diagramms mit seiner Beschriftung (Säule, Punkt oder Kreisstück) */
export interface DiagrammPunkt {
  rubrik: string;
  wert: number;
}

export type CodeSprache = "python" | "pseudocode" | "sql";

/** Baum eines Struktogramms: Anweisung, Folge, Verzweigung (ja/nein), Zählschleife, Schleife mit Bedingung */
export type StruktoKnoten =
  /** `aufruf`: Aufruf eines Unterprogramms, gezeichnet mit doppelten Seitenstrichen (z. B. „durchschnitt_berechnen()“) */
  | { typ: "anweisung"; text: string; aufruf?: boolean }
  | { typ: "sequenz"; schritte: readonly StruktoKnoten[] }
  /** Ohne `nein` bleibt der Nein-Zweig leer. */
  | { typ: "verzweigung"; bedingung: string; ja: StruktoKnoten; nein?: StruktoKnoten }
  /** `kopf`: z. B. „für i von 1 bis 5“ */
  | { typ: "zaehlschleife"; kopf: string; rumpf: StruktoKnoten }
  /** `pruefung`: „vorn“ (Standard, Bedingung oben) oder „hinten“ (Bedingung unten) */
  | { typ: "schleife"; bedingung: string; rumpf: StruktoKnoten; pruefung?: "vorn" | "hinten" };

/** Knoten eines Graphen; (x, y) ist die Mitte, ungefähr in Pixeln (ein Kreis ist etwa 56 breit, ein Abstand von 120 ist ein guter Anfang) */
export interface GraphKnoten {
  id: string;
  x: number;
  y: number;
  text: string;
  form?: "kreis" | "rechteck";
  /** Endzustand: doppelter Kreis */
  ende?: boolean;
  /** Startpfeil von links auf den Knoten */
  start?: boolean;
  /** Knoten betont (z. B. der aktuelle Zustand) */
  hervor?: boolean;
  /** Knoten ausgefallen: gestrichelter Rand, blasse Füllung, rotes Kreuz; seine Leitungen sind gestrichelt und blass */
  aus?: boolean;
}

export interface GraphKante {
  von: string;
  nach: string;
  text?: string;
  /** Pfeilspitze am Ende (Standard: ungerichtet, eine Linie) */
  gerichtet?: boolean;
  /** Krümmung in Pixeln (positiv nach links in Laufrichtung); Hin- und Rückkante zwischen zwei Knoten biegen sich von selbst */
  bogen?: number;
  /** Schleife auf sich selbst (von = nach): wo sie liegt (Standard oben) */
  lage?: "oben" | "unten" | "links" | "rechts";
  hervor?: boolean;
}

/** Info-Kasten (Erarbeitung): Titel, kurze Absätze, optional eine Anzeige darunter (z. B. ein Struktogramm oder eine Tabelle) */
export interface Info {
  titel: string;
  absaetze: readonly string[];
  anzeige?: Anzeige;
}

export interface Basis {
  /** Stabile Kennung des Generators, z. B. `bi1-schalter-einstellen` */
  id: string;
  seed: number;
  format: Format;
  /** Station und Kompetenz aus docs/KODIERWELT.md, z. B. „Schalterreihe“ und „BI1“ */
  station: string;
  kompetenz: string;
  titel: string;
  /** Der Auftrag an das Kind, in „du“-Form: kurz (Rahmen, dann die Frage); Regeln und Verfahren gehören in `regel` */
  auftrag: string;
  /** Regel oder Verfahren als nummerierte Schritte in eigenem Kasten unter dem Auftrag (nur Text, nicht im Fingerabdruck) */
  regel?: { titel: string; schritte: readonly string[] };
  /** Erarbeitung: Info-Kasten mit kurzer Erklärung, steht über dem Auftrag (nur Text und Bild, nicht im Fingerabdruck) */
  info?: Info;
  /** Drei Tipps von Richtung bis fast Lösung (Abschnitt 11 der Brief-Regeln: nie die Lösung im Text) */
  tipps: readonly [string, string, string];
  /** Was nach dem Lösen steht: warum es so ist */
  erklaerung: string;
}

export interface Karte {
  id: string;
  anzeige: Anzeige;
}

export interface AufgabeZ extends Basis {
  format: "Z";
  links: readonly Karte[];
  rechts: readonly Karte[];
  /** Karte links → Karte rechts */
  loesung: Readonly<Record<string, string>>;
  /** Tabelle zum Nachsehen: 'morse' | 'winker' | 'braille' */
  tafel?: TafelArt;
  /** Tafel steht immer sichtbar da (bei ZC2: Das Alphabet ist Hilfsmittel, kein Auswendiglernstoff). */
  tafelOffen?: boolean;
  /** Zusätzlicher Hilfetext über den Karten (z. B. ein Codebuch) */
  hilfeText?: string;
  /** Aufgabenbezogener Satz nach einem falschen Versuch (sonst ein neutraler Satz nach Tafel oder Codebuch) */
  hinweis?: string;
}

/** `lampen`: drei Scheinwerfer Rot, Grün, Blau an oder aus (`zielRgb` mit 0 oder 255, `start` mit 0 oder 1 je Lampe) */
export type EGeraet = "schalter" | "farbe" | "morse" | "braille" | "winker" | "raster" | "lampen";

export interface AufgabeE extends Basis {
  format: "E";
  geraet: EGeraet;
  // Schalterreihe
  stellen?: number;
  ziel?: number;
  start?: readonly number[];
  /** Nach dem Einstellen zusätzlich die angezeigte Dezimalzahl abfragen (BI1). */
  zahlAbfrage?: boolean;
  /** Ziel als Bitmuster (z. B. „10110“) statt als Dezimalzahl */
  zielBits?: string;
  /** Schalterreihe: Das Ziel nicht anzeigen (das Kind findet es selbst, z. B. eins weiterzählen); `ziel` bleibt für die Prüfung */
  zielNichtZeigen?: boolean;
  /** Ziel als großer Text (z. B. eine Hex-Ziffer) */
  zielText?: string;
  /** Schalterreihe als zwei Viererblöcke mit Stellenwerten zeigen (Hex-Byte einstellen, `stellen` 8) */
  anzeige?: "viererbloecke";
  // Farbmischer
  zielRgb?: readonly [number, number, number];
  zielName?: string;
  /** Ziel als Fläche zeigen, aber die RGB-Zahlen verbergen (sonst abschreibbar). */
  zielVerdeckt?: boolean;
  /** Erlaubte Abweichung je Farbkanal, wenn die Zielfarbe nur visuell gezeigt wird. */
  toleranz?: number;
  // Morsetaste
  wort?: string;
  zielCode?: string;
  // Braille-Zelle / Winker
  buchstabe?: string;
  zielPunkte?: BraillePunkte;
  /** Braille-Zelle ohne Punktnummern zeigen; `zielText` ist dann die Angabe (z. B. „1 2 5“), `zielLabel` ihre Überschrift */
  ohneNummern?: boolean;
  zielLabel?: string;
  zielPaar?: Winkerpaar;
  /** Mehrzeichen-Einstellen (siehe mehrzeichen.ts): ein Wort Zeichen für Zeichen. `wort` nennt die Zeichen, genau eine der drei Listen ist gesetzt. */
  zielPaare?: readonly Winkerpaar[];
  zielZellen?: readonly BraillePunkte[];
  zielCodes?: readonly string[];
  // Pixelraster (Bildkodierung)
  /** Zielbild (`pixel` ist die richtige Antwort) und Form der Zeichenfläche. Die Bühne zeichnet es nie, bevor die Aufgabe gelöst ist. */
  raster?: Raster;
  /** Anfangsbild; ohne Angabe ist alles weiß */
  rasterStart?: readonly number[];
  /** Die gezeigte Folge (Bits → Bild) */
  bitfolge?: string;
  /** Die Breite steht groß in der Bühne */
  breiteGenannt?: boolean;
  /** Wie der Bit-Strom zuerst steht; mit dem zweiten Tipp wechselt er auf Zeilen */
  zeigeBitStrom?: "durchgehend" | "zeilen";
  tafel?: TafelArt;
  tafelOffen?: boolean;
}

export interface AufgabeT extends Basis {
  format: "T";
  reiz: readonly Anzeige[];
  eingabe: {
    label: string;
    platzhalter: string;
    art: "text" | "zahl" | "morse" | "bits" | "hex" | "rgb" | "bitzeilen";
    /** `bitzeilen` (Bild als Bitfolge): ein Feld je Zeile; die Eingabe ist der Text aller Zeilen, durch Leerzeichen verbunden */
    zeilen?: number;
    breite?: number;
    bitProPixel?: 1 | 2;
    /** `bits`: Die Länge des Codes zählt, führende Nullen müssen mitgeschrieben werden. Ohne das Feld sind sie freiwillig. */
    genaueLaenge?: boolean;
  };
  // `rgb`: drei Felder Rot, Grün, Blau; die Eingabe ist der Text „R, G, B“
  /** Erlaubte Antworten, schon normalisiert (Großschreibung, ohne Leerzeichen) */
  erwartet: readonly string[];
  tafel?: TafelArt;
  tafelOffen?: boolean;
  /** Aufgabenbezogener Hinweis nach einem falschen Versuch (ergänzt die allgemeinen Prüfregeln) */
  hinweis?: string;
}

export interface AufgabeF extends Basis {
  format: "F";
  /** division = Divisionsmethode; sequenz = eine Folge mit genau einer falschen Stelle */
  art?: "division" | "sequenz";
  zahl?: number;
  basis?: number;
  /** Die gezeigte Rechnung, mit genau einer falschen Zeile */
  zeilen?: readonly DivisionsZeile[];
  /** Index der falschen Stelle: eine Zeile, oder `zeilen.length` für das Ergebnis darunter */
  fehlerIndex: number;
  fehlerCode: string;
  /** Wie die Zeile richtig lauten müsste */
  richtigeZeile?: DivisionsZeile;
  /** Das Ergebnis, wie es jemand aus den Resten gelesen hat (richtig oder falsch herum) */
  ergebnis?: string;
  /** Sequenz: gezeigte und richtige Folge (gleiche Länge, genau eine Abweichung) */
  tokens?: readonly string[];
  richtig?: readonly string[];
  /** Sequenz mit Braille-Zellen: die gezeigten Zellen (gleiche Länge wie `tokens`; die Tokens sind dann die Punktnummern als Text) */
  punkte?: readonly BraillePunkte[];
  /** Sequenz mit Winkerfiguren: die gezeigten Figuren (gleiche Länge wie `tokens`; die Tokens sind die Buchstaben, die sie zeigen, oder „?“) */
  winker?: readonly Winkerpaar[];
  /** Zusätzlicher Reiz über der Folge (z. B. der Morse-Code oder das Codebuch) */
  reiz?: Anzeige;
  /** Sequenz: Über jedem Glied der Folge ein Zeichen (das Code-Zeichen oder die Zahl), damit Code und Decodierung Stelle für Stelle untereinander stehen */
  oben?: readonly string[];
  tafel?: TafelArt;
  tafelOffen?: boolean;
}

export interface AufgabeS extends Basis {
  format: "S";
  reiz: Anzeige;
  /**
   * Weitere Anzeigen in der Bühne, unter dem Reiz (z. B. die Abfrage zur Tabelle, der Automat zum Programmtext). Optional.
   * Inhalt wie `reiz`: Sie gehen in den Fingerabdruck ein; bestehende Aufgaben ohne `zusatz` behalten ihren.
   */
  zusatz?: readonly Anzeige[];
  /**
   * `hinweis` und `fehlercode`: Rückmeldung und Fehlerart genau für diese Antwort, wenn sie falsch gewählt wird
   * (ersetzen den allgemeinen Hinweis und den allgemeinen Fehlercode, z. B. „Reihe gespiegelt gelesen“)
   */
  optionen: readonly { id: string; anzeige: Anzeige; text: string; hinweis?: string; fehlercode?: string }[];
  richtig: string;
  /**
   * Mehrfachauswahl: die ids aller richtigen Optionen (mindestens zwei). Dann zeigt die Ansicht Kästchen statt Auswahlknöpfen;
   * `richtig` nennt zur Verträglichkeit die erste dieser Optionen, maßgeblich ist diese Liste.
   */
  richtigMehrere?: readonly string[];
  /** Eine eigene Zeichentafel für diese Aufgabe (z. B. die Bergzeichen): je Eintrag eine Figur und ihre Bedeutung. Steht offen unter der Aufgabe. */
  tabelle?: readonly { anzeige: Anzeige; text: string }[];
  tafel?: TafelArt;
  tafelOffen?: boolean;
  /** Aufgabenbezogener Hinweis nach einem falschen Versuch */
  hinweis?: string;
  /** Der Reiz ist nur ein Platzhalter (die Antworten zeigen schon alles): keine Bühne mit Beschriftung zeigen */
  ohneBuehne?: boolean;
}

export interface AufgabeR extends Basis {
  format: "R";
  /** division = Divisionsmethode; stellen = Stellenwert-/Viererblocktabelle; farben = RGB in Hex */
  art?: "division" | "stellen" | "farben";
  zahl?: number;
  basis?: number;
  huelle?: "voll" | "halb" | "leer";
  /** Leicht: Quotient mit −/+ einstellen; schwer: Quotient selbst tippen. */
  quotientModus?: "stellen" | "eingabe";
  /** Stellen-Tabelle: Anzahl der Stellen und Leserichtung */
  stellen?: number;
  modus?: "lesen" | "schreiben";
  /** Zusätzlich die Summe der Beiträge abfragen (BI1). */
  summe?: boolean;
  /** Farbtabelle: die drei Kanäle */
  rgb?: readonly [number, number, number];
  /** Hex-Farbcode zurückrechnen (art „stellen“, Basis 16): welcher Kanal gefragt ist (0 Rot, 1 Grün, 2 Blau); `zahl` ist sein Wert, `rgb` der ganze Code */
  kanal?: 0 | 1 | 2;
  tafel?: TafelArt;
  tafelOffen?: boolean;
}

export interface AufgabeB extends Basis {
  format: "B";
  /** Text mit Lücken: Zeichenketten und `{ luecke: n }` abwechselnd */
  teile: readonly (string | { luecke: number })[];
  wortliste: readonly string[];
  loesung: readonly string[];
  /** Bild zur Aussage auf der Bühne */
  buehne: Anzeige;
}

export interface AufgabeP extends Basis {
  format: "P";
  ziel: number;
  stellen: number;
  /** Vorgegebenes Programm (Python) zum Weiterschreiben */
  starter: string;
  /** Musterlösung (Python) */
  loesung: string;
  /** kodier = Schalterwelt; werkstatt = Ausgabewelt für freie Codier-Programme */
  welt?: "kodier" | "werkstatt";
  /** Kennung der Werkstatt-Aufgabe (nur bei welt = "werkstatt") */
  taskId?: string;
  /** Konkretes Setup der Werkstatt-Aufgabe */
  setup?: unknown;
}

/** Reihenfolge: Karten in die richtige Reihenfolge bringen (Tippen oder Ziehen) */
export interface AufgabeO extends Basis {
  format: "O";
  /**
   * Optional: Etwas oder mehreres, das in der Bühne über den Karten steht (z. B. der Graph oder die Abfrage, zu der die Karten gehören).
   * Eine Anzeige oder eine Liste. Inhalt (geht in den Fingerabdruck ein); bestehende Aufgaben ohne `reiz` behalten ihren.
   */
  reiz?: Anzeige | readonly Anzeige[];
  /** Die Karten in der Anfangsreihenfolge (gemischt, nie schon richtig) */
  karten: readonly Karte[];
  /** Die ids der Karten in der richtigen Reihenfolge (alle Karten, jede einmal) */
  loesung: readonly string[];
  /** Beschriftung über dem ersten und unter dem letzten Platz (nur Darstellung), z. B. „zuerst“ und „zuletzt“ */
  markeAnfang?: string;
  markeEnde?: string;
  /** Aufgabenbezogener Satz nach einem falschen Versuch (ergänzt die Angabe der ersten falschen Stelle) */
  hinweis?: string;
}

/** Eine Zelle der Tabelle: ein fester Text oder eine Eingabezelle mit den erlaubten Antworten */
export type KZelle = string | { erwartet: readonly string[]; platzhalter?: string };

/** Tabelle ausfüllen (z. B. Tracetabelle): feste Zellen und Eingabezellen, je Zelle verglichen */
export interface AufgabeK extends Basis {
  format: "K";
  kopf: readonly string[];
  /** Zeilen aus festen Texten und Eingabezellen (`{ erwartet: [...] }`) */
  zeilen: readonly (readonly KZelle[])[];
  /** Etwas, das über der Tabelle steht (z. B. das Programm zur Tracetabelle) */
  reiz?: Anzeige;
  /** Weitere Anzeigen in der Bühne, unter dem Reiz (z. B. der Automat zur Tabelle). Optional; Inhalt wie `reiz` (geht in den Fingerabdruck ein). */
  zusatz?: readonly Anzeige[];
  unterschrift?: string;
  /** Aufgabenbezogener Satz nach einem falschen Versuch (ergänzt die Angabe der falschen Zellen) */
  hinweis?: string;
}

export type Aufgabe = AufgabeZ | AufgabeE | AufgabeT | AufgabeF | AufgabeS | AufgabeR | AufgabeB | AufgabeP | AufgabeO | AufgabeK;

/** Ergebnis der Prüfung: `fehlercode` ist stabil und ohne Zahlen (für „Häufige Fehler“ der Lehrkraft). */
export interface Pruefung {
  richtig: boolean;
  fehlercode?: string;
  /** Nur für das Kind, in „du“-Form, nie „Falsch“ */
  hinweis?: string;
  /** Das Programm (Format P) bricht mit einem Fehler ab: kein Versuch, nur die Meldung */
  laeuftNicht?: boolean;
}
