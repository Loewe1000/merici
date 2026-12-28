// Knobelbrett: ein Rätsel, an dem man probiert (statt Lücken auszufüllen). Reine Daten, JSON-tauglich: die Aufgabe wird so gespeichert
// und auf dem Server wieder gelesen. Regeln stehen als Namen mit Daten in der Aufgabe, die Funktionen dazu im Register (regeln.ts).
// Nur Fächer, die content/knobel/fach.ts laden (Mathe), kennen den Baustein.

import type { Content } from "../types";

// Offen für neue Dateien: Brettarten, Bilder, Formen und Kartenaufdrucke stehen je in einem Interface (Name → Daten). Eine neue Datei ergänzt es
// mit „declare module "./typen" { interface BrettArten { figur: FigurBrett } … }“ und meldet sich in arten.ts bzw. der Ansicht an.

/** Kästchen (Spalte, Zeile) bzw. Gitterpunkt (x | y), ganze Zahlen */
export type Zelle = [number, number];

// ---------------------------------------------------------------------------
// a) Karten legen

export interface Karte {
  text: string;
  /** Zahlenwert; fehlt = aus dem Text gelesen („7“, „0,5“), Rechenzeichen haben keinen */
  wert?: number;
  /** Aussehen: Preisschild mit Loch, Dieb mit Maske, Aussage (Text bricht um), Term (als Formel gesetzt, mit Brüchen) */
  form?: keyof KartenFormen;
  /** genauer Wert als [Zähler, Nenner] (baut bruchKarte(5, 12)); auch negativ */
  bruch?: [number, number];
  /** Karte mit einer Aussage über Zahlen (baut aussage("durch 9 teilbar")) */
  aussage?: Aussage;
  /** Karte, die etwas wegnimmt: der wievielte Teil bzw. wie viele Stück (baut dieb(…)) */
  nimmt?: { teil: number } | { stueck: number };
}

/** Aussehen von Karten; neue Aufdrucke: aufdruckAnsicht (ui/knobel/ansichten.tsx) */
export interface KartenFormen { preis: true; dieb: true; aussage: true; term: true }

export type Aussage = { a: "teilbar" | "nichtTeilbar" | "groesser" | "kleiner" | "quersumme" | "einer"; n: number } | { a: "primzahl" | "quadratzahl" | "gleicheZiffern" };

/** Zahl oder Rechnung aus Plätzen (Nummer) und festen Zeichen, von links nach rechts: [0, ",", 1] = „3,1“ */
export type Folge = (number | string)[];

/** Bild in einer Kartenanordnung: zeigt, was die gelegten Karten ergeben. Fertige Bretter damit baut bretter-karten.ts. */
export interface KartenBilder {
  /** Papiertüte als Behälter für die Karten auf den Plätzen */
  tuete: { name: string };
  /** Papierstreifen: jedes Anfangsstück ab zwei Ziffern, geteilt durch seine Länge; mit Rest bekommt er einen Riss */
  streifen: { plaetze: number[]; /** Abstand der Ziffern (Standard 1,06: genau unter den Plätzen) */ schritt?: number };
  /** Bänder hinter festen Ziffern: Ziffern, zwischen denen kein Zeichen liegt, wachsen zu einer Zahl zusammen (ziffern = Orte, dazwischen je ein Platz) */
  zahlband: { ziffern: Zelle[]; ab: number };
  /** Zahlen 1 bis 100: kräftig bleibt, worauf alle gelegten Aussagen zutreffen; ziel = umrandete Zahl */
  hunderterfeld: { plaetze: number[]; ziel?: number };
  /** Teich mit Zahlenstrahl: drei Zahlen sind Steine, die Sprünge dazwischen Bögen */
  froschteich: { zahlen: Folge[]; bis: number };
  /** Kiste mit den Pflaumen, die nach so vielen Karten (nach = 0: am Anfang) noch da sind */
  korb: { start: number; plaetze: number[]; nach: number };
  /** gefalteter Würfel in zwei Ansichten; seiten = Zahl je Kästchen des Netzes */
  faltwuerfel: { netz: Zelle[]; seiten: Folge };
  /** die acht Eckensummen der Größe nach; antippen zeigt die drei Flächen im Netz */
  ecken: { netz: Zelle[]; seiten: Folge };
}
export type KartenBild = { [A in keyof KartenBilder]: { art: A } & KartenBilder[A] }[keyof KartenBilder];

