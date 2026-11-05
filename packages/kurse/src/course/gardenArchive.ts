/**
 * Archiv der Garten-Aufgaben, die nicht mehr zum Kurs gehören (Phase B2, docs/KURSARCHITEKTUR.md Abschnitt 3).
 *
 * Der Garten hatte 60 Kür-Aufgaben (5 je Kapitel). Je Kapitel bleiben 1 bis 2 Knobelaufgaben
 * (`knobel: true`). Alle anderen Aufgaben verlassen den Kurs: Sie stehen in `TASKS` und `tasks`
 * nicht mehr, sind aber über `archivedTasks` und `getTask` weiter auffindbar, damit alter Fortschritt,
 * Versuche, Entwürfe, Zuweisungen und Lehrer-Ansichten nicht ins Leere laufen.
 *
 * Seit dem Umbau auf die Nutria-Mechaniken (docs/NUTRIA_MECHANIKEN.md, Oktober 2026) archiviert auch der Grund
 * `mechanik` alle Aufgaben mit Laternen, Beeten, Paketstationen und Schaltern (und `auftragsliste`): Ihre neue Fassung
 * hat eine neue ID (`ersetztDurch`, Quelle `src/lib/gardenNutria/`), damit Fortschritt und Verlauf der alten bestehen
 * bleiben. Die Engine behält `interact`, Stationen und Schalter nur, damit diese Aufgaben lösbar und lesbar bleiben.
 *
 * Die Definitionen bleiben unverändert in `tasks.ts` und `courseExpansion.ts` (und in den Datensätzen
 * `gardenData.ts`, `gardenSensors.ts`, `gardenGenerators.ts`); `tasks.ts` zieht sie nur anhand dieser
 * Liste aus dem Kurs. Eine archivierte Aufgabe kann später als Anwenden-Aufgabe zurückkehren: ID aus
 * `GARTEN_ARCHIV` entfernen und Eintrag in `anwendenMapping.ts` ergänzen.
 */

export type ArchivGrund =
  /** Gleiches Muster wie eine Pflicht- oder Knobelaufgabe, nur anderes Feld oder andere Zahlen. */
  | "uebung"
  /** Pflichtaufgabe, die ein anderes Lernziel derselben Form wiederholt hat. */
  | "wiederholung"
  /** Aufgabe mit Laternen, Beeten, Paketen oder Schaltern: ersetzt durch eine Aufgabe mit den Nutria-Mechaniken. */
  | "mechanik";

export interface ArchivEintrag {
  /** Gartenkapitel 1 bis 11. */
  kapitel: number;
  grund: ArchivGrund;
  /** Ehemalige Rolle: Pflicht oder Kür. */
  war: "core" | "challenge";
  /** Die neue Aufgabe, die an ihre Stelle getreten ist (nur bei `mechanik`). */
  ersetztDurch?: string;
}

const k = (kapitel: number, grund: ArchivGrund, war: "core" | "challenge" = "challenge"): ArchivEintrag => ({
  kapitel,
  grund,
  war,
});
/** Aufgabe mit Stationen oder Schaltern, ersetzt durch eine neue Aufgabe mit den Nutria-Mechaniken (docs/NUTRIA_MECHANIKEN.md). */
const m = (
  kapitel: number,
  ersetztDurch: string,
  war: "core" | "challenge" = "core",
): ArchivEintrag => ({ kapitel, grund: "mechanik", war, ersetztDurch });

