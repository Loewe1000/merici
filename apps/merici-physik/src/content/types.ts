// Aufgabenformat v2: Die Eingaben sitzen IN der Darstellung
// (Lückentext, Tabelle, Stellenwerttafel, Zahlenstrahl, Säulendiagramm …). Die Musterlösung
// ist dieselbe Darstellung mit eingefüllten Werten.

import type { ContentLevel } from "@schule/kern/src/content/niveau";
export type { ContentLevel, Niveau } from "@schule/kern/src/content/niveau";
export { inNiveau, isEaOnly } from "@schule/kern/src/content/niveau";
import type { ScalePicName } from "@schule/luecken/src/content/scalePics";
import type { KontoId } from "./physik/konten";
import type { SceneId } from "./physik/scenes";
import type { Frage } from "./physik/geraete-wissen";
import type { FreitextRuling } from "../shared/ki-types";
import type { Bausteine, SatzAufgabe, SatzRuling } from "./physik/satz-wissen";

export type Level = 1 | 2 | 3;
export type Rng = () => number;

export const LEVEL_LABELS: Record<Level, string> = { 1: "leicht", 2: "mittel", 3: "schwer" };



// ---------------------------------------------------------------------------
// Katalog: Buch → Kapitel → Abschnitt → Block (ein Block = genau eine Kompetenz)

export interface Book {
  id: string;
  title: string;
  /** Jahrgang (5, 6, 7, …) */
  grade?: number;
  chapters: Chapter[];
}


export interface Chapter {
  id: string;
  /** "1", "2", … wie im Buch */
  number: string;
  title: string;
  /** "eA" = nur erhöhtes Niveau (Abschnitte und Blöcke erben) */
  level?: ContentLevel;
  /**
   * Entwurf: Kapitel (mit allen Übungen) ist erst nach der Veröffentlichung für alle da (Verwaltung → Prüfung → Entwürfe,
   * Tabelle content_published). Die Kataloge sind von Hand: `entwurf: true` eintragen.
   */
  entwurf?: true;
  sections: Section[];
}

export interface Section {
  id: string;
  /** "1.1" oder "" bei Streifzügen */
  number: string;
  title: string;
  optional?: boolean;
  /** "eA" = nur erhöhtes Niveau (Blöcke erben) */
  level?: ContentLevel;
  blocks: BlockInfo[];
}

/** Stand im Unterricht der Klasse  */
export type Coverage = "taught" | "partly" | "new" | "extra";

export interface BlockInfo {
  /** stabil, im ganzen Buch eindeutig (wird gespeichert!) */
  id: string;
  /** als Handlung formuliert, z. B. „Häufigkeitstabellen aus Strichlisten erstellen“ */
  title: string;
  /** ein Satz, was geübt wird */
  description: string;
  coverage: Coverage;
  /** "eA" = nur erhöhtes Niveau (fehlt = gA und eA; Kapitel/Abschnitt vererben) */
  level?: ContentLevel;
  /** Entwurf: Übung ist erst nach der Veröffentlichung für alle da (siehe Chapter.entwurf) */
  entwurf?: true;
  /** Beschreibung je Stufe (leer = Stufe gibt es nicht) */
  levels: Partial<Record<Level, string>>;
  /** vorgeschlagener Aufgabentyp aus der Analyse (nur Info) */
  typeHint: string;
  /** "gut" | "eingeschränkt …" | "analog …" */
  digital: string;
}

// ---------------------------------------------------------------------------
// Inhalt mit eingebetteten Lücken

/** Hinweis auf einen typischen Fehler: genau dieser falsche Wert → gezielter Tipp statt allgemeinem. */
export interface Mistake extends MistakeDetail {
  value: number;
  /** kurze Rückmeldung direkt am Feld (ein Satz) */
  message: string;
  /** true = nur Anmerkung (gelb, kostet keinen Versuch), z. B. „Stimmt – aber gib das Ergebnis in cm an.“ */
  remark?: boolean;
  /** greift auch, wenn die Eingabe höchstens so weit (absolut) vom Fehlerwert entfernt ist. Ohne near greift der Fehlerwert
   *  auch bei einer Rundung/Abschneidung auf die getippte Stellenzahl (0–3), sofern das nicht zugleich die Lösung trifft. */
  near?: number;
  /**
   * Bereich statt fester Zahl: greift bei JEDER Eingabe über (above) bzw. unter (below) `value`, z. B. „mehr als der
   * Höchstbetrag“. Genaue Fehlerwerte und near haben Vorrang. Die Lösung darf nie im Bereich liegen (Selbsttest).
   */
  above?: boolean;
  below?: boolean;
}

/**
 * Ausführliche Rückmeldung zu einem vorhergesehenen Fehler (für alle Lückenarten gleich).
 * 1. Fehlversuch: Fehlerkarte am Feld – `message`, auf „Warum?“ drei Teile:
 *    „Deine Antwort“ (Eingabe + `tag`) · „Was ist passiert“ (`why` + `rule`) · „So kommst du weiter“ (`next` + `nextShow`).
 * 2. Fehlversuch: oben nur die Korrektur; im Lösungsweg wird die Zeile `row` markiert und zeigt `short`.
 * Nichts davon darf die Lösung verraten (außer `short`, das erst nach dem 2. Fehlversuch erscheint).
 */
export interface MistakeDetail {
  /** „Was ist passiert“: welcher Denkfehler, mit den konkreten Zahlen der Aufgabe – ohne die Lösung */
  why?: string;
  /** Stichwort zu „Deine Antwort“, 1–3 Wörter, z. B. „abgerundet“, „Übertrag vergessen“ */
  tag?: string;
  /** die Regel in einem Satz (grüne Box), z. B. „0 bis 4 → abrunden, 5 bis 9 → aufrunden.“ */
  rule?: string;
  /** „So kommst du weiter“: nächster Handgriff, ohne Ergebnis */
  next?: string;
  /** Bild zu „So kommst du weiter“ (ohne Lücken und ohne Lösung), z. B. Tafel mit markierter Stelle */
  nextShow?: Content[];
  /** Zeile im Lösungsweg (Index in Step.worked), an der dieser Fehler nach dem 2. Versuch markiert wird */
  row?: number;
  /**
   * eine Zeile für den Lösungsweg nach dem 2. Versuch, OHNE „Deine …:“ – das Präfix setzt die App passend zur Lückenart
   * („Deine 400:“, „Deine Wahl „Vogel“:“, „Deine Reihenfolge:“ …), z. B. short „Hier entscheidet die 8 – nicht die 3.“
   */
  short?: string;
  /**
   * stabile ID der Fehlvorstellung (z. B. "stw.shift-left", "cmp.swapped") – zum Zählen über Runden („Darauf achten“,
   * Lehrkraft). Optional: fehlt sie, zählt das normalisierte Stichwort (tag), siehe mistakeCode() in progress.ts.
   */
  code?: string;
  /**
   * Satz für mehrere Felder mit DEMSELBEN Fehler (eine Fehlerkarte statt vieler), z. B. „Alle Ziffern stehen eine Spalte
   * zu weit links.“ – ohne Lösung, wie message. Fehlt er, setzt die App „In 3 Feldern derselbe Fehler.“ dazu.
   */
  groupMessage?: string;
  /**
   * benannte Stelle in einer Formel (\mk{id}{…} in MathContent.tex, auch in der Einleitung): Nach dem 2. Fehlversuch mit
   * diesem Fehler wird sie Koralle hinterlegt und unterstrichen – z. B. die falsche Zeile in Leas Umformungskette.
   */
  mark?: string;
}

/** Zahlenlücke – wird mit dem Ziffernblock gefüllt. */
export interface NumberGap {
  gap: "number";
  answer: number;
  /**
   * feste Einheit hinter dem Feld. Tippt das Kind die Einheit mit („12 m“, „3 cm^2“), zählt die Zahl (richtig mit Hinweis
   * „Lass die Einheit weg …“); eine andere Einheit bzw. eine Einheit an einem Feld ohne unit gibt nur eine Anmerkung.
   */
  unit?: string;
  /**
   * Komma-Taste erlaubt. Doppeldeutiger Punkt („1.386“): stimmt die Lesart als Tausenderpunkt (1386), ist es richtig;
   * sonst gilt er bei decimal, nicht ganzzahliger Lösung oder round > 0 als Komma (richtig nur mit Hinweis „Im Deutschen
   * schreibt man ein Komma.“), sonst als Tausenderpunkt.
   */
  decimal?: boolean;
  /** Minus-Taste erlaubt (negative Zahlen, z. B. rationale Zahlen): Die Taste schaltet das Vorzeichen um. */
  signed?: boolean;
  /** erlaubte Abweichung (z. B. gemessene Winkel ±2°, abgelesene Werte am Graphen) */
  tolerance?: number;
  /**
   * erlaubte RELATIVE Abweichung vom Betrag der Lösung (z. B. 0.01 = ±1 %): Regressionsergebnisse, Näherungswerte mit Rechner,
   * bei denen die Stellenzahl offen ist. Gilt wie tolerance (nicht zusammen mit round); tolerance hat Vorrang.
   */
  relTolerance?: number;
  /**
   * Rundungsvorgabe (Taschenrechner-Aufgaben): Anzahl der Nachkommastellen, auf die gerundet wird (0 = Einer, 1 = Zehntel,
   * 2 = Hundertstel, −1 = Zehner …). `answer` ist dann der UNGERUNDETE Wert; am Feld steht „auf Hundertstel“.
   * Richtig ist genau der gerundete Wert (Endnullen dürfen fehlen). Mehr Stellen als verlangt bzw. weniger → Anmerkung
   * (kostet keinen Versuch); abgeschnitten statt gerundet → Fehler. tolerance wird dann nicht benutzt.
   */
  round?: number;
  /**
   * nur wo ausdrücklich gewollt (Ablesen, Messen, Regression mit anderem Werkzeug): erlaubte Abweichung bei round in
   * Einheiten der letzten Stelle (Standard 0 = streng). Abgeschnitten gibt innerhalb der Toleranz eine Anmerkung.
   */
  roundSlack?: number;
  /** eigener Rundungshinweis am Feld statt „auf Hundertstel“, z. B. "auf ganze dm²" */
  roundLabel?: string;
  /**
   * Einfügen aus der Zwischenablage erlaubt (Taste „Einfügen“ am Ziffernblock, Strg/Cmd+V) – nur für Ergebnisse aus
   * einem Werkzeug (GeoGebra-Regression). role = Rolle für ganze Gleichungen: "m"/"b" (y = mx + b), "a"/"b" (a · bˣ)
   * oder ein Variablenname („a = 1.23“).
   */
  paste?: boolean;
  role?: string;
  /**
   * nur bei Werkzeug-Ergebnissen (Regression): genauer als verlangt, aber richtig gerundet zählt als richtig (mit Hinweis
   * „Runde auf …“). Gilt automatisch bei paste. Sonst streng: zu genau → Anmerkung.
   */
  roundLenient?: boolean;
  /** Geldbetrag: Komma-Taste, „Lösung zeigen“ mit zwei Nachkommastellen (1,50); Eingabe mit oder ohne Endnull richtig */
  money?: boolean;
  /**
   * Offene Antwort: Bedingung in x statt fester Lösung, z. B. "2*x < -3" oder "x > -2 and x < 0"
   * (Vergleiche < > <= >= = !=, auch ≤ ≥ ≠; verknüpft mit and/und, or/oder). answer bleibt Beispiel-Lösung.
   */
  accept?: string;
  /** Gruppenname: alle Lücken derselben Gruppe im Schritt müssen verschiedene Zahlen enthalten */
  distinct?: string;
  /**
   * Notizfeld (z. B. freiwillige Übertragszeile): wird nie geprüft, leer ist ok, „Lösung zeigen“ füllt nichts ein
   * (außer mit sample). Der Ziffernblock springt nach einer Ziffer hier nicht weiter (außer in einem column mit build,
   * dort geht es zum nächsten geprüften Feld). answer beliebig (0).
   */
  free?: boolean;
  /**
   * Musterwert eines Notizfelds (free), z. B. der richtige Übertrag: „Lösung zeigen“ und die Musterlösung tragen ihn ein, damit man
   * das Verfahren sieht. Die eigene (andere) Notiz bleibt durchgestrichen sichtbar. Zählt nie zur Prüfung. Nur in Knoten mit
   * keyAs (keyLike), sonst änderte sich der Fingerabdruck der Aufgabe.
   */
  sample?: number;
  /**
   * Stempel (nur Notizfeld mit free, im Aufbau-Gitter column.build): Das Feld ist kein Zifferneingabefeld, sondern ein kleiner Schalter –
   * ein Tipp auf die Ziffer darunter (ColRow.stampBy) schaltet den Text (z. B. „10“ beim Entbündeln) ein und aus; die Eingabe ist dann
   * der Text selbst. Wird nie geprüft; „Lösung zeigen“ stempelt nach sample. Nur in Knoten mit keyAs (keyLike).
   */
  stamp?: string;
  /**
   * Darf leer bleiben (leer = 0) – für das Ganze eines Bruchs: Das Feld ist immer da und verrät nicht, ob das Ergebnis > 1 ist.
   * Der Bruch wird dann als Ganzes nach dem Wert geprüft (7/4 und 1 3/4 sind richtig; mit mixed/reduce Formhinweise).
   * answer = Ganze der Musterlösung (0 = Feld bleibt bei „Lösung zeigen“ leer).
   */
  optional?: boolean;
  /** erwartete Stellen (für die Feldbreite), sonst aus answer */
  width?: number;
  /**
   * Zwischenrechnung: Das Feld nimmt auch eine Rechnung an („144 + 0 + 25“, „4 · 4“; + − · : ², Klammern). Hat sie den
   * richtigen Wert, aber ist noch keine Zahl, gilt „Stimmt – rechne jetzt aus.“ (Anmerkung, kostet keinen Versuch) und darunter
   * beginnt eine neue Zeile für das Ergebnis; ein falscher Wert wird wie die entsprechende Zahl bewertet. Das Tastenfeld hat dann
   * Rechenzeichen. Endgültig bleibt die Zahl. Ohne Angabe entscheidet markWork (Oberstufe, Schritt mit Rechenkette im Lösungsweg);
   * false schaltet es ab. Unsichtbar für den Fingerabdruck.
   */
  work?: boolean;
  mistakes?: Mistake[];
  /**
   * Feld muss LEER bleiben (z. B. höhere Stellen einer Stellenwerttafel, in die keine Ziffer gehört).
   * answer wird dann ignoriert (0 setzen). Leer = richtig, jede Eingabe = falsch.
   */
  blank?: boolean;
  /** Meldung, wenn in ein blank-Feld etwas eingetragen wurde (Standard: in Tafeln/Rechenschema der Hinweis zur führenden Null, sonst „Dieses Feld bleibt leer.“) */
  blankMessage?: string;
  /**
   * wie blankMessage, mit Erklärung (why, rule, next …); open = schon beim ersten Versuch zeigen, weil die Aufgabe ohnehin sagt,
   * dass das Feld leer bleibt (z. B. rechts von „bis zur Spalte cm“). Unsichtbar für den Fingerabdruck.
   */
  blankMistake?: { message: string; open?: boolean } & MistakeDetail;
  /**
   * Meldung, wenn das Feld beim Prüfen leer ist (sonst zählt leer ohne Meldung als falsch), z. B. die Null bis zur Zielspalte
   * einer Einheitentafel. Unsichtbar für den Fingerabdruck.
   */
  ifEmpty?: { message: string } & MistakeDetail;
}

/** Auswahl im Text (Dropdown/Segmente), z. B. <, >, = oder eine Einheit. */
export interface SelectGap {
  gap: "select";
  options: string[];
  answer: number;
  /** gezielter Hinweis, wenn genau diese falsche Option gewählt wurde (remark = nur Anmerkung) */
  mistakes?: ({ option: number; message: string; remark?: boolean } & MistakeDetail)[];
  /** weitere richtige Optionen (gleichwertige Lösungen, z. B. „mehr“ und „weniger“ im Je-desto-Satz); answer bleibt die Musterlösung */
  accept?: number[];
  /**
   * Diese Lücke muss dieselbe Option wählen wie die Lücke mit Nummer `gap` (Reihenfolge der Lücken im Schritt, ab 0):
   * Je-desto-Satz „Je mehr …, desto mehr …“ / „Je weniger …, desto weniger …“. Ist die Option richtig (answer oder accept),
   * passt aber nicht zur anderen Lücke, gilt sie als falsch mit `message`.
   */
  follows?: { gap: number; message: string } & MistakeDetail;
  /**
   * Diese Lücke muss eine andere Option wählen als die genannten Lücken (Nummern wie bei follows), z. B. mehrere Ausgänge am Ende einer
   * Energiekette, die in beliebiger Reihenfolge stehen dürfen (jede Lücke mit accept, alle mit differs). Gilt nur, wenn die Option
   * sonst richtig wäre; dann ist sie falsch mit `message`.
   */
  differs?: { gaps: number[]; message: string } & MistakeDetail;
}

/**
 * Termlücke – freie Termeingabe mit eigenem Tastenfeld (Ziffern, Komma, Variablen, + − · :, Klammern, ², optional /).
 * Richtig ist jeder gleichwertige Term (Prüfung durch Einsetzen mehrerer Zahlen). Schreibweise in `answer`:
 * wie man tippt, z. B. "3x + 2", "2(x+1)", "x² - 4y", "a*b", "x:2", "(x+1)/3"; implizites Mal erlaubt.
 */
export interface TermGap {
  gap: "term";
  answer: string;
  /** Variablen-Tasten (Standard: die Variablen aus answer, sonst ["x"]) – einzelne Kleinbuchstaben */
  vars?: string[];
  /**
   * Formanforderung, sonst ist jede gleichwertige Schreibweise ok. Ist die Eingabe gleichwertig, aber nicht in Form,
   * gibt es eine Anmerkung (kostet keinen Versuch):
   * "expanded" = ohne Klammern („multipliziere aus“) · "combined" = ohne Klammern, gleichartige Glieder zusammengefasst,
   * je Glied höchstens eine Zahl und jede Variable höchstens einmal („fasse zusammen“)
   */
  form?: "expanded" | "combined" | "factored" | "binomial" | "binomial-square" | "vertex" | "linear-factors" | "no-division";
  /**
   * weitere Formen (Klasse 8–10): "factored" = ausgeklammert (Faktor · Klammer, gemeinsamer Faktor vollständig heraus,
   * sonst „klammere noch weiter aus“) · "binomial" = (a ± b)² bzw. (a + b)(a − b) · "vertex" = Scheitelpunktform
   * a(x − d)² + e · "linear-factors" = Produkt aus Linearfaktoren a(x − x₁)(x − x₂) ·
   * "no-division" (Klasse 11) = gekürzt: steht noch eine Variable im Nenner ((4h + h²)/h, 4h/h + h²/h, x⁻¹), gibt es die
   * Anmerkung „Stimmt – aber kürze noch.“ (kostet keinen Versuch); sonst jede gleichwertige Schreibweise
   */
  /** Exponenten-Taste „xⁿ“ (hochgestellte Ziffer 0–9) und ³ – für Potenzen, mehrere Variablen */
  powers?: boolean;
  /**
   * Wurzel-Taste „√“ (Formeln wie c = √(a² + b²)); `2√x`, `x√x`, `1/(2√x)` sind ohne Mal-Punkt lesbar. Tastatur-Schreibweisen
   * werden immer gelesen (auch in answer): `sqrt(…)` = √(…), `pi` = π, `exp(…)` = e^(…).
   */
  roots?: boolean;
  /** Tasten „sin“ und „cos“ (Klasse 11): fügen „sin(“ bzw. „cos(“ ein; Schreibweise in answer: "12cos(x)", "-sin(x)", "2sin(2x)"; Bogenmaß */
  trig?: boolean;
  /** Taste „π“ (Klasse 11): Konstante π, in answer als "π" schreiben: "2π", "π/2", "x-π" */
  pi?: boolean;
  /**
   * Taste „eˣ“ (Klasse 12): e-Funktion, Exponent als TERM in Klammern. In answer: "e^(2x+1)", "3e^(-0.5x)", "x*e^(-x)", "2^(x+1)" (allgemeine
   * Potenz mit Term-Exponent), "e" allein = Eulersche Zahl. „e“ ist dann die Konstante, keine Variable (vars ohne "e"). Im Schritt für alle Felder gleich setzen.
   */
  exp?: boolean;
  /** Taste „ln“ (Klasse 12): fügt „ln(“ ein; Argument ≤ 0 wird beim Gleichwertigkeitstest übersprungen. answer: "ln(x)", "0.5ln(3)", "ln(3)/2" */
  ln?: boolean;
  /**
   * Exakter Wert (Term ohne Variable, z. B. answer "ln(3)/2" mit ln: true): eine Dezimalnäherung („0,55“, „0,5493“) ist keine Lösung,
   * sondern gibt die Anmerkung „Gib den exakten Wert an.“ (kostet keinen Versuch)
   */
  exact?: boolean;
  /**
   * Stammfunktion (Klasse 12/13): richtig ist jeder Term, der sich von answer nur um eine Konstante unterscheidet (x³/3, x³/3 + 5);
   * „+ C“ bzw. „+ c“ am Ende wird angenommen und ignoriert, ist aber nicht verlangt. answer = EINE Stammfunktion ohne +C.
   * mistakes (z. B. die Ableitung f′ statt F) werden ebenfalls bis auf Konstante verglichen. Im Aufgabentext sagen:
   * „Die Konstante musst du nicht angeben.“
   */
  upToConstant?: boolean;
  /** höchstens so viele Summanden (zusätzlich zu form) */
  maxTerms?: number;
  /** Bruchstrich-Taste „/“ anbieten */
  fraction?: boolean;
  /** typische falsche Terme (gleichwertig geprüft) → gezielter Hinweis; remark = nur Anmerkung (kostet keinen Versuch) */
  mistakes?: ({ term: string; message: string; remark?: boolean } & MistakeDetail)[];
  /** erwartete Zeichen (Feldbreite), sonst aus answer */
  width?: number;  /**
   * Rechenbefehl hinter dem Strich („− 0,8a“, „: 2,2“), getippt statt gewählt: answer = der Befehl, eq = Gleichung davor, v = Variable.
   * Richtig ist jeder Befehl mit derselben Wirkung auf die Gleichung (z. B. „− 0,8a“ = „+ (−0,8a)“); mistakes.term sind Befehle.
   * Unsichtbar für den Aufgaben-Schlüssel (der Knoten trägt dazu keyAs mit der Auswahl-Fassung).
   */
  cmd?: { eq: string; v: string };
}

/**
 * Gleichungslücke: das Kind tippt eine ganze Gleichung (Term-Tastenfeld mit „=“). Ein Funktionswert vorn („k(2) = 8a + 2b = 2“,
 * „k′(4) = … = 0,5“) wird abgeschnitten, wenn der Buchstabe in answer keine Variable ist; fehlt dann eine Seite („k(2) = 2“),
 * gibt es eine Anmerkung (kostet keinen Versuch).
 * Richtig ist jede Gleichung mit derselben Lösungsmenge wie answer (Umformungen, vertauschte Seiten), geprüft über
 * Proportionalität von (links − rechts). form "solved" = Variable allein links, Zahl rechts („x = 3“).
 */
export interface EquationGap {
  gap: "equation";
  answer: string;
  vars?: string[];
  /** "solved" = Ergebnis „x = 3“ verlangt · "model" = Gleichung zum Text aufstellen, die Lösung „x = 3“ allein gilt nicht */
  form?: "solved" | "model" | "normal";
  /** Wurzel-Taste „√“ (z. B. c = √(a² + b²)); „½“ wird als 1/2 gelesen */
  roots?: boolean;
  /** Exponenten-Taste „xⁿ“ (wie beim Term-Feld, z. B. x³ = 2x² + 3x) */
  powers?: boolean;
  /** Taste „eˣ“ (Klasse 12, wie beim Term-Feld): z. B. e^(2x) = 5 · „e“ ist dann die Konstante */
  exp?: boolean;
  /** Taste „ln“ (Klasse 12): z. B. ln(x) = 2 */
  ln?: boolean;
  fraction?: boolean;
  mistakes?: ({ equation: string; message: string; remark?: boolean } & MistakeDetail)[];
  width?: number;
}

/**
 * Intervall-Feld (Klasse 11): das Kind schreibt eine Teilmenge von ℝ in Intervallschreibweise (eigenes Tastenfeld:
 * Ziffern, Komma, −, ∞, Semikolon, eckige Klammern, optional ( ), ∪, ℝ, ∖ { }). Geprüft wird die Menge, nicht die Schreibweise:
 * „]−∞; 3[ ∪ ]3; ∞[“ und „ℝ ∖ {3}“ sind gleich (mit form lässt sich eine Schreibweise verlangen).
 * Schreibweise in `answer` (wie in Niedersachsen üblich): "[-2; 5]", "]-2; 5]", "]-∞; 3[", "[0; ∞[", "]-∞; 3[ ∪ ]3; ∞[", "ℝ", "ℝ∖{3}", "ℝ∖{-2; 2}";
 * offene Klammer = Klammer nach außen, Semikolon trennt, Dezimalkomma ("[0,5; 2]") erlaubt. Die runde Schreibweise (a; b) wird
 * bei der Eingabe ebenfalls gelesen.
 */
export interface IntervalGap {
  gap: "interval";
  answer: string;
  /** "interval" = Intervalle/Vereinigung verlangt, ℝ ∖ { } gibt die Anmerkung „schreib es als Intervall“ · "without" = umgekehrt */
  form?: "interval" | "without";
  /** Tasten für ∪ (Vereinigung) bzw. für ℝ, ∖, { } – innerhalb eines Schritts gleich setzen, damit die Tasten nichts verraten */
  union?: boolean;
  reals?: boolean;
  /** zusätzlich die Tasten ( und ) (runde Schreibweise); Standard: nur [ und ] */
  round?: boolean;
  /** typische falsche Mengen (gleichwertig geprüft, gleiche Schreibweise wie answer) → gezielter Hinweis */
  mistakes?: ({ interval: string; message: string; remark?: boolean } & MistakeDetail)[];
  /** erwartete Zeichen (Feldbreite), sonst aus answer */
  width?: number;
}

export type InlineGap = NumberGap | SelectGap | TermGap | EquationGap | IntervalGap;

/** Bruch im Text (auch gemischte Zahl); Zähler, Nenner und ganze Zahl dürfen Lücken sein. */
export interface FracInline {
  /**
   * reduce (nur wenn Zähler UND Nenner Lücken sind): ein wertgleicher, aber nicht vollständig gekürzter Bruch gibt
   * "remark" = Anmerkung „Stimmt – kürze noch vollständig.“ (kostet keinen Versuch) bzw. "error" = Fehler „Kürze noch vollständig.“
   */
  frac: { whole?: number | NumberGap; num: number | NumberGap; den: number | NumberGap; reduce?: "remark" | "error"; /** mit optionalem Ganzen: unechter Bruch → „Schreibe als gemischte Zahl.“ */ mixed?: "remark" | "error" };
}

/** Potenz im Text, z. B. 2³; Basis und Exponent dürfen Lücken sein. */
export interface PowInline {
  pow: { base: number | NumberGap; exp: number | NumberGap };
}

/** Lücke in einer Formel: dieselben Lückenarten wie im Text (Prüfung, Ziffernfeld, Fehlerkarten bleiben gleich). */
export type MathSlot = NumberGap | SelectGap | TermGap;

/**
 * Formel in einer TeX-Teilmenge, gesetzt als natives MathML (Temml, siehe src/content/math.ts). Reines JSON (speicherbar).
 * Zusatzbefehle:
 *   \slot{i}       Lücke slots[i] – Reihenfolge im TeX = Tab-Reihenfolge (Selbsttest: 0, 1, 2, … aufsteigend, jede genau einmal)
 *   \err{…}        Fehlerstelle (Koralle hinterlegt + unterstrichen) – nur in Lösungswegen, nie in Schritten mit Lücken
 *   \cmd{op}{x}    Rechenbefehl hinter dem Strich, leiser gesetzt: \cmd{-}{4x} → „| − 4x“
 *   \mk{id}{…}     benannte Stelle; ein Fehler mit MistakeDetail.mark = id färbt sie nach dem 2. Versuch Koralle
 *   \lbl{…}        Zeilennummer „(1)“ in Umformungsketten (leise)
 * Umformungsketten: \begin{aligned} … &= … && \cmd{-}{4x} \\ … \end{aligned}. Schreiben mit m`…` bzw. tex.* aus math.ts.
 */
export interface MathContent {
  t: "math";
  tex: string;
  slots?: MathSlot[];
  /** "left" z. B. für Rechenwege, Standard mittig */
  align?: "center" | "left";
  /** optionaler Sprechtext für die ganze Formel (sonst liest der Screenreader das MathML) */
  label?: string;
  /**
   * Bögen zwischen benannten Stellen (\mk{id}{…}) als SVG über der Formel, z. B. „über Kreuz“ bei x/42 = 3/7: ein Bogen von x zu 7,
   * einer von 42 zu 3. tone 1 = Grün, 2 = Koralle. Nur Anzeige.
   */
  arcs?: { from: string; to: string; tone: 1 | 2 }[];
  /**
   * Lücken, die GEMEINSAM nach dem Wert geprüft werden (Indizes in slots, alle NumberGaps): Bruch, Wurzel, Zehnerpotenz.
   * Wertgleich → alle Felder richtig (ggf. Formhinweis als Anmerkung), sonst alle falsch. Die answer-Werte der Slots sind
   * die Musterform (für „Lösung zeigen“).
   */
  groups?: MathGroup[];
  /**
   * Fingerabdruck (taskKey): die frühere Darstellung dieses Inhalts, unsichtbar – so bleibt der Schlüssel gleich, wenn z. B.
   * „Zähler: ☐ Nenner: ☐“ auf einen Bruch mit Lücken umgestellt wird (wie EqChain.keyAs). Nur in taskKey verwendet.
   */
  keyAs?: Content[];
  /**
   * Umformungskette in Schritten (Befehl wählen/tippen + neue Zeile mit zwei Termlücken): Ist der gewählte Befehl eine gültige
   * Umformung und passt die neue Zeile zu IHM, führt aber nicht zum Ziel des Schritts, ist das kein Fehler, sondern die
   * Anmerkung „Richtig umgeformt – aber nicht zielführend“ (kostet keinen Versuch, Code „umweg“). eq = Gleichung vor dem Befehl,
   * v = Variable, goal = Satzrest „In diesem Schritt …“ (Anweisung des Schritts); clear = Ziel „keine Nenner mehr“: dann ist jeder Befehl richtig,
   * der alle Brüche beseitigt. Unsichtbar für den Aufgaben-Schlüssel.
   */
  detour?: { eq: string; v: string; goal: string; clear?: boolean };
}

/**
 * Gemeinsam geprüfte Formel-Lücken (siehe MathContent.groups):
 * - frac: \frac{\slot{num}}{\slot{den}} hat den Wert value[0]/value[1] (auch mit Vorzeichen im Zähler, π-Vielfache:
 *   \frac{…}{…}\pi); reduce = nicht gekürzt → Anmerkung bzw. Fehler
 * - root: \slot{coef}\sqrt[n]{\slot{rad}} hat den Wert value[0]·ⁿ√value[1]; coef optional (leer = 1, Slot mit optional);
 *   simplify = die Aufgabe verlangt Vereinfachen (Radikand mit n-ter Potenz → Anmerkung/Fehler „zieh noch weiter heraus“); ohne simplify ist jeder wertgleiche exakte Wert wie √50 richtig
 * - sci: \slot{mant} \cdot 10^{\slot{exp}} hat den Wert value; form = Mantisse nicht zwischen 1 und 10 (Standard "remark")
 */
