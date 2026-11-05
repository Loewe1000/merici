/**
 * Aufgabenformate der Codierwerkstatt (docs/KODIERWELT.md, Abschnitt 4): Datenformen und Prüfregeln.
 * Reine Daten: Generatoren (`generatoren.ts`) erzeugen sie aus einem Seed, `pruefen.ts` bewertet Antworten.
 * Die Ansichten (`src/components/kodier/`) zeigen sie nur an.
 */
import type { Armstellung, BraillePunkte, Winkerpaar } from "./codes";
import type { DivisionsZeile } from "./zahlen";
import type { Raster } from "./raster";

export type Format = "Z" | "E" | "T" | "F" | "S" | "R" | "B" | "P";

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
  | "asciiKlein";

export const FORMAT_NAMEN: Readonly<Record<Format, string>> = {
  Z: "Zuordnen",
  E: "Einstellen",
  T: "Eintippen",
  F: "Fehler finden",
  S: "Auswählen",
  R: "Rechenweg",
  B: "Begründen",
  P: "Programmieren",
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
  | { art: "bitstrom"; bits: string; bitProPixel?: 1 | 2 };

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
   * `hinweis` und `fehlercode`: Rückmeldung und Fehlerart genau für diese Antwort, wenn sie falsch gewählt wird
   * (ersetzen den allgemeinen Hinweis und den allgemeinen Fehlercode, z. B. „Reihe gespiegelt gelesen“)
   */
  optionen: readonly { id: string; anzeige: Anzeige; text: string; hinweis?: string; fehlercode?: string }[];
  richtig: string;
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

export type Aufgabe = AufgabeZ | AufgabeE | AufgabeT | AufgabeF | AufgabeS | AufgabeR | AufgabeB | AufgabeP;

/** Ergebnis der Prüfung: `fehlercode` ist stabil und ohne Zahlen (für „Häufige Fehler“ der Lehrkraft). */
export interface Pruefung {
  richtig: boolean;
  fehlercode?: string;
  /** Nur für das Kind, in „du“-Form, nie „Falsch“ */
  hinweis?: string;
}
