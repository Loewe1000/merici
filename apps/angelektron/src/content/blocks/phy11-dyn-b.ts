// Physik Jahrgang 11, Kapitel 2 „Ursache von Bewegungen“, Abschnitte 2.4 bis 2.6 (Katalog: catalog-physik11.ts, Plan: docs/physik/plan/KATALOG-JG11.md).
// Blöcke: dyn-kraftpaare, dyn-wechselwirkung-a, dyn-axiome-zuordnen, dyn-schiefe-ebene, dyn-gekoppelte-koerper, dyn-fallschirm, dyn-sicherheit-verkehr,
// dyn-zentripetalkraft, dyn-zentripetal-ursache, dyn-zentripetal-abhaengigkeit, dyn-kreisbewegung-erklaeren.
import { fachsprache } from "../physik/begriffsformate";
import { messreihe } from "../physik/messreihe";
import { vektorMath } from "../physik/pfeile";
import { zuordnen } from "../physik/formatkit";
import type { BlockDef, KraftSzene, Level, PfeilAnzeige, Rng } from "../types";
import { multiChoice } from "./util-common";
import { aus, block, vorabUmrechnen, F, faktorFrage, fm, frage, G, mathify, pick, rechne, rund, sample, schritt, text, wahl, zg, type Frage, type Gen, type GgfraFalsch, type Zusammenhang } from "./phy11-util";

const dez = (x: number) => String(rund(x, 6)).replace(".", "{,}");
const vm = vektorMath;

// ===========================================================================
// 2.4 Wechselwirkungskräfte

const PAAR_1: Frage[] = [
  { kontext: "Buch", frage: "Die Erde zieht ein Buch nach unten (Gewichtskraft). Welche Kraft ist die Gegenkraft dazu?", richtig: "Das Buch zieht die Erde mit gleich großer Kraft nach oben an.", falsche: ["Der Tisch drückt das Buch nach oben.", "Das Buch drückt auf den Tisch.", "Die Luft trägt das Buch.", "Es gibt keine Gegenkraft, solange das Buch ruht.", "Der Tisch zieht das Buch nach unten."], hinweis: "Die Gegenkraft greift am anderen Körper an.", erklaerung: "Wechselwirkungskräfte wirken auf verschiedene Körper: Die Erde zieht das Buch, das Buch zieht die Erde." },
  { kontext: "Tisch", frage: "Ein Buch liegt auf dem Tisch und drückt mit der Kraft $F_D$ auf die Tischplatte. Welche Kraft ist die Gegenkraft zu $F_D$?", richtig: "Die Kraft, mit der der Tisch das Buch nach oben drückt (Normalkraft).", falsche: ["Die Gewichtskraft des Buches.", "Die Kraft, mit der die Erde den Tisch anzieht.", "Die Reibungskraft zwischen Buch und Tisch.", "Die Kraft, mit der das Buch die Erde anzieht.", "Es gibt keine Gegenkraft."], hinweis: "Die Gegenkraft wirkt auf den anderen Körper des Paares.", erklaerung: "Das Buch drückt auf den Tisch, der Tisch drückt auf das Buch. Beide Kräfte sind gleich groß und entgegengesetzt." },
  { kontext: "Schwimmer", frage: "Ein Schwimmer drückt mit den Händen das Wasser nach hinten. Welche Gegenkraft wirkt?", richtig: "Das Wasser drückt den Schwimmer mit gleich großer Kraft nach vorn.", falsche: ["Das Wasser drückt den Schwimmer nach hinten.", "Der Schwimmer zieht das Wasser nach vorn.", "Die Gewichtskraft des Schwimmers.", "Es gibt keine Gegenkraft, weil der Schwimmer schneller wird.", "Der Auftrieb des Wassers."], hinweis: "Wer drückt auf wen?", erklaerung: "Das Wasser wird nach hinten gedrückt, deshalb drückt es zurück: nach vorn auf den Schwimmer. Das treibt ihn an." },
  { kontext: "Rakete", frage: "Eine Rakete stößt Gas nach unten aus und steigt auf. Wie erklärt man das mit Kraft und Gegenkraft?", richtig: "Die Rakete drückt das Gas nach unten, das Gas drückt die Rakete mit gleich großer Kraft nach oben.", falsche: ["Das Gas drückt gegen die Luft, die Luft trägt die Rakete.", "Die Rakete stößt sich vom Boden ab.", "Das Gas zieht die Rakete nach oben.", "Im luftleeren Raum kann eine Rakete nicht beschleunigen.", "Die Rakete wird von der Erde nach oben gezogen."], hinweis: "Welche beiden Körper wirken aufeinander?", erklaerung: "Rakete und ausgestoßenes Gas wirken aufeinander. Die Raketenkraft auf das Gas hat die Gegenkraft des Gases auf die Rakete. Das funktioniert auch im Vakuum." },
  { kontext: "Wand", frage: "Du drückst mit der Hand gegen eine Wand. Welche Aussage ist richtig?", richtig: "Die Wand drückt mit gleich großer Kraft gegen deine Hand, auch wenn sie sich nicht bewegt.", falsche: ["Die Wand übt keine Kraft aus, weil sie ruht.", "Die Wand drückt schwächer als du.", "Die Wand drückt stärker als du.", "Die Gegenkraft wirkt auf dieselbe Wand.", "Nur du übst eine Kraft aus."], hinweis: "Kräfte treten immer paarweise auf.", erklaerung: "Die Wand wird leicht verformt und drückt zurück. Beide Kräfte sind gleich groß." },
  { kontext: "Auto", frage: "Die Reifen eines Autos schieben die Straße nach hinten. Welche Gegenkraft treibt das Auto an?", richtig: "Die Straße schiebt das Auto durch Haftreibung nach vorn.", falsche: ["Der Motor zieht das Auto nach vorn.", "Die Luft schiebt das Auto nach vorn.", "Die Gewichtskraft zieht das Auto nach vorn.", "Das Auto schiebt sich selbst nach vorn.", "Die Reifen ziehen die Straße nach vorn."], hinweis: "Die Reifen wirken auf die Straße und die Straße auf die Reifen.", erklaerung: "Wechselwirkung: Reifen schieben die Straße nach hinten, die Straße schiebt das Auto nach vorn." },
];
const PAAR_3: Frage[] = [
  { kontext: "Drei Körper", situation: "Ein Buch liegt auf einem Tisch, der Tisch steht auf dem Boden.", frage: "Welche der folgenden Kräfte bilden ein Wechselwirkungspaar?", richtig: "Die Kraft des Buches auf den Tisch und die Kraft des Tisches auf das Buch.", falsche: ["Die Gewichtskraft des Buches und die Normalkraft des Tisches auf das Buch.", "Die Gewichtskraft des Buches und die Kraft des Bodens auf den Tisch.", "Die Kraft des Tisches auf das Buch und die Kraft des Bodens auf den Tisch.", "Die Gewichtskraft des Buches und die Gewichtskraft des Tisches.", "Die Gewichtskraft des Tisches und die Normalkraft des Bodens."], hinweis: "Bei einem Wechselwirkungspaar wirkt die eine Kraft auf den einen Körper, die andere auf den anderen. Es sind dieselben zwei Körper.", erklaerung: "Buch und Tisch wirken aufeinander. Gewichtskraft und Normalkraft am selben Buch sind kein Paar, sie halten sich nur das Gleichgewicht." },
  { kontext: "Gleichgewicht oder Paar", frage: "Wodurch unterscheiden sich zwei Kräfte im Gleichgewicht von zwei Kräften eines Wechselwirkungspaares?", richtig: "Im Gleichgewicht greifen beide Kräfte am selben Körper an. Beim Wechselwirkungspaar greifen sie an zwei verschiedenen Körpern an.", falsche: ["Im Gleichgewicht sind die Kräfte verschieden groß.", "Bei einem Wechselwirkungspaar sind die Kräfte verschieden groß.", "Im Gleichgewicht zeigen die Kräfte in dieselbe Richtung.", "Bei einem Wechselwirkungspaar zeigen die Kräfte in dieselbe Richtung.", "Es gibt keinen Unterschied."], hinweis: "Achte auf den Angriffspunkt.", erklaerung: "Gleichgewicht: zwei Kräfte an einem Körper, die sich aufheben. Wechselwirkung: zwei Körper wirken aufeinander, die Kräfte sind gleich groß und entgegengesetzt." },
  { kontext: "Mond und Erde", frage: "Die Erde zieht den Mond mit einer bestimmten Kraft an. Wie groß ist die Kraft, mit der der Mond die Erde anzieht?", richtig: "Genauso groß, aber in die entgegengesetzte Richtung.", falsche: ["Viel kleiner, weil der Mond weniger Masse hat.", "Viel größer, weil der Mond schneller ist.", "Null, weil der Mond kleiner ist.", "Genauso groß und in dieselbe Richtung.", "Sie hängt vom Abstand der beiden Körper zu den Sternen ab."], hinweis: "Das dritte newtonsche Axiom gilt immer.", erklaerung: "Kraft und Gegenkraft sind betragsgleich. Der Mond wird stärker beschleunigt als die Erde, weil er weniger träge ist." },
  { kontext: "Pferd und Wagen", frage: "Ein Pferd zieht einen Wagen. Der Wagen zieht mit gleich großer Kraft zurück. Wie kann sich der Wagen trotzdem in Bewegung setzen?", richtig: "Die beiden Kräfte wirken auf verschiedene Körper. Entscheidend ist die resultierende Kraft auf den Wagen, und die kommt vom Pferd und der Reibung.", falsche: ["Die Kräfte heben sich auf, deshalb kann sich der Wagen nicht bewegen.", "Das Pferd übt eine größere Kraft aus als der Wagen.", "Die Gegenkraft des Wagens wirkt erst später.", "Das Gesetz gilt nur für ruhende Körper.", "Das Pferd muss schwerer sein als der Wagen."], hinweis: "Welche Kräfte wirken auf den Wagen allein?", erklaerung: "Am Wagen wirken die Zugkraft des Pferdes und die Reibung. Die Gegenkraft zur Zugkraft wirkt am Pferd." },
  { kontext: "Springen", frage: "Du springst vom Boden ab. Welche Aussage zu Kraft und Gegenkraft stimmt?", richtig: "Du drückst den Boden nach unten, der Boden drückt dich mit gleich großer Kraft nach oben.", falsche: ["Der Boden übt keine Kraft aus.", "Der Boden drückt schwächer als du, deshalb hebst du ab.", "Die Gegenkraft wirkt auch auf dich nach unten.", "Du springst, weil die Gewichtskraft kleiner wird.", "Die Erde bewegt sich nicht, also gibt es keine Gegenkraft."], hinweis: "Wer bekommt von wem eine Kraft?", erklaerung: "Die Kraft des Bodens nach oben auf dich ist größer als deine Gewichtskraft. Deshalb hebst du ab." },
];
function kraftpaare(level: Level, rng: Rng): Gen {
  if (level === 1) return frage(PAAR_1, rng);
  if (level === 2) {
    const k = pick(rng, [1, 1.5, 2, 2.5, 3]);
    const x = pick(rng, [
      { k: "Buch", a: "Buch", b: "Tisch", t: "Ein Buch liegt auf einem Tisch", ob: "auf das Buch", unt: "auf den Tisch" },
      { k: "Vase", a: "Vase", b: "Regal", t: "Eine Vase steht auf einem Regal", ob: "auf die Vase", unt: "auf das Regal" },
      { k: "Laptop", a: "Laptop", b: "Schreibtisch", t: "Ein Laptop liegt auf einem Schreibtisch", ob: "auf den Laptop", unt: "auf den Schreibtisch" },
      { k: "Kiste", a: "Kiste", b: "Boden", t: "Eine Kiste steht auf dem Boden", ob: "auf die Kiste", unt: "auf den Boden" },
      { k: "Lampe", a: "Lampe", b: "Hocker", t: "Eine Lampe steht auf einem Hocker", ob: "auf die Lampe", unt: "auf den Hocker" },
    ]);
    const gl = rng() < 0.5;
    const pfeile: PfeilAnzeige[] = [
      { name: "F_G", von: [4.2, 4], dx: 0, dy: -k, farbe: 1, koerper: 0 },
      { name: "F_N", von: [5.8, 3], dx: 0, dy: k, farbe: 2, koerper: 0 },
      { name: "F_D", von: [5.8, 3], dx: 0, dy: -k, farbe: 3, koerper: 1 },
    ];
    const szene: KraftSzene = {
      breite: 10, hoehe: 7, masstab: { je: 2, einheit: "N" },
      koerper: [{ art: "kasten", x: 5, y: 4, b: 3.6, h: 2, name: x.a }, { art: "platte", x: 5, y: 2.5, b: 9, h: 1, name: x.b }], punkte: [[5, 4]], pfeile,
    };
    const waehlen = { art: gl ? ("gleichgewicht" as const) : ("wechselwirkung" as const), pfeile: pfeile.map((p) => ({ name: p.name!, koerper: p.koerper!, dx: p.dx, dy: p.dy })), richtig: gl ? [0, 1] : [1, 2] };
    const wiege = zg(2 * k, "N");
    return {
      intro: text(`${x.t} (Gewichtskraft ${wiege}). ${vm("F_G")} und ${vm("F_N")} wirken ${x.ob}, ${vm("F_D")} wirkt ${x.unt}.`),
      steps: [schritt(gl ? "Tippe die zwei Pfeile an, die am selben Körper im Kräftegleichgewicht stehen." : "Tippe die zwei Pfeile an, die ein Wechselwirkungspaar bilden.", [
        { t: "kraftpfeile", szene, draw: { gap: "kraftpfeile", modus: "waehlen", waehlen } },
      ], gl ? "Im Gleichgewicht wirken die Kräfte am selben Körper und heben sich auf." : "Bei einer Wechselwirkung wirkt die eine Kraft auf den einen Körper und die Gegenkraft auf den anderen.", gl ? `${vm("F_G")} und ${vm("F_N")} greifen beide am selben Körper an, sind gleich lang und entgegengesetzt.` : `${vm("F_N")} wirkt auf den oberen Körper, ${vm("F_D")} auf den unteren: zwei Körper, gleich groß, entgegengesetzt.`)],
      context: x.k,
    };
  }
  return frage(PAAR_3, rng);
}
export const dynKraftpaare: BlockDef = block("dyn-kraftpaare", kraftpaare);