/**
 * Teil einer Anordnung. Lage und Größe in Einheiten: 1 Einheit = eine Karte. Plätze werden in der Reihenfolge der Liste gezählt (ab 0).
 * Fertige Anordnungen (Zahlenmauer, Rechnung, Quadrat, Würfelnetz, Kassenzettel) baut anordnung.ts.
 */
export type Teil =
  /** Platz für eine Karte; stein = Aussehen eines Mauersteins; nimmt = nur Zahlen bzw. nur Rechenzeichen; name = zum Vorlesen */
  | { k: "platz"; x: number; y: number; b?: number; h?: number; form?: "stein"; nimmt?: "zahl" | "zeichen"; name?: string; /** diese Karte (Nummer) liegt hier fest, mit Schloss */ fest?: number; /** gleiche Zahlen derselben Gruppe bekommen dasselbe Zeichen */ gruppe?: string }
  /** fester Text; stein/karte = mit Kasten; klein = kleine Schrift; links = linksbündig; leise = grau */
  | { k: "text"; x: number; y: number; b?: number; h?: number; text: string; form?: "stein" | "karte"; klein?: true; links?: true; leise?: true; gruppe?: string }
  /** Zahl, die sich aus den Karten ergibt und beim Legen erscheint */
  | { k: "wert"; x: number; y: number; b?: number; h?: number; wert: Messung; form?: "stein" | "karte" | "summe" | "anzeige"; name?: string; /** Text davor bzw. Einheit dahinter */ vor?: string; einheit?: string; klein?: true; links?: true; gruppe?: string; /** erscheint erst, wenn das Rätsel gelöst ist; geprueft = rechnet immer mit dem zuletzt geprüften Versuch, grau, sobald etwas geändert wird */ erst?: "geloest" | "geprueft" }
  /** Hintergrund: Kasten, Zettel, Riss (dunkler, gezackter Streifen), Mauerwerk (gesperrtes Feld), Steinplatte */
  | { k: "flaeche"; x: number; y: number; b: number; h: number; stil: "kasten" | "zettel" | "riss" | "mauerwerk" | "platte" }
  | { k: "bild"; x: number; y: number; b: number; h: number; bild: KartenBild }
  | { k: "linie"; von: Zelle; bis: Zelle };

export interface KartenBrett {
  art: "karten";
  /** eigene Form (arten.ts: knobelForm) */
  form?: keyof KartenBrettFormen;
  /** Größe der Anordnung in Einheiten */
  breite: number;
  hoehe: number;
  teile: Teil[];
  /** Vorrat; gleiche Zahlen = mehrere Karten */
  karten: Karte[];
  /** jede Karte darf beliebig oft gelegt werden */
  mehrfach?: true;
  /** Wann lohnt sich Prüfen? plaetze (Standard) = alle Plätze belegt, karten = alle Karten liegen (Plätze dürfen leer bleiben), frei = immer */
  fertig?: "plaetze" | "karten" | "frei";
  /** eigener Satz, wenn noch etwas fehlt (zählt nicht als Versuch) */
  fehlt?: string;
  /** Anfangsstand je Platz (Nummer der Karte oder null); fehlt = leer bis auf feste Karten. „Leeren“ führt hierher zurück. */
  start?: (number | null)[];
  /** Karten wegnehmen: Karte i gehört zu Platz i, Antippen nimmt sie weg und legt sie wieder hin. Kein Vorrat. */
  schalter?: true;
  /** Breite und Höhe einer Karte im Vorrat (Standard 1) */
  karteB?: number;
  karteH?: number;
  /** andere Anordnung für schmale Bildschirme: dieselben Plätze in derselben Reihenfolge */
  schmal?: { breite: number; hoehe: number; teile: Teil[]; karteB?: number; karteH?: number };
}

