// Physik Jahrgang 11, Kapitel 2 „Ursache von Bewegungen“, Abschnitte 2.1 bis 2.3 (Katalog: catalog-physik11.ts, Plan: docs/physik/plan/KATALOG-JG11.md).
// Blöcke: dyn-kraftwirkung, dyn-federkraft, dyn-gewichtskraft, dyn-kraefte-addieren, dyn-kraefte-zerlegen, dyn-traegheit-alltag, dyn-gleichgewicht,
// dyn-f-m-a-zusammenhang, dyn-grundgleichung, dyn-krafteinheit, dyn-resultierende-a, dyn-fa-diagramm, dyn-ortsfaktor-fallbeschleunigung.
import { einheitenCheck } from "../physik/rechenformate";
import { messreihe } from "../physik/messreihe";
import { skalaAblesen } from "../physik/skala";
import { vektorMath } from "../physik/pfeile";
import { schiefeEbene } from "../physik/kraft";
import { groesseMath } from "../physik/formelLatex";
import { tabelle } from "../physik/formatkit";
import type { BlockDef, KraftGap, KraftSzene, Level, Rng } from "../types";
import { multiChoice } from "./util-common";
import { aus, between, block, F, faktorFrage, fm, frage, G, mathify, pick, rechne, rund, sample, schritt, text, wahl, zg, type Frage, type Gen, type GgfraFalsch, type Zusammenhang } from "./phy11-util";

const dez = (x: number) => String(rund(x, 6)).replace(".", "{,}");
const deg = (r: number) => (r * 180) / Math.PI;
const vm = vektorMath;
const gwKraft = (ziele: KraftGap["ziele"], masstab: string, extra: Partial<KraftGap> = {}): KraftGap => ({ gap: "kraftpfeile", modus: "zeichnen", ziele, masstab, ...extra });

// ===========================================================================
// 2.1 Kraft und ihre Wirkungen

const BEWEGUNG_AENDERT = [
  "Ein Fußball wird abgebremst.", "Ein Auto fährt an.", "Ein Ball wird getreten.", "Ein Fallschirmspringer wird langsamer.", "Ein Zug bremst vor dem Bahnhof.",
  "Eine rollende Kugel prallt gegen eine Wand und wird zurückgeworfen.", "Ein Skateboard wird angeschoben.", "Ein Tennisball wird mit dem Schläger zurückgeschlagen.",
];
const VERFORMUNG = [
  "Eine Feder wird gedehnt.", "Ein Luftballon wird zusammengedrückt.", "Ein Stück Knete wird geformt.", "Ein Gummiband wird gespannt.", "Ein Schwamm wird ausgedrückt.",
  "Ein Lineal wird gebogen.", "Eine Blechdose wird eingedrückt.", "Ein Sprungbrett biegt sich durch.",
];
const RICHTUNG_FRAGEN: Frage[] = [
  { kontext: "Schieben", frage: "Du schiebst einen Wagen nach rechts. Wohin zeigt die Kraft deiner Hand auf den Wagen?", richtig: "Nach rechts, in Schieberichtung.", falsche: ["Nach links, entgegen der Schieberichtung.", "Nach oben.", "Nach unten.", "Sie hat keine Richtung, nur einen Betrag.", "Schräg nach links unten."], hinweis: "Eine Kraft hat einen Betrag und eine Richtung.", erklaerung: "Die Hand drückt den Wagen nach rechts. Die Kraft zeigt in die Richtung, in die sie wirkt." },
  { kontext: "Gewichtskraft", frage: "Ein Buch liegt auf dem Tisch. Wo greift die Gewichtskraft am Buch an und wohin zeigt sie?", richtig: "Im Schwerpunkt des Buches, nach unten.", falsche: ["An der Unterseite des Buches, nach oben.", "An der Tischplatte, nach unten.", "An der Oberseite des Buches, nach oben.", "Im Tisch, nach unten.", "Am Rand des Buches, zur Seite."], hinweis: "Die Erde zieht das Buch an. Wo denkst du dir das ganze Gewicht vereint?", erklaerung: "Die Gewichtskraft greift im Schwerpunkt an und zeigt zum Erdmittelpunkt, also nach unten." },
  { kontext: "Federkraft", frage: "Du ziehst an einer Schraubenfeder nach rechts und dehnst sie. Wohin zeigt die Kraft, mit der die Feder an deiner Hand zieht?", richtig: "Nach links, zur Feder hin. Die Feder will sich zusammenziehen.", falsche: ["Nach rechts, in deine Zugrichtung.", "Nach oben.", "Nach unten.", "Die Feder übt keine Kraft aus, nur du.", "Schräg nach rechts oben."], hinweis: "Die gedehnte Feder wirkt der Dehnung entgegen.", erklaerung: "Die Federkraft wirkt immer so, dass die Feder in ihre Ausgangslage zurückkehren will. Sie zeigt der Dehnung entgegen." },
  { kontext: "Seil", frage: "Ein Seil zieht einen Schlitten schräg nach rechts oben. Wo greift die Zugkraft an und wohin zeigt sie?", richtig: "Am Befestigungspunkt des Seils am Schlitten, in Richtung des Seils.", falsche: ["Im Schwerpunkt der Zugperson, nach vorn.", "Am Boden unter dem Schlitten, nach rechts.", "Am Befestigungspunkt, senkrecht nach oben.", "Am Schlitten, entgegen der Seilrichtung.", "Am Seil, nach unten."], hinweis: "Ein Seil kann nur ziehen, und zwar in seiner eigenen Richtung.", erklaerung: "Die Zugkraft greift dort an, wo das Seil befestigt ist, und zeigt entlang des Seils vom Schlitten weg." },
  { kontext: "Reibung", frage: "Ein Klotz rutscht nach rechts über den Boden. Wohin zeigt die Reibungskraft auf den Klotz?", richtig: "Nach links, entgegen der Bewegung.", falsche: ["Nach rechts, in Bewegungsrichtung.", "Nach oben.", "Nach unten.", "Sie hat keine feste Richtung.", "Schräg nach rechts unten."], hinweis: "Die Reibung bremst die Bewegung.", erklaerung: "Die Gleitreibungskraft wirkt immer der Bewegung entgegen und bremst den Klotz." },
  { kontext: "Auftrieb", frage: "Ein Heliumballon schwebt ruhig in der Luft. Wohin zeigt die Auftriebskraft der Luft auf den Ballon?", richtig: "Nach oben.", falsche: ["Nach unten.", "Zur Seite, in Windrichtung.", "Nach unten, zusammen mit der Gewichtskraft.", "Sie hat keine Richtung, der Ballon schwebt ja.", "Schräg nach unten."], hinweis: "Die Gewichtskraft zeigt nach unten. Der Ballon schwebt, also muss etwas nach oben ziehen.", erklaerung: "Beim ruhigen Schweben ist die Auftriebskraft nach oben so groß wie die Gewichtskraft nach unten." },
  { kontext: "Bremsen", frage: "Ein Fahrrad rollt nach rechts und bremst. Wohin zeigt die resultierende Kraft auf das Fahrrad?", richtig: "Nach links, gegen die Fahrtrichtung.", falsche: ["Nach rechts, in Fahrtrichtung.", "Nach oben.", "Nach unten.", "Die resultierende Kraft ist null.", "Schräg nach rechts oben."], hinweis: "Das Fahrrad wird langsamer. Wohin zeigt dann die Beschleunigung?", erklaerung: "Das Fahrrad wird langsamer. Die Beschleunigung und damit die resultierende Kraft zeigen gegen die Fahrtrichtung." },
];
const SZENEN_KRAEFTE: { k: string; ort: string; richtig: string[]; falsch: string[] }[] = [
  { k: "Buch", ort: "Ein Buch liegt ruhig auf dem Tisch.", richtig: ["Gewichtskraft des Buches (zur Erde hin)", "Normalkraft des Tisches (nach oben)"], falsch: ["Kraft des Buches auf den Tisch", "Bewegungskraft in Richtung Tisch", "Reibungskraft", "Auftriebskraft der Luft (so groß wie das Gewicht)"] },
  { k: "Schlitten", ort: "Ein Schlitten wird mit gleichbleibender Geschwindigkeit über waagerechten Schnee gezogen.", richtig: ["Gewichtskraft", "Normalkraft des Schnees", "Zugkraft des Seils", "Reibungskraft des Schnees"], falsch: ["Kraft der Bewegung nach vorn", "Schwungkraft", "Kraft des Schlittens auf das Seil", "Kraft des Schnees nach vorn"] },
  { k: "Ball", ort: "Ein Ball fliegt nach dem Wurf durch die Luft. Der Luftwiderstand wird vernachlässigt.", richtig: ["Gewichtskraft"], falsch: ["Wurfkraft der Hand", "Kraft der Bewegung", "Normalkraft", "Zugkraft", "Auftriebskraft"] },
  { k: "Auto", ort: "Ein Auto fährt mit gleichbleibender Geschwindigkeit auf einer waagerechten Straße.", richtig: ["Gewichtskraft", "Normalkraft der Straße", "Antriebskraft (Reibung der Reifen nach vorn)", "Luftwiderstand und Rollreibung"], falsch: ["Bewegungskraft", "Schwungkraft", "Kraft des Autos auf die Straße", "Kraft der Luft nach vorn"] },
  { k: "Feder", ort: "Ein Körper hängt ruhig an einer Schraubenfeder.", richtig: ["Gewichtskraft des Körpers", "Federkraft (nach oben)"], falsch: ["Kraft der Decke nach unten", "Kraft des Körpers auf die Feder", "Normalkraft", "Reibungskraft"] },
  { k: "Skater", ort: "Eine Skateboardfahrerin rollt mit gleichbleibender Geschwindigkeit geradeaus.", richtig: ["Gewichtskraft", "Normalkraft des Bodens", "Rollreibung (gegen die Bewegung)"], falsch: ["Bewegungskraft nach vorn", "Kraft des Brettes auf den Boden", "Schwungkraft", "Kraft der Fahrerin nach vorn"] },
];
function kraftwirkung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const bewegung = rng() < 0.5;
    const auswahl = multiChoice(rng, bewegung ? BEWEGUNG_AENDERT : VERFORMUNG, bewegung ? VERFORMUNG : BEWEGUNG_AENDERT, 5, { min: 2, max: 3 });
    if (!auswahl) throw new Error("kraftwirkung: Auswahl nicht möglich");
    return {
      intro: [],
      steps: [schritt(bewegung ? "Tippe alle Beispiele an, bei denen eine Kraft die Bewegung eines Körpers ändert." : "Tippe alle Beispiele an, bei denen eine Kraft einen Körper verformt.", [auswahl],
        bewegung ? "Wird der Körper schneller, langsamer oder ändert er die Richtung?" : "Ändert der Körper seine Form?", bewegung ? "Eine Kraft ändert die Bewegung, wenn der Körper schneller, langsamer oder in andere Richtung bewegt wird." : "Eine Kraft verformt einen Körper, wenn sich seine Form ändert.")],
      context: bewegung ? "Bewegung" : "Verformung",
    };
  }
  if (level === 2) return frage(RICHTUNG_FRAGEN, rng);
  const sz = pick(rng, SZENEN_KRAEFTE);
  const auswahl = multiChoice(rng, sz.richtig, sz.falsch, Math.min(5, sz.richtig.length + sz.falsch.length), { min: Math.min(2, sz.richtig.length), max: sz.richtig.length });
  if (!auswahl) throw new Error("kraftwirkung: Szene nicht möglich");
  return {
    intro: text(sz.ort),
    steps: [schritt("Tippe alle Kräfte an, die auf den Körper wirken.", [auswahl], "Eine Kraft wirkt auf einen Körper, wenn ein anderer Körper (oder die Erde) ihn zieht, drückt oder bremst. Kräfte, die der Körper selbst ausübt, zählen nicht.", "Es zählen nur Kräfte, die auf den betrachteten Körper wirken. Eine „Bewegungskraft“ oder „Schwungkraft“ gibt es nicht.")],
    context: sz.k,
  };
}
export const dynKraftwirkung: BlockDef = block("dyn-kraftwirkung", kraftwirkung);

// ---------------------------------------------------------------------------

const FEDER_KONTEXT = [
  { k: "Kraftmesser", w: "Die Feder in einem Kraftmesser" }, { k: "Kugelschreiber", w: "Die Feder in einem Kugelschreiber" }, { k: "Fahrradfederung", w: "Die Feder der Sattelstütze" },
  { k: "Trampolin", w: "Eine Feder am Rand eines Trampolins" }, { k: "Waage", w: "Die Feder einer Küchenwaage" }, { k: "Stoßdämpfer", w: "Die Feder eines Stoßdämpfers am Mountainbike" },
];
function federkraft(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const a = skalaAblesen({ art: "kraftmesser", stufe: 2 }, rng);
    return aus(a, "Kraftmesser");
  }
  const x = pick(rng, FEDER_KONTEXT);
  if (level === 2) {
    const D = pick(rng, [20, 25, 40, 50, 80, 100, 125, 200, 250]);
    const s = pick(rng, [2, 4, 5, 8, 10]);
    const f = rund((D * s) / 100, 6);
    return rechne({
      kontext: x.k, aufgabe: `${x.w} wird um ${zg(s, "cm")} gedehnt. Dazu ist die Kraft ${zg(f, "N")} nötig. Wie groß ist die Federkonstante $D$ der Feder?`,
      gegeben: [G("F", "Kraft", f, "N"), G("s", "Dehnung", s, "cm")], gesucht: ["D", "Federkonstante", "N/m", { exakt: true, units: ["N/m", "N/cm", "N", "cm"] }],
      formel: F("F = D · s", "D*s", ["F", "D", "s"], [{ gleichung: "F = D : s", grund: "Die Kraft ist die Federkonstante mal die Dehnung, nicht geteilt." }, { gleichung: "D = F · s", grund: "Dann hätte $D$ die Einheit N·m. Die Federkonstante ist Kraft durch Dehnung." }, "F = s : D"], "F/s", "Die Federkonstante gibt an, welche Kraft für 1 m Dehnung nötig ist."),
      antwort: "Die Federkonstante beträgt {wert}.",
    }, 2, rng);
  }
  const D = pick(rng, [20, 25, 40, 50, 80, 100]);
  const m = messreihe({
    aufgabe: `${x.w} wird mit verschiedenen Zugkräften gedehnt. Du misst jeweils die Dehnung. Bestimme aus den Messwerten die Federkonstante.`, stufe: 3,
    x: { symbol: "s", name: "Dehnung", einheit: "cm" }, y: { symbol: "F", name: "Kraft", einheit: "N" }, xs: [1, 2, 3, 4, 5, 6, 7, 8], modell: "proportional", params: [D / 100],
    steigung: { einheit: "N/cm", units: ["N/cm", "N/m", "N", "cm"] },
    ergebnis: { symbol: "D", name: "Federkonstante", einheit: "N/m", aus: (steigung) => 100 * steigung, formel: "$D = 100 \\cdot m$" },
    deutung: { frage: "Was bedeutet die Steigung des F-s-Diagramms?", richtig: "Die Steigung ist die Federkonstante: Sie sagt, wie viel Kraft für 1 cm Dehnung nötig ist.", falsch: ["Die Steigung ist die Länge der Feder ohne Last.", "Die Steigung ist die Masse der Wägestücke.", "Die Steigung ist die größte Kraft, die die Feder aushält."] },
  }, rng);
  return aus(m, x.k);
}
export const dynFederkraft: BlockDef = block("dyn-federkraft", federkraft);

