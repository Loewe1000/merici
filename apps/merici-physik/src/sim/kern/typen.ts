// Baukasten der Oberstufen-Simulationen, Teil A. Dieser Teil kennt keine Grafik und kein React:
// Er beschreibt eine Simulation (Regler, Messspalten, Auswertungen, Ansichten) und läuft in Node (Selbsttest) wie im Browser.
// Eine Simulation besteht aus drei Teilen:
//   1. Physik-Kern (reine Rechnung, SI-Einheiten) und SimDef (diese Beschreibung)           → src/sim/<name>/physik.ts, def.ts
//   2. Szene (three.js, wird erst beim Öffnen geladen)                                        → src/sim/<name>/szene.ts
//   3. Kurs-Level (Datenformat, siehe kurs.ts)                                                → src/sim/<name>/kurs.ts
// Der Zustand ist ein flaches Objekt aus Zahlen und Schaltern: Er lässt sich als JSON speichern (Level, Prüfung, Link teilen).
import type { Fit } from "@schule/luecken/src/content/fit";

export type Wert = number | boolean;
/** Alle Stellgrößen einer Simulation (SI-Einheiten, Winkel in Grad, Schalter als boolean) */
export type SimZustand = Record<string, Wert>;

export interface ReglerDef {
  id: string;
  art: "regler" | "schalter" | "wahl";
  /** Formelzeichen wie üblich ("U_B", "I"), wird kursiv gesetzt */
  symbol?: string;
  /** Name für Beschriftung und Bildschirmleser ("Anodenspannung") */
  name: string;
  /** Kurzname für die schmale Bedienspalte im Laborplatz ("Flussdichte"); der lange Name bleibt als Hinweistext und für Bildschirmleser */
  kurz?: string;
  /** Einheit des Reglers ("V", "A", "°"); Anzeige = Zustandswert × faktor */
  einheit?: string;
  min?: number;
  max?: number;
  schritt?: number;
  /** nie in der Bedienung zeigen (Steuergröße des Levels, z. B. Ablesen an oder aus) */
  versteckt?: boolean;
  /** wird direkt im Bild bedient (Panel oder Bühne): Der Kurs-Rahmen zeigt dafür keinen Regler, sondern SimDef.hinweisImBild */
  imBild?: boolean;
  /** Zahl des Reglers ausblenden (Schieber bleibt bedienbar), z. B. im Ablese-Modus, wenn die Zahl den Messwert verriete */
  zahlVerbergen?: (z: SimZustand) => boolean;
  stellen?: number;
  /** Zustand → Anzeige (Standard 1): z. B. 1000 für A → mA */
  faktor?: number;
  /** Fehlerquellen stehen eingeklappt unter den Hauptreglern; „zusatz“ = weitere Einstellungen (erhöhtes Niveau), ebenfalls eingeklappt */
  gruppe?: "haupt" | "fehler" | "zusatz";
  /** Auswahl aus festen Werten (art „wahl“): Zustandswert und Beschriftung der Taste; Einheiten in der Beschriftung stehen als Text */
  optionen?: { wert: number; name: string }[];
  /** Beschriftung der Schalterstellungen */
  an?: string;
  aus?: string;
  /** Regler nur zeigen, wenn die Größe `id` einen der Werte `in` hat (ein Versuch von mehreren in einer Simulation); ein Schalter zählt als 0 (aus) und 1 (an) */
  wenn?: { id: string; in: number[] } | { id: string; in: number[] }[];
}