// ---------------------------------------------------------------------------
// b) Kästchen färben

/** eigene Formen der vorhandenen Bretter (Name → true); leer, bis eine Datei sich anmeldet */
export interface KartenBrettFormen {}
export interface FaerbenFormen { paket: true; kind: true }
export interface PunkteFormen {}
export interface BauenFormen {}
export interface ZahlenFormen { bruch: true }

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
  /** Text je Kästchen, zeilenweise (Nummern, Gewichte); "" = keiner */
  texte?: string[];
  /** kräftige Linie um die gefärbten Kästchen (für Aufgaben zum Umfang); „zaun“ = als Zaun, mit grund um beide Grundstücke */
  rand?: true | "zaun";
  /** kräftige Linien zwischen Teilen des Bretts, von Gitterpunkt zu Gitterpunkt */
  linien?: [Zelle, Zelle][];
  /** Farbtöne zu den Nummern 1 und 2 (Standard Blau und Orange) */
  palette?: FarbTon[];
  /** ungefärbte Kästchen tragen schon den zweiten Ton der Palette (Rot gegen Blau); Messungen fragen sie mit farbe: 0 */
  grund?: true;
  /** Tippen wechselt der Reihe nach durch alle Zustände, statt dass man vorher eine Farbe wählt */
  wechsel?: true;
  /** ein kleines Kreuz als Merkzeichen (weiterer Zustand beim Tippen, zählt nie als gefärbt) */
  kreuz?: true;
  /** Bild der Kästchen, die es nicht gibt (frei) */
  freiBild?: "stein" | "baum";
  /** Aussehen der Kästchen: Päckchen mit Gewicht (texte) bzw. Kinder, die drücken (zu lampen) */
  form?: keyof FaerbenFormen;
  /** mitlaufende Werte rechts neben jeder Zeile und unter jeder Spalte */
  reihen?: Reihenwerte;
  /** lose Schilder mit Anteilen („1/4“, „ganz“): hängen sich an Reihen mit diesem Anteil; dazu reihen: { zeigt: "anteil" } */
  schilder?: Schilder;
  /** Lampen über den Kästchen: Kästchen Nummer k schaltet die Lampen k, 2k, 3k … um */
  lampen?: Lampen;
  /** Knopf unter dem Brett, der alle Rechtecke der Figur nacheinander aufleuchten lässt */
  zeigt?: "rechtecke";
}

export type FarbTon = "blau" | "orange" | "rot" | "gruen";

export interface Reihenwerte {
  /** summe = Zahlen aus texte (nur gefärbte), anzahl = gefärbte Kästchen, anteil = gekürzter Bruch, farben = Summe je Farbe */
  zeigt: "summe" | "anzahl" | "anteil" | "farben";
  /** Ziele, wenn sie am Rand stehen sollen */
  zeilen?: number[];
  spalten?: number[];
  einheit?: string;
}

/** Anteile als Text: „1/3“, volle Reihe „ganz“. Zeilen und Spalten getrennt oder alles auf einem Haufen */
export type Schilder = { zeilen: string[]; spalten: string[] } | { alle: string[] };

export interface Lampen {
  /** Lampen 1 bis anzahl */
  anzahl: number;
  /** diese sollen am Ende leuchten (dicker Ring) */
  ringe?: number[];
  /** Lampen 1 bis verdeckt hängen hinter einem Vorhang, bis das Rätsel zu Ende ist */
  verdeckt?: number;
}

// ---------------------------------------------------------------------------
// c) Punkte setzen

