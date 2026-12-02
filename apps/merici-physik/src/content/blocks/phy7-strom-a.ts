// Physik 7, Abschnitt 4.2 Ladung und Strom, Elektronenmodell (1): strom-leiter-isolator, strom-elektronenmodell.
// Jahrgang 7: In Metallen sind Elektronen frei beweglich; sie kreisen im geschlossenen Kreis, es entstehen keine neuen, keines verschwindet.
import type { BlockDef, Content, ElektronenkreisContent, Level, Rng, Step } from "../types";
import { aufgabe, block, koerbe, pick, sample, step, vorhersageSchritte, werHatRecht, type Gen, type KorbKarte, type RechtFall } from "./phy5-kit";
import { stoffVon } from "../physik/strombild";
import { ekBild as elektronenkreisBild, ekKarte as elektronenkreisKarte, ekSzene as elektronenkreisSzene } from "./phy7-ladung-kit";
import { aussageSchritt, frageSchritt, waehle, type Aussage, type Fr, type Gr } from "./phy7-ladung-util";

// ---------------------------------------------------------------------------
// strom-leiter-isolator

const LEITET = 0, LEITET_NICHT = 1, HALBLEITER = 2;
// Rückmeldungen beim Sortieren: Denkanstoß ohne den Korb zu nennen (Bild vom Stromkabel: Draht innen, Hülle außen)
const METALL = "Woraus ist der Gegenstand? Ist der Stoff eher wie der Draht oder wie die Hülle eines Kabels?";
const ISOLATOR = (stoff: string) => `Ist ${stoff.charAt(0).toLowerCase() === stoff.charAt(0) ? stoff : stoff.replace(/^Trockenes/, "trockenes")} eher wie der Draht oder wie die Hülle eines Kabels?`;
const LEITER_POOL: (KorbKarte & { grund: string })[] = [
  { text: "Kupferdraht", korb: LEITET, grund: METALL }, { text: "Eisennagel", korb: LEITET, grund: METALL }, { text: "Aluminiumfolie", korb: LEITET, grund: METALL },
  { text: "Münze aus Metall", korb: LEITET, grund: METALL }, { text: "Stahlschraube", korb: LEITET, grund: METALL }, { text: "Messingschlüssel", korb: LEITET, grund: METALL },
  { text: "Silberlöffel", korb: LEITET, grund: METALL }, { text: "Goldkette", korb: LEITET, grund: METALL },
  { text: "Bleistiftmine (Graphit)", korb: LEITET, grund: "Graphit ist eine Ausnahme: Es ist kein Metall, leitet den Strom aber gut. Deshalb eignet sich die Bleistiftmine als Leiter." },
];
const ISOLATOR_POOL: (KorbKarte & { grund: string })[] = [
  { text: "Gummiband", korb: LEITET_NICHT, grund: ISOLATOR("Gummi") }, { text: "Plastiklineal", korb: LEITET_NICHT, grund: ISOLATOR("Kunststoff") }, { text: "Glasmurmel", korb: LEITET_NICHT, grund: ISOLATOR("Glas") },
  { text: "trockener Holzstab", korb: LEITET_NICHT, grund: ISOLATOR("Trockenes Holz") }, { text: "Blatt Papier", korb: LEITET_NICHT, grund: ISOLATOR("Papier") }, { text: "Porzellanteller", korb: LEITET_NICHT, grund: ISOLATOR("Porzellan") },
  { text: "Wollsocke", korb: LEITET_NICHT, grund: ISOLATOR("Wolle") }, { text: "Styroporstück", korb: LEITET_NICHT, grund: ISOLATOR("Styropor") }, { text: "Korken", korb: LEITET_NICHT, grund: ISOLATOR("Kork") },
  { text: "Kerzenwachs", korb: LEITET_NICHT, grund: ISOLATOR("Wachs") }, { text: "Radiergummi", korb: LEITET_NICHT, grund: ISOLATOR("Gummi") },
];
const NASS_POOL: (KorbKarte & { grund: string })[] = [
  { text: "Salzwasser", korb: LEITET, grund: "Salzwasser leitet den Strom." },
  { text: "Leitungswasser", korb: LEITET, grund: "Leitungswasser leitet den Strom." },
  { text: "reines (destilliertes) Wasser", korb: LEITET_NICHT, grund: "Reines Wasser leitet kaum. Es zählt als Isolator." },
];
const HALB_POOL: (KorbKarte & { grund: string })[] = [
  { text: "Silicium im Computerchip", korb: HALBLEITER, grund: "Silicium ist ein Halbleiter. Es leitet nur unter bestimmten Bedingungen. Es ist weder Leiter noch Isolator." },
  { text: "Silicium in der Solarzelle", korb: HALBLEITER, grund: "Silicium ist ein Halbleiter. Es leitet nur unter bestimmten Bedingungen. Es ist weder Leiter noch Isolator." },
  { text: "Germanium in einer alten Diode", korb: HALBLEITER, grund: "Germanium ist wie Silicium ein Halbleiter." },
];
const fehlerVon = (pool: { text: string; grund: string }[]) => Object.fromEntries(pool.map((c) => [c.text, c.grund]));