/** überschreibbare Texte der Bruchgruppe (Schlüssel = Fehlercode ohne „bruch.“) */
export type FracTexts = Partial<Record<"kehrwert" | "vorzeichen" | "kuerzen" | "ganzzahlig" | "minus-nenner" | "minus-minus" | "nenner-null", string>>;
export type MathGroup =
  /** Bruch ☐/☐ als Ganzes. unsigned: keine Minus-Taste (nur bei positiver Lösung); texts: eigene Rückmeldungen je Fehlercode
   *  (z. B. bei ⁿ√(aᵐ) kehrwert: „Wurzel- und Potenzexponent vertauscht.“). Gezielte Fehlerwerte der Felder haben Vorrang. */
  | { kind: "frac"; num: number; den: number; value: [number, number]; reduce?: "remark" | "error"; unsigned?: boolean; texts?: FracTexts }
  | { kind: "root"; coef?: number; rad: number; n?: number; value: [number, number]; simplify?: "remark" | "error" | false }
  /** Koeffizient · Basis^Exponent als Ganzes nach Wert: Slots coef (optional), base (sonst baseValue, Standard 10), exp */
  | { kind: "coefpow"; coef?: number; base?: number; baseValue?: number; exp: number; value: number }
  /** Summe ☐√☐ + ☐√☐ (+ …) in beliebiger Reihenfolge: terms = Slot-Paare, value = [a, b] je Glied (vereinfacht) */
  | { kind: "rootsum"; terms: { coef: number; rad: number }[]; value: [number, number][] }
  /** Bruch mit Wurzel ☐√☐ / ☐ als Ganzes: Wert value[0]·√value[1] / value[2]; nicht gekürzt → Anmerkung */
  | { kind: "rootfrac"; coef?: number; rad: number; den: number; n?: number; value: [number, number, number] }
  | { kind: "sci"; mant: number; exp: number; value: number; form?: "remark" | "error" }
  /** Vektor-Eingabe (Spaltenvektor in pmatrix) mit Bedingung statt fester Lösung – siehe VecGroup */
  | VecGroup
  /** Geradengleichung x = ☐ + t·☐ (zwei Spaltenvektoren) beschreibt dieselbe Gerade wie of */
  | { kind: "line"; p: number[]; u: number[]; of: { p: number[]; u: number[] }; /** nicht die gegebene Gleichung selbst */ differ?: boolean }
  /**
   * Eingegebene Gerade h: x = ☐ + s·☐ (Stütz- und Richtungsvektor, Felder p und u) hat die Lage rel zur gegebenen Geraden g:
   * "intersect" (schneidet g; at = Schnittpunkt muss S sein), "skew" (windschief), "parallel" (echt parallel, verschieden),
   * "identical". Exakt gerechnet (Brüche); Rückmeldung nennt die tatsächliche Lage und gibt die Lösung nicht preis.
   */
  | { kind: "lage"; p: number[]; u: number[]; g: { p: number[]; u: number[] }; rel: "intersect" | "skew" | "parallel" | "identical"; at?: number[] }
  /** Ebenengleichung x = ☐ + r·☐ + s·☐ (drei Spaltenvektoren) beschreibt dieselbe Ebene wie of */
  | { kind: "plane"; p: number[]; u: number[]; w: number[]; of: { p: number[]; u: number[]; w: number[] }; differ?: boolean }
  /**
   * Koordinatengleichung ☐x₁ + ☐x₂ + ☐x₃ = ☐ als offene Antwort: n = Slot-Indizes der Koeffizienten, d = Slot der rechten Seite.
   * Alle Regeln müssen gelten (die erste verletzte meldet). Die answer-Werte der Slots sind die Musterlösung. Exakt gerechnet.
   */
  | { kind: "coordEq"; n: [number, number, number]; d: number; rule: CoordEqRule | CoordEqRule[]; /** Bezeichnung (Dativ) in Rückmeldungen, Standard „dieser Ebene“ */ name?: string }
  /**
   * Eingegebene Gerade h: x = ☐ + t·☐ (Stützvektor p, Richtungsvektor u) in Lage rel zur gegebenen Ebene E (Koordinatenform
   * n·x = d oder Parameterform p + r·u + s·w): "intersect" (schneidet), "intersectOrthogonal" (schneidet senkrecht, u ∥ n),
   * "intersectSlant" (schneidet schräg, nicht senkrecht), "parallel" (echt parallel), "inside" (liegt in E). at = Durchstoßpunkt
   * muss dieser Punkt sein (nur bei intersect*). Rückmeldung nennt die tatsächliche Lage, nie die Lösung.
   */
  | { kind: "lageGE"; p: number[]; u: number[]; E: { n: number[]; d: number } | { p: number[]; u: number[]; w: number[] }; rel: "intersect" | "intersectOrthogonal" | "intersectSlant" | "parallel" | "inside"; at?: number[] };

/** Bedingung an eine eingegebene Koordinatengleichung n'·x = d' (siehe MathGroup coordEq); alle Vektoren als number[] */
export type CoordEqRule =
  /** dieselbe Ebene wie n·x = d (Vielfache, auch negative); differ = nicht die gegebene Gleichung Zahl für Zahl */
  | { is: "sameAs"; n: number[]; d: number; differ?: boolean }
  /** Ebene enthält den Punkt */
  | { is: "contains"; point: number[] }
  /** Ebene enthält die Gerade p + t·u; differ = nicht dieselbe Ebene wie n·x = d */
  | { is: "containsLine"; p: number[]; u: number[]; differ?: { n: number[]; d: number } }
  /** n' ∥ n; notSame (Standard true, wenn d gegeben) = nicht dieselbe Ebene wie n·x = d */
  | { is: "parallelTo"; n: number[]; d?: number; notSame?: boolean }
  /** n'·n = 0: die Ebene steht senkrecht auf der Ebene mit Normalenvektor n */
  | { is: "orthogonalTo"; n: number[] }
  /** n' ∥ to: die Ebene steht senkrecht auf einer Geraden mit Richtung to */
  | { is: "normalCollinear"; to: number[] }
  /** n'·u = 0: die Ebene ist parallel zu einer Geraden mit Richtung u */
  | { is: "parallelToLine"; u: number[] };

/**
 * Ein Spaltenvektor aus 2 oder 3 Zahlenlücken (v = Indizes in slots) wird nach einer Bedingung geprüft; die answer-Werte der
 * Lücken sind die Musterlösung („Lösung zeigen“). Alle Felder bekommen gleiche Tasten (Minus, Komma) und gleiche Breite.
 * not = Vektoren, die nicht gelten (z. B. der gegebene): „Das ist schon gegeben.“ name = Bezeichnung in Rückmeldungen („a⃗“).
 */
export interface VecGroup {
  kind: "vec";
  v: number[];
  rule: VecRule;
  not?: number[][];
  name?: string;
}

export type VecRule =
  /** v = r·to mit r ≠ 0 (kollinear, v ≠ o) */
  | { is: "collinear"; to: number[] }
  /** v ⊥ jedem der Vektoren in to (ein Vektor oder mehrere, z. B. Normalenvektor zu zwei Spannvektoren), v ≠ o */
  | { is: "orthogonal"; to: number[] | number[][] }
  /** Ortsvektor eines Punktes der Geraden p + t·u */
  | { is: "onLine"; p: number[]; u: number[] }
  /** Ortsvektor eines Punktes der Ebene p + r·u + s·w */
  | { is: "onPlane"; p: number[]; u: number[]; w: number[] }
  /** v liegt in der Spannmenge von of (ein oder zwei Vektoren), v ≠ o: Richtungsvektor parallel zur Geraden/Ebene */
  | { is: "inSpan"; of: number[][] }
  /** v = to (exakt) */
  | { is: "equal"; to: number[] }
  /** v nicht kollinear zu to (beide ≠ o gelten als Voraussetzung: v ≠ o, v ∦ to) */
  | { is: "notCollinear"; to: number[] }
  /** Ortsvektor eines Punktes, der NICHT auf der Geraden p + t·u liegt */
  | { is: "notOnLine"; p: number[]; u: number[] }
  /** Ortsvektor eines Punktes, der NICHT auf der Ebene p + r·u + s·w liegt */
  | { is: "notOnPlane"; p: number[]; u: number[]; w: number[] }
  /**
   * v bildet mit `to` den Winkel deg (v ≠ o). Sonderwinkel 0°, 30°, 45°, 60°, 90°, 120°, 135°, 150°, 180° exakt (cos² als Bruch),
   * sonst Toleranz tol (Standard 0,05°). acute = Winkel zwischen Geraden: auch der Nebenwinkel 180° − deg gilt.
   */
  | { is: "angle"; to: number[]; deg: number; acute?: boolean; tol?: number };

/**
 * Formel mit Lücken im Fließtext (vorbereitet, noch NICHT Teil von Inline: ältere Generatoren verengen Inline über
 * `part.gap` – ein weiterer Objekt-Typ im Union bräche dort die Typprüfung). Formeln ohne Lücken im Text: $…$.
 */
export interface MathInline { math: string; slots?: MathSlot[] }

/** Ein Stück Fließtext: Text, **fett**, Lücke, Bruch oder Potenz. In Texten und Lösungswegen gilt $…$ als Formel (TeX). */
export type Inline = string | { bold: string } | InlineGap | FracInline | PowInline;

/** Punkt [x, y] in Kästchen- bzw. Koordinaten-Einheiten */
export type Pt = [number, number];

/**
 * Zeichenrollen (Farbkonzept): g1 = Graph/Reihe 1 (blau), g2 = Graph/Reihe 2 (orange, im Koordinatensystem lang gestrichelt),
 * g3 = Graph/Reihe 3 (violett, Strich-Punkt), aux = Hilfslinie (grau, kurz gestrichelt), mark = gesucht/Markierung
 * (gelb hinterlegt wie mit Textmarker, Kontur Tinte), ink = Tinte (gegeben). Grün und Rot gibt es in Zeichnungen nicht –
 * sie sind der Rückmeldung (richtig/falsch) vorbehalten.
 */
export type DrawRole = "g1" | "g2" | "g3" | "aux" | "mark" | "ink";
/** Farben in Zeichnungen: Standard Tinte; Rollen wie DrawRole. Alte Namen gelten weiter: accent = g1, coral = g2, muted = aux */
export type DrawColor = DrawRole | "accent" | "muted" | "coral";

/** Zeichenelemente für Geometrie (Koordinaten in Kästchen = 5-mm-Karo, x nach rechts, y nach UNTEN). */
export type FigureItem =
  /**
   * Strecke; extend: "ray" = Strahl über `to` hinaus, "line" = Gerade in beide Richtungen.
   * parallel = 1–3 Pfeilspitzen in der Mitte (Markierung paralleler Linien), ticks = 1–3 Striche (gleich lange Strecken)
   */
  | { k: "segment"; from: Pt; to: Pt; label?: string; dashed?: boolean; extend?: "ray" | "line"; color?: DrawColor; parallel?: 1 | 2 | 3; ticks?: 1 | 2 | 3; /** Pfeilspitze am Ende `to` (Vektor); nicht zusammen mit extend */ arrow?: boolean }
  /** Kreis um center mit Radius r (Kästchen); fill = leicht gefüllt */
  | { k: "circle"; center: Pt; r: number; label?: string; dashed?: boolean; fill?: boolean; color?: DrawColor }
  /** Kreisbogen um center: von Winkel `from` bis `to` in Grad, gegen den Uhrzeigersinn, 0° = nach rechts (wie in Mathe) */
  | { k: "arc"; center: Pt; r: number; from: number; to: number; dashed?: boolean; color?: DrawColor }
  /**
   * Winkelbogen am Scheitel `at` zwischen den Schenkeln Richtung `a` und Richtung `b` (Punkte auf den Schenkeln).
   * Standard: der Winkel ≤ 180°; reflex = der überstumpfe Winkel auf der anderen Seite. label z. B. "α" oder "35°".
   * r = Bogenradius in Kästchen (Standard ≈ 1,2). Die Schenkel selbst sind eigene segment-Elemente.
   */
  | { k: "angle"; at: Pt; a: Pt; b: Pt; label?: string; reflex?: boolean; r?: number; color?: DrawColor }
  /** fill: true (= Grün, leicht) oder Farbe; hatch = schraffiert (z. B. zweite Teilfläche) */
  | { k: "polygon"; points: Pt[]; label?: string; fill?: boolean | DrawColor; hatch?: boolean | DrawColor; /** Beschriftung je Seite (Seite i von Punkt i zu i+1) */ sideLabels?: (string | null)[]; color?: DrawColor }
  | { k: "point"; at: Pt; label?: string }
  /** rechter Winkel am Punkt `at` zwischen den Richtungen zu `a` und `b` */
  | { k: "right-angle"; at: Pt; a: Pt; b: Pt }
  | { k: "text"; at: Pt; text: string }
  /** Quader im Schrägbild (Tiefe unter 45°, halbe Länge), Kanten a (Breite), b (Tiefe), c (Höhe); verdeckte Kanten gestrichelt;
   *  open = oben offen (Kasten ohne Deckel): keine Deckfläche, durch die Öffnung sieht man die Innenwände */
  | { k: "cuboid"; at: Pt; a: number; b: number; c: number; labels?: { a?: string; b?: string; c?: string }; open?: boolean }
  /** Würfelgebäude aus Einheitswürfeln [x, y, z] (z = Stockwerk), isometrisch gezeichnet */
  | { k: "cubes"; cells: [number, number, number][]; /** Position des Gebäudes (vordere linke untere Ecke) – mehrere Gebäude nebeneinander; ohne at: zentriert */ at?: Pt; /** Beschriftung unter dem Gebäude */ label?: string }
  /** Netz aus gleich großen Quadraten auf Kästchen-Positionen (Seitenlänge `size` Kästchen); marks beschriften Flächen */
  | { k: "net"; faces: Pt[]; size?: number; marks?: { face: number; text: string }[] }
  /** Körper im Schrägbild (siehe SolidItem); mehrere nebeneinander bzw. übereinander = zusammengesetzter Körper */
  | SolidItem;

/**
 * Körper im Schrägbild (Kästchen-Koordinaten, y nach unten). Verdeckte Kanten gestrichelt; show = Hilfslinien
 * (Höhe h, Radius r, Mantellinie/Seitenhöhe s, "triangle" = Stützdreieck); labels = Maße (der gesuchte Wert bleibt leer).
 * - prism: at = Ursprung der Grundfläche; base = Ecken der Grundfläche (x nach rechts, z nach hinten), h = Höhe;
 *   lying = liegend: base in (x nach rechts, y nach oben), h = Länge in die Tiefe
 * - pyramid: wie prism stehend; apex = Lage der Spitze über der Grundfläche (x, z), Standard Schwerpunkt (auch schief)
 * - cylinder, cone, hemisphere: at = Mittelpunkt der Grundfläche; flip = Spitze/Kuppel nach unten
 * - sphere: at = Mittelpunkt
 */
export type SolidItem = {
  k: "solid";
  at: Pt;
  labels?: { a?: string; h?: string; r?: string; s?: string; hs?: string; d?: string };
  show?: ("h" | "r" | "s" | "triangle")[];
} & (
  | { shape: "prism"; base: Pt[]; h: number; lying?: boolean }
  | { shape: "pyramid"; base: Pt[]; h: number; apex?: Pt }
  /** top "hidden": hintere Hälfte des Deckkreises gestrichelt (etwas sitzt darauf: Halbkugel, Kegel) */
  | { shape: "cylinder"; r: number; h: number; top?: "hidden" }
  | { shape: "cone"; r: number; h: number; flip?: boolean }
  | { shape: "sphere"; r: number }
  | { shape: "hemisphere"; r: number; flip?: boolean }
);

/** Punkt bzw. Vektor im Raum [x₁, x₂, x₃] */
export type Vec3 = [number, number, number];

/** Lage eines Namens am Punkt (Himmelsrichtung) */
export type Compass8 = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";

/** Ebenenstück im Schrägbild: Parallelogramm p + r·u + s·v (r, s im Bereich, Standard [0; 1]) oder Vieleck aus points */
export type Coord3Plane = ({ p: Vec3; u: Vec3; v: Vec3; r?: [number, number]; s?: [number, number]; points?: undefined } | { points: Vec3[]; p?: undefined })
  & { label?: string; color?: Solid3Color; dashed?: boolean };

// ---------------------------------------------------------------------------
// 3D-Baustein: Körper, Schnittebenen, Kugel mit Gradnetz, Netze und Raumgeometrie.
// Gemeinsames Modell für coord3 (Schrägbild, SVG; optional drehbar) und solid3d (Körper). Rechnung und Zeichnung:
// src/content/solid3.ts (Szene, reines Modul), src/ui/content/solid3.tsx (SVG-Fassung + three.js, nur bei Bedarf geladen).
// Raumkoordinaten wie bei coord3: [x₁, x₂, x₃] mit x₃ nach oben. Alle Maße in der Einheit der Aufgabe (der Baustein skaliert selbst).

/** Punkt in der Ebene [x, y] */
export type Vec2 = [number, number];

/** Farben im 3D-Baustein: Zeichenrollen wie DrawColor (alt: blue = g1, gold = mark); ohne Angabe bekommt jeder Körper selbst eine eigene Farbe, Beschriftungen und Maße tragen die Farbe ihres Körpers */
export type Solid3Color = DrawColor | "blue" | "gold";

/** Grundfläche: Ecken [x, y] (gegen den Uhrzeigersinn) oder regelmäßiges n-Eck mit Seite a (Standard 1) bzw. Umkreisradius r */
export type Solid3Base = Vec2[] | { n: number; a?: number; r?: number };

/** Beschriftung der Maße eines Körpers (nur was dasteht, wird gezeigt; der gesuchte Wert bleibt weg). Welche Schlüssel gelten, steht bei der Körperart. */
export interface Solid3Labels {
  /** Kante a (Quader/Würfel: Länge, Prisma/Pyramide: Grundkante) */
  a?: string;
  /** Quader: Breite (Tiefe) */
  b?: string;
  /** Quader: Höhe */
  c?: string;
  /** Höhe (senkrechte Strecke) bei Prisma, Pyramide, Zylinder, Kegel, Stumpf */
  h?: string;
  /** Radius (Strecke vom Mittelpunkt zum Rand) */
  r?: string;
  /** zweiter Radius (Deckfläche des Stumpfs) */
  r2?: string;
  /** Mantellinie bzw. Seitenkante s */
  s?: string;
  /** Durchmesser (Kugel, Zylinder, Kreis) */
  d?: string;
  /** Länge eines Prismas (liegend) */
  l?: string;
}

/** Gemeinsame Angaben jedes Körpers */
export interface Solid3Common {
  /** Lage: Mitte der Grundfläche (Quader/Würfel: Mitte der Bodenfläche, Kugel: Mittelpunkt). Standard [0, 0, 0] */
  at?: Vec3;
  /** Körper steht auf dem vorigen (z-Lage = Oberkante des vorigen Körpers, gleiche Mitte) */
  onTop?: boolean;
  /** durchsichtig: verdeckt nichts, Kanten dahinter bleiben sichtbar (Hüllkörper, eingeschriebene Körper) */
  ghost?: boolean;
  /** Farbe des Körpers, seiner Maße und Beschriftungen (Standard: der Reihe nach accent, blue, coral, gold; ein einzelner Körper accent) */
  color?: Solid3Color;
  /** Name unter dem Körper (z. B. "A", "Würfel A") */
  name?: string;
  labels?: Solid3Labels;
  /** Prisma/Pyramide: Beschriftung je Kante der Grundfläche (Kante i von Ecke i zu Ecke i+1; null = keine) */
  baseLabels?: (string | null)[];
  /** Beschriftung auf den Flächen (Würfel: oben, unten, vorn, hinten, links, rechts; Tetraeder/Dodekaeder: Reihenfolge der Flächen) */
  faceLabels?: string[];
  /** Flächen hervorheben (Nummern wie bei faceLabels) */
  faceMarks?: number[];
  /** Hilfslinien: Höhe h, Radius r, Mantellinie s */
  show?: ("h" | "r" | "s")[];
  /** verdeckte Kanten dieses Körpers gestrichelt zeigen (Standard true; false bei Körpern, die aufeinander stehen, z. B. Haus mit Dach) */
  hiddenEdges?: boolean;
  /** Quader/Würfel ohne Deckel (offene Schachtel): der fehlende Deckel erscheint als gestrichelter Rand */
  open?: boolean;
  /** Quader/Würfel: durchgehende Bohrung (Radius r, Richtung axis; Standard "y" = von vorn nach hinten), mittig */
  hole?: { r: number; axis?: "x" | "y" | "z" };
}

/** Kugel mit Gradnetz (Breitenkreise / Längenkreise), Orten und Wegen */
export interface Solid3Globe {
  /** Gradnetz: Abstand der Linien in Grad (Standard 30; false = keine Linien außer den hervorgehobenen) */
  grid?: number | false;
  /** Äquator hervorheben (Standard true bei grid) */
  equator?: boolean;
  /** Nord- und Südpol beschriften ("N"/"S") */
  poles?: boolean;
  /** hervorgehobene Kreise: Breitenkreis (lat) oder Längenkreis/Meridian (lon, als ganzer Großkreis wenn full) */
  circles?: { lat?: number; lon?: number; full?: boolean; label?: string; color?: Solid3Color }[];
  /** Orte: Breite (+ Nord), Länge (+ Ost) in Grad */
  points?: { lat: number; lon: number; label?: string; color?: Solid3Color; hollow?: boolean }[];
  /** Wege: Großkreisbogen oder Bogen auf dem Breitenkreis des Startpunkts */
  arcs?: { from: Vec2; to: Vec2; kind: "great" | "parallel"; label?: string; color?: Solid3Color; dashed?: boolean }[];
  /** Mittelpunkt M markieren (mit Namen) */
  center?: string;
}

/** Rotationskörper: Profil r(x) um die Achse; entweder fn (Vorschrift in x) oder profile ([x, r]-Punkte) */
export interface Solid3Revolve {
  shape: "revolve";
  /** Achse: "x" (liegend, Rotation um die x₁-Achse; Standard) oder "z" (stehend, Gefäß) */
  axis?: "x" | "z";
  /** Vorschrift r(x) wie in coord (z. B. "sqrt(x)"), von `from` bis `to` */
  fn?: string;
  /** innere Vorschrift (Hohlkörper zwischen zwei Graphen) */
  inner?: string;
  from?: number;
  to?: number;
  /** Profil als Punkte [Position entlang der Achse, Radius] (Gefäße, Zusammengesetztes) */
  profile?: Vec2[];
  /** oben offen (Gefäß); Boden bleibt zu */
  open?: boolean;
  /** Flüssigkeit bis zur Höhe (nur axis "z" mit open) */
  fill?: number;
  /** Zylinderscheiben statt glatter Fläche: n Scheiben, innen (Untersumme) oder außen (Obersumme) */
  discs?: { n: number; mode: "under" | "over" };
  /** nach rechts unbegrenzt: das Ende wird mit "…" angedeutet */
  unbounded?: boolean;
  /** Schieber „Drehwinkel“: die Fläche dreht sich zum Körper (Standard aus; 3D-Ansicht) */
  sweep?: boolean;
}

/** Netz eines Körpers (flach, auf dem Boden): als Körper-Netz (of) oder frei (faces) */
export interface Solid3Net {
  shape: "net";
  /** Körper, dessen Netz gezeigt wird; layout wählt eine Anordnung (Würfelnetze 0–10, sonst Standard) */
  of?:
    | { body: "cube"; a: number }
    | { body: "cuboid"; a: number; b: number; c: number }
    | { body: "prism"; base: Solid3Base; h: number }
    | { body: "pyramid"; base: Solid3Base; h: number }
    | { body: "cylinder"; r: number; h: number }
    | { body: "cone"; r: number; h: number }
    /** Blech w × l mit vier Eckquadraten der Seite x (offene Schachtel): zugeschnitten, Faltlinien gestrichelt */
    | { body: "cutout"; w: number; l: number; x: number };
  layout?: number;
  /** freie Flächen (Umrisse in der Ebene); parent/hinge = Falten (optional) */
  faces?: { pts: Vec2[]; label?: string; mark?: boolean; edgeLabels?: (string | null)[]; parent?: number; angle?: number }[];
  /** Netz steht senkrecht (in der xz-Ebene, dem Betrachter zugewandt), z. B. der abgewickelte Mantel neben einem Zylinder; nicht faltbar */
  upright?: boolean;
  /** Falten: 1 = flach (Netz), 0 = zum Körper gefaltet (Schieber „Falten“ in der 3D-Ansicht); Standard 1 */
  unfold?: number;
  /** Beschriftung einzelner Kanten des Netzes: Fläche, Kante i (von Ecke i zu i+1) */
  edgeLabels?: { face: number; edge: number; text: string; color?: Solid3Color }[];
  /** Fläche beschriften */
  faceLabels?: string[];
  /** Flächen hervorheben */
  faceMarks?: number[];
  /** Faltlinien im Netz gestrichelt zeigen (Standard: nur beim Zuschnitt „cutout“) */
  folds?: boolean;
}

/** Ein Körper im Raum */
export type Solid3Part = Solid3Common & (
  | { shape: "cuboid"; a: number; b: number; c: number }
  | { shape: "cube"; a: number }
  /** Würfelbau aus Einheitswürfeln [x, y, z] (x nach rechts, y nach hinten, z nach oben; ganze Zahlen ≥ 0) */
  | { shape: "cubes"; cells: Vec3[] }
  /** Prisma: base in der xy-Ebene, Höhe h nach oben; lying = liegend (Grundfläche in der xz-Ebene, Länge h nach hinten) */
  | { shape: "prism"; base: Solid3Base; h: number; lying?: boolean }
  /** Pyramide; apex = Lage der Spitze [x, y] über der Grundfläche (Standard Schwerpunkt; schief) */
  | { shape: "pyramid"; base: Solid3Base; h: number; apex?: Vec2 }
  | { shape: "cylinder"; r: number; h: number }
  | { shape: "cone"; r: number; h: number }
  /** Kegelstumpf: unterer Radius r1, oberer r2 */
  | { shape: "frustum"; r1: number; r2: number; h: number }
  /** Pyramidenstumpf: Deckfläche = Grundfläche, mit Faktor k (0 < k < 1) gestreckt */
  | { shape: "pyramidFrustum"; base: Solid3Base; h: number; k: number }
  | { shape: "sphere"; r: number; globe?: Solid3Globe }
  | { shape: "hemisphere"; r: number }
  /** beliebiger konvexer Körper aus Ecken und Flächen (Indexlisten in den Ecken, je Fläche gegen oder im Uhrzeigersinn), z. B. Walmdach; Koordinaten relativ zu at */
  | { shape: "polyhedron"; verts: Vec3[]; faces: number[][] }
  /** regelmäßiger Körper mit Kantenlänge a */
  | { shape: "poly"; kind: "tetrahedron" | "octahedron" | "dodecahedron" | "icosahedron"; a?: number }
  | Solid3Revolve
  | Solid3Net
);

/** Schnittebene: durch den Punkt p mit Normalenvektor n; wird als Fläche (gestrichelter Rand) und, wenn section, als Schnittlinie auf den Körpern gezeigt */
export interface Solid3Cut {
  p: Vec3;
  n: Vec3;
  /** Rand der Ebene gestrichelt (Standard true) */
  dashed?: boolean;
  /** Fläche leicht tönen (Standard false: die Schnittfläche nicht einfärben) */
  fill?: boolean;
  /** Schnittlinie auf den Körpern zeichnen (Standard true) */
  section?: boolean;
  label?: string;
  color?: Solid3Color;
}

/** Zusätze für den räumlichen Baustein (coord3 und solid3d): Körper, Schnitte, rechte Winkel, Maße */
export interface Space3Extra {
  /** Körper im Raum */
  parts?: Solid3Part[];
  /** Schnittebenen */
  cuts?: Solid3Cut[];
  /** rechter Winkel (Lot): kleines Quadrat am Punkt `at` zwischen den Richtungen zu a und b */
  rights?: { at: Vec3; a: Vec3; b: Vec3; /** Größe des Zeichens (Raumeinheiten); Standard 7 % der Szenengröße */ r?: number }[];
  /** Winkelbogen am Scheitel `at` zwischen den Richtungen zu a und b (label z. B. "α"; ohne label nur der Bogen) */
  angles?: { at: Vec3; a: Vec3; b: Vec3; label?: string; color?: Solid3Color; /** Radius des Bogens (Raumeinheiten); Standard 9 % der Szenengröße */ r?: number }[];
  /** Kugelhüllen (Sicherheitsabstand): Mittelpunkt c, Radius r */
  spheres?: { c: Vec3; r: number; label?: string; color?: Solid3Color }[];
  /** Maßlinien von → nach mit Text in der Mitte; side = Richtung im Raum, in die der Text von der Linie weg steht (Standard: quer zur Linie) */
  dims?: { from: Vec3; to: Vec3; text?: string; color?: Solid3Color; side?: Vec3 }[];
  /** Startansicht in Grad: az = Drehung um die senkrechte Achse (0 = Blick von vorn), el = Höhe des Blicks (0 = waagerecht, 90 = von oben) */
  view?: { az: number; el: number };
  /** Beschriftungen ganz weglassen (Maße, Namen, Achsen) */
  noLabels?: boolean;
}

/**
 * Körper im Raum (Würfel, Quader, Würfelbau, Prisma, Pyramide, Zylinder, Kegel, Kugel, Stümpfe, Rotationskörper, Netze) mit
 * Maßen, Schnittebenen, Kugel-Gradnetz und – wie coord3 – Punkten, Strecken, Geraden und Ebenenstücken. Zeigt eine feste
 * Startansicht, aus der die Aufgabe lösbar ist; per Ziehen drehbar (three.js, wird erst bei Bedarf geladen) mit „Ansicht
 * zurücksetzen“. Die statische SVG-Fassung (Parallelprojektion, verdeckte Kanten gestrichelt) aus demselben Modell ist
 * Fallback bei reduzierter Bewegung, ohne WebGL und im Text-/SVG-Export. Mit `axes` kommt ein Koordinatensystem dazu.
 */
export interface Solid3Content extends Space3Extra {
  t: "solid3d";
  /** Koordinatensystem zeigen (Achsen x₁ x₂ x₃ mit Einheitsstrichen); true = Länge aus dem Inhalt */
  axes?: boolean | { pos?: Vec3; neg?: Vec3 };
  /** Zahlen an den Achsen (Standard true) */
  numbers?: boolean;
  /** Namen der Achsen (Standard x₁ x₂ x₃; bei Rotation um die x-Achse z. B. x, y, z) */
  axisNames?: [string, string, string];
  /** nicht drehbar (nur SVG-Bild) */
  rotatable?: boolean;
  /** kein Schieber „Falten“, auch wenn ein Netz faltbar ist – wenn das Falten die Antwort verraten würde (Falten dann im Lösungsweg) */
  noFold?: boolean;
  /** Körper nebeneinander statt am Ursprung: Abstand zwischen den Körpern in Einheiten der Szene (Standard 0.6 × größte Ausdehnung); false = alle am Ursprung/mit at */
  spread?: number | false;
  /** Körper je Zeile bei vielen Körpern nebeneinander (Standard: alle in einer Zeile; weitere Zeilen liegen dahinter) */
  columns?: number;
  points?: Coord3Content["points"];
  segments?: Coord3Content["segments"];
  vectors?: Coord3Content["vectors"];
  lines?: Coord3Content["lines"];
  planes?: Coord3Content["planes"];
  guides?: Coord3Content["guides"];
  /** Fingerabdruck (taskKey): frühere Darstellung, unsichtbar */
  keyAs?: Content[];
  /** Beschreibung für Screenreader (Standard: aus den Körpern erzeugt) */
  alt?: string;
}

/**
 * Räumliches Koordinatensystem im Schrägbild (nur Anzeige). Übliche Schulprojektion: x₂ nach rechts, x₃ nach oben, x₁ nach
 * vorn-links unter 45° um den Faktor `depth` verkürzt (Standard √2/2 ≈ 0,707: 1 LE auf x₁ = Kästchendiagonale, wenn 1 LE auf x₂ = 2 Kästchen; Gitterpunkte können im Bild zusammenfallen). Achsen mit Pfeil, Namen x₁ x₂ x₃ und Einheitsstrichen;
 * alle Angaben in Koordinaten (Einheiten der Achsen). Die Achsenlängen ergeben sich aus dem Inhalt (auf ganze Einheiten
 * aufgerundet + 1), mit axes lassen sie sich festlegen. Gezeichnet wird von hinten nach vorn: Ebenen, Hilfslinien, Achsen,
 * Strecken/Geraden/Vektoren, Punkte mit Namen. Verdeckte Kanten setzt die Autorin selbst (dashed); box3() in src/content/vec.ts
 * erzeugt die 12 Kanten eines Quaders samt verdeckter Kanten.
 */