// ---------------------------------------------------------------------------

function wechselwirkungA(level: Level, rng: Rng): Gen {
  const FALSCH: GgfraFalsch = [{ gleichung: "a₂ = a₁", grund: "Das gilt nur bei gleichen Massen. Die Kräfte sind gleich groß, die Beschleunigungen aber im Verhältnis der Massen verschieden." }, { gleichung: "a₂ = m₂ · a₁ : m₁", grund: "Zähler und Nenner sind vertauscht. Der leichtere Körper wird stärker beschleunigt." }, "a₂ = a₁ + m₁ − m₂"];
  if (level === 1) {
    const m = pick(rng, [40, 45, 50, 55, 60, 70]), a1 = pick(rng, [0.5, 1, 1.5, 2]);
    const x = pick(rng, [{ k: "Eisläufer", t: "Zwei Eisläufer gleicher Masse" }, { k: "Skater", t: "Zwei Skater gleicher Masse" }, { k: "Inliner", t: "Zwei Kinder auf Inlinern mit gleicher Masse" }, { k: "Rollbretter", t: "Zwei Kinder auf Rollbrettern mit gleicher Masse" }]);
    return rechne({
      kontext: x.k, aufgabe: `${x.t} (jeweils ${zg(m, "kg")}) stehen sich auf glattem Boden gegenüber und stoßen sich voneinander ab. Die Beschleunigung des einen beträgt ${zg(a1, "m/s²")}. Wie groß ist die Beschleunigung des anderen?`,
      gegeben: [G("m₁", "Masse 1", m, "kg"), G("m₂", "Masse 2", m, "kg"), G("a₁", "Beschleunigung 1", a1, "m/s²")], gesucht: ["a₂", "Beschleunigung 2", "m/s²", { units: ["m/s²", "m/s", "kg", "N"] }],
      formel: F("a₂ = m₁ · a₁ : m₂", "m₁*a₁/m₂", ["a₂", "m₁", "a₁", "m₂"], FALSCH, undefined, "Die beiden Kräfte sind gleich groß: $m_1 \\cdot a_1 = m_2 \\cdot a_2$."),
      antwort: "Die Beschleunigung des anderen beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const m1 = pick(rng, [30, 40, 50, 60, 80]), m2 = pick(rng, [20, 25, 75, 90, 100, 120]);
    const a1 = pick(rng, [0.4, 0.6, 0.8, 1, 1.2]);
    const x = pick(rng, [
      { k: "Eisläufer", t: (a: string, b: string) => `Zwei Eisläufer mit den Massen ${a} und ${b} stoßen sich auf glattem Eis voneinander ab.` },
      { k: "Wagen", t: (a: string, b: string) => `Zwei Wagen auf einer Luftkissenbahn mit den Massen ${a} und ${b} werden durch eine gespannte Feder auseinandergedrückt.` },
      { k: "Boote", t: (a: string, b: string) => `Zwei Boote mit den Massen ${a} und ${b} stoßen sich an einem Seil voneinander ab.` },
      { k: "Magnete", t: (a: string, b: string) => `Zwei Wagen mit den Massen ${a} und ${b} stoßen sich durch gleichnamige Magnete ab.` },
    ]);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(m1, x.k === "Wagen" || x.k === "Magnete" ? "g" : "kg"), zg(m2, x.k === "Wagen" || x.k === "Magnete" ? "g" : "kg"))} Der erste wird mit ${zg(a1, "m/s²")} beschleunigt. Wie groß ist die Beschleunigung des zweiten?`,
      gegeben: [G("m₁", "Masse 1", m1, x.k === "Wagen" || x.k === "Magnete" ? "g" : "kg"), G("m₂", "Masse 2", m2, x.k === "Wagen" || x.k === "Magnete" ? "g" : "kg"), G("a₁", "Beschleunigung 1", a1, "m/s²")], gesucht: ["a₂", "Beschleunigung 2", "m/s²", { units: ["m/s²", "m/s", "kg", "N"] }],
      formel: F("a₂ = m₁ · a₁ : m₂", "m₁*a₁/m₂", ["a₂", "m₁", "a₁", "m₂"], FALSCH, undefined, "Die beiden Kräfte sind gleich groß: $m_1 \\cdot a_1 = m_2 \\cdot a_2$."),
      antwort: "Die Beschleunigung des zweiten beträgt {wert}.",
    }, 2, rng);
  }
  const x = pick(rng, [
    { k: "Boot", t: (a: string, b: string, v: string) => `Eine Person (${a}) springt mit ${v} von einem ruhenden Boot (${b}) ans Ufer.`, m1: [50, 60, 70, 80], m2: [150, 200, 250, 300], v: [2, 3, 4] },
    { k: "Kanu", t: (a: string, b: string, v: string) => `Ein Kind (${a}) springt mit ${v} aus einem ruhenden Kanu (${b}) auf den Steg.`, m1: [30, 40, 50], m2: [60, 80, 100], v: [1.5, 2, 3] },
    { k: "Floß", t: (a: string, b: string, v: string) => `Ein Taucher (${a}) springt mit ${v} von einem ruhenden Floß (${b}) ins Wasser.`, m1: [70, 80, 90], m2: [140, 210, 280, 350], v: [1, 1.5, 2] },
    { k: "Skateboard", t: (a: string, b: string, v: string) => `Ein Junge (${a}) springt mit ${v} von einem ruhenden Skateboard (${b}) herunter.`, m1: [40, 50, 60], m2: [2, 3, 5], v: [1, 2] },
  ]);
  const m1 = pick(rng, x.m1), m2 = pick(rng, x.m2), v1 = pick(rng, x.v);
  return rechne({
    kontext: x.k, aufgabe: `${x.t(zg(m1, "kg"), zg(m2, "kg"), zg(v1, "m/s"))} Das Wasser bzw. der Boden bremst nicht. Mit welcher Geschwindigkeit bewegt sich das Boot bzw. Brett in die Gegenrichtung?`.replace("Das Wasser bzw. der Boden bremst nicht.", "Reibung kannst du vernachlässigen.").replace("das Boot bzw. Brett", x.k === "Skateboard" ? "das Skateboard" : x.k === "Floß" ? "das Floß" : x.k === "Kanu" ? "das Kanu" : "das Boot"),
    gegeben: [G("m₁", "Masse der Person", m1, "kg"), G("v₁", "Geschwindigkeit der Person", v1, "m/s"), G("m₂", "Masse des Fahrzeugs", m2, "kg")], gesucht: ["v₂", "Geschwindigkeit des Fahrzeugs", "m/s", { units: ["m/s", "m/s²", "kg", "N"] }],
    formel: F("v₂ = m₁ · v₁ : m₂", "m₁*v₁/m₂", ["v₂", "m₁", "v₁", "m₂"], [{ gleichung: "v₂ = v₁", grund: "Die Fahrzeuge sind schwerer. Dann ist ihre Geschwindigkeit kleiner als die der Person." }, { gleichung: "v₂ = m₂ · v₁ : m₁", grund: "Zähler und Nenner sind vertauscht. Das schwerere Fahrzeug bekommt die kleinere Geschwindigkeit." }, "v₂ = v₁ + m₁ − m₂"], undefined, "Beide Körper wirken gleich lange mit gleich großer Kraft aufeinander. Dann gilt $m_1 \\cdot v_1 = m_2 \\cdot v_2$."),
    antwort: "Das Fahrzeug bewegt sich mit {wert} in die Gegenrichtung.",
  }, 3, rng);
}
export const dynWechselwirkungA: BlockDef = block("dyn-wechselwirkung-a", wechselwirkungA);

// ===========================================================================
// 2.5 Die Newtonschen Axiome

const AXIOM_A1 = [
  "Ein Teller bleibt liegen, wenn man das Tischtuch ruckartig wegzieht.", "Ein Fahrgast kippt beim Bremsen im Bus nach vorn.", "Eine Eishockeyscheibe gleitet lange über das Eis.",
  "Ein Staubsauger-Beutel bleibt beim Anfahren des Zuges zunächst liegen.", "Ein Kopfstützenschutz verhindert ein Zurückschleudern des Kopfes beim Auffahrunfall.",
];
const AXIOM_A2 = [
  "Ein leerer Einkaufswagen lässt sich leichter anschieben als ein voller.", "Ein Sportwagen beschleunigt bei gleicher Motorkraft schneller als ein Lastwagen.", "Je stärker man einen Ball tritt, desto schneller fliegt er davon.",
  "Eine Rakete beschleunigt stärker, wenn der Schub größer wird.", "Ein Kind auf dem Fahrrad beschleunigt stärker, wenn es kräftiger in die Pedale tritt.",
];
const AXIOM_A3 = [
  "Wer eine Wand wegdrückt, wird selbst zurückgedrückt.", "Ein Schwimmer stößt sich vom Beckenrand ab und gleitet nach hinten.", "Ein Luftballon fliegt davon, wenn die Luft nach hinten entweicht.",
  "Beim Schuss rutscht eine Kanone nach hinten (Rückstoß).",
];
const AXIOM_RECHTS = ["1. Axiom (Trägheit)", "2. Axiom ($F = m \\cdot a$)", "3. Axiom (Wechselwirkung)"];
const AXIOM_2: Frage[] = [
  { kontext: "Bremsweg", frage: "Ein vollbeladener Lastwagen hat bei gleicher Bremskraft einen längeren Bremsweg als ein leerer. Welches Axiom erklärt das und warum?", richtig: "Das 2. Axiom: Bei gleicher Kraft ist die Beschleunigung umso kleiner, je größer die Masse ist.", falsche: ["Das 1. Axiom: Ein beladener Lastwagen hat keine Trägheit.", "Das 3. Axiom: Der Lastwagen zieht die Straße mit gleicher Kraft an.", "Das 1. Axiom: Ohne Kraft bleibt er sofort stehen.", "Das 3. Axiom: Die Straße bremst nicht gleich stark.", "Kein Axiom, das hängt nur von der Reibung ab."], hinweis: "Wie hängt $a$ von $F$ und $m$ ab?", erklaerung: "$a = \\frac{F}{m}$: Bei gleicher Bremskraft ist die Verzögerung der größeren Masse kleiner, der Bremsweg länger." },
  { kontext: "Rückstoß", frage: "Ein Gewehr stößt beim Schuss nach hinten. Welches Axiom erklärt das und warum?", richtig: "Das 3. Axiom: Das Gewehr drückt die Kugel nach vorn, die Kugel drückt das Gewehr mit gleich großer Kraft nach hinten.", falsche: ["Das 1. Axiom: Das Gewehr behält seine Ruhe bei.", "Das 2. Axiom: Das Gewehr hat keine Masse.", "Das 1. Axiom: Die Kugel schiebt das Gewehr an.", "Das 3. Axiom: Die Kugel zieht das Gewehr nach vorn.", "Kein Axiom, das ist Zufall."], hinweis: "Zwei Körper wirken aufeinander.", erklaerung: "Wechselwirkung: Die Kraft auf die Kugel hat eine Gegenkraft auf das Gewehr." },
  { kontext: "Schlitten", frage: "Ein Schlitten gleitet auf Eis lange mit fast gleichbleibender Geschwindigkeit. Welches Axiom erklärt das und warum?", richtig: "Das 1. Axiom: Ohne resultierende Kraft bleibt die Geschwindigkeit erhalten.", falsche: ["Das 2. Axiom: Eine Kraft nach vorn hält ihn in Bewegung.", "Das 3. Axiom: Das Eis zieht ihn weiter.", "Das 2. Axiom: Eine konstante Kraft führt zu konstanter Geschwindigkeit.", "Das 1. Axiom: Der Schlitten besitzt eine Bewegungskraft.", "Kein Axiom, das hängt vom Eis ab."], hinweis: "Wie groß ist die resultierende Kraft?", erklaerung: "Die Reibung auf Eis ist sehr klein. Ohne resultierende Kraft ändert sich die Geschwindigkeit nicht." },
  { kontext: "Anschieben", frage: "Ein Einkaufswagen wird kräftig angeschoben und beschleunigt stark. Welches Axiom erklärt das und warum?", richtig: "Das 2. Axiom: Die Beschleunigung ist proportional zur Kraft.", falsche: ["Das 1. Axiom: Der Wagen behält seine Ruhe bei.", "Das 3. Axiom: Der Wagen schiebt zurück.", "Das 1. Axiom: Der Wagen ist träge, deshalb beschleunigt er stark.", "Das 3. Axiom: Die Gewichtskraft treibt ihn an.", "Kein Axiom, das ist Erfahrung."], hinweis: "Wie hängen $a$ und $F$ zusammen?", erklaerung: "$F = m \\cdot a$: Die doppelte Kraft führt zur doppelten Beschleunigung." },
  { kontext: "Boot", frage: "Ein Ruderer drückt mit dem Ruder das Wasser nach hinten, das Boot fährt nach vorn. Welches Axiom erklärt das und warum?", richtig: "Das 3. Axiom: Das Ruder drückt das Wasser nach hinten, das Wasser drückt das Boot nach vorn.", falsche: ["Das 1. Axiom: Das Boot behält seine Ruhe bei.", "Das 2. Axiom: Das Wasser hat keine Masse.", "Das 1. Axiom: Das Boot schwimmt von selbst.", "Das 3. Axiom: Das Wasser zieht das Boot nach hinten.", "Kein Axiom, das kommt von der Strömung."], hinweis: "Wer drückt auf wen?", erklaerung: "Kraft und Gegenkraft: Die Kraft auf das Wasser hat eine Gegenkraft auf das Boot." },
  { kontext: "Anfahren", frage: "Ein Bus fährt an. Die Fahrgäste werden gegen die Rückenlehne gedrückt. Welches Axiom erklärt das und warum?", richtig: "Das 1. Axiom: Die Fahrgäste wollen in Ruhe bleiben, der Sitz setzt sie in Bewegung.", falsche: ["Das 3. Axiom: Der Bus zieht die Fahrgäste nach hinten.", "Das 2. Axiom: Die Fahrgäste haben keine Masse.", "Das 1. Axiom: Die Fahrgäste erhalten eine Bewegungskraft.", "Das 3. Axiom: Die Lehne zieht sie nach vorn.", "Kein Axiom, das ist eine Täuschung."], hinweis: "Wer wird zuerst beschleunigt?", erklaerung: "Der Sitz bewegt sich mit dem Bus. Die Fahrgäste bleiben zunächst in Ruhe und werden dann von der Lehne mitgenommen." },
];
const WAHR = [
  "Ein Körper ändert seine Geschwindigkeit nur, wenn eine resultierende Kraft auf ihn wirkt.", "Bei doppelter Masse und gleicher Kraft ist die Beschleunigung halb so groß.",
  "Kraft und Gegenkraft greifen an verschiedenen Körpern an.", "Ein Körper kann sich mit konstanter Geschwindigkeit bewegen, ohne dass eine Kraft in Bewegungsrichtung wirkt.",
  "Kraft und Gegenkraft haben den gleichen Betrag.", "Ein ruhender Körper hat die resultierende Kraft null.",
];
const FALSCH_AX = [
  "Ein Körper bleibt nur dann in Bewegung, wenn eine Kraft in Bewegungsrichtung auf ihn wirkt.", "Kraft und Gegenkraft heben sich auf, weil sie entgegengesetzt sind.",
  "Bei doppelter Masse und gleicher Kraft ist die Beschleunigung doppelt so groß.", "Eine Kraft wirkt nur auf einen bewegten Körper.",
  "Die schwerere von zwei sich anziehenden Körpern übt die größere Kraft aus.", "Ein Körper mit der resultierenden Kraft null steht immer still.",
];
function axiomeZuordnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = [pick(rng, AXIOM_A1), pick(rng, AXIOM_A2), pick(rng, AXIOM_A3)].map((l, i) => ({ links: l, rechts: AXIOM_RECHTS[i]! }));
    return { intro: [], steps: [schritt("Ordne jedem Beispiel das Axiom zu, das es erklärt.", [zuordnen(rng, paare)], "Frage dich: Geht es um die Beibehaltung der Bewegung, um den Zusammenhang von Kraft und Beschleunigung oder um zwei Körper, die aufeinander wirken?", paare.map((p) => `${p.links} → ${p.rechts}`).join("\n"))], context: "Zuordnen" };
  }
  if (level === 2) return frage(AXIOM_2, rng);
  const auswahl = multiChoice(rng, FALSCH_AX, WAHR, 5, { min: 1, max: 2 });
  if (!auswahl) throw new Error("axiome-zuordnen: Auswahl nicht möglich");
  return { intro: [], steps: [schritt("Tippe alle Aussagen an, die falsch sind.", [auswahl], "Prüfe jede Aussage am passenden Axiom.", "Falsch sind Aussagen, die den Axiomen widersprechen, etwa „Bewegung braucht eine Kraft“ oder „Kraft und Gegenkraft heben sich am selben Körper auf“.")], context: "Fehler suchen" };
}
export const dynAxiomeZuordnen: BlockDef = block("dyn-axiome-zuordnen", axiomeZuordnen);

// ---------------------------------------------------------------------------

function schiefeEbeneBlock(level: Level, rng: Rng): Gen {
  const x = pick(rng, [{ k: "Rodeln", t: "Ein Schlitten" }, { k: "Wagen", t: "Ein Experimentierwagen" }, { k: "Rampe", t: "Eine Kiste" }, { k: "Skater", t: "Ein Skateboard" }, { k: "Kugel", t: "Eine Kugel" }]);
  const alpha = pick(rng, [5, 8, 10, 12, 15, 20, 25, 30]);
  if (level === 1) {
    return rechne({
      kontext: x.k, aufgabe: `${x.t} rutscht reibungsfrei eine schiefe Ebene mit dem Neigungswinkel ${zg(alpha, "°", "α")} hinab. Rechne mit ${zg(9.81, "m/s²", "g")}. Wie groß ist seine Beschleunigung?`.replace("seine", x.t === "Eine Kiste" || x.t === "Eine Kugel" ? "ihre" : "seine"),
      gegeben: [G("g", "Fallbeschleunigung", 9.81, "m/s²"), G("α", "Neigungswinkel", alpha, "°")], gesucht: ["a", "Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "N", "kg"] }],
      formel: F("a = g · sin(α)", "g*sin(α)", ["a", "g", "α"], [{ gleichung: "a = g · cos(α)", grund: "Die Beschleunigung entlang der Ebene gehört zur Hangabtriebskraft. Dafür brauchst du den Sinus." }, { gleichung: "a = g + sin(α)", grund: "Die Beschleunigung ist $g$ mal $\\sin(\\alpha)$, nicht plus." }, "a = g · α"], undefined, "Nur die Hangabtriebskraft $F_G \\cdot \\sin(\\alpha)$ beschleunigt, die Masse kürzt sich."),
      antwort: "Die Beschleunigung beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const l = pick(rng, [1, 2, 3, 5, 8, 10, 20]);
    const a = rund(9.81 * Math.sin((alpha * Math.PI) / 180), 3);
    return rechne({
      kontext: x.k, aufgabe: `${x.t} rutscht reibungsfrei aus der Ruhe eine ${zg(l, "m")} lange schiefe Ebene mit dem Neigungswinkel ${zg(alpha, "°", "α")} hinab. Die Beschleunigung auf der Ebene beträgt ${zg(a, "m/s²")}. Wie groß ist die Geschwindigkeit am Ende der Ebene?`,
      gegeben: [G("a", "Beschleunigung", a, "m/s²"), G("l", "Länge der Ebene", l, "m")], gesucht: ["v", "Endgeschwindigkeit", "m/s", { units: ["m/s", "m/s²", "N", "m"] }],
      formel: F("v = sqrt(2 · a · l)", "sqrt(2*a*l)", ["v", "a", "l"], [{ gleichung: "v = 2 · a · l", grund: "Die Wurzel fehlt. Aus $v^{2} = 2 \\cdot a \\cdot l$ folgt $v = \\sqrt{2 \\cdot a \\cdot l}$." }, { gleichung: "v = sqrt(a · l)", grund: "Der Faktor 2 fehlt unter der Wurzel." }, "v = a · l"], undefined, "Die Ebene wird gleichmäßig beschleunigt aus der Ruhe durchlaufen. Dann gilt $v^{2} = 2 \\cdot a \\cdot l$."),
      antwort: "Die Endgeschwindigkeit beträgt {wert}.",
    }, 2, rng);
  }
  const mu = pick(rng, [0.05, 0.1, 0.15, 0.2]);
  const alpha3 = pick(rng, [20, 25, 30, 35, 40, 45]);
  return rechne({
    kontext: x.k, aufgabe: `${x.t} rutscht eine schiefe Ebene mit dem Neigungswinkel ${zg(alpha3, "°", "α")} hinab. Die Gleitreibungszahl beträgt $\\mu = ${dez(mu)}$. Rechne mit ${zg(9.81, "m/s²", "g")}. Wie groß ist die Beschleunigung?`,
    gegeben: [G("g", "Fallbeschleunigung", 9.81, "m/s²"), G("α", "Neigungswinkel", alpha3, "°"), G("μ", "Gleitreibungszahl", mu, "")], gesucht: ["a", "Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "N", "kg"] }],
    formel: F("a = g · (sin(α) − μ · cos(α))", "g*(sin(α)-μ*cos(α))", ["a", "g", "α", "μ"], [{ gleichung: "a = g · (sin(α) + μ · cos(α))", grund: "Die Reibungskraft wirkt der Bewegung entgegen, sie verkleinert die Beschleunigung. Du musst abziehen." }, { gleichung: "a = g · sin(α) − μ", grund: "Die Reibungskraft ist $\\mu \\cdot F_N$, und $F_N$ enthält den Faktor $\\cos(\\alpha)$." }, "a = g · (cos(α) − μ · sin(α))"], undefined, "Von der Hangabtriebskraft $F_G \\cdot \\sin(\\alpha)$ wird die Reibungskraft $\\mu \\cdot F_G \\cdot \\cos(\\alpha)$ abgezogen. Die Masse kürzt sich."),
    antwort: "Die Beschleunigung beträgt {wert}.",
  }, 3, rng);
}
export const dynSchiefeEbene: BlockDef = block("dyn-schiefe-ebene", schiefeEbeneBlock, { 1: "wtr", 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

function gekoppelteKoerper(level: Level, rng: Rng): Gen {
  if (level === 3) {
    const m1 = pick(rng, [1, 2, 3, 4, 5]), dm = pick(rng, [0.5, 1, 1.5, 2]);
    const m2 = m1 + dm;
    const x = pick(rng, [{ k: "Fallmaschine", t: "An einer Atwoodschen Fallmaschine hängen zwei Körper an einem Faden über einer Rolle" }, { k: "Seilrolle", t: "Über eine leichte, reibungsfreie Rolle hängen zwei Körper an einem Faden" }, { k: "Aufzug", t: "Bei einem Aufzug mit Gegengewicht hängen Kabine und Gegengewicht an einem Seil über einer Rolle" }, { k: "Brunnen", t: "An einer Brunnenwinde hängen zwei Eimer an einem Seil über einer Rolle" }]);
    return rechne({
      kontext: x.k, aufgabe: `${x.t}. Die Massen betragen ${zg(m1, "kg")} und ${zg(m2, "kg")}. Rechne mit ${zg(9.81, "m/s²", "g")}. Wie groß ist die Beschleunigung?`,
      gegeben: [G("m₁", "kleinere Masse", m1, "kg"), G("m₂", "größere Masse", m2, "kg"), G("g", "Fallbeschleunigung", 9.81, "m/s²")], gesucht: ["a", "Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "N", "kg"] }],
      formel: F("a = (m₂ − m₁) · g : (m₁ + m₂)", "(m₂-m₁)*g/(m₁+m₂)", ["a", "m₁", "m₂", "g"], [{ gleichung: "a = (m₂ + m₁) · g : (m₂ − m₁)", grund: "Zähler und Nenner sind vertauscht: Beschleunigend wirkt der Unterschied der Gewichtskräfte, bewegt wird die Summe der Massen." }, { gleichung: "a = (m₂ − m₁) · g : m₂", grund: "Bewegt werden beide Massen, also $m_1 + m_2$." }, "a = m₂ · g : (m₁ + m₂)"], undefined, "Die Kraft, die beschleunigt, ist der Unterschied der Gewichtskräfte. Bewegt werden beide Massen."),
      antwort: "Die Beschleunigung beträgt {wert}.",
    }, 3, rng);
  }
  const m1 = pick(rng, [500, 800, 1000, 1500, 2000]), m2g = pick(rng, [20, 50, 100, 200]);
  const x = pick(rng, [{ k: "Luftkissenbahn", t: "Ein Gleiter auf der Luftkissenbahn" }, { k: "Experimentierwagen", t: "Ein Experimentierwagen auf dem Tisch" }, { k: "Rolltisch", t: "Ein Rollwagen auf ebener Fläche" }]);
  const gl = (m1: number, m2: number) => (m2 * 9.81) / (m1 + m2);
  void gl;
  const basis = {
    kontext: x.k,
    gegeben: [G("m₁", "Masse des Wagens", m1, "g"), G("m₂", "angehängte Masse", m2g, "g"), G("g", "Fallbeschleunigung", 9.81, "m/s²")],
  };
  if (level === 1) {
    return rechne({
      ...basis, aufgabe: `${x.t} (${zg(m1, "g")}) wird über einen Faden und eine Rolle von einem hängenden Wägestück der Masse ${zg(m2g, "g")} gezogen. Reibung wird vernachlässigt. Rechne mit ${zg(9.81, "m/s²", "g")}. Wie groß ist die Beschleunigung?`,
      gesucht: ["a", "Beschleunigung", "m/s²", { exakt: true, units: ["m/s²", "m/s", "N", "kg"], stellen: 3 }],
      formel: F("a = m₂ · g : (m₁ + m₂)", "m₂*g/(m₁+m₂)", ["a", "m₁", "m₂", "g"], [{ gleichung: "a = g", grund: "Das hängende Stück muss auch den Wagen mitziehen. Die Beschleunigung ist deshalb kleiner als $g$." }, { gleichung: "a = m₂ · g : m₁", grund: "Bewegt werden beide Massen, also $m_1 + m_2$." }, "a = (m₁ + m₂) · g : m₂"], undefined, "Die Gewichtskraft des hängenden Stücks beschleunigt beide Massen."),
      antwort: "Die Beschleunigung beträgt {wert}.",
    }, 1, rng);
  }
  return rechne({
    ...basis, aufgabe: `${x.t} (${zg(m1, "g")}) wird über einen Faden und eine Rolle von einem hängenden Wägestück der Masse ${zg(m2g, "g")} gezogen. Reibung wird vernachlässigt. Rechne mit ${zg(9.81, "m/s²", "g")}. Wie groß ist die Kraft im Faden?`,
    gesucht: ["F_F", "Fadenkraft", "N", { units: ["N", "m/s²", "kg", "J"], stellen: 3 }],
    formel: F("F_F = m₁ · m₂ · g : (m₁ + m₂)", "m₁*m₂*g/(m₁+m₂)", ["F_F", "m₁", "m₂", "g"], [{ gleichung: "F_F = m₂ · g", grund: "Das wäre die Gewichtskraft des hängenden Stücks. Die Fadenkraft ist kleiner, weil das Stück selbst beschleunigt wird." }, { gleichung: "F_F = m₁ · g", grund: "Der Faden zieht den Wagen, der waagerecht liegt. Seine Gewichtskraft spielt hier keine Rolle." }, "F_F = (m₁ + m₂) · g"], undefined, "Die Fadenkraft ist die Kraft, die den Wagen beschleunigt: $F = m_1 \\cdot a$."),
    antwort: "Die Fadenkraft beträgt {wert}.",
  }, 2, rng);
}
export const dynGekoppelteKoerper: BlockDef = block("dyn-gekoppelte-koerper", gekoppelteKoerper, { 1: "wtr", 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

const FALLSCHIRM_1: Frage[] = [
  { kontext: "Kräfte", frage: "Ein Fallschirmspringer fällt mit geöffnetem Schirm. Welche Kräfte wirken auf ihn?", richtig: "Die Gewichtskraft nach unten und der Luftwiderstand nach oben.", falsche: ["Nur die Gewichtskraft nach unten.", "Die Gewichtskraft nach unten und eine Fallkraft nach unten.", "Nur der Luftwiderstand nach oben.", "Die Gewichtskraft nach oben und der Luftwiderstand nach unten.", "Die Gewichtskraft und der Auftrieb des Schirms nach unten."], hinweis: "Welche Kraft bremst den Fall?", erklaerung: "Die Erde zieht den Springer nach unten (Gewichtskraft), die Luft bremst ihn nach oben (Luftwiderstand)." },
  { kontext: "Beginn", frage: "Direkt nach dem Absprung ist die Geschwindigkeit des Springers noch klein. Welche Kräfte sind dann ungefähr zu erwarten?", richtig: "Die Gewichtskraft ist deutlich größer als der Luftwiderstand.", falsche: ["Der Luftwiderstand ist größer als die Gewichtskraft.", "Beide Kräfte sind gleich groß.", "Es wirkt nur der Luftwiderstand.", "Es wirkt keine Kraft.", "Der Luftwiderstand ist am größten."], hinweis: "Wovon hängt der Luftwiderstand ab?", erklaerung: "Der Luftwiderstand wächst mit der Geschwindigkeit. Am Anfang ist er klein, der Springer wird fast mit $g$ beschleunigt." },
  { kontext: "Grenzgeschwindigkeit", frage: "Nach einer Weile fällt der Springer mit konstanter Geschwindigkeit. Was gilt für die Kräfte?", richtig: "Gewichtskraft und Luftwiderstand sind gleich groß und entgegengesetzt, die resultierende Kraft ist 0.", falsche: ["Die Gewichtskraft ist größer als der Luftwiderstand.", "Der Luftwiderstand ist größer als die Gewichtskraft.", "Es wirkt nur noch der Luftwiderstand.", "Es wirkt keine Gewichtskraft mehr.", "Die resultierende Kraft zeigt nach unten und ist konstant."], hinweis: "Konstante Geschwindigkeit heißt: Beschleunigung null.", erklaerung: "Bei der Grenzgeschwindigkeit heben sich die beiden Kräfte auf. Der Springer fällt mit konstanter Geschwindigkeit." },
  { kontext: "Schirm auf", frage: "Der Springer öffnet den Schirm. Was gilt unmittelbar danach?", richtig: "Der Luftwiderstand wird plötzlich größer als die Gewichtskraft. Der Springer wird abgebremst.", falsche: ["Die Gewichtskraft wird plötzlich kleiner.", "Der Luftwiderstand wird kleiner.", "Der Springer wird weiter beschleunigt.", "Es wirkt keine Kraft mehr.", "Die Masse des Springers nimmt ab."], hinweis: "Der Schirm hat eine große Fläche.", erklaerung: "Die große Fläche des Schirms erhöht den Luftwiderstand sofort. Die resultierende Kraft zeigt dann nach oben." },
  { kontext: "Feder", frage: "Warum fällt eine Feder langsamer als ein Stein?", richtig: "Der Luftwiderstand ist im Vergleich zur Gewichtskraft bei der Feder viel größer.", falsche: ["Die Feder hat keine Gewichtskraft.", "Die Erde zieht die Feder schwächer an.", "Die Feder hat eine kleinere Fallbeschleunigung.", "Der Stein bekommt eine zusätzliche Kraft nach unten.", "Die Feder hat mehr Masse."], hinweis: "Vergleiche die Kräfte bei beiden Körpern.", erklaerung: "Beim Stein ist der Luftwiderstand klein gegenüber der Gewichtskraft, bei der Feder nicht." },
];
const FALLSCHIRM_2: Frage[] = [
  { kontext: "Phase 1", situation: "Das t-v-Diagramm eines Fallschirmspringers zeigt: Die Geschwindigkeit wächst erst steil, dann immer flacher, bis sie waagerecht verläuft.", frage: "Was passiert in der Phase, in der die Kurve immer flacher wird?", richtig: "Der Luftwiderstand wächst mit der Geschwindigkeit. Die resultierende Kraft und damit die Beschleunigung werden kleiner.", falsche: ["Die Gewichtskraft wird kleiner.", "Der Springer wird langsamer.", "Der Luftwiderstand wird kleiner.", "Der Springer wird leichter.", "Die Beschleunigung wird größer."], hinweis: "Die Steigung im t-v-Diagramm ist die Beschleunigung.", erklaerung: "Flacher werdende Kurve bedeutet kleiner werdende Beschleunigung. Die Ursache ist der wachsende Luftwiderstand." },
  { kontext: "Phase 2", situation: "Im t-v-Diagramm eines Fallschirmspringers verläuft die Kurve am Ende waagerecht.", frage: "Was bedeutet der waagerechte Teil?", richtig: "Die Geschwindigkeit ist konstant: Gewichtskraft und Luftwiderstand sind im Gleichgewicht.", falsche: ["Der Springer steht still.", "Die Gewichtskraft ist null.", "Der Luftwiderstand ist null.", "Die Beschleunigung ist $g$.", "Der Springer wird stärker beschleunigt als vorher."], hinweis: "Eine waagerechte Linie im t-v-Diagramm bedeutet: $v$ ändert sich nicht.", erklaerung: "Die Steigung ist 0, also ist $a = 0$. Dann ist die resultierende Kraft 0." },
  { kontext: "Phase 3", situation: "Der Springer öffnet den Schirm. Im t-v-Diagramm fällt die Kurve steil ab und läuft dann bei einem kleineren Wert waagerecht.", frage: "Wie lässt sich der steile Abfall erklären?", richtig: "Der Luftwiderstand ist durch den Schirm plötzlich größer als die Gewichtskraft. Die Beschleunigung zeigt nach oben, der Springer wird langsamer.", falsche: ["Die Gewichtskraft wird plötzlich kleiner.", "Der Springer hört auf zu fallen.", "Die Luft wird dichter.", "Der Schirm vergrößert die Gewichtskraft.", "Es wirkt eine Kraft nach unten."], hinweis: "Negative Steigung bedeutet negative Beschleunigung.", erklaerung: "Der Luftwiderstand überwiegt zunächst. Mit sinkender Geschwindigkeit sinkt er, bis wieder Gleichgewicht herrscht." },
  { kontext: "Phase 4", situation: "Im t-v-Diagramm eines Springers ohne Schirm und eines mit Schirm liegt die Endgeschwindigkeit des Springers mit Schirm deutlich niedriger.", frage: "Warum ist die Grenzgeschwindigkeit mit Schirm kleiner?", richtig: "Die große Fläche des Schirms erzeugt schon bei kleiner Geschwindigkeit einen Luftwiderstand, der der Gewichtskraft gleicht.", falsche: ["Mit Schirm ist die Gewichtskraft kleiner.", "Der Schirm hebt die Gewichtskraft auf.", "Mit Schirm gibt es keine Luft.", "Die Masse des Springers ist mit Schirm kleiner.", "Der Schirm vergrößert die Fallbeschleunigung."], hinweis: "Wovon hängt der Luftwiderstand ab?", erklaerung: "Der Luftwiderstand wächst mit Fläche und Geschwindigkeit. Bei großer Fläche genügt eine kleine Geschwindigkeit für das Gleichgewicht." },
  { kontext: "Phase 5", situation: "Ein Springer fällt mit der Grenzgeschwindigkeit. Er breitet Arme und Beine aus.", frage: "Wie ändert sich die Fallgeschwindigkeit?", richtig: "Sie wird kleiner, bis sich bei größerer Fläche ein neues Gleichgewicht einstellt.", falsche: ["Sie wird größer.", "Sie bleibt gleich.", "Der Springer wird sofort langsamer und bleibt dann stehen.", "Die Gewichtskraft wird größer.", "Der Springer erreicht nie wieder eine konstante Geschwindigkeit."], hinweis: "Die Fläche geht in den Luftwiderstand ein.", erklaerung: "Mehr Fläche bedeutet mehr Luftwiderstand. Der Springer wird bis zu einem neuen, kleineren Grenzwert abgebremst." },
];
function fallschirm(level: Level, rng: Rng): Gen {
  if (level === 1) return frage(FALLSCHIRM_1, rng);
  if (level === 2) return frage(FALLSCHIRM_2, rng);
  const v1 = pick(rng, [40, 50, 60]), A1 = pick(rng, [0.5, 0.7, 1]), f = pick(rng, [16, 25, 36, 49, 64, 100]);
  const A2 = rund(A1 * f, 6);
  const x = pick(rng, [{ k: "Fallschirm", t: "Ein Fallschirmspringer" }, { k: "Springerin", t: "Eine Fallschirmspringerin" }, { k: "Paket", t: "Ein Paket mit einem Lastenfallschirm" }]);
  return rechne({
    kontext: x.k, aufgabe: `${x.t} fällt ohne geöffneten Schirm mit der Grenzgeschwindigkeit ${zg(v1, "m/s")}. Dabei bietet ${x.k === "Paket" ? "es" : x.k === "Springerin" ? "sie" : "er"} dem Wind die Fläche ${zg(A1, "m²")}. Mit dem geöffneten Schirm beträgt die Fläche ${zg(A2, "m²")}. Der Luftwiderstand ist proportional zur Fläche und zum Quadrat der Geschwindigkeit, die Form ändert sich nicht. Wie groß ist die neue Grenzgeschwindigkeit?`,
    gegeben: [G("v₁", "bisherige Grenzgeschwindigkeit", v1, "m/s"), G("A₁", "bisherige Fläche", A1, "m²"), G("A₂", "neue Fläche", A2, "m²")], gesucht: ["v₂", "neue Grenzgeschwindigkeit", "m/s", { units: ["m/s", "m/s²", "m²", "N"] }],
    formel: F("v₂ = v₁ · sqrt(A₁ : A₂)", "v₁*sqrt(A₁/A₂)", ["v₂", "v₁", "A₁", "A₂"], [{ gleichung: "v₂ = v₁ · A₁ : A₂", grund: "Der Luftwiderstand hängt vom Quadrat der Geschwindigkeit ab. Deshalb braucht man die Wurzel aus dem Flächenverhältnis." }, { gleichung: "v₂ = v₁ · sqrt(A₂ : A₁)", grund: "Mit größerer Fläche stellt sich das Gleichgewicht schon bei kleinerer Geschwindigkeit ein. Das Flächenverhältnis muss umgekehrt stehen." }, "v₂ = v₁ · (A₁ : A₂)²"], undefined, "Im Gleichgewicht ist der Luftwiderstand gleich der Gewichtskraft. Aus $F_L \\propto A \\cdot v^{2}$ folgt $A_1 v_1^{2} = A_2 v_2^{2}$."),
    antwort: "Die neue Grenzgeschwindigkeit beträgt {wert}.",
  }, 3, rng);
}
export const dynFallschirm: BlockDef = block("dyn-fallschirm", fallschirm, { 3: "wtr" });

// ---------------------------------------------------------------------------

const SICHER_A1 = ["Der Sicherheitsgurt hält den Körper beim Aufprall zurück.", "Die Kopfstütze verhindert ein Zurückschleudern des Kopfes beim Auffahrunfall.", "Ladung im Auto wird mit Gurten gesichert.", "Kinder sitzen im Kindersitz mit Gurt."];
const SICHER_A2 = ["Die Knautschzone verlängert den Bremsweg beim Aufprall.", "Der Airbag verlängert den Weg, auf dem der Kopf abgebremst wird.", "Ein größerer Abstand zum Vordermann verlängert den Weg, auf dem man bremsen kann.", "Beim Fahrradhelm verteilt der Schaum die Bremskraft auf einen längeren Weg."];
const SICHER_A3 = ["Beim Bremsen schieben die Reifen die Straße nach vorn und die Straße bremst das Auto.", "Beim Anfahren auf Eis drehen die Räder durch, weil die Straße nicht genug Gegenkraft liefert.", "Eine Autofahrerin steuert in der Kurve, weil die Straße seitlich auf die Reifen wirkt."];
const SICHER_AXIOME = ["1. Axiom (Trägheit)", "2. Axiom ($F = m \\cdot a$)", "3. Axiom (Wechselwirkung)"];
const SICHER_3: Frage[] = [
  { kontext: "Tempo", frage: "Bei doppelter Geschwindigkeit eines Autos ist die Bewegungsenergie viermal so groß. Welche Folge hat das bei einem Aufprall mit gleichem Verformungsweg?", richtig: "Die mittlere Kraft beim Abbremsen ist viermal so groß, weil dieselbe Strecke zur Verfügung steht.", falsche: ["Die mittlere Kraft ist doppelt so groß.", "Die mittlere Kraft bleibt gleich.", "Die mittlere Kraft halbiert sich.", "Der Verformungsweg wird kleiner, die Kraft bleibt gleich.", "Die Kraft hängt nicht von der Geschwindigkeit ab."], hinweis: "Die Bremskraft ergibt sich aus $F = \\frac{m v^{2}}{2 s}$.", erklaerung: "Mit $v$ doppelt geht $v^{2}$ vierfach ein. Bei gleichem Weg ist die Kraft viermal so groß." },
  { kontext: "Abstand", frage: "Warum ist ein größerer Sicherheitsabstand bei höherem Tempo wichtig?", richtig: "Der Anhalteweg wächst stärker als das Tempo, weil der Bremsweg mit dem Quadrat der Geschwindigkeit zunimmt.", falsche: ["Der Anhalteweg wächst genauso schnell wie das Tempo.", "Der Anhalteweg bleibt bei höherem Tempo gleich.", "Der Reaktionsweg wird kürzer.", "Bei höherem Tempo bremst das Auto besser.", "Der Abstand ist nur wegen anderer Autos wichtig."], hinweis: "Denke an $s = \\frac{v^{2}}{2a}$.", erklaerung: "Der Bremsweg wächst quadratisch mit $v$. Verdoppeltes Tempo bedeutet etwa vierfachen Bremsweg." },
  { kontext: "Gurt", frage: "Warum ist der Gurt auch bei niedriger Geschwindigkeit nützlich?", richtig: "Ohne Gurt bewegt sich der Körper beim Abbremsen des Autos mit der alten Geschwindigkeit weiter und prallt an Teile des Autos.", falsche: ["Der Gurt verringert die Geschwindigkeit des Autos.", "Der Gurt hebt die Trägheit auf.", "Bei niedriger Geschwindigkeit gibt es keine Gefahr.", "Der Gurt zieht den Körper in den Sitz zurück.", "Der Gurt verringert die Masse."], hinweis: "Was macht der Körper, wenn das Auto plötzlich anhält?", erklaerung: "Der Körper behält seine Geschwindigkeit bei. Der Gurt bremst ihn über einen längeren Weg und vermeidet harte Stöße." },
  { kontext: "Airbag", frage: "Wie verringert ein Airbag die Verletzungsgefahr?", richtig: "Er verlängert den Weg, auf dem der Kopf abgebremst wird. Bei gleicher Energie ist die Kraft dann kleiner.", falsche: ["Er verringert die Masse des Kopfes.", "Er verkürzt die Zeit des Aufpralls.", "Er erhöht die Bremskraft.", "Er verhindert jede Kraft auf den Körper.", "Er hebt die Gewichtskraft auf."], hinweis: "Kraft mal Weg ergibt Energie.", erklaerung: "Mit $F \\cdot s = E_{kin}$ ist die mittlere Kraft umso kleiner, je länger der Weg $s$ ist." },
  { kontext: "Motorradhelm", frage: "Ein Helm hat innen eine dicke weiche Schicht. Warum?", richtig: "Beim Aufprall wird der Kopf auf einem längeren Weg abgebremst, dadurch ist die Kraft kleiner.", falsche: ["Die weiche Schicht verringert die Masse des Kopfes.", "Sie erhöht die Kraft auf den Kopf.", "Sie verkürzt den Bremsweg.", "Sie verhindert jede Bewegung des Kopfes.", "Sie erhöht die Geschwindigkeit beim Aufprall."], hinweis: "Denke an Weg und Kraft.", erklaerung: "Längerer Bremsweg bedeutet geringere mittlere Kraft." },
  { kontext: "Zusammenstoß", frage: "Zwei Autos mit sehr unterschiedlicher Masse stoßen zusammen. Welche Aussage stimmt?", richtig: "Beide Autos üben auf das jeweils andere gleich große Kräfte aus. Das leichtere Auto erfährt die größere Beschleunigung.", falsche: ["Das schwerere Auto übt die größere Kraft aus.", "Das leichtere Auto übt die größere Kraft aus.", "Die Autos üben keine Kräfte aufeinander aus.", "Beide haben dieselbe Beschleunigung.", "Das leichtere Auto erfährt die kleinere Beschleunigung."], hinweis: "Welches Axiom gilt beim Zusammenstoß?", erklaerung: "Nach dem 3. Axiom sind die Kräfte gleich groß. Nach dem 2. Axiom ist $a = \\frac{F}{m}$ beim leichteren Auto größer." },
];
function sicherheitVerkehr(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = [pick(rng, SICHER_A1), pick(rng, SICHER_A2), pick(rng, SICHER_A3)].map((l, i) => ({ links: l, rechts: SICHER_AXIOME[i]! }));
    return { intro: [], steps: [schritt("Welches Axiom erklärt die Wirkung der Sicherheitsmaßnahme? Ordne zu.", [zuordnen(rng, paare)], "Geht es um das Beibehalten der Bewegung, um Kraft und Weg oder um zwei Körper, die aufeinander wirken?", paare.map((p) => `${p.links} → ${p.rechts}`).join("\n"))], context: "Zuordnen" };
  }
  if (level === 3) return frage(SICHER_3, rng);
  const m = pick(rng, [60, 70, 80]), v = pick(rng, [36, 54, 72]), s = pick(rng, [0.3, 0.4, 0.5, 0.8]);
  const x = pick(rng, [{ k: "Gurt", t: "Eine Person" }, { k: "Airbag", t: "Eine Fahrerin" }, { k: "Dummy", t: "Ein Crashtest-Dummy" }]);
  const gen = rechne({
    kontext: x.k, aufgabe: `${x.t} (Masse ${zg(m, "kg")}) wird bei einem Aufprall aus der Geschwindigkeit ${zg(v, "km/h")} auf einem Weg von ${zg(s, "m")} gleichmäßig bis zum Stillstand abgebremst (Gurt oder Airbag). Wie groß ist die mittlere Bremskraft?`,
    gegeben: [G("m", "Masse", m, "kg"), G("v", "Geschwindigkeit", v / 3.6, "m/s"), G("s", "Bremsweg", s, "m")], gesucht: ["F", "mittlere Bremskraft", "kN", { exakt: true, units: ["kN", "N", "m/s²", "kg"], stellen: 3 }],
    formel: F("F = m · v² : (2 · s)", "m*v^2/(2*s)", ["F", "m", "v", "s"], [{ gleichung: "F = m · v : s", grund: "Die Geschwindigkeit muss im Quadrat stehen." }, { gleichung: "F = m · v² : s", grund: "Beim gleichmäßigen Abbremsen gilt $v^{2} = 2 \\cdot a \\cdot s$. Der Faktor 2 steht im Nenner." }, "F = m · v² · s : 2"], undefined, "Berechne $a = \\frac{v^{2}}{2 s}$ und dann $F = m \\cdot a$."),
    antwort: "Die mittlere Bremskraft beträgt {wert}.",
  }, 2, rng);
  gen.steps = [vorabUmrechnen([{ symbol: "v", wert: v, von: "km/h", nach: "m/s" }]), ...gen.steps];
  return gen;
}
export const dynSicherheitVerkehr: BlockDef = block("dyn-sicherheit-verkehr", sicherheitVerkehr);

// ===========================================================================
// 2.6 Zentripetalkraft

const FZ_FALSCH: GgfraFalsch = [{ gleichung: "F_Z = m · v : r", grund: "Die Geschwindigkeit muss im Quadrat stehen: $F_Z = \\frac{m v^{2}}{r}$." }, { gleichung: "F_Z = m · v² · r", grund: "Bei engerem Kreis ist die Kraft größer. Der Radius steht im Nenner." }, "F_Z = m · r : v²"];
const ZP_SZENEN = [
  { k: "Hammerwurf", wer: "Eine Hammerwerferin lässt einen Hammer kreisen", t: (m: string, v: string, r: string) => `Eine Hammerwerferin lässt einen Hammer der Masse ${m} mit der Bahngeschwindigkeit ${v} auf einem Kreis mit dem Radius ${r} kreisen.`, m: [4, 5, 7.26], v: [10, 15, 20, 25], r: [1.5, 1.8, 2] },
  { k: "Auto in der Kurve", wer: "Ein Auto fährt durch eine Kurve", t: (m: string, v: string, r: string) => `Ein Auto der Masse ${m} fährt mit ${v} durch eine Kurve mit dem Radius ${r}.`, m: [800, 1000, 1200, 1500], v: [10, 15, 20, 25], r: [50, 75, 100, 150] },
  { k: "Kettenkarussell", wer: "Ein Kind fliegt in einem Kettenkarussell", t: (m: string, v: string, r: string) => `Ein Kind der Masse ${m} fliegt in einem Kettenkarussell mit ${v} auf einem Kreis mit dem Radius ${r}.`, m: [25, 30, 40, 50], v: [4, 5, 6, 8], r: [4, 5, 6, 8] },
  { k: "Fahrrad", wer: "Eine Radfahrerin fährt durch eine Kurve", t: (m: string, v: string, r: string) => `Eine Radfahrerin mit Rad (zusammen ${m}) fährt mit ${v} durch eine Kurve mit dem Radius ${r}.`, m: [60, 70, 80, 90], v: [4, 5, 6, 8], r: [8, 10, 15, 20] },
  { k: "Zug", wer: "Ein Zug fährt durch einen Kurvenbogen", t: (m: string, v: string, r: string) => `Ein Zug der Masse ${m} fährt mit ${v} durch einen Kurvenbogen mit dem Radius ${r}.`, m: [100000, 200000, 400000], v: [20, 30, 40], r: [500, 800, 1000, 1500] },
  { k: "Schleuder", wer: "Ein Stein kreist in einer Schleuder", t: (m: string, v: string, r: string) => `Ein Stein der Masse ${m} kreist in einer Schleuder mit ${v} auf einem Kreis mit dem Radius ${r}.`, m: [0.1, 0.2, 0.5], v: [10, 15, 20], r: [0.5, 0.8, 1] },
];
function zentripetalkraft(level: Level, rng: Rng): Gen {
  const x = pick(rng, ZP_SZENEN);
  const m = pick(rng, x.m), v = pick(rng, x.v), r = pick(rng, x.r);
  if (level === 1) {
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(m, "kg"), zg(v, "m/s"), zg(r, "m"))} Wie groß ist die Zentripetalkraft?`,
      gegeben: [G("m", "Masse", m, "kg"), G("v", "Geschwindigkeit", v, "m/s"), G("r", "Radius", r, "m")], gesucht: ["F_Z", "Zentripetalkraft", "N", { units: ["N", "kg", "m/s", "J"], stellen: 3 }],
      formel: F("F_Z = m · v² : r", "m*v^2/r", ["F_Z", "m", "v", "r"], FZ_FALSCH), antwort: "Die Zentripetalkraft beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const fz = rund((m * v * v) / r, 3);
    if (rng() < 0.5) {
      return rechne({
        kontext: x.k, aufgabe: `${x.wer}. Die Masse beträgt ${zg(m, "kg")}, die Bahngeschwindigkeit ${zg(v, "m/s")}. Die Zentripetalkraft beträgt ${zg(fz, "N")}. Wie groß ist der Radius der Kreisbahn?`,
        gegeben: [G("F_Z", "Zentripetalkraft", fz, "N"), G("m", "Masse", m, "kg"), G("v", "Geschwindigkeit", v, "m/s")], gesucht: ["r", "Radius", "m", { units: ["m", "N", "m/s", "kg"], stellen: 3 }],
        formel: F("F_Z = m · v² : r", "m*v^2/r", ["F_Z", "m", "v", "r"], FZ_FALSCH, "m*v^2/F_Z", "Gesucht ist der Radius. Stelle die Formel um."), antwort: "Der Radius beträgt {wert}.",
      }, 2, rng);
    }
    return rechne({
      kontext: x.k, aufgabe: `${x.wer}. Die Masse beträgt ${zg(m, "kg")}, der Radius der Kreisbahn ${zg(r, "m")}. Die Zentripetalkraft beträgt ${zg(fz, "N")}. Wie groß ist die Bahngeschwindigkeit?`,
      gegeben: [G("F_Z", "Zentripetalkraft", fz, "N"), G("m", "Masse", m, "kg"), G("r", "Radius", r, "m")], gesucht: ["v", "Bahngeschwindigkeit", "m/s", { units: ["m/s", "N", "m", "kg"], stellen: 3 }],
      formel: F("F_Z = m · v² : r", "m*v^2/r", ["F_Z", "m", "v", "r"], FZ_FALSCH, "sqrt(F_Z*r/m)", "Gesucht ist die Geschwindigkeit. Stelle die Formel um und denke an die Wurzel."), antwort: "Die Bahngeschwindigkeit beträgt {wert}.",
    }, 2, rng);
  }
  const mm = pick(rng, [0.2, 0.5, 1, 2, 5, 50, 70, 1000]);
  const rr = pick(rng, [0.5, 1, 2, 3, 5, 10]);
  const T = pick(rng, [1, 2, 3, 4, 5]);
  const y = pick(rng, [
    { k: "Schleuder", t: `Eine Kugel der Masse ${zg(mm, "kg")} kreist an einer Schnur mit dem Radius ${zg(rr, "m")} und braucht für einen Umlauf ${zg(T, "s")}.` },
    { k: "Karussell", t: `Ein Kind der Masse ${zg(mm, "kg")} sitzt auf einem Karussell im Abstand ${zg(rr, "m")} von der Achse. Ein Umlauf dauert ${zg(T, "s")}.` },
    { k: "Zentrifuge", t: `Eine Probe der Masse ${zg(mm, "kg")} liegt in einer Zentrifuge im Abstand ${zg(rr, "m")} von der Achse. Ein Umlauf dauert ${zg(T, "s")}.` },
  ]);
  const fz = (4 * Math.PI ** 2 * mm * rr) / (T * T);
  const gen = rechne({
    kontext: y.k, aufgabe: `${y.t} Wie groß ist die Zentripetalkraft?`,
    gegeben: [G("m", "Masse", mm, "kg"), G("r", "Radius", rr, "m"), G("T", "Umlaufdauer", T, "s")], gesucht: ["F_Z", "Zentripetalkraft", "N", { units: ["N", "kg", "m/s", "J"], stellen: 3 }],
    formel: F("F_Z = 4π² · m · r : (T²)", "4*π^2*m*r/T^2", ["F_Z", "m", "r", "T"], [{ gleichung: "F_Z = 4π · m · r : T", grund: "Die Umlaufdauer muss im Quadrat stehen, und auch $\\pi$ geht quadratisch ein." }, { gleichung: "F_Z = 4π² · m · r · T²", grund: "Je länger ein Umlauf dauert, desto kleiner ist die Kraft. $T^{2}$ steht im Nenner." }, "F_Z = 2π · m · r : (T²)"], undefined, "Setze $v = \\frac{2 \\pi r}{T}$ in $F_Z = \\frac{m v^{2}}{r}$ ein."),
    antwort: "Die Zentripetalkraft beträgt {wert}.",
  }, 3, rng);
  const verh = fz / (mm * 9.81);
  const opt = (f: number) => `Etwa das ${dez(rund(f, 2))}-Fache der Gewichtskraft.`;
  const kand = [verh, verh / 10, verh * 10, verh / 100].map((f) => rund(f, 2));
  gen.steps.push(schritt("Vergleiche mit der Gewichtskraft des Körpers ($F_G = m \\cdot g$ mit $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$). Das Wievielfache ist die Zentripetalkraft?", [wahl(rng, opt(kand[0]!), kand.slice(1).map((f) => opt(f)))], "Teile die Zentripetalkraft durch die Gewichtskraft.", `$\\frac{${dez(rund(fz, 4))}\\,\\mathsf{N}}{${dez(rund(mm * 9.81, 4))}\\,\\mathsf{N}} \\approx ${dez(kand[0]!)}$`));
  return gen;
}
export const dynZentripetalkraft: BlockDef = block("dyn-zentripetalkraft", zentripetalkraft, { 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

const ZP_UR = [
  { kraft: "Seilkraft (Zugkraft des Seils)", bsp: ["Ein Hammer kreist an einem Drahtseil um die Werferin.", "Ein Stein wird an einer Schnur im Kreis geschwungen.", "Ein Sitz eines Kettenkarussells hängt an Ketten und dreht sich.", "Eine Kugel kreist an einem Faden um einen Finger."] },
  { kraft: "Haftreibungskraft", bsp: ["Ein Auto fährt durch eine Kurve.", "Ein Fahrrad fährt durch eine Kurve.", "Eine Münze liegt am Rand einer Drehscheibe und dreht sich mit.", "Ein Kind sitzt auf einer Drehscheibe und hält sich nicht fest."] },
  { kraft: "Normalkraft (Druck der Wand)", bsp: ["Wäsche liegt in einer schleudernden Trommel an der Wand.", "Ein Motorradfahrer fährt an der Innenwand einer Wand des Todes.", "Ein Kind klebt in einer Rotor-Attraktion an der Wand.", "Wasser in einem schnell kreisenden Eimer drückt gegen den Boden."] },
  { kraft: "Gravitationskraft", bsp: ["Der Mond umkreist die Erde.", "Ein Satellit umkreist die Erde.", "Die Erde umkreist die Sonne.", "Die Raumstation ISS umkreist die Erde."] },
];
const ZP_UR2: Frage[] = [
  { kontext: "Hammer", frage: "Eine Hammerwerferin dreht den Hammer an einem Seil im waagerechten Kreis. Welche Kraft liefert die Zentripetalkraft?", richtig: "Die Zugkraft des Seils, die zur Werferin hin zeigt.", falsche: ["Die Gewichtskraft des Hammers.", "Eine Fliehkraft nach außen.", "Die Luftreibung.", "Die Haftreibung am Boden.", "Die Normalkraft der Luft."], hinweis: "Welche Kraft zeigt zum Mittelpunkt?", erklaerung: "Das Seil zieht den Hammer zur Mitte. Diese Seilkraft ist die Zentripetalkraft." },
  { kontext: "Kurve", frage: "Ein Auto fährt auf ebener Straße durch eine Kurve. Welche Kraft liefert die Zentripetalkraft?", richtig: "Die Haftreibung zwischen Reifen und Straße, die zur Kurveninnenseite zeigt.", falsche: ["Die Gewichtskraft des Autos.", "Eine Kraft nach außen, die das Auto in der Kurve hält.", "Die Luft.", "Der Motor.", "Die Normalkraft der Straße."], hinweis: "Welche Kraft zeigt waagerecht zur Kurveninnenseite?", erklaerung: "Die Reifen übertragen eine seitliche Haftreibungskraft. Auf Eis fehlt sie, das Auto rutscht geradeaus." },
  { kontext: "Mond", frage: "Der Mond umkreist die Erde. Welche Kraft liefert die Zentripetalkraft?", richtig: "Die Gravitationskraft der Erde auf den Mond.", falsche: ["Eine Seilkraft zwischen Erde und Mond.", "Die Haftreibung im All.", "Eine Fliehkraft des Mondes nach außen.", "Die Normalkraft der Erde.", "Die Gravitationskraft der Sonne allein."], hinweis: "Welche Kraft hält den Mond auf der Bahn?", erklaerung: "Die Erde zieht den Mond an. Diese Gravitationskraft zeigt zum Mittelpunkt der Mondbahn." },
  { kontext: "Wäsche", frage: "Beim Schleudern drückt die Trommelwand auf die nasse Wäsche. Welche Kraft liefert dort die Zentripetalkraft?", richtig: "Die Normalkraft der Trommelwand auf die Wäsche.", falsche: ["Die Gewichtskraft der Wäsche.", "Eine Fliehkraft der Wäsche.", "Die Haftreibung der Luft.", "Die Seilkraft.", "Die Gravitationskraft der Trommel."], hinweis: "Welche Kraft zeigt von der Wand zur Mitte?", erklaerung: "Die Wand drückt die Wäsche zur Achse hin. Das Wasser fliegt durch die Löcher geradeaus davon." },
  { kontext: "Pendel", frage: "Ein Gewicht hängt an einem Faden und kreist als Kegelpendel. Woher kommt die Zentripetalkraft?", richtig: "Sie ist die waagerechte Komponente der Fadenkraft, die zur Mitte zeigt.", falsche: ["Sie ist die Gewichtskraft allein.", "Sie ist eine Fliehkraft nach außen.", "Sie ist die Normalkraft.", "Sie ist die senkrechte Komponente der Fadenkraft.", "Sie ist die Summe von Gewichts- und Fadenkraft."], hinweis: "Zerlege die Fadenkraft in zwei Komponenten.", erklaerung: "Die Fadenkraft hat eine senkrechte Komponente, die das Gewicht trägt, und eine waagerechte, die zur Mitte zeigt." },
  { kontext: "Karussell", frage: "Ein Kind sitzt auf einem Karussellpferd und hält sich an der Stange. Welche Kraft liefert die Zentripetalkraft?", richtig: "Die Kraft von Stange und Sitz auf das Kind, die zur Achse zeigt.", falsche: ["Die Gewichtskraft des Kindes.", "Eine Fliehkraft des Kindes.", "Die Luftreibung.", "Die Gravitationskraft der Achse.", "Die Gewichtskraft der Stange."], hinweis: "Wer zwingt das Kind auf die Kreisbahn?", erklaerung: "Stange und Sitz üben eine Kraft zur Achse hin aus. Ohne sie würde das Kind geradeaus fliegen." },
];
const ZP_UR3: Frage[] = [
  { kontext: "Looping oben", frage: "Eine Achterbahn fährt oben im Looping. Welche Kräfte wirken auf den Wagen, und was zeigt zur Mitte?", richtig: "Gewichtskraft und Normalkraft der Schiene zeigen beide nach unten, zur Mitte. Ihre Summe ist die Zentripetalkraft.", falsche: ["Die Gewichtskraft zeigt nach unten, die Normalkraft nach oben, die Summe ist null.", "Nur die Normalkraft zeigt zur Mitte, die Gewichtskraft nicht.", "Nur die Gewichtskraft zeigt zur Mitte, die Normalkraft nicht.", "Eine Fliehkraft zeigt zur Mitte.", "Die Normalkraft zeigt nach oben, die Gewichtskraft nach oben."], hinweis: "Oben liegt der Mittelpunkt des Kreises unter dem Wagen.", erklaerung: "Oben zeigt alles zur Mitte nach unten. Die resultierende Kraft $F_G + F_N$ ist die Zentripetalkraft." },
  { kontext: "Looping unten", frage: "Dieselbe Achterbahn fährt unten durch den Looping. Welche Aussage über die Kräfte stimmt?", richtig: "Die Normalkraft zeigt nach oben und ist größer als die Gewichtskraft. Ihre Differenz ist die Zentripetalkraft.", falsche: ["Die Normalkraft zeigt nach unten.", "Die Normalkraft ist kleiner als die Gewichtskraft.", "Die Normalkraft ist gleich der Gewichtskraft.", "Es wirkt keine Normalkraft.", "Die Gewichtskraft zeigt zur Mitte."], hinweis: "Unten liegt der Mittelpunkt des Kreises über dem Wagen.", erklaerung: "Die resultierende Kraft muss nach oben zeigen. Deshalb muss die Normalkraft größer als die Gewichtskraft sein." },
  { kontext: "Mindestgeschwindigkeit", frage: "Ein Eimer mit Wasser wird im senkrechten Kreis geschwungen. Oben läuft das Wasser nicht aus. Was gilt dort?", richtig: "Die Gewichtskraft allein reicht oder übersteigt die nötige Zentripetalkraft, das Wasser wird zum Boden des Eimers gedrückt.", falsche: ["Die Fliehkraft hält das Wasser im Eimer.", "Das Wasser hat keine Gewichtskraft mehr.", "Die Luft trägt das Wasser.", "Die Gewichtskraft zeigt nach oben.", "Es wirkt keine Kraft auf das Wasser."], hinweis: "Wie groß muss die Zentripetalkraft oben sein?", erklaerung: "Ist die Geschwindigkeit groß genug, braucht das Wasser mehr Kraft nach unten als die Gewichtskraft liefert. Der Eimerboden drückt es zusätzlich nach unten." },
  { kontext: "Bahnkurve", frage: "Eine Bahnkurve ist überhöht (der äußere Schienenstrang liegt höher). Welche Wirkung hat das?", richtig: "Die Normalkraft der Schienen zeigt etwas zur Kurveninnenseite und liefert einen Teil der Zentripetalkraft.", falsche: ["Die Gewichtskraft wird kleiner.", "Der Zug wird leichter.", "Die Fliehkraft wird aufgehoben.", "Der Zug fährt schneller.", "Die Normalkraft zeigt nach außen."], hinweis: "Zeichne die Normalkraft senkrecht zur geneigten Fahrbahn.", erklaerung: "Bei geneigter Fahrbahn hat die Normalkraft eine waagerechte Komponente zur Kurveninnenseite." },
  { kontext: "Resultierende", frage: "Ein Körper kreist mit konstanter Geschwindigkeit auf einer waagerechten Kreisbahn. Was gilt für die resultierende Kraft?", richtig: "Sie ist die Zentripetalkraft und zeigt zur Mitte. Sie ist kein eigener zusätzlicher Pfeil, sondern die Summe der wirkenden Kräfte.", falsche: ["Sie ist gleich 0, weil die Geschwindigkeit konstant ist.", "Sie zeigt in Bewegungsrichtung.", "Sie ist eine zusätzliche Kraft neben den anderen.", "Sie zeigt nach außen.", "Sie ist so groß wie die Gewichtskraft."], hinweis: "Die Zentripetalkraft ist kein eigener Kraftpfeil im Kräfteplan, sondern das Ergebnis.", erklaerung: "Die Zentripetalkraft ist die Resultierende der wirkenden Kräfte. Sie zeigt zur Mitte." },
];
function zentripetalUrsache(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = ZP_UR.map((z) => ({ links: pick(rng, z.bsp), rechts: z.kraft }));
    return { intro: [], steps: [schritt("Welche Kraft liefert bei jedem Beispiel die Zentripetalkraft? Ordne zu.", [zuordnen(rng, paare)], "Frage dich: Was zwingt den Körper auf die Kreisbahn?", paare.map((p) => `${p.links} → ${p.rechts}`).join("\n"))], context: "Zuordnen" };
  }
  return frage(level === 2 ? ZP_UR2 : ZP_UR3, rng);
}
export const dynZentripetalUrsache: BlockDef = block("dyn-zentripetal-ursache", zentripetalUrsache);

// ---------------------------------------------------------------------------

const ZPA_1: Zusammenhang[] = [
  { kontext: "m", ursache: (k) => `Ein Körper kreist mit gleichbleibender Geschwindigkeit auf einer festen Kreisbahn. Seine Masse wird ${k}.`, wirkung: "Was passiert mit der Zentripetalkraft?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Die Zentripetalkraft ist proportional zur Masse.", erklaerung: () => "Aus $F_Z = \\frac{m v^{2}}{r}$ folgt: $F_Z$ ist proportional zu $m$." },
  { kontext: "v", ursache: (k) => `Ein Körper kreist auf einer festen Kreisbahn. Seine Geschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der Zentripetalkraft?", p: 2, ks: [2, 3, 0.5], hinweis: "Die Geschwindigkeit geht im Quadrat ein.", erklaerung: () => "Aus $F_Z = \\frac{m v^{2}}{r}$ folgt: $F_Z$ ist proportional zu $v^{2}$." },
  { kontext: "m Auto", ursache: (k) => `Ein Auto wird durch Beladung ${k === "verdoppelt" ? "doppelt" : k === "verdreifacht" ? "dreimal" : k === "vervierfacht" ? "viermal" : "halb"} so schwer. Es fährt mit gleicher Geschwindigkeit durch dieselbe Kurve.`, wirkung: "Wie ändert sich die nötige Zentripetalkraft?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "$F_Z$ ist proportional zur Masse.", erklaerung: () => "Doppelte Masse braucht doppelte Zentripetalkraft." },
  { kontext: "v Rad", ursache: (k) => `Eine Radfahrerin fährt durch eine Kurve mit festem Radius. Ihre Geschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der nötigen Zentripetalkraft?", p: 2, ks: [2, 3, 0.5], hinweis: "Die Geschwindigkeit geht im Quadrat ein.", erklaerung: () => "$F_Z \\propto v^{2}$." },
];
const ZPA_2: Zusammenhang[] = [
  { kontext: "r", ursache: (k) => `Ein Körper kreist mit gleichbleibender Geschwindigkeit. Der Radius der Kreisbahn wird ${k}.`, wirkung: "Was passiert mit der Zentripetalkraft?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Der Radius steht im Nenner.", erklaerung: () => "Aus $F_Z = \\frac{m v^{2}}{r}$ folgt: $F_Z$ ist umgekehrt proportional zu $r$." },
  { kontext: "r Kurve", ursache: (k) => `Ein Auto fährt mit gleicher Geschwindigkeit durch eine Kurve. Der Kurvenradius wird ${k}.`, wirkung: "Wie ändert sich die nötige Haftreibungskraft?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Der Radius steht im Nenner.", erklaerung: () => "Eine engere Kurve braucht eine größere Zentripetalkraft." },
  { kontext: "r Karussell", ursache: (k) => `Auf einem Karussell mit konstanter Umlaufdauer rückt ein Kind von der Achse weg: Sein Abstand wird ${k}.`, wirkung: "Was passiert mit der Zentripetalkraft auf das Kind?", p: 1, ks: [2, 3, 0.5], hinweis: "Bei fester Umlaufdauer ist $F_Z = \\frac{4 \\pi^{2} m r}{T^{2}}$.", erklaerung: () => "Bei festem $T$ ist $F_Z$ proportional zu $r$." },
  { kontext: "r Schleuder", ursache: (k) => `Eine Schleuder wird mit gleichbleibender Umlaufdauer geschwungen. Die Schnur wird ${k}.`, wirkung: "Was passiert mit der Zentripetalkraft?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Bei festem $T$ ist $F_Z \\propto r$.", erklaerung: () => "Bei gleicher Umlaufdauer wächst die Kraft mit dem Radius." },
];
function zentripetalAbhaengigkeitDyn(level: Level, rng: Rng): Gen {
  if (level === 1) return faktorFrage(ZPA_1, rng);
  if (level === 2) return faktorFrage(ZPA_2, rng);
  const [m, r] = pick(rng, [[0.2, 0.5], [0.5, 1], [0.5, 2], [1, 1], [1, 2], [0.2, 2], [2, 2]] as [number, number][]);
  const x = pick(rng, [{ k: "Zentripetalkraft-Gerät", t: "Mit einem Gerät für Kreisbewegungen" }, { k: "Drehtisch", t: "Mit einem Drehtisch und einem Kraftmesser" }, { k: "Schleudergerät", t: "Mit einem Schleudergerät" }]);
  const mr = messreihe({
    aufgabe: `${x.t} misst du die Zentripetalkraft auf einen Körper der Masse ${zg(m, "kg")} bei verschiedenen Geschwindigkeiten. Der Radius beträgt ${zg(r, "m")}. Bestimme aus den Messwerten die Masse des Körpers und prüfe, ob der Wert stimmt.`, stufe: 3,
    x: { symbol: "v", name: "Geschwindigkeit", einheit: "m·s⁻¹" }, y: { symbol: "F", name: "Zentripetalkraft", einheit: "N" }, xs: [1, 2, 3, 4, 5, 6], modell: "quadratisch", params: [m / r],
    steigung: { einheit: "kg/m", units: ["kg/m", "N", "m", "kg"] },
    ergebnis: { symbol: "m", name: "Masse", einheit: "kg", aus: (steigung) => steigung * r, formel: "$m = m_{\\mathrm{Steig}} \\cdot r$" },
    deutung: { frage: "Was bedeutet die Steigung der Ausgleichsgeraden im Diagramm $F_Z$ gegen $v^{2}$?", richtig: "Die Steigung ist $\\frac{m}{r}$, denn es gilt $F_Z = \\frac{m}{r} \\cdot v^{2}$.", falsch: ["Die Steigung ist die Masse allein.", "Die Steigung ist der Radius.", "Die Steigung ist die Zentripetalkraft."] },
  }, rng);
  return aus(mr, x.k);
}
export const dynZentripetalAbhaengigkeit: BlockDef = block("dyn-zentripetal-abhaengigkeit", zentripetalAbhaengigkeitDyn);

// ---------------------------------------------------------------------------

const FACH: Parameters<typeof fachsprache>[0][] = [
  { satz: ["Auf", "eine", "kreisende", "Kugel", "wirkt", "die", "Fliehkraft", "zum", "Mittelpunkt", "hin."], fehler: 6, ersatz: { richtig: "Zentripetalkraft", falsch: [{ text: "Gewichtskraft", grund: "Die Gewichtskraft zeigt nach unten, nicht zum Mittelpunkt." }, { text: "Reibungskraft", grund: "Eine Reibungskraft zeigt der Bewegung entgegen, nicht zum Mittelpunkt." }, { text: "Auftriebskraft", grund: "Der Auftrieb wirkt in Flüssigkeiten und Gasen nach oben." }] }, begruendung: "Die Kraft, die zum Mittelpunkt zeigt, heißt Zentripetalkraft. Eine „Fliehkraft“ nach außen wirkt nur als Scheinkraft im mitdrehenden Bezugssystem." },
  { satz: ["Die", "Winkelgeschwindigkeit", "gibt", "an,", "wie", "viele", "Meter", "pro", "Sekunde", "ein", "Körper", "auf", "der", "Kreisbahn", "zurücklegt."], fehler: 1, ersatz: { richtig: "Bahngeschwindigkeit", falsch: [{ text: "Frequenz", grund: "Die Frequenz gibt die Zahl der Umläufe pro Sekunde an." }, { text: "Umlaufdauer", grund: "Die Umlaufdauer ist die Zeit für einen Umlauf, sie wird in Sekunden angegeben." }, { text: "Beschleunigung", grund: "Die Beschleunigung hat die Einheit $\\mathsf{\\frac{m}{s^{2}}}$." }] }, begruendung: "Meter pro Sekunde gehören zur Bahngeschwindigkeit. Die Winkelgeschwindigkeit wird in Radiant pro Sekunde angegeben." },
  { satz: ["Die", "Umlaufdauer", "gibt", "an,", "wie", "viele", "Umläufe", "pro", "Sekunde", "stattfinden."], fehler: 1, ersatz: { richtig: "Frequenz", falsch: [{ text: "Bahngeschwindigkeit", grund: "Die Bahngeschwindigkeit wird in $\\mathsf{\\frac{m}{s}}$ angegeben." }, { text: "Winkelgeschwindigkeit", grund: "Die Winkelgeschwindigkeit wird in $\\mathsf{\\frac{rad}{s}}$ angegeben." }, { text: "Beschleunigung", grund: "Die Beschleunigung hat die Einheit $\\mathsf{\\frac{m}{s^{2}}}$." }] }, begruendung: "Die Zahl der Umläufe pro Sekunde ist die Frequenz. Die Umlaufdauer ist die Zeit für einen Umlauf." },
  { satz: ["Der", "Hammer", "fliegt", "nach", "dem", "Loslassen", "in", "Richtung", "der", "Zentripetalkraft", "davon."], fehler: 9, ersatz: { richtig: "Tangente", falsch: [{ text: "Normalen", grund: "Die Normale steht senkrecht auf der Kreisbahn und zeigt zum Mittelpunkt." }, { text: "Sekante", grund: "Eine Sekante schneidet den Kreis, so fliegt der Hammer nicht." }, { text: "Gravitation", grund: "Die Gravitation zieht nach unten." }] }, begruendung: "Ohne Kraft bleibt die Geschwindigkeit erhalten. Der Hammer fliegt in Richtung der Geschwindigkeit, also entlang der Tangente." },
  { satz: ["Die", "Kraft,", "die", "den", "Körper", "zum", "Mittelpunkt", "zieht,", "heißt", "Fliehkraft."], fehler: 9, ersatz: { richtig: "Zentripetalkraft", falsch: [{ text: "Gewichtskraft", grund: "Die Gewichtskraft entsteht durch die Anziehung der Erde und zeigt nach unten." }, { text: "Federkraft", grund: "Die Federkraft entsteht in einer verformten Feder." }, { text: "Reibungskraft", grund: "Die Reibungskraft wirkt der Bewegung entgegen." }] }, begruendung: "Die Kraft zum Mittelpunkt heißt Zentripetalkraft („zum Zentrum strebend“)." },
  { satz: ["Die", "Frequenz", "gibt", "an,", "wie", "lange", "ein", "Umlauf", "dauert."], fehler: 1, ersatz: { richtig: "Umlaufdauer", falsch: [{ text: "Bahngeschwindigkeit", grund: "Die Bahngeschwindigkeit wird in $\\mathsf{\\frac{m}{s}}$ angegeben." }, { text: "Beschleunigung", grund: "Die Beschleunigung hat die Einheit $\\mathsf{\\frac{m}{s^{2}}}$." }, { text: "Zentripetalkraft", grund: "Die Zentripetalkraft ist eine Kraft und wird in N angegeben." }] }, begruendung: "Wie lange ein Umlauf dauert, sagt die Umlaufdauer. Die Frequenz zählt die Umläufe pro Sekunde." },
  { satz: ["Die", "Einheit", "der", "Winkelgeschwindigkeit", "ist", "Meter", "pro", "Sekunde."], fehler: 5, ersatz: { richtig: "Radiant", falsch: [{ text: "Kilogramm", grund: "Kilogramm ist die Einheit der Masse." }, { text: "Newton", grund: "Newton ist die Einheit der Kraft." }, { text: "Joule", grund: "Joule ist die Einheit der Energie." }] }, begruendung: "Die Winkelgeschwindigkeit gibt den überstrichenen Winkel pro Sekunde an, also Radiant pro Sekunde. Meter pro Sekunde gehören zur Bahngeschwindigkeit." },
  { satz: ["Die", "Einheit", "der", "Frequenz", "ist", "Sekunde."], fehler: 5, ersatz: { richtig: "Hertz", falsch: [{ text: "Meter", grund: "Meter ist die Einheit der Länge." }, { text: "Newton", grund: "Newton ist die Einheit der Kraft." }, { text: "Radiant", grund: "Radiant gehört zum Winkel." }] }, begruendung: "Die Frequenz hat die Einheit Hertz (Umläufe pro Sekunde). Die Sekunde ist die Einheit der Umlaufdauer." },
  { satz: ["Ein", "Körper", "auf", "einer", "Kreisbahn", "hat", "eine", "Beschleunigung,", "die", "vom", "Mittelpunkt", "wegzeigt."], fehler: 11, ersatz: { richtig: "hinzeigt", falsch: [{ text: "mitläuft", grund: "Die Beschleunigung läuft nicht mit, sie zeigt in eine bestimmte Richtung." }, { text: "zurückbleibt", grund: "Das passt nicht zu einer Richtung." }, { text: "verschwindet", grund: "Die Beschleunigung ist bei der Kreisbewegung nicht null." }] }, begruendung: "Die Beschleunigung bei der Kreisbewegung zeigt zum Mittelpunkt hin." },
];
const KREIS_ERKLAEREN_2: Frage[] = [
  { kontext: "Seil reißt", frage: "Eine Kugel kreist an einem Seil in einer waagerechten Ebene. Das Seil reißt. Wie bewegt sich die Kugel weiter (von oben gesehen)?", richtig: "Geradlinig in Richtung der Tangente an der Stelle, an der das Seil riss.", falsche: ["Auf der Kreisbahn weiter.", "Radial nach außen, vom Mittelpunkt weg.", "Radial nach innen, zum Mittelpunkt.", "Auf einer Spirale nach außen.", "Sie bleibt an der Stelle liegen."], hinweis: "Welche Kraft fehlt nach dem Reißen?", erklaerung: "Ohne Zentripetalkraft bleibt die Geschwindigkeit erhalten. Die Kugel bewegt sich in Richtung der letzten Geschwindigkeit, also tangential." },
  { kontext: "Wassertropfen", frage: "Ein Tropfen löst sich von einem schnell drehenden Fahrradreifen. Wohin fliegt er?", richtig: "Tangential, in Richtung der Geschwindigkeit des Reifens an dieser Stelle.", falsche: ["Radial nach außen.", "Radial nach innen.", "Entgegen der Drehrichtung.", "Senkrecht nach oben, unabhängig von der Drehrichtung.", "Auf einer Kreisbahn weiter."], hinweis: "Welche Richtung hatte der Tropfen vor dem Ablösen?", erklaerung: "Der Tropfen behält seine Geschwindigkeit bei. Er fliegt tangential davon und fällt dann nach unten." },
  { kontext: "Hammerwurf", frage: "Eine Hammerwerferin lässt den Hammer los. In welche Richtung muss sie loslassen, damit der Hammer möglichst weit in Wurfrichtung fliegt?", richtig: "Genau dann, wenn die Tangente an die Kreisbahn in Wurfrichtung zeigt.", falsche: ["Wenn der Hammer genau in Wurfrichtung vor ihr ist.", "Wenn der Hammer hinter ihr ist.", "Wenn die Seilkraft am größten ist.", "Zu einem beliebigen Zeitpunkt.", "Wenn der Hammer genau über ihr ist."], hinweis: "In welche Richtung fliegt der Hammer nach dem Loslassen?", erklaerung: "Er fliegt in Richtung der Tangente. Deshalb muss die Tangente in Wurfrichtung zeigen." },
  { kontext: "Auto auf Eis", frage: "Ein Auto fährt auf glattem Eis in eine Kurve und rutscht geradeaus. Welche Erklärung stimmt?", richtig: "Auf Eis ist die Haftreibung klein. Die Zentripetalkraft reicht nicht aus, das Auto behält seine Richtung bei und fährt geradeaus.", falsche: ["Eine Fliehkraft schleudert das Auto nach außen.", "Das Auto wird leichter.", "Der Motor schiebt das Auto nach außen.", "Das Eis zieht das Auto geradeaus.", "Die Gewichtskraft wirkt nach außen."], hinweis: "Wer liefert die Zentripetalkraft?", erklaerung: "Die Haftreibung liefert die Zentripetalkraft. Fehlt sie, bewegt sich das Auto nach dem Trägheitssatz geradeaus." },
  { kontext: "Mitfahren", frage: "Du sitzt im Auto und wirst in der Linkskurve nach rechts gegen die Tür gedrückt. Welche Beschreibung ist physikalisch richtig?", richtig: "Du willst geradeaus weiter. Die Tür übt eine Kraft nach links, zur Kurvenmitte, auf dich aus.", falsche: ["Eine Fliehkraft drückt dich nach rechts.", "Das Auto zieht dich nach rechts.", "Die Tür zieht dich nach links.", "Die Gewichtskraft drückt dich nach rechts.", "Es wirkt keine Kraft auf dich."], hinweis: "Beschreibe aus Sicht eines ruhenden Beobachters am Straßenrand.", erklaerung: "Ohne Kraft würdest du geradeaus fahren. Die Tür zwingt dich auf die Kreisbahn. Die „Fliehkraft“ gibt es nur als Gefühl im mitdrehenden Auto." },
];
const KREIS_ERKLAEREN_3: Frage[] = [
  { kontext: "Karussell", frage: "Mia sagt: „Im Karussell werde ich von der Fliehkraft nach außen gedrückt.“ Wie erklärst du die Situation richtig?", richtig: "Du würdest ohne Kraft geradeaus weiterfliegen. Der Sitz oder die Kette übt eine Kraft zur Mitte aus. Die „Fliehkraft“ ist nur das Gefühl der Trägheit im drehenden Karussell.", falsche: ["Mia hat recht: Es wirkt eine echte Kraft nach außen.", "Es wirkt nur die Gewichtskraft, sonst keine Kraft.", "Eine Kraft nach außen und eine nach innen heben sich auf.", "Es wirkt eine Kraft in Bewegungsrichtung.", "Die Fliehkraft ist größer als die Zentripetalkraft."], hinweis: "Welche Kraft muss auf dich wirken, damit du auf der Kreisbahn bleibst?", erklaerung: "Von außen betrachtet wirkt auf dich nur die Kraft von Sitz und Kette zur Mitte. Sie ist die Zentripetalkraft. Das Gefühl nach außen kommt von deiner Trägheit." },
  { kontext: "Waschmaschine", frage: "Jonas sagt: „Die Fliehkraft schleudert das Wasser aus der Wäsche.“ Wie sieht die Erklärung mit den newtonschen Axiomen aus?", richtig: "Die Wäsche wird von der Trommelwand zur Mitte gedrückt. Das Wasser fliegt durch die Löcher geradeaus davon, weil auf das Wasser keine Kraft zur Mitte wirkt.", falsche: ["Eine Kraft nach außen presst das Wasser durch die Löcher.", "Das Wasser wird von der Trommel abgestoßen.", "Das Wasser wird leichter und steigt auf.", "Das Wasser wird leichter.", "Die Löcher saugen das Wasser an."], hinweis: "Was würde das Wasser ohne Kraft tun?", erklaerung: "Ohne Kraft bewegt sich das Wasser nach dem 1. Axiom tangential davon. Nur die Wäsche wird auf der Kreisbahn gehalten." },
  { kontext: "Satellit", frage: "Lena sagt: „Ein Satellit fliegt um die Erde, weil sich Fliehkraft und Gravitation ausgleichen.“ Was ist richtig?", richtig: "Es wirkt nur die Gravitationskraft. Sie ist die Zentripetalkraft. Der Satellit fällt ständig an der Erde vorbei.", falsche: ["Lena hat recht: Beide Kräfte wirken am Satelliten und heben sich auf.", "Es wirkt keine Kraft auf den Satelliten.", "Der Satellit wird vom Raketenantrieb auf der Bahn gehalten.", "Die Fliehkraft ist größer als die Gravitation.", "Die Gravitationskraft wirkt im All nicht."], hinweis: "Wenn die Kräfte sich aufheben würden, was würde der Satellit tun?", erklaerung: "Würden sich zwei Kräfte aufheben, flöge der Satellit geradeaus. Die Gravitation allein liefert die Zentripetalkraft für die Kreisbahn." },
  { kontext: "Kurve", frage: "Ben sagt: „In der Kurve zieht eine Kraft das Auto nach außen, deshalb muss die Haftreibung dagegenhalten.“ Was ist richtig?", richtig: "Es wirkt keine Kraft nach außen. Die Haftreibung zeigt nach innen und ist die Zentripetalkraft. Reicht sie nicht aus, fährt das Auto geradeaus.", falsche: ["Ben hat recht: Die Haftreibung hält gegen die Kraft nach außen.", "Die Haftreibung zeigt nach außen.", "Das Auto wird vom Motor nach außen gezogen.", "Es wirkt nur die Gewichtskraft.", "Die Haftreibung wirkt in Fahrtrichtung."], hinweis: "Welche Kräfte wirken waagerecht auf das Auto?", erklaerung: "Waagerecht wirkt nur die Haftreibung der Reifen, nach innen. Sie ist die Zentripetalkraft." },
  { kontext: "Pendel", frage: "Mia sagt: „Beim Kettenkarussell hängen die Ketten schräg, weil die Fliehkraft die Sitze nach außen zieht.“ Was ist richtig?", richtig: "Die Ketten hängen schräg, weil nur die waagerechte Komponente der Kettenkraft die Zentripetalkraft liefert, die senkrechte Komponente trägt das Gewicht.", falsche: ["Mia hat recht: Die Fliehkraft zieht die Sitze nach außen.", "Die Ketten hängen schräg, weil sie nicht stramm gespannt sind.", "Die Ketten hängen schräg, weil die Luft sie wegbläst.", "Es wirkt nur die Gewichtskraft.", "Die Gewichtskraft zeigt nach außen."], hinweis: "Zerlege die Kettenkraft in zwei Teile.", erklaerung: "Die Kettenkraft zeigt schräg nach oben innen. Ihre senkrechte Komponente hält das Gewicht, die waagerechte ist die Zentripetalkraft." },
];
function kreisbewegungErklaeren(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const f = pick(rng, FACH);
    return aus(fachsprache({ ...f, ersatz: { richtig: f.ersatz.richtig, falsch: sample(rng, f.ersatz.falsch, 2) } }, rng), "Fachsprache");
  }
  return frage(level === 2 ? KREIS_ERKLAEREN_2 : KREIS_ERKLAEREN_3, rng);
}
export const dynKreisbewegungErklaeren: BlockDef = block("dyn-kreisbewegung-erklaeren", kreisbewegungErklaeren);

export const dynBlocksB: BlockDef[] = [
  dynKraftpaare, dynWechselwirkungA, dynAxiomeZuordnen, dynSchiefeEbene, dynGekoppelteKoerper, dynFallschirm, dynSicherheitVerkehr,
  dynZentripetalkraft, dynZentripetalUrsache, dynZentripetalAbhaengigkeit, dynKreisbewegungErklaeren,
];
void fm; void mathify; void sample; void vm;
