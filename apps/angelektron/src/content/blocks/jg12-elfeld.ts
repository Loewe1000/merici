// Jahrgang 12, Kapitel 1 „Elektrisches Feld“, Abschnitte 1.1 bis 1.5 (Katalog docs/physik/plan/KATALOG-JG12-13.md, Block-IDs elfeld-*).
// Alle Blöcke haben drei Stufen; Rechenblöcke nutzen das Rechenschema ggfra (Formeln ohne Naturkonstanten) oder `rechnen` (mit Konstanten).
// Hilfsmittel: Stufen mit Naturkonstanten und krummen Zahlen sind „WTR“ (tools-table.ts), Herleitungen und Umstellungen ohne Rechner.
import type { BlockDef, KraftSzene, Rng } from "../types";
import { bildGap, richtungGap } from "../physik/feldcheck";
import { messreihe, type MessreiheSpec } from "../physik/messreihe";
import { steigungFlaeche, type SteigungFlaecheSpec } from "../physik/steigungFlaeche";
import { intro, step, tabelle, wahl, zahlGap } from "../physik/formatkit";
import { gleichungMath } from "../physik/formelLatex";
import type { FeldQuelle } from "../types";
import {
  R, between, block, fragen, gg, pick, pickN, rechnen, rund, sg, shuffled, umrechnenSchritt,
  type Frage, type Gen, type Rel, type Wert,
} from "./jg12-kit";

/** Naturkonstanten, gesetzt */
export const KONST_E = 1.602176634e-19;
export const KONST_ME = 9.1093837e-31;
export const KONST_MP = 1.67262192e-27;
export const KONST_MALPHA = 6.6446573e-27;
export const KONST_K = 8.99e9;
export const KONST_EPS0 = 8.854e-12;
export const KT = {
  k: sg(KONST_K, "N·m²/C²", "k", 3),
  e: sg(KONST_E, "C", "e", 4),
  me: sg(KONST_ME, "kg", "m", 4),
  mp: sg(KONST_MP, "kg", "m", 4),
  eps0: sg(KONST_EPS0, "F/m", "ε_0", 4),
};

const q = (s: string) => `$${s}$`;

// ===========================================================================
// 1.1 Die elektrische Ladung

// ---- elfeld-ladung-strom
const GERAETE = ["eine Glühlampe", "einen Elektromotor", "einen Heizdraht", "eine Lichterkette", "einen Lötkolben", "einen Ventilator", "ein Ladekabel"];

const ladungStrom1: Gen = (rng) => {
  const g = pick(rng, GERAETE);
  const I = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 4, 5]);
  const t = pick(rng, [2, 4, 5, 6, 8, 10, 12, 20, 30]);
  return gg(rng, {
    rel: R.QIT, ziel: "Q", vals: { I: [I, "A"], t: [t, "s"] }, stufe: 1, einheit: "C", context: g,
    aufgabe: `Durch ${g} fließt eine Stromstärke von ${sg(I, "A")}. Wie viel Ladung fließt in ${sg(t, "s")} durch das Gerät?`,
    antwort: "In dieser Zeit fließt eine Ladung von {wert}.",
  });
};

const ladungStrom2: Gen = (rng) => {
  const variante = between(rng, 0, 2);
  if (variante === 0) {
    const I = pick(rng, [40, 50, 60, 80, 100, 120, 150, 200, 250, 300]);
    const t = pick(rng, [1, 2, 3, 5, 10]);
    const g = pick(rng, ["einen Kleinmotor", "ein Ladegerät", "eine Taschenlampe", "ein Messgerät", "einen Lüfter"]);
    return gg(rng, {
      rel: R.QIT, ziel: "Q", vals: { I: [I, "mA"], t: [t, "min"] }, stufe: 2, einheit: "C", context: "mA und min",
      aufgabe: `Durch ${g} fließen ${sg(I, "mA")} für ${sg(t, "min")}. Wie groß ist die Ladung, die in dieser Zeit durch das Gerät fließt?`,
      antwort: "Die Ladung beträgt {wert}.",
    });
  }
  const sache = pick(rng, ["einem Staubkorn", "einer Metallkugel", "einer Kunststofffolie", "einem Tropfen"]);
  if (variante === 1) {
    const N = pick(rng, [1, 2, 3, 4, 5, 6, 8, 10]);
    const Q = rund(N * KONST_E * 1e18, 4);
    return {
      context: "Elementarladungen zählen", intro: intro(`Auf ${sache} sitzen ${N} Milliarden überschüssige Elektronen. Die Elementarladung ist ${KT.e}.`),
      steps: [step("Wie groß ist der Betrag der Ladung? Gib sie in Nanocoulomb an.", [{ t: "groesse", draw: { gap: "groesse", answer: Q, unit: "nC", unitMode: "any", relTolerance: 0.02, label: "$Q =$", units: ["nC", "µC", "pC", "C"] } }],
        "Die Ladung ist die Anzahl der Elektronen mal die Ladung eines Elektrons. Eine Milliarde sind $10^{9}$ Stück.",
        `$Q = N \\cdot e$ ergibt ${sg(Q, "nC", "Q")}. Das Vorzeichen ist negativ.`)],
    };
  }
  const nC = pick(rng, [0.8, 1.6, 3.2, 4.8, 8, 16]);
  const N = nC / (KONST_E * 1e18);
  return {
    context: "Elementarladungen zählen", intro: intro(`Auf ${sache} sitzt eine Ladung vom Betrag ${sg(nC, "nC", "Q")}. Die Elementarladung ist ${KT.e}.`),
    steps: [step("Wie viele Elementarladungen sind das? Gib die Anzahl in Milliarden an.", [{ t: "text", parts: ["$N =$ ", { gap: "number", answer: rund(N, 3), decimal: true, relTolerance: 0.03, unit: "Milliarden" }] }],
      "Teile die Gesamtladung durch die Ladung einer Elementarladung. Rechne vorher in Coulomb um.",
      `$N = \\frac{Q}{e}$ ergibt etwa ${String(rund(N, 3)).replace(".", ",")} Milliarden.`)],
  };
};

const ladungStrom3: Gen = (rng) => {
  const v = between(rng, 0, 2);
  if (v === 0) {
    const Q = pick(rng, [1.5, 2, 3, 4, 4.5, 6]);
    const I = pick(rng, [0.5, 1, 1.5, 2, 3]);
    return gg(rng, {
      rel: R.QIT, ziel: "t", vals: { Q: [Q, "A·h"], I: [I, "A"] }, stufe: 3, einheit: "h", units: ["h", "min", "s", "A"], context: "Akku laden",
      namen: { Q: "gespeicherte Ladung", I: "Ladestrom", t: "Ladedauer" },
      aufgabe: `Ein Akku kann eine Ladung von ${sg(Q, "A·h")} speichern. Er wird mit einem Ladestrom von ${sg(I, "A")} geladen. Wie lange dauert es, bis er voll ist?`,
      antwort: "Das Laden dauert {wert}.",
    });
  }
  if (v === 1) {
    const Q = pick(rng, [10, 15, 20, 25, 30]);
    const t = pick(rng, [0.1, 0.2, 0.25, 0.5]);
    return gg(rng, {
      rel: R.QIT, ziel: "I", vals: { Q: [Q, "C"], t: [t, "ms"] }, stufe: 3, einheit: "kA", units: ["kA", "A", "mA", "C"], context: "Blitz",
      namen: { Q: "Ladung des Blitzes", I: "mittlere Stromstärke", t: "Dauer des Blitzes" },
      aufgabe: `Bei einem Blitz fließt in ${sg(t, "ms")} eine Ladung von ${sg(Q, "C")} zur Erde. Wie groß ist die mittlere Stromstärke?`,
      antwort: "Die mittlere Stromstärke beträgt {wert}.",
    });
  }
  const Q = pick(rng, [0.3, 0.6, 0.9, 1.2, 1.5]);
  const I = pick(rng, [20, 30, 50, 60, 100]);
  return gg(rng, {
    rel: R.QIT, ziel: "t", vals: { Q: [Q, "C"], I: [I, "mA"] }, stufe: 3, einheit: "s", units: ["s", "min", "ms", "C"], context: "Kondensator laden",
    namen: { Q: "Ladung", I: "Ladestrom", t: "Ladedauer" },
    aufgabe: `Ein Kondensator soll eine Ladung von ${sg(Q, "C")} aufnehmen. Das Netzgerät liefert konstant ${sg(I, "mA")}. Wie lange dauert das Laden?`,
    antwort: "Das Laden dauert {wert}.",
  });
};

// ---- elfeld-ladung-flaeche
const FLAECHE_ARTEN = [
  { xe: "s", ye: "A", qe: "C", xs: [1, 2, 5], ys: [0.5, 1, 2] },
  { xe: "ms", ye: "mA", qe: "µC", xs: [1, 2, 5], ys: [10, 20, 50] },
  { xe: "s", ye: "mA", qe: "mC", xs: [1, 2], ys: [10, 20, 50] },
  { xe: "ms", ye: "A", qe: "mC", xs: [1, 2, 5], ys: [0.5, 1, 2] },
];
const ladungFlaeche = (stufe: 1 | 2 | 3): Gen => (rng) => {
  const a = pick(rng, FLAECHE_ARTEN);
  const gerät = pick(rng, ["ein Ladegerät", "einen Kondensator", "eine Lampe", "ein Messgerät", "einen Elektromotor"]);
  const verlauf = stufe === 1 ? "Der Strom ist während der Zeit konstant." : stufe === 2 ? "Der Strom steigt beim Einschalten gleichmäßig an und bleibt dann konstant." : "Der Strom steigt an, bleibt eine Weile konstant und fällt dann gleichmäßig auf null.";
  const spec: SteigungFlaecheSpec = {
    aufgabe: `Das Diagramm zeigt die Stromstärke durch ${gerät}. ${verlauf}`,
    stufe, art: "flaeche",
    x: { symbol: "t", name: "Zeit", einheit: a.xe, schritt: pick(rng, a.xs) },
    y: { symbol: "I", name: "Stromstärke", einheit: a.ye, schritt: pick(rng, a.ys) },
    ergebnis: { symbol: "Q", name: "Ladung", einheit: a.qe, units: [a.qe, "C", a.ye, a.xe].filter((u, i, l) => l.indexOf(u) === i).concat(["V"]) },
    deutung: {
      richtig: "Die Fläche ist die Ladung, die in dieser Zeit durch den Leiter geflossen ist.",
      falsch: ["Die Fläche ist die Spannung am Leiter.", "Die Fläche ist der Widerstand des Leiters.", "Die Fläche ist die größte Stromstärke."],
    },
    ...(stufe === 3 ? { mittel: { symbol: "I_m", name: "mittlere Stromstärke", einheit: a.ye } } : {}),
  };
  const r = steigungFlaeche(spec, rng);
  return { intro: r.intro, steps: r.steps, context: gerät };
};