export interface Coord3Content extends Space3Extra {
  t: "coord3";
  /** Zusätzlich als drehbare 3D-Ansicht (three.js, Knopf „3D“; Standard aus): Startansicht = dieses Schrägbild */
  rotatable?: boolean;
  /** Achsen: positive Länge `pos` und negative Länge `neg` je Achse x₁ x₂ x₃ (Einheiten); fehlt: aus dem Inhalt */
  axes?: { pos?: Vec3; neg?: Vec3 };
  /** Zahlen an den Einheitsstrichen (Standard true) */
  numbers?: boolean;
  /** Verkürzungsfaktor der x₁-Achse (Standard √2/2 ≈ 0,707 = Kästchenregel; 0,5 = Kavalierperspektive halb) */
  depth?: number;
  /** Richtung der x₁-Achse im Bild in Grad gegen die Waagerechte (Standard 45°); nur wenn bei 45° Kanten/Diagonalen aufeinanderfallen würden (z. B. Würfel mit Raumdiagonale) */
  angle?: number;
  /** Hilfslinien für alle Punkte ohne eigene Angabe (Schulüblich zum Ablesen: "path" = Weg O → x₁ → x₂ → x₃, "box" = Koordinatenquader) */
  guides?: "box" | "path";
  /** Feines Gitter in der x₁x₂-Ebene (x₃ = 0) im Bereich der Achsen: macht Koordinaten im Schrägbild eindeutig ablesbar */
  grid?: boolean;
  /** Fingerabdruck (taskKey): die frühere Darstellung dieser Zeichnung (ohne Hilfslinien/Gitter), unsichtbar – nur in taskKey verwendet */
  keyAs?: Content[];
  /** Punkte mit Namen; guides: "box" = Koordinatenquader gestrichelt, "path" = Weg O → x₁ → x₂ → x₃ gestrichelt; hollow = Kreis statt Punkt;
   *  place = Lage des Namens (Himmelsrichtung), sonst automatisch */
  points?: { at: Vec3; label?: string; guides?: "box" | "path"; hollow?: boolean; color?: Solid3Color; place?: Compass8; /** nur 3D-Baustein (solid3d): Richtung (im Raum), in der der Name steht (statt place) */ labelDir?: Vec3 }[];
  /** Strecken; arrow = Pfeilspitze bei `to` (Vektor); label steht an der Mitte */
  segments?: { from: Vec3; to: Vec3; label?: string; dashed?: boolean; color?: Solid3Color; arrow?: boolean; /** nur 3D-Baustein (solid3d): Richtung (im Raum), in der der Name neben der Mitte steht, z. B. nach außen aus einem Dreieck; Standard quer zur Strecke, bevorzugt oben */ labelDir?: Vec3 }[];
  /** Vektorpfeile: Fuß at (Standard Ursprung) und Vektor v; Pfeilspitze bei at + v */
  vectors?: { at?: Vec3; v: Vec3; label?: string; dashed?: boolean; color?: Solid3Color }[];
  /** Geradenstücke x = p + t·u für t im Bereich range (Standard [−1; 1]); label am Ende; arrow = Pfeilspitze am Ende */
  lines?: { p: Vec3; u: Vec3; range?: [number, number]; label?: string; dashed?: boolean; color?: Solid3Color; arrow?: boolean }[];
  /** Ebenenstücke (halbtransparent, hinten gezeichnet) */
  planes?: Coord3Plane[];
}

/** Ton in Sachskizzen: Zeichenrollen wie DrawColor, water = Wasser/Meer (blaugrau), ink = Tinte */
export type SketchTone = DrawColor | "water";
/** Füllung: true = leicht Graph-1-blau, sonst der Ton */
export type SketchFill = boolean | SketchTone;
/** Piktogramme (kleine, schlichte Bilder), Fuß bei `at`, Höhe h; siehe SketchItem "icon" */
export type SketchIconName = "person" | "tree" | "car" | "boat" | "sun" | "bird" | "flag" | "wreck" | "candle" | "weight" | "sign" | "ball" | "tower" | "mountain" | "stone";
/** Schicht einer Gefäß-Füllung (SketchItem "vessel", layers): Oberkante to (0–1 der Höhe), Ton, Name */
export interface VesselLayer { to: number; tone?: SketchTone; label?: string }
/** Gefäß-Form (Querschnitt): siehe SketchItem "vessel" */
export type VesselShape = "cylinder" | "funnel" | "taper" | "flask" | "vase" | "stack-wide" | "stack-narrow" | "cone" | "cone-up" | "bowl";

/**
 * Element einer Sachskizze (SketchContent). Koordinaten in Skizzen-Einheiten [x, y]: Ursprung links unten, y nach OBEN
 * (wie im Koordinatensystem); Winkel in Grad gegen den Uhrzeigersinn, 0° = nach rechts. Jede Beschriftung (label) ist
 * freiwillig – fehlt sie, bleibt das Maß im Bild weg (damit die Skizze die gesuchte Größe nicht verrät).
 */
export type SketchItem =
  /** Strecke; arrow = Pfeilspitze bei `to` (true) bzw. an beiden Enden ("both"); ticks = 1–3 Striche (gleich lange Strecken); thick = kräftig */
  | { k: "line"; from: Pt; to: Pt; label?: string; color?: DrawColor; dashed?: boolean; thick?: boolean; arrow?: boolean | "both"; ticks?: 1 | 2 | 3; side?: "left" | "right" }
  /** Vieleck (geschlossen) bzw. Linienzug (open); fill/hatch = Fläche; label in der Mitte; sideLabels = Maße außen an den Seiten (Seite i von Punkt i zu i+1) */
  | { k: "poly"; points: Pt[]; open?: boolean; fill?: SketchFill; hatch?: SketchFill; color?: DrawColor; dashed?: boolean; label?: string; sideLabels?: (string | null)[] }
  /** Rechteck mit linker unterer Ecke at; sideLabels in der Reihenfolge unten, rechts, oben, links */
  | { k: "rect"; at: Pt; w: number; h: number; fill?: SketchFill; hatch?: SketchFill; color?: DrawColor; dashed?: boolean; label?: string; sideLabels?: (string | null)[] }
  /** Kreis um center mit Radius r; label in der Mitte; radius = Radiusstrecke (Winkel in Grad, Standard 0°) mit Beschriftung; dot = Mittelpunkt markieren */
  | { k: "circle"; center: Pt; r: number; fill?: SketchFill; hatch?: SketchFill; color?: DrawColor; dashed?: boolean; label?: string; radius?: { angle?: number; label?: string }; dot?: boolean }
  /** Kreisausschnitt (Tortenstück) von Winkel from bis to (Grad, gegen den Uhrzeigersinn); label innen */
  | { k: "sector"; center: Pt; r: number; from: number; to: number; fill?: SketchFill; hatch?: SketchFill; color?: DrawColor; dashed?: boolean; label?: string }
  /** Kreisbogen von Winkel from bis to (Grad, gegen den Uhrzeigersinn); arrow = Pfeilspitze am Ende (bei to), "start" = am Anfang (bei from, Drehung im Uhrzeigersinn); label außen in der Mitte des Bogens */
  | { k: "arc"; center: Pt; r: number; from: number; to: number; color?: DrawColor; dashed?: boolean; thick?: boolean; arrow?: boolean | "start"; label?: string }
  /**
   * Kurve: through = Punkte, durch die eine glatte Kurve läuft (2 = Strecke; parabola mit genau 3 Punkten = Parabel durch alle drei);
   * oder fn = Vorschrift in x (wie coord.graphs, x in Skizzen-Einheiten) auf domain. fillTo = Fläche zwischen Kurve und der Höhe y (z. B. Gelände).
   * label am rechten Ende; arrow = Pfeilspitze am Ende
   */
  | { k: "curve"; through?: Pt[]; parabola?: boolean; fn?: string; domain?: [number, number]; color?: DrawColor; dashed?: boolean; thick?: boolean; arrow?: boolean; label?: string; fillTo?: number; fill?: SketchFill; hatch?: SketchFill }
  /** Boden/Wand mit Schraffur: Linie von from nach to, Schraffur auf der Seite `side` (Standard unten) */
  | { k: "ground"; from: Pt; to: Pt; side?: "below" | "above" | "left" | "right"; label?: string }
  /** Waagerechte über die ganze Breite (Null-Linie, Meeresspiegel, Wasserspiegel); water = darunter blau getönt; label am linken Rand */
  | { k: "level"; y: number; label?: string; water?: boolean; dashed?: boolean; color?: DrawColor }
  /** Maßpfeil (Doppelpfeil) von from nach to; offset = Abstand der Maßlinie seitlich (Einheiten, positiv = links von from→to) mit Hilfslinien; label z. B. "80 m" oder "x" oder "?" */
  | { k: "dim"; from: Pt; to: Pt; label?: string; offset?: number; color?: DrawColor; dashed?: boolean; /** nur ein Pfeil bei `to` */ single?: boolean; /** Seite der Beschriftung (links/rechts von from→to, wie auf dem Bildschirm); Standard: oben bzw. links, bei Versatz die Seite des Versatzes */ side?: "left" | "right" }
  /** Winkel am Scheitel at zwischen den Richtungen zu a und b (Bogen); label z. B. "α" oder "71°" (fehlt = nur Bogen); right = rechter Winkel (Quadrat) */
  | { k: "angle"; at: Pt; a: Pt; b: Pt; label?: string; r?: number; right?: boolean; reflex?: boolean; color?: DrawColor }
  /** Achsenkreuz ohne Zahlen: Ursprung at, Längen x und y (Einheiten), Achsennamen */
  | { k: "axes"; at?: Pt; x?: number; y?: number; xLabel?: string; yLabel?: string }
  /** Punkt (Kreuz bzw. Kreis bei hollow); place = Lage des Namens (Standard rechts oben) */
  | { k: "mark"; at: Pt; label?: string; hollow?: boolean; color?: DrawColor; place?: Compass8 }
  /** freier Text an der Stelle at (place = Lage des Textes zur Stelle, Standard mittig) */
  | { k: "text"; at: Pt; text: string; place?: Compass8 | "c"; color?: DrawColor; bold?: boolean }
  /** Leiter von foot nach top (zwei Holme, Sprossen) */
  | { k: "ladder"; foot: Pt; top: Pt; rungs?: number }
  /** Feder (Schraubenfeder) von from nach to */
  | { k: "spring"; from: Pt; to: Pt; coils?: number }
  /** Hausumriss in der Seitenansicht (Wand + Satteldach): at = Mitte der Grundlinie, w Breite, h Wandhöhe, roof Dachhöhe (0 = Flachdach); floors = Stockwerke (Trennlinien) */
  | { k: "house"; at: Pt; w: number; h: number; roof?: number; floors?: number; fill?: SketchFill; windows?: boolean; label?: string }
  /**
   * Gefäß im Querschnitt: at = Mitte des Bodens, h Höhe, w größte Breite (Standard 0,6·h), shape oder profile
   * (Paare [Höhenanteil 0–1 von unten, halbe Breite 0–1 des größten]); smooth rundet das Profil. fill = Füllstand (0–1 der Höhe,
   * Wasser blau). labels: h = Höhenmaß links, d = Breitenmaß oben (fehlt = kein Maß); label darunter.
   * layers = Füllung in Schichten statt fill (Saftmischung, Sand/Wasser): von unten nach oben, je Schicht die Oberkante `to`
   * (0–1 der Höhe, aufsteigend), tone (Standard der Reihe nach g1, g2, g3, water), label in bzw. neben der Schicht.
   */
  | { k: "vessel"; at: Pt; h: number; w?: number; shape?: VesselShape; profile?: [number, number][]; smooth?: boolean; fill?: number; layers?: VesselLayer[]; labels?: { h?: string; d?: string }; label?: string; color?: DrawColor }
  /** Piktogramm; at = Fuß (Mitte unten), h = Höhe, flip = gespiegelt; w nur für car/sign (Breite); text steht im Schild (sign); label darüber */
  | { k: "icon"; name: SketchIconName; at: Pt; h: number; w?: number; flip?: boolean; text?: string; label?: string; color?: DrawColor }
  /** Bild (Maßstab: Tier, Möbelstück, Modell) auf weißer Karte im Kasten at (links unten) mit Breite w, Höhe h; Seitenverhältnis bleibt, name = Datei in public/massstab */
  | { k: "pic"; name: ScalePicName; at: Pt; w: number; h: number }
  /** Nordpfeil mit „N“ an der Stelle at (Länge len, Standard 1 Einheit) */
  | { k: "north"; at: Pt; len?: number };

/**
 * Sachskizze (nur Anzeige): schematisches Bild zu einer Sachaufgabe – Leiter an der Wand, Rampe, Dach, Brückenbogen,
 * Wurfbahn, Höhenprofil, Rechteck mit Zaun, Kreis-Situationen, Gefäß-Querschnitte … aus einfachen Elementen (SketchItem).
 * Nicht maßstäblich und ohne Kästchen; die Zeichenfläche ist width × height Einheiten (y nach oben), Elemente dürfen
 * darüber hinausragen. Auch als Kärtchen in choice.cards / match.rightCards. Baukasten für fertige Szenen: src/content/sketchkit.ts.
 * Grundsatz: Jedes Maß ist freiwillig – was die Aufgabe erst erfragt, steht nicht im Bild.
 */
export interface SketchContent {
  t: "sketch";
  width: number;
  height: number;
  items: SketchItem[];
  /** Beschreibung für Vorlesen/Textausgabe (Standard: aus den sichtbaren Elementen) */
  alt?: string;
}

export interface NumberLineSpec {
  start: number;
  end: number;
  step: number;
  labelEvery: number;
}

/** Landschaft einer Karte (t: "map") */
export type MapScene = "stadt" | "see" | "kueste" | "berg" | "land";
/** Lage eines Orts auf der Karte (t: "map") */
export type MapSpot = "ufer" | "hafen" | "insel" | "gipfel" | "fluss" | "bahn" | "strasse" | "see" | "flughafen";

/**
 * Fingerabdruck (taskKey) für JEDE Knotenart: keyAs = frühere Darstellung dieses Knotens (unsichtbar, nur in taskKey verwendet).
 * keyAs: [] = der Knoten zählt nicht zum Fingerabdruck – für reine Bild-Zusätze (Sachskizze, Anteilmodell, Körper, Koordinaten-
 * system …), damit die Statistik einer Aufgabe erhalten bleibt, wenn nur ein Bild hinzukommt. Ergänzt man eine vorhandene
 * Zeichnung (z. B. Winkelbogen in coord), keyAs: [alte Fassung]. Helfer: keyless/keyLike in src/content/helpers.ts.
 */
// type statt interface: bleibt mit Record<string, unknown> vergleichbar (Umwandlungen in Generatoren)
export type ContentKey = {
  keyAs?: Content[];
};

export type Content = ContentNodeBase & ContentKey;

