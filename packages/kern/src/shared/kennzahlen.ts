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
  aktivitaet: { tage: number; letzterTag: string | null; wochen: { ab: string; tage: number }[]; /** aktive Tage der letzten 28 Tage des Zeitraums (Vereinigung über Fächer) */ letzteTage?: string[] };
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
  /** Ist das Fach für die Klasse bzw. die Klassen der Kinder im Einsatz (8 Schulwochen)? Nur bei `ok` */
  genutzt?: FachGenutzt;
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

/** GET ferien: die Ferienzeiträume dieses Fachs (der Koordinator übernimmt den Kalender des ersten Fachs, Plan 8.2 „Ferienkalender“) */
export interface FerienAntwort { fach: string; ferien: [string, string][] }

/** POST namen: Namen der Kinder, für die das Einzelkind-Recht oder das Admin-Recht gilt (Konto-Person → Name aus der Fach-Zeile) */
export interface NamenAntwort { fach: string; namen: Record<string, string> }

// ---------------------------------------------------------------------------
// Antworten der Koordinator-Routen an den Browser (/api/konto/uebersicht/…, Paket 11). Kennzahlen und Namen aus den Fach-Zeilen, nie
// Rang, nie Übungszeit. Schlüssel eines Kindes ist die Konto-Person; ohne Konto-Zuordnung steht eine eigene Zeile je (Fach, users.id).

/** Feste Zustände der Matrix (Schultage, wie die Fach-Ansicht): aktiv, gelegentlich, ruhig, nichts zugewiesen, noch nie angemeldet, Fach nicht im Einsatz */
export type KindZustand = "aktiv" | "gelegentlich" | "ruhig" | "nichts-zugewiesen" | "nie-angemeldet" | "nicht-im-einsatz";

/** Status eines Fachs in der Antwort des Koordinators (das Fach selbst oder `nicht-erreichbar`, wenn es nicht rechtzeitig antwortet) */
export type UebersichtStatus = FachStatus | "nicht-erreichbar";

export interface UebersichtFach {
  fach: string;
  status: UebersichtStatus;
  /** für diese Klasse bzw. dieses Kind im Einsatz (Grundsatz 1); ohne Daten `false` */
  imEinsatz: boolean;
  /** Zeitpunkt der Berechnung im Fach (ms); bei `veraltet` läuft die Neuberechnung */
  stand?: number;
  veraltet?: boolean;
  /** Anteil der Kinder dieses Fachs mit Konto-Zuordnung (0 bis 1) */
  verknuepfungsgrad: number | null;
  /** Kinder dieses Fachs in der Klasse */
  kinder: number;
  /** davon ohne Konto-Zuordnung (stehen als eigene Zeilen „nur dieses Fach, nicht verknüpft“) */
  nichtVerknuepft: number;
  /** Kinder in den Fach-Klassen, die nicht über IServ zugeordnet sind: nur die Zahl */
  nichtUeberIserv: number;
}

/** Ein Hinweis (Gesprächsanlass) mit dem Namen der Zeile, auf die er sich bezieht */
export interface UebersichtHinweis {
  regel: FachHinweis["regel"];
  /** Schlüssel der Zeile (Konto-Person oder „fach:users.id“), `null` bei Klassenhinweisen */
  zeile: string | null;
  name: string | null;
  fach: string | null;
  positiv: boolean;
  text: string;
}

/** Eine Zelle der Matrix: ein Kind in einem Fach. Aufgaben und Kurs-Level getrennt, nie addiert */
export interface MatrixZelle {
  fach: string;
  zustand: KindZustand;
  /** Schultage seit dem letzten Übungstag (bei `gelegentlich` und `ruhig`) */
  ruhigSeit: number | null;
  /** Aufgaben im Schuljahr (zugewiesen und frei) und in den letzten 4 Wochen */
  aufgabenJahr: number;
  aufgaben4Wochen: number;
  kursLevel: number;
  spieltage: number;
  /** Aufgaben der letzten 4 Schulwochen, älteste zuerst (kleiner Balken) */
  wochen: number[];
  letzteAktivitaet: string | null;
  hausaufgabenOffen: number;
}

/** Eine Zeile der Matrix. `personId` fehlt bei Kindern ohne Konto-Zuordnung: dann steht `nurFach` mit dem Fach und der users.id für die Kind-Ansicht */
export interface MatrixZeile {
  schluessel: string;
  personId: string | null;
  nurFach: { fach: string; kindId: string } | null;
  name: string;
  /** je Fach aus `faecher`, gleiche Reihenfolge; `null`, wenn das Fach das Kind nicht kennt */
  zellen: (MatrixZelle | null)[];
  aktiveFaecher: number;
  eingesetzteFaecher: number;
  hausaufgabenOffen: number;
  letzteAktivitaet: string | null;
  /** Mitgliedschaft evtl. veraltet (keine Anmeldung in diesem Schuljahr) */
  unsicher: boolean;
  /** Anzahl der Hinweise zur Zeile (für die Sortierung „Hinweise“) */
  hinweise: number;
  /** nur bei nicht verknüpften Kindern: „evtl. dasselbe Kind wie … (Fach)“, reine Anzeige */
  evtlDasselbe: string | null;
}