export interface PunkteBrett {
  art: "punkte";
  /** eigene Form (arten.ts: knobelForm) */
  form?: keyof PunkteFormen;
  xMax: number;
  yMax: number;
  /** Achsen mit Zahlen (sonst nur Gitter); „zahlen“ = nur Zahlen am Rand, ohne Pfeile */
  achsen?: true | "zahlen";
  /** Punktegitter statt Linien */
  gitter?: "punkte";
  /** gegebene Punkte; bild = Ort auf einer Karte, von = „vom Turm“ (für turm, eiche, brunnen, muehle schon bekannt) */
  fest?: { bei: Zelle; name?: string; bild?: OrtBild; von?: string }[];
  /** gegebene Linien (Streckenzüge) */
  linien?: Zelle[][];
  /** höchstens so viele Punkte (Standard 40); bei 1 wandert der Punkt mit, statt dass man ihn erst wegtippt */
  hoechstens?: number;
  /**
   * mitgezeichnete Figur: „einzeln“ = je gesetztem Punkt das Vieleck aus den gegebenen Punkten und diesem Punkt,
   * „zusammen“ = ein Vieleck aus allen Punkten (außen herum), „folge“ = in der Reihenfolge des Setzens verbunden.
   */
  figur?: "einzeln" | "zusammen" | "folge";
  /** gesetzte Punkte als Schatz zeichnen */
  marke?: "schatz";
  /** kürzester Weg auf den Linien von jedem gegebenen Ort zum ersten gesetzten Punkt, dazu je Ort eine Zeile mit Kästchen und Metern */
  wege?: { meter: number[]; /** Zeilen lassen sich durchstreichen (Merkhilfe, wird nicht geprüft) */ streichen?: true };
  /** Vierecke, deren Ecken alle Punkte (auch gegebene) sein können */
  vierecke?: {
    /** diese zeichnet das Brett sofort ein */
    zeigt?: Viereck[];
    /** diese werden gesucht: Bild und Name unter dem Brett, gefundene lassen sich antippen und werden dann eingezeichnet */
    sucht?: Viereck[];
  };
}

export type OrtBild = "turm" | "eiche" | "brunnen" | "muehle";
/** immer der genaueste Name: ein Quadrat ist hier nicht auch ein Rechteck */
export type Viereck = "quadrat" | "rechteck" | "raute" | "parallelogramm" | "trapez" | "drachen";

// ---------------------------------------------------------------------------
// d) Bauen

export interface BauenBrett {
  art: "bauen";
  /** eigene Form (arten.ts: knobelForm) */
  form?: keyof BauenFormen;
  spalten: number;
  /** Zeile 0 = hinten, letzte Zeile = vorn */
  zeilen: number;
  /** höchste Turmhöhe */
  hoch: number;
  /** feste Türme: [Spalte, Zeile, Höhe] */
  fest?: [number, number, number][];
  /** auf diesen Feldern steht ein Baum, dort darf nichts gebaut werden */
  baeume?: Zelle[];
  /** verlangte Höhen von vorn (je Spalte) und von rechts (je Zeile, hinten zuerst); das Brett zeigt die eigenen daneben */
  ansichten?: { vorn: number[]; rechts: number[] };
  /** das Gebäude ist angemalt; ein Knopf macht es durchsichtig, dann sieht man die Würfel ohne Farbe */
  bemalt?: true;
  /** Türme mit einem Griff auf eine Höhe stellen (auch mit Wischen), zusätzlich zu Würfel dazu und Würfel weg */
  hoehenwahl?: true;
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
  /** immer genau so viele Ziffern; eine 0 vorn ist erlaubt */
  genau?: true;
  /** kleinste und größte erlaubte Zahl */
  von?: number;
  bis?: number;
  /**
   * Bedienung: „tasten“ (Standard) = Ziffernblock; „beides“ = Ziffernblock, dazu − und + am Feld; „stufen“ = nur − und +, Beginn bei 0;
   * „schalter“ = alle Werte von von bis bis als Knöpfe übereinander, Beginn bei 0
   */
  stell?: "tasten" | "beides" | "stufen" | "schalter";
  /** Kommazahl mit höchstens so vielen Stellen nach dem Komma; − und + gehen dann um eine Einheit der letzten Stelle (0,01) weiter */
  komma?: 1 | 2;
  /** steht fest vor der Eingabe: getippt werden nur die Stellen nach dem Komma (der Stand enthält die ganze Zahl „0,35“) */
  vorn?: "0,";
  /** die Taste ± macht aus 5 die Zahl −5; ohne von sind dann alle negativen Zahlen erlaubt */
  vorzeichen?: true;
  /** dieser Wert steht mit Schloss im Feld und lässt sich nicht ändern */
  fest?: string;
}
/** Zeile aus Feldern: Bruch aus zwei Feldern (Namen), einzelnes Feld oder Text dazwischen („+“, „=“, „1“) */
export type FeldGruppe = { bruch: [string, string] } | { feld: string } | string;