export const GARTEN_ARCHIV: Readonly<Record<string, ArchivEintrag>> = {
  // Nutria-Mechaniken: Laternen, Beete, Pakete und Schalter sind durch Karotte, Fels, Wasser, Jungtiere, Bau,
  // Riegelrübe, Eis und Rückenplatz ersetzt. Die alten Aufgaben bleiben archiviert (Fortschritt und Verlauf).
  // 1
  "erste-laterne": m(1, "erste-karotte"),
  "erstes-paket": m(1, "um-den-fels"),
  "licht-vor-schritt": m(1, "zu-frueh-gesammelt"),
  "lampen-um-die-ecke": m(1, "karotten-um-die-ecke"),
  "drei-lampen-fuenf-bloecke": m(1, "karotten-auswahl", "challenge"),
  // 2
  "beete-zwei-kurven": m(2, "insel-karotte"),
  "paket-um-die-ecke": m(2, "zwei-schilfstellen"),
  "laternen-und-blumen": m(2, "karotten-und-stege"),
  "post-zwei-pakete": m(2, "bruecke-bleibt-stehen"),
  "paket-ohne-umweg": m(2, "bruecke-ohne-umweg", "challenge"),
  "garten-ruecklieferung": m(2, "karotten-an-beiden-ufern", "challenge"),
  // 3
  "debug-laterne": m(2, "debug-bruecke-fehlt"),
  "debug-paket-reihenfolge": m(2, "debug-bruecke-zu-spaet"),
  "debug-drehung-im-garten": m(2, "debug-drehung-karotten"),
  "debug-blumen-zielzustand": m(2, "debug-karotten-zielzustand"),
  "debug-lieferung-zwei-fehler": m(2, "debug-insel-zwei-fehler", "challenge"),
  // 4
  "lampenreihe-wiederholen": m(3, "jungtiere-ins-nest"),
  "paketpaare-wiederholen": m(3, "karotten-und-jungtiere"),
  "licht-und-luecke": m(3, "jungtiere-mit-luecken"),
  "lampen-treppen-schleife": m(3, "jungtiere-treppe", "challenge"),
  // 5
  "laternen-zwei-reihen": m(4, "durch-den-bau"),
  "debug-lichtanlage": m(4, "reihen-mit-bau"),
  "beet-reihen-giessen": m(4, "debug-reihen-bau"),
  "post-zwei-touren": m(4, "reihen-mit-luecken"),
  "debug-giessen-innen": m(4, "debug-karotten-innen"),
  "blumen-dreifache-gruppe": m(4, "bau-gaerten", "challenge"),
  // 6
  "licht-nur-an-stationen": m(5, "tor-oeffnen"),
  "giessen-nur-am-beet": m(5, "ernte-und-tore"),
  "station-oder-ecke": m(5, "tor-oder-fels"),
  "kurier-mit-leerfeldern": m(5, "schilf-oder-tor", "challenge"),
  "expedition-schleusentor": m(5, "ruebe-ueber-wasser", "challenge"),
  // 7
  "laternen-bis-zum-ziel": m(6, "eis-bis-zur-fahne"),
  "debug-endlose-laterne": m(6, "debug-endlos-rutschen", "challenge"),
  // 8
  "laternen-zaehler": m(7, "jungtiere-zaehlen"),
  "paket-bilanz": m(7, "rueckenplatz-bilanz"),
  "debug-falscher-startwert": m(7, "debug-falscher-zaehler", "challenge"),
  "garten-nur-mit-budget": m(7, "ruecken-mit-platz", "challenge"),
  // 9
  "lampen-mit-nummern": m(8, "jungtiere-mit-nummern"),
  "jede-zweite-laterne": m(8, "jede-zweite-karotte"),
  // 10
  "debug-funktion-aufruf": m(9, "debug-holen-aufruf"),
  "funktion-paketauftrag": m(9, "funktion-fahrt"),
  "funktion-licht-und-beet": m(9, "funktion-ernte-und-nest"),
  "expedition-wechselufer": m(9, "expedition-wechselweg", "challenge"),
  // 11
  "giessauftrag-lesen": m(10, "jungtier-auftrag"),
  // 12 (Transferaufgabe `auftragsliste`: ersetzt, damit das Kapitel die Jungtiere in Nummernreihenfolge enthält)
  auftragsliste: m(11, "jungtiere-reihenfolge"),
  // 1
  "erstes-blumenbeet": k(1, "uebung"),
  "paket-zurueck": k(1, "uebung"),
  "blumen-ohne-fahne": k(1, "uebung"),
  // 2 (zwei-ecken: Pflicht, ersetzt durch "erste-bruecke-ohne-schleife", das den Block build einführt)
  "zwei-ecken": k(2, "wiederholung", "core"),
  "fehler-im-plan": k(2, "uebung"),
  "lichter-treppenweg": k(2, "uebung"),
  // 3
  "debug-doppelt-benutzen": k(2, "uebung"),
  "debug-bruecke": k(2, "uebung"),
  "debug-blick-am-ende": k(2, "uebung"),
  // 4
  "blumenreihe-wiederholen": k(3, "uebung"),
  "debug-wiederholung-lieferung": k(3, "uebung"),
  "blumen-zwei-serien": k(3, "uebung"),
  // 5
  "innen-und-aussen": k(4, "uebung"),
  "licht-raster-drei": k(4, "uebung"),
  "pakete-wechselnde-gruppen": k(4, "uebung"),
  // 6
  "zwei-entscheidungen": k(5, "uebung"),
  "debug-station-sonst": k(5, "uebung"),
  "zwei-sensoren-lichtbruecke": k(5, "uebung"),
  // 7 (garten-solange-weg und post-ohne-feste-laenge: Pflicht, dieselbe Form "Schleife bis Abbruch")
  "garten-solange-weg": k(6, "wiederholung", "core"),
  "post-ohne-feste-laenge": k(6, "wiederholung", "core"),
  "debug-falsches-schleifenziel": k(6, "uebung"),
  "lichtweg-mit-kurven": k(6, "uebung"),
  "baustelle-licht-und-blumen": k(6, "uebung"),
  // 8
  "wasser-verbrauch": k(7, "uebung"),
  "pakete-gerade-pruefen": k(7, "uebung"),
  "lieferkosten-vergleichen": k(7, "uebung"),
  // 9
  "summe-paketnummern": k(8, "uebung"),
  "nummern-in-zweierschritten": k(8, "uebung"),
  "debug-countdown-grenze": k(8, "uebung"),
  // 10 (wegabschnitt: Pflicht, ersetzt durch "funktion-energiebericht", das den Block return einführt)
  wegabschnitt: k(9, "wiederholung", "core"),
  "funktion-blumenreihe": k(9, "uebung"),
  "funktion-kuriergruppen": k(9, "uebung"),
  // 11 (namensschild-lesen: Pflicht, ersetzt durch "textauftrag", das textPart und length einführt)
  "namensschild-lesen": k(10, "wiederholung", "core"),
  "auftrag-erster-buchstabe": k(10, "uebung"),
  "zwei-angebote-vergleichen": k(10, "uebung"),
  // 12 (liste-kleinster-wert: Pflicht, ersetzt durch "auftraege-ordnen", das setItem einführt)
  "liste-kleinster-wert": k(11, "wiederholung", "core"),
  "liste-nur-positive": k(11, "uebung"),
  "liste-mittelwerte-paare": k(11, "uebung"),

  // Dritte Fassung (docs/levelentwurf/garten.md): gestrichene Aufgaben, ihre Inhalte stecken in den neuen Leveln.
  "reihenfolge-zaehlt": m(1, "knapper-vorrat", "core"),
  "karotten-picknick": m(2, "karotten-um-die-ecke", "core"),
  "zwei-schilfstellen": m(2, "bachlandschaft", "core"),
  "gegenbeispiel": m(2, "ein-plan-drei-welten", "challenge"),
  "jungtiere-mit-luecken": m(3, "karotten-und-jungtiere", "core"),
  "code-verkuerzen": m(3, "immer-wieder", "core"),
  "expedition-brueckenbau": m(3, "bruecken-steg", "challenge"),
  "reihen-mit-luecken": m(4, "reihen-mit-bau", "core"),
  "tor-oder-fels": m(5, "freier-weg", "core"),
  "schilf-oder-tor": m(5, "gartentour", "challenge"),
  "ruebe-ueber-wasser": m(5, "tor-ueber-wasser", "challenge"),
  "bis-zum-ziel": m(6, "eis-karotten", "core"),
  "labyrinth-regel": m(6, "eis-irrgarten", "challenge"),
  "restbedarf": m(7, "energie-kosten", "core"),
  "debug-falscher-zaehler": m(7, "karotten-zaehlen", "challenge"),
  "null-oder-eins": m(8, "jungtiere-mit-nummern", "core"),
  "wachsende-abschnitte": m(8, "wachsende-spirale", "core"),
  "countdown-zaehlschleife": m(8, "countdown-am-steg", "core"),
  "quadratzahlen-tafel": m(8, "mitlaufender-zaehler", "core"),
  "giessmengen-tabelle": m(8, "hochland", "challenge"),
  "gartenmodul": m(9, "beete-verschiedene-laengen", "challenge"),
  "expedition-wechselweg": m(9, "beete-verschiedene-laengen", "challenge"),
  "preis-aus-texteingabe": m(10, "bruecken-bestellung", "core"),
  "lieferbudget-eingabe": m(10, "reicht-die-energie", "core"),
  "eingaben-bis-stop": m(10, "ernteauftraege-bis-stopp", "challenge"),
  "jungtiere-reihenfolge": m(11, "jungtier-notizbuch", "challenge"),
  "liste-benachbarte-duplikate": m(11, "bestes-beet", "challenge"),
  // Zwei Kapitel: gestrichene Aufgaben der alten Kapitel 2 und 3.
  "um-die-kurve": m(2, "felsen-slalom", "core"),
  "plan-vor-dem-start": m(2, "erste-fehlerstelle", "core"),
  "zwei-programme": m(2, "debug-drehung-karotten", "core"),
  "ein-plan-drei-welten": m(2, "rundweg", "challenge"),
  // Genau 8 Pflicht + 3 Zusatz je Kapitel: ausgeglichene Aufgaben wandern ins Archiv.
  "insel-karotte": m(2, "bruecke-bleibt-stehen", "core"),
  "karotten-an-beiden-ufern": m(2, "bruecke-ohne-umweg", "challenge"),
  "langer-steg": m(3, "immer-wieder", "core"),
  "quadrat-reihe": m(4, "beet-reihen", "core"),
};