const KABEL_FRAGEN: Fr[] = [
  { frage: "Ein Stromkabel hat innen einen Draht und außen eine Hülle. Aus welchem Stoff ist die Hülle?", richtig: "Aus Kunststoff, einem Isolator.",
    falsch: [{ text: "Aus Kupfer, damit der Strom besser fließt.", grund: "Kupfer ist ein Leiter. Als Hülle wäre es gefährlich: Man würde unter Strom stehen, wenn man das Kabel anfasst.", code: "strom.leiter-als-huelle", tag: "Leiter als Hülle" },
      { text: "Aus Eisen, weil Eisen stabil ist.", grund: "Eisen leitet den Strom. Die Hülle muss ein Isolator sein, sonst ist das Kabel gefährlich.", code: "strom.leiter-als-huelle", tag: "Leiter als Hülle" }],
    hint: "Die Hülle soll verhindern, dass der Strom durch deine Hand fließt.", erklaerung: "Der Draht aus Metall leitet. Die Hülle aus Kunststoff isoliert und schützt." },
  { frage: "Warum hat ein Schraubendreher für Elektriker einen Griff aus Kunststoff?", richtig: "Kunststoff isoliert, durch die Hand fließt kein Strom.",
    falsch: [{ text: "Kunststoff ist ein Leiter und leitet den Strom ab.", grund: "Kunststoff leitet den Strom nicht. Gerade deshalb schützt er die Hand.", code: "strom.isolator-leitet", tag: "Isolator leitet" },
      { text: "Kunststoff ist schöner als Metall.", grund: "Es geht um die Sicherheit: Kunststoff leitet den Strom nicht.", code: "strom.eigenschaft-statt-elektronen", tag: "nur Aussehen" }],
    hint: "Was soll der Griff vom Körper fernhalten?", erklaerung: "Der Griff isoliert. Der Strom kann nicht durch die Hand fließen." },
  { frage: "Warum soll man elektrische Geräte nicht mit nassen Händen anfassen?", richtig: "Nasse Haut leitet den Strom viel besser als trockene.",
    falsch: [{ text: "Wasser ist ein Isolator, aber die Hände rutschen ab.", grund: "Wasser mit gelösten Stoffen leitet den Strom. Das ist die eigentliche Gefahr.", code: "strom.wasser-isoliert", tag: "Wasser isoliert" },
      { text: "Ein nasses Gerät wird schneller heiß und verbrennt die Hand.", grund: "Gefährlich ist nicht die Wärme: Nasse Haut leitet den Strom, und er kann durch den Körper fließen.", code: "strom.eigenschaft-statt-elektronen", tag: "Wärme" }],
    hint: "Leitungswasser enthält gelöste Stoffe.", erklaerung: "Wasser mit gelösten Stoffen ist ein Leiter. Dann kann Strom durch den Körper fließen." },
  { frage: "Warum stecken Steckdosen in einem Gehäuse aus Kunststoff?", richtig: "Kunststoff isoliert, man kann es gefahrlos anfassen.",
    falsch: [{ text: "Kunststoff leitet den Strom zu den Steckern.", grund: "Den Strom leiten die Metallteile im Inneren. Das Gehäuse isoliert.", code: "strom.isolator-leitet", tag: "Isolator leitet" },
      { text: "Metall würde zu teuer sein.", grund: "Der Grund ist die Sicherheit: Ein Metallgehäuse würde den Strom bis zu deinen Fingern leiten.", code: "strom.eigenschaft-statt-elektronen", tag: "Preis" }],
    hint: "Was passiert, wenn das Gehäuse leitet?", erklaerung: "Im Inneren sitzt Metall als Leiter. Außen schützt der Kunststoff als Isolator." },
];

const SCHWER_FRAGEN: Fr[] = [
  { frage: "Warum leitet Salzwasser den Strom, obwohl Wasser kein Metall ist?", richtig: "Im Salzwasser sind geladene Teilchen frei beweglich.",
    falsch: [{ text: "Im Salzwasser schwimmen kleine Metalldrähte.", grund: "Salz löst sich im Wasser auf. Es sind geladene Teilchen, die beweglich sind, keine Drähte.", code: "strom.eigenschaft-statt-elektronen", tag: "Metalldrähte" },
      { text: "Salz ist selbst ein Metall und leitet deshalb.", grund: "Salz ist kein Metall. Es löst sich im Wasser in bewegliche, geladene Teilchen auf.", code: "strom.eigenschaft-statt-elektronen", tag: "Salz ist Metall" },
      { text: "Wasser leitet nur, wenn es kalt ist.", grund: "Die Temperatur ist nicht entscheidend. Es kommt darauf an, ob bewegliche geladene Teilchen im Wasser sind.", code: "strom.eigenschaft-statt-elektronen", tag: "Temperatur" }],
    hint: "Was passiert mit Salz, wenn es sich im Wasser löst?", erklaerung: "Gelöstes Salz bildet bewegliche geladene Teilchen. Sie tragen den Strom durch das Wasser." },
  { frage: "Was bedeutet das Wort „Halbleiter“?", richtig: "Der Stoff leitet nur unter bestimmten Bedingungen.",
    falsch: [{ text: "Der Stoff leitet genau die Hälfte des Stroms.", grund: "Halbleiter heißt nicht, dass genau die Hälfte fließt. Der Stoff leitet je nach Bedingungen mal besser, mal schlechter.", code: "strom.halbleiter-haelfte", tag: "genau die Hälfte" },
      { text: "Der Stoff besteht halb aus Metall und halb aus Kunststoff.", grund: "Mit der Zusammensetzung hat das Wort nichts zu tun. Es sagt, wie gut der Stoff den Strom leitet.", code: "strom.halbleiter-haelfte", tag: "halb Metall, halb Kunststoff" },
      { text: "Der Stoff leitet den Strom nur in der halben Zeit.", grund: "Es geht nicht um die Zeit. Halbleiter leiten nur unter bestimmten Bedingungen.", code: "strom.halbleiter-haelfte", tag: "halbe Zeit" }],
    hint: "Ein Halbleiter ist ein Zwischending.", erklaerung: "Halbleiter wie Silicium stecken in Computerchips und Solarzellen. Sie sind weder richtige Leiter noch richtige Isolatoren." },
  { frage: "Warum bestehen die Leitungen in einem Haus aus Kupfer und nicht aus Holz?", richtig: "Kupfer leitet, Holz isoliert.",
    falsch: [{ text: "Kupfer ist schwerer als Holz.", grund: "Das Gewicht ist nicht der Grund. Kupfer leitet den Strom, Holz nicht.", code: "strom.eigenschaft-statt-elektronen", tag: "schwerer" },
      { text: "Holz hat keine Elektronen, Kupfer schon.", grund: "Auch Holz hat Elektronen. Sie sitzen aber fest und können nicht wandern.", code: "strom.keine-elektronen", tag: "keine Elektronen" }],
    hint: "Welcher Stoff leitet, welcher isoliert?", erklaerung: "Kupfer leitet, weil sich seine Elektronen frei bewegen können. Im Holz sind sie fest gebunden." },
  KABEL_FRAGEN[2]!,
];