// ---- elfeld-influenz
const INFL_1: Frage[] = [
  { f: "Ein Körper hat mehr Elektronen als Protonen. Welche Ladung hat er?", r: "Er ist negativ geladen.", w: ["Er ist positiv geladen.", "Er ist elektrisch neutral.", "Das hängt von der Zahl der Neutronen ab."], h: "Elektronen tragen eine negative, Protonen eine positive Ladung. Welche Teilchen überwiegen?", e: "Überwiegen die Elektronen, ist der Körper negativ geladen." },
  { f: "Ein Körper hat weniger Elektronen als Protonen. Welche Ladung hat er?", r: "Er ist positiv geladen.", w: ["Er ist negativ geladen.", "Er ist elektrisch neutral.", "Er hat keine Protonen mehr."], h: "Fehlen dem Körper Elektronen, überwiegt die positive Ladung der Protonen.", e: "Fehlen Elektronen, überwiegen die Protonen: Der Körper ist positiv geladen." },
  { f: "Ein Glasstab wird mit einem Seidentuch gerieben. Dabei gehen Elektronen vom Glas auf die Seide über. Welche Ladung hat der Glasstab danach?", r: "Er ist positiv geladen.", w: ["Er ist negativ geladen.", "Er bleibt neutral, weil nur das Tuch Ladung bekommt.", "Er hat doppelt so viele Elektronen wie vorher."], h: "Wer Elektronen abgibt, hat danach zu wenige.", e: "Der Glasstab hat Elektronen abgegeben, ihm fehlen Elektronen: Er ist positiv geladen, das Seidentuch negativ." },
  { f: "Ein Kunststoffstab wird mit einem Wolltuch gerieben. Dabei gehen Elektronen vom Tuch auf den Stab über. Welche Ladung hat das Wolltuch danach?", r: "Es ist positiv geladen.", w: ["Es ist negativ geladen.", "Es bleibt neutral.", "Es hat Protonen abgegeben."], h: "Das Tuch hat Elektronen abgegeben.", e: "Dem Tuch fehlen Elektronen, es ist positiv geladen. Der Stab hat sie bekommen und ist negativ." },
  { f: "Zwei geladene Kugeln stoßen sich ab. Die eine ist negativ geladen. Welche Ladung hat die andere?", r: "Sie ist ebenfalls negativ geladen.", w: ["Sie ist positiv geladen.", "Sie ist neutral.", "Das lässt sich nicht sagen."], h: "Gleichnamige Ladungen stoßen sich ab, ungleichnamige ziehen sich an.", e: "Abstoßung gibt es nur zwischen gleichnamigen Ladungen: Die andere Kugel ist auch negativ." },
  { f: "Zwei geladene Kugeln ziehen sich an. Die eine ist positiv geladen. Welche Ladung hat die andere?", r: "Sie ist negativ geladen.", w: ["Sie ist ebenfalls positiv geladen.", "Sie ist mit Sicherheit neutral.", "Sie hat mehr Protonen als Elektronen."], h: "Beide Kugeln sind geladen. Gleichnamige Ladungen stoßen sich ab.", e: "Zwei geladene Körper ziehen sich nur an, wenn ihre Ladungen ungleichnamig sind." },
  { f: "Ein Körper enthält 1 000 000 Protonen und 1 000 002 Elektronen. Wie ist er geladen?", r: "Negativ, weil zwei Elektronen im Überschuss sind.", w: ["Positiv, weil die Protonen die größere Ladung haben.", "Neutral, weil sich beides fast ausgleicht.", "Negativ, weil es mehr Teilchen insgesamt sind als Protonen."], h: "Zähle nur den Unterschied zwischen Elektronen und Protonen.", e: "Zwei Elektronen überwiegen: Der Körper ist negativ geladen." },
  { f: "Ein neutraler Körper gibt beim Reiben 5 Millionen Elektronen ab. Wie ist er danach geladen?", r: "Positiv.", w: ["Negativ.", "Neutral, weil die Protonen bleiben.", "Er hat nun doppelt so viele Elektronen."], h: "Was überwiegt, wenn Elektronen fehlen?", e: "Es fehlen Elektronen: Die Protonen überwiegen, der Körper ist positiv geladen." },
];
const INFL_2: Frage[] = [
  { f: "Ein positiv geladener Stab wird einer ungeladenen Metallkugel auf einem Isolierfuß genähert, ohne sie zu berühren. Was geschieht in der Kugel?", r: "Elektronen wandern zur Seite des Stabes: Dort ist die Kugel negativ, auf der abgewandten Seite positiv.", w: ["Elektronen wandern von dem Stab weg: Die Seite am Stab ist positiv.", "Die Kugel wird insgesamt positiv geladen.", "Es passiert nichts, weil die Kugel neutral ist."], h: "Gegensätzliche Ladungen ziehen sich an. Die Elektronen in Metall sind frei beweglich.", e: "Die frei beweglichen Elektronen werden vom positiven Stab angezogen und wandern zu ihm hin. Die Kugel bleibt insgesamt neutral." },
  { f: "Ein negativ geladener Stab wird einer ungeladenen Metallkugel genähert, ohne sie zu berühren. Wie ist die Ladung auf der Kugel verteilt?", r: "Die Seite am Stab ist positiv, die abgewandte Seite negativ.", w: ["Die Seite am Stab ist negativ, die abgewandte positiv.", "Die ganze Kugel ist negativ.", "Die Ladung bleibt gleichmäßig verteilt."], h: "Der negative Stab stößt Elektronen ab.", e: "Der Stab drückt die Elektronen auf die abgewandte Seite. Dort sitzt ein Überschuss, an der nahen Seite fehlen Elektronen." },
  { f: "Ein negativ geladener Stab wird an die Kugel eines Elektroskops gehalten, ohne sie zu berühren. Der Zeiger schlägt aus. Warum?", r: "Elektronen werden zum Zeiger und zum Stiel gedrückt, beide sind danach gleichnamig geladen und stoßen sich ab.", w: ["Der Stab gibt Elektronen an den Zeiger ab.", "Protonen wandern aus der Kugel in den Zeiger.", "Der Zeiger wird vom Stab angezogen."], h: "Der Stab berührt das Elektroskop nicht. Welche Ladungen im Metall sind frei beweglich?", e: "Die Elektronen werden vom negativen Stab abgestoßen und wandern in Stiel und Zeiger. Gleichnamige Ladungen stoßen sich ab." },
  { f: "Der Stab aus der letzten Frage wird weit weggenommen, ohne dass er das Elektroskop berührt hat. Was zeigt das Elektroskop?", r: "Der Zeiger fällt zurück, weil die Elektronen sich wieder gleichmäßig verteilen.", w: ["Der Zeiger bleibt ausgeschlagen.", "Der Zeiger schlägt nun nach der anderen Seite aus.", "Das Elektroskop ist jetzt positiv geladen."], h: "Hat sich die Gesamtladung des Elektroskops verändert?", e: "Bei der Influenz wird nur Ladung verschoben. Ohne den Stab verteilen sich die Elektronen wieder, das Elektroskop bleibt neutral." },
  { f: "Ein positiver Stab nähert sich einer Metallkugel. Du erdest die Kugel kurz mit dem Finger, nimmst den Finger weg und danach den Stab. Wie ist die Kugel jetzt geladen?", r: "Negativ, weil beim Erden Elektronen aus der Erde auf die Kugel geflossen sind.", w: ["Positiv, weil der Stab sie berührt hat.", "Neutral, weil der Finger die Ladung abgeleitet hat.", "Positiv, weil Elektronen zur Erde geflossen sind."], h: "Der positive Stab zieht Elektronen an. Die Erde liefert Elektronen nach, solange du die Kugel berührst.", e: "Beim Erden fließen Elektronen aus der Erde auf die Kugel und werden vom Stab festgehalten. Ohne Stab bleibt der Überschuss: Die Kugel ist negativ." },
  { f: "Ein negativer Stab berührt eine Metallkugel. Was bleibt nach der Berührung?", r: "Die Kugel hat Elektronen vom Stab bekommen und ist negativ geladen.", w: ["Die Kugel ist neutral, weil nur Ladungen verschoben wurden.", "Die Kugel ist positiv geladen.", "Der Stab ist danach positiv."], h: "Bei der Berührung können Ladungen übergehen. Das ist keine Influenz.", e: "Bei Berührung fließen Elektronen auf die Kugel. Die Kugel bleibt auch nach dem Wegnehmen des Stabes geladen." },
];
const INFL_3: Frage[] = [
  { f: "Ein geladener Kamm zieht kleine Papierschnipsel an, die ungeladen sind. Wie lässt sich das mit Elektronen erklären?", r: "Im Papier werden Ladungen verschoben: Die dem Kamm nahe Seite ist ungleichnamig geladen und wird stärker angezogen als die abgewandte abgestoßen.", w: ["Das Papier gibt Elektronen an den Kamm ab und wird dadurch angezogen.", "Papier ist ein Leiter, deshalb fließt Ladung auf den Kamm.", "Der Kamm macht das Papier dauerhaft magnetisch."], h: "Die Ladung im Papier ist nicht beweglich wie im Metall, sie lässt sich aber ein wenig verschieben.", e: "Durch die Verschiebung ist die nahe Seite ungleichnamig geladen. Die Anziehung ist stärker, weil die Kraft mit dem Abstand abnimmt." },
  { f: "Beim Reiben eines Stabes mit einem Tuch entsteht Ladung. Welche Aussage über die Gesamtladung von Stab und Tuch ist richtig?", r: "Die Gesamtladung ist weiterhin null: Elektronen wurden nur vom einen zum anderen Körper übertragen.", w: ["Die Gesamtladung ist größer geworden, weil beim Reiben Ladung erzeugt wird.", "Die Gesamtladung ist kleiner geworden, weil Ladung verschwindet.", "Die Gesamtladung hängt davon ab, wie lange man reibt."], h: "Überlege, woher die Elektronen auf dem einen Körper kommen.", e: "Ladung wird nie erzeugt oder vernichtet, nur getrennt. Die Summe der Ladungen bleibt erhalten." },
  { f: "Ein Elektroskop wird mit einem geladenen Stab berührt und bleibt danach ausgeschlagen. Der Stab war positiv. Was hat sich im Elektroskop verändert?", r: "Dem Elektroskop fehlen Elektronen, sie sind auf den Stab übergegangen.", w: ["Dem Elektroskop sind Protonen vom Stab zugeflossen.", "Das Elektroskop hat zusätzliche Elektronen.", "Die Ladung im Elektroskop wurde nur verschoben."], h: "In Metall sind nur die Elektronen beweglich, nie die Protonen.", e: "Bei Berührung fließen Elektronen vom Elektroskop zum positiven Stab. Das Elektroskop ist dann positiv geladen." },
  { f: "Warum kann man mit Influenz einen Körper aufladen, ohne dass der geladene Stab Ladung abgibt?", r: "Durch Erden fließen Elektronen zu oder ab, während der Stab die Ladung im Körper verschiebt. Der Stab behält seine Ladung.", w: ["Der Stab überträgt seine Ladung über die Luft.", "Bei Influenz entsteht Ladung aus dem Nichts.", "Der Körper nimmt die Protonen des Stabes auf."], h: "Beim Erden ist der Körper kurz mit der Erde verbunden, die viele Elektronen abgeben oder aufnehmen kann.", e: "Der geladene Stab verschiebt die Ladung, die Erdung lässt Elektronen abfließen oder nachströmen. Danach bleibt die Ladung ohne den Stab." },
  { f: "Zwei gleiche Metallkugeln auf Isolierfüßen berühren sich. Ein positiver Stab nähert sich der linken Kugel, dann werden die Kugeln getrennt, danach wird der Stab entfernt. Wie sind die Kugeln geladen?", r: "Die linke Kugel ist negativ, die rechte positiv.", w: ["Beide Kugeln sind positiv.", "Beide Kugeln sind neutral.", "Die linke Kugel ist positiv, die rechte negativ."], h: "Der Stab zieht Elektronen zu sich. Beim Trennen bleiben die verschobenen Elektronen, wo sie sind.", e: "Die Elektronen wandern zur linken Kugel. Nach dem Trennen bleibt sie mit Elektronenüberschuss zurück, der rechten fehlen Elektronen." },
  { f: "Ein Auto lädt sich auf dem Weg auf und zieht beim Aussteigen einen Funken. Was ist die beste Erklärung?", r: "Durch Reibung wurden Elektronen übertragen; beim Berühren gleichen sich die Ladungen über die Hand mit einem Funken aus.", w: ["Das Auto erzeugt dauernd neue Ladung, die sich entlädt.", "Die Protonen des Autos fließen durch den Körper ab.", "Der Funke kommt aus der Batterie."], h: "Wo ist ein Überschuss, wo ein Mangel an Elektronen?", e: "Ladungen werden durch Reibung getrennt. Beim Berühren gleichen sich die Ladungen aus, bei hoher Spannung als Funke." },
];

const bloeckeA: BlockDef[] = [
  block("elfeld-ladung-strom", ladungStrom1, ladungStrom2, ladungStrom3),
  block("elfeld-ladung-flaeche", ladungFlaeche(1), ladungFlaeche(2), ladungFlaeche(3)),
  block("elfeld-influenz", (rng) => fragen(rng, INFL_1), (rng) => fragen(rng, INFL_2), (rng) => fragen(rng, INFL_3)),
];

// ===========================================================================
// 1.2 Das elektrische Feld

// ---- elfeld-feldlinien
interface Anordnung { text: string; quelle: FeldQuelle; art: "platten" | "punkt" | "dipol" | "gleich" }
const ANORDNUNGEN: Anordnung[] = [
  { text: "zwei parallele Platten, die obere Platte ist positiv, die untere negativ", quelle: { art: "kondensator", plus: "oben" }, art: "platten" },
  { text: "zwei parallele Platten, die untere Platte ist positiv, die obere negativ", quelle: { art: "kondensator", plus: "unten" }, art: "platten" },
  { text: "eine einzelne positive Punktladung", quelle: { art: "ladungen", ladungen: ["+"] }, art: "punkt" },
  { text: "eine einzelne negative Punktladung", quelle: { art: "ladungen", ladungen: ["-"] }, art: "punkt" },
  { text: "zwei Punktladungen, links eine positive und rechts eine negative", quelle: { art: "ladungen", ladungen: ["+", "-"] }, art: "dipol" },
  { text: "zwei Punktladungen, links eine negative und rechts eine positive", quelle: { art: "ladungen", ladungen: ["-", "+"] }, art: "dipol" },
  { text: "zwei positive Punktladungen nebeneinander", quelle: { art: "ladungen", ladungen: ["+", "+"] }, art: "gleich" },
  { text: "zwei negative Punktladungen nebeneinander", quelle: { art: "ladungen", ladungen: ["-", "-"] }, art: "gleich" },
];

const feldBild: Gen = (rng) => {
  const ziel = pick(rng, ANORDNUNGEN);
  const andere = pickN(rng, ANORDNUNGEN.filter((a) => a !== ziel && a.text !== ziel.text), 2);
  const bilder = shuffled(rng, [{ ...ziel.quelle }, { ...ziel.quelle, umgekehrt: true }, ...andere.map((a) => ({ ...a.quelle }))] as (FeldQuelle & { umgekehrt?: boolean })[]);
  const richtig = bilder.findIndex((b) => !(b as { umgekehrt?: boolean }).umgekehrt && JSON.stringify(b) === JSON.stringify(ziel.quelle));
  return {
    context: ziel.art, intro: [],
    steps: [step(`Welches Bild zeigt das elektrische Feld dieser Anordnung: ${ziel.text}?`, [{ t: "feldlinien", draw: bildGap(bilder, richtig) }],
      "Elektrische Feldlinien beginnen an positiven Ladungen und enden an negativen. Die Pfeile zeigen die Richtung der Kraft auf eine positive Probeladung.",
      "Die Feldlinien verlaufen von der positiven zur negativen Ladung. Zwischen Platten sind sie parallel (homogenes Feld), bei einer Punktladung gehen sie radial nach außen oder innen.")],
  };
};

const feldRichtung: Gen = (rng) => {
  const quellen = pickN(rng, ANORDNUNGEN.filter((x) => x.art !== "gleich"), 2);
  return {
    context: quellen[0]!.art, intro: [],
    steps: quellen.map((a, i) => step(`Die Feldlinien dieser Anordnung sind gezeichnet, aber noch ohne Richtung: ${a.text}. Tippe jede Marke an, bis der Pfeil in die Feldrichtung zeigt.`,
      [{ t: "feldlinien", quelle: a.quelle, draw: richtungGap(a.quelle, i === 0 ? 3 : between(rng, 2, 4)) }],
      "Die Feldrichtung ist die Richtung der Kraft auf eine positive Probeladung: von Plus nach Minus.",
      "Feldlinien beginnen an der positiven Ladung (oder Platte) und enden an der negativen. Die Pfeile zeigen in diese Richtung.")),
  };
};