export interface ZusammenfassungFach {
  fach: string;
  imEinsatz: boolean;
  kinder: number;
  aktiveKinder: number;
  /** Anteil der fälligen Hausaufgaben, die pünktlich waren; `null` ohne fällige */
  hausaufgabenPuenktlich: number | null;
  /** aktive Kinder je Schulwoche, älteste zuerst (letzte 12 Wochen) */
  wochen: { ab: string; aktiveKinder: number }[];
}

export interface FristZeile { woche: string; fach: string; offen: number; naechste: string | null }

export interface KlasseGesamt {
  gruppenKey: string;
  name: string | null;
  jahrgang: number | null;
  heute: string;
  stand: number;
  faecher: UebersichtFach[];
  /** verknüpfte Kinder, alphabetisch */
  zeilen: MatrixZeile[];
  /** Kinder ohne Konto-Zuordnung, je (Fach, users.id) eine Zeile, nach Fach und Name */
  ohneKonto: MatrixZeile[];
  /** „bekannte Kinder (n)“: größte Kinderzahl eines einzelnen Fachs, nie die Summe der Zeilen */
  bekannteKinder: number;
  verknuepfungsgrad: number | null;
  /** unter 80 Prozent: fachübergreifende Gesamtzahlen tragen „vorläufig“ */
  vorlaeufig: boolean;
  /** Kinder in mindestens zwei Fächern aktiv; nur bei ausreichender Verknüpfung, sonst `null` */
  reichweite: { keinFach: number; einFach: number; mehrere: number } | null;
  hinweise: UebersichtHinweis[];
  /** die ersten 5, der Rest steht hinter „weitere anzeigen“ */
  hinweiseSichtbar: number;
  /**
   * Ein Fach hat nicht geantwortet oder rechnet noch (`nicht-erreichbar`, `wird-gerechnet`): Die Hinweise, die über mehrere Fächer oder Zeiträume
   * gehen (A1, A2, A5, A6, A8), und die Reichweite entfallen, bis alle Fächer da sind. Sonst stünden falsche Aussagen über ein Kind in der Liste.
   */
  hinweiseUnvollstaendig: boolean;
  zusammenfassung: ZusammenfassungFach[];
  fristen: FristZeile[];
  nichtVerknuepft: { fach: string; n: number }[];
  /** ohne Anmeldung in diesem Schuljahr: Kinder, bei denen die Klassenzugehörigkeit unsicher sein kann */
  unsichere: number;
}

export interface KindFachZeile {
  fach: string;
  status: UebersichtStatus;
  imEinsatz: boolean;
  zustand: KindZustand;
  ruhigSeit: number | null;
  /** Kennzahlen des Kindes in diesem Fach; `null`, wenn das Fach sie nicht liefert */
  kennzahlen: FachKennzahlen | null;
  stand?: number;
  veraltet?: boolean;
}

export interface KindGesamt {
  /** Konto-Person; bei Kindern ohne Zuordnung `null` und `nurFach` gesetzt (nur dieses Fach) */
  personId: string | null;
  nurFach: { fach: string; kindId: string } | null;
  name: string;
  heute: string;
  stand: number;
  faecher: KindFachZeile[];
  /** A1, A2 und A6 werden nur bei vollständiger Verknüpfung in allen eingesetzten Fächern ausgewertet */
  vollstaendig: boolean;
  kacheln: {
    aufgabenJahr: number;
    aufgaben4Wochen: number;
    kursLevel: number;
    /** Tage mit Aktivität in irgendeinem Fach in den letzten 28 Tagen (je Tag einmal gezählt) */
    aktiveTage28: number;
    /** Wochen mit Aktivität (letzte 12 Wochen) */
    aktiveWochen: number;
    aktiveFaecher: number;
    eingesetzteFaecher: number;
    hausaufgaben: { faellig: number; puenktlich: number };
    letzteAktivitaet: string | null;
    seit: string;
  };
  hinweise: UebersichtHinweis[];
  /** wie bei der Klasse: Ein Fach fehlt noch, die Hinweise A1, A2, A5, A6 und A8 entfallen */
  hinweiseUnvollstaendig: boolean;
  /** Verlauf: je Schulwoche und Fach die Übungstage; `ferien` markiert Wochen ohne Schultag */
  verlauf: { ab: string; ferien: boolean; tage: Record<string, number> }[];
  mitgliedschaftUnsicher: boolean;
}

/** GET meine: was die angemeldete Lehrkraft in „Alle Fächer“ sehen darf */
export interface MeineUebersicht {
  admin: boolean;
  schulzahlen: boolean;
  klassen: { gruppenKey: string; name: string; jahrgang: number | null }[];
  einzelkinder: { personId: string; name: string | null }[];
  faecher: string[];
}

/** Antwort der Ansicht eines Kindes oder einer Klasse im Fall `wird-gerechnet`: der Browser fragt mit `?nachfrage=1` erneut */
export const NACHFRAGE_PARAMETER = "nachfrage";
