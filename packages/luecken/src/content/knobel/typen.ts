// Knobelbrett: ein Rätsel, an dem man probiert (statt Lücken auszufüllen). Reine Daten, JSON-tauglich: die Aufgabe wird so gespeichert
// und auf dem Server wieder gelesen. Regeln stehen als Namen mit Daten in der Aufgabe, die Funktionen dazu im Register (regeln.ts).
// Nur Fächer, die content/knobel/fach.ts laden (Mathe), kennen den Baustein.

import type { Content } from "../types";

/** Kästchen (Spalte, Zeile) bzw. Gitterpunkt (x | y), ganze Zahlen */
export type Zelle = [number, number];

// ---------------------------------------------------------------------------
// a) Karten legen

export interface Karte {
  text: string;
  /** Zahlenwert; fehlt = aus dem Text gelesen („7“, „0,5“), Rechenzeichen haben keinen */
  wert?: number;
}

/**
 * Teil einer Anordnung. Lage und Größe in Einheiten: 1 Einheit = eine Karte. Plätze werden in der Reihenfolge der Liste gezählt (ab 0).
 * Fertige Anordnungen (Zahlenmauer, Rechnung, Quadrat, Würfelnetz, Kassenzettel) baut anordnung.ts.
 */
export type Teil =
  /** Platz für eine Karte; stein = Aussehen eines Mauersteins; nimmt = nur Zahlen bzw. nur Rechenzeichen; name = zum Vorlesen */
  | { k: "platz"; x: number; y: number; b?: number; h?: number; form?: "stein"; nimmt?: "zahl" | "zeichen"; name?: string }
  /** fester Text; stein/karte = mit Kasten; klein = kleine Schrift; links = linksbündig */
  | { k: "text"; x: number; y: number; b?: number; h?: number; text: string; form?: "stein" | "karte"; klein?: true; links?: true }
  /** Zahl, die sich aus den Karten ergibt und beim Legen erscheint */
  | { k: "wert"; x: number; y: number; b?: number; h?: number; wert: Messung; form?: "stein" | "karte"; name?: string }
  /** Hintergrund: Kasten, Zettel, Riss (dunkler, gezackter Streifen) */
  | { k: "flaeche"; x: number; y: number; b: number; h: number; stil: "kasten" | "zettel" | "riss" }
  | { k: "linie"; von: Zelle; bis: Zelle };

export interface KartenBrett {
  art: "karten";
  /** Größe der Anordnung in Einheiten */
  breite: number;
  hoehe: number;
  teile: Teil[];
  /** Vorrat; gleiche Zahlen = mehrere Karten */
  karten: Karte[];
  /** jede Karte darf beliebig oft gelegt werden */
  mehrfach?: true;
}

// ---------------------------------------------------------------------------
// b) Kästchen färben

export interface FaerbenBrett {
  art: "faerben";
  spalten: number;
  zeilen: number;
  /** 1 oder 2 Farben zur Auswahl */
  farben: 1 | 2;
  /** vorgefärbte, nicht änderbare Kästchen: [Spalte, Zeile, Farbe] */
  fest?: [number, number, 1 | 2][];
  /** Kästchen, die es nicht gibt (Loch, Rand einer Figur) */
  frei?: Zelle[];
  /** Text je Kästchen, zeilenweise (Nummern von Lampen); "" = keiner */
  texte?: string[];
  /** kräftige Linie um die gefärbten Kästchen (für Aufgaben zum Umfang) */
  rand?: true;
  /** kräftige Linien zwischen Teilen des Bretts, von Gitterpunkt zu Gitterpunkt */
  linien?: [Zelle, Zelle][];
}

// ---------------------------------------------------------------------------
// c) Punkte setzen

export interface PunkteBrett {
  art: "punkte";
  xMax: number;
  yMax: number;
  /** Achsen mit Zahlen (sonst nur Gitter) */
  achsen?: true;
  /** gegebene Punkte */
  fest?: { bei: Zelle; name?: string }[];
  /** gegebene Linien (Streckenzüge) */
  linien?: Zelle[][];
  /** höchstens so viele Punkte (Standard 12) */
  hoechstens?: number;
  /**
   * mitgezeichnete Figur: „einzeln“ = je gesetztem Punkt das Vieleck aus den gegebenen Punkten und diesem Punkt,
   * „zusammen“ = ein Vieleck aus allen Punkten (außen herum), „folge“ = in der Reihenfolge des Setzens verbunden.
   */
  figur?: "einzeln" | "zusammen" | "folge";
}