// ---------------------------------------------------------------------------

const GEWICHT_1 = [
  { k: "Schulranzen", w: "Ein Schulranzen", m: [3, 4, 5, 6, 7, 8] }, { k: "Fahrrad", w: "Ein Fahrrad", m: [12, 14, 15, 16, 18, 20] }, { k: "Kind", w: "Ein Kind", m: [25, 30, 35, 40, 45, 50] },
  { k: "Auto", w: "Ein Kleinwagen", m: [800, 900, 1000, 1100, 1200] }, { k: "Wasserkasten", w: "Ein Kasten Mineralwasser", m: [12, 13, 14, 15] }, { k: "Hund", w: "Ein Hund", m: [5, 8, 10, 15, 20, 30] }, { k: "Koffer", w: "Ein Koffer", m: [10, 15, 20, 25] }, { k: "Rucksack", w: "Ein Wanderrucksack", m: [8, 10, 12, 14] },
];
const GEWICHT_FRAGEN: Frage[] = [
  { kontext: "Mond", frage: "Max sagt: „Auf dem Mond hat mein Rucksack weniger Masse.“ Was ist richtig?", richtig: "Die Masse bleibt gleich, nur die Gewichtskraft ist auf dem Mond kleiner.", falsche: ["Max hat recht: Auf dem Mond ist die Masse kleiner.", "Die Masse ist größer, weil der Mond weniger anzieht.", "Masse und Gewichtskraft sind dasselbe, beide werden kleiner.", "Die Masse ist gleich 0, weil dort alles schwerelos ist."], hinweis: "Die Masse gibt an, wie viel Stoff ein Körper enthält. Das ändert sich nicht mit dem Ort.", erklaerung: "Die Masse ist ortsunabhängig. Die Gewichtskraft $F_G = m \\cdot g$ hängt vom Ortsfaktor ab und ist auf dem Mond kleiner." },
  { kontext: "Einheit", frage: "Lena sagt: „Meine Waage zeigt 55 kg an, also wiege ich 55 kg.“ Welche Aussage passt?", richtig: "Die Waage zeigt die Masse in kg. Die Gewichtskraft ist dazu proportional, $F_G = m \\cdot g$, und wird in N gemessen.", falsche: ["Gewicht und Masse sind dasselbe, die Einheit kg ist für beide richtig.", "Die Waage zeigt die Gewichtskraft in kg.", "Die Gewichtskraft wird auch in kg gemessen.", "Die Masse wird in N gemessen."], hinweis: "Welche Größe misst eine Waage, und in welcher Einheit wird eine Kraft angegeben?", erklaerung: "Masse hat die Einheit kg, Kraft hat die Einheit N. Eine Waage ist so geeicht, dass sie aus der Gewichtskraft die Masse anzeigt." },
  { kontext: "Proportional", frage: "Wie hängen Masse $m$ und Gewichtskraft $F_G$ an einem festen Ort zusammen?", richtig: "Sie sind proportional: Doppelte Masse bedeutet doppelte Gewichtskraft.", falsche: ["Sie sind antiproportional: Doppelte Masse bedeutet halbe Gewichtskraft.", "Sie hängen nicht zusammen.", "Die Gewichtskraft wächst mit dem Quadrat der Masse.", "Die Masse wächst mit der Gewichtskraft im Quadrat."], hinweis: "Denke an $F_G = m \\cdot g$ mit festem $g$.", erklaerung: "Mit festem Ortsfaktor $g$ ist $F_G$ proportional zu $m$." },
  { kontext: "Richtung", frage: "Wohin zeigt die Gewichtskraft eines Körpers?", richtig: "Zum Mittelpunkt der Erde, also senkrecht nach unten.", falsche: ["Immer in Bewegungsrichtung.", "Senkrecht nach oben.", "Zur Seite, senkrecht zur Bewegung.", "Zum Mond.", "Sie hat keine Richtung."], hinweis: "Die Erde zieht Körper an.", erklaerung: "Die Gewichtskraft entsteht durch die Anziehung der Erde und zeigt zum Erdmittelpunkt." },
  { kontext: "Ortsfaktor", frage: "Der Ortsfaktor $g$ ist auf der Erde etwa $9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Was bedeutet das?", richtig: "Ein Körper mit der Masse 1 kg hat auf der Erde die Gewichtskraft 9,81 N.", falsche: ["Ein Körper mit der Masse 9,81 kg hat die Gewichtskraft 1 N.", "Ein Körper mit 1 N hat die Masse 1 kg.", "Alle Körper haben die Gewichtskraft 9,81 N.", "Auf der Erde ist jede Masse 9,81 kg schwer."], hinweis: "Der Ortsfaktor sagt, wie viel N je kg anfallen.", erklaerung: "$g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$ heißt: Je kg Masse wirken 9,81 N Gewichtskraft." },
  { kontext: "Schwerelos", frage: "Ein Astronaut schwebt in der Raumstation. Welche Aussage über seine Masse und sein Gewicht stimmt?", richtig: "Seine Masse ist unverändert. Die Erde zieht ihn weiter an, er fällt aber mit der Station um die Erde.", falsche: ["Seine Masse ist null.", "Er hat keine Gewichtskraft, weil dort keine Anziehung wirkt.", "Seine Masse ist kleiner, weil er schwebt.", "Er ist schwerelos, weil die Erde zu weit entfernt ist."], hinweis: "Auf die ISS wirkt noch etwa 90 Prozent der Erdanziehung.", erklaerung: "Die Masse ändert sich nicht. Er schwebt, weil er und die Station zusammen frei um die Erde fallen." },
];
function gewichtskraft(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, GEWICHT_1);
    const m = pick(rng, x.m);
    return rechne({
      kontext: x.k, aufgabe: `${x.w} hat die Masse ${zg(m, "kg")}. Wie groß ist seine Gewichtskraft? Rechne mit dem Ortsfaktor ${zg(10, "N/kg", "g")}.`,
      gegeben: [G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 10, "N/kg")], gesucht: ["F_G", "Gewichtskraft", "N", { units: ["N", "kg", "N/kg", "J"] }],
      formel: F("F_G = m · g", "m*g", ["F_G", "m", "g"], [{ gleichung: "F_G = m : g", grund: "Die Gewichtskraft ist Masse mal Ortsfaktor, nicht geteilt." }, { gleichung: "F_G = g : m", grund: "Je mehr Masse, desto größer die Gewichtskraft. Die Masse steht im Zähler." }, "m = F_G · g"], undefined, "Der Ortsfaktor sagt, wie viel Kraft je kg Masse wirkt."),
      antwort: "Die Gewichtskraft beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const ort = pick(rng, [{ n: "dem Mond", g: 1.62 }, { n: "dem Mars", g: 3.71 }, { n: "der Erde", g: 9.81 }, { n: "der Venus", g: 8.87 }]);
    const m = pick(rng, [5, 10, 20, 50, 70, 80]);
    const f = rund(m * ort.g, 3);
    const w = pick(rng, [{ k: "Astronaut", t: "Eine Astronautin" }, { k: "Sonde", t: "Eine Landesonde" }, { k: "Probe", t: "Ein Gesteinsbrocken" }]);
    return rechne({
      kontext: w.k, aufgabe: `${w.t} wird auf ${ort.n} gewogen. Eine Federwaage zeigt die Gewichtskraft ${zg(f, "N")} an. Dort gilt der Ortsfaktor ${zg(ort.g, "N/kg", "g")}. Welche Masse hat sie bzw. er?`.replace("Welche Masse hat sie bzw. er?", w.k === "Astronaut" ? "Welche Masse hat sie?" : w.k === "Sonde" ? "Welche Masse hat sie?" : "Welche Masse hat er?"),
      gegeben: [G("F_G", "Gewichtskraft", f, "N"), G("g", "Ortsfaktor", ort.g, "N/kg")], gesucht: ["m", "Masse", "kg", { units: ["kg", "N", "N/kg", "g"], stellen: 3 }],
      formel: F("F_G = m · g", "m*g", ["F_G", "m", "g"], [{ gleichung: "F_G = m : g", grund: "Die Gewichtskraft ist Masse mal Ortsfaktor, nicht geteilt." }, { gleichung: "m = F_G · g", grund: "Du musst durch den Ortsfaktor teilen, nicht malnehmen." }, "F_G = g : m"], "F_G/g", "Gesucht ist die Masse. Stelle die Formel um."),
      antwort: "Die Masse beträgt {wert}.",
    }, 2, rng);
  }
  return frage(GEWICHT_FRAGEN, rng);
}
export const dynGewichtskraft: BlockDef = block("dyn-gewichtskraft", gewichtskraft, { 2: "wtr" });

// ---------------------------------------------------------------------------

