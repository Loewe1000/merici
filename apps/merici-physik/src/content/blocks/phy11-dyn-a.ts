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
const komma = (x: number) => String(rund(x, 6)).replace(".", ",");
const deg = (r: number) => (r * 180) / Math.PI;
const vm = vektorMath;
const gwKraft = (ziele: KraftGap["ziele"], masstab: string, extra: Partial<KraftGap> = {}): KraftGap => ({ gap: "kraftpfeile", modus: "zeichnen", ziele, masstab, ...extra });

// ===========================================================================
// 2.1 Kraft und ihre Wirkungen

const BEWEGUNG_AENDERT = [
  "Ein Fußball rollt langsamer.", "Ein Auto fährt an.", "Ein Fallschirmspringer wird langsamer.", "Ein Zug bremst vor dem Bahnhof.", "Ein Skateboard wird angeschoben.",
  "Ein Radfahrer wird schneller.", "Eine Kugel prallt von einer Wand ab und ändert ihre Richtung.", "Ein Aufzug bremst vor dem Stockwerk.",
];
const VERFORMUNG = [
  "Eine Feder wird gedehnt.", "Ein Luftballon wird zusammengedrückt.", "Ein Stück Knete wird geformt.", "Ein Gummiband wird gespannt.", "Ein Schwamm wird ausgedrückt.",
  "Ein Lineal wird gebogen.", "Eine Blechdose wird eingedrückt.", "Ein Sprungbrett biegt sich durch.",
];
const RICHTUNG_FRAGEN: Frage[] = [
  { kontext: "Schieben", frage: "Du schiebst einen Wagen nach rechts. Wohin zeigt die Kraft deiner Hand auf den Wagen?", richtig: "Nach rechts, in Schieberichtung.", falsche: [{ text: "Nach links, entgegen der Schieberichtung.", grund: "„Nach links“ wäre die Kraft, die der Wagen auf deine Hand ausübt. Gefragt ist die Kraft deiner Hand auf den Wagen." }, { text: "Nach oben.", grund: "„Nach oben“ hieße, du hebst den Wagen. Du schiebst ihn aber nach rechts." }, { text: "Nach unten.", grund: "„Nach unten“ hieße, du drückst den Wagen in den Boden. Deine Hand schiebt nach rechts." }, { text: "Sie hat keine Richtung, nur einen Betrag.", grund: "„Keine Richtung“ stimmt nicht: Eine Kraft ist ein Vektor mit Betrag und Richtung." }, { text: "Schräg nach links unten.", grund: "„Schräg nach links unten“ zeigt weg von der Schieberichtung. Deine Hand drückt nach rechts." }], hinweis: "Was legt eine Kraft außer ihrer Richtung noch fest?", erklaerung: "Die Hand drückt den Wagen nach rechts. Die Kraft zeigt in die Richtung, in die sie wirkt." },
  { kontext: "Gewichtskraft", frage: "Ein Buch liegt auf dem Tisch. Wo greift die Gewichtskraft am Buch an und wohin zeigt sie?", richtig: "Im Schwerpunkt, nach unten.", falsche: [{ text: "An der Unterseite des Buches, nach oben.", grund: "„An der Unterseite nach oben“ ist die Normalkraft des Tisches, nicht die Gewichtskraft." }, { text: "An der Tischplatte, nach unten.", grund: "„An der Tischplatte“ ist die Kraft des Buches auf den Tisch. Die Gewichtskraft greift am Buch an." }, { text: "An der Oberseite des Buches, nach oben.", grund: "„An der Oberseite nach oben“ wäre eine Kraft, die das Buch hochhebt. Die Gewichtskraft zieht nach unten." }, { text: "Im Tisch, nach unten.", grund: "„Im Tisch“ greift die Kraft des Buches auf den Tisch an. Am Buch greift sie im Schwerpunkt an." }, { text: "Am Rand des Buches, zur Seite.", grund: "„Am Rand zur Seite“ wäre eine seitliche Kraft. Die Gewichtskraft greift im Schwerpunkt an und zeigt nach unten." }], hinweis: "Die Erde zieht das Buch an. Wo denkst du dir das ganze Gewicht vereint?", erklaerung: "Die Gewichtskraft greift im Schwerpunkt an und zeigt zum Erdmittelpunkt, also nach unten." },
  { kontext: "Federkraft", frage: "Du ziehst an einer Schraubenfeder nach rechts und dehnst sie. Wohin zeigt die Kraft, mit der die Feder an deiner Hand zieht?", richtig: "Nach links, zur Feder hin.", falsche: [{ text: "Nach rechts, in deine Zugrichtung.", grund: "„Nach rechts“ ist die Kraft deiner Hand auf die Feder. Die Feder zieht an deiner Hand in die Gegenrichtung." }, { text: "Nach oben.", grund: "„Nach oben“ hieße, die Feder hebt deine Hand. Sie zieht aber zur Feder hin." }, { text: "Nach unten.", grund: "„Nach unten“ hieße, die Feder drückt deine Hand zum Boden. Sie zieht zur Feder hin." }, { text: "Die Feder übt keine Kraft aus, nur du.", grund: "„Keine Kraft“ stimmt nicht: Die gedehnte Feder zieht mit der Federkraft an deiner Hand." }, { text: "Schräg nach rechts oben.", grund: "„Schräg nach rechts oben“ zeigt in deine Zugrichtung. Die Federkraft wirkt der Dehnung entgegen." }], hinweis: "In welche Richtung wirkt die gedehnte Feder?", erklaerung: "Die Federkraft wirkt immer so, dass die Feder in ihre Ausgangslage zurückkehren will. Sie zeigt der Dehnung entgegen." },
  { kontext: "Seil", frage: "Ein Seil zieht einen Schlitten schräg nach rechts oben. Wo greift die Zugkraft an und wohin zeigt sie?", richtig: "Am Befestigungspunkt, in Seilrichtung.", falsche: [{ text: "Im Schwerpunkt der Zugperson, nach vorn.", grund: "„Im Schwerpunkt der Zugperson“ ist nicht am Schlitten. Gefragt ist die Kraft auf den Schlitten." }, { text: "Am Boden unter dem Schlitten, nach rechts.", grund: "„Am Boden unter dem Schlitten“ wäre eine Kraft des Bodens. Das Seil zieht am Befestigungspunkt." }, { text: "Am Befestigungspunkt, senkrecht nach oben.", grund: "„Senkrecht nach oben“ passt nicht: Das Seil zieht schräg nach rechts oben." }, { text: "Am Schlitten, entgegen der Seilrichtung.", grund: "„Entgegen der Seilrichtung“ stimmt nicht: Ein Seil zieht immer in seiner eigenen Richtung." }, { text: "Am Seil, nach unten.", grund: "„Am Seil nach unten“ greift nicht am Schlitten an. Die Zugkraft wirkt am Befestigungspunkt." }], hinweis: "In welche Richtung kann ein Seil ziehen?", erklaerung: "Die Zugkraft greift dort an, wo das Seil befestigt ist, und zeigt entlang des Seils vom Schlitten weg." },
  { kontext: "Reibung", frage: "Ein Klotz rutscht nach rechts über den Boden. Wohin zeigt die Reibungskraft auf den Klotz?", richtig: "Nach links.", falsche: [{ text: "Nach rechts, in Bewegungsrichtung.", grund: "„Nach rechts“ würde den Klotz beschleunigen. Die Reibung bremst ihn, sie wirkt entgegen der Bewegung." }, { text: "Nach oben.", grund: "„Nach oben“ wäre die Normalkraft des Bodens. Die Reibung wirkt waagerecht." }, { text: "Nach unten.", grund: "„Nach unten“ wäre die Gewichtskraft. Die Reibung wirkt waagerecht entgegen der Bewegung." }, { text: "Sie hat keine feste Richtung.", grund: "„Keine feste Richtung“ stimmt nicht: Die Gleitreibung wirkt immer entgegen der Bewegung." }, { text: "Schräg nach rechts unten.", grund: "„Schräg nach rechts unten“ zeigt teilweise in Bewegungsrichtung. Die Reibung bremst und zeigt nach links." }], hinweis: "Was macht die Reibung mit der Bewegung?", erklaerung: "Die Gleitreibungskraft wirkt immer der Bewegung entgegen und bremst den Klotz." },
  { kontext: "Auftrieb", frage: "Ein Heliumballon schwebt ruhig in der Luft. Wohin zeigt die Auftriebskraft der Luft auf den Ballon?", richtig: "Nach oben.", falsche: [{ text: "Nach unten.", grund: "„Nach unten“ ist die Gewichtskraft. Der Ballon schwebt, weil der Auftrieb nach oben wirkt." }, { text: "Zur Seite, in Windrichtung.", grund: "„Zur Seite“ würde den Ballon wegdrücken. Beim Schweben wirkt der Auftrieb nach oben." }, { text: "Nach unten, zusammen mit der Gewichtskraft.", grund: "„Nach unten“ ist die Gewichtskraft. Der Auftrieb zeigt nach oben." }, { text: "Sie hat keine Richtung, der Ballon schwebt ja.", grund: "„Keine Richtung“ stimmt nicht: Auch beim Schweben hat der Auftrieb eine Richtung. Welche Kraft gleicht er aus?" }, { text: "Schräg nach unten.", grund: "„Schräg nach unten“ zeigt in Richtung der Gewichtskraft. Der Auftrieb wirkt nach oben." }], hinweis: "Welche Kraft muss beim Schweben der Gewichtskraft entgegenwirken?", erklaerung: "Beim ruhigen Schweben ist die Auftriebskraft nach oben so groß wie die Gewichtskraft nach unten." },
  { kontext: "Bremsen", frage: "Ein Fahrrad rollt nach rechts und bremst. Wohin zeigt die resultierende Kraft auf das Fahrrad?", richtig: "Nach links, gegen die Fahrt.", falsche: [{ text: "Nach rechts, in Fahrtrichtung.", grund: "„Nach rechts“ würde das Fahrrad beschleunigen. Beim Bremsen wirkt die resultierende Kraft gegen die Fahrtrichtung." }, { text: "Nach oben.", grund: "„Nach oben“ wäre eine Hubkraft. Das Fahrrad wird aber waagerecht langsamer." }, { text: "Nach unten.", grund: "„Nach unten“ wäre die Gewichtskraft. Die Bremskraft wirkt waagerecht." }, { text: "Die resultierende Kraft ist null.", grund: "„Null“ hieße gleichbleibende Geschwindigkeit. Das Fahrrad wird aber langsamer." }, { text: "Schräg nach rechts oben.", grund: "„Schräg nach rechts oben“ zeigt in Fahrtrichtung. Beim Bremsen zeigt die Kraft dagegen." }], hinweis: "Das Fahrrad wird langsamer. Wohin zeigt dann die Beschleunigung?", erklaerung: "Das Fahrrad wird langsamer. Die Beschleunigung und damit die resultierende Kraft zeigen gegen die Fahrtrichtung." },
];
const SZENEN_KRAEFTE: { k: string; ort: string; frage: string; richtig: string; falsch: { text: string; grund: string }[]; erklaerung: string }[] = [
  { k: "Buch", ort: "Ein Buch liegt ruhig auf einem Tisch.", frage: "Welche dieser Kräfte übt der Tisch auf das Buch aus?", richtig: "Normalkraft des Tisches (nach oben)", falsch: [{ text: "Gewichtskraft des Buches (zur Erde hin)", grund: "Die Gewichtskraft übt die Erde auf das Buch aus, nicht der Tisch." }, { text: "Kraft des Buches auf den Tisch", grund: "Diese Kraft übt das Buch auf den Tisch aus. Gefragt ist die Kraft des Tisches auf das Buch." }, { text: "Reibungskraft des Tisches", grund: "Das Buch liegt ruhig, nichts schiebt es seitlich. Der Tisch übt keine Reibungskraft aus." }, { text: "Auftriebskraft der Luft", grund: "Die Auftriebskraft übt die Luft aus, nicht der Tisch." }], erklaerung: "Der Tisch stützt das Buch und übt deshalb eine Normalkraft nach oben aus." },
  { k: "Ball", ort: "Ein Ball fliegt nach dem Wurf durch die Luft. Der Luftwiderstand wird vernachlässigt.", frage: "Welche dieser Kräfte übt die Erde auf den Ball aus?", richtig: "Gewichtskraft", falsch: [{ text: "Wurfkraft der Hand", grund: "Die Hand hat den Ball losgelassen. Nach dem Wurf übt sie keine Kraft mehr aus." }, { text: "Kraft der Bewegung", grund: "Eine Kraft der Bewegung gibt es nicht. Der Ball fliegt weiter, weil keine Kraft ihn bremst." }, { text: "Normalkraft der Luft", grund: "Die Luft drückt nicht wie ein fester Boden. Eine Normalkraft gibt es hier nicht." }, { text: "Zugkraft des Balles", grund: "Der Ball zieht nicht an sich selbst. Gefragt ist die Kraft der Erde auf den Ball." }], erklaerung: "Die Erde zieht den Ball mit der Gewichtskraft nach unten." },
  { k: "Schlitten", ort: "Ein Schlitten wird mit einem Seil mit gleichbleibender Geschwindigkeit über den Schnee gezogen.", frage: "Welche dieser Kräfte übt das Seil auf den Schlitten aus?", richtig: "Zugkraft des Seils (in Seilrichtung)", falsch: [{ text: "Kraft des Schlittens auf das Seil", grund: "Diese Kraft übt der Schlitten auf das Seil aus. Gefragt ist die Kraft des Seils auf den Schlitten." }, { text: "Gewichtskraft des Schlittens", grund: "Die Gewichtskraft übt die Erde aus, nicht das Seil." }, { text: "Reibungskraft des Schnees", grund: "Die Reibungskraft übt der Schnee aus, nicht das Seil." }, { text: "Schwungkraft", grund: "Eine Schwungkraft gibt es nicht. Der Schlitten bewegt sich gleichförmig, weil sich die Kräfte ausgleichen." }], erklaerung: "Das Seil zieht den Schlitten in seiner Richtung." },
  { k: "Klotz", ort: "Ein Klotz rutscht nach rechts über den Boden.", frage: "Welche dieser Kräfte übt der Boden auf den Klotz aus und bremst ihn?", richtig: "Gleitreibungskraft (nach links)", falsch: [{ text: "Normalkraft des Bodens (nach oben)", grund: "Die Normalkraft zeigt nach oben und bremst die waagerechte Bewegung nicht." }, { text: "Gewichtskraft des Klotzes", grund: "Die Gewichtskraft übt die Erde aus, nicht der Boden." }, { text: "Kraft des Klotzes auf den Boden", grund: "Diese Kraft übt der Klotz auf den Boden aus. Gefragt ist die Kraft des Bodens auf den Klotz." }, { text: "Antriebskraft nach rechts", grund: "Eine Kraft nach rechts würde den Klotz beschleunigen. Er rutscht aber und wird langsamer." }], erklaerung: "Der Boden bremst den Klotz mit der Gleitreibungskraft nach links." },
  { k: "Feder", ort: "Eine Kugel hängt ruhig an einer Schraubenfeder.", frage: "Welche dieser Kräfte übt die Feder auf die Kugel aus?", richtig: "Federkraft (nach oben)", falsch: [{ text: "Gewichtskraft der Kugel (nach unten)", grund: "Die Gewichtskraft übt die Erde aus, nicht die Feder." }, { text: "Kraft der Kugel auf die Feder", grund: "Diese Kraft übt die Kugel auf die Feder aus. Gefragt ist die Kraft der Feder auf die Kugel." }, { text: "Kraft der Decke auf die Kugel", grund: "Die Decke hält die Feder, sie berührt die Kugel nicht." }, { text: "Normalkraft der Feder", grund: "Eine Normalkraft braucht eine Fläche, die senkrecht drückt. Die Feder zieht an der Kugel." }], erklaerung: "Die gedehnte Feder zieht die Kugel nach oben." },
  { k: "Ballon", ort: "Ein Heliumballon schwebt ruhig in der Luft.", frage: "Welche dieser Kräfte übt die Luft auf den Ballon aus?", richtig: "Auftriebskraft (nach oben)", falsch: [{ text: "Gewichtskraft des Ballons", grund: "Die Gewichtskraft übt die Erde aus, nicht die Luft." }, { text: "Kraft des Ballons auf die Luft", grund: "Diese Kraft übt der Ballon auf die Luft aus. Gefragt ist die Kraft der Luft auf den Ballon." }, { text: "Zugkraft einer Schnur", grund: "Eine Schnur ist nicht da. Der Ballon schwebt frei." }, { text: "Kraft der Bewegung nach oben", grund: "Eine Kraft der Bewegung gibt es nicht. Der Ballon schwebt, weil Auftriebskraft und Gewichtskraft gleich groß sind." }], erklaerung: "Die Luft drückt den Ballon mit der Auftriebskraft nach oben." },
  { k: "Auto", ort: "Ein Auto fährt mit gleichbleibender Geschwindigkeit auf einer waagerechten Straße.", frage: "Welche dieser Kräfte übt die Straße auf die Reifen aus und treibt das Auto vorwärts?", richtig: "Haftreibung nach vorn", falsch: [{ text: "Rollreibung nach hinten", grund: "Die Rollreibung bremst das Auto, sie treibt es nicht an." }, { text: "Normalkraft nach oben", grund: "Die Normalkraft trägt das Auto, sie wirkt senkrecht nach oben und treibt nicht vorwärts." }, { text: "Gewichtskraft des Autos", grund: "Die Gewichtskraft übt die Erde aus, nicht die Straße." }, { text: "Kraft des Autos auf die Straße", grund: "Diese Kraft übt das Auto auf die Straße aus. Gefragt ist die Kraft der Straße auf das Auto." }], erklaerung: "Die Haftreibung der angetriebenen Reifen wirkt nach vorn und treibt das Auto an." },
  { k: "Skaterin", ort: "Eine Skateboardfahrerin rollt aus und wird langsamer.", frage: "Welche dieser Kräfte übt der Boden auf das Brett aus und bremst die Bewegung?", richtig: "Rollreibung (nach hinten)", falsch: [{ text: "Normalkraft des Bodens (nach oben)", grund: "Die Normalkraft zeigt nach oben und bremst die waagerechte Bewegung nicht." }, { text: "Gewichtskraft der Fahrerin", grund: "Die Gewichtskraft übt die Erde aus, nicht der Boden." }, { text: "Kraft des Brettes auf den Boden", grund: "Diese Kraft übt das Brett auf den Boden aus. Gefragt ist die Kraft des Bodens auf das Brett." }, { text: "Kraft der Fahrerin nach vorn", grund: "Eine Kraft der Fahrerin nach vorn gibt es nicht. Sie rollt aus und wird langsamer." }], erklaerung: "Der Boden bremst das Brett mit der Rollreibung nach hinten." },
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
  // drei der vier falschen Kräfte zeigen: so entstehen je Szene mehrere Fassungen, ohne dass eine Option ihren Grund verliert
  return {
    intro: text(sz.ort),
    steps: [schritt(sz.frage, [wahl(rng, sz.richtig, sample(rng, sz.falsch, 3))], "Welcher Körper übt die Kraft aus, die in der Frage steht?", sz.erklaerung)],
    context: sz.k,
  };
}
export const dynKraftwirkung: BlockDef = block("dyn-kraftwirkung", kraftwirkung);

// ---------------------------------------------------------------------------