// ---------------------------------------------------------------------------
// d) Bauen

export interface BauenBrett {
  art: "bauen";
  spalten: number;
  /** Zeile 0 = hinten, letzte Zeile = vorn */
  zeilen: number;
  /** höchste Turmhöhe */
  hoch: number;
  /** feste Türme: [Spalte, Zeile, Höhe] */
  fest?: [number, number, number][];
}

// ---------------------------------------------------------------------------
// e) Zahlen einstellen

export interface ZahlFeld {
  /** kurzer Name, zugleich Buchstabe in Rechnungen („a“, „b“, „l“) */
  name: string;
  /** Beschriftung unter dem Feld, z. B. „Kante“ */
  titel?: string;
  einheit?: string;
  /** höchstens so viele Ziffern (Standard 3) */
  stellen?: number;
}

export interface ZahlenBrett {
  art: "zahlen";
  felder: ZahlFeld[];
  /** Zeichen zwischen den Feldern: eins weniger als Felder, z. B. ["·", "·"]; fehlt = Abstand */
  zwischen?: string[];
  /** Text hinter dem letzten Feld, z. B. „= 24“ */
  danach?: string;
  /** mitgezeichnetes Bild: Rechteck (2 Felder) oder Quader aus Würfeln (3 Felder); die Zahlen sind Feldnummern */
  bild?: { art: "rechteck"; breite: number; hoehe: number; mauer?: true } | { art: "quader"; kanten: [number, number, number] };
}

export type Brett = KartenBrett | FaerbenBrett | PunkteBrett | BauenBrett | ZahlenBrett;

// ---------------------------------------------------------------------------
// Stand eines Bretts (Versuch des Kindes, Musterlösung)

export type Stand =
  /** je Platz die Nummer der Karte (Stelle in karten) oder null */
  | { art: "karten"; plaetze: (number | null)[] }
  /** Farbe je Kästchen, zeilenweise; 0 = leer */
  | { art: "faerben"; farben: number[] }
  | { art: "punkte"; punkte: Zelle[] }
  /** Höhe je Feld, zeilenweise */
  | { art: "bauen"; hoehen: number[] }
  /** getippte Texte je Feld */
  | { art: "zahlen"; texte: string[] };

export type StandVon<B extends Brett> = Extract<Stand, { art: B["art"] }>;

// ---------------------------------------------------------------------------
// Regeln, Messungen, Rätsel

/** Was am Versuch gemessen wird: Name im Register und Daten dazu */
export interface Messung { m: string; [daten: string]: unknown }
/** Bedingung: Name im Register und Daten dazu; sonst = eigener Satz, wenn sie nicht erfüllt ist */
export interface RegelAngabe { r: string; sonst?: string; [daten: string]: unknown }

/** Zeile „Dein Versuch gerade“: Name, gemessener Wert und (wenn vorgegeben) das Ziel daneben */
export interface Anzeige { name: string; wert: Messung; ziel?: number | string; einheit?: string }

export interface KnobelRaetsel {
  gap: "knobel";
  brett: Brett;
  /** Alle müssen erfüllt sein; gemeldet wird die erste, die nicht erfüllt ist (Reihenfolge = Reihenfolge der Meldungen) */
  regeln: RegelAngabe[];
  /** sofort sichtbare Messwerte des eigenen Versuchs; fehlt = keine (wenn sie zu viel verraten) */
  anzeige?: Anzeige[];
  /** eine Musterlösung (es darf weitere geben) */
  loesung: Stand;
  /** ein Satz nach dem Lösen: was daran besonders ist */
  ueberraschung?: string;
}

/** Inhaltsknoten: das Brett steht als einziger Schritt der Aufgabe */
export interface KnobelContent { t: "knobel"; raetsel: KnobelRaetsel; keyAs?: Content[] }

/** Eingabe des Kindes, wie sie gespeichert wird */
export interface KnobelEingabe { kind: "knobel"; stand: Stand }