/** Die Frage nach dem Salzwasser nur, wenn Salzwasser als Kärtchen vorkommt; sonst nach dem Leitungswasser */
const wasserFrage = (f: Fr, salz: boolean): Fr => (salz || !f.frage.startsWith("Warum leitet Salzwasser") ? f : {
  frage: "Warum leitet Leitungswasser den Strom, obwohl Wasser kein Metall ist?", richtig: "Im Leitungswasser sind gelöste, geladene Teilchen frei beweglich.",
  falsch: [{ text: "Im Leitungswasser schwimmen kleine Metalldrähte.", grund: "Es sind keine Drähte. Gelöste Stoffe bilden bewegliche, geladene Teilchen.", code: "strom.eigenschaft-statt-elektronen", tag: "Metalldrähte" },
    { text: "Leitungswasser ist selbst ein Metall und leitet deshalb.", grund: "Wasser ist kein Metall. Gelöste Stoffe darin bilden bewegliche, geladene Teilchen.", code: "strom.eigenschaft-statt-elektronen", tag: "Wasser ist Metall" },
    { text: "Wasser leitet nur, wenn es kalt ist.", grund: "Die Temperatur ist nicht entscheidend. Es kommt darauf an, ob bewegliche geladene Teilchen im Wasser sind.", code: "strom.eigenschaft-statt-elektronen", tag: "Temperatur" }],
  hint: "Was ist im Leitungswasser gelöst?", erklaerung: "Gelöste Stoffe bilden bewegliche geladene Teilchen. Sie tragen den Strom durch das Wasser." });

// Erst vermuten, dann beobachten mit dem Leitfähigkeitstester (Bild aus Physik 5): Das Kind sagt voraus, ob die Lampe leuchtet, sieht dann den Tester und erklärt mit Elektronen.
const TEST_FEST = ["kupfer", "nagel", "alufolie", "klammer", "muenze", "graphit", "plastik", "holz", "gummi", "glas", "papier", "zucker", "radierer"];
const TEST_FLUESSIG = ["salzwasser", "leitungswasser", "zitronensaft", "destwasser", "oel"];
/** leerer Tester für den Vermutungsschritt: zeigt Batterie, Lampe und Klemmen, verrät aber nichts */
const testerLeer: Content = { t: "strombild", bild: { art: "tester", stoffe: [] }, caption: "Der Leitfähigkeitstester: Batterie, Lampe und zwei Klemmen." } as Content;
const testerBild = (id: string): Content => ({ t: "strombild", bild: { art: "tester", stoffe: [id], probe: id }, caption: "Leitfähigkeitstester: Probiere ihn selbst aus." });