type ContentNodeBase =
  /**
   * Absatz/Lückentext, z. B. ["3 m 45 cm = ", gap, " cm"].
   * bubble = Sprechblase im Klassenchat (Übung „Wer hat recht?“): Der erste Teil ist der fette Vorname des Kindes, danach die Aussage in
   * Kindersprache. Nur dort dürfen Alltagswörter und Wörter stehen, die im Unterricht nicht vorkommen (die Sprachprüfung der Physik
   * lässt Sprechblasen aus). Ohne eigene Darstellung erscheint sie als gewöhnlicher Absatz „Name: Aussage“.
   */
  | { t: "text"; parts: Inline[]; bubble?: boolean }
  /** Formel (TeX-Teilmenge → MathML) mit Lücken, z. B. Umformungskette; siehe MathContent */
  | MathContent
  /** Tabelle; jede Zelle ist eine Inline-Liste (Text und/oder Lücken). */
  | {
      t: "table"; head?: Inline[][]; rows: Inline[][][]; /** erste Spalte als Kopf */ rowHeads?: boolean;
      /** Knopf „Daten kopieren“: Werte als GeoGebra-Liste {(1, 9.4), (2, 10.8), …} (nur in Aufgaben mit Einfüge-Feld) */
      copy?: boolean;
      /**
       * Rechenmauer statt Tabelle: Zeilen von oben nach unten, leere Zellen ("") sind Lücken im Versatz,
       * ein Stein in Spalte c sitzt mittig über den Steinen in Spalte c − 1 und c + 1 (z. B. oben [_, _, a, _, _]).
       */
      wall?: boolean;
      /** gesucht/Treffer: Zellen [Zeile, Spalte] (Zeile in rows, Spalte samt Kopfspalte) gelb hinterlegt wie mit Textmarker */
      mark?: [number, number][];
      /**
       * Bildspalte (Bildreihe je Tabellenzeile): je Zeile eine kleine Darstellung ohne Lücken (Figur, Sachskizze, Körper,
       * Gegenstand …) vor der ersten Spalte; null = leer. figHead = Kopf der Bildspalte (Standard leer). Am Handy kleiner.
       * Nur Darstellung: zählt nicht zum Fingerabdruck (taskKey) – Bilder lassen sich ohne neue Statistik ergänzen.
       */
      figs?: (Content | null)[];
      figHead?: string;
      /** Plan/Raster: alle Spalten nach der Kopfspalte gleich breit (auch leere), Tabelle auf volle Breite – nur Darstellung */
      even?: boolean;
      /**
       * Dreisatz-Tabelle mit Rechenpfeilen: left = erste Spalte, right = letzte Spalte sind Operator-Spalten
       * („↓ : 5“ bzw. mit Lücken; der Eintrag in Zeile i ist der Schritt von Zeile i − 1 nach i). Sie werden als gebogene
       * Pfeile außen an der Tabelle gezeichnet, die Beschriftung (samt Lücken) steht neben dem Pfeil; je Stufe eine
       * Zeichenfarbe (1. blau, 2. orange, dann abwechselnd). mirror = die eine Operator-Spalte gilt für beide Seiten:
       * Pfeile auch auf der anderen Seite (Beschriftung dort nur ohne Lücken). unit = Zeile (in rows) dezent hervorgehoben
       * (Wert für 1 bzw. Zwischenwert), result = Ergebniszeile fett. Nur Darstellung: zählt nicht zum Fingerabdruck,
       * im Druck/Text bleiben die Operator-Spalten lesbar („↓ : 5“).
       */
      arrows?: { left?: boolean; right?: boolean; mirror?: boolean; unit?: number; result?: number };
      /**
       * Dreisatz mit frei gewählter Kette (Prüfung in dreisatz.ts): Spalten wie schema() – [Operator links, x, y, (Operator
       * rechts)], Operator in Zeile i = Schritt von der Zeile davor nach i. Statt fester Werte zählt, ob die Kette in sich stimmt:
       * links x → (Zeichen, Zahl) → x, rechts mit demselben Schritt (anti: Gegenteil, gleiche Zahl) auf y, und ob sie auf den
       * vorgegebenen Zielwert bzw. das richtige Ergebnis führt. x, y, ops = Musterlösung (ops[i] = Schritt von Zeile i nach
       * i + 1; daraus die vorgegebenen Zellen und „Lösung zeigen“). free = Zeilen, die ganz leer bleiben dürfen: Dann führt
       * der Schritt der nächsten Zeile direkt von der Zeile davor dorthin (Pfeil über beide Zeilen). Nur Prüfung: zählt nicht
       * zum Fingerabdruck.
       */
      chain?: DreisatzChain;
    }
  /** Stellenwerttafel oder Einheitentafel: Spaltenköpfe + Zeilen aus Ziffern/Lücken (null = leer) */
  | { t: "placevalue"; columns: string[]; rows: (string | NumberGap | null)[][]; /** Komma nach Spalte i (Einheitentafel) */ commaAfter?: number }
  | { t: "tally"; title?: string; rows: { label: string; count: number | NumberGap }[] }
  | {
      t: "bars";
      orientation: "vertical" | "horizontal";
      title?: string;
      labels: string[];
      /** Zahl = feste Säule; BarGap = Säule, die das Kind zieht */
      values: (number | BarGap)[];
      /** gesucht/Markierung: Säulen (Index) gelb hinterlegt wie mit Textmarker, Kontur gestrichelt */
      mark?: number[];
      axisStep: number;
      /** Obergrenze der Achse */
      max: number;
      unit?: string;
    }
  | {
      t: "numberline";
      line: NumberLineSpec;
      /** feste Marken (Buchstabe/Beschriftung über dem Strahl) */
      marks?: { value: number; label: string }[];
      /** gestrichelte Hilfslinien (z. B. Mitte beim Runden) */
      dashed?: number[];
      /** Lücken unter markierten Stellen: das Kind trägt die Zahl ein */
      labelGaps?: { value: number; label?: string; gap: NumberGap }[];
      /** Punkt setzen: das Kind tippt auf den Strahl */
      point?: PointGap;
      /** Bogenpfeile über dem Strahl (Anzeige), z. B. Addition −3 → +2 mit label "+5"; auch negative Werte */
      arrows?: { from: number; to: number; label?: string; /** Standard: 1. Pfeil g1 (blau), 2. g2 (orange, gestrichelt), abwechselnd */ color?: DrawColor }[];
      /** Einheit am rechten Ende der Hauptskala, z. B. "kg" */
      unit?: string;
      /** zweite Skala unter dem Strahl (Doppelskala, z. B. kg ↔ €): start/end liegen unter line.start/line.end */
      scale2?: { start: number; end: number; step: number; labelEvery: number; unit?: string };
      /** ausgefüllte Punkte auf dem Strahl (Trefferzahlen 0…9, Startmarke); label steht darüber */
      dots?: { value: number; label?: string; color?: DrawColor }[];
      /**
       * Bereiche als dicke Strecke auf dem Strahl (Intervall, Ereignis „mehr als 4“): Enden geschlossen (voller Punkt) oder
       * offen (Kreis); level > 0 stapelt mehrere Bereiche übereinander; label an der Mitte
       */
      ranges?: { from: number; to: number; openFrom?: boolean; openTo?: boolean; label?: string; color?: DrawColor; level?: number }[];
      /** zusätzliche Reihen unter dem Strahl (Takte, z. B. Rundenzeiten): Punkte an den Werten, label links über der Reihe */
      rows?: { label?: string; values: number[]; color?: DrawColor }[];
    }
  /**
   * Karte mit Strecke von from nach to (lengthCm = gemessene Länge auf der Karte).
   * scene = Landschaft (stadt: Straßennetz, see: See mit Ufer, kueste: Meer im Norden, berg: Hügel mit Höhenlinien,
   * land: Felder/Fluss; Standard land). fromAt/toAt = wo der Ort liegt: ufer (am Ufer von See/Meer), hafen (Ufer mit Steg),
   * insel (im See), gipfel (Höhenlinien drumherum), fluss (Fluss fließt hindurch), bahn (an der Bahnlinie),
   * strasse (an der Straße), see (am Ufer eines kleinen Sees), flughafen (Landebahn).
   */
  | { t: "map"; scaleLabel: string; lengthCm: number; from: string; to: string; scene?: MapScene; fromAt?: MapSpot; toAt?: MapSpot }
  /**
   * Geometrie-Zeichnung; width/height in Kästchen.
   * tool: "geodreieck" = einblendbares Geodreieck zum Messen (verschieben/drehen; die Antwort kommt in eine Zahlenlücke).
   * angle: AngleGap = das Kind dreht einen Schenkel um den Scheitel (Winkel zeichnen).
   */
  | {
      t: "figure"; width: number; height: number; grid?: boolean; items: FigureItem[]; tool?: "geodreieck"; angle?: AngleGap;
      /** Fingerabdruck (taskKey): die frühere Darstellung dieser Zeichnung, unsichtbar – nur in taskKey verwendet (wie MathContent.keyAs) */
      keyAs?: Content[];
      /** Kreise zeichnen (Zirkel): je CircleGap ein Kreis */
      compass?: CircleGap[];
      /** Punkte setzen – rasten auf Gitterpunkte (bei grid), gegebene Punkte/Ecken und Schnittpunkte (gezeichnete Kreise, Strecken) */
      place?: GridPointGap[];
    }
  /** Kästchenpapier: gefärbte Kästchen, Figuren auf Gitterpunkten; shade = Kind färbt Kästchen */
  | {
      t: "grid";
      cols: number;
      rows: number;
      /** vorgegeben gefärbte Kästchen (linke obere Ecke [x, y]) */
      filled?: Pt[];
      /** Umrisse auf Gitterpunkten */
      polygons?: { points: Pt[]; label?: string }[];
      /** Legende unter dem Gitter, z. B. „1 Kästchen = 1 cm²“ */
      caption?: string;
      shade?: ShadeGap;
      /** Linien auf dem Gitter (Gitterpunkt-Koordinaten), z. B. Spiegelachse: { from, to, extend: "line", dashed: true } */
      lines?: { from: Pt; to: Pt; label?: string; dashed?: boolean; extend?: "line"; color?: DrawColor }[];
      /** feste Punkte (Kreuz + Name); center = Drehzentrum (Kreis mit Punkt) */
      points?: { at: Pt; label?: string; center?: boolean }[];
      /** Punkte, die das Kind auf Gitterpunkte setzt (y nach UNTEN wie beim Gitter); nicht zusammen mit shade */
      place?: GridPointGap[];
      /** gesetzte Punkte der Reihe nach verbinden (Bildfigur): "open" = Linienzug, "closed" = Vieleck */
      connect?: "open" | "closed";
      /** Rastung für place: 1 = Gitterpunkte (Standard), 0.5 = auch Kästchenmitten und Kantenmitten */
      snap?: 1 | 0.5;
    }
  /**
   * Koordinatensystem mit Punkten/Figuren/Graphen; place = Punkte, die das Kind setzt (rasten auf das Achsenraster).
   * Standard: 1. Quadrant 0…xMax, 0…yMax in Einerschritten. xMin/yMin < 0 → vier Quadranten.
   * xStep/yStep = Wert je Kästchen (z. B. 0.5 oder 10); xLabelEvery/yLabelEvery = Beschriftung alle … (Wert).
   * Alle Koordinaten (points, polygons, lines, place) in Achsenwerten.
   */
  | {
      t: "coord";
      xMax: number;
      yMax: number;
      xMin?: number;
      yMin?: number;
      xStep?: number;
      yStep?: number;
      xLabelEvery?: number;
      yLabelEvery?: number;
      /** Achsenbeschriftung, z. B. "Zeit in h" (Standard "x"/"y") */
      xLabel?: string;
      yLabel?: string;
      /** place = Lage des Namens zum Punkt (Standard "ne", oben rechts), z. B. wenn dort ein Graph verläuft */
      points?: { at: Pt; label: string; place?: "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw" }[];
      /**
       * Vielecke (Anzeige). Ohne weitere Angaben leicht grün gefüllt mit grünem Rand. fill: false = nicht gefüllt, true = grün,
       * sonst Farbe der Füllung; hatch = Schraffur (true = Tinte, sonst Farbe), z. B. Ober-/Untersummen-Rechtecke; color = Randfarbe.
       */
      polygons?: { points: Pt[]; label?: string; fill?: boolean | DrawColor; hatch?: boolean | "ink" | DrawColor; color?: DrawColor }[];
      /**
       * Flächen zwischen dem Graphen fn und der x-Achse (oder zwischen fn und g) von from bis to (Integralrechnung, Klasse 12/13):
       * abgetastet, gefüllt und schraffiert. sign "auto" (Standard): oberhalb der Bezugslinie (x-Achse bzw. g) grün mit „/“-Schraffur,
       * unterhalb Koralle mit „\“-Schraffur (auch ohne Farbe unterscheidbar); "pos"/"neg" erzwingt eine Farbe. label steht in der
       * Fläche. Die Funktion selbst zusätzlich als graphs-Eintrag zeichnen. Vorschrift wie bei graphs; Fenster beachten.
       */
      areas?: { fn: string; g?: string; from: number; to: number; sign?: "auto" | "pos" | "neg"; label?: string; /** feste Farbe (und Schraffur) statt Vorzeichen-Farbe; "muted" = grau, mehrere Flächen übereinander ergeben dunklere Bänder */ color?: DrawColor; /** nur Tönung, keine Schraffur */ plain?: boolean }[];
      /** Linienzüge/Graphen (nur Anzeige): Strecken zwischen den Punkten; dots = Punkte markieren */
      lines?: { points: Pt[]; label?: string; dashed?: boolean; color?: DrawColor; dots?: boolean; /** Pfeilspitze am letzten Punkt (Vektor, Pfeil) */ arrow?: boolean }[];
      place?: GridPointGap[];
      /** gesetzte Punkte der Reihe nach verbinden: "open" = Linienzug, "closed" = Vieleck */
      connect?: "open" | "closed";
      /** Kreise (Anzeige), Radius in x-Einheiten */
      circles?: { center: Pt; r: number; dashed?: boolean; color?: DrawColor; label?: string }[];
      /** Kreise zeichnen (Zirkel) */
      compass?: CircleGap[];
      /**
       * Funktionsgraphen (Anzeige) aus einer Vorschrift in x, z. B. "0.5*(x-2)^2-3", "2*1.5^x", "sin(x)", "1/x"
       * (+ − * / ^, Klammern, implizites Mal, sin cos tan sqrt abs exp ln lg, pi, e). Abgetastet und am Fenster abgeschnitten.
       * domain = nur auf diesem Intervall; label am rechten Ende (z. B. "f").
       */
      graphs?: { fn: string; label?: string; color?: DrawColor; dashed?: boolean; domain?: [number, number] }[];
      /** waagerechte bzw. senkrechte Linien über das ganze Fenster (Asymptoten, y = c), Standard gestrichelt */
      hlines?: { y: number; label?: string; color?: DrawColor; solid?: boolean }[];
      vlines?: { x: number; label?: string; color?: DrawColor; solid?: boolean; /** Linie endet bei dieser Höhe (y) statt am oberen Fensterrand, z. B. am Graphen */ top?: number }[];
      /** unbeschriftete Punkte (Punktwolke/Streudiagramm, Folgenglieder) */
      dots?: Pt[];
      /** offene Kreise (nicht angenommener Randpunkt, z. B. an Sprungstellen), feste Größe in Pixeln wie dots */
      holes?: Pt[];
      /** x-Achse in Vielfachen von π/xPi beschriften (xStep, xMin, xMax als Zahlen, z. B. Math.PI / 2) */
      xPi?: number;
      /** Steigungsdreiecke: von at waagerecht um dx, dann senkrecht um dy; Beschriftung Text oder Zahlenlücke */
      slopes?: { at: Pt; dx: number; dy: number; dxLabel?: string | NumberGap; dyLabel?: string | NumberGap; color?: DrawColor }[];
      /**
       * Winkelbögen (Anzeige, wie figure „angle“): Scheitel at, Schenkel Richtung a und b (Achsenwerte, Punkte auf den Schenkeln);
       * Standard der Winkel ≤ 180°, reflex = der andere. label z. B. "α" (kursiv) – keine Gradzahl, wenn sie gesucht ist.
       * r = Bogenradius in Kästchen (Standard 1,2). Gezeichnet wird in Bildschirm-Richtungen: bei verschiedenen Einheiten auf
       * den Achsen (xStep ≠ yStep oder gestreckt) sieht der Winkel anders aus als gerechnet – für Winkelaufgaben gleiche Einheiten.
       * Nur Darstellung: zählt nicht zum Fingerabdruck (taskKey).
       */
      angles?: { at: Pt; a: Pt; b: Pt; label?: string; reflex?: boolean; r?: number; color?: DrawColor }[];
      /** rechte Winkel (Anzeige): Viertelkreis mit Punkt am Scheitel at zwischen den Richtungen zu a und b; zählt nicht zum Fingerabdruck */
      rights?: { at: Pt; a: Pt; b: Pt; color?: DrawColor }[];
      /** Zahlenlücken an einer Stelle im Koordinatensystem (Achsenwerte), z. B. am Schnittpunkt; before = Text davor */
      labelGaps?: { at: Pt; gap: NumberGap; before?: string }[];
      /** Graphen zeichnen durch Ziehen von Anfassern (Gerade, Parabel, Exponential-, Sinuskurve) – nicht zusammen mit place/compass */
      draw?: CurveGap[];
      /** Parameter-Regler ohne Zahlanzeige: Vorher-Graph grau, eingestellter Graph grün */
      sliders?: SliderGap[];
      /** Gitterlinien (Standard an); false = nur Achsen, z. B. Glockenkurve, Skizzen (siehe bellCoord in src/content/bell.ts) */
      grid?: boolean;
      /** Zahlen an der y-Achse (Standard an); false = nur Striche */
      yNumbers?: boolean;
      /** y-Achse mit Pfeil, Strichen und Namen (Standard an); false = nur x-Achse (Dichte ohne y-Achse) */
      yAxis?: boolean;
      /** eigene Beschriftung der x-Achse statt der Zahlen im Raster: Strich und Text nur an diesen Stellen (z. B. μ, 995, μ + σ) */
      xTicks?: { at: number; label: string }[];
    }
  /** Räumliches Koordinatensystem im Schrägbild (Anzeige, Kapitel Vektoren/Geraden/Ebenen) – siehe Coord3Content */
  | Coord3Content
  /** Sachskizze (Anzeige): schematisches Bild zu einer Sachaufgabe, Gefäß-Querschnitt – siehe SketchContent */
  | SketchContent
  /** Körper im Raum (Würfel, Quader, Prisma, Pyramide, Zylinder, Kegel, Kugel, Netze …), drehbar in 3D – siehe Solid3Content */
  | Solid3Content
  /**
   * Schriftliches Rechnen (Stellenschreibweise): Zeilen von oben nach unten, alle gleich viele Spalten
   * (rechtsbündig mit null auffüllen). op = Rechenzeichen links; carry = kleine Übertragszeile; rules = Strich unter Zeile i.
   * strike = Spalten dieser Zeile, deren Ziffer durchgestrichen ist (Entbündeln; nur Anzeige, zählt nicht zum Schlüssel).
   * entry = Eingabereihenfolge der Lücken als [Zeile, Spalte] (vom Schema berechnet; fehlt = wie bisher, columnGapOrder).
   * verfahren = Kombination der Rechenverfahren dieser Fassung, z. B. "sub=ae" (nur Anzeige/Protokoll, src/content/methods.ts).
   * build = Aufbau-Gitter („Karoblatt“, PLAN-SCHRIFTLICH-DYNAMISCH): Das Kind notiert wie im Heft. Notizfelder (free, ggf. mit sample)
   * stehen in jeder Spalte blass bereit und sind nie ein Fehler; geprüft wird das Ergebnis. Nach einer Ziffer in einem Notizfeld
   * springt der Ziffernblock zum nächsten geprüften Feld (entry).
   * follow = Folgefehler fair behandeln (check.ts): "add" – passt eine spätere Ergebnisziffer zu einem früheren Fehler des Kindes
   * (mit seinem Übertrag gerechnet), ist sie nur eine Anmerkung („Folgefehler“) und kostet keinen Versuch.
   * "sub" – ebenso für die Subtraktion (Ergänzen: mit dem Übertrag des Kindes; Entbündeln: Ziffer nicht verringert, weil weiter rechts nicht entbündelt wurde).
   * build/follow nur in Knoten mit keyAs (keyLike) oder wenn der Knoten schon vorher so aussah – beide zählen nicht zum Aussehen der alten Aufgabe.
   * Zeilenfelder im Aufbau-Gitter: note = Art der Notizzeile ("carry" Übertrag, "less" verringerte Ziffer, "ten" Stempel „10“);
   * strikeBy = Zeile der Notizfelder „verringert“: Ist das Notizfeld über einer Ziffer dieser Zeile gefüllt, wird die Ziffer durchgestrichen
   * (aus der Eingabe abgeleitet); stampBy = Zeile der Stempel: Ein Tipp auf eine Ziffer dieser Zeile schaltet den Stempel in derselben Spalte
   * (und springt zum Notizfeld „verringert“ der Nachbarspalte links).
   * "div" (Division, PLAN-SCHRIFTLICH-DYNAMISCH P3) – Aufbau-Gitter, das Zeile für Zeile wächst: Zeilen mit step = k gehören zur k-ten
   * Teilrechnung (Ergebnisziffer k); note "prod" = Produktzeile, "rest" = Zeile mit Rest und heruntergeholter Ziffer. Sie erscheinen erst
   * durch die Eingabe (die Ansicht öffnet Zeile k, sobald mehr als k Ergebnisfelder in der Kopfzeile beschrieben sind oder die Zeile davor
   * begonnen ist; „＋ nächste Zeile“ als Sicherheitsnetz). Folgefehler: passt ein späteres Feld zum Fehler davor (Ziffer · Divisor, Rest = Zahl
   * − Produkt, nächste Ziffer aus dem Rest des Kindes), ist es nur eine Anmerkung; eine zu kleine Ziffer (Rest ≥ Divisor) bleibt ein Fehler.
   * Kopfzeile: quotient = Zellen [von, bis) der Ergebnisfelder; grow = Zellbereiche, in denen die Felder eins nach dem anderen erscheinen
   * (das nächste, sobald das davor beschrieben ist; hinten stehen Reservefelder mit blank, damit die Stellenzahl nichts verrät).
   * Dezimalzahlen (P5): Das Komma hat überall ein eigenes Kästchen in einer Komma-Spalte („,“ im Dividenden und im Ergebnis, nie „7,“ in einer
   * Ziffernzelle); in den Zeilen darunter bleibt die Spalte frei, Zahlen laufen über sie hinweg. Endnullen hängt das Kind in freie Felder hinter
   * dem Dividenden (Muster nur dort, wo die Rechnung sie braucht); das Ergebnis mit Komma steht in einem eigenen Feld oder (Stufe 1) im Kopf.
   * "mul" (Multiplikation, PLAN-SCHRIFTLICH-DYNAMISCH P4) – Standardverfahren zum Selbermachen: Kopfzeile „a · b“, bei einstelligem Faktor
   * eine Merkzahl-Zeile (carry, Notizen) und die Ergebniszeile; bei mehrstelligem zweiten Faktor je Ziffer q von b zwei Zeilen mit step = q:
   * Merkzahlen (carry, note "merk") und das Teilprodukt (note "teil", endet unter der Ziffer q von b – die Einrückung steht fest und wird
   * nicht geprüft), dann Übertragszeile (note "carry"), Strich, Ergebnis. Die Zeilen mit step erscheinen erst durch die Eingabe (Ansicht:
   * die nächste Zeile, sobald die davor begonnen ist, Antippen der Ziffer von b oder „＋ nächste Zeile“). Stufe 1: Teilprodukte geprüft,
   * sonst Notizen mit Musterwert; Pflicht ist das Ergebnis. Folgefehler wie bei "add".
   */
  | { t: "column"; rows: { op?: string; cells: (string | NumberGap | null)[]; carry?: boolean; strike?: number[]; note?: "carry" | "less" | "ten" | "prod" | "rest" | "merk" | "teil"; strikeBy?: number; stampBy?: number; step?: number; quotient?: [number, number]; grow?: [number, number][] }[]; rules: number[]; entry?: [number, number][]; verfahren?: string; build?: true; follow?: "add" | "sub" | "div" | "mul" }
  /** Gittermethode der Multiplikation (Verfahrenswahl mul=gitter) – siehe LatticeContent */
  | LatticeContent
  /**
   * Kreisdiagramm: Teile mit Namen und Werten (beliebige Einheit, Anteil = Wert/Summe).
   * showValues = Werte an die Teile schreiben (nur wenn die Aufgabe sie vorgibt). draw = PieGap (Kind stellt ein; values ignoriert).
   */
  | { t: "pie"; title?: string; labels: string[]; values?: number[]; colors?: PartColor[]; showValues?: boolean; draw?: PieGap; /** gestrichelte Hilfslinien: Einteilung in n gleiche Teile */ guides?: number }
  /** Streifendiagramm/Prozentstreifen; scale = Prozentskala 0–100 % darunter; draw = StripGap */
  | { t: "strip"; title?: string; labels: string[]; values?: number[]; colors?: PartColor[]; showValues?: boolean; scale?: boolean; /** Ende der Prozentskala (Standard 100), z. B. 110 bei einer Erhöhung um 10 %: der Streifen reicht von 0 bis scaleMax % (nur Anzeige) */ scaleMax?: number; draw?: StripGap }
  /**
   * Anteilmodell (Anzeige, ohne Lücken): Ganze als Balken, Strecke, Kreis oder Rechteck, in Teile geteilt und gefärbt;
   * mehrere Ganze (wholes) stehen untereinander (Balken/Strecke) bzw. nebeneinander (Kreis/Rechteck).
   * recipients = Teilen-Situation: Pfeile vom Ganzen zu Personen (nicht bei line; Balken dann schmaler). Alle Beschriftungen sind einzeln weglassbar.
   */
  | { t: "share"; shape: ShareShape; title?: string; wholes: ShareWhole[]; recipients?: string[]; /** Balken/Strecken maßstäblich zueinander (total), sonst gleich lang */ common?: boolean }
  /** Uhr (Anzeige): h 0–23, m 0–59 */
  | { t: "clock"; h: number; m: number; label?: string }
  /** Glücksrad (Anzeige): gleich große Felder, außer weight ist gesetzt; pointer = Zeiger oben */
  | { t: "wheel"; sectors: { color: PartColor; label?: string; weight?: number }[]; pointer?: boolean; /** Mittelpunktswinkel in jedes Feld schreiben (Standard aus: sonst ist p ablesbar) */ showAngles?: boolean }
  /**
   * Abbildung (Anzeige, ohne Lücken), z. B. zu einer Sachaufgabe aus der Aufgaben-Werkstatt. src: Bild aus der Werkstatt
   * ("/api/workshop/images/<id>") oder ein Rasterbild der App ("/bilder/<id>.webp", "/stationen/<id>.webp", "/situationen/<id>.webp", "/geraete/<id>.webp" aus public/) oder ein Gerät aus dem Katalog (src "geraet:<kennung>", z. B. "geraet:ventilator": Rasterbild, sonst die Zeichnung aus ui/content/geraete.ts) – keine fremden Adressen. alt: Beschreibung für Vorlesen/Ausfall; caption: Bildunterschrift.
   */
  | { t: "image"; src: string; alt: string; caption?: string; /** größte Breite in px (Standard 360) */ width?: number;
    /** Ausrichtung (Standard links) */ align?: "left" | "center" | "right"; /** Rahmen und weißer Grund (Standard an; bei freigestellten Bildern aus) */ frame?: boolean;
    /** kleines Bild NEBEN dem nächsten Text (ist keiner da, neben dem vorigen): rechts, 96 bis 140 px breit (width, Standard 120), Text fließt daneben. Nur Darstellung, zählt nicht zum Fingerabdruck. */ side?: boolean }
  /** Einheitskreis (siehe UnitCircleContent) */
  | UnitCircleContent
  /** Bildreihe: mehrere kleine Darstellungen nebeneinander mit Namen (siehe FigRowContent) */
  | FigRowContent
  /** Gegenstandsbild (Illustration eines Alltagsgegenstands, siehe ObjectContent) */
  | ObjectContent
  /** Lösungsmenge „L = { ☐ ; ☐ }“ (siehe SolutionSet) */
  | SolutionSet
  /** Umformungskette: lineare Gleichung Zeile für Zeile umformen (siehe EqChain) */
  | EqChain
  /** Rechenkette: Vorwärts-Kette mit Pfeilen, darunter die Rückwärts-Kette mit Umkehrungen und Werten (siehe OpChain) */
  | OpChain
  /** Energieflussdiagramm: Kette aus Energiearten (Pfeile) und Wandlern/Speichern (Kästchen), siehe FlowContent */
  | FlowContent
  /** Baumdiagramm (siehe TreeContent) */
  | TreeContent
  /** Vierfeldertafel bzw. Mehrfeldertafel (siehe FourfoldContent) */
  | FourfoldContent
  /** Konstruktion mit Zirkel und Lineal als Bild(folge) (siehe ConstrContent) */
  | ConstrContent
  /** Histogramm (Klasse 11, siehe HistContent) */
  | HistContent
  /** Boxplot(s) an gemeinsamer Zahlengerade (Klasse 11, siehe BoxplotContent) */
  | BoxplotContent
  /** Zufallsgeräte: Urnen, Würfel, Münzen, Karten, Ergebnisraster, Plätze (siehe ChanceContent) */
  | ChanceContent
  /** Säulendiagramm einer diskreten Verteilung, z. B. Binomialverteilung (siehe DistContent) */
  | DistContent
  /** Pfeildiagramm zweier Mengen (siehe ArrowDiagContent) */
  | ArrowDiagContent
  /** Energiekonten als Säulen, zum Ablesen oder Zeichnen (Physik, siehe KontenContent) */
  | KontenContent
  /** Kästchenstreifen zum Färben, z. B. Glühlampe gegen LED (Physik, siehe KaestchenContent) */
  | KaestchenContent
  /** Simulation einer Bewegungsszene mit Stellen und Zollstock (Physik, siehe BewegungContent) */
  | BewegungContent
  /** Freitext „Nenne ein Gerät“ mit Liste, KI-Urteil und Auswahl-Rückfall (Physik, siehe FreitextContent) */
  | FreitextContent
  /** KI-Freitext mit ganzem Satz (Physik, siehe KisatzContent) */
  | KisatzContent
  /** Energiekette bauen: Geräte-Karten auf Plätze legen, Pfeile beschriften (Physik, siehe KettenbauContent) */
  | KettenbauContent
  /** Größe mit Einheit eingeben (Physik, siehe GroesseContent) */
  | GroesseContent
  /** Formel umstellen (Physik, siehe UmstellenContent) */
  | UmstellenContent
  /** Messgerät zum Ablesen: Zeigerinstrument, Thermometer, Messzylinder, Kraftmesser, Lineal, Messschieber, Oszilloskop (Physik, siehe SkalaContent) */
  | SkalaContent
  /** Simulation der Oberstufe (3D, Regler, Messtabelle; Physik, siehe SimContent) */
  | SimContent
  /** Kräfte als Pfeile zeichnen, addieren, zerlegen, Paare kennzeichnen (Physik, siehe KraftpfeileContent) */
  | KraftpfeileContent
  /** Zeigerdarstellung: Zeiger drehen, Zeigerkette, resultierender Zeiger (Physik, siehe ZeigerContent) */
  | ZeigerContent
  /** Feldlinienbilder: Bild wählen, Richtung ergänzen, Kompassnadeln drehen (Physik, siehe FeldlinienContent) */
  | FeldlinienContent
  /** Dreifinger-Regel: drei Richtungen aus sechs Raumrichtungen (Physik, siehe DreifingerContent) */
  | DreifingerContent
  /** Magnete: Stabmagnete drehen, Pole beschriften, Anziehung oder Abstoßung wählen (Physik Klasse 5, siehe MagneteContent) */
  | MagneteContent
  /** Schatten: Szene mit Lampe, Gegenstand und Schirm; Schatten markieren oder Lampe verschieben (Physik Klasse 5, siehe SchattenContent) */
  | SchattenContent
  /** Mondphasen: Draufsicht mit Sonne, Erde und Mond auf der Bahn, dazu die Ansicht von der Erde; Mond stellen (Physik Klasse 5, siehe MondContent) */
  | MondContent
  /** Stromkreis im Elektronenmodell: Batterie, Schalter, Lampe, Elektronen als Punkte, die sich alle gleichzeitig bewegen, dazu der Energiestrom; Richtungspfeile setzen (Physik Klasse 7, siehe ElektronenkreisContent) */
  | ElektronenkreisContent
  /** Geladene Körper: Reiben mit wandernden Elektronen, Anziehung und Abstoßung wählen, Ladungszeichen aus Beobachtungen setzen (Physik Klasse 7, siehe LadungContent) */
  | LadungContent
  /** Optikbank: Gegenstand, Sammellinse bzw. Lochblende und Schirm; verschieben, Bild live sehen, bis eine Bildeigenschaft eintritt (Physik Klasse 5, siehe OptikbankContent) */
  | OptikbankContent
  /** Elektromagnet: Spule mit Eisenkern, Batterien und Schalter, Büroklammern werden angezogen; einstellen, ablesen oder Versuch (Physik Klasse 5, siehe ElektromagnetContent) */
  | ElektromagnetContent
  /** Lampenrätsel: Lampen auf einem Brett mit verdeckten Leitungen herausdrehen, oder den Schaltplan dazu zeigen (Physik Klasse 5, siehe LampenContent) */
  | LampenContent
  /** Strombilder: Leitfähigkeitstester, Modell des Stromkreises, Schalter und Taster, Schmelzsicherung, Quellen und Typenschild (Physik Klasse 5, siehe StromBildContent) */
  | StromBildContent
  /** Energieflussbild mit Bandbreiten (Sankey): ein Eingang, Bänder nach rechts, Breite gibt den Anteil; Band antippen oder fehlenden Wert ergänzen (Physik Klasse 7, siehe SankeyContent) */
  | SankeyContent
  /** Typenschild eines Geräts mit Leistungsangabe, rein anschaulich (Physik Klasse 7, siehe TypenschildContent) */
  | TypenschildContent
  /** Optik-Bilder: Auge, Fotoapparat, Lochkamera-Bau und Prisma als Zeichnung, teils mit Regler (Physik Klasse 5, siehe OptikbildContent) */
  | OptikbildContent
  /** Magnet-Szenen ohne Lücke (Physik Klasse 5): Abstandsversuch mit Regler, Kompassrose, Karte, gestörter Kompass, Nagel streichen (siehe MagnetszeneContent) */
  | MagnetszeneContent
  /** Schaltplan: Schaltungen bauen, lesen und mit Werten rechnen (Physik, siehe SchaltplanContent) */
  | SchaltplanContent
  /** Strahlengang: Lichtwege zeichnen (Physik, siehe StrahlengangContent) */
  | StrahlengangContent
  /** Waage (Anzeige): Päckchen mit boxLabel (Standard "x") und Gewichte; tilt Standard "level" */
  | { t: "balance"; left: BalancePan; right: BalancePan; boxLabel?: string; tilt?: "left" | "right" | "level" }
  /**
   * Kreuzzahlrätsel: Kästchen-Gitter, je Kästchen ein Zeichen. null = schwarzes Feld, string = vorgegeben,
   * NumberGap = Ziffer (answer 0–9), SelectGap = Vorzeichen/Komma (Antippen wechselt die Optionen, z. B. ["+", "−"]).
   * numbers = kleine Nummern der Einträge; across/down = Hinweise („1: 3 · (−4)“).
   */
  | { t: "crossnumber"; cells: (string | NumberGap | SelectGap | null)[][]; numbers?: { at: [number, number]; n: number }[]; across?: string[]; down?: string[] }
  /** Auswahl als große Knöpfe (einfach oder mehrfach) */
  | {
      t: "choice"; options: string[]; answer: number[]; multiple?: boolean;
      /**
       * Auswahl ohne Wertung (Einfachauswahl): Jede Wahl ist richtig, nichts zählt als Fehler (Vorhersage, Vermutung, „Was siehst du?“);
       * nur „nichts gewählt“ bleibt leer. answer ist die Wahl, die „Lösung zeigen“ einträgt (passt zur Aufgabe, verrät keinen späteren Schritt).
       * Bedingte Schritte (showIf) lesen die Wahl wie bei jeder Auswahl.
       */
      free?: boolean;
      /**
       * Grafik-Kärtchen: je Option eine kleine Darstellung (Koordinatensystem mit Graph, Figur, Körper, Netz – ohne Lücken);
       * options bleiben die Namen (kurz, z. B. "A", "B" – sie stehen klein unter der Grafik und in der Rückmeldung).
       */
      cards?: Content[];
      /**
       * gezielte Rückmeldung, wenn diese falsche Option gewählt wurde (bei multiple: wenn sie mitgewählt wurde).
       * Bei multiple darf option auch eine RICHTIGE Option sein: dann gilt die Meldung, wenn sie vergessen wurde.
       */
      mistakes?: ({ option: number; message: string; } & MistakeDetail)[];
      /**
       * Nur Mehrfachauswahl: Optionen, die gewählt oder nicht gewählt werden dürfen (beides ist richtig), z. B. Schallenergie bei einem Gerät,
       * bei dem man sie nicht eindeutig hört. Nie in answer und nie an einem mistakes-Eintrag.
       */
      egal?: number[];
    }
  /** Kärtchen in Reihenfolge bringen; answer = Indizes von items in Zielreihenfolge */
  | {
      t: "sort"; items: string[]; answer: number[]; direction: string;
      /** Grafik-Kärtchen: je Kärtchen eine Darstellung (z. B. Konstruktionsschritt, constrCards); items bleiben die kurzen Namen unter dem Bild */
      cards?: Content[];
      /** gleichrangige Kärtchen (Indizes in items), deren Reihenfolge untereinander egal ist, z. B. [[2, 3]]; müssen in answer nebeneinander liegen */
      groups?: number[][];
      /**
       * typische falsche Reihenfolgen (vollständige Reihenfolge der Kärtchen-Indizes, wie das Kind sie legt), z. B. genau
       * umgekehrt sortiert oder nach Ziffernanzahl statt nach Wert. Gleichrangige Gruppen werden dabei berücksichtigt.
       */
      mistakes?: ({ order: number[]; message: string; } & MistakeDetail)[];
      /** Rückmeldung nach dem ersten falschen Platz, wenn keine der typischen Reihenfolgen passt: placeHints[i] gilt, wenn Platz i (0-basiert) der erste falsche ist */
      placeHints?: string[];
    }
  /** Zuordnen: zu jedem linken Element das passende rechte; answer[i] = Index in right */
  | {
      t: "match"; left: string[]; right: string[]; answer: number[];
      /** Grafik-Kärtchen für die rechte Seite (je right-Eintrag eine Darstellung ohne Lücken; right = kurze Namen) */
      rightCards?: Content[];
      /** gezielte Rückmeldung für eine typische falsche Paarung left[left] → right[right] */
      mistakes?: ({ left: number; right: number; message: string; } & MistakeDetail)[];
      /**
       * Mengendiagramm statt Zeilen: right = verschachtelte Bereiche, right[0] INNERSTER, right[last] äußerster Bereich
       * (z. B. ["ℕ", "ℤ", "ℚ", "ℝ"]); left = Kärtchen, die in je einen Bereich gezogen werden (mehrere Kärtchen je Bereich
       * möglich, auch leere Bereiche); answer[i] = Bereich von Kärtchen i (der KLEINSTE, in dem es liegt). Eingabe und Prüfung
       * wie beim Zuordnen (pairs[i] = Bereich des Kärtchens i); rightCards wird ignoriert.
       */
      layout?: "nested" | "bins";
      /*
       * layout "bins" = Sortierkörbe: right = 2 bis 4 gleichrangige Körbe nebeneinander (schmal untereinander), left = Kärtchen, die in je einen Korb
       * gezogen oder getippt werden; answer[i] = Korb von Kärtchen i. Eingabe und Prüfung wie beim Zuordnen; rightCards wird ignoriert.
       */
      /** nur nested: ausgeschriebene Namen der Bereiche für Vorlesehilfe und Textausgabe (z. B. "natürliche Zahlen ℕ"), je right-Eintrag */
      rightLabels?: string[];
    };

/**
 * Lösungsmengen-Feld: immer `fields` Eingaben (Standard 2 Zahlen bzw. 1 Zahlenpaar) – das verrät nicht, wie viele Lösungen
 * es gibt; dazu die Knöpfe „L = { }“ und (optional) „alle Zahlen“. Reihenfolge egal, doppelte Einträge sind ein Fehler.
 * answer: Zahlen, Zahlenpaare (pairs: true), [] = leere Menge, "all" = jede Zahl ist Lösung.
 */
export interface SolutionSet {
  t: "solset";
  answer: number[] | Pt[] | "all" | { m: number; b: number };
  pairs?: boolean;
  /**
   * nur bei pairs: „unendlich viele Lösungen“ öffnet „L = {(x | y) | y = ☐x + ☐}“; answer { m, b } = die Gerade.
   * Für die ganze Übung gleich setzen (die Zeile erscheint erst nach dem Knopf und verrät so nichts).
   */
  lineForm?: boolean;
  /**
   * Elemente als Wurzel „☐√☐“ bzw. Bruch „☐/☐“ (z. B. L = {−2√3; 2√3}, L = {−3/4; 3/4}): answer = [a, b] je Lösung
   * (a·√b bzw. a/b), Reihenfolge egal, verglichen nach dem Wert; nicht vereinfacht/gekürzt → Anmerkung.
   */
  elements?: "root" | "frac";
  fields?: number;
  /** Beschriftung vor der Klammer (Standard "L =") */
  lead?: string;
  decimal?: boolean;
  signed?: boolean;
  /** Rundungsvorgabe je Feld (wie NumberGap.round; answer dann ungerundet) */
  round?: number;
  tolerance?: number;
  /** Knopf „alle Zahlen“: Beschriftung (Standard "L = ℝ"); false = Knopf weglassen */
  allLabel?: string | false;
  /** Knopf „leere Menge“ weglassen */
  noEmpty?: boolean;
  /** typische falsche Lösungen → gezielter Hinweis am Feld */
  mistakes?: ({ value: number | Pt; message: string } & MistakeDetail)[];
  /**
   * Frei wählbare Lösungen: jedes Feld (bzw. Paar) muss diese Bedingung erfüllen, z. B. "3*x + 4*y = 28 and x >= 0"
   * (in x bzw. x und y, wie NumberGap.accept); alle verschieden, alle Felder ausfüllen. answer = Beispiel-Lösungen
   * (genau fields Stück). Die Knöpfe „L = { }“/„alle“ passen dann meist nicht: noEmpty/allLabel: false setzen.
   */
  accept?: string;
}

/**
 * Umformungskette (Klasse 7–9): Das Kind formt eine lineare Gleichung Zeile für Zeile um, bis „x = Zahl“ dasteht
 * (bzw. „Zahl = x“; ohne x: „0 = 5“ → L = { }, „0 = 0“ → L = ℚ). Es gibt keine feste Zahl von Zeilen. Rechenbefehle
 * „| − 3x“, „| : 2“, „| · (−1)“ und „Klammer auflösen/zusammenfassen“; ·0 und :0 sind gesperrt, eine Umformung, die nichts
 * vereinfacht, ist erlaubt (leiser Hinweis). Die letzte Zeile lässt sich zurücknehmen. Exakt gerechnet (Brüche, siehe eqchain.ts).
 * Eine Lücke im Sinn von collectGaps; Eingabe GapInput "eqchain". Richtig, sobald die Kette bei der Lösung ankommt.
 */
export interface EqChain {
  t: "eqchain";
  /** Startgleichung als Anzeige-Text: "3(x − 2) = x + 4", "x : 4 + 5 = 8", "1,5x − 2 = 4" (eine Variable, linear) */
  start: string;
  /**
   * Eingabe je Stufe: "choose" = Rechenzeichen und Zahl/Term mit Knöpfen wählen, die App schreibt die neue Zeile (Stufe 1) ·
   * "op" = Rechenbefehl tippen, die App schreibt die Zeile (Stufe 2) · "line" = Befehl UND neue Zeile tippen, die App prüft
   * die Zeile (Stufe 3)
   */
  input: "choose" | "op" | "line";
  /** Zahlen in den Zeilen als Dezimalzahl statt als Bruch (Standard: wenn start ein Komma enthält) */
  decimals?: boolean;
  /** Quotienten wie „x/42“, „(x + 2)/5“ als echter Bruch setzen (Verhältnisgleichungen); sonst bleibt „x/42“ ein Schrägstrich */
  frac?: boolean;
  /**
   * Fingerabdruck (taskKey): die frühere Darstellung dieses Schritts, unsichtbar – so bleibt der Schlüssel gleich, wenn ein
   * Schritt „x = ☐“ auf die Kette umgestellt wird (Übungsstatistik). Nur in taskKey verwendet.
   */
  keyAs?: Content[];
}

/** Rechenzeichen einer Rechenkette */
export type ChainSign = "+" | "−" | "·" | ":";

/** Dreisatz-Tabelle mit frei gewählter Kette (table.chain, Prüfung checkDreisatz in dreisatz.ts) – Musterlösung */
export interface DreisatzChain {
  /** Werte links und rechts je Zeile (Musterlösung; vorgegebene Zellen werden daraus gelesen) */
  x: number[];
  y: number[];
  /** ops[i] = Schritt links von Zeile i nach i + 1 (rechts derselbe bzw. bei anti das Gegenteil mit derselben Zahl) */
  ops: { op: ":" | "·"; n: number }[];
  /** antiproportional: rechts das Gegenteil von links */
  anti?: boolean;
  /** Zeilen, die ganz leer bleiben dürfen (direkt rechnen) */
  free?: number[];
}

/**
 * Rechenkette (Klasse 7/8, „Gleichungen durch Rückwärtsrechnen lösen“): oben die Vorwärts-Kette aus der Gleichung
 * (Startwert → Pfeil „· 7“ → Kasten → Pfeil „+ 16“ → Endwert), darunter von rechts nach links die Rückwärts-Kette mit der
 * Umkehrung am Pfeil („− 16“, „: 7“ – EIN Feld) und den Werten. Jede Umkehrung steht unter ihrer Vorwärts-Rechnung, gestrichelte
 * Linien verbinden zusammengehörige Kästen. Handy: senkrecht (vorwärts links von oben nach unten, rückwärts rechts von unten nach oben).
 * KEINE eigene Eingabeart: Die Felder sind gewöhnliche Lücken (collectGaps: von rechts nach links, je Pfeil erst die Umkehrung,
 * dann der Wert) – Prüfung, Tastenfeld und Fehlerkarten laufen wie sonst; checkOpChain (opchain.ts) ergänzt gezielte Rückmeldungen
 * (Reihenfolge, nicht umgekehrt, Rechenfehler, Folgefehler).
 */
export interface OpChain {
  t: "opchain";
  /** Variable am Start der Vorwärts-Kette */
  v: string;
  /** Vorwärts-Rechnungen von links nach rechts (n darf negativ sein: „· (−3)“) */
  ops: { op: ChainSign; n: number }[];
  /** Musterwerte: values[0] = Lösung (Start), values[ops.length] = Endwert (rechts, vorgegeben) – nur für Rückmeldungen */
  values: number[];
  /**
   * Umkehrung am Rückwärts-Pfeil j (unter ops[j]): null = vorgegeben (leicht), SelectGap = aus Kärtchen wählen/ziehen (mittel,
   * Optionen z. B. „− 16“), TermGap mit cmd = selbst tippen (schwer)
   */
  back: (SelectGap | TermGap | null)[];
  /** Werte der Rückwärts-Kette: fields[j] unter dem Kasten j (j = 0: unter dem Start = Lösung); der Endwert steht fest da */
  fields: NumberGap[];
}

/** Energieart (Kennung); ausgeschriebene Namen, Symbole und Farben: src/content/physik/energie.ts */
export type EnergyForm = "bewegung" | "hoehe" | "spann" | "strahlung" | "thermisch" | "elektrisch" | "chemisch" | "schall" | "kern";

/**
 * Pfeil im Energieflussdiagramm: feste Energieart (Beschriftung über dem Pfeil) oder Auswahl-Lücke (SelectGap), deren
 * options die ausgeschriebenen Namen sind („elektrische Energie“, nie Kürzel) – angezeigt als Chips mit Symbol und Farbe.
 */
export type FlowArrow = EnergyForm | SelectGap;

/**
 * Mehrfachauswahl „Energie an die Umgebung“ eines Kästchens: eine choice-Lücke mit multiple: true; options = ausgeschriebene
 * Energiearten plus (genau einmal) „keine“; answer = Indizes der richtigen Optionen (bei keiner Energie nur „keine“).
 * Geprüft wird die genaue Menge. Gezielte Fehler: mistakes (option = Index der Option, die das Kind fälschlich mitgewählt
 * bzw. – bei einer richtigen Option – vergessen hat), wie bei choice.
 */
export type FlowEnvGap = Extract<Content, { t: "choice" }>;

/** Kästchen im Energieflussdiagramm: Energiewandler oder Energiespeicher */
export interface FlowBox {
  /** Name (fett) – oder Auswahl-Lücke (SelectGap): der Wandler ist gesucht, options = Namen („Glühlampe“) mit Bild, wo es eins gibt */
  name: string | SelectGap;
  /** zweite, kleinere Zeile: „(wird geladen)“, „(gibt ab)“, „(Speicher)“ */
  sub?: string;
  /**
   * Bild des Geräts (Kennung aus src/ui/content/geraete.ts, z. B. "lampe", "batterie"). Fehlt es, wird es aus dem Namen
   * gesucht; "" = kein Bild. Unbekannt = nur Text. Reine Darstellung (nicht im Fingerabdruck).
   */
  picture?: string;
  /** Speicher: Doppelrand wie in der Energiemaschine */
  storage?: boolean;
  /**
   * Energie an die Umgebung: gestrichelte Pfeile, die unter dem nächsten Hauptpfeil verlaufen und nach unten abknicken,
   * beschriftet unter dem waagerechten Stück (mehrere stehen gestaffelt untereinander). Feste Liste oder Mehrfachauswahl (FlowEnvGap).
   */
  env?: EnergyForm[] | FlowEnvGap;
}

/**
 * Energieflussdiagramm (Physik): abwechselnd Pfeil (Energieart) und Kästchen (Wandler/Speicher), von links nach rechts, beginnt
 * und endet mit einem Pfeil: chain[0], chain[2], … sind Pfeile, chain[1], chain[3], … Kästchen. Das letzte Glied darf eine Liste
 * von Pfeilen sein (mehrere Ausgänge, z. B. Kerze: thermische Energie + Strahlungsenergie).
 *
 * Lücken (alle gewöhnliche Lücken, Reihenfolge: von links nach rechts, je Kästchen erst Name, dann Umgebung; zuletzt wrong):
 * - Pfeil: SelectGap mit Energiearten als Namen (Chips mit Symbol und Farbe);
 * - Kästchen-Name: SelectGap mit Wandlernamen (Karten mit Bild);
 * - Umgebung: FlowEnvGap (Mehrfachauswahl, genaue Menge);
 * - wrong (Fehlersuche): das Kind tippt die falschen Glieder an (Menge, genau). Danach korrigiert es in einem folgenden Schritt
 *   mit den anderen Lückenarten.
 * Glieder-Kennungen (id): "i" = Glied i der Kette, "i.k" = k-ter Umgebungspfeil des Kästchens i bzw. k-ter Pfeil des letzten Glieds.
 *
 * Fingerabdruck: wie jede Aufgabe (taskKey); animate und picture sind reine Darstellung und zählen nicht.
 */