const FEDER_KONTEXT = [
  { k: "Kraftmesser", w: "Die Feder in einem Kraftmesser", D: [20, 25, 40, 50, 80, 100], s: [2, 4, 5, 8, 10] },
  { k: "Kugelschreiber", w: "Die Feder in einem Kugelschreiber", D: [50, 80, 100, 125, 200], s: [1, 2, 3, 4] },
  { k: "Fahrradfederung", w: "Die Feder der Sattelstütze", D: [20000, 25000, 30000, 40000], s: [2, 3, 4, 5] },
  { k: "Trampolin", w: "Eine Feder am Rand eines Trampolins", D: [4000, 5000, 8000, 10000], s: [10, 12, 15, 20] },
  { k: "Waage", w: "Die Feder einer Küchenwaage", D: [200, 250, 400, 500], s: [1, 2, 3] },
  { k: "Stoßdämpfer", w: "Die Feder eines Stoßdämpfers am Mountainbike", D: [20000, 25000, 30000, 40000], s: [2, 3, 4, 5] },
];
function federkraft(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const a = skalaAblesen({ art: "kraftmesser", stufe: 2 }, rng);
    return aus(a, "Kraftmesser");
  }
  const x = pick(rng, FEDER_KONTEXT);
  if (level === 2) {
    const D = pick(rng, x.D);
    const s = pick(rng, x.s);
    const f = rund((D * s) / 100, 6);
    return rechne({
      kontext: x.k, aufgabe: `${x.w} wird um ${zg(s, "cm")} gedehnt. Dazu ist die Kraft ${zg(f, "N")} nötig. Wie groß ist die Federkonstante $D$ der Feder?`,
      gegeben: [G("F", "Kraft", f, "N"), G("s", "Dehnung", s, "cm")], gesucht: ["D", "Federkonstante", "N/m", { units: ["N/m", "N", "m"] }],
      formel: F("D = F : s", "F/s", ["D", "F", "s"], [{ gleichung: "D = F · s", grund: "Dann hätte $D$ die Einheit N·m. Die Federkonstante ist Kraft durch Dehnung." }, { gleichung: "D = s : F", grund: "Zähler und Nenner sind vertauscht. Bei größerer Kraft wird $D$ größer, nicht kleiner." }, { gleichung: "F = D · s", grund: "Diese Formel ist nach $F$ aufgelöst. Gesucht ist $D$." }], undefined, "Was sagt die Federkonstante über die Kraft bei 1 m Dehnung?"),
      antwort: "Die Federkonstante beträgt {wert}.",
    }, 2, rng);
  }
  const D = pick(rng, x.D);
  const m = messreihe({
    aufgabe: `${x.w} wird mit verschiedenen Zugkräften gedehnt. Du misst jeweils die Dehnung. Bestimme aus den Messwerten die Federkonstante.`, stufe: 3,
    x: { symbol: "s", name: "Dehnung", einheit: "cm" }, y: { symbol: "F", name: "Kraft", einheit: "N" }, xs: [1, 2, 3, 4, 5, 6], modell: "proportional", params: [D / 100], punkteSelbst: 3,
    steigung: { einheit: "N/cm", units: ["N/cm", "N/m", "N", "cm"] },
    ergebnis: { symbol: "D", name: "Federkonstante", einheit: "N/m", aus: (steigung) => 100 * steigung, formel: "$D = 100 \\cdot m$" },
    deutung: { frage: "Was bedeutet die Steigung des F-s-Diagramms?", richtig: "Die Steigung ist die Federkonstante.", falsch: [
      { text: "Die Steigung ist die Länge der Feder ohne Last.", grund: "Die Steigung hat die Einheit N/cm. Eine Länge hat die Einheit cm." },
      { text: "Die Steigung ist die Masse der Wägestücke.", grund: "Die Steigung hat die Einheit N/cm, eine Masse die Einheit kg." },
      { text: "Die Steigung ist die größte Kraft, die die Feder aushält.", grund: "Die Steigung beschreibt den Zusammenhang, nicht einen einzelnen Höchstwert." },
    ] },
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
  { kontext: "Mond", frage: "Max sagt: „Auf dem Mond hat mein Rucksack weniger Masse.“ Was ist richtig?", richtig: "Die Masse bleibt, die Gewichtskraft sinkt.", falsche: [
    { text: "Auf dem Mond ist die Masse kleiner.", grund: "„Auf dem Mond ist die Masse kleiner“ stimmt nicht: Die Masse ist ortsunabhängig." },
    { text: "Die Masse wird größer, weil der Mond schwächer anzieht.", grund: "„Die Masse wird größer“ verwechselt Masse und Gewichtskraft. Nur die Gewichtskraft wird kleiner." },
    { text: "Masse und Gewichtskraft werden beide kleiner.", grund: "„Beide werden kleiner“ stimmt nur für die Gewichtskraft. Die Masse bleibt gleich." },
    { text: "Die Masse ist null. Alles ist schwerelos.", grund: "„Die Masse ist null“ stimmt nicht: Die Masse bleibt gleich, und auf dem Mond wirkt auch eine Gewichtskraft, nur eine kleinere. Selbst wer im All schwebt, hat eine Gewichtskraft. Er spürt nur keine Stützkraft und fühlt sich deshalb gewichtslos." },
  ], hinweis: "Was gibt die Masse an, und ändert sie sich mit dem Ort?", erklaerung: "Die Masse ist ortsunabhängig. Die Gewichtskraft $F_G = m \\cdot g$ hängt vom Ortsfaktor ab und ist auf dem Mond kleiner." },
  { kontext: "Einheit", frage: "Lena sagt: „Meine Waage zeigt 55 kg an, also wiege ich 55 kg.“ Welche Aussage passt?", richtig: "Die Waage zeigt die Masse, nicht die Gewichtskraft.", falsche: [
    { text: "Gewicht und Masse sind dasselbe, beide in kg.", grund: "„Beides in kg“ stimmt nicht: Die Kraft hat die Einheit N." },
    { text: "Die Waage zeigt die Gewichtskraft in kg.", grund: "„Gewichtskraft in kg“ stimmt nicht: Kräfte werden in N gemessen." },
    { text: "Die Masse wird in N gemessen.", grund: "„Masse in N“ stimmt nicht: Die Masse hat die Einheit kg." },
    { text: "Die Gewichtskraft wird in kg gemessen.", grund: "„Gewichtskraft in kg“ stimmt nicht: Die Einheit der Kraft ist N." },
  ], hinweis: "Welche Größe misst eine Waage, und in welcher Einheit wird eine Kraft angegeben?", erklaerung: "Masse hat die Einheit kg, Kraft hat die Einheit N. Eine Waage ist so geeicht, dass sie aus der Gewichtskraft die Masse anzeigt." },
  { kontext: "Proportional", frage: "Wie hängen Masse $m$ und Gewichtskraft $F_G$ an einem festen Ort zusammen?", richtig: "Doppelte Masse bedeutet doppelte Gewichtskraft.", falsche: [
    { text: "Doppelte Masse bedeutet halbe Gewichtskraft.", grund: "„Halbe Gewichtskraft“ wäre antiproportional. $F_G = m \\cdot g$ wächst mit der Masse." },
    { text: "Die Gewichtskraft wächst mit dem Quadrat der Masse.", grund: "„Mit dem Quadrat“ stimmt nicht: Bei fester Erdanziehung ist $F_G$ proportional zu $m$." },
    { text: "Masse und Gewichtskraft hängen nicht zusammen.", grund: "„Hängen nicht zusammen“ stimmt nicht: $F_G = m \\cdot g$ verbindet beide." },
    { text: "Die Masse wächst mit dem Quadrat der Gewichtskraft.", grund: "„Masse im Quadrat“ stimmt nicht: Die Masse wächst im gleichen Verhältnis wie die Gewichtskraft." },
  ], hinweis: "Wie hängt $F_G$ bei festem $g$ von der Masse ab?", erklaerung: "Mit festem Ortsfaktor $g$ ist $F_G$ proportional zu $m$." },
  { kontext: "Richtung", frage: "Wohin zeigt die Gewichtskraft eines Körpers?", richtig: "Senkrecht nach unten.", falsche: [
    { text: "Immer in Bewegungsrichtung.", grund: "„In Bewegungsrichtung“ stimmt nicht: Die Gewichtskraft zeigt nach unten, auch bei waagerechter Bewegung." },
    { text: "Senkrecht nach oben.", grund: "„Nach oben“ wäre die Kraft, die einen Körper trägt. Die Gewichtskraft zieht nach unten." },
    { text: "Zur Seite, senkrecht zur Bewegung.", grund: "„Zur Seite“ stimmt nicht: Die Anziehung der Erde zeigt zum Erdmittelpunkt." },
    { text: "Sie hat keine Richtung.", grund: "„Keine Richtung“ stimmt nicht: Eine Kraft ist ein Vektor mit Richtung." },
  ], hinweis: "Woher kommt die Gewichtskraft eines Körpers?", erklaerung: "Die Gewichtskraft entsteht durch die Anziehung der Erde und zeigt zum Erdmittelpunkt." },
  { kontext: "Ortsfaktor", frage: "Der Ortsfaktor $g$ ist auf der Erde etwa $9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Was bedeutet das?", richtig: "1 kg Masse hat auf der Erde die Gewichtskraft 9,81 N.", falsche: [
    { text: "9,81 kg Masse haben die Gewichtskraft 1 N.", grund: "„9,81 kg je 1 N“ vertauscht die Zahlen. $g$ sagt, wie viel N zu 1 kg gehören." },
    { text: "1 N entspricht genau 1 kg.", grund: "„1 N gleich 1 kg“ stimmt nicht: N ist eine Krafteinheit, kg eine Masseneinheit." },
    { text: "Alle Körper haben die Gewichtskraft 9,81 N.", grund: "„Alle haben 9,81 N“ stimmt nicht: Die Gewichtskraft wächst mit der Masse." },
    { text: "Jede Masse ist 9,81 kg schwer.", grund: "„Jede Masse ist 9,81 kg“ stimmt nicht: Die Masse ist der Wert, den du wiegst." },
  ], hinweis: "Was sagt der Ortsfaktor über die Kraft je Kilogramm?", erklaerung: "$g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$ heißt: Je kg Masse wirken 9,81 N Gewichtskraft." },
  { kontext: "Schwerelos", frage: "Ein Astronaut schwebt in der Raumstation. Welche Aussage über Masse und Gewichtskraft stimmt?", richtig: "Die Masse bleibt.", falsche: [
    { text: "Seine Masse ist null.", grund: "„Masse null“ stimmt nicht: Schwerelosigkeit ändert die Masse nicht." },
    { text: "Es wirkt keine Anziehung mehr auf ihn.", grund: "„Keine Anziehung“ stimmt nicht: In der Raumstation wirkt fast die ganze Erdanziehung." },
    { text: "Seine Masse ist kleiner, weil er schwebt.", grund: "„Masse kleiner“ stimmt nicht: Schweben ändert die Masse nicht." },
    { text: "Die Erde ist zu weit entfernt.", grund: "„Zu weit entfernt“ stimmt nicht: Die Station ist nur etwa 400 km hoch." },
  ], hinweis: "Wie viel von der Erdanziehung wirkt in der Raumstation noch?", erklaerung: "Die Masse ändert sich nicht. Er schwebt, weil er und die Station zusammen frei um die Erde fallen." },
  { kontext: "Mond und Erde", frage: "Ein Körper wird von der Erde auf den Mond gebracht. Was ändert sich?", richtig: "Auf dem Mond ist die Gewichtskraft kleiner.", falsche: [
    { text: "Auf dem Mond sind Masse und Gewichtskraft kleiner.", grund: "„Beides kleiner“ stimmt nur für die Gewichtskraft. Die Masse bleibt gleich." },
    { text: "Auf dem Mond ist die Masse kleiner.", grund: "„Masse kleiner“ stimmt nicht: Die Masse ist ortsunabhängig." },
    { text: "Auf dem Mond ist die Gewichtskraft größer.", grund: "„Gewichtskraft größer“ stimmt nicht: Der Mond zieht schwächer an." },
    { text: "Masse und Gewichtskraft sind überall gleich.", grund: "„Überall gleich“ stimmt nur für die Masse. Die Gewichtskraft hängt vom Ort ab." },
  ], hinweis: "Zieht der Mond stärker oder schwächer an als die Erde?", erklaerung: "Die Masse bleibt gleich. Der Ortsfaktor ist auf dem Mond kleiner, deshalb ist auch $F_G$ kleiner." },
  { kontext: "Waagen", frage: "Worin unterscheiden sich eine Balkenwaage und eine Federwaage?", richtig: "Die Balkenwaage vergleicht Massen.", falsche: [
    { text: "Beide messen die Masse in kg.", grund: "„Beide messen Masse“ stimmt nicht: Die Federwaage misst eine Kraft." },
    { text: "Beide messen die Gewichtskraft in N.", grund: "„Beide messen Kraft“ stimmt nicht: Die Balkenwaage vergleicht Massen." },
    { text: "Die Balkenwaage misst Kräfte, die Federwaage Massen.", grund: "„Vertauscht“ stimmt nicht: Die Federwaage hat eine Skala in N." },
    { text: "Die Federwaage zeigt die Masse in kg.", grund: "„Federwaage in kg“ stimmt nicht: Sie zeigt die Gewichtskraft in N." },
  ], hinweis: "Welche Waage hat eine Skala in N?", erklaerung: "Die Balkenwaage vergleicht zwei Massen. Die Federwaage misst die Gewichtskraft und zeigt sie in N." },
  { kontext: "Raumstation", frage: "Ein Körper wird von der Erde auf die Raumstation gebracht. Was ändert sich?", richtig: "Seine Gewichtskraft sinkt, die Masse bleibt.", falsche: [
    { text: "Seine Masse wird kleiner.", grund: "„Masse kleiner“ stimmt nicht: Die Masse ist ortsunabhängig." },
    { text: "Seine Gewichtskraft bleibt gleich.", grund: "„Gewichtskraft gleich“ stimmt nicht: In 400 km Höhe ist $g$ etwas kleiner." },
    { text: "Masse und Gewichtskraft werden kleiner.", grund: "„Beides kleiner“ stimmt nur für die Gewichtskraft." },
    { text: "Seine Masse wird null.", grund: "„Masse null“ stimmt nicht: Schwerelosigkeit ändert die Masse nicht." },
  ], hinweis: "Wie hoch liegt die Raumstation über der Erde?", erklaerung: "Die Masse bleibt gleich. Weil $g$ mit der Höhe etwas abnimmt, wird die Gewichtskraft etwas kleiner." },
  { kontext: "Verschiedene Orte", frage: "Zwei Körper mit gleicher Masse werden an verschiedenen Orten gewogen. Was gilt?", richtig: "Die Massen sind gleich, die Gewichtskräfte unterscheiden sich.", falsche: [
    { text: "Die Gewichtskräfte sind gleich, die Massen unterscheiden sich.", grund: "„Gewichtskräfte gleich“ stimmt nicht: $g$ ist an den Orten verschieden." },
    { text: "Beide Größen sind gleich.", grund: "„Beide gleich“ stimmt nur für die Masse." },
    { text: "Beide Größen unterscheiden sich.", grund: "„Beide verschieden“ stimmt nicht: Die Masse ist ortsunabhängig." },
    { text: "Die Masse hängt vom Ort ab.", grund: "„Masse ortsabhängig“ stimmt nicht: Nur die Gewichtskraft hängt vom Ortsfaktor ab." },
  ], hinweis: "Was ist eine Eigenschaft des Körpers, und was hängt vom Ort ab?", erklaerung: "Die Masse ist ortsunabhängig. Die Gewichtskraft $F_G = m \\cdot g$ ändert sich mit dem Ortsfaktor." },
];
function gewichtskraft(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, GEWICHT_1);
    const m = pick(rng, x.m);
    return rechne({
      kontext: x.k, aufgabe: `${x.w} hat die Masse ${zg(m, "kg")}. Rechne mit dem Ortsfaktor ${zg(10, "N/kg", "g")}. Wie groß ist seine Gewichtskraft?`,
      gegeben: [G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 10, "N/kg")], gesucht: ["F_G", "Gewichtskraft", "N", { units: ["N", "kg", "N/kg", "J"] }],
      formel: F("F_G = m · g", "m*g", ["F_G", "m", "g"], [{ gleichung: "F_G = m : g", grund: "Die Gewichtskraft ist Masse mal Ortsfaktor, nicht geteilt." }, { gleichung: "F_G = g : m", grund: "Je mehr Masse, desto größer die Gewichtskraft. Die Masse steht im Zähler." }, { gleichung: "m = F_G · g", grund: "Gesucht ist die Gewichtskraft, nicht die Masse. Die Masse ergibt sich aus $F_G$ durch Teilen durch $g$." }], undefined, "Wie viel Kraft wirkt je Kilogramm Masse?"),
      antwort: "Die Gewichtskraft beträgt {wert}.", zusammen: true,
    }, 1, rng);
  }
  if (level === 2) {
    const ort = pick(rng, [{ n: "dem Mond", g: 1.62 }, { n: "dem Mars", g: 3.71 }, { n: "der Erde", g: 9.81 }, { n: "der Venus", g: 8.87 }]);
    const w = pick(rng, [
      { k: "Astronautin", t: "Eine Astronautin", frage: "Welche Masse hat die Astronautin?", m: [55, 60, 65, 70, 75, 80, 90] },
      { k: "Sonde", t: "Eine Landesonde", frage: "Welche Masse hat die Sonde?", m: [150, 200, 250, 300, 400, 500] },
      { k: "Gesteinsbrocken", t: "Ein Gesteinsbrocken", frage: "Welche Masse hat der Gesteinsbrocken?", m: [1, 2, 3, 5, 8, 10, 20] },
      { k: "Marsrover", t: "Ein Marsrover", frage: "Welche Masse hat der Marsrover?", m: [200, 300, 500, 900] },
      { k: "Messgerät", t: "Ein Messgerät", frage: "Welche Masse hat das Messgerät?", m: [5, 10, 15, 20] },
    ]);
    const m = pick(rng, w.m);
    const f = rund(m * ort.g, 4);
    return rechne({
      kontext: w.k, aufgabe: `${w.t} wird auf ${ort.n} gewogen. Die Federwaage zeigt ${zg(f, "N")}, der Ortsfaktor beträgt ${zg(ort.g, "N/kg", "g")}. ${w.frage}`,
      gegeben: [G("F_G", "Gewichtskraft", f, "N"), G("g", "Ortsfaktor", ort.g, "N/kg")], gesucht: ["m", "Masse", "kg", { units: ["kg", "N", "N/kg", "g"], stellen: 3 }],
      formel: F("F_G = m · g", "m*g", ["F_G", "m", "g"], [{ gleichung: "F_G = m : g", grund: "Die Gewichtskraft ist Masse mal Ortsfaktor, nicht geteilt." }, { gleichung: "m = F_G · g", grund: "Du musst durch den Ortsfaktor teilen, nicht malnehmen." }, { gleichung: "F_G = g : m", grund: "Die Gewichtskraft ist Masse mal Ortsfaktor. $g : m$ wäre der Kehrwert der Masse." }], "F_G/g", "Gesucht ist die Masse. Wie stellst du die Formel um?"),
      antwort: "Die Masse beträgt {wert}.",
    }, 2, rng);
  }
  return frage(GEWICHT_FRAGEN, rng);
}
export const dynGewichtskraft: BlockDef = block("dyn-gewichtskraft", gewichtskraft, { 2: "wtr" });