function testerSchritte(rng: Rng, fluessig: boolean, ab: number, einfach = false, ausser: string[] = []): { steps: Step[]; id: string } {
  const id = pick(rng, (fluessig ? TEST_FLUESSIG : TEST_FEST).filter((x) => !ausser.includes(x)));
  const st = stoffVon(id)!;
  const schwach = !!st.schwach;
  if (einfach) {
    // Stufe 1: nur zuordnen (Leiter oder Isolator), die Begründung mit den Elektronen folgt erst in Stufe 2
    const n = `„${st.name}“`;
    const gutE = st.leitet ? "Der Stoff ist ein Leiter, er leitet den Strom." : "Der Stoff ist ein Isolator, er leitet den Strom nicht.";
    const wegE = st.leitet ? "Die Lampe leuchtet, also fließt Strom durch den Stoff: Er ist ein Leiter." : "Die Lampe bleibt dunkel, also fließt kein Strom durch den Stoff: Er ist ein Isolator.";
    const falschE: Gr[] = st.leitet
      ? [{ text: "Der Stoff ist ein Isolator, er leitet den Strom nicht.", grund: "Dann bliebe die Lampe dunkel. Sie leuchtet aber, also fließt Strom durch den Stoff.", code: "strom.isolator-leitet", tag: "Leiter als Isolator" },
        { text: "Die Lampe sagt nichts darüber, ob der Stoff den Strom leitet.", grund: "Doch: Der Stoff gehört zum Stromkreis. Leuchtet die Lampe, fließt Strom durch ihn.", code: "strom.isolator-leitet", tag: "Lampe zeigt nichts" }]
      : [{ text: "Der Stoff ist ein Leiter, er leitet den Strom.", grund: "Dann würde die Lampe leuchten. Sie bleibt aber dunkel, also fließt kein Strom durch den Stoff.", code: "strom.isolator-leitet", tag: "Isolator als Leiter" },
        { text: "Die Lampe ist kaputt, der Stoff leitet trotzdem.", grund: "Die Lampe ist in Ordnung. Sie bleibt dunkel, weil durch den Stoff kein Strom fließt.", code: "strom.eigenschaft-statt-elektronen", tag: "Lampe kaputt" }];
    const steps = vorhersageSchritte({
      frage: `Du legst ${n} zwischen die Klemmen des Leitfähigkeitstesters. Was passiert mit der Lampe?`,
      situation: [testerLeer],
      vermutungen: ["Die Lampe leuchtet.", "Die Lampe bleibt dunkel."], richtig: st.leitet ? 0 : 1,
      beobachtung: st.leitet ? "Die Lampe leuchtet." : "Die Lampe bleibt dunkel.", beobachtungBild: [testerBild(id)],
      warum: "Was sagt dir das über den Stoff?", erklaerung: waehle(rng, gutE, falschE), hint: "Leuchtet die Lampe, ist der Stromkreis geschlossen. Bleibt sie dunkel, ist er unterbrochen.", explanation: wegE,
    }, ab);
    return { steps, id };
  }
  const vermutungen = fluessig ? ["Die Lampe leuchtet hell.", "Die Lampe leuchtet nicht.", "Die Lampe glimmt nur schwach."] : ["Die Lampe leuchtet.", "Die Lampe bleibt dunkel."];
  // leitende Flüssigkeit ohne „schwach“ (Salzwasser): „leuchtet hell“; vorher fiel sie fälschlich auf „leuchtet nicht“
  const richtig = fluessig ? (st.leitet ? (schwach ? 2 : 0) : 1) : (st.leitet ? 0 : 1);
  const beobachtung = st.leitet ? (schwach ? "Die Lampe glimmt nur schwach." : fluessig ? "Die Lampe leuchtet hell." : "Die Lampe leuchtet.") : "Die Lampe bleibt dunkel.";
  const gut = !st.leitet
    ? (fluessig ? "In dieser Flüssigkeit gibt es keine beweglichen Ladungen." : "Die Elektronen sind in diesem Stoff fest gebunden.")
    : (fluessig ? (schwach ? "Gelöste, geladene Teilchen tragen den Strom, aber nur schwach." : "Gelöste, geladene Teilchen sind frei beweglich und tragen den Strom.") : "In diesem Stoff sind Elektronen frei beweglich.");
  // Lösungsweg ausführlicher als die Option (die richtige Option ist nie deutlich länger als die falschen)
  const weg = !st.leitet
    ? (fluessig ? "In dieser Flüssigkeit gibt es keine beweglichen geladenen Teilchen. Ohne bewegliche Ladungen fließt kein Strom." : "Die Elektronen sind in diesem Stoff fest gebunden. Sie können nicht wandern, also fließt kein Strom.")
    : (fluessig ? "In der Flüssigkeit sind gelöste, geladene Teilchen frei beweglich. Sie tragen den Strom, aber schlechter als die Elektronen in einem Metall." : "In diesem Stoff sind Elektronen frei beweglich. Sie wandern durch den Stoff und schließen den Stromkreis.");
  const falsch: Gr[] = !st.leitet
    ? [{ text: "In diesem Stoff gibt es gar keine Elektronen.", grund: "Elektronen gibt es in jedem Stoff. In einem Isolator sitzen sie aber fest und können nicht wandern.", code: "strom.keine-elektronen", tag: "keine Elektronen" },
      { text: "Der Stoff nimmt alle Elektronen aus dem Stromkreis auf.", grund: `Ein Stoff nimmt keine Elektronen aus dem Kreis auf. Es fehlen nur frei bewegliche ${fluessig ? "geladene Teilchen" : "Elektronen"}, die den Kreis schließen.`, code: "strom.elektronen-weniger", tag: "Stoff nimmt Elektronen auf" },
      { text: "Die Lampe ist kaputt, der Stoff leitet trotzdem.", grund: "Die Lampe ist in Ordnung. Sie bleibt dunkel, weil in diesem Stoff kein Strom fließen kann.", code: "strom.eigenschaft-statt-elektronen", tag: "Lampe kaputt" }]
    : [{ text: fluessig ? "Alle Ladungen in der Flüssigkeit sind fest gebunden." : "Die Elektronen sind in diesem Stoff fest gebunden.", grund: fluessig ? `Dann würde die Lampe dunkel bleiben. Sie ${schwach ? "glimmt" : "leuchtet"} aber, also können Ladungen durch die Flüssigkeit wandern.` : "Dann würde die Lampe dunkel bleiben. Sie leuchtet aber, also können Ladungen durch den Stoff wandern.", code: fluessig ? "strom.eigenschaft-statt-elektronen" : "strom.metall-fest", tag: "fest gebunden" },
      fluessig ? { text: "In der Flüssigkeit schwimmen kleine Metalldrähte.", grund: "Es sind keine Drähte. Gelöste Stoffe bilden bewegliche, geladene Teilchen, und die tragen den Strom.", code: "strom.eigenschaft-statt-elektronen", tag: "Metalldrähte" }
        : { text: "In diesem Stoff wandern die positiven Ladungen frei umher.", grund: "Im festen Stoff sind es die Elektronen, die sich frei bewegen. Die positiven Ladungen bleiben an ihrem Platz.", code: "ladung.protonen-wandern", tag: "positive wandern" },
      fluessig ? { text: "Die Flüssigkeit hat freie Elektronen wie ein Metall.", grund: "In Flüssigkeiten tragen gelöste, geladene Teilchen den Strom, nicht freie Elektronen wie im Metall.", code: "strom.eigenschaft-statt-elektronen", tag: "Elektronen wie im Metall" }
        : { text: "Der Stoff glänzt.", grund: "Glänzen allein macht keinen Leiter. Entscheidend sind frei bewegliche Ladungen.", code: "strom.eigenschaft-statt-elektronen", tag: "glänzt" }];
  const steps = vorhersageSchritte({
    frage: `Du legst „${st.name}“ zwischen die Klemmen des Leitfähigkeitstesters. Was passiert mit der Lampe?`,
    situation: [testerLeer], vermutungen, richtig, beobachtung, beobachtungBild: [testerBild(id)],
    warum: "Warum ist das so?", erklaerung: waehle(rng, gut, falsch), hint: "Sind die Ladungen in diesem Stoff frei beweglich, oder sitzen sie fest?", explanation: weg,
  }, ab);
  return { steps, id };
}