export interface FlowContent {
  t: "flow";
  chain: (FlowArrow | FlowBox | FlowArrow[])[];
  /**
   * Energiepakete wandern in der Farbe der Energieart entlang der Pfeile, an den gestrichelten Pfeilen zweigen welche ab.
   * "always" immer · "solved" sobald alle Lücken des Diagramms richtig sind bzw. die Lösung gezeigt wird (Standard, ohne Lücken: sofort)
   * · "never" nie. Mit prefers-reduced-motion stehen die Pakete still.
   */
  animate?: "always" | "solved" | "never";
  /** Fehlersuche: Kennungen der falschen Glieder (Menge); mistakes: gezielte Rückmeldung zu einem fälschlich angetippten (oder, bei einem falschen Glied, nicht angetippten) Glied */
  wrong?: { answer: string[]; mistakes?: ({ id: string; message: string } & MistakeDetail)[] };
}

/** eine Umformung der Kette: Befehl ("-3x", ":2", "·(-1)" bzw. "=" für Klammer auflösen/zusammenfassen) und – Stufe 3 – die getippte neue Zeile */
export interface ChainStep { op: string; line?: string }
/** kurze Rückmeldung am Feld der Kette: error = gesperrt/falsche Zeile, remark = erlaubt, aber ein Hinweis */
export interface ChainNote { tone: "error" | "remark"; text: string }

/** Ast eines Baumdiagramms: Ergebnis am Knoten, Wahrscheinlichkeit am Ast, Unteräste bzw. Pfadende */
export interface TreeBranch {
  /** Ergebnis am Knoten (Text, Zahl, Lücke), z. B. ["rot"] oder [gap] beim Anzahl-Baum */
  label: Inline[];
  /** Beschriftung am Ast (Wahrscheinlichkeit als Text „0,3“, Bruch, Lücke); fehlt = unbeschriftet */
  p?: Inline[];
  children?: TreeBranch[];
  /** am Pfadende (nur Blätter), z. B. Pfadwahrscheinlichkeit */
  end?: Inline[];
  /** verkürzter Baum: dieser Ast steht für „…“ (gestrichelt, ohne Knoten) */
  more?: boolean;
}

/**
 * Baumdiagramm (waagerecht, von links nach rechts), 1–3 Stufen. Lücken an Knoten, Ästen und Pfadenden.
 * pick = Pfade antippen (Mehrfachauswahl, Indizes der Blätter von oben); Prüfung wie choice.
 */
export interface TreeContent {
  t: "tree";
  /** Text am Start (Standard: kleiner Punkt) */
  root?: string;
  children: TreeBranch[];
  /** Spaltenkopf über den Pfadenden, z. B. "P(Pfad)" */
  endHead?: string;
  pick?: { answer: number[]; mistakes?: ({ option: number; message: string } & MistakeDetail)[] };
}

/**
 * Vierfeldertafel (2 × 2) bzw. Mehrfeldertafel: cells hat (rowHeads.length + 1) Zeilen × (colHeads.length + 1) Spalten,
 * die letzte Zeile/Spalte sind die Summen. Zellen wie im Fließtext (Zahl als Text, Bruch, Lücke).
 * Zeilen- und Spaltenköpfe lassen sich antippen und heben die Bezugsgruppe hervor (nur Anzeige).
 * total = Gesamtzahl (für relative Tafeln: erkennt „Anzahl statt Anteil“ und umgekehrt).
 */
export interface FourfoldContent {
  t: "fourfold";
  colHeads: string[];
  rowHeads: string[];
  /** Zeilen × Spalten, jede Zelle eine Inline-Liste (wie table.rows) */
  cells: Inline[][][];
  /** Kopf der Summenzeile/-spalte (Standard "Summe") */
  sumLabel?: string;
  /** Eckfeld oben links */
  corner?: string;
  total?: number;
}

export interface BarGap {
  gap: "bar";
  answer: number;
  /** typische falsche Säulenhöhen (z. B. eine Achseneinteilung falsch gelesen) */
  mistakes?: Mistake[];
  /** Rastung beim Ziehen (Standard: axisStep) */
  snap?: number;
}

export interface PointGap {
  gap: "point";
  answer: number;
  tolerance: number;
  /** Zahlenstrahl: Rastung des Punktes (Standard: line.step), z. B. step/2, wenn die Antwort zwischen zwei Strichen liegt; nicht Teil des Fingerabdrucks */
  snap?: number;
  /** typische falsche Lagen (gleiche Toleranz wie answer) */
  mistakes?: Mistake[];
}

/**
 * Kästchen färben: richtig, wenn genau `answer` Kästchen aus `cells` gefärbt sind (welche, ist egal).
 * Mit `exact`: richtig nur, wenn genau diese Kästchen gefärbt sind (answer = exact.length), z. B. Figur symmetrisch
 * ergänzen. Die Rückmeldung nennt nur Anzahlen („2 Kästchen sind falsch, 1 fehlt“), nicht welche.
 */
export interface ShadeGap {
  gap: "shade";
  answer: number;
  /** Kästchen, die gefärbt werden dürfen (z. B. alle Kästchen der Figur oder das ganze Gitter) */
  cells: Pt[];
  exact?: Pt[];
  /** typische falsche ANZAHLEN gefärbter Kästchen */
  mistakes?: ({ count: number; message: string; } & MistakeDetail)[];
}

/**
 * Punkt setzen: im Koordinatensystem (rastet auf das Achsenraster, Achsenwerte) oder auf Kästchenpapier
 * (t: "grid", Gitterpunkte, y nach unten). accept = weitere richtige Lagen.
 */
export interface GridPointGap {
  gap: "gridpoint";
  label: string;
  answer: Pt;
  accept?: Pt[];
  /** erlaubter Abstand zur Lösung (Einheiten der Darstellung), z. B. 0.2 bei konstruierten Schnittpunkten */
  tolerance?: number;
  /**
   * Richtig ist jeder Punkt auf der Geraden durch diese zwei Punkte (Abstand ≤ tolerance, Standard 0.1),
   * z. B. Schnittpunkte zweier gleich großer Kreise auf der Mittelsenkrechten. answer = Beispiel.
   */
  onLine?: [Pt, Pt];
  /**
   * Konstruktion mit Zirkel: der Punkt muss auf JEDEM der vom Kind gezeichneten Kreise liegen (Indizes in `compass` derselben
   * Zeichnung; Abstand zum Kreis ≤ tolerance, Standard 0,15). Ohne gezeichneten Kreis ist der Punkt nie richtig.
   */
  onCircles?: number[];
  /** verschieden von den Punkten dieser Lücken (Indizes in `place` derselben Zeichnung; Abstand > 0,3), z. B. P ≠ Q */
  distinctFrom?: number[];
  /** darf nicht in diesen (gegebenen) Punkten liegen (Abstand > 0,5), z. B. der Scheitel als „Schnittpunkt“ */
  awayFrom?: Pt[];
  /** muss auf dem Strahl von [0] durch [1] liegen (nicht hinter [0], dem Scheitel); Abstand von [0] > 0,5 */
  rayFrom?: [Pt, Pt];
  /** typische falsche Lagen (z. B. x und y vertauscht) */
  mistakes?: ({ at: Pt; message: string; } & MistakeDetail)[];
}

/**
 * Kreis zeichnen (Zirkel), in t:"figure" (Kästchen, y nach unten) oder t:"coord" (Achsenwerte):
 * Mittelpunkt antippen (rastet auf gegebene Punkte/Ecken bzw. Gitterpunkte), Radius aufziehen (Rastung 1 mm = 0,2 Kästchen
 * bzw. ein Fünftel des Achsenschritts, oder auf gegebene Punkte). Es wird kein Maß angezeigt.
 * r = Radius der Musterlösung; tolerance (Standard 0,2) oder rMin/rMax (beliebiger Radius im Bereich, z. B. Mittelsenkrechte).
 * sameRadiusAs = Index eines anderen Kreises in derselben Liste, dessen Radius gleich sein muss.
 */
export interface CircleGap {
  gap: "circle";
  center: Pt;
  r: number;
  tolerance?: number;
  rMin?: number;
  rMax?: number;
  /** unsichtbarer, weiterer erlaubter Radiusbereich (ersetzt rMin/rMax bei der Prüfung; zählt nicht zum Fingerabdruck) */
  okRange?: [number, number];
  /** Meldungen bei zu kleinem / zu großem Radius (nur mit okRange bzw. rMin/rMax; nicht im Fingerabdruck) */
  radiusLow?: string;
  radiusHigh?: string;
  sameRadiusAs?: number;
  /** erlaubter Abstand des Mittelpunkts (Standard 0 = genau) */
  centerTolerance?: number;
  /** Name für die Auswahl, z. B. "Kreis um A" */
  label?: string;
}

/**
 * Winkel zeichnen: Scheitel `at`, fester Schenkel Richtung `from` (Kästchen-Koordinaten der Figur, y nach unten).
 * Das Kind dreht den zweiten Schenkel (Rastung 1°); es wird KEIN Gradwert angezeigt – messen mit dem Geodreieck.
 * answer in Grad (0 < answer < 360), gemessen gegen den Uhrzeigersinn vom festen Schenkel aus.
 * either = auch im Uhrzeigersinn gezeichnet richtig. tolerance Standard 2°. length = Schenkellänge in Kästchen.
 */
export interface AngleGap {
  gap: "angle";
  at: Pt;
  from: Pt;
  answer: number;
  tolerance?: number;
  either?: boolean;
  /** wie either (auch im Uhrzeigersinn richtig), geht aber nicht in den Fingerabdruck der Aufgabe ein */
  bothSides?: boolean;
  /** Länge des gedrehten Schenkels in Kästchen (Standard: Abstand at–from) */
  length?: number;
  /** Länge des festen Schenkels in Kästchen (Standard: bis zum Punkt from) */
  fixedLength?: number;
  /** answer im Uhrzeigersinn gemessen; der Schenkel wird im Uhrzeigersinn gedreht */
  clockwise?: boolean;
  /** Name des Winkels am Bogen, z. B. "α" */
  label?: string;
}

/**
 * Kreis- oder Streifendiagramm zeichnen: Das Kind zieht die Grenzen zwischen den Teilen (keine Wertanzeige).
 * answer = Anteile je Teil in Grad (Kreis, Summe 360) bzw. Prozent (Streifen, Summe 100); snap = Rastung
 * (Standard 5), tolerance Standard 0. Vor dem ersten Ziehen sind alle Teile gleich groß.
 */
/**
 * Graph zeichnen durch Anfasser im Koordinatensystem (coord.draw). Das Kind setzt/zieht zwei Punkte, die Kurve folgt;
 * es werden keine Koordinaten, Parameter oder Gleichungen angezeigt. Anfasser rasten auf das Achsenraster (snap 0.5 =
 * halbe Schritte). Richtig, wenn die Kurve im Fenster höchstens `tolerance` (y-Einheiten, Standard fast 0) von der Lösung
 * abweicht; band = Ausgleichsgerade: nur an den Stellen band.at je höchstens band.tol.
 * - line: answer { m, b } (y = mx + b), Anfasser P, Q
 * - parabola: answer { a, d, e } (y = a(x − d)² + e), Anfasser S (Scheitel) und P
 * - exp: answer { a, b, c } (y = a·bˣ + c), Anfasser A (auf der y-Achse), B (bei x = 1), dazu die Asymptote y = c (ziehen)
 * - sin: answer { a, b, d, e } (y = a·sin(b(x − d)) + e), Anfasser H (Hochpunkt) und N (auf der Mittellinie)
 * - poly (Klasse 11, ganzrationale Funktionen): n Anfasser A, B, C, … (n = handles, Standard 4, 2–6), die Kurve ist das Polynom vom
 *   Grad n − 1 durch alle Punkte und erscheint, sobald alle gesetzt sind. answer = Zielfunktion { fn: "0.5*(x+2)*(x-1)*(x-3)" } oder
 *   { coef: [c₀, c₁, c₂, …] } (aufsteigend). Richtig, wenn das Polynom im Fenster höchstens `tolerance` abweicht: Liegen n Punkte auf der
 *   Zielfunktion (Grad ≤ n − 1), ist es genau diese. xs = feste x-Stellen je Anfasser (null = frei; der Anfasser läuft senkrecht, Stellen
 *   als gestrichelte Hilfslinien), points = Anfasser der Musterlösung (Rasterpunkte; sonst automatisch aus ganzzahligen Stellen).
 */
export type CurveGap = {
  gap: "curve";
  /** Name am Graphen, z. B. "f" */
  label?: string;
  tolerance?: number;
  snap?: 1 | 0.5;
  /** Rastung der Anfasser in y (Achsenwerte), z. B. 0.5 oder 0.1 – Standard: wie snap */
  snapY?: number;
  /**
   * Anpassung an Messpunkte (Regression von Hand): richtig, wenn die Abweichung der gezeichneten Kurve zu den Punkten
   * höchstens um maxWorse (Standard 0,05 · y-Spanne des Fensters) größer ist als die der besten Rasterlage.
   * measure: "rms" (Standard, Wurzel der mittleren quadratischen Abweichung) oder "abs" (mittlere absolute Abweichung).
   * Meldungen bei zu großer Abweichung wie bisher über answer (Scheitel/Form/Periode, band). Ohne fitTo wie bisher.
   */
  fitTo?: { points: Pt[]; maxWorse?: number; measure?: "rms" | "abs" };
} & (
  /** answer { x } = senkrechte Gerade x = k (keine Funktion, z. B. im LGS) */
  | {
      kind: "line"; answer: { m: number; b: number } | { x: number }; band?: { at: [number, number]; tol: number };
      /**
       * Tangente (Klasse 11): Berührpunkt at = (x₀ | y₀). Richtig, wenn die Gerade durch den Berührpunkt geht (tol) und die Steigung
       * höchstens slopeTol (Standard 0,15) von answer.m abweicht (Sekanten werden abgelehnt). Eigene Meldungen statt Ausgleichsgerade
       * (Vorzeichen, zu steil/zu flach, geht nicht durch P, kein `next`); band wird dann nicht benutzt.
       */
      tangent?: { at: Pt; tol?: number; slopeTol?: number };
      /**
       * Ursprungsgerade (proportionaler Zusammenhang): nur EIN Anfasser P, die Gerade geht immer durch (0 | 0) und P.
       * answer ist { m, b: 0 }. P auf der y-Achse oder im Ursprung ergibt keine Gerade (eigene Meldung).
       */
      throughOrigin?: boolean;
    }
  /**
   * zeros = Skizze (z. B. f′ zu einem Graphen von f): richtig ist jede Parabel mit der Öffnung von answer, die durch beide Stellen
   * (x | 0) geht; die Streckung ist frei (die Scheitelhöhe lässt sich aus dem Graphen von f nicht ablesen).
   */
  | { kind: "parabola"; answer: { a: number; d: number; e: number }; zeros?: [number, number] }
  /** bAt = x-Stelle des Anfassers B (Standard 1), z. B. 2 für 100 · 1,05ˣ */
  | { kind: "exp"; answer: { a: number; b: number; c: number }; bAt?: number }
  | { kind: "sin"; answer: { a: number; b: number; d: number; e: number } }
  | {
      kind: "poly"; answer: { fn: string } | { coef: number[] } | { pts: Pt[] }; handles?: number; xs?: (number | null)[]; points?: Pt[];
      /**
       * Streckenzug statt Polynom (Physik: Diagramme ineinander überführen): Die Anfasser (feste Stellen xs, höchstens 8) werden durch
       * Strecken verbunden; answer = { pts } mit der Höhe je Anfasser. "verbunden" = Anfasser k und k + 1 hängen zusammen (Geschwindigkeit
       * aus Beschleunigung), "abschnitte" = Anfasser 2k und 2k + 1 bilden einen eigenen Abschnitt mit Sprüngen dazwischen (Geschwindigkeit
       * aus Weg). Geprüft wird abschnittsweise; abschnitte = Name und eigene Rückmeldung je Abschnitt.
       */
      linear?: "verbunden" | "abschnitte";
      abschnitte?: { name: string; falsch?: string }[];
      /**
       * Graph einer Stammfunktion F skizzieren (Klasse 12/13): richtig ist jede um eine Konstante in y verschobene Kurve
       * (Differenz zu answer überall gleich, höchstens tolerance Streuung). answer = eine Stammfunktion, z. B. { fn: "x^3/3-x" }.
       * Soll die Lage doch festliegen, F(x₀) = y₀ als festen Anfasser vorgeben (xs, points) und upToShift weglassen.
       */
      upToShift?: boolean;
    }
);

/**
 * Parameter-Regler (coord.sliders): Vorschrift mit dem Parameter p, z. B. "p*x^2", "2*sin(x-p)", "3*p^x".
 * Der Regler zeigt KEINEN Wert; zu sehen ist nur die Wirkung (Graph beim Startwert grau gestrichelt, eingestellter
 * Graph grün). Richtig, wenn |Wert − answer| ≤ tolerance (Standard: halber Schritt). label = Name am Regler („a“).
 */
export interface SliderGap {
  gap: "slider";
  fn: string;
  min: number;
  max: number;
  step: number;
  start: number;
  answer: number;
  tolerance?: number;
  label?: string;
  /** Name am Graphen, z. B. "f" */
  graphLabel?: string;
  /** typische falsche Werte (z. B. Vorzeichen der Verschiebung) → gezielter Hinweis */
  mistakes?: Mistake[];
  /** Richtungs-Hinweis ohne Zahl, wenn der Wert zu groß bzw. zu klein ist, z. B. "Noch zu steil." / "Noch zu flach." */
  hintHigh?: string;
  hintLow?: string;
}

/** Himmelsrichtung für Beschriftungen (n = oben) */
export type ConstrAt = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";

/**
 * Element einer Konstruktion (Koordinaten in Einheiten, y nach OBEN, Winkel in Grad gegen den Uhrzeigersinn ab +x).
 * Punkte: at = fest, cut = Schnittpunkt zweier früherer Elemente (pick wählt bei zweien: oben/unten/links/rechts oder Nummer),
 * mid = Mitte zweier Punkte. Alle Schnitte, Lote und Parallelen werden berechnet. Ids gelten für Punkte und Formen gemeinsam.
 */
export type ConstrElem =
  | { k: "pt"; id: string; at?: Pt; cut?: [string, string]; mid?: [string, string]; pick?: "up" | "down" | "left" | "right" | number; label?: string; labelAt?: ConstrAt; /** false = kein Punkt, nur Hilfspunkt */ dot?: boolean }
  | { k: "seg"; id?: string; from: string; to: string; label?: string; dashed?: boolean }
  /** Gerade: durch zwei Punkte, oder in Punkt `at` mit Richtung dir (Grad) / senkrecht (perpTo) / parallel (parallelTo) zu einer Form */
  | { k: "line"; id?: string; through?: [string, string]; at?: string; dir?: number; perpTo?: string; parallelTo?: string; label?: string; dashed?: boolean }
  /** Strahl von `from` durch `to` oder unter dem Winkel `angle`; len = Länge (sonst bis zum Bildrand) */
  | { k: "ray"; id?: string; from: string; to?: string; angle?: number; len?: number; label?: string; dashed?: boolean }
  /** Kreis(bogen): Radius r oder durch Punkt `through`. arc: nur ein Bogen – um die Richtung zu den Punkten `around` (span = Mindestbreite in Grad) oder von/bis in Grad; ohne arc der ganze Kreis */
  | { k: "circle"; id?: string; center: string; r?: number; through?: string; arc?: { around?: string | string[]; span?: number; from?: number; to?: number }; label?: string; labelAt?: ConstrAt; dashed?: boolean }
  /** Winkelbogen im Scheitel `at` zwischen den Richtungen zu from und to (Punkt-Id oder Grad); right = rechter Winkel (Quadrat) */
  | { k: "angle"; at: string; from: string | number; to: string | number; label?: string; right?: boolean }
  /** Vieleck durch Punkte (fill = leicht gefüllt) */
  | { k: "poly"; id?: string; pts: string[]; fill?: boolean };

/** Ein Konstruktionsschritt: add = was neu gezeichnet wird; text = kurze Beschreibung (Bildunterschrift, Vorlesen, Textausgabe) */
export interface ConstrStep { add: ConstrElem[]; text?: string }

/**
 * Konstruktion als Bild oder Bildfolge (Zirkel und Lineal): Schritte werden aus den Elementen berechnet, nicht von Hand gesetzt.
 * given = von Anfang an gegeben (Tinte, z. B. Brennpunkt und Leitlinie). show: Zahl = nur dieser Schritt (0-basiert),
 * "strip" (Standard) = alle Schritte als Bildfolge, "end" = fertige Konstruktion in einem Bild.
 * prior: "grey" (Standard) = frühere Schritte grau, das Neue betont; "none" = nur der Schritt selbst (die Punkte/Formen, auf
 * die er sich bezieht, grau) – für Sortierkarten, damit die Abfolge nicht verraten wird (siehe constrCards). axes = Gitter mit Zahlen.
 */
export interface ConstrContent {
  t: "constr";
  steps: ConstrStep[];
  given?: ConstrElem[];
  show?: number | "strip" | "end";
  prior?: "grey" | "none";
  axes?: boolean;
  /** Beschreibung für Vorlesen (sonst aus den Schritten erzeugt) */
  alt?: string;
}

/**
 * Einheitskreis: Kreis mit Radius 1 auf feinem Raster (1 Kästchen = 0,1). angle = fester Punkt P (Anzeige, Grad);
 * point = das Kind zieht P auf dem Kreis zu einem Winkel (keine Winkelanzeige). show = Strecken cos/sin (Lote), tan.
 */
/**
 * Bildreihe (Anzeige, ohne Lücken): kleine Darstellungen nebeneinander, je mit Namen darunter – z. B. vier Lagen zweier Geraden,
 * drei Körperpaare, Vierecke zum Vergleich. Am Handy zwei je Zeile (umbrechend), sonst so viele, wie passen (höchstens cols).
 * items[].content: Figur, Sachskizze, Koordinatensystem, Körper (solid3d, auch drehbar), Gegenstand … – keine Lücken.
 * Einbau in bestehende Aufgaben mit keyless(…) (helpers.ts), damit der Fingerabdruck gleich bleibt.
 */
export interface FigRowContent {
  t: "figrow";
  items: { content: Content; label?: string }[];
  /** größte Zahl Bilder je Zeile (Standard 4) */
  cols?: number;
  /** Bilder je Zeile am Handy (Standard 2; 1 = untereinander, wenn kleine Beschriftungen sonst zu klein würden) */
  phoneCols?: 1 | 2;
}

/** Gegenstände mit Bild (public/gegenstand/<name>.webp, freigestellt auf weißem Grund, Schrägansicht) */
export type ObjectName =
  | "satteldach" | "milchtuete" | "stiftedose" | "schultuete" | "spielwuerfel" | "schuhkarton" | "murmel" | "tischtennisball"
  | "konservendose" | "teelicht" | "partyhut" | "cheopspyramide" | "hauszelt";

/**
 * Gegenstandsbild (Anzeige): Illustration eines Alltagsgegenstands (Liste ObjectName, siehe OBJECT_NAMES in src/content/objects.ts),
 * z. B. als Bildkarte in match.rightCards/choice.cards oder in einer Bildreihe. Ohne Zahlen und Maße im Bild; label steht darunter
 * (meist weglassen – bei Karten steht der Name schon unter der Karte). width = größte Breite in px (Standard 160).
 */
export interface ObjectContent {
  t: "object";
  name: ObjectName;
  label?: string;
  width?: number;
}

export interface UnitCircleContent {
  t: "unitcircle";
  angle?: number;
  point?: UnitPointGap;
  show?: ("cos" | "sin" | "tan")[];
  /** Winkelname am Bogen (Standard "α") */
  angleLabel?: string;
  /** nur Lösungsweg-Bilder: zweiter Punkt P′ (Winkel in Grad) mit Winkelbogen und gestrichelter Verbindung zu P, z. B. 180° − α bei gleichem Sinus */
  mirror?: number;
  /**
   * Hilfslinien (Anzeige, grau gestrichelt) über die ganze Zeichenfläche: y = waagerecht auf dieser Höhe (z. B. sin α = 0,5),
   * x = senkrecht (cos α). Schnittpunkte mit dem Kreis werden NICHT markiert. label am Ende, z. B. "y = 0,5". Zählt nicht zum Fingerabdruck.
   */
  lines?: { y?: number; x?: number; label?: string }[];
  /**
   * weitere Punkte auf dem Kreis (Anzeige), Winkel in Grad: Radius dünn, label am Punkt (z. B. "P₁", Standard ohne Namen),
   * arc = kleiner Winkelbogen ab der x-Achse. Ohne angle steht nur diese Punktmenge im Bild. Zählt nicht zum Fingerabdruck.
   */
  points?: { angle: number; label?: string; arc?: boolean; color?: DrawColor }[];
  /** Quadranten-Nummern I–IV (grau) in die vier Viertel schreiben; zählt nicht zum Fingerabdruck */
  quadrants?: boolean;
  /** nur Lösungsweg-Bilder: Kreisbogen von range[0] bis range[1] (Grad, gegen den Uhrzeigersinn) farbig hervorheben, z. B. der gesuchte Bereich; zählt nicht zum Fingerabdruck */
  range?: [number, number];
}

/** Punkt auf dem Einheitskreis ziehen: answer in Grad (0–360, Vielfaches von snap), accept = weitere richtige Winkel; Rastung snap (Standard 5°), tolerance Standard = snap */
export interface UnitPointGap {
  gap: "unitpoint";
  answer: number;
  accept?: number[];
  tolerance?: number;
  snap?: number;
}

/**
 * Histogramm (Klasse 11): aneinandergrenzende Klassen mit ungleicher Breite, Flächen proportional, Höhe = Häufigkeitsdichte
 * (bzw. relative Häufigkeit je Einheit). edges = n + 1 Klassengrenzen (aufsteigend) → n Klassen [edges[i]; edges[i+1][.
 * Anzeige: heights[i] = Säulenhöhe in y-Einheiten; null = Platzhalter (gestrichelt, nur sinnvoll mit einer Lücke in gaps).
 * gaps = Zahlenlücken auf einzelnen Säulen (cls = Klassenindex), z. B. Höhe ablesen oder fehlende Höhe ergänzen.
 * draw = Säulen ziehen (Höhe einstellen ohne Zahlanzeige, rastet auf snap); dann ist heights nicht nötig.
 * yLabel Standard „Häufigkeitsdichte“; xLabel Standard leer. Die y-Achse läuft immer von 0 bis yMax in Schritten yStep.
 */
export interface HistContent {
  t: "hist";
  edges: number[];
  heights?: (number | null)[];
  gaps?: { cls: number; gap: NumberGap }[];
  yMax: number;
  yStep: number;
  yLabel?: string;
  xLabel?: string;
  draw?: HistGap;
  /** senkrechte gestrichelte Markierungen (z. B. die echte Stichprobe bei 50); label steht darüber */
  marks?: { x: number; label?: string }[];
  /** diskrete Werte: Säule i steht für den Wert edges[i] (Breite 1), Achsenzahlen und Striche an den Säulenmitten statt an den Grenzen */
  discrete?: boolean;
}

/**
 * Säulen eines Histogramms ziehen: answer = Höhe je Klasse (Vielfache von snap, Standard yStep). fixed = schon gezeichnete
 * (feste) Säulen, null = das Kind zeichnet diese Klasse. naive = Höhen, die herauskämen, wenn das Kind die Häufigkeit statt
 * der Dichte nimmt (für den gezielten Hinweis `hist.haeufigkeit`). tolerance Standard 0.
 */
export interface HistGap {
  gap: "hist";
  answer: number[];
  fixed?: (number | null)[];
  snap?: number;
  tolerance?: number;
  naive?: number[];
}

/**
 * Zufallsgeräte (Anzeige): mehrere Geräte nebeneinander, mit Namen darunter; umbrechen auf schmalen Bildschirmen.
 * - urn: Kugeln je Farbe (n Stück), gemischt gelegt (Standard) – die Lage verrät nichts; sorted = nach Farbe geordnet;
 *   counts = Anzahl je Farbe daneben schreiben; label steht auf jeder Kugel dieser Farbe (nummerierte Kugeln: je Kugel ein Eintrag);
 *   vessel "urn" (Vase, Standard) oder "box" (offene Dose/Kiste)
 * - die: Würfel mit Augenzahl value (sides 6 = Augen, sonst Zahl; 4 = Tetraeder-Dreieck); ohne value ein „?“
 * - coin: Münze mit Wappen "W" oder Zahl "Z"; ohne side beide Seiten nebeneinander
 * - cards: Kartenstapel verdeckt (pile Karten) und/oder aufgedeckte Karten faces (z. B. "A♠", "10♥"; ♥ ♦ rot)
 * - outcomes: Ergebnisraster (z. B. zwei Würfel 6 × 6): Zeilen rows, Spalten cols (Beschriftungen); cells = Zelltext "pairs" (r|c),
 *   "sum" (Summe), "min"/"max"/"diff" oder "none" (leer, Standard); tint färbt Felder nach min/max/sum/diff/same der Zahlen
 *   (gleicher Wert = gleiche Farbe, Legende darunter, wenn die Felder die Werte nicht zeigen) – Färbung nimmt das Zählen vorweg:
 *   in der Aufgabe meist ohne tint/colors, gefärbt erst im Lösungsweg; colors = Farbe je Feld [Zeile][Spalte] (überschreibt tint); keine Zahlen in den Feldern, wenn die Anzahl
 *   je Wert erst gezählt werden soll
 * - slots: Reihe aus n Plätzen (nummeriert, wenn numbered; seats = als Stühle); marks = besetzte Plätze (at ab 1, Farbe, Text) –
 *   ununterscheidbare Personen (Kombinationen) mit gleicher Farbe markieren
 */
export type ChanceDevice = { name?: string } & (
  | { k: "urn"; balls: { color: PartColor; n: number; label?: string }[]; vessel?: "urn" | "box"; sorted?: boolean; counts?: boolean }
  | { k: "die"; value?: number; sides?: number; color?: PartColor }
  | { k: "coin"; side?: "W" | "Z" }
  | { k: "cards"; pile?: number; faces?: string[] }
  | { k: "outcomes"; rows: string[]; cols: string[]; cells?: "pairs" | "sum" | "min" | "max" | "diff" | "none"; tint?: "min" | "max" | "sum" | "diff" | "same"; colors?: (PartColor | null)[][]; rowName?: string; colName?: string }
  | { k: "slots"; n: number; numbered?: boolean; marks?: { at: number; color?: PartColor; text?: string }[]; /** Stühle statt Kästchen (Sitzreihe) */ seats?: boolean }
);

export interface ChanceContent {
  t: "chance";
  devices: ChanceDevice[];
}

/**
 * Säulendiagramm einer diskreten Verteilung (Stabdiagramm mit Säulen der Breite 1 um k): series = eine oder mehrere Verteilungen
 * (mehrere stehen übereinander an gleicher x-Achse, jede mit eigener Höhenachse). Werte als binom {n, p} oder values (P(X = k)
 * für k = from, from + 1, …). from/to = angezeigte Werte von k (Standard: wo die Wahrscheinlichkeit nennenswert ist).
 * highlight = hervorgehobene Bereiche [von, bis] (z. B. X ≤ 4); edges = zeigt bei diesen k die Ränder k ± 0,5 (Stetigkeitskorrektur);
 * yMax gemeinsam fest (Standard: je Reihe automatisch); yNumbers = Zahlen an der Höhenachse (Standard an);
 * values = Wahrscheinlichkeit über jede Säule (Standard aus).
 */
export interface DistSeries {
  binom?: { n: number; p: number };
  values?: number[];
  /** erster Wert von k bei values (Standard 0) */
  start?: number;
  label?: string;
}
export interface DistContent {
  t: "dist";
  series: DistSeries[];
  from?: number;
  to?: number;
  highlight?: [number, number][];
  edges?: number[];
  yMax?: number;
  yNumbers?: boolean;
  showValues?: boolean;
  xLabel?: string;
  yLabel?: string;
}

/**
 * Pfeildiagramm (Anzeige): zwei Mengen als Ovale mit ihren Elementen, Pfeile von links nach rechts.
 * arrows = Paare [Index links, Index rechts]; leftName/rightName über den Ovalen; ovals false = nur die Elemente ohne Rahmen.
 * Doppelte Pfeile (ein Element links, mehrere rechts) werden nicht hervorgehoben.
 */
export interface ArrowDiagContent {
  t: "arrowdiag";
  left: string[];
  right: string[];
  arrows: [number, number][];
  leftName?: string;
  rightName?: string;
  ovals?: boolean;
}

// ---------------------------------------------------------------------------
// Physik: Energiekonten, Kästchenstreifen, Bewegungsszenen (Darstellungen für das Kapitel „Energie“)

export type { KontoId };

/** Typischer falscher Säulensatz (Werte in der Reihenfolge von KontenGap.accounts) mit gezielter Rückmeldung */
export interface KontenMistake extends MistakeDetail {
  values: number[];
  message: string;
  /** true = nur Anmerkung (gelb, kostet keinen Versuch) */
  remark?: boolean;
}

