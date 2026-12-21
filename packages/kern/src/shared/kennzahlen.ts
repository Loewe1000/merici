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
  /** pünktlich, spät und versäumt zusammen; heute fällige, noch offene zählen erst morgen (sie stehen in `laufend`) */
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
  /** Hausaufgaben mit Termin in den letzten 4 Wochen des Zeitraums, gezählt wie `hausaufgaben` (Grundlage von A4) */
  hausaufgaben4Wochen: { faellig: number; versaeumt: number };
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
  /** Name der Klasse im Fach (nur Rückfall für die Schulübersicht der Plattform-Admins, wenn das Konto sie nicht kennt) */
  name?: string | null;
  jahrgang: number | null;
  kinder: number;
  aktiveKinder: number;
  aufgaben: { zugewiesen: number; frei: number };
  hausaufgaben: KennzahlenHausaufgaben;
  /** aktive Wochen je opakem Kind-Schlüssel (nur für die Zusammenführung auf dem Server, nie an den Browser) */
  wochenmaske: Record<string, boolean[]>;
  /** unter MIN_ZELLE Kindern: vom Fach nicht einzeln ausgeliefert, nach Jahrgang zusammengefasst */
  zusammengefasst: boolean;
  // --- Stufe 1 (reine SQL-Aggregate, Paket 12) und Stufe 2: alle Felder optional, damit ältere Teilergebnisse gültig bleiben ---
  /** Die Klasse ist im Fach im Einsatz (8 Schulwochen, `fachGenutzt`); nur dann stehen Aktivitätszahlen */
  imEinsatz?: boolean;
  /** Kinder mit Aktivität in den letzten 28 Tagen (Üben, Kurs-Abgabe, Spiel), nur Schlüssel */
  aktiv28?: string[];
  /** Übungstage je Woche und Kind (nur Runden, ohne Kurse und Spiele), Spalten wie `wochenmaske` */
  uebungstage?: Record<string, number[]>;
  /** Aufgaben in den 2 Tagen vor einer Hausaufgaben-Frist und insgesamt, nur für Klassen mit einer Frist im Zeitraum (V1) */
  fristAufgaben?: { vorFrist: number; gesamt: number } | null;
  /** Alle Kinder der Klasse (Schlüssel), auch ohne Aktivität: für „in keinem Fach aktiv“ und die Nenner, einmal gezählt über die Konto-Person */
  alle?: string[];
  /** Stufe 2: Kinder, für die im Zeitraum etwas zugewiesen war (Schlüssel) */
  mitZuweisung?: string[];
  /** Stufe 2: Hausaufgaben je Kind [fällig, pünktlich, spät, versäumt] (nur Kinder mit fälligen), damit ein Kind in zwei Klassen nur einmal zählt */
  haKind?: Record<string, number[]>;
}

/** Ein Zeitfenster für den Wochenvergleich (Tage JJJJ-MM-TT, beide eingeschlossen) */
export interface FachFenster {
  von: string;
  bis: string;
  aufgaben: { zugewiesen: number; frei: number };
  runden: number;
  /** Kinder mit einer Runde im Fenster (Schlüssel) */
  aktive: string[];
  /** Lehrkräfte, die im Fenster eine Zuweisung angelegt haben (Schlüssel) */
  lehrkraefte: string[];
}

