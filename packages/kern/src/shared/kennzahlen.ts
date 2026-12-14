// Vertrag der Kennzahlen eines Fachs (Paket 10b): Was ein Fach über seine Kinder, Klassen und die Schule herausgibt, wenn die
// fachübergreifenden Übersichten es abfragen. Nur Zählungen der Plattformnutzung und Stände aus den Regeln des Fachs.
// Ausdrücklich NICHT im Vertrag: Übungszeit (Dauer), Challenge-Punkte einzelner Kinder, Rang oder Vergleichsplätze. Ein Test
// (kennzahlen-vertrag.test.ts) prüft die Feldnamen. Aufgabenzahlen verschiedener Fächer werden nie addiert oder verglichen,
// Kurs-Level stehen getrennt in `lerneinheiten.kursLevel` und gehen nie in `aufgaben` ein.

/** Zeitraum der Auswertung (Tage JJJJ-MM-TT, beide eingeschlossen) */
export interface KennzahlenZeitraum { von: string; bis: string }

export type KapitelStand = "sicher" | "weg" | "hilfe" | "offen";

export interface KennzahlenKapitel {
  schluessel: string;
  titel: string;
  jahrgang?: number;
  /** sichere Übungen */
  sicher: number;
  /** Übungen des Kapitels insgesamt */
  gesamt: number;
  /** davon schon geübt */
  geuebt: number;
  stand: KapitelStand;
}

export interface KennzahlenHausaufgaben {
  faellig: number;
  puenktlich: number;
  spaet: number;
  versaeumt: number;
  laufend: number;
  /** nächste Frist einer laufenden Hausaufgabe (Tag) */
  naechsteFrist: string | null;
}

/** Zusätze, die nur manche Fächer kennen (Registry `quelle.ts`, Anmeldung je App in `kennzahlen.app.ts`) */
export interface KennzahlenKurse { levelGeloest: number; levelGesamt: number | null; haengt: boolean; offeneKursHA: number }
export interface KennzahlenSpiele { gespielt: number; spieltage: number }

export interface FachKennzahlen {
  fach: string;
  zeitraum: KennzahlenZeitraum;
  /** Runden im Zeitraum */
  runden: number;
  /** Übungsaufgaben, getrennt nach Zuweisung und freiem Üben. Ohne Kurs-Level und ohne Spiele */
  aufgaben: { zugewiesen: number; frei: number };
  /** Hausaufgaben-Einheiten, die im Zeitraum zugewiesen waren (Grundlage für „es war etwas zugewiesen“) */
  zugewieseneEinheiten: number;
  /** Aufgaben im ersten Versuch richtig */
  ohneHilfe: number;
  /** Aufgaben richtig (erster oder zweiter Versuch) */
  richtig: number;
  /** Tage mit mindestens einer Runde (Üben, ohne Spiele und Kurse: wie die Fach-Ansicht) */
  aktiveTage: number;
  /** letzter Übungstag im Zeitraum */
  letzteAktivitaet: string | null;
  /** aktive Tage in jeder Art zu üben: Runden, Kurs-Abgaben, Spieltage (Registry `aktivTageSql`), je Woche für A1 und A5 */
  aktivitaet: { tage: number; letzterTag: string | null; wochen: { ab: string; tage: number }[] };
  wochenziel: { ziel: number; erreicht: number; serie: number };
  themen: { geuebt: number; sicher: number; hilfe: number; offen: number };
  kapitel: KennzahlenKapitel[];
  staerken: string[];
  luecken: string[];
  hausaufgaben: KennzahlenHausaufgaben;
  /** Verlauf: Aufgaben je Woche (Montag) */
  wochen: { ab: string; aufgaben: number; uebungstage: number }[];
  kurse?: KennzahlenKurse;
  spiele?: KennzahlenSpiele;
  lob: { gesendet: number };
  anmeldung: { nieAngemeldet: boolean; letzteAnmeldung: string | null };
  /** getrennt ausgewiesen, nie vermischt (Aufgaben sind in Mathe, Notenlesen und Knobeln verschieden groß) */
  lerneinheiten: { aufgaben: number; kursLevel: number };
}

/** Eine Zeile einer Klasse: `kindId` ist die users.id im Fach, `personId` die Konto-Person (falls zugeordnet) */
export interface FachKind {
  kindId: string;
  personId: string | null;
  name: string;
  kennzahlen: FachKennzahlen;
}

export interface FachHinweis {
  regel: "A1" | "A2" | "A3" | "A4" | "A5" | "A6" | "A8" | "klasse";
  kindId: string | null;
  fach: string | null;
  /** positiver Hinweis (A8) */
  positiv: boolean;
  text: string;
}

/** Ob das Fach für die Klasse im Einsatz ist (8 Schulwochen, siehe `fachGenutzt`) und woran man es sieht */
export interface FachGenutzt { genutzt: boolean; zuweisungen: number; kinderMitAktivitaet: number }

export interface FachKlasse {
  fach: string;
  zeitraum: KennzahlenZeitraum;
  gruppenKey: string | null;
  genutzt: FachGenutzt;
  /** Anteil der Kinder mit Konto-Zuordnung (0 bis 1); `null`, wenn nicht ermittelt */
  verknuepfungsgrad: number | null;
  kinder: FachKind[];
}