/**
 * Säulen einer Stelle zeichnen (Konten): accounts = die Konten, die das Kind setzt, answer = Höhe je Konto in Kästchen.
 * Gesetzt wird durch Tippen auf ein Kästchen oder Ziehen der Oberkante, Tastatur ↑/↓ (Rastung snap, Standard 1; 0,5 oder 0,1).
 * Richtig, wenn jede Höhe höchstens tolerance (Standard 0) abweicht. Eingebaute Hinweise: H und B vertauscht, Summe stimmt nicht,
 * Konto T vergessen, Säule fehlt; mistakes = eigene typische Fehler (exakte Werte, zuerst geprüft). Die Eingabe zeigt nie die Lösung.
 */
export interface KontenGap {
  gap: "konten";
  accounts: KontoId[];
  answer: number[];
  snap?: number;
  tolerance?: number;
  mistakes?: KontenMistake[];
  /** Regel statt fester Lösung (wenn nicht alles ableitbar ist): `answer` ist dann nur eine mögliche Lösung für die Anzeige */
  rule?: KontenRegel;
}

/** Prüfregel für Säulen, bei denen nur ein Teil ableitbar ist (thermische Energie wie in echt: wie viel genau, weiß das Kind nicht) */
export interface KontenRegel {
  /** Konten, deren Höhe genau stimmen muss (aus Höhe und Verformung ableitbar) */
  exakt: KontoId[];
  /** Summe aller Säulen (Energieerhaltung) */
  summe: number;
  /** dieses Konto muss größer sein als `als` (thermische Energie nimmt von Bild zu Bild zu, nie ab) */
  mehr: { konto: KontoId; als: number };
  /** diese Konten dürfen nicht leer sein (es bewegt sich noch etwas: B > 0) */
  nichtLeer?: KontoId[];
}

/** Eine Stelle (A, B, C … bzw. 1, 2, 3 …) der Energiekonten: feste Säulen und/oder zu zeichnende Säulen */
export interface KontenStelle {
  /** Buchstabe/Zahl in der petrolfarbenen Plakette über den Säulen */
  label?: string;
  /** Beschreibung unter den Säulen („oben im Loch“, „ganz unten“) */
  caption?: string;
  /** feste Säulen in Kästchen (Werte dürfen halbe oder Zehntel sein, z. B. 7,6); Konten ohne Eintrag sind leer */
  values?: Partial<Record<KontoId, number>>;
  /**
   * Summe aller Konten dieser Stelle, wenn nicht alle Säulen gezeigt werden (z. B. B ist die Frage): Die Σ-Säule zeigt dann diese
   * Summe, der nicht gezeigte Rest bleibt in ihr leer. Ohne Angabe zählt die Σ-Säule die gezeigten Säulen zusammen.
   */
  sumWert?: number;
  /** Säulen, die das Kind zeichnet (Lücke); ihre Konten stehen nicht in values */
  draw?: KontenGap;
}

/**
 * Energiekonten (Physik): je Konto eine Säule aus Kästchen (H Höhenenergie blau, B Bewegungsenergie orange, S Spannenergie violett,
 * C chemische Energie grün, T thermische Energie rot), Buchstabe unter jeder Säule, mehrere Stellen nebeneinander.
 * scale = Kästchen je Säule (8, 10 oder 15); accounts = angezeigte Konten (Standard: alle, die in values/draw vorkommen, in
 * der Reihenfolge H B S C T); sum = zusätzliche Σ-Säule (gestapelte Farben, gestrichelt umrandet; wächst beim Zeichnen mit);
 * numbers = Zahl über jeder festen Säule (Standard an; gezeichnete Säulen zeigen immer ihren eigenen Wert).
 */
export interface KontenContent {
  t: "konten";
  scale: 8 | 10 | 15;
  stellen: KontenStelle[];
  accounts?: KontoId[];
  sum?: boolean;
  numbers?: boolean;
  /** Zahlen immer mit genau einer Nachkommastelle („8,0“): nur die mitlaufenden Konten der Simulation */
  genau?: boolean;
  title?: string;
}

/** Farbe eines Kästchens im Streifen: gelb = Strahlungsenergie, rot = thermische Energie an die Umgebung */
export type KaestchenFarbe = "strahlung" | "umgebung";

/** Kästchen färben (Glühlampe/LED): richtig, wenn die Anzahl je Farbe stimmt (die Reihenfolge ist egal) */
export interface KaestchenGap {
  gap: "kaestchen";
  /** Anzahl der Kästchen im Streifen */
  n: number;
  answer: { strahlung: number; umgebung: number };
}

/**
 * Freitext „Nenne ein Gerät“ (Physik, N2): das Kind tippt den Namen. Die Prüfung liest nur das Urteil `ruling` der Eingabe
 * (synchron); es entsteht vorher aus der festen Liste, dem Server (Wissensbasis, KI) oder der Auswahl.
 * liste = Kennungen aus der Gerätetabelle (geraete-wissen.ts), die bei Erstellung der Aufgabe richtig bzw. falsch waren
 * (in der Aufgabe gespeichert, damit alte Protokolle gleich bewertet bleiben). auswahl = Rückfall ohne KI: genau vier
 * Kennungen, von denen genau eine passt (Fingerabdruck bleibt gleich, nur die Ansicht wechselt).
 * verschieden = Index einer früheren Freitext-Lücke desselben Schritts: kein zweimal dasselbe Gerät.
 */
export interface FreitextGap {
  gap: "freitext";
  frage: Frage;
  liste: { richtig: string[]; falsch: string[] };
  auswahl: string[];
  verschieden?: number;
  /** Beschriftung des Feldes (z. B. „Gerät 1“) */
  label?: string;
}

/**
 * Größe mit Einheit (Physik, Format „groesse-einheit“): Maßzahl und Einheit getrennt eingeben. Geprüft über den SI-Wert
 * (packages/luecken/src/content/si.ts): 72 km/h und 20 m/s sind gleich, eine Energie statt einer Leistung gibt eine eigene Rückmeldung.
 * answer + unit = Lösung (unit z. B. "m/s", "kWh", "J/(kg·K)"); unitMode "exact" verlangt genau diese Einheit (Aufgabe „in kWh“),
 * sonst zählt jede Einheit derselben Größe. relTolerance = erlaubte relative Abweichung (Standard 0,01 = 1 %).
 * units = Einheitenleiste zum Antippen (passende und typische falsche Einheiten); ohne units wird nur getippt.
 * label = Text vor dem Feld (z. B. "v =", "E ="); symbol nur für Bildschirmleser.
 */
export interface GroesseGap {
  gap: "groesse";
  answer: number;
  unit: string;
  unitMode?: "any" | "exact";
  relTolerance?: number;
  /** erlaubte Abweichung in der Einheit der Lösung (Ablesen: halber Skalenteil); gilt statt relTolerance, answer ≠ 0 */
  absTolerance?: number;
  units?: string[];
  label?: string;
  /**
   * typische falsche Werte mit eigener Rückmeldung (z. B. Schaltplan „Werte“: Teilstrom statt Summe → „Knotenregel“). value in der Einheit der
   * Lösung (unit); der Vergleich nutzt dieselbe Toleranz wie die Lösung. remark = kostet keinen Versuch.
   */
  fehler?: { value: number; message: string; tag?: string; remark?: boolean }[];
}

/** Knoten für das Größen-Feld; die Lücke steht in draw */
export interface GroesseContent {
  t: "groesse";
  draw: GroesseGap;
}

/**
 * Formel umstellen (Physik, Format „formel-umstellen“): „Stelle P = U · I nach I um.“ Das Kind schreibt die rechte Seite der
 * umgestellten Formel („P/U“). Die Größenzeichen (Buchstaben, Index wie v₀ und E_kin, Griechisch wie ρ) stehen in symbols und
 * werden als Tasten angeboten; getippt werden auch v0, E_kin, rho. Geprüft wird durch Einsetzen zufälliger POSITIVER Werte
 * (physik/umstellen.ts). Eigene Rückmeldung für: Rechenart verkehrt („mit U multipliziert statt durch U geteilt“), Zähler und Nenner
 * vertauscht, Quadrat oder Wurzel vergessen, Faktor, Vorzeichen, gesuchte Größe steht noch rechts.
 * formel = Anzeige der Ausgangsformel („P = U · I“) · ziel = gesuchte Größe · answer = rechte Seite, Tastatur-Schreibweise
 * ("P/U", "sqrt(2*E_kin/m)", "v_0*t+a*t^2/2") · symbols = alle vorkommenden Größenzeichen · mistakes = zusätzliche typische Fehler.
 */
export interface UmstellenGap {
  gap: "umstellen";
  formel: string;
  ziel: string;
  answer: string;
  symbols: string[];
  mistakes?: { term: string; message: string; remark?: boolean }[];
  /** Text vor dem Feld, Standard „<ziel> =“ */
  label?: string;
}

/**
 * Messgerät zum Ablesen (Physik, Format „skala-ablesen“): nur Darstellung als SVG (Beschriftung 18 bis 22 Einheiten, gut lesbar auf iPad und Beamer);
 * die Eingabe steht daneben als `groesse` oder Zahlenlücke. Der Messwert (wert) wird nie als Text gezeigt.
 * Skalen: min bis max, teil = Wert eines kleinen Skalenteils (Ablesegenauigkeit = halber Skalenteil), zahlenJe = nach wie vielen Strichen eine Zahl steht.
 * - zeiger: bereiche = Messbereiche (eine oder zwei Skalen: außen, innen) mit Endwert max, Zahl der Skalenteile teile und zahlenJe;
 *   bereich = Index des eingestellten Bereichs, auf dessen Skala der Zeiger zeigt (der Schalter steht in der Aufgabe)
 * - thermometer, messzylinder (Meniskus: abgelesen wird die tiefste Stelle), kraftmesser (Skala von oben nach unten)
 * - lineal (cm, Striche je mm): der Gegenstand liegt von von bis bis
 * - messschieber (mm, Nonius mit 10 Teilen, Ablesung 0,1 mm): wert = Öffnung
 * - oszilloskop: Raster 10 × 8 Kästchen, zeit/spannung = Zeit je Kästchen (s) und Spannung je Kästchen (V), zeitText/spannungText so beschriftet
 *   („2 ms“, „0,5 V“); kurve: Form, amplitude (Kästchen), periode (Kästchen), phase (Kästchen, Verschiebung nach rechts)
 */
export type SkalaGeraet =
  | { art: "zeiger"; einheit: string; bereiche: { max: number; teile: number; zahlenJe: number }[]; bereich: number; wert: number }
  | { art: "thermometer"; einheit: string; min: number; max: number; teil: number; zahlenJe: number; wert: number }
  | { art: "messzylinder"; einheit: string; max: number; teil: number; zahlenJe: number; wert: number }
  | { art: "kraftmesser"; einheit: string; max: number; teil: number; zahlenJe: number; wert: number }
  | { art: "lineal"; max: number; von: number; bis: number }
  | { art: "messschieber"; max: number; wert: number }
  | { art: "oszilloskop"; zeit: number; spannung: number; zeitText: string; spannungText: string; kurve: { form: "sinus" | "dreieck" | "rechteck"; amplitude: number; periode: number; phase?: number } };

/** Knoten für das Messgerät (nur Anzeige) */
export interface SkalaContent {
  t: "skala";
  geraet: SkalaGeraet;
  /** kurze Beschriftung unter dem Gerät, z. B. „Messbereich 15 V“ */
  caption?: string;
}

/**
 * Simulation der Oberstufe (Physik, Baukasten src/sim): 3D-Szene mit Reglern und Messtabelle zum Erkunden und Messen; die Antworten gibt das
 * Kind in den Feldern der Aufgabe ein (Zahlenlücken, groesse), die Simulation selbst wird nicht geprüft.
 * sim = Kennung ("fadenstrahlrohr"); start = Startzustand (nur die genannten Größen: Zahlen und Schalter, SI und Grad);
 * gesperrt = Regler, die das Kind nicht ändern kann; ansicht = feste Kameraansicht beim Start; schema = Start im Schema statt in der Realansicht;
 * tabelle = Messtabelle zeigen (Standard ja); auswertung = Diagramm und Ergebnis unter der Tabelle (Standard nein: das Kind wertet selbst aus);
 * fehlerquellen = Fehlerquellen zuschaltbar (Standard nein); spulendaten = Gerätedaten zum Aufklappen (Standard ja).
 */
export interface SimContent {
  t: "sim";
  sim: string;
  start?: Record<string, number | boolean>;
  gesperrt?: string[];
  ansicht?: string;
  schema?: boolean;
  tabelle?: boolean;
  auswertung?: boolean;
  fehlerquellen?: boolean;
  spulendaten?: boolean;
  /** Beschriftung unter der Simulation */
  caption?: string;
}

/** Knoten für das Umstellen-Feld; die Lücke steht in draw */
export interface UmstellenContent {
  t: "umstellen";
  draw: UmstellenGap;
}

// ---------------------------------------------------------------------------
// Zeichenformate der Physik: Kraftpfeile, Zeiger, Feldlinien, Dreifinger-Regel (Format-IDs kraftpfeile, zeiger, feldlinien, dreifinger-regel)

/** Pfeil im Raster: x0, y0, x1, y1 in Kästchen (Ursprung links unten, y nach oben); Anfang = Angriffspunkt, Ende = Spitze */
export type PfeilEin = [number, number, number, number];

/**
 * Gesuchter Pfeil. name = Formelzeichen ("F_G", "F_res", "Z_1"; wird als Vektor gesetzt), dx und dy = Vektor in Kästchen.
 * von = Angriffspunkt bzw. Anfang (fehlt = wird nicht geprüft). fest = der Anfang ist vorgegeben, das Kind setzt nur die Spitze
 * (braucht von). kreis = die Spitze rastet auf dem Kreis um den Anfang (Länge fest, nur die Richtung bzw. Phase wird gestellt).
 */
export interface PfeilZiel {
  name: string;
  von?: [number, number];
  dx: number;
  dy: number;
  fest?: boolean;
  kreis?: boolean;
}

/** typischer Fehler: Pfeil pfeil (Index in ziele) liegt etwa bei (dx, dy) → eigene Rückmeldung (remark = kostet keinen Versuch) */
export interface PfeilFehler { pfeil: number; dx: number; dy: number; message: string; tag?: string; remark?: boolean }

/** Pfeil, der nur gezeigt wird (Anzeige): von, dx, dy in Kästchen; farbe 1 bis 3 = Pfeilfarben, "grau" = Hilfspfeil */
export interface PfeilAnzeige {
  name?: string;
  von: [number, number];
  dx: number;
  dy: number;
  farbe?: 1 | 2 | 3 | "grau";
  gestrichelt?: boolean;
  /** Körper (Index in KraftSzene.koerper), an dem der Pfeil angreift (Paare kennzeichnen) */
  koerper?: number;
}

/** Körper in der Kraftszene: kasten (Klotz, Buch), kugel, platte (Tisch, Boden); winkel = Drehung in Grad (Klotz auf der schiefen Ebene) */
export interface KraftKoerper {
  art: "kasten" | "kugel" | "platte";
  x: number;
  y: number;
  b?: number;
  h?: number;
  winkel?: number;
  name?: string;
}

/**
 * Szene für Kräfte: Raster breite × hoehe Kästchen; masstab = Kästchen-Länge in Einheit (1 Kästchen entspricht je einheit),
 * koerper, ebene (schiefe Ebene mit Neigungswinkel, Fuß bei (x, y)), pfeile = gezeigte Pfeile, punkte = antippbare Angriffspunkte,
 * hilfslinien "parallelogramm" = gestrichelte Parallelen zu den gezeigten Pfeilen.
 */
export interface KraftSzene {
  breite: number;
  hoehe: number;
  masstab: { je: number; einheit: string };
  koerper?: KraftKoerper[];
  ebene?: { winkel: number; x: number; y: number; laenge: number };
  pfeile?: PfeilAnzeige[];
  punkte?: [number, number][];
  hilfslinien?: "parallelogramm";
  /** Rastung der Spitze in Kästchen (Standard 0,5) */
  snap?: number;
}

/**
 * Kraftpfeile (Format „kraftpfeile“). modus "zeichnen": das Kind zeichnet die gesuchten Pfeile (ziele) in die Szene: Angriffspunkt antippen,
 * Spitze ziehen oder antippen (Raster 0,5 Kästchen, Maßstab der Szene). Geprüft über Vektoren: Winkel (tolWinkel, Standard 9°) und Länge
 * (tolLaenge relativ, Standard 0,12, mindestens ein halbes Kästchen), Angriffspunkt (tolAngriff, Standard 0,6 Kästchen). Die Rückmeldung nennt
 * Richtung (entgegengesetzt, senkrecht, nach links/rechts drehen), Länge (zu kurz, zu lang) oder Angriffspunkt. fehler = typische Fehler.
 * modus "waehlen": das Kind tippt zwei Pfeile der Szene an (Wechselwirkungspaar oder Kräftegleichgewicht); richtig = Indizes; pfeile =
 * Körper und Vektor jedes Szenenpfeils (für die Rückmeldung „selber Körper“, „nicht gleich lang“).
 */
export interface KraftGap {
  gap: "kraftpfeile";
  modus: "zeichnen" | "waehlen";
  ziele?: PfeilZiel[];
  fehler?: PfeilFehler[];
  tolWinkel?: number;
  tolLaenge?: number;
  tolAngriff?: number;
  /** Maßstab als Text für Rückmeldungen, z. B. "1 Kästchen entspricht $2\\,\\mathsf{N}$" */
  masstab?: string;
  waehlen?: { art: "wechselwirkung" | "gleichgewicht"; pfeile: { name: string; koerper: number; dx: number; dy: number }[]; richtig: number[] };
}

/** Knoten für Kraftpfeile: Szene und (wenn das Kind etwas tut) die Lücke in draw */
export interface KraftpfeileContent {
  t: "kraftpfeile";
  szene: KraftSzene;
  draw?: KraftGap;
  caption?: string;
}

/**
 * Zeigerdarstellung (Format „zeiger“). Zeiger sind Pfeile im Kreis mit Mittelpunkt O = (0, 0); der Winkel (Phase) zählt gegen den
 * Uhrzeigersinn von der waagerechten Achse nach rechts. ziele wie bei PfeilZiel: kreis = Zeiger drehen (Länge fest), fest + von =
 * Zeigerkette (das Kind setzt die Spitze des nächsten Zeigers an das Ende des vorigen), Zeiger von O zur Spitze der Kette = resultierender Zeiger.
 * Prüfung wie bei KraftGap (Winkel tolWinkel Standard 10°, Länge relativ tolLaenge Standard 0,12), Worte „Phase“ und „Länge“.
 */
export interface ZeigerGap {
  gap: "zeiger";
  ziele: PfeilZiel[];
  fehler?: PfeilFehler[];
  tolWinkel?: number;
  tolLaenge?: number;
}

/** Zeigerszene: Radius des Zeigerkreises in Kästchen, gezeigte Zeiger, Winkelraster in Grad (Rastung beim Drehen, Standard 15) */
export interface ZeigerSzene {
  radius: number;
  pfeile?: PfeilAnzeige[];
  /** Winkelskala am Kreis in Grad (Standard 30, 0 = keine) */
  skala?: number;
  /** Rastung der Spitze in Kästchen (Standard 0,5) und beim Drehen in Grad (Standard 15) */
  snap?: number;
  snapWinkel?: number;
}

/** Knoten für die Zeigerdarstellung; ohne draw nur Anzeige (Länge² als Intensität deuten mit Zahl- oder Auswahlfeld daneben) */
export interface ZeigerContent {
  t: "zeiger";
  szene: ZeigerSzene;
  draw?: ZeigerGap;
  caption?: string;
}

/**
 * Quelle eines Feldlinienbildes (Format „feldlinien“): stab (Stabmagnet), hufeisen, erde (Nordpol der Erde ist magnetischer Südpol),
 * spule (vorne = Richtung des Stroms in den vorderen Windungen: bestimmt den Nordpol nach der Rechte-Hand-Regel), leiter (gerader Leiter,
 * Strom in die Zeichenebene hinein ⊗ oder heraus ⊙), kondensator (Plattenkondensator, plus = Seite der positiven Platte), ladungen (Punktladungen von links nach rechts).
 */
export type FeldQuelle =
  | { art: "stab"; nord: "links" | "rechts" }
  | { art: "hufeisen"; nord: "links" | "rechts" }
  | { art: "erde" }
  | { art: "spule"; vorne: "oben" | "unten" }
  | { art: "leiter"; strom: "hinein" | "heraus" }
  | { art: "kondensator"; plus: "oben" | "unten" }
  | { art: "ladungen"; ladungen: ("+" | "-")[] }
  /** zwei Stabmagnete in einer Reihe; mitte = die einander zugewandten Pole (links, rechts), z. B. "SN" = Südpol links, Nordpol rechts: ungleichnamig, "NN" = gleichnamig */
  | { art: "paar"; mitte: "SN" | "NS" | "NN" | "SS" };

/**
 * Feldlinien (Format „feldlinien“). modus "bild": das Kind wählt unter den Feldlinienbildern (bilder) das richtige (richtig = Index);
 * "richtung": die Linien der Quelle sind ohne Richtung gezeichnet, das Kind tippt die Richtungsmarken der markierten Linien (markiert =
 * Indizes der Linien) und legt die Richtung fest (soll: 1 = wie die Linie gezeichnet ist, −1 = entgegen); "kompass": an den Nadeln (Punkte
 * in Zeichenkoordinaten 0 bis 400 × 0 bis 300) dreht das Kind die Nadel so, dass ihr roter Nordpol in Feldrichtung zeigt (sollWinkel in Grad,
 * gegen den Uhrzeigersinn von rechts; Toleranz tol, Standard 30°). regel = Satz für die Rückmeldung bei falscher Richtung.
 */
export interface FeldGap {
  gap: "feldlinien";
  modus: "bild" | "richtung" | "kompass";
  /** Bilder zur Auswahl; umgekehrt = alle Pfeilspitzen gegen die Feldrichtung (ein falsches Bild) */
  bilder?: (FeldQuelle & { umgekehrt?: boolean })[];
  richtig?: number;
  quelle?: FeldQuelle;
  markiert?: number[];
  soll?: (1 | -1)[];
  nadeln?: { x: number; y: number }[];
  sollWinkel?: number[];
  tol?: number;
  regel?: string;
}

/** Knoten für Feldlinien: quelle = Anzeige, draw = Lücke; nadeln auch ohne Lücke zeigbar */
export interface FeldlinienContent {
  t: "feldlinien";
  quelle?: FeldQuelle;
  /** Richtungsmarken zeigen (Pfeilspitzen auf den Linien); ohne draw immer, mit draw nur im Modus "bild" */
  nadeln?: { x: number; y: number; winkel?: number }[];
  draw?: FeldGap;
  caption?: string;
}

/** sechs Raumrichtungen der Dreifinger-Regel, Index = Wert in der Eingabe (x nach rechts, y nach oben, z aus der Zeichenebene heraus zum Betrachter) */
export const RAUM_RICHTUNGEN = ["oben", "unten", "links", "rechts", "hinein", "heraus"] as const;
export type RaumRichtung = (typeof RAUM_RICHTUNGEN)[number];
export type DreifingerGroesse = "strom" | "feld" | "kraft";

/**
 * Dreifinger-Regel (Format „dreifinger-regel“): Von Bewegung bzw. Strom (strom), Magnetfeld (feld) und Kraft (kraft) sind zwei gegeben,
 * die dritte wählt das Kind aus sechs Raumrichtungen (oben, unten, links, rechts, in die Zeichenebene hinein ⊗, heraus ⊙).
 * ladung "positiv" (auch technische Stromrichtung) oder "negativ" (Elektron: die Kraft zeigt entgegen der Regel für positive Ladung).
 * Die drei Richtungen stehen paarweise senkrecht. Rechnung: F = q · (v × B).
 */
export interface DreifingerGap {
  gap: "dreifinger";
  ladung: "positiv" | "negativ";
  /** gegeben: Index in RAUM_RICHTUNGEN je Größe (eine fehlt oder zwei fehlen: die fehlenden sind gesucht) */
  gegeben: { strom?: number; feld?: number; kraft?: number };
  /** gesucht in dieser Reihenfolge (Eingabe wahl hat dieselbe Reihenfolge) */
  gesucht: DreifingerGroesse[];
}

/** Knoten für die Dreifinger-Regel (Pfeilkreuz und Auswahl); die Lücke steht in draw */
export interface DreifingerContent {
  t: "dreifinger";
  draw: DreifingerGap;
  /** Bezeichnung der Bewegung, z. B. "Strom im Leiter" oder "Elektron" (Standard „Bewegung der Ladung“) */
  stromName?: string;
}

// ---------------------------------------------------------------------------
// Schaltplan (Format „schaltplan“): Schaltungen bauen, lesen und mit Werten rechnen

/**
 * Bauteilarten. Zwei Anschlüsse (Klemme 0 und 1), außer wechsler (Klemme 0 = Mitte, 1 = oben, 2 = unten) und knoten (eine Klemme, Leitungsknoten).
 * quelle: Klemme 0 = Pluspol; diode und led: Klemme 0 = Anode (Strom fließt von 0 nach 1); strommesser und spannungsmesser sind ideal.
 */
export type SchaltArt = "quelle" | "lampe" | "schalter" | "wechsler" | "widerstand" | "motor" | "diode" | "led" | "strommesser" | "spannungsmesser" | "knoten";

/**
 * Bauteil. name = Formelzeichen bzw. Kennung ("L_1", "S_1", "R_2", "B", "A", "V"; eindeutig). wert = Spannung der Quelle in V bzw. Widerstand in Ω
 * (Lampe, Widerstand, Motor; Standard Lampe 12 Ω, Motor 8 Ω). nenn = Nennspannung von Lampe oder Motor in V (Standard: Spannung der Quelle).
 * zu = Schalter geschlossen · stellung = Wechselschalter verbindet Mitte mit oben (0) oder unten (1) · weg = Lampe herausgedreht.
 */
export interface SchaltTeil {
  art: SchaltArt;
  name?: string;
  wert?: number;
  nenn?: number;
  zu?: boolean;
  stellung?: 0 | 1;
  weg?: boolean;
  /** Teil der Leiste muss nicht gesetzt werden */
  optional?: boolean;
}

/** Lage eines Bauteils im Raster (Rasterpunkte, y nach unten): Klemme 0 liegt bei (x, y), das Teil ist 2 Punkte lang; dreh = Drehung im Uhrzeigersinn */
export interface SchaltPlatz { x: number; y: number; dreh?: 0 | 90 | 180 | 270 }
export type SchaltFest = SchaltTeil & SchaltPlatz;

/** Leitung: [Teil, Klemme, Teil, Klemme]; Teil = Index im Gesamtnetz (erst die festen Teile des Aufbaus, dann die Teile der Leiste in der Reihenfolge der Leiste) */
export type SchaltDraht = [number, number, number, number];

/** Beschriftung neben einem festen Teil: symbol ("I_1", "U_2") und Wert ("0,4 A", "?" für gesucht) */
export interface SchaltMarke { teil: number; symbol: string; wert: string }

/** feste Schaltung im Bild (Anzeige, Lesen, Werte oder der Teil, den das Kind ergänzt); Raster breite × hoehe Rasterpunkte */
export interface SchaltAufbau {
  breite: number;
  hoehe: number;
  fest?: SchaltFest[];
  drahte?: SchaltDraht[];
  marken?: SchaltMarke[];
}

/**
 * Verhalten, das die gebaute Schaltung zeigen muss: bei diesem Zustand (schalter: Name → 1 geschlossen bzw. Wechsler unten, 0 offen bzw. oben;
 * weg = herausgedrehte Lampen; nicht genannte Schalter bleiben offen, Wechsler oben) leuchten genau die Lampen (und laufen genau die Motoren,
 * leuchten die LEDs) in leuchtet. text = Beschreibung des Zustands für die Rückmeldung (sonst automatisch).
 */
export interface SchaltSzenario {
  schalter?: Record<string, 0 | 1>;
  weg?: string[];
  leuchtet: string[];
  text?: string;
}

/**
 * Aufbau-Bedingung (Topologie): a und b (Namen) liegen in Reihe bzw. parallel; ein Strommesser muss in Reihe, ein Spannungsmesser parallel liegen.
 * wechsel = Wechselschaltung: Die Lampe lampe ändert ihren Zustand, wenn man genau einen der zwei Wechselschalter a und b umlegt (in allen vier Stellungen).
 */
export type SchaltStruktur = { art: "reihe" | "parallel"; a: string; b: string } | { art: "wechsel"; a: string; b: string; lampe: string };

/**
 * Schaltplan-Lücke (Format „schaltplan“). Geprüft über den Netzgraphen (nie über die Lage im Raster).
 * modus "bauen": das Kind setzt die Teile der leiste auf das Raster (Antippen) und verbindet Klemmen durch Antippen von Klemme zu Klemme. Reihenfolge der
 * Prüfung: Teile fehlen, Klemmen offen (beides „remark“, kostet keinen Versuch), Kurzschluss, struktur (Reihe, parallel, Messgeräte), szenarien (Verhalten
 * mit dem Gleichstrom-Löser netz.ts). aufbau = schon vorgegebener Teil.
 * modus "lesen": aufbau zeigt die Schaltung im gegebenen Zustand; das Kind tippt die Lampen an, die leuchten (Zustand aus dem Schaltungsmodell).
 * modus "stellen": das Kind legt Schalter um und dreht Lampen heraus (Antippen), bis genau die Lampen in soll (Namen) leuchten.
 */
export interface SchaltGap {
  gap: "schaltplan";
  modus: "bauen" | "lesen" | "stellen";
  aufbau: SchaltAufbau;
  leiste?: SchaltTeil[];
  szenarien?: SchaltSzenario[];
  struktur?: SchaltStruktur[];
  /** stellen: Namen der Ausgabegeräte (Lampen, LEDs, Motoren), die leuchten bzw. laufen sollen */
  soll?: string[];
  /** stellen: nur Lampen herausdrehen ("lampen") oder nur Schalter umlegen ("schalter"); fehlt = beides */
  nur?: "lampen" | "schalter";
  /** bauen: eine richtige Schaltung (Lage je Teil der Leiste und Leitungen), für die Lösungsansicht und den Selbsttest */
  loesung?: { teile: (SchaltPlatz | null)[]; drahte: SchaltDraht[] };
}

/** Knoten für den Schaltplan: Anzeige des Aufbaus (ohne draw, z. B. für die Variante „Werte“ mit marken) oder Lücke in draw */
export interface SchaltplanContent {
  t: "schaltplan";
  aufbau?: SchaltAufbau;
  draw?: SchaltGap;
  caption?: string;
  /** kleinere Anzeige (nur Anzeige ohne Lücke): Platz sparen, wenn der Plan nur zeigt, wo gemessen wird */
  klein?: boolean;
  /** keine Verbindungspunkte zeichnen (Vergleich mehrerer Aufbauten, der Punkt würde die Antwort verraten) */
  ohnePunkte?: boolean;
}

// ---------------------------------------------------------------------------
// Strahlengang (Format „strahlengang“): Lichtwege zeichnen

export type Punkt2 = [number, number];

/**
 * Gesuchter Lichtweg: pfad = die richtige Linie (Eckpunkte in Kästchen, y nach oben). Das Kind setzt der Reihe nach alle Eckpunkte durch Antippen
 * (pfad.length Punkte); geprüft werden alle Punkte außer dem letzten auf ihre Lage (tolPunkt) und die Richtung der letzten Strecke (tolWinkel,
 * bzw. über den Treffpunkt: verlängert muss sie treffer in tolPunkt treffen). gerade = das Kind zeichnet eine Gerade (Lot): Richtung zählt in beide
 * Richtungen, der erste Punkt muss auf der Geraden liegen. name = Name für die Chips ("Parallelstrahl", "Lot").
 */
export interface StrahlZiel {
  name: string;
  pfad: Punkt2[];
  gerade?: boolean;
  treffer?: Punkt2;
}

/** gesuchter Punkt (z. B. Bildpunkt), antippen mit Toleranz tolPunkt */
export interface StrahlPunktZiel { name: string; x: number; y: number }

/** typischer Fehler: die letzte Strecke liegt im Winkelbereich winkel (Grad, gegen den Uhrzeigersinn von der x-Achse, von bis, Bereich darf über 360° laufen) */
export interface StrahlFehler { ziel?: number; winkel: [number, number]; message: string; tag?: string; remark?: boolean }

export type StrahlLinienArt = "spiegel" | "schirm" | "lot" | "achse" | "hilfe" | "grenze" | "blende" | "koerper";