// ---------------------------------------------------------------------------

type Paar = [number, number];
const GLEICH_ADD: { k: string; w: string; a: string; b: string; paare: Paar[] }[] = [
  { k: "Kiste", w: "Zwei Kinder schieben eine Kiste in dieselbe Richtung", a: "Das erste Kind", b: "Das zweite Kind", paare: [[50, 70], [80, 100], [100, 150], [120, 180]] },
  { k: "Boot", w: "Zwei Motoren treiben ein Boot in dieselbe Richtung an", a: "Der linke Motor", b: "Der rechte Motor", paare: [[400, 600], [500, 800], [800, 1200], [1000, 1500]] },
  { k: "Schlitten", w: "Zwei Hunde ziehen einen Schlitten in dieselbe Richtung", a: "Der erste Hund", b: "Der zweite Hund", paare: [[100, 150], [120, 180], [150, 200], [200, 250]] },
  { k: "Auto", w: "Zwei Personen schieben ein liegengebliebenes Auto in dieselbe Richtung an", a: "Die erste Person", b: "Die zweite Person", paare: [[250, 350], [300, 400], [350, 450], [400, 500]] },
  { k: "Wagen", w: "Zwei Kinder ziehen einen Wagen in dieselbe Richtung", a: "Das vordere Kind", b: "Das hintere Kind", paare: [[30, 40], [40, 60], [50, 70], [60, 90]] },
];
const GEGEN_ADD: { k: string; w: string; a: string; b: string; paare: Paar[] }[] = [
  { k: "Tauziehen", w: "Beim Tauziehen ziehen zwei Teams in entgegengesetzte Richtungen", a: "Team A", b: "Team B", paare: [[400, 300], [500, 350], [600, 450], [800, 600]] },
  { k: "Segeln", w: "Ein Segelboot wird vom Wind angetrieben und vom Wasser gebremst", a: "Der Wind", b: "Das Wasser", paare: [[600, 200], [800, 300], [1000, 400], [1200, 500]] },
  { k: "Schieben", w: "Zwei Kinder schieben von entgegengesetzten Seiten an einem Wagen", a: "Das linke Kind", b: "Das rechte Kind", paare: [[200, 150], [250, 180], [300, 200], [350, 250]] },
  { k: "Seil", w: "Zwei Teams ziehen an einem Seil in entgegengesetzte Richtungen", a: "Das eine Team", b: "Das andere Team", paare: [[500, 400], [600, 450], [700, 550], [900, 700]] },
];
const PYTHAGORAS_SZENEN: { k: string; t: (a: string, b: string) => string; paare: Paar[] }[] = [
  { k: "Kiste", t: (a, b) => `Zwei Seile ziehen an einer Kiste, das eine nach Osten mit ${a}, das andere nach Norden mit ${b}.`, paare: [[30, 40], [60, 80], [50, 120], [80, 150]] },
  { k: "Boot", t: (a, b) => `Ein Boot wird vom Motor mit ${a} nach vorn getrieben und vom Wind mit ${b} quer zur Fahrtrichtung geschoben.`, paare: [[300, 400], [600, 800], [900, 1200], [1500, 2000]] },
  { k: "Hängelampe", t: (a, b) => `Ein Ring wird von einem Seil mit ${a} nach rechts und von einem anderen mit ${b} nach oben gezogen.`, paare: [[20, 21], [30, 40], [60, 80], [80, 150]] },
  { k: "Wagen", t: (a, b) => `Ein Wagen wird von einem Kind mit ${a} nach vorn gezogen und von einem anderen mit ${b} rechtwinklig dazu zur Seite.`, paare: [[15, 20], [30, 40], [60, 80], [80, 150]] },
  { k: "Ring", t: (a, b) => `An einem Ring ziehen zwei Seile, eines mit ${a} waagerecht und eines mit ${b} senkrecht nach oben.`, paare: [[50, 120], [90, 120], [120, 160], [150, 200]] },
  { k: "Schlitten", t: (a, b) => `Ein Schlitten wird mit ${a} vorwärts gezogen, während ihn eine seitliche Kraft von ${b} abdrängt.`, paare: [[20, 21], [40, 30], [60, 80], [80, 150]] },
  { k: "Kugel", t: (a, b) => `An einer Kugel greifen zwei Kräfte an, eine mit ${a} nach rechts und eine mit ${b} nach oben.`, paare: [[30, 40], [50, 120], [90, 120], [120, 160]] },
  { k: "Segelboot", t: (a, b) => `Ein Segelboot wird mit ${a} vorwärts getrieben und mit ${b} seitlich abgetrieben.`, paare: [[300, 400], [600, 800], [900, 1200], [1200, 1600]] },
];
function kraefteAddieren(level: Level, rng: Rng): Gen {
  if (level === 1) {
    if (rng() < 0.5) {
      const x = pick(rng, GLEICH_ADD);
      const [f1, f2] = pick(rng, x.paare);
      return rechne({
        kontext: x.k, aufgabe: `${x.w}; ${x.a} wirkt mit ${zg(f1, "N")}, ${x.b} mit ${zg(f2, "N")}. Wie groß ist die Gesamtkraft?`,
        gegeben: [G("F₁", "Kraft 1", f1, "N"), G("F₂", "Kraft 2", f2, "N")], gesucht: ["F_res", "Gesamtkraft", "N", { units: ["N", "J", "kg", "m"] }],
        formel: F("F_res = F₁ + F₂", "F₁+F₂", ["F_res", "F₁", "F₂"], [{ gleichung: "F_res = F₁ − F₂", grund: "Beide Kräfte wirken in dieselbe Richtung. Dann addieren sie sich." }, { gleichung: "F_res = F₁ · F₂", grund: "Kräfte in dieselbe Richtung werden addiert, nicht multipliziert." }, { gleichung: "F_res = F₂ − F₁", grund: "Beide Kräfte wirken in dieselbe Richtung. Du musst sie addieren, nicht voneinander abziehen." }], undefined, "Wie wirken zwei Kräfte in dieselbe Richtung?"),
        antwort: "Die Gesamtkraft beträgt {wert}.", zusammen: true,
      }, 1, rng);
    }
    const x = pick(rng, GEGEN_ADD);
    const [f1, f2] = pick(rng, x.paare);
    const [g1, g2] = f1 > f2 ? [f1, f2] : [f2, f1];
    return rechne({
      kontext: x.k, aufgabe: `${x.w}; ${x.a} wirkt mit ${zg(g1, "N")}, ${x.b} mit ${zg(g2, "N")}. Wie groß ist die Gesamtkraft?`,
      gegeben: [G("F₁", "größere Kraft", g1, "N"), G("F₂", "kleinere Kraft", g2, "N")], gesucht: ["F_res", "Gesamtkraft", "N", { units: ["N", "J", "kg", "m"] }],
      formel: F("F_res = F₁ − F₂", "F₁-F₂", ["F_res", "F₁", "F₂"], [{ gleichung: "F_res = F₁ + F₂", grund: "Die Kräfte wirken in entgegengesetzte Richtungen. Dann zieht die kleinere Kraft von der größeren ab." }, { gleichung: "F_res = F₂ − F₁", grund: "Du ziehst die größere Kraft von der kleineren ab. Die Gesamtkraft zeigt in Richtung der größeren Kraft." }, { gleichung: "F_res = F₁ · F₂", grund: "Bei entgegengesetzten Kräften multiplizierst du nicht. Du ziehst die kleinere von der größeren Kraft ab." }], undefined, "Wie wirken zwei Kräfte in entgegengesetzte Richtungen?"),
      antwort: "Die Gesamtkraft beträgt {wert} in Richtung der größeren Kraft.", zusammen: true,
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, PYTHAGORAS_SZENEN);
    const [p, q] = pick(rng, x.paare);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(p, "N"), zg(q, "N"))} Die beiden Kräfte stehen senkrecht aufeinander. Wie groß ist die Gesamtkraft?`,
      gegeben: [G("F₁", "Kraft 1", p, "N"), G("F₂", "Kraft 2", q, "N")], gesucht: ["F_res", "Gesamtkraft", "N", { units: ["N", "J", "kg", "m"] }],
      formel: F("F_res = sqrt(F₁² + F₂²)", "sqrt(F₁^2+F₂^2)", ["F_res", "F₁", "F₂"], [{ gleichung: "F_res = F₁ + F₂", grund: "Bei einem rechten Winkel addierst du nicht die Beträge, sondern rechnest mit dem Satz des Pythagoras." }, { gleichung: "F_res = F₁² + F₂²", grund: "Aus der Summe der Quadrate musst du noch die Wurzel ziehen." }, { gleichung: "F_res = sqrt(F₁ + F₂)", grund: "Unter der Wurzel müssen die Quadrate der Kräfte stehen, nicht die Kräfte selbst." }, { gleichung: "F_res = sqrt(F₁² + F₂² + 2 · F₁ · F₂)", grund: "Das ist die Summe der Quadrate plus das gemischte Glied. Bei senkrechten Kräften entfällt der gemischte Term." }], undefined, "Wo liegt die Gesamtkraft im Rechteck aus den beiden Kräften?"),
      antwort: "Die Gesamtkraft beträgt {wert}.",
    }, 2, rng);
  }
  // Stufe 3: Parallelogramm zeichnen
  const start: [number, number] = [2, 1];
  const a1 = between(rng, 2, 5), b1 = between(rng, 0, 2), a2 = between(rng, 0, 2), b2 = between(rng, 2, 4);
  const je = pick(rng, [2, 5, 10]);
  const masstab = `1 Kästchen entspricht ${groesseMath(String(je), "N")}`;
  const x = pick(rng, [
    { k: "Ring", w: "Zwei Seile ziehen an einem Ring" }, { k: "Kugel", w: "Zwei Kräfte greifen an einer Kugel an" }, { k: "Pfahl", w: "Zwei Zugseile halten einen Pfahl" },
    { k: "Schiff", w: "Zwei Schlepper ziehen ein Schiff" }, { k: "Schlitten", w: "Zwei Seile ziehen an einem Schlitten" }, { k: "Boot", w: "Zwei Leinen halten ein Boot" },
    { k: "Ballon", w: "Zwei Halteseile halten einen Ballon" }, { k: "Karabiner", w: "Zwei Seile ziehen an einem Karabiner" },
  ]);
  const szene: KraftSzene = {
    breite: 10, hoehe: 8, masstab: { je, einheit: "N" }, koerper: [{ art: "kugel", x: start[0], y: start[1], b: 0.8 }],
    pfeile: [{ name: "F_1", von: start, dx: a1, dy: b1, farbe: 1 }, { name: "F_2", von: start, dx: a2, dy: b2, farbe: 3 }], hilfslinien: "parallelogramm", punkte: [start],
  };
  return {
    intro: text(`${x.w}: ${vm("F_1")} mit ${zg(Math.hypot(a1, b1) * je, "N", undefined, 3)} und ${vm("F_2")} mit ${zg(Math.hypot(a2, b2) * je, "N", undefined, 3)}. Die Pfeile sind eingezeichnet.`),
    steps: [schritt(`Zeichne die Ersatzkraft ${vm("F_res")}. Sie beginnt am Angriffspunkt und endet an der Ecke des Parallelogramms.`, [
      { t: "kraftpfeile", szene, draw: gwKraft([{ name: "F_res", von: start, dx: a1 + a2, dy: b1 + b2 }], masstab) },
    ], "Wohin zeigt die Ersatzkraft im Parallelogramm?", `Das Parallelogramm hat die Ecke bei ${a1 + a2} Kästchen nach rechts und ${b1 + b2} nach oben. ${vm("F_res")} zeigt dorthin.`)],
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
      ], "Wie liegen die beiden Teilkräfte zur Ebene?", `${vm("F_H")} liegt auf der Ebene und zeigt bergab, ${vm("F_N")} steht senkrecht auf der Ebene und zeigt in sie hinein. Zusammen ergeben sie wieder ${vm("F_G")}.`)],
      context: x.k,
    };
  }
  if (level === 2) {
    const alpha = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45, 50]);
    const hang = rng() < 0.5;
    const x = pick(rng, [
      { k: "Rampe", t: (a: string) => `Eine Kiste steht auf einer Verladerampe, die um ${a} gegen die Waagerechte geneigt ist.`, fg: [100, 150, 200, 300, 500] },
      { k: "Piste", t: (a: string) => `Ein Skifahrer steht auf einer Piste, die um ${a} gegen die Waagerechte geneigt ist.`, fg: [600, 700, 800, 900] },
      { k: "Schiefe Ebene", t: (a: string) => `Ein Wagen steht auf einer schiefen Ebene, die um ${a} gegen die Waagerechte geneigt ist.`, fg: [20, 30, 40, 50] },
      { k: "Dach", t: (a: string) => `Ein Ball liegt auf einem Dach, das um ${a} gegen die Waagerechte geneigt ist.`, fg: [2, 4, 5, 8, 10] },
      { k: "Rutsche", t: (a: string) => `Ein Kind sitzt auf einer Rutsche, die um ${a} gegen die Waagerechte geneigt ist.`, fg: [200, 250, 300, 400] },
      { k: "Laderampe", t: (a: string) => `Eine Kiste steht auf einer Laderampe, die um ${a} gegen die Waagerechte geneigt ist.`, fg: [80, 100, 120, 150] },
      { k: "Berg", t: (a: string) => `Ein Wanderer steht auf einem Berghang, der um ${a} gegen die Waagerechte geneigt ist.`, fg: [40, 50, 60, 80] },
      { k: "Skipiste", t: (a: string) => `Ein Schlitten steht auf einer Skipiste, die um ${a} gegen die Waagerechte geneigt ist.`, fg: [550, 650, 750, 850] },
    ]);
    const fg = pick(rng, x.fg);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(alpha, "°", "α"))} Die Gewichtskraft beträgt ${zg(fg, "N", "F_G")}. Wie groß ist die ${hang ? "Hangabtriebskraft" : "Normalkraft"}?`,
      gegeben: [G("F_G", "Gewichtskraft", fg, "N"), G("α", "Neigungswinkel", alpha, "°")], gesucht: [hang ? "F_H" : "F_N", hang ? "Hangabtriebskraft" : "Normalkraft", "N", { units: ["N", "kg", "m", "J"] }],
      formel: hang
        ? F("F_H = F_G sin(α)", "F_G*sin(α)", ["F_H", "F_G", "α"], [{ gleichung: "F_H = F_G · cos(α)", grund: "Die Hangabtriebskraft liegt dem Neigungswinkel gegenüber. Dafür brauchst du den Sinus." }, { gleichung: "F_H = F_G + sin(α)", grund: "Die Teilkraft ist die Gewichtskraft mal sin(α), nicht plus." }, { gleichung: "F_H = F_G · α", grund: "Ein Winkel ist kein Faktor. Welche Winkelfunktion verbindet die Gegenkathete mit der Hypotenuse?" }], undefined, "Ist dein Taschenrechner auf Gradmaß (DEG) gestellt?")
        : F("F_N = F_G cos(α)", "F_G*cos(α)", ["F_N", "F_G", "α"], [{ gleichung: "F_N = F_G · sin(α)", grund: "Die Normalkraft liegt neben dem Neigungswinkel. Dafür brauchst du den Kosinus." }, { gleichung: "F_N = F_G + cos(α)", grund: "Die Teilkraft ist die Gewichtskraft mal cos(α), nicht plus." }, { gleichung: "F_N = F_G · α", grund: "Ein Winkel ist kein Faktor. Welche Winkelfunktion verbindet die Ankathete mit der Hypotenuse?" }], undefined, "Ist dein Taschenrechner auf Gradmaß (DEG) gestellt?"),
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
      schritt("Welche Gleichung verbindet die Größen mit dem Neigungswinkel?", [wahl(rng, hang ? fm("F_H = F_G sin(α)") : fm("F_N = F_G cos(α)"), hang
        ? [{ text: fm("cos(α) = F_H : F_G"), grund: "Das ist der Kosinus. Die Hangabtriebskraft liegt dem Winkel gegenüber, also gilt der Sinus." }, { text: fm("sin(α) = F_G : F_H"), grund: "Zähler und Nenner sind vertauscht. Die Gewichtskraft ist die Hypotenuse." }, { text: fm("α = F_H : F_G"), grund: "Der Winkel selbst ist nicht das Verhältnis. Du brauchst den Sinus oder Kosinus." }]
        : [{ text: fm("sin(α) = F_N : F_G"), grund: "Das ist der Sinus. Die Normalkraft liegt neben dem Winkel, also gilt der Kosinus." }, { text: fm("cos(α) = F_G : F_N"), grund: "Zähler und Nenner sind vertauscht. Die Gewichtskraft ist die Hypotenuse." }, { text: fm("α = F_N : F_G"), grund: "Der Winkel selbst ist nicht das Verhältnis. Du brauchst den Kosinus." }])], `Die ${hang ? "Hangabtriebskraft liegt dem Winkel gegenüber" : "Normalkraft liegt neben dem Winkel"}, die Gewichtskraft ist die Hypotenuse.`, `${hang ? "Gegenkathete durch Hypotenuse ist der Sinus." : "Ankathete durch Hypotenuse ist der Kosinus."}`),
      schritt("Berechne den Neigungswinkel in Grad.", [{ t: "groesse", draw: { gap: "groesse", answer: rund(winkel, 6), unit: "°", unitMode: "exact", relTolerance: 0.012, label: "$\\alpha =$", units: ["°", "rad", "N", "m"] } }],
        "Welche Umkehrfunktion gehört zu Sinus und Kosinus, und steht dein Taschenrechner auf Gradmaß (DEG)?", `$\\alpha = ${hang ? "\\arcsin" : "\\arccos"}\\left(\\frac{${dez(fTeil)}}{${dez(fg)}}\\right) = ${dez(rund(winkel, 4))}^{\\circ}$`),
    ],
    context: x.k,
  };
}
export const dynKraefteZerlegen: BlockDef = block("dyn-kraefte-zerlegen", kraefteZerlegen, { 2: "wtr", 3: "wtr" });

// ===========================================================================
// 2.2 Das Trägheitsprinzip