const FELD_3: Frage[] = [
  { f: "Zwei positive Punktladungen gleicher Größe stehen nebeneinander. Was gilt genau in der Mitte zwischen ihnen?", situation: "Die Feldlinien zweier gleich großer positiver Ladungen:", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+", "+"] } }], r: "Die Feldstärke ist 0, weil sich die beiden Felder genau aufheben.", w: ["Die Feldstärke ist dort am größten, weil beide Felder in dieselbe Richtung zeigen.", "Die Feldlinien verlaufen dort von links nach rechts.", "Dort endet eine Feldlinie, weil die Ladung fehlt."], h: "Betrachte die Richtung jedes Einzelfeldes im Mittelpunkt. Beide Ladungen sind gleich groß.", e: "Die Einzelfelder sind in der Mitte gleich groß und entgegengesetzt gerichtet. Ihre Summe ist null: ein neutraler Punkt." },
  { f: "Wo ist die Feldstärke zwischen den beiden Ladungen am größten?", situation: "Eine positive und eine negative Ladung gleicher Größe bilden einen Dipol.", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+", "-"] } }], r: "In der Nähe der Ladungen, wo die Feldlinien am dichtesten liegen.", w: ["In der Mitte zwischen den Ladungen.", "Weit entfernt von beiden Ladungen.", "Überall gleich, weil die Ladungen gleich groß sind."], h: "Je dichter die Feldlinien liegen, desto stärker ist das Feld.", e: "Die Linien liegen nahe den Ladungen am dichtesten. Dort ist die Feldstärke am größten und nimmt nach außen ab." },
  { f: "Was sagt der Abstand der Feldlinien in diesem Bild?", situation: "Das Bild zeigt die Feldlinien einer einzelnen positiven Punktladung.", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+"] } }], r: "Je weiter die Linien auseinanderliegen, desto schwächer ist das Feld.", w: ["Je weiter die Linien auseinanderliegen, desto stärker ist das Feld.", "Der Abstand der Linien sagt nichts über die Feldstärke.", "Die Linien liegen überall gleich weit auseinander."], h: "Je dichter die Feldlinien, desto stärker das Feld.", e: "Bei einer Punktladung gehen die Linien nach außen auseinander. Mit dem Abstand von der Ladung nimmt die Feldstärke ab." },
  { f: "Wie sieht das Feld zwischen den Platten aus?", situation: "Zwei parallele, entgegengesetzt geladene Platten:", bild: [{ t: "feldlinien", quelle: { art: "kondensator", plus: "oben" } }], r: "Es ist homogen: Die Linien sind parallel, die Feldstärke überall gleich.", w: ["Es ist am stärksten an der positiven Platte.", "Es ist in der Mitte null.", "Die Feldlinien kreuzen sich in der Mitte."], h: "Betrachte den Abstand der Linien an verschiedenen Stellen zwischen den Platten.", e: "Parallele Linien im gleichen Abstand bedeuten ein homogenes Feld: überall gleich stark und gleich gerichtet." },
  { f: "Zwei Feldlinien dürfen sich nie schneiden. Warum nicht?", r: "Am Schnittpunkt hätte das Feld zwei verschiedene Richtungen, die Kraft auf die Probeladung wäre nicht eindeutig.", w: ["Sonst wäre die Feldstärke dort unendlich groß.", "Feldlinien sind Linien und können sich nicht überlagern.", "Sonst würde die Ladung dort verschwinden."], h: "Die Feldlinie gibt die Richtung der Kraft an. Wie viele Richtungen kann die Kraft an einem Ort haben?", e: "An jedem Ort hat das Feld genau eine Richtung. Darum schneiden sich Feldlinien nie." },
  { f: "Zwei negative Punktladungen gleicher Größe stehen nebeneinander. In welche Richtung zeigt das Feld knapp neben der linken Ladung auf der linken Seite?", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["-", "-"] } }], r: "Zur linken Ladung hin, denn Feldlinien enden an negativen Ladungen.", w: ["Von der linken Ladung weg, nach links.", "Nach rechts, zur anderen Ladung.", "Es gibt dort kein Feld."], h: "Feldlinien zeigen die Richtung der Kraft auf eine positive Probeladung.", e: "Eine positive Probeladung wird von der negativen Ladung angezogen: Das Feld zeigt zur Ladung hin." },
];

// ---- elfeld-definition
const ctxQ = ["Probekörper", "kleine Kugel", "geladene Kugel", "Probeladung"];
const defE1: Gen = (rng) => {
  const F = pick(rng, [2, 3, 4, 6, 8, 12, 15, 20]);
  const qq = pick(rng, [1, 2, 3, 4, 5]);
  return gg(rng, {
    rel: R.EFQ, ziel: "E", vals: { F: [F, "mN"], q: [qq, "µC"] }, stufe: 1, einheit: "N/C", units: ["N/C", "V/m", "N", "C"], context: "E aus F und q", namen: { q: "Probeladung" },
    aufgabe: `Auf eine ${pick(rng, ctxQ)} mit der Ladung ${sg(qq, "µC", "q")} wirkt in einem elektrischen Feld die Kraft ${sg(F, "mN", "F")}. Wie groß ist die elektrische Feldstärke an diesem Ort?`,
    antwort: "Die Feldstärke beträgt {wert}.",
  });
};

const defE2: Gen = (rng) => {
  const E = pick(rng, [2, 3, 5, 8, 10, 20, 40]);
  const qq = pick(rng, [2, 4, 5, 10, 20]);
  const neg = rng() < 0.5;
  const r = gg(rng, {
    rel: R.EFQ, ziel: "F", vals: { E: [E, "kV/m"], q: [qq, "nC"] }, stufe: 2, einheit: "µN", units: ["µN", "N", "mN", "N/C"], context: "Kraft im Feld", namen: { q: "Ladung" },
    aufgabe: `In einem homogenen Feld der Stärke ${sg(E, "kV/m", "E")} zeigt die Feldrichtung nach rechts. Eine ${neg ? "negative" : "positive"} Ladung ${sg(qq, "nC", "q")} befindet sich im Feld. Wie groß ist die Kraft auf sie?`,
    antwort: "Auf die Ladung wirkt eine Kraft von {wert}.",
  });
  const richtig = neg ? "nach links, entgegen der Feldrichtung" : "nach rechts, in Feldrichtung";
  const falsch = neg ? "nach rechts, in Feldrichtung" : "nach links, entgegen der Feldrichtung";
  r.steps.push(step("In welche Richtung zeigt die Kraft auf die Ladung?", [wahl(rng, richtig, [falsch, "nach oben, senkrecht zum Feld", "Es wirkt keine Kraft."])],
    "Die Feldrichtung ist die Richtung der Kraft auf eine positive Ladung. Wie ist das bei einer negativen?",
    neg ? "Auf eine negative Ladung wirkt die Kraft entgegen der Feldrichtung." : "Auf eine positive Ladung wirkt die Kraft in Feldrichtung."));
  return r;
};

const defE3: Gen = (rng) => {
  const E = pick(rng, [2000, 3000, 4000, 5000]); // N/C
  const q1 = pick(rng, [1, 2]);
  const q2 = q1 * pick(rng, [5, 10]);
  const E2 = rund(E * pick(rng, [0.7, 0.75, 0.8]), 3);
  const F1 = E * q1 * 1e-9 * 1e6, F2 = E2 * q2 * 1e-9 * 1e6; // µN
  const ort = pick(rng, ["zwischen den Platten eines Kondensators", "in der Nähe einer geladenen Kugel", "im Feld einer Metallplatte"]);
  return {
    context: "Probekörper", intro: intro(`Du misst ${ort} die Feldstärke mit zwei Probekörpern. Der kleine Probekörper trägt ${sg(q1, "nC", "q_1")} und erfährt die Kraft ${sg(rund(F1, 3), "µN", "F_1")}. Der große Probekörper trägt ${sg(q2, "nC", "q_2")} und erfährt die Kraft ${sg(rund(F2, 3), "µN", "F_2")}.`),
    steps: [
      step("Berechne aus beiden Messungen die Feldstärke.", [
        { t: "groesse", draw: { gap: "groesse", answer: rund(F1 / q1, 3), unit: "kN/C", unitMode: "any", relTolerance: 0.02, label: "$E_{1} =$", units: ["kN/C", "N/C", "kV/m", "µN"] } },
        { t: "groesse", draw: { gap: "groesse", answer: rund(F2 / q2, 3), unit: "kN/C", unitMode: "any", relTolerance: 0.02, label: "$E_{2} =$", units: ["kN/C", "N/C", "kV/m", "µN"] } },
      ], `Die Feldstärke ist die Kraft je Ladung: ${gleichungMath(R.EFQ!.gl, R.EFQ!.sym)}.`, `$E_{1} = \\frac{F_{1}}{q_{1}}$ ergibt ${sg(rund(F1 / q1, 3), "kN/C")}, $E_{2} = \\frac{F_{2}}{q_{2}}$ ergibt ${sg(rund(F2 / q2, 3), "kN/C")}.`),
      step("Die beiden Werte sind verschieden. Welche Erklärung stimmt?", [wahl(rng,
        "Der große Probekörper verändert durch seine eigene Ladung das Feld der Quelle. Der Wert mit der kleineren Ladung liegt näher am wahren Wert.",
        [{ text: "Der kleine Probekörper stört das Feld mehr, deshalb ist der Wert mit der größeren Ladung genauer.", grund: "Gerade ein großer Probekörper verschiebt Ladung auf der Quelle und verfälscht das Feld stärker." }, "Die Feldstärke hängt von der Probeladung ab, sie ist also keine Eigenschaft des Ortes.", "Beide Werte sind richtig, die Kraft misst man ja ungenau."])],
        "Überlege, was der Probekörper mit der geladenen Quelle macht, wenn er selbst Ladung trägt.",
        "Die Probeladung muss klein sein. Sonst verschiebt ihr Feld die Ladungen auf der Quelle, und das zu messende Feld ändert sich."),
    ],
  };
};

// ---- elfeld-feldstaerke-messen
const FELD_ORTE = ["zwischen zwei Platten", "in der Nähe einer geladenen Kugel", "neben einer geladenen Folie", "im Feld eines Bandgenerators"];
function feldReihe(rng: Rng, stufe: 1 | 2 | 3, E: number): { spec: MessreiheSpec; ort: string } {
  const xs = pick(rng, [[1, 2, 3, 4, 5, 6, 7, 8], [2, 4, 6, 8, 10], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]]);
  const ort = pick(rng, FELD_ORTE);
  return {
    ort,
    spec: {
      aufgabe: `Du bringst nacheinander Probekörper mit verschiedener Ladung an denselben Ort ${ort} und misst die Kraft auf sie. Bestimme aus den Messwerten die elektrische Feldstärke an diesem Ort.`,
      stufe, x: { symbol: "q", name: "Probeladung", einheit: "nC" }, y: { symbol: "F", name: "Kraft", einheit: "µN" },
      xs, modell: "proportional", params: [E], rauschen: 0.03,
      steigung: { einheit: "µN/nC", units: ["µN/nC", "µN", "nC", "nC/µN"] },
      ergebnis: { symbol: "E", name: "elektrische Feldstärke", einheit: "kN/C", aus: (m) => m, formel: "$E = m$" },
      deutung: {
        frage: "Was bedeutet die Steigung der Ausgleichsgeraden im Diagramm der Kraft gegen die Ladung?",
        richtig: "Die Steigung ist die elektrische Feldstärke: Sie sagt, wie viel Kraft je Ladung wirkt.",
        falsch: ["Die Steigung ist die Spannung zwischen den Platten.", "Die Steigung ist die Ladung der Quelle.", "Die Steigung ist der Abstand zur Quelle."],
      },
    },
  };
}
const feldMessen = (stufe: 1 | 2 | 3): Gen => (rng) => {
  const E = pick(rng, [1.2, 1.5, 2, 2.5, 3, 4, 5, 6]);
  const { spec, ort } = feldReihe(rng, stufe, E);
  const a = messreihe(spec, rng);
  const steps = [...a.steps];
  if (stufe === 2) {
    const qs = [1, 2, 3, 4, 5, 6];
    const aus = between(rng, 2, 5);
    const rows = qs.map((x, i) => [x, rund(E * x * (i === aus ? pick(rng, [1.45, 0.6]) : 1 + pick(rng, [-0.02, 0, 0.02])), 3)] as [number, number]);
    steps.push(step(
      "Bei einer anderen Messung am selben Ort ist eine Messung verrutscht. Welche Messung ist ein Ausreißer?",
      [tabelle(["Messung", "Ladung $q$ in nC", "Kraft $F$ in µN"], rows.map(([x, y], i) => [[`${i + 1}`], [`${x}`.replace(".", ",")], [`${y}`.replace(".", ",")]])), wahl(rng, `Messung ${aus + 1}`, shuffled(rng, rows.map((_, i) => i).filter((i) => i !== aus)).slice(0, 3).map((i) => `Messung ${i + 1}`))],
      "Bei einer Ursprungsgeraden liegen alle Punkte auf einer Geraden. Berechne grob $\\frac{F}{q}$ für jede Messung.",
      `Alle Messungen außer Nummer ${aus + 1} ergeben etwa ${sg(E, "kN/C")} (Kraft durch Ladung). Messung ${aus + 1} weicht deutlich ab: Sie wird nicht für die Ausgleichsgerade benutzt.`));
  }
  if (stufe === 3) {
    const faktor = pick(rng, [0.5, 0.75, 1.5, 2]);
    const EB = rund(E * faktor, 3);
    const qB = pick(rng, [2, 4, 5]);
    const FB = rund(EB * qB, 3);
    steps.push(step(
      `An einem zweiten Ort B misst du mit einem Probekörper der Ladung ${sg(qB, "nC", "q")} die Kraft ${sg(FB, "µN", "F")}. Berechne die Feldstärke an Ort B.`,
      [{ t: "groesse", draw: { gap: "groesse", answer: EB, unit: "kN/C", unitMode: "any", relTolerance: 0.02, label: "$E_{\\mathrm{B}} =$", units: ["kN/C", "N/C", "µN", "nC"] } }],
      "Die Feldstärke ist die Kraft je Ladung. Rechne $\\frac{F}{q}$.", `$E_{\\mathrm{B}} = \\frac{F}{q}$ ergibt ${sg(EB, "kN/C", "E_B")}.`));
    steps.push(step("Vergleiche mit dem Ort der Messreihe. Wo ist das Feld stärker?", [wahl(rng, EB > E ? "Am Ort B." : "Am Ort der Messreihe.", [EB > E ? "Am Ort der Messreihe." : "Am Ort B.", { text: "Auf beide Orte wirkt das gleiche Feld.", grund: "Die Werte unterscheiden sich um mehr als die Streuung der Messung." }])],
      "Vergleiche die beiden Feldstärken, nicht die Kräfte der Probekörper: Die Ladungen sind verschieden.", `${sg(EB, "kN/C", "E_B")} gegen ${sg(E, "kN/C", "E")}: Das Feld ist ${EB > E ? "am Ort B" : "am Ort der Messreihe"} stärker.`));
  }
  void ort;
  return { intro: a.intro, steps, context: spec.aufgabe.includes("Platten") ? "Platten" : "Kugel" };
};