/** Szene für Strahlengänge: Raster breite × hoehe Kästchen (y nach oben, Ursprung links unten) */
export interface StrahlSzene {
  breite: number;
  hoehe: number;
  /** Linien: Spiegel (mit Schraffur auf der Rückseite, rechts von von→bis gesehen), Schirm, Lot (gestrichelt), Achse (gepunktet), Hilfslinie, Grenzfläche, Blende, Körper (dick) */
  linien?: { von: Punkt2; bis: Punkt2; art: StrahlLinienArt; name?: string }[];
  /** getönte Flächen mit Beschriftung (Medien: Luft, Glas, Wasser) */
  medien?: { x0: number; y0: number; x1: number; y1: number; name?: string; farbe?: 1 | 2 }[];
  /** Linse bei x (Linsenebene), Achse bei y0, hoehe = ganze Höhe in Kästchen */
  linse?: { x: number; y0: number; hoehe: number; art: "sammel" | "zerstreu" };
  /** Pfeile von der Achse bzw. von y0 aus (Gegenstand, Bild, Kerze) */
  pfeile?: { x: number; y0: number; h: number; name?: string; gestrichelt?: boolean; farbe?: 1 | 2 | 3 }[];
  /** gezeigte Lichtwege */
  strahlen?: { pfad: Punkt2[]; gestrichelt?: boolean; farbe?: 1 | 2 | 3 | "grau"; ohnePfeil?: boolean }[];
  /** beschriftete Punkte (Lichtquelle, Loch, Brennpunkte) */
  punkte?: { x: number; y: number; name?: string; art?: "punkt" | "brennpunkt" | "lampe" | "loch" | "mitte" }[];
  texte?: { x: number; y: number; text: string; ausrichtung?: "start" | "middle" | "end" }[];
  /** Rastpunkte zusätzlich zum Raster (Spiegelpunkt, Brennpunkte, Linsenmitte, Gegenstandsspitze) */
  anker?: Punkt2[];
  /** Rastung der Punkte in Kästchen (Standard 0,5) */
  snap?: number;
}

/**
 * Strahlengang (Format „strahlengang“). ziele = Lichtwege, die das Kind zeichnet; punkte = Punkte, die es antippt (Bildpunkt). Geprüft über Winkel
 * und Treffpunkt mit Toleranz (tolWinkel Standard 6°, tolPunkt Standard 0,75 Kästchen); fehler = typische Fehler mit eigener Rückmeldung
 * (z. B. „ungebrochen“, „vom Lot weg statt zum Lot hin“). loesung = zusätzlich in der Lösungsansicht gezeigt (Bildpfeil, verlängerte Strahlen).
 */
export interface StrahlGap {
  gap: "strahlengang";
  ziele: StrahlZiel[];
  punkte?: StrahlPunktZiel[];
  fehler?: StrahlFehler[];
  tolWinkel?: number;
  tolPunkt?: number;
  loesung?: Pick<StrahlSzene, "strahlen" | "pfeile">;
  /** Hinweis für die Rückmeldung bei falscher Richtung des letzten Abschnitts, z. B. das Gesetz */
  regel?: string;
  /** Rückmeldung, wenn ein gesuchter Punkt (punkte) an der falschen Stelle liegt (Standard: Schnittpunkt der Strahlen) */
  punktHinweis?: string;
}

/** Knoten für den Strahlengang: Szene und Lücke in draw */
export interface StrahlengangContent {
  t: "strahlengang";
  szene: StrahlSzene;
  draw?: StrahlGap;
  caption?: string;
}

// ---------------------------------------------------------------------------
// Magnete (Format „pole-magnet“, Klasse 5): Stabmagnete in einer Reihe, Bruchstücke eines Magneten oder Elementarmagnete im Eisennagel

/** ein Magnet der Reihe (von links nach rechts); fest = lässt sich im Modus „drehen“ nicht drehen */
export interface MagnetStab { nordLinks: boolean; fest?: boolean }

/** Polfeld-Index: 2·i = linkes Ende von Magnet i, 2·i + 1 = rechtes Ende */
export type MagnetPolfeld = number;

/**
 * Magnet-Lücke. modus "drehen": Das Kind tippt Magnete an, um sie umzudrehen, bis ziel erfüllt ist (anziehen/abstossen: jedes Nachbarpaar;
 * gleich: alle zeigen in dieselbe Richtung, z. B. Elementarmagnete beim Magnetisieren). modus "pole": Das Kind beschriftet die Polfelder in
 * gesucht (Antippen wechselt N, S, leer); die übrigen sind beschriftet und farbig. wirkungZeigen zeigt zwischen den Magneten, ob sie sich anziehen
 * oder abstoßen (Beobachtung als Hinweis). modus "wirkung": alle Pole sind beschriftet; das Kind wählt je Nachbarpaar „ziehen sich an“ oder
 * „stoßen sich ab“. form: "reihe" (mit Abstand), "bruch" (Teile eines zerbrochenen Magneten mit Bruchkante), "elementar" (kleine Magnete im Nagel).
 */
export interface MagnetGap {
  gap: "magnete";
  modus: "drehen" | "pole" | "wirkung";
  magnete: MagnetStab[];
  ziel?: "anziehen" | "abstossen" | "gleich";
  gesucht?: MagnetPolfeld[];
  wirkungZeigen?: boolean;
  form?: "reihe" | "bruch" | "elementar";
  /**
   * Name des Gegenstands, wenn der Magnet einer ist (Nominativ ohne Artikel, männlich oder sächlich, z. B. „Nagel“): Rückmeldungen sagen
   * „Beim Nagel …“ statt „Bei Magnet 1 …“. Für „Nagel“ stehen an den Polfeldern „Kopf“ und „Spitze“, sofern polNamen fehlt.
   */
  name?: string;
  /** Beschriftung unter dem linken und dem rechten Polfeld des (einen) Magneten, z. B. ["Kopf", "Spitze"] */
  polNamen?: [string, string];
}

/** Knoten für Magnete: Lücke in draw oder nur Anzeige (magnete, alle Pole beschriftet) */
export interface MagneteContent {
  t: "magnete";
  draw?: MagnetGap;
  /** nur Anzeige (ohne draw) */
  magnete?: MagnetStab[];
  form?: MagnetGap["form"];
  /** nur Anzeige: Pole unbeschriftet und grau (z. B. ein Magnet ohne Farben) */
  ohnePole?: boolean;
  caption?: string;
}

// ---------------------------------------------------------------------------
// Schatten (Format „schatten-szene“, Klasse 5): Lampe, Gegenstand und Schirm von der Seite

/** Szene in Kästchen, y nach oben (Boden y = 0); koerper = senkrechter Gegenstand von y0 bis y1 bei x; schirm = x der Wand */
export interface SchattenSzene {
  breite: number;
  hoehe: number;
  lampen: { x: number; y: number; name?: string }[];
  koerper: { x: number; y0: number; y1: number; name?: string };
  schirm: number;
}

/**
 * Schatten-Lücke. modus "markieren": Das Kind setzt durch Antippen oder Ziehen zwei Marken auf den Schirm, wo der Schatten oben und unten endet
 * (eine Lampe). modus "lampe": Das Kind zieht die Lampe waagerecht im bereich (x von, bis), bis der Schatten zielHoehe hoch ist; der Schatten ist
 * dabei zu sehen (Versuch). tol in Kästchen (Standard 0,5).
 */
export interface SchattenGap {
  gap: "schatten";
  modus: "markieren" | "lampe";
  szene: SchattenSzene;
  bereich?: [number, number];
  zielHoehe?: number;
  tol?: number;
}

/** Knoten für die Schatten-Szene: Lücke in draw (mit Szene) oder nur Anzeige von szene (zeigen = Schatten und Randstrahlen einzeichnen, bei zwei Lampen Kern- und Halbschatten) */
export interface SchattenContent {
  t: "schatten";
  szene?: SchattenSzene;
  draw?: SchattenGap;
  zeigen?: boolean;
  caption?: string;
}

// ---------------------------------------------------------------------------
// Mondphasen-Lagebild (Format „mond“, Klasse 5): Draufsicht mit Sonne, Erde und Mond auf einer Bahn mit acht Stellungen

/**
 * Mond-Lücke: Das Kind zieht oder tippt den Mond auf eine der acht Stellungen der Bahn (Stellung 0 = zwischen Sonne und Erde, dann gegen den
 * Uhrzeigersinn von oben gesehen: 1 zunehmende Sichel, 2 zunehmender Halbmond, 3 zunehmender Dreiviertelmond, 4 Vollmond, 5 bis 7 abnehmend),
 * bis ziel eintritt: "phase" (die Phase phase 0 bis 7), "sonnenfinsternis" (Stellung 0) oder "mondfinsternis" (Stellung 4).
 * zeigen: Die Ansicht von der Erde aus folgt dem Mond live (sonst erst nach richtiger Antwort). start: Stellung, auf der der Mond zuerst steht.
 * sonne: Seite der Sonne (Standard links; rechts ist dasselbe Bild um 180° gedreht).
 */
export interface MondGap {
  gap: "mond";
  ziel: "phase" | "sonnenfinsternis" | "mondfinsternis";
  phase?: number;
  sonne?: "links" | "rechts";
  start?: number;
  zeigen?: boolean;
}

/**
 * Knoten für das Mondphasen-Bild: Lücke in draw, oder nur Anzeige: stellung (0 bis 7) und ansicht ("beides" = Draufsicht und Ansicht von der Erde,
 * "bahn" = nur die Draufsicht mit dem Mond auf stellung, "phase" = nur das Phasenbild, z. B. als Karte in choice.cards und match.rightCards).
 */
export interface MondContent {
  t: "mond";
  draw?: MondGap;
  stellung?: number;
  sonne?: "links" | "rechts";
  ansicht?: "beides" | "bahn" | "phase";
  caption?: string;
}

// ---------------------------------------------------------------------------
// Geladene Körper (Format „ladung“, Klasse 7): Reiben, Anziehung und Abstoßung, Ladungszeichen

/** Körper der Szene: Luftballon, Stäbe, Folie, Tuch, Papierschnipsel, Haare, Kamm oder eine neutrale Kugel (für Aufgaben ohne Stoff) */
export type LadungArt = "ballon" | "kunststoffstab" | "glasstab" | "folie" | "wolltuch" | "papier" | "haare" | "kamm" | "kugel";

/**
 * Ein geladener oder ungeladener Körper. e = Elektronenüberschuss: positive Zahl = so viele Elektronen zu viel (negativ geladen), negative Zahl =
 * so viele Elektronen fehlen (positiv geladen), 0 = neutral (gleich viele positive und negative Ladungen). name überschreibt die Bezeichnung
 * (z. B. „A“). fest = Ladung ist in der Aufgabe bekannt und wird nicht erfragt (Modus „zeichen“). Nur Elektronen wandern, die positiven Ladungen
 * bleiben im Körper; die Gesamtladung bleibt beim Reiben erhalten.
 */
export interface LadungKoerper { art: LadungArt; e: number; name?: string; fest?: boolean }

/** was in der Beobachtung geschah: A und B ziehen sich an oder stoßen sich ab (Indizes in koerper) */
export interface LadungBeobachtung { a: number; b: number; wirkung: "anziehen" | "abstossen" }

/**
 * Ladung-Lücke. modus "reiben": koerper[0] und koerper[1] werden aneinander gerieben (Tuch ziehen oder Knopf „Reiben“, höchstens max Striche);
 * mit jedem Strich wandern schritt Elektronen vom Körper abgeber zum anderen. Ohne ziel ist es ein Versuch (richtig, sobald gerieben); mit
 * ziel = { koerper, e } wird gerieben, bis dieser Körper den Elektronenüberschuss e hat (negativ = Mangel). richtungWaehlen: Das Kind sagt vorher,
 * wohin die Elektronen wandern (vermuten, dann beobachten). schnipsel: Papierschnipsel unter dem geriebenen Körper (Standard: ja).
 * modus "wirkung": je Paar (Standard: Nachbarn in der Reihe, sonst paare) wählt das Kind „ziehen sich an“, „stoßen sich ab“, bei einem ungeladenen
 * Körper im Paar auch „keine Kraft“. Nach richtiger Antwort bewegen sich die aufgehängten Körper sichtbar.
 * modus "zeichen": Das Kind setzt die Ladung jedes nicht festen Körpers (positiv, negativ, neutral): aus dem Elektronenbild (anzeige "zeichen")
 * oder aus beobachtungen (anzeige "keine"). anzeige: "zeichen" (alle Plus- und Minuszeichen), "gesamt" (nur das Gesamtzeichen) oder "keine".
 */
export interface LadungGap {
  gap: "ladung";
  modus: "reiben" | "wirkung" | "zeichen";
  koerper: LadungKoerper[];
  anzeige?: "zeichen" | "gesamt" | "keine";
  abgeber?: 0 | 1;
  schritt?: number;
  max?: number;
  ziel?: { koerper: number; e: number };
  richtungWaehlen?: boolean;
  schnipsel?: boolean;
  paare?: [number, number][];
  beobachtungen?: LadungBeobachtung[];
}

/** Knoten für geladene Körper: Lücke in draw, oder nur Anzeige (koerper mit anzeige, nebeneinander; z. B. als Karte oder Beobachtungsbild) */
export interface LadungContent {
  t: "ladung";
  draw?: LadungGap;
  /** nur Anzeige (ohne draw) */
  koerper?: LadungKoerper[];
  anzeige?: LadungGap["anzeige"];
  caption?: string;
}

// ---------------------------------------------------------------------------
// Optikbank (Format „optikbank“, Klasse 5): Gegenstand, Sammellinse oder Lochblende und Schirm von der Seite, Bild live

/**
 * Szene der Optikbank (Längen in Kästchen, nur Verhältnisse zählen; die Kinder sehen keine Zahlen). art "linse": Sammellinse mit Brennweite f
 * (Standard 2, Brennpunkte F markiert); art "loch": Lochblende mit Lochgröße loch (Standard 0,3). g = Abstand Gegenstand zu Linse bzw. Loch,
 * s = Abstand Schirm, loch = Lochgröße (0,05 bis 1,2). gBereich und sBereich begrenzen das Verschieben.
 */
export interface OptikbankSzene {
  art: "linse" | "loch";
  gegenstand: "kerze" | "pfeil";
  f?: number;
  g: number;
  s: number;
  loch?: number;
  gBereich?: [number, number];
  sBereich?: [number, number];
}

export type OptikbankRegler = "gegenstand" | "schirm" | "loch";

/**
 * Optikbank-Lücke (modus „einstellen“): Das Kind verschiebt (Regler oder Ziehen), bis ziel eintritt.
 * Linse: "groesser" | "kleiner" | "gleich" (Bild größer, kleiner, gleich groß wie der Gegenstand; der Schirm folgt dem scharfen Bild), "scharf" (Schirm
 * so schieben, dass das Bild scharf ist), "lupe" (Gegenstand innerhalb der Brennweite). Loch: "scharf" (kleines Loch, scharfes Bild), "hell" (großes Loch,
 * helles Bild), "groesser" | "kleiner" | "gleich" (Bildgröße durch Schirm oder Gegenstand). regler = was verschoben werden darf.
 * folgt = Schirm folgt dem scharfen Bild (Linse; Standard: außer bei "scharf"). tol = Toleranz (Bildgrößenverhältnis bei „gleich“, Standard 0,12).
 */
export interface OptikbankGap {
  gap: "optikbank";
  modus: "einstellen";
  szene: OptikbankSzene;
  ziel: "groesser" | "kleiner" | "gleich" | "scharf" | "lupe" | "hell";
  regler: OptikbankRegler[];
  folgt?: boolean;
  tol?: number;
}

/** Knoten der Optikbank: Lücke in draw, oder Versuch zum Ausprobieren (szene, regler, folgt; nichts wird gespeichert oder geprüft) */
export interface OptikbankContent {
  t: "optikbank";
  szene?: OptikbankSzene;
  regler?: OptikbankRegler[];
  folgt?: boolean;
  /** Ausgangslage zum Vermuten: ohne Strahlen und ohne Bildbeschreibung, damit die Vermutung nicht verraten wird */
  stumm?: boolean;
  draw?: OptikbankGap;
  caption?: string;
}

// ---------------------------------------------------------------------------
// Elektromagnet (Format „elektromagnet“, Klasse 5): Spule, Eisenkern, Batterien, Schalter und Büroklammern

/**
 * Szene des Elektromagneten: Startwerte. windungen 50 bis 400 in Schritten von 50, batterien 1 bis 3, kern = Eisenkern in der Spule,
 * an = Schalter geschlossen (Standard: geschlossen). Die Zahl der angezogenen Büroklammern wird qualitativ aus Windungen, Batterien und Kern berechnet.
 */
export interface ElektromagnetSzene {
  windungen: number;
  batterien: number;
  kern: boolean;
  an?: boolean;
}

export type ElektromagnetRegler = "windungen" | "batterien" | "kern" | "schalter";

/**
 * Elektromagnet-Lücke. modus "einstellen": Das Kind stellt mit den Reglern ein, bis ziel eintritt. ziel "mindestens": mindestens n Büroklammern
 * hängen (Schalter geschlossen), dabei höchstens maxWindungen Windungen, höchstens maxBatterien Batterien und, falls kern angegeben, mit (true)
 * oder ohne (false) Eisenkern; "aus": der Elektromagnet lässt alle Büroklammern los (Schalter geöffnet). regler = was verstellt werden darf.
 * modus "ablesen": Die Szene steht fest, das Kind zählt die hängenden Büroklammern und gibt die Zahl an (Messreihe).
 */
export interface ElektromagnetGap {
  gap: "elektromagnet";
  modus: "einstellen" | "ablesen";
  szene: ElektromagnetSzene;
  ziel?: "mindestens" | "aus";
  n?: number;
  maxWindungen?: number;
  maxBatterien?: number;
  kern?: boolean;
  regler?: ElektromagnetRegler[];
}

/** Knoten des Elektromagneten: Lücke in draw, oder Versuch zum Ausprobieren (szene, regler; nichts wird gespeichert oder geprüft) */
export interface ElektromagnetContent {
  t: "elektromagnet";
  szene?: ElektromagnetSzene;
  regler?: ElektromagnetRegler[];
  draw?: ElektromagnetGap;
  caption?: string;
}

// ---------------------------------------------------------------------------
// Lampenrätsel (Format „lampenraetsel“, Klasse 5)

/** Schaltung als Reihen-Parallel-Netz: Lampe (Nummer 1 …), Reihenschaltung oder Parallelschaltung von Gliedern */
export type LampenNetz = { lampe: number } | { reihe: LampenNetz[] } | { parallel: LampenNetz[] };

/**
 * Lampenrätsel (ohne Lücke). ansicht "brett": Lampen auf einem Brett, die Leitungen liegen verdeckt darunter; Antippen dreht eine Lampe heraus
 * bzw. wieder hinein, die übrigen Lampen leuchten nach dem Netz (content/physik/lampen.ts). Das Ausprobieren wird nicht gespeichert; geprüft wird
 * die Frage danach (Auswahl mit Schaltplan-Kärtchen, Lückensatz). ansicht "plan": Schaltplan des Netzes mit Batterie (Kärtchen, Lösungsweg).
 */
export interface LampenContent {
  t: "lampen";
  netz: LampenNetz;
  ansicht: "brett" | "plan";
  caption?: string;
}

/**
 * Optik-Bild (ohne Lücke, Physik Klasse 5): Zeichnung zu Auge, Fotoapparat, Lochkamera oder Prisma.
 * marken = Buchstaben A, B, C … an den Teilen (für Zuordnungen). regler: bei "auge" ein Regler „Helligkeit“ (die Pupille wird kleiner oder größer und
 * das Bild auf der Netzhaut heller oder dunkler), bei "foto" ein Regler „Blende“. start = Anfangsstand des Reglers (0 bis 1).
 * lochkamera: loch "klein" | "mittel" | "gross" | "fehlt", wand "dicht" | "durchsichtig", schirm "pergament" | "fehlt".
 * spiegel: ebener Spiegel mit Lot, einfallendem und reflektiertem Strahl (alpha, zeige, seite), Winkelmesser (messen), Marken (zielMarken) oder
 * drehbarer Spiegel mit Zielscheibe (regler, neigung, ziel). streuung: Lichtbündel an einer Fläche, start = Rauheit 0 (glatt) bis 1 (rau), mit regler
 * verstellbar. brechung: variante "strohhalm" (Strohhalm im Wasserglas, wirkt geknickt). regenbogen: variante "bogen" (Sonne, Regen, Beobachter) oder
 * "tropfen" (Weg des Lichts im Regentropfen).
 * prisma: variante "zerlegen" (weißes Licht wird zum Spektrum), "zurueck" (ein zweites Prisma führt es wieder zu Weiß zusammen), "linse" (eine
 * Sammellinse bündelt das Spektrum zu Weiß), "gruen" (grünes Licht bleibt grün).
 */
export interface OptikbildContent {
  t: "optikbild";
  motiv: "auge" | "foto" | "lochkamera" | "prisma" | "spiegel" | "streuung" | "brechung" | "regenbogen";
  marken?: boolean;
  /** beim Auge: Teile mit ihrem Namen beschriften (statt mit Buchstaben) */
  beschriftet?: boolean;
  regler?: boolean;
  start?: number;
  loch?: "klein" | "mittel" | "gross" | "fehlt";
  wand?: "dicht" | "durchsichtig";
  schirm?: "pergament" | "fehlt";
  variante?: "zerlegen" | "zurueck" | "linse" | "gruen" | "bogen" | "tropfen" | "strohhalm";
  /** spiegel: Einfallswinkel zum Lot in Grad (0 bis 80); der einfallende Strahl kommt von seite (Standard links) */
  alpha?: number;
  seite?: "links" | "rechts";
  /** spiegel: welche Strahlen gezeichnet sind (Standard beide); Winkelmesser (Skala zum Lot) um den Auftreffpunkt */
  zeige?: "ein" | "aus" | "beide";
  messen?: boolean;
  /** spiegel: Marken A, B, C auf der Seite des nicht gezeigten Strahls, bei den Winkeln (zum Lot) in Grad */
  zielMarken?: number[];
  /** spiegel mit regler: Spiegel drehen (Regler und Ziehen am Spiegel), neigung = Anfangsdrehung in Grad (negativ = linksherum), ziel = Zielscheibe auf der Gegenseite beim Winkel (zum Lot) in Grad */
  neigung?: number;
  ziel?: number;
  caption?: string;
}

/**
 * Magnet-Szene (ohne Lücke, Physik Klasse 5, content/physik/magnetszene.ts). Nichts davon wird gespeichert oder geprüft; geprüft wird die Frage danach.
 * abstand: Magnet über zwölf Büroklammern, staerke = Zahl der Klammern, die bei Berührung hängen (4 bis 12), abstand = Startabstand in cm (0 bis 6),
 *   regler = Regler und Ziehen am Magneten erlaubt, vergleich = Stärke eines zweiten Magneten (B) daneben beim selben Abstand.
 * rose: Kompassrose mit Norden oben, pfeil = Richtung eines Pfeils in Grad im Uhrzeigersinn von Norden (Vielfache von 45), namen = alle Himmelsrichtungen
 *   beschriftet (sonst nur N), achter = auch Nordosten usw.
 * karte: Karte mit Norden oben auf einem Gitter (x nach Osten, y nach Süden), orte, standort, marken A, B, C, weg (Linienzug) und Rose.
 * kompass: Kompass mit Nadel (Grad im Uhrzeigersinn von Norden) und einem Gegenstand daneben (stoert = lenkt die Nadel ab).
 * streichen: Nagel (Kopf links, Spitze rechts), ein Magnet streicht mit seinem Pol (pol) zur Spitze oder zum Kopf.
 * probe: Magnet zum Ausprobieren: Gegenstände (dinge = Namen, siehe MAGNET_DINGE in physik/magnetszene.ts) liegen auf dem Tisch, Antippen hält den Magneten
 *   darüber (angezogen: der Gegenstand springt hoch), unter jedem getesteten Gegenstand steht das Ergebnis. Nichts wird gespeichert.
 * durch: Aufbau „Wirkt der Magnet hindurch?“: Magnet oben, eine Platte (platte = Schlüssel aus MAGNET_PLATTEN) in der Mitte, ein Gegenstand (ding = Name)
 *   darunter; haengt = der Gegenstand klebt unter der Platte (sonst liegt er unten).
 * aufbau: Kompass von oben mit beschrifteten Teilen (Magnetnadel, Windrose, Gehäuse, Glasdeckel, Lagerung, Ablesemarke); teile = nur diese Beschriftungen (sonst alle).
 */
export type MagnetszeneSzene =
  | { art: "abstand"; staerke: number; abstand: number; regler?: boolean; vergleich?: number }
  | { art: "rose"; pfeil?: number; namen?: boolean; achter?: boolean }
  | { art: "karte"; orte: { name: string; x: number; y: number }[]; standort?: { x: number; y: number }; marken?: { x: number; y: number; text: string }[]; weg?: { x: number; y: number }[]; rose?: boolean }
  | { art: "kompass"; nadel: number; gegenstand?: { name: string; stoert: boolean }; titel?: string }
  | { art: "streichen"; pol: "N" | "S"; richtung: "spitze" | "kopf" }
  | { art: "probe"; dinge: string[] }
  | { art: "durch"; platte: string; ding: string; haengt?: boolean }
  | { art: "aufbau"; teile?: string[] };

export interface MagnetszeneContent {
  t: "magnetszene";
  szene: MagnetszeneSzene;
  caption?: string;
}

// ---------------------------------------------------------------------------
// Strombilder (Klasse 5, Kapitel Stromkreise)

/** Quelle als Zeichnung mit Spannungsangabe (wert = Angabe im Bild; ohne Wert nur das Bild) */
export type StromQuelleArt = "mignon" | "flach" | "block" | "knopf" | "steckdose" | "dynamo";

/**
 * Bilder ohne Lücke, rein anschaulich (content/physik/strombild.ts, ui/content/strombild.tsx). Das Ausprobieren wird nicht gespeichert.
 * tester: Leitfähigkeitstester; ein Stoff aus stoffe (Kennungen) wird zwischen die Klemmen gelegt (Antippen), die Lampe leuchtet oder nicht; probe = vorgewählter Stoff.
 * kreis: Modell des Stromkreises (Autobahn oder Wasser) mit Antrieb, Verbraucher und Sperre; Antippen der Sperre öffnet und schließt (offen = anfangs gesperrt).
 * schalter: Schalter (bleibt in der Stellung) und Taster (nur beim Drücken) mit Lampe; typ "beide" zeigt beide nebeneinander.
 * sicherung: Steckdosenleiste, Regler für die Zahl der eingeschalteten Geräte und eine Schmelzsicherung, deren Draht bei zu vielen Geräten durchbrennt.
 * quelle: Zeichnung einer Quelle, mit wert = false ohne Spannungsangabe. schild: Typenschild mit Titel und Zeilen (Angabe, Wert).
 * foto: gezeichneter Aufbau wie auf einem Foto (Lampe mit Flachbatterie und Schalter, Lampe und Batterie mit zwei verschieden langen Kabeln, Motor mit Schalter), damit Foto und Schaltplan nebeneinander stehen; offen = Schalter offen.
 * klingel: Bildfolge der elektrischen Klingel in fünf Bildern (schritt = Startbild 0 bis 4); Weiter, Zurück, Abspielen.
 * bauteile: Stromkreis aus Quelle, Verbraucher, Schalter und Leitung; ohne fehlt antippbar mit Namen, mit fehlt (0 Quelle, 1 Verbraucher, 2 Schalter, 3 Leitung) ohne dieses Bauteil, aber ohne Markierung.
 * wirkung: Versuch zur Stromwirkung: draht (dünner und dicker Draht im Stromkreis, der dünne glüht) oder kompass (Nadel neben stromdurchflossenem Draht oder Spule).
 */
export type StromBild =
  | { art: "tester"; stoffe: string[]; probe?: string }
  | { art: "kreis"; modell: "auto" | "wasser"; offen?: boolean }
  | { art: "schalter"; typ: "schalter" | "taster" | "beide" }
  | { art: "sicherung"; geraete?: number }
  | { art: "quelle"; quelle: StromQuelleArt; wert?: boolean }
  | { art: "schild"; titel: string; zeilen: [string, string][] }
  | { art: "foto"; aufbau: "lampe" | "kabel" | "motor"; offen?: boolean }
  | { art: "klingel"; schritt?: number }
  | { art: "bauteile"; geraet?: "lampe" | "motor" | "klingel"; fehlt?: 0 | 1 | 2 | 3 }
  | { art: "wirkung"; versuch: "draht" | "kompass"; spule?: boolean };

export interface StromBildContent {
  t: "strombild";
  bild: StromBild;
  caption?: string;
}

// ---------------------------------------------------------------------------
// Energieflussbild mit Bandbreiten (Format „sankey“, Klasse 7) und Typenschild

/**
 * Band im Energieflussbild: wert bestimmt die Breite (nur das Verhältnis zählt, Einheit steht in SankeyBild.einheit), art die Farbe der Energieart
 * (ohne art grau), umgebung = geht an die Umgebung (gestrichelter Rand, immer die nicht nutzbare Energie), verdeckt = Beschriftung ohne Zahl (für die Zahlenlücke).
 */
export interface SankeyBand {
  name: string;
  wert: number;
  art?: EnergyForm;
  umgebung?: boolean;
  verdeckt?: boolean;
}

/**
 * Energieflussbild: ein Eingang links (Name, Energieart), Bänder verzweigen nach rechts; die Summe der Bänder ist der Eingang.
 * werte: Zahlen an Eingang und Bändern anzeigen (mit einheit "J" | "kJ" | "MJ" | "%"), sonst nur Namen.
 * titel: Überschrift über dem Bild (z. B. „Energie für das Haus in einem Jahr“).
 */
export interface SankeyBild {
  eingang: { name: string; art?: EnergyForm };
  baender: SankeyBand[];
  werte?: boolean;
  einheit?: "J" | "kJ" | "MJ" | "%" | "W";
  titel?: string;
  /** Wert, dem die volle Bildhöhe entspricht (Standard: die Summe); gleicher Wert in Vergleichsbildern = gleicher Maßstab, ein kleinerer Eingang wird kürzer gezeichnet */
  bezug?: number;
}

/**
 * Lücke zum Energieflussbild. modus "waehlen": Band oder Bänder antippen. ziel: "breitestes", "schmalstes", "umgebung" (alle Bänder, die an die
 * Umgebung gehen) oder "auswahl" (richtig = Indizes der gesuchten Bänder in bild.baender). modus "zahl": das Band mit verdeckt: true hat keine Zahl,
 * das Kind tippt sie ein (Eingang minus die anderen Bänder), bild.werte und bild.einheit müssen gesetzt sein; Toleranz in Einheiten (Standard 0).
 */
export interface SankeyGap {
  gap: "sankey";
  modus: "waehlen" | "zahl";
  bild: SankeyBild;
  ziel?: "breitestes" | "schmalstes" | "umgebung" | "auswahl";
  richtig?: number[];
  /** Hinweiswort für Meldungen, was gesucht ist („das Band für die Heizung“); sonst aus dem Ziel */
  gesucht?: string;
  toleranz?: number;
}

/**
 * Knoten für das Energieflussbild: Lücke in draw, oder nur Anzeige (bild), z. B. als Karte in choice.cards; hervor = Bänder, die markiert werden (Index).
 * kompakt: schmale Fassung (Name des Eingangs über dem Bild), für Karten.
 */
export interface SankeyContent {
  t: "sankey";
  draw?: SankeyGap;
  bild?: SankeyBild;
  hervor?: number[];
  kompakt?: boolean;
  caption?: string;
}

/**
 * Typenschild (ohne Lücke): Geräteschild mit Hersteller (Fantasiename), Gerät, Modell und Leistungsangabe (wert in W oder kW), dazu weitere Aufschriften
 * (z. B. Spannung „230 V ~ 50 Hz“) als bloßer Text. wort: Wort vor der Leistung („Leistung“, „Nennleistung“, „Anschlusswert“, Standard „Leistung“).
 * material: "metall" (gebürstetes Blech) oder "aufkleber" (weiß). zeichen: Prüfzeichen als kleine Bilder.
 * ohneLeistung: Schild ohne Leistungsangabe (die Angabe fehlt), falls ein Gerät keine hat.
 */
export interface TypenschildContent {
  t: "typenschild";
  geraet: string;
  hersteller: string;
  modell?: string;
  leistung?: { wert: number; einheit: "W" | "kW" };
  wort?: string;
  weitere?: [string, string][];
  material?: "metall" | "aufkleber";
  zeichen?: ("ce" | "isoliert" | "tonne")[];
  caption?: string;
}

/** Knoten für das Freitext-Feld; die Lücke steht in draw (wie bei kaestchen) */
export interface FreitextContent {
  t: "freitext";
  draw: FreitextGap;
}

/**
 * KI-Freitext mit ganzem Satz (Physik): A „Sag es in einem Satz“ (art wandler) und B „Wo ist die Energie geblieben?“ (art erhaltung).
 * Die KI zieht nur Merkmale aus dem Satz; der Server baut die Musterlösung aus aufgabe (Art + Kennung) und vergleicht deterministisch.
 * bausteine = Rückfall ohne KI (Satz aus Bausteinen zum Antippen, immer lösbar). Die Prüfung der Lücke liest nur das Urteil `ruling`.
 */
