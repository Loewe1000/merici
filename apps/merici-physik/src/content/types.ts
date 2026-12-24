// Aufgabenformat von Merici Physik: das gemeinsame Lücken-Format (packages/luecken) und die Bausteine der Physik.
// Neuer Baustein: Typ hier, Eintrag in den Listen unten (declare module), Prüfung in check.ts, Ansicht in ui/content.
import type { KontoId } from "./physik/konten";
import type { SceneId } from "./physik/scenes";
import type { Frage } from "./physik/geraete-wissen";
import type { FreitextRuling } from "../shared/ki-types";
import type { Bausteine, SatzAufgabe, SatzRuling } from "./physik/satz-wissen";
import type { Content, MistakeDetail, SelectGap } from "@schule/luecken/src/content/types";
export * from "@schule/luecken/src/content/types";

declare module "@schule/luecken/src/content/types" {
  interface FachInhalte {
    flow: FlowContent;
    konten: KontenContent;
    kaestchen: KaestchenContent;
    bewegung: BewegungContent;
    freitext: FreitextContent;
    kisatz: KisatzContent;
    kettenbau: KettenbauContent;
    groesse: GroesseContent;
    umstellen: UmstellenContent;
    skala: SkalaContent;
    sim: SimContent;
    kraftpfeile: KraftpfeileContent;
    zeiger: ZeigerContent;
    feldlinien: FeldlinienContent;
    dreifinger: DreifingerContent;
    magnete: MagneteContent;
    schatten: SchattenContent;
    mond: MondContent;
    elektronenkreis: ElektronenkreisContent;
    ladung: LadungContent;
    optikbank: OptikbankContent;
    elektromagnet: ElektromagnetContent;
    lampen: LampenContent;
    strombild: StromBildContent;
    sankey: SankeyContent;
    typenschild: TypenschildContent;
    optikbild: OptikbildContent;
    magnetszene: MagnetszeneContent;
    schaltplan: SchaltplanContent;
    strahlengang: StrahlengangContent;
  }
  interface FachLuecken {
    konten: KontenGap;
    kaestchen: KaestchenGap;
    freitext: FreitextGap;
    groesse: GroesseGap;
    umstellen: UmstellenGap;
    kraftpfeile: KraftGap;
    zeiger: ZeigerGap;
    feldlinien: FeldGap;
    dreifinger: DreifingerGap;
    schaltplan: SchaltGap;
    strahlengang: StrahlGap;
    magnete: MagnetGap;
    schatten: SchattenGap;
    mond: MondGap;
    ladung: LadungGap;
    optikbank: OptikbankGap;
    elektromagnet: ElektromagnetGap;
    sankey: SankeyGap;
    kisatz: KisatzGap;
    kettenbau: KettenbauGap;
    elektronenkreis: ElektronenkreisGap;
  }
  interface FachEingaben {
    /** Höhe je gezeichnetem Konto in Kästchen (null = nicht gesetzt, zählt wie 0) */
    konten: { kind: "konten"; values: (number | null)[] };
    /** Färbung der Kästchen von links: 0 = leer, 1 = gelb (Strahlungsenergie), 2 = rot (an die Umgebung) */
    kaestchen: { kind: "kaestchen"; cells: number[] };
    /** Freitext „Nenne ein Gerät“: getippter Name, Urteil (fehlt bis zur Prüfung), warned = normalisierter Text, vor dem schon gewarnt wurde */
    freitext: { kind: "freitext"; text: string; ruling?: FreitextRuling; warned?: string };
    /** KI-Freitext mit Satz: text = Satz des Kindes (bzw. aus den Bausteinen zusammengesetzt), wahl = gewählte Bausteine, ruling = Urteil (fehlt bis zur Prüfung) */
    kisatz: { kind: "kisatz"; text: string; wahl?: (string | null)[]; ruling?: SatzRuling; unklar?: boolean };
    /**
     * Energiekette bauen: slots = Karte (Kennung) je Platz, null = leer (ein Speicher steht auf zwei Plätzen nebeneinander);
     * arrows = Energieart je Pfeil, Pfeil i liegt vor Platz i, der letzte nach dem letzten Platz (null = unbeschriftet).
     */
    kettenbau: { kind: "kettenbau"; slots: (string | null)[]; arrows: (EnergyForm | null)[] };
    /** Größe mit Einheit: Maßzahl und Einheit wie getippt */
    groesse: { kind: "groesse"; value: string; unit: string };
    /** Formel umstellen: rechte Seite wie getippt */
    umstellen: { kind: "umstellen"; text: string };
    /** Kraftpfeile: gezeichnete Pfeile [x0, y0, x1, y1] in Kästchen je gesuchtem Pfeil (null = noch nicht gezeichnet), wahl = angetippte Pfeile (Paare kennzeichnen) */
    kraftpfeile: { kind: "kraftpfeile"; pfeile: (PfeilEin | null)[]; wahl: number[] };
    /** Zeiger: gezeichnete Zeiger [x0, y0, x1, y1] je gesuchtem Zeiger (null = noch nicht gezeichnet) */
    zeiger: { kind: "zeiger"; pfeile: (PfeilEin | null)[] };
    /** Feldlinien: index = gewähltes Bild, richtung = Richtung je markierter Linie (0 = offen, 1 = wie gezeichnet, −1 = entgegen), winkel = Nadeln in Grad (null = noch nicht gedreht) */
    feldlinien: { kind: "feldlinien"; index: number | null; richtung: (0 | 1 | -1)[]; winkel: (number | null)[] };
    /** Dreifinger-Regel: gewählte Raumrichtung (Index in RAUM_RICHTUNGEN) je gesuchter Größe, null = noch nicht gewählt */
    dreifinger: { kind: "dreifinger"; wahl: (number | null)[] };
    /** Magnete: dreh[i] = Magnet i umgedreht; pole[k] = Beschriftung von gesucht[k] (0 leer, 1 Nordpol, 2 Südpol); wirkung[i] = Paar i, i+1 (0 leer, 1 anziehen, 2 abstoßen) */
    magnete: { kind: "magnete"; dreh: boolean[]; pole: (0 | 1 | 2)[]; wirkung: (0 | 1 | 2)[] };
    /** Schatten: marken = gesetzte Höhen auf dem Schirm (höchstens zwei); lampe = x der verschobenen Lampe (null = nicht bewegt) */
    schatten: { kind: "schatten"; marken: number[]; lampe: number | null };
    /** Sankey: wahl = angetippte Bänder (Index im Bild), zahl = getippte Zahl für das Band ohne Wert (leer = noch nichts) */
    sankey: { kind: "sankey"; wahl: number[]; zahl: string };
    /** Ladung: striche = Zahl der Reibstriche; richtung = Vermutung (0 offen, 1 Elektronen vom ersten zum zweiten Körper, 2 umgekehrt); wirkung[i] = Paar i (0 leer, 1 anziehen, 2 abstoßen, 3 keine Kraft); zeichen[i] = Körper i (0 leer, 1 positiv, 2 negativ, 3 neutral) */
    ladung: { kind: "ladung"; striche: number; richtung: 0 | 1 | 2; wirkung: (0 | 1 | 2 | 3)[]; zeichen: (0 | 1 | 2 | 3)[] };
    /** Mond: pos = Stellung des Mondes auf der Bahn (0 bis 7), null = noch nicht gestellt */
    mond: { kind: "mond"; pos: number | null };
    /** Elektronenkreis: pfeile[i] = Pfeil an der i-ten markierten Stelle (0 keiner, 1 in technischer Stromrichtung gezeichnet, 2 entgegen) */
    elektronenkreis: { kind: "elektronenkreis"; pfeile: (0 | 1 | 2)[] };
    /** Optikbank: verschobene Werte (null = nicht bewegt, dann gilt der Startwert der Szene): g = Gegenstandsweite, s = Schirmweite, loch = Lochgröße */
    optikbank: { kind: "optikbank"; g: number | null; s: number | null; loch: number | null };
    /** Elektromagnet: verstellte Werte (null = nicht verstellt, dann gilt der Startwert der Szene): Windungen, Batterien, Eisenkern, Schalter geschlossen; antwort = abgelesene Zahl der Büroklammern (Modus „ablesen“) */
    elektromagnet: { kind: "elektromagnet"; windungen: number | null; batterien: number | null; kern: boolean | null; an: boolean | null; antwort: number | null };
    /**
     * Schaltplan: teile = Lage je Teil der Leiste (null = noch nicht gesetzt), drahte = Leitungen [Teil, Klemme, Teil, Klemme] im Gesamtnetz
     * (feste Teile des Aufbaus zuerst), wahl = angetippte Lampen (lesen, Index im Gesamtnetz), umgelegt = umgelegte Schalter bzw. herausgedrehte Lampen (stellen)
     */
    schaltplan: { kind: "schaltplan"; teile: ({ x: number; y: number; dreh: 0 | 90 | 180 | 270 } | null)[]; drahte: [number, number, number, number][]; wahl: number[]; umgelegt: number[] };
    /** Strahlengang: gesetzte Eckpunkte je Lichtweg (Kästchen), punkte = angetippte Punkte (null = noch nicht gesetzt) */
    strahlengang: { kind: "strahlengang"; wege: [number, number][][]; punkte: ([number, number] | null)[] };
  }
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
 * units = passende und typische falsche Einheiten: bis Jahrgang 8 zur Auswahl, darüber wird geschrieben (ui/einheitenEingabe.ts); ohne units immer schreiben.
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
