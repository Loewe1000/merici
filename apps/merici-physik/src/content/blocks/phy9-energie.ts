// Physik Jahrgang 9, Kapitel 1 „Energieübertragung quantitativ“ nach KATALOG-JG09-10.md.
// Die Zahlen rechnen die Formate (ggfra, einheitUmrechnen, messreihe, steigungFlaeche, schaetzen), nicht der Generator.
// Hausbegriffe: „Höhenenergie“, „Bewegungsenergie“, „thermische Energie“; nie „Wärmeenergie“, nie „verbraucht“.
import type { BlockDef, Content, Level, Rng, Step } from "../types";
import { einheitUmrechnen, schaetzen, einheitenCheck, umrechnenErgebnis } from "../physik/rechenformate";
import { messreihe } from "../physik/messreihe";
import { steigungFlaeche } from "../physik/steigungFlaeche";
import { ggfraErgebnis, type GgfraSpec } from "../physik/ggfra";
import { between, block, deutsch, F, fragen, G, pick, rechne, rund, sample, schritt, wahl, zahlFeld, type Frage, type Gen, type Hilfsmittel } from "./phy8-kit";
import { koerbe, type KorbKarte } from "./phy5-kit";
import { ordnen, tabelle, zahlGap } from "../physik/formatkit";

/** falsche Option mit Grund */
const WG = (text: string, grund: string) => ({ text, grund });

const WTR: Hilfsmittel = { 1: "none", 2: "wtr", 3: "wtr" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const aufg = (a: { intro: Content[]; steps: Step[]; context?: string }): Gen => ({ intro: a.intro, steps: a.steps, ...(a.context ? { context: a.context } : {}) });
const zahl = (n: number, stellen = 3) => deutsch(n, stellen);

/** typische falsche Formel für den Produkt- oder Quotientenfehler */
const vertauscht = (gleichung: string, grund: string) => ({ gleichung, grund });

/** Formel im Klartext, den gleichungTex (plainToLatex) versteht: · statt \cdot, : statt /, sqrt statt \sqrt. */
const plainFormel = (t: string) => t
  .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1) : ($2)")
  .replace(/\\sqrt\{([^{}]*)\}/g, "sqrt($1)")
  .replace(/_\{([^{}]*)\}/g, "_$1")
  .replace(/\\cdot\s*/g, "·")
  .replace(/\s*\/\s*/g, " : ");

/** F mit Klartext-Formeln (Anzeige) und Tastatur-Term (rechts). */
const F9 = (
  gleichung: string,
  rechts: string,
  symbols: string[],
  falsche: Parameters<typeof F>[3],
  umgestellt?: string,
  hinweis?: string,
) : ReturnType<typeof F> => F(plainFormel(gleichung), rechts, symbols, falsche.map((f) => (typeof f === "string" ? plainFormel(f) : { ...f, gleichung: plainFormel(f.gleichung) })), umgestellt, hinweis);

// ---------------------------------------------------------------------------
// 1.1 Höhen- und Bewegungsenergie

const HEBEN = [
  { wer: "eine Kiste", m: 12, h: 1.8, hs: [1.2, 1.5, 1.8, 2.4] },
  { wer: "ein Buch", m: 1.2, h: 2.0, hs: [1.6, 1.8, 2.0, 2.2] },
  { wer: "ein Wassereimer", m: 8, h: 1.5, hs: [1.0, 1.2, 1.5, 1.8] },
  { wer: "ein Stein", m: 20, h: 2.5, hs: [1.5, 2.0, 2.5, 3.0] },
  { wer: "eine Tasche", m: 6, h: 1.2, hs: [0.8, 1.2, 1.5, 1.8] },
  { wer: "ein Paket", m: 15, h: 1.5, hs: [0.9, 1.2, 1.5, 1.8] },
  { wer: "ein Holzbrett", m: 4, h: 2.5, hs: [1.5, 2.0, 2.5, 3.0] },
  { wer: "ein Kanister", m: 10, h: 1.8, hs: [1.2, 1.5, 1.8, 2.2] },
  { wer: "ein Rucksack", m: 5, h: 1.4, hs: [1.1, 1.4, 1.7, 2.0] },
  { wer: "ein Werkzeugkoffer", m: 14, h: 1.2, hs: [0.8, 1.2, 1.6, 2.0] },
  { wer: "eine Getränkekiste", m: 16, h: 1.4, hs: [0.9, 1.1, 1.4, 1.7] },
  { wer: "ein Farbeimer", m: 11, h: 1.6, hs: [1.0, 1.3, 1.6, 2.0] },
  { wer: "ein Blumentopf", m: 7, h: 1.5, hs: [0.8, 1.2, 1.5, 1.8] },
  { wer: "ein Hocker", m: 3.5, h: 1.6, hs: [1.2, 1.6, 2.0, 2.2] },
  { wer: "ein Medizinball", m: 3, h: 2.0, hs: [1.5, 1.8, 2.0, 2.5] },
  { wer: "ein Umzugskarton", m: 18, h: 1.4, hs: [0.7, 1.0, 1.4, 1.8] },
  { wer: "ein Zementsack", m: 25, h: 1.0, hs: [0.6, 0.8, 1.0, 1.2] },
  { wer: "eine Hantel", m: 9, h: 1.2, hs: [0.8, 1.0, 1.2, 1.5] },
  { wer: "ein Reisekoffer", m: 22, h: 1.2, hs: [0.7, 0.9, 1.2, 1.5] },
  { wer: "ein Holzbalken", m: 13, h: 1.8, hs: [1.2, 1.5, 1.8, 2.4] },
];

function hoehenenergieBerechnen(level: Level, rng: Rng): Gen {
  const item = pick(rng, HEBEN);
  const h = pick(rng, item.hs);
  const s = { wer: item.wer, m: item.m, h };
  if (level === 1) {
    return rechne({
      kontext: `hoehenenergie 1 ${s.wer} ${s.m} ${s.h}`,
      aufgabe: `${cap(s.wer)} wird ${zahl(s.h)} m hoch gehoben. Die Masse beträgt ${zahl(s.m)} kg, $g = 10\\,\\mathsf{\\frac{N}{kg}}$. Wie viel Höhenenergie bekommt ${s.wer}?`,
      gegeben: [G("m", "Masse", s.m, "kg"), G("g", "Ortsfaktor", 10, "N/kg"), G("h", "Höhe", s.h, "m")],
      gesucht: ["E", "Höhenenergie", "J"],
      formel: F9("E = m \\cdot g \\cdot h", "m*g*h", ["E", "m", "g", "h"], [
        vertauscht("E = m \\cdot g / h", "Die Höhe steht im Zähler, nicht im Nenner."),
        vertauscht("E = g \\cdot h / m", "Die Masse steht im Zähler, nicht im Nenner."),
      ], undefined, "Du suchst die Energie, die beim Heben dazukommt."),
      antwort: "Die Höhenenergie beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    return rechne({
      kontext: `hoehenenergie 2 ${s.wer} ${s.m} ${s.h}`,
      aufgabe: `${cap(s.wer)} mit ${zahl(s.m * 1000)} g wird ${zahl(s.h * 100)} cm hoch gehoben. $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Wie groß ist die Höhenenergie?`,
      gegeben: [G("m", "Masse", s.m * 1000, "g"), G("g", "Ortsfaktor", 9.81, "N/kg"), G("h", "Höhe", s.h * 100, "cm")],
      gesucht: ["E", "Höhenenergie", "J"],
      formel: F9("E = m \\cdot g \\cdot h", "m*g*h", ["E", "m", "g", "h"], [
        vertauscht("E = m \\cdot g / h", "Die Höhe steht im Zähler."),
        vertauscht("E = m / (g \\cdot h)", "Die Höhe steht im Nenner."),
      ], undefined, "Rechne zuerst in Kilogramm und Meter um."),
      antwort: "Die Höhenenergie beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const E_J = Math.round(s.m * 9.81 * s.h);
  const nachM = rng() < 0.5;
  if (nachM) {
    return rechne({
      kontext: `hoehenenergie 3 m ${s.wer} ${s.m} ${s.h}`,
      aufgabe: `${cap(s.wer)} bekommt beim Heben ${zahl(E_J)} J Höhenenergie. Die Masse beträgt ${zahl(s.m)} kg, $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Wie hoch wird ${s.wer} gehoben?`,
      gegeben: [G("E", "Höhenenergie", E_J, "J"), G("m", "Masse", s.m, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg")],
      gesucht: ["h", "Höhe", "m"],
      formel: F9("E = m \\cdot g \\cdot h", "m*g*h", ["E", "m", "g", "h"], [
        vertauscht("h = E / (m + g)", "Die Höhe steht allein im Zähler, geteilt durch das Produkt."),
        vertauscht("h = E \\cdot m \\cdot g", "Die Höhe ist der Quotient, nicht das Produkt."),
      ], "E/(m*g)", "Wächst die Höhenenergie mit der Masse, mit dem Ortsfaktor und mit der Höhe?"),
      antwort: "Die Höhe beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  return rechne({
    kontext: `hoehenenergie 3 h ${s.wer} ${s.m} ${s.h}`,
    aufgabe: `${cap(s.wer)} wird ${zahl(s.h)} m hoch gehoben und bekommt dabei ${zahl(E_J)} J Höhenenergie. $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Welche Masse hat ${s.wer}?`,
    gegeben: [G("E", "Höhenenergie", E_J, "J"), G("g", "Ortsfaktor", 9.81, "N/kg"), G("h", "Höhe", s.h, "m")],
    gesucht: ["m", "Masse", "kg"],
    formel: F9("E = m \\cdot g \\cdot h", "m*g*h", ["E", "m", "g", "h"], [
      vertauscht("m = E \\cdot g \\cdot h", "Die Masse ist der Quotient."),
      vertauscht("m = E / (g + h)", "Die Masse steht allein im Zähler, geteilt durch das Produkt."),
    ], "E/(g*h)", "Wächst die Höhenenergie mit der Masse, mit dem Ortsfaktor und mit der Höhe?"),
    antwort: "Die Masse beträgt {wert}.",
    zusammen: true,
  }, level, rng);
}

const SCHIEBEN = [
  { wer: "eine Kiste", F: 45, ss: [1.5, 2.0, 2.5, 3.0] },
  { wer: "einen Einkaufswagen", F: 30, ss: [2.5, 4.0, 5.0, 6.0] },
  { wer: "ein Möbelstück", F: 120, ss: [1.0, 1.2, 1.5, 2.0] },
  { wer: "einen Koffer", F: 25, ss: [2.0, 3.5, 4.0, 5.0] },
  { wer: "einen Sack", F: 60, ss: [1.5, 2.0, 3.0, 4.0] },
  { wer: "ein Regal", F: 90, ss: [1.2, 1.8, 2.4, 3.0] },
  { wer: "eine Rollkiste", F: 35, ss: [3.0, 4.0, 5.0, 6.0] },
  { wer: "einen Tisch", F: 150, ss: [0.8, 1.2, 1.5, 2.0] },
  { wer: "einen Rollcontainer", F: 40, ss: [2.0, 3.0, 4.5, 6.0] },
  { wer: "eine Werkbank", F: 160, ss: [0.6, 1.0, 1.4, 1.8] },
  { wer: "einen Schlitten", F: 50, ss: [2.5, 4.0, 5.5, 7.0] },
  { wer: "einen Bürostuhl", F: 20, ss: [2.0, 3.0, 4.0, 5.0] },
  { wer: "eine Schubkarre", F: 70, ss: [3.0, 5.0, 8.0, 10.0] },
  { wer: "ein Podest", F: 110, ss: [1.0, 1.5, 2.0, 2.5] },
  { wer: "einen Kartonstapel", F: 65, ss: [1.8, 2.4, 3.2, 4.0] },
  { wer: "einen Werkstattwagen", F: 85, ss: [1.5, 2.5, 3.5, 4.5] },
];

function verschiebearbeitBerechnen(level: Level, rng: Rng): Gen {
  if (level < 3) {
    if (level === 1) {
      const item = pick(rng, SCHIEBEN);
      const s_dist = pick(rng, item.ss);
      return rechne({
        kontext: `verschiebearbeit 1 ${item.wer} ${item.F} ${s_dist}`,
        aufgabe: `${cap(item.wer)} wird mit ${zahl(item.F)} N über ${zahl(s_dist)} m geschoben. Wie viel Energie wird dabei übertragen?`,
        gegeben: [G("F", "Kraft", item.F, "N"), G("s", "Weg", s_dist, "m")],
        gesucht: ["E", "Energie", "J"],
        formel: F9("E = F \\cdot s", "F*s", ["E", "F", "s"], [
          vertauscht("E = F / s", "Die Kraft ist der Quotient, nicht das Produkt."),
          vertauscht("E = s / F", "Der Weg ist der Quotient."),
        ], undefined, "Die Kraft wirkt in Wegrichtung."),
        antwort: "Die übertragene Energie beträgt {wert}.",
        antwortsatz: true,
        zusammen: true,
      }, level, rng);
    }
    const masse = pick(rng, HEBEN);
    const h = pick(rng, masse.hs);
    return rechne({
      kontext: `verschiebearbeit 2 ${masse.wer} ${masse.m} ${h}`,
      aufgabe: `${cap(masse.wer)} mit ${zahl(masse.m)} kg wird ${zahl(h)} m hoch gehoben. $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Wie viel Energie steckt danach im Körper?`,
      gegeben: [G("m", "Masse", masse.m, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg"), G("s", "Weg", h, "m")],
      gesucht: ["E", "Energie", "J"],
      formel: F9("E = m \\cdot g \\cdot s", "m*g*s", ["E", "m", "g", "s"], [
        vertauscht("E = m \\cdot g / s", "Der Weg steht im Zähler."),
        vertauscht("E = m / (g \\cdot s)", "Der Weg steht im Nenner."),
      ], undefined, "Die Gewichtskraft ist die Kraft in Wegrichtung."),
      antwort: "Die übertragene Energie beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  // Stufe 3 (Katalog 1.1): Kraft schräg zum Weg, nur der Anteil in Wegrichtung zählt (qualitativ)
  const pool: Frage[] = [
    { frage: "Ein Kind zieht einen Schlitten an einem Seil, das schräg nach oben zeigt. Welcher Teil der Zugkraft überträgt Energie auf den Schlitten?", richtig: "Der Anteil in Fahrtrichtung.", falsch: [WG("Der Anteil nach oben.", "Hebt der Schlitten vom Boden ab? In welche Richtung bewegt er sich?"), WG("Die ganze Zugkraft im Seil.", "Ein Teil der Kraft zieht nach oben. Bewegt sich der Schlitten nach oben?")], hint: "In welche Richtung bewegt sich der Schlitten?", erklaerung: "Nur der Anteil der Zugkraft in Fahrtrichtung überträgt Energie. Der Anteil nach oben bewegt den Schlitten nicht." },
    { frage: "Ein Kellner trägt ein Tablett waagerecht durch den Raum. Wie viel Energie überträgt seine Haltekraft auf das Tablett?", richtig: "Keine, sie steht senkrecht zum Weg.", falsch: [WG("Haltekraft mal Laufstrecke.", "Die Haltekraft zeigt nach oben, der Weg geht waagerecht. Zeigen sie in dieselbe Richtung?"), WG("Viel, weil das Tablett schwer ist.", "Wird das Tablett höher oder schneller? Woran erkennt man übertragene Energie?")], hint: "Wird das Tablett beim Tragen höher?", erklaerung: "Die Haltekraft steht senkrecht zum Weg. Das Tablett wird weder höher noch schneller, es wird keine Energie übertragen." },
    { frage: "Ein Bollerwagen wird an einer Deichsel gezogen. Bei welcher Deichselstellung überträgt dieselbe Zugkraft am meisten Energie?", richtig: "Waagerecht in Fahrtrichtung.", falsch: [WG("Steil nach oben.", "Dann zieht die Kraft vor allem nach oben. Bewegt sich der Wagen nach oben?"), WG("Die Stellung spielt keine Rolle.", "Welcher Teil der Kraft zeigt bei steiler Deichsel noch in Fahrtrichtung?")], hint: "Welcher Teil der Kraft zeigt in Fahrtrichtung?", erklaerung: "Zieht man waagerecht, zeigt die ganze Kraft in Fahrtrichtung. Dann wird am meisten Energie übertragen." },
    { frage: "Ein Wanderer geht mit Rucksack über eine ebene Wiese. Gewinnt der Rucksack durch die Haltekraft Höhenenergie?", richtig: "Nein, seine Höhe bleibt gleich.", falsch: [WG("Ja, bei jedem Schritt etwas mehr.", "Die Wiese ist eben. Wird der Rucksack dabei höher?"), WG("Ja, wenn der Weg lang genug ist.", "Ändert sich die Höhe auf einem langen ebenen Weg?")], hint: "Wird der Rucksack auf ebenem Weg höher?", erklaerung: "Die Haltekraft zeigt nach oben, der Weg ist waagerecht. Die Höhe bleibt gleich, es wird keine Höhenenergie übertragen." },
    { frage: "Ein Gabelstapler fährt mit gehobener Last waagerecht durch die Halle. Überträgt die Gabel dabei Höhenenergie auf die Last?", richtig: "Nein, die Last wird nicht höher.", falsch: [WG("Ja, mit jedem Meter mehr.", "Die Fahrt ist waagerecht. Steigt die Last dabei?"), WG("Ja, weil die Last schwer ist.", "Eine schwere Last bekommt nur Höhenenergie, wenn sie gehoben wird. Wird sie hier gehoben?")], hint: "Ändert sich die Höhe der Last während der Fahrt?", erklaerung: "Die Gabel stützt die Last nach oben, die Fahrt geht waagerecht. Die Last wird nicht höher." },
    { frage: "Eine Kugel rollt ohne Reibung über einen waagerechten Tisch. Warum ändert die Gewichtskraft ihre Energie nicht?", richtig: "Sie steht senkrecht zum Weg.", falsch: [WG("Auf die Kugel wirkt keine Kraft.", "Die Kugel wird von der Erde angezogen. Welche Richtung hat diese Kraft im Vergleich zum Weg?"), WG("Die Kugel hat keine Masse.", "Jede Kugel hat eine Masse. Welche Richtung hat die Gewichtskraft im Vergleich zum Weg?")], hint: "In welche Richtung zeigt die Gewichtskraft, in welche rollt die Kugel?", erklaerung: "Die Gewichtskraft zeigt nach unten, die Kugel rollt waagerecht. Kraft und Weg stehen senkrecht, es wird keine Energie übertragen." },
    { frage: "Ein Schlepper zieht ein Schiff mit einem Seil schräg zur Fahrtrichtung. Wann überträgt er mit derselben Seilkraft am meisten Energie?", richtig: "Wenn das Seil in Fahrtrichtung zeigt.", falsch: [WG("Wenn das Seil quer zur Fahrt zeigt.", "Dann zieht das Seil zur Seite. Bewegt sich das Schiff zur Seite?"), WG("Der Winkel spielt keine Rolle.", "Welcher Teil der Seilkraft zeigt bei schrägem Seil in Fahrtrichtung?")], hint: "Welcher Teil der Seilkraft zeigt in Fahrtrichtung?", erklaerung: "Zeigt das Seil in Fahrtrichtung, zählt die ganze Seilkraft. Je schräger es ist, desto kleiner ist der Anteil in Fahrtrichtung." },
    { frage: "Zwei Kinder ziehen gleich stark gleich weit einen Schlitten. Bei Lea ist das Seil flach, bei Tom steil. Wer überträgt mehr Energie?", richtig: "Lea.", falsch: [WG("Tom.", "Beim steilen Seil zieht ein großer Teil der Kraft nach oben. Bewegt das den Schlitten vorwärts?"), WG("Beide gleich viel.", "Die Kräfte sind gleich groß. Zeigen sie gleich stark in Fahrtrichtung?")], hint: "Bei wem zeigt ein größerer Teil der Kraft in Fahrtrichtung?", erklaerung: "Beim flachen Seil zeigt ein größerer Teil der Kraft in Fahrtrichtung. Lea überträgt mehr Energie." },
    { frage: "Ein Kind schiebt einen Kinderwagen und drückt dabei schräg nach unten auf den Griff. Welcher Teil der Kraft überträgt Energie auf den Wagen?", richtig: "Der Anteil in Fahrtrichtung.", falsch: [WG("Der Anteil nach unten.", "Bewegt sich der Wagen in den Boden hinein? In welche Richtung fährt er?"), WG("Die ganze Kraft auf den Griff.", "Ein Teil drückt nach unten. Bewegt sich der Wagen nach unten?")], hint: "In welche Richtung fährt der Wagen?", erklaerung: "Nur der Anteil der Kraft in Fahrtrichtung überträgt Energie. Der Anteil nach unten drückt den Wagen nur auf den Boden." },
    { frage: "Ein Satellit kreist auf einer Kreisbahn um die Erde. Die Anziehungskraft zeigt immer zur Erdmitte. Ändert sie seine Bewegungsenergie?", richtig: "Nein, sie steht senkrecht zur Bahn.", falsch: [WG("Ja, er wird immer schneller.", "Auf der Kreisbahn bleibt er gleich schnell. Wie steht die Kraft zur Bahn?"), WG("Ja, er wird immer langsamer.", "Auf der Kreisbahn bleibt er gleich schnell. Wie steht die Kraft zur Bahn?")], hint: "Wie steht die Kraft zur Erdmitte im Vergleich zur Bahn des Satelliten?", erklaerung: "Die Anziehungskraft steht immer senkrecht zur Kreisbahn. Sie überträgt keine Energie, der Satellit bleibt gleich schnell." },
  ];
  return fragen(pool, rng, 2);
}

const BEWEGEN = [
  { wer: "ein Läufer", m: 60, vs: [4, 6, 8, 10] },
  { wer: "ein Radfahrer", m: 80, vs: [5, 6, 8, 10] },
  { wer: "ein Auto", m: 1200, vs: [10, 15, 20, 25] },
  { wer: "ein Bus", m: 12000, vs: [8, 10, 12, 15] },
  { wer: "ein Zug", m: 400000, vs: [15, 20, 25, 30] },
  { wer: "ein Ball", m: 0.45, vs: [10, 15, 20, 25] },
  { wer: "ein Lastwagen", m: 8000, vs: [8, 10, 12, 16] },
  { wer: "ein Motorrad", m: 250, vs: [12, 15, 18, 22] },
  { wer: "ein Skateboarder", m: 65, vs: [3, 4, 5, 6] },
  { wer: "eine Eiskunstläuferin", m: 50, vs: [4, 5, 6, 8] },
  { wer: "ein Lieferwagen", m: 2500, vs: [10, 12, 15, 18] },
  { wer: "ein Rennradfahrer", m: 75, vs: [8, 10, 12, 14] },
  { wer: "eine Straßenbahn", m: 35000, vs: [8, 10, 12, 15] },
  { wer: "ein E-Scooter", m: 85, vs: [3, 4, 5, 6] },
  { wer: "ein Eishockeypuck", m: 0.17, vs: [15, 20, 25, 30] },
  { wer: "ein Traktor", m: 4500, vs: [5, 6, 8, 10] },
];

function bewegungsenergieBerechnen(level: Level, rng: Rng): Gen {
  const item = pick(rng, BEWEGEN);
  const v = pick(rng, item.vs);
  const s = { wer: item.wer, m: item.m, v };
  if (level === 1) {
    return rechne({
      kontext: `bewegungsenergie 1 ${s.wer} ${s.m} ${s.v}`,
      aufgabe: `${cap(s.wer)} mit ${zahl(s.m)} kg bewegt sich mit ${zahl(s.v)} m/s. Wie groß ist die Bewegungsenergie?`,
      gegeben: [G("m", "Masse", s.m, "kg"), G("v", "Geschwindigkeit", s.v, "m/s")],
      gesucht: ["E", "Bewegungsenergie", "J"],
      formel: F9("E = \\frac{1}{2} \\cdot m \\cdot v^2", "m*v^2/2", ["E", "m", "v"], [
        vertauscht("E = m \\cdot v / 2", "Die Geschwindigkeit wird quadriert."),
        vertauscht("E = m \\cdot v^2", "Es fehlt der Faktor $\\frac{1}{2}$."),
      ], undefined, "Quadriere zuerst die Geschwindigkeit."),
      antwort: "Die Bewegungsenergie beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const v_kmh = Math.round(s.v * 3.6 * 10) / 10;
    return rechne({
      kontext: `bewegungsenergie 2 ${s.wer} ${s.m} ${v_kmh}`,
      aufgabe: `${cap(s.wer)} mit ${zahl(s.m)} kg fährt ${zahl(v_kmh)} km/h. Wie groß ist die Bewegungsenergie?`,
      gegeben: [G("m", "Masse", s.m, "kg"), G("v", "Geschwindigkeit", v_kmh, "km/h")],
      gesucht: ["E", "Bewegungsenergie", "J"],
      formel: F9("E = \\frac{1}{2} \\cdot m \\cdot v^2", "m*v^2/2", ["E", "m", "v"], [
        vertauscht("E = m \\cdot v / 2", "Die Geschwindigkeit wird quadriert."),
        vertauscht("E = m \\cdot v^2", "Es fehlt der Faktor $\\frac{1}{2}$."),
      ], undefined, "Rechne die Geschwindigkeit zuerst in m/s um."),
      antwort: "Die Bewegungsenergie beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const poolL3 = BEWEGEN.filter((x) => x.m >= 50);
  const itemL3 = pick(rng, poolL3);
  const vL3 = pick(rng, itemL3.vs);
  const sL3 = { wer: itemL3.wer, m: itemL3.m, v: vL3 };
  const E_kJ = Math.max(0.1, Math.round((0.5 * sL3.m * sL3.v * sL3.v) / 100) / 10);
  const nachV = rng() < 0.5;
  if (nachV) {
    return rechne({
      kontext: `bewegungsenergie 3 v ${sL3.wer} ${sL3.m} ${sL3.v}`,
      aufgabe: `${cap(sL3.wer)} mit ${zahl(sL3.m)} kg hat ${zahl(E_kJ)} kJ Bewegungsenergie. Wie schnell ist ${sL3.wer}?`,
      gegeben: [G("E", "Bewegungsenergie", E_kJ, "kJ"), G("m", "Masse", sL3.m, "kg")],
      gesucht: ["v", "Geschwindigkeit", "m/s"],
      formel: F9("E = \\frac{1}{2} \\cdot m \\cdot v^2", "m*v^2/2", ["E", "m", "v"], [
        vertauscht("v = 2 \\cdot E / m", "Die Geschwindigkeit hängt mit der Wurzel zusammen."),
        vertauscht("v = E / (m \\cdot 2)", "Die Geschwindigkeit hängt mit der Wurzel zusammen."),
      ], "sqrt(2*E/m)", "Löse nach v auf und ziehe die Wurzel."),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  return rechne({
    kontext: `bewegungsenergie 3 m ${sL3.wer} ${sL3.m} ${sL3.v}`,
    aufgabe: `${cap(sL3.wer)} hat ${zahl(E_kJ)} kJ Bewegungsenergie und bewegt sich mit ${zahl(sL3.v)} m/s. Welche Masse hat ${sL3.wer}?`,
    gegeben: [G("E", "Bewegungsenergie", E_kJ, "kJ"), G("v", "Geschwindigkeit", sL3.v, "m/s")],
    gesucht: ["m", "Masse", "kg"],
    formel: F9("E = \\frac{1}{2} \\cdot m \\cdot v^2", "m*v^2/2", ["E", "m", "v"], [
      vertauscht("m = E \\cdot v^2 / 2", "Die Masse ist der Quotient."),
      vertauscht("m = 2 \\cdot E \\cdot v^2", "Die Masse ist der Quotient."),
    ], "2*E/v^2", "Wie hängt die Bewegungsenergie von der Masse und von der Geschwindigkeit ab?"),
    antwort: "Die Masse beträgt {wert}.",
    zusammen: true,
  }, level, rng);
}

const VERDOPPELN: Record<1 | 2, Frage[]> = {
  1: [
    { frage: "Ein Ball wird doppelt so schwer, die Geschwindigkeit bleibt gleich. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird doppelt so groß.", falsch: [
      { text: "Sie wird viermal so groß.", grund: "Bei doppelter Masse wird die Energie nur doppelt so groß, nicht viermal." },
      { text: "Sie bleibt gleich.", grund: "Die Energie hängt von der Masse ab, also ändert sie sich." },
      { text: "Sie wird halb so groß.", grund: "Mehr Masse bedeutet mehr Energie, nicht weniger." },
    ], hint: "Die Energie ist proportional zur Masse. Was heißt das bei doppelter Masse?", erklaerung: "Die Bewegungsenergie ist proportional zur Masse: doppelte Masse, doppelte Energie." },
    { frage: "Ein Radfahrer wird durch einen schwereren Fahrer ersetzt, die Geschwindigkeit bleibt gleich. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird größer, weil die Masse größer ist.", falsch: [
      { text: "Sie wird kleiner, weil der Fahrer schwerer ist.", grund: "Mehr Masse bedeutet mehr Energie." },
      { text: "Sie bleibt gleich, weil die Geschwindigkeit gleich bleibt.", grund: "Die Energie hängt auch von der Masse ab." },
      { text: "Sie wird viermal so groß.", grund: "Nur bei doppelter Geschwindigkeit wird sie viermal so groß." },
    ], hint: "Was passiert mit der Energie, wenn die Masse wächst und die Geschwindigkeit gleich bleibt?", erklaerung: "Die Energie wächst mit der Masse." },
    { frage: "Ein Auto wird beladen, die Geschwindigkeit bleibt gleich. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird größer.", falsch: [
      { text: "Sie bleibt gleich.", grund: "Die Masse ändert sich, also ändert sich auch die Energie." },
      { text: "Sie wird kleiner.", grund: "Mehr Masse bedeutet mehr Energie." },
      { text: "Sie wird halb so groß.", grund: "Mehr Masse bedeutet mehr Energie." },
    ], hint: "Die Geschwindigkeit bleibt gleich. Welche Größe ändert sich?", erklaerung: "Die Energie wächst mit der Masse." },
    { frage: "Ein Lkw fährt mit halber Masse, die Geschwindigkeit bleibt gleich. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird halb so groß.", falsch: [
      { text: "Sie wird doppelt so groß.", grund: "Weniger Masse bedeutet weniger Energie." },
      { text: "Sie bleibt gleich.", grund: "Die Masse ändert sich, also ändert sich die Energie." },
      { text: "Sie wird viermal so groß.", grund: "Vierfach wird sie nur bei doppelter Geschwindigkeit." },
    ], hint: "Die Energie ist proportional zur Masse. Was heißt das bei halber Masse?", erklaerung: "Halbe Masse, halbe Energie." },
    { frage: "Ein Ball wird doppelt so schwer, die Geschwindigkeit bleibt gleich. Welche Aussage stimmt?", richtig: "Die Energie ist doppelt so groß, weil E proportional zu m ist.", falsch: [
      { text: "Die Energie ist viermal so groß, weil E proportional zu m ist.", grund: "Proportional zu m heißt: doppelte Masse, doppelte Energie." },
      { text: "Die Energie bleibt gleich, weil nur die Geschwindigkeit zählt.", grund: "Die Energie hängt auch von der Masse ab." },
      { text: "Die Energie wird halb so groß, weil die Masse im Nenner steht.", grund: "Die Masse steht im Zähler." },
    ], hint: "Schau dir die Formel an: Wo steht die Masse?", erklaerung: "Die Masse steht im Zähler, also wächst die Energie mit ihr." },
    { frage: "Ein Radfahrer fährt mit doppelter Masse, die Geschwindigkeit bleibt gleich. Was gilt?", richtig: "Die Energie ist doppelt so groß.", falsch: [
      { text: "Die Energie ist viermal so groß.", grund: "Vierfach wird sie nur bei doppelter Geschwindigkeit." },
      { text: "Die Energie ist halb so groß.", grund: "Mehr Masse bedeutet mehr Energie." },
      { text: "Die Energie bleibt gleich.", grund: "Die Masse ändert sich, also ändert sich die Energie." },
    ], hint: "Die Geschwindigkeit ist konstant. Welche Größe verdoppelt sich?", erklaerung: "Die Energie verdoppelt sich mit der Masse." },
    { frage: "Ein Auto wird mit doppelter Masse beladen, die Geschwindigkeit bleibt gleich. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird doppelt so groß.", falsch: [
      { text: "Sie wird viermal so groß.", grund: "Die Geschwindigkeit ist nicht doppelt." },
      { text: "Sie bleibt gleich.", grund: "Die Masse ändert sich." },
      { text: "Sie wird halb so groß.", grund: "Mehr Masse bedeutet mehr Energie." },
    ], hint: "Die Energie ist proportional zur Masse.", erklaerung: "Doppelte Masse, doppelte Energie." },
    { frage: "Ein Bus fährt mit halber Masse, die Geschwindigkeit bleibt gleich. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird halb so groß.", falsch: [
      { text: "Sie wird doppelt so groß.", grund: "Weniger Masse bedeutet weniger Energie." },
      { text: "Sie bleibt gleich.", grund: "Die Masse ändert sich." },
      { text: "Sie wird viermal so groß.", grund: "Vierfach wird sie nur bei doppelter Geschwindigkeit." },
    ], hint: "Die Energie ist proportional zur Masse.", erklaerung: "Halbe Masse, halbe Energie." },
    { frage: "Ein Skateboarder nimmt einen schweren Rucksack auf, sodass sich die Gesamtmasse verdreifacht. Das Tempo bleibt gleich.", richtig: "Die Bewegungsenergie verdreifacht sich.", falsch: [
      { text: "Die Bewegungsenergie verneunfacht sich.", grund: "Neunfach wird sie nur bei dreifacher Geschwindigkeit." },
      { text: "Die Bewegungsenergie bleibt unverändert.", grund: "Die Masse geht direkt in die kinetische Energie ein." },
      { text: "Die Bewegungsenergie wird gedrittelt.", grund: "Mehr Masse vergrößert die Bewegungsenergie." },
    ], hint: "Wie hängt E_kin von der Masse m ab?", erklaerung: "Wegen E_kin ~ m verdreifacht sich bei dreifacher Masse auch die Bewegungsenergie." },
    { frage: "Eine Lore im Bergwerk wird mit Schotter beladen, wodurch ihre Masse vervierfacht wird. Die Rollgeschwindigkeit bleibt gleich.", richtig: "Die Bewegungsenergie wird viermal so groß.", falsch: [
      { text: "Die Bewegungsenergie wird 16-mal so groß.", grund: "16-fach wird sie nur bei vierfacher Geschwindigkeit." },
      { text: "Die Bewegungsenergie verdoppelt sich.", grund: "Die Masse vervierfacht sich, nicht nur verdoppelt." },
      { text: "Die Bewegungsenergie sinkt auf ein Viertel.", grund: "Größere Masse bedeutet mehr Bewegungsenergie." },
    ], hint: "E_kin ist direkt proportional zur Masse.", erklaerung: "Vierfache Masse bei gleichem Tempo bedeutet vierfache Bewegungsenergie." },
    { frage: "Zwei identisch schnelle Karts fahren nebeneinander. Kart A hat die dreifache Masse von Kart B. Welcher Vergleich stimmt?", richtig: "Kart A besitzt dreimal so viel Bewegungsenergie wie Kart B.", falsch: [
      { text: "Kart A besitzt sechsmal so viel Bewegungsenergie wie Kart B.", grund: "Der Zusammenhang ist linear, nicht sechsfach." },
      { text: "Beide Karts besitzen genau gleich viel Bewegungsenergie.", grund: "Unterschiedliche Massen führen zu unterschiedlichen Energiewerten." },
      { text: "Kart B besitzt dreimal so viel Bewegungsenergie wie Kart A.", grund: "Das schwerere Kart besitzt die größere Energie." },
    ], hint: "Gleiches Tempo: Welchen Einfluss hat die Masse?", erklaerung: "Bei gleicher Geschwindigkeit ist die Energie proportional zur Masse." },
    { frage: "Ein Güterzug leert unterwegs einen Tankwagen, sodass seine Gesamtmasse um ein Viertel sinkt (auf 75 %). Das Tempo bleibt konstant.", richtig: "Die Bewegungsenergie sinkt ebenfalls auf 75 % des ursprünglichen Werts.", falsch: [
      { text: "Die Bewegungsenergie bleibt gleich, da das Tempo gleich ist.", grund: "Die Masse hat abgenommen." },
      { text: "Die Bewegungsenergie sinkt auf (0,75)² = 56 %.", grund: "Die Masse wird nicht quadriert." },
      { text: "Die Bewegungsenergie steigt, weil der Zug leichter rollt.", grund: "Kinetische Energie ist proportional zur Masse." },
    ], hint: "Die Masse sinkt linear.", erklaerung: "Die Bewegungsenergie verhält sich direkt proportional zur Masse." },
    { frage: "Ein fliegender Pfeil trifft auf ein Ziel. Wie ändert sich seine Bewegungsenergie, wenn man einen Pfeil mit fünffacher Masse bei gleichem Tempo verschießt?", richtig: "Sie wird fünfmal so groß.", falsch: [
      { text: "Sie wird 25-mal so groß.", grund: "Nur die Geschwindigkeit geht quadratisch ein, die Masse linear." },
      { text: "Sie bleibt exakt gleich groß.", grund: "Die Masse bestimmt die Bewegungsenergie mit." },
      { text: "Sie wird um den Faktor Wurzel aus 5 größer.", grund: "Die Masse steht nicht unter einer Wurzel in der Formel." },
    ], hint: "E_kin = 0,5 · m · v²: Wo steht m?", erklaerung: "Die Masse geht mit der ersten Potenz ein: fünffache Masse bedeutet fünffache Energie." },
    { frage: "Ein Eisstock wird geworfen. Ein zweiter Stock mit halber Masse gleitet mit genau demselben Tempo.", richtig: "Der leichtere Stock hat genau halb so viel Bewegungsenergie.", falsch: [
      { text: "Der leichtere Stock hat ein Viertel der Bewegungsenergie.", grund: "Ein Viertel wäre bei halber Geschwindigkeit der Fall." },
      { text: "Der leichtere Stock hat doppelt so viel Bewegungsenergie.", grund: "Geringere Masse bedeutet weniger Energie." },
      { text: "Beide Stöcke haben denselben Energiebetrag.", grund: "Die Masse beeinflusst die Bewegungsenergie linear." },
    ], hint: "Halbe Masse bei gleicher Geschwindigkeit.", erklaerung: "Halbe Masse ergibt genau halbe Bewegungsenergie." },
  ],
  2: [
    { frage: "Ein Auto fährt doppelt so schnell. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird viermal so groß.", falsch: [
      { text: "Sie wird doppelt so groß.", grund: "Die Geschwindigkeit steht im Quadrat: doppelt so schnell, viermal so viel Energie." },
      { text: "Sie wird achtmal so groß.", grund: "Achtfach wäre bei dreifacher Geschwindigkeit." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich, also ändert sich die Energie." },
    ], hint: "Die Geschwindigkeit steht in der Formel im Quadrat. Was heißt das?", erklaerung: "Doppelte Geschwindigkeit, vierfache Energie." },
    { frage: "Ein Auto fährt dreimal so schnell. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird neunmal so groß.", falsch: [
      { text: "Sie wird dreimal so groß.", grund: "Die Geschwindigkeit steht im Quadrat: dreimal so schnell, neunmal so viel Energie." },
      { text: "Sie wird sechs mal so groß.", grund: "Sechsmal wäre nicht das Quadrat von drei." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Rechne das Quadrat der Geschwindigkeit.", erklaerung: "Dreifache Geschwindigkeit, neunfache Energie." },
    { frage: "Ein Lkw fährt mit doppelter Geschwindigkeit. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird viermal so groß.", falsch: [
      { text: "Sie wird doppelt so groß.", grund: "Die Geschwindigkeit steht im Quadrat." },
      { text: "Sie wird halb so groß.", grund: "Mehr Geschwindigkeit bedeutet mehr Energie." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Die Geschwindigkeit steht im Quadrat.", erklaerung: "Doppelte Geschwindigkeit, vierfache Energie." },
    { frage: "Ein Radfahrer fährt mit dreifacher Geschwindigkeit. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird neunmal so groß.", falsch: [
      { text: "Sie wird dreimal so groß.", grund: "Die Geschwindigkeit steht im Quadrat." },
      { text: "Sie wird zwölfmal so groß.", grund: "Zwölfmal ist nicht das Quadrat von drei." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Rechne das Quadrat von drei.", erklaerung: "Dreifache Geschwindigkeit, neunfache Energie." },
    { frage: "Ein Ball fliegt doppelt so schnell. Wie ändert sich seine Bewegungsenergie?", richtig: "Sie wird viermal so groß.", falsch: [
      { text: "Sie wird doppelt so groß.", grund: "Die Geschwindigkeit steht im Quadrat." },
      { text: "Sie wird halb so groß.", grund: "Mehr Geschwindigkeit bedeutet mehr Energie." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Die Geschwindigkeit steht im Quadrat.", erklaerung: "Doppelte Geschwindigkeit, vierfache Energie." },
    { frage: "Ein Zug fährt mit doppelter Geschwindigkeit. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird viermal so groß.", falsch: [
      { text: "Sie wird doppelt so groß.", grund: "Die Geschwindigkeit steht im Quadrat." },
      { text: "Sie wird achtmal so groß.", grund: "Achtfach wäre bei doppelter Geschwindigkeit nicht richtig." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Die Geschwindigkeit steht im Quadrat.", erklaerung: "Doppelte Geschwindigkeit, vierfache Energie." },
    { frage: "Ein Motorrad fährt mit dreifacher Geschwindigkeit. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird neunmal so groß.", falsch: [
      { text: "Sie wird dreimal so groß.", grund: "Die Geschwindigkeit steht im Quadrat." },
      { text: "Sie wird sechs mal so groß.", grund: "Sechsmal ist nicht das Quadrat von drei." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Rechne das Quadrat von drei.", erklaerung: "Dreifache Geschwindigkeit, neunfache Energie." },
    { frage: "Ein Auto fährt mit halber Geschwindigkeit. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird ein Viertel so groß.", falsch: [
      { text: "Sie wird halb so groß.", grund: "Die Geschwindigkeit steht im Quadrat: halbe Geschwindigkeit, ein Viertel Energie." },
      { text: "Sie wird doppelt so groß.", grund: "Weniger Geschwindigkeit bedeutet weniger Energie." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Rechne das Quadrat von einhalb.", erklaerung: "Halbe Geschwindigkeit, ein Viertel Energie." },
    { frage: "Ein Rennboot fährt mit vierfacher Geschwindigkeit. Wie ändert sich seine Bewegungsenergie?", richtig: "Sie wird 16-mal so groß.", falsch: [
      { text: "Sie wird viermal so groß.", grund: "Die Geschwindigkeit steht im Quadrat: 4² = 16." },
      { text: "Sie wird achtmal so groß.", grund: "Acht wäre nur das Doppelte von vier, nicht das Quadrat." },
      { text: "Sie bleibt konstant.", grund: "Bei vierfachem Tempo ändert sich die Energie dramatisch." },
    ], hint: "Quadriere die Zahl 4.", erklaerung: "Vierfache Geschwindigkeit führt zu 4² = 16-facher kinetischer Energie." },
    { frage: "Ein Skifahrer verringert sein Tempo auf ein Drittel. Wie ändert sich die kinetische Energie?", richtig: "Sie sinkt auf ein Neuntel des ursprünglichen Werts.", falsch: [
      { text: "Sie sinkt auf ein Drittel.", grund: "Die Geschwindigkeit geht quadratisch ein: (1/3)² = 1/9." },
      { text: "Sie sinkt auf die Hälfte.", grund: "Die quadratische Abhängigkeit bewirkt eine viel stärkere Abnahme." },
      { text: "Sie sinkt auf ein Sechstel.", grund: "Das Quadrat von 3 ist 9, nicht 6." },
    ], hint: "Rechne (1/3)².", erklaerung: "Ein Drittel der Geschwindigkeit bedeutet (1/3)² = 1/9 der Energie." },
    { frage: "Ein Gepard sprintet fünfmal so schnell wie eine Gazelle im Trab (gleiche Masse angenommen). Um welchen Faktor ist seine Bewegungsenergie größer?", richtig: "Um den Faktor 25.", falsch: [
      { text: "Um den Faktor 5.", grund: "Die Geschwindigkeit wird quadriert: 5² = 25." },
      { text: "Um den Faktor 10.", grund: "Zehn ist 2 · 5, nicht 5²." },
      { text: "Um den Faktor 50.", grund: "5² ergibt 25." },
    ], hint: "Quadriere den Geschwindigkeitsfaktor 5.", erklaerung: "5² = 25: Die Bewegungsenergie ist 25-mal so groß." },
    { frage: "Ein Windrad dreht sich bei Sturm mit doppelter Blattspitzengeschwindigkeit. Wie ändert sich die kinetische Energie der Rotorblätter?", richtig: "Sie vervierfacht sich.", falsch: [
      { text: "Sie verdoppelt sich lediglich.", grund: "Die Geschwindigkeit geht quadratisch in die kinetische Energie ein." },
      { text: "Sie verachtfacht sich.", grund: "Vierfach ist das Quadrat von 2." },
      { text: "Sie bleibt konstant, da die Rotormasse gleich ist.", grund: "Die Geschwindigkeit hat sich verdoppelt." },
    ], hint: "E_kin wächst mit v².", erklaerung: "Doppelte Geschwindigkeit ergibt 2² = 4-fache Rotationsenergie." },
    { frage: "Ein E-Scooter beschleunigt von 10 km/h auf 20 km/h. Wie viel kinetische Energie hat er nun im Vergleich zu vorher?", richtig: "Viermal so viel.", falsch: [
      { text: "Doppelt so viel.", grund: "Die Geschwindigkeit hat sich verdoppelt, die Energie vervierfacht sich." },
      { text: "Achtmal so viel.", grund: "2² = 4, nicht 8." },
      { text: "Gleich viel.", grund: "Bei höherem Tempo steigt die kinetische Energie stark an." },
    ], hint: "20 km/h ist das Doppelte von 10 km/h.", erklaerung: "Verdopplung der Geschwindigkeit bedeutet vierfache Energie." },
    { frage: "Ein Flugzeug verlangsamt sich im Landeanflug auf die halbe Reisegeschwindigkeit. Welcher Teil der anfänglichen kinetischen Energie ist noch vorhanden?", richtig: "Genau 25 % (ein Viertel).", falsch: [
      { text: "Genau 50 % (die Hälfte).", grund: "Wegen v² bleibt nur (1/2)² = 1/4 der Energie übrig." },
      { text: "Genau 10 %.", grund: "Ein Viertel entspricht 25 %." },
      { text: "Genau 75 %.", grund: "75 % wurden abgebaut, 25 % bleiben übrig." },
    ], hint: "Rechne (1/2)².", erklaerung: "Bei halber Geschwindigkeit verbleibt (1/2)² = 1/4 = 25 % der Bewegungsenergie." },
  ],
};

/** Stufe 3 (Katalog 1.2): Masse und Geschwindigkeit zugleich ändern, dann Bremsweg bei zwei Geschwindigkeiten */
function verdoppelnL3(rng: Rng): Gen {
  const so = (k: number) => (k === 2 ? "doppelt so" : k === 3 ? "dreimal so" : k === 0.5 ? "halb so" : `${zahl(k)}-mal so`);
  const fak = (k: number) => `${Number.isInteger(k) ? "" : "Etwa "}${zahl(Number(k.toFixed(2)))}-mal so groß.`;
  const km = pick(rng, [2, 3, 0.5]);
  const kv = pick(rng, [2, 3, 1.5].filter((x) => x !== km));
  const wer = pick(rng, [{ n: "Ein Lieferwagen", schwer: "beladen" }, { n: "Ein Fahrradanhänger", schwer: "beladen" }, { n: "Ein Schlitten", schwer: "besetzt" }] as const);
  const [v1, v2] = pick(rng, [[30, 50], [50, 70], [30, 40], [100, 130], [50, 100], [40, 60]] as const);
  const r = v2 / v1;
  const weg = (k: number) => `${Number.isInteger(k) ? "" : "Etwa "}${zahl(Number(k.toFixed(2)))}-mal so lang.`;
  return {
    intro: [],
    steps: [
      schritt(`${wer.n} ist ${so(km)} schwer ${wer.schwer} und fährt ${so(kv)} schnell wie vorher. Wie ändert sich seine Bewegungsenergie?`, [wahl(rng, fak(km * kv * kv), [
        WG(fak(km * kv), "Die Masse hast du berücksichtigt. Wie geht die Geschwindigkeit in die Bewegungsenergie ein?"),
        WG(fak(kv * kv), "Die Geschwindigkeit hast du richtig quadriert. Was ist mit der Masse?"),
      ])], "Wie hängt die Bewegungsenergie von der Masse ab, wie von der Geschwindigkeit?", `Faktor ${zahl(km)} für die Masse, Faktor ${zahl(kv)}² = ${zahl(kv * kv)} für die Geschwindigkeit: zusammen ${zahl(km)} · ${zahl(kv * kv)} = ${zahl(km * kv * kv)}.`),
      schritt(`Ein Auto bremst einmal aus ${zahl(v1)} km/h und einmal aus ${zahl(v2)} km/h mit derselben Bremskraft. Wie ändert sich der Bremsweg?`, [wahl(rng, weg(r * r), [
        WG(weg(r), "Das ist das Verhältnis der Geschwindigkeiten. Wie hängt die Bewegungsenergie, die die Bremse umsetzen muss, von der Geschwindigkeit ab?"),
        WG("Er bleibt gleich lang.", "Bei höherer Geschwindigkeit hat das Auto mehr Bewegungsenergie. Was folgt für den Bremsweg?"),
      ])], "Die Bremse muss die ganze Bewegungsenergie umsetzen. Wie hängt diese von der Geschwindigkeit ab?", `Bei gleicher Bremskraft wächst der Bremsweg wie die Bewegungsenergie mit v²: (${zahl(v2)} : ${zahl(v1)})² ≈ ${zahl(Number((r * r).toFixed(2)))}.`),
    ],
    context: `verdoppeln 3 ${km} ${kv} ${wer.n} ${v1} ${v2}`,
  };
}

function bewegungsenergieVerdoppeln(level: Level, rng: Rng): Gen {
  if (level === 3) return verdoppelnL3(rng);
  return fragen(VERDOPPELN[level], rng, 2);
}

type EinheitenCheckSpec = Parameters<typeof einheitenCheck>[0];

const EINHEITEN_L1: EinheitenCheckSpec[] = [
  { art: "einheit", frage: "Welche Einheit entsteht, wenn du Masse, Ortsfaktor und Höhe multiplizierst?", ausdruck: "kg*(N/kg)*m", ergebnis: "J", falsche: ["N", "W", "kg"] },
  { art: "einheit", frage: "Welche Einheit entsteht bei Kraft mal Weg (N · m)?", ausdruck: "N*m", ergebnis: "J", falsche: ["N", "W", "kg"] },
  { art: "einheit", frage: "Welche Einheit hat das Produkt aus Leistung und Zeit (W · s)?", ausdruck: "W*s", ergebnis: "J", falsche: ["W", "J/s", "W/s"] },
  { art: "einheit", frage: "Welche Einheit hat der Quotient aus Energie und Zeit (J / s)?", ausdruck: "J/s", ergebnis: "W", falsche: ["J", "W*s", "J*s"] },
  { art: "einheit", frage: "Welche Einheit hat der Quotient aus Energie und Weg (J / m)?", ausdruck: "J/m", ergebnis: "N", falsche: ["J", "W", "N*m"] },
  { art: "einheit", frage: "Welche Einheit hat das Produkt aus Masse und Beschleunigung (kg · m/s²)?", ausdruck: "kg*m/s^2", ergebnis: "N", falsche: ["J", "W", "kg"] },
  { art: "formel", frage: "Welche Formel liefert eine Energie in Joule?", gesucht: "J", kandidaten: [
    { gleichung: "E = m * g * h", symbole: ["E", "m", "g", "h"], einheit: "J" },
    { gleichung: "v = s / t", symbole: ["v", "s", "t"], einheit: "m/s" },
    { gleichung: "F = m * g", symbole: ["F", "m", "g"], einheit: "N" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine mechanische Energie aus Kraft und Weg?", gesucht: "J", kandidaten: [
    { gleichung: "E = F * s", symbole: ["E", "F", "s"], einheit: "J" },
    { gleichung: "v = s / t", symbole: ["v", "s", "t"], einheit: "m/s" },
    { gleichung: "F = m * g", symbole: ["F", "m", "g"], einheit: "N" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine Leistung in Watt?", gesucht: "W", kandidaten: [
    { gleichung: "P = E / t", symbole: ["P", "E", "t"], einheit: "W" },
    { gleichung: "E = m * g * h", symbole: ["E", "m", "g", "h"], einheit: "J" },
    { gleichung: "v = s / t", symbole: ["v", "s", "t"], einheit: "m/s" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine Geschwindigkeit in m/s?", gesucht: "m/s", kandidaten: [
    { gleichung: "v = s / t", symbole: ["v", "s", "t"], einheit: "m/s" },
    { gleichung: "E = m * g * h", symbole: ["E", "m", "g", "h"], einheit: "J" },
    { gleichung: "F = m * g", symbole: ["F", "m", "g"], einheit: "N" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine Kraft in Newton?", gesucht: "N", kandidaten: [
    { gleichung: "F = m * g", symbole: ["F", "m", "g"], einheit: "N" },
    { gleichung: "E = m * g * h", symbole: ["E", "m", "g", "h"], einheit: "J" },
    { gleichung: "P = E / t", symbole: ["P", "E", "t"], einheit: "W" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine Leistung aus Kraft und Geschwindigkeit?", gesucht: "W", kandidaten: [
    { gleichung: "P = F * v", symbole: ["P", "F", "v"], einheit: "W" },
    { gleichung: "E = F * s", symbole: ["E", "F", "s"], einheit: "J" },
    { gleichung: "s = v * t", symbole: ["s", "v", "t"], einheit: "m" },
  ] },
];

const EINHEITEN_L2: EinheitenCheckSpec[] = [
  { art: "einheit", frage: "Welche Einheit hat das Produkt aus Masse und Geschwindigkeit im Quadrat?", ausdruck: "kg*(m/s)^2", ergebnis: "J", falsche: ["N", "W", "kg*m/s"] },
  { art: "einheit", frage: "Welche Einheit hat das Produkt aus Spannung und Stromstärke?", ausdruck: "V*A", ergebnis: "W", falsche: ["V", "A", "V/A"] },
  { art: "einheit", frage: "Welche Einheit entspricht Wattstunden (W · h)?", ausdruck: "W*h", ergebnis: "J", falsche: ["W", "W/h", "N"] },
  { art: "einheit", frage: "Welche Einheit entspricht Kilowattstunden (kW · h)?", ausdruck: "kW*h", ergebnis: "J", falsche: ["W", "kW/h", "N"] },
  { art: "einheit", frage: "Welche Einheit hat der Quotient aus Energie und Masse?", ausdruck: "J/kg", ergebnis: "J/kg", falsche: ["J", "kg", "J*kg"] },
  { art: "einheit", frage: "Welche Einheit hat der Quotient aus Kilojoule und Sekunde (kJ / s)?", ausdruck: "kJ/s", ergebnis: "kW", falsche: ["J", "W*s", "kJ"] },
  { art: "formel", frage: "Welche Formel liefert eine Energie in Kilowattstunden?", gesucht: "kWh", kandidaten: [
    { gleichung: "E = P * t", symbole: ["E", "P", "t"], einheit: "kWh" },
    { gleichung: "P = E / t", symbole: ["P", "E", "t"], einheit: "W" },
    { gleichung: "v = s / t", symbole: ["v", "s", "t"], einheit: "m/s" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine kinetische Energie in Joule?", gesucht: "J", kandidaten: [
    { gleichung: "E = 1/2 * m * v^2", symbole: ["E", "m", "v"], einheit: "J" },
    { gleichung: "p = m * v", symbole: ["p", "m", "v"], einheit: "kg*m/s" },
    { gleichung: "a = v / t", symbole: ["a", "v", "t"], einheit: "m/s^2" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine elektrische Leistung in Watt?", gesucht: "W", kandidaten: [
    { gleichung: "P = U * I", symbole: ["P", "U", "I"], einheit: "W" },
    { gleichung: "E = U * I * t", symbole: ["E", "U", "I", "t"], einheit: "J" },
    { gleichung: "R = U / I", symbole: ["R", "U", "I"], einheit: "V/A" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine Hubarbeit in Joule?", gesucht: "J", kandidaten: [
    { gleichung: "W = m * g * h", symbole: ["W", "m", "g", "h"], einheit: "J" },
    { gleichung: "P = W / t", symbole: ["P", "W", "t"], einheit: "W" },
    { gleichung: "F = m * g", symbole: ["F", "m", "g"], einheit: "N" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine Bremskraft in Newton?", gesucht: "N", kandidaten: [
    { gleichung: "F = E / s", symbole: ["F", "E", "s"], einheit: "N" },
    { gleichung: "E = F * s", symbole: ["E", "F", "s"], einheit: "J" },
    { gleichung: "P = E / t", symbole: ["P", "E", "t"], einheit: "W" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine Zeitdauer in Sekunden?", gesucht: "s", kandidaten: [
    { gleichung: "t = E / P", symbole: ["t", "E", "P"], einheit: "s" },
    { gleichung: "E = P * t", symbole: ["E", "P", "t"], einheit: "J" },
    { gleichung: "P = E * t", symbole: ["P", "E", "t"], einheit: "J*s" },
  ] },
];

const EINHEITEN_L3: EinheitenCheckSpec[] = [
  { art: "einheit", frage: "Welche Einheit hat das Produkt aus spezifischer Wärmekapazität, Masse und Temperaturänderung?", ausdruck: "(J/(kg*K))*kg*K", ergebnis: "J", falsche: ["J/K", "J*K", "J/(kg*K)"] },
  { art: "einheit", frage: "Welche Einheit hat das Produkt aus Spannung, Stromstärke und Zeit (V · A · s)?", ausdruck: "V*A*s", ergebnis: "J", falsche: ["W", "V/s", "A/s"] },
  { art: "einheit", frage: "Welche Einheit hat das Produkt aus Masse und Geschwindigkeit im Quadrat?", ausdruck: "kg*(m/s)^2", ergebnis: "J", falsche: ["N", "W", "kg*m/s"] },
  { art: "einheit", frage: "Welche Einheit hat der Quotient aus Energie und Masse (J / kg)?", ausdruck: "J/kg", ergebnis: "J/kg", falsche: ["J", "kg", "J*kg"] },
  { art: "einheit", frage: "Welche Einheit entsteht bei Druck mal Volumen (Pa · m³)?", ausdruck: "Pa*m^3", ergebnis: "J", falsche: ["N", "W", "Pa"] },
  { art: "einheit", frage: "Welche Einheit hat der Quotient aus Kraft und Fläche (N / m²)?", ausdruck: "N/m^2", ergebnis: "Pa", falsche: ["J", "W", "N*m"] },
  { art: "formel", frage: "Welche Formel liefert eine thermische Energie in Joule?", gesucht: "J", kandidaten: [
    { gleichung: "E = c * m * T", symbole: ["E", "c", "m", "T"], einheit: "J" },
    { gleichung: "P = E / t", symbole: ["P", "E", "t"], einheit: "W" },
    { gleichung: "c = E / m", symbole: ["c", "E", "m"], einheit: "J/kg" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine kinetische Energie in Joule?", gesucht: "J", kandidaten: [
    { gleichung: "E = 1/2 * m * v^2", symbole: ["E", "m", "v"], einheit: "J" },
    { gleichung: "p = m * v", symbole: ["p", "m", "v"], einheit: "kg*m/s" },
    { gleichung: "a = v / t", symbole: ["a", "v", "t"], einheit: "m/s^2" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine elektrische Leistung in Watt?", gesucht: "W", kandidaten: [
    { gleichung: "P = U * I", symbole: ["P", "U", "I"], einheit: "W" },
    { gleichung: "E = U * I * t", symbole: ["E", "U", "I", "t"], einheit: "J" },
    { gleichung: "R = U / I", symbole: ["R", "U", "I"], einheit: "V/A" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine mechanische Spannung oder Druck in Pascal?", gesucht: "Pa", kandidaten: [
    { gleichung: "p = F / A", symbole: ["p", "F", "A"], einheit: "Pa" },
    { gleichung: "F = m * g", symbole: ["F", "m", "g"], einheit: "N" },
    { gleichung: "W = F * s", symbole: ["W", "F", "s"], einheit: "J" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine Bremsverzögerung in m/s²?", gesucht: "m/s^2", kandidaten: [
    { gleichung: "a = F / m", symbole: ["a", "F", "m"], einheit: "m/s^2" },
    { gleichung: "v = s / t", symbole: ["v", "s", "t"], einheit: "m/s" },
    { gleichung: "E = F * s", symbole: ["E", "F", "s"], einheit: "J" },
  ] },
  { art: "formel", frage: "Welche Formel liefert eine potentielle Energie im Gravitationsfeld?", gesucht: "J", kandidaten: [
    { gleichung: "E = m * g * h", symbole: ["E", "m", "g", "h"], einheit: "J" },
    { gleichung: "P = m * g * h / t", symbole: ["P", "m", "g", "h", "t"], einheit: "W" },
    { gleichung: "F = m * g", symbole: ["F", "m", "g"], einheit: "N" },
  ] },
];

function energieeinheitenPruefen(level: Level, rng: Rng): Gen {
  const pool = level === 1 ? EINHEITEN_L1 : level === 2 ? EINHEITEN_L2 : EINHEITEN_L3;
  const [s1, s2] = sample(rng, pool, 2);
  const a1 = einheitenCheck(s1, rng);
  const a2 = einheitenCheck(s2, rng);
  return {
    intro: [],
    steps: [...a1.steps, ...a2.steps],
    context: `einheiten-check ${level} ${s1.frage.slice(0, 12)} | ${s2.frage.slice(0, 12)}`,
  };
}

const ENERGIE_SCHAETZEN_POOL = [
  { frage: "Wie viel Energie steckt ungefähr in einem Schokoriegel?", wert: 2, einheit: "MJ", vergleich: "Ein Schokoriegel hat etwa 500 kcal, das sind etwa 2 MJ chemische Energie." },
  { frage: "Wie viel Bewegungsenergie hat ein Auto bei 100 km/h ungefähr?", wert: 400, einheit: "kJ", vergleich: "Ein 1200-kg-Auto bei 100 km/h besitzt etwa 400 kJ Bewegungsenergie." },
  { frage: "Wie viel elektrische Energie bezieht ein Vier-Personen-Haushalt an einem Tag ungefähr?", wert: 10, einheit: "kWh", vergleich: "Ein durchschnittlicher Haushalt bezieht etwa 10 kWh elektrische Energie am Tag." },
  { frage: "Wie viel Höhenenergie hat ein Mensch (60 kg) auf einem 10-m-Sprungturm ungefähr?", wert: 6, einheit: "kJ", vergleich: "Ein 60-kg-Mensch auf 10 m hat etwa 6 kJ Höhenenergie." },
  { frage: "Wie viel chemische Energie speichert eine AA-Alkali-Batterie (Mignonzelle) ungefähr?", wert: 10, einheit: "kJ", vergleich: "Eine typische Alkali-Mignonzelle speichert etwa 10 kJ bis 14 kJ Energie." },
  { frage: "Wie viel elektrische Energie speichert ein voll geladener Smartphone-Akku ungefähr?", wert: 50, einheit: "kJ", vergleich: "Ein Smartphone-Akku mit ca. 4000 mAh bei 3,7 V speichert rund 50 kJ." },
  { frage: "Wie viel thermische Energie wird benötigt, um 1 Liter kaltes Leitungswasser zum Kochen zu bringen?", wert: 350, einheit: "kJ", vergleich: "Um 1 Liter Wasser von 15 °C auf 100 °C zu erwärmen, benötigt man rund 350 kJ." },
  { frage: "Wie viel Energie wird für ein warmes Duschbad (ca. 50 Liter) benötigt?", wert: 7, einheit: "MJ", vergleich: "Für 50 Liter Duschwasser werden etwa 6 bis 8 MJ benötigt." },
  { frage: "Wie viel Bewegungsenergie hat ein gehender Mensch (70 kg, ca. 5 km/h)?", wert: 70, einheit: "J", vergleich: "Ein 70-kg-Fußgänger bei 1,4 m/s hat rund 70 J Bewegungsenergie." },
  { frage: "Wie viel Bewegungsenergie besitzt ein Radfahrer mit Rad (80 kg) bei 20 km/h?", wert: 1200, einheit: "J", vergleich: "Bei ca. 5,6 m/s besitzt das System etwa 1200 J Bewegungsenergie." },
  { frage: "Wie viel Energie wird benötigt, um eine 10-kg-Kiste auf ein 1 m hohes Podest zu heben?", wert: 100, einheit: "J", vergleich: "Hubenergie: 10 kg · 10 N/kg · 1 m = 100 J." },
  { frage: "Wie viel Energie liefert das vollständige Abbrennen eines Teelichts ungefähr?", wert: 120, einheit: "kJ", vergleich: "Ein Teelicht aus ca. 15 g Wachs liefert rund 120 kJ thermische Energie." },
  { frage: "Wie viel elektrische Energie benötigt eine Waschmaschine für einen 60-Grad-Waschgang?", wert: 1, einheit: "kWh", vergleich: "Ein moderner 60-Grad-Waschgang benötigt rund 1 kWh Energie." },
  { frage: "Wie viel Bewegungsenergie besitzt ein voll besetzter ICE (400 t) bei 250 km/h Reisegeschwindigkeit ungefähr?", wert: 1000, einheit: "MJ", vergleich: "Ein 400-Tonnen-Zug bei knapp 70 m/s besitzt etwa 1000 MJ (1 GJ) Bewegungsenergie." },
  { frage: "Wie viel Höhenenergie gewinnt ein 20-kg-Koffer, wenn man ihn in die 3. Etage (10 m) trägt?", wert: 2, einheit: "kJ", vergleich: "20 kg · 10 N/kg · 10 m = 2000 J = 2 kJ." },
  { frage: "Wie viel Energie überträgt eine Mikrowelle mit 800 W Leistung in 2 Minuten Betriebszeit?", wert: 100, einheit: "kJ", vergleich: "800 W · 120 s = 96 kJ ≈ 100 kJ." },
];

function energieEinheitenWechseln(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const vonJ = rng() < 0.5;
    const wert = pick(rng, [
      100, 150, 200, 250, 300, 400, 500, 600, 700, 750, 800, 900, 1000, 1200, 1500, 1800,
      2000, 2400, 2500, 3000, 3500, 4000, 4500, 5000, 6000, 7500, 8000, 9000, 10000, 12000, 15000, 20000,
    ]);
    return {
      intro: [],
      steps: [
        ...einheitUmrechnen({ stufe: 1, wert, von: vonJ ? "J" : "kJ", nach: vonJ ? "kJ" : "J", symbol: "E", kette: vonJ ? [{ zaehler: "1 kJ", nenner: "1000 J" }] : [{ zaehler: "1000 J", nenner: "1 kJ" }] }, rng).steps,
        ...einheitUmrechnen({ stufe: 1, wert: wert * 2, von: vonJ ? "kJ" : "J", nach: vonJ ? "J" : "kJ", symbol: "E", kette: vonJ ? [{ zaehler: "1000 J", nenner: "1 kJ" }] : [{ zaehler: "1 kJ", nenner: "1000 J" }] }, rng).steps,
      ],
      context: `einheiten-wechseln 1 ${wert}${vonJ ? "J" : "kJ"}`,
    };
  }
  if (level === 2) {
    const vonKWh = rng() < 0.5;
    const wert = pick(rng, [
      0.1, 0.2, 0.25, 0.4, 0.5, 0.6, 0.75, 0.8, 1, 1.2, 1.5, 1.8, 2, 2.4, 2.5, 3,
      3.5, 4, 4.5, 5, 6, 7.5, 8, 9, 10, 12, 15, 18, 20, 25, 30, 50,
    ]);
    const a = einheitUmrechnen({ stufe: 2, wert, von: vonKWh ? "kWh" : "Wh", nach: vonKWh ? "Wh" : "kWh", symbol: "E", kette: vonKWh ? [{ zaehler: "1000 Wh", nenner: "1 kWh" }] : [{ zaehler: "1 kWh", nenner: "1000 Wh" }] }, rng);
    const b = einheitUmrechnen({ stufe: 2, wert: Math.round(wert * 1000), von: vonKWh ? "Wh" : "kWh", nach: vonKWh ? "kWh" : "Wh", symbol: "E", kette: vonKWh ? [{ zaehler: "1 kWh", nenner: "1000 Wh" }] : [{ zaehler: "1000 Wh", nenner: "1 kWh" }] }, rng);
    return { intro: [], steps: [...a.steps, ...b.steps], context: `einheiten-wechseln 2 ${wert}${vonKWh ? "kWh" : "Wh"}` };
  }
  const [f1, f2] = sample(rng, ENERGIE_SCHAETZEN_POOL, 2);
  const a1 = schaetzen({ stufe: 3, frage: f1.frage, wert: f1.wert, einheit: f1.einheit, vergleich: f1.vergleich }, rng);
  const a2 = schaetzen({ stufe: 3, frage: f2.frage, wert: f2.wert, einheit: f2.einheit, vergleich: f2.vergleich }, rng);
  return {
    intro: [{ t: "text", parts: ["Schätze typische Energiewerte aus Natur, Alltag und Technik."] }],
    steps: [...a1.steps, ...a2.steps],
    context: `einheiten-wechseln 3 ${f1.einheit}-${f2.einheit} ${f1.wert}-${f2.wert}`,
  };
}

// ---------------------------------------------------------------------------
// 1.2 Doppelte Proportionalitäten und Leistung

function proportionalDoppelt(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const prop = rng() < 0.5;
    let x: number[], y: number[];
    if (prop) {
      const k = pick(rng, [1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20]);
      const xStart = pick(rng, [1, 2, 3, 5, 10]);
      const dx = pick(rng, [1, 2, 3, 4, 5]);
      x = [xStart, xStart + dx, xStart + 2 * dx, xStart + 3 * dx];
      y = x.map((v) => rund(v * k, 2));
    } else {
      const art = pick(rng, ["linear_offset", "quadratisch", "invers"]);
      const xStart = pick(rng, [1, 2, 3, 4]);
      x = [xStart, xStart + 1, xStart + 2, xStart + 3];
      if (art === "linear_offset") {
        const k = pick(rng, [2, 3, 4, 5]);
        const d = pick(rng, [2, 3, 5, 7]);
        y = x.map((v) => v * k + d);
      } else if (art === "quadratisch") {
        const k = pick(rng, [1, 2, 3]);
        y = x.map((v) => k * v * v);
      } else {
        const c = pick(rng, [24, 36, 48, 60]);
        y = x.map((v) => rund(c / v, 2));
      }
    }
    const tab = tabelle(["x", "y"], x.map((xv, i) => [[zahl(xv)], [zahl(y[i]!)]]), false);
    const falsch = prop
      ? [{ text: "y ist nicht proportional zu x.", grund: "Die Quotienten y/x sind überall gleich, also ist y proportional zu x." }, { text: "y ist unabhängig von x.", grund: "y ändert sich, wenn x sich ändert." }]
      : [{ text: "y ist proportional zu x.", grund: "Die Quotienten y/x sind nicht überall gleich." }, { text: "y ist unabhängig von x.", grund: "y ändert sich, wenn x sich ändert." }];
    return {
      intro: [{ t: "text", parts: ["Die Tabelle zeigt Messwerte zweier Größen x und y."] }],
      steps: [schritt("Wie hängt y von x ab?", [tab, wahl(rng, prop ? "y ist proportional zu x." : "y ist nicht proportional zu x.", falsch)], "Bilde den Quotienten y/x für jede Zeile. Bleibt er gleich?", prop ? "Die Quotienten y/x sind überall gleich, also ist y proportional zu x." : "Die Quotienten y/x sind nicht gleich, also ist y nicht proportional zu x.")],
      context: `proportional 1 ${prop ? "pro" : "nicht"} ${x.join(",")}`,
    };
  }
  if (level === 2) {
    const a = pick(rng, [2, 3, 4, 5, 6, 8]);
    const b = pick(rng, [2, 3, 4, 5, 6, 8]);
    let ax = pick(rng, [1, 2, 3, 4]);
    let bx = pick(rng, [1, 2, 3, 4]);
    if (ax === 1 && bx === 1) ax = 2;
    const factor = ax * bx;
    const y = a * b;
    const yNeu = a * ax * b * bx;
    const tab = tabelle(["a", "b", "y"], [[[zahl(a)], [zahl(b)], [zahl(y)]], [[zahl(a * ax)], [zahl(b * bx)], [zahl(yNeu)]]], false);
    return {
      intro: [{ t: "text", parts: [`y hängt von a und von b ab. In der ersten Zeile ist a = ${zahl(a)} und b = ${zahl(b)}.`] }],
      steps: [schritt("In der zweiten Zeile wird a mit dem Faktor " + zahl(ax) + " und b mit dem Faktor " + zahl(bx) + " multipliziert. Mit welchem Faktor wächst y?", [tab, wahl(rng, zahl(factor) + "-mal so groß", [
        ...[ax, bx, ax + bx, 1, Math.max(1, Math.round(factor / 2)), factor * 2]
          .filter((k) => k !== factor)
          .filter((k, i, arr) => arr.indexOf(k) === i)
          .slice(0, 3)
          .map((k) => ({ text: zahl(k) + "-mal so groß", grund: k === ax ? "Das ist nur der Faktor von a. b wirkt noch einmal." : k === bx ? "Das ist nur der Faktor von b. a wirkt noch einmal." : k === ax + bx ? "Du hast die Faktoren addiert. Bei getrennter Abhängigkeit werden sie multipliziert." : "Prüfe, wie beide Faktoren zusammenwirken." })),
      ])], "Ändert sich y, wenn sich a ändert? Und wenn sich b ändert? Wie wirken beide Änderungen zusammen?", `a wird ${zahl(ax)}-mal, b wird ${zahl(bx)}-mal so groß, also wird y ${zahl(ax)}-mal ${zahl(bx)}-mal = ${zahl(factor)}-mal so groß.`)],
      context: `proportional 2 ${a}${b}${ax}${bx}`,
    };
  }
  const y = pick(rng, [10, 12, 15, 16, 18, 20, 24, 25, 30, 32, 36, 40, 45, 48, 50, 60]);
  let ax = pick(rng, [1, 2, 3, 4]);
  let bx = pick(rng, [1, 2, 3, 4]);
  if (ax === 1 && bx === 1) ax = 2;
  const aText = ax === 1 ? "a bleibt gleich" : ax === 2 ? "a wird doppelt" : ax === 3 ? "a wird dreimal" : `a wird ${ax}-mal`;
  const bText = bx === 1 ? "b bleibt gleich" : bx === 2 ? "b wird doppelt" : bx === 3 ? "b wird dreimal" : `b wird ${bx}-mal`;
  const frage = `${aText}, ${bText}. Wie groß ist y?`;
  const yNeu = y * ax * bx;
  return {
    intro: [{ t: "text", parts: [`y ist proportional zu a und proportional zu b. In einem Versuch ist y = ${zahl(y)}.`] }],
    steps: [schritt(frage, [zahlFeld(yNeu, "", { relTolerance: 0.01 })], "Ändere zuerst a, dann b. Jede Änderung wirkt multiplikativ.", `y wird ${zahl(ax)}-mal und ${zahl(bx)}-mal so groß: ${zahl(y)} · ${zahl(ax)} · ${zahl(bx)} = ${zahl(yNeu)}.`)],
    context: `proportional 3 ${y}${ax}${bx}`,
  };
}

function ekinDiagramm(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const m = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20]);
    const v = pick(rng, [1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6]);
    const E = 0.5 * m * v * v;
    const rawMax = 0.5 * m * 64;
    const rawStep = Math.max(1, rawMax / 8);
    const niceSteps = [1, 2, 5, 10, 20, 25, 50, 100, 200];
    const yStep = niceSteps.find((s) => s >= rawStep) ?? 100;
    const yMax = Math.ceil(rawMax / yStep) * yStep;
    const graph: Content = { t: "coord", xMin: 0, xMax: 8, xStep: 1, yMin: 0, yMax, yStep, xLabel: "v in m/s", yLabel: "E in J", grid: true, graphs: [{ fn: `${0.5 * m}*x^2` }], vlines: [{ x: v, label: `v = ${zahl(v)}` }] };
    return {
      intro: [{ t: "text", parts: [`Das Diagramm zeigt die Bewegungsenergie eines Körpers mit ${zahl(m)} kg über der Geschwindigkeit.`] }],
      steps: [schritt(`Lies die Bewegungsenergie bei ${zahl(v)} m/s ab.`, [graph, zahlFeld(E, "J", { relTolerance: 0.02 })], "Suche den Wert auf der waagerechten Achse und gehe senkrecht bis zur Kurve.", `Bei ${zahl(v)} m/s ist die Bewegungsenergie ${zahl(E)} J.`)],
      context: `ekin-diagramm 1 ${m}${v}`,
    };
  }
  if (level === 2) {
    const m = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]);
    const vs = pick(rng, [
      [1, 2, 3, 4, 5],
      [2, 3, 4, 5, 6],
      [1, 2, 4, 6, 8],
      [2, 4, 6, 8, 10],
    ]);
    const es = vs.map((v) => 0.5 * m * v * v);
    const missing = pick(rng, [[1, 3], [0, 2], [1, 4], [2, 3], [0, 3], [1, 2]]);
    const rows = vs.map((v, i) => [[zahl(v)], missing.includes(i) ? [zahlGap(es[i]!, { relTolerance: 0.02 })] : [zahl(es[i]!)]]);
    const xStep = vs[4]! <= 6 ? 1 : 2;
    const xMax = Math.ceil((vs[4]! + 1) / xStep) * xStep;
    const rawStep = Math.max(1, es[4]! / 8);
    const niceSteps = [1, 2, 5, 10, 20, 25, 50, 100, 200];
    const yStep = niceSteps.find((s) => s >= rawStep) ?? 100;
    const yMax = Math.ceil(es[4]! / yStep) * yStep;
    const graph: Content = { t: "coord", xMin: 0, xMax, xStep, yMin: 0, yMax, yStep, xLabel: "v in m/s", yLabel: "E in J", grid: true, dots: vs.filter((_, i) => !missing.includes(i)).map((v) => [v, es[vs.indexOf(v)]!] as [number, number]) };
    return {
      intro: [{ t: "text", parts: [`Die Bewegungsenergie eines Körpers (${zahl(m)} kg) hängt von der Geschwindigkeit ab.`, "Ergänze die fehlenden Werte und erkenne die Form des Graphen."] }],
      steps: [
        schritt("Ergänze die fehlenden Werte in der Tabelle.", [tabelle(["v in m/s", "E in J"], rows, false)], "Setze die Geschwindigkeit in die Formel ein: E = 0,5 · m · v².", `Die fehlenden Werte sind ${zahl(es[missing[0]!]!)} J und ${zahl(es[missing[1]!]!)} J.`),
        schritt("Welche Form hat der Graph?", [graph, wahl(rng, "Eine Parabel.", [
          WG("Eine Ursprungsgerade.", "Wächst E bei jedem Schritt von v um gleich viel? Vergleiche die Abstände."),
          WG("Eine waagerechte Gerade.", "Bleibt die Energie gleich, wenn v größer wird?"),
          WG("Eine fallende Gerade.", "Wird die Energie kleiner, wenn der Körper schneller wird?"),
        ])], "Vergleiche die Abstände der Werte: Werden sie immer größer?", "Die Energie wächst mit dem Quadrat der Geschwindigkeit, das ergibt eine Parabel."),
      ],
      context: `ekin-diagramm 2 ${m} ${vs.join(",")}`,
    };
  }
  const m = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 10, 12, 14, 15, 16, 18, 20]);
  const vs = pick(rng, [
    [1, 2, 3, 4, 5],
    [1, 2, 3, 4, 6],
    [2, 3, 4, 5, 6],
    [1, 3, 4, 5, 6],
  ]);
  const xs = vs.map((v) => v * v);
  const a = messreihe({
    aufgabe: `Die Bewegungsenergie eines Körpers mit ${zahl(m)} kg wird gegen die Geschwindigkeit im Quadrat aufgetragen.`,
    stufe: 3,
    x: { symbol: "w", name: "Geschwindigkeit im Quadrat", einheit: "m²·s⁻²" },
    y: { symbol: "E", name: "Bewegungsenergie", einheit: "J" },
    xs,
    modell: "proportional",
    params: [0.5 * m],
    rauschen: 0.01,
    punkteSelbst: 2,
    steigung: { einheit: "kg", symbol: "k" },
    deutung: {
      frage: "Was bedeutet die Steigung?",
      richtig: "Die Steigung ist die halbe Masse des Körpers.",
      falsch: [
        { text: "Die Steigung ist die ganze Masse des Körpers.", grund: "Die Steigung ist der Faktor vor v². Welcher Faktor steht in der Formel vor der Masse?" },
        { text: "Die Steigung ist die Bewegungsenergie des Körpers.", grund: "Die Energie steht auf der senkrechten Achse, die Steigung ist ihr Zuwachs je Einheit v²." },
      ],
    },
  }, rng);
  return aufg(a);
}

const LEISTUNGEN = [
  { wer: "ein Aufzug", E: 30000, t: 10, ts: [5, 10, 15, 20] },
  { wer: "ein Wasserkocher", E: 180000, t: 120, ts: [60, 120, 180, 240] },
  { wer: "eine Bohrmaschine", E: 1500, t: 1, ts: [1, 2, 3, 5] },
  { wer: "ein Föhn", E: 60000, t: 60, ts: [30, 60, 90, 120] },
  { wer: "ein Staubsauger", E: 42000, t: 60, ts: [30, 60, 90, 120] },
  { wer: "eine Lampe", E: 600, t: 60, ts: [10, 30, 60, 120] },
  { wer: "ein Fernseher", E: 3000, t: 60, ts: [15, 30, 60, 120] },
  { wer: "eine Mikrowelle", E: 90000, t: 60, ts: [30, 60, 90, 120] },
  { wer: "ein Handrührgerät", E: 12000, t: 60, ts: [15, 30, 60, 120] },
  { wer: "eine Waschmaschine", E: 720000, t: 1800, ts: [600, 1200, 1800, 2400] },
  { wer: "ein E-Scooter", E: 540000, t: 1800, ts: [600, 1200, 1800, 3600] },
  { wer: "ein Kühlschrank", E: 432000, t: 3600, ts: [900, 1800, 3600, 7200] },
  { wer: "ein Trockner", E: 1800000, t: 1800, ts: [600, 1200, 1800, 3600] },
  { wer: "ein Geschirrspüler", E: 1260000, t: 1800, ts: [600, 1200, 1800, 2400] },
  { wer: "ein Backofen", E: 2160000, t: 1800, ts: [600, 1200, 1800, 2400] },
  { wer: "eine Heizung", E: 3600000, t: 1800, ts: [600, 1200, 1800, 3600] },
  { wer: "ein Laptop", E: 180000, t: 3600, ts: [900, 1800, 3600, 7200] },
  { wer: "ein 3D-Drucker", E: 360000, t: 1800, ts: [600, 1200, 1800, 2400] },
  { wer: "ein Aquarium", E: 252000, t: 3600, ts: [900, 1800, 3600, 7200] },
  { wer: "ein Springbrunnen", E: 90000, t: 1800, ts: [300, 600, 900, 1800] },
  { wer: "ein Rasenmäher", E: 270000, t: 1800, ts: [600, 1200, 1800, 2400] },
];

function leistungBerechnen(level: Level, rng: Rng): Gen {
  const item = pick(rng, LEISTUNGEN);
  const t = pick(rng, item.ts);
  const P_nom = Math.round(item.E / item.t);
  const E = P_nom * t;
  const s = { wer: item.wer, E, t, P: P_nom };
  if (level === 1) {
    return rechne({
      kontext: `leistung 1 ${s.wer} ${s.E} ${s.t}`,
      aufgabe: `${cap(s.wer)} überträgt ${zahl(s.E)} J in ${zahl(s.t)} s. Wie groß ist die Leistung?`,
      gegeben: [G("E", "Energie", s.E, "J"), G("t", "Zeit", s.t, "s")],
      gesucht: ["P", "Leistung", "W"],
      formel: F9("P = \\frac{E}{t}", "E/t", ["P", "E", "t"], [
        vertauscht("P = E \\cdot t", "Die Leistung ist Energie pro Zeit, also geteilt."),
        vertauscht("P = t / E", "Die Zeit steht oben, die Energie unten."),
      ], undefined, "Die Leistung sagt, wie viel Energie in jeder Sekunde übertragen wird."),
      antwort: "Die Leistung beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const nachE = rng() < 0.5;
    if (nachE) {
      return rechne({
        kontext: `leistung 2 E ${s.wer} ${s.E} ${s.t}`,
        aufgabe: `${cap(s.wer)} arbeitet mit ${zahl(s.P)} W. Wie viel Energie überträgt ${s.wer} in ${zahl(s.t)} s?`,
        gegeben: [G("P", "Leistung", s.P, "W"), G("t", "Zeit", s.t, "s")],
        gesucht: ["E", "Energie", "J"],
        formel: F9("P = \\frac{E}{t}", "E/t", ["P", "E", "t"], [
          vertauscht("E = P / t", "Du hast durch die Zeit geteilt. Überträgt ein Gerät in längerer Zeit mehr oder weniger Energie?"),
          vertauscht("E = t / P", "Du hast durch die Leistung geteilt. Überträgt ein stärkeres Gerät mehr oder weniger Energie?"),
        ], "P*t", "Überträgt ein Gerät mit größerer Leistung in derselben Zeit mehr oder weniger Energie?"),
        antwort: "Die Energie beträgt {wert}.",
        zusammen: true,
      }, level, rng);
    }
    return rechne({
      kontext: `leistung 2 t ${s.wer} ${s.E} ${s.t}`,
      aufgabe: `${cap(s.wer)} überträgt ${zahl(s.E)} J mit ${zahl(s.P)} W. Wie lange dauert das?`,
      gegeben: [G("E", "Energie", s.E, "J"), G("P", "Leistung", s.P, "W")],
      gesucht: ["t", "Zeit", "s"],
      formel: F9("P = \\frac{E}{t}", "E/t", ["P", "E", "t"], [
        vertauscht("t = P / E", "Energie und Leistung sind vertauscht. Dauert es mit einem stärkeren Gerät länger oder kürzer?"),
        vertauscht("t = E \\cdot P", "Du hast mit der Leistung malgenommen. Dauert es mit einem stärkeren Gerät länger oder kürzer?"),
      ], "E/P", "Überträgt ein Gerät mit größerer Leistung in derselben Zeit mehr oder weniger Energie?"),
      antwort: "Die Zeit beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const masse = pick(rng, HEBEN);
  const h = pick(rng, masse.hs);
  const tHeben = pick(rng, [2, 3, 4, 5, 8, 10]);
  return rechne({
    kontext: `leistung 3 ${masse.wer} ${masse.m} ${h} ${tHeben}`,
    aufgabe: `${cap(masse.wer)} mit ${zahl(masse.m)} kg wird in ${zahl(tHeben)} s um ${zahl(h)} m hoch gehoben. $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Welche Leistung wird dabei erbracht?`,
    gegeben: [G("m", "Masse", masse.m, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg"), G("h", "Höhe", h, "m"), G("t", "Zeit", tHeben, "s")],
    gesucht: ["P", "Leistung", "W"],
    formel: F9("P = \\frac{m \\cdot g \\cdot h}{t}", "m*g*h/t", ["P", "m", "g", "h", "t"], [
      vertauscht("P = m \\cdot g \\cdot h \\cdot t", "Die Zeit steht im Nenner."),
      vertauscht("P = t / (m \\cdot g \\cdot h)", "Die Zeit steht im Zähler."),
    ], undefined, "Überträgt ein Gerät mit größerer Leistung in derselben Zeit mehr oder weniger Energie?"),
    antwort: "Die Leistung beträgt {wert}.",
    zusammen: true,
  }, level, rng);
}

function leistungEinheiten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const wert = pick(rng, [
      5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80, 100, 120, 150, 200, 250, 300, 350, 400, 500,
      600, 750, 800, 1000, 1200, 1500, 1800, 2000, 2500, 3000, 3500, 4000, 5000, 6000, 8000, 10000, 12000, 15000,
    ]);
    const richtung = rng() < 0.5 ? "W→kW" : "kW→W";
    if (richtung === "W→kW") {
      return {
        intro: [],
        steps: [
          ...einheitUmrechnen({ stufe: 1, wert, von: "W", nach: "kW", symbol: "P", kette: [{ zaehler: "1 kW", nenner: "1000 W" }] }, rng).steps,
          ...einheitUmrechnen({ stufe: 1, wert: Math.round(wert / 1000 * 1000), von: "kW", nach: "W", symbol: "P", kette: [{ zaehler: "1000 W", nenner: "1 kW" }] }, rng).steps,
        ],
        context: `leistung-einheiten 1 W-kW ${wert}`,
      };
    } else {
      return {
        intro: [],
        steps: [
          ...einheitUmrechnen({ stufe: 1, wert: wert * 1000, von: "kW", nach: "W", symbol: "P", kette: [{ zaehler: "1000 W", nenner: "1 kW" }] }, rng).steps,
          ...einheitUmrechnen({ stufe: 1, wert, von: "W", nach: "kW", symbol: "P", kette: [{ zaehler: "1 kW", nenner: "1000 W" }] }, rng).steps,
        ],
        context: `leistung-einheiten 1 kW-W ${wert}`,
      };
    }
  }
  if (level === 2) {
    const vorrat: KorbKarte[] = [
      { text: "eine LED-Lampe", korb: 0 }, { text: "ein Handy-Ladegerät", korb: 0 }, { text: "ein Laptop", korb: 0 },
      { text: "ein Wasserkocher", korb: 1 }, { text: "ein Föhn", korb: 1 }, { text: "eine Mikrowelle", korb: 1 },
      { text: "ein Auto-Motor", korb: 2 }, { text: "ein Kohlekraftwerk", korb: 2 }, { text: "eine Waschmaschine", korb: 1 },
    ];
    const k = koerbe(rng, ["Watt (W)", "Kilowatt (kW)", "Megawatt (MW)"], vorrat, 6);
    return {
      intro: [{ t: "text", parts: ["Ordne die Geräte nach der Größenordnung ihrer Leistung."] }],
      steps: [schritt("Ordne jedem Gerät den passenden Bereich zu.", [k], "Kleine Geräte haben einige Watt, Haushaltsgeräte einige Kilowatt, Kraftwerke Megawatt.", "Watt: kleine Geräte. Kilowatt: Haushaltsgeräte. Megawatt: Kraftwerke.")],
      context: `leistung-einheiten 2 ${k.left.join("|")}`,
    };
  }
  const geraete = sample(rng, [
    { name: "Lampe", P: 10 }, { name: "Föhn", P: 2000 }, { name: "Kühlschrank", P: 150 }, { name: "Wasserkocher", P: 2500 },
    { name: "Fernseher", P: 100 }, { name: "Mikrowelle", P: 1000 }, { name: "Waschmaschine", P: 2000 }, { name: "Radio", P: 20 },
  ], 4);
  const geordnet = [...geraete].sort((a, b) => a.P - b.P);
  const zeit = pick(rng, [1, 2, 5, 10]);
  return {
    intro: [{ t: "text", parts: ["Vier Geräte werden nacheinander betrachtet."] }],
    steps: [
      schritt("Ordne die Geräte nach ihrer Leistung von klein nach groß.", [ordnen(rng, geordnet.map((g) => `${g.name} (${zahl(g.P)} W)`), "von klein nach groß")], "Vergleiche die Zahlen in Watt.", geordnet.map((g) => `${g.name} (${zahl(g.P)} W)`).join(" < ")),
      schritt(`Wie viel Energie überträgt ${geordnet[3]!.name} in ${zahl(zeit)} min?`, [zahlFeld((geordnet[3]!.P * zeit * 60) / 1000, "kJ", { relTolerance: 0.01 })], "Rechne die Zeit in Sekunden und teile am Ende durch 1000.", `${geordnet[3]!.name} überträgt ${zahl(geordnet[3]!.P)} W · ${zahl(zeit * 60)} s = ${zahl(geordnet[3]!.P * zeit * 60)} J = ${zahl((geordnet[3]!.P * zeit * 60) / 1000)} kJ.`),
    ],
    context: `leistung-einheiten 3 ${geordnet.map((g) => g.name).join("|")}`,
  };
}

const VERGLEICH_FRAEGE: Frage[] = [
  { frage: "Ein Auto fährt mit 100 km/h, ein Radfahrer mit 20 km/h. Wer hat die größere Leistung?", richtig: "Das Auto, weil es schneller ist.", falsch: [
    { text: "Der Radfahrer, weil er sich anstrengt.", grund: "Die Anstrengung allein sagt nichts über die Leistung. Entscheidend ist die Energie pro Zeit." },
    { text: "Beide gleich, weil beide fahren.", grund: "Die Leistung hängt von der Energie pro Zeit ab, nicht vom Fahren allein." },
    { text: "Das Auto, weil es schwerer ist.", grund: "Die Masse allein entscheidet nicht. Die Leistung hängt von Energie pro Zeit ab." },
  ], hint: "Welche Größe sagt, wie viel Energie pro Sekunde übertragen wird?", erklaerung: "Die Leistung ist Energie pro Zeit. Das Auto überträgt pro Sekunde mehr Energie." },
  { frage: "Eine Treppe hinauf: Ein Läufer braucht 5 s, ein Geher 15 s. Wer hat die größere Leistung?", richtig: "Der Läufer, weil er kürzer braucht.", falsch: [
    { text: "Der Geher, weil er länger braucht.", grund: "Längere Zeit bedeutet kleinere Leistung, wenn die Energie gleich ist." },
    { text: "Beide gleich, weil beide dieselbe Höhe überwinden.", grund: "Die Energie ist gleich, aber die Zeit ist verschieden." },
    { text: "Der Läufer, weil er mehr wiegt.", grund: "Das Gewicht ist nicht entscheidend, wenn die Energie gleich ist." },
  ], hint: "Was passiert mit der Leistung, wenn die Zeit kürzer wird?", erklaerung: "Gleiche Energie in kürzerer Zeit bedeutet größere Leistung." },
  { frage: "Ein Wasserkocher mit 2000 W und ein Föhn mit 1000 W laufen. Welches Gerät überträgt pro Sekunde mehr Energie?", richtig: "Der Wasserkocher.", falsch: [
    { text: "Der Föhn.", grund: "Der Föhn hat die kleinere Leistung." },
    { text: "Beide gleich.", grund: "Die Leistungen sind verschieden." },
    { text: "Das hängt von der Zeit ab.", grund: "Pro Sekunde ist die Leistung entscheidend." },
  ], hint: "Die Leistung ist Energie pro Sekunde.", erklaerung: "2000 W bedeuten 2000 J in jeder Sekunde, 1000 W nur 1000 J." },
  { frage: "Zwei Kinder tragen Bücher in den dritten Stock. Das erste braucht 20 s, das zweite 40 s. Wer hat die größere Leistung?", richtig: "Das erste Kind.", falsch: [
    { text: "Das zweite Kind.", grund: "Es braucht länger für dieselbe Energie, hat also die kleinere Leistung." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden, also ist die Leistung verschieden." },
    { text: "Das hängt vom Gewicht der Bücher ab.", grund: "Die Energie ist bei gleichen Büchern gleich, die Zeit entscheidet." },
  ], hint: "Gleiche Energie, verschiedene Zeit: Was sagt das über die Leistung?", erklaerung: "Kürzere Zeit bedeutet größere Leistung." },
  { frage: "Ein Motor hebt eine Kiste in 2 s, ein anderer in 8 s. Welcher Motor hat die größere Leistung?", richtig: "Der erste Motor.", falsch: [
    { text: "Der zweite Motor.", grund: "Er braucht länger für dieselbe Energie." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden." },
    { text: "Der zweite, weil er länger läuft.", grund: "Längere Laufzeit bedeutet nicht größere Leistung." },
  ], hint: "Welche Zeit gehört zu mehr Leistung?", erklaerung: "Kürzere Zeit bedeutet größere Leistung." },
  { frage: "Ein Auto und ein Fahrrad fahren beide 10 km. Das Auto braucht 5 min, das Fahrrad 20 min. Wer hat die größere Leistung?", richtig: "Das Auto.", falsch: [
    { text: "Das Fahrrad.", grund: "Es braucht länger für dieselbe Strecke." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden." },
    { text: "Das hängt vom Wetter ab.", grund: "Entscheidend ist die Energie pro Zeit." },
  ], hint: "Welche Zeit gehört zu mehr Leistung?", erklaerung: "Das Auto überträgt die Energie in kürzerer Zeit." },
  { frage: "Eine Pumpe füllt einen Eimer in 10 s, eine andere in 30 s. Welche Pumpe hat die größere Leistung?", richtig: "Die erste Pumpe.", falsch: [
    { text: "Die zweite Pumpe.", grund: "Sie braucht länger für dieselbe Energie." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden." },
    { text: "Die zweite, weil sie mehr Wasser hat.", grund: "Die Energie ist bei gleichem Eimer gleich." },
  ], hint: "Welche Zeit gehört zu mehr Leistung?", erklaerung: "Kürzere Zeit bedeutet größere Leistung." },
  { frage: "Ein Junge isst einen Riegel in 2 min, ein anderer in 10 min. Wer nimmt die Energie schneller auf?", richtig: "Der erste Junge.", falsch: [
    { text: "Der zweite Junge.", grund: "Er braucht länger für dieselbe Energie." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden." },
    { text: "Das hängt vom Riegel ab.", grund: "Die Energie ist bei gleichem Riegel gleich." },
  ], hint: "Welche Zeit gehört zu mehr Leistung?", erklaerung: "Kürzere Zeit bedeutet größere Leistung." },
  { frage: "Ein Aufzug hebt 10 Personen in 30 s, eine Rolltreppe braucht 2 min für dieselben Personen. Wer hat die größere Leistung?", richtig: "Der Aufzug.", falsch: [
    { text: "Die Rolltreppe.", grund: "Sie braucht länger für dieselbe Energie." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden." },
    { text: "Die Rolltreppe, weil sie länger läuft.", grund: "Längere Laufzeit bedeutet nicht größere Leistung." },
  ], hint: "Gleiche Arbeit, verschiedene Zeit: Was bedeutet das für die Leistung?", erklaerung: "Der Aufzug erbringt die gleiche Arbeit in kürzerer Zeit, also hat er die größere Leistung." },
  { frage: "Ein Wasserkocher braucht 3 min für 1 Liter Wasser, ein Kochtopf auf dem Herd 8 min. Welches Gerät hat die größere Leistung?", richtig: "Der Wasserkocher.", falsch: [
    { text: "Der Kochtopf.", grund: "Er braucht länger für dieselbe Energie." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden." },
    { text: "Der Kochtopf, weil er größer ist.", grund: "Die Größe ändert nicht die Energie pro Zeit." },
  ], hint: "Welches Gerät überträgt die Energie schneller?", erklaerung: "Der Wasserkocher überträgt die Energie in kürzerer Zeit, also hat er die größere Leistung." },
  { frage: "Zwei Kräne heben dieselbe Last auf dieselbe Höhe. Kran A braucht 10 s, Kran B 40 s. Welcher Kran hat die größere Leistung?", richtig: "Kran A.", falsch: [
    { text: "Kran B.", grund: "Er braucht länger für dieselbe Energie." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden." },
    { text: "Kran B, weil er stärker aussieht.", grund: "Die Leistung entscheidet sich an der Zeit, nicht am Aussehen." },
  ], hint: "Gleiche Energie, verschiedene Zeit: Wer ist schneller?", erklaerung: "Kran A erbringt die gleiche Arbeit in kürzerer Zeit." },
  { frage: "Ein Laptop lädt in 1 h, ein Tablet in 3 h. Welches Gerät nimmt pro Sekunde mehr Energie auf?", richtig: "Der Laptop.", falsch: [
    { text: "Das Tablet.", grund: "Es braucht länger für dieselbe Energie." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden." },
    { text: "Das Tablet, weil es kleiner ist.", grund: "Die Größe sagt nichts über die Ladeleistung." },
  ], hint: "Welches Gerät lädt schneller?", erklaerung: "Der Laptop nimmt die gleiche Energie in kürzerer Zeit auf." },
  { frage: "Eine Waschmaschine wäscht in 1 h, ein Handwaschen dauert 3 h. Wer erbringt die größere Leistung?", richtig: "Die Waschmaschine.", falsch: [
    { text: "Das Handwaschen.", grund: "Es braucht länger für dieselbe Energie." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden." },
    { text: "Das Handwaschen, weil man sich mehr anstrengt.", grund: "Die Anstrengung allein ist nicht die Leistung." },
  ], hint: "Welches Verfahren ist schneller?", erklaerung: "Die Waschmaschine erbringt die gleiche Arbeit in kürzerer Zeit." },
  { frage: "Ein Rasenmäher mäht 500 m² in 20 min, ein anderer braucht 40 min. Welcher hat die größere Leistung?", richtig: "Der erste Rasenmäher.", falsch: [
    { text: "Der zweite Rasenmäher.", grund: "Er braucht länger für dieselbe Arbeit." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden." },
    { text: "Der zweite, weil er breiter ist.", grund: "Die Breite ändert nicht die Zeit für dieselbe Fläche." },
  ], hint: "Gleiche Arbeit, verschiedene Zeit: Was bedeutet das?", erklaerung: "Der erste Mäher erbringt die Arbeit in halber Zeit, also doppelte Leistung." },
  { frage: "Ein Heizlüfter heizt ein Zimmer in 15 min auf 20 °C, ein anderer in 45 min. Welcher hat die größere Leistung?", richtig: "Der erste Heizlüfter.", falsch: [
    { text: "Der zweite Heizlüfter.", grund: "Er braucht länger für dieselbe Energie." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden." },
    { text: "Der zweite, weil er lauter ist.", grund: "Die Lautstärke sagt nichts über die Heizleistung." },
  ], hint: "Welcher Heizlüfter überträgt die Energie schneller?", erklaerung: "Der erste Heizlüfter überträgt die gleiche Energie in einem Drittel der Zeit." },
  { frage: "Ein Fahrstuhl und eine Treppe: Beide überwinden 10 m Höhe mit derselben Person. Der Fahrstuhl braucht 10 s, zu Fuß 60 s. Wer hat die größere Leistung?", richtig: "Der Fahrstuhl.", falsch: [
    { text: "Zu Fuß.", grund: "Man braucht länger für dieselbe Energie." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden." },
    { text: "Zu Fuß, weil man sich anstrengt.", grund: "Die Anstrengung ist nicht die Leistung." },
  ], hint: "Gleiche Höhenenergie, verschiedene Zeit: Was folgt?", erklaerung: "Der Fahrstuhl erbringt die gleiche Arbeit in kürzerer Zeit." },
  { frage: "Ein Generator und eine Batterie liefern dieselbe Energie. Der Generator braucht 5 s, die Batterieentladung 20 s. Was hat die größere Leistung?", richtig: "Der Generator.", falsch: [
    { text: "Die Batterie.", grund: "Sie braucht länger für dieselbe Energie." },
    { text: "Beide gleich.", grund: "Die Zeit ist verschieden." },
    { text: "Die Batterie, weil sie tragbar ist.", grund: "Die Tragbarkeit ändert nichts an der Energie pro Zeit." },
  ], hint: "Gleiche Energie, verschiedene Zeit: Was ist Leistung?", erklaerung: "Der Generator liefert die Energie in kürzerer Zeit." },
  { frage: "Ein Föhn mit 2000 W und ein Föhn mit 1500 W föhnen nacheinander. Wer trocknet schneller?", richtig: "Der Föhn mit 2000 W.", falsch: [
    { text: "Der Föhn mit 1500 W.", grund: "Er hat die kleinere Leistung." },
    { text: "Beide gleich schnell.", grund: "Die Leistungen sind verschieden." },
    { text: "Das hängt von den Haaren ab.", grund: "Bei gleichen Haaren entscheidet die Leistung." },
  ], hint: "Größere Leistung bedeutet was?", erklaerung: "Größere Leistung bedeutet mehr Energie pro Sekunde, also schnelleres Trocknen." },
];

function leistungenVergleichen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return fragen(VERGLEICH_FRAEGE, rng, 2);
  }
  if (level === 2) {
    const a = pick(rng, HEBEN);
    const b = pick(rng, HEBEN.filter((x) => x.m !== a.m));
    const ha = pick(rng, a.hs);
    const hb = pick(rng, b.hs);
    let ta = pick(rng, [2, 4, 5, 8, 10]);
    let tb = pick(rng, [2, 4, 5, 8, 10]);
    let Pa = (a.m * 9.81 * ha) / ta;
    let Pb = (b.m * 9.81 * hb) / tb;
    // Gleichstand vermeiden: Der dritte Schritt soll „Beide gleich“ als falsch kennzeichnen können.
    for (let i = 0; i < 20 && Math.abs(Pa - Pb) < 1e-9; i++) {
      tb = pick(rng, [2, 4, 5, 8, 10]);
      Pb = (b.m * 9.81 * hb) / tb;
    }
    if (Math.abs(Pa - Pb) < 1e-9) {
      ta = ta === 2 ? 5 : 2;
      Pa = (a.m * 9.81 * ha) / ta;
    }
    return {
      intro: [{ t: "text", parts: [`Zwei Personen heben Körper auf ein Regal.`, "Person A hebt " + zahl(a.m) + " kg um " + zahl(ha) + " m in " + zahl(ta) + " s.", "Person B hebt " + zahl(b.m) + " kg um " + zahl(hb) + " m in " + zahl(tb) + " s."] }],
      steps: [
        schritt("Berechne die Leistung von Person A.", [zahlFeld(Pa, "W", { relTolerance: 0.02 })], "Die Leistung ist die Höhenenergie geteilt durch die Zeit.", `Person A erbringt ${zahl(Pa)} W.`),
        schritt("Berechne die Leistung von Person B.", [zahlFeld(Pb, "W", { relTolerance: 0.02 })], "Die Leistung ist die Höhenenergie geteilt durch die Zeit.", `Person B erbringt ${zahl(Pb)} W.`),
        schritt("Wer hat die größere Leistung?", [wahl(rng, Pa > Pb ? "Person A" : "Person B", [
          { text: Pa > Pb ? "Person B" : "Person A", grund: "Vergleiche die beiden Leistungen, nicht nur die Massen." },
          { text: "Beide gleich", grund: "Die Leistungen sind verschieden." },
        ])], "Vergleiche die beiden Zahlen in Watt.", Pa > Pb ? "Person A hat die größere Leistung." : "Person B hat die größere Leistung."),
      ],
      context: `leistungen-vergleichen 2 ${a.m}-${ha}-${ta} ${b.m}-${hb}-${tb}`,
    };
  }
  return fragen(VERGLEICH_FRAEGE, rng, 2);
}

/** Stufe 3 (Katalog 1.3): Energieflussdiagramm lesen, Abgabe an die Umgebung und Wirkungsgrad bestimmen; Leistung und η je Gerät gekoppelt */
const FLUSS_MECH = [
  { geraet: "Der Motor eines Krans", zu: [2000, 4000, 5000], eta: [0.6, 0.7, 0.75], nutz: "Höhenenergie der Last" },
  { geraet: "Eine Wasserpumpe", zu: [400, 600, 800], eta: [0.5, 0.6, 0.65], nutz: "Höhenenergie des Wassers" },
  { geraet: "Der Motor eines E-Bikes", zu: [250, 300, 400], eta: [0.8, 0.85, 0.9], nutz: "Bewegungsenergie" },
  { geraet: "Ein Fahrraddynamo", zu: [5, 8, 10], eta: [0.4, 0.5, 0.6], nutz: "elektrische Energie" },
  { geraet: "Der Motor eines Aufzugs", zu: [6000, 8000, 10000], eta: [0.7, 0.75, 0.8], nutz: "Höhenenergie der Kabine" },
] as const;

function wirkungsgradFlussL3(rng: Rng): Gen {
  const g = pick(rng, FLUSS_MECH);
  const zu = pick(rng, g.zu);
  const eta = pick(rng, g.eta);
  const nutz = Number((zu * eta).toPrecision(4));
  const ab = zu - nutz;
  return {
    intro: [{ t: "text", parts: [`${g.geraet} nimmt ${zahl(zu)} W auf. Im Energieflussdiagramm führt ein Pfeil mit ${zahl(nutz)} W zur ${g.nutz}, ein zweiter Pfeil zur thermischen Energie der Umgebung.`] }],
    steps: [
      schritt("Welche Leistung gibt das Gerät an die Umgebung ab?", [zahlFeld(ab, "W", { label: "$P =$", relTolerance: 0.01, fehler: [{ wert: nutz, frage: "Das ist die genutzte Leistung. Wie viel bleibt von der aufgenommenen Leistung übrig?" }] })], "Alles, was hineinfließt, fließt auch wieder heraus.", `${zahl(zu)} W − ${zahl(nutz)} W = ${zahl(ab)} W`),
      schritt("Wie groß ist der Wirkungsgrad?", [zahlFeld(eta * 100, "%", { label: "$\\eta =$", relTolerance: 0.01, fehler: [{ wert: (ab / zu) * 100, frage: "Das ist der Anteil, der an die Umgebung geht. Welcher Anteil wird genutzt?" }] })], "Welcher Anteil der aufgenommenen Leistung wird genutzt?", `η = ${zahl(nutz)} W : ${zahl(zu)} W = ${zahl(eta * 100)} %`),
    ],
    context: `wirkungsgrad 3 ${g.geraet} ${zu} ${eta}`,
  };
}

function wirkungsgradEinfach(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const nutz = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120, 150, 200, 250]);
    const zu = nutz + pick(rng, [5, 10, 15, 20, 30, 40, 50, 60, 80, 100, 150, 200]);
    return rechne({
      kontext: `wirkungsgrad 1 ${nutz}-${zu}`,
      aufgabe: `Ein Gerät gibt ${zahl(nutz)} W als nutzbare Leistung ab und nimmt ${zahl(zu)} W auf. Wie groß ist der Wirkungsgrad?`,
      gegeben: [G("P_nutz", "Nutzleistung", nutz, "W"), G("P_zu", "Zugeführte Leistung", zu, "W")],
      gesucht: ["η", "Wirkungsgrad", "%"],
      formel: F9("η = \\frac{P_{nutz}}{P_{zu}}", "P_nutz/P_zu", ["η", "P_nutz", "P_zu"], [
        vertauscht("η = P_{nutz} \\cdot P_{zu}", "Der Wirkungsgrad ist ein Quotient."),
        vertauscht("η = P_{zu} / P_{nutz}", "Die Nutzleistung steht oben."),
      ], undefined, "Der Wirkungsgrad ist der Anteil der nutzbaren Leistung."),
      antwort: "Der Wirkungsgrad beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const eta = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90]);
    const zu = pick(rng, [100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500]);
    const nutz = Math.round((eta / 100) * zu);
    const nachNutz = rng() < 0.5;
    if (nachNutz) {
      return rechne({
        kontext: `wirkungsgrad 2 Pnutz ${eta}-${zu}`,
        aufgabe: `Ein Gerät hat einen Wirkungsgrad von ${zahl(eta)} %. Es nimmt ${zahl(zu)} W auf. Wie groß ist die nutzbare Leistung?`,
        gegeben: [G("η", "Wirkungsgrad", eta / 100, ""), G("P_zu", "Zugeführte Leistung", zu, "W")],
        gesucht: ["P_nutz", "Nutzleistung", "W"],
        formel: F9("η = \\frac{P_{nutz}}{P_{zu}}", "P_nutz/P_zu", ["η", "P_nutz", "P_zu"], [
          vertauscht("P_nutz = P_zu / η", "Die Nutzleistung ist kleiner als die zugeführte Leistung."),
          vertauscht("P_nutz = η + P_zu", "Der Wirkungsgrad ist ein Anteil, keine Summe."),
        ], "η*P_zu", "Der Wirkungsgrad ist der Anteil der zugeführten Leistung."),
        antwort: "Die nutzbare Leistung beträgt {wert}.",
        zusammen: true,
      }, level, rng);
    }
    return rechne({
      kontext: `wirkungsgrad 2 Pzu ${eta}-${zu}`,
      aufgabe: `Ein Gerät hat einen Wirkungsgrad von ${zahl(eta)} %. Es gibt ${zahl(nutz)} W als nutzbare Leistung ab. Wie viel Leistung nimmt es auf?`,
      gegeben: [G("η", "Wirkungsgrad", eta / 100, ""), G("P_nutz", "Nutzleistung", nutz, "W")],
      gesucht: ["P_zu", "Zugeführte Leistung", "W"],
      formel: F9("η = \\frac{P_{nutz}}{P_{zu}}", "P_nutz/P_zu", ["η", "P_nutz", "P_zu"], [
        vertauscht("P_zu = η \\cdot P_nutz", "Die zugeführte Leistung ist größer als die nutzbare."),
        vertauscht("P_zu = P_nutz \\cdot η", "Die zugeführte Leistung ist größer als die nutzbare."),
      ], "P_nutz/η", "Ist die zugeführte Leistung größer oder kleiner als die nutzbare?"),
      antwort: "Die zugeführte Leistung beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  return wirkungsgradFlussL3(rng);
}

// ---------------------------------------------------------------------------
// 1.3 Mechanische Energieformen und Energieerhaltungssatz

const MECHFORMEN: Record<Level, Frage[]> = {
  1: [
    { frage: "Ein Ball fällt aus der Hand. Welche Energie wird in welche umgewandelt?", richtig: "Höhenenergie wird zu Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie wird zu Höhenenergie.", grund: "Beim Fallen wird der Ball schneller, seine Bewegungsenergie wird größer." },
      { text: "Höhenenergie wird zu thermischer Energie.", grund: "Beim idealen Fall ohne Reibung wird keine thermische Energie frei." },
      { text: "Bewegungsenergie wird zu Spannenergie.", grund: "Der Ball wird nicht gespannt." },
    ], hint: "Was nimmt beim Fallen ab, und was nimmt zu?", erklaerung: "Beim Fallen nimmt die Höhenenergie ab und die Bewegungsenergie zu." },
    { frage: "Ein Pfeil wird in einen Bogen eingespannt. Welche Energie steckt im Bogen?", richtig: "Spannenergie.", falsch: [
      { text: "Höhenenergie.", grund: "Der Bogen wird nicht gehoben." },
      { text: "Bewegungsenergie.", grund: "Der Bogen bewegt sich noch nicht." },
      { text: "thermische Energie.", grund: "Der Bogen wird nicht erwärmt." },
    ], hint: "Der Bogen ist verformt, aber noch in Ruhe. Welche Energieart gehört zu einem verformten Körper?", erklaerung: "Im gespannten Bogen steckt Spannenergie." },
    { frage: "Ein Auto fährt. Welche Energie hat es?", richtig: "Bewegungsenergie.", falsch: [
      { text: "Höhenenergie.", grund: "Das Auto fährt auf einer flachen Straße." },
      { text: "Spannenergie.", grund: "Das Auto hat keine gespannte Feder." },
      { text: "thermische Energie.", grund: "Der Motor wird zwar warm. Welche Energie hat aber das fahrende Auto?" },
    ], hint: "Das Auto bewegt sich. Welche Energie gehört zur Bewegung?", erklaerung: "Ein bewegter Körper hat Bewegungsenergie." },
    { frage: "Ein Wasserbehälter steht hoch. Welche Energie hat das Wasser?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Das Wasser ruht noch." },
      { text: "Spannenergie.", grund: "Das Wasser ist nicht gespannt." },
      { text: "thermische Energie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Das Wasser ist oben und ruht. Welche Energie hat es durch die Höhe?", erklaerung: "Das Wasser oben hat Höhenenergie." },
    { frage: "Eine gespannte Feder wird losgelassen. Welche Energie wird in welche umgewandelt?", richtig: "Spannenergie wird zu Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie wird zu Spannenergie.", grund: "Die Feder wird beim Loslassen entspannt, nicht gespannt." },
      { text: "Spannenergie wird zu Höhenenergie.", grund: "Die Feder hebt nichts." },
      { text: "Höhenenergie wird zu Bewegungsenergie.", grund: "Die Höhe ändert sich nicht." },
    ], hint: "Was nimmt beim Loslassen ab, und was nimmt zu?", erklaerung: "Die Spannenergie wird zur Bewegungsenergie." },
    { frage: "Ein Stein liegt auf einem Tisch. Welche Energie hat er?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Der Stein ruht." },
      { text: "Spannenergie.", grund: "Der Stein ist nicht gespannt." },
      { text: "thermische Energie.", grund: "Der Stein liegt bei Raumtemperatur." },
    ], hint: "Der Stein ist oben und ruht. Welche Energie hat er durch die Höhe?", erklaerung: "Der Stein auf dem Tisch hat Höhenenergie." },
    { frage: "Ein Radfahrer fährt einen Berg hinauf. Welche Energie nimmt zu?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Der Radfahrer wird langsamer, seine Bewegungsenergie nimmt ab." },
      { text: "Spannenergie.", grund: "Der Radfahrer hat keine gespannte Feder." },
      { text: "thermische Energie.", grund: "Die Höhe ist gemeint, nicht die Temperatur." },
    ], hint: "Der Radfahrer kommt höher. Welche Energie wächst mit der Höhe?", erklaerung: "Beim Bergauffahren nimmt die Höhenenergie zu." },
    { frage: "Ein Ball fliegt senkrecht nach oben. Welche Energie wird in welche umgewandelt?", richtig: "Bewegungsenergie wird zu Höhenenergie.", falsch: [
      { text: "Höhenenergie wird zu Bewegungsenergie.", grund: "Der Ball wird langsamer, seine Bewegungsenergie nimmt ab." },
      { text: "Bewegungsenergie wird zu Spannenergie.", grund: "Der Ball wird nicht gespannt." },
      { text: "Höhenenergie wird zu thermischer Energie.", grund: "Beim idealen Wurf ohne Reibung wird keine thermische Energie frei." },
    ], hint: "Was nimmt beim Steigen ab, und was nimmt zu?", erklaerung: "Beim Steigen wird Bewegungsenergie zu Höhenenergie." },
    { frage: "Eine Murmel rollt eine Rutsche hinunter. Welche Energie wird in welche umgewandelt?", richtig: "Höhenenergie wird zu Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie wird zu Höhenenergie.", grund: "Die Murmel wird schneller, nicht langsamer." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Die Murmel hat keine gespannte Feder." },
      { text: "thermische Energie wird zu Bewegungsenergie.", grund: "Die Rutsche wird nicht erwärmt." },
    ], hint: "Die Murmel kommt von oben nach unten. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Herunterrollen wird Höhenenergie zu Bewegungsenergie." },
    { frage: "Ein Gummiband wird gespannt. Welche Energie wird in welche umgewandelt?", richtig: "Bewegungsenergie der Hand wird zu Spannenergie.", falsch: [
      { text: "Höhenenergie wird zu Spannenergie.", grund: "Das Gummiband wird nicht gehoben." },
      { text: "thermische Energie wird zu Spannenergie.", grund: "Die Hand wird nicht heiß." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Das Gummiband wird gespannt, nicht losgelassen." },
    ], hint: "Die Hand spannt das Gummiband. Was wird aus der Bewegungsenergie der Hand?", erklaerung: "Die Bewegungsenergie der Hand wird im Gummiband als Spannenergie gespeichert." },
    { frage: "Ein Buch liegt auf einem Regal. Welche Energie hat es durch die Höhe?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Das Buch ruht." },
      { text: "Spannenergie.", grund: "Das Buch ist nicht gespannt." },
      { text: "thermische Energie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Das Buch ist oben und ruht. Welche Energie gehört zur Höhe?", erklaerung: "Ein ruhender Körper in der Höhe hat Höhenenergie." },
    { frage: "Ein Skifahrer fährt einen Hang hinunter. Welche Energie wird in welche umgewandelt?", richtig: "Höhenenergie wird zu Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie wird zu Höhenenergie.", grund: "Der Skifahrer kommt von oben nach unten." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Der Skifahrer hat keine gespannte Feder." },
      { text: "thermische Energie wird zu Bewegungsenergie.", grund: "Der Hang wird nicht erwärmt." },
    ], hint: "Der Skifahrer startet oben und wird schneller. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Abfahren wird Höhenenergie zu Bewegungsenergie." },
    { frage: "Ein Stein wird hochgeworfen. Welche Energie hat er am höchsten Punkt?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Am höchsten Punkt ist die Geschwindigkeit kurz null." },
      { text: "Spannenergie.", grund: "Der Stein hat keine gespannte Feder." },
      { text: "thermische Energie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Am höchsten Punkt ruht der Stein kurz. Welche Energie hat er dort?", erklaerung: "Am höchsten Punkt ist die Bewegungsenergie gleich 0; die Energie liegt rein als Höhenenergie vor." },
    { frage: "Eine Feder wird zusammengedrückt. Welche Energie steckt darin?", richtig: "Spannenergie.", falsch: [
      { text: "Höhenenergie.", grund: "Die Feder wird nicht gehoben." },
      { text: "Bewegungsenergie.", grund: "Die Feder ruht in der zusammengepressten Stellung." },
      { text: "thermische Energie.", grund: "Die Feder wird nicht erwärmt." },
    ], hint: "Die Feder ist zusammengedrückt und ruht. Welche Energie ist gespeichert?", erklaerung: "Eine zusammengedrückte Feder speichert Spannenergie." },
    { frage: "Ein Hubschrauber schwebt in der Luft. Welche Energie hat er durch die Höhe?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Der Hubschrauber schwebt, er bewegt sich nicht horizontal." },
      { text: "Spannenergie.", grund: "Der Hubschrauber hat keine gespannte Feder." },
      { text: "thermische Energie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Der Hubschrauber ist oben und schwebt. Welche Energie gehört zur Höhe?", erklaerung: "Ein Körper in der Höhe hat Höhenenergie, auch wenn er schwebt." },
    { frage: "Eine Achterbahn fährt in ein Looping. Welche Energie wandelt sich beim Hinauffahren um?", richtig: "Bewegungsenergie wird zu Höhenenergie.", falsch: [
      { text: "Höhenenergie wird zu Bewegungsenergie.", grund: "Beim Hinauffahren wird die Bahn langsamer." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Die Bahn hat keine gespannte Feder." },
      { text: "thermische Energie wird zu Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Die Bahn wird im Looping langsamer und höher. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Hinauffahren wird Bewegungsenergie zu Höhenenergie." },
    { frage: "Ein Springseil wird geschwungen. Welche Energie hat das Seil in der Bewegung?", richtig: "Bewegungsenergie.", falsch: [
      { text: "Höhenenergie.", grund: "Das Seil bewegt sich, die Höhe ist nicht die Hauptenergie." },
      { text: "Spannenergie.", grund: "Das Seil ist gespannt, aber die Energie der Bewegung ist Bewegungsenergie." },
      { text: "thermische Energie.", grund: "Das Seil wird nicht heiß." },
    ], hint: "Das Seil bewegt sich schnell. Welche Energie gehört zur schnellen Bewegung?", erklaerung: "Ein schnell bewegtes Seil hat Bewegungsenergie." },
    { frage: "Ein Skateboarder fährt eine Halfpipe hinauf. Welche Energie wandelt sich um?", richtig: "Bewegungsenergie wird zu Höhenenergie.", falsch: [
      { text: "Höhenenergie wird zu Bewegungsenergie.", grund: "Beim Hinauffahren wird der Skater langsamer." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Das Skateboard hat keine gespannte Feder." },
      { text: "thermische Energie wird zu Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Der Skater wird langsamer und höher. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Hinauffahren wird Bewegungsenergie zu Höhenenergie." },
    { frage: "Ein Bogenschütze spannt seinen Bogen. Welche Energie wird in welche umgewandelt?", richtig: "Bewegungsenergie der Hand wird zu Spannenergie.", falsch: [
      { text: "Höhenenergie wird zu Spannenergie.", grund: "Der Bogen wird nicht gehoben." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Der Bogen wird gespannt, nicht losgelassen." },
      { text: "thermische Energie wird zu Spannenergie.", grund: "Die Hand wird nicht heiß." },
    ], hint: "Die Hand spannt den Bogen. Was wird aus der Bewegungsenergie der Hand?", erklaerung: "Die Bewegungsenergie der Hand wird im Bogen als Spannenergie gespeichert." },
    { frage: "Ein Ball liegt auf einem Hügel. Welche Energie hat er?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Der Ball ruht." },
      { text: "Spannenergie.", grund: "Der Ball ist nicht gespannt." },
      { text: "thermische Energie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Der Ball ist oben und ruht. Welche Energie hat er durch die Höhe?", erklaerung: "Ein ruhender Körper auf einem Hügel hat Höhenenergie." },
    { frage: "Ein LKW rollt eine Rampe hinunter. Welche Energie wird in welche umgewandelt?", richtig: "Höhenenergie wird zu Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie wird zu Höhenenergie.", grund: "Der LKW kommt von oben nach unten." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Der LKW hat keine gespannte Feder." },
      { text: "thermische Energie wird zu Bewegungsenergie.", grund: "Die Rampe wird nicht erwärmt." },
    ], hint: "Der LKW startet oben und wird schneller. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Abfahren wird Höhenenergie zu Bewegungsenergie." },
    { frage: "Ein Springbrunnen schießt Wasser nach oben. Welche Energie hat das Wasser beim Austritt?", richtig: "Bewegungsenergie.", falsch: [
      { text: "Höhenenergie.", grund: "Das Wasser ist noch unten." },
      { text: "Spannenergie.", grund: "Das Wasser ist nicht gespannt." },
      { text: "thermische Energie.", grund: "Das Wasser wird nicht erwärmt." },
    ], hint: "Das Wasser bewegt sich schnell aus der Düse.", erklaerung: "Das Wasser hat beim Austritt aus der Düse Bewegungsenergie." },
  ],
  2: [
    { frage: "Ein Achterbahnwagen startet oben, fährt hinunter und wieder hinauf. Welche Kette beschreibt den Vorgang?", richtig: "Höhenenergie → Bewegungsenergie → Höhenenergie.", falsch: [
      { text: "Bewegungsenergie → Höhenenergie → Bewegungsenergie.", grund: "Der Wagen startet oben in Ruhe, also beginnt die Kette mit Höhenenergie." },
      { text: "Höhenenergie → Spannenergie → Bewegungsenergie.", grund: "Der Wagen hat keine gespannte Feder." },
      { text: "thermische Energie → Bewegungsenergie → Höhenenergie.", grund: "Die Höhe ist die erste Energiequelle, nicht die Temperatur." },
    ], hint: "Starte oben: Welche Energie hat der Wagen dort? Was wird beim Herunterfahren daraus?", erklaerung: "Oben ist die Energie Höhenenergie, unten Bewegungsenergie, oben wieder Höhenenergie." },
    { frage: "Ein Pendel schwingt von links nach rechts. Welche Kette beschreibt den Weg von links nach rechts?", richtig: "Höhenenergie → Bewegungsenergie → Höhenenergie.", falsch: [
      { text: "Bewegungsenergie → Höhenenergie → Bewegungsenergie.", grund: "Am linken Umkehrpunkt ruht das Pendel kurz, also beginnt die Kette mit Höhenenergie." },
      { text: "Spannenergie → Bewegungsenergie → Spannenergie.", grund: "Das Pendel hat keine gespannte Feder." },
      { text: "Höhenenergie → thermische Energie → Bewegungsenergie.", grund: "Ohne Reibung wird keine thermische Energie frei." },
    ], hint: "Am linken Umkehrpunkt ist das Pendel kurz in Ruhe. Welche Energie hat es dort?", erklaerung: "Am Umkehrpunkt ist die Energie Höhenenergie, in der Mitte Bewegungsenergie." },
    { frage: "Eine Springerin springt vom Trampolin hoch. Welche Kette beschreibt den Flug nach oben?", richtig: "Bewegungsenergie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Die Springerin startet mit Geschwindigkeit nach oben." },
      { text: "Spannenergie → Höhenenergie.", grund: "Die Spannenergie steckt im Trampolin, nicht im Flug." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Die Springerin hat beim Absprung Geschwindigkeit. Was wird daraus beim Steigen?", erklaerung: "Beim Flug nach oben wird Bewegungsenergie zu Höhenenergie." },
    { frage: "Ein Ball rollt eine Rampe hinauf. Welche Kette beschreibt den Vorgang?", richtig: "Bewegungsenergie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Der Ball rollt mit Geschwindigkeit los." },
      { text: "Spannenergie → Bewegungsenergie.", grund: "Der Ball hat keine gespannte Feder." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Der Ball bewegt sich und wird langsamer. Welche Energie nimmt ab, welche zu?", erklaerung: "Bewegungsenergie wird zu Höhenenergie." },
    { frage: "Ein Fahrstuhl fährt nach oben. Welche Kette beschreibt den Vorgang?", richtig: "Elektrische Energie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → elektrische Energie.", grund: "Der Fahrstuhl wird mit elektrischer Energie angetrieben." },
      { text: "Bewegungsenergie → Höhenenergie.", grund: "Der Motor liefert die Energie, nicht die Bewegung allein." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Was treibt den Fahrstuhl an, und was bekommt der Fahrstuhl?", erklaerung: "Elektrische Energie wird zu Höhenenergie." },
    { frage: "Ein Pfeil schießt aus einem Bogen. Welche Kette beschreibt den Vorgang?", richtig: "Spannenergie → Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie → Spannenergie.", grund: "Der Bogen wird gespannt, bevor der Pfeil fliegt." },
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Der Bogen wird nicht gehoben." },
      { text: "thermische Energie → Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Der Bogen ist gespannt, der Pfeil fliegt. Was wird aus der Spannenergie?", erklaerung: "Die Spannenergie wird zu Bewegungsenergie des Pfeils." },
    { frage: "Ein Ball fällt und wird langsamer, weil die Luft bremst. Welche Kette beschreibt den Vorgang?", richtig: "Höhenenergie → Bewegungsenergie und thermische Energie.", falsch: [
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Die Luftreibung führt einen Teil der Energie in die Umgebung." },
      { text: "Bewegungsenergie → Höhenenergie.", grund: "Der Ball fällt, seine Bewegungsenergie nimmt zu." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Ein Teil der Energie wird durch die Luft in die Umgebung abgegeben. Welche Energieart entsteht dabei?", erklaerung: "Ein Teil wird Bewegungsenergie, ein Teil thermische Energie der Umgebung." },
    { frage: "Ein Skilift zieht Skifahrer den Berg hinauf. Welche Kette beschreibt den Vorgang?", richtig: "Elektrische Energie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → elektrische Energie.", grund: "Der Lift wird mit elektrischer Energie angetrieben." },
      { text: "Bewegungsenergie → Höhenenergie.", grund: "Der Motor liefert die Energie." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Was treibt den Lift an, und was bekommen die Skifahrer?", erklaerung: "Elektrische Energie wird zu Höhenenergie der Skifahrer." },
    { frage: "Ein Springbrunnen schießt Wasser nach oben. Welche Kette beschreibt den Flug nach oben?", richtig: "Bewegungsenergie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Das Wasser startet mit Geschwindigkeit aus der Düse." },
      { text: "Spannenergie → Bewegungsenergie.", grund: "Die Pumpe liefert Druck, die Energie im Flug ist Bewegungsenergie." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Das Wasser hat beim Austritt Geschwindigkeit. Was wird daraus beim Steigen?", erklaerung: "Beim Steigen wird Bewegungsenergie zu Höhenenergie." },
    { frage: "Ein Stein wird mit einer Schleuder abgeschossen. Welche Kette beschreibt den Vorgang?", richtig: "Spannenergie → Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie → Spannenergie.", grund: "Die Schleuder wird gespannt, bevor der Stein fliegt." },
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Die Schleuder wird nicht gehoben." },
      { text: "thermische Energie → Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Die Schleuder ist gespannt, der Stein fliegt. Was wird aus der Spannenergie?", erklaerung: "Die Spannenergie der Schleuder wird zu Bewegungsenergie des Steins." },
    { frage: "Ein Fahrradfahrer rollt bergab ohne zu treten. Welche Kette beschreibt den Vorgang?", richtig: "Höhenenergie → Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie → Höhenenergie.", grund: "Der Radfahrer kommt von oben nach unten." },
      { text: "Spannenergie → Bewegungsenergie.", grund: "Das Fahrrad hat keine gespannte Feder." },
      { text: "thermische Energie → Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Der Radfahrer kommt von oben nach unten und wird schneller. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Bergabfahren wird Höhenenergie zu Bewegungsenergie." },
    { frage: "Eine Rakete startet. Welche Kette beschreibt den Start?", richtig: "Chemische Energie → Bewegungsenergie und Höhenenergie.", falsch: [
      { text: "Bewegungsenergie → chemische Energie.", grund: "Der Treibstoff liefert die Energie." },
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Die Rakete startet vom Boden." },
      { text: "Spannenergie → Bewegungsenergie.", grund: "Die Rakete hat keine gespannte Feder." },
    ], hint: "Der Treibstoff brennt und liefert Energie. Was wird daraus?", erklaerung: "Die chemische Energie des Treibstoffs wird zu Bewegungsenergie und Höhenenergie." },
    { frage: "Ein Wasserfall stürzt nach unten. Welche Kette beschreibt den Vorgang?", richtig: "Höhenenergie → Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie → Höhenenergie.", grund: "Das Wasser kommt von oben nach unten." },
      { text: "Spannenergie → Bewegungsenergie.", grund: "Das Wasser hat keine gespannte Feder." },
      { text: "thermische Energie → Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Das Wasser kommt von oben und wird schneller. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Fallen wird Höhenenergie zu Bewegungsenergie." },
    { frage: "Ein Spielzeugauto wird aufgezogen und fährt los. Welche Kette beschreibt den Vorgang?", richtig: "Spannenergie → Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie → Spannenergie.", grund: "Die Feder wird aufgezogen, bevor das Auto fährt." },
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Das Auto wird nicht gehoben." },
      { text: "thermische Energie → Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Die Feder ist gespannt, das Auto fährt. Was wird aus der Spannenergie?", erklaerung: "Die Spannenergie der Feder wird zu Bewegungsenergie des Autos." },
    { frage: "Ein Kanonenschuss schießt eine Kugel in die Luft. Welche Kette beschreibt den Flug nach oben?", richtig: "Bewegungsenergie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Die Kugel startet mit Geschwindigkeit aus dem Rohr." },
      { text: "Spannenergie → Bewegungsenergie.", grund: "Das Pulver liefert Druck, die Energie im Flug ist Bewegungsenergie." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Die Kugel hat beim Austritt Geschwindigkeit. Was wird daraus beim Steigen?", erklaerung: "Beim Steigen wird Bewegungsenergie zu Höhenenergie." },
    { frage: "Eine Seilbahn fährt den Berg hinauf. Welche Kette beschreibt den Vorgang?", richtig: "Elektrische Energie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → elektrische Energie.", grund: "Die Seilbahn wird mit elektrischer Energie angetrieben." },
      { text: "Bewegungsenergie → Höhenenergie.", grund: "Der Motor liefert die Energie." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Was treibt die Seilbahn an, und was bekommen die Gondeln?", erklaerung: "Elektrische Energie wird zu Höhenenergie der Gondeln." },
  ],
  3: [
    { frage: "Ein Ball fällt, die Luft bremst ihn etwas. Welche Kette passt?", richtig: "Höhenenergie → Bewegungsenergie und thermische Energie", falsch: [WG("Höhenenergie → Bewegungsenergie und Spannenergie", "Wird der Ball beim Fallen gespannt? Was bewirkt die Reibung mit der Luft?"), WG("Bewegungsenergie → Höhenenergie und thermische Energie", "Der Ball fällt. Nimmt seine Höhenenergie zu oder ab?")], hint: "Was nimmt beim Fallen ab, was nimmt zu, und was bewirkt die Luftreibung?", erklaerung: "Die Höhenenergie wird zu Bewegungsenergie. Durch die Luftreibung wird ein Teil zu thermischer Energie der Umgebung." },
    { frage: "Ein Schlittschuhläufer gleitet aus und bleibt stehen. Welche Kette passt?", richtig: "Bewegungsenergie → thermische Energie", falsch: [WG("Bewegungsenergie → Spannenergie", "Bleiben die Kufen gespannt? Was wird durch Reibung warm?"), WG("Bewegungsenergie → chemische Energie", "Entstehen im Eis neue Stoffe? Was wird durch Reibung warm?")], hint: "Was wird durch Reibung an den Kufen warm?", erklaerung: "Durch Reibung an Eis und Luft wird die Bewegungsenergie zu thermischer Energie der Umgebung." },
    { frage: "Ein Achterbahnwagen rollt ohne Antrieb über mehrere Hügel. Warum muss jeder Hügel niedriger sein als der vorige?", richtig: "Reibung gibt Energie an die Umgebung ab.", falsch: [WG("Die Energie wird bei jeder Fahrt vernichtet.", "Energie wird nicht vernichtet. Wohin fließt ein Teil?"), WG("Der Wagen wird mit jeder Runde schwerer.", "Die Masse ändert sich nicht. Wohin fließt ein Teil der Energie?")], hint: "Was geschieht an Rädern und Schienen bei jeder Fahrt?", erklaerung: "Bei jeder Fahrt fließt durch Reibung Energie in die Umgebung. Der Wagen hat danach weniger Energie für den nächsten Hügel." },
    { frage: "Ein Pendel startet in 20 cm Höhe. Nach einer Schwingung kommt es nur noch 18 cm hoch. Was ist mit der fehlenden Energie geschehen?", richtig: "Sie ist thermische Energie der Umgebung.", falsch: [WG("Sie steckt noch als Bewegungsenergie im Pendel.", "Am Umkehrpunkt steht das Pendel kurz still. Hat es dort Bewegungsenergie?"), WG("Sie ist vernichtet worden.", "Energie bleibt erhalten. Wohin ist sie geflossen?")], hint: "Woran reibt sich das Pendel beim Schwingen?", erklaerung: "Durch Reibung an Luft und Aufhängung ist ein Teil der Energie zu thermischer Energie der Umgebung geworden." },
    { frage: "Ein Ball rollt eine Rampe hinauf und kommt nicht ganz so hoch, wie es ohne Reibung möglich wäre. Welche Kette passt?", richtig: "Bewegungsenergie → Höhenenergie und thermische Energie", falsch: [WG("Bewegungsenergie → Höhenenergie und Spannenergie", "Wird der Ball beim Rollen gespannt? Was bewirkt die Reibung?"), WG("Höhenenergie → Bewegungsenergie und thermische Energie", "Der Ball rollt hinauf. Welche Energie nimmt zu?")], hint: "Welche Energie nimmt beim Hinaufrollen zu, und was bewirkt die Reibung?", erklaerung: "Die Bewegungsenergie wird zu Höhenenergie. Durch Reibung wird ein Teil zu thermischer Energie, deshalb kommt der Ball nicht ganz so hoch." },
    { frage: "Ein aufgezogenes Spielzeugauto fährt los und bleibt nach einer Weile stehen. Welche Kette passt?", richtig: "Spannenergie → Bewegungsenergie → thermische Energie", falsch: [WG("Spannenergie → thermische Energie → Bewegungsenergie", "Das Auto steht am Ende. Hat es dann noch Bewegungsenergie?"), WG("Bewegungsenergie → Spannenergie → thermische Energie", "Die Feder ist aufgezogen und entspannt sich. Womit beginnt die Kette?")], hint: "Was steckt am Anfang in der Feder, was hat das Auto beim Fahren, was bleibt am Ende?", erklaerung: "Die Spannenergie der Feder wird zu Bewegungsenergie und durch Reibung schließlich zu thermischer Energie." },
    { frage: "Ein Ball prallt auf den Boden und verformt sich. Welche Kette passt bis zur stärksten Verformung?", richtig: "Bewegungsenergie → Spannenergie und thermische Energie", falsch: [WG("Bewegungsenergie → Höhenenergie und thermische Energie", "Der Ball ist beim Aufprall ganz unten. Was geschieht mit ihm, wenn er sich verformt?"), WG("Bewegungsenergie → Spannenergie und chemische Energie", "Entstehen im Ball neue Stoffe? Was wird beim Verformen warm?")], hint: "Was geschieht mit dem Ball, wenn er sich zusammendrückt?", erklaerung: "Beim Zusammendrücken wird die Bewegungsenergie zu Spannenergie. Ein Teil wird zu thermischer Energie, deshalb springt der Ball nicht ganz so hoch zurück." },
    { frage: "Ein Fallschirmspringer sinkt mit gleichbleibender Geschwindigkeit. Welche Kette passt?", richtig: "Höhenenergie → thermische Energie", falsch: [WG("Höhenenergie → Bewegungsenergie", "Er wird nicht schneller. Nimmt seine Bewegungsenergie dann zu?"), WG("Bewegungsenergie → Höhenenergie", "Er sinkt. Nimmt seine Höhenenergie zu oder ab?")], hint: "Er wird nicht schneller. Wohin fließt die Höhenenergie, die er beim Sinken abgibt?", erklaerung: "Die Bewegungsenergie bleibt gleich. Die abgegebene Höhenenergie wird durch die Luftreibung zu thermischer Energie." },
    { frage: "Ein Kind rutscht eine Rutsche hinunter, seine Hose wird warm. Welche Kette passt?", richtig: "Höhenenergie → Bewegungsenergie und thermische Energie", falsch: [WG("Höhenenergie → Spannenergie und thermische Energie", "Wird das Kind beim Rutschen gespannt? Was nimmt zu, wenn es schneller wird?"), WG("Bewegungsenergie → Höhenenergie und thermische Energie", "Das Kind rutscht hinunter. Nimmt seine Höhenenergie zu oder ab?")], hint: "Was nimmt beim Rutschen ab, was nimmt zu, und warum wird die Hose warm?", erklaerung: "Die Höhenenergie wird zu Bewegungsenergie. Durch Reibung wird ein Teil zu thermischer Energie von Hose und Rutsche." },
    { frage: "Ein Wagen rollt ohne Antrieb eine Bahn hinab. Warum kommt er auf der anderen Seite nie höher, als er gestartet ist?", richtig: "Ein Teil der Energie fließt in die Umgebung.", falsch: [WG("Höhenenergie wird nie zu Bewegungsenergie.", "Beim Hinabrollen wird er doch schneller. Woran liegt es also?"), WG("Er wird beim Rollen schwerer.", "Die Masse ändert sich nicht. Wohin fließt ein Teil der Energie?")], hint: "Kann der Wagen ohne Antrieb Energie dazubekommen? Was gibt er ab?", erklaerung: "Der Wagen bekommt keine Energie dazu. Durch Reibung gibt er sogar einen Teil an die Umgebung ab. Deshalb kommt er höchstens so hoch wie am Start." },
  ],
};

function mechformenErkennen(level: Level, rng: Rng): Gen {
  return fragen(MECHFORMEN[level], rng, 2);
}

/** Stufe 3 (Katalog 1.3): Höhe aus der Geschwindigkeit, dann begründen, warum die Masse nicht gebraucht wird */
const HOEHE_AUS_V = [
  { wer: "Eine Pendelkugel", lage: "am tiefsten Punkt", ziel: "Wie hoch über dem tiefsten Punkt kommt sie auf der anderen Seite höchstens?", vs: [1, 1.2, 1.5, 1.8, 2, 2.5, 3] },
  { wer: "Ein Skateboarder", lage: "unten in der Halfpipe", ziel: "Wie hoch kommt er an der Wand höchstens?", vs: [3, 3.5, 4, 4.5, 5, 6] },
  { wer: "Ein Achterbahnwagen", lage: "im Tal der Bahn", ziel: "Wie hoch kann der nächste Hügel höchstens sein, damit er ihn ohne Antrieb schafft?", vs: [10, 12, 14, 15, 16, 18, 20] },
  { wer: "Ein Ball", lage: "beim senkrechten Hochwerfen", ziel: "Wie hoch steigt er höchstens?", vs: [5, 6, 7, 8, 9, 10] },
  { wer: "Ein Trampolinspringer", lage: "beim Verlassen des Sprungtuchs", ziel: "Wie hoch über dem Tuch kommt er höchstens?", vs: [4, 5, 6, 7, 8] },
] as const;

function hoeheAusV(rng: Rng): Gen {
  const sz = pick(rng, HOEHE_AUS_V);
  const v = pick(rng, sz.vs);
  const basis = rechne({
    kontext: `erhaltung-v 3 ${sz.wer} ${v}`,
    aufgabe: `${sz.wer} hat ${sz.lage} eine Geschwindigkeit von ${zahl(v)} m/s. Reibung spielt keine Rolle. ${sz.ziel}`,
    gegeben: [G("v", "Geschwindigkeit", v, "m/s"), G("g", "Ortsfaktor", 9.81, "N/kg")],
    gesucht: ["h", "Höhe", "m"],
    formel: F9("h = \\frac{v^2}{2 \\cdot g}", "v^2/(2*g)", ["h", "v", "g"], [
      vertauscht("h = \\frac{v}{2 \\cdot g}", "Wie geht die Geschwindigkeit in die Bewegungsenergie ein?"),
      vertauscht("h = \\frac{2 \\cdot g}{v^2}", "Je schneller, desto höher. Passt das zu dieser Formel?"),
    ], undefined, "Welche Energie hat der Körper unten, welche oben? Was gilt ohne Reibung für beide?"),
    antwort: "Die Höhe beträgt höchstens {wert}.",
    zusammen: true,
  }, 3, rng);
  const masse = schritt("Die Masse war nicht angegeben. Warum braucht man sie nicht?", [wahl(rng, "Sie kürzt sich heraus.", [
    WG("Sie ist immer 1 kg.", "Der Körper kann jede Masse haben. Was geschieht mit m in ½ · m · v² = m · g · h?"),
    WG("Schwere Körper steigen höher.", "Steht m auf beiden Seiten der Gleichung? Was folgt daraus?"),
  ])], "Schreibe ½ · m · v² = m · g · h. Was geschieht mit m?", "Die Masse steht auf beiden Seiten der Gleichung und kürzt sich heraus. Die Höhe hängt nur von v ab.");
  return { intro: basis.intro, steps: [...basis.steps, masse], context: `erhaltung-v 3 ${sz.wer} ${v}` };
}

function erhaltungGeschwindigkeit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const h = pick(rng, [1.2, 1.5, 1.8, 2, 2.4, 2.5, 3, 3.6, 4, 4.5, 5, 6, 7.5, 8, 10, 12, 15, 16, 18, 20, 24, 25, 28, 30, 32, 35, 40, 45, 50, 60, 75, 80]);
    const g = pick(rng, [9.81, 10]);
    return rechne({
      kontext: `erhaltung v 1 ${h}-${g}`,
      aufgabe: `Ein Körper fällt aus ${zahl(h)} m Höhe. $g = ${zahl(g)}\\ \\mathsf{\\frac{N}{kg}}$. Wie groß ist die Geschwindigkeit kurz vor dem Boden?`,
      gegeben: [G("g", "Ortsfaktor", g, "N/kg"), G("h", "Höhe", h, "m")],
      gesucht: ["v", "Geschwindigkeit", "m/s"],
      formel: F9("v = \\sqrt{2 \\cdot g \\cdot h}", "sqrt(2*g*h)", ["v", "g", "h"], [
        vertauscht("v = g \\cdot h", "Die Geschwindigkeit wächst mit der Wurzel aus der Höhe."),
        vertauscht("v = 2 \\cdot g \\cdot h", "Die Geschwindigkeit wächst mit der Wurzel aus der Höhe."),
        vertauscht("v = \\sqrt{g \\cdot h}", "Die Energie wird mit 2 multipliziert, nicht nur mit g·h."),
      ], undefined, "Die Höhenenergie wird vollständig zur Bewegungsenergie."),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const h1 = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45, 50]);
    const h2 = between(rng, 1, Math.floor(h1 / 2));
    const g = pick(rng, [9.81, 10]);
    return rechne({
      kontext: `erhaltung v 2 ${h1}-${h2}-${g}`,
      aufgabe: `Ein Wagen startet aus ${zahl(h1)} m Höhe und rollt bis auf ${zahl(h2)} m herunter. $g = ${zahl(g)}\\ \\mathsf{\\frac{N}{kg}}$. Wie schnell ist er am unteren Punkt?`,
      gegeben: [G("g", "Ortsfaktor", g, "N/kg"), G("h1", "Starthöhe", h1, "m"), G("h2", "Endhöhe", h2, "m")],
      gesucht: ["v", "Geschwindigkeit", "m/s"],
      formel: F9("v = \\sqrt{2 \\cdot g \\cdot (h_1 - h_2)}", "sqrt(2*g*(h1 - h2))", ["v", "g", "h1", "h2"], [
        vertauscht("v = \\sqrt{2 \\cdot g \\cdot (h_1 + h_2)}", "Die Höhendifferenz steht in der Klammer, nicht die Summe."),
        vertauscht("v = 2 \\cdot g \\cdot (h_1 - h_2)", "Die Geschwindigkeit wächst mit der Wurzel aus der Höhendifferenz."),
        vertauscht("v = \\sqrt{g \\cdot (h_1 - h_2)}", "Die Energie wird mit 2 multipliziert."),
      ], undefined, "Die Höhendifferenz ist die Energie, die zur Bewegungsenergie wird."),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  return hoeheAusV(rng);
}

function erhaltungKonten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const gesamt = pick(rng, [80, 100, 120, 140, 150, 160, 180, 200, 220, 250]);
    const hoehe = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90, 100]);
    const rest = gesamt - hoehe;
    if (rest < 10) return erhaltungKonten(level, rng); // retry if too small
    return {
      intro: [{ t: "text", parts: ["Ein Körper wird gehoben und fällt dann. Die Summe der Energien bleibt gleich."] }],
      steps: [schritt("Ergänze das fehlende Konto.", [tabelle(["Konto", "Energie in J"], [
        [["Höhenenergie"], [zahl(hoehe)]],
        [["Bewegungsenergie"], [zahlGap(rest, { relTolerance: 0.01 })]],
        [["Summe"], [zahl(gesamt)]],
      ], true)], "Die Summe aller Konten bleibt gleich. Was fehlt noch?", `Die Bewegungsenergie beträgt ${zahl(rest)} J.`)],
      context: `erhaltung-konten 1 ${gesamt}-${hoehe}`,
    };
  }
  if (level === 2) {
    const gesamt = pick(rng, [100, 120, 150, 180, 200, 220, 250, 300]);
    const hoehe = pick(rng, [30, 40, 50, 60, 70, 80, 90, 100, 120]);
    const bew = between(rng, 10, Math.max(10, gesamt - hoehe - 10));
    const rest = gesamt - hoehe - bew;
    if (rest < 10) return erhaltungKonten(level, rng);
    return {
      intro: [{ t: "text", parts: ["Ein Körper wird gehoben, fällt und wird durch Reibung gebremst."] }],
      steps: [schritt("Ergänze die fehlende thermische Energie.", [tabelle(["Konto", "Energie in J"], [
        [["Höhenenergie"], [zahl(hoehe)]],
        [["Bewegungsenergie"], [zahl(bew)]],
        [["thermische Energie"], [zahlGap(rest, { relTolerance: 0.01 })]],
        [["Summe"], [zahl(gesamt)]],
      ], true)], "Die Summe der drei Konten ist die Gesamtenergie. Was fehlt noch?", `Die thermische Energie beträgt ${zahl(rest)} J.`)],
      context: `erhaltung-konten 2 ${gesamt}-${hoehe}-${bew}`,
    };
  }
  const gesamt = pick(rng, [100, 120, 150, 180, 200, 220, 250, 300]);
  const hoehe = pick(rng, [30, 40, 50, 60, 70, 80, 90, 100, 120]);
  const bew = between(rng, 10, Math.max(10, gesamt - hoehe - 10));
  const rest = gesamt - hoehe - bew;
  if (rest < 10) return erhaltungKonten(level, rng);
  return {
    intro: [{ t: "text", parts: ["Ein Körper fällt aus der Höhe und wird durch Reibung gebremst."] }],
    steps: [schritt("Ergänze die fehlende thermische Energie und die Summe.", [tabelle(["Konto", "Energie in J"], [
      [["Höhenenergie"], [zahl(hoehe)]],
      [["Bewegungsenergie"], [zahl(bew)]],
      [["thermische Energie"], [zahlGap(rest, { relTolerance: 0.01 })]],
      [["Summe"], [zahlGap(gesamt, { relTolerance: 0.01 })]],
    ], true)], "Die Summe aller Konten bleibt gleich. Was fehlt noch?", `Die thermische Energie beträgt ${zahl(rest)} J, die Summe ${zahl(gesamt)} J.`)],
    context: `erhaltung-konten 3 ${gesamt}-${hoehe}-${bew}`,
  };
}

const SPANN_POOL: Frage[] = [
  { frage: "Eine gespannte Feder steckt in einem Spielzeugauto. Welche Energie steckt in der Feder?", richtig: "Spannenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Die Feder wird nicht gehoben." },
    { text: "Bewegungsenergie.", grund: "Die Feder bewegt sich noch nicht." },
    { text: "thermische Energie.", grund: "Die Feder wird nicht erwärmt." },
  ], hint: "Die Feder ist gespannt, aber noch in Ruhe. Welche Energie steckt in ihr?", erklaerung: "In der gespannten Feder steckt Spannenergie." },
  { frage: "Ein gespannter Bogen wird losgelassen. Welche Energie wird in welche umgewandelt?", richtig: "Spannenergie wird zu Bewegungsenergie.", falsch: [
    { text: "Bewegungsenergie wird zu Spannenergie.", grund: "Der Bogen wird beim Loslassen entspannt." },
    { text: "Höhenenergie wird zu Bewegungsenergie.", grund: "Der Bogen wird nicht gehoben." },
    { text: "thermische Energie wird zu Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
  ], hint: "Was nimmt beim Loslassen ab, und was nimmt zu?", erklaerung: "Die Spannenergie wird zur Bewegungsenergie." },
  { frage: "Ein Trampolin wird von einer Springerin zusammengedrückt. Welche Energie steckt im Trampolin?", richtig: "Spannenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Das Trampolin wird nicht gehoben." },
    { text: "Bewegungsenergie.", grund: "Das Trampolin ist kurz in Ruhe." },
    { text: "thermische Energie.", grund: "Das Trampolin wird nicht erwärmt." },
  ], hint: "Ist das Trampolin verformt, angehoben oder in Bewegung?", erklaerung: "Im gespannten Trampolin steckt Spannenergie." },
  { frage: "Eine gespannte Feder wird losgelassen und hebt eine Kugel. Welche Kette beschreibt den Vorgang?", richtig: "Spannenergie → Bewegungsenergie → Höhenenergie.", falsch: [
    { text: "Höhenenergie → Bewegungsenergie → Spannenergie.", grund: "Die Feder ist zuerst gespannt." },
    { text: "Bewegungsenergie → Spannenergie → Höhenenergie.", grund: "Die Feder ist zuerst gespannt." },
    { text: "thermische Energie → Bewegungsenergie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
  ], hint: "Die Feder ist gespannt, dann fliegt die Kugel nach oben. Welche Energie steckt zuerst in der Feder?", erklaerung: "Die Spannenergie wird zu Bewegungsenergie und dann zu Höhenenergie." },
  { frage: "Ein Gummiband wird gedehnt. Welche Energie steckt im Gummiband?", richtig: "Spannenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Das Gummiband wird nicht gehoben." },
    { text: "Bewegungsenergie.", grund: "Das Gummiband bewegt sich noch nicht." },
    { text: "thermische Energie.", grund: "Das Gummiband wird nicht erwärmt." },
  ], hint: "Das Gummiband ist gedehnt. Welche Energie steckt darin?", erklaerung: "Im gedehnten Gummiband steckt Spannenergie." },
  { frage: "Ein Pfeil wird mit einem Bogen abgeschossen. Welche Energie hat der Pfeil?", richtig: "Bewegungsenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Der Pfeil fliegt waagerecht." },
    { text: "Spannenergie.", grund: "Der Pfeil ist nicht gespannt." },
    { text: "thermische Energie.", grund: "Der Pfeil wird nicht erwärmt." },
  ], hint: "Der Pfeil bewegt sich. Welche Energie gehört zur Bewegung?", erklaerung: "Der Pfeil hat Bewegungsenergie." },
  { frage: "Ein Sprungtuch wird von einer Person zusammengedrückt. Welche Energie steckt im Sprungtuch?", richtig: "Spannenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Das Sprungtuch wird nicht gehoben." },
    { text: "Bewegungsenergie.", grund: "Das Sprungtuch ist kurz in Ruhe." },
    { text: "thermische Energie.", grund: "Das Sprungtuch wird nicht erwärmt." },
  ], hint: "Ist das Sprungtuch verformt, angehoben oder in Bewegung?", erklaerung: "Im gespannten Sprungtuch steckt Spannenergie." },
  { frage: "Ein Spielzeugauto wird aufgezogen und fährt los. Welche Kette beschreibt den Vorgang?", richtig: "Spannenergie → Bewegungsenergie.", falsch: [
    { text: "Bewegungsenergie → Spannenergie.", grund: "Das Auto wird zuerst aufgezogen." },
    { text: "Höhenenergie → Bewegungsenergie.", grund: "Das Auto wird nicht gehoben." },
    { text: "thermische Energie → Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
  ], hint: "Das Auto wird aufgezogen, dann fährt es. Welche Energie steckt zuerst in der Feder?", erklaerung: "Die Spannenergie wird zu Bewegungsenergie." },
  { frage: "Eine Feder wird zusammengedrückt und hält ein Gewicht. Welche Energie steckt in der Feder?", richtig: "Spannenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Die Feder wird nicht gehoben." },
    { text: "Bewegungsenergie.", grund: "Die Feder ruht in der zusammengepressten Stellung." },
    { text: "thermische Energie.", grund: "Die Feder wird nicht erwärmt." },
  ], hint: "Die Feder ist zusammengedrückt und ruht. Welche Energie ist gespeichert?", erklaerung: "Eine zusammengedrückte Feder speichert Spannenergie." },
  { frage: "Ein Stein wird mit einer Schleuder abgeschossen. Welche Energie hat der Stein nach dem Abschuss?", richtig: "Bewegungsenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Der Stein fliegt waagerecht." },
    { text: "Spannenergie.", grund: "Der Stein ist nicht gespannt." },
    { text: "thermische Energie.", grund: "Der Stein wird nicht erwärmt." },
  ], hint: "Der Stein bewegt sich schnell. Welche Energie gehört zur Bewegung?", erklaerung: "Der Stein hat Bewegungsenergie." },
  { frage: "Ein Federkatapult wird gespannt. Welche Energie steckt im Katapult?", richtig: "Spannenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Das Katapult wird nicht gehoben." },
    { text: "Bewegungsenergie.", grund: "Das Katapult ist kurz in Ruhe." },
    { text: "thermische Energie.", grund: "Das Katapult wird nicht erwärmt." },
  ], hint: "Ist das Katapult verformt, angehoben oder in Bewegung?", erklaerung: "Im gespannten Katapult steckt Spannenergie." },
  { frage: "Ein gespanntes Gummiband wird losgelassen und schleudert einen Stein. Welche Kette beschreibt den Vorgang?", richtig: "Spannenergie → Bewegungsenergie.", falsch: [
    { text: "Bewegungsenergie → Spannenergie.", grund: "Das Gummiband wird gespannt, bevor der Stein fliegt." },
    { text: "Höhenenergie → Bewegungsenergie.", grund: "Das Gummiband wird nicht gehoben." },
    { text: "thermische Energie → Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
  ], hint: "Das Gummiband ist gespannt, der Stein fliegt. Was wird aus der Spannenergie?", erklaerung: "Die Spannenergie wird zu Bewegungsenergie des Steins." },
  { frage: "Ein Expander wird auseinandergezogen. Welche Energie steckt in seinen Federn?", richtig: "Spannenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Die Federn werden nicht gehoben." },
    { text: "Bewegungsenergie.", grund: "Die Federn sind gerade in Ruhe." },
    { text: "thermische Energie.", grund: "Die Federn werden nicht erwärmt." },
  ], hint: "Sind die Federn verformt, angehoben oder in Bewegung?", erklaerung: "In den gedehnten Federn steckt Spannenergie." },
  { frage: "Eine Feder wird gespannt und dann losgelassen. Welche Energie wandelt sich in welche um?", richtig: "Spannenergie wird zu Bewegungsenergie.", falsch: [
    { text: "Bewegungsenergie wird zu Spannenergie.", grund: "Die Feder wird beim Loslassen entspannt." },
    { text: "Höhenenergie wird zu Bewegungsenergie.", grund: "Die Feder hebt nichts." },
    { text: "thermische Energie wird zu Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
  ], hint: "Was nimmt beim Loslassen ab, und was nimmt zu?", erklaerung: "Die Spannenergie wird zur Bewegungsenergie." },
  { frage: "Ein Bogen wird gespannt. Welche Energie steckt im Bogen?", richtig: "Spannenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Der Bogen wird nicht gehoben." },
    { text: "Bewegungsenergie.", grund: "Der Bogen bewegt sich noch nicht." },
    { text: "thermische Energie.", grund: "Der Bogen wird nicht erwärmt." },
  ], hint: "Der Bogen ist verformt, aber noch in Ruhe. Welche Energieart gehört zu einem verformten Körper?", erklaerung: "Im gespannten Bogen steckt Spannenergie." },
  { frage: "Ein Spielzeughubschrauber wird aufgezogen. Welche Energie steckt in der Feder?", richtig: "Spannenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Der Hubschrauber wird nicht gehoben." },
    { text: "Bewegungsenergie.", grund: "Der Hubschrauber bewegt sich noch nicht." },
    { text: "thermische Energie.", grund: "Der Hubschrauber wird nicht erwärmt." },
  ], hint: "Die Feder ist gespannt, aber der Hubschrauber ruht noch. Welche Energie steckt in der Feder?", erklaerung: "In der gespannten Feder steckt Spannenergie." },
  { frage: "Eine Feder wird gedehnt und hebt dann einen Körper. Welche Kette beschreibt den Vorgang?", richtig: "Spannenergie → Bewegungsenergie → Höhenenergie.", falsch: [
    { text: "Höhenenergie → Bewegungsenergie → Spannenergie.", grund: "Die Feder ist zuerst gespannt." },
    { text: "Bewegungsenergie → Spannenergie → Höhenenergie.", grund: "Die Feder ist zuerst gespannt." },
    { text: "thermische Energie → Bewegungsenergie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
  ], hint: "Die Feder ist gespannt, dann fliegt der Körper nach oben. Welche Energie steckt zuerst in der Feder?", erklaerung: "Die Spannenergie wird zu Bewegungsenergie und dann zu Höhenenergie." },
  { frage: "Beim Bungee-Sprung ist das Gummiseil ganz unten am stärksten gedehnt. Welche Energie steckt jetzt im Seil?", richtig: "Spannenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Ganz unten ist der tiefste Punkt. Steckt die Energie dann im Heben?" },
    { text: "Bewegungsenergie.", grund: "Ganz unten ist der Springer einen Augenblick in Ruhe." },
    { text: "thermische Energie.", grund: "Das Seil wird dabei kaum warm." },
  ], hint: "Ist das Seil verformt, angehoben oder in Bewegung?", erklaerung: "Im stark gedehnten Seil steckt Spannenergie." },
  { frage: "Eine Feder wird losgelassen und schiebt einen Block. Welche Energie hat der Block danach?", richtig: "Bewegungsenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Der Block bewegt sich waagerecht." },
    { text: "Spannenergie.", grund: "Der Block ist nicht gespannt." },
    { text: "thermische Energie.", grund: "Der Block wird nicht erwärmt." },
  ], hint: "Der Block bewegt sich. Welche Energie gehört zur Bewegung?", erklaerung: "Der Block hat Bewegungsenergie." },
  { frage: "Ein Katapult wird gespannt und ein Stein fliegt weg. Welche Energie hat der Stein im Flug?", richtig: "Bewegungsenergie.", falsch: [
    { text: "Höhenenergie.", grund: "Der Stein fliegt waagerecht." },
    { text: "Spannenergie.", grund: "Der Stein ist nicht gespannt." },
    { text: "thermische Energie.", grund: "Der Stein wird nicht erwärmt." },
  ], hint: "Der Stein bewegt sich im Flug. Welche Energie gehört zur Bewegung?", erklaerung: "Der Stein hat Bewegungsenergie." },
  { frage: "Ein Stein liegt oben auf einer Mauer. Welche Energie hat er gegenüber dem Boden?", richtig: "Höhenenergie.", falsch: [
    { text: "Spannenergie.", grund: "Ist der Stein verformt wie eine gespannte Feder?" },
    { text: "Bewegungsenergie.", grund: "Der Stein liegt still." },
    { text: "thermische Energie.", grund: "Der Stein ist nicht heiß." },
  ], hint: "Ist der Stein verformt, angehoben oder in Bewegung?", erklaerung: "Der Stein liegt höher als der Boden. Er hat Höhenenergie." },
];

function erhaltungSpannenergie(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return fragen(SPANN_POOL, rng, 2);
  }
  if (level === 2) {
    const E = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 180, 200]);
    const m = pick(rng, [0.2, 0.5, 0.8, 1, 1.5, 2, 2.5, 3, 4, 5]);
    return rechne({
      kontext: `erhaltung spann 2 ${E}`,
      aufgabe: `Eine gespannte Feder überträgt ${zahl(E)} J auf einen Körper mit ${zahl(m)} kg. $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Wie hoch hebt sich der Körper?`,
      gegeben: [G("E", "Spannenergie", E, "J"), G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg")],
      gesucht: ["h", "Höhe", "m"],
      formel: F9("E = m \\cdot g \\cdot h", "m*g*h", ["E", "m", "g", "h"], [
        vertauscht("h = E \\cdot m \\cdot g", "Die Höhe ist der Quotient."),
        vertauscht("h = E / (m + g)", "Die Höhe ist der Quotient aus Produkt."),
      ], "E/(m*g)", "Wächst die Höhenenergie mit der Masse, mit dem Ortsfaktor und mit der Höhe?"),
      antwort: "Die Höhe beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  return aufg(steigungFlaeche({
    aufgabe: "Eine Feder wird mit einer Kraft F um die Strecke s gedehnt. Das Diagramm zeigt F über s.",
    stufe: 3,
    art: "flaeche",
    x: { symbol: "s", name: "Weg", einheit: "m", schritt: 0.02 },
    y: { symbol: "F", name: "Kraft", einheit: "N", schritt: 5 },
    ergebnis: { symbol: "E", name: "Spannenergie", einheit: "J", units: ["J", "N", "m"] },
    eigeneFormen: [
      // Stufe 3 "flaeche" Muster 1: Trapez von (0,0) hoch, flach, runter zu 0
      // x1 in [2,4], h in [3,6], w in [2,4], w2 in [2,4]
      [[0, 0], [2, 3], [4, 3], [6, 0]],  // x1=2, h=3, w=2, w2=2
      [[0, 0], [2, 3], [5, 3], [7, 0]],  // x1=2, h=3, w=3, w2=2
      [[0, 0], [2, 3], [6, 3], [8, 0]],  // x1=2, h=3, w=4, w2=2
      [[0, 0], [2, 3], [4, 3], [8, 0]],  // x1=2, h=3, w=2, w2=4
      [[0, 0], [2, 4], [4, 4], [6, 0]],  // x1=2, h=4, w=2, w2=2
      [[0, 0], [2, 4], [5, 4], [7, 0]],  // x1=2, h=4, w=3, w2=2
      [[0, 0], [2, 4], [6, 4], [8, 0]],  // x1=2, h=4, w=4, w2=2
      [[0, 0], [2, 4], [4, 4], [8, 0]],  // x1=2, h=4, w=2, w2=4
      [[0, 0], [2, 5], [4, 5], [6, 0]],  // x1=2, h=5, w=2, w2=2
      [[0, 0], [2, 5], [5, 5], [7, 0]],  // x1=2, h=5, w=3, w2=2
      [[0, 0], [2, 5], [6, 5], [8, 0]],  // x1=2, h=5, w=4, w2=2
      [[0, 0], [2, 5], [4, 5], [8, 0]],  // x1=2, h=5, w=2, w2=4
      [[0, 0], [2, 6], [4, 6], [6, 0]],  // x1=2, h=6, w=2, w2=2
      [[0, 0], [2, 6], [5, 6], [7, 0]],  // x1=2, h=6, w=3, w2=2
      [[0, 0], [2, 6], [6, 6], [8, 0]],  // x1=2, h=6, w=4, w2=2
      [[0, 0], [2, 6], [4, 6], [8, 0]],  // x1=2, h=6, w=2, w2=4
      [[0, 0], [4, 3], [6, 3], [8, 0]],  // x1=4, h=3, w=2, w2=2
      [[0, 0], [4, 3], [7, 3], [9, 0]],  // x1=4, h=3, w=3, w2=2
      [[0, 0], [4, 3], [8, 3], [10, 0]], // x1=4, h=3, w=4, w2=2
      [[0, 0], [4, 3], [6, 3], [10, 0]], // x1=4, h=3, w=2, w2=4
      [[0, 0], [4, 4], [6, 4], [8, 0]],  // x1=4, h=4, w=2, w2=2
      [[0, 0], [4, 4], [7, 4], [9, 0]],  // x1=4, h=4, w=3, w2=2
      [[0, 0], [4, 4], [8, 4], [10, 0]], // x1=4, h=4, w=4, w2=2
      [[0, 0], [4, 4], [6, 4], [10, 0]], // x1=4, h=4, w=2, w2=4
      [[0, 0], [4, 5], [6, 5], [8, 0]],  // x1=4, h=5, w=2, w2=2
      [[0, 0], [4, 5], [7, 5], [9, 0]],  // x1=4, h=5, w=3, w2=2
      [[0, 0], [4, 5], [8, 5], [10, 0]], // x1=4, h=5, w=4, w2=2
      [[0, 0], [4, 5], [6, 5], [10, 0]], // x1=4, h=5, w=2, w2=4
      [[0, 0], [4, 6], [6, 6], [8, 0]],  // x1=4, h=6, w=2, w2=2
      [[0, 0], [4, 6], [7, 6], [9, 0]],  // x1=4, h=6, w=3, w2=2
      [[0, 0], [4, 6], [8, 6], [10, 0]], // x1=4, h=6, w=4, w2=2
      [[0, 0], [4, 6], [6, 6], [10, 0]], // x1=4, h=6, w=2, w2=4
      // Stufe 3 "flaeche" Muster 2: [[0, 1], [x1, 1+h], [x1+w, 1+h2]]
      // x1 in [3,5], h in [3,6], w in [3,5], h2 in [1, h-1]
      [[0, 1], [3, 4], [6, 2]],  // x1=3, h=3, w=3, h2=1
      [[0, 1], [3, 4], [7, 2]],  // x1=3, h=3, w=4, h2=1
      [[0, 1], [3, 4], [8, 2]],  // x1=3, h=3, w=5, h2=1
      [[0, 1], [3, 5], [6, 2]],  // x1=3, h=4, w=3, h2=1
      [[0, 1], [3, 5], [6, 3]],  // x1=3, h=4, w=3, h2=2
      [[0, 1], [3, 5], [7, 2]],  // x1=3, h=4, w=4, h2=1
      [[0, 1], [3, 5], [7, 3]],  // x1=3, h=4, w=4, h2=2
      [[0, 1], [3, 5], [8, 2]],  // x1=3, h=4, w=5, h2=1
      [[0, 1], [3, 5], [8, 3]],  // x1=3, h=4, w=5, h2=2
      [[0, 1], [3, 6], [6, 2]],  // x1=3, h=5, w=3, h2=1
      [[0, 1], [3, 6], [6, 3]],  // x1=3, h=5, w=3, h2=2
      [[0, 1], [3, 6], [6, 4]],  // x1=3, h=5, w=3, h2=3
      [[0, 1], [3, 6], [7, 2]],  // x1=3, h=5, w=4, h2=1
      [[0, 1], [3, 6], [7, 3]],  // x1=3, h=5, w=4, h2=2
      [[0, 1], [3, 6], [7, 4]],  // x1=3, h=5, w=4, h2=3
      [[0, 1], [3, 6], [8, 2]],  // x1=3, h=5, w=5, h2=1
      [[0, 1], [3, 6], [8, 3]],  // x1=3, h=5, w=5, h2=2
      [[0, 1], [3, 6], [8, 4]],  // x1=3, h=5, w=5, h2=3
      [[0, 1], [3, 7], [6, 2]],  // x1=3, h=6, w=3, h2=1
      [[0, 1], [3, 7], [6, 3]],  // x1=3, h=6, w=3, h2=2
      [[0, 1], [3, 7], [6, 4]],  // x1=3, h=6, w=3, h2=3
      [[0, 1], [3, 7], [6, 5]],  // x1=3, h=6, w=3, h2=4
      [[0, 1], [3, 7], [7, 2]],  // x1=3, h=6, w=4, h2=1
      [[0, 1], [3, 7], [7, 3]],  // x1=3, h=6, w=4, h2=2
      [[0, 1], [3, 7], [7, 4]],  // x1=3, h=6, w=4, h2=3
      [[0, 1], [3, 7], [7, 5]],  // x1=3, h=6, w=4, h2=4
      [[0, 1], [3, 7], [8, 2]],  // x1=3, h=6, w=5, h2=1
      [[0, 1], [3, 7], [8, 3]],  // x1=3, h=6, w=5, h2=2
      [[0, 1], [3, 7], [8, 4]],  // x1=3, h=6, w=5, h2=3
      [[0, 1], [3, 7], [8, 5]],  // x1=3, h=6, w=5, h2=4
      [[0, 1], [4, 4], [7, 2]],  // x1=4, h=3, w=3, h2=1
      [[0, 1], [4, 4], [8, 2]],  // x1=4, h=3, w=4, h2=1
      [[0, 1], [4, 4], [9, 2]],  // x1=4, h=3, w=5, h2=1
      [[0, 1], [4, 5], [7, 2]],  // x1=4, h=4, w=3, h2=1
      [[0, 1], [4, 5], [7, 3]],  // x1=4, h=4, w=3, h2=2
      [[0, 1], [4, 5], [8, 2]],  // x1=4, h=4, w=4, h2=1
      [[0, 1], [4, 5], [8, 3]],  // x1=4, h=4, w=4, h2=2
      [[0, 1], [4, 5], [9, 2]],  // x1=4, h=4, w=5, h2=1
      [[0, 1], [4, 5], [9, 3]],  // x1=4, h=4, w=5, h2=2
      [[0, 1], [4, 6], [7, 2]],  // x1=4, h=5, w=3, h2=1
      [[0, 1], [4, 6], [7, 3]],  // x1=4, h=5, w=3, h2=2
      [[0, 1], [4, 6], [7, 4]],  // x1=4, h=5, w=3, h2=3
      [[0, 1], [4, 6], [8, 2]],  // x1=4, h=5, w=4, h2=1
      [[0, 1], [4, 6], [8, 3]],  // x1=4, h=5, w=4, h2=2
      [[0, 1], [4, 6], [8, 4]],  // x1=4, h=5, w=4, h2=3
      [[0, 1], [4, 6], [9, 2]],  // x1=4, h=5, w=5, h2=1
      [[0, 1], [4, 6], [9, 3]],  // x1=4, h=5, w=5, h2=2
      [[0, 1], [4, 6], [9, 4]],  // x1=4, h=5, w=5, h2=3
      [[0, 1], [4, 7], [7, 2]],  // x1=4, h=6, w=3, h2=1
      [[0, 1], [4, 7], [7, 3]],  // x1=4, h=6, w=3, h2=2
      [[0, 1], [4, 7], [7, 4]],  // x1=4, h=6, w=3, h2=3
      [[0, 1], [4, 7], [7, 5]],  // x1=4, h=6, w=3, h2=4
      [[0, 1], [4, 7], [8, 2]],  // x1=4, h=6, w=4, h2=1
      [[0, 1], [4, 7], [8, 3]],  // x1=4, h=6, w=4, h2=2
      [[0, 1], [4, 7], [8, 4]],  // x1=4, h=6, w=4, h2=3
      [[0, 1], [4, 7], [8, 5]],  // x1=4, h=6, w=4, h2=4
      [[0, 1], [4, 7], [9, 2]],  // x1=4, h=6, w=5, h2=1
      [[0, 1], [4, 7], [9, 3]],  // x1=4, h=6, w=5, h2=2
      [[0, 1], [4, 7], [9, 4]],  // x1=4, h=6, w=5, h2=3
      [[0, 1], [4, 7], [9, 5]],  // x1=4, h=6, w=5, h2=4
      [[0, 1], [5, 4], [8, 2]],  // x1=5, h=3, w=3, h2=1
      [[0, 1], [5, 4], [9, 2]],  // x1=5, h=3, w=4, h2=1
      [[0, 1], [5, 4], [10, 2]], // x1=5, h=3, w=5, h2=1
      [[0, 1], [5, 5], [8, 2]],  // x1=5, h=4, w=3, h2=1
      [[0, 1], [5, 5], [8, 3]],  // x1=5, h=4, w=3, h2=2
      [[0, 1], [5, 5], [9, 2]],  // x1=5, h=4, w=4, h2=1
      [[0, 1], [5, 5], [9, 3]],  // x1=5, h=4, w=4, h2=2
      [[0, 1], [5, 5], [10, 2]], // x1=5, h=4, w=5, h2=1
      [[0, 1], [5, 5], [10, 3]], // x1=5, h=4, w=5, h2=2
      [[0, 1], [5, 6], [8, 2]],  // x1=5, h=5, w=3, h2=1
      [[0, 1], [5, 6], [8, 3]],  // x1=5, h=5, w=3, h2=2
      [[0, 1], [5, 6], [8, 4]],  // x1=5, h=5, w=3, h2=3
      [[0, 1], [5, 6], [9, 2]],  // x1=5, h=5, w=4, h2=1
      [[0, 1], [5, 6], [9, 3]],  // x1=5, h=5, w=4, h2=2
      [[0, 1], [5, 6], [9, 4]],  // x1=5, h=5, w=4, h2=3
      [[0, 1], [5, 6], [10, 2]], // x1=5, h=5, w=5, h2=1
      [[0, 1], [5, 6], [10, 3]], // x1=5, h=5, w=5, h2=2
      [[0, 1], [5, 6], [10, 4]], // x1=5, h=5, w=5, h2=3
      [[0, 1], [5, 7], [8, 2]],  // x1=5, h=6, w=3, h2=1
      [[0, 1], [5, 7], [8, 3]],  // x1=5, h=6, w=3, h2=2
      [[0, 1], [5, 7], [8, 4]],  // x1=5, h=6, w=3, h2=3
      [[0, 1], [5, 7], [8, 5]],  // x1=5, h=6, w=3, h2=4
      [[0, 1], [5, 7], [9, 2]],  // x1=5, h=6, w=4, h2=1
      [[0, 1], [5, 7], [9, 3]],  // x1=5, h=6, w=4, h2=2
      [[0, 1], [5, 7], [9, 4]],  // x1=5, h=6, w=4, h2=3
      [[0, 1], [5, 7], [9, 5]],  // x1=5, h=6, w=4, h2=4
      [[0, 1], [5, 7], [10, 2]], // x1=5, h=6, w=5, h2=1
      [[0, 1], [5, 7], [10, 3]], // x1=5, h=6, w=5, h2=2
      [[0, 1], [5, 7], [10, 4]], // x1=5, h=6, w=5, h2=3
      [[0, 1], [5, 7], [10, 5]], // x1=5, h=6, w=5, h2=4
    ],
    deutung: {
      frage: "Was bedeutet die Fläche unter der Geraden?",
      richtig: "Die Fläche ist die Spannenergie.",
      falsch: [
        { text: "Die Fläche ist die Kraft der Feder.", grund: "Die Kraft steht auf der senkrechten Achse. Die Fläche ist Kraft mal Weg." },
        { text: "Die Fläche ist der Weg der Feder.", grund: "Der Weg steht auf der waagerechten Achse. Die Fläche ist Kraft mal Weg." },
      ],
    },
  }, rng));
}

/** erhaltung-grenzen Stufe 1: Darf man Reibung und Luftwiderstand vernachlässigen? Je Szene genau eine passende Antwort. */
type GrenzArt = "ideal" | "luft" | "reibung";
const GRENZ_OPT: Record<GrenzArt, string> = {
  ideal: "Beides ist hier vernachlässigbar.",
  luft: "Der Luftwiderstand ist zu groß.",
  reibung: "Die Reibung am Boden ist zu groß.",
};
const GRENZ_SZENEN: { text: string; art: GrenzArt; frage: string }[] = [
  { text: "Ein Stein fällt aus 2 m Höhe auf den Boden.", art: "ideal", frage: "Bremst die Luft einen kleinen, schweren Stein auf 2 m merklich?" },
  { text: "Eine Stahlkugel fällt im Labor 1 m tief.", art: "ideal", frage: "Bremst die Luft eine schwere Kugel auf so kurzer Strecke merklich?" },
  { text: "Ein Gleiter fährt auf einer Luftkissenbahn.", art: "ideal", frage: "Wozu bläst die Luftkissenbahn Luft unter den Gleiter?" },
  { text: "Eine schwere Pendelkugel schwingt ein einziges Mal hin und her.", art: "ideal", frage: "Kommt die Kugel nach einer Schwingung fast wieder gleich hoch?" },
  { text: "Eine Glasmurmel rollt ein kurzes Stück auf einer glatten Bahn hinab.", art: "ideal", frage: "Wird eine Murmel auf einer kurzen, glatten Bahn merklich gebremst?" },
  { text: "Ein Apfel fällt vom Baum ins Gras.", art: "ideal", frage: "Bremst die Luft einen Apfel auf wenigen Metern merklich?" },
  { text: "Eine Vogelfeder schwebt zu Boden.", art: "luft", frage: "Fällt eine Feder so schnell wie ein Stein? Was bremst sie?" },
  { text: "Ein Fallschirmspringer schwebt mit offenem Schirm zur Erde.", art: "luft", frage: "Wozu hat der Fallschirm eine so große Fläche?" },
  { text: "Ein Blatt Papier segelt vom Tisch zu Boden.", art: "luft", frage: "Fällt ein flaches Blatt so schnell wie eine Kugel? Was bremst es?" },
  { text: "Ein Federball fliegt über das Netz.", art: "luft", frage: "Warum wird ein Federball im Flug so schnell langsamer?" },
  { text: "Ein Radfahrer rollt mit 40 km/h einen langen Berg hinab.", art: "luft", frage: "Was spürt der Radfahrer bei 40 km/h im Gesicht?" },
  { text: "Ein aufgeblasener Luftballon fällt von der Decke.", art: "luft", frage: "Fällt ein leichter, großer Ballon so schnell wie ein Stein?" },
  { text: "Eine Holzkiste wird über einen Teppich geschoben und rutscht aus.", art: "reibung", frage: "Wie weit rutscht eine Kiste auf einem Teppich, nachdem du loslässt?" },
  { text: "Ein Schlitten rutscht über eine Stelle mit Sand.", art: "reibung", frage: "Was passiert mit einem Schlitten auf Sand? Was bremst ihn dort?" },
  { text: "Ein Spielzeugauto rollt über einen dicken Teppich.", art: "reibung", frage: "Wie weit rollt ein Spielzeugauto auf einem dicken Teppich?" },
  { text: "Ein Holzklotz rutscht eine raue Holzrampe hinab.", art: "reibung", frage: "Was passiert zwischen einem Holzklotz und einer rauen Rampe?" },
  { text: "Ein Auto bremst mit blockierenden Reifen auf der Straße.", art: "reibung", frage: "Was bremst das Auto: die Luft oder die Reifen auf der Straße?" },
  { text: "Ein Fahrrad mit schleifender Bremse rollt einen kleinen Hügel hinab.", art: "reibung", frage: "Was macht eine schleifende Bremse mit der Bewegungsenergie?" },
];
/** Anfang der Rückmeldung je gewählter falscher Option */
const GRENZ_VOR: Record<GrenzArt, string> = { ideal: "", luft: "Mit der Luft hat das hier wenig zu tun. ", reibung: "Am Boden reibt hier kaum etwas. " };
const GRENZ_ERKL: Record<GrenzArt, string> = {
  ideal: "Hier geht nur sehr wenig Energie an die Umgebung. Man darf Reibung und Luftwiderstand vernachlässigen.",
  luft: "Hier geht viel Energie durch den Luftwiderstand an die Umgebung. Man darf ihn nicht vernachlässigen.",
  reibung: "Hier geht viel Energie durch die Reibung am Boden an die Umgebung. Man darf sie nicht vernachlässigen.",
};
function grenzenS1(rng: Rng): Gen {
  const zwei = sample(rng, GRENZ_SZENEN, 2);
  return {
    intro: [{ t: "text", parts: ["Darf man in der Energiebilanz Reibung und Luftwiderstand vernachlässigen?"] }],
    steps: zwei.map((sz) => schritt(sz.text, [wahl(rng, GRENZ_OPT[sz.art], (Object.keys(GRENZ_OPT) as GrenzArt[]).filter((a) => a !== sz.art).map((a) => WG(GRENZ_OPT[a], `${GRENZ_VOR[a]}${sz.frage}`)))],
      "Geht hier viel oder wenig Energie an die Umgebung? Wodurch?", GRENZ_ERKL[sz.art])),
    context: `grenzen 1 ${zwei.map((s) => s.text.slice(0, 20)).join("|")}`,
  };
}

/** Szenen für Stufe 2 und 3: Start aus der Ruhe in der Höhe h (g = 10 N/kg), gemessene Geschwindigkeit unten */
const GRENZ_BAHN = [
  { wer: "Ein Schlitten", der: "der Schlitten", wo: "eine Rodelbahn", m: [20, 25, 30, 40], h: [5, 7.2, 12.8, 20] },
  { wer: "Ein Skateboarder", der: "der Skateboarder", wo: "eine Rampe", m: [40, 50, 60], h: [1.8, 3.2, 5] },
  { wer: "Ein Fahrrad mit Fahrerin", der: "das Fahrrad mit Fahrerin", wo: "einen Hügel", m: [70, 80, 90], h: [5, 7.2, 12.8] },
  { wer: "Ein Achterbahnwagen", der: "der Wagen", wo: "die erste Abfahrt", m: [400, 500, 600], h: [20, 28.8, 45] },
  { wer: "Ein Wagen", der: "der Wagen", wo: "eine lange Fahrbahn im Labor", m: [0.5, 1, 2], h: [0.8, 1.25, 1.8] },
] as const;
const vIdeal = (h: number) => Math.sqrt(2 * 10 * h);

function grenzenS2(rng: Rng): Gen {
  const b = pick(rng, GRENZ_BAHN);
  const h = pick(rng, b.h as readonly number[]);
  const vi = rund(vIdeal(h), 3);
  const f = pick(rng, [0.98, 0.97, 0.96, 0.85, 0.8, 0.75, 0.7]);
  const vr = Math.round(vi * f * 10) / 10;
  const klein = vr >= 0.95 * vi;
  return {
    intro: [{ t: "text", parts: [`${b.wer} fährt aus der Ruhe ${b.wo} hinab, ${deutsch(h)} m Höhenunterschied. Unten misst man ${deutsch(vr)} m/s. Rechne mit $g = 10\\,\\mathsf{\\frac{N}{kg}}$.`] }],
    steps: [
      schritt("Wie groß wäre die Geschwindigkeit unten ohne Reibung und Luftwiderstand?", [zahlFeld(vi, "m/s", { label: "$v_{ideal} =$", relTolerance: 0.02, fehler: [{ wert: rund(2 * 10 * h, 3), frage: "Das ist $v^{2}$. Was fehlt noch?" }, { wert: rund(10 * h, 3), frage: "Setze die Höhenenergie oben gleich der Bewegungsenergie unten. Wo bleibt der Faktor ½?" }] })],
        "Die Höhenenergie oben wird ohne Reibung ganz zu Bewegungsenergie. Was folgt aus $m \\cdot g \\cdot h = \\frac{1}{2} \\cdot m \\cdot v^{2}$ für $v$?",
        `$v = \\sqrt{2 \\cdot g \\cdot h} = \\sqrt{2 \\cdot 10\\,\\mathsf{\\frac{N}{kg}} \\cdot ${deutsch(h).replace(",", "{,}")}\\,\\mathsf{m}} \\approx ${deutsch(vi).replace(",", "{,}")}\\,\\mathsf{\\frac{m}{s}}$`),
      schritt(`Gemessen sind ${deutsch(vr)} m/s. Darf man hier Reibung und Luftwiderstand vernachlässigen?`, [wahl(rng,
        klein ? "Ja, die Geschwindigkeit ist fast die ideale." : "Nein, sie ist deutlich kleiner als die ideale.", [
          klein ? WG("Nein, sie ist deutlich kleiner als die ideale.", `Vergleiche ${deutsch(vr)} m/s mit deinem idealen Wert. Ist das ein großer Unterschied?`) : WG("Ja, die Geschwindigkeit ist fast die ideale.", `Vergleiche ${deutsch(vr)} m/s mit deinem idealen Wert. Ist das wirklich fast gleich?`),
          WG("Nein, es kam sogar Energie dazu.", "Ist die gemessene Geschwindigkeit größer als die ideale? Woher käme Energie?"),
        ])],
        "Wie groß ist der Unterschied zwischen gemessener und idealer Geschwindigkeit?",
        klein ? `${deutsch(vr)} m/s sind fast ${deutsch(vi)} m/s. Es geht nur wenig Energie an die Umgebung, die Näherung passt.` : `${deutsch(vr)} m/s sind deutlich weniger als ${deutsch(vi)} m/s. Ein merklicher Teil der Energie ging durch Reibung und Luftwiderstand an die Umgebung.`),
    ],
    context: `grenzen 2 ${b.wer} ${h} ${vr}`,
  };
}

function grenzenS3(rng: Rng): Gen {
  const b = pick(rng, GRENZ_BAHN);
  const m = pick(rng, b.m as readonly number[]);
  const h = pick(rng, b.h as readonly number[]);
  const vr = Math.round(vIdeal(h) * pick(rng, [0.9, 0.85, 0.8, 0.75]) * 10) / 10;
  const EH = Math.round(m * 10 * h), EB = Math.round(0.5 * m * vr * vr);
  const anteil = rund(((EH - EB) / EH) * 100, 1);
  const einheitJ = (x: number) => `${deutsch(x)} J`;
  return {
    intro: [{ t: "text", parts: [`${b.wer} (${deutsch(m)} kg) fährt aus der Ruhe ${b.wo} hinab, ${deutsch(h)} m Höhenunterschied. Unten misst man ${deutsch(vr)} m/s. Rechne mit $g = 10\\,\\mathsf{\\frac{N}{kg}}$.`] }],
    steps: [
      schritt(`Wie viel Höhenenergie hat ${b.der} oben gegenüber unten?`, [zahlFeld(EH, "J", { label: "$E_{H} =$", relTolerance: 0.01, fehler: [{ wert: rund(m * h, 4), frage: "Der Ortsfaktor fehlt. Mit welchem Wert musst du noch malnehmen?" }] })],
        "Welche Größen brauchst du für die Höhenenergie?", `E_H = ${deutsch(m)} kg · 10 N/kg · ${deutsch(h)} m = ${einheitJ(EH)}`),
      schritt(`Wie viel Bewegungsenergie hat ${b.der} unten?`, [zahlFeld(EB, "J", { label: "$E_{B} =$", relTolerance: 0.01, fehler: [{ wert: rund(m * vr * vr, 4), frage: "Der Faktor ½ fehlt." }, { wert: rund(0.5 * m * vr, 4), frage: "Die Geschwindigkeit steht im Quadrat." }] })],
        "Welche Größen brauchst du für die Bewegungsenergie, und wie steht $v$ darin?", `E_B = ½ · ${deutsch(m)} kg · (${deutsch(vr)} m/s)² ≈ ${einheitJ(EB)}`),
      schritt("Wie viel Prozent der Höhenenergie gingen an die Umgebung?", [zahlFeld(anteil, "%", { label: "Anteil =", relTolerance: 0.03, fehler: [{ wert: rund(100 - anteil, 3), frage: "Das ist der Anteil, der zu Bewegungsenergie wurde. Gefragt ist der Rest." }] })],
        "Welcher Teil der Höhenenergie ist unten nicht als Bewegungsenergie da?", `An die Umgebung:\n${deutsch(EH)} J − ${deutsch(EB)} J = ${deutsch(EH - EB)} J\nAnteil:\n${deutsch(EH - EB)} J : ${deutsch(EH)} J ≈ ${deutsch(anteil)} %`),
    ],
    context: `grenzen 3 ${b.wer} ${m} ${h} ${vr}`,
  };
}

function erhaltungGrenzen(level: Level, rng: Rng): Gen {
  return level === 1 ? grenzenS1(rng) : level === 2 ? grenzenS2(rng) : grenzenS3(rng);
}

/** erhaltung-bremsen Stufe 1: Faktor der Bewegungsenergie und des Bremswegs bei gleicher Bremskraft (Ablenker k, 1/k, 1) */
const FAKTOR_WORT: Record<string, string> = { "4": "viermal so", "9": "neunmal so", "16": "16-mal so", "2": "doppelt so", "3": "dreimal so", "0.25": "ein Viertel so", "0.5": "halb so", "0.111": "ein Neuntel so", "0.333": "ein Drittel so", "1": "genauso" };
const fw = (k: number) => FAKTOR_WORT[String(rund(k, 3))]!;
const BREMS_FZ = ["Ein Auto", "Ein Motorrad", "Ein Bus", "Ein Lkw", "Ein Roller", "Ein Radfahrer"];
const BREMS_V: [number, number][] = [[30, 60], [50, 100], [20, 40], [40, 80], [25, 50], [20, 60], [30, 90], [60, 30], [80, 40], [100, 50], [90, 30], [60, 20]];
function bremsenS1(rng: Rng): Gen {
  const wer = pick(rng, BREMS_FZ);
  const [v1, v2] = pick(rng, BREMS_V.filter(([a, b2]) => !(wer === "Ein Radfahrer" || wer === "Ein Roller") || Math.max(a, b2) <= 40));
  const k = v2 / v1, k2 = k * k;
  const opt = (x: number, _n: "groß") => (x === 1 ? "Sie bleibt gleich groß." : `Sie wird ${fw(x)} groß.`);
  const optB = (x: number) => (x === 1 ? "Er bleibt gleich lang." : `Er wird ${fw(x)} lang.`);
  const schneller = k > 1;
  return {
    intro: [{ t: "text", parts: [`${wer} fährt einmal mit ${v1} km/h und einmal mit ${v2} km/h. Die Bremskraft ist beide Male gleich.`] }],
    steps: [
      schritt(`Wie ändert sich die Bewegungsenergie bei ${v2} km/h gegenüber ${v1} km/h?`, [wahl(rng, opt(k2, "groß"), [
        WG(opt(k, "groß"), "Du hast nur mit dem Faktor der Geschwindigkeit gerechnet. Wie steht $v$ in der Formel für die Bewegungsenergie?"),
        WG(opt(1 / k, "groß"), schneller ? "Bei höherer Geschwindigkeit steckt mehr Energie im Fahrzeug. Kann sie dann kleiner werden?" : "Bei kleinerer Geschwindigkeit steckt weniger Energie im Fahrzeug. Kann sie dann größer werden?"),
        WG(opt(1, "groß"), "Die Geschwindigkeit ändert sich. Kann die Bewegungsenergie dann gleich bleiben?"),
      ])], "Wie steht die Geschwindigkeit in der Formel für die Bewegungsenergie?", `$E_{B} = \\frac{1}{2} m v^{2}$. Die Geschwindigkeit wird ${fw(k)} groß, die Bewegungsenergie ${fw(k2)} groß.`),
      schritt("Wie ändert sich der Bremsweg?", [wahl(rng, optB(k2), [
        WG(optB(k), "Die Bremse muss die ganze Bewegungsenergie umsetzen. Mit welchem Faktor hat sich die Energie geändert?"),
        WG(optB(1 / k2), schneller ? "Mehr Bewegungsenergie bei gleicher Bremskraft: Braucht das Fahrzeug dann einen kürzeren Weg?" : "Weniger Bewegungsenergie bei gleicher Bremskraft: Braucht das Fahrzeug dann einen längeren Weg?"),
        WG(optB(1), "Die Bremskraft bleibt gleich, die Energie nicht. Kann der Bremsweg dann gleich bleiben?"),
      ])], "Die Bremskraft bleibt gleich. Wie hängt der Bremsweg dann von der Bewegungsenergie ab?", `Bei gleicher Bremskraft ist der Bremsweg proportional zur Bewegungsenergie. Er wird also auch ${fw(k2)} lang.`),
    ],
    context: `bremsen 1 ${wer} ${v1} ${v2}`,
  };
}

const BREMSEN_SICHERHEIT: Frage[] = [
  { frage: "Warum gilt vor Schulen oft Tempo 30 statt 50?", richtig: "Der Bremsweg ist etwa ein Drittel so lang.", falsch: [WG("Der Bremsweg ist etwa halb so lang.", "Wie geht die Geschwindigkeit in die Bewegungsenergie ein? Mit welchem Faktor ändert sich der Bremsweg dann?"), WG("Der Bremsweg bleibt gleich lang.", "Ein langsameres Auto hat weniger Bewegungsenergie. Was folgt für den Bremsweg?")], hint: "Die Bremse muss die Bewegungsenergie umsetzen. Wie hängt sie von v ab?", erklaerung: "Der Bremsweg wächst mit v². (30 : 50)² = 0,36, also etwa ein Drittel." },
  { frage: "Faustregel: Abstand in Metern gleich halbe Tachoanzeige. Warum muss der Abstand mit dem Tempo wachsen?", richtig: "Reaktionsweg und Bremsweg werden länger.", falsch: [WG("Schnelle Autos werden schwerer.", "Die Masse ändert sich nicht mit dem Tempo. Was ändert sich?"), WG("Die Bremsen wirken bei Tempo stärker.", "Stärkere Bremsen würden den Abstand verkleinern. Was wird bei höherem Tempo länger?")], hint: "Was legt das Auto zurück, bis der Fahrer reagiert, und was danach?", erklaerung: "In der Reaktionszeit fährt ein schnelleres Auto weiter, und der Bremsweg wächst sogar mit v². Deshalb braucht man mehr Abstand." },
  { frage: "Jonas sagt: „Bei 100 statt 50 km/h brauche ich doppelt so viel Bremsweg.“ Emma sagt: „Viermal so viel.“ Wer hat recht?", richtig: "Emma.", falsch: [WG("Jonas.", "Wie hängt die Bewegungsenergie von v ab? Was folgt für den Bremsweg?"), WG("Keiner von beiden.", "Die Geschwindigkeit verdoppelt sich. Wie oft so groß wird dann die Bewegungsenergie?")], hint: "Mit welchem Faktor ändert sich die Geschwindigkeit, und wie geht er in die Bewegungsenergie ein?", erklaerung: "Der Bremsweg wächst mit v². Doppelte Geschwindigkeit heißt vierfacher Bremsweg." },
  { frage: "Warum soll man bei nasser Straße langsamer fahren?", richtig: "Die Bremskraft ist kleiner.", falsch: [WG("Nässe macht das Auto schwerer.", "Die Masse ändert sich kaum. Was ändert sich zwischen Reifen und Straße?"), WG("Bei Nässe ist der Bremsweg kürzer.", "Haften die Reifen auf nasser Straße besser oder schlechter?")], hint: "Wie gut haften die Reifen auf nasser Straße?", erklaerung: "Auf nasser Straße ist die Reibung und damit die Bremskraft kleiner. Dieselbe Bewegungsenergie braucht einen längeren Bremsweg." },
  { frage: "Ein Lkw ist voll beladen und doppelt so schwer wie leer. Die Bremskraft bleibt gleich. Was gilt für den Bremsweg?", richtig: "Er wird doppelt so lang.", falsch: [WG("Er wird viermal so lang.", "Wird die Masse in der Bewegungsenergie quadriert? Welcher Faktor gilt?"), WG("Er bleibt gleich lang.", "Doppelte Masse heißt doppelte Bewegungsenergie. Was folgt bei gleicher Bremskraft?")], hint: "Wie hängt die Bewegungsenergie von der Masse ab?", erklaerung: "Doppelte Masse heißt doppelte Bewegungsenergie. Bei gleicher Bremskraft wird der Bremsweg doppelt so lang." },
  { frage: "Ein Auto fährt in der Stadt 60 statt 50 km/h. Was gilt für den Bremsweg?", richtig: "Er wird fast 1,5-mal so lang.", falsch: [WG("Er wird nur 1,2-mal so lang.", "1,2 ist das Verhältnis der Geschwindigkeiten. Wie geht v in den Bremsweg ein?"), WG("Er ändert sich kaum.", "Die Geschwindigkeit steigt um ein Fünftel. Wie stark wächst dann die Bewegungsenergie?")], hint: "Mit welchem Faktor ändert sich die Geschwindigkeit, und wie geht er in den Bremsweg ein?", erklaerung: "(60 : 50)² = 1,44. Schon 10 km/h mehr machen den Bremsweg fast 1,5-mal so lang." },
  { frage: "Bei 30 km/h ist der Bremsweg eines Autos 4 m. Wie lang ist er bei 50 km/h etwa?", richtig: "Etwa 11 m.", falsch: [WG("Etwa 7 m.", "Das wäre 4 m · 50 : 30. Wie geht v in den Bremsweg ein?"), WG("Etwa 4 m.", "Bleibt der Bremsweg bei höherem Tempo gleich?")], hint: "Mit welchem Faktor ändert sich die Geschwindigkeit, und wie geht er in den Bremsweg ein?", erklaerung: "(50 : 30)² ≈ 2,8. 4 m · 2,8 ≈ 11 m." },
  { frage: "Warum sind die Bremsen nach einer Vollbremsung aus 100 km/h viel heißer als aus 50 km/h?", richtig: "Sie haben viermal so viel Energie umgesetzt.", falsch: [WG("Sie haben doppelt so viel Energie umgesetzt.", "Wie hängt die Bewegungsenergie von v ab?"), WG("Schnelles Fahren heizt sie schon vorher auf.", "Vor dem Bremsen sind die Bremsen kaum warm. Woher kommt die Wärme?")], hint: "Welche Formel beschreibt die Bewegungsenergie, und wie steht v darin?", erklaerung: "Bei doppelter Geschwindigkeit ist die Bewegungsenergie viermal so groß. Die Bremsen müssen sie ganz in thermische Energie umsetzen." },
];

function erhaltungBremsen(level: Level, rng: Rng): Gen {
  if (level === 1) return bremsenS1(rng);
  if (level === 2) {
    const m = pick(rng, [600, 800, 1000, 1200, 1500, 1800, 2000]);
    const v = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90]);
    const FB = pick(rng, [3000, 4000, 5000, 6000, 7000, 8000]);
    return rechne({
      kontext: `erhaltung bremsen 2 ${m}-${v}-${FB}`,
      aufgabe: `Ein Fahrzeug mit ${zahl(m)} kg fährt ${zahl(v)} km/h. Die Bremskraft beträgt ${zahl(FB)} N. Wie lang ist der Bremsweg?`,
      gegeben: [G("m", "Masse", m, "kg"), G("v", "Geschwindigkeit", v, "km/h"), G("F", "Bremskraft", FB, "N")],
      gesucht: ["s", "Bremsweg", "m"],
      formel: F9("s = \\frac{m \\cdot v^2}{2 \\cdot F}", "m*v^2/(2*F)", ["s", "m", "v", "F"], [
        vertauscht("s = m \\cdot v^2 \\cdot 2 \\cdot F", "Du hast mit der Bremskraft malgenommen. Wird der Bremsweg bei stärkerer Bremse länger oder kürzer?"),
        vertauscht("s = m \\cdot v / (2 \\cdot F)", "Wie steht die Geschwindigkeit in der Bewegungsenergie?"),
        vertauscht("s = 2 \\cdot F / (m \\cdot v^2)", "Zähler und Nenner sind vertauscht. Wird der Bremsweg bei höherer Geschwindigkeit länger oder kürzer?"),
      ], undefined, "Die Bewegungsenergie wird vollständig von der Bremskraft abgebaut."),
      antwort: "Der Bremsweg beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  return fragen(BREMSEN_SICHERHEIT, rng, 2);
}

// ---------------------------------------------------------------------------
// 1.3 Versuch zur Überprüfung des Energieerhaltungssatzes planen

/** erhaltung-versuch-planen (Katalog 1.3): Stufe 1 Messgrößen und Geräte zuordnen (h, v, m), Stufe 2 Aufbau und Fehlerquellen,
 *  Stufe 3 Messwerte auswerten und Höhenenergie mit Bewegungsenergie vergleichen */
const ERHALTUNG_PLAN_L1: Frage[] = [
  { frage: "Mit welchem Gerät misst man die Starthöhe der Kugel?", richtig: "Mit einem Maßstab.", falsch: [WG("Mit einer Lichtschranke.", "Eine Lichtschranke misst eine Zeit. Womit misst man eine Länge?"), WG("Mit einer Waage.", "Die Waage zeigt die Masse. Womit misst man eine Länge?")], hint: "Die Höhe ist eine Länge. Womit misst man Längen?", erklaerung: "Die Starthöhe ist eine Länge. Man misst sie mit einem Maßstab." },
  { frage: "Womit bestimmt man die Geschwindigkeit der Kugel am Ende der Bahn?", richtig: "Mit einer Lichtschranke.", falsch: [WG("Mit einem Maßstab.", "Ein Maßstab misst nur eine Länge. Was braucht man außerdem für eine Geschwindigkeit?"), WG("Mit einem Thermometer.", "Ein Thermometer misst die Temperatur. Was braucht man für eine Geschwindigkeit?")], hint: "Für eine Geschwindigkeit braucht man einen Weg und eine Zeit.", erklaerung: "Die Lichtschranke misst, wie lange die Kugel den Strahl unterbricht. Daraus ergibt sich die Geschwindigkeit." },
  { frage: "Die Masse der Kugel soll bestimmt werden. Welches Gerät nimmt man?", richtig: "Mit einer Waage.", falsch: [WG("Mit einer Stoppuhr.", "Die Stoppuhr misst eine Zeit. Welches Gerät zeigt die Masse?"), WG("Mit einem Maßstab.", "Ein Maßstab misst eine Länge. Welches Gerät zeigt die Masse?")], hint: "Welches Gerät zeigt Gramm oder Kilogramm an?", erklaerung: "Die Masse bestimmt man mit einer Waage." },
  { frage: "Welche Größen braucht man für die Höhenenergie der Kugel am Start?", richtig: "Masse und Starthöhe.", falsch: [WG("Masse und Geschwindigkeit.", "Das braucht man für die Bewegungsenergie. Wovon hängt die Höhenenergie ab?"), WG("Nur die Geschwindigkeit.", "Am Start ruht die Kugel. Wovon hängt ihre Energie dort ab?")], hint: "Wie berechnet man die Höhenenergie?", erklaerung: "Die Höhenenergie ist m · g · h. Man braucht die Masse und die Starthöhe." },
  { frage: "Welche Größen braucht man für die Bewegungsenergie der Kugel am Ende?", richtig: "Masse und Geschwindigkeit.", falsch: [WG("Masse und Starthöhe.", "Das braucht man für die Höhenenergie. Wovon hängt die Bewegungsenergie ab?"), WG("Nur die Starthöhe.", "Am Ende ist die Kugel unten und schnell. Wovon hängt ihre Energie dort ab?")], hint: "Wie berechnet man die Bewegungsenergie?", erklaerung: "Die Bewegungsenergie ist ½ · m · v². Man braucht die Masse und die Geschwindigkeit." },
  { frage: "Die Lichtschranke misst, wie lange die Kugel den Strahl unterbricht. Was braucht man noch für die Geschwindigkeit?", richtig: "Den Durchmesser der Kugel.", falsch: [WG("Die Masse der Kugel.", "Geschwindigkeit ist Weg durch Zeit. Welchen Weg legt die Kugel im Strahl zurück?"), WG("Die Starthöhe.", "Geschwindigkeit ist Weg durch Zeit. Welchen Weg legt die Kugel im Strahl zurück?")], hint: "Welchen Weg legt die Kugel zurück, während sie den Strahl unterbricht?", erklaerung: "Während der Unterbrechung legt die Kugel ihren Durchmesser zurück. v = Durchmesser : Zeit." },
  { frage: "Was misst man, um die Energieerhaltung auf einer Kugelbahn zu prüfen?", richtig: "Starthöhe und Endgeschwindigkeit.", falsch: [WG("Nur die Zeit für die ganze Bahn.", "Aus der Gesamtzeit lassen sich die Energien nicht direkt berechnen. Welche Größen braucht man?"), WG("Die Temperatur der Kugel.", "Die Erwärmung ist winzig. Welche Größen braucht man für die beiden Energien?")], hint: "Welche Energie hat die Kugel am Start, welche am Ende?", erklaerung: "Aus der Starthöhe folgt die Höhenenergie, aus der Endgeschwindigkeit die Bewegungsenergie. Diese vergleicht man." },
  { frage: "Muss man die Masse kennen, wenn man nur prüfen will, ob Höhenenergie und Bewegungsenergie gleich sind?", richtig: "Nein, sie kürzt sich heraus.", falsch: [WG("Ja, sonst geht es nicht.", "Steht m in beiden Energien? Was geschieht beim Gleichsetzen?"), WG("Nein, die Masse ist immer 1 kg.", "Die Kugel kann jede Masse haben. Warum braucht man sie trotzdem nicht?")], hint: "Setze m · g · h = ½ · m · v². Was geschieht mit m?", erklaerung: "Die Masse steht auf beiden Seiten und kürzt sich heraus. Für den Vergleich reicht g · h = ½ · v²." },
];
const ERHALTUNG_PLAN_L2: Frage[] = [
  { frage: "Wo muss die Lichtschranke stehen, um die Endgeschwindigkeit zu messen?", richtig: "Am unteren Ende der Bahn.", falsch: [WG("Am Start der Bahn.", "Am Start ruht die Kugel. Wo ist sie am schnellsten?"), WG("In der Mitte der Bahn.", "Dort ist die Kugel erst einen Teil der Höhe hinabgerollt. Wo ist sie am schnellsten?")], hint: "Wo ist die Kugel am schnellsten?", erklaerung: "Die Lichtschranke steht am unteren Ende. Dort hat die Kugel die ganze Höhe hinter sich." },
  { frage: "Von welcher Stelle aus misst man die Starthöhe?", richtig: "Von der Höhe der Lichtschranke aus.", falsch: [WG("Vom Fußboden aus.", "Die Kugel rollt nur bis zur Lichtschranke hinab. Wie viel Höhe gibt sie bis dorthin ab?"), WG("Vom höchsten Punkt des Raums aus.", "Die Kugel startet nicht dort. Welcher Höhenunterschied zählt bis zur Messung?")], hint: "Bis wohin rollt die Kugel, bevor gemessen wird?", erklaerung: "Es zählt der Höhenunterschied zwischen Start und Lichtschranke." },
  { frage: "Warum kommt meist etwas weniger Bewegungsenergie heraus, als Höhenenergie hineingesteckt wurde?", richtig: "Reibung gibt Energie an die Umgebung ab.", falsch: [WG("Die Lichtschranke bremst die Kugel.", "Der Lichtstrahl berührt die Kugel nicht. Was bremst sie wirklich?"), WG("Die Kugel wird beim Rollen leichter.", "Die Masse bleibt gleich. Was bremst die Kugel?")], hint: "Was bremst die Kugel auf der Bahn?", erklaerung: "Rollreibung und Luft geben einen Teil der Energie als thermische Energie an die Umgebung ab." },
  { frage: "Wie hält man die Reibung im Versuch klein?", richtig: "Mit glatter Bahn und harter Kugel.", falsch: [WG("Mit einer Kugel aus Schaumstoff.", "Schaumstoff verformt sich und wird stark von der Luft gebremst. Ist das reibungsarm?"), WG("Mit Sand auf der Bahn.", "Sand macht die Bahn rau. Ist das reibungsarm?")], hint: "Was bremst eine rollende Kugel am wenigsten?", erklaerung: "Eine glatte Bahn und eine harte, schwere Kugel halten Reibung und Luftwiderstand klein." },
  { frage: "Warum misst man bei jeder Starthöhe mehrmals?", richtig: "Um zufällige Abweichungen auszugleichen.", falsch: [WG("Damit die Kugel schneller wird.", "Wiederholen ändert die Physik nicht. Wozu dient ein Mittelwert?"), WG("Weil die erste Messung immer falsch ist.", "Jede Messung kann etwas abweichen. Wozu dient ein Mittelwert?")], hint: "Wozu bildet man einen Mittelwert?", erklaerung: "Einzelne Messungen streuen etwas. Der Mittelwert mehrerer Messungen ist zuverlässiger." },
  { frage: "Die Kugel wird beim Start leicht angeschubst. Welche Folge hat das?", richtig: "Die Bewegungsenergie wird zu groß.", falsch: [WG("Die Bewegungsenergie wird zu klein.", "Ein Schubs gibt zusätzlich Energie. In welche Richtung verfälscht das?"), WG("Es hat keine Folge.", "Ein Schubs gibt zusätzlich Energie. Ist das egal?")], hint: "Bekommt die Kugel durch den Schubs zusätzlich Energie?", erklaerung: "Der Schubs gibt der Kugel zusätzliche Bewegungsenergie. Sie wird am Ende zu groß gemessen." },
  { frage: "Warum nimmt man lieber eine Stahlkugel als einen Tischtennisball?", richtig: "Die Luft bremst sie weniger.", falsch: [WG("Ohne Luft fallen schwere Kugeln schneller.", "Ohne Luft wären beide gleich schnell. Was bremst den leichten Ball besonders?"), WG("Der Ball ist zu klein für die Lichtschranke.", "Ein Tischtennisball unterbricht den Strahl genauso. Was bremst ihn besonders?")], hint: "Was bremst einen leichten Ball besonders stark?", erklaerung: "Der leichte Ball wird von der Luft stark gebremst. Bei der schweren Stahlkugel fällt das kaum ins Gewicht." },
  { frage: "Man misst die Starthöhe vom Tisch aus, die Lichtschranke steht aber 5 cm über dem Tisch. Was folgt?", richtig: "Die Höhenenergie wird zu groß berechnet.", falsch: [WG("Die Höhenenergie wird zu klein berechnet.", "Die gemessene Höhe ist größer als der Weg nach unten bis zur Lichtschranke. Zu groß oder zu klein?"), WG("Das spielt keine Rolle.", "Die Kugel rollt nur bis zur Lichtschranke. Stimmt die Höhe vom Tisch dann?")], hint: "Ist die gemessene Höhe größer oder kleiner als der Höhenunterschied bis zur Lichtschranke?", erklaerung: "Die gemessene Höhe ist 5 cm zu groß. Damit wird auch die Höhenenergie zu groß berechnet." },
];

/** Stufe 3: ein Messwert auswerten; v aus √(2gh) mit etwas Reibung, damit E_Bew knapp unter E_Höhe liegt */
function versuchAuswerten(rng: Rng): Gen {
  const m = pick(rng, [0.2, 0.25, 0.4, 0.5]);
  const h = pick(rng, [0.2, 0.3, 0.4, 0.5, 0.6]);
  const f = pick(rng, [0.92, 0.94, 0.96]);
  const v = Number((Math.sqrt(2 * 9.81 * h) * f).toFixed(2));
  const eH = Number((m * 9.81 * h).toPrecision(3));
  const eB = Number((0.5 * m * v * v).toPrecision(3));
  return {
    intro: [{ t: "text", parts: [`Ein Wagen mit ${zahl(m)} kg rollt aus ${zahl(h * 100)} cm Höhe eine Bahn hinab. Die Lichtschranke unten misst ${zahl(v)} m/s. Rechne mit g = 9,81 N/kg.`] }],
    steps: [
      schritt("Wie groß ist die Höhenenergie am Start?", [zahlFeld(eH, "J", { label: "$E_{H} =$", relTolerance: 0.02, fehler: [{ wert: m * 9.81 * h * 100, frage: "Du hast die Höhe in cm eingesetzt. Wie viele Meter sind das?" }] })], "Rechne m · g · h mit der Höhe in Metern.", `E = ${zahl(m)} kg · 9,81 N/kg · ${zahl(h)} m = ${zahl(eH)} J`),
      schritt("Wie groß ist die Bewegungsenergie an der Lichtschranke?", [zahlFeld(eB, "J", { label: "$E_{B} =$", relTolerance: 0.02, fehler: [{ wert: m * v * v, frage: "Hast du den Faktor ½ berücksichtigt?" }, { wert: 0.5 * m * v, frage: "Hast du die Geschwindigkeit quadriert?" }] })], "Rechne ½ · m · v².", `E = ½ · ${zahl(m)} kg · (${zahl(v)} m/s)² = ${zahl(eB)} J`),
      schritt("Was zeigt der Vergleich der beiden Energien?", [wahl(rng, "Ein kleiner Teil floss in die Umgebung.", [
        WG("Die Energie ist nicht erhalten.", "Energie bleibt immer erhalten. Wohin könnte der Unterschied geflossen sein?"),
        WG("Die Messung ist völlig falsch.", "Der Unterschied ist klein. Gibt es eine physikalische Erklärung dafür?"),
      ])], "Die Bewegungsenergie ist etwas kleiner. Was bremst den Wagen?", `Die Bewegungsenergie (${zahl(eB)} J) ist etwas kleiner als die Höhenenergie (${zahl(eH)} J). Der Unterschied wurde durch Reibung an die Umgebung abgegeben.`),
    ],
    context: `versuch 3 ${m} ${h} ${f}`,
  };
}

function erhaltungVersuchPlanen(level: Level, rng: Rng): Gen {
  if (level === 1) return fragen(ERHALTUNG_PLAN_L1, rng, 2);
  if (level === 2) return fragen(ERHALTUNG_PLAN_L2, rng, 2);
  return versuchAuswerten(rng);
}

// ---------------------------------------------------------------------------
// 1.4 Die Methode der Bilanzierung

/** bilanz-system-abgrenzen (Katalog 1.4): Stufe 1 System und Umgebung in einer Szene trennen, Stufe 2 Energieflüsse über die Grenze benennen,
 *  Stufe 3 abgeschlossenes oder offenes System begründen */
const BILANZ_SZENEN: { text: string; system: string; karten: KorbKarte[] }[] = [
  { text: "Ein Wagen rollt eine Rampe hinab.", system: "der Wagen mit seiner Ladung", karten: [
    { text: "der Wagen", korb: 0 }, { text: "die Räder des Wagens", korb: 0 }, { text: "die Ladung im Wagen", korb: 0 },
    { text: "die Rampe", korb: 1 }, { text: "die Luft", korb: 1 }, { text: "der Tisch unter der Rampe", korb: 1 } ] },
  { text: "Ein Kind springt auf einem Trampolin.", system: "das Kind und das Trampolin", karten: [
    { text: "das Kind", korb: 0 }, { text: "das Sprungtuch", korb: 0 }, { text: "die Federn am Rand", korb: 0 },
    { text: "die Luft", korb: 1 }, { text: "der Rasen", korb: 1 }, { text: "die Zuschauer", korb: 1 } ] },
  { text: "Ein Wasserkocher erhitzt Wasser.", system: "der Wasserkocher mit dem Wasser", karten: [
    { text: "das Wasser", korb: 0 }, { text: "die Heizspirale", korb: 0 }, { text: "der Behälter", korb: 0 },
    { text: "die Küchenluft", korb: 1 }, { text: "die Steckdose", korb: 1 }, { text: "die Arbeitsplatte", korb: 1 } ] },
  { text: "Ein Fadenpendel schwingt an einem Stativ.", system: "die Kugel und der Faden", karten: [
    { text: "die Pendelkugel", korb: 0 }, { text: "der Faden", korb: 0 },
    { text: "die Luft", korb: 1 }, { text: "das Stativ", korb: 1 }, { text: "der Tisch", korb: 1 }, { text: "die Schülerin, die zuschaut", korb: 1 } ] },
  { text: "Ein Radfahrer bremst vor einer Ampel.", system: "der Radfahrer mit seinem Fahrrad", karten: [
    { text: "der Radfahrer", korb: 0 }, { text: "die Bremsscheiben", korb: 0 }, { text: "die Reifen", korb: 0 },
    { text: "die Straße", korb: 1 }, { text: "die Luft", korb: 1 }, { text: "die Ampel", korb: 1 } ] },
];

const BILANZ_GRENZE_L2: Frage[] = [
  { frage: "System: ein Wagen auf einer Rampe. Er rollt hinab. Welche Energie fließt über die Systemgrenze?", richtig: "Thermische Energie an Rampe und Luft.", falsch: [WG("Gar keine, alles bleibt im System.", "Der Wagen reibt an Rampe und Luft. Was wird dabei warm?"), WG("Höhenenergie des Wagens an die Rampe.", "Die Höhenenergie gehört zum Wagen und wird in ihm umgewandelt. Was fließt durch Reibung hinaus?")], hint: "Was wird beim Rollen durch Reibung warm, das nicht zum System gehört?", erklaerung: "Durch Reibung fließt thermische Energie an Rampe und Luft. Sie verlässt das System." },
  { frage: "System: ein Aufzug mit Kabine und Motor. Er fährt nach oben. Welche Energie fließt in das System hinein?", richtig: "Elektrische Energie aus dem Netz.", falsch: [WG("Höhenenergie aus der Luft im Schacht.", "Die Luft gibt keine Höhenenergie ab. Woher bekommt der Motor seine Energie?"), WG("Gar keine, alles bleibt im System.", "Die Kabine gewinnt Höhenenergie. Woher kommt sie?")], hint: "Woher bekommt der Motor seine Energie?", erklaerung: "Elektrische Energie fließt aus dem Netz hinein. Im System wird sie zu Höhenenergie und etwas thermischer Energie." },
  { frage: "System: eine Tasse Suppe in der Mikrowelle. Welche Energie fließt in das System hinein?", richtig: "Strahlungsenergie aus der Mikrowelle.", falsch: [WG("Elektrische Energie aus der Steckdose.", "Die Steckdose ist mit dem Gerät verbunden, nicht mit der Suppe. Was trifft auf die Suppe?"), WG("Thermische Energie aus der Küchenluft.", "Die Küchenluft ist kühler als die heiße Suppe. Was erwärmt die Suppe?")], hint: "Was trifft in der Mikrowelle auf die Suppe?", erklaerung: "Die Mikrowelle sendet Strahlung aus. Diese Strahlungsenergie fließt in die Suppe und erwärmt sie." },
  { frage: "System: ein Ball, der aufspringt und jedes Mal weniger hoch kommt. Was fließt bei jedem Aufprall über die Systemgrenze?", richtig: "Thermische Energie und Schallenergie.", falsch: [WG("Höhenenergie des Balls an den Boden.", "Die Höhenenergie gehört zum Ball. Was hörst und was spürst du beim Aufprall?"), WG("Spannenergie des Balls an die Luft.", "Die Spannenergie steckt kurz im verformten Ball. Was verlässt ihn beim Aufprall?")], hint: "Was hörst du beim Aufprall, und was wird warm?", erklaerung: "Bei jedem Aufprall fließen thermische Energie und Schallenergie in die Umgebung. Der Ball hat danach weniger Energie." },
  { frage: "System: ein Solarmodul an einer Gartenpumpe. Welche Energie fließt in das Modul hinein?", richtig: "Strahlungsenergie der Sonne.", falsch: [WG("Elektrische Energie aus der Pumpe.", "Die Pumpe bekommt Energie vom Modul, nicht umgekehrt. Was trifft auf das Modul?"), WG("Bewegungsenergie des Wassers.", "Das Wasser fließt durch die Pumpe, nicht durch das Modul. Was trifft auf das Modul?")], hint: "Was trifft auf das Solarmodul?", erklaerung: "Die Strahlungsenergie der Sonne fließt in das Modul. Hinaus fließen elektrische Energie und thermische Energie." },
  { frage: "System: eine Drohne, die gleichmäßig steigt. Was nimmt im System ab?", richtig: "Die chemische Energie im Akku.", falsch: [WG("Die Höhenenergie der Drohne.", "Die Drohne steigt. Nimmt ihre Höhenenergie dann ab?"), WG("Die Bewegungsenergie der Drohne.", "Sie steigt gleichmäßig. Ändert sich ihre Geschwindigkeit?")], hint: "Woher nimmt die Drohne die Energie für den Aufstieg?", erklaerung: "Die chemische Energie im Akku nimmt ab. Die Höhenenergie nimmt zu, und thermische Energie fließt in die Luft." },
  { frage: "System: ein Kühlschrank mit seinem Innenraum. Welche Energie fließt hinaus?", richtig: "Thermische Energie an die Küchenluft.", falsch: [WG("Kälte aus dem Gerät in die Lebensmittel.", "Kälte ist keine Energieform. Was gibt der Kühlschrank hinten an die Küche ab?"), WG("Gar keine, alles bleibt im System.", "Die Rückseite des Kühlschranks ist warm. Was fließt dort hinaus?")], hint: "Warum ist die Rückseite des Kühlschranks warm?", erklaerung: "Elektrische Energie fließt hinein, thermische Energie fließt hinten an die Küchenluft hinaus." },
  { frage: "System: ein Bungee-Springer mit Seil, der langsam ausschwingt. Wohin fließt die Energie, die ihm fehlt?", richtig: "Als thermische Energie in Luft und Umgebung.", falsch: [WG("Sie bleibt als Spannenergie im Seil gespeichert.", "Am Ende hängt der Springer ruhig. Steckt dann noch viel Spannenergie im Schwingen?"), WG("Sie verschwindet nach und nach beim Schwingen.", "Energie bleibt erhalten. Wohin fließt sie über die Systemgrenze?")], hint: "Was bremst den Springer beim Schwingen?", erklaerung: "Luftwiderstand und Reibung im Seil geben Energie als thermische Energie an die Umgebung ab." },
];

const BILANZ_SYSTEM_L3: Frage[] = [
  { frage: "Wann nennt man ein System abgeschlossen?", richtig: "Wenn keine Energie die Grenze passiert.", falsch: [WG("Wenn es einen festen Deckel hat.", "Auch durch einen Deckel kann Energie fließen. Worauf kommt es an?"), WG("Wenn sich darin gar nichts mehr bewegt.", "Auch in einem abgeschlossenen System kann sich etwas bewegen. Worauf kommt es an der Grenze an?")], hint: "Was darf bei einem abgeschlossenen System über die Grenze fließen?", erklaerung: "Ein abgeschlossenes System tauscht keine Energie mit der Umgebung aus. Seine Gesamtenergie bleibt gleich." },
  { frage: "Ein Topf Wasser wird auf dem Herd erhitzt. Ist das System „Topf mit Wasser“ abgeschlossen oder offen?", richtig: "Offen, denn Energie fließt hinein.", falsch: [WG("Abgeschlossen, denn das Wasser bleibt im Topf.", "Es kommt auf die Energie an. Fließt Energie von der Herdplatte in den Topf?"), WG("Abgeschlossen, wenn ein Deckel drauf ist.", "Auch mit Deckel heizt die Platte den Topf. Fließt dann Energie über die Grenze?")], hint: "Fließt Energie von der Herdplatte in den Topf?", erklaerung: "Die Herdplatte führt dem Topf Energie zu. Das System ist offen." },
  { frage: "Für welches System kann man die Gesamtenergie als gleichbleibend ansehen?", richtig: "Ein gut gedämmter, verschlossener Behälter.", falsch: [WG("Ein Topf auf der heißen Herdplatte.", "Die Herdplatte führt Energie zu. Bleibt die Energie im Topf dann gleich?"), WG("Ein Auto, das an der Tankstelle tankt und fährt.", "Das Auto bekommt Kraftstoff und gibt Wärme ab. Bleibt seine Energie gleich?")], hint: "Bei welchem System fließt kaum Energie hinein oder hinaus?", erklaerung: "Durch einen gut gedämmten, verschlossenen Behälter fließt kaum Energie. Er ist näherungsweise abgeschlossen." },
  { frage: "Ein Pendel schwingt in Luft und wird langsamer. Warum ist „Pendel allein“ kein abgeschlossenes System?", richtig: "Es gibt Energie an die Luft ab.", falsch: [WG("Weil es sich hin und her bewegt.", "Auch in einem abgeschlossenen System darf sich etwas bewegen. Was fließt über die Grenze?"), WG("Weil es oben fest an einem Stativ hängt.", "Das Aufhängen allein macht es nicht offen. Was fließt über die Grenze?")], hint: "Warum wird das Pendel langsamer?", erklaerung: "Das Pendel gibt durch Reibung Energie an die Luft ab. Energie fließt über die Grenze, das System ist offen." },
  { frage: "Warum nimmt man beim fallenden Ball oft Ball und Luft zusammen als System?", richtig: "Dann bleibt fast alle Energie im System.", falsch: [WG("Weil die Luft schwerer ist als der Ball.", "Es geht nicht um die Masse. Wohin fließt die Energie, die die Luftreibung abgibt?"), WG("Weil der Ball sonst keine Energie hat.", "Der Ball hat auch allein Energie. Warum hilft es, die Luft dazuzunehmen?")], hint: "Wohin fließt die Energie durch Luftreibung?", erklaerung: "Die thermische Energie aus der Luftreibung bleibt dann im System. So lässt sich eine einfache Bilanz aufstellen." },
  { frage: "Ein Handy wird geladen. Ist das System „Handy“ offen oder abgeschlossen?", richtig: "Offen, denn elektrische Energie fließt hinein.", falsch: [WG("Abgeschlossen, denn das Gehäuse ist zu.", "Es kommt auf die Energie an. Fließt Energie über das Kabel hinein?"), WG("Abgeschlossen, solange es ausgeschaltet ist.", "Auch ausgeschaltet lädt es. Fließt dabei Energie hinein?")], hint: "Fließt beim Laden Energie über das Kabel?", erklaerung: "Beim Laden fließt elektrische Energie über das Kabel in das Handy. Das System ist offen." },
  { frage: "Was gilt für die Energie in einem abgeschlossenen System?", richtig: "Die Summe bleibt gleich.", falsch: [WG("Jede Energieform bleibt gleich.", "Im System kann sich eine Form in eine andere umwandeln. Was bleibt trotzdem gleich?"), WG("Sie nimmt mit der Zeit ab.", "Es fließt keine Energie hinaus. Kann die Summe dann abnehmen?")], hint: "Fließt Energie hinein oder hinaus? Was folgt dann für die Summe?", erklaerung: "Energieformen können sich umwandeln, aber die Summe aller Energien bleibt gleich." },
  { frage: "Ein Auto fährt mit gleichbleibendem Tempo. Warum braucht es trotzdem ständig Kraftstoff?", richtig: "Es gibt ständig Energie an die Umgebung ab.", falsch: [WG("Die Bewegungsenergie nimmt ständig zu.", "Das Tempo bleibt gleich. Nimmt die Bewegungsenergie dann zu?"), WG("Der Kraftstoff macht das Auto schwerer.", "Es geht um Energie. Was gibt das Auto ständig an Luft und Straße ab?")], hint: "Was gibt das Auto beim Fahren ständig an Luft und Straße ab?", erklaerung: "Das Auto ist ein offenes System. Es gibt ständig thermische Energie an die Umgebung ab, der Kraftstoff gleicht das aus." },
];

function bilanzSystemAbgrenzen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const sz = pick(rng, BILANZ_SZENEN);
    const k = koerbe(rng, ["System", "Umgebung"], sz.karten, 5);
    return {
      intro: [{ t: "text", parts: [`${sz.text} Für die Energiebilanz ist das System ${sz.system}.`] }],
      steps: [schritt("Ordne zu: Was gehört zum System, was zur Umgebung?", [k], "Gehört der Gegenstand zu dem, was als System festgelegt ist?", `Zum System gehört ${sz.system}. Alles andere ist Umgebung.`)],
      context: `bilanz-system 1 ${sz.text} ${k.left.join("|")}`,
    };
  }
  return fragen(level === 2 ? BILANZ_GRENZE_L2 : BILANZ_SYSTEM_L3, rng, 2);
}

function bilanzAufstellen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const m = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 4, 5]);
    const h = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30]);
    const dinge = ["Ein Körper", "Ein Stein", "Ein Ball", "Ein Rucksack", "Ein Sandsack", "Ein Turnbeutel", "Eine Kiste"];
    const ding = pick(rng, dinge);
    return rechne({
      kontext: `bilanz 1 ${ding} ${m}kg ${h}m`,
      aufgabe: `${ding} mit ${zahl(m)} kg fällt aus ${zahl(h)} m Höhe herab. $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Die Höhenenergie wird ohne Reibung vollständig zu Bewegungsenergie umgewandelt. Wie groß ist die Bewegungsenergie am Boden?`,
      gegeben: [G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg"), G("h", "Höhe", h, "m")],
      gesucht: ["E", "Bewegungsenergie", "J"],
      formel: F9("E = m \\cdot g \\cdot h", "m*g*h", ["E", "m", "g", "h"], [
        vertauscht("E = m \\cdot g / h", "Die Höhe steht im Zähler."),
        vertauscht("E = m / (g \\cdot h)", "Die Höhe steht im Zähler."),
      ], undefined, "Die Höhenenergie wird vollständig zur Bewegungsenergie."),
      antwort: "Die Bewegungsenergie beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const E = pick(rng, [80, 100, 150, 200, 250, 300, 400, 500, 600]);
    const nutz = between(rng, 10, Math.max(10, E - 10));
    return rechne({
      kontext: `bilanz 2 ${E} ${nutz}`,
      aufgabe: `Eine Feder überträgt ${zahl(E)} J. Davon werden ${zahl(nutz)} J als Höhenenergie genutzt. Wie viel Energie wird als thermische Energie an die Umgebung abgegeben?`,
      gegeben: [G("E", "Gesamtenergie", E, "J"), G("E_nutz", "Nutzenergie", nutz, "J")],
      gesucht: ["E_ab", "thermische Energie", "J"],
      formel: F9("E = E_{nutz} + E_{ab}", "E - E_nutz", ["E", "E_nutz", "E_ab"], [
        vertauscht("E_{ab} = E + E_{nutz}", "Die abgegebene Energie ist die Differenz."),
        vertauscht("E_{ab} = E_{nutz} - E", "Die Gesamtenergie ist größer."),
      ], "E - E_nutz", "Was geschieht mit der Energie, die nicht genutzt wird?"),
      antwort: "Die abgegebene Energie beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const E = pick(rng, [150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 1000]);
  const faktor = pick(rng, [0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.7, 0.75]);
  const E_B = Math.round(E * faktor);
  const kontexte = [
    "Ein Achterbahnwagen rollt aus einer Anhöhe ins Tal",
    "Ein Schlitten saust eine verschneite Piste hinab",
    "Ein Skateboarder rollt eine Rampe hinunter",
    "Eine Kugel rollt auf einer geneigten Bahn",
    "Ein Turmspringer taucht ins Becken ein",
    "Ein Modellflugzeug gleitet zu Boden",
  ];
  const szenario = pick(rng, kontexte);
  return rechne({
    kontext: `bilanz 3 ${szenario.slice(0, 15)} ${E}-${E_B}`,
    aufgabe: `${szenario}. Das System besitzt anfangs ${zahl(E)} J Höhenenergie. Am Ende sind noch ${zahl(E_B)} J Bewegungsenergie vorhanden. Wie viel mechanische Energie wurde als thermische Energie an die Umgebung abgegeben?`,
    gegeben: [G("E_H", "Höhenenergie", E, "J"), G("E_B", "Bewegungsenergie", E_B, "J")],
    gesucht: ["E_ab", "thermische Energie", "J"],
    formel: F9("E_H = E_B + E_{ab}", "E_H - E_B", ["E_H", "E_B", "E_ab"], [
      vertauscht("E_{ab} = E_H + E_B", "Die abgegebene Energie ist die Differenz."),
      vertauscht("E_{ab} = E_B - E_H", "Die Höhenenergie ist größer."),
    ], "E_H - E_B", "Wohin geht die Höhenenergie, die nicht zu Bewegungsenergie wird?"),
    antwort: "Die abgegebene Energie beträgt {wert}.",
    zusammen: true,
  }, level, rng);
}

// ---------------------------------------------------------------------------
// 1.5 Energie und Temperatur: innere Energie

/** innere-energie-temperatur (Katalog 1.5): Stufe 1 je-desto, Stufe 2 Beispiele vergleichen, Stufe 3 Alltagsaussagen korrigieren */
const INNERE_TEMP: Record<Level, Frage[]> = {
  1: [
    { frage: "Zwei Kochtöpfe mit Wasser haben dieselbe Temperatur. Topf A enthält mehr Wasser. Welcher Satz stimmt?", richtig: "A hat mehr innere Energie.", falsch: [WG("B hat mehr innere Energie.", "In A ist mehr Wasser bei derselben Temperatur. Wovon hängt die innere Energie außer der Temperatur noch ab?"), WG("Beide haben gleich viel innere Energie.", "Die Temperatur ist gleich, die Masse nicht. Spielt die Masse eine Rolle?")], hint: "Hängt die innere Energie nur von der Temperatur ab, oder auch von der Masse?", erklaerung: "Je größer die Masse bei gleicher Temperatur, desto größer die innere Energie." },
    { frage: "Wie hängt die innere Energie eines Körpers von seiner Temperatur ab?", richtig: "Je höher, desto mehr innere Energie.", falsch: [WG("Je höher, desto weniger innere Energie.", "Beim Erwärmen führt man dem Körper Energie zu. Wird seine innere Energie dann kleiner?"), WG("Sie hängt nicht von der Temperatur ab.", "Beim Erwärmen bewegen sich die Teilchen schneller. Ändert sich dann die innere Energie?")], hint: "Was führt man einem Körper beim Erwärmen zu?", erklaerung: "Je höher die Temperatur, desto schneller bewegen sich die Teilchen und desto größer ist die innere Energie." },
    { frage: "Wie hängt die innere Energie bei gleicher Temperatur von der Masse ab?", richtig: "Je größer die Masse, desto mehr.", falsch: [WG("Je größer die Masse, desto weniger.", "Mehr Masse heißt mehr Teilchen, die sich bewegen. Was folgt für die innere Energie?"), WG("Die Masse spielt keine Rolle.", "Mehr Masse heißt mehr Teilchen, die sich bewegen. Spielt das wirklich keine Rolle?")], hint: "Mehr Masse heißt mehr Teilchen. Was folgt daraus?", erklaerung: "Bei gleicher Temperatur hat der Körper mit mehr Masse mehr Teilchen in Bewegung und damit mehr innere Energie." },
    { frage: "Ein Eisenwürfel wird von 20 °C auf 80 °C erwärmt. Was gilt für seine innere Energie?", richtig: "Sie nimmt zu.", falsch: [WG("Sie nimmt ab.", "Dem Würfel wird Energie zugeführt. Kann seine innere Energie dann abnehmen?"), WG("Sie bleibt gleich.", "Die Temperatur steigt. Was bedeutet das für die Teilchenbewegung?")], hint: "Wird dem Würfel Energie zugeführt oder entzogen?", erklaerung: "Die Temperatur steigt, die Teilchen bewegen sich schneller: Die innere Energie nimmt zu." },
    { frage: "Welcher Körper hat die größere innere Energie: 1 kg Wasser bei 20 °C oder 1 kg Wasser bei 60 °C?", richtig: "Das Wasser bei 60 °C.", falsch: [WG("Das Wasser bei 20 °C.", "Gleiche Masse, gleicher Stoff. Wo bewegen sich die Teilchen schneller?"), WG("Beide gleich viel.", "Die Masse ist gleich, die Temperatur nicht. Spielt die Temperatur eine Rolle?")], hint: "Gleiche Masse, gleicher Stoff: Worauf kommt es dann an?", erklaerung: "Bei gleicher Masse und gleichem Stoff hat das wärmere Wasser die größere innere Energie." },
    { frage: "Ein Becher Kakao kühlt auf dem Tisch ab. Was gilt für seine innere Energie?", richtig: "Sie nimmt ab.", falsch: [WG("Sie nimmt zu.", "Der Kakao gibt Energie an die Umgebung ab. Kann seine innere Energie dann zunehmen?"), WG("Sie bleibt gleich.", "Die Temperatur sinkt. Was bedeutet das für die Teilchenbewegung?")], hint: "Gibt der Kakao Energie an die Umgebung ab oder nimmt er welche auf?", erklaerung: "Der Kakao gibt Energie an die Luft ab. Seine Temperatur und seine innere Energie nehmen ab." },
    { frage: "Welche Größen bestimmen die innere Energie eines Körpers?", richtig: "Temperatur, Masse und Stoff.", falsch: [WG("Nur die Temperatur.", "Eine Badewanne und eine Tasse bei gleicher Temperatur haben verschieden viel innere Energie. Woran liegt das?"), WG("Nur die Masse.", "Ein Topf kaltes und ein Topf heißes Wasser haben verschieden viel innere Energie. Woran liegt das?")], hint: "Vergleiche eine Tasse und eine Badewanne mit gleich warmem Wasser.", erklaerung: "Die innere Energie hängt von der Temperatur, der Masse und dem Stoff ab." },
    { frage: "Zwei gleich schwere Körper aus verschiedenen Stoffen haben dieselbe Temperatur. Haben sie gleich viel innere Energie?", richtig: "Nicht unbedingt, der Stoff zählt auch.", falsch: [WG("Ja, immer genau gleich viel.", "Masse und Temperatur sind gleich. Spielt der Stoff eine Rolle?"), WG("Nein, der leichtere hat mehr.", "Die beiden sind gleich schwer. Worin unterscheiden sie sich?")], hint: "Masse und Temperatur sind gleich. Worin unterscheiden sich die Körper noch?", erklaerung: "Die innere Energie hängt auch vom Stoff ab. Gleiche Masse und Temperatur heißt nicht gleiche innere Energie." },
  ],
  2: [
    { frage: "Eine Tasse Tee hat 80 °C, eine Badewanne 40 °C. Welche hat mehr innere Energie?", richtig: "Die Badewanne.", falsch: [WG("Die Tasse Tee.", "Der Tee ist heißer, aber wie viel Wasser ist darin im Vergleich zur Badewanne?"), WG("Beide gleich viel.", "Temperatur und Masse sind sehr verschieden. Was überwiegt?")], hint: "Vergleiche die Massen: Wie viel Wasser ist in der Tasse, wie viel in der Wanne?", erklaerung: "Die Badewanne enthält viel mehr Wasser. Trotz niedrigerer Temperatur hat sie viel mehr innere Energie." },
    { frage: "Ein glühender Funke einer Wunderkerze (über 1000 °C) und ein warmes Bad (38 °C): Was hat mehr innere Energie?", richtig: "Das warme Bad.", falsch: [WG("Der glühende Funke.", "Der Funke ist sehr heiß, aber winzig. Wie viel Masse hat er im Vergleich zum Badewasser?"), WG("Beide gleich viel.", "Temperatur und Masse sind sehr verschieden. Was überwiegt?")], hint: "Wie viel Masse hat ein Funke, wie viel das Badewasser?", erklaerung: "Der Funke ist heiß, hat aber fast keine Masse. Das Badewasser hat viel mehr innere Energie." },
    { frage: "Ein See und ein Glas Wasser haben beide 20 °C. Was gilt?", richtig: "Der See hat mehr innere Energie.", falsch: [WG("Beide haben gleich viel innere Energie.", "Die Temperatur ist gleich. Ist auch die Masse gleich?"), WG("Das Glas hat mehr innere Energie.", "Die Temperatur ist gleich. Wo ist mehr Wasser?")], hint: "Gleiche Temperatur: Worauf kommt es dann an?", erklaerung: "Bei gleicher Temperatur hat der See wegen seiner riesigen Masse viel mehr innere Energie." },
    { frage: "Ein großer und ein kleiner Eisenwürfel haben beide 100 °C. Was gilt?", richtig: "Der große hat mehr innere Energie.", falsch: [WG("Beide haben gleich viel, weil sie gleich heiß sind.", "Gleich heiß heißt gleiche Temperatur. Ist dann auch die innere Energie gleich?"), WG("Der kleine hat mehr innere Energie.", "Beide sind gleich heiß. Welcher hat mehr Teilchen?")], hint: "Gleiche Temperatur, gleicher Stoff: Was unterscheidet die Würfel?", erklaerung: "Gleicher Stoff, gleiche Temperatur: Der größere Würfel hat mehr Masse und damit mehr innere Energie." },
    { frage: "1 kg Wasser bei 50 °C und 2 kg Wasser bei 50 °C werden verglichen. Was gilt?", richtig: "2 kg haben doppelt so viel innere Energie.", falsch: [WG("Beide haben gleich viel.", "Die Temperatur ist gleich, die Masse nicht. Was folgt daraus?"), WG("1 kg hat mehr, weil es schneller warm wird.", "Beide sind schon gleich warm. Welche Menge hat mehr Teilchen in Bewegung?")], hint: "Doppelte Masse bei gleicher Temperatur: Was folgt für die innere Energie?", erklaerung: "Bei gleicher Temperatur und gleichem Stoff hat die doppelte Masse die doppelte innere Energie." },
    { frage: "Ein heißer Nagel (200 °C) fällt in einen Eimer lauwarmes Wasser (30 °C). Was hat vorher mehr innere Energie?", richtig: "Das Wasser im Eimer.", falsch: [WG("Der heiße Nagel.", "Der Nagel ist heißer, aber wie viel Masse hat er im Vergleich zum Eimer Wasser?"), WG("Beide gleich viel.", "Temperatur und Masse sind sehr verschieden. Was überwiegt?")], hint: "Vergleiche die Massen von Nagel und Wasser.", erklaerung: "Der Nagel ist heiß, aber klein. Das viele Wasser hat mehr innere Energie, obwohl es kühler ist." },
    { frage: "Warum kann ein kühler See mehr innere Energie haben als eine heiße Tasse Tee?", richtig: "Er hat viel mehr Masse.", falsch: [WG("Kalte Körper haben immer mehr.", "Bei gleicher Masse hat der wärmere Körper mehr innere Energie. Woran liegt es also hier?"), WG("Tee hat keine innere Energie.", "Jeder Körper hat innere Energie. Woran liegt der Unterschied?")], hint: "Wovon hängt die innere Energie außer der Temperatur ab?", erklaerung: "Die innere Energie hängt auch von der Masse ab. Die riesige Wassermenge im See gleicht die niedrige Temperatur mehr als aus." },
    { frage: "Zwei gleich große Becher mit 70 °C: einer mit Wasser, einer mit Öl. Was gilt für die innere Energie?", richtig: "Sie kann verschieden sein, der Stoff zählt.", falsch: [WG("Sie ist gleich, weil die Temperatur gleich ist.", "Die Temperatur ist gleich. Sind auch Stoff und Masse gleich?"), WG("Öl hat keine innere Energie.", "Jeder Stoff hat innere Energie. Was ist bei beiden verschieden?")], hint: "Was unterscheidet die beiden Becher außer dem Aussehen?", erklaerung: "Bei gleicher Temperatur hängt die innere Energie auch vom Stoff und von der Masse ab." },
  ],
  3: [
    { frage: "Jemand sagt: „Der Tee hat viel Wärme.“ Wie sagt man es fachsprachlich richtig?", richtig: "Der Tee hat viel innere Energie.", falsch: [WG("Der Tee hat viel Temperatur.", "Temperatur hat man nicht viel oder wenig, sie ist hoch oder niedrig. Was hat der Tee viel?"), WG("Der Tee hat viel Kälte.", "Kälte ist keine Größe der Physik. Was steckt im heißen Tee?")], hint: "Wärme ist eine Energieübertragung. Was steckt im Tee selbst?", erklaerung: "Wärme ist die übertragene Energie. Im Tee steckt innere Energie." },
    { frage: "Jemand sagt: „Mach die Tür zu, die Kälte kommt herein.“ Was passiert physikalisch?", richtig: "Energie strömt aus dem warmen Raum nach draußen.", falsch: [WG("Kälte strömt von draußen herein.", "Kälte ist keine Größe, die strömt. In welche Richtung wird Energie übertragen?"), WG("Die Temperatur strömt hinaus.", "Temperatur strömt nicht. Was wird vom Warmen zum Kalten übertragen?")], hint: "Wird Energie vom Warmen zum Kalten übertragen oder umgekehrt?", erklaerung: "Energie wird vom wärmeren Raum zur kälteren Luft draußen übertragen. Der Raum kühlt ab." },
    { frage: "Jemand sagt: „Das Wasser hat 30 Grad Wärme.“ Was ist fachsprachlich richtig?", richtig: "Das Wasser hat die Temperatur 30 °C.", falsch: [WG("Das Wasser hat 30 J Wärme.", "Die Angabe 30 Grad ist eine Temperatur, keine Energie. Wie sagt man das richtig?"), WG("Das Wasser hat 30 °C innere Energie.", "°C ist keine Einheit der Energie. Welche Größe hat die Einheit °C?")], hint: "Welche Größe hat die Einheit °C?", erklaerung: "°C ist die Einheit der Temperatur. Das Wasser hat die Temperatur 30 °C." },
    { frage: "Jemand sagt: „Je heißer etwas ist, desto mehr Energie hat es, egal wie groß es ist.“ Was ist falsch?", richtig: "Die Masse spielt auch eine Rolle.", falsch: [WG("Nichts, das stimmt so.", "Vergleiche einen glühenden Funken mit einer warmen Badewanne. Stimmt der Satz dann?"), WG("Heiße Körper haben weniger Energie.", "Bei gleicher Masse hat der heißere Körper mehr innere Energie. Was fehlt also im Satz?")], hint: "Vergleiche einen glühenden Funken mit einer warmen Badewanne.", erklaerung: "Die innere Energie hängt von der Temperatur und von der Masse ab. Ein kleiner heißer Körper kann weniger haben als ein großer warmer." },
    { frage: "Jemand sagt: „Ein Pullover gibt Wärme ab.“ Was stimmt physikalisch?", richtig: "Er verringert die Energieabgabe des Körpers.", falsch: [WG("Er erzeugt selbst Wärme.", "Ein Pullover hat keine Energiequelle. Was bewirkt er stattdessen?"), WG("Er speichert Kälte für später.", "Kälte ist keine Größe, die man speichert. Was bewirkt der Pullover?")], hint: "Hat ein Pullover eine eigene Energiequelle? Was bewirkt er dann?", erklaerung: "Der Pullover isoliert: Der Körper gibt weniger Energie an die Umgebung ab." },
    { frage: "Jemand sagt: „Die Heizung hat eine Temperatur von 2000 W.“ Was ist falsch?", richtig: "Watt ist keine Einheit der Temperatur.", falsch: [WG("Nichts, das stimmt so.", "Welche Einheit hat die Temperatur? Passt Watt dazu?"), WG("Es müsste 2000 J heißen.", "Joule ist die Einheit der Energie. Welche Einheit hat die Temperatur?")], hint: "Welche Einheit hat die Temperatur?", erklaerung: "Temperaturen gibt man in °C oder K an. 2000 W gibt an, wie viel Energie die Heizung je Sekunde überträgt." },
    { frage: "Jemand sagt: „Im Winter hat ein Haus keine innere Energie mehr.“ Was stimmt?", richtig: "Es hat innere Energie, nur weniger.", falsch: [WG("Das stimmt, kalte Körper haben keine.", "Auch kalte Körper haben Teilchen in Bewegung. Haben sie dann keine innere Energie?"), WG("Es hat im Winter mehr innere Energie.", "Das Haus ist kälter. Was folgt daraus für die Teilchenbewegung?")], hint: "Bewegen sich die Teilchen in einem kalten Körper gar nicht mehr?", erklaerung: "Auch kalte Körper haben innere Energie. Bei niedrigerer Temperatur ist es nur weniger." },
    { frage: "Jemand sagt: „Der Ofen überträgt seine Temperatur auf den Raum.“ Wie heißt es richtig?", richtig: "Der Ofen überträgt Energie auf den Raum.", falsch: [WG("Der Ofen überträgt Kälte an den Raum.", "Kälte ist keine Größe, die übertragen wird. Was gibt der Ofen ab?"), WG("Der Ofen überträgt Masse an den Raum.", "Der Ofen wird nicht leichter. Was gibt er an den Raum ab?")], hint: "Was wird vom heißen Ofen zur kühleren Luft übertragen?", erklaerung: "Übertragen wird Energie. Dadurch steigt die Temperatur der Raumluft." },
  ],
};
function innereEnergieTemperatur(level: Level, rng: Rng): Gen {
  return fragen(INNERE_TEMP[level], rng, 2);
}

/** innere-energie-teilchen (Katalog 1.5): Stufe 1 Teilchenbewegung bei hoher und niedriger Temperatur, Stufe 2 Erwärmen und Verformen als
 *  Energieübertragung deuten (Joule-Versuch), Stufe 3 Erhöhung der inneren Energie durch Arbeit und durch Wärme unterscheiden */
const INNERE_TEILCHEN: Record<Level, Frage[]> = {
  1: [
    { frage: "Ein Metallstück wird erwärmt. Was geschieht mit seinen Teilchen?", richtig: "Sie bewegen sich heftiger.", falsch: [WG("Sie werden beim Erwärmen größer.", "Die Teilchen selbst ändern ihre Größe nicht. Was ändert sich an ihrer Bewegung?"), WG("Sie kommen allmählich zur Ruhe.", "Beim Erwärmen wird Energie zugeführt. Wird die Bewegung dann schwächer?")], hint: "Was ändert sich an der Bewegung der Teilchen, wenn die Temperatur steigt?", erklaerung: "Je höher die Temperatur, desto heftiger bewegen sich die Teilchen." },
    { frage: "Wasser kühlt von 60 °C auf 20 °C ab. Was geschieht mit seinen Teilchen?", richtig: "Sie bewegen sich langsamer.", falsch: [WG("Sie bewegen sich schneller.", "Beim Abkühlen gibt das Wasser Energie ab. Was folgt für die Bewegung?"), WG("Sie werden kleiner.", "Die Teilchen selbst ändern ihre Größe nicht. Was ändert sich an ihrer Bewegung?")], hint: "Was ändert sich an der Bewegung der Teilchen, wenn die Temperatur sinkt?", erklaerung: "Je niedriger die Temperatur, desto langsamer bewegen sich die Teilchen." },
    { frage: "In welchem Glas bewegen sich die Wasserteilchen heftiger: 10 °C oder 70 °C?", richtig: "Im Glas mit 70 °C.", falsch: [WG("Im Glas mit 10 °C.", "Welche Temperatur ist höher? Was bedeutet das für die Teilchenbewegung?"), WG("In beiden gleich.", "Die Temperaturen sind verschieden. Was bedeutet das für die Teilchenbewegung?")], hint: "Wie hängt die Teilchenbewegung mit der Temperatur zusammen?", erklaerung: "Bei höherer Temperatur bewegen sich die Teilchen heftiger." },
    { frage: "Was zeigt die Temperatur eines Körpers im Teilchenmodell an?", richtig: "Wie heftig sich die Teilchen bewegen.", falsch: [WG("Wie viele Teilchen der Körper hat.", "Eine Badewanne und eine Tasse können dieselbe Temperatur haben. Haben sie gleich viele Teilchen?"), WG("Wie groß die einzelnen Teilchen sind.", "Die Teilchen ändern ihre Größe nicht. Was ändert sich beim Erwärmen?")], hint: "Was ändert sich an den Teilchen, wenn man einen Körper erwärmt?", erklaerung: "Die Temperatur ist ein Maß dafür, wie heftig sich die Teilchen bewegen." },
    { frage: "Ein Tropfen Tinte verteilt sich in heißem Wasser schneller als in kaltem. Warum?", richtig: "Die Teilchen bewegen sich dort heftiger.", falsch: [WG("Heißes Wasser hat größere Teilchen.", "Die Teilchen ändern ihre Größe nicht. Was ist im heißen Wasser anders?"), WG("Die Tinte ist im heißen Wasser leichter.", "Die Tinte ist dieselbe. Was ist im heißen Wasser anders?")], hint: "Was ist an den Teilchen im heißen Wasser anders als im kalten?", erklaerung: "Im heißen Wasser bewegen sich die Teilchen heftiger und mischen die Tinte schneller." },
    { frage: "Was gehört im Teilchenmodell zur inneren Energie?", richtig: "Bewegung und Anziehung der Teilchen.", falsch: [WG("Nur die Größe der einzelnen Teilchen.", "Teilchen haben im Modell keine Farbe. Was besitzen sie stattdessen?"), WG("Nur die Masse des ganzen Körpers.", "Die Masse allein ist keine Energie. Was tun die Teilchen?")], hint: "Was tun die Teilchen, und wie wirken sie aufeinander?", erklaerung: "Zur inneren Energie gehören die Bewegung der Teilchen und ihre Anziehung untereinander." },
    { frage: "Ein Stück Butter wird im Kühlschrank kalt. Was geschieht mit seiner inneren Energie?", richtig: "Sie nimmt ab.", falsch: [WG("Sie nimmt zu.", "Die Butter gibt Energie an die kalte Luft ab. Was folgt daraus?"), WG("Sie bleibt gleich.", "Die Temperatur sinkt, die Teilchen werden langsamer. Bleibt die innere Energie dann gleich?")], hint: "Gibt die Butter Energie ab oder nimmt sie welche auf?", erklaerung: "Die Butter gibt Energie ab, ihre Teilchen bewegen sich langsamer: Die innere Energie nimmt ab." },
    { frage: "Warum dehnt sich eine Metallstange beim Erwärmen aus?", richtig: "Die Teilchen schwingen weiter aus.", falsch: [WG("Die einzelnen Teilchen werden größer.", "Die Teilchen selbst ändern ihre Größe nicht. Was ändert sich an ihrer Bewegung?"), WG("Es kommen neue Teilchen in die Stange.", "Beim Erwärmen kommt kein Stoff dazu. Was ändert sich an der Bewegung?")], hint: "Was geschieht mit der Bewegung der Teilchen beim Erwärmen?", erklaerung: "Die Teilchen schwingen heftiger und brauchen mehr Platz. Die Stange wird etwas länger." },
  ],
  2: [
    { frage: "Im Joule-Versuch treibt ein sinkendes Gewicht ein Rührwerk im Wasser an. Das Wasser wird wärmer. Was zeigt das?", richtig: "Arbeit erhöht die innere Energie.", falsch: [WG("Das Gewicht erzeugt Wärme aus dem Nichts.", "Energie entsteht nicht aus dem Nichts. Woher kommt sie?"), WG("Das Wasser wird durch die Luft erwärmt.", "Die Luft ist nicht wärmer als das Wasser. Was treibt das Rührwerk an?")], hint: "Woher kommt die Energie, die das Wasser erwärmt?", erklaerung: "Die Höhenenergie des Gewichts wird über das Rührwerk als Arbeit übertragen und erhöht die innere Energie des Wassers." },
    { frage: "Ein Stück Draht wird schnell hin und her gebogen und wird warm. Was ist geschehen?", richtig: "Arbeit hat die innere Energie erhöht.", falsch: [WG("Wärme ist aus der Luft eingeströmt.", "Die Luft ist kühler als der Draht. Woher kommt die Energie?"), WG("Der Draht hat Kälte abgegeben.", "Kälte ist keine Größe, die abgegeben wird. Was hast du mit dem Draht getan?")], hint: "Was hast du mit dem Draht getan?", erklaerung: "Beim Biegen wird Arbeit am Draht verrichtet. Die innere Energie steigt, der Draht wird warm." },
    { frage: "Eine Fahrradpumpe wird beim Aufpumpen unten warm. Warum?", richtig: "Arbeit beim Zusammendrücken der Luft.", falsch: [WG("Die Sonne scheint auf die Pumpe.", "Auch im Schatten wird die Pumpe warm. Was tust du beim Pumpen?"), WG("Die Luft wird beim Pumpen weniger.", "Die Luftmenge bleibt beim Zusammendrücken gleich. Was tust du beim Pumpen?")], hint: "Was tust du beim Pumpen mit der Luft?", erklaerung: "Beim Zusammendrücken wird an der Luft Arbeit verrichtet. Ihre innere Energie steigt, Luft und Pumpe werden warm." },
    { frage: "Ein Topf Wasser steht auf der heißen Herdplatte. Wie steigt seine innere Energie?", richtig: "Durch Wärme von der Herdplatte.", falsch: [WG("Durch Arbeit am Wasser.", "Am Wasser wird nichts bewegt oder verformt. Wie wird die Energie übertragen?"), WG("Gar nicht, nur die Temperatur steigt.", "Wenn die Temperatur steigt, steigt auch die innere Energie. Wie wird die Energie übertragen?")], hint: "Wird das Wasser bewegt oder verformt? Oder ist die Herdplatte einfach heißer?", erklaerung: "Die heiße Platte überträgt Energie als Wärme auf das kältere Wasser. Seine innere Energie steigt." },
    { frage: "Ein Hammer schlägt mehrmals auf einen Nagel. Der Nagel wird warm. Was ist geschehen?", richtig: "Die Schläge haben Arbeit verrichtet.", falsch: [WG("Der Hammer war vorher heiß.", "Auch ein kalter Hammer erwärmt den Nagel. Was hat er getan?"), WG("Der Nagel hat Energie abgegeben.", "Der Nagel wird wärmer. Hat er Energie abgegeben oder aufgenommen?")], hint: "Was hat der Hammer mit dem Nagel getan?", erklaerung: "Durch die Schläge wird Arbeit am Nagel verrichtet. Seine innere Energie steigt." },
    { frage: "Kaltes Wasser wird in einen warmen Raum gestellt und erwärmt sich. Wie wird die Energie übertragen?", richtig: "Als Wärme aus der wärmeren Luft.", falsch: [WG("Als Arbeit der Luft am Wasser.", "Die Luft bewegt oder verformt das Wasser nicht. Wie wird die Energie übertragen?"), WG("Das Wasser erzeugt die Energie selbst.", "Energie entsteht nicht aus dem Nichts. Woher kommt sie?")], hint: "Welcher Körper ist wärmer, das Wasser oder die Luft?", erklaerung: "Die wärmere Luft überträgt Energie als Wärme auf das kältere Wasser." },
    { frage: "Was zeigt der Joule-Versuch über Arbeit und innere Energie?", richtig: "Arbeit kann die innere Energie erhöhen.", falsch: [WG("Arbeit kühlt Körper immer etwas ab.", "Im Versuch wird das Wasser wärmer. Was zeigt das?"), WG("Nur eine Flamme kann Wasser erwärmen.", "Im Versuch gibt es keine Flamme, trotzdem wird das Wasser wärmer. Was zeigt das?")], hint: "Im Versuch gibt es keine Flamme. Wodurch wird das Wasser trotzdem wärmer?", erklaerung: "Der Joule-Versuch zeigt: Auch mechanische Arbeit kann die innere Energie eines Körpers erhöhen." },
    { frage: "Zwei Hände werden kräftig aneinander gerieben. Woher kommt die Energie, die sie wärmt?", richtig: "Aus der Arbeit beim Reiben.", falsch: [WG("Aus der Luft zwischen den Händen.", "Die Luft ist kühler als die Hände. Was tust du beim Reiben?"), WG("Aus dem Nichts.", "Energie entsteht nicht aus dem Nichts. Was tust du beim Reiben?")], hint: "Was tust du beim Reiben mit den Händen?", erklaerung: "Beim Reiben wird Arbeit verrichtet. Die innere Energie der Hände steigt, sie werden warm." },
  ],
  3: [
    { frage: "Zwei gleiche Wassermengen werden um 5 K wärmer: eine durch Rühren, eine auf der Herdplatte. Was gilt?", richtig: "Beide gewinnen gleich viel innere Energie.", falsch: [WG("Das gerührte Wasser gewinnt mehr.", "Beide sind gleich viel wärmer geworden. Hängt die innere Energie davon ab, wie sie zugeführt wurde?"), WG("Das gerührte Wasser gewinnt gar nichts.", "Es ist wärmer geworden. Hat sich dann seine innere Energie geändert?")], hint: "Hängt die innere Energie davon ab, auf welchem Weg die Energie hineinkam?", erklaerung: "Gleiche Masse, gleiche Erwärmung: gleiche Zunahme der inneren Energie, egal ob durch Arbeit oder durch Wärme." },
    { frage: "Welcher Vorgang erhöht die innere Energie durch Arbeit?", richtig: "Ein Draht wird schnell gebogen.", falsch: [WG("Ein Topf steht auf der Herdplatte.", "Die Platte ist heißer als der Topf. Ist das Arbeit oder Wärme?"), WG("Eine Tasse steht in der Sonne.", "Die Sonne strahlt Energie zur Tasse. Wird dabei etwas bewegt oder verformt?")], hint: "Arbeit heißt: etwas wird bewegt, verformt oder gerieben.", erklaerung: "Beim Biegen wird der Draht verformt: Die innere Energie steigt durch Arbeit." },
    { frage: "Welcher Vorgang erhöht die innere Energie durch Wärme?", richtig: "Eine kalte Hand an einer warmen Tasse.", falsch: [WG("Hände werden aneinander gerieben.", "Beim Reiben wird Arbeit verrichtet. Wo fließt Energie wegen eines Temperaturunterschieds?"), WG("Eine Luftpumpe wird kräftig bedient.", "Beim Pumpen wird die Luft zusammengedrückt. Ist das Arbeit oder Wärme?")], hint: "Wärme fließt wegen eines Temperaturunterschieds vom Warmen zum Kalten.", erklaerung: "Die warme Tasse überträgt Energie als Wärme auf die kältere Hand." },
    { frage: "Woran erkennt man, ob die innere Energie durch Wärme erhöht wurde?", richtig: "Es gab einen Temperaturunterschied.", falsch: [WG("Der Körper ist danach viel heißer.", "Auch durch Arbeit wird ein Körper heißer. Woran erkennt man Wärme?"), WG("Der Körper wurde dabei verformt.", "Verformen ist Arbeit. Woran erkennt man Wärme?")], hint: "Wodurch unterscheidet sich Wärme von Arbeit?", erklaerung: "Wärme ist Energieübertragung wegen eines Temperaturunterschieds, ohne dass etwas bewegt oder verformt wird." },
    { frage: "Ein Bohrer wird beim Bohren in Holz heiß. Was ist der Grund?", richtig: "Arbeit durch Reibung im Holz.", falsch: [WG("Wärme aus dem Holz.", "Das Holz war vorher nicht heißer als der Bohrer. Was geschieht beim Bohren?"), WG("Der Strom erhitzt den Bohrer direkt.", "Der Motor dreht den Bohrer, er heizt ihn nicht. Was geschieht an der Spitze?")], hint: "Was geschieht an der Spitze des Bohrers im Holz?", erklaerung: "Die Reibung zwischen Bohrer und Holz verrichtet Arbeit. Die innere Energie des Bohrers steigt." },
    { frage: "Kann man einem Körper ansehen, ob seine innere Energie durch Arbeit oder durch Wärme gestiegen ist?", richtig: "Nein, nur am Vorgang erkennbar.", falsch: [WG("Ja, durch Arbeit wird er heißer.", "Gleiche Energiezufuhr, gleiche Erwärmung. Ist der Weg danach noch erkennbar?"), WG("Ja, durch Wärme leuchtet er.", "Ein erwärmter Körper leuchtet nicht automatisch. Ist der Weg danach noch erkennbar?")], hint: "Gleiche Energiezufuhr: Ist der Körper danach anders, je nachdem, wie sie kam?", erklaerung: "Die innere Energie ist danach dieselbe. Arbeit und Wärme unterscheiden sich nur im Vorgang der Übertragung." },
    { frage: "Ein Fahrradreifen wird bei schneller Fahrt warm. Wie wird seine innere Energie erhöht?", richtig: "Durch Arbeit beim Walken und Reiben.", falsch: [WG("Durch Wärme von der kalten Straße.", "Die Straße ist kühler als der Reifen. Wie kann dann Wärme zum Reifen fließen?"), WG("Durch Wärme vom Fahrtwind.", "Der Fahrtwind ist kühl. Wie kann er den Reifen erwärmen?")], hint: "Was geschieht mit dem Reifen, während er rollt?", erklaerung: "Der Reifen wird beim Rollen ständig verformt und reibt auf der Straße. Diese Arbeit erhöht seine innere Energie." },
    { frage: "Eine Suppe wird in der Mikrowelle warm. Durch welche Übertragung steigt ihre innere Energie?", richtig: "Durch Strahlung, nicht durch Arbeit.", falsch: [WG("Durch Arbeit eines Rührwerks im Teller.", "In der Mikrowelle rührt nichts. Wie gelangt die Energie in die Suppe?"), WG("Durch Wärme vom kalten Teller darunter.", "Der Teller ist nicht heißer als die Suppe. Wie gelangt die Energie in die Suppe?")], hint: "In der Mikrowelle rührt nichts, und der Teller ist nicht heißer. Wie gelangt die Energie in die Suppe?", erklaerung: "Die Mikrowelle überträgt Energie durch Strahlung. Es wird keine Arbeit an der Suppe verrichtet." },
  ],
};

function innereEnergieTeilchen(level: Level, rng: Rng): Gen {
  return fragen(INNERE_TEILCHEN[level], rng, 2);
}

const ARBEIT_WAERME: KorbKarte[] = [
  { text: "Hände werden aneinander gerieben.", korb: 0 }, { text: "Ein Metallstück wird gehämmert.", korb: 0 }, { text: "Ein Draht wird schnell hin und her gebogen.", korb: 0 },
  { text: "Knete wird lange geknetet.", korb: 0 }, { text: "Ein Bohrer bohrt in Holz.", korb: 0 }, { text: "Luft wird in einer Pumpe zusammengedrückt.", korb: 0 },
  { text: "Eine heiße Herdplatte erwärmt einen Topf.", korb: 1 }, { text: "Ein Heizkörper erwärmt die Raumluft.", korb: 1 }, { text: "Die Sonne erwärmt eine Steinmauer.", korb: 1 },
  { text: "Heißer Tee erwärmt die Tasse.", korb: 1 }, { text: "Eine Wärmflasche wärmt die Füße.", korb: 1 }, { text: "Ein Lagerfeuer wärmt die Hände.", korb: 1 },
];

/** arbeit-oder-waerme (Katalog 1.5): Stufe 1 zuordnen, Stufe 2 Abläufe mit beiden Arten, Stufe 3 Alltagssprache fachsprachlich korrigieren */
const ARBEIT_KETTE: Frage[] = [
  { frage: "Ein Bohrer bohrt in Holz, die Spitze wird heiß. Danach kühlt der Bohrer an der Luft ab. Welche Übertragungen kommen vor?", richtig: "Erst Arbeit, dann Wärme.", falsch: [WG("Erst Wärme, dann Arbeit.", "Was geschieht zuerst an der Spitze im Holz? Was geschieht danach an der Luft?"), WG("Nur Wärme.", "Beim Bohren reibt die Spitze im Holz. Ist das Wärme?")], hint: "Beim Bohren reibt die Spitze. Beim Abkühlen gibt sie Energie an kühlere Luft ab.", erklaerung: "Die Reibung beim Bohren ist Arbeit. Danach gibt der heiße Bohrer Energie als Wärme an die kühlere Luft ab." },
  { frage: "Ein Topf steht auf der heißen Herdplatte, das Wasser darin wird mit einem Löffel kräftig gerührt. Wie steigt die innere Energie des Wassers?", richtig: "Durch Wärme und durch Arbeit.", falsch: [WG("Nur durch Wärme.", "Auch das Rühren überträgt Energie. Welche Art ist das?"), WG("Nur durch Arbeit.", "Die heiße Platte überträgt auch Energie. Welche Art ist das?")], hint: "Prüfe beide Vorgänge: die heiße Platte und das Rühren.", erklaerung: "Die Platte überträgt Energie als Wärme, das Rühren als Arbeit. Beides erhöht die innere Energie." },
  { frage: "Ein Fahrrad bremst, die Bremsscheibe wird heiß und kühlt danach im Fahrtwind ab. Was gilt?", richtig: "Erst Arbeit, dann Wärme.", falsch: [WG("Erst Wärme, dann Arbeit.", "Was geschieht beim Bremsen zwischen Belag und Scheibe? Was geschieht danach im Fahrtwind?"), WG("Nur Arbeit.", "Auch beim Abkühlen wird Energie übertragen. Welche Art ist das?")], hint: "Beim Bremsen reiben Belag und Scheibe. Beim Abkühlen gibt die Scheibe Energie an kühlere Luft ab.", erklaerung: "Die Reibung beim Bremsen ist Arbeit. Danach gibt die heiße Scheibe Energie als Wärme an die Luft ab." },
  { frage: "Beim Aufpumpen wird die Pumpe warm, danach erwärmt sie deine Hand. Welche Übertragungen kommen vor?", richtig: "Erst Arbeit, dann Wärme.", falsch: [WG("Nur Wärme.", "Beim Pumpen wird die Luft zusammengedrückt. Welche Art von Übertragung ist das?"), WG("Erst Wärme, dann Arbeit.", "Was geschieht zuerst in der Pumpe, was danach an deiner Hand?")], hint: "Was tust du beim Pumpen mit der Luft? Wie gelangt die Energie dann in deine Hand?", erklaerung: "Das Zusammendrücken ist Arbeit an der Luft. Danach überträgt die warme Pumpe Energie als Wärme auf die Hand." },
  { frage: "Ein Hammer schlägt auf einen Nagel, der Nagel wird warm und erwärmt das Holz um sich herum. Was gilt?", richtig: "Erst Arbeit, dann Wärme.", falsch: [WG("Nur Arbeit.", "Auch zwischen warmem Nagel und Holz wird Energie übertragen. Welche Art ist das?"), WG("Erst Wärme, dann Arbeit.", "Was geschieht zuerst beim Schlag, was danach im Holz?")], hint: "Prüfe beide Vorgänge: den Schlag und den warmen Nagel im Holz.", erklaerung: "Die Schläge verrichten Arbeit am Nagel. Der warme Nagel überträgt danach Energie als Wärme auf das Holz." },
  { frage: "Eine Herdplatte erwärmt eine Pfanne, die Pfanne brät ein Spiegelei. Welche Übertragungen kommen vor?", richtig: "Zweimal Wärme.", falsch: [WG("Erst Arbeit, dann Wärme.", "Wird an der Pfanne etwas bewegt oder verformt?"), WG("Zweimal Arbeit.", "Wird an Pfanne oder Ei etwas bewegt oder verformt? Oder gibt es Temperaturunterschiede?")], hint: "Wird etwas bewegt oder verformt? Oder gibt es nur Temperaturunterschiede?", erklaerung: "Die heiße Platte erwärmt die Pfanne, die heiße Pfanne das Ei: zweimal Wärme wegen eines Temperaturunterschieds." },
  { frage: "Ein Kind reibt einen Stock in einem Holzbrett, bis es raucht. Das heiße Holz erwärmt trockenes Gras. Was gilt?", richtig: "Erst Arbeit, dann Wärme.", falsch: [WG("Nur Wärme.", "Das Reiben ist eine mechanische Übertragung. Welche Art ist das?"), WG("Erst Wärme, dann Arbeit.", "Was geschieht zuerst beim Reiben, was danach am Gras?")], hint: "Was ist Reiben? Wie gelangt die Energie danach ins Gras?", erklaerung: "Beim Reiben wird Arbeit verrichtet. Das heiße Holz überträgt die Energie danach als Wärme auf das Gras." },
  { frage: "Eine Wärmflasche wird mit heißem Wasser gefüllt und wärmt danach den Bauch. Welche Übertragung wärmt den Bauch?", richtig: "Wärme von der Flasche.", falsch: [WG("Arbeit der Flasche am Bauch.", "Die Flasche bewegt oder verformt den Bauch nicht. Welche Übertragung bleibt?"), WG("Gar keine, der Bauch wärmt sich selbst.", "Der Bauch wird wärmer, als er ohne Flasche wäre. Woher kommt die Energie?")], hint: "Ist die Flasche wärmer als der Bauch?", erklaerung: "Die heiße Flasche überträgt Energie als Wärme auf den kühleren Bauch." },
];
const ARBEIT_SPRACHE: Frage[] = [
  { frage: "Jemand sagt: „Der Ofen speichert Wärme.“ Wie heißt es fachsprachlich richtig?", richtig: "Der Ofen speichert innere Energie.", falsch: [WG("Der Ofen speichert Temperatur.", "Temperatur wird nicht gespeichert. Was steckt im heißen Ofen?"), WG("Der Ofen speichert Kälte.", "Kälte ist keine Größe der Physik. Was steckt im heißen Ofen?")], hint: "Wärme ist eine Übertragung. Was steckt im Ofen selbst?", erklaerung: "Wärme ist die übertragene Energie. Gespeichert ist innere Energie." },
  { frage: "Jemand sagt: „Beim Hämmern entsteht Wärme im Nagel.“ Was ist fachsprachlich richtig?", richtig: "Arbeit erhöht die innere Energie.", falsch: [WG("Im Nagel wird Kälte vernichtet.", "Kälte ist keine Größe der Physik. Was tut der Hammer am Nagel?"), WG("Der Nagel nimmt Temperatur auf.", "Temperatur nimmt man nicht auf. Was tut der Hammer am Nagel?")], hint: "Was tut der Hammer, und was ändert sich im Nagel?", erklaerung: "Der Hammer verrichtet Arbeit am Nagel. Dadurch steigt seine innere Energie und seine Temperatur." },
  { frage: "Jemand sagt: „Die Sonne schickt Wärme zur Erde.“ Wie kann man das fachsprachlich sagen?", richtig: "Die Sonne überträgt Energie durch Strahlung.", falsch: [WG("Die Sonne schickt Temperatur zur Erde.", "Temperatur wird nicht übertragen. Was erreicht die Erde?"), WG("Die Sonne verrichtet Arbeit an der Erde.", "Die Sonne bewegt oder verformt die Erde dabei nicht. Wie gelangt die Energie zur Erde?")], hint: "Wie gelangt Energie durch den leeren Weltraum zur Erde?", erklaerung: "Die Sonne überträgt Energie durch Strahlung. Auf der Erde erhöht sie die innere Energie von Boden, Wasser und Luft." },
  { frage: "Jemand sagt: „Mein Pullover hält die Wärme fest.“ Was meint man physikalisch?", richtig: "Er verringert die Wärmeabgabe.", falsch: [WG("Er erzeugt Wärme.", "Ein Pullover hat keine Energiequelle. Was bewirkt er?"), WG("Er speichert Kälte draußen.", "Kälte ist keine Größe der Physik. Was bewirkt der Pullover?")], hint: "Hat ein Pullover eine eigene Energiequelle?", erklaerung: "Der Pullover isoliert: Der Körper überträgt weniger Energie als Wärme an die Umgebung." },
  { frage: "Jemand sagt: „Der heiße Topf hat viel Wärme.“ Was ist fachsprachlich richtig?", richtig: "Er hat viel innere Energie.", falsch: [WG("Er hat viel Temperatur.", "Temperatur ist hoch oder niedrig, man hat nicht viel davon. Was hat der Topf viel?"), WG("Er hat viel Arbeit.", "Arbeit ist eine Übertragung, man hat sie nicht. Was steckt im Topf?")], hint: "Wärme und Arbeit sind Übertragungen. Was steckt im Topf selbst?", erklaerung: "Arbeit und Wärme sind Arten der Energieübertragung. Im heißen Topf steckt viel innere Energie." },
  { frage: "Jemand sagt: „Beim Reiben der Hände wird Wärme erzeugt.“ Was beschreibt den Vorgang genauer?", richtig: "Arbeit erhöht die innere Energie.", falsch: [WG("Wärme fließt aus der Luft hinein.", "Die Luft ist kühler als die Hände. Was tust du beim Reiben?"), WG("Energie entsteht aus dem Nichts.", "Energie entsteht nicht aus dem Nichts. Was tust du beim Reiben?")], hint: "Was tust du beim Reiben mit den Händen?", erklaerung: "Beim Reiben wird Arbeit verrichtet. Sie erhöht die innere Energie der Hände." },
  { frage: "Über einem Heizkörper ist es warm. Was steigt dort wirklich nach oben?", richtig: "Warme Luft.", falsch: [WG("Temperatur steigt wie ein Stoff nach oben.", "Temperatur ist kein Stoff. Was bewegt sich nach oben?"), WG("Kälte sinkt wie ein Stoff nach unten.", "Kälte ist kein Stoff. Was bewegt sich wirklich?")], hint: "Was bewegt sich wirklich nach oben?", erklaerung: "Warme Luft steigt nach oben und nimmt ihre innere Energie mit." },
  { frage: "Jemand sagt: „Der Kühlschrank erzeugt Kälte.“ Was geschieht physikalisch?", richtig: "Er transportiert Energie nach außen.", falsch: [WG("Er erzeugt Kälte aus Strom.", "Kälte ist keine Größe der Physik. Wohin bringt der Kühlschrank die Energie aus seinem Inneren?"), WG("Er vernichtet die innere Energie.", "Energie wird nicht vernichtet. Wohin bringt der Kühlschrank sie?")], hint: "Wohin geht die Energie aus dem Inneren des Kühlschranks? Fühl mal hinten am Gerät.", erklaerung: "Der Kühlschrank transportiert Energie aus dem Innenraum nach außen. Deshalb ist er hinten warm." },
];

function arbeitOderWaerme(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = koerbe(rng, ["Arbeit", "Wärme"], ARBEIT_WAERME, 6);
    return {
      intro: [{ t: "text", parts: ["Energie kann durch Arbeit oder durch Wärme übertragen werden."] }],
      steps: [schritt("Ordne jeden Vorgang zu.", [k], "Wird etwas bewegt, gerieben oder verformt? Oder fließt Energie wegen eines Temperaturunterschieds?", "Arbeit: Reiben, Hämmern, Biegen, Kneten, Bohren, Zusammendrücken. Wärme: Energie fließt vom wärmeren zum kälteren Körper.")],
      context: `arbeit-waerme 1 ${k.left.join("|")}`,
    };
  }
  return fragen(level === 2 ? ARBEIT_KETTE : ARBEIT_SPRACHE, rng, 2);
}

// ---------------------------------------------------------------------------
// 1.6 Spezifische Wärmekapazität

const STOFFE = [
  { name: "Wasser", c: 4190 },
  { name: "Eis", c: 2100 },
  { name: "Aluminium", c: 900 },
  { name: "Kupfer", c: 390 },
  { name: "Eisen", c: 460 },
  { name: "Glas", c: 670 },
  { name: "Beton", c: 880 },
];

function waermekapazitaetBerechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const m = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 4, 5]);
    const dT = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45, 50, 60]);
    return rechne({
      kontext: `waermekapazitaet 1 ${m}`,
      aufgabe: `${zahl(m)} kg Wasser werden um ${zahl(dT)} K erwärmt. Die spezifische Wärmekapazität von Wasser beträgt 4190 J/(kg·K). Wie viel Energie wird gebraucht?`,
      gegeben: [G("c", "Wärmekapazität", 4190, "J/(kg*K)"), G("m", "Masse", m, "kg"), G("ΔT", "Temperaturänderung", dT, "K")],
      gesucht: ["E", "Energie", "J"],
      formel: F9("E = c \\cdot m \\cdot ΔT", "c*m*ΔT", ["E", "c", "m", "ΔT"], [
        vertauscht("E = c \\cdot m / ΔT", "Die Temperaturänderung steht im Zähler."),
        vertauscht("E = c / (m \\cdot ΔT)", "Die Temperaturänderung steht im Nenner."),
      ], undefined, "Die Energie ist proportional zur Masse und zur Temperaturänderung."),
      antwort: "Die Energie beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const s = pick(rng, STOFFE);
    const m = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 4, 5]);
    const dT = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45, 50, 60]);
    return rechne({
      kontext: `waermekapazitaet 2 ${s.name}`,
      aufgabe: `${zahl(m)} kg ${s.name} werden um ${zahl(dT)} K erwärmt. Die spezifische Wärmekapazität beträgt ${zahl(s.c)} J/(kg·K). Wie viel Energie wird gebraucht?`,
      gegeben: [G("c", "Wärmekapazität", s.c, "J/(kg*K)"), G("m", "Masse", m, "kg"), G("ΔT", "Temperaturänderung", dT, "K")],
      gesucht: ["E", "Energie", "J"],
      formel: F9("E = c \\cdot m \\cdot ΔT", "c*m*ΔT", ["E", "c", "m", "ΔT"], [
        vertauscht("E = c \\cdot m / ΔT", "Die Temperaturänderung steht im Zähler."),
        vertauscht("E = c / (m \\cdot ΔT)", "Die Temperaturänderung steht im Nenner."),
      ], undefined, "Die Energie ist proportional zur Masse und zur Temperaturänderung."),
      antwort: "Die Energie beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const s = pick(rng, STOFFE);
  const m = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5]);
  const dT = pick(rng, [20, 25, 30, 35, 40, 45, 50, 60]);
  const E_J = s.c * m * dT;
  const E_gerundet = Number(E_J.toPrecision(3));
  const E_kWh = umrechnenErgebnis({ wert: E_gerundet, von: "J", nach: "kWh" });
  const kosten = Number((E_kWh * 0.3).toPrecision(3));
  const basis = rechne({
    kontext: `waermekapazitaet 3 ${s.name} ${m} ${dT}`,
    aufgabe: `${zahl(m)} kg ${s.name} werden um ${zahl(dT)} K erwärmt. Die spezifische Wärmekapazität beträgt ${zahl(s.c)} J/(kg·K). Wie viel Energie wird gebraucht?`,
    gegeben: [G("c", "Wärmekapazität", s.c, "J/(kg*K)"), G("m", "Masse", m, "kg"), G("ΔT", "Temperaturänderung", dT, "K")],
    gesucht: ["E", "Energie", "J"],
    formel: F9("E = c \\cdot m \\cdot ΔT", "c*m*ΔT", ["E", "c", "m", "ΔT"], [
      vertauscht("E = c \\cdot m / ΔT", "Die Temperaturänderung steht im Zähler."),
      vertauscht("E = c / (m \\cdot ΔT)", "Die Temperaturänderung steht im Nenner."),
    ], undefined, "Die Energie ist proportional zur Masse und zur Temperaturänderung."),
    antwort: "Die Energie beträgt {wert}.",
    zusammen: true,
  }, level, rng);
  return {
    intro: basis.intro,
    steps: [...basis.steps,
      schritt(`Rechne $E = ${zahl(E_gerundet)}\\,\\mathsf{J}$ in kWh um.`, [zahlFeld(E_kWh, "kWh", { relTolerance: 0.02 })], "1 kWh sind 3 600 000 J. Teile die Zahl in Joule durch 3 600 000.", `$E = ${zahl(E_gerundet)}\\,\\mathsf{J} = ${zahl(E_kWh)}\\,\\mathsf{kWh}$.`),
      schritt("Wie viel kostet diese Energie bei 0,30 € je kWh?", [{ t: "text", parts: ["Kosten: ", zahlGap(kosten, { unit: "€", decimal: true, relTolerance: 0.02 })] }], "Die Kosten sind Energie mal Preis.", `Die Kosten betragen ${zahl(kosten)} €.`)],
    context: `waermekapazitaet 3 ${s.name}`,
  };
}

function waermekapazitaetUmstellen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const s = pick(rng, STOFFE);
    const m = pick(rng, [1, 2, 3, 5]);
    const dT = pick(rng, [10, 20, 25, 30, 40, 50]);
    return rechne({
      kontext: `waermekapazitaet um 1 ${s.name}`,
      aufgabe: `${zahl(m)} kg ${s.name} werden um ${zahl(dT)} K erwärmt. Die spezifische Wärmekapazität beträgt ${zahl(s.c)} J/(kg·K). Wie groß ist die Temperaturänderung?`,
      gegeben: [G("E", "Energie", s.c * m * dT, "J"), G("c", "Wärmekapazität", s.c, "J/(kg*K)"), G("m", "Masse", m, "kg")],
      gesucht: ["ΔT", "Temperaturänderung", "K"],
      formel: F9("ΔT = E / (c \\cdot m)", "E/(c*m)", ["ΔT", "E", "c", "m"], [
        vertauscht("ΔT = c \\cdot m \\cdot E", "Die Temperaturänderung ist der Quotient."),
        vertauscht("ΔT = c \\cdot m / E", "Die Temperaturänderung ist der Quotient."),
      ], undefined, "Die Temperaturänderung ist die Energie geteilt durch das Produkt aus Wärmekapazität und Masse."),
      antwort: "Die Temperaturänderung beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const s = pick(rng, STOFFE);
    const m = pick(rng, [1, 2, 3, 5]);
    const dT = pick(rng, [10, 20, 30, 40]);
    const nachM = rng() < 0.5;
    if (nachM) {
      return rechne({
        kontext: `waermekapazitaet um 2 m ${s.name}`,
        aufgabe: `${zahl(s.c)} J/(kg·K) ${s.name} werden um ${zahl(dT)} K erwärmt. Wie viel Masse hat der Körper?`,
          gegeben: [G("E", "Energie", s.c * m * dT, "J"), G("c", "Wärmekapazität", s.c, "J/(kg*K)"), G("ΔT", "Temperaturänderung", dT, "K")],
        gesucht: ["m", "Masse", "kg"],
        formel: F9("E = c \\cdot m \\cdot ΔT", "c*m*ΔT", ["E", "c", "m", "ΔT"], [
          vertauscht("m = c \\cdot ΔT / E", "Die Masse ist der Quotient."),
          vertauscht("m = c \\cdot ΔT \\cdot E", "Die Masse ist der Quotient."),
        ], "E/(c*ΔT)", "Wie hängt die nötige Energie von Masse, Stoff und Temperaturänderung ab?"),
        antwort: "Die Masse beträgt {wert}.",
        zusammen: true,
      }, level, rng);
    }
    return rechne({
      kontext: `waermekapazitaet um 2 c ${s.name}`,
      aufgabe: `${zahl(m)} kg eines Stoffes werden um ${zahl(dT)} K erwärmt. Wie groß ist die spezifische Wärmekapazität?`,
      gegeben: [G("E", "Energie", s.c * m * dT, "J"), G("m", "Masse", m, "kg"), G("ΔT", "Temperaturänderung", dT, "K")],
      gesucht: ["c", "Wärmekapazität", "J/(kg*K)"],
      formel: F9("E = c \\cdot m \\cdot ΔT", "c*m*ΔT", ["E", "c", "m", "ΔT"], [
        vertauscht("c = m \\cdot ΔT / E", "Die Wärmekapazität ist der Quotient."),
        vertauscht("c = m \\cdot ΔT \\cdot E", "Die Wärmekapazität ist der Quotient."),
      ], "E/(m*ΔT)", "Wie hängt die nötige Energie von Masse, Stoff und Temperaturänderung ab?"),
      antwort: "Die Wärmekapazität beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const s = pick(rng, STOFFE);
  const m = pick(rng, [1, 2, 3, 5]);
  const dT = pick(rng, [10, 20, 30, 40]);
  const c = s.c;
  const E = c * m * dT;
  // Bei Aluminium sind die ersten drei anderen Stoffe viel kürzer; längere Namen halten die Optionen vergleichbar.
  const falscheStoffe = s.name === "Aluminium"
    ? [{ name: "Gusseisen", c: 450 }, { name: "Edelstahl", c: 500 }, { name: "Messing", c: 380 }]
    : STOFFE.filter((x) => x.name !== s.name).slice(0, 3);
  return {
    intro: [{ t: "text", parts: [`Ein Körper mit ${zahl(m)} kg wird um ${zahl(dT)} K erwärmt. Dabei werden ${zahl(E)} J gebraucht.`] }],
    steps: [
      schritt("Berechne die spezifische Wärmekapazität.", [zahlFeld(c, "J/(kg·K)", { relTolerance: 0.02 })], "Die Wärmekapazität ist die Energie geteilt durch Masse und Temperaturänderung.", `Die Wärmekapazität beträgt ${zahl(c)} J/(kg·K).`),
      schritt("Welcher Stoff passt?", [wahl(rng, s.name, falscheStoffe.map((x) => ({ text: x.name, grund: `Die Wärmekapazität von ${x.name} ist ${zahl(x.c)} J/(kg·K), nicht ${zahl(c)}.` })))], "Vergleiche den berechneten Wert mit der Tabelle.", `Der Stoff ist ${s.name}.`),
    ],
    context: `waermekapazitaet um 3 ${s.name}`,
  };
}

/** waermekapazitaet-diagramm (Katalog 1.6): Stufe 1 ΔE bei ΔT ablesen, Stufe 2 zwei Stoffe gleicher Masse vergleichen, Stufe 3 c aus der Steigung */
const schoenerSchritt = (roh: number) => [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((s) => s >= roh) ?? 1000;
const etDiagramm = (geraden: { k: number; name?: string }[], xMax: number): Content => {
  const yMaxRoh = Math.max(...geraden.map((g) => (g.k * xMax) / 1000));
  const yStep = schoenerSchritt(yMaxRoh / 6);
  return {
    t: "coord", xMin: 0, xMax, xStep: 10, xLabelEvery: 10, yMin: 0, yMax: yStep * Math.ceil(yMaxRoh / yStep + 0.5), yStep, yLabelEvery: yStep,
    xLabel: "$\\Delta T$ in $\\mathsf{K}$", yLabel: "$\\Delta E$ in $\\mathsf{kJ}$",
    lines: geraden.map((g, i) => ({ points: [[0, 0], [xMax, Number(((g.k * xMax) / 1000).toPrecision(6))]], ...(g.name ? { label: g.name } : {}), ...(i === 1 ? { color: "accent" } : {}) })),
  } as unknown as Content;
};

function waermekapazitaetDiagramm(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const s = pick(rng, STOFFE.filter((x) => x.name !== "Eis")), m = pick(rng, [0.5, 1, 2]);
    const k = s.c * m, dT = pick(rng, [20, 30, 40, 50]);
    const bild = etDiagramm([{ k }], 60);
    const yStep = (bild as unknown as { yStep: number }).yStep;
    const wert = Number(((k * dT) / 1000).toPrecision(3));
    return {
      intro: [{ t: "text", parts: [`${m === 1 ? "1 kg" : `${zahl(m)} kg`} ${s.name} ${m === 1 ? "wird" : "werden"} erwärmt. Das Diagramm zeigt, wie viel Energie für eine bestimmte Erwärmung nötig ist.`] }, bild],
      steps: [schritt(`Wie viel Energie ist nötig, um den Körper um $${dT}\\,\\mathsf{K}$ zu erwärmen? Lies ab.`, [zahlFeld(wert, "kJ", { label: "$\\Delta E =$", tolerance: yStep / 2, units: ["kJ", "J"], fehler: [{ wert: dT, frage: "Das ist die Erwärmung. Gehe von dort senkrecht zur Geraden und dann waagerecht zur Energieachse.", tag: "Temperatur statt Energie" }] })],
        "Suche die Erwärmung auf der waagerechten Achse, gehe senkrecht zur Geraden und lies die Energie an der senkrechten Achse ab.", `Bei $\\Delta T = ${dT}\\,\\mathsf{K}$ zeigt die Gerade etwa $${zahl(wert)}\\,\\mathsf{kJ}$.`)],
      context: `waermekapazitaet-diagramm 1 ${s.name} ${m} ${dT}`,
    };
  }
  if (level === 2) {
    const anderer = pick(rng, STOFFE.filter((x) => x.name !== "Wasser" && x.name !== "Eis"));
    const m = pick(rng, [0.5, 1, 2]);
    const wasserIstA = rng() < 0.5;
    const ka = (wasserIstA ? 4190 : anderer.c) * m, kb = (wasserIstA ? anderer.c : 4190) * m;
    const richtig = wasserIstA ? "Gerade A" : "Gerade B", falsch = wasserIstA ? "Gerade B" : "Gerade A";
    return {
      intro: [{ t: "text", parts: [`Je ${zahl(m)} kg Wasser und ${anderer.name} werden erwärmt. Das Diagramm zeigt für beide, wie viel Energie für eine bestimmte Erwärmung nötig ist.`] }, etDiagramm([{ k: ka, name: "A" }, { k: kb, name: "B" }], 60)],
      steps: [schritt("Welche Gerade gehört zum Wasser?", [wahl(rng, richtig, [
        WG(falsch, "Vergleiche bei derselben Erwärmung: Welcher Stoff braucht mehr Energie? Wasser hat eine sehr große spezifische Wärmekapazität."),
        WG("Das kann man nicht erkennen.", "Die Massen sind gleich. Worin unterscheiden sich die Geraden, und was bedeutet das?"),
      ])], "Gleiche Masse: Welcher Stoff braucht für dieselbe Erwärmung mehr Energie? Welche Gerade ist steiler?",
        `Wasser hat die größere spezifische Wärmekapazität (4190 J/(kg · K) gegen ${anderer.c} J/(kg · K)). Für dieselbe Erwärmung braucht es mehr Energie, seine Gerade ist steiler: ${richtig}.`)],
      context: `waermekapazitaet-diagramm 2 ${anderer.name} ${m} ${wasserIstA}`,
    };
  }
  const s = pick(rng, STOFFE);
  const m = pick(rng, [0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5]);
  const xs = pick(rng, [
    [5, 10, 15, 20, 25],
    [10, 20, 30, 40, 50],
    [15, 30, 45, 60, 75],
    [20, 40, 60, 80, 100],
  ]);
  return aufg({
    ...messreihe({
      aufgabe: `Ein Körper mit ${zahl(m)} kg wird erwärmt. Die Energie wird gegen die Temperatur aufgetragen.`,
      stufe: 3,
      x: { symbol: "T", name: "Temperatur", einheit: "K" },
      y: { symbol: "E", name: "Energie", einheit: "J" },
      xs,
      modell: "proportional",
      params: [s.c * m],
      rauschen: 0.01,
      punkteSelbst: 2,
      steigung: { einheit: "J/K", symbol: "C" },
      deutung: {
        frage: "Was bedeutet die Steigung?",
        richtig: "Die Steigung ist das Produkt c · m.",
        falsch: [
          { text: "Die Steigung ist die Temperatur.", grund: "Die Temperatur steht auf der waagerechten Achse. Was ergibt Energie geteilt durch Temperatur?" },
          { text: "Die Steigung ist die Energie.", grund: "Die Energie steht auf der senkrechten Achse. Was ergibt Energie geteilt durch Temperatur?" },
        ],
      },
      ergebnis: { symbol: "c", name: "spezifische Wärmekapazität", einheit: "J/(kg*K)", aus: (k) => k / m, formel: "c = C/m", relTolerance: 0.03 },
    }, rng),
    context: `waermekapazitaet-diagramm 3 ${s.name} ${m} ${xs[0]}`,
  });
}

/** waermekapazitaet-wasser (Katalog 1.6): Stufe 1 Aussage richtig oder falsch, Stufe 2 Beispiele aus Natur und Technik, Stufe 3 Meeres- und Landklima begründen */
const WASSER_WAERME: Record<Level, Frage[]> = {
  1: [
    { frage: "Stimmt die Aussage? „Wasser braucht viel Energie, um wärmer zu werden.“", richtig: "Ja, das stimmt.", falsch: [WG("Nein, Wasser braucht wenig Energie.", "Vergleiche c von Wasser (4190 J/(kg · K)) mit dem von Metallen. Was folgt daraus?"), WG("Nein, Wasser kann gar nicht erwärmt werden.", "Wasser lässt sich erwärmen. Braucht es dafür viel oder wenig Energie?")], hint: "Wasser hat c = 4190 J/(kg · K). Ist das viel im Vergleich zu Eisen (460 J/(kg · K))?", erklaerung: "Wasser hat eine sehr große spezifische Wärmekapazität: Für 1 kg und 1 K braucht man 4190 J." },
    { frage: "Stimmt die Aussage? „1 kg Eisen wird mit derselben Energie stärker erwärmt als 1 kg Wasser.“", richtig: "Ja, das stimmt.", falsch: [WG("Nein, Wasser wird stärker erwärmt.", "Eisen hat c = 460 J/(kg · K), Wasser 4190 J/(kg · K). Welcher Stoff braucht weniger Energie je Kelvin?"), WG("Nein, beide werden gleich warm.", "Die spezifischen Wärmekapazitäten sind verschieden. Was folgt daraus?")], hint: "Welcher Stoff braucht weniger Energie, um 1 K wärmer zu werden?", erklaerung: "Eisen braucht je Kelvin viel weniger Energie als Wasser. Mit derselben Energie wird es stärker erwärmt." },
    { frage: "Stimmt die Aussage? „Wasser kühlt langsam ab, weil es dabei viel Energie abgibt.“", richtig: "Ja, das stimmt.", falsch: [WG("Nein, Wasser kühlt besonders schnell ab.", "Für jedes Kelvin Abkühlung muss Wasser viel Energie abgeben. Geht das schnell?"), WG("Nein, beim Abkühlen gibt Wasser keine Energie ab.", "Beim Abkühlen sinkt die innere Energie. Wohin geht sie?")], hint: "Wie viel Energie muss Wasser für jedes Kelvin Abkühlung abgeben?", erklaerung: "Wasser muss für jedes Kelvin Abkühlung viel Energie abgeben. Deshalb kühlt es langsam ab." },
    { frage: "Stimmt die Aussage? „Die spezifische Wärmekapazität gibt an, wie heiß ein Stoff ist.“", richtig: "Nein, das gibt die Temperatur an.", falsch: [WG("Ja, das stimmt.", "Wie heiß etwas ist, sagt die Temperatur. Was sagt die spezifische Wärmekapazität?"), WG("Nein, das gibt die Masse an.", "Die Masse sagt, wie schwer etwas ist. Welche Größe sagt, wie heiß es ist?")], hint: "Was gibt die spezifische Wärmekapazität an, was die Temperatur?", erklaerung: "Die Temperatur sagt, wie heiß ein Körper ist. c sagt, wie viel Energie 1 kg für 1 K Erwärmung braucht." },
    { frage: "Stimmt die Aussage? „Eine Wärmflasche mit Wasser bleibt lange warm, weil Wasser viel Energie speichert.“", richtig: "Ja, das stimmt.", falsch: [WG("Nein, Wasser speichert kaum Energie.", "Wasser hat eine sehr große spezifische Wärmekapazität. Was bedeutet das?"), WG("Nein, das liegt nur am Gummi.", "Der Gummi hält nicht lange warm, wenn kein Wasser darin ist. Was macht das Wasser?")], hint: "Was bedeutet eine große spezifische Wärmekapazität fürs Abkühlen?", erklaerung: "Das heiße Wasser hat viel innere Energie und gibt sie langsam ab." },
    { frage: "Stimmt die Aussage? „Sand am Strand wird in der Sonne schneller heiß als das Wasser.“", richtig: "Ja, das stimmt.", falsch: [WG("Nein, das Wasser wird schneller heiß.", "Sand hat c ≈ 800 J/(kg · K), Wasser 4190 J/(kg · K). Was folgt daraus?"), WG("Nein, beide werden gleich schnell heiß.", "Die spezifischen Wärmekapazitäten sind sehr verschieden. Was folgt daraus?")], hint: "Vergleiche die spezifischen Wärmekapazitäten von Sand und Wasser.", erklaerung: "Sand braucht viel weniger Energie je Kelvin als Wasser. Er wird in der Sonne schneller heiß." },
    { frage: "Stimmt die Aussage? „Die Einheit der spezifischen Wärmekapazität ist °C.“", richtig: "Nein, sie ist J/(kg · K).", falsch: [WG("Ja, das stimmt.", "°C ist die Einheit der Temperatur. Wie viel Energie, für welche Masse und welche Erwärmung?"), WG("Nein, sie ist J.", "J ist die Einheit der Energie. Auf welche Masse und welche Erwärmung bezieht sich c?")], hint: "c gibt Energie je Kilogramm und je Kelvin an.", erklaerung: "c gibt an, wie viel Energie 1 kg für 1 K braucht: Einheit J/(kg · K)." },
    { frage: "Stimmt die Aussage? „Zum Erwärmen von 1 kg Wasser um 1 K braucht man etwa 4,2 kJ.“", richtig: "Ja, das stimmt.", falsch: [WG("Nein, man braucht etwa 4,2 J.", "c von Wasser ist 4190 J/(kg · K). Wie viele kJ sind das?"), WG("Nein, man braucht etwa 420 kJ.", "c von Wasser ist 4190 J/(kg · K). Wie viele kJ sind das?")], hint: "c von Wasser ist 4190 J/(kg · K). Wie viele Kilojoule sind das?", erklaerung: "4190 J sind etwa 4,2 kJ. So viel braucht 1 kg Wasser für 1 K." },
  ],
  2: [
    { frage: "Warum nutzt man Wasser im Kühlkreislauf eines Automotors?", richtig: "Es nimmt viel Energie auf.", falsch: [WG("Es wird schnell heiß.", "Ein Kühlmittel soll viel Energie aufnehmen, ohne selbst schnell heiß zu werden. Passt das?"), WG("Es leitet Strom gut.", "Im Kühlkreislauf geht es um Energie aus dem Motor, nicht um Strom. Was kann Wasser besonders gut?")], hint: "Was soll ein Kühlmittel mit der Energie des heißen Motors tun?", erklaerung: "Wasser nimmt wegen seiner großen spezifischen Wärmekapazität viel Energie auf und erwärmt sich dabei nur wenig." },
    { frage: "Warum heizt man Wohnungen oft mit Wasser in den Heizkörpern?", richtig: "Wasser transportiert viel Energie.", falsch: [WG("Wasser kühlt schnell ab.", "Dann käme wenig Energie in der Wohnung an. Was kann Wasser besonders gut?"), WG("Wasser ist leichter als Luft.", "Wasser ist viel schwerer als Luft. Was kann es besonders gut?")], hint: "Wie viel Energie kann 1 kg Wasser bei gleicher Erwärmung aufnehmen und wieder abgeben?", erklaerung: "Heißes Wasser kann viel Energie vom Kessel zu den Heizkörpern bringen und dort abgeben." },
    { frage: "Warum schützen Gärtner Pflanzen in kalten Nächten, indem sie sie mit Wasser besprühen?", richtig: "Das Wasser kühlt nur langsam ab.", falsch: [WG("Das Wasser macht die Luft wärmer als am Tag.", "Wasser erzeugt keine Energie. Was macht es beim Abkühlen?"), WG("Das Wasser stößt die Kälte ab.", "Kälte ist keine Größe, die man abstößt. Wie verhält sich Wasser beim Abkühlen?")], hint: "Wie schnell kühlt Wasser im Vergleich zu Luft und Blättern ab?", erklaerung: "Wasser muss beim Abkühlen viel Energie abgeben. Es kühlt langsam ab und schützt die Pflanze." },
    { frage: "Warum löscht man viele Brände mit Wasser?", richtig: "Es nimmt dem Feuer viel Energie ab.", falsch: [WG("Wasser hat eine kleine Wärmekapazität.", "Wasser hat eine sehr große spezifische Wärmekapazität. Was folgt daraus beim Löschen?"), WG("Wasser brennt nicht, das allein reicht.", "Auch Sand brennt nicht, kühlt aber weniger. Was kann Wasser besonders gut?")], hint: "Was geschieht mit der Energie des Feuers, wenn Wasser darauf trifft?", erklaerung: "Wasser nimmt beim Erwärmen und Verdampfen viel Energie auf und kühlt den Brandherd." },
    { frage: "Warum bleibt ein Gartenteich an heißen Tagen länger kühl als die Steinplatten daneben?", richtig: "Wasser braucht mehr Energie je Kelvin.", falsch: [WG("Wasser bekommt keine Sonnenstrahlung.", "Auch auf den Teich scheint die Sonne. Woran liegt der Unterschied?"), WG("Steine haben keine Wärmekapazität.", "Jeder Stoff hat eine spezifische Wärmekapazität. Welcher hat die größere?")], hint: "Welcher Stoff braucht für 1 K Erwärmung mehr Energie: Wasser oder Stein?", erklaerung: "Wasser braucht je Kilogramm und Kelvin viel mehr Energie als Stein. Bei gleicher Sonne erwärmt es sich weniger." },
    { frage: "Warum nimmt man für eine Wärmflasche Wasser statt Sand?", richtig: "Wasser speichert mehr Energie.", falsch: [WG("Sand ist zu schwer.", "Es geht um die Energie, die gespeichert wird. Welcher Stoff hat die größere spezifische Wärmekapazität?"), WG("Sand wird nicht heiß.", "Sand wird sogar schneller heiß als Wasser. Welcher Stoff speichert aber mehr Energie?")], hint: "Welcher Stoff hat bei gleicher Masse und Temperatur mehr innere Energie?", erklaerung: "Bei gleicher Masse und Erwärmung speichert Wasser etwa fünfmal so viel Energie wie Sand." },
    { frage: "Warum dauert es lange, bis Nudelwasser kocht, während eine leere Pfanne schnell heiß wird?", richtig: "Wasser braucht viel Energie je Kelvin.", falsch: [WG("Die Herdplatte ist beim Topf schwächer.", "Es ist dieselbe Platte. Woran liegt der Unterschied?"), WG("Metall nimmt keine Energie auf.", "Die Pfanne wird ja heiß, sie nimmt also Energie auf. Woran liegt der Unterschied?")], hint: "Vergleiche die spezifischen Wärmekapazitäten von Wasser und Metall.", erklaerung: "Wasser braucht für jedes Kelvin viel mehr Energie als das Metall der Pfanne." },
    { frage: "Warum nutzt man Wasser in Solaranlagen auf Dächern?", richtig: "Es kann viel Energie aufnehmen.", falsch: [WG("Es kühlt schnell wieder ab.", "Dann würde es die Energie gleich wieder abgeben. Was kann Wasser besonders gut?"), WG("Es erzeugt selbst Strom.", "Wasser erzeugt keinen Strom. Was kann es mit der Energie der Sonne tun?")], hint: "Was soll das Wasser mit der Energie der Sonne tun?", erklaerung: "Wasser nimmt viel Energie aus der Sonnenstrahlung auf und kann sie im Speicher lange halten." },
  ],
  3: [
    { frage: "Warum sind Sommer am Meer meist kühler als im Landesinneren?", richtig: "Das Meer erwärmt sich langsam.", falsch: [WG("Am Meer scheint die Sonne weniger.", "Die Sonne scheint am Meer genauso. Woran liegt der Unterschied?"), WG("Das Meer gibt Kälte ab.", "Kälte ist keine Größe der Physik. Wie verhält sich das Meer beim Erwärmen?")], hint: "Wie viel Energie braucht das Meerwasser, um wärmer zu werden?", erklaerung: "Das Meer braucht viel Energie, um wärmer zu werden. Es bleibt im Sommer kühl und kühlt die Luft an der Küste." },
    { frage: "Warum sind Winter am Meer meist milder als im Landesinneren?", richtig: "Das Meer kühlt nur langsam ab.", falsch: [WG("Das Meer erzeugt Wärme.", "Das Meer hat keine eigene Energiequelle. Was gibt es im Winter ab?"), WG("Am Meer scheint im Winter mehr Sonne.", "Die Sonne scheint im Winter nicht stärker. Woran liegt der Unterschied?")], hint: "Das Meer hat im Sommer viel Energie aufgenommen. Wie schnell gibt es sie ab?", erklaerung: "Das Meer gibt seine im Sommer aufgenommene Energie langsam ab und wärmt im Winter die Luft an der Küste." },
    { frage: "Warum sind die Temperaturunterschiede zwischen Tag und Nacht in der Wüste besonders groß?", richtig: "Sand und Luft haben wenig Wasser.", falsch: [WG("In der Wüste gibt es keine Sonne.", "In der Wüste scheint die Sonne sehr stark. Woran liegt der große Unterschied?"), WG("Sand hat die größte Wärmekapazität.", "Sand hat eine viel kleinere spezifische Wärmekapazität als Wasser. Was folgt daraus?")], hint: "Was fehlt in der Wüste, das sonst Temperaturschwankungen ausgleicht?", erklaerung: "Ohne Wasser erwärmen sich Sand und Luft am Tag schnell und kühlen nachts schnell ab." },
    { frage: "Warum weht an der Küste tagsüber oft ein Wind vom Meer zum Land?", richtig: "Das Land wird schneller warm als das Meer.", falsch: [WG("Das Meer wird schneller warm als das Land.", "Wasser braucht viel Energie je Kelvin. Was wird bei gleicher Sonne schneller warm?"), WG("Das Meer stößt die Luft ab.", "Das Meer stößt nichts ab. Wo wird die Luft wärmer und steigt auf?")], hint: "Was wird in der Sonne schneller warm, Land oder Meer? Was macht die warme Luft darüber?", erklaerung: "Das Land erwärmt sich schneller, die Luft darüber steigt auf. Kühlere Luft vom Meer strömt nach." },
    { frage: "Warum frieren große Seen im Winter später zu als kleine Pfützen?", richtig: "Viel Wasser muss viel Energie abgeben.", falsch: [WG("Große Seen bekommen mehr Sonne.", "Im Winter scheint auf beide gleich wenig Sonne. Woran liegt der Unterschied?"), WG("Pfützen haben eine größere Wärmekapazität.", "Gleicher Stoff, aber die Masse ist sehr verschieden. Was folgt daraus?")], hint: "Wie viel Energie muss ein großer See abgeben, bis er gefriert, im Vergleich zu einer Pfütze?", erklaerung: "Der See hat sehr viel Masse. Bis er abkühlt und gefriert, muss er viel mehr Energie abgeben als die Pfütze." },
    { frage: "Inseln im Meer haben ein ausgeglichenes Klima. Warum?", richtig: "Das umgebende Wasser gleicht aus.", falsch: [WG("Auf Inseln gibt es keine Jahreszeiten, weil die Sonne dort anders scheint.", "Die Sonne scheint dort nicht grundsätzlich anders. Was umgibt die Insel?"), WG("Inseln haben besonders viel Wind.", "Wind allein gleicht Temperaturen nicht aus. Was umgibt die Insel?")], hint: "Was umgibt eine Insel, und wie verhält es sich beim Erwärmen und Abkühlen?", erklaerung: "Das Meer um die Insel erwärmt sich im Sommer langsam und kühlt im Winter langsam ab. Es gleicht die Temperatur aus." },
    { frage: "Ein Ort am Meer und ein Ort im Inland liegen gleich weit im Norden. Wo ist der Unterschied zwischen Sommer und Winter größer?", richtig: "Im Inland.", falsch: [WG("Am Meer.", "Das Meer erwärmt sich langsam und kühlt langsam ab. Wo schwankt die Temperatur dann stärker?"), WG("An beiden Orten gleich.", "Am Meer wirkt das Wasser ausgleichend. Ist der Unterschied dann gleich?")], hint: "Wo fehlt das ausgleichende Wasser?", erklaerung: "Im Inland fehlt das ausgleichende Meer. Sommer und Winter unterscheiden sich dort stärker." },
    { frage: "Warum kühlt die Luft über einem See nachts weniger ab als über einem Feld?", richtig: "Der See gibt nachts Energie ab.", falsch: [WG("Der See erzeugt nachts Wärme.", "Der See hat keine Energiequelle. Woher hat er die Energie, die er abgibt?"), WG("Über dem See weht kein Wind.", "Der Wind ist nicht der Grund. Was hat der See am Tag aufgenommen?")], hint: "Was hat der See am Tag aufgenommen, und wie schnell gibt er es ab?", erklaerung: "Der See hat am Tag viel Energie aufgenommen und gibt sie nachts langsam an die Luft ab." },
  ],
};

function waermekapazitaetWasser(level: Level, rng: Rng): Gen {
  return fragen(WASSER_WAERME[level], rng, 2);
}

function mischtemperatur(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const T1 = pick(rng, [5, 10, 15, 20]);
    const T2 = T1 + pick(rng, [20, 25, 30, 35, 40, 45, 50]);
    const m = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5]);
    return rechne({
      kontext: `mischtemperatur 1 ${T1}-${T2}`,
      aufgabe: `${zahl(m)} kg Wasser mit ${zahl(T1)} °C werden mit ${zahl(m)} kg Wasser mit ${zahl(T2)} °C gemischt. Wie groß ist die Mischtemperatur?`,
      gegeben: [G("m1", "Masse 1", m, "kg"), G("T1", "Temperatur 1", T1, "°C"), G("m2", "Masse 2", m, "kg"), G("T2", "Temperatur 2", T2, "°C")],
      gesucht: ["T", "Mischtemperatur", "°C"],
      formel: F9("T = (m_1 \\cdot T_1 + m_2 \\cdot T_2)/(m_1 + m_2)", "(m1*T1 + m2*T2)/(m1 + m2)", ["T", "m1", "T1", "m2", "T2"], [
        vertauscht("T = (T_1 - T_2)/2", "Die Mischtemperatur liegt zwischen den beiden Temperaturen."),
        vertauscht("T = (m_1 \\cdot T_1 - m_2 \\cdot T_2)/(m_1 + m_2)", "Die Temperaturen werden addiert, nicht subtrahiert."),
      ], undefined, "Die Mischtemperatur liegt zwischen den beiden Temperaturen."),
      antwort: "Die Mischtemperatur beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const T1 = pick(rng, [10, 15, 20]);
    const T2 = T1 + pick(rng, [25, 30, 35, 40, 45, 50]);
    const m1 = pick(rng, [1, 1.5, 2, 3]);
    const m2 = pick(rng, [2, 2.5, 3, 4, 5]);
    return rechne({
      kontext: `mischtemperatur 2 ${m1}-${m2}`,
      aufgabe: `${zahl(m1)} kg Wasser mit ${zahl(T1)} °C werden mit ${zahl(m2)} kg Wasser mit ${zahl(T2)} °C gemischt. Wie groß ist die Mischtemperatur?`,
      gegeben: [G("m1", "Masse 1", m1, "kg"), G("T1", "Temperatur 1", T1, "°C"), G("m2", "Masse 2", m2, "kg"), G("T2", "Temperatur 2", T2, "°C")],
      gesucht: ["T", "Mischtemperatur", "°C"],
      formel: F9("T = (m_1 \\cdot T_1 + m_2 \\cdot T_2)/(m_1 + m_2)", "(m1*T1 + m2*T2)/(m1 + m2)", ["T", "m1", "T1", "m2", "T2"], [
        vertauscht("T = (T_1 + T_2)/2", "Das ist nur bei gleichen Massen richtig."),
        vertauscht("T = (m_1 \\cdot T_1 + m_2 \\cdot T_2)/(m_1 - m_2)", "Die Massen werden addiert, nicht subtrahiert."),
      ], undefined, "Die Mischtemperatur liegt zwischen den beiden Temperaturen."),
      antwort: "Die Mischtemperatur beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const T1 = pick(rng, [10, 15, 20]);
  const T2 = pick(rng, [60, 70, 80, 90]);
  const m1 = pick(rng, [1, 1.5, 2, 3]);
  const Tm = pick(rng, [30, 35, 40, 45, 50, 55, 60]);
  const m2 = (m1 * (Tm - T1)) / (T2 - T1);
  return rechne({
    kontext: `mischtemperatur 3 ${Tm}`,
    aufgabe: `${zahl(m1)} kg Wasser mit ${zahl(T1)} °C werden mit ${zahl(m2)} kg Wasser mit ${zahl(T2)} °C gemischt. Die Mischtemperatur soll ${zahl(Tm)} °C sein. Wie viel Masse muss die warme Portion sein?`,
    gegeben: [G("m1", "kalte Masse", m1, "kg"), G("T1", "kalte Temperatur", T1, "°C"), G("T2", "warme Temperatur", T2, "°C"), G("T", "Mischtemperatur", Tm, "°C")],
    gesucht: ["m2", "warme Masse", "kg"],
    formel: F9("T = (m_1 \\cdot T_1 + m_2 \\cdot T_2)/(m_1 + m_2)", "(m1*T1 + m2*T2)/(m1 + m2)", ["T", "m1", "T1", "m2", "T2"], [
      vertauscht("m_2 = m_1 \\cdot (T_2 - T)/(T - T_1)", "Die warme Masse ist der Quotient."),
      vertauscht("m_2 = m_1 \\cdot (T - T_1) \\cdot (T_2 - T)", "Die warme Masse ist der Quotient."),
    ], "m1*(T - T1)/(T2 - T)", "Welche Energie gibt das warme Wasser ab, welche nimmt das kalte auf?"),
    antwort: "Die warme Masse beträgt {wert}.",
    zusammen: true,
  }, level, rng);
}

function elektroErwaermung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const m = pick(rng, [0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3]);
    const dT = pick(rng, [15, 20, 25, 30, 35, 40, 45, 50, 60]);
    const P = pick(rng, [1000, 1500, 1800, 2000, 2200, 2400, 2500, 3000]);
    return rechne({
      kontext: `elektro-erwaermung 1 ${m}-${dT}-${P}`,
      aufgabe: `${zahl(m)} kg Wasser sollen um ${zahl(dT)} K erwärmt werden. Der Tauchsieder hat ${zahl(P)} W. Wie lange dauert das?`,
      gegeben: [G("c", "Wärmekapazität", 4190, "J/(kg*K)"), G("m", "Masse", m, "kg"), G("ΔT", "Temperaturänderung", dT, "K"), G("P", "Leistung", P, "W")],
      gesucht: ["t", "Zeit", "s"],
      formel: F9("t = c \\cdot m \\cdot ΔT / P", "c*m*ΔT/P", ["t", "c", "m", "ΔT", "P"], [
        vertauscht("t = P / (c \\cdot m \\cdot ΔT)", "Die Zeit ist die Energie geteilt durch die Leistung."),
        vertauscht("t = c \\cdot m \\cdot ΔT \\cdot P", "Die Zeit ist die Energie geteilt durch die Leistung."),
      ], undefined, "Die Zeit ist die benötigte Energie geteilt durch die Leistung."),
      antwort: "Die Zeit beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const m = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]);
    const dT = pick(rng, [15, 20, 25, 30, 40, 50]);
    const P = pick(rng, [1000, 1500, 2000, 2500, 3000]);
    const eta = pick(rng, [60, 70, 75, 80, 85, 90]);
    return rechne({
      kontext: `elektro-erwaermung 2 ${m}-${dT}-${P}-${eta}`,
      aufgabe: `${zahl(m)} kg Wasser sollen um ${zahl(dT)} K erwärmt werden. Der Tauchsieder hat ${zahl(P)} W und einen Wirkungsgrad von ${zahl(eta)} %. Wie lange dauert das?`,
      gegeben: [G("c", "Wärmekapazität", 4190, "J/(kg*K)"), G("m", "Masse", m, "kg"), G("ΔT", "Temperaturänderung", dT, "K"), G("P", "Leistung", P, "W"), G("η", "Wirkungsgrad", eta / 100, "")],
      gesucht: ["t", "Zeit", "s"],
      formel: F9("t = c \\cdot m \\cdot ΔT / (P \\cdot η)", "c*m*ΔT/(P*η)", ["t", "c", "m", "ΔT", "P", "η"], [
        vertauscht("t = c \\cdot m \\cdot ΔT / P", "Der Wirkungsgrad muss berücksichtigt werden."),
        vertauscht("t = c \\cdot m \\cdot ΔT \\cdot P / η", "Die Zeit ist die Energie geteilt durch die nutzbare Leistung."),
      ], undefined, "Dauert das Erwärmen mit einem stärkeren Gerät länger oder kürzer? Und mit mehr Wasser?"),
      antwort: "Die Zeit beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const m = pick(rng, [0.4, 0.5, 0.6, 0.75, 0.8, 1, 1.2, 1.5, 2, 2.5]);
  const P = pick(rng, [500, 800, 1000, 1200, 1500, 1800, 2000, 2200, 2400, 2500, 3000]);
  return aufg(messreihe({
    aufgabe: `Ein Tauchsieder mit ${zahl(P)} W erwärmt ${zahl(m)} kg Wasser. Die Temperatur wird gegen die Zeit aufgetragen.`,
    stufe: 3,
    x: { symbol: "t", name: "Zeit", einheit: "s" },
    y: { symbol: "T", name: "Temperatur", einheit: "°C" },
    xs: [60, 120, 180, 240, 300],
    modell: "linear",
    params: [P / (4190 * m), 20],
    rauschen: 0.001,
    punkteSelbst: 4,
    steigung: { einheit: "K/s", symbol: "k" },
    deutung: {
      frage: "Was bedeutet die Steigung?",
      richtig: "Die Steigung ist die Temperaturänderung pro Sekunde.",
      falsch: [
        { text: "Die Steigung ist die Leistung.", grund: "Die Leistung ist der Kehrwert von c·m·Steigung." },
        { text: "Die Steigung ist die Temperatur.", grund: "Die Temperatur steht auf der senkrechten Achse." },
      ],
    },
    ergebnis: { symbol: "c", name: "spezifische Wärmekapazität", einheit: "J/(kg*K)", aus: (k) => P / (m * k), formel: "c = P/(m·k)", relTolerance: 0.03 },
  }, rng));
}

/** waermekapazitaet-versuch (Katalog 1.6): Stufe 1 Messgrößen und Geräte zuordnen, Stufe 2 Messwerte auswerten und c bestimmen,
 *  Stufe 3 Abweichung vom Tabellenwert durch Energieabgabe an Gefäß und Umgebung begründen */
const WAERME_VERSUCH_PLANEN: Frage[] = [
  { frage: "Mit welchem Gerät misst man im Versuch die Masse des Wassers?", richtig: "Mit einer Waage.", falsch: [WG("Mit einem Thermometer.", "Ein Thermometer misst die Temperatur. Welches Gerät zeigt die Masse?"), WG("Mit dem Energiemessgerät.", "Das Energiemessgerät misst die zugeführte Energie. Welches Gerät zeigt die Masse?")], hint: "In welcher Einheit gibt man die Masse an, und welches Gerät zeigt sie?", erklaerung: "Die Masse des Wassers wird vor dem Versuch mit einer Waage bestimmt." },
  { frage: "Mit welchem Gerät misst man die Temperaturerhöhung des Wassers?", richtig: "Mit einem Thermometer.", falsch: [WG("Mit einer Waage.", "Die Waage misst die Masse. Welches Gerät misst die Temperatur?"), WG("Mit einer Stoppuhr.", "Die Stoppuhr misst die Zeit. Welches Gerät misst die Temperatur?")], hint: "Welches Gerät zeigt eine Temperatur an?", erklaerung: "Die Anfangs- und Endtemperatur liest man am Thermometer ab. Daraus ergibt sich ΔT." },
  { frage: "Welche drei Größen braucht man, um c zu bestimmen?", richtig: "Energie, Masse und Temperaturänderung.", falsch: [WG("Energie, Volumen und Zeit.", "c gibt Energie je Kilogramm und Kelvin an. Welche Größen gehören dazu?"), WG("Masse, Zeit und Stromstärke.", "c gibt Energie je Kilogramm und Kelvin an. Welche Größen gehören dazu?")], hint: "c gibt an, wie viel Energie 1 kg für 1 K braucht. Welche Größen stecken darin?", erklaerung: "Man braucht die zugeführte Energie, die Masse des Wassers und die Temperaturänderung: c = ΔE : (m · ΔT)." },
  { frage: "Womit wird im Versuch die zugeführte Energie gemessen?", richtig: "Mit einem Energiemessgerät.", falsch: [WG("Mit einem Thermometer.", "Das Thermometer zeigt die Temperatur. Womit misst man die Energie, die der Tauchsieder abgibt?"), WG("Mit einer Waage.", "Die Waage zeigt die Masse. Womit misst man die Energie?")], hint: "Der Tauchsieder bekommt elektrische Energie. Womit kann man sie messen?", erklaerung: "Ein Energiemessgerät (zum Beispiel das Mobile CASSY) misst die elektrische Energie, die der Tauchsieder bekommt." },
  { frage: "Warum rührt man das Wasser während des Versuchs um?", richtig: "Damit es überall gleich warm ist.", falsch: [WG("Damit es schneller kocht.", "Es soll nicht kochen. Was soll das Thermometer messen?"), WG("Damit weniger Energie nötig ist.", "Rühren spart keine Energie. Was soll das Thermometer messen?")], hint: "Das Thermometer misst an einer Stelle. Was soll es messen?", erklaerung: "Ohne Rühren wäre das Wasser oben wärmer als unten. Das Thermometer zeigte dann nicht die Temperatur des ganzen Wassers." },
  { frage: "Warum nimmt man für den Versuch ein gut isoliertes Gefäß?", richtig: "Damit wenig Energie nach außen geht.", falsch: [WG("Damit das Wasser schwerer wird.", "Die Isolierung ändert die Masse nicht. Was soll sie verhindern?"), WG("Damit das Thermometer hineinpasst.", "Das passt auch in ein Glas. Was soll die Isolierung verhindern?")], hint: "Was geschieht mit Energie, die aus dem Gefäß nach außen geht?", erklaerung: "Die zugeführte Energie soll möglichst ganz im Wasser bleiben. Ein isoliertes Gefäß gibt wenig an die Umgebung ab." },
  { frage: "Welche Größe muss man vor dem Einschalten des Tauchsieders ablesen?", richtig: "Die Anfangstemperatur.", falsch: [WG("Die Endtemperatur.", "Die Endtemperatur gibt es erst nach dem Heizen. Was braucht man zu Beginn für ΔT?"), WG("Nur die Raumtemperatur.", "Für ΔT braucht man die Temperatur des Wassers selbst. Welche zu Beginn?")], hint: "ΔT ist die Differenz zweier Temperaturen. Welche liest man vor dem Heizen ab?", erklaerung: "Vor dem Heizen liest man die Anfangstemperatur ab, nach dem Heizen die Endtemperatur. Die Differenz ist ΔT." },
  { frage: "Wie bestimmt man die Masse des Wassers am genauesten?", richtig: "Gefäß leer und voll wiegen.", falsch: [WG("Nur das volle Gefäß wiegen.", "Dann zählt das Gefäß mit. Wie bekommt man nur die Masse des Wassers?"), WG("Das Wasser nach dem Versuch schätzen.", "Schätzen ist ungenau. Wie bekommt man die Masse genau?")], hint: "Wie bekommt man nur die Masse des Wassers ohne das Gefäß?", erklaerung: "Man wiegt das Gefäß leer und mit Wasser. Die Differenz ist die Masse des Wassers." },
];
const WAERME_VERSUCH_FEHLER: Frage[] = [
  { frage: "Im Versuch kommt für Wasser c = 4500 J/(kg · K) heraus, der Tabellenwert ist 4190 J/(kg · K). Was ist der wahrscheinlichste Grund?", richtig: "Gefäß und Umgebung bekommen Energie mit.", falsch: [WG("Das Wasser nimmt Energie aus dem Raum auf.", "Das warme Wasser ist wärmer als der Raum. In welche Richtung fließt dann Energie?"), WG("Die Masse des Wassers wurde größer.", "Beim Erwärmen bleibt die Masse gleich. Wohin geht ein Teil der Energie?")], hint: "Landet die ganze gemessene Energie im Wasser?", erklaerung: "Ein Teil der Energie erwärmt Gefäß, Rührer und Luft. Man rechnet mit zu viel Energie für das Wasser, c kommt zu groß heraus." },
  { frage: "Warum kommt im Versuch meist ein zu großer Wert für c heraus?", richtig: "Ein Teil der Energie erwärmt nicht das Wasser.", falsch: [WG("Das Thermometer zeigt immer zu viel an.", "Ein gutes Thermometer misst richtig. Wo bleibt ein Teil der Energie?"), WG("Wasser wird beim Erwärmen leichter.", "Die Masse bleibt gleich. Wo bleibt ein Teil der Energie?")], hint: "Wohin geht die gemessene Energie außer ins Wasser?", erklaerung: "Gefäß, Tauchsieder und Luft werden mit erwärmt. Diese Energie wird mitgemessen, aber dem Wasser zugerechnet." },
  { frage: "Wie kann man die Abweichung vom Tabellenwert verkleinern?", richtig: "Ein Gefäß mit Deckel und Isolierung nehmen.", falsch: [WG("Das Wasser stärker erhitzen.", "Bei größerem Temperaturunterschied zur Umgebung geht mehr Energie nach außen. Hilft das?"), WG("Weniger Wasser nehmen.", "Dann fällt die Energie fürs Gefäß noch stärker ins Gewicht. Hilft das?")], hint: "Was verringert die Energieabgabe an die Umgebung?", erklaerung: "Deckel und Isolierung verringern die Energieabgabe an die Umgebung. Der Messwert kommt dem Tabellenwert näher." },
  { frage: "Das Thermometer wird abgelesen, bevor sich das Wasser gut durchmischt hat. Was ist die Folge?", richtig: "ΔT ist ungenau gemessen.", falsch: [WG("Die Masse wird falsch.", "Das Ablesen ändert die Masse nicht. Welche Größe ist dann ungenau?"), WG("Die Energie wird größer.", "Das Ablesen ändert die zugeführte Energie nicht. Welche Größe ist dann ungenau?")], hint: "Welche Größe liest man am Thermometer ab?", erklaerung: "Ohne Durchmischen zeigt das Thermometer nicht die mittlere Temperatur. ΔT und damit c werden ungenau." },
  { frage: "Was ist eine systematische Abweichung in diesem Versuch?", richtig: "Energieabgabe an die Umgebung.", falsch: [WG("Ein einmaliger Ablesefehler.", "Ein einmaliger Fehler ist zufällig. Was verfälscht jede Messung in dieselbe Richtung?"), WG("Ein Schreibfehler im Heft.", "Das ist ein Versehen, keine Abweichung des Verfahrens. Was verfälscht jede Messung in dieselbe Richtung?")], hint: "Eine systematische Abweichung verfälscht jede Messung in dieselbe Richtung.", erklaerung: "Die Energieabgabe an Gefäß und Umgebung geschieht bei jeder Messung und macht c jedes Mal zu groß." },
  { frage: "Warum sollte man das Wasser nicht bis zum Sieden erhitzen?", richtig: "Beim Verdampfen bleibt T gleich.", falsch: [WG("Weil das Thermometer dann schmilzt.", "Ein Laborthermometer hält 100 °C aus. Was geschieht mit der Temperatur beim Sieden?"), WG("Weil Wasser dann keine Energie mehr aufnimmt.", "Beim Sieden nimmt es weiter Energie auf. Was geschieht dabei mit der Temperatur?")], hint: "Was geschieht mit der Temperatur, während Wasser siedet?", erklaerung: "Beim Sieden steigt die Temperatur nicht weiter, die Energie geht ins Verdampfen. Dann gilt ΔE = c · m · ΔT nicht mehr." },
  { frage: "Zwei Gruppen messen 4400 J/(kg · K) und 4800 J/(kg · K). Welche hat wahrscheinlich besser isoliert?", richtig: "Die Gruppe mit 4400 J/(kg · K).", falsch: [WG("Die Gruppe mit 4800 J/(kg · K).", "Je mehr Energie nach außen geht, desto größer wird der Messwert. Welcher Wert liegt näher am Tabellenwert?"), WG("Beide gleich gut.", "Die Werte sind verschieden. Welcher liegt näher am Tabellenwert 4190 J/(kg · K)?")], hint: "Welcher Wert liegt näher am Tabellenwert 4190 J/(kg · K)?", erklaerung: "Weniger Energieabgabe heißt kleinere Abweichung. 4400 J/(kg · K) liegt näher am Tabellenwert." },
  { frage: "Warum misst man die Energie elektrisch und nicht mit einer Kerzenflamme?", richtig: "Elektrische Energie lässt sich genau messen.", falsch: [WG("Kerzen geben keine Energie ab.", "Kerzen geben viel Energie ab. Warum ist sie schwer zu messen?"), WG("Flammen machen Wasser schwerer.", "Die Masse ändert sich nicht. Was ist bei der Flamme das Problem?")], hint: "Bei welcher Quelle weiß man genau, wie viel Energie ins Wasser geht?", erklaerung: "Beim Tauchsieder misst ein Messgerät die elektrische Energie genau. Bei einer Flamme geht viel Energie an der Seite vorbei." },
];

function waermekapazitaetVersuch(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return fragen(WAERME_VERSUCH_PLANEN, rng, 2);
  }
  if (level === 2) {
    const m = pick(rng, [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.5]);
    const T1 = pick(rng, [18, 19, 20, 21, 22]);
    const dT = pick(rng, [8, 10, 12, 14, 15, 16, 18, 20]);
    const T2 = T1 + dT;
    const cExp = pick(rng, [4350, 4400, 4450, 4500, 4550, 4600]);
    const E = Math.round(cExp * m * dT);
    const cCalc = Math.round(E / (m * dT));
    return {
      intro: [{ t: "text", parts: [
        `Im Schülerversuch wird die spezifische Wärmekapazität von Wasser mit einem Tauchsieder und dem Mobile CASSY ermittelt.`,
        `Eingefüllte Wassermasse: $m = ${zahl(m)}\\,\\mathsf{kg}$.`,
        `Anfangstemperatur: $T_1 = ${zahl(T1)}\\,^\\circ\\mathsf{C}$, Endtemperatur: $T_2 = ${zahl(T2)}\\,^\\circ\\mathsf{C}$.`,
        `Das Mobile CASSY misst während des Heizvorgangs eine übertragene elektrische Energie von $E = ${zahl(E)}\\,\\mathsf{J}$.`,
      ] }],
      steps: [
        schritt("Berechne die gemessene Temperaturerhöhung ΔT.", [zahlFeld(dT, "K", { label: "$\\Delta T =$" })], "Wie groß ist der Unterschied zwischen End- und Anfangstemperatur?", `Die Temperaturänderung beträgt ${zahl(dT)} K.`),
        schritt("Berechne aus den Messwerten die spezifische Wärmekapazität c.", [zahlFeld(cCalc, "J/(kg·K)", { label: "$c =$", relTolerance: 0.03 })], "c gibt die Energie je Kilogramm und je Kelvin an. Durch welche Größen teilst du die Energie?", `Der experimentelle Wert beträgt ${zahl(cCalc)} J/(kg·K).`),
      ],
      context: `waermekapazitaet-versuch 2 ${m}-${T1}-${dT}-${cExp}`,
    };
  }
  return fragen(WAERME_VERSUCH_FEHLER, rng, 2);
}

// ---------------------------------------------------------------------------
// 1.7 Wechsel der Aggregatzustände

const PHASEN_L1: KorbKarte[] = [
  { text: "Eis wird zu Wasser.", korb: 0 }, { text: "Wachs wird in der Kerzenflamme flüssig.", korb: 0 }, { text: "Butter wird in der Pfanne flüssig.", korb: 0 },
  { text: "Wasser wird im Gefrierfach zu Eis.", korb: 1 }, { text: "Lava wird fest.", korb: 1 }, { text: "Flüssiges Zinn wird fest.", korb: 1 },
  { text: "Wasser kocht im Topf.", korb: 2 }, { text: "Eine Pfütze trocknet in der Sonne.", korb: 2 }, { text: "Nasse Wäsche trocknet.", korb: 2 },
  { text: "Morgens bildet sich Tau auf dem Gras.", korb: 3 }, { text: "Ein kaltes Glas beschlägt.", korb: 3 }, { text: "Der Spiegel im Bad beschlägt.", korb: 3 },
];
const PHASEN_L2: KorbKarte[] = [
  { text: "Schmelzen", korb: 0 }, { text: "Verdampfen", korb: 0 }, { text: "Sublimieren", korb: 0 },
  { text: "Erstarren", korb: 1 }, { text: "Kondensieren", korb: 1 }, { text: "Resublimieren", korb: 1 },
  { text: "Eis schmilzt", korb: 0 }, { text: "Wasser siedet", korb: 0 }, { text: "Trockeneis wird gasförmig", korb: 0 },
  { text: "Wasser gefriert", korb: 1 }, { text: "Tau bildet sich", korb: 1 }, { text: "Raureif bildet sich", korb: 1 },
];
/** phasen-uebergang-richtung Stufe 3: Übergänge im Alltag deuten */
const PHASEN_L3: Frage[] = [
  { frage: "Morgens liegt Tau auf dem Gras. Welcher Übergang ist das, und was geschieht mit der Energie?", richtig: "Kondensieren, Energie wird abgegeben.", falsch: [WG("Verdampfen, Energie wird aufgenommen.", "Der Tau entsteht aus Wasserdampf der Luft. Wird aus Gas Flüssigkeit oder umgekehrt?"), WG("Kondensieren, Energie wird aufgenommen.", "Beim Kondensieren werden die Teilchen wieder enger gebunden. Wird dabei Energie aufgenommen oder abgegeben?")], hint: "Aus welchem Zustand wird der Tau, und in welchen?", erklaerung: "Wasserdampf aus der Luft kondensiert auf dem kühlen Gras. Dabei gibt er Energie ab." },
  { frage: "Nasse Wäsche trocknet auf der Leine. Was geschieht?", richtig: "Wasser verdampft und nimmt Energie auf.", falsch: [WG("Wasser kondensiert und gibt Energie ab.", "Das Wasser verschwindet aus der Wäsche in die Luft. Wird aus Flüssigkeit Gas oder umgekehrt?"), WG("Wasser verdampft und gibt Energie ab.", "Beim Verdampfen lösen sich die Teilchen voneinander. Braucht das Energie oder wird welche frei?")], hint: "Wohin geht das Wasser aus der Wäsche, und in welchem Zustand?", erklaerung: "Das Wasser verdampft in die Luft. Dafür nimmt es Energie aus der Umgebung auf." },
  { frage: "An einem kalten Wintermorgen sind die Autoscheiben mit Raureif bedeckt. Was ist geschehen?", richtig: "Dampf ist direkt fest geworden.", falsch: [WG("Eis ist zu Dampf geworden.", "Der Raureif ist neu auf der Scheibe entstanden. Woraus ist er entstanden?"), WG("Regen ist gefroren.", "Es hat nicht geregnet. Woraus ist der Raureif entstanden?")], hint: "Woraus entsteht Raureif, wenn es nicht geregnet hat?", erklaerung: "Wasserdampf aus der Luft wird direkt zu Eis (Resublimieren) und gibt dabei Energie ab." },
  { frage: "Nach dem Schwimmen friert man im Wind, obwohl die Luft warm ist. Warum?", richtig: "Verdunstendes Wasser entzieht Energie.", falsch: [WG("Der Wind bringt Kälte mit.", "Kälte ist keine Größe der Physik. Was geschieht mit dem Wasser auf der Haut?"), WG("Das Wasser gibt Energie an die Haut ab.", "Die Haut kühlt ab. Gibt das Wasser Energie ab oder nimmt es welche auf?")], hint: "Was geschieht mit dem Wasser auf der Haut im Wind?", erklaerung: "Das Wasser auf der Haut verdunstet. Dafür nimmt es Energie von der Haut auf, man friert." },
  { frage: "Der Spiegel beschlägt beim Duschen. Was geschieht am Spiegel?", richtig: "Dampf kondensiert, gibt Energie ab.", falsch: [WG("Wasser verdampft am Spiegel.", "Auf dem Spiegel bilden sich Tropfen. Wird aus Gas Flüssigkeit oder umgekehrt?"), WG("Der Spiegel schmilzt leicht.", "Glas schmilzt bei Duschtemperaturen nicht. Woher kommen die Tropfen?")], hint: "Woher kommen die Tropfen auf dem kühlen Spiegel?", erklaerung: "Warmer Wasserdampf kondensiert am kühleren Spiegel und gibt dabei Energie an ihn ab." },
  { frage: "Im Winter streut man Salz, und das Eis auf der Straße wird flüssig. Welcher Übergang ist das?", richtig: "Schmelzen.", falsch: [WG("Erstarren.", "Aus dem Eis wird Flüssigkeit. Ist das Erstarren?"), WG("Verdampfen.", "Es entsteht Flüssigkeit, kein Gas. Wie heißt der Übergang von fest zu flüssig?")], hint: "Aus welchem Zustand wird welcher?", erklaerung: "Das Eis wird flüssig: Es schmilzt. Dazu nimmt es Energie auf." },
  { frage: "Ein Eiswürfel liegt in einer Schale und ist nach einer Stunde Wasser. Woher kam die Energie?", richtig: "Aus der wärmeren Umgebung.", falsch: [WG("Aus dem Eis selbst.", "Zum Schmelzen braucht das Eis Energie. Kann es sie sich selbst geben?"), WG("Aus der Kälte des Eises.", "Kälte ist keine Größe der Physik. Woher kommt die Energie zum Schmelzen?")], hint: "Ist die Umgebung wärmer oder kälter als das Eis?", erklaerung: "Die wärmere Luft und die Schale übertragen Energie auf das Eis. Damit schmilzt es." },
  { frage: "In einem Tonkrug bleibt Wasser kühl, weil ständig etwas Wasser durch die Wand sickert und außen verdunstet. Warum?", richtig: "Verdunsten entzieht dem Krug Energie.", falsch: [WG("Die Verdunstung gibt Energie an den Krug ab.", "Beim Verdunsten lösen sich die Teilchen. Wird dabei Energie aufgenommen oder abgegeben?"), WG("Der Ton erzeugt Kälte.", "Kälte ist keine Größe der Physik. Was geschieht an der Außenwand?")], hint: "Was braucht das Wasser, um außen zu verdunsten? Woher bekommt es das?", erklaerung: "Das außen verdunstende Wasser nimmt Energie vom Krug und vom Wasser darin auf. Das Wasser bleibt kühl." },
];

function phasenUebergangRichtung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = koerbe(rng, ["Schmelzen", "Erstarren", "Verdampfen", "Kondensieren"], PHASEN_L1, 6);
    return {
      intro: [{ t: "text", parts: ["Ordne jedem Vorgang den passenden Phasenübergang zu."] }],
      steps: [schritt("Ordne zu.", [k], "Von welchem Zustand in welchen geht der Stoff über: fest, flüssig oder gasförmig?", "Schmelzen: fest zu flüssig. Erstarren: flüssig zu fest. Verdampfen: flüssig zu gasförmig. Kondensieren: gasförmig zu flüssig.")],
      context: `phasen-richtung 1 ${k.left.join("|")}`,
    };
  }
  if (level === 2) {
    const k = koerbe(rng, ["nimmt Energie auf", "gibt Energie ab"], PHASEN_L2, 6);
    return {
      intro: [{ t: "text", parts: ["Ordne jedem Phasenübergang zu, ob Energie aufgenommen oder abgegeben wird."] }],
      steps: [schritt("Ordne zu.", [k], "Werden die Teilchen beim Übergang voneinander gelöst oder enger aneinander gebunden? Wofür braucht man Energie?", "Aufnehmen: Schmelzen, Verdampfen, Sublimieren. Abgeben: Erstarren, Kondensieren, Resublimieren.")],
      context: `phasen-richtung 2 ${k.left.join("|")}`,
    };
  }
  return fragen(PHASEN_L3, rng, 2);
}

/** phasen-teilchenmodell (Katalog 1.7): Stufe 1 Teilchenbild zum Zustand, Stufe 2 warum T beim Schmelzen konstant bleibt, Stufe 3 innere Energie getrennt von Temperatur */
const PHASEN_TEILCHEN: Record<Level, Frage[]> = {
  1: [
    { frage: "Welche Beschreibung passt zu den Teilchen eines festen Körpers?", richtig: "Dicht, geordnet, schwingen am Platz.", falsch: [WG("Weit auseinander, fliegen frei herum.", "So verhalten sich die Teilchen eines Gases. Was ist bei einem festen Körper anders?"), WG("Dicht, ungeordnet, gleiten aneinander vorbei.", "So verhalten sich die Teilchen einer Flüssigkeit. Was ist bei einem festen Körper anders?")], hint: "Ein fester Körper behält seine Form. Was folgt daraus für die Teilchen?", erklaerung: "Im festen Körper liegen die Teilchen dicht und geordnet und schwingen um feste Plätze." },
    { frage: "Welche Beschreibung passt zu den Teilchen einer Flüssigkeit?", richtig: "Dicht, gleiten aneinander vorbei.", falsch: [WG("Geordnet, schwingen am festen Platz.", "So verhalten sich die Teilchen eines festen Körpers. Kann eine Flüssigkeit fließen?"), WG("Weit auseinander, fliegen frei.", "So verhalten sich die Teilchen eines Gases. Hat eine Flüssigkeit ein festes Volumen?")], hint: "Eine Flüssigkeit fließt, behält aber ihr Volumen. Was folgt daraus für die Teilchen?", erklaerung: "In der Flüssigkeit liegen die Teilchen dicht, können aber aneinander vorbeigleiten." },
    { frage: "Welche Beschreibung passt zu den Teilchen eines Gases?", richtig: "Weit auseinander, fliegen frei.", falsch: [WG("Dicht, gleiten aneinander vorbei.", "So verhalten sich die Teilchen einer Flüssigkeit. Füllt ein Gas jeden Raum?"), WG("Geordnet, schwingen am Platz.", "So verhalten sich die Teilchen eines festen Körpers. Füllt ein Gas jeden Raum?")], hint: "Ein Gas füllt jeden Raum aus. Was folgt daraus für die Teilchen?", erklaerung: "Im Gas sind die Teilchen weit voneinander entfernt und fliegen frei durch den Raum." },
    { frage: "In welchem Zustand halten die Teilchen am stärksten zusammen?", richtig: "Im festen Zustand.", falsch: [WG("Im gasförmigen Zustand.", "Gas verteilt sich im ganzen Raum. Halten die Teilchen dann stark zusammen?"), WG("Im flüssigen Zustand.", "Flüssigkeiten fließen. Halten ihre Teilchen stärker zusammen als die eines festen Körpers?")], hint: "In welchem Zustand behält der Stoff seine Form?", erklaerung: "Im festen Zustand halten die Teilchen am stärksten zusammen, deshalb bleibt die Form erhalten." },
    { frage: "Warum lässt sich ein Gas zusammendrücken, eine Flüssigkeit kaum?", richtig: "Im Gas ist viel Platz zwischen den Teilchen.", falsch: [WG("Gasteilchen sind weicher.", "Die Teilchen selbst sind nicht weich. Was ist zwischen den Gasteilchen?"), WG("Flüssigkeiten haben keine Teilchen.", "Auch Flüssigkeiten bestehen aus Teilchen. Wie dicht liegen sie?")], hint: "Wie viel Platz ist zwischen den Teilchen eines Gases, wie viel bei einer Flüssigkeit?", erklaerung: "Im Gas ist viel freier Raum zwischen den Teilchen, in der Flüssigkeit fast keiner." },
    { frage: "Was geschieht mit den Teilchen beim Schmelzen?", richtig: "Sie verlassen ihre festen Plätze.", falsch: [WG("Sie werden größer.", "Die Teilchen selbst ändern ihre Größe nicht. Was ändert sich an ihrer Anordnung?"), WG("Sie fliegen weit auseinander.", "Das geschieht beim Verdampfen. Was geschieht beim Schmelzen?")], hint: "Aus fest wird flüssig. Was ändert sich an der Anordnung der Teilchen?", erklaerung: "Beim Schmelzen lösen sich die Teilchen von ihren festen Plätzen und können aneinander vorbeigleiten." },
    { frage: "Was geschieht mit den Teilchen beim Verdampfen?", richtig: "Sie lösen sich voneinander.", falsch: [WG("Sie ordnen sich an festen Plätzen.", "Das geschieht beim Erstarren. Was geschieht beim Verdampfen?"), WG("Sie werden schwerer.", "Die Masse der Teilchen ändert sich nicht. Was ändert sich an ihrem Zusammenhalt?")], hint: "Aus flüssig wird gasförmig. Was ändert sich am Zusammenhalt der Teilchen?", erklaerung: "Beim Verdampfen lösen sich die Teilchen voneinander und fliegen frei als Gas." },
    { frage: "Was geschieht mit den Teilchen beim Erstarren?", richtig: "Sie ordnen sich an festen Plätzen.", falsch: [WG("Sie lösen sich voneinander.", "Das geschieht beim Verdampfen. Was geschieht beim Erstarren?"), WG("Sie hören ganz auf, sich zu bewegen.", "Auch im festen Körper schwingen die Teilchen. Was ändert sich an ihrer Anordnung?")], hint: "Aus flüssig wird fest. Was ändert sich an der Anordnung der Teilchen?", erklaerung: "Beim Erstarren ordnen sich die Teilchen an festen Plätzen und schwingen dort weiter." },
  ],
  2: [
    { frage: "Eis wird bei 0 °C weiter erwärmt, das Thermometer bleibt bei 0 °C. Wofür wird die Energie gebraucht?", richtig: "Um die Teilchen voneinander zu lösen.", falsch: [WG("Für eine schnellere Teilchenbewegung.", "Schnellere Teilchen hießen höhere Temperatur. Die bleibt aber bei 0 °C. Wofür dann?"), WG("Sie geht in die Luft und nicht ins Eis.", "Das Eis schmilzt, es nimmt also Energie auf. Wofür?")], hint: "Die Temperatur steigt nicht, trotzdem schmilzt das Eis. Wofür wird die Energie gebraucht?", erklaerung: "Die Energie löst die Teilchen von ihren festen Plätzen. Die Teilchenbewegung und damit die Temperatur ändern sich nicht." },
    { frage: "Warum bleibt die Temperatur beim Sieden von Wasser bei 100 °C, obwohl die Herdplatte weiter heizt?", richtig: "Die Energie löst die Teilchen voneinander.", falsch: [WG("Die Herdplatte gibt keine Energie mehr ab.", "Die Platte ist weiter heiß und heizt. Wofür wird die Energie gebraucht?"), WG("Das Thermometer ist am Ende.", "Ein Thermometer kann mehr als 100 °C anzeigen. Wofür wird die Energie gebraucht?")], hint: "Das Wasser wird zu Dampf. Was geschieht dabei mit den Teilchen?", erklaerung: "Die Energie wird gebraucht, um die Teilchen voneinander zu lösen. Die Temperatur bleibt dabei gleich." },
    { frage: "Was zeigt ein waagerechter Abschnitt im Temperatur-Energie-Diagramm von Wasser?", richtig: "Einen Phasenübergang.", falsch: [WG("Dass keine Energie zugeführt wird.", "Auf der waagerechten Achse steht die Energie, sie wächst weiter. Was geschieht dabei?"), WG("Dass die Teilchen schneller werden.", "Schnellere Teilchen hießen höhere Temperatur. Die bleibt hier gleich. Was geschieht dann?")], hint: "Energie wird zugeführt, die Temperatur bleibt gleich. Was geschieht dann mit dem Stoff?", erklaerung: "Während des Phasenübergangs wird Energie aufgenommen, ohne dass die Temperatur steigt." },
    { frage: "Was ändert sich beim Schmelzen von Eis bei 0 °C, und was bleibt gleich?", richtig: "Anordnung ändert sich, Temperatur bleibt.", falsch: [WG("Temperatur steigt, Anordnung bleibt.", "Das Thermometer zeigt beim Schmelzen konstant 0 °C. Was ändert sich stattdessen?"), WG("Beides bleibt gleich.", "Aus Eis wird Wasser. Ändert sich wirklich nichts an den Teilchen?")], hint: "Was zeigt das Thermometer beim Schmelzen? Was geschieht mit den Teilchen?", erklaerung: "Die Teilchen verlassen ihre festen Plätze, ihre mittlere Bewegung und die Temperatur bleiben gleich." },
    { frage: "Ein Topf mit Eis und Wasser steht auf der Herdplatte. Was zeigt das Thermometer, solange noch Eis da ist?", richtig: "Etwa 0 °C.", falsch: [WG("Die Temperatur steigt gleichmäßig.", "Die Energie geht ins Schmelzen des Eises. Kann die Temperatur dann steigen?"), WG("Etwa 100 °C.", "Das Wasser siedet noch nicht. Was geschieht mit der Energie, solange Eis da ist?")], hint: "Wofür wird die Energie gebraucht, solange noch Eis da ist?", erklaerung: "Solange noch Eis schmilzt, wird die Energie fürs Schmelzen gebraucht. Die Temperatur bleibt bei 0 °C." },
    { frage: "Warum braucht man zum Verdampfen von Wasser viel mehr Energie als zum Schmelzen von Eis gleicher Masse?", richtig: "Die Teilchen müssen sich ganz lösen.", falsch: [WG("Wasser hat mehr Teilchen als Eis.", "Gleiche Masse heißt gleiche Zahl von Teilchen. Was ist beim Verdampfen anders?"), WG("Dampf ist kälter als Eis.", "Dampf ist heißer als Eis. Was müssen die Teilchen beim Verdampfen tun?")], hint: "Wie weit entfernen sich die Teilchen beim Schmelzen, wie weit beim Verdampfen?", erklaerung: "Beim Schmelzen lösen sich die Teilchen nur von ihren Plätzen. Beim Verdampfen müssen sie sich ganz voneinander trennen." },
    { frage: "Wasser erstarrt im Gefrierfach bei 0 °C. Was geschieht dabei mit der Energie?", richtig: "Es gibt Energie ab, T bleibt.", falsch: [WG("Es nimmt Energie auf.", "Aus Wasser wird Eis, die Teilchen binden sich fester. Wird dabei Energie aufgenommen oder abgegeben?"), WG("Die Temperatur fällt beim Erstarren.", "Das Thermometer zeigt beim Erstarren konstant 0 °C. Was geschieht mit der Energie?")], hint: "Beim Erstarren binden sich die Teilchen fester. Wird dabei Energie frei?", erklaerung: "Beim Erstarren gibt das Wasser Energie ab. Die Temperatur bleibt dabei bei 0 °C." },
    { frage: "Kochendes Nudelwasser wird nicht heißer als 100 °C, auch wenn man die Platte höher stellt. Was ändert sich?", richtig: "Es verdampft schneller.", falsch: [WG("Es wird trotzdem heißer.", "Siedendes Wasser bleibt bei 100 °C. Was geschieht mit der zusätzlichen Energie?"), WG("Nichts, die Energie bleibt in der Platte.", "Die Platte gibt mehr Energie ab. Was geschieht damit im Wasser?")], hint: "Wofür wird die zusätzliche Energie im siedenden Wasser gebraucht?", erklaerung: "Mehr Energie je Sekunde heißt: Es verdampft mehr Wasser je Sekunde. Die Temperatur bleibt bei 100 °C." },
  ],
  3: [
    { frage: "1 kg Eis und 1 kg Wasser haben beide 0 °C. Was gilt für ihre innere Energie?", richtig: "Das Wasser hat mehr innere Energie.", falsch: [WG("Beide haben gleich viel, gleiche Temperatur.", "Gleiche Temperatur heißt nicht gleiche innere Energie. Was steckt im Wasser zusätzlich?"), WG("Das Eis hat mehr innere Energie.", "Zum Schmelzen muss dem Eis Energie zugeführt werden. Wer hat danach mehr?")], hint: "Was muss man dem Eis zuführen, damit es zu Wasser gleicher Temperatur wird?", erklaerung: "Zum Schmelzen nimmt das Eis Energie auf, ohne wärmer zu werden. Das Wasser bei 0 °C hat deshalb mehr innere Energie." },
    { frage: "Wasser und Wasserdampf haben beide 100 °C. Was gilt für ihre innere Energie bei gleicher Masse?", richtig: "Der Dampf hat mehr innere Energie.", falsch: [WG("Beide haben gleich viel.", "Gleiche Temperatur heißt nicht gleiche innere Energie. Was wurde dem Dampf zugeführt?"), WG("Das Wasser hat mehr.", "Zum Verdampfen muss Energie zugeführt werden. Wer hat danach mehr?")], hint: "Was muss man dem Wasser zuführen, damit es zu Dampf gleicher Temperatur wird?", erklaerung: "Beim Verdampfen nimmt das Wasser viel Energie auf, ohne wärmer zu werden. Der Dampf hat mehr innere Energie." },
    { frage: "Warum verbrüht Wasserdampf von 100 °C die Haut schlimmer als Wasser von 100 °C?", richtig: "Er gibt beim Kondensieren viel Energie ab.", falsch: [WG("Dampf ist heißer als 100 °C.", "Beide haben 100 °C. Was geschieht zusätzlich, wenn Dampf auf die Haut trifft?"), WG("Wasser gibt keine Energie ab.", "Heißes Wasser gibt auch Energie ab. Was gibt der Dampf zusätzlich ab?")], hint: "Was geschieht mit dem Dampf auf der kühleren Haut?", erklaerung: "Der Dampf kondensiert auf der Haut und gibt dabei viel Energie ab, zusätzlich zur Abkühlung." },
    { frage: "Kann die innere Energie eines Stoffes steigen, ohne dass seine Temperatur steigt?", richtig: "Ja, beim Schmelzen oder Verdampfen.", falsch: [WG("Nein, das ist unmöglich.", "Beim Schmelzen wird Energie zugeführt, die Temperatur bleibt. Was folgt für die innere Energie?"), WG("Ja, aber nur bei Metallen.", "Das gilt auch für Wasser. Wann wird Energie aufgenommen, ohne dass T steigt?")], hint: "Was geschieht bei einem Phasenübergang mit Temperatur und Energie?", erklaerung: "Bei einem Phasenübergang nimmt die innere Energie zu, die Temperatur bleibt gleich." },
    { frage: "Ein Eiswürfel bei 0 °C schmilzt in der Hand. Was geschieht mit seiner inneren Energie?", richtig: "Sie nimmt zu, T bleibt 0 °C.", falsch: [WG("Sie bleibt gleich, weil T gleich bleibt.", "Das Eis nimmt Energie aus der Hand auf. Kann seine innere Energie dann gleich bleiben?"), WG("Sie nimmt ab.", "Die Hand gibt Energie an das Eis ab. Was folgt für das Eis?")], hint: "Nimmt das schmelzende Eis Energie auf oder gibt es welche ab?", erklaerung: "Das Eis nimmt Energie auf und schmilzt. Seine innere Energie steigt, die Temperatur bleibt 0 °C." },
    { frage: "Warum kühlt ein Getränk mit Eiswürfeln besser als dieselbe Masse Wasser von 0 °C?", richtig: "Das Schmelzen nimmt viel Energie auf.", falsch: [WG("Eis ist kälter als 0 °C, das reicht.", "Auch Eis von genau 0 °C kühlt besser. Was geschieht beim Schmelzen?"), WG("Wasser kann gar nicht kühlen.", "Kaltes Wasser kühlt auch. Was nimmt das Eis zusätzlich auf?")], hint: "Was muss das Eis tun, bevor es sich überhaupt erwärmen kann?", erklaerung: "Das Eis muss erst schmelzen und nimmt dafür viel Energie aus dem Getränk auf. Wasser von 0 °C kann das nicht." },
    { frage: "Was misst ein Thermometer: die innere Energie oder die Temperatur?", richtig: "Nur die Temperatur.", falsch: [WG("Die innere Energie.", "Eine Badewanne und eine Tasse bei 40 °C zeigen dasselbe an. Haben sie dieselbe innere Energie?"), WG("Beides gleichzeitig.", "Beim Schmelzen steigt die innere Energie, das Thermometer zeigt aber dasselbe. Was misst es also?")], hint: "Ändert sich die Anzeige beim Schmelzen, obwohl Energie zugeführt wird?", erklaerung: "Das Thermometer misst nur die Temperatur. Die innere Energie hängt auch von Masse, Stoff und Zustand ab." },
    { frage: "Wasser bei 0 °C gefriert zu Eis bei 0 °C. Was gilt?", richtig: "Die innere Energie nimmt ab.", falsch: [WG("Die innere Energie bleibt gleich.", "Beim Erstarren gibt das Wasser Energie ab. Kann seine innere Energie dann gleich bleiben?"), WG("Die innere Energie nimmt zu.", "Beim Erstarren wird Energie abgegeben. Was folgt daraus?")], hint: "Gibt das Wasser beim Gefrieren Energie ab oder nimmt es welche auf?", erklaerung: "Beim Erstarren gibt das Wasser Energie ab. Die innere Energie sinkt, die Temperatur bleibt 0 °C." },
  ],
};

function phasenTeilchenmodell(level: Level, rng: Rng): Gen {
  return fragen(PHASEN_TEILCHEN[level], rng, 2);
}

/** phasen-diagramm-lesen (Katalog 1.7): Temperatur-Energie-Diagramm von Wasser mit Abschnitten A bis E (Eis, Schmelzen, Wasser, Sieden, Dampf).
 *  Stufe 1 Plateau finden und benennen, Stufe 2 Vorgang je Abschnitt, Stufe 3 Zeit statt Energie auf der Achse (Dauer eines Plateaus) */
const ABSCHNITT_TEXT = ["Das Eis wird wärmer.", "Das Eis schmilzt.", "Das Wasser wird wärmer.", "Das Wasser siedet.", "Der Dampf wird wärmer."];
function wasserKurve(rng: Rng, zeit: boolean) {
  // Energie-Anteile wie bei Wasser (Eis −20 °C, Schmelzen, Erwärmen, Verdampfen, Dampf bis 120 °C), in Kästchen gerundet
  const m = pick(rng, zeit ? [0.2, 0.25, 0.4, 0.5, 0.8, 1] : [0.2, 0.5, 1]);
  const eisE = 2.1 * 20 * m, schmelz = 334 * m, wasser = 4.19 * 100 * m, verdampf = 2257 * m, dampf = 2.0 * 20 * m; // kJ
  const P = pick(rng, [1, 2, 3]); // kW
  const f = zeit ? 1 / P / 60 : 1; // kJ → min bei Leistung P (1 kW = 1 kJ/s)
  const xs = [0, eisE, eisE + schmelz, eisE + schmelz + wasser, eisE + schmelz + wasser + verdampf, eisE + schmelz + wasser + verdampf + dampf].map((x) => Number((x * f).toPrecision(4)));
  const ts = [-20, 0, 0, 100, 100, 120];
  return { m, P, xs, ts };
}
function phasenDiagrammLesen(level: Level, rng: Rng): Gen {
  const zeit = level === 3;
  const k = wasserKurve(rng, zeit);
  const xMax = k.xs[5]!;
  const xStep = schoenerSchritt(xMax / (zeit ? 12 : 8));
  const mitte = (i: number): [number, number] => [Number(((k.xs[i]! + k.xs[i + 1]!) / 2).toPrecision(3)), (k.ts[i]! + k.ts[i + 1]!) / 2 + 8];
  const bild = {
    t: "coord", xMin: 0, xMax: xStep * Math.ceil(xMax / xStep), xStep, xLabelEvery: xStep * 2, yMin: -30, yMax: 130, yStep: 10, yLabelEvery: 20,
    xLabel: zeit ? "$t$ in $\\mathsf{min}$" : "$E$ in $\\mathsf{kJ}$", yLabel: "$T$ in $^\\circ\\mathsf{C}$",
    lines: [{ points: k.xs.map((x, i) => [x, k.ts[i]!] as [number, number]) }],
    points: [0, 1, 2, 3, 4].map((i) => ({ at: mitte(i), label: String(i + 1), place: "n" as const })),
  } as unknown as Content;
  const intro: Content[] = [{ t: "text", parts: [zeit
    ? `${zahl(k.m)} kg Eis von −20 °C wird mit einem Heizgerät der Leistung ${k.P} kW erwärmt, bis Dampf von 120 °C entstanden ist. Das Diagramm zeigt die Temperatur über der Zeit.`
    : `${zahl(k.m)} kg Eis von −20 °C wird erwärmt, bis Dampf von 120 °C entstanden ist. Das Diagramm zeigt die Temperatur über der zugeführten Energie.`] }, bild];
  if (level === 1) {
    const sieden = rng() < 0.5;
    const ziel = sieden ? 3 : 1;
    const andere = sample(rng, [0, 2, 4, sieden ? 1 : 3], 2);
    return {
      intro,
      steps: [schritt(sieden ? "In welchem Abschnitt siedet das Wasser?" : "In welchem Abschnitt schmilzt das Eis?", [wahl(rng, `Abschnitt ${ziel + 1}`, andere.map((i) => WG(`Abschnitt ${i + 1}`, `Was zeigt die Temperatur in Abschnitt ${i + 1}? Bleibt sie gleich, und bei welchem Wert?`)))],
        `Bei einem Phasenübergang bleibt die Temperatur gleich. Bei welcher Temperatur ${sieden ? "siedet Wasser" : "schmilzt Eis"}?`, `In Abschnitt ${ziel + 1} ist der Graph waagerecht bei ${sieden ? "100 °C: Das Wasser siedet" : "0 °C: Das Eis schmilzt"}.`)],
      context: `phasen-diagramm 1 ${k.m} ${sieden} ${andere.join("")}`,
    };
  }
  if (level === 2) {
    const zwei = sample(rng, [0, 1, 2, 3, 4], 2);
    return {
      intro,
      steps: zwei.map((i) => schritt(`Was geschieht in Abschnitt ${i + 1}?`, [wahl(rng, ABSCHNITT_TEXT[i]!, sample(rng, ABSCHNITT_TEXT.filter((_, j) => j !== i), 2).map((t) => WG(t, `Steigt die Temperatur in Abschnitt ${i + 1}, oder bleibt sie gleich? Bei welchem Wert?`)))],
        "Steigt die Temperatur, oder bleibt sie gleich? Bei welcher Temperatur? Welcher Zustand liegt dort vor?", `Abschnitt ${i + 1}: ${ABSCHNITT_TEXT[i]}`)),
      context: `phasen-diagramm 2 ${k.m} ${zwei.join("")}`,
    };
  }
  // Stufe 3: Zeitachse; gefragt wird ein gut ablesbarer Wert (Siededauer, Beginn des Siedens oder Ende des Schmelzens)
  const art = pick(rng, ["dauer", "beginn", "schmelzende"] as const);
  const wert = Number((art === "dauer" ? k.xs[4]! - k.xs[3]! : art === "beginn" ? k.xs[3]! : k.xs[2]!).toPrecision(3));
  const frage = art === "dauer" ? "Wie lange dauert das Sieden? Lies ab." : art === "beginn" ? "Nach welcher Zeit beginnt das Wasser zu sieden? Lies ab." : "Nach welcher Zeit ist das Eis ganz geschmolzen? Lies ab.";
  const tipp = art === "dauer" ? "Suche den waagerechten Abschnitt bei 100 °C. Wo beginnt und wo endet er auf der Zeitachse?" : art === "beginn" ? "Wo beginnt der waagerechte Abschnitt bei 100 °C? Lies die Zeit darunter ab." : "Wo endet der waagerechte Abschnitt bei 0 °C? Lies die Zeit darunter ab.";
  return {
    intro,
    steps: [
      schritt(frage, [zahlFeld(wert, "min", { label: art === "dauer" ? "$\\Delta t =$" : "$t =$", tolerance: art === "dauer" ? xStep : xStep / 2, units: ["min", "s", "h"] })],
        tipp, `Abgelesen etwa ${zahl(wert)} min.`),
      schritt("Das Heizgerät gibt während des Siedens ständig Energie ab. Warum steigt die Temperatur trotzdem nicht?", [wahl(rng, "Die Energie löst die Teilchen voneinander.", [
        WG("Das Heizgerät ist in dieser Zeit aus.", "Es heizt ständig mit derselben Leistung. Wofür wird die Energie gebraucht?"),
        WG("Die Energie geht nur in die Luft.", "Das Wasser verdampft, es nimmt also Energie auf. Wofür?"),
      ])], "Was geschieht mit den Teilchen während eines Phasenübergangs?", "Während des Siedens wird die Energie gebraucht, um die Teilchen voneinander zu lösen. Die Temperatur bleibt gleich."),
    ],
    context: `phasen-diagramm 3 ${k.m} ${k.P} ${art}`,
  };
}

/** phasen-bilanz Stufe 3: Endzustand qualitativ vorhersagen */
const PHASEN_BILANZ_L3: Frage[] = [
  { frage: "Ein kleiner Eiswürfel kommt in ein großes Glas warmen Tee. Was ist am wahrscheinlichsten?", richtig: "Das Eis schmilzt, der Tee wird etwas kühler.", falsch: [WG("Der Tee gefriert, das Eis wird größer.", "Der Tee hat viel mehr innere Energie als der kleine Eiswürfel. Kann er gefrieren?"), WG("Das Eis bleibt fest, der Tee wird eiskalt.", "Der Tee gibt Energie an das Eis ab. Reicht sie für einen kleinen Würfel?")], hint: "Wie viel Energie kann der viele warme Tee abgeben, und wie viel braucht ein kleiner Würfel zum Schmelzen?", erklaerung: "Der viele warme Tee gibt genug Energie ab, um das Eis ganz zu schmelzen. Er kühlt dabei nur wenig ab." },
  { frage: "Viele Eiswürfel kommen in wenig lauwarmes Wasser. Was ist am wahrscheinlichsten?", richtig: "Es bleibt Eis übrig, das Wasser hat 0 °C.", falsch: [WG("Alles Eis schmilzt, das Wasser bleibt lauwarm.", "Wenig Wasser kann nur wenig Energie abgeben. Reicht das für viel Eis?"), WG("Das Wasser wird wärmer.", "Das Wasser gibt Energie an das Eis ab. Kann es dabei wärmer werden?")], hint: "Reicht die Energie des wenigen Wassers, um viel Eis zu schmelzen?", erklaerung: "Das wenige Wasser kühlt auf 0 °C ab, bevor alles Eis geschmolzen ist. Eis und Wasser bleiben bei 0 °C." },
  { frage: "Ein Kühlakku aus dem Gefrierfach liegt in einer Kühltasche mit warmen Getränken. Was geschieht?", richtig: "Die Getränke geben Energie an den Akku ab.", falsch: [WG("Der Akku gibt Kälte an die Getränke ab.", "Kälte ist keine Größe der Physik. In welche Richtung fließt Energie?"), WG("Der Akku nimmt keine Energie auf.", "Der Akku ist kälter als die Getränke. Was geschieht dann?")], hint: "Welcher Körper ist wärmer? In welche Richtung fließt die Energie?", erklaerung: "Die wärmeren Getränke geben Energie an den kalten Akku ab. Der Akku taut, die Getränke kühlen ab." },
  { frage: "Eis von −10 °C kommt in genauso viel Wasser von 1 °C. Was ist am wahrscheinlichsten?", richtig: "Kein Eis schmilzt, alles hat dann etwa 0 °C.", falsch: [WG("Das Eis schmilzt ganz, das Wasser bleibt bei 1 °C.", "Das Wasser hat nur wenig mehr als 0 °C. Kann es viel Energie abgeben?"), WG("Das Wasser wird wärmer als 1 °C.", "Das Wasser gibt Energie ab. Kann es dabei wärmer werden?")], hint: "Wie viel Energie kann Wasser von 1 °C abgeben, bevor es selbst 0 °C hat?", erklaerung: "Das Wasser hat kaum Energie abzugeben. Es kühlt auf 0 °C ab, ein Teil gefriert sogar. Am Ende ist alles etwa 0 °C." },
  { frage: "Ein Eiswürfel liegt in einem Glas Wasser von 0 °C in einem 0 °C kalten Raum. Was geschieht?", richtig: "Fast nichts, kein Unterschied.", falsch: [WG("Das Eis schmilzt schnell.", "Zum Schmelzen braucht das Eis Energie. Gibt es einen wärmeren Körper in der Nähe?"), WG("Das Wasser gefriert schnell.", "Zum Gefrieren muss das Wasser Energie abgeben. Gibt es einen kälteren Körper in der Nähe?")], hint: "Gibt es einen Temperaturunterschied, der Energie fließen lässt?", erklaerung: "Alles hat 0 °C. Ohne Temperaturunterschied fließt keine Energie, Eis und Wasser bleiben, wie sie sind." },
  { frage: "Eine heiße Pfanne wird mit etwas kaltem Wasser abgelöscht. Was ist am wahrscheinlichsten?", richtig: "Das Wasser verdampft, die Pfanne kühlt ab.", falsch: [WG("Die Pfanne wird durch das Wasser heißer.", "Die Pfanne gibt Energie an das Wasser ab. Kann sie dabei heißer werden?"), WG("Das Wasser gefriert auf der heißen Pfanne.", "Die Pfanne ist heiß. In welche Richtung fließt Energie?")], hint: "Welcher Körper gibt Energie ab, welcher nimmt sie auf? Was geschieht mit wenig Wasser auf einer heißen Fläche?", erklaerung: "Die heiße Pfanne gibt Energie an das Wasser ab. Das Wasser verdampft zischend, die Pfanne kühlt ab." },
  { frage: "Eine Flasche Wasser wird für kurze Zeit ins Gefrierfach gelegt. Was ist am wahrscheinlichsten?", richtig: "Sie kühlt ab, gefriert aber nicht ganz.", falsch: [WG("Sie ist sofort ganz zu Eis gefroren.", "Zum Gefrieren muss viel Energie abgegeben werden. Reicht dafür kurze Zeit?"), WG("Sie wird im Gefrierfach wärmer.", "Das Gefrierfach ist kälter. In welche Richtung fließt Energie?")], hint: "Wie viel Energie muss das Wasser abgeben, bis es ganz gefroren ist?", erklaerung: "Das Wasser gibt Energie ab und kühlt ab. Bis es ganz gefroren ist, muss es noch viel mehr Energie abgeben." },
  { frage: "Gleich viel Eis von 0 °C und Wasser von 80 °C werden gemischt. Was ist am wahrscheinlichsten?", richtig: "Alles Eis schmilzt, das Wasser hat etwa 0 °C.", falsch: [WG("Die Mischung hat dann etwa 40 °C.", "Das Eis muss erst schmelzen und braucht dafür viel Energie. Bleibt dann genug für 40 °C?"), WG("Das Eis bleibt ganz fest und kalt.", "Das heiße Wasser gibt viel Energie ab. Bleibt das Eis dann fest?")], hint: "Wie viel Energie braucht das Schmelzen, bevor sich das Schmelzwasser erwärmen kann?", erklaerung: "Das Schmelzen braucht etwa so viel Energie, wie das Wasser beim Abkühlen von 80 °C auf 0 °C abgibt. Am Ende ist alles Wasser bei etwa 0 °C." },
];

function phasenBilanz(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = koerbe(rng, ["Eiswürfel", "Getränk"], [
      { text: "nimmt Energie auf", korb: 0 }, { text: "gibt Energie ab", korb: 1 },
      { text: "schmilzt", korb: 0 }, { text: "kühlt ab", korb: 1 },
      { text: "innere Energie nimmt zu", korb: 0 }, { text: "innere Energie nimmt ab", korb: 1 },
      { text: "Teilchen lösen sich von ihren Plätzen", korb: 0 }, { text: "Teilchen werden langsamer", korb: 1 },
      { text: "ist der kältere Körper", korb: 0 }, { text: "ist der wärmere Körper", korb: 1 },
    ], 6);
    return {
      intro: [{ t: "text", parts: ["Ein Eiswürfel liegt in einem Glas mit warmem Saft."] }],
      steps: [schritt("Ordne jede Aussage dem Eiswürfel oder dem Getränk zu.", [k], "Welcher Körper ist wärmer? In welche Richtung fließt dann die Energie?", "Das wärmere Getränk gibt Energie ab und kühlt ab. Der kältere Eiswürfel nimmt Energie auf und schmilzt.")],
      context: `phasen-bilanz 1 ${k.left.join("|")}`,
    };
  }
  if (level === 2) {
    const szenario = pick(rng, [
      { name: "Ein Eiswürfel schmilzt in einem Saftglas.", t1: "Schmelzen des Eises", t2: "Erwärmen des Schmelzwassers", ges: "Energie, die der Saft abgibt" },
      { name: "Zwei Eiswürfel schmelzen in einer Limonade.", t1: "Schmelzen der Eiswürfel", t2: "Erwärmen des Schmelzwassers", ges: "Energie, die die Limonade abgibt" },
      { name: "Wasserdampf kondensiert an einer kalten Scheibe.", t1: "Kondensieren des Dampfes", t2: "Abkühlen des Kondenswassers", ges: "Energie, die die Scheibe aufnimmt" },
      { name: "Flüssiges Wachs erstarrt und kühlt ab.", t1: "Erstarren des Wachses", t2: "Abkühlen des festen Wachses", ges: "Energie, die die Raumluft aufnimmt" },
      { name: "Ein Kühlakku taut in einer Kühltasche auf.", t1: "Schmelzen im Kühlakku", t2: "Erwärmen des geschmolzenen Inhalts", ges: "Energie, die die Getränke abgeben" },
    ]);
    const E1 = pick(rng, [15, 20, 25, 30, 35, 40, 50, 60, 75, 90]);
    const E2 = pick(rng, [3, 4, 5, 6, 8, 10, 12, 15, 18, 20]);
    return {
      intro: [{ t: "text", parts: [`${szenario.name} Die Tabelle zeigt die übertragenen Energien.`] }],
      steps: [schritt("Ergänze die Bilanz.", [tabelle(["Vorgang", "Energie in kJ"], [
        [[szenario.t1], [zahl(E1)]],
        [[szenario.t2], [zahl(E2)]],
        [[szenario.ges], [zahlGap(E1 + E2, { relTolerance: 0.01 })]],
      ], true)], "Die Energie kommt aus einem Körper und geht in den anderen. Wie viel ist es insgesamt?", `Insgesamt werden $${zahl(E1)}\\,\\mathsf{kJ} + ${zahl(E2)}\\,\\mathsf{kJ} = ${zahl(E1 + E2)}\\,\\mathsf{kJ}$ übertragen.`)],
      context: `phasen-bilanz 2 ${szenario.name} ${E1} ${E2}`,
    };
  }
  return fragen(PHASEN_BILANZ_L3, rng, 2);
}

// ---------------------------------------------------------------------------
// 1.8 Konvektion, Wärmeleitung und Strahlung

/** waermestrom-richtung (Katalog 1.8): Stufe 1 Richtung angeben, Stufe 2 Endzustand (gleiche Temperatur), Stufe 3 Gegenbeispiele (Kühlschrank, Wärmepumpe) */
const WÄRMESTROM: Record<Level, Frage[]> = {
  1: [
    { frage: "Ein heißer Löffel liegt in kaltem Wasser. In welche Richtung fließt Energie?", richtig: "Vom Löffel ins Wasser.", falsch: [WG("Vom Wasser in den Löffel.", "Welcher Körper ist wärmer? Fließt Energie von allein vom Kalten zum Warmen?"), WG("Gar nicht, beide bleiben, wie sie sind.", "Es gibt einen Temperaturunterschied. Was folgt daraus?")], hint: "Welcher Körper ist wärmer?", erklaerung: "Energie fließt von allein vom wärmeren Löffel zum kälteren Wasser." },
    { frage: "Eine kalte Hand berührt eine warme Tasse. In welche Richtung fließt Energie?", richtig: "Von der Tasse in die Hand.", falsch: [WG("Von der Hand in die Tasse.", "Welcher Körper ist wärmer? In welche Richtung fließt Energie von allein?"), WG("Kälte fließt in die Tasse.", "Kälte ist keine Größe, die fließt. Was fließt von der Tasse zur Hand?")], hint: "Welcher Körper ist wärmer?", erklaerung: "Die wärmere Tasse überträgt Energie auf die kältere Hand." },
    { frage: "Ein Eiswürfel liegt in der Hand. In welche Richtung fließt Energie?", richtig: "Von der Hand zum Eis.", falsch: [WG("Vom Eis zur Hand.", "Das Eis ist kälter als die Hand. In welche Richtung fließt Energie von allein?"), WG("Kälte fließt vom Eis in die Hand.", "Kälte ist keine Größe, die fließt. Was fließt wirklich, und wohin?")], hint: "Welcher Körper ist wärmer?", erklaerung: "Die wärmere Hand überträgt Energie auf das kältere Eis. Das Eis schmilzt, die Hand kühlt ab." },
    { frage: "Im Winter ist das Zimmer warm, draußen ist es kalt. Wohin fließt Energie durch das Fenster?", richtig: "Von innen nach außen.", falsch: [WG("Von außen nach innen.", "Wo ist es wärmer? In welche Richtung fließt Energie von allein?"), WG("Kälte fließt von außen herein.", "Kälte ist keine Größe, die fließt. Was fließt wirklich, und wohin?")], hint: "Wo ist es wärmer, drinnen oder draußen?", erklaerung: "Energie fließt vom warmen Zimmer zur kalten Außenluft." },
    { frage: "Eine Flasche Saft aus dem Kühlschrank steht in der warmen Küche. Wohin fließt Energie?", richtig: "Von der Luft in den Saft.", falsch: [WG("Vom Saft in die Luft.", "Was ist wärmer, der Saft oder die Küchenluft? In welche Richtung fließt Energie?"), WG("Gar nicht, die Flasche ist zu.", "Auch durch das Glas wird Energie übertragen. In welche Richtung?")], hint: "Was ist wärmer, die Luft oder der Saft?", erklaerung: "Die wärmere Küchenluft überträgt Energie auf den kalten Saft. Er wird langsam wärmer." },
    { frage: "Kann Energie von allein von einem kalten zu einem warmen Körper fließen?", richtig: "Nein, nur vom Warmen zum Kalten.", falsch: [WG("Ja, das passiert ständig.", "Hast du schon erlebt, dass heißer Tee in kalter Luft noch heißer wird?"), WG("Ja, wenn der kalte Körper größer ist.", "Auch ein großer kalter See erwärmt keinen heißen Stein. In welche Richtung fließt Energie?")], hint: "Wird heißer Tee in kalter Luft von allein noch heißer?", erklaerung: "Von allein fließt Energie nur vom wärmeren zum kälteren Körper." },
    { frage: "Ein Thermometer mit 20 °C wird in heißes Wasser gestellt. Was geschieht zuerst?", richtig: "Das Wasser gibt Energie ans Thermometer ab.", falsch: [WG("Das Thermometer gibt Energie ans Wasser ab.", "Was ist wärmer, das Thermometer oder das Wasser?"), WG("Das Thermometer zeigt sofort ohne Energiefluss an.", "Damit es steigen kann, muss das Thermometer wärmer werden. Woher bekommt es Energie?")], hint: "Damit die Anzeige steigt, muss das Thermometer wärmer werden. Woher kommt die Energie?", erklaerung: "Das heiße Wasser überträgt Energie auf das kältere Thermometer. Dadurch steigt die Anzeige." },
    { frage: "Eine heiße Pizza liegt auf einem kalten Teller. Wohin fließt Energie?", richtig: "Von der Pizza in den Teller.", falsch: [WG("Vom Teller in die Pizza.", "Was ist wärmer, die Pizza oder der Teller?"), WG("Kälte fließt vom Teller in die Pizza.", "Kälte ist keine Größe, die fließt. Was fließt wirklich, und wohin?")], hint: "Was ist wärmer?", erklaerung: "Die heiße Pizza überträgt Energie auf den kalten Teller. Der Teller wird warm, die Pizza kühlt ab." },
  ],
  2: [
    { frage: "Ein heißer Stein liegt lange in kaltem Wasser. Wann hört der Energiefluss auf?", richtig: "Wenn beide gleich warm sind.", falsch: [WG("Wenn der Stein ganz kalt ist.", "Kann der Stein kälter werden als das Wasser, in dem er liegt?"), WG("Er hört nie auf.", "Solange ein Temperaturunterschied besteht, fließt Energie. Was ist, wenn er verschwunden ist?")], hint: "Was treibt den Energiefluss an?", erklaerung: "Energie fließt, bis Stein und Wasser dieselbe Temperatur haben. Dann gibt es keinen Unterschied mehr." },
    { frage: "Ein Becher Tee kühlt auf dem Tisch ab. Auf welche Temperatur kühlt er höchstens ab?", richtig: "Auf die Raumtemperatur.", falsch: [WG("Auf 0 °C.", "Die Luft im Raum hat etwa 20 °C. Kann der Tee von allein kälter werden?"), WG("Auf die halbe Anfangstemperatur.", "Wann hört der Energiefluss zur Luft auf?")], hint: "Wann hört der Energiefluss vom Tee zur Luft auf?", erklaerung: "Der Tee gibt Energie ab, bis er so warm ist wie die Raumluft. Kälter wird er von allein nicht." },
    { frage: "Kaltes Wasser (10 °C) und warmes Wasser (50 °C) werden gemischt. Welche Temperatur ist danach möglich?", richtig: "Eine zwischen 10 °C und 50 °C.", falsch: [WG("60 °C.", "Kann die Mischung wärmer werden als das wärmste Wasser darin?"), WG("5 °C.", "Kann die Mischung kälter werden als das kälteste Wasser darin?")], hint: "Kann die Mischung wärmer als 50 °C oder kälter als 10 °C werden?", erklaerung: "Das warme Wasser gibt Energie an das kalte ab. Die Mischtemperatur liegt dazwischen." },
    { frage: "Ein kalter Löffel liegt lange in heißem Tee. Was gilt am Ende?", richtig: "Löffel und Tee sind gleich warm.", falsch: [WG("Der Löffel ist heißer als der Tee.", "Kann der Löffel von allein heißer werden als der Tee?"), WG("Der Löffel bleibt kalt.", "Der Tee gibt Energie an den Löffel ab. Bleibt er dann kalt?")], hint: "Wann hört der Energiefluss auf?", erklaerung: "Am Ende haben Löffel und Tee dieselbe Temperatur." },
    { frage: "Zwei gleich große Kupferwürfel von 20 °C und 80 °C berühren sich lange. Welche Temperatur haben sie am Ende?", richtig: "Beide etwa 50 °C.", falsch: [WG("Beide 80 °C.", "Der kalte Würfel nimmt Energie auf, der warme gibt ab. Kann der warme dann 80 °C behalten?"), WG("Beide 20 °C.", "Der warme Würfel gibt Energie ab, der kalte nimmt sie auf. Kann der kalte dann 20 °C behalten?")], hint: "Gleicher Stoff, gleiche Masse: Wie verteilt sich die Energie?", erklaerung: "Gleicher Stoff, gleiche Masse: Der warme gibt so viel ab, wie der kalte aufnimmt. Beide enden bei 50 °C." },
    { frage: "Warum ist ein Getränk, das lange auf dem Tisch steht, so warm wie das Zimmer?", richtig: "Es hat mit der Luft Energie ausgetauscht.", falsch: [WG("Getränke erzeugen Wärme.", "Ein Getränk hat keine Energiequelle. Woher kommt die Energie?"), WG("Die Luft gibt Kälte ab.", "Kälte ist keine Größe der Physik. Was ist zwischen Getränk und Luft geschehen?")], hint: "Was geschieht zwischen Getränk und Luft, solange sie verschieden warm sind?", erklaerung: "Das Getränk tauscht so lange Energie mit der Luft aus, bis beide gleich warm sind." },
    { frage: "Ein heißes Bügeleisen wird ausgeschaltet. Was geschieht?", richtig: "Es kühlt bis auf Raumtemperatur ab.", falsch: [WG("Es kühlt bis auf 0 °C ab.", "Die Luft im Raum hat etwa 20 °C. Kann das Bügeleisen von allein kälter werden?"), WG("Es bleibt heiß.", "Das Bügeleisen ist heißer als die Luft. Was geschieht dann mit der Energie?")], hint: "Wann hört der Energiefluss vom Bügeleisen zur Luft auf?", erklaerung: "Das Bügeleisen gibt Energie an die Luft ab, bis es Raumtemperatur hat." },
    { frage: "Ein Stück Butter aus dem Kühlschrank liegt im warmen Raum. Was gilt nach einigen Stunden?", richtig: "Es hat Raumtemperatur.", falsch: [WG("Es ist kälter als vorher.", "Die Luft ist wärmer als die Butter. In welche Richtung fließt Energie?"), WG("Es ist heißer als der Raum.", "Kann die Butter von allein wärmer werden als die Luft?")], hint: "Wann hört der Energiefluss zwischen Luft und Butter auf?", erklaerung: "Die Butter nimmt Energie aus der Luft auf, bis sie Raumtemperatur hat." },
  ],
  3: [
    { frage: "Ein Kühlschrank macht das Innere kälter als die Küche. Verletzt das die Regel „Energie fließt nur vom Warmen zum Kalten“?", richtig: "Nein, er braucht dafür elektrische Energie.", falsch: [WG("Ja, der Kühlschrank widerlegt die Regel.", "Die Regel gilt für Vorgänge, die von allein ablaufen. Läuft der Kühlschrank von allein?"), WG("Nein, er erzeugt Kälte.", "Kälte ist keine Größe der Physik. Wodurch wird die Energie nach außen gepumpt?")], hint: "Funktioniert ein Kühlschrank ohne Stecker?", erklaerung: "Von allein fließt Energie nur vom Warmen zum Kalten. Der Kühlschrank pumpt sie mit elektrischer Energie in die andere Richtung." },
    { frage: "Warum ist die Rückseite eines Kühlschranks warm?", richtig: "Dort gibt er Energie an die Küche ab.", falsch: [WG("Weil die Kälte nach hinten fließt.", "Kälte fließt nicht. Wohin bringt der Kühlschrank die Energie aus dem Innenraum?"), WG("Weil der Motor kaputt ist.", "Das ist normal. Wohin bringt der Kühlschrank die Energie aus dem Innenraum?")], hint: "Wohin bringt der Kühlschrank die Energie aus seinem Inneren?", erklaerung: "Der Kühlschrank transportiert Energie aus dem Innenraum nach hinten und gibt sie dort an die Küche ab." },
    { frage: "Eine Wärmepumpe heizt ein Haus mit Energie aus der kalten Außenluft. Wie ist das möglich?", richtig: "Sie nutzt dafür elektrische Energie.", falsch: [WG("Kalte Luft ist eigentlich wärmer.", "Die Außenluft ist kälter als das Haus. Wie kann trotzdem Energie nach innen gelangen?"), WG("Energie fließt von allein vom Kalten zum Warmen.", "Von allein fließt Energie nur vom Warmen zum Kalten. Was braucht die Wärmepumpe also?")], hint: "Läuft eine Wärmepumpe ohne Strom?", erklaerung: "Die Wärmepumpe pumpt Energie von der kalten Außenluft ins warme Haus. Dafür braucht sie elektrische Energie." },
    { frage: "Jemand sagt: „Ein Kühlschrank zeigt, dass Energie auch von allein vom Kalten zum Warmen fließt.“ Was ist falsch?", richtig: "„Von allein“ stimmt nicht.", falsch: [WG("Nichts, das stimmt so.", "Was passiert mit dem Kühlschrank, wenn man den Stecker zieht?"), WG("Im Kühlschrank fließt gar keine Energie.", "Die Rückseite wird warm. Wohin fließt also Energie?")], hint: "Was geschieht, wenn man den Stecker des Kühlschranks zieht?", erklaerung: "Der Kühlschrank braucht elektrische Energie. Ohne Strom wird er innen langsam so warm wie die Küche." },
    { frage: "Ein Kühlschrank wird ausgesteckt, die Tür bleibt zu. Was geschieht?", richtig: "Das Innere wird langsam warm.", falsch: [WG("Das Innere wird noch kälter.", "Ohne Strom pumpt nichts mehr. In welche Richtung fließt dann Energie?"), WG("Das Innere bleibt für immer kalt.", "Die Wände dämmen, aber nicht vollständig. In welche Richtung fließt Energie?")], hint: "Ohne Strom: In welche Richtung fließt Energie von allein?", erklaerung: "Ohne Strom fließt Energie von der warmen Küche ins kalte Innere, bis beide gleich warm sind." },
    { frage: "Was braucht man, damit Energie vom Kalten zum Warmen transportiert wird?", richtig: "Zusätzliche Energie, etwa elektrische.", falsch: [WG("Nichts, das geht von allein.", "Von allein fließt Energie nur vom Warmen zum Kalten. Was braucht man für die andere Richtung?"), WG("Einen besonders kalten Körper.", "Ein kalter Körper allein pumpt keine Energie. Was braucht man?")], hint: "Wie funktionieren Kühlschrank und Wärmepumpe?", erklaerung: "Für den Transport vom Kalten zum Warmen braucht man zusätzliche Energie, etwa elektrische wie beim Kühlschrank." },
    { frage: "Eine Klimaanlage kühlt ein Zimmer im Sommer. Wohin bringt sie die Energie aus dem Zimmer?", richtig: "Nach draußen in die wärmere Luft.", falsch: [WG("Sie vernichtet die Energie.", "Energie wird nicht vernichtet. Wohin wird sie gebracht?"), WG("In die kalte Erde unter dem Haus, von allein.", "Die Klimaanlage arbeitet mit Strom und gibt die Energie außen ab. Wo?")], hint: "Hast du schon die warme Luft am Außengerät einer Klimaanlage gespürt?", erklaerung: "Die Klimaanlage pumpt Energie aus dem Zimmer nach draußen. Dafür braucht sie elektrische Energie." },
    { frage: "Jemand sagt: „Eine Wärmepumpe erzeugt Wärme aus dem Nichts.“ Was ist richtig?", richtig: "Sie holt Energie aus der Umgebung.", falsch: [WG("Das stimmt so.", "Energie entsteht nicht aus dem Nichts. Woher kommt sie bei der Wärmepumpe?"), WG("Sie erzeugt die ganze Energie aus Strom.", "Ein Teil kommt aus der Umgebung. Woher?")], hint: "Woher kommt die Energie, die die Wärmepumpe ins Haus bringt?", erklaerung: "Die Wärmepumpe holt Energie aus Luft, Erde oder Wasser und braucht zusätzlich elektrische Energie dafür." },
  ],
};

function waermestromRichtung(level: Level, rng: Rng): Gen {
  return fragen(WÄRMESTROM[level], rng, 2);
}

/** waermetransport-arten (Katalog 1.8): Stufe 1 einfache Vorgänge, Stufe 2 Mehrfachtransport, Stufe 3 Maßnahmen gegen einen Transport */
const WAERMETRANSPORT_L1: KorbKarte[] = [
  { text: "Warme Luft steigt über dem Heizkörper auf.", korb: 0 }, { text: "Im Wasserkocher steigt warmes Wasser nach oben.", korb: 0 }, { text: "Warme Luft vom Föhn strömt ins Haar.", korb: 0 }, { text: "Warmes Meerwasser strömt mit dem Golfstrom nach Norden.", korb: 0 },
  { text: "Der Stiel eines Löffels in heißer Suppe wird warm.", korb: 1 }, { text: "Die Herdplatte erwärmt den Topfboden.", korb: 1 }, { text: "Eine Wärmflasche wärmt die Füße.", korb: 1 }, { text: "Ein Metallstab wird am anderen Ende warm.", korb: 1 },
  { text: "Die Sonne erwärmt die Erde.", korb: 2 }, { text: "Ein Lagerfeuer wärmt das Gesicht.", korb: 2 }, { text: "Eine Rotlichtlampe wärmt die Haut.", korb: 2 }, { text: "Ein glühender Ofen wärmt von Weitem.", korb: 2 },
];
const WAERMETRANSPORT_L2: Frage[] = [
  { frage: "Ein Heizkörper erwärmt ein Zimmer. Welche Transportarten wirken?", richtig: "Vor allem Konvektion, dazu Strahlung.", falsch: [WG("Nur Wärmeleitung durch die Luft.", "Die warme Luft steigt am Heizkörper auf und verteilt sich. Welche Art ist das?"), WG("Nur Strahlung, keine Konvektion.", "Fühlt man die warme Luft über dem Heizkörper aufsteigen? Welche Art ist das?")], hint: "Was macht die Luft am Heizkörper? Spürt man ihn auch von Weitem?", erklaerung: "Die warme Luft steigt auf und verteilt sich (Konvektion). Zusätzlich strahlt der Heizkörper Energie ab." },
  { frage: "Warum hält eine Thermoskanne Tee lange heiß?", richtig: "Sie behindert alle drei Transportarten.", falsch: [WG("Sie verhindert nur die Wärmestrahlung.", "Der luftleere Raum in der Wand behindert auch Leitung und Konvektion. Was noch?"), WG("Sie erzeugt selbst immer neue Wärme.", "Eine Thermoskanne hat keine Energiequelle. Was bewirkt sie?")], hint: "Was bewirken der luftleere Raum, die Verspiegelung und der Deckel?", erklaerung: "Der luftleere Zwischenraum behindert Leitung und Konvektion, die Verspiegelung die Strahlung, der Deckel die Konvektion nach oben." },
  { frage: "Wasser in einem Topf auf der Herdplatte wird überall warm. Welche Transportarten wirken?", richtig: "Leitung durch den Boden, dann Konvektion.", falsch: [WG("Nur Strahlung von der heißen Platte.", "Der Topfboden berührt die Platte. Wie kommt die Energie durch das Metall ins Wasser?"), WG("Nur Wärmeleitung im ruhenden Wasser.", "Im Wasser steigt warmes Wasser auf und kaltes sinkt ab. Welche Art ist das?")], hint: "Wie kommt die Energie durch den Topfboden? Wie verteilt sie sich im Wasser?", erklaerung: "Die Energie gelangt durch Leitung durch den Topfboden ins Wasser. Dort verteilt sie sich durch Konvektion." },
  { frage: "Am Lagerfeuer ist das Gesicht heiß, der Rücken kalt. Welche Transportart wärmt das Gesicht vor allem?", richtig: "Strahlung.", falsch: [WG("Konvektion.", "Die warme Luft steigt über dem Feuer nach oben. Kommt sie seitlich ins Gesicht?"), WG("Wärmeleitung.", "Luft leitet sehr schlecht, und das Gesicht berührt das Feuer nicht. Was bleibt?")], hint: "Das Gesicht berührt das Feuer nicht, und die warme Luft steigt nach oben. Was bleibt?", erklaerung: "Das Feuer strahlt Energie ab. Sie trifft das Gesicht, aber nicht den abgewandten Rücken." },
  { frage: "Ein Föhn trocknet Haare. Welche Transportarten wirken?", richtig: "Konvektion durch den Luftstrom.", falsch: [WG("Nur Strahlung des heißen Drahts.", "Der Föhn bläst warme Luft. Welche Art ist das?"), WG("Nur Wärmeleitung durchs Gehäuse.", "Das Gehäuse berührt die Haare nicht. Wie kommt die Energie dorthin?")], hint: "Was bläst der Föhn auf die Haare?", erklaerung: "Der Föhn bläst warme Luft auf die Haare. Die strömende Luft bringt die Energie mit: Konvektion." },
  { frage: "Eine Herdplatte ist heiß, die Hand ist darüber, aber nicht darauf. Welche Transportarten erwärmen die Hand?", richtig: "Konvektion und Strahlung.", falsch: [WG("Nur Wärmeleitung durch die Luft.", "Die Hand berührt die Platte nicht. Wie kommt die Energie dann zu ihr?"), WG("Gar keine, ohne Berührung.", "Man spürt die Hitze deutlich. Wie kommt die Energie zur Hand?")], hint: "Die Hand berührt die Platte nicht. Was steigt auf, und was strahlt?", erklaerung: "Warme Luft steigt zur Hand auf (Konvektion), zusätzlich strahlt die heiße Platte Energie ab." },
  { frage: "In einem Zimmer ist es unter der Decke wärmer als am Boden. Welche Transportart erklärt das?", richtig: "Konvektion.", falsch: [WG("Wärmeleitung.", "Luft leitet sehr schlecht. Was macht warme Luft im Zimmer?"), WG("Strahlung.", "Strahlung erklärt nicht, warum es oben wärmer ist. Was macht warme Luft?")], hint: "Was macht warme Luft im Zimmer?", erklaerung: "Warme Luft steigt nach oben, kühlere sinkt ab. Durch diese Konvektion ist es unter der Decke wärmer." },
  { frage: "Ein Solarkollektor auf dem Dach erwärmt Wasser für die Dusche. Welche Transportarten wirken nacheinander?", richtig: "Strahlung, Leitung, dann Konvektion.", falsch: [WG("Nur Konvektion der warmen Luft.", "Wie kommt die Energie von der Sonne zum Dach? Durch Luftströmung?"), WG("Nur Wärmeleitung durch das Dach.", "Zwischen Sonne und Erde ist fast leerer Raum. Wie kommt die Energie zum Dach?")], hint: "Wie kommt die Energie von der Sonne zum Kollektor, durch die Rohrwand ins Wasser, und mit dem Wasser in den Speicher?", erklaerung: "Die Sonne strahlt auf den Kollektor, die Energie wird durch die Rohrwand ins Wasser geleitet, das strömende Wasser bringt sie in den Speicher." },
];
const WAERMETRANSPORT_L3: Frage[] = [
  { frage: "Eine Rettungsdecke ist innen silbern. Gegen welche Transportart schützt sie vor allem?", richtig: "Gegen Strahlung.", falsch: [WG("Gegen Konvektion.", "Die Decke ist sehr dünn. Was bewirkt die silberne Oberfläche?"), WG("Gegen Wärmeleitung.", "Die Decke ist hauchdünn und dämmt kaum. Was bewirkt die silberne Oberfläche?")], hint: "Was bewirkt eine silberne, spiegelnde Fläche?", erklaerung: "Die spiegelnde Seite wirft die Strahlung des Körpers zurück. So gibt der Körper weniger Energie ab." },
  { frage: "Hauswände werden mit Styropor gedämmt. Gegen welche Transportart wirkt das vor allem?", richtig: "Gegen Wärmeleitung.", falsch: [WG("Gegen Strahlung.", "Styropor ist nicht spiegelnd. Was enthält es in vielen kleinen Kammern?"), WG("Gegen Konvektion im Zimmer.", "Die Dämmung liegt in der Wand. Was behindert die eingeschlossene Luft?")], hint: "Styropor besteht vor allem aus eingeschlossener Luft. Leitet Luft gut?", erklaerung: "Die eingeschlossene Luft leitet sehr schlecht. Die Dämmung behindert die Wärmeleitung durch die Wand." },
  { frage: "Warum hat ein Fenster zwei oder drei Glasscheiben mit Gas dazwischen?", richtig: "Das Gas leitet schlecht.", falsch: [WG("Damit mehr Licht hereinkommt.", "Mehr Scheiben lassen eher weniger Licht durch. Worum geht es dann?"), WG("Damit das Glas stabiler ist.", "Es geht um Energie im Winter. Was bewirkt die Gasschicht?")], hint: "Leitet eine Gasschicht gut oder schlecht?", erklaerung: "Die eingeschlossene Gasschicht leitet schlecht. Durch das Fenster geht weniger Energie nach draußen." },
  { frage: "Warum legt man einen Deckel auf den Kochtopf?", richtig: "Der Dampf nimmt weniger Energie mit.", falsch: [WG("Damit mehr Luft an das Wasser kommt.", "Der Deckel ändert die Masse nicht. Was hält er zurück?"), WG("Damit mehr Strahlung hereinkommt.", "Der Deckel lässt keine Strahlung herein. Was hält er zurück?")], hint: "Was steigt ohne Deckel aus dem Topf auf?", erklaerung: "Ohne Deckel steigen warme Luft und Dampf auf und nehmen Energie mit. Der Deckel behindert diese Konvektion." },
  { frage: "Warum tragen Menschen im Winter mehrere Kleidungsschichten?", richtig: "Die Luft dazwischen leitet schlecht.", falsch: [WG("Die Schichten erzeugen selbst Wärme.", "Kleidung hat keine Energiequelle. Was ist zwischen den Schichten?"), WG("Die Schichten saugen die Kälte auf.", "Kälte ist keine Größe der Physik. Was ist zwischen den Schichten?")], hint: "Was ist zwischen den Kleidungsschichten eingeschlossen?", erklaerung: "Zwischen den Schichten ist Luft eingeschlossen. Sie leitet schlecht und behindert die Wärmeleitung." },
  { frage: "Warum sind Rohre für heißes Wasser im Keller mit Schaumstoff umhüllt?", richtig: "Er behindert die Wärmeleitung.", falsch: [WG("Er schützt das Rohr vor Strahlung.", "Im Keller scheint keine Sonne. Was bewirkt der Schaumstoff?"), WG("Er macht das Wasser heißer.", "Schaumstoff hat keine Energiequelle. Was bewirkt er?")], hint: "Leitet Schaumstoff mit vielen Luftbläschen gut oder schlecht?", erklaerung: "Der Schaumstoff leitet schlecht. Das Wasser gibt auf dem Weg weniger Energie an den Keller ab." },
  { frage: "Warum hängen im Winter dicke Vorhänge vor den Fenstern?", richtig: "Sie behindern Konvektion am kalten Glas.", falsch: [WG("Sie erzeugen selbst etwas Wärme.", "Vorhänge haben keine Energiequelle. Was bewirken sie am Fenster?"), WG("Sie lassen mehr Sonnenstrahlung herein.", "Dicke Vorhänge halten eher Licht ab. Was bewirken sie am Fenster?")], hint: "Was geschieht mit der Luft, die am kalten Fenster abkühlt?", erklaerung: "Am kalten Glas kühlt Luft ab und sinkt, warme strömt nach. Der Vorhang behindert diese Strömung und dämmt zusätzlich." },
  { frage: "Warum werden Satelliten oft mit glänzender Folie umhüllt?", richtig: "Sie wirft Strahlung zurück.", falsch: [WG("Sie verhindert Konvektion im Weltraum.", "Im Weltraum gibt es kaum Luft für Konvektion. Was bewirkt die glänzende Folie?"), WG("Sie leitet die Energie besonders gut.", "Gute Leitung würde hier nicht schützen. Was bewirkt die glänzende Folie?")], hint: "Welche Transportart gibt es im fast leeren Weltraum vor allem?", erklaerung: "Im Weltraum wird Energie fast nur durch Strahlung übertragen. Die glänzende Folie wirft sie zurück." },
];

function waermetransportArten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = koerbe(rng, ["Konvektion", "Wärmeleitung", "Strahlung"], WAERMETRANSPORT_L1, 6);
    return {
      intro: [{ t: "text", parts: ["Ordne jeden Vorgang der passenden Transportart zu."] }],
      steps: [schritt("Ordne zu.", [k], "Strömt ein warmer Stoff mit? Wird Energie durch einen Körper hindurch weitergegeben? Oder kommt sie ohne Berührung an?", "Konvektion: Energie wird mit strömender Luft oder Flüssigkeit mitgenommen. Wärmeleitung: Energie wird durch einen Körper weitergegeben. Strahlung: Energie kommt ohne Stoff an.")],
      context: `waermetransport 1 ${k.left.join("|")}`,
    };
  }
  return fragen(level === 2 ? WAERMETRANSPORT_L2 : WAERMETRANSPORT_L3, rng, 2);
}

/** waermeleitung-materialien (Katalog 1.8): Stufe 1 Material mit höherer Leitung wählen, Stufe 2 Temperaturverlauf in Stäben deuten, Stufe 3 Dämmung bewerten */
const WAERMELEITUNG: Record<Level, Frage[]> = {
  1: [
    { frage: "Welcher Stoff leitet besser: Kupfer oder Holz?", richtig: "Kupfer.", falsch: [WG("Holz.", "Ein Holzlöffel bleibt in heißer Suppe kühl. Was folgt daraus?"), WG("Beide gleich gut.", "Ein Kupferstab wird am Ende schnell heiß, ein Holzstab nicht. Was folgt daraus?")], hint: "Welcher Löffel wird in heißer Suppe schneller heiß?", erklaerung: "Metalle wie Kupfer leiten sehr gut, Holz leitet schlecht." },
    { frage: "Welcher Stoff leitet schlechter: Luft oder Eisen?", richtig: "Luft.", falsch: [WG("Eisen.", "Ein Eisengeländer fühlt sich im Winter eiskalt an. Was sagt das über Eisen?"), WG("Beide gleich.", "Metalle und Gase leiten sehr verschieden. Welcher Stoff ist der schlechtere Leiter?")], hint: "Womit dämmt man Häuser, und woraus baut man Heizkörper?", erklaerung: "Luft leitet sehr schlecht. Deshalb dämmen Stoffe mit eingeschlossener Luft gut." },
    { frage: "Warum hat ein Kochtopf oft einen Griff aus Kunststoff?", richtig: "Kunststoff leitet schlecht.", falsch: [WG("Kunststoff leitet besonders gut.", "Dann würde der Griff heiß. Was soll er verhindern?"), WG("Kunststoff ist schwerer als Metall.", "Es geht nicht um die Masse. Was soll der Griff verhindern?")], hint: "Soll der Griff heiß werden?", erklaerung: "Kunststoff leitet schlecht. Der Griff bleibt kühl, obwohl der Topf heiß ist." },
    { frage: "Warum fühlt sich ein Metallgeländer im Winter kälter an als ein Holzgeländer gleicher Temperatur?", richtig: "Metall leitet die Energie schneller weg.", falsch: [WG("Metall ist wirklich viel kälter als Holz.", "Beide haben dieselbe Temperatur. Warum fühlt sich Metall trotzdem kälter an?"), WG("Holz erzeugt selbst etwas Wärme.", "Holz hat keine Energiequelle. Was ist bei Metall anders?")], hint: "Beide sind gleich kalt. Wie schnell nimmt jeder Stoff Energie aus der Hand auf?", erklaerung: "Metall leitet gut und nimmt der Hand schnell Energie ab. Deshalb fühlt es sich kälter an." },
    { frage: "Welcher Stoff eignet sich am besten für den Boden einer Pfanne?", richtig: "Ein Metall wie Aluminium.", falsch: [WG("Ein Schaumstoff wie Styropor.", "Styropor dämmt. Soll die Energie gut durch den Boden kommen?"), WG("Ein hartes Holz wie Buche.", "Holz leitet schlecht. Soll die Energie gut durch den Boden kommen?")], hint: "Soll die Energie gut oder schlecht durch den Pfannenboden kommen?", erklaerung: "Aluminium leitet gut. Die Energie der Platte kommt schnell zum Essen." },
    { frage: "Welcher Stoff leitet besser: Glas oder Silber?", richtig: "Silber.", falsch: [WG("Glas.", "Glas ist kein Metall. Welche Stoffe leiten besonders gut?"), WG("Beide gleich gut.", "Metalle und Glas leiten sehr verschieden. Welcher Stoff leitet besser?")], hint: "Welche Stoffe leiten besonders gut?", erklaerung: "Silber ist ein Metall und leitet sehr gut, viel besser als Glas." },
    { frage: "Warum frieren Tiere mit dichtem Fell weniger?", richtig: "Die Luft im Fell leitet schlecht.", falsch: [WG("Das Fell erzeugt selbst Wärme.", "Fell hat keine Energiequelle. Was ist im Fell eingeschlossen?"), WG("Das Fell leitet besonders gut.", "Dann würde das Tier schneller auskühlen. Was ist im Fell eingeschlossen?")], hint: "Was ist zwischen den Haaren eingeschlossen?", erklaerung: "Zwischen den Haaren ist Luft eingeschlossen. Sie leitet schlecht, das Tier gibt weniger Energie ab." },
    { frage: "Ein Eiswürfel liegt auf einem Metallblech, ein anderer auf einem Holzbrett. Welcher schmilzt schneller?", richtig: "Der auf dem Metallblech.", falsch: [WG("Der auf dem Holzbrett.", "Welcher Stoff leitet die Energie der Umgebung schneller zum Eis?"), WG("Beide gleich schnell.", "Metall und Holz leiten sehr verschieden. Was folgt daraus?")], hint: "Welcher Stoff leitet die Energie schneller zum Eis?", erklaerung: "Das Metall leitet die Energie aus der Umgebung schnell zum Eis. Es schmilzt dort schneller." },
  ],
  2: [
    { frage: "Ein Kupferstab und ein Eisenstab stecken mit einem Ende in heißem Wasser. Am anderen Ende misst man die Temperatur. Welcher Stab wird dort schneller warm?", richtig: "Der Kupferstab.", falsch: [WG("Der Eisenstab.", "Welches Metall leitet besser?"), WG("Beide gleich schnell.", "Kupfer und Eisen leiten verschieden gut. Was folgt daraus?")], hint: "Woraus bestehen gute Böden von Kochtöpfen?", erklaerung: "Kupfer leitet besser als Eisen. Am freien Ende steigt die Temperatur schneller." },
    { frage: "Eine Messung zeigt: Am freien Ende von Stab A steigt die Temperatur in 5 min um 20 K, bei Stab B um 5 K. Was folgt?", richtig: "Stab A leitet besser.", falsch: [WG("Stab B leitet besser.", "Bei welchem Stab kommt die Energie schneller am Ende an?"), WG("Beide leiten gleich.", "Die Temperatur steigt verschieden schnell. Was folgt daraus?")], hint: "Bei welchem Stab kommt die Energie schneller am freien Ende an?", erklaerung: "Am Ende von Stab A steigt die Temperatur schneller: A leitet besser." },
    { frage: "Entlang eines Metallstabs, der an einem Ende erhitzt wird, misst man die Temperatur. Wo ist sie am höchsten?", richtig: "Nahe am erhitzten Ende.", falsch: [WG("Am freien, kalten Ende.", "Die Energie kommt vom erhitzten Ende her. Wo ist es dann am wärmsten?"), WG("Überall gleich schnell.", "Die Energie muss sich erst durch den Stab ausbreiten. Ist es dann überall gleich warm?")], hint: "Woher kommt die Energie, und wie breitet sie sich aus?", erklaerung: "Die Energie breitet sich vom erhitzten Ende aus. Dort ist die Temperatur am höchsten, zum freien Ende hin nimmt sie ab." },
    { frage: "Ein Diagramm zeigt die Temperatur am freien Ende zweier Stäbe über der Zeit. Kurve A steigt steil, Kurve B flach. Was gilt?", richtig: "Stab A leitet besser.", falsch: [WG("Stab B leitet besser.", "Eine flache Kurve heißt: Die Temperatur steigt langsam. Was folgt für die Leitung?"), WG("Man kann nichts sagen.", "Die Kurven steigen verschieden schnell. Was bedeutet das?")], hint: "Was bedeutet eine steile Kurve für die Temperatur am freien Ende?", erklaerung: "Die steilere Kurve zeigt, dass die Energie schneller ankommt: Stab A leitet besser." },
    { frage: "Ein Glasstab und ein Aluminiumstab werden an einem Ende erhitzt. Am anderen Ende klebt je ein Wachskügelchen. Welches fällt zuerst ab?", richtig: "Das am Aluminiumstab.", falsch: [WG("Das am Glasstab.", "Welcher Stoff leitet die Energie schneller zum Wachs?"), WG("Beide gleichzeitig.", "Glas und Aluminium leiten sehr verschieden. Was folgt daraus?")], hint: "Welcher der beiden Stoffe ist ein Metall?", erklaerung: "Aluminium leitet viel besser als Glas. Das Wachs am Aluminiumstab schmilzt zuerst." },
    { frage: "Nach langer Zeit ist ein Stab, der an einem Ende in heißem Wasser steckt, am freien Ende nicht so heiß wie das Wasser. Warum?", richtig: "Er gibt unterwegs Energie an die Luft ab.", falsch: [WG("Die Energie bleibt ganz im Wasser.", "Der Stab ist am freien Ende ja wärmer geworden. Was geschieht unterwegs?"), WG("Der Stab leitet überhaupt keine Energie.", "Das freie Ende ist wärmer geworden. Was geschieht unterwegs mit der Energie?")], hint: "Was geschieht mit der Energie auf dem Weg durch den Stab, der von Luft umgeben ist?", erklaerung: "Der Stab gibt auf seiner ganzen Länge Energie an die kühlere Luft ab. Am Ende kommt weniger an." },
    { frage: "In einer Messreihe steigt die Temperatur am freien Ende eines Stabs gar nicht. Was ist der wahrscheinlichste Grund?", richtig: "Der Stab leitet sehr schlecht.", falsch: [WG("Der Stab leitet sehr gut.", "Dann würde die Temperatur schnell steigen. Was folgt, wenn sie gar nicht steigt?"), WG("Das Wasser ist viel zu heiß.", "Heißeres Wasser würde eher mehr Energie liefern. Woran liegt es?")], hint: "Was bedeutet es, wenn am freien Ende keine Energie ankommt?", erklaerung: "Kommt keine Energie an, leitet der Stab sehr schlecht, etwa aus Holz oder Kunststoff." },
    { frage: "Zwei Kupferstäbe gleicher Dicke stecken in heißem Wasser, einer ist doppelt so lang. Wo wird das freie Ende schneller warm?", richtig: "Beim kurzen Stab.", falsch: [WG("Beim langen Stab.", "Die Energie muss beim langen Stab einen längeren Weg zurücklegen. Was folgt daraus?"), WG("Bei beiden gleich schnell.", "Die Wege sind verschieden lang. Was folgt daraus?")], hint: "Welchen Weg muss die Energie bei jedem Stab zurücklegen?", erklaerung: "Beim kurzen Stab ist der Weg kürzer, die Energie kommt schneller am Ende an." },
  ],
  3: [
    { frage: "Welche Dämmung hält ein Haus besser warm: 5 cm oder 15 cm Styropor?", richtig: "15 cm Styropor.", falsch: [WG("5 cm Styropor.", "Bei einer dickeren Schicht muss die Energie einen längeren Weg nehmen. Was folgt daraus?"), WG("Beide gleich gut.", "Die Dicke ist verschieden. Spielt sie eine Rolle?")], hint: "Wie wirkt sich die Dicke der Dämmschicht auf den Energiefluss aus?", erklaerung: "Je dicker die Dämmschicht, desto weniger Energie fließt in derselben Zeit hindurch." },
    { frage: "Warum dämmt man Wände eher mit Mineralwolle als mit Beton?", richtig: "Mineralwolle leitet viel schlechter.", falsch: [WG("Beton leitet schlechter.", "Beton ist dicht und fest. Welcher Stoff schließt mehr Luft ein?"), WG("Mineralwolle ist schwerer.", "Mineralwolle ist leicht. Worauf kommt es beim Dämmen an?")], hint: "Welcher Stoff schließt viel Luft ein?", erklaerung: "Mineralwolle schließt viel Luft ein und leitet sehr schlecht. Beton leitet viel besser." },
    { frage: "Ein altes Haus wird gedämmt. Was ändert sich im Winter?", richtig: "Es geht weniger Energie nach draußen.", falsch: [WG("Es kommt mehr Kälte ins Haus herein.", "Kälte ist keine Größe der Physik. Was bewirkt die Dämmung?"), WG("Das Haus erzeugt dann selbst Wärme.", "Eine Dämmung hat keine Energiequelle. Was bewirkt sie?")], hint: "Was behindert eine Dämmschicht?", erklaerung: "Die Dämmung behindert den Energiefluss nach draußen. Man muss weniger heizen." },
    { frage: "Warum ist ein Fenster mit Dreifachverglasung besser als eines mit Einfachglas?", richtig: "Die Gasschichten dämmen.", falsch: [WG("Mehr Glas leitet besser.", "Gut leiten wäre im Winter schlecht. Was ist zwischen den Scheiben?"), WG("Es lässt mehr Kälte draußen.", "Kälte ist keine Größe der Physik. Was ist zwischen den Scheiben?")], hint: "Was ist zwischen den Scheiben eingeschlossen?", erklaerung: "Zwischen den Scheiben ist Gas eingeschlossen. Es leitet schlecht, durch das Fenster fließt weniger Energie nach draußen." },
    { frage: "Eine Kühlbox soll Getränke lange kalt halten. Welche Wand ist am besten?", richtig: "Dicker Schaumstoff.", falsch: [WG("Dünnes Aluminium.", "Aluminium leitet sehr gut. Bleiben die Getränke dann lange kalt?"), WG("Dünnes Glas.", "Glas ist dünn und dämmt wenig. Was wäre besser?")], hint: "Welche Wand behindert den Energiefluss von außen nach innen am stärksten?", erklaerung: "Dicker Schaumstoff schließt viel Luft ein und leitet schlecht. Die Getränke bleiben länger kalt." },
    { frage: "Warum isoliert eine nasse Jacke schlechter als eine trockene?", richtig: "Wasser leitet besser als Luft.", falsch: [WG("Wasser leitet schlechter als Luft.", "Dann würde die nasse Jacke besser wärmen. Was spürt man aber?"), WG("Nasse Stoffe erzeugen Kälte.", "Kälte ist keine Größe der Physik. Was ersetzt das Wasser in der Jacke?")], hint: "Was ersetzt das Wasser im Stoff der Jacke?", erklaerung: "Das Wasser verdrängt die Luft aus dem Stoff. Wasser leitet viel besser als Luft, der Körper kühlt schneller aus." },
    { frage: "Ein Fertighaus hat 20 cm Dämmung, ein altes Haus keine. Welches braucht im Winter weniger Heizenergie?", richtig: "Das Fertighaus.", falsch: [WG("Das alte Haus.", "Ohne Dämmung fließt mehr Energie nach draußen. Was folgt für die Heizung?"), WG("Beide gleich viel.", "Die Dämmung ist sehr verschieden. Spielt sie eine Rolle?")], hint: "Durch welche Wände fließt mehr Energie nach draußen?", erklaerung: "Die Dämmung behindert den Energiefluss nach draußen. Das gedämmte Haus braucht weniger Heizenergie." },
    { frage: "Was ist beim Dämmen wichtiger: ein Stoff, der Energie gut speichert, oder einer, der schlecht leitet?", richtig: "Ein Stoff, der schlecht leitet.", falsch: [WG("Ein Stoff, der Energie gut speichert.", "Eine Dämmung soll den Energiefluss nach draußen behindern. Welche Eigenschaft braucht sie dafür?"), WG("Ein Stoff, der gut leitet.", "Gut leiten würde Energie schnell nach draußen bringen. Ist das gewünscht?")], hint: "Was soll die Dämmung mit dem Energiefluss nach draußen tun?", erklaerung: "Eine Dämmung soll den Energiefluss behindern. Dafür braucht man einen Stoff, der schlecht leitet." },
  ],
};

function waermeleitungMaterialien(level: Level, rng: Rng): Gen {
  return fragen(WAERMELEITUNG[level], rng, 2);
}

/** konvektion-erklaeren (Katalog 1.8): Stufe 1 Richtung der Strömung, Stufe 2 Heizung im Raum oder Wind am Meer, Stufe 3 beides zusammen erklären */
const KONVEKTION: Record<Level, Frage[]> = {
  1: [
    { frage: "In welche Richtung strömt warme Luft über einem Heizkörper?", richtig: "Nach oben.", falsch: [WG("Nach unten.", "Warme Luft ist leichter als kalte Luft gleichen Volumens. Wohin bewegt sie sich?"), WG("Sie bleibt stehen.", "Die Luft über dem Heizkörper wird erwärmt. Was macht warme Luft?")], hint: "Ist warme Luft leichter oder schwerer als kalte?", erklaerung: "Warme Luft hat eine geringere Dichte als kalte. Sie steigt nach oben." },
    { frage: "In welche Richtung strömt kalte Luft an einem kalten Fenster?", richtig: "Nach unten.", falsch: [WG("Nach oben.", "Kalte Luft hat eine größere Dichte. Wohin bewegt sie sich?"), WG("Zur Seite ins Fenster hinein.", "Die Luft kann nicht ins Glas hinein. Was macht kalte Luft?")], hint: "Ist kalte Luft dichter oder weniger dicht als warme?", erklaerung: "Am kalten Fenster kühlt die Luft ab, wird dichter und sinkt nach unten." },
    { frage: "Was geschieht mit Wasser, das am Boden eines Topfes erwärmt wird?", richtig: "Es steigt auf.", falsch: [WG("Es bleibt am Boden.", "Warmes Wasser hat eine geringere Dichte. Bleibt es dann unten?"), WG("Es sinkt noch tiefer.", "Tiefer als der Boden geht es nicht. Was macht warmes Wasser?")], hint: "Ist warmes Wasser dichter oder weniger dicht als kaltes?", erklaerung: "Das erwärmte Wasser hat eine geringere Dichte und steigt auf. Kühleres Wasser sinkt nach." },
    { frage: "Warum steigt ein Heißluftballon?", richtig: "Die heiße Luft darin ist weniger dicht.", falsch: [WG("Die heiße Luft ist schwerer.", "Schwerere Luft würde sinken. Wie ist die Dichte der heißen Luft?"), WG("Der Brenner schiebt ihn hoch.", "Der Brenner erwärmt nur die Luft. Was macht warme Luft?")], hint: "Ist heiße Luft dichter oder weniger dicht als die kalte Außenluft?", erklaerung: "Die heiße Luft im Ballon hat eine geringere Dichte als die Außenluft. Der Ballon steigt." },
    { frage: "Über einer Kerze bewegt sich ein Papierwindrad. Warum?", richtig: "Warme Luft steigt auf.", falsch: [WG("Die Kerze bläst wie ein Föhn.", "Eine Kerze hat keinen Ventilator. Was macht die Luft über der Flamme?"), WG("Die Strahlung dreht das Rad.", "Strahlung schiebt das Rad kaum an. Was strömt nach oben?")], hint: "Was macht die Luft über der Flamme?", erklaerung: "Die Luft über der Flamme wird warm und steigt auf. Der Luftstrom dreht das Windrad." },
    { frage: "Warum ist es in einem Raum unter der Decke wärmer als am Boden?", richtig: "Warme Luft steigt nach oben.", falsch: [WG("Die Decke strahlt Wärme ab.", "Die Decke hat keine Energiequelle. Was macht warme Luft?"), WG("Kalte Luft steigt nach oben.", "Kalte Luft ist dichter. Wohin bewegt sie sich?")], hint: "Was macht warme Luft, was kalte?", erklaerung: "Warme Luft steigt nach oben, kühlere sinkt ab. Deshalb ist es unter der Decke wärmer." },
    { frage: "Was wird bei Konvektion bewegt?", richtig: "Ein Stoff, etwa Luft oder Wasser.", falsch: [WG("Nur Energie, ohne Stoff.", "Das wäre Strahlung. Was strömt bei Konvektion mit?"), WG("Nur die Teilchen am Ort, ohne Strömung.", "Das wäre Wärmeleitung. Was strömt bei Konvektion?")], hint: "Was strömt bei Konvektion mit, wenn warme Luft aufsteigt?", erklaerung: "Bei Konvektion strömt ein warmer Stoff, etwa Luft oder Wasser, und nimmt seine Energie mit." },
    { frage: "In welchem Stoff gibt es keine Konvektion?", richtig: "In einem festen Körper.", falsch: [WG("In Wasser.", "In Wasser steigt warmes Wasser auf. Gibt es dort Konvektion?"), WG("In Luft.", "In Luft steigt warme Luft auf. Gibt es dort Konvektion?")], hint: "Konvektion braucht einen Stoff, der strömen kann.", erklaerung: "In einem festen Körper kann nichts strömen. Konvektion gibt es nur in Flüssigkeiten und Gasen." },
  ],
  2: [
    { frage: "Warum hängt ein Heizkörper meist unter dem Fenster?", richtig: "Er erwärmt die kalte Luft dort.", falsch: [WG("Weil dort am wenigsten Platz ist.", "Es geht um die Luftströmung. Was geschieht am kalten Fenster mit der Luft?"), WG("Weil Fenster Energie hereinlassen.", "Im Winter geht durch Fenster eher Energie nach draußen. Was geschieht dort mit der Luft?")], hint: "Was geschieht mit der Luft am kalten Fenster?", erklaerung: "Am Fenster kühlt Luft ab und sinkt. Der Heizkörper erwärmt sie gleich, sie steigt auf und verteilt sich im Raum." },
    { frage: "Am Meer weht tagsüber oft ein Wind vom Meer zum Land. Warum?", richtig: "Über dem Land steigt warme Luft auf.", falsch: [WG("Über dem Meer steigt warme Luft auf.", "Was wird in der Sonne schneller warm, Land oder Meer?"), WG("Das Meer bläst die Luft weg.", "Das Meer bläst nicht. Wo steigt warme Luft auf?")], hint: "Wo steigt warme Luft auf, und woher strömt Luft nach?", erklaerung: "Das Land wird schneller warm, die Luft darüber steigt auf. Kühlere Luft vom Meer strömt nach." },
    { frage: "Nachts weht am Meer oft ein Wind vom Land zum Meer. Warum?", richtig: "Über dem Meer ist es dann wärmer.", falsch: [WG("Über dem Land ist es dann wärmer.", "Was kühlt nachts schneller ab, Land oder Meer?"), WG("Nachts gibt es keine Konvektion.", "Auch nachts gibt es Temperaturunterschiede. Wo steigt die Luft auf?")], hint: "Wo ist es nachts wärmer, und wohin strömt die Luft am Boden?", erklaerung: "Das Land kühlt nachts schneller ab. Über dem wärmeren Meer steigt Luft auf, Luft vom Land strömt nach." },
    { frage: "Warum zirkuliert die Luft in einem geheizten Zimmer?", richtig: "Warme Luft steigt, kühlere sinkt.", falsch: [WG("Die Möbel schieben die Luft.", "Möbel bewegen keine Luft. Was treibt die Strömung an?"), WG("Die Luft wird vom Heizkörper angesaugt und bleibt dort.", "Am Heizkörper steigt die Luft auf. Was geschieht danach?")], hint: "Was geschieht mit der Luft am Heizkörper und am kalten Fenster?", erklaerung: "Am Heizkörper steigt warme Luft auf, am Fenster sinkt kühle Luft ab. So entsteht ein Kreislauf." },
    { frage: "Warum ist bei einer Fußbodenheizung das Zimmer gleichmäßiger warm als mit einem kleinen Heizkörper?", richtig: "Warme Luft steigt überall auf.", falsch: [WG("Der Fußboden erzeugt Kälte.", "Kälte ist keine Größe der Physik. Wo wird die Luft erwärmt?"), WG("Es gibt dort keine Konvektion.", "Auch über dem Boden steigt warme Luft auf. Wo geschieht das?")], hint: "Wo wird die Luft bei einer Fußbodenheizung erwärmt?", erklaerung: "Die Luft wird über dem ganzen Boden erwärmt und steigt überall auf. Es entstehen keine kalten Ecken." },
    { frage: "Ein Gefrierschrank hat die Kühlschlangen oft oben. Warum?", richtig: "Gekühlte Luft sinkt nach unten.", falsch: [WG("Gekühlte Luft steigt nach oben.", "Kalte Luft ist dichter. Wohin bewegt sie sich?"), WG("Oben ist mehr Platz.", "Es geht um die Luftströmung. Was macht kalte Luft?")], hint: "Was macht kalte Luft: steigen oder sinken?", erklaerung: "Die oben gekühlte Luft sinkt ab und kühlt den ganzen Innenraum." },
    { frage: "Warum bilden sich über einem sonnigen Acker oft Aufwinde, die Vögel zum Kreisen nutzen?", richtig: "Warme Luft steigt über dem Acker auf.", falsch: [WG("Kalte Luft steigt über dem Acker auf.", "Der Acker wird in der Sonne warm. Was macht warme Luft?"), WG("Der Wind kommt immer von unten.", "Wind kommt nicht von allein von unten. Was steigt über dem warmen Acker auf?")], hint: "Was geschieht mit der Luft über dem warmen Boden?", erklaerung: "Der dunkle Acker wird warm, die Luft darüber steigt auf. Vögel lassen sich davon nach oben tragen." },
    { frage: "Warum gibt es in einem Kamin einen Zug nach oben?", richtig: "Die heißen Abgase steigen auf.", falsch: [WG("Kalte Luft drückt die Abgase nach unten.", "Dann gäbe es Rauch im Zimmer. Was machen die heißen Abgase?"), WG("Der Kamin saugt mit einem Motor.", "Ein gewöhnlicher Kamin hat keinen Motor. Was treibt den Zug an?")], hint: "Was machen heiße Gase im Vergleich zur kälteren Luft?", erklaerung: "Die heißen Abgase haben eine geringere Dichte und steigen auf. Frische Luft strömt unten nach." },
  ],
  3: [
    { frage: "Was haben der Wind am Meer am Tag und die Luftströmung im geheizten Zimmer gemeinsam?", richtig: "Warme Luft steigt, kühle strömt nach.", falsch: [WG("Beide entstehen durch Wärmeleitung.", "Luft leitet sehr schlecht. Was strömt in beiden Fällen?"), WG("Beide werden von der Sonne direkt angetrieben.", "Das Zimmer wird vom Heizkörper erwärmt. Was haben beide gemeinsam?")], hint: "Wo wird jeweils Luft erwärmt, und was geschieht dann?", erklaerung: "Beide Male wird Luft an einer Stelle erwärmt, steigt auf, und kühlere Luft strömt nach: Konvektion." },
    { frage: "Im Zimmer entspricht der Heizkörper beim Seewind am Tag …", richtig: "… dem warmen Land.", falsch: [WG("… dem kühlen Meer.", "Am Heizkörper steigt warme Luft auf. Wo steigt sie beim Seewind auf?"), WG("… dem Wind selbst.", "Der Heizkörper ist der Ort, wo Luft erwärmt wird. Welcher Ort ist das beim Seewind?")], hint: "Wo wird beim Seewind am Tag die Luft erwärmt und steigt auf?", erklaerung: "Wie am Heizkörper steigt beim Seewind über dem warmen Land die Luft auf." },
    { frage: "Im Zimmer entspricht das kalte Fenster beim Seewind am Tag …", richtig: "… dem kühlen Meer.", falsch: [WG("… dem warmen Land.", "Am kalten Fenster sinkt Luft ab. Wo sinkt sie beim Seewind ab?"), WG("… der Sonne.", "Das Fenster erwärmt nichts. Welcher Ort ist beim Seewind der kühle?")], hint: "Wo ist beim Seewind am Tag die kühle Luft, die nachströmt?", erklaerung: "Wie am kalten Fenster ist über dem kühlen Meer die Luft dichter und strömt zum Land nach." },
    { frage: "Was treibt jede Konvektionsströmung an?", richtig: "Temperatur- und damit Dichteunterschiede.", falsch: [WG("Allein die Strahlung der Sonne.", "Auch im Zimmer mit Heizkörper gibt es Konvektion. Was ist allen gemeinsam?"), WG("Ein Ventilator.", "Konvektion entsteht auch ohne Ventilator. Was treibt sie an?")], hint: "Warum steigt warme Luft auf und sinkt kalte ab?", erklaerung: "Warme Luft und warmes Wasser haben eine geringere Dichte. Diese Unterschiede treiben die Strömung an." },
    { frage: "Was hätte ein Zimmer ohne Konvektion, mit Heizkörper am Fenster?", richtig: "Warme Luft nur am Heizkörper.", falsch: [WG("Eine gleichmäßig warme Luft.", "Ohne Strömung bleibt die erwärmte Luft am Heizkörper. Verteilt sie sich dann?"), WG("Eine kältere Heizung.", "Der Heizkörper bleibt gleich warm. Was ändert sich im Raum?")], hint: "Wie würde sich die warme Luft ohne Strömung verteilen?", erklaerung: "Ohne Konvektion bliebe die warme Luft in der Nähe des Heizkörpers. Luft leitet schlecht, der Raum würde kaum warm." },
    { frage: "Warum dreht sich der Seewind nachts zum Landwind um?", richtig: "Das Land kühlt schneller ab.", falsch: [WG("Das Meer kühlt schneller ab.", "Wasser braucht viel Energie je Kelvin. Was kühlt nachts schneller ab?"), WG("Nachts ruht die Luft immer.", "Auch nachts gibt es Temperaturunterschiede. Was ist dann wärmer?")], hint: "Welcher Ort ist nachts wärmer, Land oder Meer?", erklaerung: "Nachts kühlt das Land schneller ab. Jetzt steigt über dem wärmeren Meer Luft auf, Luft vom Land strömt nach." },
    { frage: "Was ist beim Heizen im Zimmer und beim Seewind die Energiequelle?", richtig: "Heizkörper und Sonne.", falsch: [WG("In beiden Fällen der Wind.", "Der Wind ist die Strömung, nicht die Quelle. Was erwärmt die Luft?"), WG("In beiden Fällen das Meer.", "Im Zimmer gibt es kein Meer. Was erwärmt dort die Luft?")], hint: "Was erwärmt jeweils die Luft, die aufsteigt?", erklaerung: "Im Zimmer erwärmt der Heizkörper die Luft, am Meer erwärmt die Sonne das Land und damit die Luft." },
    { frage: "Ein Raum hat den Heizkörper an der Innenwand statt unter dem Fenster. Was ist der Nachteil?", richtig: "Am Fenster sinkt kalte Luft zum Boden.", falsch: [WG("Es gibt keinen Nachteil.", "Am kalten Fenster kühlt Luft ab. Was geschieht mit ihr, wenn dort nicht geheizt wird?"), WG("Der Heizkörper wird zu heiß.", "Die Heizung bleibt gleich warm. Was geschieht am kalten Fenster?")], hint: "Was geschieht mit der Luft am kalten Fenster, wenn dort nicht geheizt wird?", erklaerung: "Die am Fenster abgekühlte Luft sinkt zum Boden und strömt als kalter Zug durch den Raum." },
  ],
};

function konvektionErklaeren(level: Level, rng: Rng): Gen {
  return fragen(KONVEKTION[level], rng, 2);
}

// ---------------------------------------------------------------------------
// 1.9 Energie von der Sonne

function strahlungIntensitaet(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const P = pick(rng, [300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200]);
    const A = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8]);
    return rechne({
      kontext: `strahlung-intensitaet 1 ${P}`,
      aufgabe: `Eine Fläche von ${zahl(A)} m² empfängt ${zahl(P)} W Strahlungsleistung. Wie groß ist die Strahlungsintensität?`,
      gegeben: [G("P", "Leistung", P, "W"), G("A", "Fläche", A, "m²")],
      gesucht: ["S", "Strahlungsintensität", "W/m²"],
      formel: F9("S = P / A", "P/A", ["S", "P", "A"], [
        vertauscht("S = P \\cdot A", "Die Intensität ist Leistung pro Fläche, also geteilt."),
        vertauscht("S = A / P", "Die Fläche steht oben, die Leistung unten."),
      ], undefined, "Die Intensität ist die Leistung je Fläche."),
      antwort: "Die Strahlungsintensität beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const nachP = rng() < 0.5;
    if (nachP) {
      const S = pick(rng, [300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200]);
      const A = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8]);
      return rechne({
        kontext: `strahlung-intensitaet 2 P ${S}`,
        aufgabe: `Eine Fläche von ${zahl(A)} m² empfängt eine Strahlungsintensität von ${zahl(S)} W/m². Wie groß ist die Strahlungsleistung?`,
        gegeben: [G("S", "Strahlungsintensität", S, "W/m²"), G("A", "Fläche", A, "m²")],
        gesucht: ["P", "Leistung", "W"],
        formel: F9("S = P / A", "P/A", ["S", "P", "A"], [
          vertauscht("P = S / A", "Du hast durch die Fläche geteilt. Empfängt eine größere Fläche mehr oder weniger Leistung?"),
          vertauscht("P = A / S", "Du hast durch die Intensität geteilt. Empfängt eine Fläche bei stärkerer Strahlung mehr oder weniger Leistung?"),
        ], "S*A", "Wird die Intensität größer oder kleiner, wenn sich dieselbe Leistung auf eine größere Fläche verteilt?"),
        antwort: "Die Leistung beträgt {wert}.",
        zusammen: true,
      }, level, rng);
    }
    const S = pick(rng, [300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200]);
    const A = pick(rng, [100, 200, 300, 400, 500, 600, 700, 800]);
    return rechne({
      kontext: `strahlung-intensitaet 2 A ${S}`,
      aufgabe: `Eine Fläche empfängt ${zahl(S)} W/m² Strahlungsintensität. Die Strahlungsleistung beträgt ${zahl(S * A / 100)} W. Wie groß ist die Fläche?`,
      gegeben: [G("S", "Strahlungsintensität", S, "W/m²"), G("P", "Leistung", (S * A) / 100, "W")],
      gesucht: ["A", "Fläche", "m²"],
      formel: F9("S = P / A", "P/A", ["S", "P", "A"], [
        vertauscht("A = S / P", "Intensität und Leistung sind vertauscht. Braucht man für mehr Leistung mehr oder weniger Fläche?"),
        vertauscht("A = S \\cdot P", "Du hast mit der Intensität malgenommen. Braucht man bei stärkerer Strahlung mehr oder weniger Fläche?"),
      ], "P/S", "Wird die Intensität größer oder kleiner, wenn sich dieselbe Leistung auf eine größere Fläche verteilt?"),
      antwort: "Die Fläche beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const S = pick(rng, [400, 500, 600, 700, 800, 900, 1000]);
  const A = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8]);
  const t = pick(rng, [60, 120, 180, 240, 300, 360, 600, 900]);
  return rechne({
    kontext: `strahlung-intensitaet 3 ${S}`,
    aufgabe: `Eine Fläche von ${zahl(A)} m² empfängt ${zahl(t)} s lang eine Strahlungsintensität von ${zahl(S)} W/m². Wie viel Energie empfängt die Fläche?`,
    gegeben: [G("S", "Strahlungsintensität", S, "W/m²"), G("A", "Fläche", A, "m²"), G("t", "Zeit", t, "s")],
    gesucht: ["E", "Energie", "J"],
    formel: F9("E = S \\cdot A \\cdot t", "S*A*t", ["E", "S", "A", "t"], [
      vertauscht("E = S \\cdot A / t", "Die Zeit steht im Zähler."),
      vertauscht("E = S / (A \\cdot t)", "Die Zeit steht im Nenner."),
    ], undefined, "Wie hängt die empfangene Energie von der Intensität, der Fläche und der Zeit ab?"),
    antwort: "Die Energie beträgt {wert}.",
    zusammen: true,
  }, level, rng);
}

/** strahlung-groessenordnung (Katalog 1.9): Stufe 1 Solarkonstante zuordnen, Stufe 2 Intensität bei Bewölkung, Winter, Sommer, Stufe 3 Energieertrag abschätzen */
const STRAHLUNG_GROESSEN: Record<1 | 2, Frage[]> = {
  1: [
    { frage: "Was gibt die Solarkonstante an?", richtig: "Die Intensität oberhalb der Atmosphäre.", falsch: [WG("Die Intensität am Boden bei Sonne.", "Am Boden kommt weniger an als oben. Wo gilt die Solarkonstante?"), WG("Die gesamte Leistung der Sonne.", "Die Einheit ist W/m². Bezieht sich der Wert auf die ganze Sonne?")], hint: "Wo wird die Solarkonstante gemessen?", erklaerung: "Die Solarkonstante ist die Strahlungsintensität der Sonne oberhalb der Atmosphäre, auf eine Fläche, die zur Sonne zeigt." },
    { frage: "Welcher Wert ist die Solarkonstante?", richtig: "Etwa 1370 W/m².", falsch: [WG("Etwa 900 W/m².", "So viel kommt an einem klaren Sommertag am Boden an. Gilt die Solarkonstante am Boden?"), WG("Etwa 400 W/m².", "So viel kommt im Winter am Boden an. Gilt die Solarkonstante am Boden?")], hint: "Oberhalb der Atmosphäre wird nichts abgeschwächt. Ist der Wert dort größer oder kleiner als am Boden?", erklaerung: "Die Solarkonstante beträgt etwa 1370 W/m². Am Boden kommt weniger an." },
    { frage: "Warum kommt am Boden weniger an, als die Solarkonstante angibt?", richtig: "Die Luft schwächt die Strahlung.", falsch: [WG("Der Boden ist weiter von der Sonne weg.", "Die Sonne ist 150 Millionen km entfernt. Machen ein paar Kilometer etwas aus?"), WG("Die Sonne strahlt nach unten schwächer.", "Die Sonne strahlt in alle Richtungen gleich. Was liegt zwischen Weltraum und Boden?")], hint: "Was liegt zwischen dem Weltraum und dem Boden?", erklaerung: "Die Atmosphäre streut und absorbiert einen Teil der Strahlung. Am Boden kommt deshalb weniger an." },
    { frage: "In welcher Einheit gibt man die Solarkonstante an?", richtig: "In W/m².", falsch: [WG("In J.", "Joule ist eine Energie. Gibt die Solarkonstante eine Energie an?"), WG("In W.", "Watt ist eine Leistung. Bezieht sich die Solarkonstante auf eine Fläche?")], hint: "Die Solarkonstante ist eine Strahlungsintensität. Wie ist diese Größe festgelegt?", erklaerung: "Die Strahlungsintensität ist Leistung je Fläche, also W/m²." },
    { frage: "Eine Raumstation fliegt oberhalb der Atmosphäre. Welche Intensität trifft dort ein Solarmodul, das zur Sonne zeigt?", richtig: "Etwa 1370 W/m².", falsch: [WG("Etwa 900 W/m².", "Das ist ein Wert am Boden. Schwächt oben noch Luft die Strahlung?"), WG("Etwa 0 W/m².", "Im Weltraum scheint die Sonne. Was sollte die Strahlung dort aufhalten?")], hint: "Gibt es oberhalb der Atmosphäre Luft, die die Strahlung schwächt?", erklaerung: "Oberhalb der Atmosphäre trifft die volle Solarkonstante von etwa 1370 W/m² auf das Modul." },
    { frage: "Wie verhält sich die Solarkonstante zum Wert am Boden an einem klaren Sommertag?", richtig: "Sie ist etwa um die Hälfte größer.", falsch: [WG("Sie ist etwa zehnmal so groß.", "Am Boden kommen etwa 900 W/m² an. Ist 1370 W/m² das Zehnfache davon?"), WG("Sie ist kleiner.", "Die Luft schwächt die Strahlung. Wo ist sie dann stärker?")], hint: "Vergleiche 1370 W/m² mit etwa 900 W/m².", erklaerung: "1370 W/m² sind etwa das Anderthalbfache von 900 W/m²." },
    { frage: "Ändert sich die Solarkonstante zwischen Sommer und Winter stark?", richtig: "Nein, sie bleibt fast gleich.", falsch: [WG("Ja, im Winter ist sie viel kleiner.", "Die Solarkonstante gilt oberhalb der Atmosphäre für eine Fläche, die zur Sonne zeigt. Hängt sie vom Sonnenstand bei uns ab?"), WG("Ja, nachts ist sie null.", "Die Solarkonstante gilt für eine Fläche, die zur Sonne zeigt. Gibt es dort Nacht?")], hint: "Wo gilt die Solarkonstante? Spielt dort der Sonnenstand bei uns eine Rolle?", erklaerung: "Die Solarkonstante gilt oberhalb der Atmosphäre. Sie ändert sich im Jahr nur um wenige Prozent." },
    { frage: "Ein Satellit hat 10 m² Solarmodule, die zur Sonne zeigen. Welche Strahlungsleistung trifft auf sie?", richtig: "Etwa 13,7 kW.", falsch: [WG("Etwa 1,37 kW.", "Rechne P = S · A mit 1370 W/m² und 10 m² nach. Stimmt die Zehnerstelle?"), WG("Etwa 9 kW.", "Das wäre mit einem Wert vom Boden gerechnet. Gilt der für einen Satelliten?")], hint: "Welche Intensität gilt oberhalb der Atmosphäre? Rechne P = S · A.", erklaerung: "P = 1370 W/m² · 10 m² = 13 700 W, also etwa 13,7 kW." },
  ],
  2: [
    { frage: "Welcher Wert passt zu einem klaren Sommermittag in Deutschland?", richtig: "Etwa 900 W/m².", falsch: [WG("Etwa 1370 W/m².", "Das ist der Wert oberhalb der Atmosphäre. Was schwächt die Strahlung am Boden?"), WG("Etwa 100 W/m².", "So wenig kommt bei dichten Wolken an. Ist der Himmel hier klar?")], hint: "Die Luft schwächt die Strahlung, aber es gibt keine Wolken.", erklaerung: "An einem klaren Sommermittag kommen am Boden etwa 900 W/m² an." },
    { frage: "Welcher Wert passt zu einem klaren Wintermittag in Deutschland?", richtig: "Etwa 400 W/m².", falsch: [WG("Etwa 900 W/m².", "Das ist der Sommerwert. Wie hoch steht die Sonne im Winter?"), WG("Etwa 1370 W/m².", "Das ist der Wert oberhalb der Atmosphäre. Kommt so viel am Boden an?")], hint: "Wie hoch steht die Sonne im Winter mittags?", erklaerung: "Im Winter steht die Sonne tief. Mittags kommen auch bei klarem Himmel nur etwa 400 W/m² an." },
    { frage: "Welcher Wert passt zu einem Sommertag mit dichter Bewölkung?", richtig: "Etwa 100 W/m².", falsch: [WG("Etwa 900 W/m².", "Das ist der Wert bei klarem Himmel. Was machen dichte Wolken?"), WG("Etwa 0 W/m².", "Auch unter Wolken ist es hell. Kommt dann gar keine Strahlung an?")], hint: "Dichte Wolken schwächen die Strahlung stark, aber es bleibt hell.", erklaerung: "Dichte Wolken lassen nur einen kleinen Teil durch, etwa 100 W/m²." },
    { frage: "Warum ist die Intensität im Winter kleiner als im Sommer?", richtig: "Die Sonne steht tiefer.", falsch: [WG("Die Sonne ist im Winter weiter weg.", "Im Januar ist die Erde der Sonne sogar am nächsten. Was ändert sich am Himmel?"), WG("Die Sonne strahlt im Winter schwächer.", "Die Sonne strahlt das ganze Jahr fast gleich. Was ändert sich am Himmel?")], hint: "Wie hoch steht die Sonne mittags im Winter und im Sommer?", erklaerung: "Im Winter steht die Sonne tiefer. Die Strahlen treffen flacher auf und verteilen sich auf mehr Fläche, außerdem ist ihr Weg durch die Luft länger." },
    { frage: "Ein Lichtbündel trifft schräg statt senkrecht auf den Boden. Was ändert sich?", richtig: "Es verteilt sich auf mehr Fläche.", falsch: [WG("Es wird auf dem Boden heller.", "Dieselbe Leistung trifft schräg auf. Wird der Lichtfleck größer oder kleiner?"), WG("Nichts, je m² kommt gleich viel an.", "Halte eine Taschenlampe schräg auf den Tisch. Wird der Lichtfleck größer oder kleiner?")], hint: "Halte eine Taschenlampe schräg auf den Tisch. Was geschieht mit dem Lichtfleck?", erklaerung: "Schräg einfallende Strahlung verteilt sich auf eine größere Fläche. Je Quadratmeter kommt weniger an." },
    { frage: "Wie sollte ein Solarmodul stehen, damit möglichst viel Strahlung ankommt?", richtig: "Senkrecht zu den Sonnenstrahlen.", falsch: [WG("Parallel zu den Sonnenstrahlen.", "Dann streifen die Strahlen das Modul nur. Wie trifft am meisten Strahlung auf die Fläche?"), WG("Immer flach auf dem Boden.", "In Deutschland steht die Sonne nie genau über uns. Treffen die Strahlen dann senkrecht auf?")], hint: "Wann ist der Lichtfleck einer Taschenlampe am kleinsten und am hellsten?", erklaerung: "Steht das Modul senkrecht zu den Strahlen, verteilt sich die Strahlung auf die kleinste Fläche." },
    { frage: "Wann ist die Intensität am Boden am größten?", richtig: "An einem klaren Sommermittag.", falsch: [WG("An einem klaren Wintermittag.", "Wie hoch steht die Sonne im Winter mittags?"), WG("An einem bewölkten Sommermittag.", "Was machen die Wolken mit der Strahlung?")], hint: "Wann steht die Sonne am höchsten, und wann stören keine Wolken?", erklaerung: "Am größten ist die Intensität bei hoher Sonne und klarem Himmel, also an einem klaren Sommermittag." },
    { frage: "Warum ist die Intensität morgens kleiner als mittags?", richtig: "Die Strahlen treffen flacher auf.", falsch: [WG("Die Sonne ist morgens schwächer.", "Die Sonne strahlt den ganzen Tag gleich. Was ändert sich am Himmel?"), WG("Morgens ist die Luft kälter.", "Die Lufttemperatur ändert die Strahlung kaum. Wie hoch steht die Sonne morgens?")], hint: "Wie hoch steht die Sonne morgens?", erklaerung: "Morgens steht die Sonne tief. Die Strahlen treffen flacher auf und legen einen längeren Weg durch die Luft zurück." },
  ],
};

/** Stufe 3: Energieertrag eines Dachs überschlagen; Werte je Jahreszeit gekoppelt */
function strahlungErtragSchaetzen(rng: Rng): Gen {
  const szene = pick(rng, [
    { name: "an einem klaren Sommertag", S: 900, t: [4, 5, 6] },
    { name: "an einem klaren Frühlingstag", S: 700, t: [3, 4, 5] },
    { name: "an einem klaren Wintertag", S: 400, t: [2, 3, 4] },
  ] as const);
  const A = pick(rng, [10, 15, 20, 25, 30, 40]);
  const t = pick(rng, szene.t);
  const E = (szene.S * A * t) / 1000;
  const ohneZeit = (szene.S * A) / 1000;
  const r = (x: number) => `Etwa ${zahl(Number(x.toPrecision(3)))} kWh.`;
  return {
    intro: [{ t: "text", parts: [`Ein Dach hat ${zahl(A)} m² Fläche. ${szene.name.charAt(0).toUpperCase()}${szene.name.slice(1)} treffen etwa ${zahl(szene.S)} W/m² darauf, ${zahl(t)} Stunden lang.`] }],
    steps: [
      schritt("Wie viel Strahlungsenergie trifft etwa auf das Dach?", [wahl(rng, r(E), [
        WG(r(E * 1000), "Das ist die Zahl in Wh. Wie viele Wh sind 1 kWh?"),
        WG(r(E / 10), "Rechne S · A · t noch einmal nach. Stimmt die Zehnerstelle?"),
        WG(r(ohneZeit), "Das ist die Leistung in kW. Wie lange scheint die Sonne?"),
      ])], "Rechne S · A · t mit der Zeit in Stunden. Dann erhältst du Wh.", `E = ${zahl(szene.S)} W/m² · ${zahl(A)} m² · ${zahl(t)} h = ${zahl(szene.S * A * t)} Wh, also etwa ${zahl(E)} kWh.`),
    ],
    context: `strahlung-groessenordnung 3 ${szene.S} ${A} ${t}`,
  };
}

function strahlungGroessenordnung(level: Level, rng: Rng): Gen {
  if (level === 3) return strahlungErtragSchaetzen(rng);
  return fragen(STRAHLUNG_GROESSEN[level], rng, 2);
}

function strahlungSolarertrag(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const S = pick(rng, [400, 500, 600, 700, 800, 900, 1000]);
    const A = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5]);
    const t = pick(rng, [60, 120, 180, 240, 300, 600, 900, 1200]);
    return rechne({
      kontext: `strahlung-solarertrag 1 ${S}-${A}-${t}`,
      aufgabe: `Ein Solarpanel mit ${zahl(A)} m² Fläche empfängt ${zahl(t)} s lang eine Strahlungsintensität von ${zahl(S)} W/m². Wie viel Energie empfängt es?`,
      gegeben: [G("S", "Strahlungsintensität", S, "W/m²"), G("A", "Fläche", A, "m²"), G("t", "Zeit", t, "s")],
      gesucht: ["E", "Energie", "J"],
      formel: F9("E = S \\cdot A \\cdot t", "S*A*t", ["E", "S", "A", "t"], [
        vertauscht("E = S \\cdot A / t", "Die Zeit steht im Zähler."),
        vertauscht("E = S / (A \\cdot t)", "Die Zeit steht im Nenner."),
      ], undefined, "Wie hängt die empfangene Energie von der Intensität, der Fläche und der Zeit ab?"),
      antwort: "Die Energie beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const S = pick(rng, [400, 500, 600, 700, 800, 900, 1000]);
    const A = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5]);
    const t = pick(rng, [60, 120, 180, 240, 300, 600, 900]);
    const eta = pick(rng, [10, 12, 15, 18, 20, 22, 25]);
    return rechne({
      kontext: `strahlung-solarertrag 2 ${S}-${A}-${t}-${eta}`,
      aufgabe: `Ein Solarpanel mit ${zahl(A)} m² Fläche empfängt ${zahl(t)} s lang eine Strahlungsintensität von ${zahl(S)} W/m². Der Wirkungsgrad beträgt ${zahl(eta)} %. Wie viel elektrische Energie liefert es?`,
      gegeben: [G("S", "Strahlungsintensität", S, "W/m²"), G("A", "Fläche", A, "m²"), G("t", "Zeit", t, "s"), G("η", "Wirkungsgrad", eta / 100, "")],
      gesucht: ["E", "Energie", "J"],
      formel: F9("E = S \\cdot A \\cdot η \\cdot t", "S*A*η*t", ["E", "S", "A", "η", "t"], [
        vertauscht("E = S \\cdot A \\cdot t", "Der Wirkungsgrad muss berücksichtigt werden."),
        vertauscht("E = S \\cdot A \\cdot t / η", "Der Wirkungsgrad ist der Anteil der empfangenen Energie."),
      ], undefined, "Wird die ganze empfangene Energie in elektrische Energie umgewandelt?"),
      antwort: "Die elektrische Energie beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  // Stufe 3: Tagesbedarf eines Haushalts mit der nötigen Modulfläche vergleichen; Intensität und Sonnenstunden je Jahreszeit gekoppelt
  const szene = pick(rng, [
    { name: "im Sommer", S: 800, t: [5, 6, 8] },
    { name: "im Frühling", S: 600, t: [4, 5, 6] },
    { name: "im Winter", S: 400, t: [2, 3, 4] },
  ] as const);
  const t = pick(rng, szene.t);
  const eta = pick(rng, [15, 20, 25]);
  const E = pick(rng, [4, 5, 6, 8, 10, 12]);
  const A = (E * 1000) / (szene.S * (eta / 100) * t);
  const faktor = pick(rng, [0.5, 0.7, 1.5, 2]);
  const dach = Math.max(5, Math.round((A * faktor) / 5) * 5);
  const reicht = dach >= A;
  const basis = rechne({
    kontext: `strahlung-solarertrag 3 ${szene.S}-${t}-${eta}-${E}`,
    aufgabe: `Ein Haushalt braucht am Tag ${zahl(E)} kWh elektrische Energie. ${szene.name.charAt(0).toUpperCase()}${szene.name.slice(1)} treffen ${zahl(t)} Stunden am Tag etwa ${zahl(szene.S)} W/m² auf Solarmodule mit ${zahl(eta)} % Wirkungsgrad. Wie viel Modulfläche braucht man?`,
    gegeben: [G("E", "elektrische Energie", E, "kWh"), G("S", "Strahlungsintensität", szene.S, "W/m²"), G("t", "Zeit", t, "h"), G("η", "Wirkungsgrad", eta / 100, "")],
    gesucht: ["A", "Fläche", "m²"],
    formel: F9("A = E / (S \\cdot η \\cdot t)", "E/(S*η*t)", ["A", "E", "S", "η", "t"], [
      vertauscht("A = S \\cdot η \\cdot t / E", "Je mehr Energie gebraucht wird, desto mehr Fläche braucht man. Wo muss E dann stehen?"),
      vertauscht("A = E \\cdot S \\cdot η \\cdot t", "Je stärker die Sonne scheint, desto weniger Fläche braucht man. Passt das zu dieser Formel?"),
    ], undefined, "Wie viel Energie liefert 1 m² Modul am Tag? Wie oft passt das in den Bedarf?"),
    antwort: "Man braucht {wert} Modulfläche.",
    zusammen: true,
  }, level, rng);
  const bewerten = schritt(`Auf das Dach passen ${zahl(dach)} m² Module. Reicht das ${szene.name} für den Tagesbedarf?`, [wahl(rng, reicht ? "Ja, die Fläche reicht." : "Nein, die Fläche reicht nicht.", [
    WG(reicht ? "Nein, die Fläche reicht nicht." : "Ja, die Fläche reicht.", `Vergleiche ${zahl(dach)} m² mit deinem Ergebnis. Was ist größer?`),
  ])], "Vergleiche die Dachfläche mit der Fläche, die du berechnet hast.", `Nötig sind etwa ${zahl(Number(A.toPrecision(3)))} m², auf das Dach passen ${zahl(dach)} m². ${reicht ? "Das reicht." : "Das reicht nicht."}`);
  return { intro: basis.intro, steps: [...basis.steps, bewerten], context: `strahlung-solarertrag 3 ${szene.S}-${t}-${eta}-${E}-${dach}` };
}

// ---------------------------------------------------------------------------
// 1.10 Energieentwertung und nicht umkehrbare Vorgänge

/** entwertung-umkehrbar (Katalog 1.10): Stufe 1 kommt der Vorgang von allein vor oder nie, Stufe 2 Grund (Energiestrom in die Umgebung) wählen,
 *  Stufe 3 Ausnahmen mit Zufuhr von Energie von außen erklären */
const UMKEHRBAR_KARTEN: KorbKarte[] = [
  { text: "Heißer Tee kühlt im Zimmer ab.", korb: 0 }, { text: "Ein rollender Ball wird langsamer und bleibt liegen.", korb: 0 }, { text: "Ein Eiswürfel schmilzt im warmen Zimmer.", korb: 0 },
  { text: "Ein Pendel schwingt immer weniger weit.", korb: 0 }, { text: "Ein Fahrrad rollt ohne Treten aus.", korb: 0 }, { text: "Ein Duft aus einer offenen Flasche verteilt sich im Raum.", korb: 0 },
  { text: "Kalter Tee wird im Zimmer heiß.", korb: 1 }, { text: "Ein liegender Ball beginnt zu rollen.", korb: 1 }, { text: "Wasser gefriert im warmen Zimmer.", korb: 1 },
  { text: "Ein ruhendes Pendel beginnt zu schwingen.", korb: 1 }, { text: "Warme Bremsen kühlen ab, und das Fahrrad fährt los.", korb: 1 }, { text: "Der Duft sammelt sich wieder in der Flasche.", korb: 1 },
];
const UMKEHRBAR_GRUND: Frage[] = [
  { frage: "Ein Ball springt mehrmals auf und bleibt liegen. Warum springt er nicht von allein wieder hoch?", richtig: "Seine Energie ist in der Umgebung verteilt.", falsch: [WG("Seine Energie ist einfach verschwunden.", "Energie bleibt erhalten. Wo steckt sie jetzt?"), WG("Der Ball ist beim Springen schwerer geworden.", "Die Masse des Balls ändert sich nicht. Wohin ist seine Energie geflossen?")], hint: "Was wird beim Aufprall ein wenig warm?", erklaerung: "Bei jedem Aufprall fließt Energie als thermische Energie in Ball, Boden und Luft. Von dort kommt sie nicht von allein zurück." },
  { frage: "Ein Fahrrad rollt aus. Wo steckt seine Bewegungsenergie danach?", richtig: "Als thermische Energie in der Umgebung.", falsch: [WG("Sie ist danach ganz aufgebraucht.", "Energie wird nicht aufgebraucht. Was wird beim Rollen ein wenig warm?"), WG("Als Höhenenergie im stehenden Fahrrad.", "Das Fahrrad ist nicht höher als vorher. Was wird beim Rollen ein wenig warm?")], hint: "Was wird beim Rollen ein wenig warm?", erklaerung: "Durch Reibung in Lagern, Reifen und Luft wird die Bewegungsenergie zu thermischer Energie der Umgebung." },
  { frage: "Die Luft um ein ausgerolltes Fahrrad ist etwas wärmer. Warum schiebt sie das Fahrrad nicht wieder an?", richtig: "Ihre Energie ist auf sehr viele Teilchen verteilt.", falsch: [WG("In der warmen Luft steckt keine Energie.", "Die Luft ist etwas wärmer geworden. Hat sie dann Energie?"), WG("Luft kann ein Fahrrad gar nicht bewegen.", "Wind bewegt Windräder. Was ist bei der leicht erwärmten Luft anders?")], hint: "Bewegen sich die Luftteilchen alle in dieselbe Richtung?", erklaerung: "Die Energie steckt in der ungeordneten Bewegung sehr vieler Luftteilchen. So verteilt kann sie das Fahrrad nicht anschieben." },
  { frage: "Heißer Tee kühlt ab. Was geschieht mit seiner Energie?", richtig: "Sie verteilt sich in der Zimmerluft.", falsch: [WG("Sie wird beim Abkühlen vernichtet.", "Energie bleibt erhalten. Wohin fließt sie?"), WG("Sie bleibt ganz im Tee.", "Der Tee wird kälter. Kann die Energie dann im Tee bleiben?")], hint: "Wohin fließt Energie vom heißen Tee?", erklaerung: "Die Energie fließt vom Tee in die kältere Luft und verteilt sich dort. Von allein sammelt sie sich nicht wieder im Tee." },
  { frage: "Was haben Vorgänge gemeinsam, die nicht von allein rückwärts ablaufen?", richtig: "Energie fließt in die Umgebung.", falsch: [WG("Energie wird erzeugt.", "Energie wird weder erzeugt noch vernichtet. Wohin fließt sie bei solchen Vorgängen?"), WG("Es fließt elektrischer Strom.", "Ein rollender Ball hat keinen Strom. Was haben alle Vorgänge gemeinsam?")], hint: "Denke an den rollenden Ball und den abkühlenden Tee. Was geschieht jedes Mal mit der Energie?", erklaerung: "Bei diesen Vorgängen fließt Energie in die Umgebung und verteilt sich. Deshalb laufen sie nicht von allein rückwärts." },
  { frage: "Ein Pendel schwingt immer weniger weit. Wohin geht seine Energie?", richtig: "In Luft und Aufhängung.", falsch: [WG("In Höhenenergie, die es behält.", "Das Pendel schwingt immer weniger hoch. Behält es dann Höhenenergie?"), WG("Sie verschwindet.", "Energie bleibt erhalten. Was wird ein wenig warm?")], hint: "Woran reibt sich das Pendel?", erklaerung: "Durch Reibung an der Aufhängung und mit der Luft wird die Energie zu thermischer Energie der Umgebung." },
  { frage: "Beim Bremsen werden die Bremsscheiben heiß. Kann diese Energie das Auto von allein wieder anfahren lassen?", richtig: "Nein, sie fließt in die Umgebung.", falsch: [WG("Ja, sobald man die Bremse löst.", "Hast du schon ein Auto gesehen, das nach dem Bremsen von allein losfährt?"), WG("Ja, wenn die Scheiben heiß genug sind.", "Heiße Bremsen kühlen ab. Wohin fließt die Energie dabei?")], hint: "Was geschieht mit heißen Bremsen nach dem Halt?", erklaerung: "Die heißen Bremsen geben ihre Energie an die Luft ab. Von dort kommt sie nicht von allein zurück." },
  { frage: "Eine Kugel rollt in einer Schüssel hin und her und bleibt unten liegen. Warum rollt sie nicht von allein wieder hoch?", richtig: "Ihre Energie ist als thermische Energie verteilt.", falsch: [WG("Die Schüssel hält sie unten fest.", "Die Schüssel zieht nicht an der Kugel. Wohin ist ihre Energie geflossen?"), WG("Sie hatte von Anfang an keine Energie.", "Oben am Rand hatte sie Höhenenergie. Wo steckt diese jetzt?")], hint: "Oben hatte die Kugel Höhenenergie. Wohin ist sie geflossen?", erklaerung: "Durch Reibung wird die Energie der Kugel zu thermischer Energie von Kugel, Schüssel und Luft." },
];
const UMKEHRBAR_AUSNAHME: Frage[] = [
  { frage: "Ein Gefrierschrank macht aus Wasser Eis. Warum widerspricht das nicht der Regel?", richtig: "Er bekommt elektrische Energie.", falsch: [WG("Wasser gefriert auch im Zimmer von allein.", "Gefriert Wasser bei 20 °C von allein?"), WG("Er erzeugt Kälte.", "Kälte ist keine Energieform. Was bekommt das Gerät aus der Steckdose?")], hint: "Funktioniert ein Gefrierschrank ohne Stecker?", erklaerung: "Von allein gefriert Wasser im warmen Raum nicht. Der Gefrierschrank braucht dafür Energie von außen." },
  { frage: "Ein Ball liegt am Boden. Wie kommt er wieder nach oben?", richtig: "Jemand hebt ihn hoch.", falsch: [WG("Er springt von allein hoch.", "Woher sollte die Energie dafür kommen?"), WG("Die warme Luft hebt ihn.", "Die Energie der Luft ist auf sehr viele Teilchen verteilt. Kann sie den Ball heben?")], hint: "Woher kommt die Energie, die der Ball oben als Höhenenergie hat?", erklaerung: "Der Ball kommt nur mit Energie von außen wieder hoch, zum Beispiel durch eine Hand." },
  { frage: "Kalter Tee wird auf der Herdplatte wieder heiß. Warum ist das kein Widerspruch zur Regel?", richtig: "Die Herdplatte führt Energie zu.", falsch: [WG("Der Tee holt sich seine Energie aus der Luft zurück.", "Die Luft ist kälter als der heiße Tee. Kann sie ihn heiß machen?"), WG("Es ist ein Widerspruch.", "Der Tee wird ja nicht von allein heiß. Woher kommt die Energie?")], hint: "Wird der Tee von allein heiß?", erklaerung: "Der Tee wird nicht von allein heiß. Die Herdplatte führt ihm Energie von außen zu." },
  { frage: "Mia sagt: „Ein Akku, der sich auflädt, läuft von allein rückwärts.“ Ben sagt: „Er braucht Energie aus der Steckdose.“ Wer hat recht?", richtig: "Ben.", falsch: [WG("Mia.", "Lädt sich ein leerer Akku ohne Ladegerät auf?"), WG("Keiner von beiden.", "Woher bekommt der Akku beim Laden seine Energie?")], hint: "Was braucht ein Akku, damit er sich auflädt?", erklaerung: "Ein Akku lädt sich nicht von allein auf. Er braucht elektrische Energie von außen." },
  { frage: "Ein Pumpspeicherwerk pumpt Wasser bergauf. Was braucht es dafür?", richtig: "Elektrische Energie für die Pumpen.", falsch: [WG("Nichts, Wasser fließt auch bergauf.", "Fließt Wasser von allein bergauf?"), WG("Die thermische Energie des Wassers.", "Kann die Energie im kühlen Wasser die Pumpen antreiben?")], hint: "Was ist nötig, damit Wasser nach oben kommt?", erklaerung: "Wasser fließt von allein nur bergab. Zum Hochpumpen braucht man elektrische Energie von außen." },
  { frage: "Ein Uhrwerk ist abgelaufen. Wie läuft es wieder?", richtig: "Man zieht es mit der Hand auf.", falsch: [WG("Es zieht sich nachts von allein auf.", "Woher sollte die Energie zum Spannen der Feder kommen?"), WG("Die Wärme im Zimmer spannt die Feder.", "Die Energie im Zimmer ist auf sehr viele Teilchen verteilt. Kann sie eine Feder spannen?")], hint: "Woher bekommt die Feder ihre Spannenergie?", erklaerung: "Die Feder wird nur durch Energie von außen wieder gespannt, etwa durch die Hand." },
  { frage: "Was gilt für einen Vorgang, der „rückwärts“ abläuft, etwa Eis im Gefrierschrank?", richtig: "Er braucht Energie von außen.", falsch: [WG("Er läuft ganz von allein ab.", "Gefriert Wasser im Zimmer von allein?"), WG("Er erzeugt Energie aus dem Nichts.", "Energie wird nicht erzeugt. Was braucht der Gefrierschrank?")], hint: "Funktioniert der Gefrierschrank ohne Strom?", erklaerung: "Ein Vorgang läuft nur dann rückwärts ab, wenn Energie von außen zugeführt wird." },
  { frage: "Ein Elektroauto fährt einen Berg hinauf. Woher kommt seine Höhenenergie?", richtig: "Aus der Energie im Akku.", falsch: [WG("Aus der Wärme der Straße.", "Die Energie in der Straße ist auf sehr viele Teilchen verteilt. Kann sie ein Auto anheben?"), WG("Sie entsteht von allein.", "Energie entsteht nicht von allein. Was hat das Auto an Bord?")], hint: "Was hat das Auto an Bord?", erklaerung: "Die Energie kommt aus dem Akku. Ohne diese Zufuhr würde das Auto nicht von allein bergauf fahren." },
];

function entwertungUmkehrbar(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = koerbe(rng, ["Kommt von allein vor", "Kommt von allein nie vor"], UMKEHRBAR_KARTEN, 6);
    return {
      intro: [{ t: "text", parts: ["Manche Vorgänge laufen von allein ab, ihre Umkehrung aber nie. Ordne jeden Vorgang zu."] }],
      steps: [schritt("Ordne zu.", [k], "Hast du so etwas schon einmal beobachtet, ohne dass jemand nachgeholfen hat?", "Abkühlen, Ausrollen und Schmelzen im warmen Raum laufen von allein ab. Die Umkehrung kommt von allein nie vor.")],
      context: `entwertung-umkehrbar 1 ${k.left.join("|")}`,
    };
  }
  return fragen(level === 2 ? UMKEHRBAR_GRUND : UMKEHRBAR_AUSNAHME, rng, 2);
}

/** entwertung-begriff (Katalog 1.10): Stufe 1 Lückensätze zur Entwertung, Stufe 2 Beispiele als Energiekette, Stufe 3 „Energie sparen“ heißt „Entwertung begrenzen“ */
const ENTWERTUNG_BEGRIFF: Record<Level, Frage[]> = {
  1: [
    { frage: "Was bedeutet Energieentwertung?", richtig: "Die Energie ist schlechter nutzbar.", falsch: [WG("Die Energie wird weniger.", "Energie bleibt erhalten. Was ändert sich dann?"), WG("Die Energie wird vernichtet.", "Kann Energie vernichtet werden? Was ändert sich stattdessen?")], hint: "Bleibt die Menge der Energie gleich?", erklaerung: "Bei der Entwertung bleibt die Energie erhalten. Sie ist danach aber schlechter nutzbar." },
    { frage: "Ergänze: „Bei der Entwertung bleibt die Energie …, sie ist aber schlechter nutzbar.“", richtig: "erhalten", falsch: [WG("verschwunden", "Energie verschwindet nie. Was gilt für ihre Menge?"), WG("kleiner", "Die Menge der Energie ändert sich nicht. Welches Wort passt?")], hint: "Was sagt der Energieerhaltungssatz?", erklaerung: "Die Energie bleibt erhalten. Nur ihre Nutzbarkeit nimmt ab." },
    { frage: "Ergänze: „Entwertete Energie steckt meist als … Energie in der Umgebung.“", richtig: "thermische", falsch: [WG("elektrische", "Wird die Umgebung beim Bremsen elektrisch geladen? Was wird sie?"), WG("chemische", "Beim Bremsen entstehen keine neuen Stoffe. Was wird die Umgebung?")], hint: "Was spürst du an Bremsen nach einer langen Abfahrt?", erklaerung: "Entwertete Energie steckt meist als thermische Energie in der Umgebung." },
    { frage: "Welche Energie ist am besten nutzbar?", richtig: "Die elektrische Energie im Akku.", falsch: [WG("Die thermische Energie der Zimmerluft.", "Kannst du mit der Wärme der Zimmerluft ein Handy laden?"), WG("Die thermische Energie im Meerwasser.", "Das Meer ist kaum wärmer als seine Umgebung. Kann man damit leicht etwas antreiben?")], hint: "Mit welcher Energie kannst du sofort ein Gerät betreiben?", erklaerung: "Elektrische Energie lässt sich für fast alles nutzen. Thermische Energie bei Umgebungstemperatur kaum." },
    { frage: "Ein Fahrrad bremst bis zum Stillstand. Was gilt für die Energie?", richtig: "Sie bleibt gleich und wird entwertet.", falsch: [WG("Sie wird kleiner.", "Energie bleibt erhalten. Was ändert sich?"), WG("Sie wird größer.", "Energie wird nicht erzeugt. Was ändert sich?")], hint: "Bleibt die Menge der Energie gleich? Ist sie danach noch gut nutzbar?", erklaerung: "Die Menge der Energie bleibt gleich. Als thermische Energie der Umgebung ist sie aber kaum noch nutzbar." },
    { frage: "Die Bremsen eines Autos werden heiß und kühlen wieder ab. Warum kann man diese Energie kaum nutzen?", richtig: "Sie verteilt sich in der Umgebung.", falsch: [WG("Es ist keine Energie mehr da.", "Die Luft ist etwas wärmer geworden. Ist dann Energie da?"), WG("Heiße Bremsen haben keine Energie.", "Heiße Bremsen haben thermische Energie. Warum lässt sie sich trotzdem schlecht nutzen?")], hint: "Wohin fließt die Energie, wenn die Bremsen abkühlen?", erklaerung: "Die Energie verteilt sich auf sehr viele Luftteilchen. So verteilt ist sie kaum noch nutzbar." },
    { frage: "Ergänze: „Ein Vorgang, bei dem Energie in die Umgebung fließt, läuft nicht von allein …“", richtig: "rückwärts", falsch: [WG("ab", "Ein heißer Tee kühlt ja von allein ab. Was kommt von allein nie vor?"), WG("schneller", "Es geht um die Richtung des Vorgangs. Was kommt von allein nie vor?")], hint: "Denke an heißen Tee, der abkühlt. Was kommt nie vor?", erklaerung: "Solche Vorgänge laufen nicht von allein rückwärts. Kalter Tee wird nicht von allein heiß." },
    { frage: "Eine Glühlampe leuchtet. Wo steckt am Ende fast die ganze Energie?", richtig: "Als thermische Energie im Raum.", falsch: [WG("Als Licht in der Lampe.", "Das Licht wird von Wänden und Möbeln aufgenommen. Was geschieht danach mit seiner Energie?"), WG("Sie ist verschwunden.", "Energie bleibt erhalten. Wo steckt sie?")], hint: "Was geschieht mit Licht, das auf eine Wand trifft?", erklaerung: "Die Lampe wird heiß, und auch das Licht wird von Wänden aufgenommen. Am Ende steckt fast alles als thermische Energie im Raum." },
  ],
  2: [
    { frage: "Ein Radfahrer bremst bis zum Stillstand. Welche Energiekette passt?", richtig: "Bewegungsenergie → thermische Energie", falsch: [WG("Bewegungsenergie → Höhenenergie", "Der Radfahrer ist danach nicht höher. Was wird warm?"), WG("thermische Energie → Bewegungsenergie", "Wird das Fahrrad beim Bremsen schneller? In welche Richtung läuft die Kette?")], hint: "Welche Energie hat das Fahrrad vorher, was wird beim Bremsen warm?", erklaerung: "Die Bewegungsenergie wird an den Bremsen zu thermischer Energie entwertet." },
    { frage: "Ein Schlitten rutscht einen Hang hinab und kommt unten zum Stehen. Welche Energiekette passt?", richtig: "Höhenenergie → Bewegungsenergie → thermische Energie", falsch: [WG("Höhenenergie → thermische Energie → Bewegungsenergie", "Der Schlitten steht am Ende. Hat er am Ende Bewegungsenergie?"), WG("Bewegungsenergie → Höhenenergie → thermische Energie", "Der Schlitten fährt hinunter. Nimmt seine Höhenenergie zu oder ab?")], hint: "Was hat der Schlitten oben, was beim Fahren, was bleibt am Ende?", erklaerung: "Oben hat der Schlitten Höhenenergie. Sie wird zu Bewegungsenergie und durch Reibung zu thermischer Energie." },
    { frage: "Du reibst die Hände aneinander. Welche Energiekette passt?", richtig: "Bewegungsenergie → thermische Energie", falsch: [WG("thermische Energie → Bewegungsenergie", "Werden die Hände warm, oder bewegen sie sich durch Wärme? In welche Richtung läuft die Kette?"), WG("Bewegungsenergie → elektrische Energie", "Entsteht beim Reiben ein Strom? Was spürst du?")], hint: "Was spürst du nach dem Reiben?", erklaerung: "Durch Reibung wird die Bewegungsenergie der Hände zu thermischer Energie." },
    { frage: "Ein Pendel schwingt aus. Wohin fließt seine Energie am Ende?", richtig: "In thermische Energie der Umgebung.", falsch: [WG("In Höhenenergie, die das Pendel behält.", "Das Pendel hängt am Ende unten. Hat es dann noch Höhenenergie?"), WG("In elektrische Energie.", "Am Pendel ist nichts angeschlossen. Was wird ein wenig warm?")], hint: "Woran reibt sich das Pendel beim Schwingen?", erklaerung: "Durch Reibung an Luft und Aufhängung wird die Energie des Pendels zu thermischer Energie." },
    { frage: "Ein Hammer schlägt einen Nagel ins Holz. Wo landet die Bewegungsenergie des Hammers vor allem?", richtig: "Als thermische Energie in Nagel und Holz.", falsch: [WG("Als Höhenenergie im Nagel.", "Der Nagel sitzt danach tiefer. Hat er Höhenenergie gewonnen?"), WG("Sie verschwindet beim Aufprall.", "Energie bleibt erhalten. Was wird beim Hämmern warm?")], hint: "Fass nach vielen Schlägen den Nagel an. Was spürst du?", erklaerung: "Beim Einschlagen wird die Bewegungsenergie durch Reibung und Verformung zu thermischer Energie in Nagel und Holz." },
    { frage: "In der Kette „Bewegungsenergie → thermische Energie“ beim Bremsen: Welche Energie ist schlechter nutzbar?", richtig: "Die thermische Energie am Ende.", falsch: [WG("Die Bewegungsenergie am Anfang.", "Mit Bewegungsenergie kann man fahren. Kann man das mit warmen Bremsen?"), WG("Beide sind gleich gut nutzbar.", "Kannst du mit warmen Bremsen wieder losfahren?")], hint: "Welche Energie lässt sich am Ende noch für die Fahrt nutzen?", erklaerung: "Die thermische Energie am Ende ist in der Umgebung verteilt und kaum nutzbar. Sie ist entwertet." },
    { frage: "Ein E-Bike lädt beim Bremsen mit einem Generator den Akku. Was ändert das?", richtig: "Ein Teil wird wieder nutzbar gespeichert.", falsch: [WG("Es wird gar nichts mehr entwertet.", "Auch Generator und Reifen werden warm. Wird wirklich nichts entwertet?"), WG("Es entsteht neue Energie.", "Energie entsteht nicht neu. Was geschieht mit einem Teil der Bewegungsenergie?")], hint: "Wohin fließt ein Teil der Bewegungsenergie statt in die Bremsen?", erklaerung: "Ein Teil der Bewegungsenergie wird als chemische Energie im Akku gespeichert. Der Rest wird weiterhin entwertet." },
    { frage: "Ein Ball rollt über eine Wiese und bleibt liegen. Welche Energiekette passt?", richtig: "Bewegungsenergie → thermische Energie", falsch: [WG("Bewegungsenergie → chemische Energie", "Entstehen auf der Wiese neue Stoffe? Was wird ein wenig warm?"), WG("Höhenenergie → Bewegungsenergie", "Die Wiese ist eben. Was geschieht am Ende mit der Bewegungsenergie?")], hint: "Was hat der Ball zu Beginn, was wird durch Reibung warm?", erklaerung: "Durch Reibung an Gras und Luft wird die Bewegungsenergie zu thermischer Energie." },
  ],
  3: [
    { frage: "Energie bleibt immer erhalten. Warum soll man trotzdem Energie sparen?", richtig: "Nutzbare Energie wird dabei entwertet.", falsch: [WG("Weil Energie beim Nutzen weniger wird.", "Die Menge bleibt gleich. Was ändert sich beim Nutzen?"), WG("Damit die Energie nicht verschwindet.", "Energie verschwindet nie. Was geschieht mit ihr bei der Nutzung?")], hint: "Kannst du die Energie in der warmen Zimmerluft wieder für dein Handy nutzen?", erklaerung: "Die Menge bleibt gleich, aber nutzbare Energie wird entwertet. Sparen heißt, weniger Energie zu entwerten." },
    { frage: "Was meint man physikalisch mit „Energie sparen“?", richtig: "Weniger Energie entwerten.", falsch: [WG("Energie aufbewahren, damit sie bleibt.", "Energie bleibt sowieso erhalten. Was geschieht, wenn man sie nutzt?"), WG("Energie in Wärme umwandeln.", "Genau dabei wird sie schlechter nutzbar. Ist das Sparen?")], hint: "Was geschieht mit der Energie, wenn man ein Gerät nutzt?", erklaerung: "Physikalisch heißt Energie sparen: weniger nutzbare Energie in thermische Energie der Umgebung entwerten." },
    { frage: "Warum ist ein Deckel auf dem Kochtopf eine Sparmaßnahme?", richtig: "Weniger Energie fließt ungenutzt in die Küche.", falsch: [WG("Der Deckel erzeugt Energie.", "Ein Deckel hat keine Energiequelle. Was hält er zurück?"), WG("Nur mit Deckel bleibt die Energie erhalten.", "Energie bleibt immer erhalten. Was ändert der Deckel?")], hint: "Was steigt ohne Deckel aus dem Topf in die Küche?", erklaerung: "Mit Deckel fließt weniger Energie ungenutzt in die Küche. Es wird weniger elektrische Energie entwertet." },
    { frage: "Jemand sagt: „Energie bleibt erhalten, also muss man nicht sparen.“ Was übersieht er?", richtig: "Die Energie wird dabei entwertet.", falsch: [WG("Nichts, das stimmt.", "Kannst du mit der Wärme im Zimmer dein Handy laden?"), WG("Energie bleibt gar nicht erhalten.", "Die Energieerhaltung gilt immer. Wo liegt der Denkfehler?")], hint: "Ist die Energie nach der Nutzung noch genauso gut nutzbar?", erklaerung: "Die Menge bleibt gleich, aber die Energie ist danach schlechter nutzbar. Deshalb lohnt es sich zu sparen." },
    { frage: "Welche Maßnahme begrenzt die Entwertung beim Beleuchten?", richtig: "Eine LED statt einer Glühlampe.", falsch: [WG("Das Licht beim Gehen anlassen.", "Dann wird weiter elektrische Energie entwertet. Was hilft?"), WG("Eine Glühlampe mit mehr Watt.", "Mehr Leistung heißt mehr Energie je Sekunde. Wird dann weniger entwertet?")], hint: "Welche Lampe wird bei gleicher Helligkeit weniger heiß?", erklaerung: "Eine LED braucht für dieselbe Helligkeit viel weniger elektrische Energie. Es wird weniger entwertet." },
    { frage: "Warum begrenzt eine Wärmedämmung die Entwertung?", richtig: "Weniger Energie fließt in die Außenluft.", falsch: [WG("Sie vermehrt die Energie im Haus.", "Eine Dämmung hat keine Energiequelle. Was behindert sie?"), WG("Sie vernichtet die Kälte.", "Kälte ist keine Größe der Physik. Was behindert die Dämmung?")], hint: "Was behindert eine Dämmung?", erklaerung: "Die Dämmung behindert den Energiefluss nach draußen. Man muss weniger heizen, es wird weniger entwertet." },
    { frage: "Ein E-Auto gewinnt beim Bremsen Energie zurück. Warum ist das sinnvoll?", richtig: "Weniger Energie wird entwertet.", falsch: [WG("Beim Bremsen entsteht neue Energie.", "Energie entsteht nicht neu. Was geschieht mit einem Teil der Bewegungsenergie?"), WG("Dann braucht das Auto nie mehr Strom.", "Reibung und Luft entwerten weiter Energie. Kann das Auto ganz ohne Nachladen fahren?")], hint: "Wohin fließt die Bewegungsenergie sonst beim Bremsen?", erklaerung: "Ein Teil der Bewegungsenergie wird im Akku gespeichert statt an den Bremsen entwertet." },
    { frage: "Ein Kraftwerk leitet warmes Kühlwasser in einen Fluss. Wie nennt man das?", richtig: "Entwertung von Energie.", falsch: [WG("Erzeugung von Energie.", "Wird im Fluss Energie erzeugt? Was geschieht mit der Energie?"), WG("Vernichtung von Energie.", "Energie wird nicht vernichtet. Was geschieht mit ihr?")], hint: "Kann man die Energie im lauwarmen Flusswasser noch gut nutzen?", erklaerung: "Die Energie im Kühlwasser verteilt sich im Fluss. Sie ist entwertet." },
  ],
};

function entwertungBegriff(level: Level, rng: Rng): Gen {
  return fragen(ENTWERTUNG_BEGRIFF[level], rng, 2);
}

/** entwertung-sparmassnahmen (Katalog 1.10): Stufe 1 sinnvolle Maßnahme wählen, Stufe 2 Einsparung berechnen, Stufe 3 Kosten und Ersparnis vergleichen, Grenzen nennen */
const SPAREN: Frage[] = [
  { frage: "Ein Zimmer soll im Winter warm bleiben. Wie lüftet man sparsam?", richtig: "Kurz und kräftig lüften.", falsch: [WG("Das Fenster stundenlang kippen.", "Durch das gekippte Fenster strömt ständig warme Luft hinaus. Was spart mehr?"), WG("Heizen und dabei das Fenster kippen.", "Die zusätzliche Energie strömt durch das Fenster hinaus. Ist das sparsam?")], hint: "Wann strömt weniger warme Luft hinaus, kurz oder lange offen?", erklaerung: "Beim kurzen Stoßlüften wird die Luft getauscht, ohne dass Wände und Möbel auskühlen." },
  { frage: "Du kochst Nudelwasser. Was spart Energie?", richtig: "Einen Deckel auf den Topf legen.", falsch: [WG("Den Topf offen lassen.", "Ohne Deckel steigen Dampf und warme Luft auf. Was hält sie zurück?"), WG("Eine größere Herdplatte nehmen.", "Der Teil der Platte neben dem Topf heizt die Luft. Ist das sparsam?")], hint: "Was steigt ohne Deckel aus dem Topf auf?", erklaerung: "Der Deckel hält Dampf und warme Luft im Topf. Das Wasser kocht mit weniger Energie." },
  { frage: "Welche Lampe ist bei gleicher Helligkeit sparsamer?", richtig: "Eine LED-Lampe.", falsch: [WG("Eine Glühlampe.", "Eine Glühlampe wird sehr heiß. Wofür wird dann der größte Teil der Energie genutzt?"), WG("Beide sind gleich sparsam.", "Welche Lampe wird nach einer Stunde heißer?")], hint: "Welche Lampe wird beim Leuchten heißer?", erklaerung: "Die LED-Lampe braucht für dieselbe Helligkeit nur etwa ein Zehntel der Energie einer Glühlampe." },
  { frage: "Ein Fernseher steht nachts im Standby. Was ist sinnvoll?", richtig: "Ihn ganz ausschalten.", falsch: [WG("Ihn im Standby lassen.", "Auch im Standby nimmt das Gerät Energie auf. Was spart mehr?"), WG("Den Bildschirm dunkler stellen.", "Nachts schaut niemand fern. Was spart mehr?")], hint: "Nimmt ein Gerät im Standby Energie auf?", erklaerung: "Auch im Standby nimmt ein Gerät ständig Energie auf. Ganz ausgeschaltet nimmt es keine auf." },
  { frage: "Die Wäsche ist nass. Was spart Energie?", richtig: "Sie auf der Leine trocknen.", falsch: [WG("Den Wäschetrockner nutzen.", "Der Trockner heizt mit elektrischer Energie. Wie trocknet Wäsche ohne Strom?"), WG("Sie auf die Heizung legen und höher heizen.", "Dann heizt du mehr. Wie trocknet Wäsche ohne zusätzliche Energie?")], hint: "Wie trocknet Wäsche ohne zusätzliche Energie?", erklaerung: "Auf der Leine trocknet die Wäsche mit der Energie der Umgebung, ohne elektrische Energie." },
  { frage: "Für einen Weg von 2 km: Was spart am meisten Energie?", richtig: "Mit dem Fahrrad fahren.", falsch: [WG("Mit dem Auto fahren.", "Ein Auto bewegt über eine Tonne Masse mit. Was braucht für 2 km am wenigsten?"), WG("Mit dem Motorroller fahren.", "Auch der Roller verbrennt Benzin. Was braucht für 2 km am wenigsten?")], hint: "Welches Fahrzeug bewegt die wenigste Masse und braucht keinen Kraftstoff?", erklaerung: "Das Fahrrad ist leicht und braucht keinen Kraftstoff. Für kurze Wege spart es am meisten Energie." },
  { frage: "Ein Haus gibt im Winter viel Energie über das Dach ab. Was hilft?", richtig: "Das Dach dämmen.", falsch: [WG("Die Heizung höher drehen.", "Dann fließt noch mehr Energie hinaus. Was behindert den Energiefluss?"), WG("Nachts die Dachfenster öffnen.", "Dann strömt warme Luft hinaus. Was behindert den Energiefluss?")], hint: "Was behindert den Energiefluss durch das Dach?", erklaerung: "Eine Dämmung behindert den Energiefluss nach draußen. Man muss weniger heizen." },
  { frage: "Beim Duschen: Was spart Energie?", richtig: "Kürzer duschen.", falsch: [WG("Heißer duschen.", "Heißeres Wasser braucht mehr Energie zum Erwärmen. Was spart?"), WG("Baden statt duschen.", "In eine Badewanne passt viel mehr warmes Wasser. Was spart?")], hint: "Wofür wird beim Duschen die meiste Energie gebraucht?", erklaerung: "Das Erwärmen des Wassers braucht viel Energie. Weniger warmes Wasser spart Energie." },
];
const SPAR_GRENZEN: Frage[] = [
  { frage: "Eine Dämmung lohnt sich erst nach 25 Jahren. Was spricht trotzdem für sie?", richtig: "Jedes Jahr wird weniger Energie entwertet.", falsch: [WG("Nichts, nur das Geld zählt.", "Was geschieht mit dem Energiebedarf des Hauses, auch wenn sich das Geld spät rechnet?"), WG("Sie erzeugt Energie für das Haus.", "Eine Dämmung hat keine Energiequelle. Was bewirkt sie?")], hint: "Was ändert die Dämmung am Energiebedarf, unabhängig vom Geld?", erklaerung: "Auch wenn sich das Geld spät rechnet, wird jedes Jahr weniger Energie zum Heizen gebraucht." },
  { frage: "Was kann eine physikalische Rechnung zur Ersparnis nicht vorhersagen?", richtig: "Wie sich der Strompreis ändert.", falsch: [WG("Wie viel Energie die Lampe braucht.", "Das folgt aus Leistung und Zeit. Was hängt nicht von der Physik ab?"), WG("Die Leistung der neuen Lampe.", "Die steht auf der Lampe. Was hängt nicht von der Physik ab?")], hint: "Welche Größe hängt vom Markt und nicht von der Physik ab?", erklaerung: "Die Energie lässt sich berechnen. Wie viel Geld man spart, hängt aber auch vom künftigen Preis ab." },
  { frage: "Jemand hat jetzt LED-Lampen und lässt sie deshalb die ganze Nacht brennen. Was folgt?", richtig: "Die Ersparnis wird kleiner.", falsch: [WG("Er spart noch mehr.", "Die LED nimmt auch nachts Energie auf. Wird dann mehr oder weniger gespart?"), WG("Es ändert sich nichts.", "Längere Brenndauer heißt mehr Energie. Was folgt für die Ersparnis?")], hint: "Hängt die Energie auch von der Brenndauer ab?", erklaerung: "Die Energie hängt von Leistung und Zeit ab. Längeres Brennen frisst einen Teil der Ersparnis wieder auf." },
  { frage: "Für die Herstellung eines neuen Kühlschranks braucht man auch Energie. Was folgt daraus?", richtig: "Ein Austausch lohnt erst nach einiger Zeit.", falsch: [WG("Neue Geräte sparen sofort Energie.", "Bei der Herstellung wird Energie gebraucht. Ist die Bilanz dann sofort im Plus?"), WG("Man sollte nie neue Geräte kaufen.", "Ein sehr altes Gerät kann viel Energie brauchen. Gilt das dann immer?")], hint: "Wird die Energie für die Herstellung sofort wieder eingespart?", erklaerung: "Erst wenn die Ersparnis im Betrieb größer ist als die Energie für die Herstellung, lohnt sich der Austausch." },
  { frage: "Eine Rechnung ergibt: Die Solaranlage lohnt sich nach 10 Jahren. Welche Annahme steckt darin?", richtig: "Die Sonne scheint jedes Jahr ähnlich.", falsch: [WG("Die Anlage hält genau 10 Jahre.", "Dann wäre am Ende nichts gewonnen. Welche Annahme über das Wetter ist nötig?"), WG("Strom wird kostenlos.", "Die Ersparnis entsteht, weil Strom etwas kostet. Welche Annahme ist nötig?")], hint: "Wovon hängt der jährliche Ertrag der Anlage ab?", erklaerung: "Die Rechnung nimmt an, dass jedes Jahr etwa gleich viel Sonne scheint. Schlechte Jahre verlängern die Zeit." },
  { frage: "Ein Gerät spart 50 € im Jahr, hält 5 Jahre und kostet 400 €. Lohnt es sich finanziell?", richtig: "Nein, es spart nur 250 €.", falsch: [WG("Ja, es spart jedes Jahr Geld.", "Rechne die Ersparnis über die ganze Lebensdauer. Ist sie größer als der Preis?"), WG("Ja, nach 8 Jahren.", "Hält das Gerät 8 Jahre?")], hint: "Wie viel spart das Gerät in seiner ganzen Lebensdauer?", erklaerung: "In 5 Jahren spart es 5 · 50 € = 250 €. Das ist weniger als der Preis von 400 €." },
  { frage: "Ein Ferienhaus wird nur im Juli bewohnt. Warum spart eine Dämmung dort wenig?", richtig: "Dort wird kaum geheizt.", falsch: [WG("Dämmung wirkt im Sommer nicht.", "Eine Dämmung behindert den Energiefluss immer. Wofür wird im Ferienhaus kaum Energie gebraucht?"), WG("Das Haus ist zu klein.", "Auch kleine Häuser brauchen Heizenergie. Was ist bei diesem Haus besonders?")], hint: "Wofür spart eine Dämmung vor allem Energie?", erklaerung: "Eine Dämmung spart vor allem Heizenergie. Wird kaum geheizt, gibt es wenig zu sparen." },
  { frage: "Was ist bei einer Sparmaßnahme neben dem Geld noch wichtig?", richtig: "Weniger CO₂ bei der Stromerzeugung.", falsch: [WG("Nur der Preis im Laden.", "Was entsteht bei der Erzeugung von Strom aus Kohle oder Gas?"), WG("Wie schwer das Gerät ist.", "Die Masse spielt kaum eine Rolle. Was entsteht bei der Erzeugung von Strom aus Kohle oder Gas?")], hint: "Was entsteht in Kohle- und Gaskraftwerken?", erklaerung: "Weniger Energiebedarf heißt auch weniger CO₂ aus Kraftwerken." },
];

/** Stufe 3: Amortisationszeit; Kosten und Ersparnis je Maßnahme gekoppelt, die Jahre sind ganzzahlig */
function sparAmortisation(rng: Rng): Gen {
  const m = pick(rng, [
    { name: "Eine Dachdämmung", spar: [400, 500, 600], jahre: [10, 15, 20] },
    { name: "LED-Lampen für die ganze Wohnung", plural: true, spar: [30, 40, 60], jahre: [1, 2, 3] },
    { name: "Der Aufpreis für einen sparsamen Kühlschrank", spar: [30, 40, 50], jahre: [4, 6, 8] },
    { name: "Eine Solaranlage", spar: [800, 1000, 1200], jahre: [8, 10, 12] },
    { name: "Neue Fenster", plural: true, spar: [300, 400, 500], jahre: [20, 25, 30] },
  ] as const);
  const spar = pick(rng, m.spar);
  const jahre = pick(rng, m.jahre);
  const kosten = spar * jahre;
  const j = (n: number) => `Nach ${zahl(n)} ${n === 1 ? "Jahr" : "Jahren"}.`;
  const rechnung = schritt(`${m.name} ${"plural" in m ? "kosten" : "kostet"} ${zahl(kosten)} € und ${"plural" in m ? "sparen" : "spart"} jedes Jahr ${zahl(spar)} € Energiekosten. Nach wie vielen Jahren hat sich die Maßnahme bezahlt gemacht?`, [wahl(rng, j(jahre), [
    WG(j(jahre * 2), "Teile die Kosten durch die Ersparnis je Jahr. Stimmt dein Ergebnis?"),
    WG(j(jahre / 2), "Teile die Kosten durch die Ersparnis je Jahr. Stimmt dein Ergebnis?"),
    WG("Nie, sie kostet mehr, als sie spart.", "Sie spart jedes Jahr Geld. Wann sind die Kosten wieder eingespart?"),
  ])], "Wie oft passt die jährliche Ersparnis in die Kosten?", `${zahl(kosten)} € : ${zahl(spar)} € pro Jahr = ${zahl(jahre)} Jahre`);
  const grenze = fragen(SPAR_GRENZEN, rng, 1);
  return { intro: [], steps: [rechnung, ...grenze.steps], context: `entwertung-sparen 3 ${m.name} ${spar} ${jahre} ${grenze.context}` };
}

function entwertungSparmassnahmen(level: Level, rng: Rng): Gen {
  if (level === 1) return fragen(SPAREN, rng, 2);
  if (level === 3) return sparAmortisation(rng);
  const geraet = pick(rng, [
    { name: "eine Glühlampe", ersatz: "eine LED-Lampe", pAlt: [40, 60, 75, 100], pNeu: [4, 6, 9, 12], zeiten: [10, 20, 50, 100, 200] },
    { name: "eine Halogenlampe", ersatz: "einen LED-Spot", pAlt: [50, 70, 100, 150], pNeu: [5, 7, 10, 15], zeiten: [5, 10, 25, 50, 150] },
    { name: "ein Flutlichtstrahler", ersatz: "einen LED-Fluter", pAlt: [200, 300, 400, 500], pNeu: [20, 30, 40, 50], zeiten: [4, 8, 12, 20, 40] },
    { name: "ein alter Röhrenmonitor", ersatz: "einen sparsamen Flachbildschirm", pAlt: [80, 100, 120, 150], pNeu: [15, 20, 25, 30], zeiten: [8, 10, 20, 50, 80] },
  ]);
  const P_alt = pick(rng, geraet.pAlt);
  const P_neu = pick(rng, geraet.pNeu);
  const t = pick(rng, geraet.zeiten);
  const alt = geraet.name.charAt(0).toUpperCase() + geraet.name.slice(1);
  return rechne({
    kontext: `entwertung-sparen 2 ${geraet.name} ${P_alt}`,
    aufgabe: `${alt} mit ${zahl(P_alt)} W wird durch ${geraet.ersatz} mit ${zahl(P_neu)} W ersetzt. Wie viel Energie spart man in ${zahl(t)} h Betrieb?`,
    gegeben: [G("P_alt", "Leistung alt", P_alt, "W"), G("P_neu", "Leistung neu", P_neu, "W"), G("t", "Zeit", t, "h")],
    gesucht: ["E", "Ersparnis", "Wh"],
    formel: F9("E = (P_{alt} - P_{neu}) \\cdot t", "(P_alt - P_neu)*t", ["E", "P_alt", "P_neu", "t"], [
      vertauscht("E = (P_{alt} + P_{neu}) \\cdot t", "Gespart wird nur der Unterschied. Darf man die Leistungen dann addieren?"),
      vertauscht("E = P_{alt} \\cdot t", "Das neue Gerät nimmt auch Energie auf. Ist das schon die Ersparnis?"),
    ], undefined, "Um wie viel Watt ist das neue Gerät sparsamer? Wie lange läuft es?"),
    antwort: "Man spart {wert}.",
    zusammen: true,
  }, level, rng);
}

// ---------------------------------------------------------------------------
// 1.11 Elektrische Energie und Leistung

function elleistungBerechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const geraet = pick(rng, [
      "Eine Glühlampe", "Ein Smartphone", "Ein Modellbau-Motor", "Ein Fahrradlicht",
      "Eine LED-Taschenlampe", "Ein Tablet", "Ein kleiner Ventilator", "Ein Spielzeugauto",
      "Eine Powerbank", "Ein Lautsprecher", "Ein Funkgerät", "Eine Klingel",
      "Ein Handstaubsauger", "Eine Kamera", "Ein Akku-Schrauber", "Ein E-Scooter"
    ]);
    const U = pick(rng, [1.5, 3, 4.5, 5, 6, 9, 12, 18, 24, 36, 48, 230]);
    const I = pick(rng, [0.05, 0.1, 0.15, 0.2, 0.25, 0.4, 0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5]);
    return rechne({
      kontext: `elleistung 1 ${U} ${I}`,
      aufgabe: `${geraet} wird mit ${zahl(U)} V betrieben. Es fließt eine Stromstärke von ${zahl(I)} A. Wie groß ist die Leistung?`,
      gegeben: [G("U", "Spannung", U, "V"), G("I", "Stromstärke", I, "A")],
      gesucht: ["P", "Leistung", "W"],
      formel: F9("P = U \\cdot I", "U*I", ["P", "U", "I"], [
        vertauscht("P = U / I", "Du hast geteilt. Wird die Leistung größer oder kleiner, wenn mehr Strom fließt?"),
        vertauscht("P = I / U", "Du hast geteilt. Wird die Leistung größer oder kleiner, wenn die Spannung steigt?"),
      ], undefined, "Die Leistung ist Spannung mal Stromstärke."),
      antwort: "Die Leistung beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const nachI = rng() < 0.5;
    if (nachI) {
      const U = pick(rng, [3, 4.5, 5, 6, 9, 12, 24, 230]);
      const P = pick(rng, [1, 2, 5, 10, 15, 20, 50, 100, 500, 1000, 1500, 2000]);
      return rechne({
        kontext: `elleistung 2 I ${U} ${P}`,
        aufgabe: `Ein Gerät mit ${zahl(P)} W wird mit ${zahl(U)} V betrieben. Wie groß ist die Stromstärke?`,
        gegeben: [G("P", "Leistung", P, "W"), G("U", "Spannung", U, "V")],
        gesucht: ["I", "Stromstärke", "A"],
        formel: F9("P = U \\cdot I", "U*I", ["P", "U", "I"], [
          vertauscht("I = U / P", "Spannung und Leistung sind vertauscht. Fließt bei einem stärkeren Gerät mehr oder weniger Strom?"),
          vertauscht("I = P \\cdot U", "Du hast mit der Spannung malgenommen. Fließt für dieselbe Leistung bei höherer Spannung mehr oder weniger Strom?"),
        ], "P/U", "Wird die Leistung größer oder kleiner, wenn Spannung oder Stromstärke steigen?"),
        antwort: "Die Stromstärke beträgt {wert}.",
        zusammen: true,
      }, level, rng);
    }
    const I = pick(rng, [0.05, 0.1, 0.2, 0.5, 1, 1.5, 2, 2.5, 3, 5]);
    const P = pick(rng, [1, 2, 5, 10, 15, 20, 50, 100, 250, 500, 1000]);
    return rechne({
      kontext: `elleistung 2 U ${P} ${I}`,
      aufgabe: `Ein Gerät mit ${zahl(P)} W wird mit ${zahl(I)} A betrieben. Wie groß ist die Spannung?`,
      gegeben: [G("P", "Leistung", P, "W"), G("I", "Stromstärke", I, "A")],
      gesucht: ["U", "Spannung", "V"],
      formel: F9("P = U \\cdot I", "U*I", ["P", "U", "I"], [
        vertauscht("U = I / P", "Stromstärke und Leistung sind vertauscht. Braucht ein stärkeres Gerät bei gleichem Strom mehr oder weniger Spannung?"),
        vertauscht("U = P \\cdot I", "Du hast mit der Stromstärke malgenommen. Braucht man für dieselbe Leistung bei größerem Strom mehr oder weniger Spannung?"),
      ], "P/I", "Wird die Leistung größer oder kleiner, wenn Spannung oder Stromstärke steigen?"),
      antwort: "Die Spannung beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const geraet = pick(rng, [
    { name: "Ein Wasserkocher", P: pick(rng, [1200, 1500, 1800, 2000, 2200]), U: 230, maxI: pick(rng, [10, 16]) },
    { name: "Ein Heizlüfter", P: pick(rng, [1000, 1500, 2000, 2300]), U: 230, maxI: pick(rng, [10, 16]) },
    { name: "Ein Bügeleisen", P: pick(rng, [1400, 1600, 1800, 2200]), U: 230, maxI: pick(rng, [10, 16]) },
    { name: "Ein Staubsauger", P: pick(rng, [600, 750, 900, 1200]), U: 230, maxI: pick(rng, [6, 10, 16]) },
    { name: "Ein Föhn", P: pick(rng, [1200, 1600, 1800, 2100]), U: 230, maxI: pick(rng, [10, 16]) },
    { name: "Ein Backofen", P: pick(rng, [2000, 2300, 2500, 3000]), U: 230, maxI: 16 },
    { name: "Eine Kaffeemaschine", P: pick(rng, [800, 1000, 1200, 1450]), U: 230, maxI: pick(rng, [10, 16]) },
    { name: "Ein Toaster", P: pick(rng, [700, 850, 1000, 1200]), U: 230, maxI: pick(rng, [6, 10, 16]) },
    { name: "Eine Waschmaschine", P: pick(rng, [1800, 2000, 2200, 2400]), U: 230, maxI: 16 },
    { name: "Ein Elektrogrill", P: pick(rng, [1500, 1800, 2000, 2200]), U: 230, maxI: 16 },
    { name: "Eine Mikrowelle", P: pick(rng, [700, 800, 900, 1200]), U: 230, maxI: pick(rng, [6, 10, 16]) },
    { name: "Ein Rasenmäher", P: pick(rng, [1100, 1300, 1500, 1800]), U: 230, maxI: pick(rng, [10, 16]) },
    { name: "Eine KFZ-Kühlbox", P: pick(rng, [36, 48, 60, 72]), U: 12, maxI: pick(rng, [5, 10, 15]) },
    { name: "Ein KFZ-Scheinwerfer", P: pick(rng, [55, 60, 75, 100]), U: 12, maxI: pick(rng, [10, 15]) },
    { name: "Eine LKW-Klimaanlage", P: pick(rng, [120, 240, 360, 480]), U: 24, maxI: pick(rng, [15, 20, 25]) },
  ]);
  return rechne({
    kontext: `elleistung 3 ${geraet.name} ${geraet.P} ${geraet.U}`,
    aufgabe: `${geraet.name} mit ${zahl(geraet.P)} W wird an ${zahl(geraet.U)} V betrieben. Die Zuleitung ist mit ${zahl(geraet.maxI)} A abgesichert. Welche Stromstärke fließt?`,
    gegeben: [G("P", "Leistung", geraet.P, "W"), G("U", "Spannung", geraet.U, "V")],
    gesucht: ["I", "Stromstärke", "A"],
    formel: F9("P = U \\cdot I", "U*I", ["P", "U", "I"], [
      vertauscht("I = U / P", "Spannung und Leistung sind vertauscht. Fließt bei einem stärkeren Gerät mehr oder weniger Strom?"),
      vertauscht("I = P \\cdot U", "Du hast mit der Spannung malgenommen. Fließt für dieselbe Leistung bei höherer Spannung mehr oder weniger Strom?"),
    ], "P/U", "Wird die Leistung größer oder kleiner, wenn Spannung oder Stromstärke steigen?"),
    antwort: "Die Stromstärke beträgt {wert}.",
    zusammen: true,
  }, level, rng);
}

function elenergieBerechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const geraet = pick(rng, [
      "Eine Lampe", "Ein Radio", "Ein Laptop", "Ein Ventilator", "Ein Monitor",
      "Eine Spielekonsole", "Ein Router", "Ein Ladegerät", "Ein Fernseher", "Ein Beamer",
      "Ein Lötkolben", "Eine Nähmaschine", "Ein Handmixer", "Ein Drucker"
    ]);
    const P = pick(rng, [10, 15, 20, 25, 30, 40, 50, 60, 75, 80, 100, 120, 150, 200]);
    const t = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    return rechne({
      kontext: `elenergie 1 ${geraet} ${P} ${t}`,
      aufgabe: `${geraet} mit ${zahl(P)} W läuft ${zahl(t)} h. Wie viel elektrische Energie nimmt das Gerät auf?`,
      gegeben: [G("P", "Leistung", P, "W"), G("t", "Zeit", t, "h")],
      gesucht: ["E", "Energie", "Wh"],
      formel: F9("E = P \\cdot t", "P*t", ["E", "P", "t"], [
        vertauscht("E = P / t", "Du hast durch die Zeit geteilt. Überträgt ein Gerät in längerer Zeit mehr oder weniger Energie?"),
        vertauscht("E = t / P", "Du hast durch die Leistung geteilt. Überträgt ein stärkeres Gerät mehr oder weniger Energie?"),
      ], undefined, "Überträgt ein Gerät mit größerer Leistung in derselben Zeit mehr oder weniger Energie?"),
      antwort: "Die Energie beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
      umrechnen: false,
    }, level, rng);
  }
  if (level === 2) {
    const geraet = pick(rng, [
      "Ein Heizlüfter", "Ein Backofen", "Ein Wasserkocher", "Ein Staubsauger",
      "Eine Waschmaschine", "Ein Wäschetrockner", "Ein Elektroherd", "Ein Föhn",
      "Ein Bügeleisen", "Ein Geschirrspüler", "Ein Grill", "Eine Klimaanlage",
      "Ein Rasenmäher", "Ein Hochdruckreiniger", "Ein Warmwasserboiler"
    ]);
    const P = pick(rng, [200, 400, 500, 800, 1000, 1200, 1500, 1800, 2000, 2200, 2500, 3000]);
    const t = pick(rng, [1, 2, 3, 4, 5, 6, 8, 10, 12, 24]);
    return rechne({
      kontext: `elenergie 2 ${geraet} ${P} ${t}`,
      aufgabe: `${geraet} mit ${zahl(P)} W läuft ${zahl(t)} h. Wie viel elektrische Energie nimmt das Gerät auf?`,
      gegeben: [G("P", "Leistung", P, "W"), G("t", "Zeit", t, "h")],
      gesucht: ["E", "Energie", "kWh"],
      formel: F9("E = P \\cdot t", "P*t", ["E", "P", "t"], [
        vertauscht("E = P / t", "Du hast durch die Zeit geteilt. Überträgt ein Gerät in längerer Zeit mehr oder weniger Energie?"),
        vertauscht("E = t / P", "Du hast durch die Leistung geteilt. Überträgt ein stärkeres Gerät mehr oder weniger Energie?"),
      ], undefined, "Überträgt ein Gerät mit größerer Leistung in derselben Zeit mehr oder weniger Energie?"),
      antwort: "Die Energie beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const geraet = pick(rng, [
    "Ein WLAN-Router", "Ein Standby-Fernseher", "Ein Kühlschrank", "Eine Aquariumpumpe",
    "Eine LED-Flurbeleuchtung", "Eine Heizungspumpe", "Ein kleiner Heimserver", "Ein Radiowecker",
    "Ein Überwachungssystem", "Ein Smarthome-Hub", "Ein Ladegerät im Leerlauf", "Eine Türklingel-Kamera"
  ]);
  const P = pick(rng, [2, 5, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100]);
  const t = pick(rng, [500, 800, 1000, 1200, 1500, 2000, 2500, 3000, 4000, 5000, 8760]);
  const preis = 0.3;
  const E_kWh = (P * t) / 1000;
  const kosten = ggfraErgebnis({
    aufgabe: "Kosten",
    stufe: 3,
    gegeben: [G("E", "Energie", E_kWh, "kWh"), G("p", "Preis", preis, "1/kWh")],
    gesucht: { symbol: "K", name: "Kosten", einheit: "" },
    formel: { gleichung: "K = E \\cdot p", links: "K", rechts: "E*p", symbols: ["K", "E", "p"], falsche: [] },
    antwort: "",
  } satisfies GgfraSpec);
  const basis = rechne({
    kontext: `elenergie 3 ${geraet} ${P} ${t}`,
    aufgabe: `${geraet} mit ${zahl(P)} W läuft ${zahl(t)} h im Jahr. Wie viel Energie nimmt es auf, und was kostet das bei 0,30 € je kWh?`,
    gegeben: [G("P", "Leistung", P, "W"), G("t", "Zeit", t, "h")],
    gesucht: ["E", "Energie", "kWh"],
    formel: F9("E = P \\cdot t", "P*t", ["E", "P", "t"], [
      vertauscht("E = P / t", "Du hast durch die Zeit geteilt. Überträgt ein Gerät in längerer Zeit mehr oder weniger Energie?"),
      vertauscht("E = t / P", "Du hast durch die Leistung geteilt. Überträgt ein stärkeres Gerät mehr oder weniger Energie?"),
    ], undefined, "Überträgt ein Gerät mit größerer Leistung in derselben Zeit mehr oder weniger Energie?"),
    antwort: "Die Energie beträgt {wert}.",
    zusammen: true,
  }, level, rng);
  return { intro: basis.intro, steps: [...basis.steps, schritt("Was kostet die Energie?", [{ t: "text", parts: ["Kosten: ", zahlGap(kosten, { unit: "€", decimal: true, relTolerance: 0.02 })] }], "Die Kosten sind Energie mal Preis.", `Die Kosten betragen ${zahl(kosten)} €.`)], context: `elenergie 3 ${geraet} ${P} ${t}` };
}

/** elenergie-geraete-vergleich (Katalog 1.11): Stufe 1 Gerät mit höherem Bedarf je Stunde, Stufe 2 Gesamtenergie bei verschiedenen Betriebszeiten,
 *  Stufe 3 Glühlampe, Halogenlampe und LED nach Kosten */
const GERAETE_P: { name: string; art: string; P: number }[] = [
  { name: "Wasserkocher", art: "Der", P: 2000 }, { name: "Toaster", art: "Der", P: 1000 }, { name: "Bügeleisen", art: "Das", P: 1800 },
  { name: "Heizlüfter", art: "Der", P: 2000 }, { name: "Staubsauger", art: "Der", P: 800 }, { name: "Mikrowelle", art: "Die", P: 900 },
  { name: "Fernseher", art: "Der", P: 100 }, { name: "Laptop", art: "Der", P: 50 }, { name: "Spielkonsole", art: "Die", P: 150 },
  { name: "LED-Lampe", art: "Die", P: 8 }, { name: "Glühlampe", art: "Die", P: 60 }, { name: "Föhn", art: "Der", P: 1500 },
];

function geraeteVergleichL1(rng: Rng): Gen {
  const [a, b] = sample(rng, GERAETE_P, 2) as [typeof GERAETE_P[number], typeof GERAETE_P[number]];
  const pText = (P: number) => (P >= 1000 ? `${zahl(P / 1000)} kW` : `${zahl(P)} W`);
  const gemischt = (a.P >= 1000) !== (b.P >= 1000);
  const [gross, klein] = a.P > b.P ? [a, b] : [b, a];
  const kw = gross.P >= 1000 ? gross : klein.P >= 1000 ? klein : undefined;
  return {
    intro: [{ t: "text", parts: [`${a.art} ${a.name} hat eine Leistung von ${pText(a.P)}, ${b.art.toLowerCase()} ${b.name} von ${pText(b.P)}. Beide laufen eine Stunde lang.`] }],
    steps: [
      schritt("Welches Gerät nimmt mehr Energie auf?", [wahl(rng, `${gross.art} ${gross.name}.`, [
        WG(`${klein.art} ${klein.name}.`, gemischt && kw ? `Vergleiche in derselben Einheit. Wie viel Watt sind ${pText(kw.P)}?` : "Bei gleicher Zeit: Welches Gerät hat die größere Leistung?"),
        WG("Beide gleich viel.", "Die Leistungen sind verschieden. Was folgt bei gleicher Zeit für die Energie?"),
      ])], gemischt ? "Rechne beide Leistungen in Watt um und vergleiche." : "Bei gleicher Zeit: Was sagt die Leistung über die Energie?", `${gross.art} ${gross.name} hat die größere Leistung (${zahl(gross.P)} W). Bei gleicher Zeit nimmt ${gross.art === "Der" ? "er" : gross.art === "Die" ? "sie" : "es"} mehr Energie auf.`),
      schritt(`Wie viel Energie nimmt ${gross.art.toLowerCase()} ${gross.name} in dieser Stunde auf?`, [zahlFeld(gross.P, "Wh", { label: "$E =$", relTolerance: 0.01, fehler: [{ wert: gross.P / 1000, frage: "Das ist der Wert in kWh. In welcher Einheit ist das Feld gefragt, und hast du sie dazu gewählt?" }] })], "Energie = Leistung mal Zeit. Die Zeit ist 1 h.", `E = ${zahl(gross.P)} W · 1 h = ${zahl(gross.P)} Wh`),
    ],
    context: `elenergie-geraete 1 ${a.name} ${b.name}`,
  };
}

/** Stufe 2: ein starkes Gerät kurz, ein schwaches lange; je Paar gekoppelte Zeiten, damit beide Geräte gewinnen können */
const GERAETE_PAARE = [
  { a: { name: "Föhn", art: "Der", P: 2000 }, ta: [6, 12, 15, 30], b: { name: "Fernseher", art: "Der", P: 100 }, tb: [2, 3, 4, 6, 8] },
  { a: { name: "Wasserkocher", art: "Der", P: 2000 }, ta: [3, 6, 9, 12], b: { name: "WLAN-Router", art: "Der", P: 10 }, tb: [12, 24, 36] },
  { a: { name: "Staubsauger", art: "Der", P: 800 }, ta: [15, 30, 45], b: { name: "Laptop", art: "Der", P: 50 }, tb: [4, 6, 8, 10] },
  { a: { name: "Mikrowelle", art: "Die", P: 1000 }, ta: [3, 6, 12], b: { name: "LED-Lampe", art: "Die", P: 10 }, tb: [6, 8, 15, 25] },
  { a: { name: "Heizlüfter", art: "Der", P: 2000 }, ta: [15, 30, 45], b: { name: "Spielkonsole", art: "Die", P: 150 }, tb: [2, 4, 6] },
] as const;

function geraeteVergleichL2(rng: Rng): Gen {
  const p = pick(rng, GERAETE_PAARE);
  const ta = pick(rng, p.ta);
  let tb: number = pick(rng, p.tb);
  const Ea = (p.a.P * ta) / 60;
  for (let i = 0; i < 10 && p.b.P * tb === Ea; i++) tb = pick(rng, p.tb);
  if (p.b.P * tb === Ea) tb = p.tb.find((x) => p.b.P * x !== Ea) ?? tb;
  const Eb = p.b.P * tb;
  const [mehr, weniger] = Ea > Eb ? [p.a, p.b] : [p.b, p.a];
  return {
    intro: [{ t: "text", parts: [`${p.a.art} ${p.a.name} (${zahl(p.a.P)} W) läuft ${zahl(ta)} min, ${p.b.art.toLowerCase()} ${p.b.name} (${zahl(p.b.P)} W) läuft ${zahl(tb)} h.`] }],
    steps: [
      schritt(`Wie viel Energie nimmt ${p.a.art.toLowerCase()} ${p.a.name} auf?`, [zahlFeld(Ea, "Wh", { label: "$E =$", relTolerance: 0.01, fehler: [{ wert: p.a.P * ta, frage: "Du hast mit Minuten gerechnet. Wie viele Stunden sind das?" }] })], `Wie viele Stunden sind ${zahl(ta)} min?`, `${zahl(ta)} min = ${zahl(ta / 60)} h\nE = ${zahl(p.a.P)} W · ${zahl(ta / 60)} h = ${zahl(Ea)} Wh`),
      schritt(`Wie viel Energie nimmt ${p.b.art.toLowerCase()} ${p.b.name} auf?`, [zahlFeld(Eb, "Wh", { label: "$E =$", relTolerance: 0.01 })], "Energie = Leistung mal Zeit.", `E = ${zahl(p.b.P)} W · ${zahl(tb)} h = ${zahl(Eb)} Wh`),
      schritt("Welches Gerät nimmt insgesamt mehr Energie auf?", [wahl(rng, `${mehr.art} ${mehr.name}.`, [
        WG(`${weniger.art} ${weniger.name}.`, mehr === p.b ? "Die Leistung ist größer, aber wie lange läuft das Gerät? Vergleiche die Energien." : "Das Gerät läuft lange, aber mit welcher Leistung? Vergleiche die Energien."),
        WG("Beide gleich viel.", "Vergleiche deine beiden Ergebnisse. Sind sie gleich?"),
      ])], "Vergleiche deine beiden Ergebnisse in Wh.", `${mehr.art} ${mehr.name} nimmt mehr Energie auf: ${zahl(Math.max(Ea, Eb))} Wh gegen ${zahl(Math.min(Ea, Eb))} Wh.`),
    ],
    context: `elenergie-geraete 2 ${p.a.name} ${ta} ${tb}`,
  };
}

/** Stufe 3: Lampen gleicher Helligkeit über ein Jahr; Stunden und Preis gewürfelt */
function geraeteVergleichL3(rng: Rng): Gen {
  const satz = pick(rng, [
    { hell: "gleich hell", G: 60, H: 42, L: 8 },
    { hell: "gleich hell", G: 75, H: 53, L: 10 },
    { hell: "gleich hell", G: 100, H: 70, L: 13 },
  ] as const);
  const alt = pick(rng, [{ name: "Glühlampe", P: satz.G }, { name: "Halogenlampe", P: satz.H }] as const);
  const h = pick(rng, [500, 800, 1000, 1500]);
  const preis = pick(rng, [0.3, 0.35, 0.4]);
  const Ealt = (alt.P * h) / 1000;
  const Eled = (satz.L * h) / 1000;
  const spar = Number(((Ealt - Eled) * preis).toFixed(2));
  return {
    intro: [{ t: "text", parts: [`Eine Glühlampe (${zahl(satz.G)} W), eine Halogenlampe (${zahl(satz.H)} W) und eine LED-Lampe (${zahl(satz.L)} W) leuchten ${satz.hell}. Eine Lampe brennt ${zahl(h)} Stunden im Jahr, 1 kWh kostet ${zahl(preis)} €.`] }],
    steps: [
      schritt(`Wie viel Energie nimmt die ${alt.name} in einem Jahr auf?`, [zahlFeld(Ealt, "kWh", { label: "$E =$", relTolerance: 0.01, fehler: [{ wert: alt.P * h, frage: "Das ist der Wert in Wh. Hast du die passende Einheit gewählt?" }] })], "Energie = Leistung mal Zeit.", `E = ${zahl(alt.P)} W · ${zahl(h)} h = ${zahl(alt.P * h)} Wh = ${zahl(Ealt)} kWh`),
      schritt("Wie viel Energie nimmt die LED-Lampe in einem Jahr auf?", [zahlFeld(Eled, "kWh", { label: "$E =$", relTolerance: 0.01 })], "Energie = Leistung mal Zeit.", `E = ${zahl(satz.L)} W · ${zahl(h)} h = ${zahl(satz.L * h)} Wh = ${zahl(Eled)} kWh`),
      schritt(`Wie viel Geld spart man im Jahr, wenn man die ${alt.name} durch die LED-Lampe ersetzt?`, [{ t: "text", parts: ["Ersparnis: ", zahlGap(spar, { unit: "€", decimal: true, relTolerance: 0.02 })] }], "Um wie viele kWh ist die LED sparsamer? Was kostet diese Energie?", `(${zahl(Ealt)} kWh − ${zahl(Eled)} kWh) · ${zahl(preis)} € je kWh = ${zahl(spar)} €`),
    ],
    context: `elenergie-geraete 3 ${alt.name} ${satz.G} ${h} ${preis}`,
  };
}

function elenergieGeraeteVergleich(level: Level, rng: Rng): Gen {
  if (level === 1) return geraeteVergleichL1(rng);
  if (level === 2) return geraeteVergleichL2(rng);
  return geraeteVergleichL3(rng);
}

/** elwirkungsgrad-energiefluss (Katalog 1.11): Stufe 1 Fluss zuordnen (genutzt, ungenutzt), Stufe 2 fehlendes Band ergänzen,
 *  Stufe 3 Wirkungsgrade aus zwei Diagrammen und Alternative bewerten */
const NG = (genutzt: string, ungenutzt: string) => `Genutzt: ${genutzt}. Ungenutzt: ${ungenutzt}.`;
const EL_WIRKUNGSGRAD: Frage[] = [
  { frage: "Eine LED-Lampe leuchtet. Welche Energie ist genutzt, welche ungenutzt?", richtig: NG("Strahlungsenergie", "thermische Energie"), falsch: [WG(NG("thermische Energie", "Strahlungsenergie"), "Wofür kauft man eine Lampe, zum Leuchten oder zum Heizen?"), WG(NG("elektrische Energie", "Strahlungsenergie"), "Die elektrische Energie fließt hinein. Was kommt aus der Lampe heraus?")], hint: "Wofür kauft man eine Lampe?", erklaerung: "Genutzt wird das Licht (Strahlungsenergie). Die Lampe wird auch etwas warm: Diese thermische Energie bleibt ungenutzt." },
  { frage: "Ein Wasserkocher erhitzt Wasser. Welche Energie ist genutzt, welche ungenutzt?", richtig: NG("thermische Energie des Wassers", "thermische Energie der Umgebung"), falsch: [WG(NG("thermische Energie der Umgebung", "thermische Energie des Wassers"), "Wofür benutzt man einen Wasserkocher?"), WG(NG("Strahlungsenergie", "thermische Energie des Wassers"), "Leuchtet ein Wasserkocher? Was soll er erwärmen?")], hint: "Was soll heiß werden, was wird nebenbei warm?", erklaerung: "Genutzt wird die thermische Energie des Wassers. Gehäuse und Luft werden nebenbei warm: Das bleibt ungenutzt." },
  { frage: "Eine Bohrmaschine bohrt ein Loch. Welche Energie ist genutzt, welche ungenutzt?", richtig: NG("Bewegungsenergie", "thermische Energie und Schallenergie"), falsch: [WG(NG("Schallenergie", "Bewegungsenergie"), "Wofür kauft man eine Bohrmaschine, zum Lärm machen oder zum Drehen?"), WG(NG("thermische Energie", "Bewegungsenergie"), "Soll die Bohrmaschine heizen? Was soll sich bewegen?")], hint: "Was soll die Bohrmaschine tun?", erklaerung: "Genutzt wird die Bewegungsenergie des Bohrers. Die Maschine wird warm und ist laut: Das bleibt ungenutzt." },
  { frage: "Ein Lautsprecher spielt Musik. Welche Energie ist genutzt, welche ungenutzt?", richtig: NG("Schallenergie", "thermische Energie"), falsch: [WG(NG("thermische Energie", "Schallenergie"), "Wofür hat man einen Lautsprecher?"), WG(NG("elektrische Energie", "Schallenergie"), "Die elektrische Energie fließt hinein. Was soll herauskommen?")], hint: "Wofür hat man einen Lautsprecher?", erklaerung: "Genutzt wird der Schall. Der größte Teil wird zu thermischer Energie und bleibt ungenutzt." },
  { frage: "Ein Ventilator kühlt an einem heißen Tag. Welche Energie ist genutzt, welche ungenutzt?", richtig: NG("Bewegungsenergie der Luft", "thermische Energie und Schallenergie"), falsch: [WG(NG("thermische Energie", "Bewegungsenergie der Luft"), "Wird die Luft vom Ventilator warm gemacht? Was soll er tun?"), WG(NG("Schallenergie", "Bewegungsenergie der Luft"), "Will man das Brummen hören oder den Luftzug spüren?")], hint: "Was soll der Ventilator tun?", erklaerung: "Genutzt wird die Bewegungsenergie der Luft. Motor und Brummen sind ungenutzte thermische Energie und Schallenergie." },
  { frage: "Ein Elektromotor treibt ein E-Auto an. Welche Energie ist genutzt, welche ungenutzt?", richtig: NG("Bewegungsenergie", "thermische Energie"), falsch: [WG(NG("thermische Energie", "Bewegungsenergie"), "Soll der Motor heizen oder das Auto bewegen?"), WG(NG("chemische Energie", "Bewegungsenergie"), "Die Energie kommt elektrisch aus dem Akku. Was soll der Motor daraus machen?")], hint: "Was soll der Motor tun?", erklaerung: "Genutzt wird die Bewegungsenergie. Der Motor wird etwas warm: Das bleibt ungenutzt." },
  { frage: "Ein Ladegerät lädt einen Handy-Akku. Welche Energie ist genutzt, welche ungenutzt?", richtig: NG("chemische Energie im Akku", "thermische Energie"), falsch: [WG(NG("thermische Energie", "chemische Energie im Akku"), "Soll das Ladegerät warm werden oder den Akku füllen?"), WG(NG("Strahlungsenergie", "chemische Energie im Akku"), "Leuchtet das Ladegerät zum Laden? Wo soll die Energie hin?")], hint: "Wo soll die Energie beim Laden hin?", erklaerung: "Genutzt wird die chemische Energie, die im Akku gespeichert wird. Ladegerät und Handy werden warm: Das bleibt ungenutzt." },
  { frage: "Eine Glühlampe leuchtet. Welche Energie ist genutzt, welche ungenutzt?", richtig: NG("Strahlungsenergie", "thermische Energie"), falsch: [WG(NG("thermische Energie", "Strahlungsenergie"), "Die Glühlampe wird zwar heiß. Wofür kauft man sie aber?"), WG(NG("elektrische Energie", "thermische Energie"), "Die elektrische Energie fließt hinein. Was soll herauskommen?")], hint: "Wofür kauft man eine Lampe?", erklaerung: "Genutzt wird das Licht. Der allergrößte Teil wird zu thermischer Energie und bleibt ungenutzt." },
];

/** Stufe 2: Energien in einer Sekunde, je Gerät gekoppelt; ein Band fehlt */
const FLUSS_GERAETE = [
  { geraet: "eine Bohrmaschine", zu: 600, nutz: { name: "Bewegungsenergie", w: [330, 360, 390] }, extra: { name: "Schallenergie", w: [10, 20] } },
  { geraet: "einen Ventilator", zu: 50, nutz: { name: "Bewegungsenergie der Luft", w: [30, 35, 40] }, extra: { name: "Schallenergie", w: [1, 2] } },
  { geraet: "einen Lautsprecher", zu: 100, nutz: { name: "Schallenergie", w: [1, 2, 3] } },
  { geraet: "eine LED-Lampe", zu: 10, nutz: { name: "Strahlungsenergie", w: [2, 3, 4] } },
  { geraet: "einen Elektromotor", zu: 1000, nutz: { name: "Bewegungsenergie", w: [850, 900, 920] }, extra: { name: "Schallenergie", w: [5, 10] } },
  { geraet: "eine Glühlampe", zu: 60, nutz: { name: "Strahlungsenergie", w: [3, 4, 5] } },
  { geraet: "einen Wasserkocher", zu: 2000, nutz: { name: "thermische Energie des Wassers", w: [1700, 1800, 1850] } },
  { geraet: "einen Föhn", zu: 1500, nutz: { name: "thermische Energie der Luft", w: [1200, 1300] }, extra: { name: "Schallenergie", w: [5, 10] } },
] as const;

function flussL2(rng: Rng): Gen {
  const g = pick(rng, FLUSS_GERAETE);
  const nutz = pick(rng, g.nutz.w);
  const extra = "extra" in g ? { name: g.extra.name, w: pick(rng, g.extra.w) } : undefined;
  const restName = g.nutz.name.startsWith("thermische") ? "thermische Energie der Umgebung" : "thermische Energie";
  const rest = g.zu - nutz - (extra?.w ?? 0);
  const baender = [{ name: g.nutz.name, w: nutz }, ...(extra ? [extra] : []), { name: restName, w: rest }];
  const breit = baender.reduce((a, b) => (b.w > a.w ? b : a));
  const gegeben = [`${zahl(g.zu)} J elektrische Energie fließen hinein`, `${zahl(nutz)} J ${g.nutz.name}`, ...(extra ? [`${zahl(extra.w)} J ${extra.name}`] : [])];
  return {
    intro: [{ t: "text", parts: [`Im Energieflussdiagramm für ${g.geraet} sind die Pfeile so breit wie die Energien in einer Sekunde: ${gegeben.join(", ")}. Der Pfeil für die ${restName} ist noch nicht beschriftet.`] }],
    steps: [
      schritt(`Wie groß ist die ${restName}?`, [zahlFeld(rest, "J", { label: "$E =$", relTolerance: 0.01, fehler: [{ wert: g.zu - nutz, frage: "Fließt außer der genutzten Energie noch etwas anderes heraus?" }] })], "Alles, was hineinfließt, kommt auch wieder heraus.", `${zahl(g.zu)} J − ${zahl(nutz)} J${extra ? ` − ${zahl(extra.w)} J` : ""} = ${zahl(rest)} J`),
      schritt("Welcher Pfeil ist am breitesten?", [wahl(rng, `Der Pfeil für die ${breit.name}.`, baender.filter((b) => b !== breit).map((b) => WG(`Der Pfeil für die ${b.name}.`, `Vergleiche ${zahl(b.w)} J mit den anderen Werten. Ist das der größte?`)))], "Der breiteste Pfeil gehört zur größten Energie.", `Am breitesten ist der Pfeil für die ${breit.name} mit ${zahl(breit.w)} J.`),
    ],
    context: `elwirkungsgrad 2 ${g.geraet} ${nutz} ${extra?.w ?? 0}`,
  };
}

/** Stufe 3: zwei Geräte mit gleichem Nutzen; Wirkungsgrade berechnen und die Alternative bewerten */
const FLUSS_VERGLEICH = [
  { nutzName: "Strahlungsenergie", nutzen: "leuchten gleich hell", a: { name: "Glühlampe", zu: [40, 60, 75, 100] }, b: { name: "LED-Lampe", faktor: [0.12, 0.15] }, etaA: 0.05 },
  { nutzName: "Strahlungsenergie", nutzen: "leuchten gleich hell", a: { name: "Halogenlampe", zu: [30, 40, 60, 80] }, b: { name: "LED-Lampe", faktor: [0.2, 0.25] }, etaA: 0.08 },
  { nutzName: "Bewegungsenergie", nutzen: "pumpen gleich viel Wasser", a: { name: "alte Pumpe", zu: [500, 800, 1000, 1500] }, b: { name: "neue Pumpe", faktor: [0.75, 0.8] }, etaA: 0.6 },
  { nutzName: "Bewegungsenergie", nutzen: "pumpen gleich viel Wasser", a: { name: "alte Heizungspumpe", zu: [40, 60, 80, 100] }, b: { name: "neue Heizungspumpe", faktor: [0.5, 0.6] }, etaA: 0.4 },
] as const;

function flussL3(rng: Rng): Gen {
  const v = pick(rng, FLUSS_VERGLEICH);
  const zuA = pick(rng, v.a.zu);
  const nutz = Number((zuA * v.etaA).toPrecision(3));
  const zuB = Number((zuA * pick(rng, v.b.faktor)).toPrecision(3));
  const etaA = Number(((nutz / zuA) * 100).toPrecision(3));
  const etaB = Number(((nutz / zuB) * 100).toPrecision(3));
  return {
    intro: [{ t: "text", parts: [`Eine ${v.a.name} und eine ${v.b.name} ${v.nutzen}: Beide geben in einer Sekunde ${zahl(nutz)} J ${v.nutzName} ab. In die ${v.a.name} fließen ${zahl(zuA)} J, in die ${v.b.name} ${zahl(zuB)} J.`] }],
    steps: [
      schritt(`Wie groß ist der Wirkungsgrad der ${v.a.name}?`, [zahlFeld(etaA, "%", { label: "$\\eta =$", relTolerance: 0.02, fehler: [{ wert: (zuA / nutz) * 100, frage: "Du hast den Kehrwert gerechnet. Was steht beim Wirkungsgrad oben, die genutzte oder die zugeführte Energie?" }] })], "Wirkungsgrad = genutzte Energie durch zugeführte Energie.", `η = ${zahl(nutz)} J : ${zahl(zuA)} J = ${zahl(etaA)} %`),
      schritt(`Wie groß ist der Wirkungsgrad der ${v.b.name}?`, [zahlFeld(etaB, "%", { label: "$\\eta =$", relTolerance: 0.02 })], "Wirkungsgrad = genutzte Energie durch zugeführte Energie.", `η = ${zahl(nutz)} J : ${zahl(zuB)} J = ${zahl(etaB)} %`),
      schritt("Welches Gerät ist die bessere Wahl?", [wahl(rng, `Die ${v.b.name}: Sie braucht weniger Energie.`, [
        WG(`Die ${v.a.name}: In sie fließt mehr Energie.`, "Mehr Energie für denselben Nutzen. Ist das ein Vorteil?"),
        WG("Beide gleich: Der Nutzen ist gleich.", "Der Nutzen ist gleich, aber wie viel Energie fließt jeweils hinein?"),
      ])], "Beide leisten dasselbe. Welches Gerät braucht dafür weniger Energie?", `Die ${v.b.name} hat den größeren Wirkungsgrad. Sie braucht für denselben Nutzen weniger Energie, es wird weniger entwertet.`),
    ],
    context: `elwirkungsgrad 3 ${v.a.name} ${zuA} ${zuB}`,
  };
}

function elwirkungsgradEnergiefluss(level: Level, rng: Rng): Gen {
  if (level === 1) return fragen(EL_WIRKUNGSGRAD, rng, 2);
  if (level === 2) return flussL2(rng);
  return flussL3(rng);
}

export const phy9EnergieBlocks: BlockDef[] = [
  block("hoehenenergie-berechnen", hoehenenergieBerechnen, WTR),
  block("verschiebearbeit-berechnen", verschiebearbeitBerechnen, WTR),
  block("bewegungsenergie-berechnen", bewegungsenergieBerechnen, WTR),
  block("bewegungsenergie-verdoppeln", bewegungsenergieVerdoppeln),
  block("energieeinheiten-pruefen", energieeinheitenPruefen),
  block("energie-einheiten-wechseln", energieEinheitenWechseln),
  block("proportional-doppelt", proportionalDoppelt),
  block("ekin-diagramm", ekinDiagramm, WTR),
  block("leistung-berechnen", leistungBerechnen, WTR),
  block("leistung-einheiten", leistungEinheiten),
  block("leistungen-vergleichen", leistungenVergleichen),
  block("wirkungsgrad-einfach", wirkungsgradEinfach, WTR),
  block("mechformen-erkennen", mechformenErkennen),
  block("erhaltung-geschwindigkeit", erhaltungGeschwindigkeit, WTR),
  block("erhaltung-energiekonten-rechnen", erhaltungKonten),
  block("erhaltung-spannenergie", erhaltungSpannenergie, WTR),
  block("erhaltung-grenzen", erhaltungGrenzen, WTR),
  block("erhaltung-bremsen", erhaltungBremsen, WTR),
  block("erhaltung-versuch-planen", erhaltungVersuchPlanen, WTR),
  block("bilanz-system-abgrenzen", bilanzSystemAbgrenzen),
  block("bilanz-aufstellen", bilanzAufstellen, WTR),
  block("innere-energie-temperatur", innereEnergieTemperatur),
  block("innere-energie-teilchen", innereEnergieTeilchen),
  block("arbeit-oder-waerme", arbeitOderWaerme),
  block("waermekapazitaet-berechnen", waermekapazitaetBerechnen, WTR),
  block("waermekapazitaet-umstellen", waermekapazitaetUmstellen, WTR),
  block("waermekapazitaet-diagramm", waermekapazitaetDiagramm, WTR),
  block("waermekapazitaet-wasser", waermekapazitaetWasser),
  block("mischtemperatur", mischtemperatur, WTR),
  block("elektro-erwaermung", elektroErwaermung, WTR),
  block("waermekapazitaet-versuch", waermekapazitaetVersuch, WTR),
  block("phasen-uebergang-richtung", phasenUebergangRichtung),
  block("phasen-teilchenmodell", phasenTeilchenmodell),
  block("phasen-diagramm-lesen", phasenDiagrammLesen),
  block("phasen-bilanz", phasenBilanz),
  block("waermestrom-richtung", waermestromRichtung),
  block("waermetransport-arten", waermetransportArten),
  block("waermeleitung-materialien", waermeleitungMaterialien),
  block("konvektion-erklaeren", konvektionErklaeren),
  block("strahlung-intensitaet", strahlungIntensitaet, WTR),
  block("strahlung-groessenordnung", strahlungGroessenordnung),
  block("strahlung-solarertrag", strahlungSolarertrag, WTR),
  block("entwertung-umkehrbar", entwertungUmkehrbar),
  block("entwertung-begriff", entwertungBegriff),
  block("entwertung-sparmassnahmen", entwertungSparmassnahmen, WTR),
  block("elleistung-berechnen", elleistungBerechnen, WTR),
  block("elenergie-berechnen", elenergieBerechnen, WTR),
  block("elenergie-geraete-vergleich", elenergieGeraeteVergleich),
  block("elwirkungsgrad-energiefluss", elwirkungsgradEnergiefluss),
];