export interface KisatzGap {
  gap: "kisatz";
  aufgabe: SatzAufgabe;
  bausteine: Bausteine;
  label?: string;
}

/** Knoten für das Satz-Feld; die Lücke steht in draw (wie bei freitext) */
export interface KisatzContent {
  t: "kisatz";
  draw: KisatzGap;
}

/**
 * Kästchenstreifen (Physik): n Kästchen in einer Reihe (umbrechend). Anzeige mit cells (von links; null = leer) oder
 * Eingabe mit draw: Tippen schaltet gelb → rot → leer. legend = Legende darunter (Standard an); title über dem Streifen.
 * Die Zahl der Kästchen steht in draw.n bzw. n (Anzeige ohne cells) bzw. ist cells.length.
 */
export interface KaestchenContent {
  t: "kaestchen";
  n?: number;
  title?: string;
  cells?: (KaestchenFarbe | null)[];
  draw?: KaestchenGap;
  legend?: boolean;
}

/**
 * Simulation einer Bewegungsszene (Physik, aus dem Bewegungslabor): skatepark, pendel (Fadenpendel), flummi, trampolin, federpendel,
 * achterbahn (mit Looping) oder kugelbahn (Murmelbahn mit Batterie, Skala 15). Mit Zollstock und den Stellen A–E bzw. 1–6;
 * abspielen/pausieren, Zeitlupe, „zu A“ … springen, an den Stellen anhalten. Nur Darstellung: zählt nicht zum Fingerabdruck.
 * friction = Reibung („wie in echt“, Konto T wächst); heatmap = Knopf „Wärmebild“; showKonten = Säulen laufen daneben mit
 * (in Übungen zeichnet das Kind sie meist selbst: aus lassen); focus = Stelle, an der die Szene steht und die hervorgehoben ist;
 * stops = „an den Stellen anhalten“ ist anfangs an; marks = Plaketten zeigen (Standard an); startHeight/startAdjust = Achterbahn
 * (Starthöhe 3 bis 9, Regler); battery/inside = Murmelbahn (Batterie eingelegt, Blick in den Sockel).
 * startHeight gilt auch für Skatepark, Pendel, Flummi und Trampolin: Start in dieser Höhe (Kästchen, höchstens die Standardhöhe 8) aus der Ruhe,
 * die Stellen A–E bleiben an ihrem Ort (SimOptions in physik/sims). noPlay = nur Anzeige und Zollstock, ohne Knöpfe zum Abspielen (Vorhersage).
 */
export interface BewegungContent {
  t: "bewegung";
  scene: SceneId;
  friction?: boolean;
  heatmap?: boolean;
  showKonten?: boolean;
  focus?: string;
  stops?: boolean;
  marks?: boolean;
  startHeight?: number;
  startAdjust?: boolean;
  noPlay?: boolean;
  /** false = keine Statuszeile unter der Szene (z. B. wenn die Frage die Stelle selbst ist). Nur Darstellung. */
  status?: boolean;
  battery?: boolean;
  inside?: boolean;
  caption?: string;
}

// ---------------------------------------------------------------------------
// Physik: Energiekette bauen (Übung kette-bauen)

/** Eine Phase eines Speichers: was er in dieser Phase aufnimmt und abgibt (Laden: A → S, Abgeben: S → A) */
export interface KettenPhase { nimmt: EnergyForm; gibt: EnergyForm }

/**
 * Karte im Vorrat. Wandler (Standard): nimmt eine Energieart auf und gibt eine ab. Speicher mit `phasen`: zwei Karten-Hälften
 * auf zwei Plätzen nebeneinander (Laden, dann Abgeben), dazwischen steht die gespeicherte Energieart. `speicher: true` ohne
 * `phasen` ist ein Speicher auf einem Platz (z. B. die Batterie: nimmt chemische Energie auf, gibt elektrische ab).
 * Die Regeln stehen in der Aufgabe selbst, damit alte Protokolle gleich bewertet bleiben.
 */
export interface KettenKarte {
  /** Kennung (steht in KettenbauInput.slots) */
  id: string;
  /** Name auf der Karte („Elektromotor“); das Bild kommt aus dem Namen (geraete.ts) oder aus picture */
  name: string;
  det: "der" | "die" | "das";
  /** Bildkennung wie FlowBox.picture; "" = kein Bild */
  picture?: string;
  nimmt?: EnergyForm;
  gibt?: EnergyForm;
  /** Speicher auf zwei Plätzen: [Laden: A → S, Abgeben: S → A] */
  phasen?: [KettenPhase, KettenPhase];
  /** Doppelrand (Speicher); bei phasen immer */
  speicher?: boolean;
}

/**
 * Energiekette bauen (Eingabe): Anfang und Ziel stehen fest, die Plätze dazwischen füllt das Kind mit Karten. Geprüft wird nach Regeln
 * (jedes Gerät nimmt auf, was davor ankommt; das letzte gibt das Ziel ab), nicht gegen eine feste Kette. `answer` ist nur die Musterlösung.
 * - places: Zahl der Plätze (ein Speicher belegt zwei nebeneinander); fest: Karten, die schon liegen (nicht änderbar);
 *   doppel: erster Platz eines markierten Doppelplatzes, der nur dem Speicher gehört; leer: so viele Plätze dürfen leer bleiben
 *   (leere Plätze werden übersprungen, die Pfeile davor und danach verbinden sich); maxWandler: höchstens so viele Wandler (ein Speicher zählt als einer).
 * - pfeile: "auto" = die Pfeile beschriften sich selbst (Stufe 1), "kind" = das Kind beschriftet sie (zuerst erscheinen die Chips,
 *   wenn alle Plätze belegt sind).
 * - ablenker: Karten, die in keiner richtigen Kette vorkommen dürfen (prüft der Selbsttest).
 */
export interface KettenbauGap {
  gap: "kettenbau";
  start: EnergyForm;
  ziel: EnergyForm;
  places: number;
  fest?: (string | null)[];
  doppel?: number;
  leer?: number;
  maxWandler?: number;
  pfeile: "auto" | "kind";
  karten: KettenKarte[];
  ablenker?: string[];
  /** Musterlösung (Lösung zeigen): eine der richtigen Ketten */
  answer: { slots: (string | null)[]; arrows: (EnergyForm | null)[] };
  /** erster Besuch: kurze Vorführung ("zug" = Karte gleitet auf den Platz, "speicher" = Speicher auf den Doppelplatz); nur Darstellung */
  demo?: "zug" | "speicher";
}

/** Energiekette bauen (Physik): Anfang, Plätze, Ziel und der Kartenvorrat darunter (draw ist die Eingabe) */
export interface KettenbauContent {
  t: "kettenbau";
  /** „Die Sonne scheint.“ */
  startText: string;
  /** „Am Ende soll ein Ventilator Wind machen.“ */
  zielText: string;
  /** kleine Hinweise über der Kette („Karten mit Doppelrand sind Speicher.“, „Ein Platz darf leer bleiben.“) */
  hinweise?: string[];
  draw: KettenbauGap;
}

/**
 * Boxplot(s) (Klasse 11) an einer gemeinsamen Zahlengerade axis (min…max, Beschriftung alle step).
 * plots = angezeigte Boxplots (von oben nach unten); outliers = einzelne Punkte außerhalb der Antennen.
 * draw = das Kind zieht fünf Marken (Min, Q₁, Median, Q₃, Max) auf die Zahlengerade, ohne Zahlanzeige; der Boxplot entsteht
 * daraus und erscheint als letzte Zeile unter plots.
 */
export interface BoxplotContent {
  t: "boxplot";
  axis: { min: number; max: number; step: number; label?: string };
  plots?: BoxplotStats[];
  draw?: BoxplotGap;
}

export interface BoxplotStats {
  label?: string;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  outliers?: number[];
  /** Rolle der Reihe (Standard: 1. g1 blau, 2. g2 orange); alt: green = g1 */
  color?: "green" | "coral" | DrawColor;
}

/** Boxplot zeichnen: answer = die fünf Werte (auf dem Raster snap, Standard axis.step); outliers werden als feste Punkte gezeigt; label = Name der Zeile */
export interface BoxplotGap {
  gap: "boxplot";
  answer: { min: number; q1: number; median: number; q3: number; max: number };
  outliers?: number[];
  label?: string;
  snap?: number;
  tolerance?: number;
}

/**
 * Kreisdiagramm einstellen (Grenzen ziehen): answer = Winkel der Teile in Grad (Summe 360), Rastung snap in Grad
 * (Standard: 18 bei Prozentskala, 10 bei Gradskala, sonst 5; Pfeiltasten gehen um snap).
 * scale = Skala am Kreisrand: "percent" (Striche alle 5 %, länger alle 25 %) oder "degree" (Striche alle 10°, länger alle 30°/90°).
 * live = beim Ziehen steht in jedem Teil sein Wert (Prozent bei Prozentskala, sonst Grad); kleine Teile außen mit Linie.
 */
export interface PieGap {
  gap: "pie";
  answer: number[];
  snap?: number;
  tolerance?: number;
  scale?: "percent" | "degree";
  live?: boolean;
}

/** Streifendiagramm einstellen: answer in Prozent (Summe 100), Prozentskala darunter; live = Prozentwert jedes Teils im Streifen */
export interface StripGap {
  gap: "strip";
  answer: number[];
  snap?: number;
  tolerance?: number;
  live?: boolean;
}

/**
 * Farben für Diagrammteile, Glücksrad, Kugeln: cat1…cat6 = Kategorienfarben (orange, hellblau, blau, gelb, rosa, grau; ohne Angabe
 * der Reihe nach). Benannte Farben (green, coral = „rot“, blue …) nur, wenn der Aufgabentext die Farbe nennt.
 */
export type PartColor = "cat1" | "cat2" | "cat3" | "cat4" | "cat5" | "cat6" | "green" | "coral" | "blue" | "yellow" | "purple" | "gray" | "white" | "black";

/** Form des Ganzen im Anteilmodell: Balken (Leiste), Strecke (Linie mit Teilstrichen), Kreis, Rechteck (Fläche/Raster) */
export type ShareShape = "bar" | "line" | "circle" | "rect";

/** Abschnitt im Anteilmodell: n Einheiten, unmittelbar nach dem vorigen */
export interface ShareSeg {
  n: number;
  /** Standard: der Reihe nach */
  color?: PartColor;
  /** Text im Teil, z. B. "1/6" oder "?" (zu schmale Teile lassen ihn weg) */
  text?: string;
  /** Text in jedem einzelnen Teil des Abschnitts (braucht parts), z. B. "3 l" – zeigt „ein Teil = …“ */
  unitText?: string;
  /** Name beim Teil: unter Balken/Strecke/Rechteck, beim Kreis in der Legende */
  label?: string;
  /** offener Teil (gestrichelt, ungefärbt): Rest oder Gesuchtes */
  open?: boolean;
}

/** Klammer über (top, Standard) oder unter (bottom) einem Stück des Ganzen; from/to in Einheiten (Standard: ganz) */
export interface ShareBrace { from?: number; to?: number; label: string; side?: "top" | "bottom" }

/** ganze Spalten oder Zeilen eines Rechteck-Rasters färben (Bruch von Bruch); Überlagerung wird dunkler */
export interface ShareBand { dir: "col" | "row"; from?: number; n: number; color?: PartColor; /** Beschriftung: Spalten oben, Zeilen rechts vom Raster */ label?: string }

/**
 * Ein Ganzes. total = Größe in Einheiten (Standard: parts, cols·rows oder Summe der segs).
 * parts = Hilfsteilung in n gleiche Teile (Striche); ohne parts bleibt das Ganze ungeteilt.
 * segs liegen nacheinander ab Anfang; Rest bleibt leer. Rechteck mit cols+rows: segs füllen Kästchen zeilenweise.
 */
export type ShareLook = "pizza" | "kuchen" | "melone" | "pfannkuchen" | "schoko" | "lasagne" | "beet";

export interface ShareWhole {
  label?: string;
  total?: number;
  parts?: number;
  cols?: number;
  rows?: number;
  segs?: ShareSeg[];
  bands?: ShareBand[];
  braces?: ShareBrace[];
  /** Maßzahlen unter Balken/Strecke an Stellen (in Einheiten) mit Strich */
  marks?: { at: number; label: string }[];
  /** Bild statt Fläche (public/anteil/<look>.webp, von oben): Kreis "pizza" | "kuchen" | "melone" | "pfannkuchen", Raster "schoko"
   *  (ein Stück je Kästchen) oder "lasagne" (ein Bild, Raster darüber), Rechteck ohne Raster "beet" – Teile färben das Bild ein */
  look?: ShareLook;
  /** nur Kreis mit look: Bild nur in den Abschnitten (Rest einer Pizza), der Rest bleibt leer gestrichelt */
  lookRest?: boolean;
  /** nur Raster: Linien dieser Richtung weglassen, z. B. in der Aufgabe nur die Drittel (Halbieren erst im Lösungsweg) */
  hide?: "rows" | "cols";
}

/**
 * Gittermethode (schriftliche Multiplikation, Verfahren mul=gitter): Faktor a oben (Ziffern von links), b rechts (Ziffern
 * von oben). cells[i][j] = Produkt der Ziffer i von b mit der Ziffer j von a, aufgeteilt in Zehner (Dreieck oben links) und
 * Einer (unten rechts). diag[k] = Ergebnisziffer der Diagonale k (k = 0: rechts unten, die Einer), carries[k] = Übertrag in
 * die Diagonale k (klein). Zellen wie beim Rechengitter: Ziffer als Text, Lücke (NumberGap) oder null (leer).
 * verfahren/entry wie bei "column" (Eingabereihenfolge: [Bereich, Index] – Bereich legt die Anzeige fest).
 */
export interface LatticeContent {
  t: "lattice";
  a: number;
  b: number;
  cells: { tens: string | NumberGap | null; ones: string | NumberGap | null }[][];
  diag: (string | NumberGap | null)[];
  carries?: (string | NumberGap | null)[];
  verfahren?: string;
  entry?: [number, number][];
  /** Aufbau-Gitter zum Selbermachen (PLAN-SCHRIFTLICH-DYNAMISCH P4): Kästchen und Überträge sind Notizen mit Musterwert (Stufe 1: Kästchen geprüft), Pflicht sind die Ziffern am Rand */
  build?: true;
  /** Folgefehler am Rand: passt eine Randziffer zu den Kästchen und Überträgen des Kindes, ist sie nur eine Anmerkung */
  follow?: "mul";
}

/** eine Waagschale: Päckchen (Variable) und Gewichtsstücke (Zahl oder Text) */
export interface BalancePan {
  boxes?: number;
  weights?: (number | string)[];
}

/** Ein Schritt: Anweisung + Inhalt mit Lücken. Zwei Versuche, dann Lösung. */
export interface Step {
  instruction: string;
  /** Fingerabdruck (taskKey): frühere Fassung der Anweisung, wenn nur der Wortlaut verbessert wurde (unsichtbar, nur in taskKey) */
  keyInstruction?: string;
  /** Einfügen aus der Zwischenablage in alle Zahlenfelder des Schritts (wie NumberGap.paste) */
  paste?: boolean;
  /**
   * Bedingter Schritt: nur zeigen, wenn in Schritt `step` (früher) die Auswahl-Lücke Nr. `gap` (Standard 0, choice oder
   * select) einen der Werte `equals` (Options-Indizes) hat – z. B. nur nach „falsch“. Sonst übersprungen (zählt als erledigt).
   */
  showIf?: { step: number; gap?: number; equals: number[] };
  content: Content[];
  hint: string;
  /**
   * Tipp Stufe 1 nach dem ersten Fehlversuch: der erste Rechenschritt mit den Zahlen der Aufgabe, nie die gesuchte Zahl.
   * Fehlt das Feld, bleibt der Tipp wie bisher. Zählt nicht zum Fingerabdruck.
   */
  hintRetry?: string;
  /** kurzer Lösungsweg (die ausgefüllte Darstellung zeigt die App selbst) */
  explanation: string;
  /** Tipp Stufe 2 („Noch ein Tipp“): ein Bild OHNE Lücken und ohne Lösung (optional; sonst ggf. ein Bild aus den Fehlern) */
  hintShow?: Content[];
  /**
   * Ausführlicher Lösungsweg Schritt für Schritt (ersetzt in der Anzeige „Rechenweg“ die kurze explanation):
   * jede Zeile ein Gedankenschritt mit den konkreten Zahlen, optional mit einer Darstellung ohne Lücken.
   */
  worked?: WorkedLine[];
  /**
   * Gesamtlösung (Knopf nach Abschluss einer mehrschrittigen Aufgabe): dieser Schritt und die `steps - 1` folgenden stehen
   * dort als EINE durchgehende Formel (z. B. Umformungskette) statt je einem Lösungsweg. Zählt nicht zum Aufgaben-Schlüssel.
   */
  fullWay?: { math: string; steps: number; title?: string };
}

/** Eine Zeile des ausführlichen Lösungswegs. */
export interface WorkedLine {
  /** kurzer Titel der Zeile (Spalte „Was ich mache“), z. B. „Rundungsstelle finden“, „Zehner“ */
  title?: string;
  /** Erklärsatz (wie andere Texte: **fett** erlaubt) */
  text: string;
  /** Rechnung(en) für die Spalte „Rechnung / Bild“, je Eintrag eine Zeile, z. B. ["8 ≥ 5 → aufrunden", "4 + 1 = 5"] */
  calc?: string[];
  /** optionale Darstellung zu dieser Zeile, OHNE Lücken – z. B. ausgefüllte Stellenwerttafel, Zahlenstrahl mit Marken, Rechenschema */
  show?: Content[];
  /** Formel (TeX-Teilmenge, ohne Lücken) für die Spalte „Rechnung“, z. B. eine ausgerichtete Umformungskette; steht unter calc */
  math?: string;
}

/** Eine konkrete Aufgabe (aus einem Generator). */
export interface Task {
  blockId: string;
  level: Level;
  /** optionale Einleitung/Situation über allen Schritten (ohne Lücken) */
  intro?: Content[];
  /** meist 1 Schritt; Stufe 1 darf Zwischenschritte abfragen */
  steps: Step[];
  /** Fingerabdruck („schon gesehen?“) – setzt generateTask automatisch */
  key: string;
  /** interner Kontextname für Varianz-Tests (z. B. "alltag: schulweg") */
  context?: string;
  /** nur Werkstatt-Übungen: Zufallsstart dieser Aufgabe – damit lässt sie sich (z. B. zu einer Meldung) genau neu erzeugen */
  seed?: number;
  /** eingebaute Übungen: Zustand des Zufallsgenerators vor dem Erzeugen (nicht im Fingerabdruck) – damit lässt sich dieselbe
   *  Aufgabe in einer späteren Fassung neu erzeugen („Vorher und jetzt“ bei Meldungen) */
  rngState?: number;
  /** nur Werkstatt-Übungen: Version der Vorlage, aus der die Aufgabe entstand (bleibt in pausierten Runden erhalten) */
  templateVersion?: number;
  /**
   * Verfahrenswahl (src/content/methods.ts): alle Fassungen der Aufgabe je Kombination der Rechenverfahren, z. B.
   * { "sub=ee": {…}, "sub=ae": {…} } – inklusive der Schlüssel-Fassung. Fehlt bei Aufgaben ohne verfahrensabhängige Teile.
   * Wird nicht protokolliert (TaskLog); key stammt immer aus der Schlüssel-Fassung.
   */
  alt?: Record<string, { intro?: Content[]; steps: Step[] }>;
  /** angezeigte Kombination (Schlüssel in alt), z. B. "sub=ae"; fehlt = Schlüssel-Fassung (alte Runden, Aufgaben ohne alt) */
  verfahren?: string;
}

/** Generator eines Blocks. */
export interface BlockDef {
  id: string;
  /** vorhandene Stufen, aufsteigend und lückenlos */
  levels: Level[];
  generate: (level: Level, rng: Rng) => Omit<Task, "blockId" | "level" | "key">;
  /** Werkstatt-Übungen: jede Aufgabe bekommt einen eigenen Zufallsstart (Task.seed), siehe registry.ts taskFromSeed */
  seeded?: boolean;
  /** Hilfsmittel je Stufe, nur bei Werkstatt-Übungen (eingebaute: tools-table.ts); fehlende Stufe = ohne */
  tools?: Partial<Record<Level, "none" | "wtr" | "cas">>;
}

// ---------------------------------------------------------------------------
// Antworten und Prüfung

/** Eingabe des Kindes je Lücke (in Reihenfolge von collectGaps). */
export type GapInput =
  | { kind: "number"; text: string }
  | { kind: "select"; index: number | null }
  | { kind: "bar"; value: number | null }
  | { kind: "point"; value: number | null }
  | { kind: "choice"; indices: number[] }
  | { kind: "sort"; order: number[] }
  | { kind: "match"; pairs: (number | null)[] }
  | { kind: "shade"; cells: Pt[] }
  | { kind: "gridpoint"; value: Pt | null }
  | { kind: "term"; text: string }
  | { kind: "equation"; text: string }
  | { kind: "interval"; text: string }
  /** Winkel in Grad gegen den Uhrzeigersinn */
  | { kind: "angle"; value: number | null }
  /** Anteile je Teil (Grad bzw. Prozent); null = noch nicht gezogen (gleich große Teile) */
  | { kind: "pie"; values: number[] | null }
  | { kind: "strip"; values: number[] | null }
  | { kind: "circle"; value: { center: Pt; r: number } | null }
  /** Anfasser eines gezogenen Graphen (in Reihenfolge, 0–2 gesetzt); level = Asymptote bei exp (null = noch bei 0) */
  | { kind: "curve"; points: Pt[]; level: number | null }
  /** Regler-Wert (null = noch nicht bewegt, steht auf dem Startwert) */
  | { kind: "slider"; value: number | null }
  /** Winkel des Punkts auf dem Einheitskreis in Grad */
  | { kind: "unitpoint"; value: number | null }
  /** Säulenhöhen je Klasse (null = nicht gesetzt) */
  | { kind: "hist"; values: (number | null)[] }
  /** fünf Marken (Min, Q₁, Median, Q₃, Max); null = noch nicht bewegt (Startlage) */
  | { kind: "boxplot"; values: number[] | null }
  /** Höhe je gezeichnetem Konto in Kästchen (null = nicht gesetzt, zählt wie 0) */
  | { kind: "konten"; values: (number | null)[] }
  /** Färbung der Kästchen von links: 0 = leer, 1 = gelb (Strahlungsenergie), 2 = rot (an die Umgebung) */
  | { kind: "kaestchen"; cells: number[] }
  /** Freitext „Nenne ein Gerät“: getippter Name, Urteil (fehlt bis zur Prüfung), warned = normalisierter Text, vor dem schon gewarnt wurde */
  | { kind: "freitext"; text: string; ruling?: FreitextRuling; warned?: string }
  /** KI-Freitext mit Satz: text = Satz des Kindes (bzw. aus den Bausteinen zusammengesetzt), wahl = gewählte Bausteine, ruling = Urteil (fehlt bis zur Prüfung) */
  | { kind: "kisatz"; text: string; wahl?: (string | null)[]; ruling?: SatzRuling; unklar?: boolean }
  /**
   * Energiekette bauen: slots = Karte (Kennung) je Platz, null = leer (ein Speicher steht auf zwei Plätzen nebeneinander);
   * arrows = Energieart je Pfeil, Pfeil i liegt vor Platz i, der letzte nach dem letzten Platz (null = unbeschriftet).
   */
  | { kind: "kettenbau"; slots: (string | null)[]; arrows: (EnergyForm | null)[] }
  /** Größe mit Einheit: Maßzahl und Einheit wie getippt */
  | { kind: "groesse"; value: string; unit: string }
  /** Formel umstellen: rechte Seite wie getippt */
  | { kind: "umstellen"; text: string }
  /** Kraftpfeile: gezeichnete Pfeile [x0, y0, x1, y1] in Kästchen je gesuchtem Pfeil (null = noch nicht gezeichnet), wahl = angetippte Pfeile (Paare kennzeichnen) */
  | { kind: "kraftpfeile"; pfeile: (PfeilEin | null)[]; wahl: number[] }
  /** Zeiger: gezeichnete Zeiger [x0, y0, x1, y1] je gesuchtem Zeiger (null = noch nicht gezeichnet) */
  | { kind: "zeiger"; pfeile: (PfeilEin | null)[] }
  /** Feldlinien: index = gewähltes Bild, richtung = Richtung je markierter Linie (0 = offen, 1 = wie gezeichnet, −1 = entgegen), winkel = Nadeln in Grad (null = noch nicht gedreht) */
  | { kind: "feldlinien"; index: number | null; richtung: (0 | 1 | -1)[]; winkel: (number | null)[] }
  /** Dreifinger-Regel: gewählte Raumrichtung (Index in RAUM_RICHTUNGEN) je gesuchter Größe, null = noch nicht gewählt */
  | { kind: "dreifinger"; wahl: (number | null)[] }
  /** Magnete: dreh[i] = Magnet i umgedreht; pole[k] = Beschriftung von gesucht[k] (0 leer, 1 Nordpol, 2 Südpol); wirkung[i] = Paar i, i+1 (0 leer, 1 anziehen, 2 abstoßen) */
  | { kind: "magnete"; dreh: boolean[]; pole: (0 | 1 | 2)[]; wirkung: (0 | 1 | 2)[] }
  /** Schatten: marken = gesetzte Höhen auf dem Schirm (höchstens zwei); lampe = x der verschobenen Lampe (null = nicht bewegt) */
  | { kind: "schatten"; marken: number[]; lampe: number | null }
  /** Sankey: wahl = angetippte Bänder (Index im Bild), zahl = getippte Zahl für das Band ohne Wert (leer = noch nichts) */
  | { kind: "sankey"; wahl: number[]; zahl: string }
  /** Ladung: striche = Zahl der Reibstriche; richtung = Vermutung (0 offen, 1 Elektronen vom ersten zum zweiten Körper, 2 umgekehrt); wirkung[i] = Paar i (0 leer, 1 anziehen, 2 abstoßen, 3 keine Kraft); zeichen[i] = Körper i (0 leer, 1 positiv, 2 negativ, 3 neutral) */
  | { kind: "ladung"; striche: number; richtung: 0 | 1 | 2; wirkung: (0 | 1 | 2 | 3)[]; zeichen: (0 | 1 | 2 | 3)[] }
  /** Mond: pos = Stellung des Mondes auf der Bahn (0 bis 7), null = noch nicht gestellt */
  | { kind: "mond"; pos: number | null }
  /** Elektronenkreis: pfeile[i] = Pfeil an der i-ten markierten Stelle (0 keiner, 1 in technischer Stromrichtung gezeichnet, 2 entgegen) */
  | { kind: "elektronenkreis"; pfeile: (0 | 1 | 2)[] }
  /** Optikbank: verschobene Werte (null = nicht bewegt, dann gilt der Startwert der Szene): g = Gegenstandsweite, s = Schirmweite, loch = Lochgröße */
  | { kind: "optikbank"; g: number | null; s: number | null; loch: number | null }
  /** Elektromagnet: verstellte Werte (null = nicht verstellt, dann gilt der Startwert der Szene): Windungen, Batterien, Eisenkern, Schalter geschlossen; antwort = abgelesene Zahl der Büroklammern (Modus „ablesen“) */
  | { kind: "elektromagnet"; windungen: number | null; batterien: number | null; kern: boolean | null; an: boolean | null; antwort: number | null }
  /**
   * Schaltplan: teile = Lage je Teil der Leiste (null = noch nicht gesetzt), drahte = Leitungen [Teil, Klemme, Teil, Klemme] im Gesamtnetz
   * (feste Teile des Aufbaus zuerst), wahl = angetippte Lampen (lesen, Index im Gesamtnetz), umgelegt = umgelegte Schalter bzw. herausgedrehte Lampen (stellen)
   */
  | { kind: "schaltplan"; teile: ({ x: number; y: number; dreh: 0 | 90 | 180 | 270 } | null)[]; drahte: [number, number, number, number][]; wahl: number[]; umgelegt: number[] }
  /** Strahlengang: gesetzte Eckpunkte je Lichtweg (Kästchen), punkte = angetippte Punkte (null = noch nicht gesetzt) */
  | { kind: "strahlengang"; wege: [number, number][][]; punkte: ([number, number] | null)[] }
  /**
   * Umformungskette: fertige Umformungen (steps) und die Entwürfe der Felder (op, line; field = Feld für das Tastenfeld).
   * note = letzte Rückmeldung am Feld; slips = abgelehnte Zeilen (Stufe 3) – die erste zählt als Fehlversuch.
   */
  | { kind: "eqchain"; steps: ChainStep[]; op: string; line: string; field: "op" | "line"; note?: ChainNote | null; slips?: number };

/** ok = richtig · remark = formal unfertig, kostet keinen Versuch · error = falsch · empty = noch leer */
/** why = ausführliche Erklärung zum Fehler (aufklappbar „Warum?“), aus mistakes[].why oder allgemein */
/** Fehler-/Anmerkungsverdikte tragen das ganze MistakeDetail des getroffenen Fehlers (tag, rule, next, nextShow, row, short) */
export type GapVerdict = { status: "ok"; /** Hinweis trotz richtig (z. B. „Runde auf Zehntel.“) */ note?: string; /** im Fehlversuch als richtig bestätigen (grün), z. B. der Rechenbefehl, wenn nur die neue Zeile falsch ist */ confirmed?: boolean } | ({ status: "remark"; message: string } & MistakeDetail) | ({ status: "error"; message?: string } & MistakeDetail) | ({ status: "empty"; message?: string } & MistakeDetail)
  /** nur Freitext: Urteil noch offen (Lehrkraft prüft nach) – kein Fehler, kein Lob, kein Erstversuch */
  | { status: "open"; message?: string };

// ---------------------------------------------------------------------------
// Stromkreis im Elektronenmodell (Format „elektronenkreis“, Klasse 7): Elektronen als Punkte, Energiestrom, Richtungspfeile

/**
 * Aufbau der Szene: eine Batterie (Pluspol oben links), ein Schalter und ein Verbraucher (last). zweite = zweiter gleicher Verbraucher in Reihe
 * (einer im oberen, einer im rechten Leiter) oder parallel (zwei gleiche Zweige). strommesser = Strommesser im unteren Leiter. polung "vertauscht":
 * Pluspol unten (die Zeichnung steht Kopf); eine LED sperrt dann und bleibt dunkel, ein Motor dreht sich andersherum.
 */
export interface ElektronenkreisSzene {
  last?: "lampe" | "motor" | "led";
  zweite?: "reihe" | "parallel";
  strommesser?: boolean;
  polung?: "normal" | "vertauscht";
}

/**
 * Elektronenkreis-Lücke (modus "richtung"): Das Kind setzt durch Antippen Pfeile an markierten Leitungsstücken (je Tippen: kein Pfeil, Pfeil in die eine, Pfeil
 * in die andere Richtung). art legt fest, was gesucht ist: "elektronen" (Richtung der Elektronen), "technisch" (technische Stromrichtung) oder
 * "energie" (Energiestrom: Pfeil nur dort, wo Energie von der Batterie zum Verbraucher übertragen wird, sonst kein Pfeil).
 * stellen = Ids der markierten Leitungsstücke (Standard: alle Leitungsstücke zwischen den Bauteilen, siehe elektronenkreis.ts). zeigen = was die Szene beim
 * Beobachten zeigt (Standard "beides"). beobachten: Der Schalter ist schon vor der Antwort bedienbar (Standard: nein, erst nach der Antwort).
 */
export interface ElektronenkreisGap {
  gap: "elektronenkreis";
  modus: "richtung";
  art: "elektronen" | "technisch" | "energie";
  szene?: ElektronenkreisSzene;
  stellen?: string[];
  zeigen?: "elektronen" | "energie" | "beides";
  beobachten?: boolean;
}

/**
 * Knoten für den Elektronenkreis: Lücke in draw, oder Anzeige (Versuch, Bildkarte). zeigen: Elektronen, Energie oder beides (Standard "elektronen").
 * an: Schalter schon geschlossen. richtungen: dauerhaft eingezeichnete Pfeile (technische Stromrichtung, Richtung der Elektronen, Energiestrom).
 * verteilung: Verteilung der Elektronen im ruhenden Bild (Standard "gleichmaessig"; die anderen sind Fehlbilder für Bildkarten und stehen still).
 * wahl: Umschalter „Elektronen, Energie, Beides“ zeigen. still: Bild ohne Knöpfe und ohne Bewegung (Karten).
 */
export interface ElektronenkreisContent {
  t: "elektronenkreis";
  draw?: ElektronenkreisGap;
  szene?: ElektronenkreisSzene;
  zeigen?: "elektronen" | "energie" | "beides";
  an?: boolean;
  richtungen?: ("technisch" | "elektronen" | "energie")[];
  verteilung?: "gleichmaessig" | "haelfte" | "hinterLampeWeniger" | "nurBatterie";
  wahl?: boolean;
  still?: boolean;
  caption?: string;
}