/** Kür-Aufgaben, die als Pflicht in den Kernpfad wandern (sie führen sonst nur in der Kür vorkommende Blöcke ein). */
export const GARTEN_BEFOERDERT: Readonly<Record<string, string>> = {
  "erste-bruecke-ohne-schleife": "build",
  "funktion-energiebericht": "return",
  textauftrag: "textPart, length",
  "auftraege-ordnen": "setItem",
};

/** Knobelaufgaben des Gartens: je Kapitel 1 bis 2, freiwillig, nie Voraussetzung. */
export const GARTEN_KNOBEL: Readonly<Record<number, readonly string[]>> = {
  1: ["karotten-auswahl", "knapper-vorrat"],
  2: ["bruecke-ohne-umweg", "debug-insel-zwei-fehler"],
  3: ["jungtiere-treppe", "bruecken-runde"],
  4: ["raster-kompakt", "bau-gaerten"],
  5: ["ruebe-links-oder-rechts", "tor-ueber-wasser"],
  6: ["eis-irrgarten", "eis-und-tor"],
  7: ["ringlauf-unbekannt", "zwei-bedingungen"],
  8: ["wachsende-spirale", "hochland"],
  9: ["werkzeugkasten", "drei-stufen"],
  10: ["erntetag", "bestellungen-bis-stop"],
  11: ["auftraege-ordnen", "leerer-name"],
};

export const KNOBEL_IDS: ReadonlySet<string> = new Set(Object.values(GARTEN_KNOBEL).flat());

export const istArchiviert = (id: string) => id in GARTEN_ARCHIV;