// ---- elfeld-faraday
const FARADAY_1: Frage[] = [
  { f: "Welche Aussage über den Faraday'schen Käfig stimmt?", r: "Im Inneren eines geschlossenen Metallkäfigs ist ein äußeres elektrisches Feld abgeschirmt.", w: ["Im Inneren des Käfigs ist das Feld doppelt so stark wie außen.", "Der Käfig schirmt nur Magnetfelder ab.", "Der Käfig muss aus Kunststoff sein, damit er isoliert."], h: "Überlege, was mit einem äußeren Feld im Inneren eines Metallkäfigs geschieht.", e: "Im Inneren eines geschlossenen Metallkäfigs ist das äußere elektrische Feld null." },
  { f: "Ein Käfig aus Metallgitter steht in einem elektrischen Feld. Wo ist das Feld null?", r: "Im Inneren des Käfigs.", w: ["Nur an den Stäben des Käfigs.", "Direkt außen am Käfig.", "Nirgends, das Feld geht durch den Käfig hindurch."], h: "Der Käfig ist ein Leiter.", e: "Im Inneren eines Leiterkäfigs gibt es kein äußeres Feld." },
  { f: "Wahr oder falsch? Der Käfig schützt nur, wenn er vollständig aus Vollblech besteht.", r: "Falsch: Auch ein Gitter mit kleinen Maschen schirmt gut ab.", w: ["Wahr: Jedes Loch lässt das Feld ungehindert hinein.", "Wahr: Ein Gitter schirmt nie ab.", "Falsch: Der Käfig schirmt grundsätzlich nichts ab."], h: "Bei kleinen Maschen dringt das Feld nur ein winziges Stück ein.", e: "Ein Gitter mit kleinen Maschen wirkt nahezu wie Vollmetall." },
  { f: "Der Käfig selbst wird im Feld geladen. Welche Aussage stimmt?", r: "Die Ladungen sitzen nur auf der Außenseite des Käfigs.", w: ["Die Ladungen verteilen sich gleichmäßig im Inneren.", "Die Ladungen sitzen in der Mitte des Käfigs.", "Es entsteht keine Ladung auf dem Käfig."], h: "Gleichnamige Ladungen stoßen sich ab und wollen möglichst weit voneinander weg.", e: "Auf einem geladenen Leiter sitzt die Ladung außen." },
  { f: "Wahr oder falsch? Eine Person im Käfig spürt ein starkes äußeres Feld, weil sie die Käfigstäbe berührt.", r: "Falsch: Im Inneren ist das äußere Feld gleich 0, deshalb passiert nichts.", w: ["Wahr: Die Stäbe leiten das Feld ins Innere.", "Wahr: Das Feld ist im Inneren stärker als außen.", "Falsch: Der Käfig ist zu klein, um zu schützen."], h: "Die Ladung fließt auf der Außenseite des Käfigs.", e: "Das Innere ist feldfrei, deshalb spürt man dort nichts." },
  { f: "Welcher Stoff ist für einen Faraday'schen Käfig geeignet?", r: "Ein elektrischer Leiter, zum Beispiel Kupfer oder Aluminium.", w: ["Ein Isolator, zum Beispiel Glas.", "Ein Magnet.", "Jedes Material, nur die Dicke zählt."], h: "Ladungen müssen sich im Material verschieben können.", e: "Nur in einem Leiter sind Ladungen frei beweglich, nur dann wird das Feld im Inneren aufgehoben." },
];
const FARADAY_2: Frage[] = [
  { f: "Warum ist das Innere eines Metallkäfigs im äußeren Feld feldfrei?", r: "Die freien Elektronen verschieben sich, bis ihr Gegenfeld das äußere Feld im Inneren genau aufhebt.", w: ["Das äußere Feld wird vom Metall zurückgeworfen wie Licht von einem Spiegel.", "Das Metall zieht alle Feldlinien an sich und leitet sie in den Boden.", "Im Metall gibt es keine Elektronen, die vom Feld beeinflusst werden könnten."], h: "Denke an Influenz: Was geschieht mit beweglichen Ladungen in einem Feld?", e: "Die Ladungen verschieben sich so lange, bis das Gegenfeld das äußere Feld im Inneren aufhebt (Superposition)." },
  { f: "Wie entsteht beim Faraday'schen Käfig das Gegenfeld?", r: "Durch die Ladungen auf der Käfigoberfläche, die durch Influenz getrennt wurden.", w: ["Durch Protonen, die sich im Metall verschieben.", "Durch den Strom, der durch den Käfig zur Erde fließt.", "Durch die Magnetfeldlinien der Erde."], h: "Welche Ladungen sind im Metall beweglich?", e: "Die Elektronen werden verschoben: An der einen Seite überwiegen sie, an der anderen fehlen sie. Diese Oberflächenladungen erzeugen das Gegenfeld." },
  { f: "Das Feld im Inneren ist die Summe aus dem äußeren Feld und dem Feld der Oberflächenladungen. Was gilt für die Summe?", r: "Die Summe ist null.", w: ["Die Summe ist doppelt so groß wie das äußere Feld.", "Die Summe ist halb so groß wie das äußere Feld.", "Die Summe ist gleich dem äußeren Feld."], h: "Beide Felder haben im Inneren entgegengesetzte Richtung.", e: "Die beiden Felder sind gleich groß und entgegengesetzt gerichtet. Ihre Überlagerung ergibt null." },
  { f: "Wie lange verschieben sich die Elektronen im Käfig?", r: "Bis im Inneren keine Kraft mehr auf sie wirkt.", w: ["Dauerhaft, solange das Feld da ist.", "Nur kurz nach dem Einschalten, danach nie wieder.", "Bis alle Elektronen den Käfig verlassen haben."], h: "Solange eine Kraft wirkt, bewegen sich die freien Elektronen.", e: "Die Elektronen bewegen sich, bis die resultierende Kraft null ist. Dann herrscht Gleichgewicht, und das Innere ist feldfrei." },
  { f: "Auf welcher Grundlage beruht der Faraday'sche Käfig?", r: "Auf der Beweglichkeit der Ladungen im Leiter und auf der Superposition von Feldern.", w: ["Auf der Anziehung zwischen Metall und Magneten.", "Auf der Isolierung gegen Spannung.", "Auf der Erwärmung des Metalls im Feld."], h: "Es geht um Ladungen im Leiter und um die Überlagerung von Feldern.", e: "Die Ladungen im Leiter verschieben sich. Das Feld der verschobenen Ladungen überlagert sich mit dem äußeren Feld und hebt es im Inneren auf." },
];
const FARADAY_3: Frage[] = [
  { f: "Bei einem Gewitter sitzt du im Auto mit Metallkarosserie. Wie ist das einzuordnen?", r: "Du bist weitgehend geschützt: Das Auto wirkt wie ein Faraday'scher Käfig, der Blitzstrom fließt außen herum.", w: ["Du bist nicht geschützt, weil die Reifen aus Gummi sind.", "Du bist nur geschützt, wenn alle Fenster offen sind.", "Du bist geschützt, weil das Auto den Blitz anzieht und im Inneren speichert."], h: "Die Karosserie ist ein geschlossener Leiter.", e: "Der Strom fließt über die Außenhaut, im Inneren bleibt das Feld klein." },
  { f: "Warum ist das Kabel einer Antenne (Koaxialkabel) von einem Geflecht aus Kupfer umgeben?", r: "Das Geflecht schirmt das innere Signal von äußeren Störfeldern ab.", w: ["Das Geflecht erhöht die Spannung im Kabel.", "Das Geflecht macht das Kabel biegsamer, mehr nicht.", "Das Geflecht soll das Kabel kühlen."], h: "Das Geflecht umschließt den Innenleiter vollständig.", e: "Das Geflecht wirkt wie ein Faraday'scher Käfig: Äußere Störfelder erreichen den Innenleiter nicht." },
  { f: "Warum hat die Tür eines Mikrowellenherds ein feines Metallgitter?", r: "Das Gitter schirmt die Strahlung ab, die Wellen sind länger als die Maschen. Man sieht trotzdem hinein.", w: ["Das Gitter erzeugt die Mikrowellen.", "Das Gitter dient nur als Griff.", "Das Gitter kühlt die Speisen."], h: "Die Maschen sind viel kleiner als die Wellenlänge.", e: "Ein Gitter mit Maschen deutlich kleiner als die Wellenlänge schirmt ab und lässt trotzdem Licht durch." },
  { f: "Im Aufzug (Metallkabine) ist der Handy-Empfang oft schlecht. Warum?", r: "Die Metallkabine schirmt elektromagnetische Wellen weitgehend ab, ähnlich einem Faraday'schen Käfig.", w: ["Im Aufzug gibt es keine Luft für die Wellen.", "Das Metall sendet eigene Wellen aus.", "Die Wellen werden vom Seil des Aufzugs verschluckt."], h: "Denke an die Wände der Kabine.", e: "Die leitenden Wände bilden einen Käfig, die Wellen dringen kaum hinein." },
  { f: "Ein Blitz schlägt in ein Flugzeug ein. Warum bleiben die Menschen darin meist unversehrt?", r: "Der Strom fließt über die leitende Außenhaut, im Inneren ist das Feld nahezu null.", w: ["Der Blitz kann nicht in Flugzeuge einschlagen.", "Die Sitze isolieren die Menschen vom Strom.", "Der Blitzstrom fließt gleichmäßig durch das gesamte Flugzeug, auch durch die Passagiere."], h: "Die Außenhaut ist ein geschlossener Leiter.", e: "Die Außenhaut wirkt als Faraday'scher Käfig. Die Ladung bleibt außen." },
  { f: "Ein Käfig hat Maschen von 5 cm. Schirmt er auch Funkwellen mit einer Wellenlänge von 3 cm gut ab?", r: "Nein, die Wellen sind kürzer als die Maschenweite und dringen hindurch.", w: ["Ja, jeder Käfig schirmt jede Welle ab.", "Ja, weil Metall alle Strahlung reflektiert.", "Nein, weil Metall Funkwellen immer verstärkt."], h: "Die Maschenweite muss klein gegenüber der Wellenlänge sein.", e: "Wellen mit Wellenlänge kleiner als die Maschen kommen durch. Die Abschirmung ist nur für größere Wellenlängen gut." },
];

bloeckeA.push(
  block("elfeld-feldlinien", feldBild, feldRichtung, (rng) => fragen(rng, FELD_3)),
  block("elfeld-definition", defE1, defE2, defE3),
  block("elfeld-feldstaerke-messen", feldMessen(1), feldMessen(2), feldMessen(3)),
  block("elfeld-faraday", (rng) => fragen(rng, FARADAY_1), (rng) => fragen(rng, FARADAY_2), (rng) => fragen(rng, FARADAY_3)),
);

// ===========================================================================
// 1.3 Das Coulomb'sche Gesetz (nur eA)

const COULOMB: Rel = {
  gl: "F = (k · Q_1 · Q_2) / (r^2)", links: "F", rechts: "k*Q_1*Q_2/r^2", sym: ["F", "k", "Q_1", "Q_2", "r"],
  loes: { Q_2: "F*r^2/(k*Q_1)", Q_1: "F*r^2/(k*Q_2)", r: "sqrt(k*Q_1*Q_2/F)" },
  falsch: [{ gleichung: "F = (k · Q_1 · Q_2) / r", grund: "Der Abstand steht im Quadrat im Nenner." }, { gleichung: "F = (k · Q_1 · Q_2) · (r^2)", grund: "Die Kraft nimmt mit wachsendem Abstand ab: $r^{2}$ steht im Nenner." }, { gleichung: "F = (k · (Q_1 + Q_2)) / (r^2)", grund: "Die Kraft ist proportional zum Produkt der Ladungen, nicht zur Summe." }],
};
const PKT: Rel = {
  gl: "E = (k · Q) / (r^2)", links: "E", rechts: "k*Q/r^2", sym: ["E", "k", "Q", "r"], loes: { Q: "E*r^2/k", r: "sqrt(k*Q/E)" },
  falsch: [{ gleichung: "E = (k · Q) / r", grund: "Der Abstand steht im Quadrat im Nenner." }, { gleichung: "E = (k · Q) · (r^2)", grund: "Das Feld wird mit wachsendem Abstand schwächer: $r^{2}$ steht im Nenner." }, { gleichung: "E = (k · r^2) / Q", grund: "Zähler und Nenner sind vertauscht." }],
};
const KV: [number, string] = [KONST_K, "N·m²/C²"];

const coulombL1: Gen = (rng) => {
  const Q1 = pick(rng, [1, 2, 3, 4, 5, 6]), Q2 = pick(rng, [2, 3, 4, 5, 6, 8]), r = pick(rng, [0.2, 0.3, 0.4, 0.5, 0.6]);
  const k = pick(rng, ["zwei kleine Kugeln", "zwei geladene Metallkugeln", "zwei Kunststoffkugeln", "zwei Wattebällchen mit Metallfolie"]);
  return rechnen(rng, {
    stufe: 1, rel: COULOMB, ziel: "F", context: "Coulomb-Kraft",
    vals: { k: KV, Q_1: [Q1, "µC"], Q_2: [Q2, "µC"], r: [r, "m"] }, einheit: "N", units: ["N", "mN", "N·m", "J"],
    aufgabe: `${k.charAt(0).toUpperCase()}${k.slice(1)} tragen die Ladungen ${sg(Q1, "µC", "Q_1")} und ${sg(Q2, "µC", "Q_2")}. Ihr Abstand beträgt ${sg(r, "m", "r")}. Verwende ${KT.k}. Wie groß ist der Betrag der Kraft zwischen ihnen?`,
    vor: [umrechnenSchritt([{ symbol: "Q_1", wert: Q1, von: "µC", nach: "C" }, { symbol: "Q_2", wert: Q2, von: "µC", nach: "C" }])],
    hint: "Setze die Ladungen in Coulomb und den Abstand in Metern ein. Rechne zuerst das Produkt im Zähler, dann teile durch das Quadrat des Abstands.",
  });
};