export interface ZahlenBrett {
  art: "zahlen";
  felder: ZahlFeld[];
  /** Zeichen zwischen den Feldern: eins weniger als Felder, z. B. ["·", "·"]; fehlt = Abstand */
  zwischen?: string[];
  /** Text hinter dem letzten Feld, z. B. „= 24“ */
  danach?: string;
  /** Bild, das die eingestellten Zahlen mitzeichnet */
  bild?: ZahlenBild;
  /** zwei Felder als Bruch untereinander; mehrere Brüche nebeneinander: gruppen */
  form?: keyof ZahlenFormen;
  /** Brüche, Felder und Rechenzeichen nebeneinander: [{ bruch: ["a", "b"] }, "+", { bruch: ["c", "d"] }, "=", "1"]; statt zwischen und danach */
  gruppen?: FeldGruppe[];
  /** Anfangswerte; fehlt = leer bzw. 0. „Leeren“ führt hierher zurück. */
  start?: string[];
  /** gemeinsamer Vorrat: Alle Felder zusammen verbrauchen genau summe Stück; name = „Blätter“ */
  vorrat?: { summe: number; name: string };
}

/** Was eine Zahlenmaschine rechnet: Ziffernsumme mal k bzw. größte minus kleinste Zahl aus den Ziffern plus c */
export type Maschine = { rechne: "ziffernsumme"; mal: number } | { rechne: "spanne"; dazu: number };

export interface ZahlenBilder {
  maschine: { maschine: Maschine };
  /** Teich: je Feld ein Tag, jede Nacht werden aus einem Blatt faktor Blätter; Platz für ziel Blätter, der Rest liegt am Ufer */
  teich: { faktor: number; ziel: number };
  /** Würfel aus kleinen Würfeln: je Feld eine Kantenlänge; der Rest von kleine liegt daneben */
  wuerfel: { kanten: number[]; kleine: number };
  /** Folge aus zwei Startzahlen als Säulen, Linien bei den gesuchten Zahlen; stellen = so viele Säulen, sonst bis zur ersten über der größten Linie */
  folge: { linien: number[]; stellen?: number };
  /** Bruch-Automat mit Kommazahl; von und bis = gesuchter Bereich am Zahlenstrahl */
  automat: { von?: string; bis?: string };
}
export type ZahlenBild = { [A in keyof ZahlenBilder]: { art: A } & ZahlenBilder[A] }[keyof ZahlenBilder];

export interface BrettArten { karten: KartenBrett; faerben: FaerbenBrett; punkte: PunkteBrett; bauen: BauenBrett; zahlen: ZahlenBrett }
export type Brett = BrettArten[keyof BrettArten];
/** die fünf Bretter, die der gemeinsame Code selbst kennt; alle anderen beantwortet arten.ts */
export type GrundBrett = KartenBrett | FaerbenBrett | PunkteBrett | BauenBrett | ZahlenBrett;

// ---------------------------------------------------------------------------
// Stand eines Bretts (Versuch des Kindes, Musterlösung)

export interface StandArten {
  /** je Platz die Nummer der Karte (Stelle in karten) oder null */
  karten: { art: "karten"; plaetze: (number | null)[] };
  /** Farbe je Kästchen, zeilenweise; 0 = leer, 3 = Kreuz (Merkzeichen) */
  faerben: { art: "faerben"; farben: number[] };
  /** gestrichen = durchgestrichene Zeilen (Nummern der gegebenen Orte), nur Merkhilfe */
  punkte: { art: "punkte"; punkte: Zelle[]; gestrichen?: number[] };
  /** Höhe je Feld, zeilenweise */
  bauen: { art: "bauen"; hoehen: number[] };
  /** getippte Texte je Feld */
  zahlen: { art: "zahlen"; texte: string[] };
}
export type Stand = StandArten[keyof StandArten];
export type GrundStand = StandArten["karten" | "faerben" | "punkte" | "bauen" | "zahlen"];