const TRAEGHEIT_1: Frage[] = [
  { kontext: "Bremsen", frage: "Ein Bus bremst plötzlich. Die Fahrgäste kippen nach vorn. Welche Aussage erklärt das?", richtig: "Die Fahrgäste behalten ihre Geschwindigkeit.", falsche: [
    { text: "Eine Kraft schleudert die Fahrgäste nach vorn.", grund: "Nach vorn wirkt keine Kraft. Die Fahrgäste bewegen sich weiter, der Bus bremst." },
    { text: "Die Luft im Bus drückt nach vorn.", grund: "Die Luft bewegt sich mit dem Bus und drückt nicht nach vorn." },
    { text: "Die Fahrgäste werden vom Bus angezogen.", grund: "Der Bus zieht niemanden an. Er wird selbst langsamer." },
    { text: "Die Gewichtskraft zieht sie nach vorn.", grund: "Die Gewichtskraft zeigt senkrecht nach unten, nicht nach vorn." },
    { text: "Die Fahrgäste bekommen beim Bremsen eine Bewegungskraft.", grund: "Eine eigene Bewegungskraft gibt es nicht. Nur die Trägheit erklärt das Weiterbewegen." },
  ], hinweis: "Was passiert mit einem Körper, auf den keine Kraft wirkt?", erklaerung: "Ein Körper behält seinen Bewegungszustand bei, wenn keine resultierende Kraft wirkt (Trägheit). Der Bus wird langsamer, die Fahrgäste nicht." },
  { kontext: "Tischtuch", frage: "Beim Tischtuchversuch wird das Tuch ruckartig weggezogen, das Geschirr bleibt fast stehen. Warum?", richtig: "Das Geschirr ist träge.", falsche: [
    { text: "Das Geschirr ist zu schwer, um sich zu bewegen.", grund: "Auch schweres Geschirr würde mitgehen, wenn die Reibung lange genug wirkt." },
    { text: "Das Tischtuch ist glatter als das Geschirr.", grund: "Glätte allein bewegt nichts. Entscheidend ist die kurze Reibungszeit." },
    { text: "Die Luft hält das Geschirr fest.", grund: "Die Luft hält kein Geschirr fest. Es bleibt wegen seiner Trägheit liegen." },
    { text: "Das Geschirr klebt am Tisch.", grund: "Es klebt nicht. Die Reibung des Tuchs wirkt nur einen Augenblick." },
    { text: "Die Gewichtskraft verhindert jede Bewegung.", grund: "Die Gewichtskraft wirkt senkrecht nach unten und bremst keine waagerechte Bewegung." },
  ], hinweis: "Wie lange wirkt die Reibungskraft des Tuchs auf das Geschirr?", erklaerung: "Die Reibungskraft wirkt nur kurz, deshalb bleibt die Geschwindigkeit des Geschirrs fast null. Es ist träge." },
  { kontext: "Anfahren", frage: "Ein Zug fährt an. Eine Kugel auf dem Boden des Wagens rollt scheinbar nach hinten. Was stimmt?", richtig: "Die Kugel bleibt in Ruhe.", falsche: [
    { text: "Eine Kraft schiebt die Kugel nach hinten.", grund: "Nach hinten wirkt keine Kraft. Der Wagen fährt unter der Kugel weg." },
    { text: "Die Kugel wird vom Wagen angezogen.", grund: "Der Wagen zieht die Kugel nicht an." },
    { text: "Die Kugel bewegt sich nach hinten, weil sie leichter ist.", grund: "Die Masse entscheidet nicht über die Richtung. Die Kugel bleibt einfach in Ruhe." },
    { text: "Die Gewichtskraft zieht sie nach hinten.", grund: "Die Gewichtskraft zeigt nach unten, nicht nach hinten." },
    { text: "Die Kugel hat keine Masse.", grund: "Jede Kugel hat Masse. Gerade deshalb bleibt sie in Ruhe." },
  ], hinweis: "Von außen betrachtet: Wer bewegt sich wirklich, die Kugel oder der Wagen?", erklaerung: "Von außen betrachtet bleibt die Kugel zunächst in Ruhe, während der Wagen unter ihr nach vorn fährt." },
  { kontext: "Kurve", frage: "Ein Auto fährt durch eine Linkskurve. Du wirst nach rechts gegen die Tür gedrückt. Was stimmt?", richtig: "Du fährst geradeaus weiter.", falsche: [
    { text: "Eine Kraft nach außen drückt dich gegen die Tür.", grund: "Nach außen wirkt keine Kraft. Du bewegst dich geradeaus, das Auto biegt ab." },
    { text: "Die Luft drückt dich nach rechts.", grund: "Die Luft im Auto bewegt sich mit und drückt dich nicht nach rechts." },
    { text: "Das Auto zieht dich nach rechts.", grund: "Das Auto zieht dich nicht nach rechts. Die Tür schiebt dich nach innen." },
    { text: "Die Fliehkraft ist eine echte Kraft auf dich.", grund: "Eine Fliehkraft als echte Kraft gibt es nicht. Im Auto spürst du nur die Trägheit." },
    { text: "Die Gewichtskraft drückt dich nach rechts.", grund: "Die Gewichtskraft zeigt nach unten, nicht zur Seite." },
  ], hinweis: "Welche Richtung hätte deine Bewegung ohne Kraft?", erklaerung: "Ohne Kraft würdest du geradeaus weiterfahren. Die Kraft der Tür auf dich zeigt nach links zur Kurvenmitte." },
  { kontext: "Hammer", frage: "Du schlägst den Stiel eines Hammers kräftig auf den Boden. Der Hammerkopf sitzt danach fester. Warum?", richtig: "Der Kopf bewegt sich weiter.", falsche: [
    { text: "Der Stiel zieht den Kopf an.", grund: "Der Stiel zieht den Kopf nicht an. Der Kopf rutscht weiter auf den Stiel." },
    { text: "Der Boden drückt den Kopf fest.", grund: "Der Boden berührt nur den Stiel, nicht den Kopf." },
    { text: "Der Kopf wird beim Aufschlagen leichter.", grund: "Die Masse des Kopfes bleibt gleich." },
    { text: "Der Kopf hat beim Aufschlagen keine Masse.", grund: "Der Kopf hat immer Masse. Sie ist der Grund für seine Trägheit." },
    { text: "Die Schlagkraft bleibt im Kopf gespeichert.", grund: "Kraft wird nicht gespeichert. Der Kopf bewegt sich weiter, bis der Stiel ihn bremst." },
  ], hinweis: "Was passiert mit dem Kopf, wenn der Stiel plötzlich stoppt?", erklaerung: "Der Stiel bremst abrupt, der Kopf behält seine Bewegung bei und rutscht weiter auf den Stiel." },
  { kontext: "Münze", frage: "Eine Münze liegt auf einer Karte auf einem Glas. Du schnippst die Karte weg, die Münze fällt ins Glas. Warum?", richtig: "Die Münze bleibt in Ruhe.", falsche: [
    { text: "Die Karte zieht die Münze ins Glas.", grund: "Die Karte wird weggeschnippt. Sie zieht die Münze nicht mit." },
    { text: "Die Luft drückt die Münze ins Glas.", grund: "Die Luft drückt nicht nach unten. Die Gewichtskraft zieht die Münze hinab." },
    { text: "Die Münze wird vom Glas angezogen.", grund: "Das Glas zieht die Münze nicht an." },
    { text: "Die Münze hat keine Gewichtskraft, solange sie liegt.", grund: "Die Gewichtskraft wirkt immer, auch wenn die Münze liegt." },
    { text: "Die Münze wird von der Karte weggeschleudert.", grund: "Die Karte gleitet unter der Münze weg, statt sie zu schleudern." },
  ], hinweis: "Was hält die Münze kurz in Ruhe?", erklaerung: "Die Reibung der Karte wirkt nur kurz. Die Münze behält ihre Ruhe bei und fällt dann senkrecht nach unten." },
  { kontext: "Anfahren im Auto", frage: "Ein Auto fährt an. Du wirst in den Sitz gedrückt. Was stimmt?", richtig: "Du bleibst in Ruhe.", falsche: [
    { text: "Eine Kraft drückt dich nach hinten in den Sitz.", grund: "Nach hinten wirkt keine Kraft. Der Sitz schiebt dich nach vorn." },
    { text: "Die Fliehkraft drückt dich in den Sitz.", grund: "Eine Fliehkraft als echte Kraft gibt es hier nicht." },
    { text: "Die Luft drückt dich nach hinten.", grund: "Die Luft im Auto bewegt sich mit und drückt dich nicht nach hinten." },
    { text: "Das Auto zieht dich nach hinten.", grund: "Das Auto zieht dich nicht. Es beschleunigt nach vorn." },
  ], hinweis: "Wer beschleunigt: du oder das Auto?", erklaerung: "Das Auto beschleunigt nach vorn. Du bleibst kurz in Ruhe, deshalb spürst du den Sitz im Rücken." },
  { kontext: "Flasche im Zug", frage: "Ein Zug bremst sanft. Eine Wasserflasche auf dem Tisch rutscht nach vorn. Warum?", richtig: "Die Flasche behält ihre Geschwindigkeit.", falsche: [
    { text: "Eine Kraft schiebt die Flasche nach vorn.", grund: "Nach vorn wirkt keine Kraft. Die Flasche bewegt sich weiter, der Zug bremst." },
    { text: "Die Flasche wird vom Tisch angestoßen.", grund: "Der Tisch bremst mit dem Zug. Er stößt die Flasche nicht an." },
    { text: "Die Reibung zieht die Flasche nach vorn.", grund: "Reibung bremst, sie zieht nicht nach vorn." },
    { text: "Die Flasche ist leichter geworden.", grund: "Die Masse bleibt gleich. Ihre Trägheit erklärt das Rutschen." },
  ], hinweis: "Was macht die Flasche, während der Zug langsamer wird?", erklaerung: "Die Flasche behält ihre Geschwindigkeit bei. Der Tisch wird mit dem Zug langsamer, deshalb rutscht sie nach vorn." },
];
const TRAEGHEIT_2: Frage[] = [
  { kontext: "Satz Bremsen", situation: "Ein Fahrgast im Bus wird beim Bremsen nach vorn bewegt.", frage: "Welche Begründung ergänzt den Satz richtig? „Der Fahrgast bewegt sich nach vorn, …“", richtig: "weil er seine Geschwindigkeit behält.", falsche: [
    { text: "weil eine Kraft ihn nach vorn zieht.", grund: "Nach vorn wirkt keine Kraft. Der Fahrgast bewegt sich weiter, der Bus bremst." },
    { text: "weil die Luft ihn nach vorn schiebt.", grund: "Die Luft im Bus bewegt sich mit und schiebt ihn nicht nach vorn." },
    { text: "weil der Bus ihn anzieht.", grund: "Der Bus zieht den Fahrgast nicht an." },
    { text: "weil die Gewichtskraft ihn nach vorn zieht.", grund: "Die Gewichtskraft zeigt nach unten, nicht nach vorn." },
  ], hinweis: "Was macht ein Körper ohne Kraft mit seiner Geschwindigkeit?", erklaerung: "Auf den Fahrgast wirkt keine nach vorn gerichtete Kraft. Er behält seine Geschwindigkeit bei, während der Bus langsamer wird." },
  { kontext: "Satz Rollen", situation: "Eine Kugel rollt auf einer sehr glatten, waagerechten Eisfläche lange weiter.", frage: "Welche Begründung ergänzt den Satz richtig? „Die Kugel rollt lange weiter, …“", richtig: "weil kaum eine bremsende Kraft wirkt.", falsche: [
    { text: "weil eine Kraft sie vorwärts treibt.", grund: "Vorwärts treibt sie keine Kraft. Ohne bremsende Kraft bleibt die Geschwindigkeit gleich." },
    { text: "weil sie auf dem Eis keine Masse hat.", grund: "Die Kugel hat auch auf dem Eis Masse." },
    { text: "weil Bewegung ohne Kraft nicht möglich ist.", grund: "Gerade ohne Kraft bleibt die Bewegung gleichförmig." },
    { text: "weil das Eis die Kugel anschiebt.", grund: "Das Eis schiebt die Kugel nicht an. Es bremst sie kaum." },
  ], hinweis: "Welche Kräfte wirken waagerecht auf die Kugel?", erklaerung: "Ohne bremsende Kraft bleibt die Geschwindigkeit konstant. Eine Kraft in Bewegungsrichtung ist dafür nicht nötig." },
  { kontext: "Satz Raumsonde", situation: "Eine Raumsonde fliegt im leeren Weltraum mit abgeschaltetem Triebwerk weiter.", frage: "Welche Begründung ergänzt den Satz richtig? „Die Sonde fliegt weiter, …“", richtig: "weil keine Kraft sie bremst.", falsche: [
    { text: "weil das Triebwerk noch nachwirkt.", grund: "Ein abgeschaltetes Triebwerk wirkt nicht nach." },
    { text: "weil die Sonde im Raum keine Trägheit hat.", grund: "Trägheit hat jeder Körper mit Masse, auch im Weltraum." },
    { text: "weil sie ständig eine Kraft nach vorn braucht.", grund: "Eine Kraft braucht sie nur, um die Geschwindigkeit zu ändern." },
    { text: "weil der Weltraum sie vorwärts zieht.", grund: "Der leere Raum zieht nichts an." },
  ], hinweis: "Was ändert Geschwindigkeit: eine Kraft oder ihr Fehlen?", erklaerung: "Ohne Kraft bleibt der Bewegungszustand erhalten (1. newtonsches Axiom). Die Sonde fliegt gleichförmig geradeaus." },
  { kontext: "Satz Ruhe", situation: "Ein schweres Möbelstück steht im Zimmer und lässt sich nur schwer bewegen.", frage: "Welche Begründung ergänzt den Satz richtig? „Das Möbelstück lässt sich schwer in Bewegung setzen, …“", richtig: "weil seine große Masse träge ist.", falsche: [
    { text: "weil es mehr Gewichtskraft hat und deshalb nicht rutscht.", grund: "Die Gewichtskraft wirkt nach unten. Entscheidend ist die träge Masse." },
    { text: "weil große Körper nie beschleunigt werden können.", grund: "Auch große Körper lassen sich beschleunigen, nur braucht es mehr Kraft." },
    { text: "weil es der Boden festhält.", grund: "Der Boden hält es nicht fest. Du musst gegen seine Trägheit anschieben." },
    { text: "weil Ruhe ein stabiler Zustand ist, der Kraft kostet.", grund: "Ruhe kostet keine Kraft. Die Masse macht das Anschieben schwer." },
  ], hinweis: "Wofür ist die Masse ein Maß?", erklaerung: "Die träge Masse bestimmt, wie stark ein Körper einer Änderung seiner Geschwindigkeit widersteht." },
  { kontext: "Satz Kopf", situation: "Beim Joggen bleibst du abrupt vor einer Pfütze stehen, dein Oberkörper kippt nach vorn.", frage: "Welche Begründung ergänzt den Satz richtig? „Der Oberkörper kippt nach vorn, …“", richtig: "weil der Oberkörper weiterkippt.", falsche: [
    { text: "weil der Oberkörper schwerer ist als die Beine.", grund: "Das Gewicht allein kippt nicht. Die Füße werden gebremst, der Oberkörper nicht." },
    { text: "weil dich eine Kraft nach vorn zieht.", grund: "Nach vorn zieht dich keine Kraft." },
    { text: "weil die Luft dich nach vorn drückt.", grund: "Die Luft drückt dich beim Stehen nicht nach vorn." },
    { text: "weil die Erde dich nach vorn zieht.", grund: "Die Erde zieht nach unten, nicht nach vorn." },
  ], hinweis: "Welcher Teil des Körpers wird durch den Boden gebremst?", erklaerung: "Die Füße werden vom Boden gebremst. Der Oberkörper ist träge und bewegt sich zunächst unverändert weiter." },
  { kontext: "Satz Wäsche", situation: "Eine Wäschetrommel schleudert Wasser aus nasser Wäsche heraus.", frage: "Welche Begründung ergänzt den Satz richtig? „Das Wasser verlässt die Trommel, …“", richtig: "weil es geradeaus weiterfliegt.", falsche: [
    { text: "weil eine Kraft vom Zentrum aus es nach außen drückt.", grund: "Nach außen drückt keine Kraft. Das Wasser fliegt geradeaus weiter." },
    { text: "weil Wasser leichter ist als Wäsche.", grund: "Die Dichte entscheidet nicht. Die Trommel hält die Wäsche auf der Kreisbahn, das Wasser nicht." },
    { text: "weil die Trommel das Wasser ansaugt.", grund: "Die Trommel saugt nichts an. Ihre Löcher lassen das Wasser geradeaus fliegen." },
    { text: "weil das Wasser eine Fliehkraft hat.", grund: "Eine Fliehkraft als echte Kraft gibt es nicht." },
  ], hinweis: "Was würde ein Wassertropfen ohne Kraft tun?", erklaerung: "Der Tropfen behält seine Richtung bei. Die Wäsche wird von der Trommel auf die Kreisbahn gezwungen, der Tropfen nicht." },
  { kontext: "Satz Rucksack", situation: "Ein Rucksack liegt auf dem Rücksitz. Beim Bremsen rutscht er nach vorn.", frage: "Welche Begründung ergänzt den Satz richtig? „Der Rucksack rutscht nach vorn, …“", richtig: "weil er seine Geschwindigkeit behält.", falsche: [
    { text: "weil eine Kraft ihn nach vorn schiebt.", grund: "Nach vorn wirkt keine Kraft. Der Rucksack bewegt sich weiter, das Auto bremst." },
    { text: "weil der Sitz ihn nach vorn drückt.", grund: "Der Sitz bremst mit dem Auto. Er drückt den Rucksack nicht nach vorn." },
    { text: "weil der Rucksack leichter ist als das Auto.", grund: "Die Masse allein erklärt die Richtung nicht. Die Trägheit hält ihn in Bewegung." },
    { text: "weil die Reibung ihn nach vorn zieht.", grund: "Reibung bremst, sie zieht nicht nach vorn." },
  ], hinweis: "Wer wird langsamer: der Rucksack oder das Auto?", erklaerung: "Das Auto wird langsamer, der Rucksack behält seine Geschwindigkeit. Deshalb rutscht er nach vorn." },
  { kontext: "Satz Tasse", situation: "Eine Tasse steht auf dem Tisch im Zug. Beim Anfahren rutscht sie nach hinten.", frage: "Welche Begründung ergänzt den Satz richtig? „Die Tasse rutscht nach hinten, …“", richtig: "weil sie in Ruhe bleibt.", falsche: [
    { text: "weil eine Kraft sie nach hinten schiebt.", grund: "Nach hinten wirkt keine Kraft. Der Zug fährt unter der Tasse weg." },
    { text: "weil der Tisch sie nach hinten zieht.", grund: "Der Tisch zieht die Tasse nicht. Er beschleunigt mit dem Zug nach vorn." },
    { text: "weil sie schwerer ist als der Tisch.", grund: "Das Gewicht entscheidet nicht über die Richtung." },
    { text: "weil die Luft sie nach hinten drückt.", grund: "Die Luft im Zug bewegt sich mit und drückt die Tasse nicht nach hinten." },
  ], hinweis: "Wer beschleunigt: die Tasse oder der Zug?", erklaerung: "Der Zug fährt nach vorn, die Tasse bleibt kurz in Ruhe. Vom Zug aus sieht es aus, als würde sie nach hinten rutschen." },
];
const TRAEGHEIT_3: Frage[] = [
  { kontext: "Kraft nötig", frage: "Mia sagt: „Damit ein Wagen sich gleichmäßig bewegt, muss ständig eine Kraft in Bewegungsrichtung wirken.“ Was entgegnest du?", richtig: "Das stimmt nicht: Ohne Kraft bleibt die Geschwindigkeit gleich.", falsche: [
    { text: "Das stimmt: Ohne Kraft bleibt jeder Körper sofort stehen.", grund: "Ohne Kraft bleibt die Geschwindigkeit gleich, der Körper bleibt nicht stehen." },
    { text: "Das stimmt nur im leeren Raum.", grund: "Das erste newtonsche Axiom gilt überall, auch auf der Straße." },
    { text: "Das stimmt nur für leichte Körper.", grund: "Die Masse ändert nichts daran, dass keine Kraft zum Weiterfahren nötig ist." },
    { text: "Das stimmt, aber die Kraft ist nach hinten gerichtet.", grund: "Auch eine Kraft nach hinten wäre zum gleichmäßigen Fahren nicht nötig." },
  ], hinweis: "Was passiert mit einem Körper, auf den die Kräfte sich aufheben?", erklaerung: "Das 1. newtonsche Axiom: Ohne resultierende Kraft bleibt der Bewegungszustand erhalten. Auf der Straße gleicht die Antriebskraft nur die Reibung aus." },
  { kontext: "Stehen bleiben", frage: "Ben sagt: „Ein rollender Ball bleibt irgendwann stehen, weil seine Bewegungskraft aufgebraucht ist.“ Was ist richtig?", richtig: "Die Reibung bremst den Ball.", falsche: [
    { text: "Ben hat recht: Die Bewegungskraft nimmt ab.", grund: "Eine Bewegungskraft gibt es nicht. Die Reibung bremst den Ball." },
    { text: "Der Ball wird leichter und bleibt deshalb stehen.", grund: "Die Masse bleibt gleich. Die Reibung hält ihn an." },
    { text: "Die Gewichtskraft bremst den Ball.", grund: "Die Gewichtskraft wirkt nach unten und bremst keine waagerechte Bewegung." },
    { text: "Die Trägheit bremst den Ball.", grund: "Trägheit hält die Bewegung aufrecht, sie bremst nicht." },
  ], hinweis: "Welche Kraft wirkt entgegen der Bewegung des Balls?", erklaerung: "Die Reibung (und der Luftwiderstand) bremsen den Ball. Ohne sie würde er mit gleichbleibender Geschwindigkeit weiterrollen." },
  { kontext: "Ruhe", frage: "Jonas sagt: „Auf ein Buch auf dem Tisch wirkt keine Kraft, weil es ruht.“ Was stimmt?", richtig: "Gewichtskraft und Normalkraft heben sich auf.", falsche: [
    { text: "Jonas hat recht: Ruhe heißt keine Kraft.", grund: "Ruhe heißt nur, dass sich die Kräfte aufheben, nicht dass keine wirkt." },
    { text: "Es wirkt nur die Gewichtskraft, der Tisch übt keine Kraft aus.", grund: "Der Tisch drückt mit der Normalkraft nach oben, sonst würde das Buch fallen." },
    { text: "Es wirkt nur die Normalkraft.", grund: "Ohne Gewichtskraft gäbe es keine Normalkraft." },
    { text: "Es wirken die Gewichtskraft und eine Bewegungskraft.", grund: "Eine Bewegungskraft gibt es nicht." },
  ], hinweis: "Bedeutet Ruhe, dass keine Kräfte wirken?", erklaerung: "Das Buch ruht, weil die resultierende Kraft null ist: Die Gewichtskraft nach unten und die Normalkraft nach oben sind gleich groß." },
  { kontext: "Schwer", frage: "Eine schwere Kugel und eine leichte Kugel rollen auf einer sehr glatten Eisbahn mit gleicher Geschwindigkeit. Welche Aussage stimmt?", richtig: "Beide behalten ihre Geschwindigkeit bei.", falsche: [
    { text: "Die schwere Kugel rollt immer weiter, die leichte bleibt sofort stehen.", grund: "Ohne Kraft bleiben beide gleich schnell. Reibung bremst beide." },
    { text: "Die leichte Kugel behält ihre Geschwindigkeit nicht bei.", grund: "Auch die leichte Kugel behält sie ohne Kraft bei." },
    { text: "Beide bleiben sofort stehen, weil es Reibung gibt.", grund: "Auf einer sehr glatten Eisbahn ist die Reibung fast null." },
    { text: "Die Trägheit hängt nicht von der Masse ab.", grund: "Die Masse ist das Maß für die Trägheit." },
  ], hinweis: "Wofür ist die Masse ein Maß?", erklaerung: "Ohne Kraft ändert sich die Geschwindigkeit nicht. Eine größere Masse ist träger und braucht für dieselbe Geschwindigkeitsänderung mehr Kraft." },
  { kontext: "Satellit", frage: "Lena sagt: „Ein Satellit muss immer weiter angetrieben werden, sonst fällt er herunter.“ Was ist richtig?", richtig: "Im Orbit wirkt nur die Gewichtskraft.", falsche: [
    { text: "Lena hat recht: Ohne Antrieb stürzt er sofort ab.", grund: "Seine seitliche Geschwindigkeit bleibt erhalten. Deshalb fällt er an der Erde vorbei." },
    { text: "Im Orbit wirkt keine Kraft auf den Satelliten.", grund: "Die Gewichtskraft der Erde wirkt auch im Orbit." },
    { text: "Der Satellit wird vom Weltraum getragen.", grund: "Der leere Raum trägt nichts." },
    { text: "Die Fliehkraft hält ihn im Orbit.", grund: "Eine Fliehkraft als echte Kraft gibt es nicht. Die Gewichtskraft biegt die Bahn." },
  ], hinweis: "Wie bleibt seine Bahngeschwindigkeit erhalten?", erklaerung: "Ohne Luftwiderstand bleibt die Bahngeschwindigkeit erhalten. Die Gewichtskraft biegt die Bahn zur Kreisbahn." },
  { kontext: "Puck", frage: "Ein Puck gleitet auf einer waagerechten Eisfläche. Welche Kraft hält ihn in Bewegung?", richtig: "Ohne Reibung gleitet er gleichförmig weiter.", falsche: [
    { text: "Die Kraft des Schlags wirkt dauerhaft weiter.", grund: "Der Schlag wirkt nur kurz. Danach bewegt sich der Puck ohne Kraft weiter." },
    { text: "Eine Bewegungskraft hält ihn in Fahrt.", grund: "Eine Bewegungskraft gibt es nicht." },
    { text: "Die Gewichtskraft schiebt ihn vorwärts.", grund: "Die Gewichtskraft wirkt nach unten, nicht vorwärts." },
    { text: "Die Trägheit treibt ihn an.", grund: "Trägheit ist keine Kraft, sie hält nur den Bewegungszustand." },
  ], hinweis: "Wirkt nach dem Schlag noch eine Kraft in Fahrtrichtung?", erklaerung: "Nach dem Schlag wirkt waagerecht keine Kraft mehr. Der Puck gleitet mit gleichbleibender Geschwindigkeit weiter." },
  { kontext: "Gleiche Kisten", frage: "Zwei gleiche Kisten stehen auf einem glatten Boden. Du schiebst beide mit derselben Kraft an. Was stimmt?", richtig: "Beide beschleunigen gleich stark, weil ihre Massen gleich sind.", falsche: [
    { text: "Die schwerere Kiste beschleunigt stärker.", grund: "Die Kisten sind gleich schwer. Bei gleicher Kraft ist die Beschleunigung gleich." },
    { text: "Die vordere Kiste beschleunigt stärker, weil sie weiter vorn steht.", grund: "Die Position ändert die Beschleunigung nicht." },
    { text: "Keine Kiste beschleunigt, weil der Boden glatt ist.", grund: "Ein glatter Boden bremst kaum. Die Kraft beschleunigt die Kisten." },
    { text: "Die Kiste mit mehr Luftwiderstand beschleunigt stärker.", grund: "Mehr Luftwiderstand bremst, er beschleunigt nicht." },
  ], hinweis: "Wie hängen Kraft, Masse und Beschleunigung zusammen?", erklaerung: "Bei gleicher Kraft und gleicher Masse ist auch die Beschleunigung gleich: F = m · a." },
  { kontext: "Konstante Fahrt", frage: "Ein Auto fährt mit konstanter Geschwindigkeit auf gerader Straße. Wie groß ist die resultierende Kraft?", richtig: "Null, weil die Kräfte sich aufheben.", falsche: [
    { text: "So groß wie die Antriebskraft.", grund: "Die Reibung wirkt entgegen und hebt die Antriebskraft auf." },
    { text: "So groß wie die Gewichtskraft.", grund: "Die Gewichtskraft wird von der Normalkraft aufgehoben." },
    { text: "Größer als null. Sonst würde das Auto stehen bleiben.", grund: "Gleichförmige Bewegung braucht keine resultierende Kraft." },
    { text: "Das lässt sich ohne die Masse nicht sagen.", grund: "Die Masse ist nicht nötig. Entscheidend ist, dass sich die Kräfte aufheben." },
  ], hinweis: "Was bedeutet konstante Geschwindigkeit für die resultierende Kraft?", erklaerung: "Bei konstanter Geschwindigkeit ist die resultierende Kraft null. Antriebskraft und Reibung sind gleich groß und entgegengesetzt." },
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
      { k: "Kiste", t: (m: string, d: string) => `Auf einer Kiste mit der Masse ${m} drückt ein Kind mit ${d} nach unten.`, m: [8, 10, 12, 15, 20], d: [20, 30, 40, 50] },
      { k: "Buch", t: (m: string, d: string) => `Auf einem Buch mit der Masse ${m} liegt ein zweites Buch und drückt mit ${d} nach unten.`, m: [0.5, 0.8, 1, 1.2], d: [2, 3, 4, 5] },
      { k: "Eimer", t: (m: string, d: string) => `Auf dem Deckel eines Eimers mit der Masse ${m} steht eine Flasche und drückt mit ${d} nach unten.`, m: [2, 3, 4, 5], d: [5, 8, 10, 12] },
      { k: "Kasten", t: (m: string, d: string) => `Auf einem Kasten mit der Masse ${m} kniet eine Person und drückt mit ${d} nach unten.`, m: [10, 12, 15, 20], d: [400, 500, 600, 700] },
      { k: "Schrank", t: (m: string, d: string) => `Auf einem Schrank mit der Masse ${m} liegt ein Koffer und drückt mit ${d} nach unten.`, m: [30, 40, 50, 60], d: [50, 80, 100, 120] },
      { k: "Werkbank", t: (m: string, d: string) => `Auf einer Werkbank mit der Masse ${m} liegt ein Schraubstock und drückt mit ${d} nach unten.`, m: [20, 25, 30, 40], d: [100, 150, 200, 250] },
      { k: "Tisch", t: (m: string, d: string) => `Auf einem Tisch mit der Masse ${m} steht ein Karton und drückt mit ${d} nach unten.`, m: [12, 15, 18, 20], d: [30, 40, 50, 60] },
      { k: "Regal", t: (m: string, d: string) => `Auf einem Regal mit der Masse ${m} steht ein Blumenkübel und drückt mit ${d} nach unten.`, m: [6, 8, 10, 12], d: [40, 60, 80, 100] },
    ]);
    const m = pick(rng, x.m);
    const fd = pick(rng, x.d);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(m, "kg"), zg(fd, "N"))} Rechne mit dem Ortsfaktor ${zg(10, "N/kg", "g")}. Wie groß ist die Normalkraft des Untergrunds?`,
      gegeben: [G("m", "Masse", m, "kg"), G("F_d", "drückende Kraft", fd, "N"), G("g", "Ortsfaktor", 10, "N/kg")], gesucht: ["F_N", "Normalkraft", "N", { units: ["N", "kg", "N/kg", "J"] }],
      formel: F("F_N = m · g + F_d", "m*g+F_d", ["F_N", "m", "g", "F_d"], [{ gleichung: "F_N = m · g − F_d", grund: "Die drückende Kraft kommt zur Gewichtskraft dazu, sie zieht nicht ab." }, { gleichung: "F_N = F_d", grund: "Der Untergrund trägt auch das Gewicht des Körpers, nicht nur die drückende Kraft." }, { gleichung: "F_N = m · g · F_d", grund: "Gewicht und drückende Kraft addieren sich, sie werden nicht multipliziert." }], undefined, "Was muss der Untergrund außer dem Gewicht noch tragen?"),
      antwort: "Die Normalkraft beträgt {wert}.", zusammen: true,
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
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(fa, einheit), zg(f1, einheit))} Wie groß ist ${x.a2}?`,
      gegeben: [G("F_A", x.fa, fa, einheit), G("F_1", x.n1, f1, einheit)], gesucht: ["F_2", x.n2, einheit, { units: [einheit, "kg", "m/s", "J"] }],
      formel: F("F_2 = F_A − F_1", "F_A-F_1", ["F_2", "F_A", "F_1"], [{ gleichung: "F_2 = F_A + F_1", grund: "Bei konstanter Geschwindigkeit ist die Antriebskraft so groß wie alle bremsenden Kräfte zusammen. Du musst abziehen." }, { gleichung: "F_2 = F_1 − F_A", grund: "Die Antriebskraft ist die größere Kraft. Ziehe die bekannte bremsende Kraft von ihr ab." }, { gleichung: "F_2 = F_A · F_1", grund: "Bei konstanter Geschwindigkeit heben sich die Kräfte auf. Du musst abziehen, nicht multiplizieren." }], undefined, "Was heißt konstante Geschwindigkeit für die Kräfte?"),
      antwort: "Die gesuchte Kraft beträgt {wert}.",
    }, 2, rng);
  }
  // Stufe 3: Fahrzeug am Berg, bergauf mit Antrieb, bergab mit Bremse
  const x = pick(rng, [
    { k: "Auto am Berg", w: "Ein Auto fährt mit gleichbleibender Geschwindigkeit einen Berg hinauf.", modus: "bergauf", luft: [300, 400, 500], rolle: [150, 200, 250], hang: [1000, 1500, 2000] },
    { k: "Radfahrerin am Berg", w: "Eine Radfahrerin fährt mit gleichbleibender Geschwindigkeit eine Steigung hinauf.", modus: "bergauf", luft: [10, 15, 20], rolle: [5, 8, 10], hang: [30, 40, 50, 60] },
    { k: "Lkw am Berg", w: "Ein Lkw fährt mit gleichbleibender Geschwindigkeit eine Steigung hinauf.", modus: "bergauf", luft: [800, 1000, 1200], rolle: [600, 800, 1000], hang: [5000, 8000, 10000] },
    { k: "Bus am Berg", w: "Ein Bus fährt mit gleichbleibender Geschwindigkeit eine Steigung hinauf.", modus: "bergauf", luft: [400, 500, 600], rolle: [200, 250, 300], hang: [2000, 3000, 4000] },
    { k: "Auto bergab", w: "Ein Auto rollt mit gleichbleibender Geschwindigkeit einen Berg hinab und bremst.", modus: "bergab", luft: [100, 150, 200], rolle: [50, 80, 100], hang: [800, 1000, 1200] },
    { k: "Radfahrerin bergab", w: "Eine Radfahrerin rollt mit gleichbleibender Geschwindigkeit einen Berg hinab und bremst.", modus: "bergab", luft: [5, 8, 10], rolle: [3, 5, 6], hang: [40, 50, 60, 70] },
    { k: "Lkw bergab", w: "Ein Lkw rollt mit gleichbleibender Geschwindigkeit einen Berg hinab und bremst.", modus: "bergab", luft: [300, 400, 500], rolle: [200, 300, 400], hang: [3000, 4000, 5000] },
    { k: "Bus bergab", w: "Ein Bus rollt mit gleichbleibender Geschwindigkeit einen Berg hinab und bremst.", modus: "bergab", luft: [200, 250, 300], rolle: [100, 150, 200], hang: [1500, 2000, 2500] },
  ]);
  const luft = pick(rng, x.luft), rolle = pick(rng, x.rolle), hang = pick(rng, x.hang);
  if (x.modus === "bergab") {
    return rechne({
      kontext: x.k, aufgabe: `${x.w} Der Luftwiderstand beträgt ${zg(luft, "N")}, die Rollreibung ${zg(rolle, "N")} und die Hangabtriebskraft ${zg(hang, "N")}. Wie groß muss die Bremskraft sein?`,
      gegeben: [G("F_L", "Luftwiderstand", luft, "N"), G("F_R", "Rollreibung", rolle, "N"), G("F_H", "Hangabtriebskraft", hang, "N")], gesucht: ["F_B", "Bremskraft", "N", { units: ["N", "kg", "m/s", "J"] }],
      formel: F("F_B = F_H − F_L − F_R", "F_H-F_L-F_R", ["F_B", "F_H", "F_L", "F_R"], [{ gleichung: "F_B = F_H + F_L + F_R", grund: "Die Hangabtriebskraft treibt bergab. Luftwiderstand und Reibung bremsen schon, du musst sie abziehen." }, { gleichung: "F_B = F_L + F_R − F_H", grund: "Die Hangabtriebskraft ist größer als die bremsenden Kräfte. Ziehe sie nicht von ihnen ab." }, { gleichung: "F_B = F_H · F_L · F_R", grund: "Kräfte werden nicht multipliziert. Bergab ziehst du die bremsenden Kräfte von der Hangabtriebskraft ab." }], undefined, "Bergab treibt die Hangabtriebskraft. Welche Kraft gleicht den Rest aus?"),
      antwort: "Die Bremskraft beträgt {wert}.",
    }, 3, rng);
  }
  return rechne({
    kontext: x.k, aufgabe: `${x.w} Der Luftwiderstand beträgt ${zg(luft, "N")}, die Rollreibung ${zg(rolle, "N")} und die Hangabtriebskraft ${zg(hang, "N")}. Wie groß muss die Antriebskraft sein?`,
    gegeben: [G("F_L", "Luftwiderstand", luft, "N"), G("F_R", "Rollreibung", rolle, "N"), G("F_H", "Hangabtriebskraft", hang, "N")], gesucht: ["F_A", "Antriebskraft", "N", { units: ["N", "kg", "m/s", "J"] }],
    formel: F("F_A = F_L + F_R + F_H", "F_L+F_R+F_H", ["F_A", "F_L", "F_R", "F_H"], [{ gleichung: "F_A = F_L + F_R", grund: "Am Hang kommt die Hangabtriebskraft dazu, die das Fahrzeug nach unten zieht." }, { gleichung: "F_A = F_L + F_R − F_H", grund: "Die Hangabtriebskraft zeigt bergab, ebenso wie Luftwiderstand und Reibung. Sie muss mitüberwunden werden." }, { gleichung: "F_A = F_L · F_R · F_H", grund: "Kräfte werden nicht multipliziert. Am Berg addierst du Luftwiderstand, Rollreibung und Hangabtriebskraft." }], undefined, "Welchen Kräften hält die Antriebskraft das Gleichgewicht?"),
    antwort: "Die Antriebskraft beträgt {wert}.",
  }, 3, rng);
}
export const dynGleichgewicht: BlockDef = block("dyn-gleichgewicht", gleichgewicht);