const FAKTOREN: { text: string; f: number; frage: string }[] = [
  { text: "der Abstand $r$ wird verdoppelt", f: 1 / 4, frage: "Der Abstand der Ladungen wird verdoppelt. Wie ändert sich der Betrag der Kraft?" },
  { text: "der Abstand $r$ wird halbiert", f: 4, frage: "Der Abstand der Ladungen wird halbiert. Wie ändert sich der Betrag der Kraft?" },
  { text: "der Abstand $r$ wird verdreifacht", f: 1 / 9, frage: "Der Abstand der Ladungen wird verdreifacht. Wie ändert sich der Betrag der Kraft?" },
  { text: "eine Ladung wird verdoppelt", f: 2, frage: "Die eine Ladung wird verdoppelt, die andere und der Abstand bleiben gleich. Wie ändert sich der Betrag der Kraft?" },
  { text: "beide Ladungen werden verdoppelt", f: 4, frage: "Beide Ladungen werden verdoppelt, der Abstand bleibt gleich. Wie ändert sich der Betrag der Kraft?" },
  { text: "beide Ladungen und der Abstand werden verdoppelt", f: 1, frage: "Beide Ladungen und der Abstand werden verdoppelt. Wie ändert sich der Betrag der Kraft?" },
  { text: "eine Ladung wird verdreifacht und der Abstand verdoppelt", f: 3 / 4, frage: "Eine Ladung wird verdreifacht, der Abstand wird verdoppelt. Wie ändert sich der Betrag der Kraft?" },
  { text: "der Abstand wird auf ein Drittel verkleinert", f: 9, frage: "Der Abstand der Ladungen wird auf ein Drittel verkleinert. Wie ändert sich der Betrag der Kraft?" },
];
const faktorText = (f: number): string => ({ 1: "Sie bleibt gleich.", 4: "Sie wird 4-mal so groß.", 0.25: "Sie wird auf ein Viertel verkleinert.", 9: "Sie wird 9-mal so groß.", [1 / 9]: "Sie wird auf ein Neuntel verkleinert.", 2: "Sie wird 2-mal so groß.", 0.5: "Sie wird halbiert.", 0.75: "Sie wird auf drei Viertel verkleinert.", 3: "Sie wird 3-mal so groß." } as Record<number, string>)[f] ?? `Sie ändert sich um den Faktor ${f}.`;
const coulombL2: Gen = (rng) => {
  const a = pick(rng, FAKTOREN);
  const alle = [1, 4, 0.25, 9, 1 / 9, 2, 0.5, 0.75, 3];
  const falsch = pickN(rng, alle.filter((x) => Math.abs(x - a.f) > 1e-9), 3).map((x) => faktorText(x));
  const faktorStr = a.f === 1 / 9 ? "$\\frac{1}{9}$" : a.f === 0.25 ? "$\\frac{1}{4}$" : a.f === 0.75 ? "$\\frac{3}{4}$" : String(a.f);
  return {
    context: "Proportionalität", intro: intro(`Für die Kraft zwischen zwei Punktladungen gilt ${gleichungMath(COULOMB.gl, COULOMB.sym)}.`),
    steps: [step(a.frage, [wahl(rng, faktorText(a.f), falsch)], "Setze die Änderung in die Formel ein und vergleiche mit vorher. Rechne mit Faktoren, nicht mit Zahlen.", `Die Kraft ändert sich um den Faktor ${faktorStr}.`)],
  };
};

const coulombL3: Gen = (rng) => {
  const n = pick(rng, [2, 3, 4]);
  const d = (n + 1) * pick(rng, [2, 3, 4, 5, 6, 8]);
  const x = (d * n) / (n + 1);
  const Q = pick(rng, [1, 2, 3, 4, 5]);
  return {
    context: "kräftefreier Punkt", intro: intro(`Zwei positive Punktladungen ${sg(n * n * Q, "nC", "Q_1")} und ${sg(Q, "nC", "Q_2")} haben den Abstand ${sg(d, "cm", "d")}. Auf der Verbindungslinie liegt ein Punkt, an dem eine dritte Ladung kräftefrei bliebe. Der Punkt liegt im Abstand $x$ von $Q_{1}$.`),
    steps: [
      step("Welche Bedingung gilt am kräftefreien Punkt?", [wahl(rng, "Die Kräfte beider Ladungen auf die dritte Ladung sind gleich groß: $\\frac{Q_{1}}{x^{2}} = \\frac{Q_{2}}{(d - x)^{2}}$.",
        [{ text: "Die Ladungen sind gleich groß: $Q_{1} = Q_{2}$.", grund: "Die Ladungen sind verschieden. Der Punkt liegt dort, wo sich die Kräfte aufheben." }, { text: "Die Abstände sind gleich groß: $x = d - x$.", grund: "Das gilt nur bei gleich großen Ladungen." }, "Die Kräfte addieren sich zu $2 \\cdot F$."])],
        "Auf die dritte Ladung wirken zwei Kräfte in entgegengesetzte Richtungen. Wann ist die Summe null?", "Die Kraft von $Q_{1}$ und die Kraft von $Q_{2}$ müssen gleich groß sein. Der Faktor $k \\cdot q$ kürzt sich weg."),
      step(`Ziehe auf beiden Seiten die Wurzel: $\\frac{x}{d - x} = \\sqrt{\\frac{Q_{1}}{Q_{2}}}$. Wie weit liegt der Punkt von $Q_{1}$ entfernt?`,
        [{ t: "groesse", draw: { gap: "groesse", answer: x, unit: "cm", unitMode: "any", relTolerance: 0.02, label: "$x =$", units: ["cm", "m", "mm", "nC"] } }],
        `Das Verhältnis der Ladungen ist ${n * n}. Wie groß ist die Wurzel daraus? Dann gilt $x = ${n} \\cdot (d - x)$.`, `$\\sqrt{${n * n}} = ${n}$, also $x = ${n} \\cdot (d - x)$ und $x = \\frac{${n}}{${n + 1}} \\cdot d$. Das ergibt ${sg(x, "cm", "x")}.`),
    ],
  };
};

const REG_STUFEN = { 1: "Modell wählen", 2: "linearisieren", 3: "Exponent" };
void REG_STUFEN;
const regDaten = (rng: Rng, n: number, rs: number[], F0: number): [number, number][] => rs.map((r) => [r, rund(F0 / r ** n * (1 + pick(rng, [-0.02, -0.01, 0, 0.01, 0.02])), 3)] as [number, number]);
const de = (n: number) => String(n).replace(".", ",");
const coulombRegL1: Gen = (rng) => {
  const rs = [2, 4, 6, 8];
  const F0 = pick(rng, [160, 240, 320, 480]);
  const dat = regDaten(rng, 2, rs, F0);
  return {
    context: "Modell wählen", intro: intro("Du misst die Kraft $F$ zwischen zwei geladenen Kugeln bei verschiedenen Abständen $r$."),
    steps: [step("Welcher Zusammenhang passt zu den Messwerten? Vergleiche, wie sich $F$ ändert, wenn $r$ verdoppelt wird.",
      [tabelle(["Abstand $r$ in cm", "Kraft $F$ in mN"], dat.map(([r, F]) => [[de(r)], [de(F)]])), wahl(rng, "$F$ ist antiproportional zu $r^{2}$.", [{ text: "$F$ ist antiproportional zu $r$.", grund: "Bei doppeltem Abstand wäre die Kraft nur halb so groß. Hier wird sie auf ein Viertel kleiner." }, { text: "$F$ ist proportional zu $r$.", grund: "Die Kraft nimmt ab, wenn der Abstand wächst." }, { text: "$F$ nimmt exponentiell ab.", grund: "Bei einer Exponentialfunktion sinkt die Kraft bei gleichem Zuwachs von $r$ immer um denselben Faktor. Hier gilt eine Potenzfunktion." }])],
      "Doppelter Abstand: um welchen Faktor ändert sich die Kraft? Vergleiche die Zeilen $r = 2$ cm und $r = 4$ cm.", "Bei doppeltem Abstand ist die Kraft auf ein Viertel gesunken, bei dreifachem auf ein Neuntel: $F \\sim \\frac{1}{r^{2}}$.")],
  };
};
const coulombRegL2: Gen = (rng) => {
  const rs = pick(rng, [[2, 3, 4, 5, 6], [1, 2, 3, 4, 5], [2, 4, 5, 8, 10], [3, 4, 5, 6, 8]]);
  const F0 = pick(rng, [60, 90, 120, 150, 180, 240, 300, 360, 480]);
  const dat = rs.map((r) => [r, rund(F0 / (r * r) * (1 + pick(rng, [-0.02, 0, 0.02])), 3)] as [number, number]);
  return {
    context: "linearisieren", intro: intro("Du vermutest, dass die Kraft $F$ mit $\\frac{1}{r^{2}}$ zusammenhängt. Dazu rechnest du in jeder Zeile das Produkt $F \\cdot r^{2}$ aus."),
    steps: [
      step("Berechne $F \\cdot r^{2}$ für jede Messung. Gib es in $\\mathsf{mN \\cdot cm^{2}}$ an.", [tabelle(["Abstand $r$ in cm", "Kraft $F$ in mN", "$F \\cdot r^{2}$ in mN·cm²"], dat.map(([r, F]) => [[de(r)], [de(F)], [zahlGap(rund(F * r * r, 4), { relTolerance: 0.03 })]]))],
        "Quadriere den Abstand und multipliziere mit der Kraft.", dat.map(([r, F]) => `$${de(F)} \\cdot ${r}^{2} = ${de(rund(F * r * r, 4))}$`).join("; ") + "."),
      step("Was sagt das Ergebnis über den Zusammenhang?", [wahl(rng, "Das Produkt ist (fast) konstant: $F$ ist antiproportional zu $r^{2}$.", [{ text: "Das Produkt nimmt zu: $F$ ist proportional zu $r$.", grund: "Das Produkt ist nicht gewachsen." }, { text: "Das Produkt ist nicht konstant, deshalb gibt es keinen Zusammenhang.", grund: "Hier ist das Produkt innerhalb der Messgenauigkeit konstant." }, "Das Produkt ist null."])],
        "Ist $F \\cdot r^{2}$ immer ungefähr gleich groß?", "Ein konstantes Produkt $F \\cdot r^{2}$ bedeutet $F = \\frac{\\text{konstant}}{r^{2}}$. Trägt man $F$ gegen $\\frac{1}{r^{2}}$ auf, entsteht eine Ursprungsgerade."),
    ],
  };
};
const coulombRegL3: Gen = (rng) => {
  const n = pick(rng, [1, 2, 3]);
  const gesetz = ({ 1: "Eine Größe $X$ nimmt mit dem Abstand $r$ ab.", 2: "Du misst die Kraft zwischen zwei Ladungen.", 3: "Eine Größe $X$ nimmt mit dem Abstand $r$ ab." } as Record<number, string>)[n]!;
  const F0 = pick(rng, [240, 360, 480, 600]);
  const r1 = pick(rng, [2, 3]);
  const rs = [r1, 2 * r1, 3 * r1, 4 * r1];
  const dat = regDaten(rng, n, rs, F0 * r1 ** n);
  const verh = rund(dat[0]![1] / dat[1]![1], 3);
  const name = n === 2 ? "Kraft $F$ in mN" : "Größe $X$ in mN";
  return {
    context: "Exponent", intro: intro(`${gesetz} Es gilt $X \\sim \\frac{1}{r^{n}}$ mit einem unbekannten Exponenten $n$. Bestimme $n$ aus den Messwerten.`.replace("$X$", n === 2 ? "$F$" : "$X$")),
    steps: [
      step(`Wie viel Mal so groß ist der Wert bei $r = ${r1}$ cm wie bei $r = ${2 * r1}$ cm?`, [tabelle(["Abstand $r$ in cm", name], dat.map(([r, F]) => [[de(r)], [de(F)]])), { t: "text", parts: [`$\\frac{X(${r1}\\,\\mathsf{cm})}{X(${2 * r1}\\,\\mathsf{cm})} =$ `, zahlGap(verh, { relTolerance: 0.1 })] }],
        "Teile den ersten durch den zweiten Wert.", `$\\frac{${de(dat[0]![1])}}{${de(dat[1]![1])}} \\approx ${de(rund(verh, 2))}$`),
      step("Bei doppeltem Abstand gilt $\\frac{X(r)}{X(2r)} = 2^{n}$. Welcher Exponent $n$ passt?", [wahl(rng, `$n = ${n}$`, [1, 2, 3, 4].filter((x) => x !== n).slice(0, 3).map((x) => `$n = ${x}$`))],
        "Probiere: $2^{1} = 2$, $2^{2} = 4$, $2^{3} = 8$. Welche Potenz passt zum Verhältnis?", `Das Verhältnis ist etwa ${de(rund(verh, 2))} und $2^{${n}} = ${2 ** n}$, also ist $n = ${n}$.`),
    ],
  };
};

// ---- elfeld-punktladung-feld
const punktL1: Gen = (rng) => {
  const Q = pick(rng, [1, 2, 3, 4, 5, 6, 8]), r = pick(rng, [0.1, 0.2, 0.3, 0.4, 0.5]);
  const t = pick(rng, ["einer kleinen Metallkugel", "einer geladenen Kugel", "einem Kunststoffkügelchen", "einem Staubkorn"]);
  return rechnen(rng, { stufe: 1, rel: PKT, ziel: "E", context: "Feld einer Punktladung", vals: { k: KV, Q: [Q, "nC"], r: [r, "m"] }, einheit: "kV/m", units: ["kV/m", "V/m", "N/C", "nC"],
    aufgabe: `Auf ${t} sitzt die Ladung ${sg(Q, "nC", "Q")}. Verwende ${KT.k}. Wie groß ist die Feldstärke im Abstand ${sg(r, "m", "r")} von der Kugel?`,
    vor: [umrechnenSchritt([{ symbol: "Q", wert: Q, von: "nC", nach: "C" }])] });
};
const punktL2: Gen = (rng) => {
  const Q = pick(rng, [1, 2, 3, 4, 5, 6, 8]), r = pick(rng, [0.1, 0.2, 0.25, 0.3, 0.4, 0.5]);
  const E = rund(KONST_K * Q * 1e-9 / (r * r) / 1000, 3);
  const mitUmstellen = rng() < 0.5;
  if (mitUmstellen) {
    return rechnen(rng, { stufe: 2, rel: PKT, ziel: "Q", context: "Ladung aus Feldstärke", vals: { k: KV, E: [E, "kV/m"], r: [r, "m"] }, einheit: "nC", units: ["nC", "µC", "C", "kV/m"],
      aufgabe: `Im Abstand ${sg(r, "m", "r")} von einer Punktladung misst du die Feldstärke ${sg(E, "kV/m", "E")}. Verwende ${KT.k}. Wie groß ist die Ladung?`, relTol: 0.03 });
  }
  const r2 = pick(rng, [0.2, 0.4, 0.5]);
  return rechnen(rng, { stufe: 2, rel: PKT, ziel: "r", context: "Abstand aus Feldstärke", vals: { k: KV, E: [E, "kV/m"], Q: [Q, "nC"] }, einheit: "m", units: ["m", "cm", "mm", "kV/m"],
    aufgabe: `Eine Punktladung ${sg(Q, "nC", "Q")} erzeugt in einem Punkt die Feldstärke ${sg(E, "kV/m", "E")}. Verwende ${KT.k}. Wie weit ist der Punkt von der Ladung entfernt?`, relTol: 0.03 });
  void r2;
};
const punktL3: Gen = (rng) => {
  const Q = pick(rng, [2, 3, 4, 5, 8]), r = pick(rng, [0.1, 0.2, 0.3, 0.5]), qq = pick(rng, [1, 2, 5, 10]);
  const a = rechnen(rng, { stufe: 3, rel: PKT, ziel: "E", context: "Kraft auf Probekörper", vals: { k: KV, Q: [Q, "nC"], r: [r, "m"] }, einheit: "kV/m", units: ["kV/m", "V/m", "N/C", "nC"],
    aufgabe: `Eine Punktladung ${sg(Q, "nC", "Q")} erzeugt ein Feld. Ein Probekörper mit der Ladung ${sg(qq, "nC", "q")} befindet sich im Abstand ${sg(r, "m", "r")}. Verwende ${KT.k}. Berechne zuerst die Feldstärke am Ort des Probekörpers, dann die Kraft auf ihn.` });
  const E = KONST_K * Q * 1e-9 / (r * r);
  const F = rund(E * qq * 1e-9 * 1e6, 3);
  a.steps.push(step("Wie groß ist die Kraft auf den Probekörper?", [{ t: "groesse", draw: { gap: "groesse", answer: F, unit: "µN", unitMode: "any", relTolerance: 0.03, label: "$F =$", units: ["µN", "mN", "N", "kV/m"] } }],
    "Die Kraft ist Ladung mal Feldstärke: $F = q \\cdot E$.", `$F = q \\cdot E$ ergibt ${sg(F, "µN", "F")}.`));
  return a;
};