function stromLeiterIsolator(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const vorrat = [...sample(rng, LEITER_POOL, 5), ...sample(rng, ISOLATOR_POOL, 5)];
    const k1 = koerbe(rng, ["leitet den Strom", "leitet den Strom nicht"], vorrat, 7, fehlerVon(vorrat));
    // Der Weg nennt nur die sortierten Stoffe, nicht die Regel: Sie würde den Versuch im nächsten Schritt (Graphit, Eisen) schon beantworten
    const weg1 = `Leiter: ${k1.left.filter((_, i) => k1.right[k1.answer[i]!] === "leitet den Strom").join(", ")}. Isolatoren: ${k1.left.filter((_, i) => k1.right[k1.answer[i]!] !== "leitet den Strom").join(", ")}.`;
    const s1 = step("Sortiere: Was leitet den Strom, was nicht?", [k1],
      "Denk an ein Stromkabel: Was steckt innen im Kabel, was außen?", weg1);
    if (rng() < 0.5) { const t = testerSchritte(rng, false, 1, true); return aufgabe(null, [s1, ...t.steps], `leiter 1 tester ${t.id} ${vorrat.map((v) => v.text).join(",")}`); }
    return aufgabe(null, [s1, frageSchritt(rng, pick(rng, KABEL_FRAGEN))], `leiter 1 ${vorrat.map((v) => v.text).join(",")}`);
  }
  if (level === 2) {
    const vorrat = [...sample(rng, LEITER_POOL, 5), ...sample(rng, ISOLATOR_POOL, 5)];
    const s1 = step("Sortiere: Was leitet den Strom, was nicht?", [koerbe(rng, ["leitet den Strom", "leitet den Strom nicht"], vorrat, 6, fehlerVon(vorrat))],
      "Welche Stoffe sind Metalle oder Graphit?", "Metalle und Graphit leiten, die anderen Stoffe sind Isolatoren.");
    const leiter = rng() < 0.5;
    const stoff = leiter ? pick(rng, ["Kupfer", "Eisen", "Aluminium", "Silber", "Gold", "Messing"]) : pick(rng, ["Gummi", "Kunststoff", "Glas", "Porzellan", "Holz", "Papier"]);
    const frage: Fr = leiter
      ? { frage: `Warum leitet ${stoff} den Strom?`, richtig: "In Metallen sind Elektronen frei beweglich.",
          falsch: [{ text: `${stoff} ist schwer und fest.`, grund: "Schwer und fest sind viele Stoffe, die den Strom nicht leiten. Entscheidend ist, ob sich Elektronen frei bewegen können.", code: "strom.eigenschaft-statt-elektronen", tag: "schwer und fest" },
            { text: `${stoff} glänzt.`, grund: "Glänzen allein macht keinen Leiter. Entscheidend ist, dass sich die Elektronen im Metall frei bewegen können.", code: "strom.eigenschaft-statt-elektronen", tag: "glänzt" },
            { text: "Im Metall wandern die positiven Ladungen frei umher.", grund: "Im Metall sind es die Elektronen, die sich frei bewegen. Die positiven Ladungen bleiben an ihrem Platz.", code: "ladung.protonen-wandern", tag: "positive wandern" }],
          hint: "Welche Teilchen transportieren den Strom?", erklaerung: "In Metallen können sich Elektronen frei bewegen. Wenn sie sich gemeinsam in eine Richtung bewegen, fließt Strom." }
      : { frage: `Warum leitet ${stoff} den Strom nicht?`, richtig: "Die Elektronen sind fest gebunden und können nicht wandern.",
          falsch: [{ text: `In ${stoff} gibt es gar keine Elektronen.`, grund: "Auch in Isolatoren gibt es Elektronen. Sie sitzen aber fest und können nicht durch den Stoff wandern.", code: "strom.keine-elektronen", tag: "keine Elektronen" },
            { text: `${stoff} ist zu leicht.`, grund: "Das Gewicht spielt keine Rolle. Entscheidend ist, ob die Elektronen frei beweglich sind.", code: "strom.eigenschaft-statt-elektronen", tag: "zu leicht" },
            { text: `${stoff} ist elektrisch geladen und hält den Strom auf.`, grund: "Ein Isolator ist nicht deshalb Isolator, weil er geladen ist. Seine Elektronen sind fest gebunden.", code: "strom.eigenschaft-statt-elektronen", tag: "geladen" }],
          hint: "Was ist mit den Elektronen im Stoff?", erklaerung: "Im Isolator sind die Elektronen fest gebunden. Ohne frei bewegliche Elektronen fließt kein Strom." };
    if (rng() < 0.4) { const t = testerSchritte(rng, false, 1); return aufgabe(null, [s1, ...t.steps], `leiter 2 tester ${t.id} ${vorrat.map((v) => v.text).join(",")}`); }
    return aufgabe(null, [s1, frageSchritt(rng, frage)], `leiter 2 ${vorrat.map((v) => v.text).join(",")} ${stoff}`);
  }
  // Stufe 3: Halbleiter als Wort, Salzwasser als Leiter
  const vorrat: (KorbKarte & { grund: string })[] = [...sample(rng, LEITER_POOL, 3), ...sample(rng, ISOLATOR_POOL, 3), ...sample(rng, NASS_POOL, 2), ...sample(rng, HALB_POOL, 1)];
  const k3 = koerbe(rng, ["Leiter", "Isolator", "Halbleiter"], vorrat, 8, fehlerVon(vorrat));
  // der Weg nennt nur die Stoffe dieses Falls
  const weg3 = k3.right.map((korb, j) => ({ korb, stoffe: k3.left.filter((_, i) => k3.answer[i] === j) })).filter((x) => x.stoffe.length).map((x) => `${x.korb === "Isolator" ? "Isolatoren" : x.korb === "Halbleiter" ? "Halbleiter" : "Leiter"}: ${x.stoffe.join(", ")}.`).join(" ");
  const s1 = step("Sortiere die Stoffe. Ein Halbleiter leitet nur unter bestimmten Bedingungen.", [k3],
    "Sortiere zuerst, was du sicher weißt. Prüfe dann die Wasser-Kärtchen einzeln.", weg3);
  // der getestete Stoff kam in Schritt 1 nicht vor, sonst stünde die Antwort schon fest
  const sortiert = vorrat.map((v) => ({ "Salzwasser": "salzwasser", "Leitungswasser": "leitungswasser", "reines (destilliertes) Wasser": "destwasser" } as Record<string, string>)[v.text] ?? "");
  if (rng() < 0.5) { const t = testerSchritte(rng, true, 1, false, sortiert); return aufgabe(null, [s1, ...t.steps], `leiter 3 tester ${t.id} ${vorrat.map((v) => v.text).join(",")}`); }
  return aufgabe(null, [s1, frageSchritt(rng, wasserFrage(pick(rng, SCHWER_FRAGEN), vorrat.some((v) => v.text === "Salzwasser")))], `leiter 3 ${vorrat.map((v) => v.text).join(",")}`);
}
export const stromLeiterIsolatorBlock: BlockDef = block("strom-leiter-isolator", stromLeiterIsolator);