// ===========================================================================
// 2.3 Zusammenhang von Kraft, Masse und Beschleunigung

const FMA_1: Zusammenhang[] = [
  { kontext: "F verdoppeln", ursache: (k) => `Ein Wagen wird von einer Kraft beschleunigt. Die Kraft wird ${k}. Die Masse bleibt gleich.`, wirkung: "Was passiert mit der Beschleunigung?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Wie hängt die Beschleunigung von der Kraft ab?", erklaerung: (k, f) => `Aus $a = \\frac{F}{m}$ folgt: Der Faktor ${k} bei $F$ gilt auch für $a$ (Faktor ${f}).` },
  { kontext: "m verdoppeln", ursache: (k) => `Ein Wagen wird von einer gleichbleibenden Kraft beschleunigt. Seine Masse wird ${k}.`, wirkung: "Was passiert mit der Beschleunigung?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Wie hängt die Beschleunigung von der Masse ab?", erklaerung: () => "Aus $a = \\frac{F}{m}$ folgt: Bei gleicher Kraft ist $a$ umgekehrt proportional zu $m$." },
  { kontext: "F Auto", ursache: (k) => `Die Antriebskraft eines Autos wird ${k}. Die Masse des Autos ändert sich nicht.`, wirkung: "Was passiert mit der Beschleunigung?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Wie hängt die Beschleunigung von der Kraft ab?", erklaerung: () => "$a = \\frac{F}{m}$: Bei gleicher Masse wächst $a$ im gleichen Verhältnis wie $F$." },
  { kontext: "m Wagen", ursache: (k) => `Ein Wagen wird zusätzlich beladen, seine Masse wird ${k}. Die Zugkraft bleibt gleich.`, wirkung: "Was passiert mit seiner Beschleunigung?", p: -1, ks: [2, 3, 4], hinweis: "Was bedeutet mehr Masse für die Trägheit?", erklaerung: () => "$a = \\frac{F}{m}$: Die Beschleunigung ändert sich umgekehrt zur Masse." },
  { kontext: "m Rakete", ursache: (k) => `Bei einer Rakete wird die Masse ${k}, während der Schub gleich bleibt.`, wirkung: "Was passiert mit der Beschleunigung?", p: -1, ks: [2, 3, 0.5], hinweis: "Wie hängt die Beschleunigung von der Masse ab?", erklaerung: () => "$a = \\frac{F}{m}$: Bei konstanter Kraft sinkt $a$, wenn $m$ wächst." },
  { kontext: "F halbieren", ursache: (k) => `Die Kraft auf einen Wagen wird ${k}. Die Masse bleibt gleich.`, wirkung: "Was passiert mit der Beschleunigung?", p: 1, ks: [0.5, 2, 3], hinweis: "Wie hängt die Beschleunigung von der Kraft ab?", erklaerung: () => "$a = \\frac{F}{m}$: Bei gleicher Masse ändert sich $a$ im gleichen Verhältnis wie $F$." },
  { kontext: "m vierteln", ursache: (k) => `Die Masse einer Kugel wird ${k}. Die Kraft bleibt gleich.`, wirkung: "Was passiert mit der Beschleunigung?", p: -1, ks: [0.5, 4], hinweis: "Wie hängt die Beschleunigung von der Masse ab?", erklaerung: () => "$a = \\frac{F}{m}$: Eine kleinere Masse wird stärker beschleunigt." },
  { kontext: "m Bus", ursache: (k) => `Ein Bus wird beladen, seine Masse wird ${k}. Der Motor zieht mit gleicher Kraft.`, wirkung: "Was passiert mit der Beschleunigung?", p: -1, ks: [2, 3, 4], hinweis: "Was bedeutet mehr Masse für die Trägheit?", erklaerung: () => "$a = \\frac{F}{m}$: Bei gleicher Kraft sinkt $a$, wenn $m$ wächst." },
];
const FMA_2: Zusammenhang[] = [
  { kontext: "F2 m2", ursache: () => "Die Kraft auf einen Wagen wird verdoppelt und gleichzeitig wird seine Masse verdoppelt.", wirkung: "Was passiert mit der Beschleunigung?", f: () => 1, ks: [2], hinweis: "Wie wirken die Änderungen von Kraft und Masse auf die Beschleunigung?", erklaerung: () => "Der Faktor 2 steht im Zähler (bei $F$) und im Nenner (bei $m$). Er kürzt sich: $a$ bleibt gleich." },
  { kontext: "F4 m2", ursache: () => "Die Kraft auf einen Wagen wird vervierfacht und seine Masse verdoppelt.", wirkung: "Was passiert mit der Beschleunigung?", f: () => 2, ks: [2], hinweis: "Wie verhalten sich die Änderungen von Kraft und Masse zueinander?", erklaerung: () => "Der Faktor ist $\\frac{4}{2} = 2$: Die Beschleunigung verdoppelt sich." },
  { kontext: "F2 m4", ursache: () => "Die Kraft auf einen Wagen wird verdoppelt und seine Masse vervierfacht.", wirkung: "Was passiert mit der Beschleunigung?", f: () => 0.5, ks: [2], hinweis: "Wie verhalten sich die Änderungen von Kraft und Masse zueinander?", erklaerung: () => "Der Faktor ist $\\frac{2}{4} = \\frac{1}{2}$: Die Beschleunigung halbiert sich." },
  { kontext: "F3 m3", ursache: () => "Die Kraft auf ein Auto wird verdreifacht und seine Masse (Beladung) verdreifacht.", wirkung: "Was passiert mit der Beschleunigung?", f: () => 1, ks: [2], hinweis: "Wie ändern sich Kraft und Masse im Vergleich?", erklaerung: () => "Der Faktor 3 kürzt sich: $a = \\frac{3F}{3m} = \\frac{F}{m}$." },
  { kontext: "F4 m4", ursache: () => "Die Kraft auf eine Kugel wird vervierfacht und ihre Masse ebenfalls.", wirkung: "Was passiert mit der Beschleunigung?", f: () => 1, ks: [2], hinweis: "Wie ändern sich Kraft und Masse im Vergleich?", erklaerung: () => "Der Faktor 4 kürzt sich: $a$ bleibt gleich." },
  { kontext: "F3 m2", ursache: () => "Die Kraft auf einen Wagen wird verdreifacht und seine Masse verdoppelt.", wirkung: "Was passiert mit der Beschleunigung?", f: () => 1.5, ks: [2], hinweis: "Wie verhalten sich die Änderungen von Kraft und Masse zueinander?", erklaerung: () => "Der Faktor ist $\\frac{3}{2} = 1{,}5$: Die Beschleunigung wird anderthalbmal so groß." },
  { kontext: "F2 m1", ursache: () => "Eine Kraft wird verdoppelt, die Masse bleibt gleich.", wirkung: "Wie ändert sich die Beschleunigung?", f: () => 2, ks: [2], hinweis: "Wie wirkt eine größere Kraft bei gleicher Masse?", erklaerung: () => "$a$ verdoppelt sich." },
  { kontext: "F1 m2", ursache: () => "Die Masse wird verdoppelt, die Kraft bleibt gleich.", wirkung: "Wie ändert sich die Beschleunigung?", f: () => 0.5, ks: [2], hinweis: "Wie wirkt eine größere Masse bei gleicher Kraft?", erklaerung: () => "$a$ halbiert sich." },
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
        schritt("Trage die Beschleunigungen ein.", [tabelle(["Masse $m$ in $\\mathsf{kg}$", "Beschleunigung $a$ in $\\mathsf{\\frac{m}{s^{2}}}$"], ms.map((m, i) => [[komma(m)], [{ gap: "number", answer: a[i]!, decimal: !Number.isInteger(a[i]!), width: 6 }]]), true)], "Rechne $a = \\frac{F}{m}$ für jede Masse.", ms.map((m, i) => `$m = ${dez(m)}\\,\\mathsf{kg}$: $a = ${dez(a[i]!)}\\,\\mathsf{\\frac{m}{s^{2}}}$`).join("\n")),
        schritt("Welcher Zusammenhang gilt?", [wahl(rng, "Die Beschleunigung ist umgekehrt proportional zur Masse.", [
          { text: "Die Beschleunigung ist proportional zur Masse: Doppelte Masse bedeutet doppelte Beschleunigung.", grund: "In der Tabelle wird $a$ kleiner, wenn $m$ wächst. Das ist das Gegenteil von proportional." },
          { text: "Die Beschleunigung hängt nicht von der Masse ab.", grund: "In der Tabelle sinkt $a$, wenn $m$ wächst. Ein Zusammenhang ist also vorhanden." }, { text: "Die Beschleunigung wächst mit dem Quadrat der Masse.", grund: "Beim Verdoppeln von $m$ wird $a$ halbiert, nicht vervierfacht. Das ist keine quadratische Abhängigkeit." }, { text: "Die Beschleunigung nimmt gleichmäßig um denselben Wert ab, wenn die Masse um denselben Wert wächst.", grund: "Verdoppelt sich $m$, halbiert sich $a$. Der Betrag der Abnahme hängt von $m$ ab, er ist nicht konstant." },
        ])], `Vergleiche $a$ bei $m = ${dez(ms[0]!)}\\,\\mathsf{kg}$ und bei $m = ${dez(ms[1]!)}\\,\\mathsf{kg}$.`, "Das Produkt $m \\cdot a$ ist immer gleich der Kraft. Das ist typisch für eine umgekehrte Proportionalität."),
      ],
      context: x.k,
    };
  }
  const a = Fs.map((f) => rund(f / m0, 4));
  return {
    intro: text(`${x.w} hat die Masse ${zg(m0, "kg")}. Du änderst die Kraft und misst jeweils die Beschleunigung.`),
    steps: [
      schritt("Trage die Beschleunigungen ein.", [tabelle(["Kraft $F$ in $\\mathsf{N}$", "Beschleunigung $a$ in $\\mathsf{\\frac{m}{s^{2}}}$"], Fs.map((f, i) => [[komma(f)], [{ gap: "number", answer: a[i]!, decimal: !Number.isInteger(a[i]!), width: 6 }]]), true)], "Rechne $a = \\frac{F}{m}$ für jede Kraft.", Fs.map((f, i) => `$F = ${dez(f)}\\,\\mathsf{N}$: $a = ${dez(a[i]!)}\\,\\mathsf{\\frac{m}{s^{2}}}$`).join("\n")),
      schritt("Welcher Zusammenhang gilt?", [wahl(rng, "Die Beschleunigung ist proportional zur Kraft.", [
        { text: "Die Beschleunigung ist umgekehrt proportional zur Kraft: Doppelte Kraft bedeutet halbe Beschleunigung.", grund: "In der Tabelle wird $a$ größer, wenn $F$ wächst." },
        { text: "Die Beschleunigung hängt nicht von der Kraft ab.", grund: "In der Tabelle wächst $a$ mit $F$. Ein Zusammenhang ist also vorhanden." }, { text: "Die Beschleunigung wächst mit dem Quadrat der Kraft.", grund: "Beim Verdoppeln von $F$ verdoppelt sich $a$, es vervierfacht sich nicht." }, { text: "Die Beschleunigung nimmt gleichmäßig um denselben Wert zu, wenn die Kraft verdoppelt wird.", grund: "Beim Verdoppeln von $F$ verdoppelt sich $a$. Der Zuwachs ist also nicht konstant, sondern wächst mit $F$." },
      ])], `Vergleiche $a$ bei $F = ${dez(Fs[0]!)}\\,\\mathsf{N}$ und bei $F = ${dez(Fs[1]!)}\\,\\mathsf{N}$.`, "Der Quotient $\\frac{a}{F}$ ist immer derselbe: $a$ ist proportional zu $F$."),
    ],
    context: x.k,
  };
}
export const dynFMaZusammenhang: BlockDef = block("dyn-f-m-a-zusammenhang", fmaZusammenhang, { 3: "wtr" });