export type StandVon<B extends Brett> = Extract<Stand, { art: B["art"] }>;

// ---------------------------------------------------------------------------
// Regeln, Messungen, Rätsel

/** Was am Versuch gemessen wird: Name im Register und Daten dazu */
export interface Messung { m: string; [daten: string]: unknown }
/** Bedingung: Name im Register und Daten dazu; sonst = eigener Satz, wenn sie nicht erfüllt ist */
/** weiter = die Aufgabe stimmt schon, es geht aber noch besser: eigene Antwort zwischen richtig und falsch, kein Fehlversuch (bei „bestes“ immer) */
export interface RegelAngabe { r: string; sonst?: string; weiter?: boolean; [daten: string]: unknown }

/**
 * Zeile „Dein Versuch gerade“: Name, gemessener Wert und (wenn vorgegeben) das Ziel daneben. bisher = der kleinste bzw. größte Wert aller
 * vollständigen Versuche, die sonst alles erfüllen („kleinster bisher 5“). breit = eigene Zeile (für Rechnungen).
 */
export interface Anzeige { name: string; wert: Messung; ziel?: number | string; einheit?: string; bisher?: "klein" | "gross"; breit?: true; /** geprueft = zeigt den zuletzt geprüften Versuch (vorher „?“), grau mit „zuletzt“, sobald etwas geändert wird */ erst?: "geprueft" }

/** Satz nach dem Lösen, der zum Versuch des Kindes passt: der erste, dessen Bedingung gilt; {1}, {2} … = Messwerte */
export interface Ueberraschung { text: string; wenn?: RegelAngabe[]; werte?: Messung[] }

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
  /** statt eines festen Satzes: Sätze, die zum gelösten Versuch passen */
  ueberraschungen?: Ueberraschung[];
  /** kleine Zeile unter dem Rätsel, immer sichtbar: eine Regel, die immer gilt */
  regelzeile?: string;
  /** Zettel mit den letzten Versuchen: zeile = Messung, die eine Textzeile liefert („123 → 198“) */
  verlauf?: { titel: string; hoechstens: number; zeile: Messung; /** nur geprüfte Versuche kommen auf den Zettel */ erst?: "geprueft" };
  /** Bewegung im Bild nach „Prüfen“ (bzw. nur, wenn es stimmt): höchstens 4 Sekunden, erst danach kommt die Antwort; Antippen überspringt */
  ablauf?: AblaufAngabe;
  /** Meldungen, Messwerte und Zettel mathematisch setzen (Brüche mit waagerechtem Strich). Neue Rätsel immer. */
  formeln?: true;
  /** Nach dem Lösen darf man auf dem Brett weiter probieren (zählt nicht mehr) */
  weiterspielen?: true;
  /** Tipp 3 passend zum Stand: gezeigt wird der Tipp der Lösung, die dem Brett am nächsten ist */
  tippJeLoesung?: { loesung: Stand; tipp: string }[];
  /** Tipp 3 wechselt mit dem Brett mit, auch wenn er schon geholt ist (das Brett kann die Aufgabe tauschen, etwa „Neue Funktion“) */
  tippFolgt?: true;
}

/** dauer in Sekunden (höchstens 4); wann: nach jedem Prüfen (Standard), nur nach einem richtigen Versuch oder nur, wenn er richtig oder falsch ist (nicht bei „stimmt bisher“) */
export interface AblaufAngabe { dauer: number; wann?: "geprueft" | "geloest" | "entschieden" }

/** Inhaltsknoten: das Brett steht als einziger Schritt der Aufgabe */
export interface KnobelContent { t: "knobel"; raetsel: KnobelRaetsel; keyAs?: Content[] }

/** Eingabe des Kindes, wie sie gespeichert wird */
export interface KnobelEingabe { kind: "knobel"; stand: Stand }