/** Spalte der Messtabelle: Werte stehen in SI, die Anzeige rechnet mit faktor um (r in m → cm: 100) */
export interface SpaltenDef {
  id: string;
  symbol: string;
  /** gesetzte Form, wenn das Zeichen kein einfaches Formelzeichen ist (d_{k} mit kursivem Index) */
  tex?: string;
  name: string;
  einheit: string;
  faktor: number;
  stellen: number;
  /** Name statt Zahl in der Tabelle, wenn die Werte Dinge bezeichnen (Stelle A, B, C) */
  text?: (wert: number) => string;
  /** „auto“ (Standard): „Messwert übernehmen“ trägt den Wert ein. „ablesen“: Die Zeile entsteht ohne diese Spalte, das Kind liest den Wert an der Skala ab und trägt ihn ein (kern/ablese.ts, `pruefeAblesung`) */
  modus?: "auto" | "ablesen";
  /** nur bei modus „ablesen“: Art der Größe für die Rückmeldung bei falscher Ablesung (Standard „laenge“): „radius“ erkennt den Durchmesser, „zaehler“ ein Zählergebnis (k) */
  ablesart?: AblesArt;
  /** Hinweis unter einer offenen Ablesung (Standard: „Lies den Wert an der Skala ab und trag ihn ein.“) */
  ableseHinweis?: string;
}

/** Art einer Ablesung: bestimmt, welche Fehlerarten `pruefeAblesung` benennt */
/** laenge: Lineal, Maßband; radius: Durchmesser ablesen, Radius eintragen; nonius: Messschieber; zaehler: Ordnungen zählen; perioden: am Oszilloskop über mehrere Perioden; instrument: Zeiger oder Raster (Strom, Spannung, Ladung) */
/** digital: Ziffernanzeige (eine Ziffer daneben ist nie „weit daneben“) */
export type AblesArt = "digital" | "laenge" | "radius" | "nonius" | "zaehler" | "perioden" | "instrument" | "allgemein";

/** Sollwert einer Ablese-Spalte mit Toleranz (beide in SI wie `werte`); gehört zur Zeile, damit Prüfung und Rückmeldung ihn kennen. Der Sollwert wird dem Kind nie gezeigt. */
export interface AbleseSoll { soll: number; tol: number }

export interface AnsichtDef {
  id: string;
  name: string;
}

export interface Zeile {
  /** Spalten-id → Wert in SI */
  werte: Record<string, number>;
  /** Kennung des Aufbaus (SimDef.aufbau), mit dem die Zeile gemessen wurde; Zeilen anderer Aufbauten bleiben in der Tabelle ausgeblendet */
  aufbau?: string;
  /** Zustand der Regler beim Übernehmen (z. B. um konstant gehaltene Größen zu prüfen, `AuswertungDef.konstant`); alte Zeilen haben ihn nicht */
  einstellung?: Record<string, number | boolean>;
  /** Ablese-Spalten dieser Zeile: Sollwert und Toleranz. Solange `werte` die Spalte nicht enthält, wartet die Zeile auf die Ablesung des Kindes (sie zählt dann nicht für Auswertung und Kurs-Ziele) */
  ablesen?: Record<string, AbleseSoll>;
}

export interface Messtabelle {
  zeilen: Zeile[];
}

export type MessErgebnis = {
  ok: true;
  /** alle Spalten als Sollwerte (auch die Ablese-Spalten: für `doppelt()` und die Musterlösung) */
  werte: Record<string, number>;
  /** Ablese-Spalten (SpaltenDef.modus „ablesen“): Sollwert und Toleranz; fehlt der Eintrag, gilt eine halbe letzte Anzeigestelle als Toleranz */
  ablesen?: Record<string, AbleseSoll>;
} | { ok: false; grund: string };

export interface AuswertungErgebnis {
  symbol: string;
  name: string;
  /** Wert in SI */
  wert: number;
  einheit: string;
  /** Anzeige in einer anderen Einheit (λ in nm statt m): Einheit und Umrechnung vom SI-Wert */
  anzeige?: { einheit: string; faktor: number };
}