// ---- elfeld-coulomb: Zusammenbau
bloeckeA.push(
  block("elfeld-coulomb-rechnen", coulombL1, coulombL2, coulombL3),
  block("elfeld-coulomb-regression", coulombRegL1, coulombRegL2, coulombRegL3),
  block("elfeld-punktladung-feld", punktL1, punktL2, punktL3),
);

// ===========================================================================
// 1.4 Superposition von Feldern

const pythag: [number, number, number][] = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]];
const supL1: Gen = (rng) => {
  const a = pick(rng, [1, 2, 3, 4, 5, 6]), b = pick(rng, [1, 2, 3, 4, 5, 6]);
  const gleichRichtung = rng() < 0.5 || a === b;
  const richtungA = rng() < 0.5 ? "rechts" : "links";
  const andere = gleichRichtung ? richtungA : richtungA === "rechts" ? "links" : "rechts";
  const betrag = gleichRichtung ? a + b : Math.abs(a - b);
  const ergRichtung = gleichRichtung ? richtungA : a >= b ? richtungA : andere;
  return {
    context: "auf einer Geraden", intro: intro(`An einem Punkt $P$ erzeugt die Ladung $Q_{1}$ die Feldstärke ${sg(a, "kV/m", "E_1")}, gerichtet nach ${richtungA}. Die Ladung $Q_{2}$ erzeugt am selben Punkt ${sg(b, "kV/m", "E_2")}, gerichtet nach ${andere}.`),
    steps: [
      step("Wie groß ist der Betrag der resultierenden Feldstärke?", [{ t: "groesse", draw: { gap: "groesse", answer: betrag, unit: "kV/m", unitMode: "any", relTolerance: 0.01, label: "$E =$", units: ["kV/m", "V/m", "kN", "kC"] } }],
        gleichRichtung ? "Die beiden Felder zeigen in dieselbe Richtung. Was machst du mit den Beträgen?" : "Die beiden Felder zeigen in entgegengesetzte Richtungen. Was machst du mit den Beträgen?",
        gleichRichtung ? `Gleiche Richtung: Die Beträge werden addiert, ${a} + ${b} = ${betrag}.` : `Entgegengesetzte Richtung: Die Beträge werden subtrahiert, ${Math.max(a, b)} − ${Math.min(a, b)} = ${betrag}.`),
      ...(betrag > 0 ? [step("In welche Richtung zeigt die resultierende Feldstärke?", [wahl(rng, `Nach ${ergRichtung}`, [`Nach ${ergRichtung === "rechts" ? "links" : "rechts"}`, "Nach oben", "Sie ist null."])],
        "Das stärkere Feld bestimmt die Richtung.", `Die Feldstärke zeigt nach ${ergRichtung}.`)] : []),
    ],
  };
};
const supL2: Gen = (rng) => {
  const a = pick(rng, [1, 2, 3, 4]), b = pick(rng, [1, 2, 3]);
  const sx = pick(rng, [1, -1]), sy = pick(rng, [1, -1]);
  const dx = a * sx, dy = b * sy;
  const richtungX = sx > 0 ? "rechts" : "links", richtungY = sy > 0 ? "oben" : "unten";
  const mass = { je: 2, einheit: "kV/m" } as const;
  const ox = 4 + (sx < 0 ? 2 : 0), oy = 3 + (sy < 0 ? 2 : 0);
  const P: [number, number] = [ox, oy];
  const kugel: Pick<KraftSzene, "breite" | "hoehe" | "koerper"> = { breite: 10, hoehe: 8, koerper: [{ art: "kugel", x: ox, y: oy, b: 0.7 }] };
  const E1 = { name: "E_1", von: P, dx, dy: 0, farbe: 1 } as const;
  const E2 = { name: "E_2", von: P, dx: 0, dy, farbe: 3 } as const;
  const gap = (ziele: { name: string; von: [number, number]; dx: number; dy: number }[]) => ({ gap: "kraftpfeile" as const, modus: "zeichnen" as const, ziele, masstab: `1 Kästchen entspricht $2\\,\\mathsf{\\frac{kV}{m}}$` });
  return {
    context: "Pfeile im Winkel", intro: intro(`Am Punkt $P$ erzeugt die Ladung $Q_{1}$ die Feldstärke $E_{1}$ mit ${sg(Math.abs(dx) * 2, "kV/m")} nach ${richtungX}. Die Ladung $Q_{2}$ erzeugt $E_{2}$ mit ${sg(Math.abs(dy) * 2, "kV/m")} nach ${richtungY}. Ein Kästchen entspricht $2\\,\\mathsf{\\frac{kV}{m}}$.`),
    steps: [
      step("Hänge $E_{2}$ an die Spitze von $E_{1}$: Zeichne den Pfeil $E_{2}$ noch einmal, beginnend an der Spitze von $E_{1}$.", [
        { t: "kraftpfeile", szene: { ...kugel, masstab: mass, pfeile: [E1, E2], punkte: [P, [ox + dx, oy]] }, draw: gap([{ name: "E_2", von: [ox + dx, oy], dx: 0, dy }]) },
      ], "Der zweite Pfeil wird verschoben, nicht verändert. Er beginnt dort, wo der erste endet.", "Beim Aneinanderhängen bleiben Länge und Richtung des Pfeils gleich."),
      step("Zeichne die resultierende Feldstärke $E_{\\mathrm{res}}$. Sie beginnt bei $P$ und endet an der Spitze der Kette.", [
        { t: "kraftpfeile", szene: { ...kugel, masstab: mass, pfeile: [E1, E2], hilfslinien: "parallelogramm", punkte: [P] }, draw: gap([{ name: "E_res", von: P, dx, dy }]) },
      ], "Die resultierende Feldstärke zeigt von $P$ zur gegenüberliegenden Ecke des Rechtecks.", `Das Rechteck hat die Ecke ${Math.abs(dx)} Kästchen nach ${richtungX} und ${Math.abs(dy)} nach ${richtungY}. $E_{\\mathrm{res}}$ zeigt dorthin.`),
    ],
  };
};
const supL3: Gen = (rng) => {
  const [a, b, c] = pick(rng, pythag);
  const n = pick(rng, [2, 3]);
  const unit = pick(rng, ["kV/m", "V/m"]);
  const d = (n + 1) * pick(rng, [5, 10, 20]);
  const x = d / (n + 1);
  return {
    context: "Satz des Pythagoras", intro: intro(`Zwei Ladungen erzeugen an einem Punkt $P$ die Feldstärken ${sg(a, unit, "E_1")} und ${sg(b, unit, "E_2")}. Die beiden Felder stehen senkrecht aufeinander.`),
    steps: [
      step("Wie groß ist der Betrag der resultierenden Feldstärke?", [{ t: "groesse", draw: { gap: "groesse", answer: c, unit, unitMode: "any", relTolerance: 0.01, label: "$E_{\\mathrm{res}} =$", units: [unit, "N", "m", "C"] } }],
        "Die beiden Felder bilden die Katheten eines rechtwinkligen Dreiecks.", `$E_{\\mathrm{res}} = \\sqrt{E_{1}^{2} + E_{2}^{2}} = \\sqrt{${a}^{2} + ${b}^{2}} = ${c}$ ${unit.replace("/", " pro ")}.`.replace(/ pro /, "/")),
      step(`Nun stehen zwei positive Ladungen $Q$ und $${n * n} \\cdot Q$ im Abstand ${sg(d, "cm", "d")}. Auf der Verbindungslinie gibt es einen Punkt mit der Feldstärke null. Wie weit ist er von der kleineren Ladung $Q$ entfernt?`,
        [{ t: "groesse", draw: { gap: "groesse", answer: x, unit: "cm", unitMode: "any", relTolerance: 0.02, label: "$x =$", units: ["cm", "m", "mm", "kV/m"] } }],
        `Am Punkt sind beide Feldstärken gleich groß: $\\frac{Q}{x^{2}} = \\frac{${n * n} \\cdot Q}{(d - x)^{2}}$. Ziehe die Wurzel.`, `Aus der Wurzel folgt $d - x = ${n} \\cdot x$, also $x = \\frac{d}{${n + 1}}$. Das ergibt ${sg(x, "cm", "x")}.`),
    ],
  };
};