// ---------------------------------------------------------------------------
// strom-elektronenmodell: Elektronen im Draht

const AUSSAGEN: Aussage[] = [
  { satz: "Im Draht bewegen sich alle Elektronen gleichzeitig.", wahr: true, grund: "Sobald der Schalter geschlossen ist, setzen sich alle Elektronen im ganzen Kreis zugleich in Bewegung.", code: "strom.erst-dann" },
  { satz: "Im Draht gibt es schon Elektronen, bevor der Schalter geschlossen wird.", wahr: true, grund: "Die Elektronen sind in jedem Metall vorhanden. Der Schalter schließt den Kreis, die Batterie treibt sie an.", code: "strom.draht-leer" },
  { satz: "Beim Einschalten entstehen keine neuen Elektronen.", wahr: true, grund: "Die Elektronen waren schon da. Es entstehen keine neuen.", code: "strom.neue-elektronen" },
  { satz: "Im Stromkreis verschwindet kein Elektron.", wahr: true, grund: "Die Elektronen werden nicht weniger. Sie kreisen im Stromkreis.", code: "strom.elektronen-weniger" },
  { satz: "In Metallen sind Elektronen frei beweglich.", wahr: true, grund: "Gerade deshalb leiten Metalle den Strom.", code: "strom.metall-fest" },
  { satz: "Die Batterie schiebt die Elektronen im Kreis an.", wahr: true, grund: "Die Batterie hält die Elektronen in Bewegung, sie liefert sie aber nicht neu.", code: "strom.batterie-nur-antrieb" },
  { satz: "Alle Elektronen kommen aus der Batterie und laufen zur Lampe.", wahr: false, grund: "Die Elektronen sind schon im ganzen Draht vorhanden. Die Batterie schiebt sie an, sie liefert sie nicht.", code: "strom.elektronen-aus-batterie", tag: "alle aus der Batterie" },
  { satz: "Beim Einschalten laufen die Elektronen erst von der Batterie zur Lampe. Dann leuchtet sie.", wahr: false, grund: "Alle Elektronen setzen sich gleichzeitig in Bewegung. Deshalb leuchtet die Lampe sofort.", code: "strom.erst-dann", tag: "erst Welle, dann Licht" },
  { satz: "In der Lampe entstehen neue Elektronen.", wahr: false, grund: "Elektronen entstehen nicht neu. Es sind immer dieselben, die im Kreis laufen.", code: "strom.neue-elektronen", tag: "neue Elektronen" },
  { satz: "In der Lampe verschwinden Elektronen.", wahr: false, grund: "Kein Elektron verschwindet. Was in die Lampe hineinläuft, kommt auch wieder heraus.", code: "strom.elektronen-weniger", tag: "Elektronen verschwinden" },
  { satz: "Die Elektronen im Draht stehen still, bis die Batterie sie erreicht.", wahr: false, grund: "Beim Schließen des Schalters bewegen sich alle Elektronen gleichzeitig, auch die weit entfernten.", code: "strom.erst-dann", tag: "erst warten" },
  { satz: "Ein Draht ist leer, bis man ihn an eine Batterie anschließt.", wahr: false, grund: "Ein Metalldraht enthält immer frei bewegliche Elektronen, auch ohne Batterie.", code: "strom.draht-leer", tag: "Draht leer" },
];

/** Aussagen zur Lampe: Das Bild mit den Elektronen im Draht beantwortet sie nicht */
const AUSSAGEN_LAMPE: Aussage[] = AUSSAGEN.filter((a) => ["Im Stromkreis verschwindet kein Elektron.", "In der Lampe verschwinden Elektronen.", "In der Lampe entstehen neue Elektronen."].includes(a.satz));

/** Tipp je Aussage als Frage zur Sache (statt „Überlege, was du gelernt hast“) */
const AUSSAGE_TIPP: Record<string, string> = {
  "strom.erst-dann": "Bewegen sich nur die Elektronen an der Batterie, oder alle zugleich?",
  "strom.draht-leer": "Wo sind die Elektronen, bevor die Batterie angeschlossen ist?",
  "strom.neue-elektronen": "Entstehen Elektronen neu, oder sind es immer dieselben?",
  "strom.elektronen-weniger": "Werden die Elektronen im Kreis weniger, oder kreisen alle weiter?",
  "strom.metall-fest": "Sitzen die Elektronen im Metall fest, oder können sie wandern?",
  "strom.batterie-nur-antrieb": "Liefert die Batterie Elektronen, oder hält sie diese in Bewegung?",
  "strom.elektronen-aus-batterie": "Kommen Elektronen aus der Batterie, oder sind sie schon im Draht?",
};
const aussageMitTipp = (a: Aussage, bild: Content[], frage: string): Step => {
  const st = aussageSchritt(a, bild, frage);
  const tipp = a.code ? AUSSAGE_TIPP[a.code] : undefined;
  return tipp ? { ...st, hint: tipp } : st;
};

const bildKreis = (rng: Rng): Content => elektronenkreisBild({ szene: elektronenkreisSzene(rng, { last: "lampe" }), zeigen: "elektronen", wahl: false } as Omit<ElektronenkreisContent, "t" | "draw">);

type Vert = NonNullable<ElektronenkreisContent["verteilung"]>;
const FALSCHE_BILDER: { v: Vert; text: string; grund: string; code: string; tag: string }[] = [
  { v: "haelfte", text: "Die Elektronen sind nur in einer Hälfte des Drahtes.", grund: "zeigt die Elektronen nur in einer Hälfte des Drahtes. Im Metall sind sie im ganzen Draht verteilt.", code: "strom.elektronen-nur-teil", tag: "nur in einer Hälfte" },
  { v: "hinterLampeWeniger", text: "Hinter der Lampe sind weniger Elektronen als davor.", grund: "zeigt hinter der Lampe weniger Elektronen als davor. In der Lampe gehen keine verloren, überall sind gleich viele.", code: "strom.elektronen-weniger", tag: "hinter der Lampe weniger" },
  { v: "nurBatterie", text: "Die Elektronen sitzen nur in der Batterie.", grund: "zeigt die Elektronen nur in der Batterie. Sie sind auch in den Drähten.", code: "strom.elektronen-aus-batterie", tag: "nur in der Batterie" },
];
const BILD_FRAGEN = [
  "Welches Bild zeigt die Elektronen im Stromkreis, bevor du den Schalter schließt?",
  "Der Schalter ist geschlossen. Welches Bild zeigt die Elektronen richtig?",
  "Welches Bild zeigt richtig, wo im Stromkreis Elektronen sind?",
];