const GLEICH_ADD = [
  { k: "Tauziehen", w: "Beim Tauziehen ziehen zwei Teams", a: "Team A", b: "Team B" },
  { k: "Kiste", w: "Zwei Kinder schieben eine Kiste", a: "Das erste Kind", b: "Das zweite Kind" },
  { k: "Boot", w: "Ein Boot wird von zwei Motoren angetrieben", a: "Der linke Motor", b: "Der rechte Motor" },
  { k: "Schlitten", w: "Zwei Hunde ziehen einen Schlitten", a: "Der erste Hund", b: "Der zweite Hund" },
  { k: "Auto", w: "Zwei Personen schieben ein liegengebliebenes Auto an", a: "Die erste Person", b: "Die zweite Person" },
];
const ADD_PAARE: [number, number][] = [[10, 15], [20, 30], [25, 35], [40, 60], [50, 80], [100, 150], [120, 180], [200, 300]];
const PYTHAGORAS: [number, number][] = [[30, 40], [60, 80], [50, 120], [90, 120], [120, 160], [15, 20], [150, 200], [80, 150], [70, 240], [20, 21]];
function kraefteAddieren(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, GLEICH_ADD);
    const [f1, f2] = pick(rng, ADD_PAARE);
    const gleich = rng() < 0.5;
    const gegen = pick(rng, [{ k: "Tauziehen", w: "Beim Tauziehen ziehen die Teams in entgegengesetzte Richtungen", a: "Team A", b: "Team B" }, { k: "Segeln", w: "Ein Segelboot wird vom Wind angetrieben und vom Wasser gebremst", a: "Der Wind", b: "Das Wasser" }, { k: "Schieben", w: "Zwei Kinder schieben von entgegengesetzten Seiten an einem Wagen", a: "Das linke Kind", b: "Das rechte Kind" }]);
    if (gleich) {
      return rechne({
        kontext: x.k, aufgabe: `${x.w} in dieselbe Richtung. ${x.a} wirkt mit ${zg(f1, "N")}, ${x.b.charAt(0).toLowerCase()}${x.b.slice(1)} mit ${zg(f2, "N")}. Wie groß ist die Gesamtkraft?`,
        gegeben: [G("F₁", "Kraft 1", f1, "N"), G("F₂", "Kraft 2", f2, "N")], gesucht: ["F_res", "Gesamtkraft", "N", { units: ["N", "J", "kg", "m"] }],
        formel: F("F_res = F₁ + F₂", "F₁+F₂", ["F_res", "F₁", "F₂"], [{ gleichung: "F_res = F₁ − F₂", grund: "Beide Kräfte wirken in dieselbe Richtung. Dann addieren sie sich." }, { gleichung: "F_res = F₁ · F₂", grund: "Kräfte in dieselbe Richtung werden addiert, nicht multipliziert." }, "F_res = F₂ − F₁"], undefined, "Kräfte in dieselbe Richtung verstärken sich."),
        antwort: "Die Gesamtkraft beträgt {wert}.",
      }, 1, rng);
    }
    const [g1, g2] = f1 > f2 ? [f1, f2] : [f2, f1];
    return rechne({
      kontext: gegen.k, aufgabe: `${gegen.w}. ${gegen.a} wirkt mit ${zg(g1, "N")}, ${gegen.b.charAt(0).toLowerCase()}${gegen.b.slice(1)} mit ${zg(g2, "N")}. Wie groß ist die Gesamtkraft?`,
      gegeben: [G("F₁", "größere Kraft", g1, "N"), G("F₂", "kleinere Kraft", g2, "N")], gesucht: ["F_res", "Gesamtkraft", "N", { units: ["N", "J", "kg", "m"] }],
      formel: F("F_res = F₁ − F₂", "F₁-F₂", ["F_res", "F₁", "F₂"], [{ gleichung: "F_res = F₁ + F₂", grund: "Die Kräfte wirken in entgegengesetzte Richtungen. Dann zieht die kleinere Kraft von der größeren ab." }, { gleichung: "F_res = F₂ − F₁", grund: "Du ziehst die größere Kraft von der kleineren ab. Die Gesamtkraft zeigt in Richtung der größeren Kraft." }, "F_res = F₁ · F₂"], undefined, "Kräfte in entgegengesetzte Richtung schwächen sich."),
      antwort: "Die Gesamtkraft beträgt {wert} in Richtung der größeren Kraft.",
    }, 1, rng);
  }
  if (level === 2) {
    const [p, q] = pick(rng, PYTHAGORAS);
    const x = pick(rng, [
      { k: "Kiste", t: (a: string, b: string) => `Zwei Seile ziehen an einer Kiste, das eine nach Osten mit ${a}, das andere nach Norden mit ${b}.` },
      { k: "Boot", t: (a: string, b: string) => `Ein Boot wird vom Motor mit ${a} nach vorn getrieben und vom Wind mit ${b} quer zur Fahrtrichtung geschoben.` },
      { k: "Hängelampe", t: (a: string, b: string) => `Ein Ring wird von einem Seil mit ${a} nach rechts und von einem anderen mit ${b} nach oben gezogen.` },
      { k: "Wagen", t: (a: string, b: string) => `Ein Wagen wird von einem Kind mit ${a} nach vorn gezogen und von einem anderen mit ${b} rechtwinklig dazu zur Seite.` },
    ]);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(p, "N"), zg(q, "N"))} Die beiden Kräfte stehen senkrecht aufeinander. Wie groß ist die Gesamtkraft?`,
      gegeben: [G("F₁", "Kraft 1", p, "N"), G("F₂", "Kraft 2", q, "N")], gesucht: ["F_res", "Gesamtkraft", "N", { units: ["N", "J", "kg", "m"] }],
      formel: F("F_res = sqrt(F₁² + F₂²)", "sqrt(F₁^2+F₂^2)", ["F_res", "F₁", "F₂"], [{ gleichung: "F_res = F₁ + F₂", grund: "Bei einem rechten Winkel addierst du nicht die Beträge, sondern rechnest mit dem Satz des Pythagoras." }, { gleichung: "F_res = F₁² + F₂²", grund: "Aus der Summe der Quadrate musst du noch die Wurzel ziehen." }, "F_res = sqrt(F₁ + F₂)"], undefined, "Die Gesamtkraft ist die Diagonale des Rechtecks aus den beiden Kräften."),
      antwort: "Die Gesamtkraft beträgt {wert}.",
    }, 2, rng);
  }
  // Stufe 3: Parallelogramm zeichnen
  const start: [number, number] = [2, 1];
  const a1 = between(rng, 2, 5), b1 = between(rng, 0, 2), a2 = between(rng, 0, 2), b2 = between(rng, 2, 4);
  const je = pick(rng, [2, 5, 10]);
  const masstab = `1 Kästchen entspricht ${groesseMath(String(je), "N")}`;
  const x = pick(rng, [{ k: "Ring", w: "Zwei Seile ziehen an einem Ring" }, { k: "Kugel", w: "Zwei Kräfte greifen an einer Kugel an" }, { k: "Pfahl", w: "Zwei Zugseile halten einen Pfahl" }, { k: "Schiff", w: "Zwei Schlepper ziehen ein Schiff" }]);
  const szene: KraftSzene = {
    breite: 10, hoehe: 8, masstab: { je, einheit: "N" }, koerper: [{ art: "kugel", x: start[0], y: start[1], b: 0.8 }],
    pfeile: [{ name: "F_1", von: start, dx: a1, dy: b1, farbe: 1 }, { name: "F_2", von: start, dx: a2, dy: b2, farbe: 3 }], hilfslinien: "parallelogramm", punkte: [start],
  };
  return {
    intro: text(`${x.w}: ${vm("F_1")} mit ${zg(Math.hypot(a1, b1) * je, "N", undefined, 3)} und ${vm("F_2")} mit ${zg(Math.hypot(a2, b2) * je, "N", undefined, 3)}. Die Pfeile sind eingezeichnet.`),
    steps: [schritt(`Zeichne die Ersatzkraft ${vm("F_res")}. Sie beginnt am Angriffspunkt und endet an der Ecke des Parallelogramms.`, [
      { t: "kraftpfeile", szene, draw: gwKraft([{ name: "F_res", von: start, dx: a1 + a2, dy: b1 + b2 }], masstab) },
    ], "Die Ersatzkraft zeigt vom Angriffspunkt zur gegenüberliegenden Ecke des Parallelogramms.", `Das Parallelogramm hat die Ecke bei ${a1 + a2} Kästchen nach rechts und ${b1 + b2} nach oben. ${vm("F_res")} zeigt dorthin.`)],
    context: x.k,
  };
}
export const dynKraefteAddieren: BlockDef = block("dyn-kraefte-addieren", kraefteAddieren);

// ---------------------------------------------------------------------------

function kraefteZerlegen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const winkel = pick(rng, [20, 25, 30, 35, 40, 45]);
    const fg = pick(rng, [5, 6, 7, 8]);
    const je = pick(rng, [2, 5]);
    const masstab = `1 Kästchen entspricht ${groesseMath(String(je), "N")}`;
    const eb = schiefeEbene(winkel, fg, { je, einheit: "N" });
    const x = pick(rng, [{ k: "Klotz", w: "Ein Klotz" }, { k: "Kiste", w: "Eine Kiste" }, { k: "Wagen", w: "Ein Experimentierwagen" }, { k: "Schlitten", w: "Ein Schlitten" }]);
    return {
      intro: text(`${x.w} mit der Gewichtskraft ${zg(fg * je, "N")} steht auf einer schiefen Ebene mit dem Neigungswinkel ${zg(winkel, "°", "α")}.`),
      steps: [schritt(`Zerlege ${vm("F_G")} in die Hangabtriebskraft ${vm("F_H")} (parallel zur Ebene, bergab) und die Normalkraft ${vm("F_N")} (senkrecht zur Ebene). Beide beginnen im Schwerpunkt.`, [
        { t: "kraftpfeile", szene: eb.szene, draw: gwKraft(eb.ziele, masstab) },
      ], "Zeichne die beiden Teilkräfte so, dass sie ein Rechteck mit der Gewichtskraft als Diagonale bilden: eine Seite parallel zur Ebene, die andere senkrecht dazu.", `${vm("F_H")} liegt auf der Ebene und zeigt bergab, ${vm("F_N")} steht senkrecht auf der Ebene und zeigt in sie hinein. Zusammen ergeben sie wieder ${vm("F_G")}.`)],
      context: x.k,
    };
  }
  if (level === 2) {
    const alpha = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45, 50]);
    const fg = pick(rng, [20, 40, 50, 80, 100, 150, 200, 500]);
    const hang = rng() < 0.5;
    const x = pick(rng, [{ k: "Rampe", t: "Eine Kiste steht auf einer Verladerampe" }, { k: "Piste", t: "Ein Skifahrer steht auf einem Hang" }, { k: "Schiefe Ebene", t: "Ein Wagen steht auf einer schiefen Ebene im Physikraum" }, { k: "Dach", t: "Ein Ball liegt auf einem Dach" }]);
    return rechne({
      kontext: x.k, aufgabe: `${x.t}, die um ${zg(alpha, "°", "α")} gegen die Waagerechte geneigt ist. Die Gewichtskraft beträgt ${zg(fg, "N", "F_G")}. Wie groß ist die ${hang ? "Hangabtriebskraft" : "Normalkraft"}?`,
      gegeben: [G("F_G", "Gewichtskraft", fg, "N"), G("α", "Neigungswinkel", alpha, "°")], gesucht: [hang ? "F_H" : "F_N", hang ? "Hangabtriebskraft" : "Normalkraft", "N", { units: ["N", "kg", "m", "J"] }],
      formel: hang
        ? F("F_H = F_G · sin(α)", "F_G*sin(α)", ["F_H", "F_G", "α"], [{ gleichung: "F_H = F_G · cos(α)", grund: "Die Hangabtriebskraft liegt dem Neigungswinkel gegenüber. Dafür brauchst du den Sinus." }, { gleichung: "F_H = F_G + sin(α)", grund: "Die Teilkraft ist die Gewichtskraft mal sin(α), nicht plus." }, "F_H = F_G · α"])
        : F("F_N = F_G · cos(α)", "F_G*cos(α)", ["F_N", "F_G", "α"], [{ gleichung: "F_N = F_G · sin(α)", grund: "Die Normalkraft liegt neben dem Neigungswinkel. Dafür brauchst du den Kosinus." }, { gleichung: "F_N = F_G + cos(α)", grund: "Die Teilkraft ist die Gewichtskraft mal cos(α), nicht plus." }, "F_N = F_G · α"]),
      antwort: `Die ${hang ? "Hangabtriebskraft" : "Normalkraft"} beträgt {wert}.`,
    }, 2, rng);
  }
  // Stufe 3: Winkel aus gemessenen Kräften
  const alpha = pick(rng, [12, 15, 18, 20, 25, 30, 35, 40, 45]);
  const fg = pick(rng, [10, 20, 25, 50, 100]);
  const hang = rng() < 0.5;
  const fTeil = rund(hang ? fg * Math.sin((alpha * Math.PI) / 180) : fg * Math.cos((alpha * Math.PI) / 180), 3);
  const winkel = hang ? deg(Math.asin(fTeil / fg)) : deg(Math.acos(fTeil / fg));
  const x = pick(rng, [{ k: "Kraftmesser", t: "Auf einer schiefen Ebene misst ein Kraftmesser" }, { k: "Laborversuch", t: "In einem Versuch misst du an einem Wagen auf einer Rampe" }, { k: "Hangmessung", t: "Beim Versuch mit einem Klotz am Hang misst du" }]);
  return {
    intro: text(`${x.t} die Gewichtskraft ${zg(fg, "N", "F_G")} und die ${hang ? "Hangabtriebskraft" : "Normalkraft"} ${zg(fTeil, "N", hang ? "F_H" : "F_N")}. Du willst den Neigungswinkel der Ebene bestimmen.`),
    steps: [
      schritt("Welche Gleichung verbindet die Größen mit dem Neigungswinkel?", [wahl(rng, hang ? fm("sin(α) = F_H : F_G") : fm("cos(α) = F_N : F_G"), hang
        ? [fm("cos(α) = F_H : F_G"), fm("sin(α) = F_G : F_H"), fm("α = F_H : F_G")]
        : [fm("sin(α) = F_N : F_G"), fm("cos(α) = F_G : F_N"), fm("α = F_N : F_G")])], `Die ${hang ? "Hangabtriebskraft liegt dem Winkel gegenüber" : "Normalkraft liegt neben dem Winkel"}, die Gewichtskraft ist die Hypotenuse.`, `${hang ? "Gegenkathete durch Hypotenuse ist der Sinus." : "Ankathete durch Hypotenuse ist der Kosinus."}`),
      schritt("Berechne den Neigungswinkel in Grad.", [{ t: "groesse", draw: { gap: "groesse", answer: rund(winkel, 6), unit: "°", unitMode: "exact", relTolerance: 0.012, label: "$\\alpha =$", units: ["°", "rad", "N", "m"] } }],
        "Rechne mit der Umkehrfunktion auf dem Taschenrechner.", `$\\alpha = ${hang ? "\\arcsin" : "\\arccos"}\\left(\\frac{${dez(fTeil)}}{${dez(fg)}}\\right) = ${dez(rund(winkel, 4))}^{\\circ}$`),
    ],
    context: x.k,
  };
}
export const dynKraefteZerlegen: BlockDef = block("dyn-kraefte-zerlegen", kraefteZerlegen, { 2: "wtr", 3: "wtr" });

// ===========================================================================
// 2.2 Das Trägheitsprinzip

const TRAEGHEIT_1: Frage[] = [
  { kontext: "Bremsen", frage: "Ein Bus bremst plötzlich. Die Fahrgäste kippen nach vorn. Welche Aussage erklärt das?", richtig: "Die Fahrgäste wollen ihren Bewegungszustand beibehalten und bewegen sich weiter.", falsche: ["Eine Kraft schleudert die Fahrgäste nach vorn.", "Die Fahrgäste werden vom Bus angezogen.", "Die Luft im Bus drückt nach vorn.", "Die Fahrgäste bekommen beim Bremsen eine Bewegungskraft.", "Die Gewichtskraft zieht sie nach vorn."], hinweis: "Was passiert mit einem Körper, auf den keine Kraft wirkt?", erklaerung: "Ein Körper behält seinen Bewegungszustand bei, wenn keine resultierende Kraft wirkt (Trägheit). Der Bus wird langsamer, die Fahrgäste nicht." },
  { kontext: "Tischtuch", frage: "Beim Tischtuchversuch wird das Tuch ruckartig weggezogen, das Geschirr bleibt fast stehen. Warum?", richtig: "Das Geschirr ist träge und bleibt in Ruhe, weil die Reibungskraft nur sehr kurz wirkt.", falsche: ["Das Geschirr ist zu schwer, um sich zu bewegen.", "Das Tischtuch ist glatter als das Geschirr.", "Die Luft hält das Geschirr fest.", "Das Geschirr klebt am Tisch.", "Die Gewichtskraft verhindert jede Bewegung."], hinweis: "Wie lange wirkt die Reibungskraft des Tuchs auf das Geschirr?", erklaerung: "Die Reibungskraft wirkt nur kurz, deshalb bleibt die Geschwindigkeit des Geschirrs fast null. Es ist träge." },
  { kontext: "Anfahren", frage: "Ein Zug fährt an. Eine Kugel auf dem Boden des Wagens rollt scheinbar nach hinten. Was stimmt?", richtig: "Die Kugel bleibt wegen ihrer Trägheit zunächst in Ruhe, während der Wagen vorwärts fährt.", falsche: ["Eine Kraft schiebt die Kugel nach hinten.", "Die Kugel wird vom Wagen angezogen.", "Die Kugel bewegt sich nach hinten, weil sie leichter ist.", "Die Gewichtskraft zieht sie nach hinten.", "Die Kugel hat keine Masse."], hinweis: "Von außen betrachtet: Wer bewegt sich wirklich, die Kugel oder der Wagen?", erklaerung: "Von außen betrachtet bleibt die Kugel zunächst in Ruhe, während der Wagen unter ihr nach vorn fährt." },
  { kontext: "Kurve", frage: "Ein Auto fährt durch eine Linkskurve. Du wirst nach rechts gegen die Tür gedrückt. Was stimmt?", richtig: "Du willst geradeaus weiterfahren. Die Tür zwingt dich auf die Kurvenbahn.", falsche: ["Eine Kraft nach außen drückt dich gegen die Tür.", "Die Luft drückt dich nach rechts.", "Das Auto zieht dich nach rechts.", "Die Fliehkraft ist eine echte Kraft auf dich.", "Die Gewichtskraft drückt dich nach rechts."], hinweis: "Welche Richtung hätte deine Bewegung ohne Kraft?", erklaerung: "Ohne Kraft würdest du geradeaus weiterfahren. Die Kraft der Tür auf dich zeigt nach links zur Kurvenmitte." },
  { kontext: "Hammer", frage: "Du schlägst den Stiel eines Hammers kräftig auf den Boden. Der Hammerkopf sitzt danach fester. Warum?", richtig: "Der Kopf will sich wegen seiner Trägheit weiterbewegen, wenn der Stiel plötzlich anhält.", falsche: ["Der Stiel zieht den Kopf an.", "Der Boden drückt den Kopf fest.", "Der Kopf wird leichter beim Aufschlagen.", "Der Kopf hat beim Aufschlagen keine Masse.", "Die Schlagkraft bleibt im Kopf gespeichert."], hinweis: "Was passiert mit dem Kopf, wenn der Stiel plötzlich stoppt?", erklaerung: "Der Stiel bremst abrupt, der Kopf behält seine Bewegung bei und rutscht weiter auf den Stiel." },
  { kontext: "Münze", frage: "Eine Münze liegt auf einer Karte auf einem Glas. Du schnippst die Karte weg, die Münze fällt ins Glas. Warum?", richtig: "Die Münze ist träge und bleibt in Ruhe, bis die Gewichtskraft sie nach unten beschleunigt.", falsche: ["Die Karte zieht die Münze ins Glas.", "Die Luft drückt die Münze ins Glas.", "Die Münze wird vom Glas angezogen.", "Die Münze hat keine Gewichtskraft, solange sie liegt.", "Die Münze wird von der Karte weggeschleudert."], hinweis: "Was hält die Münze kurz in Ruhe?", erklaerung: "Die Reibung der Karte wirkt nur kurz. Die Münze behält ihre Ruhe bei und fällt dann senkrecht nach unten." },
];
const TRAEGHEIT_2: Frage[] = [
  { kontext: "Satz Bremsen", situation: "Ein Fahrgast im Bus wird beim Bremsen nach vorn bewegt.", frage: "Welche Begründung ergänzt den Satz richtig? „Der Fahrgast bewegt sich nach vorn, …“", richtig: "weil er seinen Bewegungszustand beibehalten will und der Bus langsamer wird.", falsche: ["weil eine Kraft ihn nach vorn zieht.", "weil er im Bus keine Masse hat.", "weil die Luft ihn nach vorn schiebt.", "weil der Bus ihn anzieht.", "weil die Gewichtskraft ihn nach vorn zieht."], hinweis: "Was macht ein Körper ohne Kraft mit seiner Geschwindigkeit?", erklaerung: "Auf den Fahrgast wirkt keine nach vorn gerichtete Kraft. Er behält seine Geschwindigkeit bei, während der Bus langsamer wird." },
  { kontext: "Satz Rollen", situation: "Eine Kugel rollt auf einer sehr glatten, waagerechten Eisfläche lange weiter.", frage: "Welche Begründung ergänzt den Satz richtig? „Die Kugel rollt lange weiter, …“", richtig: "weil kaum eine bremsende Kraft auf sie wirkt und sie ihre Geschwindigkeit beibehält.", falsche: ["weil eine Kraft sie vorwärts treibt.", "weil sie auf dem Eis keine Masse hat.", "weil die Kugel Bewegungsenergie als Kraft speichert.", "weil Eis die Kugel anzieht.", "weil Bewegung eine Kraft braucht."], hinweis: "Welche Kräfte wirken waagerecht auf die Kugel?", erklaerung: "Ohne bremsende Kraft bleibt die Geschwindigkeit konstant. Eine Kraft in Bewegungsrichtung ist dafür nicht nötig." },
  { kontext: "Satz Raumsonde", situation: "Eine Raumsonde fliegt im leeren Weltraum mit abgeschaltetem Triebwerk weiter.", frage: "Welche Begründung ergänzt den Satz richtig? „Die Sonde fliegt weiter, …“", richtig: "weil im leeren Raum keine Kraft sie bremst und ihre Geschwindigkeit deshalb gleich bleibt.", falsche: ["weil das Triebwerk noch nachwirkt.", "weil die Sonde im Raum keine Trägheit hat.", "weil die Sonde ständig eine Kraft nach vorn braucht.", "weil der Weltraum sie vorwärts zieht.", "weil sie dort schwerelos und masselos ist."], hinweis: "Was ändert Geschwindigkeit: eine Kraft oder ihr Fehlen?", erklaerung: "Ohne Kraft bleibt der Bewegungszustand erhalten (1. newtonsches Axiom). Die Sonde fliegt gleichförmig geradeaus." },
  { kontext: "Satz Ruhe", situation: "Ein schweres Möbelstück steht im Zimmer und lässt sich nur schwer bewegen.", frage: "Welche Begründung ergänzt den Satz richtig? „Das Möbelstück lässt sich schwer in Bewegung setzen, …“", richtig: "weil es träge ist: Je größer die Masse, desto stärker widersteht es einer Änderung seiner Bewegung.", falsche: ["weil es mehr Gewichtskraft hat und deshalb nicht rutscht.", "weil große Körper nie beschleunigt werden können.", "weil es der Boden festhält.", "weil Ruhe ein stabiler Zustand ist, der Kraft kostet.", "weil es keine Trägheit hat."], hinweis: "Die Masse ist ein Maß für die Trägheit.", erklaerung: "Die träge Masse bestimmt, wie stark ein Körper einer Änderung seiner Geschwindigkeit widersteht." },
  { kontext: "Satz Kopf", situation: "Beim Joggen bleibst du abrupt vor einer Pfütze stehen, dein Oberkörper kippt nach vorn.", frage: "Welche Begründung ergänzt den Satz richtig? „Der Oberkörper kippt nach vorn, …“", richtig: "weil die Füße abrupt gebremst werden und der Oberkörper seine Geschwindigkeit beibehalten will.", falsche: ["weil der Oberkörper schwerer ist als die Beine.", "weil dich eine Kraft nach vorn zieht.", "weil die Luft dich nach vorn drückt.", "weil du beim Laufen eine Bewegungskraft aufgebaut hast.", "weil die Erde dich nach vorn zieht."], hinweis: "Nur die Füße werden durch den Boden gebremst.", erklaerung: "Die Füße werden vom Boden gebremst. Der Oberkörper ist träge und bewegt sich zunächst unverändert weiter." },
  { kontext: "Satz Wäsche", situation: "Eine Wäschetrommel schleudert Wasser aus nasser Wäsche heraus.", frage: "Welche Begründung ergänzt den Satz richtig? „Das Wasser verlässt die Trommel, …“", richtig: "weil es sich wegen der Trägheit geradeaus weiterbewegt, wenn die Löcher in der Trommel es nicht auf der Kreisbahn halten.", falsche: ["weil eine Kraft vom Zentrum aus es nach außen drückt.", "weil Wasser leichter ist als Wäsche.", "weil die Trommel das Wasser anzieht.", "weil das Wasser Fliehkraft hat.", "weil die Löcher das Wasser ansaugen."], hinweis: "Was würde ein Wassertropfen ohne Kraft tun?", erklaerung: "Der Tropfen behält seine Richtung bei. Die Wäsche wird von der Trommel auf die Kreisbahn gezwungen, der Tropfen nicht." },
];
const TRAEGHEIT_3: Frage[] = [
  { kontext: "Kraft nötig", frage: "Mia sagt: „Damit ein Wagen sich gleichmäßig bewegt, muss ständig eine Kraft in Bewegungsrichtung wirken.“ Was entgegnest du?", richtig: "Das stimmt nicht: Ein Körper bewegt sich ohne resultierende Kraft gleichförmig weiter. Eine Kraft braucht man nur, um die Geschwindigkeit zu ändern oder die Reibung auszugleichen.", falsche: ["Das stimmt: Ohne Kraft bleibt jeder Körper sofort stehen.", "Das stimmt nur im leeren Raum.", "Das stimmt nur für leichte Körper.", "Das stimmt nur, wenn der Wagen Räder hat.", "Das stimmt, aber die Kraft ist nach hinten gerichtet."], hinweis: "Was passiert mit einem Körper, auf den die Kräfte sich aufheben?", erklaerung: "Das 1. newtonsche Axiom: Ohne resultierende Kraft bleibt der Bewegungszustand erhalten. Auf der Straße gleicht die Antriebskraft nur die Reibung aus." },
  { kontext: "Stehen bleiben", frage: "Ben sagt: „Ein rollender Ball bleibt irgendwann stehen, weil seine Bewegungskraft aufgebraucht ist.“ Was ist richtig?", richtig: "Der Ball wird von der Reibungskraft gebremst. Eine „Bewegungskraft“ gibt es nicht.", falsche: ["Ben hat recht: Die Bewegungskraft nimmt ab.", "Der Ball wird leichter und bleibt deshalb stehen.", "Die Gewichtskraft bremst den Ball.", "Der Ball bleibt stehen, weil ein Körper am liebsten in Ruhe ist.", "Die Trägheit bremst den Ball."], hinweis: "Welche Kraft wirkt entgegen der Bewegung des Balls?", erklaerung: "Die Reibung (und der Luftwiderstand) bremsen den Ball. Ohne sie würde er mit gleichbleibender Geschwindigkeit weiterrollen." },
  { kontext: "Ruhe", frage: "Jonas sagt: „Auf ein Buch auf dem Tisch wirkt keine Kraft, weil es ruht.“ Was stimmt?", richtig: "Es wirken zwei Kräfte, Gewichtskraft und Normalkraft. Sie heben sich auf, deshalb ruht das Buch.", falsche: ["Jonas hat recht: Ruhe heißt keine Kraft.", "Es wirkt nur die Gewichtskraft, der Tisch übt keine Kraft aus.", "Es wirkt nur die Normalkraft.", "Es wirken die Gewichtskraft und eine Bewegungskraft.", "Es wirkt nur eine Reibungskraft."], hinweis: "Ruhe bedeutet nicht Kraftfreiheit, sondern Gleichgewicht der Kräfte.", erklaerung: "Das Buch ruht, weil die resultierende Kraft null ist: Die Gewichtskraft nach unten und die Normalkraft nach oben sind gleich groß." },
  { kontext: "Schwer", frage: "Eine schwere Kugel und eine leichte Kugel rollen auf einer sehr glatten Eisbahn mit gleicher Geschwindigkeit. Welche Aussage stimmt?", richtig: "Beide behalten ihre Geschwindigkeit bei, solange keine Kraft wirkt. Um die schwere Kugel zu bremsen, braucht man bei gleicher Bremszeit mehr Kraft.", falsche: ["Die schwere Kugel rollt immer weiter, die leichte bleibt sofort stehen.", "Die leichte Kugel behält ihre Geschwindigkeit nicht bei.", "Beide bleiben sofort stehen, weil es Reibung gibt.", "Die schwere Kugel wird von selbst langsamer.", "Die Trägheit hängt nicht von der Masse ab."], hinweis: "Die Masse ist ein Maß für die Trägheit.", erklaerung: "Ohne Kraft ändert sich die Geschwindigkeit nicht. Eine größere Masse ist träger und braucht für dieselbe Geschwindigkeitsänderung mehr Kraft." },
  { kontext: "Satellit", frage: "Lena sagt: „Ein Satellit muss immer weiter angetrieben werden, sonst fällt er herunter.“ Was ist richtig?", richtig: "Im Orbit wirkt nur die Gewichtskraft. Der Satellit behält seine seitliche Geschwindigkeit bei und fällt dadurch ständig an der Erde vorbei.", falsche: ["Lena hat recht: Ohne Antrieb stürzt er sofort ab.", "Im Orbit wirkt keine Kraft auf den Satelliten.", "Der Satellit wird vom Weltraum getragen.", "Die Fliehkraft hält ihn im Orbit.", "Der Satellit hat keine Masse."], hinweis: "Wie bleibt seine Bahngeschwindigkeit erhalten?", erklaerung: "Ohne Luftwiderstand bleibt die Bahngeschwindigkeit erhalten. Die Gewichtskraft biegt die Bahn zur Kreisbahn." },
];
function traegheitAlltag(level: Level, rng: Rng): Gen {
  return frage(level === 1 ? TRAEGHEIT_1 : level === 2 ? TRAEGHEIT_2 : TRAEGHEIT_3, rng);
}
export const dynTraegheitAlltag: BlockDef = block("dyn-traegheit-alltag", traegheitAlltag);

// ---------------------------------------------------------------------------

const GGW_FALSCH: GgfraFalsch = [{ gleichung: "F_res = 0", grund: "Das gilt im Gleichgewicht, hilft aber nicht beim Ausrechnen der gesuchten Kraft." }];
void GGW_FALSCH;
function gleichgewicht(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, [
      { k: "Buch", t: (m: string) => `Ein Buch mit der Masse ${m} liegt ruhig auf einem Tisch.`, m: [0.5, 0.8, 1, 1.5, 2, 2.5] },
      { k: "Laptop", t: (m: string) => `Ein Laptop mit der Masse ${m} liegt ruhig auf dem Schreibtisch.`, m: [1.2, 1.5, 2, 2.5, 3] },
      { k: "Eimer", t: (m: string) => `Ein gefüllter Eimer mit der Masse ${m} steht ruhig auf dem Boden.`, m: [4, 5, 8, 10, 12, 15, 20] },
      { k: "Schrank", t: (m: string) => `Ein Schrank mit der Masse ${m} steht ruhig im Zimmer.`, m: [30, 40, 50, 60, 80, 100, 120] },
      { k: "Lampe", t: (m: string) => `Eine Lampe mit der Masse ${m} hängt ruhig an einem Seil.`, m: [2, 3, 4, 5, 6, 8, 10] },
    ]);
    const m = pick(rng, x.m);
    const haengt = x.k === "Lampe";
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(m, "kg"))} Rechne mit dem Ortsfaktor ${zg(10, "N/kg", "g")}. Wie groß ist die ${haengt ? "Kraft des Seils auf die Lampe" : "Normalkraft, die der Untergrund auf den Körper ausübt"}?`,
      gegeben: [G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 10, "N/kg")], gesucht: [haengt ? "F_S" : "F_N", haengt ? "Seilkraft" : "Normalkraft", "N", { units: ["N", "kg", "N/kg", "J"] }],
      formel: F(haengt ? "F_S = m · g" : "F_N = m · g", "m*g", [haengt ? "F_S" : "F_N", "m", "g"], [{ gleichung: haengt ? "F_S = m : g" : "F_N = m : g", grund: "Im Gleichgewicht ist die Kraft so groß wie die Gewichtskraft, also Masse mal Ortsfaktor." }, { gleichung: haengt ? "F_S = 0" : "F_N = 0", grund: "Der Körper ruht, aber nicht, weil keine Kraft wirkt, sondern weil sich die Kräfte aufheben." }, haengt ? "F_S = g : m" : "F_N = g : m"], undefined, "Der Körper ruht. Die Kräfte nach oben und nach unten sind gleich groß."),
      antwort: haengt ? "Die Seilkraft beträgt {wert}." : "Die Normalkraft beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, [
      { k: "Radfahrer", t: (a: string, b: string) => `Ein Radfahrer fährt mit gleichbleibender Geschwindigkeit. Die Antriebskraft beträgt ${a}, der Luftwiderstand ${b}.`, n1: "Luftwiderstand", n2: "Rollreibung", a2: "die Rollreibung", fa: "Antriebskraft", f1: [20, 25, 30, 35], f2: [10, 12, 15, 20] },
      { k: "Auto", t: (a: string, b: string) => `Ein Auto fährt mit gleichbleibender Geschwindigkeit. Der Motor erzeugt die Antriebskraft ${a}, der Luftwiderstand beträgt ${b}.`, n1: "Luftwiderstand", n2: "Rollreibung", a2: "die Rollreibung", fa: "Antriebskraft", f1: [300, 400, 500, 600], f2: [150, 200, 250, 300] },
      { k: "Schlitten", t: (a: string, b: string) => `Ein Schlitten wird mit gleichbleibender Geschwindigkeit gezogen. Die Zugkraft beträgt ${a}, der Luftwiderstand ${b}.`, n1: "Luftwiderstand", n2: "Reibung am Schnee", a2: "die Reibung am Schnee", fa: "Zugkraft", f1: [30, 40, 50, 60], f2: [5, 8, 10] },
      { k: "Boot", t: (a: string, b: string) => `Ein Motorboot fährt mit gleichbleibender Geschwindigkeit. Der Motor erzeugt die Kraft ${a}, der Luftwiderstand beträgt ${b}.`, n1: "Luftwiderstand", n2: "Wasserwiderstand", a2: "der Wasserwiderstand", fa: "Antriebskraft", f1: [400, 500, 800, 1000], f2: [100, 150, 200] },
      { k: "Zug", t: (a: string, b: string) => `Ein Güterzug fährt mit gleichbleibender Geschwindigkeit. Die Lok erzeugt die Zugkraft ${a}, der Luftwiderstand beträgt ${b}.`, n1: "Luftwiderstand", n2: "Rollreibung", a2: "die Rollreibung", fa: "Zugkraft", f1: [60, 80, 100, 120], f2: [20, 30, 40], kN: true },
    ]);
    const einheit = x.kN ? "kN" : "N";
    const fa = pick(rng, x.f1), f1 = pick(rng, x.f2);
    const f2 = fa - f1;
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(fa, einheit), zg(f1, einheit))} Wie groß ist ${x.a2}?`,
      gegeben: [G("F_A", x.fa, fa, einheit), G("F_1", x.n1, f1, einheit)], gesucht: ["F_2", x.n2, einheit, { exakt: true, units: [einheit, "kg", "m/s", "J"] }],
      formel: F("F_2 = F_A − F_1", "F_A-F_1", ["F_2", "F_A", "F_1"], [{ gleichung: "F_2 = F_A + F_1", grund: "Bei konstanter Geschwindigkeit ist die Antriebskraft so groß wie alle bremsenden Kräfte zusammen. Du musst abziehen." }, { gleichung: "F_2 = F_1 − F_A", grund: "Die Antriebskraft ist die größere Kraft. Ziehe die bekannte bremsende Kraft von ihr ab." }, "F_2 = F_A · F_1"], undefined, "Konstante Geschwindigkeit heißt: Die Kräfte heben sich auf."),
      antwort: "Die gesuchte Kraft beträgt {wert}.",
    }, 2, rng);
    void f2;
  }
  // Stufe 3: Fahrzeug am Hang: Antrieb = Luftwiderstand + Reibung + Hangabtrieb
  const x = pick(rng, [{ k: "Auto am Berg", w: "Ein Auto fährt mit gleichbleibender Geschwindigkeit einen Berg hinauf." }, { k: "Radfahrer am Berg", w: "Eine Radfahrerin fährt mit gleichbleibender Geschwindigkeit eine Steigung hinauf." }, { k: "Lkw am Berg", w: "Ein Lkw fährt mit gleichbleibender Geschwindigkeit eine Steigung hinauf." }]);
  const skala = x.k === "Auto am Berg" ? { luft: [300, 400, 500], rolle: [150, 200, 250], hang: [1000, 1500, 2000] } : x.k === "Radfahrer am Berg" ? { luft: [10, 15, 20], rolle: [5, 8, 10], hang: [30, 40, 50, 60] } : { luft: [800, 1000, 1200], rolle: [600, 800, 1000], hang: [5000, 8000, 10000] };
  const luft = pick(rng, skala.luft), rolle = pick(rng, skala.rolle), hang = pick(rng, skala.hang);
  return rechne({
    kontext: x.k, aufgabe: `${x.w} Der Luftwiderstand beträgt ${zg(luft, "N")}, die Rollreibung ${zg(rolle, "N")} und die Hangabtriebskraft ${zg(hang, "N")}. Wie groß muss die Antriebskraft sein?`,
    gegeben: [G("F_L", "Luftwiderstand", luft, "N"), G("F_R", "Rollreibung", rolle, "N"), G("F_H", "Hangabtriebskraft", hang, "N")], gesucht: ["F_A", "Antriebskraft", "N", { units: ["N", "kg", "m/s", "J"] }],
    formel: F("F_A = F_L + F_R + F_H", "F_L+F_R+F_H", ["F_A", "F_L", "F_R", "F_H"], [{ gleichung: "F_A = F_L + F_R", grund: "Am Hang kommt die Hangabtriebskraft dazu, die das Fahrzeug nach unten zieht." }, { gleichung: "F_A = F_L + F_R − F_H", grund: "Die Hangabtriebskraft zeigt bergab, ebenso wie Luftwiderstand und Reibung. Sie muss mitüberwunden werden." }, "F_A = F_L · F_R · F_H"], undefined, "Die Antriebskraft hält allen Kräften das Gleichgewicht, die entgegen der Bewegung wirken."),
    antwort: "Die Antriebskraft beträgt {wert}.",
  }, 3, rng);
}
export const dynGleichgewicht: BlockDef = block("dyn-gleichgewicht", gleichgewicht);

// ===========================================================================
// 2.3 Zusammenhang von Kraft, Masse und Beschleunigung

const FMA_1: Zusammenhang[] = [
  { kontext: "F verdoppeln", ursache: (k) => `Ein Wagen wird von einer Kraft beschleunigt. Die Kraft wird ${k}. Die Masse bleibt gleich.`, wirkung: "Was passiert mit der Beschleunigung?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Die Beschleunigung ist proportional zur Kraft.", erklaerung: (k, f) => `Aus $a = \\frac{F}{m}$ folgt: Der Faktor ${k} bei $F$ gilt auch für $a$ (Faktor ${f}).` },
  { kontext: "m verdoppeln", ursache: (k) => `Ein Wagen wird von einer gleichbleibenden Kraft beschleunigt. Seine Masse wird ${k}.`, wirkung: "Was passiert mit der Beschleunigung?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Die Beschleunigung ist umgekehrt proportional zur Masse.", erklaerung: () => "Aus $a = \\frac{F}{m}$ folgt: Bei gleicher Kraft ist $a$ umgekehrt proportional zu $m$." },
  { kontext: "F Auto", ursache: (k) => `Die Antriebskraft eines Autos wird ${k}. Die Masse des Autos ändert sich nicht.`, wirkung: "Was passiert mit der Beschleunigung?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Die Beschleunigung ist proportional zur Kraft.", erklaerung: () => "$a = \\frac{F}{m}$: Bei gleicher Masse wächst $a$ im gleichen Verhältnis wie $F$." },
  { kontext: "m Wagen", ursache: (k) => `Ein Wagen wird zusätzlich beladen, seine Masse wird ${k}. Die Zugkraft bleibt gleich.`, wirkung: "Was passiert mit seiner Beschleunigung?", p: -1, ks: [2, 3, 4], hinweis: "Mehr Masse bedeutet mehr Trägheit.", erklaerung: () => "$a = \\frac{F}{m}$: Die Beschleunigung ändert sich umgekehrt zur Masse." },
  { kontext: "m Rakete", ursache: (k) => `Bei einer Rakete wird die Masse ${k}, während der Schub gleich bleibt.`, wirkung: "Was passiert mit der Beschleunigung?", p: -1, ks: [2, 3, 0.5], hinweis: "Die Beschleunigung ist umgekehrt proportional zur Masse.", erklaerung: () => "$a = \\frac{F}{m}$: Bei konstanter Kraft sinkt $a$, wenn $m$ wächst." },
];
const FMA_2: Zusammenhang[] = [
  { kontext: "F2 m2", ursache: () => "Die Kraft auf einen Wagen wird verdoppelt und gleichzeitig wird seine Masse verdoppelt.", wirkung: "Was passiert mit der Beschleunigung?", f: () => 1, ks: [2], hinweis: "Beide Änderungen wirken in der Formel a = F : m gegeneinander.", erklaerung: () => "Der Faktor 2 steht im Zähler (bei $F$) und im Nenner (bei $m$). Er kürzt sich: $a$ bleibt gleich." },
  { kontext: "F4 m2", ursache: () => "Die Kraft auf einen Wagen wird vervierfacht und seine Masse verdoppelt.", wirkung: "Was passiert mit der Beschleunigung?", f: () => 2, ks: [2], hinweis: "Rechne den Faktor für F durch den Faktor für m.", erklaerung: () => "Der Faktor ist $\\frac{4}{2} = 2$: Die Beschleunigung verdoppelt sich." },
  { kontext: "F2 m4", ursache: () => "Die Kraft auf einen Wagen wird verdoppelt und seine Masse vervierfacht.", wirkung: "Was passiert mit der Beschleunigung?", f: () => 0.5, ks: [2], hinweis: "Rechne den Faktor für F durch den Faktor für m.", erklaerung: () => "Der Faktor ist $\\frac{2}{4} = \\frac{1}{2}$: Die Beschleunigung halbiert sich." },
  { kontext: "F3 m3", ursache: () => "Die Kraft auf ein Auto wird verdreifacht und seine Masse (Beladung) verdreifacht.", wirkung: "Was passiert mit der Beschleunigung?", f: () => 1, ks: [2], hinweis: "Die beiden Faktoren sind gleich.", erklaerung: () => "Der Faktor 3 kürzt sich: $a = \\frac{3F}{3m} = \\frac{F}{m}$." },
  { kontext: "F4 m4", ursache: () => "Die Kraft auf eine Kugel wird vervierfacht und ihre Masse ebenfalls.", wirkung: "Was passiert mit der Beschleunigung?", f: () => 1, ks: [2], hinweis: "Die beiden Faktoren sind gleich.", erklaerung: () => "Der Faktor 4 kürzt sich: $a$ bleibt gleich." },
  { kontext: "F3 m2", ursache: () => "Die Kraft auf einen Wagen wird verdreifacht und seine Masse verdoppelt.", wirkung: "Was passiert mit der Beschleunigung?", f: () => 1.5, ks: [2], hinweis: "Rechne den Faktor für F durch den Faktor für m.", erklaerung: () => "Der Faktor ist $\\frac{3}{2} = 1{,}5$: Die Beschleunigung wird anderthalbmal so groß." },
  { kontext: "F2 m1", ursache: () => "Eine Kraft wird verdoppelt, die Masse bleibt gleich.", wirkung: "Wie ändert sich die Beschleunigung?", f: () => 2, ks: [2], hinweis: "Bei gleicher Masse ist die Beschleunigung proportional zur Kraft.", erklaerung: () => "$a$ verdoppelt sich." },
  { kontext: "F1 m2", ursache: () => "Die Masse wird verdoppelt, die Kraft bleibt gleich.", wirkung: "Wie ändert sich die Beschleunigung?", f: () => 0.5, ks: [2], hinweis: "Bei gleicher Kraft ist die Beschleunigung umgekehrt proportional zur Masse.", erklaerung: () => "$a$ halbiert sich." },
];
function fmaZusammenhang(level: Level, rng: Rng): Gen {
  if (level === 1) return faktorFrage(FMA_1, rng);
  if (level === 2) return faktorFrage(FMA_2, rng);
  // Stufe 3: Messtabelle auswerten
  const konstantF = rng() < 0.5;
  const x = pick(rng, [{ k: "Wagen", w: "Ein Wagen auf der Luftkissenbahn" }, { k: "Gleiter", w: "Ein Gleiter" }, { k: "Experimentierwagen", w: "Ein Experimentierwagen" }, { k: "Schlitten", w: "Ein Schlitten auf Eis" }, { k: "Wägelchen", w: "Ein Wägelchen auf einer ebenen Bahn" }]);
  const F0 = pick(rng, [1, 2, 3, 4, 5, 6]);
  const m0 = pick(rng, [0.5, 1, 2, 4, 5, 0.25]);
  const ms = pick(rng, [[0.5, 1, 2, 4], [1, 2, 4, 8], [0.25, 0.5, 1, 2], [2, 4, 5, 10]]);
  const Fs = pick(rng, [[1, 2, 3, 4], [2, 4, 6, 8], [5, 10, 15, 20], [0.5, 1, 1.5, 2]]);
  if (konstantF) {
    const a = ms.map((m) => rund(F0 / m, 4));
    return {
      intro: text(`${x.w} wird mit der festen Kraft ${zg(F0, "N")} beschleunigt. Du änderst die Masse und misst jeweils die Beschleunigung.`),
      steps: [
        schritt("Trage die Beschleunigungen ein.", [tabelle(["Masse $m$ in $\\mathsf{kg}$", "Beschleunigung $a$ in $\\mathsf{\\frac{m}{s^{2}}}$"], ms.map((m, i) => [[dez(m)], [{ gap: "number", answer: a[i]!, decimal: !Number.isInteger(a[i]!), width: 6 }]]), true)], "Rechne $a = \\frac{F}{m}$ für jede Masse.", ms.map((m, i) => `$m = ${dez(m)}\\,\\mathsf{kg}$: $a = ${dez(a[i]!)}\\,\\mathsf{\\frac{m}{s^{2}}}$`).join("\n")),
        schritt("Welcher Zusammenhang gilt?", [wahl(rng, "Die Beschleunigung ist umgekehrt proportional zur Masse: Doppelte Masse bedeutet halbe Beschleunigung.", [
          { text: "Die Beschleunigung ist proportional zur Masse: Doppelte Masse bedeutet doppelte Beschleunigung.", grund: "In der Tabelle wird $a$ kleiner, wenn $m$ wächst. Das ist das Gegenteil von proportional." },
          "Die Beschleunigung hängt nicht von der Masse ab.", "Die Beschleunigung wächst mit dem Quadrat der Masse.", "Die Beschleunigung nimmt gleichmäßig um denselben Wert ab, wenn die Masse um denselben Wert wächst.",
        ])], "Vergleiche $a$ bei $m = 1\\,\\mathsf{kg}$ und bei $m = 2\\,\\mathsf{kg}$.", "Das Produkt $m \\cdot a$ ist immer gleich der Kraft. Das ist typisch für eine umgekehrte Proportionalität."),
      ],
      context: x.k,
    };
  }
  const a = Fs.map((f) => rund(f / m0, 4));
  return {
    intro: text(`${x.w} hat die Masse ${zg(m0, "kg")}. Du änderst die Kraft und misst jeweils die Beschleunigung.`),
    steps: [
      schritt("Trage die Beschleunigungen ein.", [tabelle(["Kraft $F$ in $\\mathsf{N}$", "Beschleunigung $a$ in $\\mathsf{\\frac{m}{s^{2}}}$"], Fs.map((f, i) => [[String(f)], [{ gap: "number", answer: a[i]!, decimal: !Number.isInteger(a[i]!), width: 6 }]]), true)], "Rechne $a = \\frac{F}{m}$ für jede Kraft.", Fs.map((f, i) => `$F = ${f}\\,\\mathsf{N}$: $a = ${dez(a[i]!)}\\,\\mathsf{\\frac{m}{s^{2}}}$`).join("\n")),
      schritt("Welcher Zusammenhang gilt?", [wahl(rng, "Die Beschleunigung ist proportional zur Kraft: Doppelte Kraft bedeutet doppelte Beschleunigung.", [
        { text: "Die Beschleunigung ist umgekehrt proportional zur Kraft: Doppelte Kraft bedeutet halbe Beschleunigung.", grund: "In der Tabelle wird $a$ größer, wenn $F$ wächst." },
        "Die Beschleunigung hängt nicht von der Kraft ab.", "Die Beschleunigung wächst mit dem Quadrat der Kraft.", "Die Beschleunigung nimmt gleichmäßig um denselben Wert zu, wenn die Kraft verdoppelt wird.",
      ])], "Vergleiche $a$ bei $F = 1\\,\\mathsf{N}$ und bei $F = 2\\,\\mathsf{N}$.", "Der Quotient $\\frac{a}{F}$ ist immer derselbe: $a$ ist proportional zu $F$."),
    ],
    context: x.k,
  };
}
export const dynFMaZusammenhang: BlockDef = block("dyn-f-m-a-zusammenhang", fmaZusammenhang);

// ---------------------------------------------------------------------------

const GRUND_FALSCH = (links: string): GgfraFalsch => [{ gleichung: `${links} = m : a`, grund: "Kraft ist Masse mal Beschleunigung, nicht geteilt." }, { gleichung: `${links} = a : m`, grund: "Die Beschleunigung ist Kraft durch Masse. Für die Kraft musst du malnehmen." }, `${links} = m + a`];
function grundgleichung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, [
      { k: "Wagen", w: "Ein Wagen mit der Masse", m: [2, 5, 10, 20], a: [1, 2, 3, 5], t: "wird beschleunigt" },
      { k: "Schlitten", w: "Ein Schlitten mit der Masse", m: [10, 20, 40, 50], a: [0.5, 1, 2], t: "wird angeschoben" },
      { k: "Einkaufswagen", w: "Ein Einkaufswagen mit der Masse", m: [20, 30, 40], a: [0.5, 1, 1.5, 2], t: "wird angeschoben" },
      { k: "Lastwagen", w: "Ein Lastwagen mit der Masse", m: [5000, 8000, 10000], a: [0.5, 1, 1.5, 2], t: "fährt an" },
    ]);
    const m = pick(rng, x.m), a = pick(rng, x.a);
    const f = rund(m * a, 6);
    if (rng() < 0.5) {
      return rechne({
        kontext: x.k, aufgabe: `${x.w} ${zg(m, "kg")} ${x.t} mit der Beschleunigung ${zg(a, "m/s²")}. Welche Kraft ist dafür nötig?`,
        gegeben: [G("m", "Masse", m, "kg"), G("a", "Beschleunigung", a, "m/s²")], gesucht: ["F", "Kraft", "N", { units: ["N", "kg", "m/s²", "J"] }],
        formel: F("F = m · a", "m*a", ["F", "m", "a"], GRUND_FALSCH("F")), antwort: "Die nötige Kraft beträgt {wert}.",
      }, 1, rng);
    }
    return rechne({
      kontext: x.k, aufgabe: `${x.w} ${zg(m, "kg")} ${x.t}. Dazu wirkt die Kraft ${zg(f, "N")}. Wie groß ist die Beschleunigung?`,
      gegeben: [G("F", "Kraft", f, "N"), G("m", "Masse", m, "kg")], gesucht: ["a", "Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "N", "kg"] }],
      formel: F("a = F : m", "F/m", ["a", "F", "m"], [{ gleichung: "a = F · m", grund: "Die Beschleunigung ist Kraft durch Masse. Eine größere Masse bedeutet kleinere Beschleunigung." }, { gleichung: "a = m : F", grund: "Zähler und Nenner sind vertauscht." }, "a = F − m"], undefined, "Mehr Masse macht träger."),
      antwort: "Die Beschleunigung beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const art = rng() < 0.5;
    const x = pick(rng, [
      { k: "Auto", w: "Ein Auto", f: [2, 3, 4, 5], a: [2, 2.5, 4, 5], fe: "kN" }, { k: "Zug", w: "Eine Lokomotive", f: [20, 40, 50, 100], a: [0.5, 1, 2], fe: "kN" },
      { k: "Rakete", w: "Eine Rakete", f: [100, 200, 500], a: [5, 10, 20], fe: "kN" }, { k: "Kleinwagen", w: "Ein Kleinwagen", f: [1, 1.5, 2, 3], a: [1, 2, 2.5, 3], fe: "kN" },
    ]);
    if (art) {
      const f = pick(rng, x.f), a = pick(rng, x.a);
      return rechne({
        kontext: x.k, aufgabe: `${x.w} wird mit der Kraft ${zg(f, x.fe)} beschleunigt und erreicht die Beschleunigung ${zg(a, "m/s²")}. Welche Masse hat es?`.replace("Welche Masse hat es?", x.w.startsWith("Eine") ? "Welche Masse hat sie?" : "Welche Masse hat es?"),
        gegeben: [G("F", "Kraft", f, x.fe), G("a", "Beschleunigung", a, "m/s²")], gesucht: ["m", "Masse", "kg", { exakt: true, units: ["kg", "g", "N", "m/s²"] }],
        formel: F("F = m · a", "m*a", ["F", "m", "a"], GRUND_FALSCH("F"), "F/a", "Gesucht ist die Masse. Stelle die Formel um."), antwort: "Die Masse beträgt {wert}.",
      }, 2, rng);
    }
    const y = pick(rng, [
      { k: "Tischtennisball", w: "Ein Tischtennisball", m: [3, 5, 10], f: [0.2, 0.5, 1] }, { k: "Murmel", w: "Eine Murmel", m: [5, 10, 20], f: [0.1, 0.2, 0.5] },
      { k: "Tennisball", w: "Ein Tennisball", m: [50, 60, 100], f: [20, 30, 50] }, { k: "Fußball", w: "Ein Fußball", m: [400, 450, 500], f: [100, 150, 200] },
    ]);
    const m = pick(rng, y.m), f = pick(rng, y.f);
    return rechne({
      kontext: y.k, aufgabe: `${y.w} der Masse ${zg(m, "g")} wird mit der Kraft ${zg(f, "N")} beschleunigt. Wie groß ist die Beschleunigung?`,
      gegeben: [G("F", "Kraft", f, "N"), G("m", "Masse", m, "g")], gesucht: ["a", "Beschleunigung", "m/s²", { exakt: true, units: ["m/s²", "m/s", "N", "kg"] }],
      formel: F("F = m · a", "m*a", ["F", "m", "a"], GRUND_FALSCH("F"), "F/m", "Gesucht ist die Beschleunigung. Stelle die Formel um."), antwort: "Die Beschleunigung beträgt {wert}.",
    }, 2, rng);
  }
  const bremsen = rng() < 0.4;
  const m = pick(rng, [800, 1000, 1200, 1500, 2000]);
  const v0 = bremsen ? pick(rng, [54, 72, 90, 108]) : pick(rng, [0, 0, 18, 36]);
  const dv = pick(rng, [18, 36, 54, 72]);
  const v1 = bremsen ? Math.max(0, v0 - dv) : v0 + dv;
  const t = pick(rng, [4, 5, 8, 10]);
  const x = pick(rng, bremsen ? [{ k: "Bremsen", w: "Ein Auto bremst" }, { k: "Notbremsung", w: "Ein Kleinbus bremst vor einer roten Ampel" }] : [{ k: "Anfahren", w: "Ein Auto beschleunigt" }, { k: "Überholen", w: "Ein Auto beschleunigt zum Überholen" }]);
  return rechne({
    kontext: x.k, aufgabe: `${x.w} mit der Masse ${zg(m, "kg")} von ${zg(v0, "km/h")} auf ${zg(v1, "km/h")} in ${zg(t, "s")}. Welche Kraft wirkt dabei im Mittel auf das Fahrzeug? Beachte das Vorzeichen.`,
    gegeben: [G("m", "Masse", m, "kg"), G("v₀", "Anfangsgeschwindigkeit", v0, "km/h"), G("v", "Endgeschwindigkeit", v1, "km/h"), G("t", "Zeit", t, "s")], gesucht: ["F", "Kraft", "N", { exakt: true, units: ["N", "kg", "m/s²", "J"] }],
    formel: F("F = m · (v − v₀) : t", "m*(v-v₀)/t", ["F", "m", "v", "v₀", "t"], [{ gleichung: "F = m · v : t", grund: "Das Fahrzeug hat schon eine Anfangsgeschwindigkeit. Entscheidend ist die Änderung der Geschwindigkeit." }, { gleichung: "F = (v − v₀) : (m · t)", grund: "Die Masse steht im Zähler: $F = m \\cdot a$ mit $a = \\frac{v - v_0}{t}$." }, "F = m · (v₀ − v) : t"], undefined, "Berechne zuerst die Beschleunigung als Geschwindigkeitsänderung durch Zeit, dann $F = m \\cdot a$."),
    antwort: bremsen ? "Die Kraft beträgt {wert}. Das Minuszeichen zeigt: Sie wirkt gegen die Fahrtrichtung." : "Die Kraft beträgt {wert}.",
  }, 3, rng);
}
export const dynGrundgleichung: BlockDef = block("dyn-grundgleichung", grundgleichung, { 3: "wtr" });

// ---------------------------------------------------------------------------

const EINHEIT_PAARE = [
  { ausdruck: "kg·m/s²", ergebnis: "N", falsche: ["J", "W", "Pa", "N·s", "kg·m/s"], frage: "Welche Einheit ergibt sich für Masse mal Beschleunigung ($\\mathsf{kg}\\cdot\\mathsf{\\frac{m}{s^{2}}}$)?" },
  { ausdruck: "N·m", ergebnis: "J", falsche: ["N", "W", "Pa", "N/m", "kg·m/s²"], frage: "Welche Einheit hat das Produkt $\\mathsf{N}\\cdot\\mathsf{m}$?" },
  { ausdruck: "N/m²", ergebnis: "Pa", falsche: ["N", "J", "W", "N/m", "kg·m/s²"], frage: "Welche Einheit hat der Quotient $\\mathsf{\\frac{N}{m^{2}}}$?" },
  { ausdruck: "J/s", ergebnis: "W", falsche: ["J", "N", "Pa", "N·s", "J·s"], frage: "Welche Einheit hat der Quotient $\\mathsf{\\frac{J}{s}}$?" },
  { ausdruck: "N·s", ergebnis: "kg·m/s", falsche: ["N", "J", "kg·m/s²", "W", "kg/s"], frage: "Welche Einheit ist gleich $\\mathsf{N}\\cdot\\mathsf{s}$?" },
  { ausdruck: "N/kg", ergebnis: "m/s²", falsche: ["m/s", "N·kg", "kg·m/s²", "m²/s²", "J/kg"], frage: "Welche Einheit ist gleich $\\mathsf{\\frac{N}{kg}}$?" },
  { ausdruck: "J/N", ergebnis: "m", falsche: ["N·m", "m/s", "s", "kg", "W"], frage: "Welche Einheit ist gleich $\\mathsf{\\frac{J}{N}}$?" },
  { ausdruck: "W·s", ergebnis: "J", falsche: ["N", "W", "Pa", "N·s", "J/s"], frage: "Welche Einheit hat das Produkt $\\mathsf{W}\\cdot\\mathsf{s}$?" },
];
const FORMEL_SAETZE = [
  { gesucht: "N", name: "eine Kraft", kandidaten: [{ gleichung: "F = m · a", einheit: "kg·m/s²" }, { gleichung: "F = m · v", einheit: "kg·m/s" }, { gleichung: "F = m : a", einheit: "kg·s²/m" }, { gleichung: "F = m · a · t", einheit: "kg·m/s" }, { gleichung: "F = m · a²", einheit: "kg·m²/s⁴" }, { gleichung: "F = m : t", einheit: "kg/s" }, { gleichung: "F = m · v²", einheit: "kg·m²/s²" }, { gleichung: "F = m · s", einheit: "kg·m" }] },
  { gesucht: "J", name: "eine Energie", kandidaten: [{ gleichung: "E = ½ · m · v²", einheit: "kg·m²/s²" }, { gleichung: "E = m · v", einheit: "kg·m/s" }, { gleichung: "E = F · t", einheit: "N·s" }, { gleichung: "E = m · a", einheit: "kg·m/s²" }, { gleichung: "E = m : v²", einheit: "kg·s²/m²" }, { gleichung: "E = F : s", einheit: "N/m" }, { gleichung: "E = m · t", einheit: "kg·s" }, { gleichung: "E = m · v³", einheit: "kg·m³/s³" }] },
  { gesucht: "W", name: "eine Leistung", kandidaten: [{ gleichung: "P = F · v", einheit: "N·m/s" }, { gleichung: "P = F · s", einheit: "N·m" }, { gleichung: "P = F : v", einheit: "N·s/m" }, { gleichung: "P = E · t", einheit: "J·s" }, { gleichung: "P = F · t", einheit: "N·s" }, { gleichung: "P = F : t", einheit: "N/s" }, { gleichung: "P = m · v", einheit: "kg·m/s" }, { gleichung: "P = m · a", einheit: "kg·m/s²" }] },
  { gesucht: "Pa", name: "einen Druck", kandidaten: [{ gleichung: "p = F : A", einheit: "N/m²" }, { gleichung: "p = F · A", einheit: "N·m²" }, { gleichung: "p = F · s", einheit: "N·m" }, { gleichung: "p = m : V", einheit: "kg/m³" }, { gleichung: "p = F : s", einheit: "N/m" }, { gleichung: "p = F : V", einheit: "N/m³" }, { gleichung: "p = A : F", einheit: "m²/N" }, { gleichung: "p = F · v", einheit: "N·m/s" }] },
  { gesucht: "m/s²", name: "eine Beschleunigung", kandidaten: [{ gleichung: "a = v : t", einheit: "m/s²" }, { gleichung: "a = v · t", einheit: "m" }, { gleichung: "a = s : t", einheit: "m/s" }, { gleichung: "a = F · m", einheit: "N·kg" }, { gleichung: "a = v : s", einheit: "1/s" }, { gleichung: "a = s · t", einheit: "m·s" }, { gleichung: "a = v · v", einheit: "m²/s²" }] },
];
const BASIS_PAARE = [
  { ausdruck: "N/m", ergebnis: "kg/s²", falsche: ["kg·m/s²", "kg·m/s", "kg/m", "kg·s²", "m/s²"], frage: "Die Federkonstante hat die Einheit $\\mathsf{\\frac{N}{m}}$. Welche Einheit ist das in Basiseinheiten?" },
  { ausdruck: "N", ergebnis: "kg·m/s²", falsche: ["kg·m/s", "kg·m²/s²", "kg/s²", "kg·s²/m", "m/s²"], frage: "Wie lautet die Einheit der Kraft ($\\mathsf{N}$) in Basiseinheiten?" },
  { ausdruck: "J", ergebnis: "kg·m²/s²", falsche: ["kg·m/s²", "kg·m/s", "kg·m²/s", "kg/s²", "N·s"], frage: "Wie lautet die Einheit der Energie ($\\mathsf{J}$) in Basiseinheiten?" },
  { ausdruck: "W", ergebnis: "kg·m²/s³", falsche: ["kg·m²/s²", "kg·m/s³", "kg·m/s²", "kg/s³", "J·s"], frage: "Wie lautet die Einheit der Leistung ($\\mathsf{W}$) in Basiseinheiten?" },
  { ausdruck: "Pa", ergebnis: "kg/(m·s²)", falsche: ["kg·m/s²", "kg/m²", "kg·m/s", "kg/(m²·s²)", "N/m"], frage: "Wie lautet die Einheit des Drucks ($\\mathsf{Pa}$) in Basiseinheiten?" },
  { ausdruck: "N/kg", ergebnis: "m/s²", falsche: ["kg·m/s²", "m/s", "m²/s²", "kg/s²", "s²/m"], frage: "Der Ortsfaktor hat die Einheit $\\mathsf{\\frac{N}{kg}}$. Welche Einheit ist das in Basiseinheiten?" },
];
function krafteinheit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const p = pick(rng, EINHEIT_PAARE);
    const a = einheitenCheck({ art: "einheit", frage: p.frage, ausdruck: p.ausdruck, ergebnis: p.ergebnis, falsche: sample(rng, p.falsche, 3) }, rng);
    return aus(a, "Einheit " + p.ergebnis);
  }
  if (level === 2) {
    const s = pick(rng, FORMEL_SAETZE);
    const richtig = s.kandidaten[0]!;
    const falsche = sample(rng, s.kandidaten.slice(1), 3);
    const a = einheitenCheck({ art: "formel", frage: `Welche Formel kann für ${s.name} stimmen? Prüfe die Einheiten.`, gesucht: s.gesucht, kandidaten: [richtig, ...falsche] }, rng);
    return aus(a, "Dimensionsprobe " + s.gesucht);
  }
  const p = pick(rng, BASIS_PAARE);
  const a = einheitenCheck({ art: "einheit", frage: p.frage, ausdruck: p.ausdruck, ergebnis: p.ergebnis, falsche: sample(rng, p.falsche, 3) }, rng);
  return aus(a, "Basiseinheiten " + p.ausdruck);
}
export const dynKrafteinheit: BlockDef = block("dyn-krafteinheit", krafteinheit);

// ---------------------------------------------------------------------------

function resultierendeA(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, [
      { k: "Auto", t: (m: string, fa: string, fr: string) => `Ein Auto der Masse ${m} wird mit der Antriebskraft ${fa} beschleunigt. Dabei wirken Reibung und Luftwiderstand zusammen mit ${fr} dagegen.`, m: [800, 1000, 1200, 1500], fa: [2000, 3000, 4000, 5000], fr: [400, 500, 600, 800] },
      { k: "Schlitten", t: (m: string, fa: string, fr: string) => `Ein Schlitten der Masse ${m} wird mit der Zugkraft ${fa} gezogen. Die Reibung beträgt ${fr}.`, m: [20, 30, 40, 50], fa: [60, 80, 100, 120], fr: [10, 20, 30] },
      { k: "Wagen", t: (m: string, fa: string, fr: string) => `Ein Wagen der Masse ${m} wird mit der Kraft ${fa} geschoben. Die Reibung beträgt ${fr}.`, m: [10, 20, 25, 50], fa: [30, 40, 50, 60], fr: [5, 10, 15] },
      { k: "Boot", t: (m: string, fa: string, fr: string) => `Ein Boot der Masse ${m} wird vom Motor mit ${fa} angetrieben. Der Wasserwiderstand beträgt ${fr}.`, m: [300, 400, 500, 800], fa: [1000, 1500, 2000], fr: [200, 300, 400] },
    ]);
    const m = pick(rng, x.m), fa = pick(rng, x.fa), fr = pick(rng, x.fr);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(m, "kg"), zg(fa, "N"), zg(fr, "N"))} Wie groß ist die Beschleunigung?`,
      gegeben: [G("F_A", "Antriebskraft", fa, "N"), G("F_R", "Reibungskraft", fr, "N"), G("m", "Masse", m, "kg")], gesucht: ["a", "Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "N", "kg"] }],
      formel: F("a = (F_A − F_R) : m", "(F_A-F_R)/m", ["a", "F_A", "F_R", "m"], [{ gleichung: "a = F_A : m", grund: "Die Reibung wirkt entgegen. Beschleunigend ist nur die resultierende Kraft $F_A - F_R$." }, { gleichung: "a = (F_A + F_R) : m", grund: "Die Reibungskraft zeigt der Antriebskraft entgegen. Du musst sie abziehen." }, "a = (F_A − F_R) · m"], undefined, "Nur die resultierende Kraft beschleunigt den Körper."),
      antwort: "Die Beschleunigung beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, [
      { k: "Auto", t: (m: string, fa: string, a: string) => `Ein Auto der Masse ${m} beschleunigt mit ${a}. Der Motor liefert die Antriebskraft ${fa}.`, m: [800, 1000, 1200, 1500], a: [1, 1.5, 2, 2.5], fa: ["N"] },
      { k: "Radfahrer", t: (m: string, fa: string, a: string) => `Ein Radfahrer (zusammen mit dem Fahrrad ${m}) beschleunigt mit ${a}. Er tritt mit der Antriebskraft ${fa}.`, m: [70, 80, 90, 100], a: [0.5, 1, 1.5], fa: ["N"] },
      { k: "Lastwagen", t: (m: string, fa: string, a: string) => `Ein Lastwagen der Masse ${m} beschleunigt mit ${a}. Der Antrieb erzeugt ${fa}.`, m: [5000, 8000, 10000], a: [0.5, 0.8, 1], fa: ["N"] },
    ]);
    const m = pick(rng, x.m), a = pick(rng, x.a);
    const fr = pick(rng, x.k === "Radfahrer" ? [10, 15, 20, 25] : x.k === "Auto" ? [300, 400, 500, 600] : [1000, 1500, 2000]);
    const fa = rund(m * a + fr, 6);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(m, "kg"), zg(fa, "N"), zg(a, "m/s²"))} Wie groß ist die Summe aller Reibungskräfte?`,
      gegeben: [G("F_A", "Antriebskraft", fa, "N"), G("m", "Masse", m, "kg"), G("a", "Beschleunigung", a, "m/s²")], gesucht: ["F_R", "Reibungskraft", "N", { units: ["N", "kg", "m/s²", "J"] }],
      formel: F("a = (F_A − F_R) : m", "(F_A-F_R)/m", ["a", "F_A", "F_R", "m"], [{ gleichung: "a = F_A : m", grund: "Die Reibung wirkt entgegen. Beschleunigend ist nur die resultierende Kraft." }, { gleichung: "a = (F_A + F_R) : m", grund: "Die Reibungskraft zeigt der Antriebskraft entgegen." }, "a = (F_R − F_A) : m"], "F_A-m*a", "Gesucht ist die Reibungskraft. Stelle die Formel um: Erst mit $m$ malnehmen, dann $F_A$ abziehen."),
      antwort: "Die Reibungskraft beträgt {wert}.",
    }, 2, rng);
  }
  const aufwaerts = rng() < 0.6;
  const x = pick(rng, [{ k: "Aufzug", w: "Ein Aufzug" }, { k: "Kran", w: "Ein Kran" }, { k: "Seilbahn", w: "Eine Materialseilbahn" }, { k: "Bauaufzug", w: "Ein Bauaufzug" }]);
  const m = pick(rng, [200, 300, 400, 500, 800, 1000]);
  const a = pick(rng, [0.5, 1, 1.5, 2]);
  return rechne({
    kontext: x.k, aufgabe: `${x.w} mit der Masse ${zg(m, "kg")} (samt Last) wird am Seil ${aufwaerts ? "nach oben angefahren" : "nach oben gefahren und bremst kurz vor dem Ziel ab"}. Die Beschleunigung beträgt ${aufwaerts ? zg(a, "m/s²") + " nach oben" : zg(a, "m/s²") + " nach unten"}. Rechne mit ${zg(9.81, "m/s²", "g")}. Wie groß ist die Seilkraft?`,
    gegeben: [G("m", "Masse", m, "kg"), G("g", "Fallbeschleunigung", 9.81, "m/s²"), G("a", "Betrag der Beschleunigung", a, "m/s²")], gesucht: ["F_S", "Seilkraft", "N", { units: ["N", "kg", "m/s²", "J"] }],
    formel: aufwaerts
      ? F("F_S = m · (g + a)", "m*(g+a)", ["F_S", "m", "g", "a"], [{ gleichung: "F_S = m · a", grund: "Das Seil muss auch die Gewichtskraft tragen, nicht nur die Beschleunigung liefern." }, { gleichung: "F_S = m · (g − a)", grund: "Beim Anfahren nach oben muss das Seil mehr als die Gewichtskraft aufbringen. Du musst $a$ zu $g$ addieren." }, "F_S = m · g · a"], undefined, "Das Seil trägt die Gewichtskraft und liefert zusätzlich die Kraft für die Beschleunigung.")
      : F("F_S = m · (g − a)", "m*(g-a)", ["F_S", "m", "g", "a"], [{ gleichung: "F_S = m · (g + a)", grund: "Beim Abbremsen nach oben zeigt die Beschleunigung nach unten. Das Seil muss dann weniger als die Gewichtskraft tragen." }, { gleichung: "F_S = m · a", grund: "Das Seil muss auch die Gewichtskraft tragen." }, "F_S = m · g · a"], undefined, "Die Beschleunigung zeigt nach unten, deshalb muss das Seil weniger als die Gewichtskraft tragen."),
    antwort: "Die Seilkraft beträgt {wert}.",
  }, 3, rng);
}
export const dynResultierendeA: BlockDef = block("dyn-resultierende-a", resultierendeA, { 3: "wtr" });

// ---------------------------------------------------------------------------

function faDiagramm(level: Level, rng: Rng): Gen {
  const x = pick(rng, [{ k: "Luftkissenbahn", w: "Ein Gleiter auf der Luftkissenbahn" }, { k: "Wagen", w: "Ein Experimentierwagen" }, { k: "Schlitten", w: "Ein Schlitten auf einer ebenen Fläche" }, { k: "Einkaufswagen", w: "Ein Einkaufswagen" }]);
  if (level === 1) {
    const m = pick(rng, [0.2, 0.5, 1, 2, 4, 5]);
    const a = pick(rng, [1, 2, 2.5, 4, 5]);
    const f = rund(m * a, 6);
    return rechne({
      kontext: x.k, aufgabe: `${x.w} wird beschleunigt. Im F-a-Diagramm liegt ein Messpunkt bei ${zg(a, "m/s²", "a")} und ${zg(f, "N", "F")}. Die Messpunkte liegen auf einer Geraden durch den Ursprung. Wie groß ist die Masse?`,
      gegeben: [G("F", "Kraft", f, "N"), G("a", "Beschleunigung", a, "m/s²")], gesucht: ["m", "Masse", "kg", { units: ["kg", "N", "m/s²", "g"] }],
      formel: F("m = F : a", "F/a", ["m", "F", "a"], [{ gleichung: "m = a : F", grund: "Zähler und Nenner sind vertauscht. Die Masse ist Kraft durch Beschleunigung." }, { gleichung: "m = F · a", grund: "Die Masse ist Kraft durch Beschleunigung, nicht Kraft mal Beschleunigung." }, "m = F − a"], undefined, "Aus $F = m \\cdot a$ folgt: Die Steigung der Geraden im F-a-Diagramm ist die Masse."),
      antwort: "Die Masse beträgt {wert}.",
    }, 1, rng);
  }
  const lauf = level === 3;
  const m = pick(rng, lauf ? [3, 4, 5] : [1, 2, 3, 4, 5]);
  const fR = pick(rng, [1, 2, 3]);
  const mr = messreihe({
    aufgabe: `${x.w} wird mit verschiedenen Kräften beschleunigt. Du misst die Beschleunigung.${lauf ? " Die Reibung ist nicht ganz zu vernachlässigen." : ""} Bestimme aus den Messwerten die Masse.`, stufe: level === 2 ? 2 : 3,
    x: { symbol: "a", name: "Beschleunigung", einheit: "m·s⁻²" }, y: { symbol: "F", name: "Kraft", einheit: "N" }, xs: [0.5, 1, 1.5, 2, 2.5, 3], modell: lauf ? "linear" : "proportional", params: lauf ? [m, fR] : [m],
    steigung: { einheit: "kg", units: ["kg", "N", "m/s²", "g"] },
    deutung: { frage: "Was bedeutet die Steigung der Ausgleichsgeraden im F-a-Diagramm?", richtig: "Die Steigung ist die Masse des Körpers, denn es gilt $F = m \\cdot a$.", falsch: ["Die Steigung ist die Reibungskraft.", "Die Steigung ist die Gewichtskraft.", "Die Steigung ist die größte Beschleunigung."] },
  }, rng);
  void mr;
  const gen = aus(mr, x.k);
  if (lauf) {
    gen.steps = [...gen.steps, schritt("Die Gerade schneidet die $F$-Achse nicht im Ursprung, sondern bei einem positiven Wert. Was bedeutet der Achsenabschnitt?", [wahl(rng, "Schon ohne Beschleunigung ist eine Kraft nötig. Sie gleicht die Reibungskraft aus.", [
      { text: "Der Körper hat eine Anfangsbeschleunigung.", grund: "Beim Schnittpunkt mit der $F$-Achse ist die Beschleunigung null. Die Beschleunigung steht auf der waagerechten Achse." },
      "Der Achsenabschnitt ist die Masse des Körpers.", "Der Achsenabschnitt ist die Gewichtskraft.", "Der Achsenabschnitt ist ein Messfehler und hat keine Bedeutung.",
    ])], "Welche Kraft muss überwunden werden, bevor der Körper beschleunigt wird?", "Für $a = 0$ bleibt $F = F_R$: Die Antriebskraft gleicht gerade die Reibungskraft aus.")];
  }
  return gen;
}
export const dynFaDiagramm: BlockDef = block("dyn-fa-diagramm", faDiagramm);

// ---------------------------------------------------------------------------

const ORTSFAKTOR_1: Frage[] = [
  { kontext: "Zahl", frage: "Der Ortsfaktor auf der Erde ist $9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Welche Aussage stimmt?", richtig: "Die Zahl ist dieselbe wie die der Fallbeschleunigung $9{,}81\\,\\mathsf{\\frac{m}{s^{2}}}$. Die beiden Einheiten sind gleichwertig.", falsche: ["Die Zahl ist ein Zehntel der Fallbeschleunigung.", "Die Einheiten sind nicht vergleichbar.", "Der Ortsfaktor ist die Fallbeschleunigung mal die Masse.", "Die Fallbeschleunigung ist 9,81 N.", "Beide Größen haben denselben Namen, aber nichts miteinander zu tun."], hinweis: "Setze die Einheit $\\mathsf{N}$ durch $\\mathsf{\\frac{kg\\,m}{s^{2}}}$ ein.", erklaerung: "$1\\,\\mathsf{N} = 1\\,\\mathsf{\\frac{kg\\,m}{s^{2}}}$. Damit ist $\\mathsf{\\frac{N}{kg}} = \\mathsf{\\frac{m}{s^{2}}}$." },
  { kontext: "Mond", frage: "Auf dem Mond gilt $g = 1{,}62\\,\\mathsf{\\frac{N}{kg}}$. Was heißt das für die Fallbeschleunigung?", richtig: "Ein frei fallender Körper hat auf dem Mond die Beschleunigung $1{,}62\\,\\mathsf{\\frac{m}{s^{2}}}$.", falsche: ["Er hat auf dem Mond die Beschleunigung $9{,}81\\,\\mathsf{\\frac{m}{s^{2}}}$.", "Er hat auf dem Mond die Beschleunigung $1{,}62\\,\\mathsf{N}$.", "Er fällt auf dem Mond nicht.", "Seine Beschleunigung hängt von der Masse ab.", "Er hat die Beschleunigung null."], hinweis: "Ortsfaktor und Fallbeschleunigung haben dieselbe Zahl.", erklaerung: "Der Ortsfaktor in $\\mathsf{\\frac{N}{kg}}$ ist zahlengleich mit der Fallbeschleunigung in $\\mathsf{\\frac{m}{s^{2}}}$." },
  { kontext: "Herleitung", frage: "Wie kommt man von $F_G = m \\cdot g$ und $F = m \\cdot a$ zur Aussage „$a = g$ beim freien Fall“?", richtig: "Beim freien Fall ist die Gewichtskraft die einzige Kraft. Aus $m \\cdot a = m \\cdot g$ folgt $a = g$.", falsche: ["Die Masse muss null gesetzt werden.", "Die Gewichtskraft muss durch die Masse geteilt und dann mit $g$ multipliziert werden.", "Man setzt $F$ gleich $a$.", "Beim freien Fall ist $F = 0$.", "Man teilt $a$ durch $g$ und erhält 1."], hinweis: "Beim freien Fall wirkt nur die Gewichtskraft. Setze sie gleich $m \\cdot a$.", erklaerung: "Die Masse $m$ kürzt sich: $m \\cdot a = m \\cdot g$ liefert $a = g$." },
  { kontext: "Waage", frage: "Eine Federwaage zeigt für einen Körper auf der Erde $19{,}62\\,\\mathsf{N}$. Welche Masse hat er?", richtig: "2 kg, denn $\\frac{19{,}62\\,\\mathsf{N}}{9{,}81\\,\\mathsf{\\frac{N}{kg}}} = 2\\,\\mathsf{kg}$.", falsche: ["19,62 kg", "9,81 kg", "192 kg", "0,5 kg", "20 kg"], hinweis: "Teile die Gewichtskraft durch den Ortsfaktor.", erklaerung: "Aus $F_G = m \\cdot g$ folgt $m = \\frac{F_G}{g} = 2\\,\\mathsf{kg}$." },
];
const ORTSFAKTOR_2: Frage[] = [
  { kontext: "Hammer Feder", frage: "Warum fallen im Vakuum ein schwerer Hammer und eine leichte Feder gleich schnell?", richtig: "Die Gewichtskraft wächst mit der Masse, aber auch die Trägheit. Die Beschleunigung $a = \\frac{F_G}{m} = g$ ist deshalb für alle Körper gleich.", falsche: ["Weil der Hammer im Vakuum keine Gewichtskraft hat.", "Weil die Erde leichte und schwere Körper gleich stark anzieht.", "Weil im Vakuum keine Masse wirkt.", "Weil die Feder im Vakuum schwerer wird.", "Weil der Hammer im Vakuum langsamer wird."], hinweis: "Setze $F_G = m \\cdot g$ in $a = \\frac{F}{m}$ ein.", erklaerung: "Die Masse kürzt sich: $a = \\frac{m \\cdot g}{m} = g$." },
  { kontext: "Zwei Kugeln", frage: "Eine Kugel hat die doppelte Masse einer anderen. Beide werden gleichzeitig losgelassen. Welche Aussage stimmt (ohne Luftwiderstand)?", richtig: "Beide fallen gleich schnell, denn die doppelte Gewichtskraft beschleunigt die doppelte Masse.", falsche: ["Die schwere Kugel fällt doppelt so schnell.", "Die leichte Kugel fällt doppelt so schnell.", "Die schwere Kugel fällt halb so schnell.", "Die schwere Kugel fällt nur langsamer an.", "Die leichte Kugel erreicht den Boden zuerst."], hinweis: "Wie ändert sich $F_G$ und wie die Trägheit, wenn die Masse doppelt so groß ist?", erklaerung: "Doppelte Masse bedeutet doppelte Gewichtskraft, aber auch doppelte Trägheit. Die Beschleunigung bleibt $g$." },
  { kontext: "Ortsabhängig", frage: "Warum fallen alle Körper am gleichen Ort gleich schnell, auf dem Mond aber langsamer als auf der Erde?", richtig: "Am gleichen Ort hat jeder Körper dieselbe Fallbeschleunigung $g$. Auf dem Mond ist $g$ kleiner.", falsche: ["Auf dem Mond sind die Körper leichter, deshalb fallen sie langsamer.", "Auf dem Mond gibt es mehr Luft, die bremst.", "Am gleichen Ort fallen schwere Körper schneller.", "Der Mond zieht schwere Körper stärker an.", "Es gibt keinen Unterschied."], hinweis: "$g$ hängt vom Ort ab, nicht vom Körper.", erklaerung: "Die Fallbeschleunigung ist eine Eigenschaft des Ortes. Auf dem Mond ist sie etwa ein Sechstel der Erdwerte." },
  { kontext: "Impuls", frage: "Ein Stein hat die dreifache Masse eines anderen. Die Gewichtskraft des schweren Steins ist dreimal so groß. Warum fällt er trotzdem nicht schneller?", richtig: "Er hat auch die dreifache Masse und ist dreimal so träge. Die Beschleunigung $a = \\frac{F}{m}$ bleibt gleich.", falsche: ["Weil die Gewichtskraft für den Fall keine Rolle spielt.", "Weil Steine aus demselben Material sind.", "Weil die Luft den schweren Stein bremst.", "Weil die Kraft nach unten nur bis zu einem Höchstwert wirkt.", "Weil der schwere Stein langsamer startet."], hinweis: "Beschleunigung ist Kraft durch Masse.", erklaerung: "Dreifache Kraft und dreifache Masse ergeben dieselbe Beschleunigung." },
];
const ORTSFAKTOR_3: Frage[] = [
  { kontext: "Luftwiderstand", frage: "Ein Fallschirmspringer fällt mit der Beschleunigung $6\\,\\mathsf{\\frac{m}{s^{2}}}$, also weniger als $g$. Welche Erklärung passt?", richtig: "Neben der Gewichtskraft wirkt der Luftwiderstand nach oben. Die resultierende Kraft ist kleiner als die Gewichtskraft.", falsche: ["Die Gewichtskraft ist kleiner geworden.", "Der Springer hat weniger Masse als vorher.", "Die Erde zieht ihn schwächer an.", "Der Luftwiderstand wirkt nach unten.", "Die Beschleunigung ist gleich 0, weil er schwebt."], hinweis: "Was bremst den Fall?", erklaerung: "$a = \\frac{F_G - F_L}{m}$. Je größer der Luftwiderstand $F_L$, desto kleiner $a$." },
  { kontext: "Feder", frage: "Eine Feder und eine Stahlkugel fallen in der Luft. Die Feder fällt langsamer, ihre Beschleunigung ist kleiner als $g$. Warum?", richtig: "Der Luftwiderstand ist bei der Feder im Vergleich zu ihrer Gewichtskraft groß. Die resultierende Kraft ist kleiner.", falsche: ["Die Feder hat eine kleinere Fallbeschleunigung, weil sie leichter ist.", "Die Erde zieht die Feder schwächer an.", "Die Feder hat keine Gewichtskraft.", "Die Stahlkugel fällt im Vakuum schneller als die Feder.", "Die Feder fällt langsamer, weil sie weniger Masse hat und damit weniger träge ist."], hinweis: "Welche Kräfte wirken auf die Feder?", erklaerung: "Auf die Feder wirkt zusätzlich eine große Luftwiderstandskraft nach oben. Deshalb ist $F_{res} < F_G$ und $a < g$." },
  { kontext: "Grenzgeschwindigkeit", frage: "Ein Körper fällt in der Luft und erreicht eine konstante Geschwindigkeit. Was gilt dann für die Beschleunigung?", richtig: "Die Beschleunigung ist gleich 0, denn Luftwiderstand und Gewichtskraft sind gleich groß.", falsche: ["Die Beschleunigung ist $g$, denn die Gewichtskraft wirkt weiter.", "Die Beschleunigung ist negativ.", "Die Beschleunigung ist größer als $g$.", "Die Gewichtskraft ist null.", "Der Luftwiderstand ist null."], hinweis: "Konstante Geschwindigkeit bedeutet keine Beschleunigung.", erklaerung: "Bei konstanter Geschwindigkeit ist $F_{res} = 0$. Die Gewichtskraft nach unten und der Luftwiderstand nach oben sind gleich groß." },
  { kontext: "Anfang", frage: "Direkt nach dem Loslassen hat ein Fallschirmspringer zunächst die Beschleunigung $g$. Warum wird sie später kleiner?", richtig: "Der Luftwiderstand wächst mit der Geschwindigkeit. Die resultierende Kraft nimmt dadurch ab.", falsche: ["Die Gewichtskraft nimmt mit der Fallzeit ab.", "Die Masse des Springers nimmt ab.", "Der Luftwiderstand ist am Anfang am größten.", "Der Ortsfaktor ändert sich beim Fallen stark.", "Die Erde zieht ihn weiter unten schwächer an."], hinweis: "Wovon hängt der Luftwiderstand ab?", erklaerung: "Am Anfang ist die Geschwindigkeit klein, der Luftwiderstand ebenfalls. Mit wachsender Geschwindigkeit wächst der Luftwiderstand und $a$ sinkt." },
];
function ortsfaktorFallbeschleunigung(level: Level, rng: Rng): Gen {
  return frage(level === 1 ? ORTSFAKTOR_1 : level === 2 ? ORTSFAKTOR_2 : ORTSFAKTOR_3, rng);
}
export const dynOrtsfaktorFallbeschleunigung: BlockDef = block("dyn-ortsfaktor-fallbeschleunigung", ortsfaktorFallbeschleunigung);

export const dynBlocksA: BlockDef[] = [
  dynKraftwirkung, dynFederkraft, dynGewichtskraft, dynKraefteAddieren, dynKraefteZerlegen, dynTraegheitAlltag, dynGleichgewicht,
  dynFMaZusammenhang, dynGrundgleichung, dynKrafteinheit, dynResultierendeA, dynFaDiagramm, dynOrtsfaktorFallbeschleunigung,
];
void mathify;