export interface AuswertungDef {
  id: string;
  titel: string;
  /** Erklärung in einem Satz, "$…$" für Formeln */
  hinweis: string;
  /** Achsen des Diagramms: Zeichen, Einheit, Umrechnung von SI zur Anzeige */
  x: { symbol: string; /** Die Achse beginnt hier (Anzeigeeinheit) statt bei null */ min?: number; /** gesetzte Form, wenn das Zeichen kein einfaches Formelzeichen ist (r^{2}, \\frac{1}{r}) */ tex?: string; einheit: string; faktor: number };
  y: { symbol: string; tex?: string; einheit: string; faktor: number };
  /** „proportional“ und „linear“: Ausgleichsgerade; „kurve“: Modellkurve aus `kurve` (kern/kurven.ts); „punkte“: nur die Messpunkte, ohne Gerade */
  modell: "proportional" | "linear" | "kurve" | "punkte";
  /** nur bei modell „kurve“: beste Kurve durch die Punkte (SI), z. B. exponentialKurve, cosQuadratKurve, resonanzKurve; null = passt nicht zu den Daten */
  kurve?(punkte: readonly [number, number][], zeilen: readonly Zeile[]): Fit | null;
  /** nur bei modell „kurve“: Satz unter dem Diagramm ($…$), z. B. die Gleichung der Kurve; entfällt bei `ergebnisVerbergen` */
  kurvenText?(fit: Fit): string;
  /** Auswertungs-Wächter: Ids von Spalten oder Reglern, die in allen Zeilen der Tabelle gleich bleiben müssen (Nebengröße konstant). Wechseln sie, liefert `auswerten` eine Meldung statt eines Ergebnisses. Spalten lesen `werte`, Regler die `einstellung` der Zeile. */
  konstant?: string[];
  /** Einheit der Steigung, wenn sie sich nicht einfach aus y und x ergibt (z. B. „mm·√V“) */
  steigungEinheit?: string;
  punkte(zeilen: readonly Zeile[]): [number, number][];
  /** Ergebnisgröße aus der Ausgleichsgeraden (Steigung in SI) oder der Kurve, sonst ein Hinweis, warum die Reihe nicht reicht. Entfällt nur bei modell „punkte“ */
  ergebnis?(fit: Fit, zeilen: readonly Zeile[]): AuswertungErgebnis | { fehler: string };
}

/** Zeitverlauf einer Simulation mit Uhr (kern/uhr.ts): fester Schritt, Zeitdehnung, Dauer eines Durchlaufs */
export interface ZeitDef {
  /** Zeitschritt in Simulationssekunden */
  ds(z: SimZustand): number;
  /** Simulationssekunden pro echter Sekunde (kleiner als 1 = Zeitdehnung, größer = Zeitraffer) */
  tempo(z: SimZustand): number;
  /** Dauer eines Durchlaufs in s (Infinity: läuft weiter) */
  dauer(z: SimZustand): number;
  /** nach dem Durchlauf von vorn beginnen (sonst hält die Uhr an) */
  schleife(z: SimZustand): boolean;
  /** Ändert sich eine dieser Größen, beginnt der Durchlauf von vorn */
  neustartBei: string[];
}