/** Zeile einer Fach-Klasse in den Schulzahlen. Kein Kindname, Mengen nur mit opaken Schlüsseln (nur serverintern) */
export interface FachSchuleKlasse {
  iservKey: string | null;
  jahrgang: number | null;
  kinder: number;
  aktiveKinder: number;
  aufgaben: { zugewiesen: number; frei: number };
  hausaufgaben: KennzahlenHausaufgaben;
  /** aktive Wochen je opakem Kind-Schlüssel (nur für die Zusammenführung auf dem Server, nie an den Browser) */
  wochenmaske: Record<string, boolean[]>;
  /** unter MIN_ZELLE Kindern: vom Fach nicht einzeln ausgeliefert, nach Jahrgang zusammengefasst */
  zusammengefasst: boolean;
}

export interface FachSchule {
  fach: string;
  zeitraum: KennzahlenZeitraum;
  klassen: FachSchuleKlasse[];
}

// ---------------------------------------------------------------------------
// Antworten der internen Routen (/api/konto/kennzahlen/…, Paket 10c). Nur zwischen Koordinator und Fach, nie an den Browser.

/** Teilstatus eines Fachs in der Antwort (der Koordinator ergänzt `nicht-erreichbar`, wenn ein Fach nicht antwortet) */
export type FachStatus = "ok" | "wird-gerechnet" | "keine-daten" | "keine-berechtigung" | "konto-nicht-eingeschaltet";

/** Ein Mitglied der Klasse in Runde 1: die Konto-Person oder, ohne Zuordnung, ein opakes Kürzel (nur zwischen den Fächern gültig) */
export interface MitgliedZeile { person: string | null; kuerzel: string | null }

/** Runde 1 (GET mitglieder/<G>): Zugehörigkeit zu den Fach-Klassen mit Schlüssel G. Nur Konto-Person-IDs, keine Namen, keine Zahlen */
export interface MitgliederAntwort {
  fach: string;
  status: "ok" | "keine-daten";
  gruppe: string;
  mitglieder: MitgliedZeile[];
  /** Kinder in den Fach-Klassen dieses Schlüssels, die nicht über IServ zugeordnet sind (CSV, von Hand): nur die Zahl, ohne Recht */
  nichtUeberIserv: number;
  /** Dauerprüfung: die Klassen des Rechts, in denen die Lehrkraft in diesem Fach noch Lehrkraft ist (`null` für Plattform-Admins) */
  lehrkraftIn: string[] | null;
}

/** Anker-Runde (GET kind/<personId>?modus=anker): gehört das Kind in diesem Fach zu einer der Klassen der Lehrkraft? */
export interface AnkerAntwort {
  fach: string;
  status: "ok";
  anker: "ja" | "nein" | "keine-daten";
  lehrkraftIn: string[] | null;
}

/** Kennzahlen von Kindern (GET kind, GET kind-fach, POST personen): `kinder` leer, wenn es nichts zu zeigen gibt */
export interface KinderAntwort {
  fach: string;
  status: FachStatus;
  /** Zeitpunkt der Berechnung (ms), nur bei `ok` */
  stand?: number;
  /** der Stand ist älter als die Frist, die Neuberechnung läuft */
  veraltet?: boolean;
  /** Auftrags-Kennung bei `wird-gerechnet` (der Koordinator fragt mit denselben Angaben erneut) */
  auftrag?: string;
  kinder: FachKind[];
  lehrkraftIn?: string[] | null;
}

/** GET klasse/<G>: die Kinder der Fach-Klassen mit Schlüssel G */
export interface KlasseAntwort {
  fach: string;
  status: FachStatus;
  stand?: number;
  veraltet?: boolean;
  auftrag?: string;
  klasse?: FachKlasse;
  nichtUeberIserv?: number;
  lehrkraftIn?: string[] | null;
}

/** GET schule: Zahlen und Verläufe des Fachs, Zellen unter 5 Kindern zusammengefasst, mit Mengen opaker Schlüssel (nur serverintern) */
export interface SchuleAntwort {
  fach: string;
  status: FachStatus;
  stand?: number;
  veraltet?: boolean;
  auftrag?: string;
  schule?: FachSchule;
}

/** Zellen und Klassenzeilen unter dieser Kinderzahl liefert das Fach nicht einzeln aus */
export const MIN_ZELLE = 5;
/** Schwelle des Verknüpfungsgrads, darunter tragen fachübergreifende Zahlen „vorläufig“ */
export const MIN_VERKNUEPFUNG = 0.8;
/** Länge der Personenliste einer Anfrage (Klassengröße) */
export const MAX_LISTE = 60;

/** Feldnamen, die im Vertrag nie vorkommen dürfen (Rang, Vergleichsplatz, Übungszeit, Challenge-Punkte einzelner Kinder) */
export const VERBOTENE_FELDER = /rang|rank|platz|dauer|uebungszeit|übungszeit|minuten|sekunden|punkte|challenge|prozentrang|vergleich/i;