const PLATTEN_1: Frage[] = [
  { f: "Zwei große, parallele Platten tragen entgegengesetzte Ladungen. Welche Richtung hat das Feld zwischen den Platten?", bild: [{ t: "feldlinien", quelle: { art: "kondensator", plus: "oben" } }], r: "Es verläuft senkrecht zu den Platten von der positiven zur negativen Platte.", w: ["Es verläuft parallel zu den Platten.", "Es verläuft von der negativen zur positiven Platte.", "Es hat keine feste Richtung."], h: "Die Feldrichtung ist die Richtung der Kraft auf eine positive Probeladung.", e: "Zwischen den Platten zeigen die Feldlinien senkrecht von der positiven zur negativen Platte." },
  { f: "Wie ist das Feld in der Mitte zwischen zwei großen, entgegengesetzt geladenen Platten?", r: "Homogen: überall gleich stark und gleich gerichtet.", w: ["In der Mitte schwächer als an den Platten.", "In der Mitte null.", "Überall gleich stark, aber nicht gleich gerichtet."], h: "Parallele Feldlinien im gleichen Abstand sagen etwas über die Feldstärke.", e: "Im Inneren ist das Feld homogen." },
  { f: "Das Feld zwischen den Platten ist die Summe der Felder beider Platten. Wie zeigen die beiden Einzelfelder zwischen den Platten?", r: "In dieselbe Richtung, deshalb addieren sie sich.", w: ["In entgegengesetzte Richtungen, deshalb subtrahieren sie sich.", "Senkrecht zueinander.", "Nur eine Platte erzeugt ein Feld."], h: "Eine positive Platte lässt das Feld von sich weg zeigen, eine negative zu sich hin.", e: "Die positive Platte lässt das Feld von sich weg zeigen, die negative zu sich hin. Zwischen den Platten haben beide dieselbe Richtung." },
  { f: "Eine positive Probeladung wird zwischen die Platten gebracht. Wohin wirkt die Kraft?", r: "Zur negativen Platte, in Feldrichtung.", w: ["Zur positiven Platte.", "Parallel zu den Platten.", "Es wirkt keine Kraft."], h: "Positive Ladungen werden von der negativen Platte angezogen.", e: "Die Kraft auf eine positive Probeladung zeigt in Feldrichtung, also zur negativen Platte." },
  { f: "Welche Anordnung erzeugt ein Feld, das nahe der Mitte zwischen den Ladungen am stärksten ist und von der positiven zur negativen Ladung zeigt?", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+", "-"] } }], r: "Ein Dipol aus einer positiven und einer negativen Punktladung.", w: ["Zwei positive Punktladungen.", "Eine einzelne negative Punktladung.", "Zwei parallele Platten, beide positiv."], h: "Betrachte die Richtung der beiden Einzelfelder auf der Verbindungslinie zwischen den Ladungen.", e: "Beim Dipol zeigen beide Einzelfelder zwischen den Ladungen in dieselbe Richtung und addieren sich." },
];
const PLATTEN_2: Frage[] = [
  { f: "Wie verlaufen die Feldlinien am Rand eines Plattenkondensators?", bild: [{ t: "feldlinien", quelle: { art: "kondensator", plus: "oben" } }], r: "Sie biegen nach außen aus: Das Feld ist am Rand nicht mehr homogen.", w: ["Sie bleiben auch am Rand parallel.", "Sie enden am Rand der Platten.", "Sie kreuzen sich am Rand."], h: "Am Rand fehlt ein Teil der Ladungen, die das Feld geradeaus lenken.", e: "Am Rand wölben sich die Feldlinien nach außen (Randeffekt). Das Feld ist dort inhomogen." },
  { f: "Warum nutzt man für Messungen die Mitte zwischen den Platten und nicht den Rand?", r: "In der Mitte ist das Feld homogen, am Rand nicht.", w: ["In der Mitte ist das Feld stärker.", "Am Rand gibt es kein Feld.", "In der Mitte ist die Spannung größer."], h: "Wo sind die Feldlinien parallel?", e: "Im homogenen Teil ist $E = \\frac{U}{d}$ überall gleich. Am Rand gilt das nicht." },
  { f: "Wie kann man den Randeffekt klein halten?", r: "Man wählt Platten, die im Vergleich zum Abstand groß sind.", w: ["Man vergrößert den Abstand der Platten.", "Man verkleinert die Platten.", "Man dreht eine Platte um 90 Grad."], h: "Der Randeffekt wirkt nur in der Nähe des Randes.", e: "Sind die Platten viel größer als der Abstand, ist fast das gesamte Feld homogen." },
  { f: "Eine kleine Probeladung wird außerhalb der Platten an den Rand gebracht. Wie verhält sich das Feld dort?", r: "Es ist schwach und gekrümmt.", w: ["Es ist genauso stark wie zwischen den Platten.", "Es ist unendlich stark.", "Es ist homogen."], h: "Außerhalb heben sich die Felder beider Platten weitgehend auf.", e: "Am Rand wird das Feld schwächer und krümmt sich." },
  { f: "Welches Bild gehört zu einem Dipol aus einer positiven und einer negativen Punktladung?", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+", "-"] } }], r: "Die Linien laufen von der positiven zur negativen Ladung in Bögen.", w: ["Die Linien laufen von beiden Ladungen geradlinig nach außen.", "Die Linien laufen nur zwischen den Ladungen, außen gibt es keine.", "Alle Linien enden an der positiven Ladung."], h: "Feldlinien beginnen an positiven und enden an negativen Ladungen.", e: "Beim Dipol laufen die Linien in Bögen von der positiven zur negativen Ladung." },
];
const PLATTEN_3: Frage[] = [
  { f: "Wie ist das Feld außerhalb eines Plattenkondensators, bei großen Platten und kleinem Abstand?", r: "Nahezu 0, weil sich die Felder beider Platten dort aufheben.", w: ["Genauso stark wie zwischen den Platten.", "Doppelt so stark wie zwischen den Platten.", "Nur halb so stark wie zwischen den Platten."], h: "Außerhalb zeigen die Einzelfelder beider Platten in entgegengesetzte Richtungen.", e: "Außerhalb sind die Einzelfelder gleich groß und entgegengesetzt gerichtet. Ihre Summe ist nahezu null." },
  { f: "Wie lässt sich das Feld zwischen den Platten als Überlagerung beschreiben?", r: "Jede Platte erzeugt ein homogenes Feld der halben Stärke. Zwischen den Platten addieren sich die Felder.", w: ["Nur die positive Platte erzeugt ein Feld.", "Beide Platten erzeugen ein Feld der vollen Stärke, das sich innen aufhebt.", "Zwischen den Platten gibt es kein Feld."], h: "Jede einzelne geladene Platte erzeugt auf beiden Seiten ein Feld.", e: "Innen addieren sich zwei gleich gerichtete Felder, außen heben sie sich auf." },
  { f: "Du vergleichst innen und außen. Welche Aussage ist richtig?", r: "Innen ist das Feld homogen und stark, außen schwach.", w: ["Innen ist das Feld schwach, außen stark.", "Innen und außen ist das Feld gleich.", "Innen gibt es kein Feld."], h: "Denke an die Superposition der Plattenfelder.", e: "Das Feld konzentriert sich zwischen den Platten." },
  { f: "Zwei Platten sind beide positiv geladen und gleich stark. Wie ist das Feld in der Mitte zwischen ihnen?", r: "Es ist 0, weil sich die Felder aufheben.", w: ["Es ist doppelt so stark wie das einer Platte.", "Es zeigt von der oberen zur unteren Platte.", "Es ist so stark wie das einer Platte."], h: "Beide Platten lassen das Feld von sich weg zeigen.", e: "In der Mitte sind die beiden Einzelfelder gleich groß und entgegengesetzt gerichtet: Die Summe ist null." },
  { f: "Warum ist ein Dipol, anders als ein Plattenkondensator, nicht homogen?", r: "Die Feldstärke ändert sich mit dem Abstand zu den Ladungen, die Linien sind gekrümmt.", w: ["Weil ein Dipol keine Ladungen trägt.", "Weil ein Dipol nur ein Feld nach außen erzeugt.", "Weil die Linien parallel verlaufen."], h: "Beim Plattenkondensator sind die Linien parallel. Und beim Dipol?", e: "Beim Dipol sind die Feldlinien gekrümmt und unterschiedlich dicht, das Feld ist inhomogen." },
];

bloeckeA.push(
  block("elfeld-superposition", supL1, supL2, supL3),
  block("elfeld-dipol-platten", (rng) => fragen(rng, PLATTEN_1), (rng) => fragen(rng, PLATTEN_2), (rng) => fragen(rng, PLATTEN_3)),
);

// ===========================================================================
// 1.5 Energie und Spannung im elektrischen Feld

const spannungL1: Gen = (rng) => {
  const qq = pick(rng, [1, 2, 3, 4, 5, 8]);
  const U = pick(rng, [50, 100, 200, 300, 500, 1000]);
  const t = pick(rng, ["ein Staubkorn", "eine Metallkugel", "eine kleine Kugel", "ein Tropfen"]);
  return gg(rng, { rel: R.UWQ, ziel: "W", vals: { U: [U, "V"], q: [qq, "µC"] }, stufe: 1, einheit: "mJ", units: ["mJ", "J", "µJ", "V"], context: "W aus q und U",
    aufgabe: `${t.charAt(0).toUpperCase()}${t.slice(1)} mit der Ladung ${sg(qq, "µC", "q")} durchläuft eine Spannung von ${sg(U, "V", "U")}. Welche Energie wird dabei umgesetzt?`,
    antwort: "Es wird eine Energie von {wert} umgesetzt.", namen: { W: "umgesetzte Energie", q: "Ladung" } });
};
const spannungL2: Gen = (rng) => {
  const U = pick(rng, [50, 100, 150, 200, 250, 300, 400, 500, 800, 1000, 1500, 2000, 5000]);
  const t = pick(rng, [{ n: "Elektron", z: 1 }, { n: "Proton", z: 1 }, { n: "α-Teilchen", z: 2 }]);
  const Wev = t.z * U;
  const aJ = rund(Wev * 0.1602176634, 4);
  const aufg = `Ein ${t.n} (Ladung $${t.z === 1 ? "" : "2"}e$) durchläuft im Vakuum eine Spannung von ${sg(U, "V", "U")}.`;
  return {
    context: "Elektronenvolt", intro: intro(aufg + ` Es gilt ${q("1\\,\\mathsf{eV} = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{J}")}.`),
    steps: [
      step(`Welche Energie gewinnt das ${t.n}? Gib sie in Elektronenvolt an.`, [{ t: "groesse", draw: { gap: "groesse", answer: Wev, unit: "eV", unitMode: "any", relTolerance: 0.01, label: "$W =$", units: ["eV", "keV", "J", "V"] } }],
        "Ein Elektronenvolt ist die Energie, die ein Teilchen mit der Ladung $e$ beim Durchlaufen von einem Volt gewinnt.", `$W = q \\cdot U$ ergibt ${sg(Wev, "eV", "W")}${Wev >= 1000 ? `, das sind ${sg(Wev / 1000, "keV")}` : ""}.`),
      step("Rechne die Energie in die Einheit Attojoule um. Es gilt $1\\,\\mathsf{aJ} = 10^{-18}\\,\\mathsf{J}$.", [{ t: "groesse", draw: { gap: "groesse", answer: aJ, unit: "aJ", unitMode: "any", relTolerance: 0.02, label: "$W =$", units: ["aJ", "fJ", "J", "eV"] } }],
        "Multipliziere mit $1{,}602 \\cdot 10^{-19}\\,\\mathsf{J}$ je Elektronenvolt.", `${sg(Wev, "eV")} sind ${sg(aJ, "aJ")}.`),
    ],
  };
};
const spannungL3: Gen = (rng) => {
  const Ua = pick(rng, [100, 200, 300, 400, 500, 600]), Ub = pick(rng, [50, 100, 150, 200, 250, 300].filter((x) => x * 2 !== Ua));
  const teilchen = pick(rng, [{ a: "Elektron", qa: 1, b: "α-Teilchen", qb: 2 }, { a: "Proton", qa: 1, b: "α-Teilchen", qb: 2 }, { a: "Proton", qa: 1, b: "Ion mit der Ladung 3e", qb: 3 }]);
  const Wa = teilchen.qa * Ua, Wb = teilchen.qb * Ub;
  const gleich = Wa === Wb;
  return {
    context: "Teilchen vergleichen", intro: intro(`Ein ${teilchen.a} (Ladung $e$) durchläuft eine Spannung von ${sg(Ua, "V", "U_A")}. Ein ${teilchen.b} (Ladung $${teilchen.qb}e$) durchläuft eine Spannung von ${sg(Ub, "V", "U_B")}. Vergleiche die gewonnene Energie.`),
    steps: [
      step("Berechne die gewonnenen Energien in Elektronenvolt.", [
        { t: "groesse", draw: { gap: "groesse", answer: Wa, unit: "eV", unitMode: "any", relTolerance: 0.01, label: `$W_{\\mathrm{A}} =$`, units: ["eV", "keV", "J", "V"] } },
        { t: "groesse", draw: { gap: "groesse", answer: Wb, unit: "eV", unitMode: "any", relTolerance: 0.01, label: `$W_{\\mathrm{B}} =$`, units: ["eV", "keV", "J", "V"] } },
      ], "Die Energie ist $W = q \\cdot U$. Eine Ladung von $2e$ gewinnt bei einem Volt zwei Elektronenvolt.", `$W_{\\mathrm{A}} = e \\cdot ${Ua}\\,\\mathsf{V} = ${Wa}\\,\\mathsf{eV}$ und $W_{\\mathrm{B}} = ${teilchen.qb}e \\cdot ${Ub}\\,\\mathsf{V} = ${Wb}\\,\\mathsf{eV}$.`),
      step("Welches Teilchen gewinnt mehr Energie?", [wahl(rng, gleich ? "Beide gewinnen gleich viel Energie." : Wa > Wb ? `Das ${teilchen.a}.` : `Das ${teilchen.b}.`,
        gleich ? [`Das ${teilchen.a}.`, `Das ${teilchen.b}.`] : [gleich ? "" : Wa > Wb ? `Das ${teilchen.b}.` : `Das ${teilchen.a}.`, "Beide gewinnen gleich viel Energie.", { text: "Das Teilchen mit der größeren Masse.", grund: "Die gewonnene Energie hängt nur von Ladung und Spannung ab, nicht von der Masse." }])],
        "Vergleiche $W_{\\mathrm{A}}$ und $W_{\\mathrm{B}}$.", `${Wa} eV gegen ${Wb} eV.`),
    ],
  };
};

// ---- elfeld-potenzial (eA)
const potL1: Gen = (rng) => {
  const U = pick(rng, [60, 100, 120, 200, 300]);
  const d = pick(rng, [10, 20, 5]);
  const Teil = pick(rng, [[1, 4], [1, 2], [3, 4], [1, 5]]);
  const x = (d * Teil[0]!) / Teil[1]!;
  const phi = (U * Teil[0]!) / Teil[1]!;
  return {
    context: "Potenzial ablesen", intro: intro(`Zwischen zwei Platten im Abstand ${sg(d, "cm", "d")} herrscht ein homogenes Feld. Die untere Platte liegt auf dem Potenzial $\\phi = 0\\,\\mathsf{V}$, die obere auf ${sg(U, "V", "φ")}.`),
    steps: [step(`Welches Potenzial hat ein Punkt, der ${sg(x, "cm")} über der unteren Platte liegt?`, [{ t: "groesse", draw: { gap: "groesse", answer: phi, unit: "V", unitMode: "any", relTolerance: 0.01, label: "$\\phi =$", units: ["V", "kV", "J", "C"] } }],
      "Im homogenen Feld wächst das Potenzial gleichmäßig mit dem Abstand von der unteren Platte.", `Der Punkt liegt bei $\\frac{${Teil[0]}}{${Teil[1]}}$ des Plattenabstands, also bei $\\frac{${Teil[0]}}{${Teil[1]}}$ der Gesamtspannung: ${sg(phi, "V")}.`)],
  };
};
const potL2: Gen = (rng) => {
  const a = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 150]), b = pick(rng, [0, 10, 20, 30, 40, 50, 60]);
  const ab = a - b;
  return {
    context: "Spannung zwischen Punkten", intro: intro(`In einem elektrischen Feld hat der Punkt $A$ das Potenzial ${sg(a, "V", "φ_A")} und der Punkt $B$ das Potenzial ${sg(b, "V", "φ_B")}.`),
    steps: [
      step("Wie groß ist die Spannung $U_{\\mathrm{AB}} = \\phi_{\\mathrm{A}} - \\phi_{\\mathrm{B}}$ zwischen den Punkten?", [{ t: "groesse", draw: { gap: "groesse", answer: ab, unit: "V", unitMode: "any", relTolerance: 0.01, label: "$U_{\\mathrm{AB}} =$", units: ["V", "kV", "J", "C"] } }],
        "Die Spannung ist die Differenz der Potenziale.", `${a} V − ${b} V = ${String(ab).replace("-", "−")} V.`),
      step("Eine positive Probeladung wird von $A$ nach $B$ gebracht. Was gilt für ihre potenzielle Energie?", [wahl(rng, "Sie nimmt ab, weil $B$ das kleinere Potenzial hat.", [{ text: "Sie nimmt zu, weil $A$ das größere Potenzial hat.", grund: "Eine positive Ladung läuft von hohem zu niedrigem Potenzial und gibt dabei Energie ab." }, "Sie bleibt gleich.", "Sie ist bei $B$ null."])],
        "Positive Ladungen bewegen sich im Feld von hohem zu niedrigem Potenzial.", "Die potenzielle Energie sinkt beim Weg von $A$ nach $B$; die Differenz wird zu Bewegungsenergie."),
    ],
  };
};
const POT_3: Frage[] = [
  { f: "Wie verlaufen die Äquipotenzialflächen im homogenen Feld eines Plattenkondensators?", bild: [{ t: "feldlinien", quelle: { art: "kondensator", plus: "oben" } }], r: "Als Ebenen parallel zu den Platten, senkrecht zu den Feldlinien.", w: ["Als Ebenen senkrecht zu den Platten, parallel zu den Feldlinien.", "Als Kugeln um die Platten.", "Gar nicht, im Plattenkondensator gibt es kein Potenzial."], h: "Auf einer Äquipotenzialfläche ändert sich das Potenzial nicht. Wenn du dich entlang einer Feldlinie bewegst, ändert es sich.", e: "Äquipotenzialflächen stehen immer senkrecht zu den Feldlinien. Im Plattenkondensator sind das Ebenen parallel zu den Platten." },
  { f: "Welche Form haben die Äquipotenzialflächen um eine einzelne Punktladung?", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+"] } }], r: "Kugelschalen um die Ladung (im Bild Kreise).", w: ["Ebenen durch die Ladung.", "Geraden, die von der Ladung wegführen.", "Würfel um die Ladung."], h: "Die Feldlinien verlaufen radial. In welcher Richtung ändert sich das Potenzial nicht?", e: "Äquipotenzialflächen stehen senkrecht zu den radialen Feldlinien, also sind es Kugeln um die Ladung." },
  { f: "Wie viel Arbeit wird verrichtet, wenn eine Ladung entlang einer Äquipotenzialfläche verschoben wird?", r: "Keine, weil die Potenzialdifferenz null ist.", w: ["Die größtmögliche Arbeit.", "Genau $q \\cdot E$.", "Das hängt vom Weg ab."], h: "$W = q \\cdot U$. Wie groß ist $U$ auf der Fläche?", e: "Auf einer Äquipotenzialfläche ist $U = 0$, also ist auch $W = q \\cdot U = 0$." },
  { f: "In welchem Winkel schneiden Feldlinien die Äquipotenzialflächen?", r: "Immer senkrecht.", w: ["Parallel.", "Unter 45 Grad.", "Je nach Ladung verschieden."], h: "Längs einer Fläche ändert sich das Potenzial nicht.", e: "Feldlinien zeigen in Richtung des größten Potenzialgefälles und stehen deshalb senkrecht auf den Äquipotenzialflächen." },
  { f: "Zwei Äquipotenzialflächen liegen nah beieinander. Was sagt das über die Feldstärke dort?", r: "Das Feld ist dort stark, weil sich das Potenzial auf kurzer Strecke stark ändert.", w: ["Das Feld ist dort schwach.", "Das Feld ist dort null.", "Das sagt nichts über das Feld."], h: "$E = \\frac{U}{d}$: Was passiert bei kleinem $d$?", e: "Je dichter die Flächen liegen, desto größer ist das Potenzialgefälle und damit die Feldstärke." },
];

// ---- elfeld-e-u-d
const eudL1: Gen = (rng) => {
  const U = pick(rng, [50, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000]);
  const d = pick(rng, [1, 2, 2.5, 4, 5, 8, 10]);
  return gg(rng, { rel: R.EUD, ziel: "E", vals: { U: [U, "V"], d: [d, "cm"] }, stufe: 1, einheit: "kV/m", units: ["kV/m", "V/m", "V", "cm"], context: "E aus U und d", namen: { d: "Plattenabstand" },
    aufgabe: `An einem Plattenkondensator mit dem Plattenabstand ${sg(d, "cm", "d")} liegt die Spannung ${sg(U, "V", "U")}. Wie groß ist die Feldstärke zwischen den Platten?`,
    antwort: "Die Feldstärke beträgt {wert}." });
};
const eudL2: Gen = (rng) => {
  const faelle = [
    { t: "Die Spannung wird verdoppelt, der Abstand bleibt gleich.", f: 2 }, { t: "Die Spannung wird halbiert, der Abstand bleibt gleich.", f: 0.5 },
    { t: "Der Abstand wird verdoppelt, die Spannung bleibt gleich.", f: 0.5 }, { t: "Der Abstand wird halbiert, die Spannung bleibt gleich.", f: 2 },
    { t: "Die Spannung wird verdoppelt und der Abstand verdoppelt.", f: 1 }, { t: "Die Spannung wird verdreifacht und der Abstand halbiert.", f: 6 },
    { t: "Die Spannung wird halbiert und der Abstand verdoppelt.", f: 0.25 }, { t: "Die Spannung bleibt gleich, der Abstand wird auf ein Drittel verkleinert.", f: 3 },
  ];
  const a = pick(rng, faelle);
  const txt = (f: number) => ({ 2: "doppelt so groß", 0.5: "halb so groß", 1: "unverändert", 6: "6-mal so groß", 0.25: "ein Viertel so groß", 3: "3-mal so groß" } as Record<number, string>)[f]!;
  const andere = [2, 0.5, 1, 6, 0.25, 3].filter((x) => x !== a.f);
  return {
    context: "Änderung von U oder d", intro: intro(`Im Plattenkondensator gilt ${gleichungMath(R.EUD!.gl, R.EUD!.sym)}.`),
    steps: [step(`${a.t} Wie ändert sich die Feldstärke zwischen den Platten?`, [wahl(rng, `Sie wird ${txt(a.f)}.`, pickN(rng, andere, 3).map((f) => `Sie wird ${txt(f)}.`))], "Setze die Änderung in $E = \\frac{U}{d}$ ein und vergleiche mit dem Wert davor.", `Mit den neuen Werten ist $E$ ${txt(a.f)}.`)],
  };
};
const eudL3: Gen = (rng) => {
  const d = pick(rng, [2, 4, 5, 8, 10]); // cm
  const Us = pick(rng, [[100, 200, 300, 400, 500], [50, 100, 150, 200, 250], [200, 400, 600, 800, 1000]]);
  const slope = 100 / d; // E in V/m je V
  const rows = Us.map((U) => [U, rund(slope * U * (1 + pick(rng, [-0.01, 0, 0.01])), 4)] as [number, number]);
  const mean = rund(rows.reduce((s, [U, E]) => s + E / U, 0) / rows.length, 4);
  return {
    context: "Feldsonde", intro: intro("Du legst an einen Plattenkondensator verschiedene Spannungen $U$ an und misst mit einer Feldsonde die Feldstärke $E$ in der Mitte zwischen den Platten. Der Plattenabstand ist unbekannt."),
    steps: [
      step("Berechne für jede Messung den Quotienten $\\frac{E}{U}$ in $\\mathsf{\\frac{1}{m}}$.", [tabelle(["Spannung $U$ in V", "Feldstärke $E$ in V/m", "$\\frac{E}{U}$ in 1/m"], rows.map(([U, E]) => [[String(U)], [String(E).replace(".", ",")], [zahlGap(rund(E / U, 4), { relTolerance: 0.02 })]]))],
        "Teile jede Feldstärke durch die zugehörige Spannung.", rows.map(([U, E]) => `$\\frac{${String(E).replace(".", "{,}")}}{${U}} = ${String(rund(E / U, 4)).replace(".", "{,}")}$`).join("; ") + "."),
      step("Was sagt der Quotient über den Zusammenhang von $E$ und $U$?", [wahl(rng, "Der Quotient ist (fast) konstant: $E$ ist proportional zu $U$.", [{ text: "Der Quotient wächst mit $U$: $E$ wächst schneller als $U$.", grund: "Der Quotient ist innerhalb der Messgenauigkeit gleich geblieben." }, { text: "Der Quotient fällt mit $U$: $E$ wächst langsamer als $U$.", grund: "Der Quotient ist innerhalb der Messgenauigkeit gleich geblieben." }, "Es gibt keinen Zusammenhang."])],
        "Ist der Quotient immer ungefähr gleich groß?", "Ein konstanter Quotient $\\frac{E}{U}$ bedeutet $E \\sim U$: Im Diagramm liegen die Punkte auf einer Ursprungsgeraden."),
      step("Der Quotient $\\frac{E}{U}$ ist der Kehrwert des Plattenabstands. Wie groß ist der Plattenabstand?", [{ t: "groesse", draw: { gap: "groesse", answer: rund(100 / mean, 3), unit: "cm", unitMode: "any", relTolerance: 0.04, label: "$d =$", units: ["cm", "m", "mm", "V"] } }],
        "Aus $E = \\frac{U}{d}$ folgt $\\frac{E}{U} = \\frac{1}{d}$.", `$d = \\frac{1}{${String(mean).replace(".", "{,}")}\\,\\mathsf{\\frac{1}{m}}}$ ergibt ${sg(rund(100 / mean, 3), "cm", "d")}.`),
    ],
  };
};

// ---- elfeld-energiebilanz
const EB: Rel = {
  gl: "q · U = ½ · m · v²", links: "", rechts: "sqrt(2*q*U/m)", sym: ["q", "U", "m", "v"], loes: { v: "sqrt(2*q*U/m)", U: "m*v^2/(2*q)" },
  falsch: [{ gleichung: "q · U = m · v", grund: "Die Bewegungsenergie ist $\\frac{1}{2} \\cdot m \\cdot v^{2}$, die Geschwindigkeit steht im Quadrat." }, { gleichung: "q · U = ½ · m · v", grund: "Die Geschwindigkeit steht im Quadrat." }, { gleichung: "q : U = ½ · m · v²", grund: "Die elektrische Energie ist Ladung mal Spannung, nicht Ladung durch Spannung." }],
};
const TEILCHEN = {
  Elektron: { m: KONST_ME, q: KONST_E, mt: KT.me, qn: "Elektron" }, Proton: { m: KONST_MP, q: KONST_E, mt: KT.mp, qn: "Proton" },
  "α-Teilchen": { m: KONST_MALPHA, q: 2 * KONST_E, mt: sg(KONST_MALPHA, "kg", "m", 4), qn: "α-Teilchen" },
} as const;
const GERAET_E = ["einer Elektronenkanone", "einer Braun’schen Röhre", "einem Fadenstrahlrohr", "einer Oszilloskop-Röhre", "einem Elektronenmikroskop"];
const ebL1: Gen = (rng) => {
  const U = pick(rng, [25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 800, 1000, 1500, 2000]);
  return rechnen(rng, { stufe: 1, rel: EB, ziel: "v", context: "Elektron beschleunigen",
    vals: { q: [KONST_E, "C"], U: [U, "V"], m: [KONST_ME, "kg"] }, einheit: "Mm/s", units: ["Mm/s", "m/s", "km/s", "V"],
    aufgabe: `In ${pick(rng, GERAET_E)} startet ein Elektron in Ruhe und durchläuft die Beschleunigungsspannung ${sg(U, "V", "U")}. Die Elementarladung ist ${KT.e}, die Elektronenmasse ${KT.me}. Wie schnell ist das Elektron danach?`,
    hint: "Die elektrische Energie $q \\cdot U$ wird zur Bewegungsenergie. Löse $q \\cdot U = \\frac{1}{2} \\cdot m \\cdot v^{2}$ nach $v$ auf.", formelNennen: true });
};
const ebL2: Gen = (rng) => {
  const t = pick(rng, ["Proton", "α-Teilchen", "Elektron"] as const);
  const T = TEILCHEN[t];
  const nachU = rng() < 0.5;
  if (!nachU) {
    const U = pick(rng, [100, 200, 300, 500, 800, 1000, 1500, 2000, 3000, 5000]);
    return rechnen(rng, { stufe: 2, rel: EB, ziel: "v", context: "Teilchen beschleunigen", vals: { q: [T.q, "C"], U: [U, "V"], m: [T.m, "kg"] }, einheit: "km/s", units: ["km/s", "m/s", "Mm/s", "V"],
      aufgabe: `Ein ${t} (Ladung ${sg(T.q, "C", "q", 4)}, Masse ${T.mt}) wird aus der Ruhe durch ${sg(U, "V", "U")} beschleunigt. Wie schnell ist es danach?` });
  }
  const v = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5, 6]);
  const einheit = t === "Elektron" ? "Mm/s" : "km/s";
  const vv = t === "Elektron" ? v : v * 100;
  return rechnen(rng, { stufe: 2, rel: EB, ziel: "U", context: "Spannung aus Geschwindigkeit", vals: { q: [T.q, "C"], v: [vv, einheit], m: [T.m, "kg"] }, einheit: "V", units: ["V", "kV", "mV", "Mm/s"],
    aufgabe: `Ein ${t} (Ladung ${sg(T.q, "C", "q", 4)}, Masse ${T.mt}) soll aus der Ruhe auf ${sg(vv, einheit, "v")} beschleunigt werden. Welche Beschleunigungsspannung ist nötig?` });
};
const EBS: Rel = { gl: "e · U = ½ · m · v_0²", links: "", rechts: "sqrt(2*e*U/m)", sym: ["e", "U", "m", "v_0"], loes: { U: "m*v_0^2/(2*e)", v_0: "sqrt(2*e*U/m)" },
  falsch: [{ gleichung: "e · U = m · v_0", grund: "Die Bewegungsenergie ist $\\frac{1}{2} \\cdot m \\cdot v_{0}^{2}$, die Geschwindigkeit steht im Quadrat." }, { gleichung: "e · U = ½ · m · v_0", grund: "Die Geschwindigkeit steht im Quadrat." }, { gleichung: "e : U = ½ · m · v_0²", grund: "Die elektrische Energie ist Ladung mal Spannung, nicht Ladung durch Spannung." }] };