export interface SimDef {
  id: string;
  titel: string;
  /** Kürzel im Plan ("S1") */
  kuerzel: string;
  regler: ReglerDef[];
  spalten: SpaltenDef[];
  ansichten: AnsichtDef[];
  /** Eigene Kamera-Knöpfe je Versuch oder Zustand (ersetzen `ansichten`, das alle Ansichten des Startzustands nennt). Die Szene liefert die Lagen dazu über `Buehne.setzePosen` */
  ansichtenFuer?(z: SimZustand): AnsichtDef[];
  /** Name einer Ansicht je Versuch, wenn er vom Standardnamen in `ansichten` abweicht (Induktion: „Seitenblick“ beim Thomson-Ring); undefined = Standardname */
  ansichtName?(z: SimZustand, id: string): string | undefined;
  /** Auswahlregler, der zwischen Bildern desselben Versuchs umschaltet (Stromkreis: Wirklichkeit, Elektronengas, Höhe): Seine Stellungen stehen als Reiter über dem Bild statt bei den Reglern */
  bildRegler?: { id: string; erlaubt(z: SimZustand, wert: number): boolean };
  /** Karten des Panels gehören zusammen (Energiekonten: Szene und Säulen): immer alle zeigen statt einzeln als Reiter; die Aufteilung macht das CSS der Simulation */
  kartenZusammen?: boolean;
  /** false: In diesem Versuch gibt es keine Messtabelle; „Messwert übernehmen“ und Tabelle entfallen (Standard true) */
  messbar?(z: SimZustand): boolean;
  auswertungen: AuswertungDef[];
  start: SimZustand;
  /** Eingabe auf gültige Werte bringen (fehlende Größen aus start, Bereiche, Schrittweite) */
  normalisiere(z: Partial<SimZustand>): SimZustand;
  /** eine Zeile für die Messtabelle: die Werte, die ein Kind am Gerät ablesen kann (t: Zeit der Uhr bei Simulationen mit Zeitverlauf) */
  messen(z: SimZustand, t?: number): MessErgebnis;
  /** Kennung der Einstellungen, die nicht Messgröße sind (Blende, Lichtquelle): Ändert sie sich, gehören die bisherigen Zeilen zu einem anderen Aufbau und werden ausgeblendet */
  aufbau?(z: SimZustand): string;
  /** Gleiche Messung wie eine Zeile der Tabelle? `m` ist die neue Messung (die Werte, die messen() geliefert hat). Dann der Hinweis, der statt einer neuen Zeile erscheint, sonst null (Zeilen anderer Aufbauten sind nicht dabei) */
  doppelt?(z: SimZustand, tab: Messtabelle, m: Record<string, number>): string | null;
  /** Kurze Kennung einer Tabellenzeile, die neben dem ersten Wert steht (Zeile stammt aus einer anderen Art von Versuch), sonst undefined */
  zeilenKennung?(z: Zeile): string | undefined;
  /** Spalten je Aufbau, wenn die Köpfe wechseln (g beim Mehrfachspalt, b beim Einzelspalt); die Ids bleiben gleich */
  spaltenFuer?(z: SimZustand): readonly SpaltenDef[];
  /** Zeitverlauf (nur Simulationen mit Uhr) */
  zeit?: ZeitDef;
  /** 3D-Bühne zeigen (Standard ja); false: nur Panel und Regler (z. B. ein Versuch, der nur als Schaltung gezeigt wird) */
  buehne?: (z: SimZustand) => boolean;
  /** Größen, auf die Kurs-Ziele prüfen (Bahnart, Durchmesser, getroffene Marke …) */
  kennzahlen(z: SimZustand): Record<string, number | string | boolean>;
  /** Gerätedaten zum Aufklappen (Windungszahl, Radius, Formeln); "$…$" für Formeln */
  daten?: { titel: string; absaetze: string[] };
  /** Gerätedaten, die vom Aufbau abhängen (ersetzen `daten`, wenn vorhanden) */
  datenFuer?(z: SimZustand): { titel: string; absaetze: string[] };
  /** Ist die Auswertung `id` für diesen Aufbau sinnvoll? (Standard: ja) */
  auswertungGilt?(id: string, z: SimZustand): boolean;
  /** Id einer Spalte: Neue Zeilen der Messtabelle werden danach aufsteigend einsortiert (Standard: Reihenfolge der Messung) */
  sortiereNach?: string;
  /** Erklärung zum Aufklappen (Fehlvorstellungen, Hand-Regel); "$…$" für Formeln */
  erklaerung?: { titel: string; absaetze: string[] };
  /** Anleitung unter dem Bild, solange ein Regler mit `imBild` frei ist */
  hinweisImBild?: string;
  /** Satz zur aktuellen Lage für die Statuszeile (Bildschirmleser) */
  status(z: SimZustand): string;
}