// ---------------------------------------------------------------------------

const GRUND_FALSCH = (links: string): GgfraFalsch => [{ gleichung: `${links} = m : a`, grund: "Kraft ist Masse mal Beschleunigung, nicht geteilt." }, { gleichung: `${links} = a : m`, grund: "Die Beschleunigung ist Kraft durch Masse. Für die Kraft musst du malnehmen." }, { gleichung: `${links} = m + a`, grund: "Kraft, Masse und Beschleunigung werden nicht addiert. Die Kraft ist das Produkt aus Masse und Beschleunigung." }];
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
        formel: F("F = m · a", "m*a", ["F", "m", "a"], GRUND_FALSCH("F")), antwort: "Die nötige Kraft beträgt {wert}.", zusammen: true,
      }, 1, rng);
    }
    return rechne({
      kontext: x.k, aufgabe: `${x.w} ${zg(m, "kg")} ${x.t}. Dazu wirkt die Kraft ${zg(f, "N")}. Wie groß ist die Beschleunigung?`,
      gegeben: [G("F", "Kraft", f, "N"), G("m", "Masse", m, "kg")], gesucht: ["a", "Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "N", "kg"] }],
      formel: F("a = F : m", "F/m", ["a", "F", "m"], [{ gleichung: "a = F · m", grund: "Die Beschleunigung ist Kraft durch Masse. Eine größere Masse bedeutet kleinere Beschleunigung." }, { gleichung: "a = m : F", grund: "Zähler und Nenner sind vertauscht." }, { gleichung: "a = F − m", grund: "Kraft und Masse werden nicht voneinander abgezogen. Du teilst die Kraft durch die Masse." }], undefined, "Was macht mehr Masse mit der Trägheit?"),
      antwort: "Die Beschleunigung beträgt {wert}.", zusammen: true,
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
        kontext: x.k, aufgabe: `${x.w} wird mit der Kraft ${zg(f, x.fe)} beschleunigt und erreicht die Beschleunigung ${zg(a, "m/s²")}. Welche Masse hat ${x.w.startsWith("Eine") ? "sie" : "es"}?`,
        gegeben: [G("F", "Kraft", f, x.fe), G("a", "Beschleunigung", a, "m/s²")], gesucht: ["m", "Masse", "kg", { units: ["kg", "g", "N", "m/s²"] }],
        formel: F("m = F : a", "F/a", ["m", "F", "a"], [{ gleichung: "m = F · a", grund: "Die Masse ist Kraft durch Beschleunigung, nicht mal." }, { gleichung: "m = a : F", grund: "Zähler und Nenner sind vertauscht." }, { gleichung: "m = F + a", grund: "Kraft und Beschleunigung werden nicht addiert. Du teilst die Kraft durch die Beschleunigung." }], undefined, "Gesucht ist die Masse. Durch welche Größe teilst du die Kraft?"), antwort: "Die Masse beträgt {wert}.",
      }, 2, rng);
    }
    const y = pick(rng, [
      { k: "Tischtennisball", w: "Ein Tischtennisball", m: [3, 5, 10], f: [0.2, 0.5, 1] }, { k: "Murmel", w: "Eine Murmel", m: [5, 10, 20], f: [0.1, 0.2, 0.5] },
      { k: "Tennisball", w: "Ein Tennisball", m: [50, 60, 100], f: [20, 30, 50] }, { k: "Fußball", w: "Ein Fußball", m: [400, 450, 500], f: [100, 150, 200] },
    ]);
    const m = pick(rng, y.m), f = pick(rng, y.f);
    return rechne({
      kontext: y.k, aufgabe: `${y.w} der Masse ${zg(m, "g")} wird mit der Kraft ${zg(f, "N")} beschleunigt. Wie groß ist die Beschleunigung?`,
      gegeben: [G("F", "Kraft", f, "N"), G("m", "Masse", m, "g")], gesucht: ["a", "Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "N", "kg"] }],
      formel: F("a = F : m", "F/m", ["a", "F", "m"], [{ gleichung: "a = F · m", grund: "Die Beschleunigung ist Kraft durch Masse. Eine größere Masse bedeutet kleinere Beschleunigung." }, { gleichung: "a = m : F", grund: "Zähler und Nenner sind vertauscht." }, { gleichung: "a = F − m", grund: "Kraft und Masse werden nicht voneinander abgezogen. Du teilst die Kraft durch die Masse." }], undefined, "Gesucht ist die Beschleunigung. Durch welche Größe teilst du die Kraft?"), antwort: "Die Beschleunigung beträgt {wert}.",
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
    kontext: x.k, aufgabe: `${x.w}; das Fahrzeug hat die Masse ${zg(m, "kg")} und fährt von ${zg(v0, "km/h")} auf ${zg(v1, "km/h")} in ${zg(t, "s")}. Zähle Kräfte in Fahrtrichtung positiv. Welche Kraft wirkt dabei im Mittel auf das Fahrzeug?`,
    gegeben: [G("m", "Masse", m, "kg"), G("v₀", "Anfangsgeschwindigkeit", v0, "km/h"), G("v", "Endgeschwindigkeit", v1, "km/h"), G("t", "Zeit", t, "s")], gesucht: ["F", "Kraft", "N", { units: ["N", "kg", "m/s²", "J"] }],
    formel: F("F = m(v − v₀) : t", "m*(v-v₀)/t", ["F", "m", "v", "v₀", "t"], [{ gleichung: "F = m · v : t", grund: "Das Fahrzeug hat schon eine Anfangsgeschwindigkeit. Entscheidend ist die Änderung der Geschwindigkeit." }, { gleichung: "F = (v − v₀) : (m · t)", grund: "Du hast durch die Masse geteilt. Braucht ein schwererer Körper für dieselbe Änderung der Geschwindigkeit mehr oder weniger Kraft?" }, { gleichung: "F = m · (v₀ − v) : t", grund: "Damit vertauschst du Anfangs- und Endgeschwindigkeit. Die Kraft zeigt dann in die falsche Richtung." }], undefined, "Wie berechnest du zuerst die Beschleunigung aus der Geschwindigkeitsänderung?"),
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
  { ausdruck: "W/m²", ergebnis: "kg/s³", falsche: ["kg·m/s³", "kg/(m·s²)", "W·s", "J/m²", "kg·m²/s³"], frage: "Die Intensität hat die Einheit $\\mathsf{\\frac{W}{m^{2}}}$. Welche Einheit ist das in Basiseinheiten?" },
  { ausdruck: "J/kg", ergebnis: "m²/s²", falsche: ["kg·m²/s²", "m/s²", "J·kg", "kg/(m·s²)", "m²/s³"], frage: "Die spezifische Energie hat die Einheit $\\mathsf{\\frac{J}{kg}}$. Welche Einheit ist das in Basiseinheiten?" },
  { ausdruck: "N·m", ergebnis: "kg·m²/s²", falsche: ["N/m", "kg·m/s²", "kg·m²/s³", "J/s", "kg·m/s"], frage: "Das Drehmoment hat die Einheit $\\mathsf{N}\\cdot\\mathsf{m}$. Welche Einheit ist das in Basiseinheiten?" },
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
      formel: F("a = (F_A − F_R) : m", "(F_A-F_R)/m", ["a", "F_A", "F_R", "m"], [{ gleichung: "a = F_A : m", grund: "Die Reibung wirkt entgegen. Beschleunigend ist nur die resultierende Kraft $F_A − F_R$." }, { gleichung: "a = (F_A + F_R) : m", grund: "Die Reibungskraft zeigt der Antriebskraft entgegen. Du musst sie abziehen." }, { gleichung: "a = (F_A − F_R) · m", grund: "Du hast mit der Masse malgenommen. Wird ein schwererer Körper bei gleicher Kraft stärker beschleunigt?" }], undefined, "Welche Kraft beschleunigt den Körper?"),
      antwort: "Die Beschleunigung beträgt {wert}.", zusammen: true,
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, [
      { k: "Auto", t: (m: string, fa: string, a: string) => `Ein Auto der Masse ${m} beschleunigt mit ${a}. Der Motor liefert die Antriebskraft ${fa}.`, m: [800, 1000, 1200, 1500], a: [1, 1.5, 2, 2.5] },
      { k: "Radfahrerin", t: (m: string, fa: string, a: string) => `Eine Radfahrerin samt Fahrrad mit der Masse ${m} beschleunigt mit ${a}. Sie tritt mit der Antriebskraft ${fa}.`, m: [70, 80, 90, 100], a: [0.5, 1, 1.5] },
      { k: "Lastwagen", t: (m: string, fa: string, a: string) => `Ein Lastwagen der Masse ${m} beschleunigt mit ${a}. Der Antrieb erzeugt ${fa}.`, m: [5000, 8000, 10000], a: [0.5, 0.8, 1] },
    ]);
    const m = pick(rng, x.m), a = pick(rng, x.a);
    const fr = pick(rng, x.k === "Radfahrerin" ? [10, 15, 20, 25] : x.k === "Auto" ? [300, 400, 500, 600] : [1000, 1500, 2000]);
    const fa = rund(m * a + fr, 6);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(m, "kg"), zg(fa, "N"), zg(a, "m/s²"))} Wie groß ist die Summe aller Reibungskräfte?`,
      gegeben: [G("F_A", "Antriebskraft", fa, "N"), G("m", "Masse", m, "kg"), G("a", "Beschleunigung", a, "m/s²")], gesucht: ["F_R", "Reibungskraft", "N", { units: ["N", "kg", "m/s²", "J"] }],
      formel: F("a = (F_A − F_R) : m", "(F_A-F_R)/m", ["a", "F_A", "F_R", "m"], [{ gleichung: "a = F_A : m", grund: "Die Reibung wirkt entgegen. Beschleunigend ist nur die resultierende Kraft." }, { gleichung: "a = (F_A + F_R) : m", grund: "Die Reibungskraft zeigt der Antriebskraft entgegen." }, { gleichung: "a = (F_R − F_A) : m", grund: "Damit vertauschst du Antriebs- und Reibungskraft. Beschleunigend ist $F_A − F_R$." }, { gleichung: "a = (F_A − F_R) : (m · t)", grund: "Die Zeit gehört nicht in diese Formel. Die Beschleunigung ist die resultierende Kraft durch die Masse." }], "F_A-m*a", "Gesucht ist die Reibungskraft. Wie stellst du die Formel nach $F_R$ um?"),
      antwort: "Die Reibungskraft beträgt {wert}.",
    }, 2, rng);
  }
  const aufwaerts = rng() < 0.6;
  const x = pick(rng, [
    { k: "Aufzugkabine", w: "Eine Aufzugkabine", m: [200, 300, 400, 500] },
    { k: "Last am Kranseil", w: "Eine Last am Kranseil", m: [200, 300, 400, 500, 800] },
    { k: "Gondel", w: "Eine Gondel", m: [300, 400, 500, 800] },
    { k: "Last am Bauaufzug", w: "Eine Last am Bauaufzug", m: [200, 300, 400, 500] },
    { k: "Lastenaufzug", w: "Ein Lastenaufzug", m: [500, 800, 1000] },
    { k: "Materialseilbahn", w: "Eine Gondel der Materialseilbahn", m: [200, 300, 400, 500] },
    { k: "Bergbahn", w: "Eine Kabine der Bergbahn", m: [300, 400, 500, 800] },
    { k: "Kranhaken", w: "Eine Last am Kranhaken", m: [200, 300, 400, 500, 800] },
  ]);
  const m = pick(rng, x.m);
  const a = pick(rng, [0.5, 1, 1.5, 2]);
  return rechne({
    kontext: x.k, aufgabe: `${x.w} mit der Masse ${zg(m, "kg")} wird am Seil ${aufwaerts ? "nach oben angefahren" : "nach oben gefahren und bremst kurz vor dem Ziel ab"}. Die Beschleunigung beträgt ${aufwaerts ? zg(a, "m/s²") + " nach oben" : zg(a, "m/s²") + " nach unten"}; rechne mit ${zg(9.81, "m/s²", "g")}. Wie groß ist die Seilkraft?`,
    gegeben: [G("m", "Masse", m, "kg"), G("g", "Fallbeschleunigung", 9.81, "m/s²"), G("a", "Betrag der Beschleunigung", a, "m/s²")], gesucht: ["F_S", "Seilkraft", "N", { units: ["N", "kg", "m/s²", "J"] }],
    formel: aufwaerts
      ? F("F_S = m · (g + a)", "m*(g+a)", ["F_S", "m", "g", "a"], [{ gleichung: "F_S = m · a", grund: "Das Seil muss auch die Gewichtskraft tragen, nicht nur die Beschleunigung liefern." }, { gleichung: "F_S = m · (g − a)", grund: "Beim Anfahren nach oben muss das Seil mehr als die Gewichtskraft aufbringen. Du musst $a$ zu $g$ addieren." }, { gleichung: "F_S = m · g · a", grund: "Gewichtskraft und Beschleunigungskraft werden nicht multipliziert. Das Seil trägt $m \\cdot g$ und liefert zusätzlich $m \\cdot a$." }], undefined, "Welche Kräfte muss das Seil beim Anfahren tragen?")
      : F("F_S = m · (g − a)", "m*(g-a)", ["F_S", "m", "g", "a"], [{ gleichung: "F_S = m · (g + a)", grund: "Beim Abbremsen nach oben zeigt die Beschleunigung nach unten. Das Seil muss dann weniger als die Gewichtskraft tragen." }, { gleichung: "F_S = m · a", grund: "Das Seil muss auch die Gewichtskraft tragen." }, { gleichung: "F_S = m · g · a", grund: "Gewichtskraft und Beschleunigungskraft werden nicht multipliziert. Das Seil trägt $m \\cdot g$ und liefert zusätzlich $m \\cdot a$." }], undefined, "Welche Richtung hat die Beschleunigung, wenn das Seil nach oben abbremst?"),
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
    const gen = rechne({
      kontext: x.k, aufgabe: `${x.w} wird beschleunigt; im F-a-Diagramm liegt ein Messpunkt bei ${zg(a, "m/s²", "a")} und ${zg(f, "N", "F")}. Die Messpunkte liegen auf einer Geraden durch den Ursprung. Wie groß ist die Masse?`,
      gegeben: [G("F", "Kraft", f, "N"), G("a", "Beschleunigung", a, "m/s²")], gesucht: ["m", "Masse", "kg", { units: ["kg", "N", "m/s²", "g"] }],
      formel: F("m = F : a", "F/a", ["m", "F", "a"], [{ gleichung: "m = a : F", grund: "Zähler und Nenner sind vertauscht. Die Masse ist Kraft durch Beschleunigung." }, { gleichung: "m = F · a", grund: "Die Masse ist Kraft durch Beschleunigung, nicht Kraft mal Beschleunigung." }, { gleichung: "m = F − a", grund: "Kraft und Beschleunigung werden nicht voneinander abgezogen. Du teilst die Kraft durch die Beschleunigung." }], undefined, "Was folgt aus $F = m \\cdot a$ für die Steigung im F-a-Diagramm?"),
      antwort: "Die Masse beträgt {wert}.", zusammen: true,
    }, 1, rng);
    gen.steps[0]!.content.unshift({
      t: "coord", xMin: 0, yMin: 0, xMax: Math.max(2, Math.ceil(a * 1.6)), yMax: Math.max(2, Math.ceil(f * 1.6)),
      xLabel: "$a$ in $\\mathsf{\\frac{m}{s^{2}}}$", yLabel: "$F$ in $\\mathsf{N}$",
      graphs: [{ fn: `${m}*x` }], dots: [[a, f]],
    });
    return gen;
  }
  const lauf = level === 3;
  const m = pick(rng, lauf ? [3, 4, 5] : [1, 2, 4, 5]);
  const fR = pick(rng, [1, 2, 3]);
  const mr = messreihe({
    aufgabe: `${x.w} wird mit verschiedenen Kräften beschleunigt; du misst die Beschleunigung.${lauf ? " Die Reibung ist nicht ganz zu vernachlässigen." : ""} Bestimme aus den Messwerten die Masse.`, stufe: level === 2 ? 2 : 3,
    x: { symbol: "a", name: "Beschleunigung", einheit: "m·s⁻²" }, y: { symbol: "F", name: "Kraft", einheit: "N" }, xs: [0.5, 1, 1.5, 2, 2.5], modell: lauf ? "linear" : "proportional", params: lauf ? [m, fR] : [m],
    steigung: { einheit: "kg", units: ["kg", "N", "m/s²", "g"] },
    deutung: { frage: "Was bedeutet die Steigung der Ausgleichsgeraden im F-a-Diagramm?", richtig: "Die Steigung ist die Masse des Körpers.", falsch: [
      { text: "Die Steigung ist die Reibungskraft.", grund: "Im Diagramm steht die Kraft über der Beschleunigung. Die Steigung hat die Einheit kg." },
      { text: "Die Steigung ist die Gewichtskraft.", grund: "Die Gewichtskraft hängt von $g$ ab, nicht von der Steigung im F-a-Diagramm." },
      { text: "Die Steigung ist die größte Beschleunigung.", grund: "Die größte Beschleunigung ist ein Punkt auf der waagerechten Achse, keine Steigung." },
    ] },
  }, rng);
  const gen = aus(mr, x.k);
  if (lauf) {
    gen.steps = [...gen.steps, schritt("Die Gerade schneidet die $F$-Achse nicht im Ursprung, sondern bei einem positiven Wert. Was bedeutet der Achsenabschnitt?", [wahl(rng, "Schon ohne Beschleunigung ist eine Kraft nötig.", [
      { text: "Der Körper hat eine Anfangsbeschleunigung.", grund: "Beim Schnittpunkt mit der $F$-Achse ist die Beschleunigung null. Die Beschleunigung steht auf der waagerechten Achse." },
      { text: "Der Achsenabschnitt ist die Masse des Körpers.", grund: "Die Masse ist die Steigung der Geraden, nicht der Schnittpunkt mit der $F$-Achse." },
      { text: "Der Achsenabschnitt ist die Gewichtskraft.", grund: "Die Gewichtskraft zeigt nach unten. Hier geht es um die Kraft, die den Körper beschleunigt." },
      { text: "Der Achsenabschnitt ist ein Messfehler und hat keine Bedeutung.", grund: "Der Wert ist systematisch: Bei $a = 0$ ist schon eine Kraft nötig." },
    ])], "Welche Kraft muss überwunden werden, bevor der Körper beschleunigt wird?", "Für $a = 0$ bleibt $F = F_R$: Die Antriebskraft gleicht gerade die Reibungskraft aus.")];
  }
  return gen;
}
export const dynFaDiagramm: BlockDef = block("dyn-fa-diagramm", faDiagramm);

// ---------------------------------------------------------------------------

const ORTSFAKTOR_1: Frage[] = [
  { kontext: "Zahl", frage: "Der Ortsfaktor auf der Erde ist $9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Welche Aussage stimmt?", richtig: "Sie haben dieselbe Zahl und gleichwertige Einheiten.", falsche: [
    { text: "Die Zahl ist ein Zehntel der Fallbeschleunigung.", grund: "Ortsfaktor und Fallbeschleunigung haben dieselbe Zahl. Die Einheiten sind gleichwertig." },
    { text: "Die Einheiten sind nicht vergleichbar.", grund: "$\\mathsf{\\frac{N}{kg}}$ und $\\mathsf{\\frac{m}{s^{2}}}$ lassen sich ineinander umrechnen." },
    { text: "Der Ortsfaktor ist die Fallbeschleunigung mal die Masse.", grund: "Mal die Masse ergibt sich die Gewichtskraft, nicht der Ortsfaktor." },
    { text: "Die Fallbeschleunigung ist 9,81 N.", grund: "Die Fallbeschleunigung hat die Einheit $\\mathsf{\\frac{m}{s^{2}}}$, nicht N." },
    { text: "Beide Größen haben denselben Namen, aber nichts miteinander zu tun.", grund: "Beide beschreiben dieselbe Wirkung der Erde, nur in verschiedenen Einheiten." },
  ], hinweis: "Welche Einheit setzt du für $\\mathsf{N}$ ein?", erklaerung: "$1\\,\\mathsf{N} = 1\\,\\mathsf{\\frac{kg\\,m}{s^{2}}}$. Damit ist $\\mathsf{\\frac{N}{kg}} = \\mathsf{\\frac{m}{s^{2}}}$." },
  { kontext: "Mond", frage: "Auf dem Mond gilt $g = 1{,}62\\,\\mathsf{\\frac{N}{kg}}$. Was heißt das für die Fallbeschleunigung?", richtig: "Er fällt mit $1{,}62\\,\\mathsf{\\frac{m}{s^{2}}}$.", falsche: [
    { text: "Er hat auf dem Mond die Beschleunigung $9{,}81\\,\\mathsf{\\frac{m}{s^{2}}}$.", grund: "$9{,}81\\,\\mathsf{\\frac{m}{s^{2}}}$ gilt auf der Erde, nicht auf dem Mond." },
    { text: "Er hat auf dem Mond die Beschleunigung $1{,}62\\,\\mathsf{N}$.", grund: "Eine Beschleunigung hat die Einheit $\\mathsf{\\frac{m}{s^{2}}}$, nicht N." },
    { text: "Er fällt auf dem Mond nicht.", grund: "Auch der Mond zieht Körper an, nur schwächer." },
    { text: "Seine Beschleunigung hängt von der Masse ab.", grund: "Beim freien Fall kürzt sich die Masse heraus. Alle Körper fallen gleich schnell." },
    { text: "Er hat die Beschleunigung null.", grund: "Ohne Luftwiderstand wirkt nur die Gewichtskraft, also ist $a = g$." },
  ], hinweis: "Welche Zahl hat der Ortsfaktor im Vergleich zur Fallbeschleunigung?", erklaerung: "Der Ortsfaktor in $\\mathsf{\\frac{N}{kg}}$ ist zahlengleich mit der Fallbeschleunigung in $\\mathsf{\\frac{m}{s^{2}}}$." },
  { kontext: "Herleitung", frage: "Wie kommt man von $F_G = m \\cdot g$ und $F = m \\cdot a$ zur Aussage „$a = g$ beim freien Fall“?", richtig: "Aus $m \\cdot a = m \\cdot g$ folgt $a = g$.", falsche: [
    { text: "Die Masse muss null gesetzt werden.", grund: "Die Masse kürzt sich auf beiden Seiten, sie wird nicht null." },
    { text: "Die Gewichtskraft muss durch die Masse geteilt und dann mit $g$ multipliziert werden.", grund: "Teilen durch die Masse genügt schon: $a = \\frac{m \\cdot g}{m} = g$." },
    { text: "Man setzt $F$ gleich $a$.", grund: "Kraft und Beschleunigung sind verschiedene Größen mit verschiedenen Einheiten." },
    { text: "Beim freien Fall ist $F = 0$.", grund: "Beim freien Fall wirkt die Gewichtskraft, sie ist nicht null." },
    { text: "Man teilt $a$ durch $g$ und erhält 1.", grund: "Gesucht ist $a$, nicht das Verhältnis von $a$ zu $g$." },
  ], hinweis: "Beim freien Fall wirkt nur die Gewichtskraft. Welche Kraft setzt du gleich $m \\cdot a$?", erklaerung: "Die Masse $m$ kürzt sich: $m \\cdot a = m \\cdot g$ liefert $a = g$." },
  { kontext: "Waage", frage: "Eine Federwaage zeigt für einen Körper auf der Erde $19{,}62\\,\\mathsf{N}$. Welche Masse hat er?", richtig: "2 kg", falsche: [
    { text: "19,62 kg", grund: "Die Anzeige ist eine Kraft in N, nicht die Masse in kg." },
    { text: "9,81 kg", grund: "9,81 ist der Ortsfaktor, nicht die Masse." },
    { text: "192 kg", grund: "Teile die Gewichtskraft durch den Ortsfaktor, statt sie mit ihm zu multiplizieren." },
    { text: "0,5 kg", grund: "0,5 kg ist der Kehrwert der richtigen Masse." },
    { text: "20 kg", grund: "20 kg ergäbe eine Gewichtskraft von etwa 196 N." },
  ], hinweis: "Durch welche Größe teilst du die Gewichtskraft?", erklaerung: "Aus $F_G = m \\cdot g$ folgt $m = \\frac{F_G}{g} = 2\\,\\mathsf{kg}$." },
  { kontext: "Mondwaage", frage: "Eine Federwaage zeigt auf dem Mond für einen Körper $16{,}2\\,\\mathsf{N}$. Welche Masse hat er?", richtig: "10 kg", falsche: [
    { text: "16,2 kg", grund: "Die Anzeige ist eine Kraft in N, nicht die Masse in kg." },
    { text: "1,62 kg", grund: "1,62 ist der Ortsfaktor des Mondes, nicht die Masse." },
    { text: "162 kg", grund: "Teile die Gewichtskraft durch den Ortsfaktor, statt sie mit ihm zu multiplizieren." },
    { text: "9,81 kg", grund: "9,81 ist der Ortsfaktor der Erde. Auf dem Mond gilt 1,62." },
  ], hinweis: "Durch welchen Ortsfaktor teilst du die Gewichtskraft?", erklaerung: "Aus $F_G = m \\cdot g$ folgt $m = \\frac{F_G}{g} = \\frac{16{,}2}{1{,}62} = 10\\,\\mathsf{kg}$." },
  { kontext: "Balkenwaage", frage: "Ein Körper hat auf der Erde die Masse 5 kg. Was zeigt eine Balkenwaage auf dem Mond?", richtig: "Dieselbe Masse.", falsche: [
    { text: "Ein Sechstel der Masse, weil der Mond schwächer anzieht.", grund: "Die Balkenwaage misst die Masse, nicht die Gewichtskraft." },
    { text: "Die sechsfache Masse.", grund: "Die Masse ändert sich am Ort nicht." },
    { text: "Die doppelte Masse.", grund: "Die Masse bleibt beim Transport zum Mond gleich." },
    { text: "Keine Anzeige, weil der Mond keine Anziehungskraft hat.", grund: "Der Mond zieht an, nur schwächer als die Erde." },
  ], hinweis: "Was vergleicht eine Balkenwaage: Massen oder Gewichtskräfte?", erklaerung: "Die Balkenwaage zeigt dieselbe Masse, weil die Masse ortsunabhängig ist. Nur die Gewichtskraft wird auf dem Mond kleiner." },
  { kontext: "Astronaut", frage: "Ein Astronaut hat die Masse 80 kg. Was zeigt eine Federwaage auf der Erde?", richtig: "Etwa 785 N", falsche: [
    { text: "80 N", grund: "Die Masse wird mit dem Ortsfaktor multipliziert, nicht einfach übernommen." },
    { text: "8 N", grund: "Teile nicht durch 10, sondern multipliziere mit 9,81." },
    { text: "9,81 N", grund: "9,81 ist der Ortsfaktor, nicht die Gewichtskraft." },
    { text: "785 kg", grund: "Die Federwaage zeigt eine Kraft in N, nicht die Masse in kg." },
  ], hinweis: "Mit welcher Größe multiplizierst du die Masse?", erklaerung: "$F_G = m \\cdot g = 80\\,\\mathsf{kg} \\cdot 9{,}81\\,\\mathsf{\\frac{N}{kg}} \\approx 785\\,\\mathsf{N}$." },
  { kontext: "Einheit", frage: "Welche Einheit hat der Ortsfaktor?", richtig: "$\\mathsf{\\frac{N}{kg}}$", falsche: [
    { text: "$\\mathsf{N}$", grund: "N ist die Einheit der Kraft, nicht des Ortsfaktors." },
    { text: "$\\mathsf{kg}$", grund: "kg ist die Einheit der Masse, nicht des Ortsfaktors." },
    { text: "$\\mathsf{\\frac{m}{s}}$", grund: "$\\mathsf{\\frac{m}{s}}$ ist eine Geschwindigkeit." },
    { text: "$\\mathsf{N \\cdot kg}$", grund: "Der Ortsfaktor ist Kraft je Masse, also geteilt, nicht mal." },
  ], hinweis: "Was gibt der Ortsfaktor je Kilogramm Masse an?", erklaerung: "Der Ortsfaktor hat die Einheit $\\mathsf{\\frac{N}{kg}}$. Mit $1\\,\\mathsf{N} = 1\\,\\mathsf{\\frac{kg\\,m}{s^{2}}}$ ist das gleich $\\mathsf{\\frac{m}{s^{2}}}$." },
];
const ORTSFAKTOR_2: Frage[] = [
  { kontext: "Hammer Feder", frage: "Warum fallen im Vakuum ein schwerer Hammer und eine leichte Feder gleich schnell?", richtig: "Die Masse kürzt sich in $a = \\frac{F_G}{m} = g$ heraus.", falsche: [
    { text: "Weil der Hammer im Vakuum keine Gewichtskraft hat.", grund: "Auch im Vakuum zieht die Erde den Hammer an." },
    { text: "Weil die Erde leichte und schwere Körper gleich stark anzieht.", grund: "Die Erde zieht schwere Körper stärker an. Die Masse kürzt sich erst in $a = \\frac{F_G}{m}$ heraus." },
    { text: "Weil im Vakuum keine Masse wirkt.", grund: "Die Masse bleibt auch im Vakuum erhalten." },
    { text: "Weil die Feder im Vakuum schwerer wird.", grund: "Die Masse der Feder ändert sich im Vakuum nicht." },
    { text: "Weil der Hammer im Vakuum langsamer wird.", grund: "Ohne Luftwiderstand fällt der Hammer mit $a = g$." },
  ], hinweis: "Was setzt du für $F$ in $a = \\frac{F}{m}$ ein?", erklaerung: "Die Masse kürzt sich: $a = \\frac{m \\cdot g}{m} = g$." },
  { kontext: "Zwei Kugeln", frage: "Eine Kugel hat die doppelte Masse einer anderen. Beide werden gleichzeitig losgelassen. Welche Aussage stimmt (ohne Luftwiderstand)?", richtig: "Beide fallen gleich schnell.", falsche: [
    { text: "Die schwere Kugel fällt doppelt so schnell.", grund: "Die doppelte Kraft wirkt auf die doppelte Masse. Die Beschleunigung bleibt gleich." },
    { text: "Die leichte Kugel fällt doppelt so schnell.", grund: "Die leichte Kugel hat weniger Kraft, aber auch weniger Masse. $a$ bleibt gleich." },
    { text: "Die schwere Kugel fällt halb so schnell.", grund: "Wie hängt die Beschleunigung im freien Fall von der Masse ab?" },
    { text: "Die schwere Kugel fällt nur langsamer an.", grund: "Ohne Luftwiderstand gibt es keinen Unterschied beim Fall." },
    { text: "Die leichte Kugel erreicht den Boden zuerst.", grund: "Beide haben dieselbe Fallbeschleunigung $g$." },
  ], hinweis: "Wie ändert sich $F_G$ und wie die Trägheit, wenn die Masse doppelt so groß ist?", erklaerung: "Doppelte Masse bedeutet doppelte Gewichtskraft, aber auch doppelte Trägheit. Die Beschleunigung bleibt $g$." },
  { kontext: "Ortsabhängig", frage: "Warum fallen alle Körper am gleichen Ort gleich schnell, auf dem Mond aber langsamer als auf der Erde?", richtig: "Am gleichen Ort ist $g$ gleich.", falsche: [
    { text: "Auf dem Mond sind die Körper leichter, deshalb fallen sie langsamer.", grund: "Die Masse ändert sich nicht. Der Ortsfaktor des Mondes ist kleiner." },
    { text: "Auf dem Mond gibt es mehr Luft, die bremst.", grund: "Der Mond hat praktisch keine Atmosphäre." },
    { text: "Am gleichen Ort fallen schwere Körper schneller.", grund: "Am gleichen Ort ist $g$ für alle Körper gleich." },
    { text: "Der Mond zieht schwere Körper stärker an.", grund: "Der Mond zieht alle Körper schwächer an als die Erde." },
    { text: "Es gibt keinen Unterschied.", grund: "Der Ortsfaktor auf dem Mond ist deutlich kleiner als auf der Erde." },
  ], hinweis: "Wovon hängt $g$ ab, und wovon nicht?", erklaerung: "Die Fallbeschleunigung ist eine Eigenschaft des Ortes. Auf dem Mond ist sie etwa ein Sechstel der Erdwerte." },
  { kontext: "Impuls", frage: "Ein Stein hat die dreifache Masse eines anderen. Die Gewichtskraft des schweren Steins ist dreimal so groß. Warum fällt er trotzdem nicht schneller?", richtig: "Kraft und Masse wachsen beide dreifach.", falsche: [
    { text: "Weil die Gewichtskraft für den Fall keine Rolle spielt.", grund: "Die Gewichtskraft ist die einzige Kraft beim freien Fall." },
    { text: "Weil Steine aus demselben Material sind.", grund: "Das Material ändert nichts an $a = \\frac{F}{m}$." },
    { text: "Weil die Luft den schweren Stein bremst.", grund: "Ohne Luftwiderstand fällt er genauso schnell wie der leichte." },
    { text: "Weil die Kraft nach unten nur bis zu einem Höchstwert wirkt.", grund: "Die Gewichtskraft wächst mit der Masse, ohne Höchstwert." },
    { text: "Weil der schwere Stein langsamer startet.", grund: "Beide starten aus der Ruhe. Die Beschleunigung ist gleich." },
  ], hinweis: "Wie berechnest du die Beschleunigung aus Kraft und Masse?", erklaerung: "Dreifache Kraft und dreifache Masse ergeben dieselbe Beschleunigung." },
  { kontext: "Fallzeit", frage: "Zwei Körper fallen im Vakuum aus gleicher Höhe. Der eine ist doppelt so schwer. Was gilt für die Fallzeit?", richtig: "Beide brauchen gleich lang.", falsche: [
    { text: "Der schwere Körper braucht halb so lang.", grund: "Die doppelte Masse bringt auch die doppelte Trägheit mit. Die Fallzeit bleibt gleich." },
    { text: "Der leichte Körper braucht halb so lang.", grund: "Beide haben dieselbe Fallbeschleunigung und damit dieselbe Fallzeit." },
    { text: "Der schwere Körper braucht doppelt so lang.", grund: "Die Masse kürzt sich in $a = g$ heraus." },
    { text: "Das lässt sich ohne die Höhe nicht sagen.", grund: "Bei gleicher Höhe und gleichem $g$ ist die Fallzeit gleich, unabhängig von der Masse." },
  ], hinweis: "Welche Beschleunigung haben beide Körper im Vakuum?", erklaerung: "Beide fallen mit $a = g$. Aus gleicher Höhe brauchen sie deshalb gleich lang." },
  { kontext: "Mondanziehung", frage: "Warum ist der Ortsfaktor auf dem Mond kleiner als auf der Erde?", richtig: "Der Mond hat weniger Masse.", falsche: [
    { text: "Der Mond hat keine Anziehungskraft.", grund: "Der Mond zieht Körper an, nur schwächer als die Erde." },
    { text: "Auf dem Mond gibt es keine Luft.", grund: "Die Luft hat mit dem Ortsfaktor nichts zu tun. Er hängt von der Masse des Himmelskörpers ab." },
    { text: "Die Körper sind auf dem Mond leichter.", grund: "Die Masse bleibt gleich. Nur die Gewichtskraft wird kleiner." },
    { text: "Der Mond dreht sich schneller.", grund: "Die Rotation bestimmt nicht den Ortsfaktor." },
  ], hinweis: "Wovon hängt die Anziehungskraft eines Himmelskörpers ab?", erklaerung: "Die Anziehungskraft hängt von der Masse des Himmelskörpers ab. Der Mond hat weniger Masse als die Erde." },
  { kontext: "Fallhöhe", frage: "Ein Körper fällt aus 5 m Höhe. Welche Beschleunigung hat er auf der Erde (ohne Luftwiderstand)?", richtig: "9,81 m/s², unabhängig von seiner Masse.", falsche: [
    { text: "Weniger als 9,81 m/s², weil er schwer ist.", grund: "Eine größere Masse wird stärker angezogen, ist aber auch träger. $a$ bleibt $g$." },
    { text: "Mehr als 9,81 m/s², weil er fällt.", grund: "Die Fallbeschleunigung auf der Erde ist 9,81 m/s²." },
    { text: "0 m/s², weil er noch ruht.", grund: "Direkt nach dem Loslassen wirkt die Gewichtskraft, also ist $a = g$." },
    { text: "Das hängt von der Fallhöhe ab.", grund: "Die Fallbeschleunigung hängt nicht von der Höhe ab, nur die Fallzeit." },
  ], hinweis: "Welche Kraft wirkt beim freien Fall?", erklaerung: "Ohne Luftwiderstand wirkt nur die Gewichtskraft. Daraus folgt $a = g = 9{,}81\\,\\mathsf{\\frac{m}{s^{2}}}$." },
  { kontext: "Kürzen", frage: "Warum kürzt sich die Masse in $a = \\frac{F_G}{m}$?", richtig: "Weil $F_G$ selbst proportional zur Masse ist: $F_G = m \\cdot g$.", falsche: [
    { text: "Weil die Masse immer 1 kg ist.", grund: "Die Masse ist nicht immer 1 kg. Sie kürzt sich, weil sie in Zähler und Nenner steht." },
    { text: "Weil die Gewichtskraft nicht von der Masse abhängt.", grund: "Die Gewichtskraft wächst mit der Masse: $F_G = m \\cdot g$." },
    { text: "Weil man Massen in der Physik weglässt.", grund: "Die Masse wird nicht weggelassen, sie kürzt sich mathematisch heraus." },
    { text: "Weil $a$ nicht von der Masse abhängt, sondern von der Höhe.", grund: "Beim freien Fall hängt $a$ vom Ortsfaktor ab, nicht von der Höhe." },
  ], hinweis: "Was setzt du für $F_G$ in den Bruch ein?", erklaerung: "$a = \\frac{m \\cdot g}{m} = g$. Die Masse steht in Zähler und Nenner und kürzt sich." },
];
const ORTSFAKTOR_3: Frage[] = [
  { kontext: "Luftwiderstand", frage: "Ein Fallschirmspringer fällt mit der Beschleunigung $6\\,\\mathsf{\\frac{m}{s^{2}}}$, also weniger als $g$. Welche Erklärung passt?", richtig: "Der Luftwiderstand wirkt nach oben.", falsche: [
    { text: "Die Gewichtskraft ist kleiner geworden.", grund: "Die Gewichtskraft hängt von Masse und Ortsfaktor ab. Beide bleiben gleich." },
    { text: "Der Springer hat weniger Masse als vorher.", grund: "Die Masse ändert sich beim Fallen nicht." },
    { text: "Die Erde zieht ihn schwächer an.", grund: "Der Ortsfaktor bleibt während des Falls gleich." },
    { text: "Der Luftwiderstand wirkt nach unten.", grund: "Der Luftwiderstand wirkt der Bewegung entgegen, also nach oben." },
    { text: "Die Beschleunigung ist gleich 0, weil er schwebt.", grund: "Er fällt noch beschleunigt. Null wäre erst bei konstanter Geschwindigkeit." },
  ], hinweis: "Was bremst den Fall?", erklaerung: "$a = \\frac{F_G − F_L}{m}$. Je größer der Luftwiderstand $F_L$, desto kleiner $a$." },
  { kontext: "Feder", frage: "Eine Feder und eine Stahlkugel fallen in der Luft. Die Feder fällt langsamer, ihre Beschleunigung ist kleiner als $g$. Warum?", richtig: "Der Luftwiderstand ist im Verhältnis zur kleinen Gewichtskraft groß.", falsche: [
    { text: "Die Feder hat eine kleinere Fallbeschleunigung, weil sie leichter ist.", grund: "Die Fallbeschleunigung hängt nicht von der Masse ab. Der Luftwiderstand bremst die Feder stärker." },
    { text: "Die Erde zieht die Feder schwächer an.", grund: "Die Erde zieht jede Masse mit $F_G = m \\cdot g$ an." },
    { text: "Die Feder hat keine Gewichtskraft.", grund: "Auch die Feder hat eine Gewichtskraft." },
    { text: "Die Stahlkugel fällt im Vakuum schneller als die Feder.", grund: "Im Vakuum fallen beide gleich schnell." },
    { text: "Die Feder fällt langsamer, weil sie weniger Masse hat und damit weniger träge ist.", grund: "Weniger Masse bedeutet weniger Trägheit, das würde den Fall nicht bremsen." },
  ], hinweis: "Welche Kräfte wirken auf die Feder?", erklaerung: "Auf die Feder wirkt zusätzlich eine große Luftwiderstandskraft nach oben. Deshalb ist $F_{res} < F_G$ und $a < g$." },
  { kontext: "Grenzgeschwindigkeit", frage: "Ein Körper fällt in der Luft und erreicht eine konstante Geschwindigkeit. Was gilt dann für die Beschleunigung?", richtig: "Die Beschleunigung ist 0.", falsche: [
    { text: "Die Beschleunigung ist $g$, denn die Gewichtskraft wirkt weiter.", grund: "Bei konstanter Geschwindigkeit ist die resultierende Kraft null." },
    { text: "Die Beschleunigung ist negativ.", grund: "Der Körper fällt weiter mit konstanter Geschwindigkeit, er wird nicht langsamer." },
    { text: "Die Beschleunigung ist größer als $g$.", grund: "Der Luftwiderstand bremst, er beschleunigt nicht zusätzlich." },
    { text: "Die Gewichtskraft ist null.", grund: "Die Gewichtskraft wirkt weiter, sie wird vom Luftwiderstand nur ausgeglichen." },
    { text: "Der Luftwiderstand ist null.", grund: "Bei hoher Geschwindigkeit ist der Luftwiderstand gerade so groß wie die Gewichtskraft." },
  ], hinweis: "Was bedeutet konstante Geschwindigkeit für die Beschleunigung?", erklaerung: "Bei konstanter Geschwindigkeit ist $F_{res} = 0$. Die Gewichtskraft nach unten und der Luftwiderstand nach oben sind gleich groß." },
  { kontext: "Anfang", frage: "Direkt nach dem Loslassen hat ein Fallschirmspringer zunächst die Beschleunigung $g$. Warum wird sie später kleiner?", richtig: "Der Luftwiderstand wächst mit der Geschwindigkeit.", falsche: [
    { text: "Die Gewichtskraft nimmt mit der Fallzeit ab.", grund: "Die Gewichtskraft bleibt während des Falls gleich." },
    { text: "Die Masse des Springers nimmt ab.", grund: "Die Masse ändert sich nicht." },
    { text: "Der Luftwiderstand ist am Anfang am größten.", grund: "Am Anfang ist die Geschwindigkeit klein, also auch der Luftwiderstand." },
    { text: "Der Ortsfaktor ändert sich beim Fallen stark.", grund: "Der Ortsfaktor bleibt in Bodennähe praktisch gleich." },
    { text: "Die Erde zieht ihn weiter unten schwächer an.", grund: "Die Anziehungskraft ändert sich auf dieser Höhe kaum." },
  ], hinweis: "Wovon hängt der Luftwiderstand ab?", erklaerung: "Am Anfang ist die Geschwindigkeit klein, der Luftwiderstand ebenfalls. Mit wachsender Geschwindigkeit wächst der Luftwiderstand und $a$ sinkt." },
  { kontext: "Fallschirm öffnen", frage: "Ein Fallschirm öffnet sich. Was passiert mit der Beschleunigung?", richtig: "Sie wird kleiner.", falsche: [
    { text: "Sie wird größer, weil der Schirm zieht.", grund: "Der Schirm bremst, er beschleunigt nicht zusätzlich nach unten." },
    { text: "Sie bleibt $g$.", grund: "Mit dem Schirm wirkt ein großer Luftwiderstand nach oben." },
    { text: "Sie wird null. Der Schirm bremst.", grund: "Null wird sie erst bei konstanter Geschwindigkeit, nicht sofort." },
    { text: "Sie wird negativ und der Springer steigt auf.", grund: "Der Springer fällt weiter, nur langsamer werdend." },
  ], hinweis: "Welche Kraft kommt beim Öffnen des Schirms hinzu?", erklaerung: "Der Luftwiderstand nach oben wird groß. Die resultierende Kraft nach unten wird kleiner, also auch $a$." },
  { kontext: "Vakuum", frage: "Ein Körper fällt im Vakuum. Wie groß ist seine Beschleunigung?", richtig: "$g$, denn nur die Gewichtskraft wirkt.", falsche: [
    { text: "Kleiner als $g$, weil die Luft fehlt.", grund: "Die Luft bremst sonst. Ohne Luft ist $a$ gerade $g$." },
    { text: "Null, weil nichts bremst.", grund: "Die Gewichtskraft beschleunigt den Körper weiter." },
    { text: "Größer als $g$, weil keine Luft bremst.", grund: "Ohne Luftwiderstand ist $a$ genau $g$, nicht größer." },
    { text: "Das hängt von der Masse ab.", grund: "Im Vakuum kürzt sich die Masse heraus: $a = g$." },
  ], hinweis: "Welche Kräfte wirken im Vakuum?", erklaerung: "Im Vakuum wirkt nur die Gewichtskraft. Aus $F_G = m \\cdot g$ und $F = m \\cdot a$ folgt $a = g$." },
  { kontext: "Grenzkräfte", frage: "Was gilt bei der Grenzgeschwindigkeit für die Kräfte?", richtig: "Beide Kräfte sind gleich groß.", falsche: [
    { text: "Die Gewichtskraft ist größer.", grund: "Dann würde der Körper weiter beschleunigen." },
    { text: "Der Luftwiderstand ist größer.", grund: "Dann würde der Körper langsamer werden." },
    { text: "Es wirkt nur die Gewichtskraft.", grund: "Der Luftwiderstand wirkt immer bei Bewegung in Luft." },
    { text: "Es wirkt keine Kraft.", grund: "Gewichtskraft und Luftwiderstand wirken, sie heben sich nur auf." },
  ], hinweis: "Was bedeutet konstante Geschwindigkeit für die Kräfte?", erklaerung: "Bei der Grenzgeschwindigkeit ist die resultierende Kraft null. Gewichtskraft und Luftwiderstand sind gleich groß und entgegengesetzt." },
  { kontext: "Regentropfen", frage: "Warum fällt ein Regentropfen nicht mit $g$?", richtig: "Der Luftwiderstand bremst ihn.", falsche: [
    { text: "Weil er zu leicht ist, um von der Erde angezogen zu werden.", grund: "Auch ein Wassertropfen wird von der Erde angezogen." },
    { text: "Weil Wasser keine Masse hat.", grund: "Wasser hat Masse. Der Luftwiderstand bremst den Tropfen." },
    { text: "Weil die Gewichtskraft mit der Zeit verschwindet.", grund: "Die Gewichtskraft bleibt gleich. Der Luftwiderstand wächst mit der Geschwindigkeit." },
    { text: "Weil er beim Fallen verdampft.", grund: "Ein Regentropfen verdampft beim Fallen nicht vollständig." },
  ], hinweis: "Was wirkt der Bewegung des Tropfens entgegen?", erklaerung: "Der Luftwiderstand wächst mit der Geschwindigkeit, bis er die Gewichtskraft ausgleicht. Dann fällt der Tropfen mit konstanter Geschwindigkeit." },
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