const ebL3: Gen = (rng) => {
  const proton = rng() < 0.4;
  const v0 = proton ? pick(rng, [300, 400, 500, 600, 800, 1000, 1200]) : pick(rng, [1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6]);
  const einheit = proton ? "km/s" : "Mm/s";
  const m: Wert = proton ? [KONST_MP, "kg"] : [KONST_ME, "kg"];
  const name = proton ? "Proton" : "Elektron";
  return rechnen(rng, { stufe: 3, rel: EBS, ziel: "U", context: "Bremsspannung " + name,
    vals: { e: [KONST_E, "C"], v_0: [v0, einheit], m }, einheit: "V", units: ["V", "kV", "mV", einheit],
    aufgabe: `In ${pick(rng, ["einem Versuchsaufbau", "einer Vakuumröhre", "einem Gegenfeldversuch", "einer Messröhre", "einem Teilchendetektor"])} fliegt ein ${name} mit ${sg(v0, einheit, "v_0")} auf eine Gegenspannung zu und soll genau zum Stillstand kommen. Die Elementarladung ist ${KT.e}, die Masse des ${name}s ist ${proton ? KT.mp : KT.me}. Welche Bremsspannung ist nötig?`,
    hint: "Die gesamte Bewegungsenergie wird in elektrische Energie umgewandelt: $e \\cdot U = \\frac{1}{2} \\cdot m \\cdot v_{0}^{2}$." });
};

bloeckeA.push(
  block("elfeld-spannung-definition", spannungL1, spannungL2, spannungL3),
  block("elfeld-potenzial", potL1, potL2, (rng) => fragen(rng, POT_3)),
  block("elfeld-e-u-d", eudL1, eudL2, eudL3),
  block("elfeld-energiebilanz", ebL1, ebL2, ebL3),
);

export const elfeldABlocks: BlockDef[] = bloeckeA;