function bildWahl(rng: Rng, frage: string, richtigText: string): ReturnType<typeof step> {
  const szene = elektronenkreisSzene(rng, { last: "lampe" });
  const falsche = FALSCHE_BILDER;
  // „während die Lampe leuchtet“: Schalter geschlossen im Bild, sonst widerspricht das Bild der Frage
  const an = /leuchtet|geschlossen/.test(frage);
  const cards = [elektronenkreisKarte("gleichmaessig", szene, an), ...falsche.map((f) => elektronenkreisKarte(f.v, szene, an))];
  const falschG: Gr[] = falsche.map((f) => ({ text: f.text, grund: f.grund, code: f.code, tag: f.tag }));
  const w = waehle(rng, richtigText, falschG, cards);
  // Kurznamen A bis D unter den Bildern, Wortlaut der Wahl steht in der Rückmeldung
  const namen = w.options.map((_, i) => "ABCD"[i]!);
  const mit: Extract<Content, { t: "choice" }> = { ...w, options: namen, mistakes: w.mistakes?.map((m) => ({ ...m, message: `Bild ${namen[m.option]} ${m.message}` })) };
  return step(frage, [mit], "Wo im Draht sind Elektronen, wenn er aus Metall ist?", "Das richtige Bild zeigt die Elektronen gleichmäßig verteilt, ohne leere Stellen.");
}

const RECHT: RechtFall[] = [
  { thema: "Elektronen in der Lampe", richtig: "In der Lampe bleiben alle Elektronen erhalten.", falsch: "In der Lampe gehen Elektronen verloren.",
    grund: "Die Elektronen kreisen: Was in die Lampe hineinläuft, kommt auch wieder heraus.", falscheGruende: [{ text: "Leuchtende Lampen brauchen Elektronen zum Leuchten und geben sie nicht zurück.", grund: "Das Leuchten kommt von der übertragenen Energie, nicht davon, dass Elektronen weniger werden. Alle Elektronen laufen weiter." }, { text: "Die Elektronen bleiben im Glühdraht stecken.", grund: "Sie laufen durch den Glühdraht hindurch und weiter durch den Kreis." }], irrtum: "Die Elektronen werden nicht weniger.", hint: "Verschwinden Elektronen in der Lampe? Entstehen dort neue?" },
  { thema: "Die leere Batterie", richtig: "Eine leere Batterie schiebt die Elektronen nicht mehr an.", falsch: "Eine leere Batterie hat alle Elektronen abgegeben.",
    grund: "Die Batterie hat ihre Energie abgegeben, nicht ihre Elektronen.", falscheGruende: [{ text: "Die Batterie hat die Elektronen in der Lampe gelassen.", grund: "Es bleiben keine Elektronen in der Lampe. Alle Elektronen kreisen im Stromkreis." }, { text: "Elektronen werden beim Leuchten aufgebraucht.", grund: "Die Elektronen werden nie weniger. Abgegeben wurde die gespeicherte Energie der Batterie." }], irrtum: "Eine leere Batterie hat keine Elektronen verloren.", hint: "Was hat die Batterie abgegeben: Elektronen oder Energie?" },
  { thema: "Der Weg der Elektronen", richtig: "Die Elektronen laufen immer wieder durch die Batterie.", falsch: "Die Elektronen laufen einmal von der Batterie zur Lampe und bleiben dort.",
    grund: "Im geschlossenen Kreis laufen die Elektronen immer weiter.", falscheGruende: [{ text: "Die Batterie kann Elektronen nicht wieder aufnehmen.", grund: "Die Elektronen laufen auch durch die Batterie. Der Kreis ist geschlossen." }, { text: "In der Lampe ist ein Speicher für Elektronen.", grund: "Die Lampe speichert keine Elektronen. Alle laufen im Kreis weiter." }], irrtum: "Die Elektronen bleiben nicht in der Lampe.", hint: "Was passiert mit den Elektronen, wenn der Weg an einer Stelle endet?" },
  { thema: "Der Strommesser", richtig: "Ein Strommesser zeigt vor und hinter der Lampe dasselbe an.", falsch: "Ein Strommesser zeigt hinter der Lampe weniger an als davor.",
    grund: "Vor und hinter der Lampe laufen gleich viele Elektronen durch.", hint: "Wie viele Elektronen laufen vor der Lampe durch, wie viele dahinter?", falscheGruende: [{ text: "Hinter der Lampe sind die Elektronen langsamer.", grund: "Es sind überall dieselben Elektronen im Kreis, und sie laufen im ganzen Kreis gleich schnell." }, { text: "Der Strommesser hinter der Lampe ist ungenauer.", grund: "Die Messgeräte sind gleich gut. Es kommen vor und hinter der Lampe gleich viele Elektronen an." }], irrtum: "Die Elektronen werden nicht weniger." },
  { thema: "Der durchgeschnittene Draht", richtig: "Ist der Draht durchgeschnitten, bewegt sich kein Elektron mehr im Kreis.", falsch: "Aus dem durchgeschnittenen Draht laufen weiter Elektronen heraus.",
    grund: "Im offenen Kreis können die Elektronen nicht weiter, sie bleiben stehen.", falscheGruende: [{ text: "Die Elektronen laufen weiter bis zum Ende und fallen dann heraus.", grund: "Sie fallen nicht heraus. Ohne geschlossenen Kreis bewegen sich alle Elektronen nicht mehr." }, { text: "Nur die Elektronen hinter der Lampe stehen still.", grund: "Alle Elektronen im ganzen Kreis stehen still, weil sie sich nur alle gleichzeitig bewegen können." }], irrtum: "Ein offener Kreis hält alle Elektronen an. Es läuft nichts heraus.", hint: "Was passiert mit den Elektronen, wenn der Kreis offen ist?" },
  { thema: "Warum die Lampe leuchtet", richtig: "Die Lampe leuchtet, wenn Elektronen durch sie laufen.", falsch: "Die Lampe leuchtet, weil Elektronen in ihr zu Licht werden.",
    grund: "Die Elektronen übertragen nur Energie, sie selbst bleiben alle erhalten.", falscheGruende: [{ text: "Die Elektronen verbrennen im Glühdraht.", grund: "Elektronen verbrennen nicht. Sie laufen durch den Glühdraht und übertragen dabei Energie." }, { text: "Die Lampe braucht die Elektronen auf, deshalb wird sie hell.", grund: "Die Elektronen werden nicht weniger. Energie wird übertragen und abgegeben." }], irrtum: "Elektronen werden nicht zu Licht.", hint: "Was überträgt die Lampe, und was passiert mit den Elektronen?" },
];