export interface FachSchule {
  fach: string;
  zeitraum: KennzahlenZeitraum;
  klassen: FachSchuleKlasse[];
  /** 1 = SQL-Aggregate, 2 = Berechnung über classCtx (Hausaufgaben, Zuweisungen) */
  stufe?: 1 | 2;
  /** Klassen mit Kindern im Fach und davon im Einsatz (vor dem Zusammenfassen kleiner Klassen gezählt) */
  klassenZahl?: { gesamt: number; imEinsatz: number };
  /** Montag der ersten Spalte der Wochenmasken (die Spalten gehen wochenweise bis zum Montag des Zeitraum-Endes) */
  wochenAb?: string;
  /** Diese Woche gegen die letzte Schulwoche (gleiche Wochentage); `vorher` fehlt ohne Vergleichswoche */
  woche?: { diese: FachFenster; vorher: FachFenster | null };
  /** aktive Kinder je Monat seit der Einführung des Fachs (höchstens 13 Monate, V7) */
  monate?: { monat: string; aktiveKinder: number }[];
  /** Lehrkräfte mit mindestens einer Zuweisung im Zeitraum (Schlüssel, V7) */
  lehrkraefte?: string[];
  /** seit Schuljahresbeginn: schulweite Summen */
  rekorde?: { aufgaben: number; runden: number; kinder: number; lob: number };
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
  /**
   * Bei „ja“ über den Klassenweg: die Klassen des Rechts, in denen das Kind in diesem Fach Mitglied ist (nur Schlüssel aus der Anfrage, also nichts,
   * was die Lehrkraft nicht schon kennt). Nur diese Klassen zählen beim Koordinator für die Dauerprüfung, und er nennt damit
   * den Rückweg „Klasse 7c“. Fehlt bei Admin und Einzelkind-Recht.
   */
  gruppen?: string[];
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
  /** aktive Kinder je Woche, älteste zuerst (letzte 12 Wochen); `ferien` markiert Wochen ohne Schultag (Schraffur im Diagramm) */
  wochen: { ab: string; aktiveKinder: number; ferien?: boolean }[];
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
  /**
   * Klasse für den Rückweg („Klasse 7c“): nur über den Klassenweg, eine der Klassen des Rechts, in der ein Fach das Kind als Mitglied meldet.
   * `null` bei Plattform-Admins, Einzelkind-Recht und Kindern ohne Konto-Zuordnung.
   */
  klasse?: { gruppenKey: string; name: string | null; jahrgang: number | null } | null;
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

// --- Gesprächsbogen für den Elternsprechtag (Paket 18, POST /api/verwaltung/uebersicht/bogen) ---
// Bewusst schmal: keine Aufgabenzahlen, keine Hinweise A1 bis A8, kein Datum der letzten Übung, keine einzelnen Übungstage, keine Runden und Quoten.

/** Ein Kind in einem Fach, das für das Kind im Einsatz ist */
export interface GespraechsbogenFach {
  fach: string;
  /** Tage mit Aktivität im Zeitraum (Üben, Kurse, Spiele), dieselbe Zählung wie im Verlauf */
  uebungstage: number;
  hausaufgaben: { puenktlich: number; spaet: number; versaeumt: number; offen: number };
  /** gelöste Kurs-Level; `null` in Fächern ohne Kurse und wenn das Kind dort keinen Kurs begonnen oder aufbekommen hat */
  kursLevel: number | null;
  /** „Das klappt schon“: höchstens 3 Themen aus den Stärken des Fachs */
  klappt: string[];
  /** „Daran weiter üben“: höchstens 3 Themen aus den Lücken des Fachs */
  weiter: string[];
}

export interface Gespraechsbogen {
  /** Schlüssel der Anfrage: Konto-Person oder „fach:users.id“ (wie `MatrixZeile.schluessel`) */
  schluessel: string;
  /** Name aus dem ersten Fach, das geantwortet hat; `null`, solange noch kein Fach Zahlen zu diesem Kind geliefert hat */
  name: string | null;
  /** nicht verknüpftes Kind: Der Bogen gilt nur für dieses Fach */
  nurFach: string | null;
  /** nur Fächer im Einsatz mit Zahlen zu diesem Kind */
  faecher: GespraechsbogenFach[];
  /** die letzten 12 Wochen (ab Beginn des Zeitraums) je Fach aus `faecher`; `ferien` markiert Wochen ohne Schultag */
  verlauf: { ab: string; ferien: boolean; tage: Record<string, number> }[];
  /** Alle Fächer haben Auskunft gegeben (Status `ok` oder `keine-daten`), und in keinem Fach im Einsatz gibt es Übungstage, Hausaufgaben oder Kurs-Level */
  ohneDaten: boolean;
}

export interface GespraechsbogenAntwort {
  klasse: { gruppenKey: string; name: string | null; jahrgang: number | null };
  heute: string;
  stand: number;
  /** `null`, solange noch kein Fach Zahlen geliefert hat */
  zeitraum: KennzahlenZeitraum | null;
  /** Teilstatus je Fach: Bei `wird-gerechnet` fragt die Oberfläche mit derselben Auswahl erneut */
  faecher: { fach: string; status: UebersichtStatus; stand?: number; veraltet?: boolean; /** die Klasse nutzt das Fach: Fehlt es auf einem Bogen, steht dort ein Satz dazu */ imEinsatz?: boolean }[];
  /** je gewähltem Kind genau ein Bogen, in der Reihenfolge der Anfrage */
  boegen: Gespraechsbogen[];
}

/** Höchstens so viele Themen je Fach in „Das klappt schon“ und „Daran weiter üben“ */
export const BOGEN_THEMEN = 3;
/** Höchstens so viele Kinder je Anfrage */
export const BOGEN_MAX_KINDER = 60;

// --- Klassenblatt für den Elternabend (Paket 18, GET /api/verwaltung/uebersicht/klasse/<G>/elternabend) ---
// Für Eltern: keine Namen, keine Kennungen, keine Hausaufgaben, keine Aufgabenzahlen. Kleine Zahlen verdeckt der Server (elternabend.ts), der Rohwert fehlt.

/** Kinder mit Übung, nie als genaue Zahl: kein Kind, weniger als 5, mindestens 5, mindestens die Hälfte, die meisten oder alle (höchstens 4 fehlen) */
export type ElternabendStufe = "keine" | "wenige" | "mehrere" | "haelfte" | "fast-alle";

/** Ein Fach im Einsatz mit mindestens MIN_ZELLE Kindern */
export interface ElternabendFach {
  fach: string;
  /** Kinder der Klasse in diesem Fach */
  kinder: number;
  /** davon mit Übung in den letzten 28 Tagen */
  geuebt28: ElternabendStufe;
  /** Kinder mit Übung je Woche, die letzten 12 Wochen (ab Beginn des Zeitraums); `ferien` markiert Wochen ohne Schultag */
  verlauf: { ab: string; ferien: boolean; stufe: ElternabendStufe }[];
  /** Titel der Kapitel, an denen im Zeitraum mindestens MIN_ZELLE Kinder geübt haben, nach Zahl der Kinder, ohne die Zahl */
  kapitel: string[];
}

export interface ElternabendAntwort {
  klasse: { name: string | null; jahrgang: number | null };
  heute: string;
  /** ältester Rechenstand der gezeigten Fächer (ms), ohne Fach der Zeitpunkt der Anfrage */
  stand: number;
  /** `null`, solange es kein Fach zu zeigen gibt */
  zeitraum: KennzahlenZeitraum | null;
  /** Teilstatus aller Fächer: Bei `wird-gerechnet` fragt die Oberfläche erneut */
  faecher: { fach: string; status: UebersichtStatus }[];
  uebung: ElternabendFach[];
}

/** Höchstens so viele Kapitel je Fach auf dem Klassenblatt */
export const ELTERNABEND_KAPITEL = 5;

/** GET meine: was die angemeldete Lehrkraft in „Alle Fächer“ sehen darf */
export interface MeineUebersicht {
  admin: boolean;
  schulzahlen: boolean;
  /**
   * `kinder` und `faecher` nur für die eigenen Klassen einer Klassenlehrkraft (nicht für Plattform-Admins, nicht über MAX_KLASSEN_KURZ Klassen):
   * größte Kinderzahl eines Fachs und die Fächer, in denen die Klasse Kinder hat. Fehlt ein Fach oder antwortet es nicht, fehlen die Felder.
   */
  klassen: { gruppenKey: string; name: string; jahrgang: number | null; kinder?: number | null; faecher?: string[] }[];
  einzelkinder: { personId: string; name: string | null }[];
  faecher: string[];
  /** Die Lehrkraft hat einen offenen Antrag (Klassenleitung oder Einzelkind), über den noch niemand entschieden hat */
  antragOffen?: boolean;
}

/** Bis zu so vielen eigenen Klassen fragt GET meine die Fächer nach Kinderzahl und Fächern (Runde 1, nur Zähler) */
export const MAX_KLASSEN_KURZ = 12;

/** Antwort der Ansicht eines Kindes oder einer Klasse im Fall `wird-gerechnet`: der Browser fragt mit `?nachfrage=1` erneut */
export const NACHFRAGE_PARAMETER = "nachfrage";

// ---------------------------------------------------------------------------
// Schulübersicht über alle Fächer (Paket 12, Plan 8.3 C und D): GET /api/konto/uebersicht/schule. Nur Zahlen und Fach- oder Jahrgangsbezeichnungen,
// nie Kinder- oder Lehrkraftnamen, nie Konto-Personen oder Mengen von Kind-Schlüsseln (die Mengen bleiben auf dem Server). Kinder werden über die
// Konto-Person einmal gezählt. Zellen unter MIN_ZELLE Kindern fehlen. Aufgabenzahlen verschiedener Fächer stehen nebeneinander und werden nie addiert.
// Die Recht-Aufteilung (Übersichten Runde 3, Nr. 14): `schulzahlen` sieht nur Verlauf, Reichweite und Jahrgangszeilen über alle Fächer, die
// Felder mit „nur Admin“ sind für dieses Recht `null`.

export interface SchuleFach {
  fach: string;
  /** Stufe 1 (SQL-Aggregate) */
  status: UebersichtStatus;
  /** Stufe 2 (Hausaufgaben, Zuweisungen): rechnet länger, `wird-gerechnet` zeigt die Oberfläche als Hinweis */
  stufe2: UebersichtStatus;
  stand?: number;
  veraltet?: boolean;
  klassen: number;
  klassenImEinsatz: number;
  /** Kinder in den Klassen im Einsatz */
  kinder: number;
  /** Anteil der Kinder mit Konto-Zuordnung (0 bis 1) */
  verknuepfungsgrad: number | null;
}

export interface SchuleFensterZahlen { diese: number; vorher: number | null }

/** Diese Woche gegen die letzte Schulwoche (gleiche Wochentage). Bei Ferien oder Feiertag in einer der beiden Wochen entfällt der Vergleich. */
export interface SchuleWoche {
  /** der Vergleich entfällt, `hinweis` nennt den Grund („Ferien“) */
  entfaellt: boolean;
  hinweis: string | null;
  diese: { von: string; bis: string };
  vorher: { von: string; bis: string } | null;
  /** einmal gezählt über die Konto-Person (Kinder in mehreren Fächern zählen nur einmal) */
  aktiveKinder: SchuleFensterZahlen;
  /** je Fach: Aufgaben als reine Zählung, nie addiert oder bewertet */
  faecher: { fach: string; aktiveKinder: SchuleFensterZahlen; aufgaben: SchuleFensterZahlen }[];
  /** nur Plattform-Admins, einmal gezählt, nur als Zahl */
  lehrkraefteMitZuweisung: SchuleFensterZahlen | null;
}

export interface SchuleVerlaufWoche { ab: string; ferien: boolean; /** gehört zum Schuljahr ab 1.8. */ schuljahr: boolean }

export interface SchuleVerlauf {
  wochen: SchuleVerlaufWoche[];
  /** aktive Kinder je Woche und Fach (Spalten wie `wochen`) */
  faecher: { fach: string; aktiveKinder: number[] }[];
  /** aktive Kinder je Woche über alle Fächer, einmal gezählt */
  gesamt: number[];
}

/** Kinder in keinem, einem, zwei … Fächern aktiv (28 Tage), unter den eingesetzten Fächern ihrer Klasse; `nachFaechern[i]` = Kinder mit i aktiven Fächern */
export interface SchuleReichweite {
  kinder: number;
  /** Zellen mit 1 bis 4 Kindern sind `null` („weniger als 5“, Kleine-Zellen-Regel); die letzte Zelle zählt „drei und mehr“ */
  nachFaechern: (number | null)[];
}

export interface SchuleJahrgang {
  jahrgang: number | null;
  kinder: number;
  /** Anteil der Kinder mit Aktivität in den letzten 28 Tagen, über alle Fächer einmal gezählt */
  aktivAnteil: number;
  /** aktive Schulwochen je Kind (Median) */
  aktiveWochenMedian: number;
}

export interface SchuleFachZeile {
  fach: string;
  /** Kinder in den Klassen im Einsatz */
  kinder: number;
  /** aktive Kinder (28 Tage) */
  aktiveKinder: number;
  /** aktive Wochen je Kind (Median) unter den aktiven Kindern des Fachs */
  aktiveWochenMedian: number;
  klassenImEinsatz: number;
  klassenGesamt: number;
  /** Veränderung der aktiven Kinder gegenüber der eigenen Vorperiode (4 Schulwochen gegen die 4 davor), Prozentpunkte des Bestands; kein Fach-gegen-Fach */
  veraenderung: number | null;
  // --- nur Plattform-Admins (sonst null): wäre bei wenigen Lehrkräften je Fach faktisch ein Vergleich von Lehrkräften ---
  /** aktive Kinder (28 Tage) als Anteil der Kinder mit Zuweisung im Fach */
  aktivAnteilMitZuweisung: number | null;
  /** Anteil der Kinder mit Zuweisung im Fach (damit „kaum zugewiesen“ von „nicht geübt“ trennbar ist) */
  zuweisungsAnteil: number | null;
  /** Hausaufgaben pünktlich je fällig, schulweit je Fach, je Kind und Zuweisung einmal gezählt */
  hausaufgabenPuenktlich: number | null;
}

/** Heatmap Jahrgang mal Fach (nur Plattform-Admins); Zellen unter 5 Kindern zeigen „zu wenige Kinder“ */
export interface SchuleHeatZelle { jahrgang: number | null; fach: string; kinder: number; zuWenige: boolean; aktivAnteil: number | null; aktiveWochenJeKind: number | null }

/** Klassenzeile (nur Plattform-Admins): je Fach im Einsatz aktive Kinder und aktive Wochen je Kind, Marker „ruhig“ */
export interface SchuleKlassenZeile {
  gruppenKey: string;
  name: string;
  jahrgang: number | null;
  kinder: number;
  faecher: { fach: string; aktiveKinder: number; aktiveWochenJeKind: number }[];
  ruhig: boolean;
}

/** V1: verteiltes statt gebündeltes Üben */
export interface SchuleV1 {
  /** Kinder in Klassen im Einsatz */
  kinder: number;
  /** Anteil der Kinder mit mindestens 2 Übungstagen in mindestens 4 der letzten 6 Schulwochen (Ferien übersprungen), über alle Fächer */
  regelmaessig: number | null;
  /** Anteil der Aufgaben in den 2 Tagen vor einer Hausaufgaben-Frist an allen Aufgaben der Klassen mit Frist; `null` ohne Fristen */
  vorFrist: number | null;
}

/** V3: Fachprofil. Schulweit: Anteil der Kinder, die in genau einem eingesetzten Fach aktiv sind, und in welchem (nach aktiven Wochen) ihr Schwerpunkt liegt */
export interface SchuleV3 {
  genauEinFach: number | null;
  /** Kinder je Fach; 1 bis 4 Kinder sind `null` („weniger als 5“, Kleine-Zellen-Regel) */
  schwerpunkt: { fach: string; kinder: number | null }[];
  /** nur Plattform-Admins: je Klasse (mindestens 5 Kinder), Anteil aktiver Kinder je eingesetztem Fach und Anteil in genau einem Fach */
  klassen: { gruppenKey: string; name: string; jahrgang: number | null; kinder: number; faecher: { fach: string; aktivAnteil: number }[]; genauEinFach: number }[] | null;
}

/** V4: Klasse im Jahrgang (nur Plattform-Admins), aktive Wochen je Kind: Median und Quartile des Jahrgangs, die Klassen als Marke darin, alphabetisch, keine Reihenfolge nach Leistung */
export interface SchuleV4Jahrgang {
  jahrgang: number | null;
  kinder: number;
  median: number;
  q1: number;
  q3: number;
  klassen: { name: string; median: number }[];
}

/** V7: Einführung der Fächer: aktive Kinder je Monat und Fach seit der Einführung, Zahl der Lehrkräfte mit Zuweisungen (nur Admins, ohne Namen) */
export interface SchuleV7 {
  monate: string[];
  faecher: { fach: string; aktiveKinder: number[] }[];
  lehrkraefteMitZuweisung: number | null;
}

export interface SchuleRekorde {
  /** Kinder mit mindestens einer Runde seit Schuljahresbeginn, einmal gezählt */
  kinder: number;
  faecher: { fach: string; aufgaben: number; runden: number; lob: number; hausaufgabenFaellig: number | null; hausaufgabenPuenktlich: number | null }[];
}

export interface SchuleGesamt {
  heute: string;
  stand: number;
  /** Schuljahr ab 1.8. (die Daten reichen höchstens 365 Tage zurück) */
  schuljahrAb: string;
  /** Beginn der Daten (Aufbewahrungsfrist): „Daten reichen bis …“ */
  datenAb: string;
  /** das Recht der Anfrage: `admin` sieht alles, sonst nur die enge Fassung (`schulzahlen`) */
  admin: boolean;
  faecher: SchuleFach[];
  verknuepfungsgrad: number | null;
  /** unter 80 Prozent Verknüpfung: Gesamtzahlen „vorläufig“, Reichweite und V3 fehlen */
  vorlaeufig: boolean;
  woche: SchuleWoche | null;
  verlauf: SchuleVerlauf;
  reichweite: SchuleReichweite | null;
  jahrgaenge: SchuleJahrgang[];
  /** Tabelle „Fächer im Einsatz“: nur für Plattform-Admins, sonst leer (Plan 8.3 C, Nr. 14: `schulzahlen` sieht aus dem Fächervergleich nur Verlauf und Reichweite) */
  faecherZeilen: SchuleFachZeile[];
  heatmap: SchuleHeatZelle[] | null;
  klassen: SchuleKlassenZeile[] | null;
  v1: SchuleV1 | null;
  v3: SchuleV3 | null;
  v4: SchuleV4Jahrgang[] | null;
  v7: SchuleV7 | null;
  rekorde: SchuleRekorde | null;
}