function stromElektronenmodell(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // Schritt 2 fragt etwas, das das Bild von Schritt 1 nicht schon zeigt (Elektronen im ganzen Draht): Verbleib der Elektronen in der Lampe
    const a = pick(rng, AUSSAGEN);
    const b = pick(rng, AUSSAGEN_LAMPE.filter((x) => x.code !== a.code));
    const bild = [bildKreis(rng)];
    return aufgabe(null, [aussageMitTipp(a, bild, "Stimmt die Aussage über die Elektronen im Draht?"), aussageMitTipp(b, [], "Stimmt diese Aussage?")], `elektronenmodell 1 ${a.satz} ${b.satz}`);
  }
  if (level === 2) {
    const frage = pick(rng, BILD_FRAGEN);
    const s1 = bildWahl(rng, frage, "Die Elektronen sind gleichmäßig im ganzen Stromkreis verteilt.");
    const f: Fr = pick(rng, [
      { frage: "Was macht die Batterie mit den Elektronen im Draht?", richtig: "Sie schiebt die Elektronen an, die schon im Draht sind.", falsch: [{ text: "Sie liefert alle Elektronen für den ganzen Kreis.", grund: "Die Elektronen sind schon im Draht. Die Batterie liefert sie nicht.", code: "strom.elektronen-aus-batterie", tag: "Batterie liefert Elektronen" }, { text: "Sie lädt die Elektronen erst negativ auf.", grund: "Elektronen sind immer negativ geladen. Die Batterie gibt ihnen nur Antrieb.", code: "strom.batterie-nur-antrieb", tag: "Batterie lädt Elektronen" }], hint: "Woher kommen die Elektronen, die im Draht laufen?", erklaerung: "Die Elektronen sind schon im Draht. Die Batterie hält sie in Bewegung." },
      { frage: "Wie viele Elektronen sind noch im Stromkreis, nachdem die Lampe eine Stunde geleuchtet hat?", richtig: "Genauso viele wie vorher.", falsch: [{ text: "Weniger, weil die Lampe Elektronen aufbraucht.", grund: "Elektronen werden nicht weniger. Es sind immer gleich viele im Kreis.", code: "strom.elektronen-weniger", tag: "Elektronen aufgebraucht" }, { text: "Mehr, weil die Batterie neue Elektronen liefert.", grund: "Die Batterie liefert keine neuen Elektronen. Sie hält die vorhandenen in Bewegung.", code: "strom.neue-elektronen", tag: "neue Elektronen" }], hint: "Gehen Elektronen verloren oder kommen welche dazu?", erklaerung: "Die Elektronen kreisen. Keines verschwindet, keines kommt dazu." },
      { frage: "Was nimmt die Lampe den Elektronen ab?", richtig: "Energie. Die Elektronen laufen weiter.", falsch: [{ text: "Einen Teil der Elektronen.", grund: "Die Lampe nimmt keine Elektronen weg. Hinter der Lampe sind genauso viele wie davor.", code: "strom.elektronen-weniger", tag: "Elektronen abgenommen" }, { text: "Ihre Ladung.", grund: "Die Elektronen bleiben negativ geladen. Die Lampe nimmt ihnen nur Energie ab.", code: "strom.elektronen-weniger", tag: "Ladung abgenommen" }], hint: "Was überträgt die Lampe in die Umgebung?", erklaerung: "Die Elektronen geben Energie an die Lampe ab und laufen selbst weiter." },
    ]);
    return aufgabe(null, [s1, frageSchritt(rng, f)], `elektronenmodell 2 ${frage} ${f.frage}`);
  }
  // ohne den durchgeschnittenen Draht: Der Schlussschritt zeigt den Kreis bei leuchtender Lampe
  const fall = pick(rng, RECHT.filter((f) => f.thema !== "Der durchgeschnittene Draht"));
  const steps = werHatRecht(rng, fall);
  // Beim Thema „Der Strommesser“ zeigt das Bild immer einen Strommesser (sonst spräche die Sprechblase von etwas, das nicht da ist)
  const szene = elektronenkreisSzene(rng, { last: "lampe" });
  const kreis = elektronenkreisBild({ szene: fall.thema === "Der Strommesser" ? { ...szene, strommesser: true } : szene, zeigen: "elektronen" } as Omit<ElektronenkreisContent, "t" | "draw">);
  const sBild = bildWahl(rng, "Der Schalter ist jetzt geschlossen. Welches Bild zeigt die Elektronen richtig?", "Die Elektronen sind gleichmäßig im ganzen Stromkreis verteilt.");
  const first = { ...steps[0]!, content: [kreis, ...steps[0]!.content] };
  return aufgabe(null, [first, steps[1]!, sBild], `elektronenmodell 3 ${fall.thema}`);
}
export const stromElektronenmodellBlock: BlockDef = block("strom-elektronenmodell", stromElektronenmodell);

export const phy7StromAbloecke: BlockDef[] = [stromLeiterIsolatorBlock, stromElektronenmodellBlock];
